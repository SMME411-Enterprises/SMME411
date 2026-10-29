import React from 'react';
import { JOURNEYS, getCurrentJourney } from '../../lib/journeys/journey-map';
import { User } from '../../types';
import { Check, Compass, ArrowRight } from 'lucide-react';

interface JourneyNavigationProps {
  user: Partial<User> & Record<string, any>;
}

export function JourneyNavigation({ user }: JourneyNavigationProps) {
  const currentJourney = getCurrentJourney(user);
  const journey = JOURNEYS[currentJourney];
  
  // Calculate active index based on user fields to make it truly dynamic
  const getActiveStepIndex = (): number => {
    switch (currentJourney) {
      case 'verifying':
        if (!user.verified) return 0;
        return 0;
      case 'growing':
        if (!user.verified) return 0;
        if (!user.marketplaceActive) return 1;
        return 2;
      case 'funding':
        if (!user.fundingReady) return 0;
        return 1;
      case 'exporting':
        if (!user.exportReady) return 0;
        return 1;
      default:
        return 0;
    }
  };

  const activeIndex = getActiveStepIndex();
  const totalSteps = journey.steps.length;
  const progressPercent = Math.round((activeIndex / (totalSteps - 1 || 1)) * 100);

  return (
    <div className="bg-slate-950/60 border border-slate-800/80 p-5 rounded-2xl space-y-4" id="journey-navigation-widget">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-900 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Compass className="w-4 h-4 animate-spin-slow" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-black text-indigo-400 uppercase tracking-widest block">
              Active Milestone Path
            </span>
            <h2 className="text-sm font-black text-slate-100 font-mono uppercase tracking-wide">
              {journey.name}
            </h2>
          </div>
        </div>
        
        <div className="flex items-center gap-3 font-mono text-[10px]">
          <div className="text-right">
            <span className="text-slate-500 block uppercase">Path Completion</span>
            <span className="text-indigo-400 font-bold">{progressPercent}% ({activeIndex + 1} of {totalSteps})</span>
          </div>
          <div className="w-20 bg-slate-900 border border-slate-800 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-indigo-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Row Layout of steps */}
      <div className="flex flex-row items-center gap-3 overflow-x-auto pb-2 scrollbar-none md:overflow-visible">
        {journey.steps.map((step, index) => {
          const isCompleted = index < activeIndex;
          const isActive = index === activeIndex;
          const isUpcoming = index > activeIndex;

          return (
            <React.Fragment key={index}>
              <div 
                className={`
                  flex items-center gap-3 p-3 rounded-xl transition-all duration-300 border shrink-0 min-w-[200px] md:min-w-0 md:flex-1
                  ${isActive 
                    ? 'bg-indigo-600/10 border-indigo-500/30 text-indigo-200 shadow-[0_0_15px_rgba(99,102,241,0.05)] font-bold' 
                    : isCompleted
                      ? 'bg-emerald-950/5 border-emerald-950/20 text-emerald-400'
                      : 'bg-slate-900/20 border-slate-900/60 text-slate-500'}
                `}
              >
                <div className={`
                  w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black font-mono transition-colors shrink-0
                  ${isActive 
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20' 
                    : isCompleted
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-500'}
                `}>
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  ) : (
                    index + 1
                  )}
                </div>
                
                <div className="flex flex-col min-w-0">
                  <span className={`text-[11px] truncate ${isActive ? 'font-bold text-slate-100' : isCompleted ? 'text-slate-300 font-medium' : 'text-slate-500'}`}>
                    {step}
                  </span>
                  <span className="text-[9px] font-mono text-slate-500 select-none uppercase tracking-tight">
                    {isCompleted ? 'Completed' : isActive ? 'In Progress' : 'Locked'}
                  </span>
                </div>
              </div>

              {/* Connecting indicator arrow/line (only render between steps) */}
              {index < totalSteps - 1 && (
                <div className="hidden md:flex items-center justify-center text-slate-700 shrink-0 select-none">
                  <ArrowRight className="w-4 h-4 text-slate-600" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
