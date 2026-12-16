// src/components/dashboard/SMMEWorkspaceConsole.tsx
//
// A single consolidated view for the business owner: a real operational
// snapshot (trust score, ledger position, compliance status) plus a real
// pending-actions queue (tax deadlines, expiring certificates, the Zone
// Captain application, and the offline sync queue). Every figure here is
// either read directly from props already loaded from a real backend call
// (businessInfo, bookkeepingList -- see HomePortal.tsx's user-effect that
// loads GET /onboarding/business and GET /business/ledger), or fetched
// from a real endpoint this component owns (Zone Captain status, the
// offline queue). Nothing here is Math.random()-fed or a hardcoded
// placeholder dressed up as live data -- where no real signal exists yet
// (e.g. a brand-new business with no ledger history), the tile says so
// honestly instead of inventing a number.
import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Award,
  Wallet,
  ShieldCheck,
  Clock,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Users
} from 'lucide-react';
import { BusinessInfo, BookkeepingEntry } from '../../types';
import { useProactiveInsights } from '../../hooks/useProactiveInsights';
import { getZoneCaptainApplication, ZoneCaptainStatus } from '../../lib/network/zoneCaptains';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';

export interface SMMEWorkspaceConsoleProps {
  businessInfo: BusinessInfo;
  bookkeepingList: BookkeepingEntry[];
  onNavigateToTab?: (tab: string) => void;
}

function formatZAR(value: number): string {
  return new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: 0 }).format(value);
}

