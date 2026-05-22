import type { Site, Task, Alert, Document, Visit, Discrepancy, ComplianceEntry } from '../types';

const API_BASE = 'http://localhost:8000/api';

export const apiClient = {
    getSites: async (): Promise<Site[]> => {
        const res = await fetch(`${API_BASE}/sites`);
        return res.json();
    },
    getTasks: async (): Promise<Task[]> => {
        const res = await fetch(`${API_BASE}/tasks`);
        return res.json();
    },
    getAlerts: async (): Promise<Alert[]> => {
        const res = await fetch(`${API_BASE}/alerts`);
        return res.json();
    },
    getDocuments: async (): Promise<Document[]> => {
        const res = await fetch(`${API_BASE}/documents`);
        return res.json();
    },
    getDiscrepancies: async (): Promise<Discrepancy[]> => {
        const res = await fetch(`${API_BASE}/discrepancies`);
        return res.json();
    },
    getCompliance: async (): Promise<ComplianceEntry[]> => {
        const res = await fetch(`${API_BASE}/compliance`);
        return res.json();
    },
    getVisits: async (): Promise<Visit[]> => {
        // Return mock visits if endpoint isn't fully set up yet
        return [
            { id: 'V001', siteId: 'S001', siteName: 'Mount Sinai', subjectId: '101-01', visitType: 'Week 4', date: '2026-01-05', status: 'Completed', notes: 'All procedures performed.' },
            { id: 'V002', siteId: 'S002', siteName: 'Mayo Clinic', subjectId: '202-03', visitType: 'Screening', date: '2026-01-10', status: 'Scheduled', notes: '' }
        ];
    },

    updateTask: async (id: string, updates: Partial<Task>): Promise<Task> => {
        const res = await fetch(`${API_BASE}/tasks/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updates)
        });
        return res.json();
    },

    analyseSDV: async (payload: {
        discrepancyId: string; siteName: string; fieldName: string;
        sourceValue: string; crfValue: string; status: string;
    }): Promise<{
        classification: string; cause: string; recommendation: string;
        impact: string; impactScore: number;
    }> => {
        const res = await fetch(`${API_BASE}/sdv/analyse`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        return res.json();
    },

    resolveSDV: async (id: string): Promise<void> => {
        console.log(`Resolved SDV ${id}`);
    },

    generateCapa: async (payload: {
        siteId: string; siteName: string; piName: string;
        category: string; status: string; categories: Record<string, string>;
    }): Promise<{ capa: string; risk_score: number }> => {
        const res = await fetch(`${API_BASE}/compliance/capa`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        return res.json();
    },

    getRootCause: async (payload: {
        siteId: string; siteName: string; piName: string;
        category: string; status: string; categories: Record<string, string>;
    }): Promise<{ summary: string }> => {
        const res = await fetch(`${API_BASE}/compliance/root-cause`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        return res.json();
    },

    smartRoute: async (siteId: string, siteName: string, description: string): Promise<Task> => {
        const res = await fetch(`${API_BASE}/tasks/smart-route`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ siteId, siteName, description })
        });
        if (!res.ok) throw new Error("Failed to auto-route task");
        return res.json();
    }
};

export const simulationEngine = {
    start: (intervalMs?: number) => {
        console.log(`Backend simulation engine connected with interval ${intervalMs}`);
    },
    stop: () => {
        console.log("Backend simulation engine stopped.");
    }
};
