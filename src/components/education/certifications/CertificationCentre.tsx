// src/components/education/certifications/CertificationCentre.tsx
//
// This used to be a 6-item fictional "marketplace" (Funding Ready
// Accreditation R299, POPIA Privacy Ready R199, Investor Pro ready R499,
// Municipality operating License R599, ...) with no backend counterpart --
// the real certificate system (backend/routes/certificates.js,
// CertificationLevels.ts) only knows 4 real tiers (member/verified/
// trusted/elite), each with one fixed real price. Because
// `purchaseCertification` always POSTed to a nonexistent
// '/api/certifications/purchase', every purchase click 404'd and fell
// through to a "Local interactive fallback" that, after a fake 1.5s
// delay, claimed "License Activated... Secured after card
// pre-authorization" and marked the item owned client-side only -- no
// payment ever occurred.
//
// Rebuilt around the real 4-tier model and the same real, Payfast-backed
// purchase flow already used by verification/RenewalWorkflow.tsx: free
// tiers issue immediately via /api/certificates/issue, paid tiers
// redirect to a real Payfast payment via /api/certificates/purchase/
// initiate, and the certificate is only actually issued once Payfast's
// signed ITN webhook confirms a real payment.
import React, { useState } from 'react';
import { Award, ShieldCheck, CheckCircle2, ShoppingBag, Coins, CreditCard, Lock } from 'lucide-react';
import { certificationRevenue } from '../../../lib/revenue/CertificationRevenue';
import { certificationLevels, CertificationLevel, CertificationLevelDefinition } from '../../../lib/certificates/CertificationLevels';

interface CertificationCentreProps {
  // The business's current highest active certification level (e.g. from
  // TrustCentre's own certificationStatus.level, already fetched there --
  // this component no longer queries the certifications table itself).
  currentLevel?: string | null;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onPurchaseSuccess?: () => void;
}

const LEVEL_ORDER = [CertificationLevel.MEMBER, CertificationLevel.VERIFIED, CertificationLevel.TRUSTED, CertificationLevel.ELITE];

const colorClasses: Record<string, { bg: string, text: string, border: string }> = {
  blue: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20' },
  green: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
  amber: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20' },
  purple: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/20' },
};

