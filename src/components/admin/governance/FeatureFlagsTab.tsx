// src/components/admin/governance/FeatureFlagsTab.tsx
//
// Extracted from OwnerGovernanceHub.tsx -- see StakeholdersTab.tsx for
// context. These module-level flags are a separate system from the
// real src/lib/features/FeatureFlags.ts that MunicipalityOS.tsx
// actually gates rendering on -- nothing in the real POS/Kazang/etc.
// routes reads these specific keys yet (see the parent's
// handleToggleFlag comment), so persisting them records intent, not
// live enforcement.
import React from 'react';
import { Zap, Coins, Building2, Sparkles, MapPin, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { SystemGovernanceConfig } from '../../../lib/system-governance';

interface FeatureFlagsTabProps {
  featureFlags: SystemGovernanceConfig['featureFlags'];
  onToggleFlag: (key: keyof SystemGovernanceConfig['featureFlags'], enabled: boolean) => void;
}

const FLAGS: Array<{ key: keyof SystemGovernanceConfig['featureFlags']; title: string; desc: string; icon: React.ReactNode }> = [
  {
    key: 'pointOfSaleLedger',
    title: 'Point of Sale Ledger & Cashbook',
    desc: 'Double-entry bookkeeping, daily sales recordings, and POS thermal printer export.',
    icon: <Coins className="w-4 h-4 text-emerald-400" />
  },
  {
    key: 'collectiveWholesalePooling',
    title: 'Collective Bulk Wholesale Pooling',
    desc: 'Township bulk goods procurement pools and direct pallet price discounts.',
    icon: <Building2 className="w-4 h-4 text-indigo-400" />
  },
  {
    key: 'investorPitchCohortHub',
    title: 'Investor & Funder Cohort Deal Room',
    desc: 'Institutional due diligence rooms, cohort analytics, and capital disbursement.',
    icon: <Sparkles className="w-4 h-4 text-purple-400" />
  },
  {
    key: 'municipalityPermitsOS',
    title: 'Municipality OS & Informal Trading Bays',
    desc: 'Civic permits, municipal zoning maps, health inspections, and bylaws.',
    icon: <MapPin className="w-4 h-4 text-rose-400" />
  },
  {
    key: 'fieldAgentPttComms',
    title: 'Field Agent PTT Push-to-Talk Comms',
    desc: 'Voice dispatch channels and geo-fenced field auditor verification squad.',
    icon: <ShieldCheck className="w-4 h-4 text-cyan-400" />
  },
  {
    key: 'digitalCertificatesLocker',
    title: 'Cryptographic Certificates & QR Badges',
    desc: 'Digital trust badges, offline tamper-evident certificates, and social share cards.',
    icon: <CheckCircle2 className="w-4 h-4 text-amber-400" />
  },
  {
    key: 'kazangVasTerminals',
    title: 'Lesaka VAS Operating Terminal',
    desc: 'Prepaid airtime, electricity, DSTV, and bill payments for spaza merchants.',
    icon: <Zap className="w-4 h-4 text-yellow-400" />
  },
  {
    key: 'aiBusinessCoach',
    title: 'Gemini AI Business Advisor & Co-Pilot',
    desc: 'Real-time proactive intelligence, sales forecast models, and advisory drawers.',
    icon: <Sparkles className="w-4 h-4 text-blue-400" />
  }
];

export function FeatureFlagsTab({ featureFlags, onToggleFlag }: FeatureFlagsTabProps) {
  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h3 className="text-lg font-black text-slate-100 flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-400" />
          Platform Module Feature Flags
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Instantly enable or disable individual functional modules across SMME411 for maintenance or phased rollouts.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {FLAGS.map(flag => {
          const isEnabled = featureFlags[flag.key];
          return (
            <div
              key={flag.key}
              className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                isEnabled
                  ? 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                  : 'bg-slate-950/30 border-rose-900/30 opacity-70'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-slate-900 rounded-lg border border-slate-800">
                    {flag.icon}
                  </div>
                  <h4 className="text-xs font-bold text-slate-100">{flag.title}</h4>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed max-w-sm">{flag.desc}</p>
                <span className={`text-[9px] font-mono font-bold uppercase inline-block mt-1 ${
                  isEnabled ? 'text-emerald-400' : 'text-rose-400'
                }`}>
                  Status: {isEnabled ? 'ENABLED ✓' : 'DISABLED ✖'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onToggleFlag(flag.key, !isEnabled)}
                className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 shrink-0 ${
                  isEnabled ? 'bg-amber-500' : 'bg-slate-800'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  isEnabled ? 'translate-x-6' : 'translate-x-0'
                }`} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
