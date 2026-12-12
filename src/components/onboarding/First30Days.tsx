// src/components/onboarding/First30Days.tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Lock,
  ArrowRight,
  Award
} from 'lucide-react';

export interface DayTask {
  id: string;
  day: number;
  title: string;
  description: string;
  icon: string;
  category: 'identity' | 'compliance' | 'finance' | 'growth';
}

interface First30DaysProps {
  businessType: string;
  goal: string;
}

// Preview-only roadmap: no local state fakes task completion. Each step
// is actually performed in the real onboarding wizard (/onboarding) --
// this list only previews what's ahead and the day it's expected, it
// never marks anything as done on its own.
const ROADMAP_TASKS: DayTask[] = [
  {
    id: 'task-profile',
    day: 1,
    title: 'Complete Business DNA Profile',
    description: 'Detail your operational model, products category, and exact location coordinates.',
    icon: '🧬',
    category: 'identity'
  },
  {
    id: 'task-phone',
    day: 1,
    title: 'Verify Main Contact Number',
    description: 'Secure your SMME411 profile with multi-factor SMS OTP verification.',
    icon: '📱',
    category: 'identity'
  },
  {
    id: 'task-email',
    day: 2,
    title: 'Verify Business Email Address',
    description: 'Confirm communication endpoints for automated municipality & agency performance reports.',
    icon: '✉️',
    category: 'identity'
  },
  {
    id: 'task-logo',
    day: 3,
    title: 'Upload Shop Front / Brand Logo',
    description: 'Establish professional visual credentials on your public trade passport.',
    icon: '🖼️',
    category: 'growth'
  },
  {
    id: 'task-initial-score',
    day: 4,
    title: 'Calculate First Trust Score Check',
    description: 'Run our automated ledger compiler to assess your initial ranking baseline.',
    icon: '📊',
    category: 'compliance'
  },
  {
    id: 'task-bank',
    day: 5,
    title: 'Link Verified Bank Account',
    description: 'Securely authenticate your operating bank account for underwriting data verification.',
    icon: '🏦',
    category: 'finance'
  },
  {
    id: 'task-sars',
    day: 10,
    title: 'Connect SARS Compliance API',
    description: 'Fetch your South African Revenue Service tax compliance status automatically.',
    icon: '🧾',
    category: 'compliance'
  },
  {
    id: 'task-cipc',
    day: 12,
    title: 'Submit CIPC registration certificate',
    description: 'Enable company registrar validation to unlock Gold certificate rating level.',
    icon: '🏢',
    category: 'compliance'
  },
  {
    id: 'task-first-sale',
    day: 15,
    title: 'Log First Daily Sales ledger',
    description: 'Start recording daily cashier transactions to populate predictive stock analytics.',
    icon: '💵',
    category: 'finance'
  },
  {
    id: 'task-academy',
    day: 20,
    title: 'Finish "Basic Township Bookkeeping"',
    description: 'Complete our short, interactive mobile course inside SMME411 Academy.',
    icon: '🎓',
    category: 'growth'
  },
  {
    id: 'task-funder-ready',
    day: 30,
    title: 'Become Verified Funding Ready',
    description: 'Submit your completed ledger to sefa and local retail funders.',
    icon: '💰',
    category: 'finance'
  }
];

export function First30Days({ businessType, goal }: First30DaysProps) {
  const navigate = useNavigate();
  const tasks = ROADMAP_TASKS;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl max-w-4xl mx-auto" id="first-30-days-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-6">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-mono text-xxs font-black uppercase tracking-wider">
            <Calendar className="w-4 h-4" />
            <span>Preview Roadmap</span>
          </div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight mt-1">Your First 30 Days Journey</h1>
          <p className="text-slate-400 text-xs mt-1">
            These are the milestones that establish trust and funding eligibility for a {businessType || 'this'} business. This is a preview only — nothing here is tracked yet.
          </p>
        </div>

        <div className="bg-slate-950 px-4 py-3 rounded-2xl border border-slate-800 flex items-center gap-3 shrink-0">
          <div className="p-2 bg-indigo-500/15 rounded-lg text-indigo-400">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-mono text-slate-500 font-bold uppercase tracking-wider">Milestones</div>
            <span className="text-sm font-black text-slate-100">{tasks.length} steps over 30 days</span>
          </div>
        </div>
      </div>

      <div className="mb-8 bg-indigo-950/20 border border-indigo-500/20 p-4 rounded-2xl text-xs text-indigo-200 leading-relaxed">
        This roadmap is illustrative — it does not read or save your actual onboarding progress. To complete these
        steps for real (identity verification, bank linking, SARS/CIPC checks, your ledger), go to the real
        onboarding wizard.
      </div>

      {/* Task list */}
      <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
        {tasks.map((task) => (
          <div
            key={task.id}
            id={`task-item-${task.id}`}
            className="flex items-start sm:items-center gap-4 p-4 rounded-2xl border bg-slate-950/60 border-slate-800 text-slate-300"
          >
            <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-xl shadow-inner">
              {task.icon}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 shrink-0">
                  Day {task.day}
                </span>
                <h3 className="text-xs font-bold truncate text-slate-200">
                  {task.title}
                </h3>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed truncate-3-lines">
                {task.description}
              </p>
            </div>

            <div className="shrink-0 pt-1 sm:pt-0 text-slate-600">
              <Lock className="w-4 h-4" />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-800">
        <span className="text-xxs font-mono text-slate-500">* Milestones are generated according to your business classification; completing them happens in the real onboarding flow.</span>
        <button
          id="btn-first30days-go-to-onboarding"
          onClick={() => navigate('/onboarding')}
          className="shrink-0 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold uppercase font-mono tracking-wider text-[10px] rounded-xl transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          Start in Real Onboarding
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
