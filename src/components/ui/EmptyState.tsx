// src/components/ui/EmptyState.tsx
import React from 'react';
import { LucideIcon, ShieldCheck, FileCheck, Coins, ShoppingBag, Award, Users, HelpCircle } from 'lucide-react';
import { Button } from './Button';

export interface EmptyStateProps {
  type?: 'trust' | 'transactions' | 'certificates' | 'funding' | 'verification' | 'marketplace' | 'community' | string;
  icon?: LucideIcon | React.ReactNode | string;
  title?: string;
  description?: string;
  actionText?: string;
  actionLabel?: string;
  onAction?: (actionName?: string) => void;
  action?: { label: string; onClick: () => void };
  steps?: string[];
  children?: React.ReactNode;
  id?: string;
}

const PRESET_STATES: Record<string, { title: string; description: string; icon: React.ReactNode; steps?: string[]; defaultAction?: string }> = {
  trust: {
    icon: <ShieldCheck className="w-10 h-10 text-indigo-400 mx-auto" />,
    title: 'Build Your Trust Score',
    description: 'Complete core verification steps to build your real-time verified business profile:',
    steps: [
      'Verify mobile number & ID document',
      'Link business bank account',
      'Add business metadata & CIPC details',
      'Upload SARS compliance or co-op proof'
    ],
    defaultAction: 'Start Trust Verification'
  },
  transactions: {
    icon: <span className="text-4xl select-none">📋</span>,
    title: 'No Transactions Logged Yet',
    description: 'Your digital sales ledger history will appear here once you log your first trade.',
    steps: [
      'Log a sale directly in the POS or Spaza Store tab',
      'Process wholesale orders with local suppliers',
      'Record daily cash & card transactions'
    ],
    defaultAction: 'Log First Sale'
  },
  certificates: {
    icon: <Award className="w-10 h-10 text-amber-400 mx-auto" />,
    title: 'No Verified Certificates Issued',
    description: 'Complete verification milestones to earn downloadable compliance certificates.',
    steps: [
      'Verify CIPC company registration',
      'Validate SARS Tax Clearance PIN',
      'Complete trust score audit checks'
    ],
    defaultAction: 'Begin Compliance Audit'
  },
  funding: {
    icon: <Coins className="w-10 h-10 text-emerald-400 mx-auto" />,
    title: 'Ready for Revolving Funding',
    description: 'Complete these milestones to trigger automated match reviews with SMME funders:',
    steps: [
      'Reach a Trust Score of 700+ points',
      'Maintain continuous transaction logs for 14 days',
      'Maintain zero active tax or compliance alerts'
    ],
    defaultAction: 'Check Eligibility'
  },
  verification: {
    icon: <FileCheck className="w-10 h-10 text-cyan-400 mx-auto" />,
    title: 'Start Verification Journey',
    description: 'Verified credentials build credibility with suppliers, municipalities, and banks.',
    steps: [
      'Identity verification',
      'CIPC & SARS verification',
      'Bank account verification'
    ],
    defaultAction: 'Start Verification'
  },
  marketplace: {
    icon: <ShoppingBag className="w-10 h-10 text-purple-400 mx-auto" />,
    title: 'Marketplace Ready',
    description: 'List your products and services to connect with B2B buyers and township customers.',
    defaultAction: 'List First Item'
  },
  community: {
    icon: <Users className="w-10 h-10 text-pink-400 mx-auto" />,
    title: 'Join the SMME Community',
    description: 'Connect with verified entrepreneurs, co-ops, and local suppliers across South Africa.',
    defaultAction: 'Browse Directory'
  }
};

export function EmptyState({
  type,
  icon,
  title,
  description,
  actionText,
  actionLabel,
  onAction,
  action,
  steps,
  children,
  id
}: EmptyStateProps) {
  const preset = type ? PRESET_STATES[type] : undefined;

  const displayTitle = title || preset?.title || 'No Data Found';
  const displayDescription = description || preset?.description || 'There are no entries to display right now.';
  const displaySteps = steps || preset?.steps;
  const displayBtnText = actionText || actionLabel || action?.label || preset?.defaultAction;

  const handleBtnClick = () => {
    if (onAction) onAction(displayBtnText);
    else if (action?.onClick) action.onClick();
  };

  const renderIcon = () => {
    if (icon) {
      if (typeof icon === 'string') {
        return <div className="text-4xl mb-3 select-none">{icon}</div>;
      }
      if (typeof icon === 'function' || (typeof icon === 'object' && icon !== null && 'render' in (icon as any))) {
        const IconComp = icon as LucideIcon;
        return <IconComp className="w-12 h-12 text-slate-400 mx-auto mb-3" />;
      }
      return <div className="mb-3">{icon as React.ReactNode}</div>;
    }
    if (preset?.icon) {
      return <div className="mb-3">{preset.icon}</div>;
    }
    return <HelpCircle className="w-10 h-10 text-slate-500 mx-auto mb-3" />;
  };

  return (
    <div
      id={id || (type ? `empty-state-${type}` : undefined)}
      className="text-center py-10 px-6 bg-slate-900/80 border border-slate-800 rounded-3xl max-w-lg mx-auto my-4 font-sans shadow-xl animate-fade-in"
    >
      <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-2xl inline-block shadow-inner">
        {renderIcon()}
      </div>

      <div className="mt-4 space-y-1.5">
        <h3 className="text-base font-extrabold text-slate-100 tracking-tight">
          {displayTitle}
        </h3>
        <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
          {displayDescription}
        </p>
      </div>

      {displaySteps && displaySteps.length > 0 && (
        <ul className="text-left max-w-xs mx-auto mt-4 space-y-2 bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
          {displaySteps.map((step, i) => (
            <li key={i} className="text-xs font-mono text-slate-300 flex items-start gap-2.5 leading-normal">
              <span className="text-blue-400 shrink-0 select-none">✓</span>
              <span>{step}</span>
            </li>
          ))}
        </ul>
      )}

      {children}

      {displayBtnText && (onAction || action?.onClick) && (
        <div className="mt-6">
          <button
            onClick={handleBtnClick}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-extrabold rounded-xl transition text-xs uppercase tracking-wider shadow-lg shadow-blue-600/20 cursor-pointer min-h-[44px] touch-manipulation"
          >
            {displayBtnText}
          </button>
        </div>
      )}
    </div>
  );
}

export default EmptyState;


