// src/components/dashboard/MobileDashboard.tsx
import React, { useState } from 'react';
import { MobileContainer, MobileGrid } from '@/components/layout/MobileContainer';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import TrustBadge from '@/components/trust/TrustBadge';
import {
  TrendingUp,
  Award,
  Wallet,
  Building,
  Users,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';

export function MobileDashboard() {
  const [refreshing, setRefreshing] = useState(false);
  
  const stats = [
    { label: 'Trust Score', value: '785', change: '+12%', icon: Award },
    { label: 'Funding Readiness', value: '68%', change: '+8%', icon: TrendingUp },
    { label: 'Passport Status', value: 'Gold', change: '↑', icon: Wallet },
  ];
  
  const quickActions = [
    { label: 'View Directory', icon: Building, href: '/directory' },
    { label: 'Check Funding', icon: Users, href: '/funding' },
    { label: 'Update Profile', icon: RefreshCw, href: '/profile' },
  ];
  
  return (
    <MobileContainer className="pb-20">
      {/* Header */}
      <div className="py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-slate-100">Dashboard</h1>
            <p className="text-sm text-slate-400 font-medium">Welcome back, Sipho</p>
          </div>
          <TrustBadge level="GOLD" trustScore={785} size="sm" />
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
              <span className="text-xxs font-mono font-bold text-emerald-400">{stat.change}</span>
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
                className="flex flex-col items-center p-4 bg-slate-900 rounded-xl border border-slate-800 hover:border-slate-700 transition"
              >
                <Icon className="w-6 h-6 text-indigo-400 mb-2" />
                <span className="text-xs font-semibold text-slate-200">{action.label}</span>
              </button>
            );
          })}
        </MobileGrid>
      </div>
      
      {/* Recent Activity */}
      <div className="mt-6">
        <h2 className="text-base font-bold text-slate-100 mb-3">Recent Activity</h2>
        <Card padding="md" className="bg-slate-900 border-slate-800">
          <div className="space-y-4">
            {[1, 2, 3].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-2 h-2 bg-emerald-400 rounded-full" />
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-200">
                    Trust score updated to 785
                  </p>
                  <p className="text-[10px] text-slate-500 font-mono">2 hours ago</p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </MobileContainer>
  );
}
export default MobileDashboard;
