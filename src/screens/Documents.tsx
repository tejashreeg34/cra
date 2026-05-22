
import React, { useEffect, useState } from 'react';
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    MoreVertical,
    Upload
} from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { apiClient } from '../api/client';
import type { Document } from '../types';

const Documents: React.FC = () => {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [filter, setFilter] = useState<string>('All');
    const [isModalOpen, setIsModalOpen] = useState(false);

    const fetchDocs = async () => {
        const data = await apiClient.getDocuments();
        setDocuments(data);
    };

    useEffect(() => {
        fetchDocs();
        const interval = setInterval(fetchDocs, 5000);
        return () => clearInterval(interval);
    }, []);

    const filteredDocs = documents.filter(doc => {
        if (filter === 'All') return true;
        return doc.status === filter;
    });

    const getStatusIcon = (status: Document['status']) => {
        switch (status) {
            case 'Verified': return <CheckCircle2 size={16} color="var(--success-color)" />;
            case 'Missing': return <AlertCircle size={16} color="var(--danger-color)" />;
            case 'Expired': return <Clock size={16} color="var(--warning-color)" />;
            case 'Pending Review': return <Clock size={16} color="var(--primary-color)" />;
            default: return null;
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '24px', marginBottom: '4px' }}>eTMF Document Management</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Electronic Trial Master File repository for site essential documents.</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => setIsModalOpen(true)}>
                        <Upload size={16} />
                        Upload Document
                    </button>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
                {['All', 'Verified', 'Missing', 'Expired', 'Pending Review'].map(f => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        style={{
                            padding: '8px 16px',
                            borderRadius: '20px',
                            fontSize: '14px',
                            border: '1px solid var(--border-color)',
                            background: filter === f ? 'var(--primary-color)' : 'var(--card-bg)',
                            color: filter === f ? 'white' : 'var(--text-secondary)',
                            fontWeight: 500
                        }}
                    >
                        {f}
                    </button>
                ))}
            </div>

            <div style={{ background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                <DataTable
                    data={filteredDocs}
                    columns={[
                        { header: 'Document Type', accessor: (d) => <span style={{ fontWeight: 600 }}>{d.type}</span>, sortable: true },
                        { header: 'Site', accessor: 'siteName', sortable: true },
                        {
                            header: 'Status', accessor: (d) => (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    {getStatusIcon(d.status)}
                                    <span className={`badge badge-${d.status === 'Verified' ? 'success' : d.status === 'Missing' ? 'danger' : d.status === 'Expired' ? 'warning' : 'info'}`}>
                                        {d.status}
                                    </span>
                                </div>
                            ), sortable: true
                        },
                        { header: 'Expiry Date', accessor: (d) => d.expiryDate || 'N/A', sortable: true },
                        { header: 'Version', accessor: 'version' },
                        {
                            header: 'Actions', accessor: () => (
                                <button style={{ background: 'none', color: 'var(--text-secondary)' }}>
                                    <MoreVertical size={18} />
                                </button>
                            )
                        }
                    ]}
                />
            </div>

            {isModalOpen && (
                <div style={{
                    position: 'fixed',
                    top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 2000
                }}>
                    <div style={{ background: 'var(--card-bg)', padding: '32px', borderRadius: '12px', width: '450px', boxShadow: 'var(--shadow-md)' }}>
                        <h3 style={{ marginBottom: '20px' }}>Upload eTMF Document</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '14px', marginBottom: '6px', fontWeight: 500 }}>Select Site</label>
                                <select style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)' }}>
                                    <option>Mount Sinai Medical Center (S001)</option>
                                    <option>Mayo Clinic (S002)</option>
                                    <option>Johns Hopkins Hospital (S003)</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '14px', marginBottom: '6px', fontWeight: 500 }}>Document Type</label>
                                <input type="text" placeholder="e.g. CV, GCP Certificate" style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-color)' }} />
                            </div>
                            <div style={{ border: '2px dashed var(--border-color)', padding: '40px', borderRadius: '8px', textAlign: 'center', cursor: 'pointer' }}>
                                <Upload size={32} style={{ color: 'var(--text-secondary)', marginBottom: '12px' }} />
                                <div style={{ fontSize: '14px' }}>Click or drag file to upload</div>
                                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>PDF, PNG, JPG (Max 10MB)</div>
                            </div>
                            <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                                <button className="btn-primary" style={{ flex: 1 }} onClick={() => setIsModalOpen(false)}>Confirm Upload</button>
                                <button style={{ flex: 1, border: '1px solid var(--border-color)', background: 'none' }} onClick={() => setIsModalOpen(false)}>Cancel</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Documents;