// APIClient (src/lib/api/APIClient.ts) persists its offline mutation queue
// to this same localStorage key -- read directly rather than duplicating
// its private queue state or adding a new public getter for one read.
function readOfflineQueueLength(): number {
  try {
    const stored = localStorage.getItem('offline_queue');
    if (!stored) return 0;
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export function SMMEWorkspaceConsole({ businessInfo, bookkeepingList, onNavigateToTab }: SMMEWorkspaceConsoleProps) {
  const { taxDeadlines, expiringCertificates, isLoading: isLoadingInsights } = useProactiveInsights(businessInfo.id || 'default-biz');

  const [captainStatus, setCaptainStatus] = useState<ZoneCaptainStatus>('none');
  const [syncPendingCount, setSyncPendingCount] = useState<number>(0);

  useEffect(() => {
    if (!businessInfo.id) return;
    let cancelled = false;
    getZoneCaptainApplication().then(({ status }) => {
      if (!cancelled) setCaptainStatus(status);
    });
    return () => { cancelled = true; };
  }, [businessInfo.id]);

  useEffect(() => {
    setSyncPendingCount(readOfflineQueueLength());
    const refresh = () => setSyncPendingCount(readOfflineQueueLength());
    window.addEventListener('api_offline_queue_item_settled', refresh);
    window.addEventListener('online', refresh);
    return () => {
      window.removeEventListener('api_offline_queue_item_settled', refresh);
      window.removeEventListener('online', refresh);
    };
  }, []);

  // Real ledger position, not a fabricated figure -- honestly empty/zero
  // for a brand-new business with no entries yet.
  const ledgerIncome = bookkeepingList.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
  const ledgerExpense = bookkeepingList.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
  const netPosition = ledgerIncome - ledgerExpense;

  const urgentDeadlines = taxDeadlines.filter(d => d.isUrgent);
  const expiringSoonCerts = expiringCertificates.filter(c => c.status === 'expiring_soon' || c.status === 'expired');

  const pendingItems: Array<{ id: string; icon: React.ReactNode; title: string; detail: string; actionLabel: string; actionTab?: string }> = [];

  if (syncPendingCount > 0) {
    pendingItems.push({
      id: 'sync-pending',
      icon: <RefreshCw className="w-4 h-4 text-amber-400" />,
      title: `Sync Pending: ${syncPendingCount} record${syncPendingCount === 1 ? '' : 's'}`,
      detail: 'Queued while offline. Will sync automatically once you\'re back online.',
      actionLabel: 'View Ledger',
      actionTab: 'ledger'
    });
  }

  if (captainStatus === 'applied') {
    pendingItems.push({
      id: 'captain-review',
      icon: <Users className="w-4 h-4 text-indigo-400" />,
      title: 'Zone Captain Application: Under Review',
      detail: 'Your buying-pool captain application is awaiting regional review.',
      actionLabel: 'View Status',
      actionTab: 'home'
    });
  }

  urgentDeadlines.forEach(d => {
    pendingItems.push({
      id: d.id,
      icon: <AlertTriangle className="w-4 h-4 text-rose-400" />,
      title: d.title,
      detail: `${d.description} -- due ${d.dueDate}`,
      actionLabel: 'View Compliance',
      actionTab: 'compliance'
    });
  });

  expiringSoonCerts.forEach(c => {
    pendingItems.push({
      id: c.id,
      icon: <ShieldCheck className="w-4 h-4 text-amber-400" />,
      title: c.name,
      detail: `${c.issuer} -- ${c.expiryDate}`,
      actionLabel: 'View Certificates',
      actionTab: 'certificates'
    });
  });

  const complianceChecks = [
    { label: 'CIPC Registration', ok: businessInfo.registered },
    { label: 'VAT Registration', ok: businessInfo.vatRegistered },
    { label: 'Active Certificate', ok: !!businessInfo.hasActiveCertificate },
    { label: 'Municipal Permit', ok: businessInfo.permitStatus === 'approved' }
  ];
  const complianceCompleteCount = complianceChecks.filter(c => c.ok).length;

  return (
    <Card radius="2xl" padding="lg" className="space-y-6 text-xs shadow-2xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-indigo-400" />
            SMME Workspace Console
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            A single real-time view of {businessInfo.name || 'your business'}'s status and what needs your attention.
          </p>
        </div>
      </div>

      {/* Operational Snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xxs font-mono font-bold uppercase tracking-wider">Trust Score</span>
            <Award className="w-4 h-4 text-indigo-400" />
          </div>
          <span className="text-2xl font-extrabold text-slate-100">{businessInfo.trustScore}</span>
          <p className="text-[10.5px] text-slate-400">out of 1000</p>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xxs font-mono font-bold uppercase tracking-wider">Ledger Position</span>
            <Wallet className="w-4 h-4 text-emerald-400" />
          </div>
          <span className={`text-2xl font-extrabold ${netPosition >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {formatZAR(netPosition)}
          </span>
          <p className="text-[10.5px] text-slate-400">
            {bookkeepingList.length > 0 ? `${bookkeepingList.length} ledger entries` : 'No ledger entries yet'}
          </p>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xxs font-mono font-bold uppercase tracking-wider">Compliance</span>
            <CheckCircle2 className="w-4 h-4 text-sky-400" />
          </div>
          <span className="text-2xl font-extrabold text-slate-100">{complianceCompleteCount}/{complianceChecks.length}</span>
          <p className="text-[10.5px] text-slate-400">checks complete</p>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xxs font-mono font-bold uppercase tracking-wider">Pending Actions</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <span className="text-2xl font-extrabold text-slate-100">{pendingItems.length}</span>
          <p className="text-[10.5px] text-slate-400">need your attention</p>
        </div>
      </div>

      {/* Compliance checklist detail */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-wrap gap-2.5">
        {complianceChecks.map(c => (
          <StatusBadge
            key={c.label}
            tone={c.ok ? 'success' : 'neutral'}
            size="sm"
            icon={c.ok ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
            label={c.label}
          />
        ))}
      </div>

      {/* Pending Actions Queue */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-slate-100 tracking-tight flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-400" /> Pending Actions
        </h3>
        {isLoadingInsights ? (
          <p className="text-xxs text-slate-500">Loading...</p>
        ) : pendingItems.length === 0 ? (
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex items-center gap-2.5 text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Nothing needs your attention right now.</span>
          </div>
        ) : (
          <div className="space-y-2">
            {pendingItems.map(item => (
              <div key={item.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="mt-0.5 shrink-0">{item.icon}</span>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-100 text-xs truncate">{item.title}</p>
                    <p className="text-[10.5px] text-slate-400 leading-snug">{item.detail}</p>
                  </div>
                </div>
                {item.actionTab && onNavigateToTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateToTab(item.actionTab!)}
                    className="text-[10.5px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {item.actionLabel} <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

export default SMMEWorkspaceConsole;
