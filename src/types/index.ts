
export interface Site {
  id: string;
  name: string;
  location: string;
  piName: string; // Principal Investigator
  status: 'Active' | 'Enrolling' | 'Closed' | 'Suspended';
  complianceScore: number; // 0-100
}

export interface Task {
  id: string;
  type: 'Query' | 'Action' | 'Review' | 'Follow-up';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  dueDate: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  siteId: string;
  siteName: string;
  assignedTo: string;
  description: string;
  notes: string[];
  aiRoutingReason?: string;
}

export interface Alert {
  id: string;
  type: 'Risk' | 'Compliance' | 'Document' | 'Visit';
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  siteId: string;
  siteName: string;
  message: string;
  timestamp: string;
  resolved: boolean;
}

export interface Document {
  id: string;
  type: string;
  status: 'Missing' | 'Expired' | 'Pending Review' | 'Verified';
  expiryDate: string | null;
  siteId: string;
  siteName: string;
  version: string;
}

export interface Visit {
  id: string;
  siteId: string;
  siteName: string;
  subjectId: string;
  visitType: string;
  date: string;
  status: 'Scheduled' | 'Completed' | 'Delayed' | 'Missed';
  notes: string;
}

export interface Discrepancy {
  id: string;
  siteId: string;
  siteName: string;
  fieldName: string;
  sourceValue: string;
  crfValue: string;
  status: 'Open' | 'Resolved' | 'Escalated';
  createdAt: string;
}

export interface ComplianceEntry {
  siteId: string;
  siteName: string;
  categories: {
    protocol: 'Compliant' | 'Warning' | 'Critical';
    sdv: 'Compliant' | 'Warning' | 'Critical';
    documents: 'Compliant' | 'Warning' | 'Critical';
    visits: 'Compliant' | 'Warning' | 'Critical';
    ae_sae: 'Compliant' | 'Warning' | 'Critical';
  };
}

export interface DashboardKPIs {
  activeSites: number;
  openTasks: number;
  protocolDeviations: number;
  sdvDiscrepancies: number;
  missingDocuments: number;
  riskAlerts: number;
}
