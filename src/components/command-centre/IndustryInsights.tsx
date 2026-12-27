import React from 'react';
import { Newspaper, ArrowUpRight, TrendingUp } from 'lucide-react';
import { Card } from '../ui/Card';

export function IndustryInsights() {
  const insights = [
    {
      title: 'SARB & National Treasury Fintech Sandbox Update',
      desc: 'Rapid Payments Programme (PayShap) onboarding for informal spaza merchants gains regulatory tax exemption support.',
      impact: 'High Positive',
      source: 'Fintech Daily SA'
    },
    {
      title: 'DSBD Township Economic Development Act (TEDA)',
      desc: 'Mandatory 30% provincial municipal procurement quota allocated strictly to local verified township enterprises.',
      impact: 'Revenue Growth',
      source: 'Gov Gazette'
    },
    {
      title: 'Wholesale FMCG Bulk Buying Spaza Consortia',
      desc: 'Bulk buying collective orders via WhatsApp reducing spaza stock acquisition costs by 18.4%.',
      impact: 'Ecosystem Expansion',
      source: 'Kasi Market Watch'
    }
  ];

  return (
    <Card radius="xl" padding="none" className="shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-base text-slate-100 flex items-center gap-2">
          <Newspaper className="w-5 h-5 text-blue-500" />
          Macro Economic & Industry Insights
        </h3>
        <span className="text-xs font-mono text-slate-400">SA Market Trends</span>
      </div>

      <div className="space-y-3">
        {insights.map((item, idx) => (
          <div
            key={idx}
            className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60"
          >
            <div className="flex items-start justify-between gap-2 mb-1">
              <h4 className="text-xs font-bold text-slate-100">{item.title}</h4>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-950 text-blue-300 light:bg-blue-100 light:text-blue-800 shrink-0">
                {item.impact}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-700/40 text-[10px] text-slate-400 font-mono">
              <span>Source: {item.source}</span>
              <span className="text-slate-500 flex items-center gap-0.5">Illustrative example</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
