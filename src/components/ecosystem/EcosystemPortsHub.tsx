import React, { useState } from 'react';
import { 
  Building2, 
  MapPin, 
  ShieldCheck, 
  Coins, 
  Store, 
  Handshake, 
  Briefcase, 
  PieChart, 
  Users, 
  Search, 
  Terminal, 
  Zap, 
  CheckCircle2, 
  AlertCircle, 
  ExternalLink, 
  Globe, 
  Lock, 
  RefreshCw, 
  ArrowUpRight, 
  Code, 
  Copy, 
  Send,
  Layers,
  Sparkles,
  Server,
  Activity
} from 'lucide-react';
import { BusinessInfo } from '../../types';
import { api } from '../../lib/api/APIClient';
import { Card } from '../ui/Card';

interface EcosystemPortsHubProps {
  businessInfo?: BusinessInfo;
  onNavigateToTab?: (tab: string) => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

interface PortDescriptor {
  id: string;
  category: 'government' | 'finance' | 'banking' | 'supply_chain' | 'investor';
  title: string;
  provider: string;
  description: string;
  // 'connected': backed by real, working internal API endpoints.
  // 'pending': a real backend module exists but the specific external
  //   registry/bank cross-check this port describes isn't live yet.
  // 'available': no backend service exists for this port yet.
  status: 'connected' | 'available' | 'pending';
  detail: string;
  icon: React.ReactNode;
  // The real internal API path backing this port, if one exists -- these
  // used to be fabricated `https://api.smme411.biz/v1/...` URLs that were
  // never real endpoints anywhere in this codebase.
  apiPath?: string;
  badgeText?: string;
  targetTab?: string;
}

const PORTS_CATALOG: PortDescriptor[] = [
  {
    id: 'port-municipality',
    category: 'government',
    title: 'Municipality OS & Informal Trading Permit Port',
    provider: 'Local Government (City of JHB / CPT / eThekwini)',
    description: 'Direct API pipeline for informal trading bays, municipal zoning approvals, and health inspection certificates.',
    status: 'connected',
    detail: 'Live -- backed by real municipal licence application and compliance-status endpoints.',
    icon: <MapPin className="w-5 h-5 text-amber-400" />,
    apiPath: '/municipal/municipalities',
    badgeText: 'Gov Compliance',
    targetTab: 'municipality'
  },
  {
    id: 'port-sefa',
    category: 'finance',
    title: 'SEFA & SEDA Micro-Capital Direct Match Port',
    provider: 'Department of Small Business Development (DSBD)',
    description: 'Pre-qualified capital grant matching & 80% equipment transfer subsidy underwritten by verified POS ledger density.',
    status: 'pending',
    detail: 'Funding applications are real; live SEFA/SEDA pre-qualification matching against DSBD is not yet integrated.',
    icon: <Coins className="w-5 h-5 text-emerald-400" />,
    apiPath: '/funding/apply',
    badgeText: 'Capital Grant',
    targetTab: 'funding'
  },
  {
    id: 'port-cipc',
    category: 'government',
    title: 'CIPC Enterprise & SARS Tax PIN Sync Port',
    provider: 'Companies and Intellectual Property Commission & SARS',
    description: 'Real-time company registry verification, director identification, and instant Tax Clearance PIN validation.',
    status: 'pending',
    detail: 'Submission & format validation is real; no live CIPC/SARS registry cross-check is configured yet.',
    icon: <ShieldCheck className="w-5 h-5 text-cyan-400" />,
    apiPath: '/verify/manual',
    badgeText: 'Instant Audit',
    targetTab: 'compliance'
  },
  {
    id: 'port-tymebank',
    category: 'banking',
    title: 'TymeBank & Lesaka Merchant Ledger Port',
    provider: 'TymeBank & Lesaka Technologies',
    description: 'Instant settlement of merchant card swipes, Lesaka airtime/electricity VAS sales, and cashbook sync.',
    status: 'pending',
    detail: 'Lesaka VAS has a real (sandboxed) integration; TymeBank settlement is not yet integrated.',
    icon: <Store className="w-5 h-5 text-indigo-400" />,
    apiPath: '/kazang',
    badgeText: 'Banking & VAS',
    targetTab: 'pos'
  },
  {
    id: 'port-captains',
    category: 'supply_chain',
    title: 'Zone Captain Agency & B2B Distribution Port',
    provider: 'Township Economic Development Agency (TEDA)',
    description: 'Connects local spazas with field zone captains, bulk FMCG restock groups, and localized logistics.',
    status: 'available',
    detail: 'Not yet built -- no backend service exists for this port.',
    icon: <Handshake className="w-5 h-5 text-purple-400" />,
    badgeText: 'B2B Wholesale',
    targetTab: 'partners'
  },
  {
    id: 'port-investor',
    category: 'investor',
    title: 'Institutional Investor Data Room & Pitch Port',
    provider: 'Venture Kasi & SA SMME Fund',
    description: 'Cryptographic proof-of-trade data room sharing for seed funding, NDAs, and impact fund cohort selection.',
    status: 'available',
    detail: 'Not yet built -- see the Investor Hub for the current illustrative preview.',
    icon: <Briefcase className="w-5 h-5 text-rose-400" />,
    badgeText: 'Data Room',
    targetTab: 'investor'
  }
];

const CONNECTED_PORTS_COUNT = PORTS_CATALOG.filter(p => p.status === 'connected').length;

export function EcosystemPortsHub({
  businessInfo,
  onNavigateToTab,
  triggerNotification = () => {}
}: EcosystemPortsHubProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedPortId, setSelectedPortId] = useState<string>('port-sefa');
  const [simulatingApi, setSimulatingApi] = useState(false);
  const [apiLogs, setApiLogs] = useState<Array<{ timestamp: string; method: string; url: string; status: number; duration: number; response: any; real: boolean }>>([]);

