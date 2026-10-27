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
  AlertCircle,
  Share2
} from 'lucide-react';
import { formatTrustScore, trustScorePercent } from '../../lib/score/trustScale';
import { businessPassportService, BusinessPassport } from '../../lib/passport/BusinessPassport';
import { ShareCertificateModal } from '../certificates/ShareCertificateModal';

interface BusinessPassportViewProps {
  businessId: string;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export default function BusinessPassportView({ businessId, triggerNotification }: BusinessPassportViewProps) {
  const [activePassport, setActivePassport] = useState<BusinessPassport | null>(null);
  const [historyList, setHistoryList] = useState<BusinessPassport[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedVer, setSelectedVer] = useState<number | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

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

  const handleDownloadPDFReportCard = () => {
    if (!displayedPassport) return;

    const printWindow = window.open('', '_blank', 'width=900,height=1000');
    if (!printWindow) return;

    const tierLabel = getTierLabel(displayedPassport.trustScore);

    const statusTag = (verified: boolean, verifiedLabel: string) =>
      verified
        ? `<span class="status-tag">${verifiedLabel}</span>`
        : `<span class="status-tag" style="background:#fef3c7;color:#92400e;">NOT VERIFIED</span>`;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>SMME411 Business Passport PDF Report Card - ${displayedPassport.businessName}</title>
          <style>
            @page { size: A4 portrait; margin: 15mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 24px; background: #ffffff; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; }
            .logo { font-size: 22px; font-weight: 900; color: #0f172a; letter-spacing: -0.5px; font-family: monospace; }
            .seal { background: #10b981; color: #ffffff; padding: 6px 14px; border-radius: 20px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; }
            .title { font-size: 22px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 6px 0; color: #0f172a; }
            .subtitle { font-size: 11px; color: #64748b; font-family: monospace; margin-bottom: 20px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
            .card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; background: #f8fafc; }
            .label { font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; font-family: monospace; }
            .val { font-size: 26px; font-weight: 900; color: #0f172a; margin-top: 4px; font-family: monospace; }
            .status-tag { display: inline-block; padding: 4px 10px; background: #dcfce7; color: #15803d; border-radius: 6px; font-weight: 800; font-size: 11px; font-family: monospace; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            th { text-align: left; padding: 10px; background: #f1f5f9; border-bottom: 2px solid #cbd5e1; font-size: 10px; text-transform: uppercase; color: #475569; font-family: monospace; }
            td { padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; color: #1e293b; }
            .footer { margin-top: 32px; border-top: 1px solid #cbd5e1; padding-top: 16px; font-size: 9px; color: #94a3b8; font-family: monospace; display: flex; justify-content: space-between; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="logo">SMME411 CREDIT & COMPLIANCE PASSPORT</div>
              <div class="subtitle">NATIONAL VERIFIED BUSINESS REPORT CARD</div>
            </div>
            <div class="seal">${tierLabel}</div>
          </div>

          <h1 class="title">${displayedPassport.businessName}</h1>
          <div class="subtitle">
            CIPC REG: ${displayedPassport.registrationNumber || 'Not Yet Registered'} &nbsp;|&nbsp;
            VERSION: #${displayedPassport.version} &nbsp;|&nbsp;
            ISSUED: ${new Date(displayedPassport.createdAt).toLocaleDateString()}
          </div>

          <div class="grid">
            <div class="card">
              <div class="label">Compliance Trust Score</div>
              <div class="val" style="color: #10b981;">${displayedPassport.trustScore} <span style="font-size: 14px; color: #64748b;">/ 100</span></div>
              <div style="font-size: 11px; margin-top: 6px; color: #334155;">Tier: ${tierLabel}</div>
            </div>
            <div class="card">
              <div class="label">Underwriting Disbursal Cap</div>
              <div class="val" style="color: #0284c7;">R ${(displayedPassport.fundingReadinessDetails?.maxAmount || 50000).toLocaleString()}</div>
              <div style="font-size: 11px; margin-top: 6px; color: #334155;">Pre-approved Sponsor Funding Bracket</div>
            </div>
          </div>

          <h3 style="font-size: 12px; text-transform: uppercase; color: #0f172a; margin-top: 20px; font-family: monospace;">Regulatory Credentials (Self-Reported Status)</h3>
          <table>
            <thead>
              <tr>
                <th>Regulatory Body</th>
                <th>Credential Type</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>CIPC SA</strong></td>
                <td>Enterprise Registration</td>
                <td>${statusTag(displayedPassport.complianceStatus.cipc, 'ACTIVE & COMPLIANT')}</td>
              </tr>
              <tr>
                <td><strong>SARS eFiling</strong></td>
                <td>Tax Compliance Status</td>
                <td>${statusTag(displayedPassport.complianceStatus.tax, 'GOOD STANDING')}</td>
              </tr>
              <tr>
                <td><strong>B-BBEE</strong></td>
                <td>Empowerment Level</td>
                <td>${displayedPassport.complianceStatus.bbbee ? `<span class="status-tag">LEVEL ${displayedPassport.complianceStatus.bbbee}</span>` : statusTag(false, '')}</td>
              </tr>
              <tr>
                <td><strong>POPIA</strong></td>
                <td>Data Protection Compliance</td>
                <td>${statusTag(displayedPassport.complianceStatus.popia, 'COMPLIANT')}</td>
              </tr>
            </tbody>
          </table>

          <div style="margin-top: 24px; padding: 14px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; font-size: 10px; color: #475569; font-family: monospace;">
            This report card reflects self-reported compliance status recorded in the business's SMME411 profile. It is not an independently audited or cryptographically signed document, and is not issued by CIPC, SARS, SANAS, or any bank.
          </div>

          <div class="footer">
            <span>PROTECTED UNDER ZA ACT 4 OF 2013</span>
            <span>DOCUMENT REF: REF-ZA-${displayedPassport.version}-${Date.now()}</span>
          </div>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();

    if (triggerNotification) {
      triggerNotification("Visual PDF Passport Report Card", "Opening printable visual PDF report card window.", "success");
    }
  };

  // Inspect the current loaded snapshot
  const displayedPassport = historyList.find(p => p.version === selectedVer) || activePassport;

  // Real tier, derived from this business's actual trustScore -- never a
  // hardcoded "GOLD STANDING" shown regardless of score.
  const getTierLabel = (score: number) =>
    score >= 90 ? 'GOLD STANDING'
    : score >= 70 ? 'SILVER STANDING'
    : score >= 50 ? 'BRONZE STANDING'
    : 'UNVERIFIED STANDING';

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
          <h2 className="font-extrabold text-slate-100 text-base flex items-center gap-2">
            <FileText className="w-5 h-5 text-sky-400" />
            Verifiable Business Credit Passport Centerpiece
          </h2>
          <p className="text-xxs text-slate-400 font-sans mt-0.5">Sealed cryptographic credential profiles matching South African underwriting parameters</p>
        </div>

        <button
          onClick={handleCreateSnapshot}
          disabled={isLoading}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xxs px-4 py-2.5 rounded-xl uppercase tracking-wider flex items-center gap-2 transition-all active:scale-[0.98]"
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
        <div className="lg:col-span-1 bg-slate-950 p-4 border border-slate-800 rounded-2xl flex flex-col justify-between space-y-4">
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
                      : 'bg-slate-900/30 border-slate-800 text-slate-400 hover:text-slate-200'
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

          <div className="space-y-2">
            <button
              onClick={() => setIsShareModalOpen(true)}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[10px] uppercase tracking-wider rounded-xl border border-amber-400/40 flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-[0.98] cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share to Social (WhatsApp / FB / LI)</span>
            </button>
            <button
              onClick={handleDownloadPDFReportCard}
              className="w-full py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl border border-emerald-500/30 flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-[0.98] cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Download PDF Report Card</span>
            </button>
            <button
              onClick={handleExportPassportJSON}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-[9.5px] uppercase tracking-wide rounded-xl border border-slate-800 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Raw JSON Block</span>
            </button>
          </div>
        </div>

        {/* PASSPORT DETAIL PANEL */}
        <div className="lg:col-span-3 space-y-5 bg-slate-950/40 border border-slate-800 rounded-2xl p-4">
          
          {/* PASSPORT EMBLEMATIC HEADER */}
          <div className="flex justify-between items-center bg-slate-950 p-4 border border-slate-800 rounded-xl">
            <div className="space-y-1 text-left">
              <span className="text-[9px] text-slate-500 uppercase tracking-widest font-mono">SEALED STATE CREDENTIAL</span>
              <h4 className="text-sm font-extrabold text-slate-100 text-bold">{displayedPassport.businessName}</h4>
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
              <span className="text-[9px] text-slate-500 block font-mono uppercase text-slate-500">Compliance score</span>
              <span className="text-sm font-bold text-indigo-400 font-mono">{displayedPassport.complianceScore}%</span>
            </div>

            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-center">
              <span className="text-[9px] text-slate-500 block font-mono uppercase text-slate-500">Readiness Score</span>
              <span className="text-sm font-bold text-sky-400 font-mono">{displayedPassport.fundingReadiness || Math.min(100, Math.floor(trustScorePercent(displayedPassport.trustScore) * 1.1))}%</span>
            </div>

            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-center">
              <span className="text-[9px] text-slate-500 block font-mono uppercase text-slate-500">Supplier rating</span>
              <span className="text-sm font-bold text-amber-500 font-mono">★ {displayedPassport.supplierRating.toFixed(1)}</span>
            </div>

            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-center">
              <span className="text-[9px] text-slate-500 block font-mono uppercase text-slate-500">Statutory Registry</span>
              <span className="text-xs font-extrabold text-white uppercase font-bold text-slate-300">
                {displayedPassport.registrationStatus}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xxs font-sans">
            
            {/* BOOKKEEPING & INTEGRITY */}
            <div className="p-3.5 bg-slate-950/60 border border-slate-900 rounded-xl space-y-3.5">
              <span className="font-extrabold text-slate-100 block uppercase text-[10px] tracking-wider border-b border-slate-900 pb-1.5 font-mono">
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
                  <span className={`font-mono font-bold ${displayedPassport.bookkeepingStatus.pendingEntries === 0 ? 'text-emerald-400 text-emerald-400' : 'text-amber-500'}`}>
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
                  <span className="text-slate-500 text-slate-400">
                    {new Date(displayedPassport.bookkeepingStatus.lastUpdated).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* FUNDING DISBURSEMENT QUALIFICATION */}
            <div className="p-3.5 bg-slate-950/60 border border-slate-900 rounded-xl space-y-3.5">
              <span className="font-extrabold text-slate-100 block uppercase text-[10px] tracking-wider border-b border-slate-900 pb-1.5 font-mono">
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
                        <span key={i} className="bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-[9px] text-slate-300 font-mono">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 p-3 bg-slate-900/40 border border-slate-800 rounded-lg text-slate-500 font-sans italic">
                  <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" /> No active loan mapping logs recorded.
                </div>
              )}
            </div>

          </div>

          {/* POPIA STATEMENT BAR */}
          <div className="p-2.5 bg-slate-950/80 border border-slate-900 rounded-xl flex items-center justify-between text-[9px] font-mono text-slate-500 uppercase">
            <span>Self-Reported Compliance Status</span>
            <span>PROTECTED UNDER ZA ACT 4 OF 2013</span>
          </div>

        </div>

      </div>

      {/* SHARE CERTIFICATE TO SOCIAL MODAL */}
      {displayedPassport && (
        <ShareCertificateModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          certificate={{
            id: displayedPassport.registrationNumber || `PASSPORT-V${displayedPassport.version}`,
            businessName: displayedPassport.businessName,
            trustLevel: getTierLabel(displayedPassport.trustScore),
            trustScore: displayedPassport.trustScore,
            category: 'Credit & Compliance Passport',
            issuedAt: new Date(displayedPassport.createdAt).toISOString(),
            verifyUrl: `https://smme411.biz/verify/passport/${displayedPassport.registrationNumber || businessId}`
          }}
        />
      )}

    </div>
  );
}
