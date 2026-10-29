// src/components/levels/BusinessLevels.tsx
import React, { useState } from 'react';
import { 
  Award, 
  CheckCircle2, 
  Lock, 
  TrendingUp, 
  ChevronRight, 
  Building2,
  Sparkles,
  ShieldAlert
} from 'lucide-react';
import { motion } from 'motion/react';

export interface BusinessLevel {
  level: number;
  name: string;
  icon: string;
  description: string;
  requirements: string[];
  benefits: string[];
}

export const BUSINESS_LEVELS: BusinessLevel[] = [
  {
    level: 1,
    name: 'Startup',
    icon: '🟢',
    description: "You've taken the first step. Basic operational setup.",
    requirements: ['Account created', 'Profile complete'],
    benefits: ['Business profile', 'Basic dashboard']
  },
  {
    level: 2,
    name: 'Verified',
    icon: '🟦',
    description: 'Your contact credentials and basic identity are confirmed.',
    requirements: ['Phone verified', 'Email verified', 'Identity verified'],
    benefits: ['Verification badge', 'Initial Trust Score calculation']
  },
  {
    level: 3,
    name: 'Compliant',
    icon: '🟪',
    description: 'You meet regional regulatory and compliance requirements.',
    requirements: ['CIPC verified', 'SARS active status'],
    benefits: ['Compliance badge', 'Trade passport active']
  },
  {
    level: 4,
    name: 'Fundable',
    icon: '🟨',
    description: 'You qualify for micro-finance or agency lending.',
    requirements: ['Trust Score > 700', 'Bank account verified', 'Business age > 12 months'],
    benefits: ['Direct funding access', 'National Funder matching']
  },
  {
    level: 5,
    name: 'Growth Ready',
    icon: '🟩',
    description: "You're scaling transactions and expanding payroll.",
    requirements: ['Revenue > R10,000/month', '5+ employees'],
    benefits: ['B2B Marketplace listing', 'Supplier bidding network']
  },
  {
    level: 6,
    name: 'Investment Ready',
    icon: '🌟',
    description: "Your accounting is fully audited. Premium credentials.",
    requirements: ['Trust Score > 850', 'Gold trading certificate'],
    benefits: ['Corporate investor matchmaking', 'Premium trade profile badge']
  },
  {
    level: 7,
    name: 'Enterprise Ready',
    icon: '🏆',
    description: "High volume co-operative. Supplier for state contracts.",
    requirements: ['Trust Score > 900', 'Platinum compliance rating', '10+ employees'],
    benefits: ['Corporate supply-chain access', 'Priority municipal contracts']
  }
];

interface BusinessLevelDisplayProps {
  currentLevel?: number;
}

