import React from 'react';
import { 
  Building2, 
  Coins, 
  ShoppingBag, 
  ShieldCheck, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  Store, 
  Users, 
  Zap,
  ArrowRight
} from 'lucide-react';
import { getTrustTier, type TrustTierId } from '@/lib/score/trustScale';

export interface QuickActionTask {
  id: string;
  label: string;
  subtext?: string;
  icon: React.ReactNode;
  tab: string;
  badge?: string;
  colorClass: string;
}

interface TrustScoreQuickActionsProps {
  trustScore?: number;
  onNavigateToTab?: (tab: string) => void;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
  layout?: 'inline' | 'stacked' | 'grid';
  className?: string;
}

export function TrustScoreQuickActions({
  trustScore = 685,
  onNavigateToTab,
  onTriggerNotification,
  layout = 'inline',
  className = ''
}: TrustScoreQuickActionsProps) {
  // Determine this component's 4 action-buckets from the canonical trust scale
  // (src/lib/score/trustScale.ts) instead of a separate hardcoded 500/650/750
  // cutoff set, so the task list a business sees always matches the tier
  // badge shown everywhere else at the same score.
  const BUCKET_BY_TIER: Record<TrustTierId, 'member' | 'verified' | 'trusted' | 'elite'> = {
    bronze: 'member',
    silver: 'verified',
    gold: 'trusted',
    platinum: 'elite',
    diamond: 'elite',
  };
  const tier = BUCKET_BY_TIER[getTrustTier(trustScore).id];

  // Define tasks dynamically based on Trust Level
  const actionsByTier: Record<string, { tierName: string; badge: string; tasks: QuickActionTask[] }> = {
    member: {
      tierName: 'Member (Level 1)',
      badge: '🛡️ Member Tasks',
      tasks: [
        {
          id: 'verify_cipc',
          label: 'Verify Identity & CIPC',
          subtext: 'Boost trust by +35 pts',
          icon: <Building2 className="w-3.5 h-3.5 text-indigo-400" />,
          tab: 'my_passport',
          badge: '+35 PTS',
          colorClass: 'bg-indigo-950/60 text-indigo-300 border-indigo-500/30 hover:bg-indigo-900/60'
        },
        {
          id: 'upload_sars',
          label: 'Upload SARS Tax Pin',
          subtext: 'Activate TCS Pin status',
          icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />,
          tab: 'compliance',
          badge: 'TAX PIN',
          colorClass: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30 hover:bg-emerald-900/60'
        },
        {
          id: 'academy_module',
          label: 'Complete Academy 101',
          subtext: 'Free bookkeeping course',
          icon: <FileText className="w-3.5 h-3.5 text-amber-400" />,
          tab: 'academy',
          badge: 'FREE',
          colorClass: 'bg-amber-950/60 text-amber-300 border-amber-500/30 hover:bg-amber-900/60'
        }
      ]
    },
    verified: {
      tierName: 'Verified (Level 2)',
      badge: '🟦 Verified Tasks',
      tasks: [
        {
          id: 'update_bank',
          label: 'Update Bank Details',
          subtext: 'Sync account turnover',
          icon: <Coins className="w-3.5 h-3.5 text-blue-400" />,
          tab: 'trust_centre',
          badge: 'BANK SYNC',
          colorClass: 'bg-blue-950/70 text-blue-300 border-blue-500/40 hover:bg-blue-900/70 shadow-lg shadow-blue-950/30'
        },
        {
          id: 'record_sale',
          label: 'Record POS Sale',
          subtext: 'Build 30-day transaction proof',
          icon: <ShoppingBag className="w-3.5 h-3.5 text-indigo-400" />,
          tab: 'ledger',
          badge: 'POS LEDGER',
          colorClass: 'bg-indigo-950/60 text-indigo-300 border-indigo-500/30 hover:bg-indigo-900/60'
        },
        {
          id: 'apply_permit',
          label: 'Apply for Trade Permit',
          subtext: 'Township municipal license',
          icon: <Building2 className="w-3.5 h-3.5 text-amber-400" />,
          tab: 'municipality',
          badge: 'GOV PERMIT',
          colorClass: 'bg-amber-950/60 text-amber-300 border-amber-500/30 hover:bg-amber-900/60'
        }
      ]
    },
    trusted: {
      tierName: 'Gold Trusted (Level 3)',
      badge: '🟨 Trusted Tasks',
      tasks: [
        {
          id: 'review_inventory',
          label: 'Review Inventory Logs',
          subtext: 'Verify active stock turnover',
          icon: <Store className="w-3.5 h-3.5 text-amber-400" />,
          tab: 'marketplace',
          badge: 'STOCK LOGS',
          colorClass: 'bg-amber-950/70 text-amber-300 border-amber-500/40 hover:bg-amber-900/70 shadow-lg shadow-amber-950/30'
        },
        {
          id: 'check_sefa',
          label: 'Check SEFA Match',
          subtext: 'Prequalify for capital grants',
          icon: <Coins className="w-3.5 h-3.5 text-emerald-400" />,
          tab: 'funding',
          badge: 'GRANT MATCH',
          colorClass: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30 hover:bg-emerald-900/60'
        },
        {
          id: 'book_zone_audit',
          label: 'Book Zone Inspection',
          subtext: 'Physical premises audit (+80 score)',
          icon: <Users className="w-3.5 h-3.5 text-violet-400" />,
          tab: 'partners',
          badge: 'FIELD AUDIT',
          colorClass: 'bg-violet-950/60 text-violet-300 border-violet-500/30 hover:bg-violet-900/60'
        }
      ]
    },
    elite: {
      tierName: 'Elite Funder Ready (Level 4)',
      badge: '🌟 Elite Tasks',
      tasks: [
        {
          id: 'apply_capital',
          label: 'Apply for SEFA & Nedbank Capital',
          subtext: 'Direct funding application unlocked',
          icon: <Zap className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />,
          tab: 'funding',
          badge: 'READY',
          colorClass: 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50 hover:bg-emerald-900/80 shadow-lg shadow-emerald-950/40'
        },
        {
          id: 'pitch_investors',
          label: 'Submit Pitch Deck',
          subtext: 'Private equity investor match',
          icon: <Sparkles className="w-3.5 h-3.5 text-indigo-400" />,
          tab: 'investor',
          badge: 'INVESTORS',
          colorClass: 'bg-indigo-950/60 text-indigo-300 border-indigo-500/30 hover:bg-indigo-900/60'
        },
        {
          id: 'bid_tenders',
          label: 'Bid on State Tenders',
          subtext: 'Gov procurement marketplace',
          icon: <Building2 className="w-3.5 h-3.5 text-amber-400" />,
          tab: 'municipality',
          badge: 'TENDERS',
          colorClass: 'bg-amber-950/60 text-amber-300 border-amber-500/30 hover:bg-amber-900/60'
        }
      ]
    }
  };

  const currentConfig = actionsByTier[tier];

  const handleTaskClick = (task: QuickActionTask) => {
    if (onNavigateToTab) {
      onNavigateToTab(task.tab);
    }
    if (onTriggerNotification) {
      onTriggerNotification(`Navigating to ${task.label}...`, 'info');
    }
  };

  return (
    <div className={`space-y-2 ${className}`} id="trust-score-quick-actions-group">
      {/* Group Header Label */}
      <div className="flex items-center justify-between text-[10px] font-mono">
        <span className="font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <Zap className="w-3 h-3 text-amber-400" />
          <span>Quick Actions ({currentConfig.tierName}):</span>
        </span>
        <span className="text-[9px] text-slate-500 uppercase">One-Tap Sub-tasks</span>
      </div>

      {/* Button Group */}
      <div className={`flex flex-wrap gap-2 ${layout === 'stacked' ? 'flex-col' : 'items-center'}`}>
        {currentConfig.tasks.map((task) => (
          <button
            key={task.id}
            type="button"
            onClick={() => handleTaskClick(task)}
            className={`px-3 py-2 rounded-xl border text-left transition-all duration-150 cursor-pointer flex items-center justify-between gap-2.5 group active:scale-95 ${task.colorClass}`}
            title={`Navigate to ${task.label}`}
          >
            <div className="flex items-center gap-2">
              <div className="p-1 rounded-lg bg-slate-950/50 border border-slate-800 shrink-0">
                {task.icon}
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] font-mono font-bold uppercase tracking-tight block leading-none">
                  {task.label}
                </span>
                {task.subtext && (
                  <span className="text-[9px] font-sans text-slate-400 block leading-tight">
                    {task.subtext}
                  </span>
                )}
              </div>
            </div>

            {task.badge && (
              <span className="text-[8px] font-mono font-black px-1.5 py-0.5 rounded bg-slate-950/80 border border-slate-800 text-slate-300 uppercase shrink-0">
                {task.badge}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export default TrustScoreQuickActions;
