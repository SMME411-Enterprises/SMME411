import React from 'react';
import { AlertCircle, CheckCircle2, ShieldCheck, Mail, Clipboard, ArrowRight } from 'lucide-react';
import { Card } from '../ui/Card';

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  type: 'success' | 'alert' | 'info';
  time: string;
}

interface NotificationCenterProps {
  notifications: NotificationItem[];
  onClearNotification: (id: string) => void;
}

export default function NotificationCenter({ notifications, onClearNotification }: NotificationCenterProps) {
  return (
    <Card radius="2xl" padding="none" id="notifications-sidebar-card" className="p-5 shadow-xl space-y-4">
      <div className="flex justify-between items-center border-b border-slate-800 pb-3">
        <h3 className="font-extrabold text-slate-100 text-base">Municipal & Partner Notifications</h3>
        <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded border border-slate-700">
          {notifications.length} Active
        </span>
      </div>

      <div className="space-y-3 max-h-[350px] overflow-y-auto scrollbar-thin pr-1">
        {notifications.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-xs italic">
            No active notification updates. Complete missions to trigger audits.
          </div>
        ) : (
          notifications.map(note => {
            return (
              <div
                key={note.id}
                className="p-3 bg-slate-950 border border-slate-800 rounded-xl hover:border-slate-800 transition-all flex items-start gap-2.5 text-xxs relative group"
              >
                <div className="shrink-0 mt-0.5">
                  {note.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : note.type === 'alert' ? (
                    <AlertCircle className="w-4 h-4 text-amber-500" />
                  ) : (
                    <Mail className="w-4 h-4 text-sky-400" />
                  )}
                </div>

                <div className="space-y-0.5 flex-1 pr-4">
                  <strong className="text-slate-200 block">{note.title}</strong>
                  <span className="text-slate-400 block leading-relaxed">{note.description}</span>
                  <span className="text-[9px] text-slate-600 block pt-1">{note.time}</span>
                </div>

                <button
                  onClick={() => onClearNotification(note.id)}
                  className="opacity-0 group-hover:opacity-100 absolute top-2 right-2 text-slate-500 hover:text-slate-200 text-xxs transition-opacity p-0.5"
                  title="Dismiss notification"
                >
                  ✕
                </button>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
