import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import TriagePlayground from './components/TriagePlayground';
import DatasetExplorer from './components/DatasetExplorer';
import EvaluationDashboard from './components/EvaluationDashboard';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isServerOnline, setIsServerOnline] = useState(false);
  const [stats, setStats] = useState({
    totalMessages: 0,
    processedCount: 0,
    escalatedCount: 0,
    evalAccuracy: null
  });
  const [loading, setLoading] = useState({
    batch: false,
    eval: false
  });

  const checkHealth = async () => {
    try {
      const res = await fetch('/api/dataset/messages');
      if (res.ok) {
        setIsServerOnline(true);
        const data = await res.json();
        let processed = 0;
        let escalated = 0;
        data.forEach((m) => {
          if (m.result) {
            processed++;
            if (m.result.needs_human) escalated++;
          }
        });
        setStats((prev) => ({
          ...prev,
          totalMessages: data.length,
          processedCount: processed,
          escalatedCount: escalated
        }));
      } else {
        setIsServerOnline(false);
      }
    } catch (err) {
      setIsServerOnline(false);
    }
  };

  const fetchLatestEval = async () => {
    try {
      const res = await fetch('/api/evaluation');
      if (res.ok) {
        const data = await res.json();
        setStats((prev) => ({ ...prev, evalAccuracy: data.accuracy }));
      }
    } catch (err) {
      // Evaluation might not be run yet
    }
  };

  useEffect(() => {
    checkHealth();
    fetchLatestEval();
    const timer = setInterval(checkHealth, 10000);
    return () => clearInterval(timer);
  }, []);

  const handleRunBatch = async () => {
    setLoading((prev) => ({ ...prev, batch: true }));
    try {
      const res = await fetch('/api/triage/batch', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        await checkHealth();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading((prev) => ({ ...prev, batch: false }));
    }
  };

  const handleRunEval = async () => {
    setLoading((prev) => ({ ...prev, eval: true }));
    try {
      const res = await fetch('/api/evaluation', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.result) {
        setStats((prev) => ({ ...prev, evalAccuracy: data.result.accuracy }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading((prev) => ({ ...prev, eval: false }));
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} isServerOnline={isServerOnline} />

      <main className="flex-1 pb-16">
        {activeTab === 'dashboard' && (
          <Dashboard
            stats={stats}
            onNavigate={setActiveTab}
            onRunBatch={handleRunBatch}
            onRunEval={handleRunEval}
            loading={loading}
          />
        )}
        {activeTab === 'playground' && <TriagePlayground />}
        {activeTab === 'dataset' && (
          <DatasetExplorer onRunBatch={handleRunBatch} batchLoading={loading.batch} />
        )}
        {activeTab === 'evaluation' && <EvaluationDashboard />}
      </main>

      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500">
        FRONTLINE AI — AI Build Challenge Edition • High-Reliability Support Triage Pipeline
      </footer>
    </div>
  );
}
