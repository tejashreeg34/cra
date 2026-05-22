
import React, { useState } from 'react';
import {
    Bell,
    Clock,
    ChevronRight,
    Mail,
    Phone,
    UserPlus
} from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { SidePanel } from '../components/SidePanel';

// Mock data for initial UI before API integration
const mockCandidates = [
    { id: 1, name: 'Alice Smith', contact: 'alice@example.com', role: 'Clinical Researcher', status: 'Applied', croName: 'CRO Alpha', lastActivity: '2 hours ago', hasReminder: true },
    { id: 2, name: 'Bob Johnson', contact: '555-0102', role: 'Data Analyst', status: 'Shortlisted', croName: 'CRO Alpha', lastActivity: '1 day ago', hasReminder: false },
    { id: 3, name: 'Charlie Brown', contact: 'charlie@example.com', role: 'Nurse Practitioner', status: 'Interview Scheduled', croName: 'CRO Alpha', lastActivity: '3 hours ago', hasReminder: true },
];

const Candidates: React.FC = () => {
    const [candidates] = useState(mockCandidates);
    const [selectedCandidate, setSelectedCandidate] = useState<any>(null);
    const [isPanelOpen, setIsPanelOpen] = useState(false);

    const handleRowClick = (candidate: any) => {
        setSelectedCandidate(candidate);
        setIsPanelOpen(true);
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '24px', marginBottom: '4px' }}>Candidate Management</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Track and manage job applicants across the recruitment funnel.</p>
                </div>
                <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <UserPlus size={16} />
                    Add New Candidate
                </button>
            </div>

            <div style={{ background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                <DataTable
                    data={candidates}
                    onRowClick={handleRowClick}
                    columns={[
                        {
                            header: 'Name', accessor: (c) => (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700 }}>
                                        {c.name.charAt(0)}
                                    </div>
                                    <span style={{ fontWeight: 600 }}>{c.name}</span>
                                    {c.hasReminder && <Bell size={14} color="var(--warning-color)" fill="var(--warning-color)" style={{ opacity: 0.8 }} />}
                                </div>
                            )
                        },
                        { header: 'Role', accessor: 'role' },
                        { header: 'Contact', accessor: 'contact' },
                        {
                            header: 'Status', accessor: (c) => (
                                <span className={`badge badge-${c.status === 'Applied' ? 'info' :
                                    c.status === 'Shortlisted' ? 'warning' :
                                        c.status === 'Selected' ? 'success' : 'danger'
                                    }`}>
                                    {c.status}
                                </span>
                            )
                        },
                        { header: 'Last Activity', accessor: 'lastActivity' },
                        { header: '', accessor: () => <ChevronRight size={18} color="var(--text-secondary)" /> }
                    ]}
                />
            </div>

            <SidePanel
                isOpen={isPanelOpen}
                onClose={() => setIsPanelOpen(false)}
                title="Candidate Profile"
            >
                {selectedCandidate && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                        <div style={{ textAlign: 'center', padding: '20px 0' }}>
                            <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', fontWeight: 700, margin: '0 auto 16px' }}>
                                {selectedCandidate.name.charAt(0)}
                            </div>
                            <h2 style={{ fontSize: '20px', marginBottom: '4px' }}>{selectedCandidate.name}</h2>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{selectedCandidate.role}</p>
                        </div>

                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button className="btn-primary" style={{ flex: 1, backgroundColor: 'var(--success-color)' }}>Schedule Reminder</button>
                            <button className="btn-primary" style={{ flex: 1, backgroundColor: 'var(--primary-color)' }}>Update Status</button>
                        </div>

                        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
                            <h4 style={{ fontSize: '14px', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '16px' }}>Contact Information</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px' }}>
                                    <Mail size={16} color="var(--text-secondary)" /> {selectedCandidate.contact}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px' }}>
                                    <Phone size={16} color="var(--text-secondary)" /> 555-0199
                                </div>
                            </div>
                        </div>

                        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <h4 style={{ fontSize: '14px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Activity Timeline</h4>
                                <Clock size={16} color="var(--text-secondary)" />
                            </div>
                            <div style={{ position: 'relative', paddingLeft: '24px', borderLeft: '2px solid var(--border-color)', marginLeft: '8px' }}>
                                <div style={{ marginBottom: '20px', position: 'relative' }}>
                                    <div style={{ position: 'absolute', left: '-31px', top: '0', width: '12px', height: '12px', borderRadius: '50%', background: 'var(--primary-color)' }}></div>
                                    <div style={{ fontSize: '14px', fontWeight: 600 }}>Status Changed to {selectedCandidate.status}</div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Today, 2:30 PM by {selectedCandidate.croName}</div>
                                </div>
                                <div style={{ marginBottom: '20px', position: 'relative' }}>
                                    <div style={{ position: 'absolute', left: '-31px', top: '0', width: '12px', height: '12px', borderRadius: '50%', background: 'var(--border-color)' }}></div>
                                    <div style={{ fontSize: '14px' }}>Scheduled Follow-up Call</div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Yesterday, 10:00 AM</div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </SidePanel>
        </div>
    );
};

export default Candidates;
