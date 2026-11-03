// src/components/dashboard/MobileDashboard.tsx
import React from 'react';
import { MobileContainer, MobileGrid } from '@/components/layout/MobileContainer';
import { Card } from '@/components/ui/Card';
import TrustBadge from '@/components/trust/TrustBadge';
import { TRUST_SCORE_BASELINE, getTrustTier, trustScorePercent } from '../../lib/score/trustScale';
import {
  TrendingUp,
  Award,
  Wallet,
  Building,
  Landmark,
  ShieldCheck,
} from 'lucide-react';

interface MobileDashboardProps {
  businessInfo?: { owner?: string; name?: string; trustScore?: number } | any;
  onNavigateToTab?: (tab: string) => void;
}

export function MobileDashboard({ businessInfo, onNavigateToTab }: MobileDashboardProps) {
  const trustScore = typeof businessInfo?.trustScore === 'number' ? businessInfo.trustScore : TRUST_SCORE_BASELINE;
  const tier = getTrustTier(trustScore);

  const stats = [
    { label: 'Trust Score', value: `${trustScore} / 1000`, icon: Award },
    { label: 'Trust Tier', value: tier.name, icon: TrendingUp },
    { label: 'Percentile', value: `${trustScorePercent(trustScore)}%`, icon: Wallet },
  ];

  const quickActions = [
    { label: 'View Directory', icon: Building, tab: 'directory_search' },
    { label: 'Check Funding', icon: Landmark, tab: 'funding' },
    { label: 'Trust Centre', icon: ShieldCheck, tab: 'trust_centre' },
  ];

  return (
    <MobileContainer className="pb-20">
      {/* Header */}
      <div className="py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-slate-100">Dashboard</h1>
            <p className="text-sm text-slate-400 font-medium">Welcome back, {businessInfo?.owner || businessInfo?.name || 'Your Business'}</p>
          </div>
          <TrustBadge level={tier.name.toUpperCase()} trustScore={trustScore} size="sm" />
        </div>
      </div>

      {/* Stats Grid */}
      <MobileGrid cols={3} gap={3}>
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} padding="sm" className="text-center bg-slate-900 border-slate-800">
              <Icon className="w-5 h-5 text-indigo-400 mx-auto mb-1" />
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{stat.label}</p>
              <p className="text-lg font-black text-slate-100 mt-0.5">{stat.value}</p>
            </Card>
          );
        })}
      </MobileGrid>

      {/* Quick Actions */}
      <div className="mt-6">
        <h2 className="text-base font-bold text-slate-100 mb-3">Quick Actions</h2>
        <MobileGrid cols={3} gap={3}>
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                onClick={() => onNavigateToTab?.(action.tab)}
                className="flex flex-col items-center p-4 bg-slate-900 rounded-xl border border-slate-800 hover:border-slate-700 transition cursor-pointer"
              >
                <Icon className="w-6 h-6 text-indigo-400 mb-2" />
                <span className="text-xs font-semibold text-slate-200">{action.label}</span>
              </button>
            );
          })}
        </MobileGrid>
      </div>
    </MobileContainer>
  );
}
export default MobileDashboard;
