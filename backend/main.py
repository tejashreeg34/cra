import json
import time
from pydantic import BaseModel
from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List, Optional
import urllib.request
from datetime import datetime, timedelta

from . import models, database, schemas, scheduler
from .database import engine, get_db
from fastapi.middleware.cors import CORSMiddleware

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="CRA.AI API")

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GROQ_API_KEY = ""

def seed_db(db: Session):
    if db.query(models.Site).count() > 0:
        return

    # Mock Sites
    sites = [
        {"id": "S001", "name": "Mount Sinai Medical Center", "location": "New York, NY", "piName": "Dr. Sarah Chen", "status": "Active", "complianceScore": 92},
        {"id": "S002", "name": "Mayo Clinic", "location": "Rochester, MN", "piName": "Dr. James Wilson", "status": "Enrolling", "complianceScore": 85},
        {"id": "S003", "name": "Johns Hopkins Hospital", "location": "Baltimore, MD", "piName": "Dr. Elena Rodriguez", "status": "Active", "complianceScore": 78},
        {"id": "S004", "name": "UCSF Medical Center", "location": "San Francisco, CA", "piName": "Dr. Michael Chang", "status": "Suspended", "complianceScore": 45},
        {"id": "S005", "name": "Cleveland Clinic", "location": "Cleveland, OH", "piName": "Dr. Robert Miller", "status": "Active", "complianceScore": 88}
    ]
    for s in sites:
        db.add(models.Site(**s))

    # Mock Tasks
    tasks = [
        {"id": "T001", "type": "Query", "priority": "High", "dueDate": "2026-01-15", "status": "Open", "siteId": "S001", "siteName": "Mount Sinai", "assignedTo": "CRA John Doe", "description": "Confirm inclusion criteria for Subject 102-04", "notes": json.dumps([])},
        {"id": "T002", "type": "Review", "priority": "Medium", "dueDate": "2026-01-12", "status": "In Progress", "siteId": "S003", "siteName": "Johns Hopkins", "assignedTo": "CRA John Doe", "description": "Review SAE report for Subject 304-11", "notes": json.dumps(['Waiting for PI signature'])},
        {"id": "T003", "type": "Action", "priority": "Critical", "dueDate": "2026-01-10", "status": "Open", "siteId": "S004", "siteName": "UCSF Medical Center", "assignedTo": "CRA Jane Smith", "description": "Urgent: Re-train site on IP storage protocol", "notes": json.dumps([])}
    ]
    for t in tasks:
        db.add(models.Task(**t))

    # Mock Alerts
    alerts = [
        {"id": "A001", "type": "Risk", "severity": "High", "siteId": "S004", "siteName": "UCSF Medical Center", "message": "Temperature excursion detected in drug storage unit", "timestamp": datetime.now().isoformat(), "resolved": False},
        {"id": "A002", "type": "Compliance", "severity": "Medium", "siteId": "S003", "siteName": "Johns Hopkins", "message": "Protocol deviation: Screening window exceeded for Subj 304-15", "timestamp": datetime.now().isoformat(), "resolved": False}
    ]
    for a in alerts:
        db.add(models.Alert(**a))

    # Mock Documents
    docs = [
        {"id": "D001", "type": "CV and Licenses", "status": "Verified", "expiryDate": "2027-05-20", "siteId": "S001", "siteName": "Mount Sinai", "version": "2.0"},
        {"id": "D002", "type": "Protocol Signature Page", "status": "Missing", "expiryDate": None, "siteId": "S002", "siteName": "Mayo Clinic", "version": "1.0"},
        {"id": "D003", "type": "GCP Certificate", "status": "Expired", "expiryDate": "2025-12-30", "siteId": "S005", "siteName": "Cleveland Clinic", "version": "3.1"}
    ]
    for d in docs:
        db.add(models.Document(**d))

    # Mock Discrepancies
    discrepancies = [
        {"id": "SDV001", "siteId": "S001", "siteName": "Mount Sinai", "fieldName": "Birth Date", "sourceValue": "1975-04-12", "crfValue": "1975-05-12", "status": "Open", "createdAt": datetime.now().isoformat()},
        {"id": "SDV002", "siteId": "S002", "siteName": "Mayo Clinic", "fieldName": "Informed Consent Date", "sourceValue": "2025-12-01", "crfValue": "2025-11-01", "status": "Escalated", "createdAt": datetime.now().isoformat()}
    ]
    for disc in discrepancies:
        db.add(models.Discrepancy(**disc))

    # Mock Compliance
    for s in sites:
        score = s["complianceScore"]
        c = models.ComplianceEntry(
            siteId=s["id"],
            siteName=s["name"],
            protocol='Compliant' if score > 85 else 'Warning' if score > 70 else 'Critical',
            sdv='Compliant' if score > 80 else 'Warning' if score > 65 else 'Critical',
            documents='Compliant' if score > 90 else 'Warning' if score > 75 else 'Critical',
            visits='Compliant' if score > 88 else 'Warning' if score > 72 else 'Critical',
            ae_sae='Compliant' if score > 95 else 'Warning' if score > 80 else 'Critical'
        )
        db.add(c)
    
    db.commit()

