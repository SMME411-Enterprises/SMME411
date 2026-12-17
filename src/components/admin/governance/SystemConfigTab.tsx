// src/components/admin/governance/SystemConfigTab.tsx
//
// Extracted from OwnerGovernanceHub.tsx -- see StakeholdersTab.tsx for
// context on this split. All config state and persistence stay in the
// parent (systemGovernanceStore); this is pure presentation over it.
import React from 'react';
import { Sliders, Save, CheckCircle2 } from 'lucide-react';
import { SystemGovernanceConfig, SystemOperatingMode } from '../../../lib/system-governance';

interface SystemConfigTabProps {
  systemConfig: SystemGovernanceConfig;
  setSystemConfig: React.Dispatch<React.SetStateAction<SystemGovernanceConfig>>;
  isConfigSaving: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onResetDefaults: () => void;
}

const OPERATING_MODES: Array<{ mode: SystemOperatingMode; title: string; desc: string; badgeClass: string }> = [
  {
    mode: 'production',
    title: 'Live Production',
    desc: 'Full operational status across all POS, verification and funding rails.',
    badgeClass: 'text-emerald-400 border-emerald-500/40 bg-emerald-950/20'
  },
  {
    mode: 'maintenance',
    title: 'Scheduled Maintenance',
    desc: 'Restricts public updates and displays maintenance banner to non-owners.',
    badgeClass: 'text-amber-400 border-amber-500/40 bg-amber-950/20'
  },
  {
    mode: 'emergency_lock',
    title: 'Emergency Lock',
    desc: 'Freezes financial dispatches and sensitive database sync immediately.',
    badgeClass: 'text-rose-400 border-rose-500/40 bg-rose-950/20'
  },
  {
    mode: 'training_sandbox',
    title: 'Training Sandbox',
    desc: 'Simulates financial ledger rails & test CIPC verification without live SARS calls.',
    badgeClass: 'text-blue-400 border-blue-500/40 bg-blue-950/20'
  }
];

