import React, { useState, useEffect, useRef } from 'react';
import { Database, Search, Zap, Filter, AlertTriangle, CheckCircle, ChevronRight, RefreshCw, X, Upload, RotateCcw } from 'lucide-react';

export default function DatasetExplorer({ onRunBatch, batchLoading }) {
  const [messages, setMessages] = useState([]);
  const [datasetSource, setDatasetSource] = useState('builtin');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedPriority, setSelectedPriority] = useState('ALL');
  const [filterEscalated, setFilterEscalated] = useState(false);
  const [activeMessage, setActiveMessage] = useState(null);

  const fileInputRef = useRef(null);

  const fetchDataset = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/dataset/messages');
      const data = await res.json();
      setMessages(data);
      // Determine source from headers or first item metadata
      const sourceHeader = res.headers.get('X-Dataset-Source');
      if (sourceHeader) {
        setDatasetSource(sourceHeader);
      } else if (data.length > 0 && data[0]._source) {
        setDatasetSource(data[0]._source);
      } else {
        setDatasetSource('builtin');
      }
    } catch (err) {
      console.error('Failed to fetch dataset:', err);
      setErrorMessage('Failed to load dataset messages.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDataset();
  }, []);

  const handleInspect = async (id) => {
    try {
      const res = await fetch(`/api/dataset/messages/${id}`);
      const data = await res.json();
      setActiveMessage(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    setUploading(true);
    setStatusMessage(null);
    setErrorMessage(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/dataset/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'CSV upload failed');
      }

      setStatusMessage(`Imported ${data.count} messages from CSV.`);
      setDatasetSource('uploaded');
      await fetchDataset();
    } catch (err) {
      setErrorMessage(err.message || 'Failed to upload CSV');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleResetDataset = async () => {
    setLoading(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/dataset/reset', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setStatusMessage('Dataset reset to built-in default.');
        setDatasetSource('builtin');
        await fetchDataset();
      }
    } catch (err) {
      setErrorMessage('Failed to reset dataset.');
    } finally {
      setLoading(false);
    }
  };

  const categories = ['ALL', 'Billing', 'Account', 'Technical Support', 'Refund', 'Product Information', 'Complaint', 'Security', 'Out of Scope', 'General Inquiry'];
  const priorities = ['ALL', 'P0', 'P1', 'P2', 'P3'];

  const filteredMessages = messages.filter((m) => {
    const textMatch = (m.message || '').toLowerCase().includes(searchTerm.toLowerCase());
    const catMatch = selectedCategory === 'ALL' || (m.result && m.result.category === selectedCategory);
    const prioMatch = selectedPriority === 'ALL' || (m.result && m.result.priority === selectedPriority);
    const escMatch = !filterEscalated || (m.result && m.result.needs_human === true);
    return textMatch && catMatch && prioMatch && escMatch;
  });

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
              <Database className="w-6 h-6 text-slate-300" />
              Synthetic Dataset & Batch Explorer
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded text-xs font-mono font-semibold border ${
                datasetSource === 'uploaded'
                  ? 'bg-amber-950/60 text-amber-300 border-amber-800/80'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {datasetSource === 'uploaded' ? 'UPLOADED CSV' : 'BUILT-IN DATASET'}
            </span>
          </div>
          <p className="text-sm md:text-base text-slate-300 mt-1 leading-relaxed">
            Browse dataset messages ({messages.length} total) and trigger bulk batch triage execution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Hidden File Input */}
          <input
            type="file"
            ref={fileInputRef}
            accept=".csv"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Import CSV Button */}
          <button
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
            disabled={uploading}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-850 text-slate-200 font-medium rounded-lg border border-slate-700 text-sm transition-all cursor-pointer disabled:opacity-50"
          >
            {uploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-slate-300" />}
            {uploading ? 'Importing CSV...' : 'Import CSV'}
          </button>

          {datasetSource === 'uploaded' && (
            <button
              onClick={handleResetDataset}
              className="flex items-center gap-1.5 px-3 py-2.5 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-slate-200 font-medium rounded-lg border border-slate-800 text-xs transition-all cursor-pointer"
              title="Reset to built-in default dataset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Dataset
            </button>
          )}

          {/* Run Batch Triage Button */}
          <button
            onClick={async () => {
              await onRunBatch();
              fetchDataset();
            }}
            disabled={batchLoading}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium rounded-lg border border-slate-700 text-sm md:text-base transition-all cursor-pointer disabled:opacity-50 shadow-xs"
          >
            {batchLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4 text-amber-400" />}
            {batchLoading ? 'Processing Batch...' : `Run Batch Triage (${messages.length})`}
          </button>
        </div>
      </div>

      {/* Notifications */}
      {statusMessage && (
        <div className="p-3.5 bg-emerald-950/40 border border-emerald-800/60 rounded-lg text-emerald-300 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>{statusMessage}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-emerald-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 bg-rose-950/40 border border-rose-800/60 rounded-lg text-rose-300 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-rose-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Controls Bar */}
      <div className="saas-card p-4 border border-slate-800 flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search message text..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-md pl-10 pr-4 py-2 text-sm md:text-base text-slate-100 focus:outline-none focus:border-slate-700 font-sans"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-sm text-slate-200 focus:outline-none cursor-pointer font-medium"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                Category: {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-sm text-slate-200 focus:outline-none cursor-pointer font-medium"
          >
            {priorities.map((prio) => (
              <option key={prio} value={prio}>
                Priority: {prio}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => setFilterEscalated(!filterEscalated)}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium border transition-all cursor-pointer ${
            filterEscalated
              ? 'bg-amber-950/40 text-amber-300 border-amber-800/60'
              : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Escalated Only
        </button>
      </div>

      {/* Dataset Table */}
      <div className="saas-card border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 flex items-center justify-center gap-2 text-sm">
            <RefreshCw className="w-5 h-5 animate-spin text-slate-400" />
            Loading dataset messages...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-200">
              <thead className="bg-slate-950 text-xs font-semibold uppercase text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3.5 w-16">ID</th>
                  <th className="px-5 py-3.5">CUSTOMER MESSAGE</th>
                  <th className="px-5 py-3.5">CATEGORY</th>
                  <th className="px-5 py-3.5">PRIORITY</th>
                  <th className="px-5 py-3.5">ESCALATED</th>
                  <th className="px-5 py-3.5 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredMessages.map((msg) => (
                  <tr key={msg.id} className="hover:bg-slate-900/60 transition-colors">
                    <td className="px-5 py-4 font-mono text-slate-500 text-xs md:text-sm">#{msg.id}</td>
                    <td className="px-5 py-4 text-slate-100 max-w-md truncate font-medium text-sm md:text-base">
                      {msg.message || <span className="italic text-slate-600">(Empty input)</span>}
                    </td>
                    <td className="px-5 py-4">
                      {msg.result?.category ? (
                        <span className="px-2.5 py-1 bg-slate-800 border border-slate-700 text-slate-200 text-xs md:text-sm font-semibold rounded">
                          {msg.result.category}
                        </span>
                      ) : (
                        <span className="text-xs md:text-sm text-slate-500 italic">Unprocessed</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {msg.result?.priority ? (
                        <span className={`px-2.5 py-1 border text-xs md:text-sm font-semibold rounded ${
                          msg.result.priority === 'P0' ? 'bg-rose-950/80 text-rose-300 border-rose-800/80' :
                          msg.result.priority === 'P1' ? 'bg-amber-950/80 text-amber-300 border-amber-800/80' :
                          msg.result.priority === 'P2' ? 'bg-slate-800 text-slate-200 border-slate-700' :
                          'bg-slate-900 text-slate-400 border-slate-800'
                        }`}>
                          {msg.result.priority}
                        </span>
                      ) : (
                        <span className="text-xs md:text-sm text-slate-500">-</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {msg.result?.needs_human !== undefined ? (
                        msg.result.needs_human ? (
                          <span className="inline-flex items-center gap-1.5 text-xs md:text-sm text-amber-300 font-semibold">
                            <AlertTriangle className="w-4 h-4" />
                            Yes
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs md:text-sm text-emerald-400 font-semibold">
                            <CheckCircle className="w-4 h-4" />
                            No
                          </span>
                        )
                      ) : (
                        <span className="text-xs md:text-sm text-slate-500">-</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => handleInspect(msg.id)}
                        className="inline-flex items-center gap-1 text-xs md:text-sm text-slate-300 hover:text-white font-medium cursor-pointer"
                      >
                        Inspect
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspect Modal */}
      {activeMessage && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="saas-card max-w-xl w-full p-6 border border-slate-800 space-y-4 relative">
            <button
              onClick={() => setActiveMessage(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Inspect Message #{activeMessage.id}
            </h3>
            <div className="bg-slate-950 p-4 rounded-md border border-slate-800 text-sm text-slate-200 leading-relaxed">
              <span className="text-xs font-semibold text-slate-400 block mb-1">Customer Input</span>
              {activeMessage.message || <span className="italic text-slate-600">Empty message</span>}
            </div>

            {activeMessage.result ? (
              <pre className="bg-slate-950 p-4 rounded-md text-xs md:text-sm font-mono text-emerald-400 border border-slate-800 max-h-64 overflow-y-auto">
                {JSON.stringify(activeMessage.result, null, 2)}
              </pre>
            ) : (
              <p className="text-xs md:text-sm text-slate-500 italic">This message has not been triaged in batch yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
