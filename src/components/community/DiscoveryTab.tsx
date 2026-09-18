import React, { useState, useEffect } from 'react';
import { Search, Building2, MapPin, Handshake, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { businessDiscoveryEngine, BusinessConnection } from '../../lib/network/discovery-engine';

interface DiscoveryTabProps {
  triggerNotification?: (title: string, message: string, type: 'info' | 'success' | 'alert') => void;
}

export function DiscoveryTab({ triggerNotification }: DiscoveryTabProps) {
  const [connections, setConnections] = useState<BusinessConnection[]>([]);
  const [discoverySearch, setDiscoverySearch] = useState('');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadConnections();
  }, []);

  const loadConnections = async () => {
    setLoading(true);
    try {
      const conn = await businessDiscoveryEngine.findConnections('b-gugulethu-trader');
      const combined = [
        ...conn.suppliers,
        ...conn.customers,
        ...conn.partners,
        ...conn.sameIndustry,
        ...conn.recommended
      ];
      setConnections(combined);
    } catch (err) {
      console.error('Error loading discovery connections:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredConnections = connections.filter((conn) => {
    const searchLower = discoverySearch.toLowerCase();
    const matchesSearch =
      conn.name.toLowerCase().includes(searchLower) ||
      (conn.location && conn.location.toLowerCase().includes(searchLower)) ||
      (conn.products && conn.products.some((p) => p.toLowerCase().includes(searchLower)));
    return matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Building2 className="text-indigo-400" size={20} />
              <span>Township B2B Business Discovery Engine</span>
            </h2>
            <p className="text-xs text-slate-400">
              Discover verified local suppliers, spaza partners, and bulk produce providers within 10km of your enterprise.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input
                type="text"
                placeholder="Search suppliers, products..."
                value={discoverySearch}
                onChange={(e) => setDiscoverySearch(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Sector Filter Chips */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
          {['All', 'Suppliers', 'Fresh Produce', 'Hardware', 'FMCG', 'Logistics'].map((sector) => (
            <button
              type="button"
              key={sector}
              onClick={() => setSectorFilter(sector)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                sectorFilter === sector
                  ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-850'
              }`}
            >
              {sector}
            </button>
          ))}
        </div>

        {/* Connections Grid */}
        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-slate-400">
            Scanning local township network...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {filteredConnections.map((conn, idx) => (
              <div
                key={idx}
                className="bg-slate-950 border border-slate-850 hover:border-indigo-500/40 p-5 rounded-2xl space-y-3 flex flex-col justify-between transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                        <span>{conn.name}</span>
                        <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                      </h3>
                      {conn.location && (
                        <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 font-mono">
                          <MapPin size={12} className="text-indigo-400" />
                          <span>{conn.location}</span>
                        </span>
                      )}
                    </div>

                    {conn.trustScore && (
                      <div className="px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold shrink-0">
                        DNA {conn.trustScore}
                      </div>
                    )}
                  </div>

                  {conn.products && conn.products.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {conn.products.map((prod, pIdx) => (
                        <span
                          key={pIdx}
                          className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 text-[10px] font-mono"
                        >
                          {prod}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-900 flex items-center justify-between">
                  {conn.match && (
                    <span className="text-[10px] font-mono text-indigo-300 font-bold flex items-center gap-1">
                      <Sparkles size={12} className="text-amber-400" />
                      <span>{conn.match}% Match</span>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (triggerNotification) {
                        triggerNotification('Connection Request Sent 🤝', `Invitation dispatched to ${conn.name}.`, 'success');
                      }
                    }}
                    className="px-3 py-1.5 bg-indigo-600/80 hover:bg-indigo-600 text-white font-mono font-bold text-[10px] uppercase rounded-lg transition-all cursor-pointer flex items-center gap-1 ml-auto"
                  >
                    <Handshake size={12} />
                    <span>Connect</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
