
import React, { useEffect, useState } from 'react';
import {
    CheckCircle,
    UserPlus,
    ExternalLink,
    MessageSquare,
    History,
    Wand2,
    Loader2
} from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { SidePanel } from '../components/SidePanel';
import { apiClient } from '../api/client';
import type { Task } from '../types';

const Tasks: React.FC = () => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [isPanelOpen, setIsPanelOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isRouting, setIsRouting] = useState(false);
    
    // Modal form state
    const [queryDescription, setQueryDescription] = useState('');
    const [selectedSite, setSelectedSite] = useState('S001|Mount Sinai Medical Center');

    const fetchTasks = async () => {
        const data = await apiClient.getTasks();
        setTasks(data);
    };

    useEffect(() => {
        fetchTasks();
        const interval = setInterval(fetchTasks, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleRowClick = (task: Task) => {
        setSelectedTask(task);
        setIsPanelOpen(true);
    };

    const updateTaskStatus = async (status: Task['status']) => {
        if (!selectedTask) return;
        const updated = await apiClient.updateTask(selectedTask.id, { status });
        setSelectedTask(updated);
        fetchTasks();
    };

    const getPriorityColor = (priority: Task['priority']) => {
        switch (priority) {
            case 'Critical': return 'var(--danger-color)';
            case 'High': return '#F97316';
            case 'Medium': return 'var(--warning-color)';
            default: return 'var(--text-secondary)';
        }
    };

    const handleAutoRoute = async () => {
        if (!queryDescription.trim()) return;
        setIsRouting(true);
        try {
            const [siteId, siteName] = selectedSite.split('|');
            await apiClient.smartRoute(siteId, siteName, queryDescription);
            
            setIsCreateModalOpen(false);
            setQueryDescription('');
            fetchTasks();
        } catch (error) {
            console.error("Failed to classify query:", error);
            alert("Failed to connect to AI routing engine.");
        } finally {
            setIsRouting(false);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '24px', marginBottom: '4px' }}>Task & Query Inbox</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Manage site queries, document reviews, and monitoring actions.</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button 
                        className="btn-primary" 
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                        onClick={() => setIsCreateModalOpen(true)}
                    >
                        <Wand2 size={16} />
                        Smart Routing
                    </button>
                </div>
            </div>

            <div style={{ background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                <DataTable
                    data={tasks}
                    onRowClick={handleRowClick}
                    columns={[
                        { header: 'Type', accessor: (t) => <span style={{ fontWeight: 600 }}>{t.type}</span> },
                        {
                            header: 'Priority', accessor: (t) => (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: getPriorityColor(t.priority) }}></div>
                                    <span style={{ fontWeight: 500 }}>{t.priority}</span>
                                </div>
                            ), sortable: true
                        },
                        { header: 'Due Date', accessor: 'dueDate', sortable: true },
                        {
                            header: 'Status', accessor: (t) => (
                                <span className={`badge badge-${t.status === 'Resolved' ? 'success' : t.status === 'In Progress' ? 'warning' : 'info'}`}>
                                    {t.status}
                                </span>
                            ), sortable: true
                        },
                        { header: 'Site', accessor: 'siteName', sortable: true },
                        { header: 'Assigned To', accessor: 'assignedTo' }
                    ]}
                />
            </div>

            <SidePanel
                isOpen={isPanelOpen}
                onClose={() => setIsPanelOpen(false)}
                title={`Task Detail: ${selectedTask?.id}`}
            >
                {selectedTask && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                        <div style={{ padding: '16px', background: 'var(--bg-color)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                                <span style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Current Status</span>
                                <span className={`badge badge-${selectedTask.status === 'Resolved' ? 'success' : 'info'}`}>{selectedTask.status}</span>
                            </div>
                            <h4 style={{ fontSize: '18px', marginBottom: '8px' }}>{selectedTask.description}</h4>
                            <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Site: {selectedTask.siteName} ({selectedTask.siteId})</p>
                        </div>
                        
                        {selectedTask.aiRoutingReason && (
                            <div style={{ borderLeft: '3px solid var(--primary-color)', padding: '16px', background: 'rgba(0, 123, 255, 0.05)', borderRadius: '0 8px 8px 0' }}>
                                <h5 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary-color)', marginBottom: '8px', fontSize: '14px' }}>
                                    <Wand2 size={16} /> 🤖 AI Routing Summary
                                </h5>
                                <p style={{ fontSize: '13px', lineHeight: '1.5', color: 'var(--text-primary)' }}>
                                    {selectedTask.aiRoutingReason}
                                </p>
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button
                                onClick={() => updateTaskStatus('Resolved')}
                                className="btn-primary"
                                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'var(--success-color)' }}
                            >
                                <CheckCircle size={18} /> Mark Resolved
                            </button>
                            <button className="btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'var(--card-bg)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
                                <UserPlus size={18} /> Reassign
                            </button>
                        </div>

                        <div style={{ padding: '20px 0', borderTop: '1px solid var(--border-color)' }}>
                            <h5 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <MessageSquare size={16} /> Notes & Activity
                            </h5>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {selectedTask.notes.length > 0 ? selectedTask.notes.map((note, i) => (
                                    <div key={i} style={{ padding: '12px', background: 'var(--bg-color)', borderRadius: '8px', fontSize: '14px' }}>
                                        {note}
                                    </div>
                                )) : (
                                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '14px', border: '1px dashed var(--border-color)', borderRadius: '8px' }}>
                                        No notes yet.
                                    </div>
                                )}
                                <textarea
                                    placeholder="Add a note..."
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        minHeight: '80px',
                                        backgroundColor: 'var(--card-bg)',
                                        color: 'var(--text-primary)',
                                        outline: 'none'
                                    }}
                                />
                                <button className="btn-primary" style={{ alignSelf: 'flex-end' }}>Add Note</button>
                            </div>
                        </div>

                        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
                            <h5 style={{ marginBottom: '12px' }}>Related Site Actions</h5>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <button style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px', background: 'var(--bg-color)', borderRadius: '8px', color: 'var(--primary-color)', fontWeight: 500, border: '1px solid var(--border-color)' }}>
                                    <ExternalLink size={16} /> Open Site Profile
                                </button>
                                <button style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px', background: 'var(--bg-color)', borderRadius: '8px', color: 'var(--primary-color)', fontWeight: 500, border: '1px solid var(--border-color)' }}>
                                    <History size={16} /> Audit Trail
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </SidePanel>
            
            {isCreateModalOpen && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000
                }}>
                    <div style={{ background: 'var(--card-bg)', padding: '32px', borderRadius: '12px', width: '500px', boxShadow: 'var(--shadow-md)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                            <Wand2 size={24} color="var(--primary-color)" />
                            <h2 style={{ fontSize: '20px', margin: 0 }}>Smart Query Routing</h2>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '14px' }}>
                            Describe the issue. CRA.AI will classify the query, assign priority, and route it to the correct department automatically.
                        </p>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '14px', marginBottom: '6px', fontWeight: 500 }}>Originating Site</label>
                                <select 
                                    value={selectedSite}
                                    onChange={(e) => setSelectedSite(e.target.value)}
                                    style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)' }}
                                >
                                    <option value="S001|Mount Sinai Medical Center">Mount Sinai Medical Center (S001)</option>
                                    <option value="S002|Mayo Clinic">Mayo Clinic (S002)</option>
                                    <option value="S003|Johns Hopkins Hospital">Johns Hopkins Hospital (S003)</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '14px', marginBottom: '6px', fontWeight: 500 }}>Query Description</label>
                                <textarea 
                                    value={queryDescription}
                                    onChange={(e) => setQueryDescription(e.target.value)}
                                    placeholder="e.g., 'Is a patient with a history of high blood pressure eligible for the study?'" 
                                    style={{ width: '100%', height: '100px', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-primary)', resize: 'none' }} 
                                />
                            </div>
                            
                            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                                <button 
                                    className="btn-primary" 
                                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }} 
                                    onClick={handleAutoRoute}
                                    disabled={isRouting}
                                >
                                    {isRouting ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}
                                    {isRouting ? 'Routing via AI...' : 'Auto-Route & Create'}
                                </button>
                                <button 
                                    style={{ flex: 1, border: '1px solid var(--border-color)', background: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 500, color: 'var(--text-primary)' }} 
                                    onClick={() => setIsCreateModalOpen(false)}
                                    disabled={isRouting}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Tasks;
