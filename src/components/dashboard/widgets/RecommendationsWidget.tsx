// src/components/dashboard/widgets/RecommendationsWidget.tsx
//
// This used to hardcode the same 3 suggestions ("Sync CIPC Company
// Details", "Upload Tax Clearance PIN", "Log 5 new sales on fast
// checkout") for every business, offered in WidgetSelector as "AI business
// suggestions" -- no query, no personalization, indistinguishable from a
// real recommendation engine. AutomaticBusinessCoach.monitorBusiness()
// (src/lib/coach/automatic-business-coach.ts) already runs 5 real,
// per-business checks against real tables with an honest "no alert"
// fallback (confirmed earlier this session) -- this widget now calls that
// same real, already-trusted logic instead of inventing its own.
import React, { useCallback, useEffect, useState } from 'react';
import { Lightbulb, ArrowUpRight, RefreshCw } from 'lucide-react';
import { api } from '../../../lib/api/APIClient';
import type { CoachAlert } from '../../../lib/coach/automatic-business-coach';
import { Card } from '../../ui/Card';

interface WidgetProps {
  businessInfo?: { id?: string };
  onAction?: (actionName: string) => void;
}

export function RecommendationsWidget({ businessInfo, onAction }: WidgetProps) {
  const [alerts, setAlerts] = useState<CoachAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const businessId = businessInfo?.id;

  const fetchAlerts = useCallback(async () => {
    if (!businessId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.post<{ success: boolean; alerts: CoachAlert[] }>(`/coach/${businessId}/monitor`, {});
      setAlerts(res.success ? (res.alerts || []) : []);
    } catch (e) {
      setError('Could not check for recommendations right now.');
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  return (
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Recommendations</span>
          {loading ? (
            <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />
          ) : (
            <Lightbulb className="w-4 h-4 text-indigo-400" />
          )}
        </div>

        <div className="space-y-2">
          {!businessId ? (
            <p className="text-xxs text-slate-500">No business selected yet.</p>
          ) : error ? (
            <p className="text-xxs text-slate-500">{error}</p>
          ) : loading ? (
            <p className="text-xxs text-slate-500">Checking your business...</p>
          ) : alerts.length === 0 ? (
            <p className="text-xxs text-slate-500">All clear -- nothing needs your attention right now.</p>
          ) : (
            alerts.map((rec) => (
              <div
                key={rec.id}
                onClick={() => onAction && onAction(`view_${rec.type}`)}
                className="bg-slate-950 hover:bg-slate-900 p-2.5 rounded-lg border border-slate-800/50 flex items-center justify-between text-xxs cursor-pointer group transition-all"
              >
                <span className="text-slate-300 font-medium group-hover:text-slate-100">{rec.title}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 transition-colors" />
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-indigo-400 font-semibold">Ready to scale?</span>
        <span className="text-[10px] text-slate-500">{alerts.length} recommended item{alerts.length === 1 ? '' : 's'}</span>
      </div>
    </Card>
  );
}

export default RecommendationsWidget;
