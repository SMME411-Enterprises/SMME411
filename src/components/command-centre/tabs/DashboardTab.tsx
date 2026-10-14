import React from 'react';
import { KpiCard } from '@/components/command-centre/KpiCard';
import { FinancialChart } from '@/components/command-centre/FinancialChart';
import { ProjectTracker } from '@/components/command-centre/ProjectTracker';
import { ActivityFeed } from '@/components/command-centre/ActivityFeed';

export function DashboardTab({ project }: { project: string }) {
  const isHipcastle = project === 'hipcastle';
  const isKasi = project === 'kasi_growth';

  const kpis = isHipcastle
    ? {
        revenue: { value: 412000, target: 450000, change: 16 },
        clients: { value: 68, target: 75, change: 12 },
        growth: { value: 29, target: 30, change: 4 },
        goals: { value: 84, target: 90, change: 7 }
      }
    : isKasi
    ? {
        revenue: { value: 750000, target: 1000000, change: 25 },
        clients: { value: 112, target: 150, change: 18 },
        growth: { value: 34, target: 40, change: 6 },
        goals: { value: 72, target: 85, change: 3 }
      }
    : {
        revenue: { value: 284500, target: 350000, change: 12 },
        clients: { value: 47, target: 60, change: 8 },
        growth: { value: 23, target: 25, change: 2 },
        goals: { value: 67, target: 80, change: 5 }
      };

  const financialData = [
    { month: 'Jan', revenue: 45000, expenses: 28000, profit: 17000 },
    { month: 'Feb', revenue: 52000, expenses: 32000, profit: 20000 },
    { month: 'Mar', revenue: 48000, expenses: 30000, profit: 18000 },
    { month: 'Apr', revenue: 56000, expenses: 34000, profit: 22000 },
    { month: 'May', revenue: 63000, expenses: 36000, profit: 27000 },
    { month: 'Jun', revenue: 68500, expenses: 38000, profit: 30500 }
  ];

  const projects = isHipcastle
    ? [
        { id: 1, name: 'Brand & Portal Overhaul', budget: 140000, spent: 95000, status: 'active' },
        { id: 2, name: 'Agency In-A-Box Client Rollout', budget: 85000, spent: 62000, status: 'active' },
        { id: 3, name: 'B2B Procurement Funnel', budget: 40000, spent: 18000, status: 'pending' }
      ]
    : [
        { id: 1, name: 'SMME411 v78 Launch', budget: 120000, spent: 85000, status: 'active' },
        { id: 2, name: 'WhatsApp Integration', budget: 45000, spent: 30000, status: 'active' },
        { id: 3, name: 'Kazang Rollout', budget: 30000, spent: 12000, status: 'pending' }
      ];

  const activities = [
    { user: 'Thabo', action: 'created a new funding application', time: '2 min ago' },
    { user: 'Nomusa', action: 'completed verification for 3 businesses', time: '15 min ago' },
    { user: 'Sipho', action: 'updated Trust Score algorithm', time: '1 hour ago' },
    { user: 'Lindiwe', action: 'resolved 5 support tickets', time: '2 hours ago' }
  ];

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Revenue"
          value={`R${kpis.revenue.value.toLocaleString()}`}
          target={`R${kpis.revenue.target.toLocaleString()}`}
          change={kpis.revenue.change}
          icon="💰"
        />
        <KpiCard
          title="Clients"
          value={kpis.clients.value}
          target={kpis.clients.target}
          change={kpis.clients.change}
          icon="👥"
        />
        <KpiCard
          title="Growth"
          value={`${kpis.growth.value}%`}
          target={`${kpis.growth.target}%`}
          change={kpis.growth.change}
          icon="📈"
        />
        <KpiCard
          title="Goals Achieved"
          value={`${kpis.goals.value}%`}
          target={`${kpis.goals.target}%`}
          change={kpis.goals.change}
          icon="🎯"
        />
      </div>

      {/* Financial Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <FinancialChart data={financialData} title="Financial Overview" />
        </div>
        <div className="lg:col-span-1">
          <ProjectTracker projects={projects} />
        </div>
      </div>

      {/* Activity Feed */}
      <ActivityFeed activities={activities} />
    </div>
  );
}
