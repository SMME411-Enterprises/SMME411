// src/components/benchmarking/BenchmarkRoute.tsx
//
// App.tsx used to mount <BenchmarkDashboard /> at /benchmark with no props
// at all, even though the component requires a real businessId. At
// runtime this meant either an arbitrary other business in the table (or,
// with none, a fully fabricated "Gugulethu Spaza Traders" demo business)
// was benchmarked -- never the signed-in visitor's own business. This
// wrapper resolves the real signed-in user's own business (the same
// GET /onboarding/business endpoint HomePortal.tsx uses) before rendering
// the dashboard, and shows an honest state when there's no session or no
// business yet instead of silently substituting someone else's data.
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../lib/AuthContext';
import { api } from '../../lib/api/APIClient';
import { BenchmarkDashboard } from './BenchmarkDashboard';

export function BenchmarkRoute() {
  const { user, isLoading: authLoading } = useAuth();
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    api.get<{ success: boolean; business: { id: string } }>('/onboarding/business')
      .then(res => {
        if (cancelled) return;
        setBusinessId(res.business?.id || null);
      })
      .catch(err => {
        if (cancelled) return;
        setError(err?.message || 'Could not load your business.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [user, authLoading]);

  if (authLoading || loading) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center text-slate-400 text-sm">
        Loading your benchmarks...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[40vh] flex flex-col items-center justify-center text-center gap-2 px-4">
        <p className="text-slate-200 font-bold">Sign in to see how your business compares</p>
        <p className="text-slate-500 text-sm">Industry benchmarks are calculated against your own real business data.</p>
      </div>
    );
  }

  if (error || !businessId) {
    return (
      <div className="min-h-[40vh] flex flex-col items-center justify-center text-center gap-2 px-4">
        <p className="text-slate-200 font-bold">No business on file yet</p>
        <p className="text-slate-500 text-sm">{error || 'Complete onboarding to unlock your industry benchmarks.'}</p>
      </div>
    );
  }

  return <BenchmarkDashboard businessId={businessId} />;
}
