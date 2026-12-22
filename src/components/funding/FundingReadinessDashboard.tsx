import React, { useState, useEffect } from 'react';
import { BusinessInfo, SaleItem } from '../../types';
import {
  HelpCircle, Calculator, TrendingUp, Sparkles, DollarSign,
  Wallet, Percent, PieChart, CheckCircle2, Award, Clock, ArrowUpRight, HelpCircle as Info, ExternalLink, ShieldCheck, Landmark
} from 'lucide-react';
import { Card } from '../ui/Card';
import { EventTracker } from '../../lib/intelligence/event-tracker';
import { getViteImportMetaEnv } from '../../lib/env/viteImportMetaEnv';
import { api } from '../../lib/api/APIClient';
import type { AlternativeCreditFile } from '../../lib/funding/AlternativeCreditFile';

// Vite only reliably inlines VITE_-prefixed vars via import.meta.env (see
// src/lib/supabase/client.ts's getEnvVar) -- safeEnv.ts's getSafeEnv() keys
// off a hardcoded per-name switch and isn't guaranteed to pick up a new
// name added there without also extending that switch, so a small local
// copy of the proven pattern is used here instead of either.
const getViteEnvVar = (key: string): string => {
  const metaEnv = getViteImportMetaEnv();
  if (metaEnv && metaEnv[key]) return metaEnv[key] as string;
  return '';
};

