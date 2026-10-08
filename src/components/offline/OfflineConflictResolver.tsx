// src/components/offline/OfflineConflictResolver.tsx
import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Server, 
  Smartphone, 
  GitMerge, 
  CheckCircle2, 
  Check, 
  FileEdit,
  Sparkles,
  HelpCircle,
  RefreshCw
} from 'lucide-react';
import { offlineFirstEngine, OfflineConflict } from '../../lib/offline-first';

export function OfflineConflictResolver() {
  const [conflicts, setConflicts] = useState<OfflineConflict[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [customPrice, setCustomPrice] = useState<string>('');
  const [customProduct, setCustomProduct] = useState<string>('');
  const [customNotes, setCustomNotes] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'comparison' | 'merge'>('comparison');
  const [showExplanation, setShowExplanation] = useState(false);

  useEffect(() => {
    const refreshConflicts = () => {
      const active = offlineFirstEngine.getConflicts().filter(c => !c.resolved);
      setConflicts(active);
      if (active.length > 0 && !selectedId) {
        setSelectedId(active[0].id);
        setCustomPrice(active[0].localData.amount?.toString() || '');
        setCustomProduct(active[0].localData.product || '');
        setCustomNotes(active[0].localData.notes || '');
      }
    };

    refreshConflicts();
    window.addEventListener('offline_conflicts_updated', refreshConflicts);
    return () => {
      window.removeEventListener('offline_conflicts_updated', refreshConflicts);
    };
  }, [selectedId]);

  const activeConflict = conflicts.find(c => c.id === selectedId);

  const handleResolve = (id: string, resolution: 'local' | 'server' | 'merge') => {
    let mergedData = undefined;
    if (resolution === 'merge') {
      mergedData = {
        product: customProduct,
        amount: parseFloat(customPrice) || 0,
        notes: customNotes
      };
    }
    offlineFirstEngine.resolveConflict(id, resolution, mergedData);
    setSelectedId(null);
  };

  const handleSimulate = () => {
    const newConf = offlineFirstEngine.triggerMockConflict();
    setSelectedId(newConf.id);
  };

  if (conflicts.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-3 shadow-xl" id="offline-conflict-resolver">
        <div className="mx-auto w-12 h-12 bg-slate-800/50 rounded-full flex items-center justify-center border border-slate-700">
          <CheckCircle2 className="w-6 h-6 text-emerald-400" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-black text-slate-200 uppercase tracking-wider">No Sync Conflicts Detected</h4>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Your offline operations are perfectly matching the live Supabase storage schema. No version mismatch anomalies detected.
          </p>
        </div>
        <div className="pt-2">
          <button
            onClick={handleSimulate}
            className="px-4 py-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/25 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer flex items-center gap-2 mx-auto"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-indigo-400" />
            <span>Simulate Version Conflict 🧪</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden" id="offline-conflict-resolver">
      {/* Header */}
      <div className="p-4 bg-slate-950 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg animate-pulse">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-200 uppercase tracking-widest flex items-center gap-2">
              Sync Conflict Detected ⚠️
              <span className="px-1.5 py-0.5 text-[8px] bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-full font-bold">
                {conflicts.length} Pending
              </span>
            </h4>
            <p className="text-[10px] text-slate-400">Offline transactions mismatch with central Supabase version database</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowExplanation(!showExplanation)}
            className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-400 hover:text-slate-300 transition-colors cursor-pointer"
            title="What is this?"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            onClick={handleSimulate}
            className="px-2.5 py-1 bg-indigo-950/20 hover:bg-indigo-950/40 text-indigo-400 border border-indigo-500/20 rounded-lg text-xxs font-mono font-bold transition-all cursor-pointer"
          >
            + Trigger Mock Mismatch
          </button>
        </div>
      </div>

      {/* Info Explanation Banner */}
      {showExplanation && (
        <div className="p-4 bg-indigo-950/20 border-b border-slate-800 text-xs text-slate-300 space-y-2 leading-relaxed">
          <p className="font-semibold text-slate-200">How do version mismatches happen?</p>
          <p>
            When trading offline, the SMME411 client queues operations locally in your secure local ledger (e.g., version 3).
            If another agent or central dispatcher updates the same transaction on the live Supabase portal, the live backend database increments to a newer state (e.g., version 5).
          </p>
          <p className="text-amber-400">
            To prevent accidental overwrites, auto-sync halts and requests you to audit and resolve which state is compliant.
          </p>
        </div>
      )}

      {/* Main Grid content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-800 min-h-[350px]">
        {/* Left Side: Conflict Selector list */}
        <div className="p-3 space-y-2 lg:col-span-1 max-h-[380px] overflow-y-auto">
          <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider px-1">Conflict Queue</p>
          {conflicts.map(c => {
            const isSelected = c.id === selectedId;
            return (
              <div
                key={c.id}
                onClick={() => {
                  setSelectedId(c.id);
                  setCustomPrice(c.localData.amount?.toString() || '');
                  setCustomProduct(c.localData.product || '');
                  setCustomNotes(c.localData.notes || '');
                }}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-all duration-200 ${
                  isSelected 
                    ? 'bg-amber-950/15 border-amber-500/35 shadow-md' 
                    : 'bg-slate-950/40 border-slate-800 hover:bg-slate-900/60'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <span className="text-xxs font-mono font-bold text-slate-400">{c.id}</span>
                  <span className="text-[9px] bg-rose-950/40 text-rose-400 border border-rose-500/15 px-1.5 py-0.5 rounded font-bold uppercase">
                    v{c.localVersion} vs v{c.serverVersion}
                  </span>
                </div>
                <h5 className="text-xs font-bold text-slate-200 mt-1.5 truncate">
                  {c.localData.product || 'Sale entry'}
                </h5>
                <div className="flex justify-between items-center mt-2 pt-1.5 border-t border-slate-800/60 text-[10px] text-slate-500">
                  <span className="font-semibold text-amber-500">R {c.localData.amount}</span>
                  <span>{new Date(c.timestamp).toLocaleTimeString()}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Side: Detailed Comparer */}
        <div className="lg:col-span-2 flex flex-col">
          {activeConflict ? (
            <div className="flex-1 flex flex-col">
              {/* Tab Selector */}
              <div className="flex border-b border-slate-800 bg-slate-950/60 p-1">
                <button
                  onClick={() => setActiveTab('comparison')}
                  className={`flex-1 py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                    activeTab === 'comparison' 
                      ? 'bg-slate-900 text-amber-400 shadow-sm border border-slate-800' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Side-By-Side Comparison
                </button>
                <button
                  onClick={() => setActiveTab('merge')}
                  className={`flex-1 py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                    activeTab === 'merge' 
                      ? 'bg-slate-900 text-indigo-400 shadow-sm border border-slate-800' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  🧠 Smart Merge Editor
                </button>
              </div>

              {/* View Content */}
              <div className="p-4 flex-1 space-y-4">
                {activeTab === 'comparison' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Local Version Card */}
                    <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-3 flex flex-col justify-between space-y-3 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 px-2 py-0.5 bg-amber-500/10 text-amber-400 border-l border-b border-amber-500/20 text-[9px] font-bold font-mono rounded-bl-lg">
                        LOCAL (v{activeConflict.localVersion})
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-slate-400">
                          <Smartphone className="w-4 h-4 text-amber-400" />
                          <span className="text-[10px] font-black uppercase tracking-wider">Device Storage</span>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] text-slate-500 font-mono">Product Name</p>
                          <p className="text-xs font-bold text-white">{activeConflict.localData.product}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] text-slate-500 font-mono">Amount (ZAR)</p>
                          <p className="text-sm font-black text-amber-400">R {activeConflict.localData.amount}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] text-slate-500 font-mono">Metadata / Notes</p>
                          <p className="text-xxs text-slate-400 font-mono bg-slate-900/80 p-1.5 rounded border border-slate-800 max-h-[60px] overflow-y-auto">
                            {activeConflict.localData.notes}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleResolve(activeConflict.id, 'local')}
                        className="w-full py-2 bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 mt-4"
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                        <span>Keep Local version</span>
                      </button>
                    </div>

                    {/* Server Version Card */}
                    <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-3 flex flex-col justify-between space-y-3 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 px-2 py-0.5 bg-indigo-500/10 text-indigo-400 border-l border-b border-indigo-500/20 text-[9px] font-bold font-mono rounded-bl-lg">
                        SUPABASE (v{activeConflict.serverVersion})
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-slate-400">
                          <Server className="w-4 h-4 text-indigo-400" />
                          <span className="text-[10px] font-black uppercase tracking-wider">Cloud Database</span>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] text-slate-500 font-mono">Product Name</p>
                          <p className="text-xs font-bold text-white">{activeConflict.serverData.product}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] text-slate-500 font-mono">Amount (ZAR)</p>
                          <p className="text-sm font-black text-indigo-400">R {activeConflict.serverData.amount}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] text-slate-500 font-mono">Metadata / Notes</p>
                          <p className="text-xxs text-slate-400 font-mono bg-slate-900/80 p-1.5 rounded border border-slate-800 max-h-[60px] overflow-y-auto">
                            {activeConflict.serverData.notes}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleResolve(activeConflict.id, 'server')}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 mt-4"
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                        <span>Keep Supabase version</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 bg-slate-950/40 border border-slate-800 rounded-xl p-4">
                    <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                      <GitMerge className="w-4 h-4 text-indigo-400" />
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">Construct Compliant Version</span>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400 font-mono">Product Name / Identifier</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={customProduct}
                            onChange={(e) => setCustomProduct(e.target.value)}
                            className="flex-1 bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                          />
                          <button
                            onClick={() => setCustomProduct(activeConflict.serverData.product)}
                            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-xxs font-mono rounded text-slate-300 transition-colors cursor-pointer"
                            title="Grab Cloud version"
                          >
                            Use Cloud
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400 font-mono">Settle Price (ZAR)</label>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            value={customPrice}
                            onChange={(e) => setCustomPrice(e.target.value)}
                            className="flex-1 bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                          />
                          <button
                            onClick={() => setCustomPrice(activeConflict.serverData.amount.toString())}
                            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-xxs font-mono rounded text-slate-300 transition-colors cursor-pointer"
                          >
                            Use Cloud
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400 font-mono">Custom Notes / Resolution Reason</label>
                        <textarea
                          rows={2}
                          value={customNotes}
                          onChange={(e) => setCustomNotes(e.target.value)}
                          placeholder="Why was this resolution applied?"
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-indigo-500 resize-none font-mono"
                        />
                      </div>
                    </div>

                    <button
                      onClick={() => handleResolve(activeConflict.id, 'merge')}
                      className="w-full py-2 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Confirm & Apply Merged State</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-xs p-6">
              Select a sync conflict from the sidebar queue list to perform verification check.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
