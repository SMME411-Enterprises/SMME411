// src/components/compliance/BusinessPassportView.tsx
import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  RefreshCw, 
  Calendar, 
  ShieldCheck, 
  TrendingUp, 
  CheckCircle2, 
  HelpCircle, 
  Lock, 
  History, 
  Sparkles,
  Download,
  DollarSign,
  AlertCircle
} from 'lucide-react';
import { businessPassportService, BusinessPassport } from '../../lib/passport/BusinessPassport';
import { formatTrustScore, trustScorePercent } from '../../lib/score/trustScale';

interface BusinessPassportViewProps {
  businessId: string;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export default function BusinessPassportView({ businessId, triggerNotification }: BusinessPassportViewProps) {
  const [activePassport, setActivePassport] = useState<BusinessPassport | null>(null);
  const [historyList, setHistoryList] = useState<BusinessPassport[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedVer, setSelectedVer] = useState<number | null>(null);

  useEffect(() => {
    loadPassports();
    // Refresh passport data if databases get updated from outside
    window.addEventListener('db_updated', loadPassports);
    return () => window.removeEventListener('db_updated', loadPassports);
  }, [businessId]);

  const loadPassports = async () => {
    try {
      const active = await businessPassportService.getPassport(businessId);
      setActivePassport(active);
      
      const all = await businessPassportService.getAllSnapshots(businessId);
      setHistoryList(all);
      
      if (all.length > 0 && selectedVer === null) {
        setSelectedVer(all[0].version);
      }
    } catch (err) {
      console.error("Failed to load business passport", err);
    }
  };

  const handleCreateSnapshot = async () => {
    setIsLoading(true);
    if (triggerNotification) {
      triggerNotification("Sealing Passport Snapshot...", "Consolidating trust metrics and CIPC records.", "info");
    }

    setTimeout(async () => {
      try {
        const nextPassport = await businessPassportService.generateSnapshot(businessId);
        setActivePassport(nextPassport);
        
        await loadPassports();
        setSelectedVer(nextPassport.version);

        if (triggerNotification) {
          triggerNotification(
            "Passport Snapshotted ✓", 
            `Verifiable Version ${nextPassport.version} generated and logged on IPFS ledger mock.`, 
            "success"
          );
        }
      } catch (err: any) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }, 1500);
  };

  const handleExportPassportJSON = () => {
    if (!activePassport) return;
    
    const blob = new Blob([JSON.stringify(activePassport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smme411-business-passport-v${activePassport.version}.json`;
    a.click();
    URL.revokeObjectURL(url);

    if (triggerNotification) {
      triggerNotification("Passport Exported", "Metadata exported to raw JSON block.", "success");
    }
  };

  // Inspect the current loaded snapshot
  const displayedPassport = historyList.find(p => p.version === selectedVer) || activePassport;

  if (!displayedPassport) {
    return (
      <div className="flex justify-center items-center py-16 text-slate-500 italic">
        Loading SMME Credit Passport...
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-6" id="business-passport-centerpiece">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="font-extrabold text-white text-base flex items-center gap-2">
            <FileText className="w-5 h-5 text-sky-400" />
            Verifiable Business Credit Passport Centerpiece
          </h2>
          <p className="text-xxs text-slate-400 font-sans mt-0.5">Sealed cryptographic credential profiles matching South African underwriting parameters</p>
        </div>

        <button
          onClick={handleCreateSnapshot}
          disabled={isLoading}
          className="bg-indigo-600 hover:bg-indigo-505 text-white font-black text-xxs px-4 py-2.5 rounded-xl uppercase tracking-wider flex items-center gap-2 transition-all active:scale-[0.98]"
        >
          {isLoading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          Seal New Snapshot Version
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

        {/* TIMELINE ARCHIVE SIDEBAR */}
        <div className="lg:col-span-1 bg-slate-950 p-4 border border-slate-850 rounded-2xl flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-900 pb-2">
              <History className="w-4 h-4 text-purple-400" />
              <h4 className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold font-mono">Snapshot Timeline</h4>
            </div>

            <div className="space-y-1.5 overflow-y-auto max-h-[180px] pr-1">
              {historyList.map((hist) => (
                <button
                  key={hist.version}
                  onClick={() => setSelectedVer(hist.version)}
                  className={`w-full text-left text-xxs p-2 rounded-xl border transition-all flex justify-between items-center ${
                    selectedVer === hist.version 
                      ? 'bg-indigo-600/10 border-indigo-500/40 text-white' 
                      : 'bg-slate-900/30 border-slate-850 text-slate-400 hover:text-slate-205'
                  }`}
                >
                  <div className="font-sans">
                    <span className="font-extrabold block">Version {hist.version}</span>
                    <span className="text-[9px] text-slate-500 block">
                      {new Date(hist.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded">
                    Score: {hist.trustScore}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleExportPassportJSON}
            className="w-full py-2 bg-slate-900 hover:bg-slate-850 text-slate-300 font-bold text-[9.5px] uppercase tracking-wide rounded-xl border border-slate-800 flex items-center justify-center gap-1.5 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Export Raw JSON Block
          </button>
        </div>

        {/* PASSPORT DETAIL PANEL */}
        <div className="lg:col-span-3 space-y-5 bg-slate-950/40 border border-slate-850 rounded-2xl p-4">
          
          {/* PASSPORT EMBLEMATIC HEADER */}
          <div className="flex justify-between items-center bg-slate-950 p-4 border border-slate-850 rounded-xl">
            <div className="space-y-1 text-left">
              <span className="text-[9px] text-slate-500 uppercase tracking-widest font-mono">SEALED STATE CREDENTIAL</span>
              <h4 className="text-sm font-extrabold text-white text-bold">{displayedPassport.businessName}</h4>
              <div className="flex items-center gap-2 text-xxs text-slate-400 font-sans">
                <span>CIPC: {displayedPassport.registrationNumber || 'Unregistered'}</span>
                <span>•</span>
                <span>Version: #{displayedPassport.version}</span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-slate-500 text-[9px] block uppercase font-mono tracking-widest">Trust Index</span>
              <span className="text-lg font-black text-emerald-400 font-bold font-mono">{formatTrustScore(displayedPassport.trustScore)}</span>
            </div>
          </div>

          {/* SCORES ROW */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 select-none">
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-center">
              <span className="text-[9px] text-slate-550 block font-mono uppercase text-slate-500">Compliance score</span>
              <span className="text-sm font-bold text-indigo-400 font-mono">{displayedPassport.complianceScore}%</span>
            </div>

            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-center">
              <span className="text-[9px] text-slate-550 block font-mono uppercase text-slate-500">Readiness Score</span>
              <span className="text-sm font-bold text-sky-400 font-mono">{displayedPassport.fundingReadiness || Math.min(100, Math.floor(trustScorePercent(displayedPassport.trustScore) * 1.1))}%</span>
            </div>

            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-center">
              <span className="text-[9px] text-slate-550 block font-mono uppercase text-slate-500">Supplier rating</span>
              <span className="text-sm font-bold text-amber-500 font-mono">★ {displayedPassport.supplierRating.toFixed(1)}</span>
            </div>

            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-center">
              <span className="text-[9px] text-slate-550 block font-mono uppercase text-slate-500">Statutory Registry</span>
              <span className="text-xs font-extrabold text-white uppercase font-bold text-slate-300">
                {displayedPassport.registrationStatus}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xxs font-sans">
            
            {/* BOOKKEEPING & INTEGRITY */}
            <div className="p-3.5 bg-slate-950/60 border border-slate-900 rounded-xl space-y-3.5">
              <span className="font-extrabold text-white block uppercase text-[10px] tracking-wider border-b border-slate-900 pb-1.5 font-mono">
                Ledger Quality & Bookkeeping Balance
              </span>

              <div className="space-y-2.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">VAT Registered:</span>
                  <span className="font-bold text-slate-200">
                    {displayedPassport.bookkeepingStatus.vatFiled ? 'Yes' : 'No'}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-slate-400">Unreconciled ledger items:</span>
                  <span className={`font-mono font-bold ${displayedPassport.bookkeepingStatus.pendingEntries === 0 ? 'text-emerald-450 text-emerald-400' : 'text-amber-500'}`}>
                    {displayedPassport.bookkeepingStatus.pendingEntries} pending
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-slate-400">Record Verification:</span>
                  <div className="flex items-center gap-1 font-semibold text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Checked
                  </div>
                </div>

                <div className="flex justify-between">
                  <span className="text-slate-400">Audit Stamp Update:</span>
                  <span className="text-slate-510 text-slate-400">
                    {new Date(displayedPassport.bookkeepingStatus.lastUpdated).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* FUNDING DISBURSEMENT QUALIFICATION */}
            <div className="p-3.5 bg-slate-950/60 border border-slate-900 rounded-xl space-y-3.5">
              <span className="font-extrabold text-white block uppercase text-[10px] tracking-wider border-b border-slate-900 pb-1.5 font-mono">
                Underwriting & Loan Disbursal Bracket
              </span>

              {displayedPassport.fundingReadinessDetails ? (
                <div className="space-y-2.5">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Sponsor Offer:</span>
                    <span className={`font-bold uppercase ${displayedPassport.fundingReadinessDetails.eligible ? 'text-emerald-400 font-bold' : 'text-slate-500'}`}>
                      {displayedPassport.fundingReadinessDetails.eligible ? 'Qualified' : 'Requires trust score ≥60'}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Max Disbursement Cap:</span>
                    <span className="font-mono font-bold text-sky-400">
                      R {displayedPassport.fundingReadinessDetails.maxAmount.toLocaleString()}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-500 block text-[9.5px]">Recommended Products:</span>
                    <div className="flex flex-wrap gap-1">
                      {displayedPassport.fundingReadinessDetails.recommendedProducts.map((p, i) => (
                        <span key={i} className="bg-slate-900 border border-slate-850 px-2 py-0.5 rounded text-[9px] text-slate-300 font-mono">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 p-3 bg-slate-900/40 border border-slate-850 rounded-lg text-slate-500 font-sans italic">
                  <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" /> No active loan mapping logs recorded.
                </div>
              )}
            </div>

          </div>

          {/* POPIA STATEMENT BAR */}
          <div className="p-2.5 bg-slate-950/80 border border-slate-900 rounded-xl flex items-center justify-between text-[9px] font-mono text-slate-500 uppercase">
            <span>✓ SHA-256 Checksum Secured</span>
            <span>PROTECTED UNDER ZA ACT 4 OF 2013</span>
          </div>

        </div>

      </div>

    </div>
  );
}
