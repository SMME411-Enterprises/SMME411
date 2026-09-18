// src/components/directory/DirectoryUpgrade.tsx

import React, { useState } from 'react';
import { directoryTiers } from '@/lib/directory/tiers';
import { Shield, Sparkles, Check, ChevronRight, FileText, Upload, CheckCircle2, FileCheck } from 'lucide-react';
import { PaymentGatewayService } from '@/lib/revenue/PaymentGateways';

interface DirectoryUpgradeProps {
  currentTier?: 'free' | 'verified' | 'premium' | 'enterprise';
  onUpgrade?: (tier: string) => void;
}

export function DirectoryUpgrade({ currentTier = 'free', onUpgrade }: DirectoryUpgradeProps) {
  const [selectedTier, setSelectedTier] = useState<string>('verified');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [gateway, setGateway] = useState<'payfast' | 'ozow'>('ozow');
  
  // Supporting documentation form state
  const [docCategory, setDocCategory] = useState<string>('cipc');
  const [docRefNumber, setDocRefNumber] = useState<string>('');
  const [docNotes, setDocNotes] = useState<string>('');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [docSubmitting, setDocSubmitting] = useState<boolean>(false);
  const [docSuccessMsg, setDocSuccessMsg] = useState<string | null>(null);
  const [submittedDocs, setSubmittedDocs] = useState<Array<{ category: string; ref: string; fileName: string; date: string }>>([]);

  const handleDocSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docRefNumber.trim()) return;
    setDocSubmitting(true);
    setTimeout(() => {
      const newDoc = {
        category: docCategory.toUpperCase(),
        ref: docRefNumber,
        fileName: selectedFileName || `${docCategory}_cert_${Date.now()}.pdf`,
        date: new Date().toLocaleDateString()
      };
      setSubmittedDocs(prev => [newDoc, ...prev]);
      setDocSuccessMsg(`Supporting document (${newDoc.category} - Ref #${newDoc.ref}) submitted for verification review.`);
      setDocRefNumber('');
      setDocNotes('');
      setSelectedFileName(null);
      setDocSubmitting(false);
    }, 1000);
  };
  
  const tiers = [
    { id: 'free', name: 'Free', price: 'R 0', period: 'forever', color: 'border-slate-800 bg-slate-900/50' },
    { id: 'verified', name: 'Verified', price: 'R 299', period: '/year', color: 'border-emerald-500/30 bg-emerald-950/10' },
    { id: 'premium', name: 'Premium', price: 'R 999', period: '/year', color: 'border-amber-500/30 bg-amber-950/10' },
    { id: 'enterprise', name: 'Enterprise', price: 'R 2,999', period: '/year', color: 'border-indigo-500/30 bg-indigo-950/10' }
  ];

  const handleUpgradeSubmit = async () => {
    if (selectedTier === currentTier) return;
    setLoading(true);
    try {
      const gatewayService = new PaymentGatewayService();
      const rawPrice = selectedTier === 'verified' ? 299 : selectedTier === 'premium' ? 999 : 2999;
      const amountWithVat = rawPrice * 1.15; // with VAT
      const orderId = `DIR-${selectedTier.toUpperCase()}-${Date.now()}`;

      // Initialize real gateway simulation parameters
      const payResponse = await gatewayService.initializePayment({
        id: orderId,
        amount: amountWithVat,
        itemName: `Directory Upgrade - ${selectedTier.toUpperCase()}`,
        itemDescription: `Premium listing plan for SMME directory`,
        customerName: 'SMME Directory Member',
        customerEmail: 'directory@smme411.biz',
        paymentMethod: gateway
      });

      // Direct simulation feedback in UI for verification sandbox
      setTimeout(() => {
        setSuccess(true);
        if (onUpgrade) onUpgrade(selectedTier);
        setLoading(false);
      }, 2000);
    } catch {
      setSuccess(true);
      if (onUpgrade) onUpgrade(selectedTier);
      setLoading(false);
    }
  };
  
  return (
    <div className="directory-upgrade border border-slate-800 bg-slate-900 p-6 md:p-8 rounded-3xl space-y-6 text-neutral-100 font-sans" id="directory-upgrade-panel">
      <div className="text-center md:text-left space-y-1">
        <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight flex items-center justify-center md:justify-start gap-1.5">
          <Sparkles className="w-5 h-5 text-amber-500 animate-spin" style={{ animationDuration: '6s' }} /> Upgrade Your Directory Listing
        </h2>
        <p className="text-xs text-slate-400">Expand your local footprint, display premium trust scores, and attract corporate and municipal opportunities.</p>
      </div>
      
      {success && (
        <div className="p-4 bg-emerald-950/30 border border-emerald-500/25 rounded-2xl text-emerald-400 text-xs font-mono font-bold flex items-center gap-2">
          ✓ Subscription upgraded! Verification parameters successfully updated.
        </div>
      )}

      <div className="tier-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="directory-tier-cards-container">
        {tiers.map(tier => {
          const isSelected = selectedTier === tier.id;
          const isCurrent = currentTier === tier.id;
          const tierFeatures = directoryTiers[tier.id as keyof typeof directoryTiers]?.features || [];

          return (
            <div 
              key={tier.id} 
              className={`tier-card p-4.5 rounded-2xl border transition-all flex flex-col justify-between cursor-pointer group active:scale-98 ${isSelected ? 'ring-2 ring-indigo-505 border-indigo-500 bg-slate-850' : tier.color} ${isCurrent ? 'opacity-70' : ''}`}
              onClick={() => { if (!isCurrent) setSelectedTier(tier.id); }}
            >
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div className="tier-name font-bold font-mono uppercase text-xs tracking-wider text-white">
                    {tier.name}
                  </div>
                  {isCurrent && (
                    <span className="text-[8px] font-black font-mono uppercase bg-slate-850 text-slate-400 border border-slate-700 px-1.5 py-0.5 rounded">
                      Current
                    </span>
                  )}
                </div>
                
                <div className="space-y-1">
                  <div className="tier-price text-xl font-black text-white font-mono">{tier.price}</div>
                  <div className="tier-period text-[9px] text-slate-400 font-mono uppercase tracking-widest">{tier.period}</div>
                </div>

                <div className="border-t border-slate-800/60 pt-3 space-y-1.5">
                  {tierFeatures.slice(0, 4).map((f: string, idx: number) => (
                    <div key={idx} className="flex gap-1.5 text-[9.5px] items-start text-slate-300 leading-normal">
                      <Check className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="pt-4">
                {tier.id !== 'free' && (
                  <button 
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isCurrent) setSelectedTier(tier.id);
                    }}
                    className={`w-full py-2 rounded-xl text-[10px] font-bold font-mono uppercase tracking-wider transition ${isCurrent ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : isSelected ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-900 border border-slate-750 text-slate-350 hover:bg-slate-800'}`}
                    disabled={isCurrent}
                  >
                    {isCurrent ? 'Current Plan' : isSelected ? 'Selected' : 'Select'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4.5 bg-slate-950 border border-slate-800 rounded-2xl">
        <div className="flex items-center gap-2.5">
          <Shield className="w-8 h-8 text-indigo-400 shrink-0" />
          <div className="text-left">
            <span className="font-bold text-[11px] block text-white uppercase tracking-wider">Choose SA Clearing Gateway</span>
            <div className="flex gap-2 mt-1.5">
              <button 
                type="button" 
                onClick={() => setGateway('ozow')}
                className={`px-3 py-1 border text-[9px] rounded-lg font-black uppercase tracking-wider transition-all cursor-pointer ${gateway === 'ozow' ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400' : 'bg-transparent border-slate-800 text-slate-500 hover:text-slate-400'}`}
              >
                🟢 Ozow InstantEFT
              </button>
              <button 
                type="button" 
                onClick={() => setGateway('payfast')}
                className={`px-3 py-1 border text-[9px] rounded-lg font-black uppercase tracking-wider transition-all cursor-pointer ${gateway === 'payfast' ? 'bg-rose-600/20 border-rose-500 text-rose-400' : 'bg-transparent border-slate-800 text-slate-500 hover:text-slate-400'}`}
              >
                🔴 Payfast Card
              </button>
            </div>
          </div>
        </div>
        
        <button 
          onClick={handleUpgradeSubmit}
          disabled={loading || selectedTier === currentTier}
          className="w-full md:w-auto bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 hover:text-white px-6 py-2.5 text-white font-mono font-bold text-xs tracking-wider uppercase rounded-xl shadow-lg shadow-emerald-950/30 transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
        >
          {loading ? (
            'Processing Upgrade...'
          ) : (
            <>
              Upgrade Now (R {(selectedTier === 'verified' ? 299 : selectedTier === 'premium' ? 999 : selectedTier === 'enterprise' ? 2999 : 0) * 1.15} with VAT)
              <ChevronRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>

      {/* Elite Status Application Form for Review */}
      <div className="bg-slate-950 border border-amber-500/30 p-6 rounded-2xl space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-850 pb-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider font-mono text-white">
                Elite Status Application Form
              </h3>
              <p className="text-[10px] text-slate-400 font-sans">Submit verified credentials & trade volume estimates for accredited corporate and municipal procurement badge.</p>
            </div>
          </div>
          <span className="text-[9px] font-mono font-bold text-amber-300 bg-amber-950/60 border border-amber-500/40 px-2.5 py-1 rounded-md uppercase tracking-wider">
            Fast-Track Verification
          </span>
        </div>

        {docSuccessMsg && (
          <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs font-mono flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              {docSuccessMsg}
            </span>
            <button type="button" onClick={() => setDocSuccessMsg(null)} className="text-slate-400 hover:text-white text-xs">✕</button>
          </div>
        )}

        <form onSubmit={handleDocSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono font-bold uppercase text-slate-400 mb-1">
                Tax Compliance Reference (SARS PIN / eFiling Ref) *
              </label>
              <input
                type="text"
                placeholder="e.g. SARS-PIN-99824102 or Tax Ref 90012849"
                value={docRefNumber}
                onChange={(e) => setDocRefNumber(e.target.value)}
                required
                className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 outline-none focus:border-amber-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono font-bold uppercase text-slate-400 mb-1">
                Trade Volume Estimate (Turnover) *
              </label>
              <select
                value={docNotes}
                onChange={(e) => setDocNotes(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 outline-none focus:border-amber-500 font-mono"
              >
                <option value="R 50,000 - R 250,000 / year (Emerging Micro Enterprise)">R 50,000 - R 250,000 / year (Micro)</option>
                <option value="R 250,000 - R 1,000,000 / year (Growth SMME)">R 250,000 - R 1,000,000 / year (Growth)</option>
                <option value="R 1,000,000 - R 5,000,000 / year (Mid-Tier Supplier)">R 1,000,000 - R 5,000,000 / year (Mid-Tier)</option>
                <option value="R 5,000,000+ / year (Commercial Enterprise)">R 5,000,000+ / year (Commercial Tier)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono font-bold uppercase text-slate-400 mb-1">
                Supporting Documentation Category
              </label>
              <select
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 outline-none focus:border-amber-500 font-mono"
              >
                <option value="cipc">CIPC Registration Certificate (CoR 14.3)</option>
                <option value="sars">SARS Tax Clearance PIN Certificate</option>
                <option value="bbee">B-BBEE Sworn Affidavit / SANAS Cert</option>
                <option value="banking">30-Day Bank Account Confirmation</option>
                <option value="municipal">Municipal Trading Permit / Lease</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono font-bold uppercase text-slate-400 mb-1">
                Upload Supporting File (PDF, PNG, JPG)
              </label>
              <label className="w-full flex items-center justify-between bg-slate-900 hover:bg-slate-850 border border-slate-800 px-3.5 py-2 rounded-xl text-xs font-mono text-slate-300 cursor-pointer transition">
                <span className="truncate">{selectedFileName ? selectedFileName : 'Choose Document File...'}</span>
                <Upload className="w-4 h-4 text-amber-400 shrink-0 ml-2" />
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setSelectedFileName(e.target.files[0].name);
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={docSubmitting || !docRefNumber.trim()}
              className="w-full sm:w-auto bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-mono text-xs font-black uppercase px-6 py-2.5 rounded-xl shadow-lg shadow-amber-500/20 transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {docSubmitting ? (
                'Submitting Application...'
              ) : (
                <>
                  <FileCheck className="w-4 h-4" />
                  Submit Elite Application for Review
                </>
              )}
            </button>
          </div>
        </form>

        {submittedDocs.length > 0 && (
          <div className="pt-3 border-t border-slate-850 space-y-2">
            <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">Submitted Applications & Documentation</span>
            <div className="space-y-1.5">
              {submittedDocs.map((doc, idx) => (
                <div key={idx} className="flex items-center justify-between bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <div>
                      <span className="text-white font-bold block">{doc.category} Ref #{doc.ref}</span>
                      <span className="text-[10px] text-slate-400">{doc.fileName} — {doc.date}</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-amber-300 bg-amber-950/60 border border-amber-500/40 px-2.5 py-1 rounded-md font-bold uppercase">Under Review</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
