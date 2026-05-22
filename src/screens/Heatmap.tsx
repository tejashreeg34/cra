
import React, { useEffect, useState, useRef } from 'react';
import {
    AlertTriangle, CheckCircle2, ShieldAlert,
    Loader2, Wand2, X, TrendingDown, TrendingUp, Minus,
    ClipboardList, Target
} from 'lucide-react';
import { apiClient } from '../api/client';
import type { ComplianceEntry, Site } from '../types';

interface CategoryTooltip {
    visible: boolean;
    x: number;
    y: number;
    summary: string;
    loading: boolean;
    category: string;
    status: string;
}

interface CapaModal {
    open: boolean;
    siteName: string;
    piName: string;
    category: string;
    status: string;
    capa: string;
    riskScore: number;
    loading: boolean;
    siteId: string;
    categories: Record<string, string>;
}

const getRiskLabel = (score: number) => {
    if (score >= 80) return { label: 'Low Risk', color: '#10B981', Icon: TrendingUp };
    if (score >= 50) return { label: 'Moderate Risk', color: '#F59E0B', Icon: Minus };
    return { label: 'High Risk', color: '#EF4444', Icon: TrendingDown };
};

const Heatmap: React.FC = () => {
    const [data, setData] = useState<ComplianceEntry[]>([]);
    const [sites, setSites] = useState<Site[]>([]);
    const [riskScores, setRiskScores] = useState<Record<string, number>>({});
    const [loadingScores, setLoadingScores] = useState(false);

    const [tooltip, setTooltip] = useState<CategoryTooltip>({
        visible: false, x: 0, y: 0, summary: '', loading: false, category: '', status: ''
    });
    const tooltipTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const tooltipCache = useRef<Record<string, string>>({});

    const [capa, setCapa] = useState<CapaModal>({
        open: false, siteName: '', piName: '', category: '', status: '',
        capa: '', riskScore: 0, loading: false, siteId: '', categories: {}
    });

    const categories = [
        { id: 'protocol', label: 'Protocol' },
        { id: 'sdv',      label: 'SDV'      },
        { id: 'documents',label: 'Documents' },
        { id: 'visits',   label: 'Visits'   },
        { id: 'ae_sae',   label: 'AE/SAE'  },
    ] as const;

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Compliant': return '#10B981';
            case 'Warning':   return '#F59E0B';
            case 'Critical':  return '#EF4444';
            default:          return '#E2E8F0';
        }
    };

    const getPiName = (siteId: string) =>
        sites.find(s => s.id === siteId)?.piName ?? 'Site PI';

    /* ── Fetch compliance + sites ── */
    useEffect(() => {
        const load = async () => {
            const [comp, siteList] = await Promise.all([
                apiClient.getCompliance(),
                apiClient.getSites()
            ]);
            setData(comp);
            setSites(siteList);
        };
        load();
        const iv = setInterval(load, 8000);
        return () => clearInterval(iv);
    }, []);

    /* ── Compute predicted risk scores for every site ── */
    useEffect(() => {
        if (data.length === 0 || sites.length === 0) return;
        const computeScores = async () => {
            setLoadingScores(true);
            const scores: Record<string, number> = {};
            await Promise.all(data.map(async entry => {
                const piName = getPiName(entry.siteId);
                const worstCat = (Object.entries(entry.categories) as [string, string][])
                    .find(([, v]) => v === 'Critical')?.[0] ??
                    (Object.entries(entry.categories) as [string, string][])
                    .find(([, v]) => v === 'Warning')?.[0] ?? 'Protocol';
                const worstStatus = entry.categories[worstCat as keyof typeof entry.categories];
                try {
                    const res = await apiClient.generateCapa({
                        siteId: entry.siteId,
                        siteName: entry.siteName,
                        piName,
                        category: worstCat,
                        status: worstStatus,
                        categories: entry.categories as Record<string, string>
                    });
                    scores[entry.siteId] = res.risk_score;
                } catch {
                    // simple fallback score
                    const scoreMap: Record<string, number> = { Critical: 0, Warning: 50, Compliant: 100 };
                    const vals = Object.values(entry.categories).map(v => scoreMap[v] ?? 50);
                    scores[entry.siteId] = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
                }
            }));
            setRiskScores(scores);
            setLoadingScores(false);
        };
        computeScores();
    }, [data, sites]);

    /* ── Hover root-cause tooltip ── */
    const handleCellHover = (
        e: React.MouseEvent<HTMLDivElement>,
        entry: ComplianceEntry,
        catId: string,
        catLabel: string,
        status: string
    ) => {
        if (status === 'Compliant') return;
        const rect = e.currentTarget.getBoundingClientRect();
        const cacheKey = `${entry.siteId}_${catId}_${status}`;

        if (tooltipTimeout.current) clearTimeout(tooltipTimeout.current);

        if (tooltipCache.current[cacheKey]) {
            setTooltip({
                visible: true, x: rect.left + rect.width / 2,
                y: rect.top - 8, summary: tooltipCache.current[cacheKey],
                loading: false, category: catLabel, status
            });
            return;
        }

        setTooltip({
            visible: true, x: rect.left + rect.width / 2,
            y: rect.top - 8, summary: '',
            loading: true, category: catLabel, status
        });

        tooltipTimeout.current = setTimeout(async () => {
            try {
                const res = await apiClient.getRootCause({
                    siteId: entry.siteId,
                    siteName: entry.siteName,
                    piName: getPiName(entry.siteId),
                    category: catLabel,
                    status,
                    categories: entry.categories as Record<string, string>
                });
                tooltipCache.current[cacheKey] = res.summary;
                setTooltip(prev => ({ ...prev, summary: res.summary, loading: false }));
            } catch {
                setTooltip(prev => ({ ...prev, summary: `${catLabel} requires review.`, loading: false }));
            }
        }, 400);
    };

    const handleCellLeave = () => {
        if (tooltipTimeout.current) clearTimeout(tooltipTimeout.current);
        setTooltip(prev => ({ ...prev, visible: false }));
    };

    /* ── Click → CAPA modal ── */
    const handleCellClick = async (
        entry: ComplianceEntry,
        _catId: string,
        catLabel: string,
        status: string
    ) => {
        if (status === 'Compliant') return;
        const piName = getPiName(entry.siteId);
        setCapa({
            open: true, siteName: entry.siteName, piName, siteId: entry.siteId,
            category: catLabel, status, capa: '', riskScore: 0, loading: true,
            categories: entry.categories as Record<string, string>
        });
        try {
            const res = await apiClient.generateCapa({
                siteId: entry.siteId,
                siteName: entry.siteName,
                piName,
                category: catLabel,
                status,
                categories: entry.categories as Record<string, string>
            });
            setCapa(prev => ({ ...prev, capa: res.capa, riskScore: res.risk_score, loading: false }));
        } catch {
            setCapa(prev => ({
                ...prev,
                capa: `1. Review ${catLabel} compliance for ${entry.siteName}.\n2. Contact ${piName}.\n3. Submit CAPA within 5 days.`,
                riskScore: 30,
                loading: false
            }));
        }
    };

    const criticalCount = data.filter(d =>
        Object.values(d.categories).some(v => v === 'Critical')
    ).length;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '24px', marginBottom: '4px' }}>AI-Powered Compliance Heatmap</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        Predictive risk monitoring across all trial sites. Hover cells for root-cause · Click red/yellow for AI CAPA plan.
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    {[
                        { color: '#10B981', label: 'Compliant' },
                        { color: '#F59E0B', label: 'Warning'   },
                        { color: '#EF4444', label: 'Critical'  },
                    ].map(l => (
                        <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px',
                            padding: '8px 12px', background: 'var(--card-bg)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                            <div style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: l.color }} />
                            {l.label}
                        </div>
                    ))}
                </div>
            </div>

            {/* Predicted Risk Score Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                {data.map(entry => {
                    const score = riskScores[entry.siteId];
                    const { label, color, Icon } = score !== undefined
                        ? getRiskLabel(score)
                        : { label: 'Calculating…', color: 'var(--text-secondary)', Icon: Loader2 };
                    return (
                        <div key={entry.siteId} style={{
                            background: 'var(--card-bg)', borderRadius: '12px',
                            border: `1px solid ${color}40`, padding: '16px',
                            display: 'flex', flexDirection: 'column', gap: '8px'
                        }}>
                            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                Predicted Risk
                            </div>
                            <div style={{ fontWeight: 700, fontSize: '15px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {entry.siteName.split(' ').slice(0, 2).join(' ')}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ fontSize: '28px', fontWeight: 800, color }}>
                                    {score !== undefined ? `${score}` : '—'}
                                    {score !== undefined && <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 400 }}>/100</span>}
                                </div>
                                {loadingScores && score === undefined
                                    ? <Loader2 size={20} color="var(--text-secondary)" style={{ animation: 'spin 1s linear infinite' }} />
                                    : <Icon size={24} color={color} />
                                }
                            </div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color, background: `${color}15`, padding: '4px 8px', borderRadius: '4px', textAlign: 'center' }}>
                                {label}
                            </div>
                            {/* Mini progress bar */}
                            <div style={{ height: '4px', background: 'var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${score ?? 0}%`, background: color, transition: 'width 1s ease', borderRadius: '4px' }} />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Heatmap Table */}
            <div className="table-container" style={{ background: 'var(--card-bg)' }}>
                <table style={{ borderSpacing: 0 }}>
                    <thead>
                        <tr>
                            <th style={{ width: '220px', background: 'var(--bg-color)', position: 'sticky', left: 0, zIndex: 10 }}>Site Name</th>
                            {categories.map(cat => (
                                <th key={cat.id} style={{ textAlign: 'center' }}>{cat.label}</th>
                            ))}
                            <th style={{ textAlign: 'center' }}>Predicted Risk Score</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map(entry => {
                            const score = riskScores[entry.siteId];
                            const { color: scoreColor } = score !== undefined ? getRiskLabel(score) : { color: 'var(--text-secondary)' };
                            return (
                                <tr key={entry.siteId}>
                                    <td style={{ fontWeight: 600, borderRight: '1px solid var(--border-color)', background: 'var(--card-bg)', position: 'sticky', left: 0, zIndex: 9 }}>
                                        <div style={{ fontSize: '14px' }}>{entry.siteName}</div>
                                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>{getPiName(entry.siteId)}</div>
                                    </td>

                                    {categories.map((_cat, _catIdx) => { const cat = _cat;
                                        const status = entry.categories[cat.id];
                                        const isClickable = status !== 'Compliant';
                                        return (
                                            <td key={cat.id} style={{ padding: '8px', textAlign: 'center' }}>
                                                <div
                                                    onMouseEnter={e => handleCellHover(e, entry, cat.id, cat.label, status)}
                                                    onMouseLeave={handleCellLeave}
                                                    onClick={() => handleCellClick(entry, cat.id, cat.label, status)}
                                                    style={{
                                                        height: '44px', width: '100%', maxWidth: '120px', margin: '0 auto',
                                                        backgroundColor: getStatusColor(status),
                                                        borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        color: 'white', transition: 'transform 0.18s, box-shadow 0.18s',
                                                        cursor: isClickable ? 'pointer' : 'default',
                                                        boxShadow: isClickable ? '0 2px 6px rgba(0,0,0,0.15)' : 'none'
                                                    }}
                                                    onMouseOver={e => {
                                                        if (isClickable) {
                                                            (e.currentTarget as HTMLDivElement).style.transform = 'scale(1.08)';
                                                            (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 14px rgba(0,0,0,0.3)';
                                                        }
                                                    }}
                                                    onMouseOut={e => {
                                                        (e.currentTarget as HTMLDivElement).style.transform = 'scale(1)';
                                                        (e.currentTarget as HTMLDivElement).style.boxShadow = isClickable ? '0 2px 6px rgba(0,0,0,0.15)' : 'none';
                                                    }}
                                                >
                                                    {status === 'Critical' ? <ShieldAlert size={18} /> : status === 'Warning' ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
                                                </div>
                                            </td>
                                        );
                                    })}

                                    <td style={{ textAlign: 'center', minWidth: '130px' }}>
                                        {score !== undefined ? (
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                                                <span style={{ fontSize: '20px', fontWeight: 800, color: scoreColor }}>{score}</span>
                                                <div style={{ height: '5px', width: '80px', background: 'var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
                                                    <div style={{ height: '100%', width: `${score}%`, background: scoreColor, borderRadius: '4px' }} />
                                                </div>
                                            </div>
                                        ) : (
                                            <Loader2 size={16} color="var(--text-secondary)" style={{ animation: 'spin 1s linear infinite' }} />
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* AI Risk Engine Banner */}
            <div style={{
                background: 'linear-gradient(135deg, var(--primary-color) 0%, #1e40af 100%)',
                color: 'white', padding: '24px', borderRadius: '12px',
                display: 'flex', alignItems: 'center', gap: '20px'
            }}>
                <div style={{ background: 'rgba(255,255,255,0.2)', padding: '14px', borderRadius: '50%', flexShrink: 0 }}>
                    <Target size={26} />
                </div>
                <div style={{ flex: 1 }}>
                    <h4 style={{ color: 'white', marginBottom: '6px', fontSize: '16px' }}>🤖 AI Risk-Based Monitoring Engine Active</h4>
                    <p style={{ opacity: 0.9, fontSize: '14px', lineHeight: '1.5' }}>
                        {criticalCount > 0
                            ? `Flagged ${criticalCount} site${criticalCount > 1 ? 's' : ''} with critical risks. Click any red or yellow cell to instantly generate an AI-powered CAPA action plan. Hover to see root-cause analysis.`
                            : 'All sites are within acceptable compliance thresholds. Continuous monitoring active — hover any cell for AI root-cause insights.'
                        }
                    </p>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.15)', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, flexShrink: 0 }}>
                    {data.length} Sites Monitored
                </div>
            </div>

            {/* ── Hover Tooltip ── */}
            {tooltip.visible && (
                <div style={{
                    position: 'fixed',
                    left: `${tooltip.x}px`,
                    top: `${tooltip.y}px`,
                    transform: 'translate(-50%, -100%)',
                    background: '#1e293b',
                    color: 'white',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    maxWidth: '280px',
                    zIndex: 9999,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                    pointerEvents: 'none',
                    lineHeight: '1.5'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                        <Wand2 size={13} color="#60a5fa" />
                        <span style={{ fontSize: '11px', fontWeight: 700, color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            AI Root-Cause · {tooltip.category}
                        </span>
                    </div>
                    {tooltip.loading
                        ? <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8' }}>
                            <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Analysing…
                          </div>
                        : <span>{tooltip.summary}</span>
                    }
                    {/* Arrow */}
                    <div style={{ position: 'absolute', bottom: '-6px', left: '50%', transform: 'translateX(-50%)',
                        width: 0, height: 0, borderLeft: '6px solid transparent', borderRight: '6px solid transparent', borderTop: '6px solid #1e293b' }} />
                </div>
            )}

            {/* ── CAPA Modal ── */}
            {capa.open && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.65)', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', zIndex: 3000
                }}>
                    <div style={{
                        background: 'var(--card-bg)', borderRadius: '16px',
                        width: '580px', maxHeight: '90vh', overflow: 'auto',
                        boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
                        border: '1px solid var(--border-color)'
                    }}>
                        {/* Modal Header */}
                        <div style={{
                            padding: '24px 28px 20px',
                            borderBottom: '1px solid var(--border-color)',
                            display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'
                        }}>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                                    <div style={{ background: `${getStatusColor(capa.status)}20`, padding: '8px', borderRadius: '8px' }}>
                                        <ClipboardList size={20} color={getStatusColor(capa.status)} />
                                    </div>
                                    <div>
                                        <h2 style={{ fontSize: '18px', margin: 0 }}>AI-Generated CAPA Plan</h2>
                                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
                                            {capa.siteName} · {capa.category}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <button onClick={() => setCapa(prev => ({ ...prev, open: false }))}
                                style={{ background: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '4px' }}>
                                <X size={20} />
                            </button>
                        </div>

                        <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            {/* Site Info + Risk Score */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div style={{ padding: '14px', background: 'var(--bg-color)', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px' }}>Principal Investigator</div>
                                    <div style={{ fontWeight: 700, fontSize: '15px' }}>{capa.piName}</div>
                                </div>
                                <div style={{ padding: '14px', background: 'var(--bg-color)', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px' }}>Predicted Risk Score</div>
                                    {capa.loading
                                        ? <div style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Calculating…</div>
                                        : (() => {
                                            const { label, color } = getRiskLabel(capa.riskScore);
                                            return (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{ fontSize: '24px', fontWeight: 800, color }}>{capa.riskScore}</span>
                                                    <span style={{ fontSize: '12px', color, fontWeight: 600, background: `${color}20`, padding: '2px 8px', borderRadius: '4px' }}>{label}</span>
                                                </div>
                                            );
                                        })()
                                    }
                                </div>
                            </div>

                            {/* Status Badge */}
                            <div style={{
                                display: 'flex', alignItems: 'center', gap: '10px',
                                padding: '12px 16px', borderRadius: '8px',
                                background: `${getStatusColor(capa.status)}15`,
                                border: `1px solid ${getStatusColor(capa.status)}40`
                            }}>
                                {capa.status === 'Critical' ? <ShieldAlert size={18} color={getStatusColor(capa.status)} /> : <AlertTriangle size={18} color={getStatusColor(capa.status)} />}
                                <span style={{ fontWeight: 600, color: getStatusColor(capa.status) }}>
                                    {capa.status} — {capa.category}
                                </span>
                                <span style={{ fontSize: '13px', color: 'var(--text-secondary)', marginLeft: 'auto' }}>Immediate action required</span>
                            </div>

                            {/* CAPA Steps */}
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                                    <Wand2 size={16} color="var(--primary-color)" />
                                    <h4 style={{ margin: 0, fontSize: '15px' }}>🤖 AI Corrective & Preventive Action Plan</h4>
                                </div>

                                {capa.loading ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {[1,2,3,4,5,6].map(i => (
                                            <div key={i} style={{ height: '38px', background: 'var(--border-color)', borderRadius: '8px', opacity: 0.5, animation: 'pulse 1.5s ease infinite' }} />
                                        ))}
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {capa.capa.split('\n').filter(l => l.trim()).map((line, i) => {
                                            const text = line.replace(/^\d+\.\s*/, '');
                                            return (
                                                <div key={i} style={{
                                                    display: 'flex', alignItems: 'flex-start', gap: '12px',
                                                    padding: '12px 14px', background: 'var(--bg-color)',
                                                    borderRadius: '8px', border: '1px solid var(--border-color)'
                                                }}>
                                                    <div style={{
                                                        minWidth: '24px', height: '24px', borderRadius: '50%',
                                                        background: 'var(--primary-color)', color: 'white',
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        fontSize: '12px', fontWeight: 700, flexShrink: 0
                                                    }}>
                                                        {i + 1}
                                                    </div>
                                                    <span style={{ fontSize: '14px', lineHeight: '1.5' }}>{text}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Action Buttons */}
                            <div style={{ display: 'flex', gap: '12px', paddingTop: '8px' }}>
                                <button className="btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                    <ClipboardList size={16} /> Push to Task Queue
                                </button>
                                <button
                                    onClick={() => setCapa(prev => ({ ...prev, open: false }))}
                                    style={{ flex: 1, border: '1px solid var(--border-color)', background: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 500, color: 'var(--text-primary)', padding: '10px' }}>
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                @keyframes pulse { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
            `}</style>
        </div>
    );
};

export default Heatmap;
