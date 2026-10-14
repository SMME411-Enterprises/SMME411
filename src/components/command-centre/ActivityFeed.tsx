import React from 'react';
import { Activity, Clock } from 'lucide-react';

export interface ActivityItem {
  user: string;
  action: string;
  time: string;
  details?: string;
}

export interface ActivityFeedProps {
  activities: ActivityItem[];
}

export function ActivityFeed({ activities }: ActivityFeedProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-500" />
          <h3 className="font-bold text-base text-slate-900 dark:text-white">Recent Team & System Activity</h3>
        </div>
        <span className="text-xs text-slate-400">Live feed updates</span>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {activities.map((item, idx) => (
          <div key={idx} className="py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-lg transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center">
                {item.user.charAt(0)}
              </div>
              <div>
                <p className="text-xs text-slate-800 dark:text-slate-200">
                  <strong className="font-semibold text-slate-900 dark:text-white">{item.user}</strong> {item.action}
                </p>
                {item.details && (
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">{item.details}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono shrink-0">
              <Clock className="w-3 h-3" />
              <span>{item.time}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
