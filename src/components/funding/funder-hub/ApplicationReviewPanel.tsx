// src/components/funding/funder-hub/ApplicationReviewPanel.tsx
//
// Extracted from FunderHub.tsx -- see OnboardingWizard.tsx for context
// on this split. The actual decision (automatedApplicationProcessor.processApplication)
// and the academy-completion toggle's real Supabase write both stay in
// the parent (via onSubmit/onToggleAcademyCompletion) -- this component
// makes no store calls of its own.
import React, { useState } from 'react';
import { Activity, Sparkles, Search, ExternalLink, AlertTriangle } from 'lucide-react';
import { FunderApplication } from '../../../lib/funders/FunderTypes';
import { TRUST_SCORE_BASELINE, formatTrustScore, isFundingReady } from '../../../lib/score/trustScale';
import { api, parseApiErrorMessage, APIError } from '../../../lib/api/APIClient';

interface ResearchResult {
  title: string;
  url: string;
  publishedDate: string | null;
  author: string | null;
  highlight: string | null;
}

interface ResearchResponse {
  success: boolean;
  businessName: string;
  query: string;
  costDollars: number | null;
  results: ResearchResult[];
}

export interface ReviewDecision {
  approved: boolean;
  approvedAmount: number;
  approvedRate: number;
  approvedTerm: number;
  rejectionReason: string;
}

function isSpazaApplication(app: FunderApplication): boolean {
  const nameLower = app.businessName.toLowerCase();
  return nameLower.includes('spaza') || nameLower.includes('tuckshop') || nameLower.includes('trader') || nameLower.includes('stall') || app.businessSnapshot?.registrationStatus !== 'registered';
}

interface ApplicationReviewPanelProps {
  reviewApplication: FunderApplication;
  reviewDecision: ReviewDecision;
  setReviewDecision: React.Dispatch<React.SetStateAction<ReviewDecision>>;
  currentTrustScore: number | null | undefined;
  isProductionEnv: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onToggleAcademyCompletion: () => void;
}

