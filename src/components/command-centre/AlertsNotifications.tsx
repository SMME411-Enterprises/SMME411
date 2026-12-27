import React from 'react';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { Card } from '../ui/Card';

export interface AlertItem {
  id: number | string;
  type: 'warning' | 'info' | 'error' | string;
  message: string;
  urgency: 'high' | 'medium' | 'low' | string;
}

export interface AlertsNotificationsProps {
  alerts: AlertItem[];
}

export function AlertsNotifications({ alerts }: AlertsNotificationsProps) {
  return (
    <Card radius="xl" padding="none" className="shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-base text-slate-100 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-500" />
          Urgent Operational Alerts
        </h3>
        <span className="text-xs font-mono font-bold text-rose-500">{alerts.length} Pending</span>
      </div>

      <div className="space-y-3">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`p-3.5 rounded-xl border flex items-start gap-3 ${
              alert.urgency === 'high'
                ? 'bg-rose-950/20 light:bg-rose-50/50 border-rose-900/40 light:border-rose-200/60 text-rose-200 light:text-rose-900'
                : 'bg-amber-950/20 light:bg-amber-50/50 border-amber-900/40 light:border-amber-200/60 text-amber-200 light:text-amber-900'
            }`}
          >
            {alert.urgency === 'high' ? (
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold leading-relaxed">{alert.message}</p>
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold opacity-80 mt-1 block">
                Urgency: {alert.urgency}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
