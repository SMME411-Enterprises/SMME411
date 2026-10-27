import React from 'react';
import { Lightbulb, TrendingDown, Award, AlertTriangle, FileText, Target, ArrowRight } from 'lucide-react';
import { Card } from '../ui/Card';

interface ProactiveInsightsProps {
  businessId?: string;
  onNavigateToTab?: (tab: string) => void;
}

export function ProactiveInsights({ businessId = 'b-gugulethu-trader', onNavigateToTab }: ProactiveInsightsProps) {
  const insights = [
    {
      id: '1',
      type: 'warning',
      icon: <TrendingDown className="w-4 h-4 text-amber-400" />,
      bg: 'bg-amber-950/30 border-amber-500/30 text-amber-200',
      text: '📊 Your inventory purchasing costs increased 9% this month. Similar township spazas purchase via Wholesaler B for 12% lower margins.',
      action: 'Compare Wholesale Catalogs',
      tab: 'suppliers'
    },
    {
      id: '2',
      type: 'success',
      icon: <Award className="w-4 h-4 text-emerald-400" />,
      bg: 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200',
      text: '💰 You qualify for Grant X (SEDA SMME Equipment Subsidy). Application closes in 14 days.',
      action: 'Apply for Grant X',
      tab: 'funding'
    },
    {
      id: '3',
      type: 'error',
      icon: <AlertTriangle className="w-4 h-4 text-rose-400" />,
      bg: 'bg-rose-950/30 border-rose-500/30 text-rose-200',
      text: '⚠️ Cash flow projected to tighten next month. Review recurring expense lines to maintain positive liquidity.',
      action: 'View Cash Projections',
      tab: 'analytics'
    },
    {
      id: '4',
      type: 'info',
      icon: <FileText className="w-4 h-4 text-indigo-400" />,
      bg: 'bg-indigo-950/30 border-indigo-500/30 text-indigo-200',
      text: '📋 You haven\'t re-uploaded bank statements in 60 days. Stale statements reduce your Funding Readiness Index by 15%.',
      action: 'Sync Bank Feed',
      tab: 'verification'
    },
    {
      id: '5',
      type: 'purple',
      icon: <Target className="w-4 h-4 text-purple-400" />,
      bg: 'bg-purple-950/30 border-purple-500/30 text-purple-200',
      text: '🎯 Your Trust Score will hit 900 PTS (+15) if you submit your SARS Tax Compliance pin.',
      action: 'Submit SARS Pin',
      tab: 'verification'
    },
  ];

  return (
    <Card radius="2xl" className="shadow-xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-slate-100 tracking-tight">💡 Proactive AI Insights</h3>
        </div>
        <span className="text-xxs font-mono text-slate-400 uppercase tracking-widest">
          {insights.length} Active Intelligence Triggers
        </span>
      </div>

      <div className="space-y-3">
        {insights.map((item) => (
          <div key={item.id} className={`p-4 rounded-xl border ${item.bg} space-y-2`}>
            <div className="flex items-start gap-3">
              <span className="shrink-0 mt-0.5">{item.icon}</span>
              <p className="text-xs font-medium leading-relaxed flex-1">{item.text}</p>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => onNavigateToTab?.(item.tab)}
                className="text-xs font-semibold text-white hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                {item.action} <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