export function ApplicationReviewPanel({
  reviewApplication,
  reviewDecision,
  setReviewDecision,
  currentTrustScore,
  isProductionEnv,
  onClose,
  onSubmit,
  onToggleAcademyCompletion
}: ApplicationReviewPanelProps) {
  const isSpaza = isSpazaApplication(reviewApplication);
  const coursesFinished = reviewApplication.businessSnapshot?.coursesFinished || 0;
  const snapshotScore = reviewApplication.businessSnapshot?.trustScore || TRUST_SCORE_BASELINE;
  const creditFile = reviewApplication.businessSnapshot?.alternativeCreditFile;
  const delta = currentTrustScore === undefined || currentTrustScore === null ? null : Number(currentTrustScore) - snapshotScore;

  const [researchStatus, setResearchStatus] = useState<'idle' | 'loading' | 'loaded' | 'not_configured' | 'error'>('idle');
  const [researchResults, setResearchResults] = useState<ResearchResult[] | null>(null);
  const [researchError, setResearchError] = useState<string>('');

  const handleRunResearch = async () => {
    setResearchStatus('loading');
    setResearchError('');
    try {
      const response = await api.get<ResearchResponse>(`/funders/business-research/${reviewApplication.businessId}`);
      setResearchResults(response.results);
      setResearchStatus('loaded');
    } catch (err) {
      if (err instanceof APIError && err.status === 503) {
        setResearchStatus('not_configured');
      } else {
        setResearchError(parseApiErrorMessage(err, 'Could not run the external research lookup.'));
        setResearchStatus('error');
      }
    }
  };

  return (
    <div className="bg-slate-950 border border-blue-500/20 rounded-2xl p-5 space-y-4 animate-fade-in relative">
      <div className="border-b border-slate-900 pb-3 flex justify-between items-center text-xs">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-blue-400 animate-pulse" />
          <div>
            <h4 className="font-black text-slate-100 uppercase tracking-wider">Dynamic Score-Card Valuation: {reviewApplication.businessName}</h4>
            <p className="text-xxs text-slate-400">Reviewing Snapshot taken on: {new Date(reviewApplication.createdAt).toLocaleString()}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-slate-500 hover:text-slate-100 font-mono text-xs cursor-pointer"
        >
          [Cancel]
        </button>
      </div>

      <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-sans">

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl space-y-3">
          <h5 className="font-bold text-slate-200 border-b border-slate-800 pb-1 text-center">Locked Telemetry Snapshot</h5>
          {/* This panel is frozen at the moment the trader submitted (ApplicationSnapshot.ts) -- it can drift from the business's current score the longer an application sits in the review queue, with nothing elsewhere in this panel saying so. */}
          <div className="text-center text-[9px] text-slate-500">
            Captured {new Date(reviewApplication.createdAt).toLocaleDateString()} -- not live
          </div>
          <div className="space-y-2 font-mono text-xxs">
            <div className="p-2 bg-slate-950 border border-slate-800 rounded-xl mb-1.5 text-center text-xxs">
              <span className="text-slate-500 uppercase font-bold tracking-wider block text-[8px] mb-1">Target Lending Channel</span>
              {isSpaza ? (
                <strong className="text-amber-400 text-[9px] uppercase">🏪 Township Spaza Reordering</strong>
              ) : (
                <strong className="text-blue-400 text-[9px] uppercase">🏢 Formal SMME Growth Campaign</strong>
              )}
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Trust Score (at submission):</span>
              <strong className="text-slate-100">{formatTrustScore(snapshotScore)}</strong>
            </div>
            {delta !== null && (
              <div className="flex justify-between">
                <span className="text-slate-500">Trust Score (current):</span>
                <strong className={delta === 0 ? 'text-slate-100' : delta > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {formatTrustScore(Number(currentTrustScore))} {delta !== 0 && `(${delta > 0 ? '+' : ''}${delta} since submission)`}
                </strong>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Monthly Rev:</span>
              <strong className="text-slate-100">R {(reviewApplication.businessSnapshot?.monthlyRevenue || 15000).toLocaleString()}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Compliance Score:</span>
              <strong className="text-slate-100">{reviewApplication.businessSnapshot?.complianceScore || 15}%</strong>
            </div>

            <div className="mt-2.5 pt-2.5 border-t border-slate-800 space-y-1.5">
              <span className="text-slate-500 uppercase font-bold tracking-wider block text-[8px]">Alternative Credit File</span>
              {creditFile ? (
                creditFile.insufficientData ? (
                  <p className="text-[9px] text-slate-500 italic">
                    Not enough real transaction history yet ({creditFile.transactionCount90d} txn over {creditFile.dataCoverageDays}d) to build a cash-flow profile.
                  </p>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-500">90-day revenue (real):</span>
                      <strong className="text-slate-100">R {creditFile.totalRevenue90d.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Payment channels used:</span>
                      <strong className="text-slate-100">{creditFile.channelDiversityScore} ({creditFile.activeChannels.join(', ')})</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Revenue trend (30d vs prior 30d):</span>
                      <strong className={creditFile.revenueTrendPct === null ? 'text-slate-100' : creditFile.revenueTrendPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {creditFile.revenueTrendPct === null ? 'N/A' : `${creditFile.revenueTrendPct >= 0 ? '+' : ''}${creditFile.revenueTrendPct.toFixed(0)}%`}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Active days (of 90):</span>
                      <strong className="text-slate-100">{creditFile.activeDaysCount90d}</strong>
                    </div>
                  </>
                )
              ) : (
                <p className="text-[9px] text-slate-500 italic">Not captured for this application (submitted via an older application path).</p>
              )}
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-800 space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-slate-500">Academy Training:</span>
                <strong className={coursesFinished >= 2 ? "text-emerald-400 font-bold" : isSpaza ? "text-yellow-400 font-bold" : "text-rose-400 font-bold"}>
                  {coursesFinished >= 2 ? "Qualified (✓)" : isSpaza ? "Optional (!)" : "Required (✗)"}
                </strong>
              </div>
              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/50 flex justify-between items-center text-left">
                <div>
                  <span className="text-[9px] text-slate-500 block">Course Modules</span>
                  <strong className="text-[10px] text-slate-200 block font-bold">{coursesFinished} / 2 Done</strong>
                </div>
                <button
                  type="button"
                  id="btn-academy-simulation-toggle"
                  disabled={isProductionEnv}
                  title={isProductionEnv ? 'Development/demo only -- overwrites this applicant\'s real academy record' : undefined}
                  onClick={onToggleAcademyCompletion}
                  className="px-2 py-0.5 bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-800 text-slate-300 font-sans text-[8.5px] uppercase tracking-wide font-extrabold rounded-md select-none cursor-pointer"
                >
                  {coursesFinished >= 2 ? "Reset" : "Complete"}
                </button>
              </div>
              {!isSpaza && coursesFinished < 2 && (
                <div className="bg-rose-950/10 border border-rose-500/10 p-2 rounded-lg text-rose-400 font-sans text-[9px] select-none leading-normal">
                  ⚠️ Enforced condition failed: formal SMMES must complete academy courses before funding approval.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl space-y-3">
          <h5 className="font-bold text-slate-200 border-b border-slate-800 pb-1 text-center font-sans">Verification Matrix Decision</h5>
          <div className="space-y-2">
            <div className="flex justify-around">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  checked={reviewDecision.approved}
                  onChange={() => setReviewDecision({ ...reviewDecision, approved: true })}
                />
                <span className="font-black text-emerald-400 uppercase">Approve</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  checked={!reviewDecision.approved}
                  onChange={() => setReviewDecision({ ...reviewDecision, approved: false })}
                />
                <span className="font-black text-rose-400 uppercase">Decline</span>
              </label>
            </div>

            {reviewDecision.approved ? (
              <div className="space-y-2 border-t border-slate-800/50 pt-2 text-[11px] space-y-2">
                <div className="space-y-1">
                  <label className="font-bold text-slate-400 block">Approved Capital (R):</label>
                  <input
                    type="number"
                    value={reviewDecision.approvedAmount}
                    onChange={e => setReviewDecision({ ...reviewDecision, approvedAmount: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 px-2.5 py-1.5 rounded-lg text-slate-200 font-mono"
                  />
                </div>
                <div className="flex gap-2">
                  <div className="space-y-1 w-1/2">
                    <label className="font-bold text-slate-400 block">Rate (%):</label>
                    <input
                      type="number"
                      step="0.1"
                      value={reviewDecision.approvedRate}
                      onChange={e => setReviewDecision({ ...reviewDecision, approvedRate: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-800 px-2 rounded-lg text-slate-200 font-mono"
                    />
                  </div>
                  <div className="space-y-1 w-1/2">
                    <label className="font-bold text-slate-400 block">Term (months):</label>
                    <input
                      type="number"
                      value={reviewDecision.approvedTerm}
                      onChange={e => setReviewDecision({ ...reviewDecision, approvedTerm: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-800 px-2 rounded-lg text-slate-200 font-mono"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-1 border-t border-slate-800/50 pt-2 text-[11px]">
                <label className="font-bold text-slate-400 block">Rejection Reason Directive:</label>
                <textarea
                  value={reviewDecision.rejectionReason}
                  onChange={e => setReviewDecision({ ...reviewDecision, rejectionReason: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 px-2.5 py-2 rounded-lg text-slate-200 font-sans text-xxs h-16 resize-none focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex flex-col justify-between">
          <div className="space-y-1.5 text-slate-400 leading-snug">
            <div className="flex items-center gap-1 font-bold text-slate-200">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>Automated Guidance</span>
            </div>
            <p className="text-[10px] font-sans">
              SMME scorecard recommendation:
              <strong className="text-slate-100 block mt-0.5">
                {isFundingReady(reviewApplication.businessSnapshot?.trustScore || 0)
                  ? '⭐️ Subsidized tier qualifying (7.5% simple APR recommended).'
                  : '⚠️ Standard risk bracket tier (12.0% annual recommended).'}
              </strong>
            </p>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 font-extrabold text-xs py-2 rounded-xl text-white transition-colors cursor-pointer text-center uppercase inline-block font-mono"
            >
              Dispatch Decision Now
            </button>
          </div>
        </div>

      </form>

      <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl space-y-3" id="application-review-external-research">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h5 className="font-bold text-slate-200 flex items-center gap-1.5 text-xs">
            <Search className="w-3.5 h-3.5 text-blue-400" />
            External Research
          </h5>
          <button
            type="button"
            onClick={handleRunResearch}
            disabled={researchStatus === 'loading'}
            className="px-2.5 py-1 bg-slate-950 border border-slate-800 hover:border-slate-700 disabled:opacity-50 text-slate-300 font-mono text-[9.5px] uppercase font-bold rounded-lg cursor-pointer transition-colors"
          >
            {researchStatus === 'loading' ? 'Searching…' : 'Search the web'}
          </button>
        </div>

        {researchStatus === 'idle' && (
          <p className="text-[10px] text-slate-500 font-sans">
            Looks up real public mentions of {reviewApplication.businessName} -- this is in-platform data only until you run a search.
          </p>
        )}

        {researchStatus === 'not_configured' && (
          <div className="flex items-start gap-2 text-[10px] text-amber-400 font-sans">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>External research isn't configured on this server yet (no Exa API key set) -- nothing to show.</span>
          </div>
        )}

        {researchStatus === 'error' && (
          <div className="flex items-start gap-2 text-[10px] text-rose-400 font-sans">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{researchError}</span>
          </div>
        )}

        {researchStatus === 'loaded' && researchResults && (
          researchResults.length === 0 ? (
            <p className="text-[10px] text-slate-500 font-sans">No public mentions found for this business.</p>
          ) : (
            <div className="space-y-2">
              {researchResults.map(result => (
                <a
                  key={result.url}
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-2.5 bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-lg transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold text-slate-200 truncate">{result.title}</span>
                    <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
                  </div>
                  {result.highlight && (
                    <p className="text-[9.5px] text-slate-400 font-sans mt-1 leading-snug line-clamp-2">{result.highlight}</p>
                  )}
                  <div className="flex items-center gap-2 mt-1 text-[8.5px] text-slate-600 font-mono">
                    <span className="truncate">{new URL(result.url).hostname}</span>
                    {result.publishedDate && <span>• {new Date(result.publishedDate).toLocaleDateString()}</span>}
                  </div>
                </a>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
