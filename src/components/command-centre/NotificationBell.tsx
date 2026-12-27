import React, { useState } from 'react';
import { Bell, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { Card } from '../ui/Card';

// This used to seed 3 hardcoded mock items ("CIPC Verification Complete",
// "Make.com Webhook trigger fired", "Cash Flow Warning (>85% capacity)")
// with a fake unread badge -- there is no backend notifications table/API
// anywhere in this app yet, so this starts honestly empty instead of
// showing fabricated activity (same fix as src/components/layout/
// Header.tsx's headerNotifications).
export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Array<{ id: number; title: string; time: string; unread: boolean; type: 'success' | 'warning' | 'info' }>>([]);

  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-slate-900 light:ring-white animate-pulse" />
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <Card radius="xl" padding="none" className="absolute right-0 mt-2 w-80 shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Live Alerts</span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => setNotifications(notifications.map(n => ({ ...n, unread: false })))}
                  className="text-[11px] text-blue-400 light:text-blue-600 hover:underline font-semibold"
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="divide-y divide-slate-800 max-h-72 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="text-center py-6 text-slate-500 text-xs italic">
                  No active alerts.
                </div>
              ) : (
                notifications.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 text-left hover:bg-slate-800/50 transition-colors ${
                      item.unread ? 'bg-blue-950/20 light:bg-blue-50/40' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {item.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />}
                      {item.type === 'warning' && <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />}
                      {item.type === 'info' && <Clock className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-200 leading-tight">
                          {item.title}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{item.time}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
