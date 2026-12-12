// src/components/dashboard/BusinessCoachPanel.tsx
//
// AutomaticBusinessCoach.monitorBusiness() (src/lib/coach/automatic-business-coach.ts)
// is real and honest -- 5 checks against real tables, each with an honest
// "no alert" fallback instead of fabricated content -- and its route
// (POST /api/coach/:businessId/monitor) is already auth + ownership
// gated. But its only caller was DailyOperationsTab.tsx, which only ever
// renders inside the admin-only CommandCentre (mounted at /admin/*).  A
// real business owner had no way to see their own coach results. This
// panel gives them one, using the same route and the same honest-empty-
// state convention.
import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { api } from '../../lib/api/APIClient';
import { AlertsNotifications, AlertItem } from '../command-centre/AlertsNotifications';
import type { CoachAlert } from '../../lib/coach/automatic-business-coach';

function mapCoachAlertsToAlertItems(alerts: CoachAlert[]): AlertItem[] {
  return alerts.map((a) => ({
    id: a.id,
    type: a.type === 'warning' ? 'warning' : 'info',
    message: `${a.title} -- ${a.description}`,
    urgency: a.severity === 'critical' || a.severity === 'high' ? 'high' : a.severity === 'medium' ? 'medium' : 'low'
  }));
}

interface BusinessCoachPanelProps {
  businessId?: string;
}

export function BusinessCoachPanel({ businessId }: BusinessCoachPanelProps) {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAlerts = useCallback(async () => {
    if (!businessId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.post<{ success: boolean; alerts: CoachAlert[] }>(`/coach/${businessId}/monitor`, {});
      if (res.success) {
        setAlerts(mapCoachAlertsToAlertItems(res.alerts || []));
      }
    } catch (e) {
      setError('Could not check for coach alerts right now. Try again shortly.');
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  return (
    <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4" id="business-coach-panel">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs font-mono font-black uppercase text-slate-200">Your Business Coach</h3>
        </div>
        <button
          type="button"
          onClick={fetchAlerts}
          disabled={loading}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg font-mono text-xxs font-bold uppercase transition-all disabled:opacity-50"
        >
          <RefreshCw size={11} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <p className="text-xxs text-slate-500">
        Real checks against your own revenue, stock, compliance, growth, and funding readiness --
        no alert shown unless something real needs your attention.
      </p>

      {error && <p className="text-xxs text-rose-400">{error}</p>}

      {!loading && alerts.length === 0 && !error && (
        <div className="p-4 bg-emerald-950/15 border border-emerald-900/30 rounded-xl text-xxs text-emerald-300 font-mono">
          All clear -- no alerts right now.
        </div>
      )}

      {alerts.length > 0 && <AlertsNotifications alerts={alerts} />}
    </div>
  );
}

export default BusinessCoachPanel;