export function CertificationCentre({
  currentLevel,
  triggerNotification,
  onPurchaseSuccess
}: CertificationCentreProps) {
  const [purchasingLevel, setPurchasingLevel] = useState<CertificationLevel | null>(null);

  const currentRank = currentLevel ? LEVEL_ORDER.indexOf((currentLevel.toLowerCase()) as CertificationLevel) : -1;

  const notify = (title: string, desc: string, type: 'success' | 'alert' | 'info') => {
    if (triggerNotification) triggerNotification(title, desc, type);
    else alert(`${title}\n\n${desc}`);
  };

  const purchaseCertification = async (level: CertificationLevelDefinition) => {
    setPurchasingLevel(level.level);
    try {
      const result = await certificationRevenue.processCertificatePurchase(level.level);

      if (!result.success) {
        notify('Purchase Failed', result.message || `Could not process ${level.name}.`, 'alert');
        return;
      }

      if (result.redirectUrl) {
        const ALLOWED_HOSTS = ['payfast.co.za'];
        const isSafeExternalUrl = (url: string, allowedHosts: string[]): boolean => {
          if (!url) return false;
          try {
            const parsed = new URL(String(url).replace(/[\t\n\r]/g, ''));
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
            return allowedHosts.some((h) => parsed.hostname === h || parsed.hostname.endsWith('.' + h));
          } catch (e) { return false; }
        };
        if (!isSafeExternalUrl(result.redirectUrl, ALLOWED_HOSTS)) {
          notify('Purchase Failed', 'Received an invalid payment redirect. Please try again.', 'alert');
          return;
        }
        notify('Redirecting to Payment', `Taking you to secure Payfast checkout to complete your ${level.name} purchase...`, 'info');
        window.location.href = result.redirectUrl;
        return;
      }

      // Free tier (or a paid tier the server decided to issue directly):
      // actually issued now.
      notify('Certification Issued 🎉', `${level.name} has been issued to your business profile.`, 'success');
      if (onPurchaseSuccess) onPurchaseSuccess();
    } catch (err: any) {
      notify('Purchase Failed', err?.message || 'An unexpected error occurred.', 'alert');
    } finally {
      setPurchasingLevel(null);
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-900 rounded-3xl p-6 md:p-8 space-y-8 font-sans max-w-6xl mx-auto" id="certification-centre-market">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-900 pb-6">
        <div className="space-y-1">
          <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-400 font-extrabold flex items-center gap-1">
            <ShoppingBag className="w-4 h-4 text-indigo-400 animate-pulse" /> SMME411 CERTIFICATE HUB
          </span>
          <h2 className="text-xl md:text-2xl font-black text-slate-100 tracking-tight">Business Certification Levels</h2>
          <p className="text-xs text-slate-400 leading-relaxed">Each level re-verifies your real requirements server-side before issuing. Paid levels are billed annually via Payfast.</p>
        </div>

        <div className="flex items-center gap-2.5 bg-slate-900/60 border border-slate-800/80 px-4 py-2 rounded-2xl">
          <Coins className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-mono text-slate-300">Real Payfast Checkout</span>
        </div>
      </div>

      {/* Grid of the 4 real certification levels */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {certificationLevels.map((level) => {
          const classes = colorClasses[level.color] || colorClasses.blue;
          const rank = LEVEL_ORDER.indexOf(level.level);
          const isOwned = currentRank >= 0 && rank <= currentRank;
          const isProcessing = purchasingLevel === level.level;

          return (
            <div
              key={level.level}
              className={`p-6 rounded-2xl border flex flex-col justify-between space-y-6 transition-all duration-300 ${
                isOwned
                  ? 'bg-emerald-950/10 border-emerald-500/20 shadow-md shadow-emerald-950/5'
                  : 'bg-slate-900/30 border-slate-900/90 hover:border-slate-800'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-2xl ${classes.bg} ${classes.text} border ${classes.border}`}>
                    <Award className="w-5 h-5" />
                  </div>
                  {isOwned && (
                    <span className="text-xxs font-mono font-black text-emerald-400 bg-emerald-950/50 border border-emerald-900 px-3 py-1 rounded-xl flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> OWNED
                    </span>
                  )}
                </div>

                <div className="space-y-2 text-left">
                  <h3 className="text-sm font-extrabold text-slate-100 uppercase tracking-tight">{level.name}</h3>
                  <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wide">{level.badge}</p>
                </div>

                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 space-y-2">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-slate-500 font-mono flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Requirements
                  </span>
                  <ul className="space-y-1.5 font-mono text-[10px]">
                    {level.requirements.map((req, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-slate-300 leading-tight">
                        <span className="text-emerald-400">✦</span>
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 space-y-2">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-slate-500 font-mono flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Benefits
                  </span>
                  <ul className="space-y-1.5 font-mono text-[10px]">
                    {level.benefits.map((benefit, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-slate-300 leading-tight">
                        <span className="text-indigo-400">✦</span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-900">
                <div className="space-y-0.5">
                  <span className="text-[9px] text-slate-500 uppercase font-mono tracking-widest block">Annual Fee</span>
                  <span className="text-sm font-black text-slate-100 font-mono">
                    {level.price > 0 ? `R ${level.price}` : 'Free'} <span className="text-[10px] text-slate-500 font-light">/ yr</span>
                  </span>
                </div>

                {isOwned ? (
                  <button
                    disabled
                    className="p-2 bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 rounded-xl text-xxs font-mono font-bold"
                  >
                    Active ✓
                  </button>
                ) : (
                  <button
                    disabled={isProcessing}
                    onClick={() => purchaseCertification(level)}
                    className="text-xxs font-mono font-black uppercase tracking-wider bg-indigo-600 hover:bg-indigo-500 hover:shadow-indigo-950/20 hover:shadow-md text-white py-2.5 px-4 rounded-xl transition duration-200 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <>
                        <div className="w-3 h-3 border-t border-white rounded-full animate-spin"></div>
                        Processing...
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-3.5 h-3.5" /> {level.price > 0 ? 'Purchase' : 'Issue'} →
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
