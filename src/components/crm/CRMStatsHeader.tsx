// src/components/crm/CRMStatsHeader.tsx
import React from 'react';
import { 
  Users, 
  DollarSign, 
  TrendingUp, 
  ShieldCheck, 
  AlertTriangle, 
  UserPlus, 
  PlusCircle, 
  Send, 
  FileText,
  Download,
  Sparkles
} from 'lucide-react';
import { CRMMetrics } from '../../types/crm';
import { Card } from '../ui/Card';

interface CRMStatsHeaderProps {
  metrics: CRMMetrics;
  onOpenAddContact: () => void;
  onOpenAddDeal: () => void;
  onOpenOutreach: () => void;
  onOpenQuoteGenerator: () => void;
  onExportData: () => void;
}

export function CRMStatsHeader({
  metrics,
  onOpenAddContact,
  onOpenAddDeal,
  onOpenOutreach,
  onOpenQuoteGenerator,
  onExportData
}: CRMStatsHeaderProps) {
  return (
    <Card radius="2xl" padding="none" className="p-5 shadow-xl space-y-5">
      {/* Top Banner & Action Row */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-mono text-xs uppercase tracking-wider mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Township Enterprise CRM & Stakeholder Engine</span>
            <span className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded-full text-[10px] font-bold">
              POPIA Compliant
            </span>
          </div>
          <h1 className="text-2xl font-bold font-sans text-slate-100 flex items-center gap-2.5">
            Customer Relationships & Sales Pipeline
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Orchestrate retail buyers, wholesale clients, FMCG distributors, and grant funders in a unified offline-resilient portal.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 self-stretch lg:self-auto">
          <button
            onClick={onOpenAddContact}
            className="flex-1 sm:flex-none px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold font-mono rounded-xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-600/20 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Contact</span>
          </button>
          
          <button
            onClick={onOpenAddDeal}
            className="flex-1 sm:flex-none px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold font-mono rounded-xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/20 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Deal</span>
          </button>

          <button
            onClick={onOpenOutreach}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-slate-100 border border-slate-700 text-xs font-bold font-mono rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-emerald-400" />
            <span>Broadcast</span>
          </button>

          <button
            onClick={onOpenQuoteGenerator}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-slate-100 border border-slate-700 text-xs font-bold font-mono rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-amber-400" />
            <span>Quote</span>
          </button>

          <button
            onClick={onExportData}
            title="Export CRM Contacts & Deals to JSON/CSV"
            className="p-2 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 rounded-xl transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Contacts */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-mono uppercase font-bold tracking-wider">Contacts</span>
            <Users className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="text-xl font-black text-slate-100 font-mono">
            {metrics.totalContacts}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1 font-mono">
            <span>{metrics.wholesaleClients} B2B</span>
            <span>•</span>
            <span>{metrics.retailCustomers} Shoppers</span>
          </div>
        </div>

        {/* Active Pipeline Deals */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-mono uppercase font-bold tracking-wider">Active Deals</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-xl font-black text-slate-100 font-mono">
            {metrics.activeDealsCount}
          </div>
          <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
            Avg: R{metrics.averageDealSize.toLocaleString()}
          </div>
        </div>

        {/* Total Pipeline Value */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-mono uppercase font-bold tracking-wider">Pipeline Value</span>
            <DollarSign className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-xl font-black text-amber-300 font-mono">
            R{metrics.totalPipelineValue.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
            Weighted: R{Math.round(metrics.weightedPipelineValue).toLocaleString()}
          </div>
        </div>

        {/* Closed Won Revenue */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-mono uppercase font-bold tracking-wider">Won Revenue</span>
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="text-xl font-black text-emerald-400 font-mono">
            R{metrics.closedWonRevenue.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
            {metrics.customerRetentionRate}% Retention
          </div>
        </div>

        {/* POPIA Consent Rate */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-mono uppercase font-bold tracking-wider">POPIA Consent</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-xl font-black text-slate-100 font-mono">
            {metrics.popiaConsentRate}%
          </div>
          <div className={`text-[10px] mt-0.5 font-mono ${metrics.popiaConsentRate >= 100 ? 'text-emerald-400' : 'text-amber-400'}`}>
            {metrics.popiaConsentRate >= 100 ? 'Full Compliance' : 'Consent Outstanding'}
          </div>
        </div>

        {/* Churn Risk */}
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-mono uppercase font-bold tracking-wider">At-Risk Clients</span>
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-xl font-black text-rose-400 font-mono">
            {metrics.churnRiskCount}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
            {metrics.highValueVIPCount} VIP Accounts
          </div>
        </div>
      </div>
    </Card>
  );
}

export default CRMStatsHeader;
