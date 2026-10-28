import React, { useState, useEffect, useCallback } from 'react';
import { TransparentTrustScore, ScoreComponent, NextActionInfo } from '../trust/TransparentTrustScore';
import { UnifiedVerificationStatus, VerificationCheck } from '../verification/UnifiedVerificationStatus';
import { SkeletonLoader } from '../ui/UnifiedLoadingStates';
import { EmptyState } from '../ui/UnifiedEmptyStates';
import { api } from '../../lib/api/APIClient';

interface HealthCardProps {
  title: string;
  value: string | number;
  icon: string;
  desc?: string;
  onClick?: () => void;
}

function HealthCard({ title, value, icon, desc, onClick }: HealthCardProps) {
  return (
    <div
      onClick={onClick}
      className="bg-slate-900/60 hover:bg-slate-900 border border-slate-800 p-4.5 rounded-2xl flex flex-col justify-between transition-all cursor-pointer hover:border-indigo-500/20 active:scale-98"
    >
      <div className="flex justify-between items-start">
        <span className="text-xxs font-mono font-bold text-slate-500 uppercase tracking-wider">{title}</span>
        <span className="text-lg select-none">{icon}</span>
      </div>
      <div className="mt-4">
        <h3 className="text-xl font-mono font-black text-slate-100">{value}</h3>
        {desc && <p className="text-[10px] text-slate-400 mt-1 font-sans">{desc}</p>}
      </div>
    </div>
  );
}

interface ActionItemProps {
  id: string;
  title: string;
  completed: boolean;
  onAction?: () => void;
}

