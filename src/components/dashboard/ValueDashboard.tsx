import React, { useState } from 'react';
import { useMobileView, TouchButton } from '../ui/MobileOptimized';
import { TransparentTrustScore, ScoreComponent, NextActionInfo } from '../trust/TransparentTrustScore';
import { UnifiedVerificationStatus, VerificationCheck } from '../verification/UnifiedVerificationStatus';
import { SkeletonLoader } from '../ui/UnifiedLoadingStates';
import { EmptyState } from '../ui/UnifiedEmptyStates';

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
        <h3 className="text-xl font-mono font-black text-white">{value}</h3>
        {desc && <p className="text-[10px] text-slate-400 mt-1 font-sans">{desc}</p>}
      </div>
    </div>
  );
}

interface ActionItemProps {
  id: string;
  title: string;
  points: number;
  completed: boolean;
  onAction?: () => void;
}

function ActionItem({ title, points, completed, onAction }: ActionItemProps) {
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
            +{points} PTS • START
          </button>
        )}
      </div>
    </div>
  );
}

interface ValueDashboardProps {
  businessInfo: any;
  onNavigateToTab?: (tab: string) => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'error' | 'info') => void;
}

export function ValueDashboard({ businessInfo, onNavigateToTab, triggerNotification }: ValueDashboardProps) {
  const isMobile = useMobileView();
  const [loading, setLoading] = useState(false);
  const [activeSubView, setActiveSubView] = useState<'summary' | 'breakdown' | 'audit'>('summary');

  // Hardcoded real-time trust state for demo fidelity
  const trustScore = businessInfo?.trustScore ?? 685;
  const fundingScore = businessInfo?.fundingScore ?? "74%";
  const complianceScore = businessInfo?.complianceScore ?? "SARS Active";
  const growthScore = "Silver Rank";

  const trustComponents: ScoreComponent[] = [
    { id: 'cipc', label: 'CIPC Active Registry & Filing Check', score: 250, max: 250, help: 'Automatic public ledger matching' },
    { id: 'bank', label: 'Verifiable Bank Inflows (FNB / Absa)', score: 180, max: 250, help: 'Consistent daily retail transaction deposit' },
    { id: 'sars', label: 'SARS Tax Compliance Check', score: 125, max: 200, help: 'Fully compliant status check on state databases' },
    { id: 'reputation', label: 'Customer Reputation Logs & Feedback', score: 130, max: 300, help: 'Double ledger rating from local clients' }
  ];

  const nextAction: NextActionInfo = {
    needed: 'Incomplete Bank Stream Integration',
    action: 'Connect retail transaction ledger',
    points: 70
  };

  const verificationsList: Record<string, VerificationCheck> = {
    identity: { label: 'South African ID & Voice Validation', verified: true, verifiedAt: '2026-07-15T00:00:00.000Z', source: 'Department of Home Affairs' },
    cipc: { label: 'CIPC Register Active Filing Check', verified: true, verifiedAt: '2026-07-15T00:00:00.000Z', source: 'CIPC Registrar Ledger' },
    sars: { label: 'SARS VAT and Tax Pin Verification', verified: true, verifiedAt: '2026-07-16T00:00:00.000Z', source: 'SARS eFiling Database' },
    banking: { label: 'Linked Retail Drawer Transaction Stream', verified: false, source: 'Regional Private Banking Interface' },
  };

  const nextActions = [
    { id: 'act1', title: 'Upload CIPC Certificate copy', points: 40, completed: true },
    { id: 'act2', title: 'Complete 15-Minute voice onboard', points: 80, completed: true },
    { id: 'act3', title: 'Link retail transactions bank feed', points: 70, completed: false },
    { id: 'act4', title: 'Add customer feedback ledger points', points: 50, completed: false }
  ];

  const eligibleBenefits = [
    { title: "SMME Credit Line Access", eligibility: "Requires 700+ Score", active: false, badge: "Locked" },
    { title: "Double-Ledger Public Passport", eligibility: "Active (Gold Standard)", active: true, badge: "Verified" },
    { title: "SEDA Retail Grant Matcher", eligibility: "Eligible - Pending SARS Pin", active: true, badge: "Ready" }
  ];

  const handleActionClick = (id: string, title: string) => {
    if (triggerNotification) {
      triggerNotification("Milestone Started 🚀", `Now configuring verification route for: "${title}".`, "info");
    }
    if (onNavigateToTab) {
      if (id === 'act3') {
        onNavigateToTab('trust_centre');
      } else {
        onNavigateToTab('onboarding');
      }
    }
  };

  return (
    <div className="space-y-6 text-left" id="value-dashboard-container">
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
              desc="Click to see breakdown level" 
              onClick={() => setActiveSubView('breakdown')}
            />
            <HealthCard 
              title="Funding Readiness" 
              value={fundingScore} 
              icon="💰" 
              desc="SMME funding matching rate"
              onClick={() => onNavigateToTab && onNavigateToTab('credit_ready')}
            />
            <HealthCard 
              title="State Compliance" 
              value={complianceScore} 
              icon="✅" 
              desc="Active SARS database checks"
              onClick={() => onNavigateToTab && onNavigateToTab('sars_compliance')}
            />
            <HealthCard 
              title="Network Rank" 
              value={growthScore} 
              icon="📈" 
              desc="Double ledger co-op level"
              onClick={() => onNavigateToTab && onNavigateToTab('distribution')}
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
                  Targeted tasks to raise compliance matching scores and trigger fast approvals
                </p>
              </div>

              <div className="space-y-2.5">
                {nextActions.map((action) => (
                  <ActionItem 
                    key={action.id} 
                    id={action.id}
                    title={action.title} 
                    points={action.points} 
                    completed={action.completed}
                    onAction={() => handleActionClick(action.id, action.title)}
                  />
                ))}
              </div>
            </div>

            {/* Eligible Benefits Checklist */}
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
              <div className="space-y-0.5">
                <h3 className="text-xs font-mono font-black uppercase text-indigo-400">
                  🎁 Eligible Benefits Checker
                </h3>
                <p className="text-xxs text-slate-500">
                  Unlock free double-ledger value benefits based on verified status progress
                </p>
              </div>

              <div className="space-y-2.5">
                {eligibleBenefits.map((b, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-slate-900/40 rounded-xl border border-slate-800/55 font-mono text-xxs">
                    <div className="space-y-0.5">
                      <span className="font-bold text-slate-200 block">{b.title}</span>
                      <span className="text-[10px] text-slate-500 block">{b.eligibility}</span>
                    </div>
                    <div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                        b.badge === 'Verified' 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15' 
                          : b.badge === 'Ready'
                          ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/15'
                          : 'bg-slate-950 text-slate-600 border border-slate-900'
                      }`}>
                        {b.badge}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent History Ledger activity */}
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
            <h3 className="text-xs font-mono font-black uppercase text-slate-300">
              📋 Verified Ledger Updates (What's Changed)
            </h3>
            <div className="divide-y divide-slate-900 font-mono text-[10px] text-slate-400 max-h-[140px] overflow-y-auto">
              <div className="py-2.5 flex justify-between">
                <span>🟢 Webhook dispatcher connected and active</span>
                <span className="text-slate-500">Just now</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span>✓ SEDA compliant voice validation completed successfully</span>
                <span className="text-slate-500">2 days ago</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span>✓ Verified CIPC filing data loaded and dual matched</span>
                <span className="text-slate-500">4 days ago</span>
              </div>
            </div>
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