  const filteredPorts = activeCategory === 'all'
    ? PORTS_CATALOG
    : PORTS_CATALOG.filter(p => p.category === activeCategory);

  const selectedPort = PORTS_CATALOG.find(p => p.id === selectedPortId) || PORTS_CATALOG[0];

  // Only the municipality port has a real, public, safe-to-call GET endpoint
  // behind it today -- every other port either needs business-scoped auth
  // it doesn't have in this generic "ping" context, or has no backend at
  // all yet. Rather than fake a uniform success response for all of them
  // (the previous behavior: a fabricated crypto signature and
  // "LIVE_TELEMETRY_SYNCED" status on every click, for every port), this
  // makes a real call where one is safely possible and otherwise runs a
  // clearly-labeled sandbox simulation.
  const handleTestPing = async (port: PortDescriptor) => {
    setSimulatingApi(true);
    triggerNotification("Testing Port Connection 📡", `Checking ${port.title}...`, "info");

    const startedAt = Date.now();

    if (port.id === 'port-municipality') {
      try {
        const data = await api.get<{ success: boolean; municipalities: any[] }>('/municipal/municipalities');
        const duration = Date.now() - startedAt;
        setApiLogs(prev => [{
          timestamp: new Date().toLocaleTimeString(),
          method: 'GET',
          url: '/api' + port.apiPath,
          status: 200,
          duration,
          response: { success: data.success, municipalitiesReturned: data.municipalities?.length ?? 0 },
          real: true
        }, ...prev.slice(0, 4)]);
        setSimulatingApi(false);
        triggerNotification("Port Ping Successful ✅", `Real response from ${port.provider} in ${duration}ms (HTTP 200 OK)`, "success");
      } catch (err: any) {
        const duration = Date.now() - startedAt;
        setApiLogs(prev => [{
          timestamp: new Date().toLocaleTimeString(),
          method: 'GET',
          url: '/api' + port.apiPath,
          status: 0,
          duration,
          response: { success: false, error: err?.message || 'Request failed' },
          real: true
        }, ...prev.slice(0, 4)]);
        setSimulatingApi(false);
        triggerNotification("Port Ping Failed", `Could not reach ${port.provider}: ${err?.message || 'request failed'}`, "alert");
      }
      return;
    }

    // Sandbox simulation for every other port: no live registry/bank
    // integration exists for them yet, so no real network call is made.
    setTimeout(() => {
      const duration = Math.floor(Math.random() * 15) + 8;
      const newLog = {
        timestamp: new Date().toLocaleTimeString(),
        method: 'GET',
        url: port.apiPath ? '/api' + port.apiPath : '(no backend endpoint yet)',
        status: 200,
        duration,
        response: {
          simulated: true,
          portId: port.id,
          provider: port.provider,
          note: port.detail
        },
        real: false
      };

      setApiLogs(prev => [newLog, ...prev.slice(0, 4)]);
      setSimulatingApi(false);
      triggerNotification("Sandbox Ping Simulated", `${port.provider} has no live integration yet -- this is a simulated response, not a real network call.`, "info");
    }, 600);
  };

