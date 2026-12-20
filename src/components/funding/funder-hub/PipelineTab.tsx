// src/components/funding/funder-hub/PipelineTab.tsx
//
// Extracted from FunderHub.tsx -- see OnboardingWizard.tsx for context
// on this split. Composes DisbursementConfirmationPanel and
// ApplicationReviewPanel; all real store calls stay in the parent.
import React from 'react';
import { HelpCircle, ArrowRight } from 'lucide-react';
import FundingPipeline from '../../dashboard/FundingPipeline';
import { FunderApplication } from '../../../lib/funders/FunderTypes';
import { TRUST_SCORE_BASELINE, formatTrustScore, isFundingReady } from '../../../lib/score/trustScale';
import { DisbursementConfirmationPanel } from './DisbursementConfirmationPanel';
import { ApplicationReviewPanel, ReviewDecision } from './ApplicationReviewPanel';

function isSpazaApplication(app: FunderApplication): boolean {
  const nameLower = app.businessName.toLowerCase();
  return nameLower.includes('spaza') || nameLower.includes('tuckshop') || nameLower.includes('trader') || nameLower.includes('stall') || app.businessSnapshot?.registrationStatus !== 'registered';
}

interface PipelineTabProps {
  applications: FunderApplication[];
  filteredPendingApps: FunderApplication[];
  channelFilter: 'all' | 'spaza' | 'smme';
  setChannelFilter: (filter: 'all' | 'spaza' | 'smme') => void;
  isProductionEnv: boolean;
  disbursementBusy: boolean;
  onGenerateBatch: (app: FunderApplication) => void;
  onOpenReview: (app: FunderApplication) => void;

  disbursingApp: FunderApplication | null;
  bankReferenceInput: string;
  setBankReferenceInput: (value: string) => void;
  onCancelDisbursement: () => void;
  onConfirmDisbursement: () => void;

  reviewApplication: FunderApplication | null;
  reviewDecision: ReviewDecision;
  setReviewDecision: React.Dispatch<React.SetStateAction<ReviewDecision>>;
  currentTrustScoreForReview: number | null | undefined;
  onCloseReview: () => void;
  onSubmitReview: (e: React.FormEvent) => void;
  onToggleAcademyCompletion: () => void;
}

