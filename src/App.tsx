
import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import Dashboard from './screens/Dashboard';
import Tasks from './screens/Tasks';
import Heatmap from './screens/Heatmap';
import Documents from './screens/Documents';
import RemoteMonitoring from './screens/RemoteMonitoring';
import SDVReport from './screens/SDVReport';
import Candidates from './screens/Candidates';
import Pipeline from './screens/Pipeline';
import Analytics from './screens/Analytics';
import { simulationEngine } from './api/client';

// Simple Router Shell
const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    simulationEngine.start(10000); // Start the agent simulation
    return () => simulationEngine.stop();
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'tasks': return <Tasks />;
      case 'heatmap': return <Heatmap />;
      case 'documents': return <Documents />;
      case 'candidates': return <Candidates />;
      case 'pipeline': return <Pipeline />;
      case 'remote': return <RemoteMonitoring />;
      case 'sdv': return <SDVReport />;
      case 'analytics': return <Analytics />;
      default: return <Dashboard />;
    }
  };

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {renderContent()}
    </Layout>
  );
};

export default App;
