import threading
import time
import random
from datetime import datetime, timedelta
import json
from .database import SessionLocal
from . import models

def simulation_loop():
    while True:
        time.sleep(10)  # Every 10 seconds
        
        db = SessionLocal()
        try:
            sites = db.query(models.Site).all()
            if not sites:
                continue

            r = random.random()
            if r < 0.25:
                # Simulate SDV
                site = random.choice(sites)
                fields = ['Birth Date', 'Informed Consent Date', 'Dosage Amount', 'Visit Date']
                field = random.choice(fields)
                
                new_disc = models.Discrepancy(
                    id=f"SDV_SIM_{int(time.time() * 1000)}",
                    siteId=site.id,
                    siteName=site.name,
                    fieldName=field,
                    sourceValue="Value A",
                    crfValue="Value B",
                    status="Open",
                    createdAt=datetime.now().isoformat()
                )
                db.add(new_disc)
                
                new_task = models.Task(
                    id=f"T_SIM_{int(time.time() * 1000)}",
                    type="Query",
                    priority="Medium",
                    dueDate=(datetime.now() + timedelta(days=3)).strftime("%Y-%m-%d"),
                    status="Open",
                    siteId=site.id,
                    siteName=site.name,
                    assignedTo="CRA John Doe",
                    description=f"Resolve discrepancy in {field} for site {site.name}",
                    notes=json.dumps([])
                )
                db.add(new_task)
                db.commit()
                
            elif r < 0.5:
                # Simulate Compliance
                site = random.choice(sites)
                comp = db.query(models.ComplianceEntry).filter(models.ComplianceEntry.siteId == site.id).first()
                if comp:
                    cats = ['protocol', 'sdv', 'documents', 'visits', 'ae_sae']
                    cat = random.choice(cats)
                    val = random.choice(['Compliant', 'Warning', 'Critical'])
                    setattr(comp, cat, val)
                    db.commit()

            elif r < 0.75:
                # Simulate Risk
                site = random.choice(sites)
                risks = [
                    'High protocol deviation rate detected',
                    'Multiple missed visits in last 7 days',
                    'Investigator site staff turnover reported',
                    'IP storage humidity spike'
                ]
                new_alert = models.Alert(
                    id=f"A_SIM_{int(time.time() * 1000)}",
                    type="Risk",
                    severity="Critical" if random.random() > 0.7 else "High",
                    siteId=site.id,
                    siteName=site.name,
                    message=random.choice(risks),
                    timestamp=datetime.now().isoformat(),
                    resolved=False
                )
                db.add(new_alert)
                db.commit()

        except Exception as e:
            print("Simulation error:", e)
        finally:
            db.close()

def start_scheduler():
    thread = threading.Thread(target=simulation_loop, daemon=True)
    thread.start()
