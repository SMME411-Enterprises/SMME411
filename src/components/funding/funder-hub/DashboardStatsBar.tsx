// src/components/funding/funder-hub/DashboardStatsBar.tsx
//
// Extracted from FunderHub.tsx -- see OnboardingWizard.tsx for context
// on this split. Pure presentation over values the parent derives from
// real Supabase rows.
import React from 'react';
import { SlidersHorizontal, Banknote, TrendingUp, Clock } from 'lucide-react';
import { Card } from '../../ui/Card';

interface DashboardStatsBarProps {
  pendingCount: number;
  outstandingSum: number;
  activeLoanCount: number;
  totalRepaidSum: number;
}

export function DashboardStatsBar({ pendingCount, outstandingSum, activeLoanCount, totalRepaidSum }: DashboardStatsBarProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
      <Card radius="2xl" padding="sm" className="space-y-1 shadow-md">
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">Ready Opportunities</span>
          <SlidersHorizontal className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
        </div>
        <strong className="text-2xl text-slate-100 font-black block font-mono">
          {pendingCount} SMMES
        </strong>
        <span className="text-[10px] text-slate-400 block font-sans">Vetted & pending underwriting</span>
      </Card>

      <Card radius="2xl" padding="sm" className="space-y-1 shadow-md">
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">Active Outstanding</span>
          <Banknote className="w-3.5 h-3.5 text-emerald-400" />
        </div>
        <strong className="text-2xl text-slate-100 font-black block font-mono">
          R {outstandingSum.toLocaleString()}
        </strong>
        <span className="text-[10px] text-slate-400 block font-sans">Accumulated active capital</span>
      </Card>

      <Card radius="2xl" padding="sm" className="space-y-1 shadow-md">
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">SMME Portfolio Success</span>
          <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
        </div>
        <strong className="text-2xl text-slate-100 font-black block font-mono">
          {activeLoanCount} Loans
        </strong>
        <span className="text-[10px] text-slate-400 block font-sans">Disbursed with active schedules</span>
      </Card>

      <Card radius="2xl" padding="sm" className="space-y-1 shadow-md">
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">Success Fees Paid</span>
          <Clock className="w-3.5 h-3.5 text-pink-400" />
        </div>
        <strong className="text-2xl text-emerald-400 font-black block font-mono">
          R {totalRepaidSum.toLocaleString()}
        </strong>
        <span className="text-[10px] text-slate-400 block font-sans">Success revenue shares</span>
      </Card>
    </div>
  );
}
