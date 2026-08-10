import React, { useState, useEffect } from 'react';
import { BarChart3, RefreshCw, AlertTriangle, Zap, ShieldCheck } from 'lucide-react';

export default function EvaluationDashboard() {
  const [evalResult, setEvalResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchingLatest, setFetchingLatest] = useState(true);

  const fetchLatestEvaluation = async () => {
    setFetchingLatest(true);
    try {
      const res = await fetch('/api/evaluation');
      if (res.ok) {
        const data = await res.json();
        if (data && data.total) {
          setEvalResult(data);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetchingLatest(false);
    }
  };

  const handleRunEvaluation = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/evaluation', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.result) {
        setEvalResult(data.result);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLatestEvaluation();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
            <BarChart3 className="w-6 h-6 text-slate-300" />
            Ground Truth Benchmark & Evaluation
          </h2>
          <p className="text-sm md:text-base text-slate-300 mt-1 leading-relaxed">
            Evaluates system triage accuracy against 10 manually-verified ground truth test cases.
          </p>
        </div>

        <button
          onClick={handleRunEvaluation}
          disabled={loading}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-lg border border-slate-700 text-sm md:text-base shadow-xs transition-all cursor-pointer disabled:opacity-50"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4 text-amber-400" />}
          {loading ? 'Running Benchmark...' : 'Run Ground Truth Benchmark'}
        </button>
      </div>

      {/* Accuracy Cards */}
      {evalResult ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="saas-card p-6 border border-slate-800">
            <span className="text-xs md:text-sm font-semibold uppercase tracking-wider text-slate-400">Overall Accuracy</span>
            <div className="text-3xl font-bold text-white my-1.5">
              {Math.round((evalResult.accuracy || 0) * 100)}%
            </div>
            <p className="text-xs md:text-sm text-slate-400">Across Category, Priority & Human Escalation</p>
          </div>

          <div className="saas-card p-6 border border-slate-800">
            <span className="text-xs md:text-sm font-semibold uppercase tracking-wider text-slate-400">Category Accuracy</span>
            <div className="text-3xl font-bold text-white my-1.5">
              {Math.round((evalResult.categoryAccuracy || 0) * 100)}%
            </div>
            <p className="text-xs md:text-sm text-slate-400">Correct taxonomy extraction</p>
          </div>

          <div className="saas-card p-6 border border-slate-800">
            <span className="text-xs md:text-sm font-semibold uppercase tracking-wider text-slate-400">Priority Accuracy</span>
            <div className="text-3xl font-bold text-white my-1.5">
              {Math.round((evalResult.priorityAccuracy || 0) * 100)}%
            </div>
            <p className="text-xs md:text-sm text-slate-400">Correct P0-P3 urgency rating</p>
          </div>

          <div className="saas-card p-6 border border-slate-800">
            <span className="text-xs md:text-sm font-semibold uppercase tracking-wider text-slate-400">Human Escalation Accuracy</span>
            <div className="text-3xl font-bold text-white my-1.5">
              {Math.round((evalResult.humanAccuracy || 0) * 100)}%
            </div>
            <p className="text-xs md:text-sm text-slate-400">Correct uncertainty flag matching</p>
          </div>
        </div>
      ) : (
        <div className="saas-card p-10 border border-slate-800 text-center">
          <p className="text-sm md:text-base text-slate-300">
            {fetchingLatest ? 'Loading benchmark metrics...' : 'No benchmark results yet. Click "Run Ground Truth Benchmark" above.'}
          </p>
        </div>
      )}

      {/* Discrepancy & Failures Table */}
      {evalResult && (
        <div className="saas-card p-6 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              Benchmark Discrepancy Analysis ({evalResult.failures?.length || 0} Cases)
            </h3>
            <span className="text-xs md:text-sm text-slate-400 font-mono">Total Ground Truth Samples: {evalResult.total}</span>
          </div>

          {evalResult.failures?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-200">
                <thead className="bg-slate-950 text-xs font-semibold uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3.5">ID</th>
                    <th className="px-4 py-3.5">MESSAGE</th>
                    <th className="px-4 py-3.5">EXPECTED GROUND TRUTH</th>
                    <th className="px-4 py-3.5">PREDICTED LLM TRIAGE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {evalResult.failures.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-900/60 transition-colors">
                      <td className="px-4 py-3.5 font-mono text-slate-500 text-xs md:text-sm">#{item.id}</td>
                      <td className="px-4 py-3.5 text-slate-100 max-w-xs truncate text-sm md:text-base">{item.message}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2 flex-wrap text-xs md:text-sm">
                          <span className="px-2.5 py-1 bg-slate-800 text-slate-200 rounded font-medium">{item.expected.category}</span>
                          <span className="px-2.5 py-1 bg-slate-800 text-slate-200 font-bold">{item.expected.priority}</span>
                          <span className={`px-2.5 py-1 rounded font-semibold ${item.expected.needs_human ? 'bg-amber-950/60 text-amber-300' : 'bg-emerald-950/60 text-emerald-300'}`}>
                            Human: {item.expected.needs_human ? 'Yes' : 'No'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2 flex-wrap text-xs md:text-sm">
                          <span className={`px-2.5 py-1 rounded font-medium ${item.predicted.category === item.expected.category ? 'bg-slate-800 text-slate-200' : 'bg-rose-950/80 text-rose-300 border border-rose-800/80'}`}>
                            {item.predicted.category}
                          </span>
                          <span className={`px-2.5 py-1 rounded font-bold ${item.predicted.priority === item.expected.priority ? 'bg-slate-800 text-slate-200' : 'bg-rose-950/80 text-rose-300 border border-rose-800/80'}`}>
                            {item.predicted.priority}
                          </span>
                          <span className={`px-2.5 py-1 rounded font-semibold ${item.predicted.needs_human === item.expected.needs_human ? (item.predicted.needs_human ? 'bg-amber-950/60 text-amber-300' : 'bg-emerald-950/60 text-emerald-300') : 'bg-rose-950/80 text-rose-300 border border-rose-800/80'}`}>
                            Human: {item.predicted.needs_human ? 'Yes' : 'No'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5 bg-emerald-950/30 border border-emerald-800/50 rounded-lg text-emerald-300 text-sm md:text-base font-medium flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <span>All 10 ground truth benchmark cases match expected classifications with 100% precision. Zero discrepancies recorded.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
