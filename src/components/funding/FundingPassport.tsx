import React from 'react';
import { BusinessInfo, SaleItem } from '../../types';
// Note: this is a separate, lighter client-side scoring pass over local
// BusinessInfo/SaleItem/SLAContract state (not the real backend
// TrustScoreEngine/business_trust_scores used by the Trust Centre) --
// it can legitimately differ from a business's real trust score, since it
// weighs different raw signals. It shares the same 0-1000 scale and tier
// boundaries (both read from lib/score/trustScale.ts).
import { getVerificationList, calculateTrustScore, getTrustLevelLabel } from '../../lib/funding/passportScoreEstimate';
import { QrCode, Shield, Download, MapPin, Printer, HelpCircle } from 'lucide-react';
import { Card } from '../ui/Card';

interface FundingPassportProps {
  businessInfo: BusinessInfo;
  salesList: SaleItem[];
}

export default function FundingPassport({ businessInfo, salesList }: FundingPassportProps) {
  const verifications = getVerificationList(businessInfo, salesList, []);
  const calculatedScore = calculateTrustScore(verifications);
  const trustBadge = getTrustLevelLabel(calculatedScore);

  return (
    <Card radius="3xl" padding="md" className="shadow-2xl space-y-6 relative" id="funding-passport-card-structure">
      <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-500/10 to-transparent rounded-bl-full pointer-events-none"></div>

      {/* HEADER SECTION ALIGNMENT */}
      <div className="flex flex-col md:flex-row justify-between items-center pb-5 border-b border-slate-800 gap-5">
        <div className="flex items-center gap-3.5 text-center md:text-left flex-col md:flex-row">
          <div className="p-3 bg-blue-600/15 border border-blue-500/20 text-blue-400 rounded-2xl relative shadow-inner">
            <QrCode className="w-10 h-10" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full border border-slate-900"></div>
          </div>
          <div>
            <h3 className="font-extrabold text-slate-100 text-base flex items-center gap-2">
              SMME Business DNA Passport
            </h3>
            <p className="text-xxs text-slate-400">South African SMME Credentials Summary</p>
          </div>
        </div>

        <div className="text-center md:text-right">
          <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-bold">Comprehensive Score</span>
          <span className="text-3xl font-black text-blue-400 block mt-0.5 tracking-tight">{calculatedScore}<span className="text-sm text-slate-500">/1000</span></span>
          <span className="text-[9px] text-slate-600 block mt-0.5">Estimate from self-reported data, not your official Trust Score</span>
        </div>
      </div>

      {/* CORE SPECIFICATIONS METRICS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="passport-core-body">
        
        {/* IDENTIFICATION CREDENTIALS */}
        <div className="space-y-3.5 bg-slate-950 p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest block border-b border-slate-900 pb-1.5">Entity Identifiers</span>
          
          <div className="grid grid-cols-2 gap-3.5 text-xxs">
            <div>
              <span className="text-slate-500 block uppercase font-medium">Business Title</span>
              <strong className="text-slate-200 block mt-0.5">{businessInfo.name}</strong>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-medium">Incorporator Lead</span>
              <strong className="text-slate-200 block mt-0.5">{businessInfo.owner}</strong>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-medium">CIPC Number</span>
              <strong className="text-blue-400 font-mono block mt-0.5">{businessInfo.registered ? businessInfo.cipcNumber : 'Not registered'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-medium">Tax classification</span>
              <strong className="text-slate-300 block mt-0.5">{businessInfo.registered ? 'Micro SMS Exempt' : 'None'}</strong>
            </div>
          </div>
        </div>

        {/* COMPLIANCE STANDARDS AUDITED */}
        <div className="space-y-3.5 bg-slate-950 p-4 rounded-xl border border-slate-800">
          <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest block border-b border-slate-900 pb-1.5">Compliance & Affidavits</span>

          <div className="grid grid-cols-2 gap-3.5 text-xxs">
            <div>
              <span className="text-slate-500 block uppercase font-medium">B-BBEE Rating Level</span>
              <strong className="text-emerald-400 block mt-0.5">{businessInfo.registered ? businessInfo.beeLevel : 'Unregistered'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-medium">Municipal status</span>
              <strong className="text-slate-300 block mt-0.5">{businessInfo.permitStatus === 'approved' ? 'Active Permit ✓' : 'Awaiting Permit'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-medium">Active Employees</span>
              <strong className="text-slate-200 block mt-0.5">{businessInfo.employees} Members</strong>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-medium">Current lifecycle stage</span>
              <strong className="text-slate-200 block mt-0.5 uppercase">{businessInfo.stage}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* BUSINESS LOCATION -- previously claimed "Anchor Point verified via
          cell tower triangulation and proof of lease SLA" next to a green
          "Geostamped verified" badge: no geolocation or lease-verification
          process exists anywhere in this codebase. businessInfo.location is
          plain self-reported text; disclosed honestly as such. */}
      <div className="bg-slate-950 px-4 py-3 border border-slate-800 rounded-xl flex items-center gap-2.5 text-xxs">
        <MapPin className="text-rose-500 w-5 h-5 shrink-0" />
        <div>
          <span className="text-slate-100 font-bold block">{businessInfo.location}</span>
          <span className="text-slate-500 block mt-0.5 select-none text-[10px]">Self-reported business location.</span>
        </div>
      </div>

      {/* TRUST VERIFICATION CLASSIFICATION */}
      <div className={`p-4 rounded-xl border flex items-start gap-3.5 mb-2.5 ${trustBadge.color}`}>
        <Shield className="w-8 h-8 shrink-0 text-blue-400 animate-pulse" />
        <div className="text-xxs">
          <strong className="text-slate-100 font-bold block text-xs">{trustBadge.title}</strong>
          <span className="text-slate-300 block mt-1 leading-relaxed font-sans">{trustBadge.desc}</span>
        </div>
      </div>

      {/* ACTION PANEL BAR -- this used to claim "Document encrypted with
          standard block hash authentication": no encryption or hashing of
          any kind happens here, the buttons below just call window.print(). */}
      <div className="flex border-t border-slate-800 pt-4 justify-between items-center text-xxs h-8">
        <span className="text-slate-500">Generated from your self-reported SMME411 profile</span>
        <div className="flex gap-2">
          {/* Same approach as EnhancedBusinessPassport.tsx's "Print / Save as
              PDF" button -- the browser's print dialog's own "Save as PDF"
              destination covers both, rather than a separate fake client-side
              PDF export for what's really just a styled DOM card. */}
          <button onClick={() => window.print()} className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-semibold py-1 px-2.5 rounded transition-all active:scale-95 flex items-center gap-1">
            <Download className="w-3.5 h-3.5" /> PDF
          </button>
          <button onClick={() => window.print()} className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-semibold py-1 px-2.5 rounded transition-all active:scale-95 flex items-center gap-1">
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>
    </Card>
  );
}