function ActionItem({ title, completed, onAction }: ActionItemProps) {
  return (
    <div className="flex items-center justify-between p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl font-mono text-xxs">
      <div className="flex items-center gap-2.5">
        <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
          completed
            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
            : 'bg-slate-900 text-slate-500 border border-slate-800'
        }`}>
          {completed ? '✓' : '•'}
        </span>
        <span className={completed ? 'text-slate-400 line-through' : 'text-slate-200'}>
          {title}
        </span>
      </div>
      <div>
        {completed ? (
          <span className="text-[10px] text-emerald-400 font-bold">COMPLETED</span>
        ) : (
          <button
            onClick={onAction}
            className="text-[9.5px] font-bold text-indigo-400 hover:text-indigo-300 hover:underline cursor-pointer"
          >
            START
          </button>
        )}
      </div>
    </div>
  );
}

const COMPONENT_META: Record<string, { label: string; help: string }> = {
  identityVerification: { label: 'Identity Verification', help: 'Based on your real identity verification status' },
  businessVerification: { label: 'Business Registration (CIPC)', help: 'Based on your real CIPC registration status' },
  compliance: { label: 'Compliance (SARS/POPIA)', help: 'Based on your real tax and compliance checks' },
  bankingVerification: { label: 'Bank Verified', help: 'Based on whether you have a linked, verified bank account' },
  fundingReadiness: { label: 'Funding Readiness', help: 'Based on your funding readiness profile' },
  certification: { label: 'Certification Level', help: 'Based on your real certification level' },
  platformActivity: { label: 'Platform Activity', help: 'Based on your real activity on the platform' },
};

function mapComponentsToScoreComponents(components: Record<string, number> | undefined | null): ScoreComponent[] {
  if (!components) return [];
  return Object.entries(components)
    .filter(([key]) => COMPONENT_META[key])
    .map(([key, score]) => ({
      id: key,
      label: COMPONENT_META[key].label,
      score: Math.max(0, Math.min(100, Number(score) || 0)),
      max: 100,
      help: COMPONENT_META[key].help,
    }));
}

const LEVEL_NAMES: Record<number, string> = {
  0: 'Registered User',
  1: 'Identity Verified',
  2: 'Business Verified',
  3: 'Bank Verified',
  4: 'SARS Verified',
  5: 'Funding Ready',
  6: 'SMME411 Certified',
  7: 'Trusted Enterprise'
};

interface TrustCentreStatus {
  progress: {
    currentLevel: number;
    nextLevel: number;
    progressPercentage: number;
    completedSteps: Array<{ step: string; label: string; completed: boolean }>;
    pendingSteps: Array<{ step: string; label: string; action: string }>;
    verificationTimeline: Array<{ id: string; eventType: string; description: string; eventDate: string; level?: number }>;
  } | null;
  verificationStatus: Record<string, { verified: boolean; label: string; verifiedAt?: string }>;
  scoreSummary: { overall: number; level: string; components: Record<string, number> };
  benefits: Array<{ id: string; name: string; description: string; minTrustLevel?: number; min_trust_level?: number; badge?: string }>;
}

interface ValueDashboardProps {
  businessInfo: any;
  onNavigateToTab?: (tab: string) => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'error' | 'info') => void;
}

export function ValueDashboard({ businessInfo, onNavigateToTab, triggerNotification }: ValueDashboardProps) {
  const [activeSubView, setActiveSubView] = useState<'summary' | 'breakdown' | 'audit'>('summary');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<TrustCentreStatus | null>(null);

  const loadStatus = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await api.get<{ success: boolean; data: TrustCentreStatus }>('/trust-centre/status');
      setStatus(result.data);
      setLoadError(null);
    } catch (err) {
      setLoadError('Could not load your real trust & verification status right now.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  // The authoritative score shown everywhere else in the app
  // (businesses.trust_score) -- not the separate component-engine score,
  // to avoid showing two different "Trust Score" numbers for the same
  // business depending on which tab a user is on.
  const trustScore = typeof businessInfo?.trustScore === 'number' ? businessInfo.trustScore : 0;
  const isFundingReadyNow = trustScore >= 700;
  const fundingScore = businessInfo?.fundingScore ?? (isFundingReadyNow ? 'Ready' : 'Not yet');
  const complianceScore = businessInfo?.complianceScore ?? (
    businessInfo?.cipc_verified && businessInfo?.sars_active ? 'CIPC & SARS Active' : 'Not yet complete'
  );
  const verificationLevelName = status?.progress ? (LEVEL_NAMES[status.progress.currentLevel] || `Level ${status.progress.currentLevel}`) : 'Not yet scored';

  const trustComponents = mapComponentsToScoreComponents(status?.scoreSummary?.components);
  const firstPending = status?.progress?.pendingSteps?.[0];
  const nextAction: NextActionInfo = firstPending
    ? { needed: `${firstPending.label} not yet complete`, action: firstPending.action }
    : { needed: 'All tracked verification steps complete', action: 'Keep your filings and records up to date' };

  const nextActions = [
    ...(status?.progress?.completedSteps || []).map((s) => ({ id: s.step, title: s.label, completed: true })),
    ...(status?.progress?.pendingSteps || []).map((s) => ({ id: s.step, title: s.label, completed: false }))
  ];

  const currentLevel = status?.progress?.currentLevel ?? 0;
  const eligibleBenefits = (status?.benefits || []).map((b) => {
    const minLevel = typeof b.minTrustLevel === 'number' ? b.minTrustLevel : (b.min_trust_level ?? 0);
    const active = currentLevel >= minLevel;
    return {
      title: b.name,
      eligibility: active ? 'Active' : `Requires Level ${minLevel} (${LEVEL_NAMES[minLevel] || minLevel})`,
      badge: active ? 'Unlocked' : 'Locked'
    };
  });

  const verificationsList: Record<string, VerificationCheck> = Object.fromEntries(
    Object.entries(status?.verificationStatus || {}).map(([key, v]) => [
      key,
      { label: v.label, verified: v.verified, verifiedAt: v.verifiedAt, source: 'SMME411 Platform Record' }
    ])
  );

  const timeline = status?.progress?.verificationTimeline || [];

  const handleActionClick = (id: string, title: string) => {
    if (triggerNotification) {
      triggerNotification('Milestone Started 🚀', `Now configuring verification route for: "${title}".`, 'info');
    }
    if (onNavigateToTab) {
      if (id === 'bank') {
        onNavigateToTab('trust_centre');
      } else {
        onNavigateToTab('onboarding');
      }
    }
  };

  if (isLoading) {
    return <SkeletonLoader variant="list" />;
  }

  return (
    <div className="space-y-6 text-left" id="value-dashboard-container">
      {loadError && (
        <div className="bg-rose-950/40 border border-rose-700/40 rounded-xl p-3 text-[11px] text-rose-300">{loadError}</div>
      )}

      {/* Subview Nav Tab Bars */}
      <div className="flex border-b border-slate-800 pb-px gap-4.5">
        <button
          onClick={() => setActiveSubView('summary')}
          className={`pb-2.5 text-[11px] font-bold font-mono uppercase tracking-wider relative cursor-pointer transition-all ${
            activeSubView === 'summary' ? 'text-indigo-400 font-black' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          📊 Business Health Summary
          {activeSubView === 'summary' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />
          )}
        </button>

        <button
          onClick={() => setActiveSubView('breakdown')}
          className={`pb-2.5 text-[11px] font-bold font-mono uppercase tracking-wider relative cursor-pointer transition-all ${
            activeSubView === 'breakdown' ? 'text-indigo-400 font-black' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          ⚖️ Transparent Trust Breakdown
          {activeSubView === 'breakdown' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />
          )}
        </button>

        <button
          onClick={() => setActiveSubView('audit')}
          className={`pb-2.5 text-[11px] font-bold font-mono uppercase tracking-wider relative cursor-pointer transition-all ${
            activeSubView === 'audit' ? 'text-indigo-400 font-black' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          🔍 Verification Audit Log
          {activeSubView === 'audit' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />
          )}
        </button>
      </div>

      {activeSubView === 'summary' && (
        <div className="space-y-6 animate-fade-in">
          {/* Health Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <HealthCard
              title="Trust Score"
              value={`${trustScore} pts`}
              icon="🛡️"
              desc="Click to see breakdown"
              onClick={() => setActiveSubView('breakdown')}
            />
            <HealthCard
              title="Funding Readiness"
              value={fundingScore}
              icon="💰"
              desc="Based on your real trust score"
              onClick={() => onNavigateToTab && onNavigateToTab('credit_ready')}
            />
            <HealthCard
              title="State Compliance"
              value={complianceScore}
              icon="✅"
              desc="Your real CIPC/SARS status"
              onClick={() => onNavigateToTab && onNavigateToTab('sars_compliance')}
            />
            <HealthCard
              title="Verification Level"
              value={verificationLevelName}
              icon="📈"
              desc="Your real verification progress"
              onClick={() => setActiveSubView('audit')}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Next Action Milestones */}
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
              <div className="space-y-0.5">
                <h3 className="text-xs font-mono font-black uppercase text-indigo-400">
                  ⚡ Recommended Action Milestones
                </h3>
                <p className="text-xxs text-slate-500">
                  Your real completed and pending verification steps
                </p>
              </div>

              <div className="space-y-2.5">
                {nextActions.length > 0 ? nextActions.map((action) => (
                  <ActionItem
                    key={action.id}
                    id={action.id}
                    title={action.title}
                    completed={action.completed}
                    onAction={() => handleActionClick(action.id, action.title)}
                  />
                )) : (
                  <EmptyState type="trust" />
                )}
              </div>
            </div>

            {/* Eligible Benefits Checklist */}
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
              <div className="space-y-0.5">
                <h3 className="text-xs font-mono font-black uppercase text-indigo-400">
                  🎁 Eligible Benefits Checker
                </h3>
                <p className="text-xxs text-slate-500">
                  Benefits unlocked based on your real verification level
                </p>
              </div>

              <div className="space-y-2.5">
                {eligibleBenefits.length > 0 ? eligibleBenefits.map((b, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-slate-900/40 rounded-xl border border-slate-800/55 font-mono text-xxs">
                    <div className="space-y-0.5">
                      <span className="font-bold text-slate-200 block">{b.title}</span>
                      <span className="text-[10px] text-slate-500 block">{b.eligibility}</span>
                    </div>
                    <div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                        b.badge === 'Unlocked'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15'
                          : 'bg-slate-950 text-slate-600 border border-slate-900'
                      }`}>
                        {b.badge}
                      </span>
                    </div>
                  </div>
                )) : (
                  <EmptyState title="No Benefits Catalog Available" description="Trust-level benefits will appear here once a benefits catalog is configured." />
                )}
              </div>
            </div>
          </div>

          {/* Recent History Ledger activity */}
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
            <h3 className="text-xs font-mono font-black uppercase text-slate-300">
              📋 Verification Timeline (What's Changed)
            </h3>
            {timeline.length > 0 ? (
              <div className="divide-y divide-slate-900 font-mono text-[10px] text-slate-400 max-h-[140px] overflow-y-auto">
                {timeline.map((event) => (
                  <div key={event.id} className="py-2.5 flex justify-between gap-3">
                    <span>{event.description}</span>
                    <span className="text-slate-500 shrink-0">{new Date(event.eventDate).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No Verification Activity Yet" description="Real verification events will appear here as they happen." />
            )}
          </div>
        </div>
      )}

      {activeSubView === 'breakdown' && (
        <div className="animate-fade-in max-w-lg mx-auto">
          <TransparentTrustScore
            score={trustScore}
            components={trustComponents}
            nextAction={nextAction}
          />
        </div>
      )}

      {activeSubView === 'audit' && (
        <div className="animate-fade-in max-w-lg mx-auto">
          <UnifiedVerificationStatus
            verifications={verificationsList}
          />
        </div>
      )}

    </div>
  );
}
export default ValueDashboard;
