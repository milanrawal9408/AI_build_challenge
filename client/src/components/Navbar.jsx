import React from 'react';
import { Inbox, LayoutDashboard, Sliders, Database, BarChart3 } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, isServerOnline }) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'playground', label: 'Triage Workbench', icon: Sliders },
    { id: 'dataset', label: 'Dataset Explorer', icon: Database },
    { id: 'evaluation', label: 'Benchmark & QA', icon: BarChart3 },
  ];

  return (
    <header className="sticky top-0 z-50 bg-slate-950/95 border-b border-slate-800/80 px-6 py-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-900 border border-slate-800 text-slate-100 rounded-lg shadow-sm">
            <Inbox className="w-5 h-5 text-slate-200" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white my-0 leading-tight">
                FRONTLINE
              </h1>
              <span className="px-2 py-0.5 bg-slate-800 text-slate-300 border border-slate-700 text-xs font-mono font-semibold rounded">
                OPS
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium mt-0.5">Support Ticket Triage System</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-lg border border-slate-800">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-800 text-white border border-slate-700/80 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Status Indicator */}
        <div className="flex items-center gap-2 px-3.5 py-1.5 bg-slate-900 rounded-md border border-slate-800 text-xs">
          <span className={`w-2.5 h-2.5 rounded-full ${isServerOnline ? 'bg-emerald-500' : 'bg-rose-500'}`} />
          <span className="text-slate-300 font-mono text-xs font-medium">
            {isServerOnline ? 'API ONLINE (5000)' : 'API DISCONNECTED'}
          </span>
        </div>
      </div>
    </header>
  );
}
