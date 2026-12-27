import React from 'react';
import { MessageSquare, Clock, User } from 'lucide-react';
import { Card } from '../ui/Card';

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
    <Card radius="xl" padding="none" className="shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-base text-white light:text-slate-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-500" />
          Team Timeline
        </h3>
        <span className="text-xs text-slate-400">Live operational sync</span>
      </div>

      <div className="space-y-3">
        {activities.map((act) => (
          <div
            key={act.id}
            className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/60 flex items-start gap-3"
          >
            <div className="w-8 h-8 rounded-full bg-blue-950 text-blue-300 light:bg-blue-100 light:text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
              {act.user.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white light:text-slate-900">{act.user}</span>
                <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {act.timestamp}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">{act.message}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
