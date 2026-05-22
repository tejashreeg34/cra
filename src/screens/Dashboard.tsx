
import React, { useEffect, useState } from 'react';
import {
    Users,
    CheckSquare,
    AlertTriangle,
    FileWarning,
    Activity,
    ShieldAlert,
    TrendingUp
} from 'lucide-react';
import {
    LineChart,
    Line,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell
} from 'recharts';
import { KPICard } from '../components/KPICard';
import { DataTable } from '../components/DataTable';
import { apiClient } from '../api/client';
import type { Alert, DashboardKPIs } from '../types';

const visitTrendsData = [
    { name: 'Jan 01', visits: 12 },
    { name: 'Jan 02', visits: 19 },
    { name: 'Jan 03', visits: 15 },
    { name: 'Jan 04', visits: 22 },
    { name: 'Jan 05', visits: 30 },
    { name: 'Jan 06', visits: 25 },
    { name: 'Jan 07', visits: 35 },
];

const taskStatusData = [
    { name: 'Open', value: 24, color: 'var(--danger-color)' },
    { name: 'In Progress', value: 18, color: 'var(--warning-color)' },
    { name: 'Resolved', value: 45, color: 'var(--success-color)' },
];

const Dashboard: React.FC = () => {
    const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
    const [recentAlerts, setRecentAlerts] = useState<Alert[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            const [sites, tasks, alerts, docs, discrepancies] = await Promise.all([
                apiClient.getSites(),
                apiClient.getTasks(),
                apiClient.getAlerts(),
                apiClient.getDocuments(),
                apiClient.getDiscrepancies()
            ]);

            setKpis({
                activeSites: sites.filter(s => s.status === 'Active').length,
                openTasks: tasks.filter(t => t.status === 'Open').length,
                protocolDeviations: alerts.filter(a => a.type === 'Compliance').length,
                sdvDiscrepancies: discrepancies.filter(d => d.status === 'Open').length,
                missingDocuments: docs.filter(d => d.status === 'Missing').length,
                riskAlerts: alerts.filter(a => a.type === 'Risk').length
            });

            setRecentAlerts(alerts.slice(0, 5));
        };

        fetchData();
        const interval = setInterval(fetchData, 5000); // Polling for simulated updates
        return () => clearInterval(interval);
    }, []);

    if (!kpis) return <div>Loading dashboard...</div>;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '24px', marginBottom: '4px' }}>Clinical Operations Overview</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Monitoring 24 active sites across Global Trial Phase III</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Last updated</div>
                        <div style={{ fontSize: '14px', fontWeight: 600 }}>Just now</div>
                    </div>
                    <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <TrendingUp size={16} />
                        Generate Report
                    </button>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                <KPICard title="Active Sites" value={kpis.activeSites} icon={Users} trend="+2 this month" trendType="positive" />
                <KPICard title="Open Tasks" value={kpis.openTasks} icon={CheckSquare} trend="-12% vs last week" trendType="positive" />
                <KPICard title="Protocol Deviations" value={kpis.protocolDeviations} icon={AlertTriangle} color="var(--warning-color)" />
                <KPICard title="SDV Discrepancies" value={kpis.sdvDiscrepancies} icon={ShieldAlert} color="var(--danger-color)" />
                <KPICard title="Missing Docs" value={kpis.missingDocuments} icon={FileWarning} color="var(--danger-color)" />
                <KPICard title="Risk Alerts" value={kpis.riskAlerts} icon={Activity} color="var(--danger-color)" trend="Critical" trendType="negative" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
                <div style={{ background: 'var(--card-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                        <h3 style={{ fontSize: '16px' }}>Visit Completion Trends</h3>
                        <div style={{ fontSize: '13px', color: 'var(--primary-color)', fontWeight: 600, cursor: 'pointer' }}>View Details</div>
                    </div>
                    <div style={{ height: '300px', width: '100%' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={visitTrendsData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                                <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '8px' }}
                                    itemStyle={{ color: 'var(--primary-color)' }}
                                />
                                <Line type="monotone" dataKey="visits" stroke="var(--primary-color)" strokeWidth={3} dot={{ r: 4, fill: 'var(--primary-color)' }} activeDot={{ r: 6 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div style={{ background: 'var(--card-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <h3 style={{ fontSize: '16px', marginBottom: '20px' }}>Task Distribution</h3>
                    <div style={{ height: '300px', width: '100%' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={taskStatusData} layout="vertical">
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} width={80} />
                                <Tooltip />
                                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={30}>
                                    {taskStatusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            <div style={{ background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '16px' }}>Recent Operational Alerts</h3>
                    <button style={{ background: 'none', color: 'var(--primary-color)', fontWeight: 600, fontSize: '13px' }}>View All Alerts</button>
                </div>
                <DataTable
                    data={recentAlerts}
                    columns={[
                        { header: 'Type', accessor: (a) => <span className={`badge badge-info`}>{a.type}</span> },
                        { header: 'Site', accessor: 'siteName' },
                        { header: 'Message', accessor: 'message' },
                        {
                            header: 'Severity', accessor: (a) => (
                                <span style={{
                                    color: a.severity === 'Critical' ? 'var(--danger-color)' : a.severity === 'High' ? '#F97316' : 'var(--warning-color)',
                                    fontWeight: 600
                                }}>
                                    {a.severity}
                                </span>
                            )
                        },
                        { header: 'Time', accessor: (a) => new Date(a.timestamp).toLocaleTimeString() }
                    ]}
                    pageSize={5}
                />
            </div>
        </div>
    );
};

export default Dashboard;
