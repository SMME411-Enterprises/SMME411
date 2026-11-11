// src/components/dashboard/MasterDashboard.tsx
//
// This used to carry its own mode-switcher UI (6, later 5, buttons) letting
// a user flip between unrelated dashboards from inside any one of its 3
// real mount points (HomePortal's "value" and default "widgets" mounts on
// the home tab, and the "business" mount on the ledger tab) -- so someone
// on the ledger tab could tap "Value & Health" and leave that tab's
// context, duplicating the primary nav HomePortal already provides. The
// `mode` prop now permanently determines what's rendered; there is no way
// to switch away from it. Also dropped DashboardHeader, which rendered its
// own "Welcome, {owner}" banner -- a duplicate of HomePortal's own
// WelcomeMoment banner shown one screen up on every real mount site.
import React, { useState } from 'react';
import { WidgetGrid } from './WidgetGrid';
import { WidgetSelector } from './WidgetSelector';
import * as WidgetLibrary from './widgets';
import { BusinessInfo, SaleItem, InventoryItem } from '../../types';
import { TRUST_SCORE_BASELINE } from '../../lib/score/trustScale';

import { HomeSummaryDashboard } from './HomeSummaryDashboard';
import { ValueDashboard } from './ValueDashboard';
import BusinessDashboard from './BusinessDashboard';
import BookkeepingModule from './BookkeepingModule';
import BusinessPlanBuilder from './BusinessPlanBuilder';
import DistributionChannelsDashboard from './DistributionChannelsDashboard';
import { ProgressTimeline } from '../progress/ProgressTimeline';

export type DashboardMode = 'widgets' | 'home' | 'value' | 'business';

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
}: MasterDashboardProps) {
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

  if (mode === 'home') {
    return (
      <div className="space-y-6">
        <HomeSummaryDashboard
          businessInfo={businessInfo}
          salesList={salesList}
          onNavigateToTab={onNavigateToTab || onAction}
          triggerNotification={triggerNotification as any}
        />
        <ProgressTimeline businessId={businessInfo?.id || ''} />
      </div>
    );
  }

  if (mode === 'value') {
    return (
      <ValueDashboard
        businessInfo={businessInfo}
        onNavigateToTab={onNavigateToTab || onAction}
        triggerNotification={triggerNotification as any}
      />
    );
  }

  if (mode === 'business') {
    return (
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
    );
  }

  return (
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
  );
}

export default MasterDashboard;
