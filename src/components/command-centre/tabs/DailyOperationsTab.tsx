import React, { useState, useEffect, useCallback } from 'react';
import { CashFlowSnapshot, CashFlowData } from '@/components/command-centre/CashFlowSnapshot';
import { DailySchedule, ScheduleEvent } from '@/components/command-centre/DailySchedule';
import { DailyChecklist, ChecklistItem } from '@/components/command-centre/DailyChecklist';
import { AlertsNotifications, AlertItem } from '@/components/command-centre/AlertsNotifications';
import { QuickActions } from '@/components/command-centre/QuickActions';
import { api } from '@/lib/api/APIClient';
import type { CoachAlert } from '@/lib/coach/automatic-business-coach';
import { AlertTriangle } from 'lucide-react';

const DEFAULT_CHECKLIST_LABELS = [
  'Review yesterday\'s sales/ledger entries',
  'Check stock levels for fast-moving items',
  'Respond to any pending customer or supplier messages'
];

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadChecklist(businessId: string): ChecklistItem[] {
  try {
    const raw = localStorage.getItem(`smme411_daily_checklist_${businessId}_${todayKey()}`);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    // ignore corrupt/blocked storage
  }
  return DEFAULT_CHECKLIST_LABELS.map((label, idx) => ({ id: idx + 1, label, completed: false }));
}

function saveChecklist(businessId: string, items: ChecklistItem[]) {
  try {
    localStorage.setItem(`smme411_daily_checklist_${businessId}_${todayKey()}`, JSON.stringify(items));
  } catch (e) {
    // ignore -- per-viewer convenience only, not durable state
  }
}

function loadSchedule(businessId: string): ScheduleEvent[] {
  try {
    const raw = localStorage.getItem(`smme411_daily_schedule_${businessId}_${todayKey()}`);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    // ignore corrupt/blocked storage
  }
  return [];
}

function saveSchedule(businessId: string, items: ScheduleEvent[]) {
  try {
    localStorage.setItem(`smme411_daily_schedule_${businessId}_${todayKey()}`, JSON.stringify(items));
  } catch (e) {
    // ignore -- per-viewer convenience only, not durable state
  }
}

function mapCoachAlertsToAlertItems(alerts: CoachAlert[]): AlertItem[] {
  return alerts.map((a) => ({
    id: a.id,
    type: a.type === 'warning' ? 'warning' : 'info',
    message: `${a.title} -- ${a.description}`,
    urgency: a.severity === 'critical' || a.severity === 'high' ? 'high' : a.severity === 'medium' ? 'medium' : 'low'
  }));
}

export function DailyOperationsTab({ project }: { project: string }) {
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [schedule, setSchedule] = useState<ScheduleEvent[]>([]);
  const [cashFlow, setCashFlow] = useState<CashFlowData>({ cashIn: 0, cashOut: 0, net: 0, entriesToday: 0 });
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshingAlerts, setRefreshingAlerts] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchAlerts = useCallback(async (id: string) => {
    setRefreshingAlerts(true);
    try {
      const res = await api.post<{ success: boolean; alerts: CoachAlert[] }>(`/coach/${id}/monitor`, {});
      if (res.success) {
        setAlerts(mapCoachAlertsToAlertItems(res.alerts || []));
      }
    } catch (e) {
      // Leave existing alerts in place rather than clearing them on a
      // transient failure.
      console.warn('Could not refresh compliance alerts:', e);
    } finally {
      setRefreshingAlerts(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const { business } = await api.get<{ success: boolean; business: { id: string } }>('/onboarding/business');
        if (cancelled) return;
        const id = business.id;
        setBusinessId(id);
        setChecklist(loadChecklist(id));
        setSchedule(loadSchedule(id));

        const [cashflowRes] = await Promise.all([
          api.get<{ success: boolean; cashIn: number; cashOut: number; net: number; entriesToday: number }>('/business/cashflow/today'),
          fetchAlerts(id)
        ]);
        if (cancelled) return;
        if (cashflowRes.success) {
          setCashFlow({
            cashIn: cashflowRes.cashIn,
            cashOut: cashflowRes.cashOut,
            net: cashflowRes.net,
            entriesToday: cashflowRes.entriesToday
          });
        }
      } catch (e: any) {
        if (!cancelled) setLoadError(e?.message || 'Could not load your daily operations data.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleChecklist = (id: number) => {
    setChecklist((list) => {
      const next = list.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item));
      if (businessId) saveChecklist(businessId, next);
      return next;
    });
  };

  const addChecklistItem = (label: string) => {
    setChecklist((list) => {
      const nextId = list.length > 0 ? Math.max(...list.map((i) => i.id)) + 1 : 1;
      const next = [...list, { id: nextId, label, completed: false }];
      if (businessId) saveChecklist(businessId, next);
      return next;
    });
  };

  const removeChecklistItem = (id: number) => {
    setChecklist((list) => {
      const next = list.filter((item) => item.id !== id);
      if (businessId) saveChecklist(businessId, next);
      return next;
    });
  };

  const addScheduleItem = (event: ScheduleEvent) => {
    setSchedule((list) => {
      const next = [...list, event].sort((a, b) => a.time.localeCompare(b.time));
      if (businessId) saveSchedule(businessId, next);
      return next;
    });
  };

  const removeScheduleItem = (index: number) => {
    setSchedule((list) => {
      const next = list.filter((_, i) => i !== index);
      if (businessId) saveSchedule(businessId, next);
      return next;
    });
  };

  const completedCount = checklist.filter((item) => item.completed).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">🌅 Daily Operations & Stand-up</h2>
          <p className="text-xs text-slate-500">Your real cash position, compliance alerts, checklist, and schedule for today</p>
        </div>
        <div className="text-xs font-mono font-semibold px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          {new Date().toLocaleDateString('en-ZA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      {loadError && (
        <div className="p-3.5 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40 text-rose-900 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {loadError}
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Cash In (Today)</div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {loading ? '...' : `R${cashFlow.cashIn.toLocaleString()}`}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Cash Out (Today)</div>
          <div className="text-xl font-black text-rose-600 dark:text-rose-400 mt-1">
            {loading ? '...' : `R${cashFlow.cashOut.toLocaleString()}`}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Net Position</div>
          <div className={`text-xl font-black mt-1 ${cashFlow.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
            {loading ? '...' : `R${cashFlow.net.toLocaleString()}`}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Entries Today</div>
          <div className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1">
            {loading ? '...' : cashFlow.entriesToday.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Schedule */}
          <DailySchedule schedule={schedule} onAdd={addScheduleItem} onRemove={removeScheduleItem} />

          {/* Checklist */}
          <DailyChecklist
            items={checklist}
            onToggle={toggleChecklist}
            completedCount={completedCount}
            onAdd={addChecklistItem}
            onRemove={removeChecklistItem}
          />

          {/* Alerts */}
          {alerts.length > 0 ? (
            <AlertsNotifications alerts={alerts} />
          ) : (
            !loading && (
              <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm text-xs text-slate-400">
                No active alerts -- your revenue, inventory, and compliance checks came back clean.
              </div>
            )
          )}
        </div>

        <div className="lg:col-span-1 space-y-6">
          {/* Quick Actions */}
          <QuickActions onRefreshAlerts={() => businessId && fetchAlerts(businessId)} refreshingAlerts={refreshingAlerts} />

          {/* Cash Flow Summary */}
          <CashFlowSnapshot data={cashFlow} />
        </div>
      </div>
    </div>
  );
}