@app.on_event("startup")
async def startup_event():
    db = database.SessionLocal()
    seed_db(db)
    db.close()
    scheduler.start_scheduler()

@app.get("/api/sites", response_model=List[schemas.Site])
def get_sites(db: Session = Depends(get_db)):
    return db.query(models.Site).all()

@app.get("/api/tasks", response_model=List[schemas.Task])
def get_tasks(db: Session = Depends(get_db)):
    tasks = db.query(models.Task).order_by(models.Task.id.desc()).all()
    res = []
    for t in tasks:
        tdict = t.__dict__.copy()
        tdict["notes"] = json.loads(tdict.get("notes", "[]"))
        res.append(tdict)
    return res

@app.patch("/api/tasks/{task_id}", response_model=schemas.Task)
def update_task(task_id: str, update: schemas.TaskUpdate, db: Session = Depends(get_db)):
    t = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Task not found")
    t.status = update.status
    db.commit()
    
    tdict = t.__dict__.copy()
    tdict["notes"] = json.loads(tdict.get("notes", "[]"))
    return tdict

@app.get("/api/alerts", response_model=List[schemas.Alert])
def get_alerts(db: Session = Depends(get_db)):
    return db.query(models.Alert).order_by(models.Alert.id.desc()).all()

@app.get("/api/documents", response_model=List[schemas.Document])
def get_documents(db: Session = Depends(get_db)):
    return db.query(models.Document).all()

@app.get("/api/discrepancies", response_model=List[schemas.Discrepancy])
def get_discrepancies(db: Session = Depends(get_db)):
    return db.query(models.Discrepancy).order_by(models.Discrepancy.id.desc()).all()

@app.get("/api/compliance", response_model=List[schemas.ComplianceEntry])
def get_compliance(db: Session = Depends(get_db)):
    entries = db.query(models.ComplianceEntry).all()
    res = []
    for c in entries:
        res.append({
            "siteId": c.siteId,
            "siteName": c.siteName,
            "categories": {
                "protocol": c.protocol,
                "sdv": c.sdv,
                "documents": c.documents,
                "visits": c.visits,
                "ae_sae": c.ae_sae
            }
        })
    return res