  return (
    <div className="space-y-6" id="ecosystem-ports-hub-root">
      {/* HEADER BANNER */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-indigo-950 border border-slate-800 rounded-3xl p-6 shadow-2xl relative overflow-hidden text-slate-100">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-blue-500/10 via-indigo-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 bg-blue-500/15 border border-blue-500/30 text-blue-300 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-blue-400" /> Integrated National Ports Network
              </span>
              <span className="px-3 py-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 rounded-full text-[10px] font-mono font-bold uppercase flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {CONNECTED_PORTS_COUNT} of {PORTS_CATALOG.length} Ports Live
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight font-display flex items-center gap-2.5">
              <Building2 className="w-7 h-7 text-blue-400" />
              Ecosystem Integration Ports
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              Connection hub bridging South African small businesses with local municipalities, development finance institutions (SEFA/SEDA), merchant banking rails, and wholesale distribution networks. Each port below shows its real, current integration status.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full lg:w-auto shrink-0 font-mono">
            <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-0.5">
              <span className="text-[9px] text-slate-400 font-bold uppercase">Live Ports</span>
              <div className="flex items-center gap-1 text-emerald-400 font-black text-base">
                <Zap className="w-4 h-4" /> {CONNECTED_PORTS_COUNT} / {PORTS_CATALOG.length}
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-0.5">
              <span className="text-[9px] text-slate-400 font-bold uppercase">In Development</span>
              <div className="flex items-center gap-1 text-blue-400 font-black text-base">
                <Server className="w-4 h-4" /> {PORTS_CATALOG.length - CONNECTED_PORTS_COUNT} / {PORTS_CATALOG.length}
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-0.5">
              <span className="text-[9px] text-slate-400 font-bold uppercase">Security Tier</span>
              <div className="flex items-center gap-1 text-amber-400 font-black text-xs">
                <Lock className="w-3.5 h-3.5" /> POPIA Compliant
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FILTER BUTTONS */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 p-2 rounded-2xl border border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
          {[
            { id: 'all', label: 'All Ecosystem Ports' },
            { id: 'government', label: '🏛️ Government & Municipal' },
            { id: 'finance', label: '💰 DFI Capital Ports' },
            { id: 'banking', label: '💳 Banking & POS' },
            { id: 'supply_chain', label: '📦 Supply Chain & B2B' },
            { id: 'investor', label: '📈 Investor Data Rooms' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveCategory(tab.id)}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer font-bold ${
                activeCategory === tab.id
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => triggerNotification(
            "Port Status Refreshed",
            `${CONNECTED_PORTS_COUNT} of ${PORTS_CATALOG.length} ports have a real, live backend today; the rest are still in development.`,
            "info"
          )}
          className="text-slate-400 hover:text-slate-100 p-2 rounded-xl bg-slate-900 border border-slate-800 transition cursor-pointer text-xs flex items-center gap-1.5 font-mono"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Ports</span>
        </button>
      </div>

      {/* MAIN PORTS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPorts.map((port) => {
          const isSelected = selectedPortId === port.id;
          return (
            <div
              key={port.id}
              onClick={() => setSelectedPortId(port.id)}
              className={`bg-slate-900/90 border rounded-2xl p-5 shadow-xl space-y-4 transition-all relative overflow-hidden cursor-pointer group ${
                isSelected
                  ? 'border-blue-500 ring-2 ring-blue-500/20 bg-slate-900'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 group-hover:scale-105 transition-transform">
                  {port.icon}
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span className={`px-2.5 py-0.5 rounded-full border text-[9px] font-mono font-bold uppercase flex items-center gap-1 ${
                    port.status === 'connected'
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                      : port.status === 'pending'
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      port.status === 'connected' ? 'bg-emerald-400 animate-ping' : port.status === 'pending' ? 'bg-amber-400' : 'bg-slate-500'
                    }`} />
                    {port.status}
                  </span>

                  {port.badgeText && (
                    <span className="text-[9px] font-mono font-extrabold text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                      {port.badgeText}
                    </span>
                  )}
                </div>
              </div>

              {/* Title & Provider */}
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-mono font-bold block uppercase">{port.provider}</span>
                <h3 className="text-base font-bold text-slate-100 tracking-tight leading-snug group-hover:text-blue-300 transition-colors">
                  {port.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed font-sans line-clamp-2">
                  {port.description}
                </p>
              </div>

              {/* Endpoint & Status Detail */}
              <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5 font-mono text-[10px]">
                <div className="flex justify-between text-slate-400 gap-3">
                  <span className="shrink-0">API Path:</span>
                  <span className="text-slate-200 truncate max-w-[170px]">{port.apiPath ? `/api${port.apiPath}` : 'Not yet provisioned'}</span>
                </div>
                <p className="text-slate-400 leading-relaxed font-sans normal-case">{port.detail}</p>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between gap-2 pt-1 font-mono text-xs">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleTestPing(port);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 font-bold transition flex items-center gap-1 cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5 text-blue-400" />
                  <span>Test Ping</span>
                </button>

                {port.targetTab && onNavigateToTab && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigateToTab(port.targetTab!);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <span>Open Module</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* PORT SANDBOX / API SIMULATOR */}
      <Card radius="3xl" padding="md" className="shadow-2xl space-y-4 text-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400">
                <Code className="w-4 h-4" />
              </span>
              <h3 className="text-lg font-black text-slate-100 uppercase tracking-wider font-mono">
                Port API Sandbox & Connector Console
              </h3>
            </div>
            <p className="text-xs text-slate-400 font-sans">
              Selected Port: <strong className="text-slate-100">{selectedPort.title}</strong> ({selectedPort.provider})
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleTestPing(selectedPort)}
            disabled={simulatingApi}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-4 py-2 rounded-xl font-mono text-xs font-bold shadow-lg flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {simulatingApi ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Simulating Payload...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Execute Port Test Request</span>
              </>
            )}
          </button>
        </div>

        {/* Live Terminal Output */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-xs space-y-3">
          <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2 text-[10px]">
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
              <span>ECOSYSTEM PORT TEST LOGS</span>
            </span>
            <span>REST API v1.4 • POPIA SECURE</span>
          </div>

          {apiLogs.length === 0 ? (
            <p className="text-slate-500 text-[11px] py-4 text-center">No port tests run yet. Click "Execute Port Test Request" to try one.</p>
          ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {apiLogs.map((log, idx) => (
              <div key={idx} className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold">
                      {log.method}
                    </span>
                    <span className="text-slate-300 font-bold">{log.url}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${log.real ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700/60 text-slate-300'}`}>
                      {log.real ? 'Live' : 'Simulated'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className={`font-bold ${log.status >= 200 && log.status < 300 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {log.status > 0 ? `HTTP ${log.status}` : 'Request Failed'}
                    </span>
                    <span className="text-slate-400">({log.duration}ms)</span>
                    <span className="text-slate-500">{log.timestamp}</span>
                  </div>
                </div>

                <pre className="text-[10px] text-emerald-300 bg-slate-950 p-2 rounded-lg border border-slate-800/80 overflow-x-auto">
                  {JSON.stringify(log.response, null, 2)}
                </pre>
              </div>
            ))}
          </div>
          )}
        </div>
      </Card>
    </div>
  );
}

export default EcosystemPortsHub;