export function SystemConfigTab({ systemConfig, setSystemConfig, isConfigSaving, onSubmit, onResetDefaults }: SystemConfigTabProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-lg font-black text-slate-100 flex items-center gap-2">
              <Sliders className="w-5 h-5 text-amber-400" />
              System Operations & Platform Governance Rules
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Adjust global thresholds, fee schedules, KYC engines, and compliance pipelines across South Africa.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetDefaults}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer"
            >
              Reset Defaults
            </button>
            <button
              type="submit"
              disabled={isConfigSaving}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-amber-500/20 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isConfigSaving ? 'Saving...' : 'Save System Changes'}</span>
            </button>
          </div>
        </div>

        {/* SECTION 1: SYSTEM OPERATING MODE */}
        <div className="space-y-3">
          <label className="text-xs font-mono font-bold uppercase text-slate-300 tracking-wider block">
            1. System Operational Status Mode
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {OPERATING_MODES.map(m => {
              const isSelected = systemConfig.systemMode === m.mode;
              return (
                <div
                  key={m.mode}
                  onClick={() => setSystemConfig(prev => ({ ...prev, systemMode: m.mode }))}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer relative ${
                    isSelected
                      ? 'border-amber-500 bg-amber-950/30 ring-2 ring-amber-500/30'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${m.badgeClass}`}>
                      {m.title}
                    </span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-amber-400" />}
                  </div>
                  <p className="text-xs text-slate-300 font-sans">{m.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 2: FINANCIAL & TRADING PARAMETERS */}
        <div className="space-y-4 border-t border-slate-800/80 pt-6">
          <label className="text-xs font-mono font-bold uppercase text-slate-300 tracking-wider block">
            2. Financial & Institutional Capital Parameters
          </label>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl space-y-2">
              <span className="text-xs font-bold text-slate-200">Platform Transaction Fee (%)</span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="0"
                  max="5"
                  step="0.1"
                  value={systemConfig.platformCommissionRatePct}
                  onChange={e => setSystemConfig(prev => ({ ...prev, platformCommissionRatePct: Number(e.target.value) }))}
                  className="flex-1 accent-amber-500"
                />
                <span className="text-sm font-mono font-black text-amber-400 w-12 text-right">
                  {systemConfig.platformCommissionRatePct}%
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block">Set to 0.0% to preserve the R0 SMME Free Advantage.</span>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl space-y-2">
              <span className="text-xs font-bold text-slate-200">Grant Match Min Score</span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="500"
                  max="900"
                  step="10"
                  value={systemConfig.minimumTrustScoreForGrants}
                  onChange={e => setSystemConfig(prev => ({ ...prev, minimumTrustScoreForGrants: Number(e.target.value) }))}
                  className="flex-1 accent-amber-500"
                />
                <span className="text-sm font-mono font-black text-amber-400 w-12 text-right">
                  {systemConfig.minimumTrustScoreForGrants}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block">Minimum Trust Score to unlock SEFA / DSBD equipment grant matching.</span>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl space-y-2">
              <span className="text-xs font-bold text-slate-200">Max Wholesale Credit (ZAR)</span>
              <div className="flex items-center gap-2">
                <span className="text-slate-400 font-mono text-xs">R</span>
                <input
                  type="number"
                  value={systemConfig.maxWholesaleCreditZar}
                  onChange={e => setSystemConfig(prev => ({ ...prev, maxWholesaleCreditZar: Number(e.target.value) }))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono"
                />
              </div>
              <span className="text-[10px] text-slate-400 block">Maximum 30-day stock float line per registered spaza node.</span>
            </div>
          </div>
        </div>

        {/* SECTION 3: VERIFICATION & FIELD ENGINES */}
        <div className="space-y-4 border-t border-slate-800/80 pt-6">
          <label className="text-xs font-mono font-bold uppercase text-slate-300 tracking-wider block">
            3. Verification, KYC & Field Operations
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-slate-200 block">Auto-KYC Verification</span>
                <span className="text-[10px] text-slate-400">Instantly verifies businesses exceeding threshold</span>
              </div>
              <button
                type="button"
                onClick={() => setSystemConfig(prev => ({ ...prev, autoKycVerificationEnabled: !prev.autoKycVerificationEnabled }))}
                className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 ${
                  systemConfig.autoKycVerificationEnabled ? 'bg-amber-500' : 'bg-slate-800'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  systemConfig.autoKycVerificationEnabled ? 'translate-x-6' : 'translate-x-0'
                }`} />
              </button>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-slate-200 block">CIPC / SARS Live Gateway</span>
                <span className="text-[10px] text-slate-400">Direct real-time company tax pin validation</span>
              </div>
              <button
                type="button"
                onClick={() => setSystemConfig(prev => ({ ...prev, cipcSarsLiveGatewayEnabled: !prev.cipcSarsLiveGatewayEnabled }))}
                className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 ${
                  systemConfig.cipcSarsLiveGatewayEnabled ? 'bg-emerald-500' : 'bg-slate-800'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  systemConfig.cipcSarsLiveGatewayEnabled ? 'translate-x-6' : 'translate-x-0'
                }`} />
              </button>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-slate-200 block">WhatsApp Auto-Responder</span>
                <span className="text-[10px] text-slate-400">Instant bot support on +27 dispatch channels</span>
              </div>
              <button
                type="button"
                onClick={() => setSystemConfig(prev => ({ ...prev, whatsAppBotAutoResponder: !prev.whatsAppBotAutoResponder }))}
                className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 ${
                  systemConfig.whatsAppBotAutoResponder ? 'bg-emerald-500' : 'bg-slate-800'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  systemConfig.whatsAppBotAutoResponder ? 'translate-x-6' : 'translate-x-0'
                }`} />
              </button>
            </div>
          </div>
        </div>

        {/* Save Action Bar */}
        <div className="border-t border-slate-800/80 pt-6 flex justify-end">
          <button
            type="submit"
            disabled={isConfigSaving}
            className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs font-mono uppercase tracking-wider flex items-center gap-2 shadow-xl shadow-amber-500/20 cursor-pointer transition-all hover:scale-102"
          >
            <Save className="w-4 h-4" />
            <span>{isConfigSaving ? 'Saving System Changes...' : 'Commit System Configuration'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
