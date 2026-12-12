import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Building2, MapPin, ShieldCheck, Info } from 'lucide-react';
import { businessDiscoveryEngine, BusinessConnection } from '../../lib/network/discovery-engine';
import { BusinessInfo } from '../../types';

interface DiscoveryTabProps {
  businessInfo?: BusinessInfo;
  triggerNotification?: (title: string, message: string, type: 'info' | 'success' | 'alert') => void;
}

export function DiscoveryTab({ businessInfo, triggerNotification }: DiscoveryTabProps) {
  const navigate = useNavigate();
  const [sameIndustry, setSameIndustry] = useState<BusinessConnection[]>([]);
  const [sameLocation, setSameLocation] = useState<BusinessConnection[]>([]);
  const [discoverySearch, setDiscoverySearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!businessInfo?.id) return;
    loadConnections();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessInfo?.id]);

  const loadConnections = async () => {
    setLoading(true);
    try {
      const conn = await businessDiscoveryEngine.findConnections({
        id: businessInfo?.id,
        industry: businessInfo?.industry,
        location: businessInfo?.location
      });
      setSameIndustry(conn.sameIndustry);
      setSameLocation(conn.sameLocation);
    } catch (err) {
      console.error('Error loading discovery connections:', err);
    } finally {
      setLoading(false);
    }
  };

  const matchesSearch = (conn: BusinessConnection) => {
    const searchLower = discoverySearch.toLowerCase();
    if (!searchLower) return true;
    return (
      conn.name.toLowerCase().includes(searchLower) ||
      (conn.location && conn.location.toLowerCase().includes(searchLower)) ||
      (conn.services && conn.services.some((s) => s.toLowerCase().includes(searchLower)))
    );
  };

  const filteredSameIndustry = sameIndustry.filter(matchesSearch);
  const filteredSameLocation = sameLocation.filter(matchesSearch);

  const renderCard = (conn: BusinessConnection, idx: number) => (
    <div
      key={`${conn.id}-${idx}`}
      className="bg-slate-950 border border-slate-800 hover:border-indigo-500/40 p-5 rounded-2xl space-y-3 flex flex-col justify-between transition-all"
    >
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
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

          {typeof conn.trustScore === 'number' && (
            <div className="px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold shrink-0">
              Trust {conn.trustScore}
            </div>
          )}
        </div>

        {conn.services && conn.services.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {conn.services.map((svc, sIdx) => (
              <span
                key={sIdx}
                className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 text-[10px] font-mono"
              >
                {svc}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-slate-900 flex items-center justify-end">
        <button
          type="button"
          onClick={() => navigate(`/business/${conn.id}`)}
          className="px-3 py-1.5 bg-indigo-600/80 hover:bg-indigo-600 text-white font-mono font-bold text-[10px] uppercase rounded-lg transition-all cursor-pointer flex items-center gap-1"
        >
          <Building2 size={12} />
          <span>View Profile</span>
        </button>
      </div>
    </div>
  );

  const renderSection = (title: string, items: BusinessConnection[]) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono">{title}</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map(renderCard)}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Building2 className="text-indigo-400" size={20} />
              <span>Township B2B Business Discovery</span>
            </h2>
            <p className="text-xs text-slate-400">
              Other verified businesses listed in your industry or area, from the public SMME411 directory.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input
                type="text"
                placeholder="Search by name, area or service..."
                value={discoverySearch}
                onChange={(e) => setDiscoverySearch(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          </div>
        </div>

        {!businessInfo?.id ? (
          <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-400">
              Complete your business profile to discover other verified businesses in your industry or area.
            </p>
          </div>
        ) : loading ? (
          <div className="p-8 text-center text-xs font-mono text-slate-400">
            Searching the public business directory...
          </div>
        ) : filteredSameIndustry.length === 0 && filteredSameLocation.length === 0 ? (
          <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-400">
              No other published businesses found yet matching your industry or area in the public directory.
              This fills in as more businesses publish their listing.
            </p>
          </div>
        ) : (
          <div className="space-y-6 pt-2">
            {renderSection('Businesses in your industry', filteredSameIndustry)}
            {renderSection('Businesses in your area', filteredSameLocation)}
          </div>
        )}
      </div>
    </div>
  );
}
