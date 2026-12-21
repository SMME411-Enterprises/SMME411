import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { MarketRadar } from '@/components/command-centre/MarketRadar';
import { CompetitorAnalysis } from '@/components/command-centre/CompetitorAnalysis';
import { SWOTAnalysis } from '@/components/command-centre/SWOTAnalysis';
import { IndustryInsights } from '@/components/command-centre/IndustryInsights';

export function IndustryAnalyticsTab({ project }: { project: string }) {
  const marketData = {
    size: 'R25.4 billion',
    growth: '12.5%',
    segments: [
      { name: 'Spaza Shops', value: 35 },
      { name: 'SMEs', value: 28 },
      { name: 'Micro-Enterprises', value: 22 },
      { name: 'Startups', value: 15 }
    ]
  };

  const competitors = [
    { name: 'Competitor A', marketShare: 18, strength: 7, threat: 8 },
    { name: 'Competitor B', marketShare: 14, strength: 6, threat: 6 },
    { name: 'Competitor C', marketShare: 10, strength: 5, threat: 5 },
    { name: 'SMME411 (You)', marketShare: 8, strength: 9, threat: 3 }
  ];

  const swot = {
    strengths: ['WhatsApp-first interface', 'South African-specific features', 'Lesaka & PayFast integration'],
    weaknesses: ['Limited brand awareness in rural areas', 'Funding pipeline processing capacity', 'Team size'],
    opportunities: ['Municipality contracts & procurement', 'AI predictive inventory expansion', 'Academy certification scaling'],
    threats: ['Competitor legacy platforms', 'Regulatory changes in informal retail', 'Macroeconomic pressure']
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-100">Township & SME Industry Analytics</h2>
        <p className="text-xs text-slate-500">Market intelligence and competitive positioning for the South African SMME & township sector</p>
      </div>

      {/* Disclosure: market size/share, fintech adoption rate, and the
          competitor table below are illustrative placeholders -- there is
          no real market-research or competitive-intelligence pipeline
          wired up yet. Matches the "Illustrative example" labeling
          IndustryInsights already uses on its own cards below. */}
      <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 p-3 rounded-2xl flex items-start gap-2.5 text-xs">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Illustrative Preview:</strong> No real market-research or competitive-intelligence pipeline is wired up yet, so the market size, market share, fintech adoption rate, and competitor figures below are an illustrative example of the shape that data will take, not measured results.
        </p>
      </div>

      {/* Market Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-sm p-5">
          <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Market Size</div>
          <div className="text-2xl font-black text-slate-100 mt-1">{marketData.size}</div>
          <div className="text-xs font-semibold text-emerald-400 light:text-emerald-600 mt-1">↑ 12.5% YoY Growth</div>
        </div>
        <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-sm p-5">
          <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">SMME411 Market Share</div>
          <div className="text-2xl font-black text-slate-100 mt-1">8%</div>
          <div className="text-xs font-semibold text-blue-400 light:text-blue-600 mt-1">↑ Growing rapidly in Gauteng & KZN</div>
        </div>
        <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-sm p-5">
          <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Fintech Adoption Rate</div>
          <div className="text-2xl font-black text-slate-100 mt-1">14.8%</div>
          <div className="text-xs font-semibold text-emerald-400 light:text-emerald-600 mt-1">Above national sector average</div>
        </div>
      </div>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MarketRadar data={marketData} />
        <CompetitorAnalysis competitors={competitors} />
        <SWOTAnalysis swot={swot} />
        <IndustryInsights />
      </div>
    </div>
  );
}
