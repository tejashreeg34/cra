
import React, { useEffect, useState } from 'react';
import {
    CheckCircle, FileText,
    AlertTriangle, ShieldAlert,
    Brain, ClipboardCheck, Loader2
} from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { SidePanel } from '../components/SidePanel';
import { apiClient } from '../api/client';
import type { Discrepancy } from '../types';

interface AiAnalysis {
    classification: string;
    cause: string;
    recommendation: string;
    impact: string;
    impactScore: number;
}

const classificationColors: Record<string, string> = {
    'Data Entry Error':           '#3B82F6',
    'Systemic Issue':             '#F97316',
    'Protocol Misunderstanding':  '#8B5CF6',
    'Fraud Risk':                 '#EF4444',
};

const impactColor = (impact: string) => {
    switch (impact) {
        case 'Critical': return '#EF4444';
        case 'High':     return '#F97316';
        case 'Medium':   return '#F59E0B';
        default:         return '#10B981';
    }
};

const SDVReport: React.FC = () => {
    const [data, setData]     = useState<Discrepancy[]>([]);
    const [filter, setFilter] = useState<'All' | 'Open' | 'Resolved' | 'Escalated'>('All');

    // Side panel state
    const [selected, setSelected]     = useState<Discrepancy | null>(null);
    const [isPanelOpen, setIsPanelOpen] = useState(false);
    const [analysis, setAnalysis]     = useState<AiAnalysis | null>(null);
    const [analysing, setAnalysing]   = useState(false);

    // Cache so we don't re-call API for the same discrepancy
    const analysisCache = React.useRef<Record<string, AiAnalysis>>({});

    const fetchData = async () => {
        const records = await apiClient.getDiscrepancies();
        setData(records);
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleRowClick = async (disc: Discrepancy) => {
        setSelected(disc);
        setIsPanelOpen(true);
        setAnalysis(null);

        if (analysisCache.current[disc.id]) {
            setAnalysis(analysisCache.current[disc.id]);
            return;
        }

        setAnalysing(true);
        try {
            const result = await apiClient.analyseSDV({
                discrepancyId: disc.id,
                siteName:      disc.siteName,
                fieldName:     disc.fieldName,
                sourceValue:   disc.sourceValue,
                crfValue:      disc.crfValue,
                status:        disc.status,
            });
            analysisCache.current[disc.id] = result;
            setAnalysis(result);
        } catch {
            setAnalysis({
                classification: 'Data Entry Error',
                cause:          'Unable to connect to AI engine. Manual review required.',
                recommendation: '1. Review source document manually.\n2. Compare with CRF entry.\n3. Raise query if discrepancy confirmed.',
                impact:         'Medium',
                impactScore:    50,
            });
        } finally {
            setAnalysing(false);
        }
    };

    const handleResolve = async (id: string) => {
        await apiClient.resolveSDV(id);
        fetchData();
    };

    const filteredData = data.filter(d => filter === 'All' || d.status === filter);

    const openCount     = data.filter(d => d.status === 'Open').length;
    const escalatedCount = data.filter(d => d.status === 'Escalated').length;
    const resolvedCount = data.filter(d => d.status === 'Resolved').length;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '24px', marginBottom: '4px' }}>AI-Powered SDV Report</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        Source Data Verification — Click any discrepancy for instant AI root-cause analysis & resolution plan.
                    </p>
                </div>
                <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--card-bg)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
                    <FileText size={16} /> Export Audit Trail
                </button>
            </div>

            {/* Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                {[
                    { label: 'Open Discrepancies',   count: openCount,      color: '#F59E0B', icon: <AlertTriangle size={22} /> },
                    { label: 'Escalated',            count: escalatedCount, color: '#EF4444', icon: <ShieldAlert size={22} /> },
                    { label: 'Resolved',             count: resolvedCount,  color: '#10B981', icon: <CheckCircle size={22} /> },
                ].map(card => (
                    <div key={card.label} style={{
                        background: 'var(--card-bg)', borderRadius: '12px',
                        border: `1px solid ${card.color}30`, padding: '20px',
                        display: 'flex', alignItems: 'center', gap: '16px'
                    }}>
                        <div style={{ background: `${card.color}15`, padding: '12px', borderRadius: '10px', color: card.color }}>
                            {card.icon}
                        </div>
                        <div>
                            <div style={{ fontSize: '28px', fontWeight: 800, color: card.color }}>{card.count}</div>
                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>{card.label}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filter Pills */}
            <div style={{ display: 'flex', gap: '10px' }}>
                {(['All', 'Open', 'Escalated', 'Resolved'] as const).map(f => (
                    <button key={f} onClick={() => setFilter(f)} style={{
                        padding: '8px 18px', borderRadius: '20px', fontSize: '14px',
                        border: '1px solid var(--border-color)', cursor: 'pointer',
                        background: filter === f ? 'var(--primary-color)' : 'var(--card-bg)',
                        color:      filter === f ? 'white' : 'var(--text-secondary)',
                        fontWeight: 500, transition: 'all 0.2s'
                    }}>{f}</button>
                ))}
            </div>

            {/* Table */}
            <div style={{ background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                <DataTable
                    data={filteredData}
                    onRowClick={handleRowClick}
                    columns={[
                        { header: 'Site', accessor: 'siteName', sortable: true },
                        { header: 'Field Name', accessor: (d) => <span style={{ fontWeight: 600 }}>{d.fieldName}</span> },
                        { header: 'Source Value', accessor: (d) => <span style={{ color: 'var(--danger-color)', fontWeight: 500 }}>{d.sourceValue}</span> },
                        { header: 'CRF Value',    accessor: (d) => <span style={{ color: 'var(--success-color)', fontWeight: 500 }}>{d.crfValue}</span> },
                        {
                            header: 'Status', sortable: true,
                            accessor: (d) => (
                                <span className={`badge badge-${d.status === 'Resolved' ? 'success' : d.status === 'Escalated' ? 'danger' : 'warning'}`}>
                                    {d.status}
                                </span>
                            )
                        },
                        { header: 'Created', accessor: (d) => new Date(d.createdAt).toLocaleDateString() },
                        {
                            header: 'Action',
                            accessor: (d) => d.status !== 'Resolved' ? (
                                <button onClick={(e) => { e.stopPropagation(); handleResolve(d.id); }}
                                    className="btn-primary"
                                    style={{ fontSize: '12px', padding: '4px 10px' }}>
                                    Resolve
                                </button>
                            ) : <CheckCircle size={18} color="var(--success-color)" />
                        }
                    ]}
                />
            </div>

            {/* ── AI Analysis Side Panel ── */}
            <SidePanel
                isOpen={isPanelOpen}
                onClose={() => setIsPanelOpen(false)}
                title={`SDV Analysis: ${selected?.fieldName}`}
            >
                {selected && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                        {/* Discrepancy Detail Card */}
                        <div style={{ padding: '16px', background: 'var(--bg-color)', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '12px' }}>
                                Discrepancy Detail
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '3px' }}>Source Document</div>
                                    <div style={{ fontWeight: 700, color: '#EF4444', fontSize: '15px' }}>{selected.sourceValue}</div>
                                </div>
                                <div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '3px' }}>CRF / EDC Entry</div>
                                    <div style={{ fontWeight: 700, color: '#10B981', fontSize: '15px' }}>{selected.crfValue}</div>
                                </div>
                            </div>
                            <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)' }}>
                                <span>📍 {selected.siteName}</span>
                                <span className={`badge badge-${selected.status === 'Resolved' ? 'success' : selected.status === 'Escalated' ? 'danger' : 'warning'}`}>
                                    {selected.status}
                                </span>
                            </div>
                        </div>

                        {/* AI Analysis Section */}
                        <div style={{ borderLeft: '3px solid var(--primary-color)', paddingLeft: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                                <Brain size={18} color="var(--primary-color)" />
                                <span style={{ fontWeight: 700, fontSize: '14px' }}>🤖 AI SDV Analysis</span>
                            </div>

                            {analysing ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    {[80, 60, 90, 50].map((w, i) => (
                                        <div key={i} style={{ height: '20px', width: `${w}%`, background: 'var(--border-color)', borderRadius: '4px', opacity: 0.6, animation: 'pulse 1.5s ease infinite' }} />
                                    ))}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
                                        <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} />
                                        Analysing discrepancy with AI…
                                    </div>
                                </div>
                            ) : analysis && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

                                    {/* Classification Badge + Impact Score */}
                                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                                        <span style={{
                                            background: `${classificationColors[analysis.classification] ?? '#6B7280'}20`,
                                            color: classificationColors[analysis.classification] ?? '#6B7280',
                                            padding: '5px 12px', borderRadius: '20px', fontWeight: 700, fontSize: '12px',
                                            border: `1px solid ${classificationColors[analysis.classification] ?? '#6B7280'}40`
                                        }}>
                                            {analysis.classification}
                                        </span>
                                        <span style={{
                                            background: `${impactColor(analysis.impact)}20`,
                                            color: impactColor(analysis.impact),
                                            padding: '5px 12px', borderRadius: '20px', fontWeight: 700, fontSize: '12px',
                                            border: `1px solid ${impactColor(analysis.impact)}40`
                                        }}>
                                            {analysis.impact} Impact
                                        </span>
                                    </div>

                                    {/* Impact Score Gauge */}
                                    <div style={{ padding: '14px', background: 'var(--bg-color)', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Data Integrity Risk</span>
                                            <span style={{ fontWeight: 800, fontSize: '18px', color: impactColor(analysis.impact) }}>{analysis.impactScore}<span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 400 }}>/100</span></span>
                                        </div>
                                        <div style={{ height: '8px', background: 'var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
                                            <div style={{
                                                height: '100%', borderRadius: '4px',
                                                width: `${analysis.impactScore}%`,
                                                background: `linear-gradient(90deg, #10B981, ${impactColor(analysis.impact)})`,
                                                transition: 'width 1s ease'
                                            }} />
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px', fontSize: '10px', color: 'var(--text-secondary)' }}>
                                            <span>Low Risk</span><span>Critical Risk</span>
                                        </div>
                                    </div>

                                    {/* Root Cause */}
                                    <div style={{ padding: '14px', background: 'rgba(239,68,68,0.05)', borderRadius: '10px', border: '1px solid rgba(239,68,68,0.15)' }}>
                                        <div style={{ fontSize: '11px', fontWeight: 700, color: '#EF4444', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>
                                            Root Cause
                                        </div>
                                        <p style={{ fontSize: '13px', lineHeight: '1.6', margin: 0 }}>{analysis.cause}</p>
                                    </div>

                                    {/* Resolution Steps */}
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                                            <ClipboardCheck size={15} color="var(--primary-color)" />
                                            <span style={{ fontSize: '13px', fontWeight: 700 }}>AI Resolution Steps</span>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            {analysis.recommendation.split('\n').filter(l => l.trim()).map((step, i) => (
                                                <div key={i} style={{
                                                    display: 'flex', gap: '10px', alignItems: 'flex-start',
                                                    padding: '10px 12px', background: 'var(--bg-color)',
                                                    borderRadius: '8px', border: '1px solid var(--border-color)'
                                                }}>
                                                    <div style={{
                                                        minWidth: '22px', height: '22px', borderRadius: '50%',
                                                        background: 'var(--primary-color)', color: 'white',
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        fontSize: '11px', fontWeight: 700, flexShrink: 0
                                                    }}>{i + 1}</div>
                                                    <span style={{ fontSize: '13px', lineHeight: '1.5' }}>
                                                        {step.replace(/^\d+\.\s*/, '')}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div style={{ display: 'flex', gap: '10px', paddingTop: '4px' }}>
                                        <button className="btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '13px' }}>
                                            <ClipboardCheck size={15} /> Create Resolution Task
                                        </button>
                                        {selected.status !== 'Resolved' && (
                                            <button onClick={() => handleResolve(selected.id)}
                                                style={{ flex: 1, border: '1px solid var(--success-color)', background: 'rgba(16,185,129,0.1)', color: 'var(--success-color)', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                                <CheckCircle size={15} /> Mark Resolved
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </SidePanel>

            <style>{`
                @keyframes spin  { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                @keyframes pulse { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
            `}</style>
        </div>
    );
};

export default SDVReport;
