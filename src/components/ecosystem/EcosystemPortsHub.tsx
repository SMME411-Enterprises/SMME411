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
  status: 'connected' | 'available' | 'pending';
  icon: React.ReactNode;
  latencyMs: number;
  uptime: string;
  endpoint: string;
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
    icon: <MapPin className="w-5 h-5 text-amber-400" />,
    latencyMs: 14,
    uptime: '99.9%',
    endpoint: 'https://api.smme411.biz/v1/gov/municipality',
    badgeText: 'Gov Compliance',
    targetTab: 'municipality'
  },
  {
    id: 'port-sefa',
    category: 'finance',
    title: 'SEFA & SEDA Micro-Capital Direct Match Port',
    provider: 'Department of Small Business Development (DSBD)',
    description: 'Pre-qualified capital grant matching & 80% equipment transfer subsidy underwritten by verified POS ledger density.',
    status: 'connected',
    icon: <Coins className="w-5 h-5 text-emerald-400" />,
    latencyMs: 18,
    uptime: '100%',
    endpoint: 'https://api.smme411.biz/v1/dfi/sefa-match',
    badgeText: 'Capital Grant',
    targetTab: 'funding'
  },
  {
    id: 'port-cipc',
    category: 'government',
    title: 'CIPC Enterprise & SARS Tax PIN Sync Port',
    provider: 'Companies and Intellectual Property Commission & SARS',
    description: 'Real-time company registry verification, director identification, and instant Tax Clearance PIN validation.',
    status: 'connected',
    icon: <ShieldCheck className="w-5 h-5 text-cyan-400" />,
    latencyMs: 9,
    uptime: '99.98%',
    endpoint: 'https://api.smme411.biz/v1/compliance/cipc-sars',
    badgeText: 'Instant Audit',
    targetTab: 'compliance'
  },
  {
    id: 'port-tymebank',
    category: 'banking',
    title: 'TymeBank & Kazang Merchant Ledger Port',
    provider: 'TymeBank & Lesaka Technologies',
    description: 'Instant settlement of merchant card swipes, Kazang airtime/electricity VAS sales, and cashbook sync.',
    status: 'connected',
    icon: <Store className="w-5 h-5 text-indigo-400" />,
    latencyMs: 11,
    uptime: '99.99%',
    endpoint: 'https://api.smme411.biz/v1/banking/tymebank-kazang',
    badgeText: 'Banking & VAS',
    targetTab: 'pos'
  },
  {
    id: 'port-captains',
    category: 'supply_chain',
    title: 'Zone Captain Agency & B2B Distribution Port',
    provider: 'Township Economic Development Agency (TEDA)',
    description: 'Connects local spazas with field zone captains, bulk FMCG restock groups, and localized logistics.',
    status: 'connected',
    icon: <Handshake className="w-5 h-5 text-purple-400" />,
    latencyMs: 22,
    uptime: '99.8%',
    endpoint: 'https://api.smme411.biz/v1/supply/zone-captains',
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
    icon: <Briefcase className="w-5 h-5 text-rose-400" />,
    latencyMs: 25,
    uptime: '99.7%',
    endpoint: 'https://api.smme411.biz/v1/investor/pitch-cohorts',
    badgeText: 'Data Room',
    targetTab: 'investor'
  }
];

