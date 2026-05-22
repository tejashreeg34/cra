from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float
from .database import Base
from datetime import datetime

class Site(Base):
    __tablename__ = "sites"
    id = Column(String, primary_key=True, index=True)
    name = Column(String, index=True)
    location = Column(String)
    piName = Column(String)
    status = Column(String)
    complianceScore = Column(Integer)

class Task(Base):
    __tablename__ = "tasks"
    id = Column(String, primary_key=True, index=True)
    type = Column(String)
    priority = Column(String)
    dueDate = Column(String)
    status = Column(String)
    siteId = Column(String)
    siteName = Column(String)
    assignedTo = Column(String)
    description = Column(String)
    notes = Column(String)  # We will store JSON string of list
    aiRoutingReason = Column(String, nullable=True)

class Alert(Base):
    __tablename__ = "alerts"
    id = Column(String, primary_key=True, index=True)
    type = Column(String)
    severity = Column(String)
    siteId = Column(String)
    siteName = Column(String)
    message = Column(String)
    timestamp = Column(String)
    resolved = Column(Boolean, default=False)

class Document(Base):
    __tablename__ = "documents"
    id = Column(String, primary_key=True, index=True)
    type = Column(String)
    status = Column(String)
    expiryDate = Column(String, nullable=True)
    siteId = Column(String)
    siteName = Column(String)
    version = Column(String)

class Visit(Base):
    __tablename__ = "visits"
    id = Column(String, primary_key=True, index=True)
    siteId = Column(String)
    siteName = Column(String)
    subjectId = Column(String)
    visitType = Column(String)
    date = Column(String)
    status = Column(String)
    notes = Column(String)

class Discrepancy(Base):
    __tablename__ = "discrepancies"
    id = Column(String, primary_key=True, index=True)
    siteId = Column(String)
    siteName = Column(String)
    fieldName = Column(String)
    sourceValue = Column(String)
    crfValue = Column(String)
    status = Column(String)
    createdAt = Column(String)

class ComplianceEntry(Base):
    __tablename__ = "compliance"
    siteId = Column(String, primary_key=True, index=True)
    siteName = Column(String)
    protocol = Column(String)
    sdv = Column(String)
    documents = Column(String)
    visits = Column(String)
    ae_sae = Column(String)
