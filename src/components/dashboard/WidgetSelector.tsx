// src/components/dashboard/WidgetSelector.tsx
import React, { useState } from 'react';
import { Plus, Sliders, Check } from 'lucide-react';
import * as WidgetLibrary from './widgets';
import { Card } from '../ui/Card';

interface WidgetTemplate {
  id: string;
  title: string;
  component: React.ComponentType<any>;
  description: string;
}

interface WidgetSelectorProps {
  onAddWidget: (widget: { id: string; title: string; component: React.ComponentType<any> }) => void;
  activeWidgetIds: string[];
}

export function WidgetSelector({ onAddWidget, activeWidgetIds }: WidgetSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const availableTemplates: WidgetTemplate[] = [
    { id: 'business-health', title: 'Business Health', component: WidgetLibrary.BusinessHealthWidget, description: 'EBITDA, sales counts, daily cash' },
    { id: 'trust-score', title: 'Trust Score', component: WidgetLibrary.TrustScoreWidget, description: 'Dynamic rating from the Trust System' },
    { id: 'funding-status', title: 'Funding Status', component: WidgetLibrary.FundingStatusWidget, description: 'Match rates and credit readiness' },
    { id: 'recent-activity', title: 'Recent Activity', component: WidgetLibrary.RecentActivityWidget, description: 'Live cashier transaction receipts' },
    { id: 'recommendations', title: 'Recommendations', component: WidgetLibrary.RecommendationsWidget, description: 'AI business suggestions' },
    { id: 'compliance-status', title: 'Compliance Status', component: WidgetLibrary.ComplianceWidget, description: 'SARS tax and B-BBEE verification' },
    { id: 'revenue-insights', title: 'Revenue Insights', component: WidgetLibrary.RevenueWidget, description: 'Detailed aggregate balance ledger' },
    { id: 'business-forecast', title: 'Business Forecast', component: WidgetLibrary.GrowthWidget, description: 'Growth forecast projection models' },
    { id: 'team-profile', title: 'Team Profile', component: WidgetLibrary.TeamWidget, description: 'Employment headcount, payroll' },
    { id: 'suppliers-network', title: 'Partner Network', component: WidgetLibrary.SuppliersWidget, description: 'Bulk discount partner integrations' },
    { id: 'customers-crm', title: 'Find Businesses', component: WidgetLibrary.CustomersWidget, description: 'Repeat buyer and directory summary' },
    { id: 'learn-training', title: 'Learn Academy', component: WidgetLibrary.TrainingWidget, description: 'Financial and tax masterclass schedules' },
  ];

  const handleAdd = (template: WidgetTemplate) => {
    onAddWidget({
      id: template.id,
      title: template.title,
      component: template.component
    });
  };

  return (
    <div className="relative z-20">
      <Card radius="xl" padding="sm" className="flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-indigo-400" />
          <div>
            <h4 className="text-xs font-black text-slate-100 uppercase tracking-wider">Customize Workspace Dashboard</h4>
            <p className="text-[10px] text-slate-400 mt-0.5">Toggle widgets to arrange your primary operational overview.</p>
          </div>
        </div>

        <button
          onClick={() => setIsOpen(!isOpen)}
          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xxs font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Toggle Widgets
        </button>
      </Card>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-full sm:w-96 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl p-4 max-h-96 overflow-y-auto animate-fade-in z-30">
          <h5 className="text-xxs font-black text-slate-400 uppercase tracking-wider border-b border-slate-900 pb-2 mb-3">
            Available Widget Templates
          </h5>
          <div className="space-y-2">
            {availableTemplates.map((tpl) => {
              const isActive = activeWidgetIds.includes(tpl.id);
              return (
                <div 
                  key={tpl.id}
                  className="flex items-center justify-between gap-3 p-2 rounded-lg border border-slate-900 bg-slate-900/40 hover:bg-slate-900 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <span className="text-xxs font-black text-slate-100 block truncate">{tpl.title}</span>
                    <span className="text-[9px] text-slate-500 block truncate">{tpl.description}</span>
                  </div>
                  
                  {isActive ? (
                    <span className="p-1 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px]" title="Active in dashboard">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <button
                      onClick={() => handleAdd(tpl)}
                      className="px-2 py-1 bg-slate-950 hover:bg-indigo-600 hover:text-slate-950 text-indigo-400 border border-slate-800 hover:border-indigo-500 rounded text-[9px] font-mono font-bold uppercase transition-all cursor-pointer"
                    >
                      Add +
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default WidgetSelector;