export function EcosystemPortsHub({
  businessInfo,
  onNavigateToTab,
  triggerNotification = () => {}
}: EcosystemPortsHubProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedPortId, setSelectedPortId] = useState<string>('port-sefa');
  const [simulatingApi, setSimulatingApi] = useState(false);
  const [apiLogs, setApiLogs] = useState<Array<{ timestamp: string; method: string; url: string; status: number; duration: number; response: any }>>([
    {
      timestamp: new Date().toLocaleTimeString(),
      method: 'GET',
      url: 'https://api.smme411.biz/v1/dfi/sefa-match?trust_score=785',
      status: 200,
      duration: 18,
      response: {
        status: 'PRE_APPROVED',
        matchAmount: 250000,
        grantTier: 'Level 4 Elite',
        interestRatePct: 4.5,
        sedaEquipmentSubsidyEligible: true
      }
    }
  ]);

  const filteredPorts = activeCategory === 'all'
    ? PORTS_CATALOG
    : PORTS_CATALOG.filter(p => p.category === activeCategory);

  const selectedPort = PORTS_CATALOG.find(p => p.id === selectedPortId) || PORTS_CATALOG[0];

  const handleTestPing = (port: PortDescriptor) => {
    setSimulatingApi(true);
    triggerNotification("Testing Port Connection 📡", `Sending HTTP GET request to ${port.title}...`, "info");

    setTimeout(() => {
      const isSuccess = true;
      const duration = Math.floor(Math.random() * 15) + 8;
      const newLog = {
        timestamp: new Date().toLocaleTimeString(),
        method: 'POST',
        url: port.endpoint + '/test-ping',
        status: 200,
        duration,
        response: {
          success: true,
          portId: port.id,
          provider: port.provider,
          latencyMs: duration,
          integritySignature: 'sha256:' + Math.random().toString(36).substring(2, 12),
          payloadStatus: 'LIVE_TELEMETRY_SYNCED',
          timestamp: new Date().toISOString()
        }
      };

      setApiLogs(prev => [newLog, ...prev.slice(0, 4)]);
      setSimulatingApi(false);
      triggerNotification("Port Ping Successful ✅", `Connected to ${port.provider} in ${duration}ms (HTTP 200 OK)`, "success");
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
                <CheckCircle2 className="w-3 h-3" /> 6 Active Ports Live
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-display flex items-center gap-2.5">
              <Building2 className="w-7 h-7 text-blue-400" />
              Ecosystem Integration Ports
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              Central connection hub bridging South African small businesses with local municipalities, development finance institutions (SEFA/SEDA), merchant banking rails, and wholesale distribution networks.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full lg:w-auto shrink-0 font-mono">
            <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-0.5">
              <span className="text-[9px] text-slate-400 font-bold uppercase">Avg Latency</span>
              <div className="flex items-center gap-1 text-emerald-400 font-black text-base">
                <Zap className="w-4 h-4" /> 12.4 ms
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-0.5">
              <span className="text-[9px] text-slate-400 font-bold uppercase">Uptime Rate</span>
              <div className="flex items-center gap-1 text-blue-400 font-black text-base">
                <Server className="w-4 h-4" /> 99.95%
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
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 p-2 rounded-2xl border border-slate-850">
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
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => triggerNotification("Refreshing Port Connections...", "All 6 ecosystem APIs pinged & confirmed active.", "info")}
          className="text-slate-400 hover:text-white p-2 rounded-xl bg-slate-900 border border-slate-800 transition cursor-pointer text-xs flex items-center gap-1.5 font-mono"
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
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[9px] font-mono font-bold uppercase flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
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
                <h3 className="text-base font-bold text-white tracking-tight leading-snug group-hover:text-blue-300 transition-colors">
                  {port.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed font-sans line-clamp-2">
                  {port.description}
                </p>
              </div>

              {/* Endpoint & Stats */}
              <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-850/80 space-y-1 font-mono text-[10px]">
                <div className="flex justify-between text-slate-400">
                  <span>Endpoint URL:</span>
                  <span className="text-slate-200 truncate max-w-[170px]">{port.endpoint}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Ping Latency / Uptime:</span>
                  <span className="text-emerald-400 font-bold">{port.latencyMs}ms • {port.uptime}</span>
                </div>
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
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4 text-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400">
                <Code className="w-4 h-4" />
              </span>
              <h3 className="text-lg font-black text-white uppercase tracking-wider font-mono">
                Port API Sandbox & Connector Console
              </h3>
            </div>
            <p className="text-xs text-slate-400 font-sans">
              Selected Port: <strong className="text-white">{selectedPort.title}</strong> ({selectedPort.provider})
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
        <div className="bg-slate-950 border border-slate-850 rounded-2xl p-4 font-mono text-xs space-y-3">
          <div className="flex items-center justify-between text-slate-400 border-b border-slate-850 pb-2 text-[10px]">
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
              <span>LIVE ECOSYSTEM WEBHOOK TELEMETRY LOGS</span>
            </span>
            <span>REST API v1.4 • POPIA SECURE</span>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {apiLogs.map((log, idx) => (
              <div key={idx} className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-bold">
                      {log.method}
                    </span>
                    <span className="text-slate-300 font-bold">{log.url}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="text-emerald-400 font-bold">HTTP {log.status} OK</span>
                    <span className="text-slate-400">({log.duration}ms)</span>
                    <span className="text-slate-500">{log.timestamp}</span>
                  </div>
                </div>

                <pre className="text-[10px] text-emerald-300 bg-slate-950 p-2 rounded-lg border border-slate-850/80 overflow-x-auto">
                  {JSON.stringify(log.response, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default EcosystemPortsHub;
