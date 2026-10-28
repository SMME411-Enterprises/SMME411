// src/components/onboarding/First30Days.tsx
import React, { useState } from 'react';
import { 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Lock, 
  Play, 
  ChevronRight,
  TrendingUp,
  Award,
  Sparkles
} from 'lucide-react';

export interface DayTask {
  id: string;
  day: number;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'locked';
  icon: string;
  category: 'identity' | 'compliance' | 'finance' | 'growth';
}

interface First30DaysProps {
  businessType: string;
  goal: string;
  onCompleteTask?: (taskId: string) => void;
}

export function First30Days({ businessType, goal }: First30DaysProps) {
  const [tasks, setTasks] = useState<DayTask[]>([
    {
      id: 'task-profile',
      day: 1,
      title: 'Complete Business DNA Profile',
      description: 'Detail your operational model, products category, and exact location coordinates.',
      status: 'in_progress',
      icon: '🧬',
      category: 'identity'
    },
    {
      id: 'task-phone',
      day: 1,
      title: 'Verify Main Contact Number',
      description: 'Secure your SMME411 profile with multi-factor SMS OTP verification.',
      status: 'pending',
      icon: '📱',
      category: 'identity'
    },
    {
      id: 'task-email',
      day: 2,
      title: 'Verify Business Email Address',
      description: 'Confirm communication endpoints for automated municipality & agency performance reports.',
      status: 'pending',
      icon: '✉️',
      category: 'identity'
    },
    {
      id: 'task-logo',
      day: 3,
      title: 'Upload Shop Front / Brand Logo',
      description: 'Establish professional visual credentials on your public trade passport.',
      status: 'pending',
      icon: '🖼️',
      category: 'growth'
    },
    {
      id: 'task-initial-score',
      day: 4,
      title: 'Calculate First Trust Score Check',
      description: 'Run our automated ledger compiler to assess your initial ranking baseline.',
      status: 'pending',
      icon: '📊',
      category: 'compliance'
    },
    {
      id: 'task-bank',
      day: 5,
      title: 'Link Verified Bank Account',
      description: 'Securely authenticate your operating bank account for underwriting data verification.',
      status: 'pending',
      icon: '🏦',
      category: 'finance'
    },
    {
      id: 'task-sars',
      day: 10,
      title: 'Connect SARS Compliance API',
      description: 'Fetch your South African Revenue Service tax compliance status automatically.',
      status: 'locked',
      icon: '🧾',
      category: 'compliance'
    },
    {
      id: 'task-cipc',
      day: 12,
      title: 'Submit CIPC registration certificate',
      description: 'Enable company registrar validation to unlock Gold certificate rating level.',
      status: 'locked',
      icon: '🏢',
      category: 'compliance'
    },
    {
      id: 'task-first-sale',
      day: 15,
      title: 'Log First Daily Sales ledger',
      description: 'Start recording daily cashier transactions to populate predictive stock analytics.',
      status: 'locked',
      icon: '💵',
      category: 'finance'
    },
    {
      id: 'task-academy',
      day: 20,
      title: 'Finish "Basic Township Bookkeeping"',
      description: 'Complete our short, interactive mobile course inside SMME411 Academy.',
      status: 'locked',
      icon: '🎓',
      category: 'growth'
    },
    {
      id: 'task-funder-ready',
      day: 30,
      title: 'Become Verified Funding Ready',
      description: 'Submit your completed ledger to sefa and local retail funders.',
      status: 'locked',
      icon: '💰',
      category: 'finance'
    }
  ]);

  const handleStartTask = (taskId: string) => {
    setTasks(prev => prev.map(task => {
      if (task.id === taskId) {
        return { ...task, status: 'completed' };
      }
      // Unlock next task if completed
      if (taskId === 'task-profile' && task.id === 'task-phone') {
        return { ...task, status: 'in_progress' };
      }
      return task;
    }));

    // Trigger lock updates
    setTimeout(() => {
      setTasks(prev => {
        const completedCount = prev.filter(t => t.status === 'completed').length;
        return prev.map((t, idx) => {
          if (t.status === 'locked' && idx <= completedCount + 2) {
            return { ...t, status: 'pending' };
          }
          return t;
        });
      });
    }, 100);
  };

  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const progressPercent = Math.round((completedCount / tasks.length) * 100);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl max-w-4xl mx-auto" id="first-30-days-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-6">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-mono text-xxs font-black uppercase tracking-wider">
            <Calendar className="w-4 h-4 animate-pulse" />
            <span>Operational Roadmap</span>
          </div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight mt-1">Your First 30 Days Journey</h1>
          <p className="text-slate-400 text-xs mt-1">
            Complete these essential milestones to establish trust and qualify for business funding.
          </p>
        </div>

        <div className="bg-slate-950 px-4 py-3 rounded-2xl border border-slate-800 flex items-center gap-3 shrink-0">
          <div className="p-2 bg-emerald-500/15 rounded-lg text-emerald-400">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-mono text-slate-500 font-bold uppercase tracking-wider">Overall Progress</div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-slate-100">{completedCount}/{tasks.length}</span>
              <span className="text-xxs font-mono text-emerald-400 font-bold">({progressPercent}%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main progress bar */}
      <div className="mb-8 bg-slate-950 p-4.5 rounded-2xl border border-slate-800">
        <div className="flex justify-between items-center text-xxs font-mono font-bold text-slate-400 mb-2">
          <span>STARTUP PROFILE</span>
          <span className="text-indigo-400">FUNDING ELIGIBLE</span>
        </div>
        <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden border border-slate-800">
          <div 
            className="bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-500 h-full rounded-full transition-all duration-700 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Task list */}
      <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
        {tasks.map((task) => (
          <div 
            key={task.id}
            id={`task-item-${task.id}`}
            className={`
              flex items-start sm:items-center gap-4 p-4 rounded-2xl border transition-all duration-300
              ${task.status === 'completed' 
                ? 'bg-emerald-950/15 border-emerald-500/20 text-slate-300' 
                : task.status === 'in_progress'
                ? 'bg-indigo-950/20 border-indigo-500/30 text-slate-100 shadow-lg'
                : task.status === 'locked'
                ? 'bg-slate-950/20 border-slate-900/60 opacity-40 text-slate-500'
                : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
              }
            `}
          >
            <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-xl shadow-inner">
              {task.icon}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 shrink-0">
                  Day {task.day}
                </span>
                <h3 className={`text-xs font-bold truncate ${task.status === 'completed' ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                  {task.title}
                </h3>
                {task.status === 'completed' && (
                  <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-mono font-bold rounded uppercase">
                    Done
                  </span>
                )}
                {task.status === 'in_progress' && (
                  <span className="px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[9px] font-mono font-bold rounded uppercase animate-pulse">
                    Active
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed truncate-3-lines">
                {task.description}
              </p>
            </div>

            <div className="shrink-0 pt-1 sm:pt-0">
              {task.status === 'completed' && (
                <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              )}
              {task.status === 'in_progress' && (
                <button
                  id={`btn-complete-${task.id}`}
                  onClick={() => handleStartTask(task.id)}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold uppercase font-mono tracking-wider text-[10px] rounded-lg transition-all active:scale-95 flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-white" />
                  Complete
                </button>
              )}
              {task.status === 'pending' && (
                <button
                  id={`btn-start-${task.id}`}
                  onClick={() => handleStartTask(task.id)}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-extrabold uppercase font-mono tracking-wider text-[10px] rounded-lg transition-all active:scale-95 cursor-pointer"
                >
                  Start
                </button>
              )}
              {task.status === 'locked' && (
                <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-950 flex items-center justify-center text-slate-600">
                  <Lock className="w-4 h-4" />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between text-xxs font-mono text-slate-500 pt-4 border-t border-slate-800">
        <span>* Milestones are generated according to your business classification.</span>
        <span className="flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
          Personalized Coach active
        </span>
      </div>
    </div>
  );
}
