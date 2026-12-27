import React from 'react';
import { ShieldCheck, AlertTriangle, Lightbulb, Flame } from 'lucide-react';
import { Card } from '../ui/Card';

export interface SWOTData {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

export interface SWOTAnalysisProps {
  swot: SWOTData;
}

export function SWOTAnalysis({ swot }: SWOTAnalysisProps) {
  return (
    <Card radius="xl" padding="none" className="shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-base text-white light:text-slate-900">Township SWOT Matrix</h3>
        <span className="text-xs font-mono text-slate-400">Strategic Positioning</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        {/* Strengths */}
        <div className="p-3.5 rounded-xl bg-emerald-950/20 light:bg-emerald-50/50 border border-emerald-900/40 light:border-emerald-200/60">
          <div className="flex items-center gap-1.5 font-bold text-emerald-400 light:text-emerald-700 mb-2">
            <ShieldCheck className="w-4 h-4" />
            Strengths
          </div>
          <ul className="space-y-1.5 text-slate-300">
            {swot.strengths.map((s, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-emerald-500 font-bold">•</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Weaknesses */}
        <div className="p-3.5 rounded-xl bg-amber-950/20 light:bg-amber-50/50 border border-amber-900/40 light:border-amber-200/60">
          <div className="flex items-center gap-1.5 font-bold text-amber-400 light:text-amber-700 mb-2">
            <AlertTriangle className="w-4 h-4" />
            Weaknesses
          </div>
          <ul className="space-y-1.5 text-slate-300">
            {swot.weaknesses.map((w, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-amber-500 font-bold">•</span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Opportunities */}
        <div className="p-3.5 rounded-xl bg-blue-950/20 light:bg-blue-50/50 border border-blue-900/40 light:border-blue-200/60">
          <div className="flex items-center gap-1.5 font-bold text-blue-400 light:text-blue-700 mb-2">
            <Lightbulb className="w-4 h-4" />
            Opportunities
          </div>
          <ul className="space-y-1.5 text-slate-300">
            {swot.opportunities.map((o, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-blue-500 font-bold">•</span>
                <span>{o}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Threats */}
        <div className="p-3.5 rounded-xl bg-rose-950/20 light:bg-rose-50/50 border border-rose-900/40 light:border-rose-200/60">
          <div className="flex items-center gap-1.5 font-bold text-rose-400 light:text-rose-700 mb-2">
            <Flame className="w-4 h-4" />
            Threats
          </div>
          <ul className="space-y-1.5 text-slate-300">
            {swot.threats.map((t, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-rose-500 font-bold">•</span>
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
