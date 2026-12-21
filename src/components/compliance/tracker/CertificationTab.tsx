// src/components/compliance/tracker/CertificationTab.tsx
//
// Extracted from ComplianceTracker.tsx -- see pdfGenerators.ts for
// context on this split. The real purchase flow
// (certificationRevenue.processCertificatePurchase, the Payfast
// redirect) stays in the parent as onPurchase.
import React from 'react';
import { Award, Check, ShieldAlert, CheckCircle, Lock } from 'lucide-react';
import { BusinessInfo } from '../../../types';
import { certificationLevels, CertificationLevel } from '../../../lib/certificates/CertificationLevels';
import { CertificationReadiness } from '../../../lib/certificates/CertificateEngine';
import { EmbeddableBadge } from '../../badges/EmbeddableBadge';
import { IntegratedCertificate } from '../../certificates/IntegratedCertificate';

interface CertificationTabProps {
  businessInfo: BusinessInfo;
  readiness: CertificationReadiness[];
  activeCertificate: any | null;
  purchaseLoading: string | null;
  successMessage: string | null;
  errorMessage: string | null;
  onPurchase: (level: CertificationLevel) => void;
}

const BORDER_COLORS: Record<string, string> = {
  blue: 'border-blue-500/20 bg-blue-950/5 hover:border-blue-500/40',
  green: 'border-emerald-500/20 bg-emerald-950/5 hover:border-emerald-500/40',
  amber: 'border-amber-500/20 bg-amber-950/5 hover:border-amber-500/40',
  purple: 'border-purple-500/20 bg-purple-950/5 hover:border-purple-500/40'
};

const BADGE_COLORS: Record<string, string> = {
  blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  green: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20'
};

