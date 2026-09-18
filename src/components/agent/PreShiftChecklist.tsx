// src/components/agent/PreShiftChecklist.tsx
import React from 'react';
import { Shirt, BatteryCharging, FileText, CheckCircle2, Unlock, Lock } from 'lucide-react';

interface PreShiftChecklistProps {
  checklist: {
    brandedGear: boolean;
    tabletCharge: boolean;
    printedManuals: boolean;
  };
  setChecklist: React.Dispatch<React.SetStateAction<{
    brandedGear: boolean;
    tabletCharge: boolean;
    printedManuals: boolean;
  }>>;
  scannedBadge: { id: string; timestamp: string } | null;
  setScannedBadge: (badge: any) => void;
  setIsNfcModalOpen: (open: boolean) => void;
  setNfcState: (state: 'error' | 'idle' | 'success' | 'processing' | 'scanning') => void;
  setNfcProgress: (progress: number) => void;
  setNfcLog: (log: any) => void;
  setShiftStarted: (started: boolean) => void;
  onTriggerNotification?: (msg: string, type: 'success' | 'alert' | 'info') => void;
}

export function PreShiftChecklist({
  checklist,
  setChecklist,
  scannedBadge,
  setScannedBadge,
  setIsNfcModalOpen,
  setNfcState,
  setNfcProgress,
  setNfcLog,
  setShiftStarted,
  onTriggerNotification
}: PreShiftChecklistProps) {
  return (
    <div className="bg-slate-950/40 border border-slate-900 rounded-2xl p-5" id="preshift-checklist-subcomponent">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="space-y-1 text-center pb-4 border-b border-slate-900">
          <div className="mx-auto w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Lock className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-mono font-black text-slate-200 uppercase tracking-wider">Pre-Shift Verification Checklist</h4>
          <p className="text-[11px] text-slate-400 font-sans max-w-sm mx-auto leading-relaxed">
            Please complete the safety and uniform verification items to activate active tracking and unlock field visits mapping.
          </p>
        </div>

        <div className="space-y-3">
          {/* Item 1: Branded Gear */}
          <div 
            onClick={() => {
              if (checklist.brandedGear) {
                setChecklist(prev => ({ ...prev, brandedGear: false }));
                setScannedBadge(null);
                if (onTriggerNotification) {
                  onTriggerNotification("Gear verification reset. NFC badge scan required.", "info");
                }
              } else {
                setIsNfcModalOpen(true);
                setNfcState('idle');
                setNfcProgress(0);
                setNfcLog([
                  `[NFC Core] Handshake engine ready. Standby...`,
                  `[Enclave] Securing hardware-bound cryptographic keys...`
                ]);
              }
            }}
            className={`p-4 rounded-xl border transition-all duration-205 cursor-pointer flex items-center justify-between gap-4 ${
              checklist.brandedGear 
                ? 'bg-emerald-950/20 border-emerald-500/40 hover:bg-emerald-950/30' 
                : 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-lg border transition-colors ${
                checklist.brandedGear 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                  : 'bg-slate-950 border-slate-850 text-slate-400'
              }`}>
                <Shirt className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 text-left">
                <span className="text-xs font-bold text-slate-200 block font-mono">1. Branded Ambassador Gear</span>
                <span className="text-[11px] text-slate-400 block font-sans">
                  Confirming you are wearing your green South African SMME Hub polo and Photo ID badge.
                </span>
                {checklist.brandedGear && scannedBadge ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 mt-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono rounded-md font-bold uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    NFC Verified: {scannedBadge.id} ({scannedBadge.timestamp})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 mt-1 bg-slate-900 border border-slate-880 text-slate-400 text-[10px] font-mono rounded-md uppercase hover:text-emerald-400 hover:border-emerald-500/30 transition-colors">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                    Tap to scan NFC Tag / uniform ID badge
                  </span>
                )}
              </div>
            </div>
            <button 
              type="button"
              className={`w-6 h-6 rounded flex items-center justify-center transition-all shrink-0 ${
                checklist.brandedGear 
                  ? 'bg-emerald-500 border border-emerald-600 text-slate-950' 
                  : 'border border-slate-700 bg-slate-950 text-transparent'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {/* Item 2: Tablet Charge */}
          <div 
            onClick={() => setChecklist(prev => ({ ...prev, tabletCharge: !prev.tabletCharge }))}
            className={`p-4 rounded-xl border transition-all duration-205 cursor-pointer flex items-center justify-between gap-4 ${
              checklist.tabletCharge 
                ? 'bg-emerald-950/20 border-emerald-500/40 hover:bg-emerald-950/30' 
                : 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-lg border transition-colors ${
                checklist.tabletCharge 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                  : 'bg-slate-950 border-slate-850 text-slate-400'
              }`}>
                <BatteryCharging className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 text-left">
                <span className="text-xs font-bold text-slate-200 block font-mono">2. Smart Tablet Charged</span>
                <span className="text-[11px] text-slate-400 block font-sans">
                  Minimum battery level verification (&gt;80%) to ensure continuous local offline database syncing.
                </span>
              </div>
            </div>
            <button 
              type="button"
              className={`w-6 h-6 rounded flex items-center justify-center transition-all shrink-0 ${
                checklist.tabletCharge 
                  ? 'bg-emerald-500 border border-emerald-600 text-slate-950' 
                  : 'border border-slate-700 bg-slate-950 text-transparent'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {/* Item 3: Printed Manuals */}
          <div 
            onClick={() => setChecklist(prev => ({ ...prev, printedManuals: !prev.printedManuals }))}
            className={`p-4 rounded-xl border transition-all duration-205 cursor-pointer flex items-center justify-between gap-4 ${
              checklist.printedManuals 
                ? 'bg-emerald-950/20 border-emerald-500/40 hover:bg-emerald-950/30' 
                : 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-lg border transition-colors ${
                checklist.printedManuals 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                  : 'bg-slate-950 border-slate-850 text-slate-400'
              }`}>
                <FileText className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 text-left">
                <span className="text-xs font-bold text-slate-200 block font-mono">3. Printed Manuals Pack</span>
                <span className="text-[11px] text-slate-400 block font-sans">
                  Verifying presence of at least 15 physical copies of SMME handbook and co-op funding brochures.
                </span>
              </div>
            </div>
            <button 
              type="button"
              className={`w-6 h-6 rounded flex items-center justify-center transition-all shrink-0 ${
                checklist.printedManuals 
                  ? 'bg-emerald-500 border border-emerald-600 text-slate-950' 
                  : 'border border-slate-700 bg-slate-950 text-transparent'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-900 space-y-3">
          <button
            disabled={!(checklist.brandedGear && checklist.tabletCharge && checklist.printedManuals)}
            onClick={() => {
              setShiftStarted(true);
              if (onTriggerNotification) {
                onTriggerNotification("Shift successfully activated! Visits tab features and route mappings are now enabled.", "success");
              }
            }}
            className={`w-full py-3.5 px-6 font-mono font-bold text-xs rounded-xl flex items-center justify-center gap-2 tracking-wide uppercase transition-all duration-300 ${
              (checklist.brandedGear && checklist.tabletCharge && checklist.printedManuals)
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg hover:shadow-emerald-500/10 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0'
                : 'bg-slate-800 text-slate-500 border border-slate-850 cursor-not-allowed'
            }`}
          >
            <Unlock className="w-4 h-4" />
            Activate Field Shift & Unlock Visits Tab
          </button>
          <p className="text-[10px] text-slate-500 text-center font-mono uppercase tracking-wider">
            {checklist.brandedGear && checklist.tabletCharge && checklist.printedManuals 
              ? "✓ All items verified. Shift launch approved." 
              : "⚠️ Verify all 3 compliance items to enable active navigation & check-ins."}
          </p>
        </div>
      </div>
    </div>
  );
}