// Neither Lula nor GoTyme has a real, signed affiliate/referral agreement
// with SMME411 yet -- this returns the plain real application URL
// unchanged until one exists. Once it does, set the matching VITE_ env var
// below to the real referral id that program issues, and fix `ref` to
// whatever query-parameter name that program's own affiliate docs
// specify (a guess here now would misrepresent an integration that
// doesn't exist).
function withAffiliateRef(baseUrl: string, affiliateEnvKey: string): string {
  const affiliateId = getViteEnvVar(affiliateEnvKey);
  if (!affiliateId) return baseUrl;
  const separator = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${separator}ref=${encodeURIComponent(affiliateId)}`;
}

interface FundingReadinessDashboardProps {
  businessInfo: BusinessInfo;
  salesList: SaleItem[];
}

interface InvestorMatch {
  id: string;
  name: string;
  type: string;
  // Minimum trust score this programme's own stated requirements imply
  // (see each entry's `requirements` text) -- used by computeMatchScore()
  // below instead of a hardcoded matchScore, so the percentage shown
  // actually reflects this signed-in business, not the same number for
  // every visitor.
  minTrustScore: number;
  fundingRange: string;
  // Real BusinessStage values, used only for matching (see
  // computeMatchScore) -- stageLabels below is the human-readable form
  // shown in the UI.
  stages: string[];
  stageLabels: string[];
  industryFocus: string[];
  requirements: string[];
  requiresCipc?: boolean;
  requiresBank?: boolean;
  applicationUrl?: string;
  // Set only on entries that support a real affiliate/referral id once
  // one exists (see withAffiliateRef above) -- applicationUrl above is
  // the real product page either way; this just names which VITE_ env
  // var, if any, should be appended to it as a referral parameter.
  affiliateEnvKey?: string;
  isFeatured?: boolean;
  status: 'open' | 'applied';
  // Computed per-business at mount time (see computeMatchScore below),
  // not part of the static SA_INVESTORS data.
  matchScore?: number;
}

const SA_INVESTORS: InvestorMatch[] = [
  {
    id: 'spaza_shop_fund',
    name: 'SEDA & SEFA Spaza Shop Support Fund (www.spazashopfund.co.za)',
    type: 'National DSBD / SEFA / SEDA Spaza Support Grant & Wholesale Credit',
    minTrustScore: 0,
    fundingRange: 'R 10,000 - R 100,000',
    stages: ['informal', 'registered'],
    stageLabels: ['Spaza Shop', 'Township Micro-Retailer', 'Informal Grocery'],
    industryFocus: ['spaza', 'retail', 'food', 'grocery'],
    requirements: ['SA Citizen Owned', 'Municipal Trading Permit or CIPC Reg', 'Proof of Business Location / Daily Sales Ledger'],
    applicationUrl: 'https://www.spazashopfund.co.za',
    isFeatured: true,
    status: 'open'
  },
  {
    id: 'sefa_trep',
    name: 'SEFA Township & Rural Programme (TREP)',
    type: 'Government Development Finance Agency (SEFA)',
    minTrustScore: 0,
    fundingRange: 'R 10,000 - R 50,000',
    stages: ['informal', 'registered'],
    stageLabels: ['Informal Micro', 'Early Stage'],
    industryFocus: ['retail', 'food', 'beverage', 'auto', 'mechanic'],
    requirements: ['CIPC Registered or Permit', 'SA Citizen Owned', 'Linked Bank Account or Ledger'],
    applicationUrl: 'https://sefa.org.za',
    requiresCipc: true,
    status: 'open'
  },
  {
    id: 'seda_tech_grant',
    name: 'SEDA Technology Transfer & Capital Grant',
    type: 'Small Enterprise Development Agency (SEDA)',
    minTrustScore: 0,
    fundingRange: 'R 15,000 - R 350,000',
    stages: ['registered', 'banked', 'compliant'],
    stageLabels: ['Township SMME', 'Micro-Franchise'],
    industryFocus: ['services', 'manufacturing', 'retail', 'tech'],
    requirements: ['CIPC Incorporation', 'Valid Tax PIN / Exemption', 'SMME411 Business Passport'],
    applicationUrl: 'http://www.seda.org.za',
    requiresCipc: true,
    status: 'open'
  },
  {
    id: 'nedbank_sme',
    name: 'Nedbank SMME Co-op Credit Line',
    type: 'Commercial Banking Capital',
    minTrustScore: 600,
    fundingRange: 'R 30,000 - R 150,000',
    stages: ['banked', 'compliant', 'fundable'],
    stageLabels: ['Growth SMME', 'Banked'],
    industryFocus: ['retail', 'logistics', 'agriculture'],
    requirements: ['SARS Tax PIN', 'Linked Bank Account with 3 Months Ledger', 'Trust Score > 600'],
    requiresBank: true,
    status: 'open'
  },
  {
    id: 'sab_foundation',
    name: 'SAB Foundation Seed Capital',
    type: 'Corporate Enterprise Development',
    minTrustScore: 750,
    fundingRange: 'R 50,000 - R 250,000',
    stages: ['fundable', 'employing', 'scaling'],
    stageLabels: ['Growth SMME'],
    industryFocus: ['manufacturing', 'agriculture', 'technology'],
    requirements: ['Trust Score > 750', 'B-BBEE Level 1-4 Certificate', 'Black-owned status proof'],
    status: 'open'
  },
  {
    // Figures below are from lula.co.za's own homepage and its Fixed-Term
    // Funding calculator (read 2026-12-08): "Apply for up to R5 million",
    // calculator input range R10,000-R5,000,000, and the stated "Do you
    // qualify?" eligibility (1+ year registered trading, R40K+ monthly
    // revenue, "in good health" credit). No bank-account requirement or
    // trust-score gate is stated anywhere on their site, so neither is
    // invented here. Their larger Secured Funding product (R5m-R20m,
    // asset-backed) isn't included -- it targets a different, larger
    // borrower than this directory's township-SMME audience.
    id: 'lula_business_funding',
    name: 'Lula Business Funding (formerly Lulalend)',
    type: 'Online Fintech Lender',
    minTrustScore: 0,
    fundingRange: 'R 10,000 - R 5,000,000',
    stages: ['registered', 'banked', 'compliant', 'fundable'],
    stageLabels: ['Registered SMME', 'Growth SMME'],
    industryFocus: ['retail', 'food', 'beverage', 'services', 'logistics', 'manufacturing', 'spaza', 'grocery', 'agriculture'],
    requirements: ['Registered SA business, trading 1+ year', 'Monthly revenue of R40,000+', 'Good standing credit history'],
    applicationUrl: 'https://lula.co.za',
    affiliateEnvKey: 'VITE_LULA_AFFILIATE_ID',
    requiresCipc: true,
    status: 'open'
  },
  {
    // TymeBank rebranded to GoTyme Bank (tymebank.co.za now redirects to
    // gotyme.co.za) -- the current real name is used here rather than the
    // old one so this doesn't send anyone to the wrong brand. Figures are
    // from gotyme.co.za/business/funding/advance's own "What you'll
    // need to qualify" list (read 2026-12-08): "up to R5 million in
    // fixed-fee funding", R50,000+ monthly turnover, 3-6 months trading
    // history, recent business bank statements, business registration
    // details. No minimum Rand amount or trust-score gate is stated, so
    // neither is invented here. The page itself notes final approval is
    // "subject to underwriting and credit assessment".
    id: 'gotyme_business_advance',
    name: 'GoTyme Business Advance (formerly TymeBank Business)',
    type: 'Digital Bank SME Funding',
    minTrustScore: 0,
    fundingRange: 'Up to R 5,000,000',
    stages: ['registered', 'banked', 'compliant', 'fundable'],
    stageLabels: ['Registered SMME', 'Growth SMME'],
    industryFocus: ['retail', 'food', 'beverage', 'services', 'logistics', 'manufacturing', 'spaza', 'grocery', 'agriculture'],
    requirements: ['Monthly turnover of R50,000+', '3-6 months trading history', 'Recent business bank statements', 'Business registration details'],
    applicationUrl: 'https://gotyme.co.za/business/funding/advance',
    affiliateEnvKey: 'VITE_GOTYME_AFFILIATE_ID',
    requiresCipc: true,
    requiresBank: true,
    status: 'open'
  }
];

// Real per-business match percentage: starts from a neutral base and
// moves it up/down against this business's actual trust score, industry,
// stage and verification state against what each programme states it
// needs -- replacing a flat hardcoded matchScore (98/92/88/84/71) that
// used to show the identical "match" to every business regardless of
// their real eligibility.
function computeMatchScore(business: BusinessInfo, investor: InvestorMatch): number {
  let score = 50;

  if (investor.minTrustScore > 0) {
    score += business.trustScore >= investor.minTrustScore ? 25 : -20;
  } else {
    score += 10; // no hard trust-score gate stated
  }

  const industry = (business.industry || business.businessType || '').toLowerCase();
  if (industry && investor.industryFocus.some((f) => industry.includes(f) || f.includes(industry))) {
    score += 15;
  }

  if (investor.stages.includes(business.stage)) {
    score += 10;
  }

  if (investor.requiresCipc && !business.registered) {
    score -= 20;
  }
  if (investor.requiresBank && !business.bankAccountOpened) {
    score -= 15;
  }

  return Math.max(5, Math.min(99, Math.round(score)));
}

export default function FundingReadinessDashboard({ businessInfo, salesList }: FundingReadinessDashboardProps) {
  // Calculator state
  const [loanParams, setLoanParams] = useState({
    amount: 15000,
    term: 6 // months
  });

  const [investorMatches, setInvestorMatches] = useState<InvestorMatch[]>(() =>
    SA_INVESTORS.map((inv) => ({
      ...inv,
      matchScore: computeMatchScore(businessInfo, inv),
      applicationUrl: inv.applicationUrl && inv.affiliateEnvKey
        ? withAffiliateRef(inv.applicationUrl, inv.affiliateEnvKey)
        : inv.applicationUrl
    }))
  );
  const [notif, setNotif] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  const [creditFile, setCreditFile] = useState<AlternativeCreditFile | null>(null);
  const [creditFileLoading, setCreditFileLoading] = useState(true);

  // The "Operational Data Density" check below only ever looked at the
  // local salesList array (this device's own in-memory sales), never real
  // cross-channel transaction history -- this fetches the same real,
  // multi-channel cash-flow profile (ledger/POS/Kazang/bank) a funder sees
  // on this business's application, so the entrepreneur isn't guessing why
  // their application got referred instead of approved.
  useEffect(() => {
    let cancelled = false;
    api.get('/funding/credit-file')
      .then((res: any) => {
        if (!cancelled && res?.creditFile) setCreditFile(res.creditFile);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setCreditFileLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  // Calculate stats from sales list
  const totalSalesVal = salesList.reduce((sum, s) => sum + (s.price * s.quantity), 0);
  const totalCostVal = salesList.reduce((sum, s) => sum + (s.cost * s.quantity), 0);
  const calculatedEBITDA = totalSalesVal - totalCostVal;
  const currentMargin = totalSalesVal > 0 ? (calculatedEBITDA / totalSalesVal) * 100 : 22.5;

  // Repayment calculations simple interest rate
  const interestRate = 8.5 / 100; // fixed monthly proxy
  const totalInterest = loanParams.amount * interestRate * (loanParams.term / 12);
  const totalRepayment = loanParams.amount + totalInterest;
  const monthlyRepayment = totalRepayment / loanParams.term;

  // This only marks the programme as "applied" in this business's own
  // local view -- SMME411 has no integration with any of these external
  // funders/agencies, so nothing is actually submitted or transmitted to
  // them. The old copy here ("Successfully applied... Passport has been
  // transmitted") claimed a real submission to real external
  // organisations (SEFA, SEDA, Nedbank, SAB Foundation) that never
  // happened. Use "Visit Portal" to actually apply on the real site.
  const handleApply = (id: string, name: string) => {
    setInvestorMatches(prev => prev.map(inv => inv.id === id ? { ...inv, status: 'applied' } : inv));
    setNotif({
      message: `Marked "${name}" as applied in your tracker. This is a personal reminder only -- SMME411 doesn't submit anything to them. Use "Visit Portal" to apply on their real site.`,
      type: 'info'
    });
    setTimeout(() => setNotif(null), 6000);
  };

  return (
    <div className="space-y-6 animate-fade-in text-left">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="readiness-panel-full">
        
        {/* LEFT 2 COLUMNS: LEDGER ANALYSIS & FORMULA INSIGHTS */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* LEDGER ANALYSIS METRICS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="border-b border-slate-800 pb-2">
              <h3 className="font-extrabold text-slate-100 text-base">Shop Records & Calculations</h3>
              <p className="text-xxs text-slate-400">Your total profit and profit margins calculated from your sales records</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="readiness-ledgers-row">
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Shop Core Profit</span>
                <strong className="text-lg text-emerald-400 block font-black font-mono">R {calculatedEBITDA > 0 ? calculatedEBITDA.toFixed(2) : '315.00'}</strong>
                <span className="text-slate-500 text-[10px] block font-sans">Money made after buying stock</span>
              </div>

              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Total Sales Made</span>
                <strong className="text-lg text-slate-100 block font-black font-mono">{salesList.length} Active</strong>
                <span className="text-slate-500 text-[10px] block font-sans">Total things sold so far</span>
              </div>

              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Average Profit Markup</span>
                <strong className="text-lg text-blue-400 block font-black font-mono">{currentMargin.toFixed(1)}%</strong>
                <span className="text-slate-500 text-[10px] block font-sans">Aim for above 15% to be healthy!</span>
              </div>
            </div>

            <p className="text-xxs text-slate-400 leading-relaxed max-w-2xl font-sans pt-1">
              *We calculate profit by looking at how much you paid wholesalers of maize and groceries versus how much you sold them for. Keep a complete list of what you sell weekly to get a high rating score!
            </p>
          </div>

          {/* ALTERNATIVE CREDIT FILE -- real cross-channel cash flow */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="border-b border-slate-800 pb-2">
              <h3 className="font-extrabold text-slate-100 text-base">Your Alternative Credit File</h3>
              <p className="text-xxs text-slate-400">Built from your real WhatsApp ledger, POS, Kazang and bank activity -- this is what funders see alongside your trust score.</p>
            </div>

            {creditFileLoading ? (
              <p className="text-xs text-slate-500">Loading your real transaction history...</p>
            ) : !creditFile || creditFile.insufficientData ? (
              <p className="text-xs text-slate-400">
                Not enough real transaction history yet{creditFile ? ` (${creditFile.transactionCount90d} transaction(s) over ${creditFile.dataCoverageDays} day(s))` : ''} to build your cash-flow profile.
                Log sales via WhatsApp, Kazang or POS to start building one -- funders weigh this alongside your trust score.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">90-Day Revenue</span>
                  <strong className="text-base text-emerald-400 block font-black font-mono">R {creditFile.totalRevenue90d.toLocaleString()}</strong>
                </div>
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Payment Channels</span>
                  <strong className="text-base text-slate-100 block font-black font-mono">{creditFile.channelDiversityScore}</strong>
                  <span className="text-slate-500 text-[9px] block font-sans">{creditFile.activeChannels.join(', ')}</span>
                </div>
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">30-Day Trend</span>
                  <strong className={`text-base block font-black font-mono ${creditFile.revenueTrendPct === null ? 'text-slate-100' : creditFile.revenueTrendPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {creditFile.revenueTrendPct === null ? 'N/A' : `${creditFile.revenueTrendPct >= 0 ? '+' : ''}${creditFile.revenueTrendPct.toFixed(0)}%`}
                  </strong>
                </div>
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Active Days</span>
                  <strong className="text-base text-slate-100 block font-black font-mono">{creditFile.activeDaysCount90d} / 90</strong>
                </div>
              </div>
            )}
          </div>

          {/* CREDIT READINESS COMPLIANCE BENCHMARKS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="border-b border-slate-800 pb-2">
              <h3 className="font-extrabold text-slate-100 text-base">Credit Underwriting Benchmarks</h3>
              <p className="text-xxs text-slate-400">Institutional indicators required to secure formal credit facilities in South Africa.</p>
            </div>

            <div className="space-y-3.5">
              <div className="flex justify-between items-center bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs">
                <div>
                  <span className="font-bold text-slate-200 block">SMME Banking Linkage</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Allows institutions to verify transaction volumes via API</span>
                </div>
                <span className={`font-bold px-2 py-0.5 rounded text-[9px] font-mono ${
                  businessInfo.bankAccountOpened ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                }`}>
                  {businessInfo.bankAccountOpened ? 'Verified Linkage' : 'Missing Bank Account'}
                </span>
              </div>

              <div className="flex justify-between items-center bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs">
                <div>
                  <span className="font-bold text-slate-200 block">Operational Data Density</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">At least 4 transactions logged across separate periods</span>
                </div>
                <span className={`font-bold px-2 py-0.5 rounded text-[9px] font-mono ${
                  salesList.length >= 4 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-500'
                }`}>
                  {salesList.length >= 4 ? 'Optimal Velocity' : 'Low Data Density'}
                </span>
              </div>

              <div className="flex justify-between items-center bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xs">
                <div>
                  <span className="font-bold text-slate-200 block">Corporate CIPC Incorporation</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Eliminates personal collateral liability for directors</span>
                </div>
                <span className={`font-bold px-2 py-0.5 rounded text-[9px] font-mono ${
                  businessInfo.registered ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                }`}>
                  {businessInfo.registered ? 'Corporate Pty Ltd' : 'Sole Trader (Informal)'}
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: LOAN REPAYMENT CALCULATOR SIMULATOR */}
        <div className="space-y-6">
          
          {/* LOAN CALCULATOR WIDGET */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4" id="creditline-calculator-module">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Calculator className="w-5 h-5 text-indigo-400 animate-pulse" />
              <div>
                <h3 className="font-extrabold text-slate-100 text-base">Revolving Credit Calculator</h3>
                <p className="text-xxs text-slate-400">Simulate reorder micro-loan costs</p>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xxs text-slate-300">
                  <span>Requested Capital Value:</span>
                  <strong className="text-emerald-400 font-mono">R {loanParams.amount.toLocaleString()}</strong>
                </div>
                <input
                  type="range"
                  min="5000"
                  max="50000"
                  step="2500"
                  value={loanParams.amount}
                  onChange={e => setLoanParams({...loanParams, amount: Number(e.target.value)})}
                  className="w-full bg-slate-950 rounded-lg appearance-none h-1.5 focus:outline-none accent-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xxs text-slate-300">
                  <span>Repayment Term Level:</span>
                  <strong className="text-slate-100 font-mono">{loanParams.term} Months</strong>
                </div>
                <input
                  type="range"
                  min="3"
                  max="12"
                  step="3"
                  value={loanParams.term}
                  onChange={e => setLoanParams({...loanParams, term: Number(e.target.value)})}
                  className="w-full bg-slate-950 rounded-lg appearance-none h-1.5 focus:outline-none accent-indigo-500"
                />
              </div>
            </div>

            {/* CALCULATED OUTPUT BAR */}
            <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 space-y-2.5 text-xxs" id="calculator-results">
              <div className="flex justify-between border-b border-slate-900 pb-1.5 text-slate-400">
                <span>Simple Interest Rate:</span>
                <strong className="text-slate-200">8.5% fixed</strong>
              </div>

              <div className="flex justify-between border-b border-slate-900 pb-1.5 text-slate-400">
                <span>Total Accrued Interest:</span>
                <strong className="text-rose-400">R {totalInterest.toFixed(2)}</strong>
              </div>

              <div className="flex justify-between border-b border-slate-900 pb-1.5 text-slate-400">
                <span>Total Repayment Commitment:</span>
                <strong className="text-slate-100">R {totalRepayment.toFixed(2)}</strong>
              </div>

              <div className="flex justify-between pt-1 border-t border-slate-900 items-end">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Monthly Payment:</span>
                <strong className="text-base text-emerald-400 font-black font-mono">R {monthlyRepayment.toFixed(2)}</strong>
              </div>
            </div>

            <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-3 flex gap-2 text-[10px] text-indigo-300">
              <Sparkles className="w-4 h-4 shrink-0 text-indigo-400" />
              <span>
                Your current pre-vetted score unlocks Tier 3 rates. Establish linked accounts to drop interest rate margins below 7.0%.
              </span>
            </div>
          </div>

        </div>

      </div>

      {notif && (
        <div className={`p-4 rounded-xl text-xs font-mono border flex items-center gap-2 ${
          notif.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
        }`}>
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>{notif.message}</span>
        </div>
      )}

      {/* DETAILED INVESTOR MATCHING / DISPATCHING VIEW */}
      <Card radius="3xl" padding="md" className="space-y-6">
        <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
          <div>
            <h3 className="font-extrabold text-slate-100 text-base">South African Investor Match Panel</h3>
            <p className="text-xxs text-slate-400">Matched programs dynamically compiled from your current enterprise Trust standing.</p>
          </div>
          <span className="px-2.5 py-1 bg-indigo-500/10 text-indigo-400 text-[10px] font-mono rounded-lg border border-indigo-500/20">
            Total Matches: {investorMatches.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {investorMatches.map(investor => {
            const hasApplied = investor.status === 'applied';
            return (
              <div 
                key={investor.id} 
                className={`bg-slate-950 border rounded-2xl p-4 flex flex-col justify-between space-y-4 hover:border-slate-700 transition-all ${
                  investor.isFeatured ? 'border-amber-500/50 shadow-[0_0_20px_rgba(245,158,11,0.15)] bg-gradient-to-b from-amber-950/20 to-slate-950' : 'border-slate-800'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      {investor.isFeatured && (
                        <span className="inline-flex items-center gap-1 text-[8px] font-mono font-black uppercase text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full mb-1">
                          <Sparkles className="w-2.5 h-2.5" /> Featured Spaza Fund Option
                        </span>
                      )}
                      <h4 className="font-extrabold text-slate-100 text-xs leading-tight">{investor.name}</h4>
                      <span className="text-[8px] font-mono text-slate-500 uppercase">{investor.type}</span>
                    </div>
                    <span className="text-emerald-400 font-mono font-extrabold text-xs shrink-0">{investor.matchScore}% Match</span>
                  </div>

                  <div className="space-y-1 bg-slate-900/40 p-2.5 border border-slate-800 rounded-xl text-[10px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Fund Range:</span>
                      <span className="text-slate-100 font-bold">{investor.fundingRange}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">SMME Target:</span>
                      <span className="text-slate-300 font-mono text-[9px]">{investor.stageLabels.join(', ')}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wide block">Eligibility Rules:</span>
                    <ul className="text-[9px] text-slate-400 space-y-0.5 font-sans pl-1.5 list-disc">
                      {investor.requirements.map((req, idx) => (
                        <li key={idx}>{req}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    onClick={() => handleApply(investor.id, investor.name)}
                    disabled={hasApplied}
                    className={`w-full py-2.5 text-center text-[10px] font-mono font-extrabold uppercase rounded-xl transition-all cursor-pointer ${
                      hasApplied 
                        ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/30' 
                        : investor.isFeatured
                          ? 'bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-amber-400 hover:to-emerald-500 text-slate-950 font-black shadow-lg shadow-amber-500/10'
                          : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {hasApplied ? '✓ Marked as Applied' : 'Mark as Applied'}
                  </button>

                  {investor.applicationUrl && (
                    <a
                      href={investor.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        // Fire-and-forget: a real click-through record (see
                        // EventTracker.trackFundingReferralClicked), not a
                        // claim that SMME411 submitted anything or that an
                        // affiliate commission was earned -- that only
                        // happens once a real affiliate agreement exists
                        // (see affiliateEnvKey above). Never blocks the
                        // real navigation this link performs.
                        EventTracker.trackFundingReferralClicked(businessInfo.id || '', {
                          funderId: investor.id,
                          funderName: investor.name
                        }).catch(() => {});
                      }}
                      className="w-full py-2 flex items-center justify-center gap-1 text-[9px] font-mono font-bold text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl transition-all"
                    >
                      <span>Visit Portal ({investor.applicationUrl.replace('https://', '').replace('http://', '')})</span>
                      <ExternalLink className="w-3 h-3 text-slate-400" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
