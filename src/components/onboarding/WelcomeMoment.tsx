// src/components/onboarding/WelcomeMoment.tsx
import React, { useEffect, useState } from 'react';
import { Award, ShieldCheck, ArrowRight, CheckCircle2, Sparkles, Building2, PhoneCall, CreditCard } from 'lucide-react';

export interface WelcomeMomentProps {
  user?: {
    firstName?: string;
    lastName?: string;
    province?: string;
    trustScore?: number;
  };
  onNavigate?: (action: string) => void;
}

export function WelcomeMoment({ user, onNavigate }: WelcomeMomentProps) {
  const [stats, setStats] = useState({
    totalEntrepreneurs: 14250,
    provinceRank: 12,
    provinceCount: 1840,
  });

  const firstName = user?.firstName || 'Thokozani';
  const province = user?.province || 'Western Cape';
  const trustScore = user?.trustScore || 412;

  useEffect(() => {
    // Dynamically query platform counts if available
    fetch('/api/business/search')
      .then((res) => res.json())
      .then((data) => {
        if (data.count) {
          setStats((prev) => ({
            ...prev,
            totalEntrepreneurs: 14250 + data.count,
          }));
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="relative overflow-hidden p-6 md:p-8 bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 rounded-2xl text-white border border-indigo-500/30 shadow-2xl">
      <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      
      <div className="relative z-10">
        <div className="flex items-center gap-3 text-amber-400 font-mono text-xs uppercase tracking-wider mb-2">
          <Sparkles className="w-4 h-4 animate-spin" />
          <span>Ecosystem Onboarding</span>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold font-sans tracking-tight">
              Welcome to SMME411, {firstName}! 🎉
            </h1>
            <p className="text-slate-300 text-sm md:text-base mt-1">
              You are officially enterprise <span className="font-mono font-semibold text-indigo-300">#{stats.totalEntrepreneurs.toLocaleString()}</span> registered in {province}.
            </p>
          </div>
          
          <div className="flex items-center gap-2 bg-indigo-950/80 px-4 py-2 rounded-xl border border-indigo-500/30 text-xs font-mono text-indigo-200">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Rank #{stats.provinceRank} in {province}</span>
          </div>
        </div>

        <div className="mt-6 bg-slate-900/80 backdrop-blur-md rounded-xl p-5 border border-indigo-500/20">
          <div className="flex items-center justify-between gap-4 mb-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-lg font-bold font-mono text-indigo-300">
                {trustScore}
              </div>
              <div>
                <div className="text-xs text-slate-400 font-medium">Business Trust DNA Score</div>
                <div className="text-sm font-semibold text-white">Tier: Bronze → Target 500+ (Silver)</div>
              </div>
            </div>
            <span className="text-xs font-mono text-indigo-400">{(trustScore / 10).toFixed(0)}%</span>
          </div>

          <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-indigo-500 via-amber-400 to-emerald-400 h-full rounded-full transition-all duration-1000"
              style={{ width: `${Math.min(100, (trustScore / 1000) * 100)}%` }}
            />
          </div>

          <p className="text-xs text-slate-300 mt-3 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            ⚡ Complete these 3 high-impact steps today to reach 500+ score:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3">
            <button
              onClick={() => onNavigate?.('verify/phone')}
              className="flex items-center justify-between px-3.5 py-2.5 bg-slate-800/90 hover:bg-slate-700/80 border border-slate-700/60 rounded-lg text-xs font-medium text-slate-200 hover:text-white transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-indigo-400" />
                <span>Verify Phone</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-500/30">+50 pts</span>
            </button>

            <button
              onClick={() => onNavigate?.('business/add')}
              className="flex items-center justify-between px-3.5 py-2.5 bg-slate-800/90 hover:bg-slate-700/80 border border-slate-700/60 rounded-lg text-xs font-medium text-slate-200 hover:text-white transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                <span>CIPC Verification</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-500/30">+100 pts</span>
            </button>

            <button
              onClick={() => onNavigate?.('banking/connect')}
              className="flex items-center justify-between px-3.5 py-2.5 bg-slate-800/90 hover:bg-slate-700/80 border border-slate-700/60 rounded-lg text-xs font-medium text-slate-200 hover:text-white transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-2">
                <CreditCard className="w-3.5 h-3.5 text-indigo-400" />
                <span>Connect Bank</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-500/30">+150 pts</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
