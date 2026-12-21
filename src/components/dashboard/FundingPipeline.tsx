// src/components/dashboard/FundingPipeline.tsx
//
// This used to be an entirely fabricated flow: a hardcoded fake business
// ("Thabo Mokoena" / "Township Enterprise") since the component was always
// rendered with no props (FunderHub.tsx:1125 called <FundingPipeline />
// with nothing); a canned "Automated Underwriting Engine" that scrolled
// fake audit log phrases ("Querying national debt databases...") on a
// timer with no real processing behind it; a fake e-signature step whose
// "Sign & Release Funds!" button did a setTimeout then declared "Capital
// Wire Transferred Successfully!" with a random fake SLA number -- no real
// money ever moved, no backend call was ever made; and a fake funder
// "onboarding checkout" with a pre-filled fake credit card (labeled
// "PayFast Secure" despite calling no such gateway) whose submit handler
// just pushed a brand-new, entirely user-invented "funding partner" into
// local state as if it had been vetted and approved.
//
// Real fix: fetches the actual signed-in user's business (GET
// /api/onboarding/business, the same real getOrCreateOwnBusiness() every
// other real component uses), shows the real pipeline checklist from real
// business fields, and routes the one real action -- applying for SMME411
// funding -- through the real, already-built POST /api/funding/apply
// (src/lib/funding/ApplicationSnapshot.ts), showing whatever it actually
// decides (pending/approved/referred/declined) instead of a fabricated
// instant disbursement. External government funding programs (NEF, SEFA)
// are shown as reference information with a link to apply directly on
// their own site -- SMME411 has no real API integration with either, so
// this no longer implies an in-app "Apply" button submits anything to them.
import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { api } from '../../lib/api/APIClient';
import { Card } from '../ui/Card';

interface RealBusiness {
  id: string;
  business_name?: string;
  trust_score?: number;
  cipc_active?: boolean;
  sars_active?: boolean;
  id_verified?: boolean;
}

interface FundingApplication {
  id: string;
  amount: number;
  status: string;
}

const EXTERNAL_PROGRAMS = [
  {
    name: 'National Empowerment Fund (NEF)',
    description: 'Black-owned SMME equity and debt financing programs for South African businesses. Apply directly on the NEF website -- SMME411 does not have an API integration with NEF and cannot submit an application on your behalf.',
    url: 'https://www.nefcorp.co.za',
  },
  {
    name: 'Small Enterprise Finance Agency (SEFA)',
    description: 'Government-backed low-interest credit lines for informal and formal SMMEs. Apply directly on the SEFA website -- SMME411 does not have an API integration with SEFA and cannot submit an application on your behalf.',
    url: 'https://www.sefa.org.za',
  },
];

