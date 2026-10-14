import React from 'react';
import { MessageSquare, Clock, User } from 'lucide-react';

export interface TeamActivity {
  id: number | string;
  user: string;
  message: string;
  timestamp: string;
}

export interface TeamActivityFeedProps {
  activities: TeamActivity[];
}

export function TeamActivityFeed({ activities }: TeamActivityFeedProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-500" />
          Team Timeline
        </h3>
        <span className="text-xs text-slate-400">Live operational sync</span>
      </div>

      <div className="space-y-3">
        {activities.map((act) => (
          <div
            key={act.id}
            className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 flex items-start gap-3"
          >
            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">
              {act.user.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white">{act.user}</span>
                <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {act.timestamp}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{act.message}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
