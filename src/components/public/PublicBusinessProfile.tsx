// src/components/public/PublicBusinessProfile.tsx
import React, { useState, useEffect } from 'react';
import { Mail, Phone, MapPin, CheckCircle2, Circle, Send, Sparkles, Building2, ExternalLink } from 'lucide-react';
import { verificationEngine, VerifiedBusinessDNA } from '../../lib/verification/VerifiedDNA';
import { VerificationBadge } from '../verification/VerificationBadge';
import { isFundingReady } from '../../lib/score/trustScale';

interface PublicBusinessProfileProps {
  businessId?: string;
  onClose?: () => void;
  triggerNotification?: (msg: string, type: 'success' | 'alert' | 'info') => void;
}

export default function PublicBusinessProfile({ 
  businessId = 'b-gugulethu-trader', 
  onClose,
  triggerNotification
}: PublicBusinessProfileProps) {
  const [loading, setLoading] = useState(true);
  const [verifiedDNA, setVerifiedDNA] = useState<VerifiedBusinessDNA | null>(null);
  const [business, setBusiness] = useState<any>(null);
  const [introRequested, setIntroRequested] = useState(false);

  useEffect(() => {
    async function fetchProfileData() {
      try {
        setLoading(true);
        const dna = await verificationEngine.verifyBusiness(businessId);
        const biz = await verificationEngine.getBusiness(businessId);
        setVerifiedDNA(dna);
        setBusiness(biz);
      } catch (err) {
        console.error("Error setting up public business profile data:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchProfileData();
  }, [businessId]);

  const handleRequestIntroduction = () => {
    setIntroRequested(true);
    if (triggerNotification) {
      triggerNotification("Capital introduction requested! 🚀 Sefa and Nedbank partners alerted.", "success");
    } else {
      alert("Introduction request sent successfully! Partners have been alerted.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-400 font-mono space-y-4">
        <div className="w-8 h-8 rounded-full border-t border-emerald-400 animate-spin"></div>
        <p className="text-xs uppercase tracking-widest text-emerald-400/80">Compiling Verified Business DNA™...</p>
      </div>
    );
  }

  if (!business || !verifiedDNA) {
    return (
      <div className="p-8 text-center text-slate-500 font-mono text-xs">
        <p>Business profile not found</p>
      </div>
    );
  }

  const isEligibleForFunding = isFundingReady(verifiedDNA.verified.trustScore);

  return (
    <div className="bg-slate-950 border border-slate-900 rounded-3xl overflow-hidden font-sans text-slate-200">
      
      {/* Dynamic Profile Header */}
      <div className="p-6 md:p-8 bg-gradient-to-b from-slate-900/60 to-slate-950/40 border-b border-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-2xl">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-mono tracking-wider text-indigo-400 bg-indigo-950/30 border border-indigo-900/50 px-2 py-0.5 rounded">
                Validated Corporate SME Profile
              </span>
              <h1 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight mt-1">{business.name}</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xxs font-mono text-slate-400">
            <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-slate-500" /> {business.location}</span>
            <span>• Established: {business.established || "2021"}</span>
            <span>• Employees: {business.employees || 4}</span>
          </div>
        </div>

        <div className="shrink-0">
          <VerificationBadge confidence={verifiedDNA.confidence} />
        </div>
      </div>

      {/* Profile Overview Section (Trust Score Display & Achievements) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-900">
        
        {/* Trust Score Panel */}
        <div className="p-6 md:p-8 space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-xs font-bold font-mono uppercase text-slate-400 tracking-wider">Trust Score Matrix</h2>
            <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">Verified Business DNA™ calculated from multi-source official anchors.</p>
          </div>

          <div className="text-center py-6 bg-slate-900/35 border border-slate-900/60 rounded-2xl relative overflow-hidden">
            <div className="absolute inset-0 bg-radial-gradient from-emerald-500/5 to-transparent pointer-events-none"></div>
            <div className="text-4xl md:text-5xl font-black text-emerald-400 tracking-tight font-mono">
              {verifiedDNA.verified.trustScore}
              <span className="text-slate-500 text-sm font-normal">/1000</span>
            </div>
            <span className="text-[10px] font-mono uppercase font-black text-emerald-400 tracking-widest mt-2 block">
              Confidence Index: {verifiedDNA.confidence}%
            </span>
            <span className="text-[9px] text-slate-500 block font-mono mt-1">Self-Reported Base: {verifiedDNA.selfReported.trustScore}</span>
          </div>

          <div className="space-y-1 bg-slate-900/20 p-3.5 border border-slate-900/60 rounded-2xl text-[10px] leading-relaxed text-slate-400">
            <strong className="text-slate-300 block mb-0.5">Algorithm Insights:</strong>
            {verifiedDNA.insights.map((ins, i) => (
              <p key={i} className="flex gap-1.5 items-start">
                <span className="text-emerald-400 shrink-0">✦</span>
                <span>{ins}</span>
              </p>
            ))}
          </div>
        </div>

        {/* Verification Status Sources list */}
        <div className="p-6 md:p-8 space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-xs font-bold font-mono uppercase text-slate-400 tracking-wider">DNA Audit Trails</h2>
            <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">Direct verifications mapped manually and automatically from verified platforms.</p>
          </div>

          <div className="space-y-2.5 font-mono text-xxs my-4">
            {verifiedDNA.verified.verificationSources.map(source => {
              const isVerified = source.status === 'verified';
              return (
                <div key={source.type} className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 ${
                  isVerified ? 'bg-emerald-950/20 border-emerald-950/50 text-slate-200' : 'bg-slate-900/10 border-slate-900/40 text-slate-400'
                }`}>
                  <div className="flex items-center gap-2">
                    {isVerified ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-600 shrink-0" />
                    )}
                    <div>
                      <span className="font-extrabold uppercase text-[10px]">{source.type} verification</span>
                      <p className="text-[8px] text-slate-400">Weight priority: {source.weight} pts</p>
                    </div>
                  </div>
                  {isVerified && source.evidence && (
                    <a href={source.evidence} target="_blank" rel="noreferrer" className="p-1 hover:text-indigo-400 transition-colors">
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>

          <div className="text-[9px] text-slate-400 flex justify-between items-center bg-slate-900/30 p-2 border border-slate-900 rounded-xl font-mono">
            <span>Last audited:</span>
            <span className="text-slate-300 font-bold">{new Date(verifiedDNA.verified.lastVerified).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Funding section & Public contact info */}
        <div className="p-6 md:p-8 space-y-6 flex flex-col justify-between">
          
          <div className="space-y-3">
            <h2 className="text-xs font-bold font-mono uppercase text-slate-400 tracking-wider">Institution Readiness</h2>
            <div className="p-4 bg-slate-900/30 border border-slate-900 rounded-2xl text-center space-y-3">
              <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 block">SME Funding Eligibility</span>
              <div className="text-lg font-black tracking-tight uppercase flex items-center justify-center gap-1.5 font-mono">
                {isEligibleForFunding ? (
                  <span className="text-emerald-400 flex items-center gap-1">✅ CAPITAL READY</span>
                ) : (
                  <span className="text-amber-500">⏳ UNLOCKING CONFIDENCE</span>
                )}
              </div>
              <p className="text-[9px] text-slate-400 leading-relaxed font-sans">
                {isEligibleForFunding 
                  ? "This enterprise satisfies rigorous South African SME cooperative standards. Eligible for direct introduction to lenders."
                  : "Complete 1 additional dynamic DNA indicator block to unlock direct enterprise capital pipelines instantly."}
              </p>

              {isEligibleForFunding && (
                <button 
                  disabled={introRequested}
                  onClick={handleRequestIntroduction}
                  className={`w-full text-xxs font-mono font-extrabold uppercase py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    introRequested 
                      ? 'bg-emerald-950/60 border border-emerald-900/30 text-emerald-400' 
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  {introRequested ? 'Request Dispatched ✓' : 'Request Introduction →'}
                </button>
              )}
            </div>
          </div>

          {/* Contact portion */}
          <div className="space-y-3 pt-4 border-t border-slate-900">
            <h3 className="text-xxs font-bold font-mono uppercase text-slate-400 tracking-wider">Verified Communications</h3>
            <div className="space-y-2 font-mono text-xxs text-slate-400">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <a href={`mailto:${business.contactEmail || business.email}`} className="hover:text-indigo-400 text-slate-300 transition-colors leading-none">
                  {business.contactEmail || business.email || "thoko@spaza411.co.za"}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <a href={`tel:${business.phone}`} className="hover:text-indigo-400 text-slate-300 transition-colors leading-none">
                  {business.phone || "+27 83 492 1011"}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span className="text-slate-300 leading-relaxed truncate">
                  {business.address || "Soweto Zone 1, House 992"}
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Profile Footer */}
      <div className="p-4 bg-slate-900/20 border-t border-slate-900 text-center font-mono text-[9px] text-slate-500 uppercase tracking-widest flex justify-between items-center px-6">
        <span>Verified by SMME411 Business DNA™</span>
        <span>Secure Secure SSL Validation Code: SMME-411-92182</span>
      </div>

    </div>
  );
}
