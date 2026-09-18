import React from 'react';
import { Clock, Video, Phone, CheckCircle, Calendar } from 'lucide-react';

export interface ScheduleEvent {
  time: string;
  title: string;
  type: 'meeting' | 'call' | 'block' | string;
}

export interface DailyScheduleProps {
  schedule: ScheduleEvent[];
}

export function DailySchedule({ schedule }: DailyScheduleProps) {
  const getIcon = (type: string) => {
    if (type === 'call') return <Phone className="w-4 h-4 text-emerald-500" />;
    if (type === 'meeting') return <Video className="w-4 h-4 text-blue-500" />;
    return <Clock className="w-4 h-4 text-amber-500" />;
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-500" />
          Today's Operational Schedule
        </h3>
        <span className="text-xs font-mono text-slate-400">SAST (UTC+2)</span>
      </div>

      <div className="space-y-3">
        {schedule.map((item, idx) => (
          <div
            key={idx}
            className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-xs">
                {getIcon(item.type)}
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</h4>
                <span className="text-[10px] text-slate-400 font-mono capitalize">{item.type} session</span>
              </div>
            </div>
            <div className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded bg-slate-200/60 dark:bg-slate-800">
              {item.time}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
