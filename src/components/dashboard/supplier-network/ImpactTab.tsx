// src/components/dashboard/supplier-network/ImpactTab.tsx
//
// Extracted from SupplierNetwork.tsx -- see PoolsTab.tsx for context.
// Almost entirely static illustrative copy; only the referral
// code/count/copy state comes from the parent.
import React from 'react';
import { Coins } from 'lucide-react';
import { Card } from '../../ui/Card';

interface ImpactTabProps {
  referralCode: string;
  referralCount: number;
  copiedReferral: boolean;
  setCopiedReferral: (value: boolean) => void;
}

export function ImpactTab({ referralCode, referralCount, copiedReferral, setCopiedReferral }: ImpactTabProps) {
  return (
    <div className="space-y-6 animate-fade-in" id="personal-impact-view">

      <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-950/70 border border-indigo-500/20 p-6 rounded-3xl space-y-6">

        <div className="flex items-start gap-4 pb-4 border-b border-indigo-500/10">
          <div className="p-3 bg-amber-500/10 text-amber-500 rounded-2xl shrink-0 animate-bounce">
            <Coins className="w-6 h-6 text-amber-500" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-100 text-base">Personal Impact & Viral Referral Program 💰</h3>
            <p className="text-xxs text-slate-300 mt-1 leading-relaxed">
              Track your collective bargaining milestones and refer nearby SMMEs to gain stablecoin cash incentives.
            </p>
          </div>
        </div>

        {/* BARGAINING POWER GAUGES */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-sans">
          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
            <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Collective Bargaining Limit</span>
            <span className="text-xl font-black text-rose-500 font-mono block">R 2.4 M ZAR</span>
            <span className="text-[9.5px] text-slate-400 block">Total ward volume routed this quarter</span>
          </div>

          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
            <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Your Personal Savings Gain</span>
            <span className="text-xl font-black text-emerald-400 font-mono block">R 87,430 ZAR</span>
            <span className="text-[9.5px] text-slate-400 block">Immediate co-op discount rebates secured</span>
          </div>

          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
            <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Carbon reduction index</span>
            <span className="text-xl font-black text-teal-400 font-mono block">1,200 kg CO2</span>
            <span className="text-[9.5px] text-slate-400 block">From centralized dispatch routing delivery</span>
          </div>

          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
            <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Your Reliability Multiplier</span>
            <span className="text-xl font-black text-amber-400 font-mono block">★ 4.8 / 5.0</span>
            <span className="text-[9.5px] text-indigo-300 font-bold block">Qualifies for 14-days net term</span>
          </div>
        </div>

        {/* VIRAL REFERRAL SYSTEM */}
        <div className="bg-slate-950 border border-slate-900 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2 space-y-3.5">
            <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-extrabold uppercase font-mono">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              <span>Refer and Save (Dynamic Stablecoin Rebates)</span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              Refer a neighboring spaza, bakery, or cafe to South African SMME Hub. Once they contribute to their first Bulk Purchase Pool, you will **instantly lock 3% of their initial saving margin**, paid out in USDC stablecoin or direct municipal cash transfers.
            </p>

            <div className="flex gap-2 text-xxs font-mono text-slate-400 bg-slate-900/60 p-3 rounded-xl border border-slate-900">
              <div className="flex-1">
                <span className="block text-slate-500 uppercase text-[9px]">Your Custom Invite Referral URL:</span>
                <span className="block text-indigo-300 mt-1 select-all">{`https://sasmmehub.co.za/join?ref=${referralCode}`}</span>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`https://sasmmehub.co.za/join?ref=${referralCode}`);
                  setCopiedReferral(true);
                  setTimeout(() => setCopiedReferral(false), 2000);
                }}
                className="px-3.5 py-1 bg-indigo-600 hover:bg-indigo-600 text-white rounded font-bold uppercase cursor-pointer"
              >
                {copiedReferral ? "Copied ✓" : "Copy"}
              </button>
            </div>
          </div>

          <Card radius="xl" padding="none" className="p-4 flex flex-col justify-between gap-3 text-xs font-sans text-center">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Your Referrals Logs</span>
              <div className="text-3xl font-black text-amber-500 font-mono pt-1 h-10">{referralCount}</div>
              <span className="text-[10.5px] text-slate-400 block pb-1">Traders onboarded</span>
            </div>

            <div className="bg-slate-950 p-2 border border-slate-800 rounded text-center text-xxs font-mono">
              <span className="text-slate-500 block">PENDING REBATES:</span>
              <span className="text-emerald-400 font-bold block text-sm">R 0.00 ZAR</span>
            </div>

            <button
              onClick={() => alert("Referral rebate payouts aren't live yet -- there's no wallet integration behind this button. This feature is still in development.")}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 py-1.5 rounded-lg text-xxs uppercase tracking-wider font-extrabold cursor-pointer active:scale-95"
            >
              Withdraw to Wallet
            </button>
          </Card>
        </div>

        {/* COMMUNITY WEEKLY CHALLENGES */}
        <div className="space-y-3 font-sans">
          <span className="text-xs font-black text-indigo-300 block uppercase tracking-wide">Community Consolidated Challenges 🔥</span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">

            <div className="bg-slate-950 p-4 border border-indigo-500/10 rounded-2xl flex justify-between items-start gap-3">
              <div className="space-y-1">
                <span className="font-extrabold text-slate-200 block text-xs">"The Consolidator" Challenge</span>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Invite **5 traders** in your immediate neighborhood to join any bulk wholesale pool.
                </p>
                <div className="pt-2">
                  <span className="text-[10px] text-amber-500 font-bold block font-mono">REWARD: 1 Month Free Platform Premium Fees</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="bg-indigo-950/40 text-indigo-400 text-[9px] font-mono border border-indigo-500/20 px-2 py-0.5 rounded uppercase font-bold">
                  Progress: 3 / 5
                </span>
              </div>
            </div>

            <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex justify-between items-start gap-4">
              <div className="space-y-1">
                <span className="font-extrabold text-slate-200 block text-xs">"Early Bird Special"</span>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Pledge to a newly proposed wholesale pool within **1 hour** of the initial listing.
                </p>
                <div className="pt-2">
                  <span className="text-[10px] text-amber-500 font-bold block font-mono">REWARD: Add 2% extra discount token</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="bg-emerald-900/20 text-emerald-400 text-[9px] font-mono border border-emerald-500/20 px-2 py-0.5 rounded uppercase font-bold">
                  UNLOCKED ✓
                </span>
              </div>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
