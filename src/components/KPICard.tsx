
import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface KPICardProps {
    title: string;
    value: string | number;
    icon: LucideIcon;
    trend?: string;
    trendType?: 'positive' | 'negative' | 'neutral';
    color?: string;
}

export const KPICard: React.FC<KPICardProps> = ({ title, value, icon: Icon, trend, trendType = 'neutral', color = 'var(--primary-color)' }) => {
    return (
        <div style={{
            background: 'var(--card-bg)',
            padding: '20px',
            borderRadius: '12px',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 500 }}>{title}</div>
                <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: `${color}10`, color: color }}>
                    <Icon size={20} />
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                <div style={{ fontSize: '24px', fontWeight: 700 }}>{value}</div>
                {trend && (
                    <div style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: trendType === 'positive' ? 'var(--success-color)' : trendType === 'negative' ? 'var(--danger-color)' : 'var(--text-secondary)'
                    }}>
                        {trend}
                    </div>
                )}
            </div>
        </div>
    );
};
