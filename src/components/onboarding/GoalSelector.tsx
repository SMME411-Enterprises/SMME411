// src/components/onboarding/GoalSelector.tsx
import React from 'react';
import { 
  FileCheck, 
  Coins, 
  Truck, 
  LayoutDashboard, 
  FolderOpen, 
  Globe,
  Sparkles,
  ArrowLeft
} from 'lucide-react';

export interface Goal {
  id: string;
  label: string;
  icon: string;
  lucideIcon: any;
  description: string;
}

export const GOALS: Goal[] = [
  { id: 'register', label: 'Register my business', icon: '📋', lucideIcon: FileCheck, description: 'Establish CIPC entity, get tax certificate, and BEE verification.' },
  { id: 'funding', label: 'Get funding', icon: '💰', lucideIcon: Coins, description: 'Enhance your Trust Score and align with sefa, NYDA, or retail lenders.' },
  { id: 'suppliers', label: 'Find suppliers', icon: '📦', lucideIcon: Truck, description: 'Connect with local co-ops, regional bulk distributors, and logistics.' },
  { id: 'manage', label: 'Manage my business', icon: '📊', lucideIcon: LayoutDashboard, description: 'Access staff dashboards, operations analytics, and growth triggers.' },
  { id: 'records', label: 'Keep records', icon: '📁', lucideIcon: FolderOpen, description: 'Log transactions, handle inventory, and compile compliant invoices.' },
  { id: 'online', label: 'Sell online', icon: '🌐', lucideIcon: Globe, description: 'Set up your SMME public profile page, products catalog, and orders.' },
];

interface GoalSelectorProps {
  businessType: string;
  onSelect: (goalId: string) => void;
  onBack?: () => void;
}

export function GoalSelector({ businessType, onSelect, onBack }: GoalSelectorProps) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl max-w-4xl mx-auto" id="goal-selector-container">
      <div className="flex items-center justify-between mb-6">
        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to business type
          </button>
        )}
        <span className="text-xxs font-mono bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2 py-1 rounded-md uppercase font-bold">
          Step 2 of 3
        </span>
      </div>

      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center p-3 bg-violet-500/10 rounded-2xl text-violet-400 border border-violet-500/20 mb-4">
          <Sparkles className="w-6 h-6 animate-pulse" />
        </div>
        <h2 className="text-2xl font-black text-slate-100 tracking-tight sm:text-3xl">What is your primary goal right now?</h2>
        <p className="text-slate-400 mt-2 text-sm max-w-lg mx-auto">
          Tell us what you want to achieve first, and we'll configure custom quick-actions to fast-track your success.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {GOALS.map((goal) => {
          const IconComponent = goal.lucideIcon;
          return (
            <button
              key={goal.id}
              id={`btn-goal-${goal.id}`}
              onClick={() => onSelect(goal.id)}
              className="group text-left p-5 bg-slate-950/60 border border-slate-800 hover:border-violet-500/50 hover:bg-violet-950/20 rounded-2xl transition-all duration-300 flex gap-4 cursor-pointer focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 focus:ring-offset-slate-900"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-900 group-hover:bg-violet-600/10 flex items-center justify-center text-slate-400 group-hover:text-violet-400 transition-colors duration-300 shrink-0">
                <IconComponent className="w-6 h-6" />
              </div>
              
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{goal.icon}</span>
                  <h4 className="text-sm font-bold text-slate-200 group-hover:text-slate-100 transition-colors duration-300">
                    {goal.label}
                  </h4>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed group-hover:text-slate-300 transition-colors duration-300">
                  {goal.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
