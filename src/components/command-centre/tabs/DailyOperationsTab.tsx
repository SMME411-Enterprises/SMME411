import React, { useState } from 'react';
import { CashFlowSnapshot } from '@/components/command-centre/CashFlowSnapshot';
import { DailySchedule } from '@/components/command-centre/DailySchedule';
import { DailyChecklist } from '@/components/command-centre/DailyChecklist';
import { AlertsNotifications } from '@/components/command-centre/AlertsNotifications';
import { QuickActions } from '@/components/command-centre/QuickActions';

export function DailyOperationsTab({ project }: { project: string }) {
  const [checklist, setChecklist] = useState([
    { id: 1, label: 'Review verified revenue ledger from yesterday', completed: true },
    { id: 2, label: 'Check new merchant funding applications', completed: false },
    { id: 3, label: 'Respond to WhatsApp field agent support queries', completed: true },
    { id: 4, label: 'Review team velocity & task blockers', completed: false },
    { id: 5, label: 'Re-calibrate Trust Score algorithmic anomalies', completed: false }
  ]);

  const cashFlow = {
    cashIn: 12500,
    cashOut: 8400,
    net: 4100,
    pendingInvoices: 28500
  };

  const schedule = [
    { time: '09:00', title: 'Executive Operations Stand-up', type: 'meeting' },
    { time: '10:30', title: 'Merchant Onboarding Check - ABC Spaza Soweto', type: 'call' },
    { time: '13:00', title: 'Grant & Funding Application Review', type: 'block' },
    { time: '15:00', title: 'Municipality Pilot Integration Session', type: 'meeting' }
  ];

  const alerts = [
    { id: 1, type: 'warning', message: '3 enterprise invoices overdue (>30 days)', urgency: 'high' },
    { id: 2, type: 'info', message: 'New SEFA Township grant funding cycle unlocked', urgency: 'medium' },
    { id: 3, type: 'warning', message: 'Field Agent verification queue capacity at 85%', urgency: 'medium' }
  ];

  const toggleChecklist = (id: number) => {
    setChecklist(list =>
      list.map(item => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const completedCount = checklist.filter(item => item.completed).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">🌅 Daily Operations & Stand-up</h2>
          <p className="text-xs text-slate-500">Live heartbeat, daily reconciliations, checklists, and active schedule</p>
        </div>
        <div className="text-xs font-mono font-semibold px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          {new Date().toLocaleDateString('en-ZA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Cash In (Today)</div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            R{cashFlow.cashIn.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Cash Out (Today)</div>
          <div className="text-xl font-black text-rose-600 dark:text-rose-400 mt-1">
            R{cashFlow.cashOut.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Net Position</div>
          <div className={`text-xl font-black mt-1 ${cashFlow.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
            R{cashFlow.net.toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Pending Invoices</div>
          <div className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1">
            R{cashFlow.pendingInvoices.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Schedule */}
          <DailySchedule schedule={schedule} />

          {/* Checklist */}
          <DailyChecklist
            items={checklist}
            onToggle={toggleChecklist}
            completedCount={completedCount}
          />

          {/* Alerts */}
          <AlertsNotifications alerts={alerts} />
        </div>

        <div className="lg:col-span-1 space-y-6">
          {/* Quick Actions */}
          <QuickActions />

          {/* Cash Flow Summary */}
          <CashFlowSnapshot data={cashFlow} />
        </div>
      </div>
    </div>
  );
}
