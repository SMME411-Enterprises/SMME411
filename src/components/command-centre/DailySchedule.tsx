import React, { useState } from 'react';
import { Clock, Video, Phone, Calendar, Plus, X } from 'lucide-react';

export interface ScheduleEvent {
  time: string;
  title: string;
  type: 'meeting' | 'call' | 'block' | string;
}

export interface DailyScheduleProps {
  schedule: ScheduleEvent[];
  onAdd?: (event: ScheduleEvent) => void;
  onRemove?: (index: number) => void;
}

export function DailySchedule({ schedule, onAdd, onRemove }: DailyScheduleProps) {
  const [time, setTime] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ScheduleEvent['type']>('block');

  const getIcon = (t: string) => {
    if (t === 'call') return <Phone className="w-4 h-4 text-emerald-500" />;
    if (t === 'meeting') return <Video className="w-4 h-4 text-blue-500" />;
    return <Clock className="w-4 h-4 text-amber-500" />;
  };

  const submitNewEvent = () => {
    if (!title.trim() || !onAdd) return;
    onAdd({ time: time.trim() || '--:--', title: title.trim(), type });
    setTime('');
    setTitle('');
    setType('block');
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

      {schedule.length === 0 && (
        <p className="text-xs text-slate-400 italic mb-3">Nothing on the schedule yet -- add a call, meeting, or focus block below.</p>
      )}

      <div className="space-y-3">
        {schedule.map((item, idx) => (
          <div
            key={idx}
            className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 shadow-xs shrink-0">
                {getIcon(item.type)}
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{item.title}</h4>
                <span className="text-[10px] text-slate-400 font-mono capitalize">{item.type} session</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded bg-slate-200/60 dark:bg-slate-800">
                {item.time}
              </div>
              {onRemove && (
                <button
                  type="button"
                  aria-label={`Remove ${item.title}`}
                  onClick={() => onRemove(idx)}
                  className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {onAdd && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submitNewEvent();
              }
            }}
            placeholder="What's happening..."
            className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="text-xs px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          >
            <option value="block">Focus block</option>
            <option value="call">Call</option>
            <option value="meeting">Meeting</option>
          </select>
          <button
            type="button"
            onClick={submitNewEvent}
            className="p-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white shrink-0 cursor-pointer"
            aria-label="Add schedule item"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