export function BusinessLevelDisplay({ currentLevel = 3 }: BusinessLevelDisplayProps) {
  const [activeTab, setActiveTab] = useState<number>(currentLevel);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl max-w-4xl mx-auto" id="business-levels-container">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6 mb-6">
        <div>
          <div className="flex items-center gap-1.5 text-indigo-400 font-mono text-xxs font-black uppercase tracking-wider">
            <Award className="w-4 h-4 text-indigo-400" />
            <span>Developmental Stages</span>
          </div>
          <h2 className="text-2xl font-black text-slate-100 tracking-tight sm:text-3xl mt-1">National Trade Levels</h2>
          <p className="text-slate-400 text-xs mt-1">
            Track your business advancement. Unlocking levels raises your reputation score and unlocks corporate procurement options.
          </p>
        </div>

        <div className="bg-slate-950 px-4 py-3 rounded-2xl border border-slate-800 flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-xl">
            🏆
          </div>
          <div>
            <div className="text-[9px] font-mono text-slate-500 font-bold uppercase tracking-wider">Your Current Stage</div>
            <div className="text-xs font-black text-slate-100">Level {currentLevel}: {BUSINESS_LEVELS[currentLevel - 1]?.name}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Level Navigation buttons */}
        <div className="lg:col-span-5 space-y-2">
          <h3 className="text-xxs font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Development Journey</h3>
          <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
            {BUSINESS_LEVELS.map((lvl) => {
              const isCompleted = lvl.level < currentLevel;
              const isCurrent = lvl.level === currentLevel;
              const isActive = lvl.level === activeTab;
              const isLocked = lvl.level > currentLevel;

              return (
                <button
                  key={lvl.level}
                  id={`btn-lvl-tab-${lvl.level}`}
                  onClick={() => setActiveTab(lvl.level)}
                  className={`
                    w-full text-left p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer focus:outline-none
                    ${isActive 
                      ? 'bg-indigo-950/20 border-indigo-500/40 text-slate-100 shadow-md'
                      : 'bg-slate-950/40 border-slate-900 hover:border-slate-800 text-slate-400 hover:text-slate-200'
                    }
                  `}
                >
                  <div className={`
                    w-8 h-8 rounded-lg flex items-center justify-center text-lg shrink-0
                    ${isCompleted ? 'bg-emerald-500/15 border border-emerald-500/20' : ''}
                    ${isCurrent ? 'bg-indigo-500/15 border border-indigo-500/20 animate-pulse' : ''}
                    ${isLocked && !isActive ? 'bg-slate-900 border border-slate-950 opacity-60' : ''}
                  `}>
                    {lvl.icon}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xxs font-mono font-bold text-slate-500">Level {lvl.level}</span>
                      {isCompleted && <span className="text-emerald-400 text-xxs font-bold">✓</span>}
                      {isCurrent && <span className="text-indigo-400 text-xxs font-bold uppercase tracking-wider text-[8px] px-1 bg-indigo-500/10 rounded">Active</span>}
                    </div>
                    <div className="text-xs font-bold truncate mt-0.5">{lvl.name}</div>
                  </div>
                  
                  <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${isActive ? 'translate-x-0.5 text-indigo-400' : 'text-slate-600'}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right column: Details for the selected tab */}
        <div className="lg:col-span-7">
          {(() => {
            const lvl = BUSINESS_LEVELS[activeTab - 1] || BUSINESS_LEVELS[0];
            const isCompleted = lvl.level < currentLevel;
            const isCurrent = lvl.level === currentLevel;
            const isLocked = lvl.level > currentLevel;

            return (
              <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 h-full flex flex-col justify-between animate-fade-in" id="level-detail-card">
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{lvl.icon}</span>
                      <div>
                        <span className="text-xxs font-mono text-indigo-400 font-bold uppercase tracking-wider">Stage {lvl.level} Details</span>
                        <h3 className="text-lg font-black text-slate-100 mt-0.5">{lvl.name}</h3>
                      </div>
                    </div>
                    
                    <div className="shrink-0">
                      {isCompleted ? (
                        <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-mono font-bold rounded-full uppercase">
                          Completed
                        </span>
                      ) : isCurrent ? (
                        <span className="px-2.5 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[9px] font-mono font-bold rounded-full uppercase animate-pulse">
                          Current Stage
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 bg-slate-900 border border-slate-800 text-slate-500 text-[9px] font-mono font-bold rounded-full uppercase flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" /> Locked
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {lvl.description}
                  </p>

                  <div className="space-y-2.5">
                    <h4 className="text-xxs font-mono font-bold text-slate-500 uppercase tracking-wider">🔒 Entry Requirements</h4>
                    <ul className="space-y-2">
                      {lvl.requirements.map((req, i) => (
                        <li key={i} className="flex items-center gap-2 text-xs text-slate-300 font-sans">
                          {isCompleted ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <div className="w-4 h-4 rounded-full border border-slate-700 shrink-0 flex items-center justify-center text-[10px] text-slate-500 font-bold">
                              {i+1}
                            </div>
                          )}
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <h4 className="text-xxs font-mono font-bold text-slate-500 uppercase tracking-wider">🎁 Unlocked Privileges</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {lvl.benefits.map((benefit, i) => (
                        <span 
                          key={i} 
                          className={`
                            px-2.5 py-1.5 text-xxs rounded-lg font-mono font-semibold border
                            ${isLocked 
                              ? 'bg-slate-900 border-slate-800 text-slate-500' 
                              : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                            }
                          `}
                        >
                          {isLocked ? `🔒 ${benefit}` : `✨ ${benefit}`}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {isCurrent && (
                  <div className="mt-6 pt-4 border-t border-slate-900 flex justify-between items-center text-xxs font-mono">
                    <span className="text-slate-500">Coach assistance ready.</span>
                    <button className="text-indigo-400 font-bold hover:text-indigo-300 hover:underline">
                      View roadmap ➔
                    </button>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
