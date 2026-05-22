
import React, { useState } from 'react';
import {
    Plus,
    Mail,
    Search,
    Settings
} from 'lucide-react';

const initialPipeline = {
    Applied: [
        { id: '1', name: 'Alice Smith', role: 'Clinical Researcher', contact: 'alice@example.com' },
        { id: '4', name: 'David Wilson', role: 'Nurse Practitioner', contact: 'david@example.com' }
    ],
    Shortlisted: [
        { id: '2', name: 'Bob Johnson', role: 'Data Analyst', contact: '555-0102' }
    ],
    'Interview Scheduled': [
        { id: '3', name: 'Charlie Brown', role: 'Nurse Practitioner', contact: 'charlie@example.com' }
    ],
    Offered: [],
    Selected: [],
    Rejected: []
};

const Pipeline: React.FC = () => {
    const [pipeline] = useState(initialPipeline);

    const stages = Object.keys(pipeline);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', height: 'calc(100vh - 120px)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '24px', marginBottom: '4px' }}>Hiring Pipeline</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Visualize and manage candidate progression through stages.</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ position: 'relative' }}>
                        <Search size={16} style={{ position: 'absolute', left: '12px', top: '10px', color: 'var(--text-secondary)' }} />
                        <input type="text" placeholder="Filter by Job Role" style={{ padding: '8px 12px 8px 36px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--card-bg)', fontSize: '14px' }} />
                    </div>
                    <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--card-bg)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
                        <Settings size={16} /> Filters
                    </button>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '20px', flex: 1 }}>
                {stages.map(stage => (
                    <div key={stage} style={{ minWidth: '300px', flex: '0 0 300px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                            <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>{stage}</h3>
                            <span style={{ fontSize: '12px', fontWeight: 700, background: 'var(--border-color)', padding: '2px 8px', borderRadius: '10px' }}>
                                {(pipeline as any)[stage].length}
                            </span>
                        </div>
                        <div style={{ flex: 1, background: 'rgba(0,0,0,0.02)', borderRadius: '12px', border: '1px dashed var(--border-color)', padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {(pipeline as any)[stage].map((candidate: any) => (
                                <div key={candidate.id} style={{ background: 'var(--card-bg)', borderRadius: '8px', padding: '16px', border: '1px solid var(--border-color)', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', cursor: 'grab' }}>
                                    <h4 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '4px' }}>{candidate.name}</h4>
                                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>{candidate.role}</div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                                            <Mail size={12} /> {candidate.contact}
                                        </div>
                                        <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '8px', paddingTop: '8px', fontSize: '11px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                                            Last active: 2 hours ago
                                        </div>
                                    </div>
                                </div>
                            ))}
                            <button style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px dashed var(--border-color)', background: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                <Plus size={16} /> Add Candidate
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Pipeline;