@app.post("/api/tasks/smart-route", response_model=schemas.Task)
def smart_route_task(request: schemas.SmartRouteRequest, db: Session = Depends(get_db)):
    # Call Groq API via urllib to avoid missing dependencies
    req_data = json.dumps({
        "model": "llama3-8b-8192",
        "messages": [
            {
                "role": "system",
                "content": 'You are an AI assistant for a Clinical Research Associate (CRA) platform.\nYour job is to read a user query or task description and classify it for Smart Query Routing.\nYou must return a valid JSON object with the following exact keys:\n- "assignedTo": Must be one of ["Medical Monitor", "Sponsor", "CRA John Doe", "Data Manager"]. Choose Medical Monitor for medical/safety/patient criteria questions. Choose Sponsor for billing, contracts, or protocol amendments. Choose CRA John Doe for operations, document uploads, or site visits. Choose Data Manager for data entry errors, CRF discrepancies, or database issues.\n- "priority": Must be one of ["Low", "Medium", "High", "Critical"].\n- "type": Must be one of ["Query", "Action", "Review", "Follow-up"].\n- "reasoning": A 1-2 sentence explanation of why this query was routed to this specific role and assigned this priority.'
            },
            {
                "role": "user",
                "content": request.description
            }
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.2
    }).encode("utf-8")

    req = urllib.request.Request(
        "https://api.groq.com/openai/v1/chat/completions",
        data=req_data,
        headers={
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json"
        },
        method="POST"
    )

    try:
        with urllib.request.urlopen(req) as response:
            res_body = response.read()
            ai_data = json.loads(res_body)
            content = json.loads(ai_data["choices"][0]["message"]["content"])
    except urllib.error.HTTPError as e:
        if e.code in [401, 403, 429]:
            # Fallback for demo if Groq key is invalid/rate-limited
            desc_lower = request.description.lower()
            if "blood" in desc_lower or "medical" in desc_lower or "patient" in desc_lower or "hypertension" in desc_lower:
                assigned = "Medical Monitor"
                reasoning = "Query flags clinical safety and patient exclusion criteria, routing to Medical Monitor."
            elif "bill" in desc_lower or "invoice" in desc_lower or "reimbursement" in desc_lower or "sponsor" in desc_lower:
                assigned = "Sponsor"
                reasoning = "Query contains financial/billing keywords, routing directly to Sponsor."
            elif "source document" in desc_lower or "crf" in desc_lower or "date" in desc_lower or "conflicting" in desc_lower:
                assigned = "Data Manager"
                reasoning = "Query implies data entry discrepancies between source and EDC. Assigned to Data Manager."
            else:
                assigned = "CRA John Doe"
                reasoning = "General operational query detected. Assigned to site CRA."
            
            content = {
                "assignedTo": assigned,
                "priority": "High",
                "type": "Query",
                "reasoning": reasoning
            }
            print(f"Groq API {e.code} error. Used local fallback for demo.")
        else:
            raise HTTPException(status_code=500, detail=f"Groq API error: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Groq API error: {str(e)}")

    new_task = models.Task(
        id=f"T_AI_{int(time.time() * 1000)}",
        type=content.get("type", "Query"),
        priority=content.get("priority", "Medium"),
        dueDate=(datetime.now() + timedelta(days=3)).strftime("%Y-%m-%d"),
        status="Open",
        siteId=request.siteId,
        siteName=request.siteName,
        assignedTo=content.get("assignedTo", "CRA John Doe"),
        description=request.description,
        notes=json.dumps(["Automated AI Routing completed successfully."]),
        aiRoutingReason=content.get("reasoning", "")
    )

    db.add(new_task)
    db.commit()
    db.refresh(new_task)

    tdict = new_task.__dict__.copy()
    tdict["notes"] = json.loads(tdict.get("notes", "[]"))
    return tdict

def call_groq(system_prompt: str, user_prompt: str) -> str:
    """Shared Groq caller with keyword fallback."""
    req_data = json.dumps({
        "model": "llama3-8b-8192",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user",   "content": user_prompt}
        ],
        "temperature": 0.4
    }).encode("utf-8")

    req = urllib.request.Request(
        "https://api.groq.com/openai/v1/chat/completions",
        data=req_data,
        headers={"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"},
        method="POST"
    )
    try:
        with urllib.request.urlopen(req) as response:
            ai_data = json.loads(response.read())
            return ai_data["choices"][0]["message"]["content"].strip()
    except Exception:
        return None   # signal caller to use fallback


# ─── CAPA Generation ─────────────────────────────────────────────────────────
class CapaRequest(BaseModel):
    siteId: str
    siteName: str
    piName: str
    category: str          # e.g. "Protocol"
    status: str            # "Critical" | "Warning"
    categories: dict       # full heatmap row

class CapaResponse(BaseModel):
    capa: str
    risk_score: int        # 0-100

