// src/components/dashboard/MasterDashboard.tsx
import React, { useState } from 'react';
import { WidgetGrid } from './WidgetGrid';
import { WidgetSelector } from './WidgetSelector';
import { DashboardHeader } from './DashboardHeader';
import * as WidgetLibrary from './widgets';
import { BusinessInfo, SaleItem, InventoryItem } from '../../types';
import { VISUAL_CONSISTENCY } from '../../lib/design-system/visual-consistency';
import { CLICK_REDUCTION } from '../../lib/ux/click-reduction';
import { TRUST_SCORE_BASELINE } from '../../lib/score/trustScale';

// Sub-dashboards for unified mode switching
import { SimplifiedPrimaryDashboard } from './SimplifiedPrimaryDashboard';
import { ValueDashboard } from './ValueDashboard';
import BusinessDashboard from './BusinessDashboard';
import { MobileDashboard } from './MobileDashboard';
import { WhatsAppFirstDashboard } from './WhatsAppFirstDashboard';
import BookkeepingModule from './BookkeepingModule';
import BusinessPlanBuilder from './BusinessPlanBuilder';
import DistributionChannelsDashboard from './DistributionChannelsDashboard';
import { ProgressTimeline } from '../progress/ProgressTimeline';

export type DashboardMode = 'widgets' | 'simplified' | 'value' | 'business' | 'mobile' | 'whatsapp';

export interface MasterDashboardProps {
  mode?: DashboardMode;
  businessInfo?: BusinessInfo | any;
  salesList?: SaleItem[];
  inventoryList?: InventoryItem[];
  onLogSale?: (item: string, qty: number, price: number, type: string) => void;
  onDeleteSale?: (id: string, item: string, qty: number) => void;
  onAction?: (actionName: string) => void;
  onNavigateToTab?: (tab: string) => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info' | 'error') => void;
  onRefresh?: () => void;
}

export function MasterDashboard({
  mode = 'widgets',
  businessInfo,
  salesList = [],
  inventoryList = [],
  onLogSale = () => {},
  onDeleteSale = () => {},
  onAction,
  onNavigateToTab,
  triggerNotification,
  onRefresh
}: MasterDashboardProps) {
  const [activeMode, setActiveMode] = useState<DashboardMode>(mode);
  const [widgets, setWidgets] = useState<any[]>([
    { id: 'business-health', title: 'Business Health', component: WidgetLibrary.BusinessHealthWidget },
    { id: 'trust-score', title: 'Trust Score', component: WidgetLibrary.TrustScoreWidget },
    { id: 'funding-status', title: 'Funding Status', component: WidgetLibrary.FundingStatusWidget },
    { id: 'recent-activity', title: 'Recent Activity', component: WidgetLibrary.RecentActivityWidget },
    { id: 'recommendations', title: 'Recommendations', component: WidgetLibrary.RecommendationsWidget },
    { id: 'compliance-status', title: 'Compliance Status', component: WidgetLibrary.ComplianceWidget },
  ]);

  const handleAddWidget = (newWidget: { id: string; title: string; component: React.ComponentType<any> }) => {
    if (widgets.some(w => w.id === newWidget.id)) return;
    setWidgets([...widgets, newWidget]);
  };

  const handleRemoveWidget = (id: string) => {
    setWidgets(widgets.filter(w => w.id !== id));
  };

  const modes: { id: DashboardMode; label: string; icon: string }[] = [
    { id: 'widgets', label: 'Custom Widget Grid', icon: '🧩' },
    { id: 'value', label: 'Value & Health', icon: '📊' },
    { id: 'simplified', label: '6-Pillar Hub', icon: '🎯' },
    { id: 'business', label: 'Sales & Inventory', icon: '💼' },
    { id: 'whatsapp', label: 'WhatsApp Console', icon: '💬' },
    { id: 'mobile', label: 'Mobile View', icon: '📱' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <DashboardHeader businessInfo={businessInfo} onRefresh={onRefresh} />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Navigation Mode Switcher Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between bg-slate-900 border border-slate-800 p-2 rounded-2xl gap-3">
          <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {modes.map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveMode(m.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer select-none ${
                  activeMode === m.id
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-100 hover:bg-slate-800/80'
                }`}
              >
                <span>{m.icon}</span>
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1 rounded-full hidden lg:inline-block shrink-0">
            {CLICK_REDUCTION.quickActions.length} Quick Actions Active • {VISUAL_CONSISTENCY.buttons.primary ? 'Standardized UI' : 'Custom'}
          </span>
        </div>

        {/* Dynamic Mode Rendering */}
        {activeMode === 'simplified' && (
          <div className="space-y-6">
            <SimplifiedPrimaryDashboard
              user={{
                name: businessInfo?.owner || businessInfo?.name || 'Your Business',
                trustScore: businessInfo?.trustScore || TRUST_SCORE_BASELINE,
                sales: salesList.length > 0 ? `R${salesList.reduce((sum: number, s: any) => sum + (s.price * s.quantity), 0).toFixed(2)}` : undefined,
              }}
            />
            <ProgressTimeline businessId={businessInfo?.id || ''} />
          </div>
        )}

        {activeMode === 'value' && (
          <ValueDashboard
            businessInfo={businessInfo}
            onNavigateToTab={onNavigateToTab || onAction}
            triggerNotification={triggerNotification as any}
          />
        )}

        {activeMode === 'business' && (
          <div className="space-y-6">
            <BusinessDashboard
              businessInfo={businessInfo || {
                name: '',
                owner: '',
                location: '',
                registered: false,
                cipcNumber: '',
                beeLevel: '',
                vatRegistered: false,
                established: '',
                employees: 0,
                trustScore: TRUST_SCORE_BASELINE,
                stage: 'informal',
                bankAccountOpened: false,
                monthlyRevenue: 0,
                hasSLA: false,
                permitStatus: 'none'
              }}
              salesList={salesList}
              inventoryList={inventoryList}
              onLogSale={onLogSale}
              onDeleteSale={onDeleteSale}
            />
            <DistributionChannelsDashboard />
            <BookkeepingModule triggerNotification={triggerNotification as any} />
            <BusinessPlanBuilder businessInfo={businessInfo} triggerNotification={triggerNotification as any} />
          </div>
        )}

        {activeMode === 'whatsapp' && (
          <WhatsAppFirstDashboard
            businessInfo={businessInfo}
            triggerNotification={triggerNotification as any}
          />
        )}

        {activeMode === 'mobile' && (
          <MobileDashboard businessInfo={businessInfo} onNavigateToTab={onNavigateToTab || onAction} />
        )}

        {activeMode === 'widgets' && (
          <>
            <WidgetSelector 
              onAddWidget={handleAddWidget} 
              activeWidgetIds={widgets.map(w => w.id)} 
            />
            <WidgetGrid
              widgets={widgets}
              onRemoveWidget={handleRemoveWidget}
              businessInfo={businessInfo}
              salesList={salesList}
              onAction={onAction}
            />
          </>
        )}
      </div>
    </div>
  );
}

export default MasterDashboard;
