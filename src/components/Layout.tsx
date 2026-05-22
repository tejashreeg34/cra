
import React, { useState } from 'react';
import {
    LayoutDashboard,
    Grid3X3,
    FileText,
    Monitor,
    ShieldAlert,
    Search,
    Bell,
    User,
    ChevronDown,
    Sun,
    Moon,
    Users,
    PieChart,
    Share2,
    Inbox
} from 'lucide-react';

interface LayoutProps {
    children: React.ReactNode;
    activeTab: string;
    setActiveTab: (tab: string) => void;
}

const Sidebar = ({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (tab: string) => void }) => {
    const menuItems = [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'tasks', label: 'Queries', icon: Inbox },
        { id: 'heatmap', label: 'Compliance', icon: Grid3X3 },
        { id: 'documents', label: 'eTMF', icon: FileText },
        { id: 'candidates', label: 'Candidates', icon: Users },
        { id: 'pipeline', label: 'Pipeline', icon: Share2 },
        { id: 'remote', label: 'Remote', icon: Monitor },
        { id: 'sdv', label: 'SDV Report', icon: ShieldAlert },
        { id: 'analytics', label: 'Analytics', icon: PieChart },
    ];

    return (
        <div className="sidebar" style={{
            width: 'var(--sidebar-width)',
            backgroundColor: 'var(--sidebar-bg)',
            borderRight: '1px solid var(--border-color)',
            height: '100vh',
            position: 'fixed',
            left: 0,
            top: 0,
            display: 'flex',
            flexDirection: 'column',
            zIndex: 100
        }}>
            <div className="sidebar-header" style={{
                padding: '24px',
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
            }}>
                <div style={{
                    width: '32px',
                    height: '32px',
                    backgroundColor: 'var(--primary-color)',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 'bold'
                }}>C</div>
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--primary-color)' }}>CRA.AI</h2>
            </div>

            <nav style={{ flex: 1, padding: '16px 0' }}>
                {menuItems.map((item) => (
                    <div
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '12px 24px',
                            cursor: 'pointer',
                            color: activeTab === item.id ? 'var(--primary-color)' : 'var(--text-secondary)',
                            backgroundColor: activeTab === item.id ? 'rgba(0, 74, 153, 0.05)' : 'transparent',
                            borderLeft: activeTab === item.id ? '4px solid var(--primary-color)' : '4px solid transparent',
                            transition: 'all 0.2s'
                        }}
                    >
                        <item.icon size={20} />
                        <span style={{ fontWeight: activeTab === item.id ? 600 : 500 }}>{item.label}</span>
                    </div>
                ))}
            </nav>

            <div style={{ padding: '24px', borderTop: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                    <div style={{ width: '8px', height: '8px', backgroundColor: '#10B981', borderRadius: '50%' }}></div>
                    <span>System Online</span>
                </div>
            </div>
        </div>
    );
};

const Topbar = () => {
    const [theme, setTheme] = useState<'light' | 'dark'>('light');

    const toggleTheme = () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
    };

    return (
        <header style={{
            height: 'var(--header-height)',
            backgroundColor: 'var(--card-bg)',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
            position: 'fixed',
            top: 0,
            right: 0,
            left: 'var(--sidebar-width)',
            zIndex: 90
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flex: 1 }}>
                <div style={{ position: 'relative', width: '300px' }}>
                    <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                    <input
                        type="text"
                        placeholder="Search trial data..."
                        style={{
                            width: '100%',
                            padding: '8px 12px 8px 40px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-color)',
                            color: 'var(--text-primary)',
                            outline: 'none'
                        }}
                    />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '6px 12px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                    <span style={{ fontSize: '14px', fontWeight: 500 }}>Trial: CT-2024-X45</span>
                    <ChevronDown size={14} />
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                <button onClick={toggleTheme} style={{ background: 'none', color: 'var(--text-secondary)' }}>
                    {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
                </button>
                <div style={{ position: 'relative', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                    <Bell size={20} />
                    <div style={{ position: 'absolute', top: '-4px', right: '-4px', width: '8px', height: '8px', backgroundColor: 'var(--danger-color)', borderRadius: '50%', border: '2px solid var(--card-bg)' }}></div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingLeft: '20px', borderLeft: '1px solid var(--border-color)' }}>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '14px', fontWeight: 600 }}>John Doe</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Senior CRA</div>
                    </div>
                    <div style={{ width: '36px', height: '36px', backgroundColor: '#E2E8F0', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B' }}>
                        <User size={20} />
                    </div>
                </div>
            </div>
        </header>
    );
};

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
    return (
        <div className="app-container">
            <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
            <div className="main-content">
                <Topbar />
                <main className="content-area">
                    {children}
                </main>
            </div>
        </div>
    );
};