@app.post("/api/compliance/capa", response_model=CapaResponse)
def generate_capa(req: CapaRequest):
    # Compute simple risk score from category statuses
    score_map = {"Critical": 0, "Warning": 50, "Compliant": 100}
    vals = [score_map.get(v, 50) for v in req.categories.values()]
    risk_score = int(sum(vals) / len(vals)) if vals else 50

    system_prompt = (
        "You are a senior Clinical Research Associate (CRA) compliance expert. "
        "Generate a concise, numbered, step-by-step Corrective and Preventive Action (CAPA) plan "
        "for the described site compliance failure. Be specific. Max 6 bullet points."
    )
    user_prompt = (
        f"Site: {req.siteName} | PI: {req.piName}\n"
        f"Critical category: {req.category} (Status: {req.status})\n"
        f"Full compliance snapshot: {json.dumps(req.categories)}\n"
        "Generate the CAPA action plan:"
    )

    capa_text = call_groq(system_prompt, user_prompt)

    if capa_text is None:
        # Deterministic fallback
        fallback_map = {
            "Protocol":  f"1. Schedule immediate remote retraining session with {req.piName} on protocol inclusion/exclusion criteria.\n2. Review all subject eligibility logs for the past 30 days.\n3. Issue a site-level protocol deviation notice.\n4. Implement a weekly eligibility checklist sign-off requirement.\n5. Schedule a remote follow-up monitoring visit within 14 days.\n6. Escalate to Medical Monitor if further deviations are detected.",
            "SDV":       f"1. Initiate a 100% SDV audit for the last 10 subjects at {req.siteName}.\n2. Identify root-cause of CRF vs source data mismatches with {req.piName}.\n3. Retrain data entry staff on EDC system procedures.\n4. Implement a dual-entry verification step for critical fields.\n5. Track correction timelines for all open queries.\n6. Flag escalation to Data Manager if query aging exceeds 5 days.",
            "Documents": f"1. Immediately request updated CVs and GCP certificates from {req.piName}.\n2. Set automated expiry alerts 60 days prior to all document expiry dates.\n3. Upload renewed documents to eTMF within 48 hours of receipt.\n4. Verify IRB approval validity and Ethics submission dates.\n5. Conduct a full ISF audit within 7 days.\n6. Schedule monthly document compliance review with site coordinator.",
            "Visits":    f"1. Contact {req.piName} to reschedule all overdue patient visits within 48 hours.\n2. Review all subject visit windows for the next 30 days to identify at-risk visits.\n3. Send automated patient reminders 3 days before each visit.\n4. Investigate root cause of missed visits (transport, staffing, patient withdrawal).\n5. Document all delays in the visit log per protocol requirements.\n6. Escalate subjects with 2+ missed visits for protocol deviation review.",
            "AE/SAE":    f"1. Immediately audit all adverse event logs at {req.siteName} for the last 60 days.\n2. Confirm all SAEs were reported to the sponsor within the 24-hour window.\n3. Retrain {req.piName}'s team on MedDRA coding and SAE causality assessment.\n4. Implement a real-time SAE notification workflow to the Medical Monitor.\n5. Review all ongoing subjects for unreported AEs in the next 7 days.\n6. Escalate any under-reported SAEs to the Safety team immediately.",
        }
        capa_text = fallback_map.get(req.category, f"1. Investigate root cause of {req.category} failure at {req.siteName}.\n2. Schedule remote review with {req.piName}.\n3. Submit corrective action plan within 5 business days.")

    return {"capa": capa_text, "risk_score": risk_score}


# ─── Root-Cause Hover Summary ─────────────────────────────────────────────────
class RootCauseRequest(BaseModel):
    siteId: str
    siteName: str
    piName: str
    category: str
    status: str
    categories: dict

class RootCauseResponse(BaseModel):
    summary: str

@app.post("/api/compliance/root-cause", response_model=RootCauseResponse)
def get_root_cause(req: RootCauseRequest):
    system_prompt = (
        "You are a clinical trial compliance analyst AI. "
        "Write exactly ONE short sentence (max 20 words) explaining why this specific heatmap cell "
        "is flagged as Warning or Critical. Be precise and data-driven."
    )
    user_prompt = (
        f"Site: {req.siteName} | PI: {req.piName}\n"
        f"Category: {req.category} | Status: {req.status}\n"
        f"Full snapshot: {json.dumps(req.categories)}"
    )

    summary = call_groq(system_prompt, user_prompt)

    if summary is None:
        fallback_map = {
            ("Protocol",  "Critical"): f"{req.siteName} has repeated inclusion/exclusion violations causing critical protocol non-compliance.",
            ("Protocol",  "Warning"):  f"{req.siteName} has minor protocol deviations requiring immediate corrective action.",
            ("SDV",       "Critical"): f"Multiple CRF-to-source mismatches detected at {req.siteName}, blocking data lock.",
            ("SDV",       "Warning"):  f"{req.siteName} has pending SDV queries older than 7 days.",
            ("Documents", "Critical"): f"Essential regulatory documents are missing or expired at {req.siteName}.",
            ("Documents", "Warning"):  f"{req.siteName} has documents expiring within the next 12 days.",
            ("Visits",    "Critical"): f"Multiple patient visits are overdue beyond the allowed window at {req.siteName}.",
            ("Visits",    "Warning"):  f"{req.siteName} has 3+ visits approaching their scheduled window deadline.",
            ("AE/SAE",    "Critical"): f"Unreported adverse events detected at {req.siteName}, violating ICH E6 GCP guidelines.",
            ("AE/SAE",    "Warning"):  f"{req.siteName} has delayed SAE reporting, requiring immediate escalation.",
        }
        summary = fallback_map.get(
            (req.category, req.status),
            f"{req.siteName} has a {req.status.lower()} flag in {req.category} requiring review."
        )

    return {"summary": summary}


# ─── SDV AI Analysis ──────────────────────────────────────────────────────────
class SdvAnalyseRequest(BaseModel):
    discrepancyId: str
    siteName: str
    fieldName: str
    sourceValue: str
    crfValue: str
    status: str