export function CertificationTab({
  businessInfo,
  readiness,
  activeCertificate,
  purchaseLoading,
  successMessage,
  errorMessage,
  onPurchase
}: CertificationTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between border-b border-slate-800 pb-4 gap-4 items-start md:items-center">
        <div>
          <h3 className="font-extrabold text-slate-100 text-base">SMME411 Certification Levels Program</h3>
          <p className="text-xxs text-slate-400">Unlock official trust badges, embed code widgets, and recurring compliance status reports</p>
        </div>

        {activeCertificate ? (
          <div className="bg-purple-500/10 text-purple-400 border border-purple-500/30 px-3.5 py-1 rounded-full text-xxs font-extrabold uppercase tracking-wider flex items-center gap-1">
            <Award className="w-3.5 h-3.5 animate-bounce" />
            Active Level: {activeCertificate.level.toUpperCase()}
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-full text-xxs font-mono text-slate-400">
            Uncertified Member Starters (Basic)
          </div>
        )}
      </div>

      {successMessage && (
        <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-emerald-400 text-xxs flex items-start gap-2.5 animate-fadeIn">
          <Check className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-rose-950/40 border border-rose-500/30 rounded-xl text-rose-400 text-xxs flex items-start gap-2.5 animate-fadeIn">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {certificationLevels.map((l) => {
          const readRecord = readiness.find(r => r.level === l.level);
          const isCurrent = readRecord?.current || (activeCertificate && activeCertificate.level === l.level);
          const isAvailable = readRecord?.available ?? false;

          // No subscription-tier discount is applied here anymore --
          // there is no real server-side subscription-tier record to
          // verify one against, and the backend always charges the
          // full listed price (see CertificationRevenue.ts), so
          // showing a discounted price the payment step won't
          // actually honor would just be a new fake-success bug.
          const displayPrice = l.price;
          const discountText = "";

          return (
            <div key={l.level} className={`border rounded-xl p-4 flex flex-col justify-between transition-all duration-300 relative overflow-hidden ${BORDER_COLORS[l.color]}`}>
              {isCurrent && (
                <div className="absolute top-0 right-0 bg-indigo-600 text-white text-[8px] font-mono font-extrabold uppercase px-2 py-0.5 rounded-bl">
                  Active Tier
                </div>
              )}

              <div className="space-y-4">
                {/* Level Identity */}
                <div>
                  <span className={`text-[9px] font-mono font-extrabold border px-2 py-0.5 rounded-full uppercase tracking-wider ${BADGE_COLORS[l.color]}`}>
                    {l.name}
                  </span>
                  <div className="flex items-baseline gap-1 mt-2.5 flex-wrap">
                    <span className="text-xl font-bold text-slate-100">R {displayPrice}</span>
                    <span className="text-[10px] text-slate-500 font-mono">/ year</span>
                    {discountText && (
                      <span className="text-[8px] font-mono text-emerald-400 border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 rounded ml-1 font-bold">
                        {discountText}
                      </span>
                    )}
                  </div>
                </div>

                {/* Requirements Check Checklist */}
                <div className="space-y-2 pt-2 border-t border-slate-800/60">
                  <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block">Requirements Needed:</span>
                  <div className="space-y-1.5">
                    {l.requirements.map((req) => {
                      const isMet = readRecord?.requirementsMet?.find(rm => rm.requirement === req)?.met ?? false;
                      return (
                        <div key={req} className="flex items-start gap-1.5 leading-tight group">
                          <span
                            className="shrink-0 mt-0.5"
                            title={isMet ? 'Requirement met' : 'Not yet met -- complete this elsewhere in the app'}
                          >
                            {isMet ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Lock className="w-3 h-3 text-slate-600" />
                            )}
                          </span>
                          <span className={`text-[10px] font-sans ${isMet ? 'text-slate-300' : 'text-slate-500'}`}>
                            {req}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Benefits Perks */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800/60">
                  <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block">Unlocked Benefits:</span>
                  <div className="space-y-1">
                    {l.benefits.map((benefit) => (
                      <div key={benefit} className="flex items-center gap-1.5 leading-none shadow-xs">
                        <span className="w-1 h-1 bg-indigo-500 rounded-full shrink-0"></span>
                        <span className="text-[10px] text-slate-400">{benefit}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-800/60">
                {isCurrent ? (
                  <button
                    disabled
                    className="w-full bg-slate-900 border border-slate-800 text-slate-400 font-extrabold text-[10px] py-1.5 rounded-lg flex items-center justify-center gap-1 font-mono uppercase"
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Subscribed
                  </button>
                ) : isAvailable ? (
                  <button
                    onClick={() => onPurchase(l.level)}
                    disabled={purchaseLoading !== null}
                    className="w-full bg-indigo-600 hover:bg-indigo-600 text-white font-extrabold text-[10px] py-1.5 rounded-lg flex items-center justify-center gap-1 font-mono uppercase tracking-wider hover:shadow-lg hover:shadow-indigo-500/10 transition-all cursor-pointer"
                  >
                    {purchaseLoading === l.level ? 'Processing...' : 'Upgrade Now'}
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full bg-slate-950 border border-slate-900 text-slate-600 font-semibold text-[10px] py-1.5 rounded-lg flex items-center justify-center gap-1 font-mono uppercase cursor-not-allowed"
                    title="Fulfill all requirements checklist to subscribe"
                  >
                    <Lock className="w-3.5 h-3.5" /> Locked
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Ledger Card & Embeddable Badge Row */}
      <div className="pt-8 border-t border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live Verifiable Certificate Card */}
        <div className="lg:col-span-5 space-y-4">
          <div>
            <h4 className="text-sm font-semibold text-slate-100">Business Passport</h4>
            <p className="text-xxs text-slate-400">Your portable compliance identity containing certified trust anchors, downloadable as a PDF record or shareable via a secure link.</p>
          </div>
          <div className="flex justify-center">
            <IntegratedCertificate
              certificate={{
                id: activeCertificate?.id || `CERT-${(businessInfo.id || 'GUGU').toUpperCase().slice(-5)}-MEMBER`,
                businessId: businessInfo.id || 'b-gugulethu-trader',
                businessName: businessInfo.name || 'Gugulethu Spaza Traders',
                category: businessInfo.industry || 'Retail Trade',
                issuedAt: activeCertificate?.created_at || activeCertificate?.issued_at || new Date().toISOString(),
                issuer: 'SMME411 Consensus Network',
                trustLevel: activeCertificate?.level || 'MEMBER',
                trustScore: businessInfo.trustScore
              }}
            />
          </div>
        </div>

        {/* Right Column: Embeddable badge widget */}
        <div className="lg:col-span-7 space-y-4">
          <div>
            <h4 className="text-sm font-semibold text-slate-100">Embed Verification Badges</h4>
            <p className="text-xxs text-slate-400">Embed this iframe code directly on your online shop or website footer to verify your trustworthy status live to bulk wholesalers & retail clients.</p>
          </div>
          <EmbeddableBadge businessId={businessInfo.id || 'b-gugulethu-trader'} initialLevel={activeCertificate?.level || CertificationLevel.MEMBER} />
        </div>
      </div>
    </div>
  );
}
