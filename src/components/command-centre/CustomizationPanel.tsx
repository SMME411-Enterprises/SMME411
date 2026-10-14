import React, { useState } from 'react';
import { Sliders, Check } from 'lucide-react';

export interface CustomizationPanelProps {
  project: string;
}

export function CustomizationPanel({ project }: CustomizationPanelProps) {
  const [whatsappAlerts, setWhatsappAlerts] = useState(true);
  const [autoReconciliation, setAutoReconciliation] = useState(true);
  const [aiScenarioForecasting, setAiScenarioForecasting] = useState(true);
  const [highRiskFraudAlerts, setHighRiskFraudAlerts] = useState(true);

  return (
    <div className="space-y-4 text-xs">
      <p className="text-slate-600 dark:text-slate-400">
        Configure automated telemetry, threshold triggers, and real-time operational notifications for project <strong className="text-slate-900 dark:text-white uppercase">{project}</strong>.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 cursor-pointer">
          <div>
            <span className="font-bold text-slate-900 dark:text-white block">WhatsApp Executive Digests</span>
            <span className="text-[11px] text-slate-500">Send daily 08:00 revenue summaries to executives</span>
          </div>
          <input
            type="checkbox"
            checked={whatsappAlerts}
            onChange={(e) => setWhatsappAlerts(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 cursor-pointer">
          <div>
            <span className="font-bold text-slate-900 dark:text-white block">Automated Bank Reconciliation</span>
            <span className="text-[11px] text-slate-500">Match PayFast & Stitch transactions automatically</span>
          </div>
          <input
            type="checkbox"
            checked={autoReconciliation}
            onChange={(e) => setAutoReconciliation(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 cursor-pointer">
          <div>
            <span className="font-bold text-slate-900 dark:text-white block">AI Quarterly Forecasts</span>
            <span className="text-[11px] text-slate-500">Continuous model re-training on market indicators</span>
          </div>
          <input
            type="checkbox"
            checked={aiScenarioForecasting}
            onChange={(e) => setAiScenarioForecasting(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 cursor-pointer">
          <div>
            <span className="font-bold text-slate-900 dark:text-white block">Fraud & Capacity Triggers</span>
            <span className="text-[11px] text-slate-500">Real-time alerts when team workload &gt;85% or high refund volume</span>
          </div>
          <input
            type="checkbox"
            checked={highRiskFraudAlerts}
            onChange={(e) => setHighRiskFraudAlerts(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}
