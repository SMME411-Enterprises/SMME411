// src/components/agent/hooks/useFieldAgentVisits.ts
//
// Extracted from FieldAgentApp.tsx -- see useFieldAgentGps.ts for
// context on this split. Loads this agent's real unverified-business
// visit candidates and their real field_visit_logs history (migration
// 431); no fabricated distances/stock recommendations.
import { useEffect, useState } from 'react';
import { api } from '../../../lib/api/APIClient';
import { offlineFirstEngine } from '../../../lib/offline-first';

export interface FieldVisit {
  id: string;
  name: string;
  location: string;
  distance: string;
  status: 'pending' | 'visited';
  recommendedStock: string;
}

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAILY_VISIT_TARGET = 5;

export function useFieldAgentVisits({
  onTriggerNotification,
}: {
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
}) {
  const [visits, setVisits] = useState<FieldVisit[]>([]);
  const [isLoadingVisits, setIsLoadingVisits] = useState(true);

  const todayIndex = new Date().getDay();
  const [weeklyProgressData, setWeeklyProgressData] = useState(
    Array.from({ length: 7 }, (_, i) => ({ day: DAYS_OF_WEEK[(todayIndex - 6 + i + 7) % 7], target: DAILY_VISIT_TARGET, completed: 0 }))
  );

  useEffect(() => {
    let cancelled = false;

    async function loadVisitsAndHistory() {
      setIsLoadingVisits(true);
      try {
        const bizRes = await api.get<{ success: boolean; businesses: any[] }>('/business');
        const candidates = (bizRes.businesses || [])
          .filter((b: any) => b.is_verified === false)
          .slice(0, 8);

        const historyRes = await api.get<{ success: boolean; logs: any[] }>('/business/field-visits?days=7');
        const logs = historyRes.logs || [];

        // Most recent log per business today decides its current status.
        const todayStr = new Date().toISOString().slice(0, 10);
        const latestStatusByBusiness: Record<string, boolean> = {};
        for (const log of logs) {
          if (log.created_at?.slice(0, 10) !== todayStr) continue;
          if (!(log.business_id in latestStatusByBusiness)) {
            latestStatusByBusiness[log.business_id] = log.visited;
          }
        }

        if (!cancelled) {
          setVisits(candidates.map((b: any) => ({
            id: b.id,
            name: b.name || b.business_name || 'Unregistered Business',
            location: b.location || `${b.province || 'Unknown province'}, South Africa`,
            // No real agent/business GPS coordinates are tracked, so there is
            // no basis for a distance figure, and no demand-prediction model
            // backs a "recommended stock" claim -- shown honestly instead of
            // the invented distances/product lists this used to hardcode.
            distance: 'Distance unavailable',
            recommendedStock: b.sector || b.industry || 'No sector data available',
            status: (latestStatusByBusiness[b.id] ? 'visited' : 'pending') as 'pending' | 'visited',
          })));

          const countsByDay: Record<string, number> = {};
          for (const log of logs) {
            if (!log.visited) continue;
            const day = DAYS_OF_WEEK[new Date(log.created_at).getDay()];
            countsByDay[day] = (countsByDay[day] || 0) + 1;
          }
          setWeeklyProgressData(prev => prev.map(d => ({ ...d, completed: countsByDay[d.day] || 0 })));
        }
      } catch (err) {
        console.warn('[FieldAgentApp] Could not load real visit data:', err);
        if (!cancelled) setVisits([]);
      } finally {
        if (!cancelled) setIsLoadingVisits(false);
      }
    }

    loadVisitsAndHistory();
    return () => { cancelled = true; };
  }, []);

  const totalWeeklyTarget = weeklyProgressData.reduce((acc, curr) => acc + curr.target, 0);
  const totalWeeklyCompleted = weeklyProgressData.reduce((acc, curr) => acc + curr.completed, 0);

  const handleToggleVisit = (id: string) => {
    const current = visits.find(v => v.id === id);
    if (!current) return;
    const nextVisited = current.status !== 'visited';

    setVisits(prev => prev.map(v => v.id === id ? { ...v, status: nextVisited ? 'visited' : 'pending' } : v));
    setWeeklyProgressData(prev => prev.map((d, i) => i === prev.length - 1 ? { ...d, completed: d.completed + (nextVisited ? 1 : -1) } : d));

    offlineFirstEngine.queueAction('field_visit', { businessId: id, visited: nextVisited }, 'low').catch((err: any) => {
      console.warn('[FieldAgentApp] Failed to queue field visit:', err);
    });

    if (onTriggerNotification) {
      onTriggerNotification('Visit status updated', 'info');
    }
  };

  return { visits, isLoadingVisits, weeklyProgressData, totalWeeklyTarget, totalWeeklyCompleted, handleToggleVisit };
}