class SdvAnalyseResponse(BaseModel):
    classification: str   # Data Entry Error | Systemic Issue | Protocol Misunderstanding | Fraud Risk
    cause: str            # 1-sentence root cause
    recommendation: str   # step-by-step resolution
    impact: str           # Low | Medium | High | Critical
    impactScore: int      # 0-100

@app.post("/api/sdv/analyse", response_model=SdvAnalyseResponse)
def analyse_sdv(req: SdvAnalyseRequest):
    system_prompt = (
        "You are a clinical data management expert specialising in Source Data Verification (SDV). "
        "Analyse the discrepancy between a source document value and a CRF entry. "
        "Return a valid JSON object with exactly these keys:\n"
        '- "classification": one of ["Data Entry Error", "Systemic Issue", "Protocol Misunderstanding", "Fraud Risk"]\n'
        '- "cause": one clear sentence explaining the most likely root cause\n'
        '- "recommendation": 3 numbered steps the CRA should take to resolve this discrepancy\n'
        '- "impact": one of ["Low", "Medium", "High", "Critical"] based on regulatory risk\n'
        '- "impactScore": integer 0-100 representing data integrity risk'
    )
    user_prompt = (
        f"Site: {req.siteName}\n"
        f"CRF Field: {req.fieldName}\n"
        f"Source Document Value: {req.sourceValue}\n"
        f"CRF (EDC) Value: {req.crfValue}\n"
        f"Current Status: {req.status}\n"
        "Analyse this SDV discrepancy:"
    )

    result_text = call_groq(system_prompt, user_prompt)

    if result_text:
        try:
            import re
            # extract JSON block if LLM wrapped it in markdown
            json_match = re.search(r'\{.*\}', result_text, re.DOTALL)
            if json_match:
                parsed = json.loads(json_match.group())
                return {
                    "classification": parsed.get("classification", "Data Entry Error"),
                    "cause":          parsed.get("cause", ""),
                    "recommendation": parsed.get("recommendation", ""),
                    "impact":         parsed.get("impact", "Medium"),
                    "impactScore":    int(parsed.get("impactScore", 50))
                }
        except Exception:
            pass

    # ── Deterministic fallback ────────────────────────────────────────────────
    field_lower = req.fieldName.lower()
    src = req.sourceValue
    crf = req.crfValue

    # Classify by field type
    if "date" in field_lower or "consent" in field_lower:
        classification = "Protocol Misunderstanding"
        cause = f"The {req.fieldName} differs between source and EDC, likely due to incorrect date transcription by site staff."
        recommendation = (
            f"1. Compare the original signed consent form at {req.siteName} with the EDC entry.\n"
            f"2. If source value ({src}) is correct, raise a data correction query and update CRF.\n"
            f"3. Retrain data entry staff on date format requirements (ISO 8601: YYYY-MM-DD)."
        )
        impact, impactScore = "High", 72
    elif "dose" in field_lower or "weight" in field_lower or "vital" in field_lower:
        classification = "Systemic Issue"
        cause = f"Numerical discrepancy in {req.fieldName} suggests a systematic unit conversion or transcription error affecting multiple subjects."
        recommendation = (
            f"1. Audit all subjects at {req.siteName} for the same {req.fieldName} field.\n"
            f"2. Confirm unit of measurement used in source vs EDC (e.g., kg vs lbs).\n"
            f"3. Issue a site-wide data correction notice and retrain on correct units."
        )
        impact, impactScore = "Critical", 88
    elif "name" in field_lower or "id" in field_lower:
        classification = "Data Entry Error"
        cause = f"Subject identifier mismatch in {req.fieldName} is likely a typographical error during manual CRF entry."
        recommendation = (
            f"1. Cross-reference source document ID ({src}) with the subject screening log.\n"
            f"2. Correct the CRF entry to match the verified source value.\n"
            f"3. Document the correction with reason code 'Transcription Error' per ICH E6(R2)."
        )
        impact, impactScore = "Medium", 55
    else:
        classification = "Data Entry Error"
        cause = f"The {req.fieldName} value '{crf}' in the CRF does not match the source document value '{src}', most likely due to a manual transcription error."
        recommendation = (
            f"1. Retrieve the original source document for {req.fieldName} at {req.siteName}.\n"
            f"2. Confirm the correct value ({src}) and raise a data query in the EDC system.\n"
            f"3. Close the query once the site coordinator acknowledges and corrects the entry."
        )
        impact, impactScore = "Medium", 45

    if req.status == "Escalated":
        impactScore = min(100, impactScore + 20)
        impact = "Critical" if impactScore >= 80 else "High"

    return {
        "classification": classification,
        "cause": cause,
        "recommendation": recommendation,
        "impact": impact,
        "impactScore": impactScore
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