export default function FundingPipeline() {
  const [business, setBusiness] = useState<RealBusiness | null>(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState(25000);
  const [applying, setApplying] = useState(false);
  const [application, setApplication] = useState<FundingApplication | null>(null);
  const [reviewResult, setReviewResult] = useState<{ decision: string; reason: string; underwrittenRate: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<{ success: boolean; business: RealBusiness }>('/onboarding/business')
      .then(res => setBusiness(res.business))
      .catch(() => setError('Could not load your business details.'))
      .finally(() => setLoading(false));
  }, []);

  const handleApply = async () => {
    if (!business) return;
    setApplying(true);
    setError(null);
    setReviewResult(null);
    try {
      const res = await api.post<{ success: boolean; application: FundingApplication }>('/funding/apply', { amount });
      setApplication(res.application);
      const review = await api.post<{ success: boolean; decision: string; reason: string; underwrittenRate: string }>(
        `/funding/${res.application.id}/review`, {}
      );
      setReviewResult(review);
    } catch (err: any) {
      setError(err?.message || 'Could not submit your funding application right now.');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <Card radius="2xl" padding="lg" className="text-slate-400 text-xs">
        <h1 className="text-2xl font-black text-slate-100 mb-3">South Africa SMME Funding Pipeline</h1>
        <div className="flex items-center justify-center">
          <Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading your funding pipeline...
        </div>
      </Card>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5" id="funding-pipeline-panel">

      <div className="border-b border-slate-800 pb-4">
        <h1 className="font-extrabold text-slate-100 text-2xl">South Africa SMME Funding Pipeline</h1>
        <p className="text-xxs text-slate-400 font-sans mt-0.5">
          {business?.business_name || 'Your business'} -- real eligibility, based on your actual verification status.
        </p>
      </div>

      {/* REAL PIPELINE CHECKLIST -- from actual business fields, not a hardcoded fake business */}
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
        <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide block mb-3 font-mono">Your Journey to Funding Eligibility:</span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800 flex justify-between items-center text-xxs">
            <div><span className="text-slate-500 block">Step 1</span><strong className="text-slate-200">CIPC Verified</strong></div>
            {business?.cipc_active ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" /> : <span className="w-2.5 h-2.5 bg-rose-400 rounded-full animate-pulse" />}
          </div>
          <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800 flex justify-between items-center text-xxs">
            <div><span className="text-slate-500 block">Step 2</span><strong className="text-slate-200">SARS Verified</strong></div>
            {business?.sars_active ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" /> : <span className="w-2.5 h-2.5 bg-rose-400 rounded-full" />}
          </div>
          <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800 flex justify-between items-center text-xxs">
            <div><span className="text-slate-500 block">Step 3</span><strong className="text-slate-100">Trust Score</strong></div>
            <span className={`font-bold font-mono ${(business?.trust_score || 0) >= 450 ? 'text-emerald-400' : 'text-amber-500'}`}>{business?.trust_score ?? 0}/1000</span>
          </div>
        </div>
      </div>

      {/* REAL APPLICATION FLOW -- POST /api/funding/apply, honest result */}
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
        <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide block font-mono">Apply for SMME411 Funding</span>
        <div className="flex items-center gap-3">
          <label className="text-xxs text-slate-400">Amount requested (ZAR)</label>
          <input
            type="number"
            min={1000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-slate-100 text-xs w-32 font-mono outline-none focus:border-slate-700"
          />
          <button
            onClick={handleApply}
            disabled={applying || !business}
            className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold py-1.5 px-4 rounded-xl text-xxs transition-all flex items-center gap-1.5"
          >
            {applying ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Submitting...</> : 'Apply Now'}
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-1.5 text-rose-400 text-xxs bg-rose-500/10 border border-rose-500/20 rounded-lg p-2.5">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" /> {error}
          </div>
        )}

        {application && reviewResult && (
          <div className="bg-black p-3 rounded-lg border border-slate-900 font-mono text-[10.5px] space-y-1">
            <span className="text-slate-500 block">Application: {application.id}</span>
            <span className="text-slate-300 block">Amount requested: R {amount.toLocaleString()}</span>
            <span className={`block font-bold uppercase ${
              reviewResult.decision === 'approved' ? 'text-emerald-400' : reviewResult.decision === 'referred' ? 'text-amber-400' : 'text-rose-400'
            }`}>
              STATUS: {reviewResult.decision}
            </span>
            <span className="text-slate-400 block">{reviewResult.reason}</span>
            {reviewResult.underwrittenRate !== 'N/A' && <span className="text-slate-400 block">Indicative rate: {reviewResult.underwrittenRate}</span>}
            <span className="text-slate-500 block pt-1 border-t border-slate-900 mt-1">
              No funds have been disbursed -- an approved/referred application is reviewed and actually paid out through SMME411's separate, human-confirmed disbursement process.
            </span>
          </div>
        )}
      </div>

      {/* EXTERNAL PROGRAMS -- informational only, no fake in-app "apply" */}
      <div className="space-y-3">
        <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide block font-mono">External Government Funding Programs</span>
        {EXTERNAL_PROGRAMS.map(program => (
          <div key={program.name} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
            <span className="text-xs font-extrabold text-slate-100 block">{program.name}</span>
            <p className="text-xxs text-slate-400 leading-relaxed">{program.description}</p>
            <a
              href={program.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xxs font-bold text-blue-400 hover:text-blue-300"
            >
              Visit official site <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        ))}
      </div>

    </div>
  );
}
