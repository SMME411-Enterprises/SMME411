import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Tv, 
  HelpCircle, 
  CheckCircle, 
  RefreshCw, 
  DollarSign, 
  ArrowRight, 
  ExternalLink,
  Smartphone,
  Check,
  Star,
  Users,
  Building,
  Target,
  Gauge
} from 'lucide-react';

import { aiAdvisorHub, AdvisorType, AdvisorResponse } from '../../lib/ai/AIAdvisorHub';

interface AIAdvisorDashboardProps {
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateToTab?: (tab: 'home' | 'ledger' | 'roadmap' | 'compliance' | 'procure' | 'funding' | 'help' | 'passport' | 'investor' | 'funder' | 'captain' | 'automations' | 'whatsapp' | 'tiers' | 'academy' | 'about' | 'revenue' | 'command') => void;
}

export function AIAdvisorDashboard({ triggerNotification, onNavigateToTab }: AIAdvisorDashboardProps) {
  const [selectedType, setSelectedType] = useState<AdvisorType>('funding');
  const [advice, setAdvice] = useState<AdvisorResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAdvice();
  }, [selectedType]);

  // Read score updates directly to stay fresh
  const trustScore = localStorage.getItem('smme411_trust_score') || '425';

  const loadAdvice = async () => {
    setLoading(true);
    try {
      const resp = await aiAdvisorHub.getAdvice(selectedType);
      setAdvice(resp);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getCoachMeta = (type: AdvisorType) => {
    switch (type) {
      case 'funding': 
        return { title: 'Capital Matcher', role: 'Microfinance Advisor', avatar: '🏦', bg: 'from-amber-600/10 to-amber-900/10', text: 'text-amber-400', border: 'border-amber-600/25', slogan: 'Sizing matchers & SEFA grants lines' };
      case 'compliance': 
        return { title: 'Incorporation Shield', role: 'SARS & CIPC Guardian', avatar: '⚖️', bg: 'from-blue-600/10 to-blue-900/10', text: 'text-blue-400', border: 'border-blue-600/25', slogan: 'Informal permits & trading rules' };
      case 'procurement': 
        return { title: 'Cooperative Broker', role: 'Buying Pools Specialist', avatar: '📦', bg: 'from-teal-600/10 to-teal-900/10', text: 'text-teal-400', border: 'border-teal-600/25', slogan: 'Bulk quotes & pricing leverage' };
      case 'growth': 
        return { title: 'Viral Broadcaster', role: 'SMS & WhatsApp Growth Hacker', avatar: '📈', bg: 'from-emerald-600/10 to-emerald-900/10', text: 'text-emerald-400', border: 'border-emerald-600/25', slogan: 'Customer retention & sales triggers' };
      case 'health': 
        return { title: 'Cashflow Auditor', role: 'Slippage Prevention Coach', avatar: '❤️', bg: 'from-rose-600/10 to-rose-900/10', text: 'text-rose-400', border: 'border-rose-600/25', slogan: 'Register reconciliations & safety' };
      case 'grant': 
        return { title: 'Stipend Advocate', role: 'NYDA & Government Grants Specialist', avatar: '🎁', bg: 'from-violet-600/10 to-violet-900/10', text: 'text-violet-400', border: 'border-violet-600/25', slogan: 'Youth development & free stipends' };
    }
  };

  const handleActionClick = (link: string) => {
    if (!onNavigateToTab) return;

    const routeMap: Record<string, 'compliance' | 'whatsapp' | 'procure' | 'passport' | 'funder' | 'ledger'> = {
      'compliance': 'compliance',
      'whatsapp': 'whatsapp',
      'procure': 'procure',
      'passport': 'passport',
      'funder': 'funder',
      'ledger': 'ledger'
    };

    const target = routeMap[link];
    if (target) {
      onNavigateToTab(target);
      if (triggerNotification) {
        triggerNotification(`Navigating to ${target.toUpperCase()}`, `AI Advisor redirected you to correct task screen`, "info");
      }
    }
  };

  const coach = getCoachMeta(selectedType);

  return (
    <div className="space-y-6 w-full font-sans text-slate-200" id="ai-advisor-dashboard-container">
      
      {/* HEADER SECTION */}
      <div className="bg-slate-950 border border-slate-850 p-6 rounded-3xl relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="absolute inset-y-0 left-0 w-1 bg-indigo-500"></div>
        <div className="space-y-1">
          <span className="text-[10px] bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 px-3 py-1 rounded-full uppercase font-mono font-bold tracking-widest">
            SMME411 AI COOPERATIVE ADVISORS
          </span>
          <h1 className="text-xl font-black text-white uppercase tracking-tight font-mono mt-2">
            Ask Your Dedicated Township Advisors
          </h1>
          <p className="text-xxs text-slate-400 max-w-xl">
            Smarter compliance checklists, loan qualifications calculations, and savings estimations calibrated live against your current Trust Score index of <strong className="text-indigo-400">{trustScore} PTS</strong>.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2 text-right shrink-0">
          <span className="text-xs text-slate-400 font-mono block">Ecosystem Trust Meter:</span>
          <strong className="text-sm font-black text-white font-mono">{trustScore} / 1000</strong>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

        {/* Advisor Selector Column (1 Col) */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl space-y-2 lg:col-span-1">
          <span className="text-[9px] uppercase tracking-widest text-slate-500 font-mono font-bold px-2 block mb-2">
            SELECT ACTIVE COACH
          </span>
          {[
            { id: 'funding', icon: '🏦', name: 'Funding Advisor' },
            { id: 'compliance', icon: '⚖️', name: 'Compliance Advisor' },
            { id: 'procurement', icon: '📦', name: 'Procurement Advisor' },
            { id: 'growth', icon: '📈', name: 'Growth Advisor' },
            { id: 'health', icon: '❤️', name: 'Business Health' },
            { id: 'grant', icon: '🎁', name: 'Grants Advisor' }
          ].map(btn => (
            <button 
              key={btn.id}
              onClick={() => setSelectedType(btn.id as any)}
              className={`w-full p-2.5 rounded-xl text-xxs font-mono font-bold flex items-center justify-between text-left transition-all ${
                selectedType === btn.id 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/10' 
                  : 'bg-slate-950 border border-slate-850 text-slate-400 hover:text-white hover:border-slate-705'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="text-sm">{btn.icon}</span>
                {btn.name}
              </span>
              <span className="text-[8px] opacity-60">SELECT →</span>
            </button>
          ))}

          <div className="bg-slate-950 p-4 border border-slate-850 rounded-2xl space-y-1 pt-3 mt-4 text-center">
            <span className="text-[10px] text-indigo-400 font-bold block">Need Help?</span>
            <p className="text-[9px] text-slate-500">Each coach evaluates standard municipal rules, SEFA frameworks, and regional Cash & Carries to optimize your business.</p>
          </div>
        </div>

        {/* Selected Advisor Advice Card Panel (3 Cols) */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:col-span-3 space-y-6 flex flex-col justify-between">
          
          {loading ? (
            <div className="py-24 text-center font-mono text-xxs space-y-2">
              <RefreshCw className="w-5 h-5 text-indigo-400 animate-spin mx-auto" />
              <span className="text-slate-500 uppercase">Consulting AI Knowledge engines...</span>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Advisor Card Header (Part 2.2 specs) */}
              <div className={`p-4 bg-gradient-to-r rounded-2xl border ${coach.bg} ${coach.border} flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4`}>
                <div className="flex items-center gap-3">
                  <div className="text-3xl p-3 bg-slate-950/80 rounded-2xl border border-slate-800">
                    {coach.avatar}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-white text-sm uppercase tracking-tight font-mono">{coach.title}</h3>
                    <span className="text-[10px] text-slate-400 block">{coach.role}  ●  {coach.slogan}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 font-mono shrink-0">
                  <span className="text-[9px] text-slate-400">AI CONFIDENCE LEVEL:</span>
                  <span className={`text-[11px] font-black tracking-wider ${coach.text}`}>
                    ★ {advice?.confidence}% VERIFIED
                  </span>
                </div>
              </div>

              {/* Central Recommendation */}
              <div className="bg-slate-950/70 p-5 border border-slate-850 rounded-2xl space-y-2">
                <span className="text-[9px] uppercase tracking-wider text-slate-450 font-mono block">Direct Micro-Advisor Recommendation:</span>
                <p className="text-xs md:text-sm tracking-tight text-white font-mono leading-relaxed">
                  "{advice?.recommendation}"
                </p>
              </div>

              {/* Reasoning (Part 2.2 Specs) */}
              <div className="space-y-3">
                <h4 className="font-mono text-[10px] font-extrabold text-white uppercase tracking-widest flex items-center gap-1.5 border-b border-slate-850 pb-2">
                  <Gauge className="w-3.5 h-3.5 text-indigo-400" />
                  Reasoning & Parameter Breakdown
                </h4>
                <ul className="space-y-2 font-mono text-xxs leading-relaxed text-slate-400 pl-1">
                  {advice?.reasoning.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="text-indigo-400 text-xs mt-0.5">▪</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action items with redirects (Part 2.2 Specs) */}
              <div className="space-y-3">
                <h4 className="font-mono text-[10px] font-extrabold text-white uppercase tracking-widest flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-emerald-400" />
                  Interactive Action Items
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {advice?.actionItems.map((act, idx) => (
                    <button 
                      key={idx}
                      onClick={() => handleActionClick(act.link)}
                      className="p-3 bg-slate-950 hover:bg-indigo-950/20 border border-slate-850 hover:border-slate-700 text-left text-xxs font-mono text-white rounded-xl flex justify-between items-center transition-all group cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full bg-indigo-600/10 text-indigo-400 text-[9px] flex items-center justify-center font-bold">
                          {idx + 1}
                        </span>
                        {act.text}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:translate-x-1 transition-transform" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Resources listing */}
              {advice?.resources && advice.resources.length > 0 && (
                <div className="bg-slate-950/30 p-4 border border-slate-850 rounded-2xl space-y-2">
                  <span className="text-[9px] uppercase font-mono text-slate-500 block">South African Government Educational Resources:</span>
                  <div className="flex flex-col gap-1.5 font-mono text-xxs">
                    {advice.resources.map((res, i) => (
                      <a 
                        key={i} 
                        href={res.url} 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-indigo-400 hover:text-indigo-300 underline flex items-center gap-1 leading-normal"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {res.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}

          {/* Card action refresh */}
          <div className="border-t border-slate-850 pt-4 flex items-center justify-between font-mono text-xxs text-slate-400">
            <span>Coach Last Synchronized: Just now</span>
            <button 
              onClick={loadAdvice}
              className="flex items-center gap-1.5 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-200 py-1.5 px-3 rounded-lg cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              REFRESH REASONING ADVICE
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
