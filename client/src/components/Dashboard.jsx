import React from 'react';
import { Database, AlertTriangle, ShieldCheck, Zap, ArrowRight, CheckCircle2, Sliders } from 'lucide-react';

export default function Dashboard({ stats, onNavigate, onRunBatch, loading }) {
  return (
    <div className="space-y-8 max-w-7xl mx-auto px-6 py-8">
      {/* Operations Banner */}
      <div className="saas-card p-8 border border-slate-800 bg-slate-900">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Support Operations Pipeline
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight leading-tight">
            Customer Support Ticket Triage Engine
          </h2>
          <p className="text-base text-slate-300 leading-relaxed">
            Automatically processes raw customer support tickets into validated, structured triage decisions. Enforces taxonomy extraction, priority rating, confidence estimation, and automated human escalation.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <button
              onClick={() => onNavigate('playground')}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-750 text-white font-medium rounded-lg border border-slate-700 text-sm md:text-base shadow-xs transition-all cursor-pointer"
            >
              Open Triage Workbench
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onRunBatch}
              disabled={loading.batch}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-950 hover:bg-slate-900 text-slate-200 font-medium rounded-lg border border-slate-800 text-sm md:text-base transition-all cursor-pointer disabled:opacity-50"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              {loading.batch ? 'Processing Batch...' : 'Run Full Batch Triage (40)'}
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="saas-card p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs md:text-sm font-semibold uppercase tracking-wider text-slate-400">Total Dataset Tickets</span>
            <div className="p-2.5 bg-slate-950 text-slate-300 rounded-md border border-slate-800">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-white mb-1">{stats.totalMessages || 40}</div>
          <p className="text-sm text-slate-400">Synthetic dataset message records</p>
        </div>

        <div className="saas-card p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs md:text-sm font-semibold uppercase tracking-wider text-slate-400">Batch Processed</span>
            <div className="p-2.5 bg-slate-950 text-emerald-400 rounded-md border border-slate-800">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-white mb-1">{stats.processedCount}</div>
          <p className="text-sm text-emerald-400 font-medium">
            {stats.totalMessages ? Math.round((stats.processedCount / stats.totalMessages) * 100) : 0}% complete
          </p>
        </div>

        <div className="saas-card p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs md:text-sm font-semibold uppercase tracking-wider text-slate-400">Human Escalations</span>
            <div className="p-2.5 bg-slate-950 text-amber-400 rounded-md border border-slate-800">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-white mb-1">{stats.escalatedCount}</div>
          <p className="text-sm text-amber-400 font-medium">
            Confidence &lt; 0.70 or Ambiguous
          </p>
        </div>

        <div className="saas-card p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs md:text-sm font-semibold uppercase tracking-wider text-slate-400">Benchmark Accuracy</span>
            <div className="p-2.5 bg-slate-950 text-slate-200 rounded-md border border-slate-800">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold text-white mb-1">
            {stats.evalAccuracy !== null && stats.evalAccuracy !== undefined ? `${Math.round(stats.evalAccuracy * 100)}%` : 'N/A'}
          </div>
          <p className="text-sm text-slate-400">Ground truth evaluation score</p>
        </div>
      </div>

      {/* System Triage Pipeline Architecture */}
      <div className="saas-card p-6 md:p-8 border border-slate-800 space-y-5">
        <h3 className="text-base font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Sliders className="w-5 h-5 text-slate-400" />
          System Triage Pipeline Architecture
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 flex flex-col items-center text-center">
            <div className="w-7 h-7 rounded bg-slate-800 text-slate-200 flex items-center justify-center text-xs font-bold mb-2">1</div>
            <span className="text-sm md:text-base font-semibold text-white">Customer Input</span>
            <span className="text-xs md:text-sm text-slate-400 mt-1">Sanitized text message</span>
          </div>

          <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 flex flex-col items-center text-center">
            <div className="w-7 h-7 rounded bg-slate-800 text-slate-200 flex items-center justify-center text-xs font-bold mb-2">2</div>
            <span className="text-sm md:text-base font-semibold text-white">AI Classification</span>
            <span className="text-xs md:text-sm text-slate-400 mt-1">Structured JSON completion</span>
          </div>

          <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 flex flex-col items-center text-center">
            <div className="w-7 h-7 rounded bg-slate-800 text-slate-200 flex items-center justify-center text-xs font-bold mb-2">3</div>
            <span className="text-sm md:text-base font-semibold text-white">AJV Validation</span>
            <span className="text-xs md:text-sm text-slate-400 mt-1">Strict JSON Schema check</span>
          </div>

          <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 flex flex-col items-center text-center">
            <div className="w-7 h-7 rounded bg-slate-800 text-slate-200 flex items-center justify-center text-xs font-bold mb-2">4</div>
            <span className="text-sm md:text-base font-semibold text-white">Uncertainty Filter</span>
            <span className="text-xs md:text-sm text-slate-400 mt-1">Confidence &lt; 0.70 → Human</span>
          </div>

          <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 flex flex-col items-center text-center">
            <div className="w-7 h-7 rounded bg-slate-800 text-slate-200 flex items-center justify-center text-xs font-bold mb-2">5</div>
            <span className="text-sm md:text-base font-semibold text-white">Ground Truth Eval</span>
            <span className="text-xs md:text-sm text-slate-400 mt-1">QA metrics & benchmark</span>
          </div>
        </div>
      </div>
    </div>
  );
}
