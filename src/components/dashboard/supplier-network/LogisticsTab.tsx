// src/components/dashboard/supplier-network/LogisticsTab.tsx
//
// Extracted from SupplierNetwork.tsx -- see PoolsTab.tsx for context.
// No real GPS/fleet tracking integration exists anywhere in this
// codebase -- the "dispatch preview" below is an animated, illustrative
// progress bar, not a real truck position feed (see its own inline
// disclosure).
import React from 'react';
import { Truck } from 'lucide-react';

interface LogisticsTabProps {
  splitDistKm: number;
  setSplitDistKm: (value: number) => void;
  isTrackingLive: boolean;
  setIsTrackingLive: (value: boolean) => void;
  gpsProgress: number;
  setGpsProgress: (value: number) => void;
}

export function LogisticsTab({ splitDistKm, setSplitDistKm, isTrackingLive, setIsTrackingLive, gpsProgress, setGpsProgress }: LogisticsTabProps) {
  return (
    <div className="space-y-6 animate-fade-in" id="logistics-view">

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-6 relative overflow-hidden" id="logistics-control-room">

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-800">
          <div className="space-y-1">
            <span className="bg-sky-500/10 text-sky-400 border border-sky-500/30 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider block w-fit">Central Logistics Hub</span>
            <h3 className="text-sm font-black text-slate-100 flex items-center gap-2">
              <Truck className="w-5 h-5 text-indigo-400" />
              Central Direct-to-Shop Consolidated Deliveries
            </h3>
            <p className="text-xxs text-slate-400 font-sans">
              Consolidating cargo routes yields lower delivery costs and decreases municipal truck traffic congestion.
            </p>
          </div>
        </div>

        {/* SEAMLESS LOGISTICS ESTIMATOR */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5" id="split-shipping-estimations">

          <div className="space-y-4 font-sans text-xs">
            <span className="text-[9.5px] text-sky-400 font-black uppercase font-mono tracking-widest block">Consolidated Shipping Calculator</span>

            <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div className="space-y-1">
                <div className="flex justify-between font-mono text-[10px] text-slate-400">
                  <span>Proximity Distance to Gugulethu Hub:</span>
                  <span className="font-bold text-slate-100">{splitDistKm} km</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="25"
                  step="0.1"
                  value={splitDistKm}
                  onChange={e => setSplitDistKm(Number(e.target.value))}
                  className="w-full text-indigo-600 bg-slate-900 cursor-pointer accent-blue-500"
                />
              </div>

              <div className="space-y-1.5 font-mono text-[10px] border-t border-slate-900 pt-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">Combined Base Carriage Delivery Charge:</span>
                  <span className="text-slate-300">R 450.00 ZAR</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cooperative Split count:</span>
                  <span className="text-slate-300">7 Active Spazas</span>
                </div>
                <div className="flex justify-between font-bold border-t border-slate-900 pt-2 text-[10.5px]">
                  <span className="text-indigo-400 font-sans font-extrabold uppercase">Your Consolidated Pro-Rata Fee:</span>
                  <span className="text-emerald-400">R {(450 / 7 + splitDistKm * 4).toFixed(2)} ZAR</span>
                </div>
                <div className="text-[8.5px] italic text-slate-500 pt-0.5 animate-pulse text-right">
                  (Saved R {(450 - (450/7 + splitDistKm*4)).toFixed(0)} relative to individual dispatch courier!)
                </div>
              </div>
            </div>

            {/* Warehouse details */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <span className="text-[10px] font-bold text-slate-300 uppercase block font-mono">Nearest Consolidated Warehouse Depots:</span>
              <div className="space-y-1.5 text-xxs font-mono text-slate-400">
                <div className="flex justify-between">
                  <span>Nearest Depository Hub:</span>
                  <span className="text-slate-200">Gugulethu Central Ward Depot (Sect 4)</span>
                </div>
                <div className="flex justify-between">
                  <span>Direct Pickup Window hours:</span>
                  <span className="text-slate-200">08:00 - 18:00 Weekdays</span>
                </div>
                <div className="flex justify-between">
                  <span>Assigned Depot Storage fee basis:</span>
                  <span className="text-slate-200">FREE for first 24 hrs, then R25/m³ day</span>
                </div>
              </div>
            </div>
          </div>

          {/* No real GPS/fleet tracking integration exists anywhere in
              this codebase -- this block always was, and remains, a
              locally-animated progress bar with invented driver/plate/
              coordinate details. It now says so plainly (matching the
              "Illustrative" disclosure pattern used elsewhere, e.g.
              NetworkInsights.tsx, CohortMetrics.tsx) instead of
              labeling its own start button "Real-time GPS Tracker". */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between gap-4 font-mono text-[10.5px]">

            <div className="space-y-2">
              <span className="text-[9.5px] text-sky-400 font-black block uppercase tracking-widest leading-none">Dispatch Road-Routing Preview (Illustrative Demo)</span>
              <span className="text-slate-400 block font-normal leading-normal font-sans text-xxs">
                No real GPS or fleet-tracking integration is connected yet -- this is an animated example of what a live delivery tracker could show, not an actual truck's position.
              </span>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2 relative">
                <div className="flex justify-between text-[10px] pb-1 border-b border-indigo-950/40">
                  <span className="text-slate-500">Example Driver Agent:</span>
                  <span className="text-slate-200">Co-op Courier Hub Driver</span>
                </div>
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-500">Example Truck Plate:</span>
                  <span className="text-slate-200 font-bold">Not yet assigned</span>
                </div>

                {/* Animated example progress bar -- not a real position feed */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex justify-between text-[9px] text-slate-500">
                    <span>Wholesaler Pickup</span>
                    <span>Delivered</span>
                  </div>

                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800 relative flex items-center">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-1000"
                      style={{ width: `${gpsProgress}%` }}
                    />
                    {/* Pulse dot moving along the progress */}
                    <div
                      className="w-3 h-3 rounded-full bg-indigo-400 absolute border border-white animate-pulse"
                      style={{ left: `calc(${gpsProgress}% - 6px)` }}
                    />
                  </div>

                  <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                    <span>No live coordinates connected</span>
                    <span>Example Ward Depot</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 space-y-1.5">
              <button
                onClick={() => {
                  setIsTrackingLive(!isTrackingLive);
                  if (!isTrackingLive) setGpsProgress(35);
                }}
                className={`w-full py-2 rounded-xl text-xxs font-extrabold uppercase tracking-widest text-center cursor-pointer transition-all ${isTrackingLive ? 'bg-red-950 text-red-400 border border-red-500/30' : 'bg-sky-600 hover:bg-sky-600 border border-sky-500 text-white'}`}
              >
                {isTrackingLive ? '⏸ Stop Illustrative Preview' : '▶ Play Illustrative Delivery Preview'}
              </button>
              <p className="text-[8px] text-slate-500 font-sans text-center">Illustrative animation only -- not a real-time GPS feed.</p>
            </div>
          </div>

        </div>

        {/* 10. MACRO-ECONOMIC IMPACT WORKSPACE METRICS */}
        <div className="space-y-3 font-sans border-t border-slate-800 pt-5">
          <span className="text-xs font-black text-slate-200 block uppercase">Macro-Economic Township Ecosystem Metrics (Investor Portal)</span>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5 text-center leading-normal select-none">
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
              <span className="text-[8.5px] uppercase text-slate-500 block">Total Jobs Supported</span>
              <span className="text-sm font-extrabold text-blue-400 block mt-1">847 Jobs</span>
              <span className="text-[7.5px] text-slate-500 block text-center">Spazas & co-op logistics</span>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
              <span className="text-[8.5px] uppercase text-slate-500 block">Survival Multiplier</span>
              <span className="text-sm font-extrabold text-emerald-400 block mt-1">+34% Growth</span>
              <span className="text-[7.5px] text-slate-500 block text-center">Relative to Year 1 spaza curve</span>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
              <span className="text-[8.5px] uppercase text-slate-500 block">Township Capital Circulated</span>
              <span className="text-sm font-extrabold text-teal-400 block mt-1">R 4.2 M ZAR</span>
              <span className="text-[7.5px] text-slate-500 block text-center">Ecosystem cash retention</span>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
              <span className="text-[8.5px] uppercase text-slate-500 block">CO2 Emissions Saved</span>
              <span className="text-sm font-extrabold text-sky-400 block mt-1">3,200 kg CO2</span>
              <span className="text-[7.5px] text-slate-500 block text-center">Central container routes</span>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
              <span className="text-[8.5px] uppercase text-slate-500 block">Consolidated Trips Saved</span>
              <span className="text-sm font-extrabold text-amber-500 block mt-1">1,240 Freight Trips</span>
              <span className="text-[7.5px] text-slate-500 block text-center">Reduced heavy truck metrics</span>
            </div>
          </div>

          {/* 12. PREDICTIVE ANALYTICS SECTION */}
          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-3 font-mono text-xxs">
            <div className="space-y-1 text-left">
              <span className="text-indigo-400 font-extrabold uppercase text-[9px] block">🤖 Dynamic ML Predictive Probability Module</span>
              <p className="text-slate-400 leading-normal font-sans">
                Our local regressions analyze pool closing rates. Current maize pool has a **92% probability** of reaching full co-op target, with **67% of remaining participants** projected to pledge within the next 24 hours.
              </p>
            </div>
            <div className="p-2.5 bg-indigo-950/30 border border-indigo-500/20 text-indigo-300 rounded-xl text-center shrink-0">
              <span className="block text-[8px] text-slate-500">ML PROBABILITY INDEX:</span>
              <span className="block text-sm font-black text-emerald-400 font-mono">92% SUCCESS RATE</span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