export function PipelineTab({
  applications,
  filteredPendingApps,
  channelFilter,
  setChannelFilter,
  isProductionEnv,
  disbursementBusy,
  onGenerateBatch,
  onOpenReview,
  disbursingApp,
  bankReferenceInput,
  setBankReferenceInput,
  onCancelDisbursement,
  onConfirmDisbursement,
  reviewApplication,
  reviewDecision,
  setReviewDecision,
  currentTrustScoreForReview,
  onCloseReview,
  onSubmitReview,
  onToggleAcademyCompletion
}: PipelineTabProps) {
  const pendingAll = applications.filter(a => a.status === 'pending');
  const pendingSpaza = pendingAll.filter(isSpazaApplication);
  const pendingSmme = pendingAll.filter(a => !isSpazaApplication(a));

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Specialized Lending Pipelines Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          onClick={() => setChannelFilter('all')}
          className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
            channelFilter === 'all'
              ? 'bg-slate-900 border-slate-700 shadow-lg ring-1 ring-blue-500/20'
              : 'bg-slate-950 hover:bg-slate-900/50 border-slate-800'
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">All Pipelines</span>
            <span className="font-mono text-xs font-black text-slate-100">
              {pendingAll.length}
            </span>
          </div>
          <h4 className="font-extrabold text-slate-100 text-xs mt-1.5 font-sans">Ecosystem Queue</h4>
          <p className="text-[10px] text-slate-500 mt-1 leading-snug">Unified micro-lending and bank-tier expansion applications review matrix.</p>
        </button>

        <button
          onClick={() => setChannelFilter('spaza')}
          className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
            channelFilter === 'spaza'
              ? 'bg-amber-950/25 border-amber-500/50 shadow-lg ring-1 ring-amber-500/20'
              : 'bg-slate-950 hover:bg-slate-900/50 border-slate-800'
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400">🏪 Spaza Restocking</span>
            <span className="font-mono text-xs font-black text-amber-400">
              {pendingSpaza.length}
            </span>
          </div>
          <h4 className="font-extrabold text-slate-100 text-xs mt-1.5 font-sans">Township Spaza Channel</h4>
          <p className="text-[10px] text-slate-400 mt-1 leading-snug">Tailored R2k - R15k micro-capital underwritten on alternative POS restock scorecards with 4.5% APR.</p>
        </button>

        <button
          onClick={() => setChannelFilter('smme')}
          className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
            channelFilter === 'smme'
              ? 'bg-blue-950/25 border-blue-500/50 shadow-lg ring-1 ring-blue-500/20'
              : 'bg-slate-950 hover:bg-slate-900/50 border-slate-800'
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase font-bold tracking-wider text-blue-400">🏢 Formal Growth</span>
            <span className="font-mono text-xs font-black text-blue-400">
              {pendingSmme.length}
            </span>
          </div>
          <h4 className="font-extrabold text-slate-100 text-xs mt-1.5 font-sans">SMME Expansion Scheme</h4>
          <p className="text-[10px] text-slate-400 mt-1 leading-snug">Pre-qualified CIPC formal businesses claiming R50k - R500k capital under commercial DFI regulations.</p>
        </button>
      </div>

      <div className="mb-6">
        <FundingPipeline />
      </div>

      {filteredPendingApps.length === 0 ? (

        <div className="text-center py-10 space-y-3 bg-slate-950 rounded-2xl border border-slate-800">
          <HelpCircle className="w-8 h-8 text-slate-600 mx-auto" />
          <div>
            <h4 className="text-slate-300 font-bold text-xs uppercase tracking-wide">No pending applications found in region</h4>
            <p className="text-xxs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
              {isProductionEnv
                ? 'Your criteria parameters match no outstanding SMME capital pipelines. Try widening your filters.'
                : 'Your criteria parameters match no outstanding SMME capital pipelines. Use the "Seed Demo Pipeline" button on the top right to instantiate sample applications for testing.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xxs font-sans">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500 text-[10px] font-black uppercase tracking-wider pb-3">
                <th className="py-3 px-4">Business & sector</th>
                <th className="py-3 px-4">trust Score</th>
                <th className="py-3 px-4 font-mono">Monthly Rev</th>
                <th className="py-3 px-4 font-mono">Capital Request</th>
                <th className="py-3 px-4">Operational Age</th>
                <th className="py-3 px-4">SMME Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filteredPendingApps.map((app) => {
                const isSpaza = isSpazaApplication(app);
                const coursesFinished = app.businessSnapshot?.coursesFinished || 0;
                return (
                  <tr key={app.id} className="hover:bg-slate-950/40 text-slate-300 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-100 text-xs flex items-center gap-1.5 flex-wrap">
                        <span>{app.businessName}</span>
                        {isSpaza ? (
                          <span className="px-1.5 py-0.5 rounded-full text-[8px] font-extrabold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-sans uppercase">🏪 Spaza</span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded-full text-[8px] font-extrabold bg-blue-500/10 text-blue-400 border border-blue-500/20 font-sans uppercase">🏢 Formal SMME</span>
                        )}
                        {!isSpaza && (
                          coursesFinished >= 2 ? (
                            <span className="px-1.5 py-0.5 rounded-full text-[8px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 font-sans uppercase">📚 Academy Completed ({coursesFinished}/2)</span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded-full text-[8px] font-extrabold bg-rose-500/15 text-rose-400 border border-rose-500/35 font-sans uppercase">📚 Academy Incomplete ({coursesFinished}/2)</span>
                          )
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5 font-mono">{app.businessSnapshot?.registrationStatus === 'registered' ? 'CIPC Ply Ltd' : 'Sole Proprietorship'}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${
                          isFundingReady(app.businessSnapshot?.trustScore || TRUST_SCORE_BASELINE) ? 'bg-emerald-400' : (app.businessSnapshot?.trustScore || TRUST_SCORE_BASELINE) >= 500 ? 'bg-indigo-400' : 'bg-amber-500'
                        }`}></span>
                        <span className="font-mono text-slate-100 font-extrabold">{formatTrustScore(app.businessSnapshot?.trustScore || TRUST_SCORE_BASELINE)}</span>
                      </div>
                      {/* This is a snapshot frozen at submission time (ApplicationSnapshot.ts), not the business's current score -- it can drift from what the trader's own dashboard shows the longer this application sits in the queue. */}
                      <div className="text-[9px] text-slate-600 mt-0.5">as of {new Date(app.createdAt).toLocaleDateString()}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-200">
                      R {(app.businessSnapshot?.monthlyRevenue || 15000).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-black text-emerald-400">
                      R {app.amount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      {app.businessSnapshot?.businessAge || 2} Years
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded text-[10px]">
                        {app.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {app.status === 'approved' ? (
                        <button
                          onClick={() => onGenerateBatch(app)}
                          disabled={disbursementBusy}
                          className="bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-[10px] font-black px-3 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1 uppercase disabled:opacity-50"
                        >
                          Generate Disbursement Batch
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <button
                          onClick={() => onOpenReview(app)}
                          className="bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-[10px] font-black px-3 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1 uppercase"
                        >
                          Process Underwrite
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* REAL DISBURSEMENT CONFIRMATION PANEL -- appears after a
          batch file has been generated and downloaded; nothing
          is credited until a real bank reference is entered
          here. */}
      {disbursingApp && (
        <DisbursementConfirmationPanel
          disbursingApp={disbursingApp}
          bankReferenceInput={bankReferenceInput}
          setBankReferenceInput={setBankReferenceInput}
          disbursementBusy={disbursementBusy}
          onCancel={onCancelDisbursement}
          onConfirm={onConfirmDisbursement}
        />
      )}

      {/* ACTIVE DETAILED UNDERWRITING APPLICATION CONSOLE */}
      {reviewApplication && (
        <ApplicationReviewPanel
          reviewApplication={reviewApplication}
          reviewDecision={reviewDecision}
          setReviewDecision={setReviewDecision}
          currentTrustScore={currentTrustScoreForReview}
          isProductionEnv={isProductionEnv}
          onClose={onCloseReview}
          onSubmit={onSubmitReview}
          onToggleAcademyCompletion={onToggleAcademyCompletion}
        />
      )}

    </div>
  );
}
