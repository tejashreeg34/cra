
import React, { useEffect, useState } from 'react';
import {
    Calendar,
    MoreHorizontal
} from 'lucide-react';
import { apiClient } from '../api/client';
import type { Visit, Site } from '../types';

const RemoteMonitoring: React.FC = () => {
    const [visits, setVisits] = useState<Visit[]>([]);
    const [sites, setSites] = useState<Site[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            const [v, s] = await Promise.all([apiClient.getVisits(), apiClient.getSites()]);
            setVisits(v);
            setSites(s);
        };
        fetchData();
    }, []);

    const getStatusColor = (status: Visit['status']) => {
        switch (status) {
            case 'Completed': return 'var(--success-color)';
            case 'Scheduled': return 'var(--primary-color)';
            case 'Delayed': return 'var(--warning-color)';
            case 'Missed': return 'var(--danger-color)';
            default: return 'var(--text-secondary)';
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '24px', marginBottom: '4px' }}>Remote Monitoring Console</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Track subject visits and monitor site activities remotely.</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Calendar size={16} />
                        Schedule Monitoring
                    </button>
                </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {sites.map(site => (
                    <div key={site.id} style={{ background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <h3 style={{ fontSize: '16px' }}>{site.name}</h3>
                                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{site.id}</span>
                            </div>
                            <button style={{ background: 'none', color: 'var(--text-secondary)' }}>
                                <MoreHorizontal size={18} />
                            </button>
                        </div>

                        <div style={{ padding: '24px', overflowX: 'auto' }}>
                            <div style={{ display: 'flex', gap: '24px', minWidth: 'max-content', paddingBottom: '12px' }}>
                                {visits.filter(v => v.siteId === site.id).map(visit => (
                                    <div key={visit.id} style={{
                                        minWidth: '200px',
                                        padding: '16px',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        position: 'relative',
                                        background: 'var(--card-bg)'
                                    }}>
                                        <div style={{
                                            position: 'absolute',
                                            top: 0,
                                            left: '16px',
                                            right: '16px',
                                            height: '3px',
                                            backgroundColor: getStatusColor(visit.status),
                                            borderRadius: '0 0 4px 4px'
                                        }}></div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', marginTop: '4px' }}>
                                            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>Subj: {visit.subjectId}</span>
                                            <span style={{ fontSize: '11px', padding: '2px 6px', borderRadius: '4px', backgroundColor: `${getStatusColor(visit.status)}15`, color: getStatusColor(visit.status), fontWeight: 600 }}>
                                                {visit.status}
                                            </span>
                                        </div>
                                        <h4 style={{ fontSize: '14px', marginBottom: '4px' }}>{visit.visitType}</h4>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                                            <Calendar size={12} />
                                            {visit.date}
                                        </div>
                                        {visit.notes && (
                                            <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-color)', fontSize: '12px', color: 'var(--text-secondary)' }}>
                                                {visit.notes}
                                            </div>
                                        )}
                                    </div>
                                ))}
                                {visits.filter(v => v.siteId === site.id).length === 0 && (
                                    <div style={{ padding: '20px', color: 'var(--text-secondary)', fontSize: '14px' }}>No visits recorded for this site.</div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default RemoteMonitoring;
