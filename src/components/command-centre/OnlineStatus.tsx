import React from 'react';
import { Users } from 'lucide-react';
import { TeamMember } from './TeamDirectory';

export interface OnlineStatusProps {
  members: TeamMember[];
}

export function OnlineStatus({ members }: OnlineStatusProps) {
  const onlineCount = members.filter(m => m.status === 'online').length;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm mb-6">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Users className="w-4 h-4 text-emerald-500" />
          Who's Active Now
        </h4>
        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">
          {onlineCount} Online
        </span>
      </div>

      <div className="space-y-2">
        {members.map((m) => (
          <div key={m.id} className="flex items-center justify-between py-1 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  m.status === 'online'
                    ? 'bg-emerald-500'
                    : m.status === 'busy'
                    ? 'bg-amber-500'
                    : 'bg-slate-400'
                }`}
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">{m.name}</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">{m.role}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
