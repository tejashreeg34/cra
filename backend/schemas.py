from pydantic import BaseModel
from typing import List, Optional

class Site(BaseModel):
    id: str
    name: str
    location: str
    piName: str
    status: str
    complianceScore: int

    class Config:
        from_attributes = True

class Task(BaseModel):
    id: str
    type: str
    priority: str
    dueDate: str
    status: str
    siteId: str
    siteName: str
    assignedTo: str
    description: str
    notes: List[str]
    aiRoutingReason: Optional[str] = None

    class Config:
        from_attributes = True

class TaskUpdate(BaseModel):
    status: str

class Alert(BaseModel):
    id: str
    type: str
    severity: str
    siteId: str
    siteName: str
    message: str
    timestamp: str
    resolved: bool

    class Config:
        from_attributes = True

class Document(BaseModel):
    id: str
    type: str
    status: str
    expiryDate: Optional[str] = None
    siteId: str
    siteName: str
    version: str

    class Config:
        from_attributes = True

class Discrepancy(BaseModel):
    id: str
    siteId: str
    siteName: str
    fieldName: str
    sourceValue: str
    crfValue: str
    status: str
    createdAt: str

    class Config:
        from_attributes = True

class ComplianceCategories(BaseModel):
    protocol: str
    sdv: str
    documents: str
    visits: str
    ae_sae: str

class ComplianceEntry(BaseModel):
    siteId: str
    siteName: str
    categories: ComplianceCategories

    class Config:
        from_attributes = True

class SmartRouteRequest(BaseModel):
    siteId: str
    siteName: str
    description: str
