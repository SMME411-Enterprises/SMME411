import React from 'react';
import { 
  ShieldCheck, 
  CheckCircle2, 
  Coins, 
  ShoppingBag, 
  Award, 
  Users, 
  ArrowRight, 
  HelpCircle,
  FileCheck
} from 'lucide-react';

export const EMPTY_STATES = {
  // Trust Score empty
  trust: {
    title: "Your Trust Score is building",
    description: "Complete these steps to get your first Trust Score:",
    steps: [
      { label: "Verify your identity", action: "Verify Now" },
      { label: "Verify your business", action: "Verify Now" },
      { label: "Link your bank account", action: "Link Bank" },
    ],
  },
  
  // Verification empty
  verification: {
    title: "Start your verification journey",
    description: "Verification helps businesses prove their credibility.",
    steps: [
      { label: "Identity verification", action: "Start" },
      { label: "Business verification", action: "Start" },
      { label: "Bank verification", action: "Start" },
      { label: "SARS verification", action: "Start" },
    ],
  },
  
  // Funding empty
  funding: {
    title: "You're not yet funding ready",
    description: "Complete verification steps to unlock funding:",
    steps: [
      { label: "Verify your identity", status: "pending" },
      { label: "Verify your business", status: "pending" },
      { label: "Verify your bank", status: "pending" },
      { label: "Reach Trust Score 700+", status: "pending" },
    ],
  },
  
  // Marketplace empty
  marketplace: {
    title: "Your marketplace is ready",
    description: "Start selling your products to other businesses.",
    action: "List First Product",
  },
  
  // Certificate empty
  certificates: {
    title: "No certificates yet",
    description: "Complete verification steps to earn your first certificate.",
    action: "Start Verification",
  },
  
  // Community empty
  community: {
    title: "Join the community",
    description: "Connect with other entrepreneurs, find mentors, and grow together.",
    actions: [
      { label: "Find a Mentor", action: "Search" },
      { label: "Join a Stokvel", action: "Browse" },
      { label: "Refer a Business", action: "Refer" },
    ],
  },
};

function getIcon(type: string) {
  switch (type) {
    case 'trust': return <ShieldCheck className="w-8 h-8 text-indigo-400" />;
    case 'verification': return <FileCheck className="w-8 h-8 text-emerald-400" />;
    case 'funding': return <Coins className="w-8 h-8 text-amber-400" />;
    case 'marketplace': return <ShoppingBag className="w-8 h-8 text-purple-400" />;
    case 'certificates': return <Award className="w-8 h-8 text-sky-400" />;
    case 'community': return <Users className="w-8 h-8 text-pink-400" />;
    default: return <HelpCircle className="w-8 h-8 text-slate-400" />;
  }
}

export interface UnifiedEmptyStateProps {
  type: keyof typeof EMPTY_STATES | string;
  onAction?: (actionName: string) => void;
}

export function UnifiedEmptyState({ type, onAction }: UnifiedEmptyStateProps) {
  const state = EMPTY_STATES[type as keyof typeof EMPTY_STATES];
  if (!state) return null;
  
  return (
    <div className="text-center py-12 px-6 bg-slate-900 border border-slate-800 rounded-3xl max-w-lg mx-auto font-sans shadow-xl">
      <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl inline-block mb-4">
        {getIcon(type)}
      </div>
      <h3 className="text-lg font-bold text-white mb-2">{state.title}</h3>
      <p className="text-sm text-slate-400 max-w-md mx-auto mb-6">{state.description}</p>
      
      {'steps' in state && state.steps && (
        <ul className="text-left max-w-sm mx-auto space-y-2 mb-6">
          {state.steps.map((step: any, i: number) => (
            <li key={i} className="flex items-center justify-between p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono">
              <span className="text-slate-300 font-semibold">{step.label}</span>
              {step.action ? (
                <button
                  type="button"
                  onClick={() => onAction?.(step.action)}
                  className="px-2.5 py-1 text-indigo-400 hover:text-indigo-300 font-bold bg-indigo-950/60 border border-indigo-800/60 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>{step.action}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              ) : step.status && (
                <span className={`text-xs ${step.status === 'done' ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {step.status === 'done' ? '✅ Complete' : '⏳ Pending'}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      
      {'action' in state && state.action && (
        <button
          type="button"
          onClick={() => onAction?.(state.action)}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-indigo-600/20 cursor-pointer"
        >
          {state.action}
        </button>
      )}
      
      {'actions' in state && state.actions && (
        <div className="flex flex-wrap justify-center gap-2">
          {state.actions.map((act: any, i: number) => (
            <button
              key={i}
              type="button"
              onClick={() => onAction?.(act.action)}
              className="px-4 py-2 border border-slate-800 bg-slate-950 hover:bg-slate-800 text-slate-300 rounded-xl transition-all text-xs font-mono font-bold cursor-pointer"
            >
              {act.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
