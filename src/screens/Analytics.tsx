
import React from 'react';
import {
    BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { TrendingUp, Users, Target, CheckCircle } from 'lucide-react';
import { KPICard } from '../components/KPICard';

const conversionData = [
    { name: 'Applied', value: 400 },
    { name: 'Shortlisted', value: 300 },
    { name: 'Interviewed', value: 200 },
    { name: 'Offered', value: 100 },
    { name: 'Joined', value: 80 },
];

const monthlyTrend = [
    { month: 'Jan', count: 45 },
    { month: 'Feb', count: 52 },
    { month: 'Mar', count: 48 },
    { month: 'Apr', count: 61 },
    { month: 'May', count: 55 },
    { month: 'Jun', count: 67 },
];

const outcomeData = [
    { name: 'Joined', value: 65, color: 'var(--success-color)' },
    { name: 'Rejected', value: 25, color: 'var(--danger-color)' },
    { name: 'Pending', value: 10, color: 'var(--warning-color)' },
];

const Analytics: React.FC = () => {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
                <h1 style={{ fontSize: '24px', marginBottom: '4px' }}>CRO Performance Dashboard</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Analyze recruitment metrics and pipeline efficiency mapping.</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
                <KPICard title="Total Candidates" value="482" trend="+12% vs last month" icon={Users} />
                <KPICard title="Offer Acceptance" value="84%" trend="Target: 80%" icon={CheckCircle} trendType="positive" />
                <KPICard title="Average Time to Hire" value="18 Days" trend="-2 days vs avg" icon={TrendingUp} trendType="positive" />
                <KPICard title="Conversion Rate" value="22.5%" trend="Top 10% of CROs" icon={Target} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '24px' }}>
                <div style={{ gridColumn: 'span 8', background: 'var(--card-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)', height: '400px' }}>
                    <h3 style={{ fontSize: '18px', marginBottom: '24px' }}>Monthly Recruitment Trend</h3>
                    <ResponsiveContainer width="100%" height="85%">
                        <LineChart data={monthlyTrend}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                            <XAxis dataKey="month" axisLine={false} tickLine={false} />
                            <YAxis axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
                            <Line type="monotone" dataKey="count" stroke="var(--primary-color)" strokeWidth={3} dot={{ r: 6 }} activeDot={{ r: 8 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                <div style={{ gridColumn: 'span 4', background: 'var(--card-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)', height: '400px' }}>
                    <h3 style={{ fontSize: '18px', marginBottom: '24px' }}>Offer Outcome Distribution</h3>
                    <ResponsiveContainer width="100%" height="85%">
                        <PieChart>
                            <Pie data={outcomeData} innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                                {outcomeData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                            </Pie>
                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                <div style={{ gridColumn: 'span 12', background: 'var(--card-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)', height: '400px' }}>
                    <h3 style={{ fontSize: '18px', marginBottom: '24px' }}>Stage Conversion Distribution</h3>
                    <ResponsiveContainer width="100%" height="85%">
                        <BarChart data={conversionData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} />
                            <YAxis axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
                            <Bar dataKey="value" fill="var(--primary-color)" radius={[4, 4, 0, 0]} barSize={60} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default Analytics;
