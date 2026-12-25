// src/components/dashboard/idea-validator/IdeaInputForm.tsx
//
// Extracted from IdeaValidatorTool.tsx (one of the components flagged
// in the duplication/size audit as too large to navigate safely) --
// the left-column input form: quick-load presets, the "generate ideas
// for me" panel, the venture concept fields, and the micro-economics
// fields. Pure presentation; all state, all API calls, and all scoring
// logic stay in the parent.
import React from 'react';
import { Sparkles, Wand2, ArrowRight, Loader2, RefreshCw, Rocket } from 'lucide-react';
import { Card } from '../../ui/Card';

export interface IdeaPreset {
  name: string;
  ideaName: string;
  sector: string;
  description: string;
  targetMarket: string;
  capitalAvailable: string;
  competitorDensity: string;
  communityInterestLevel: number;
  unitSellingPrice: string;
  unitCostPrice: string;
  strategicFocus: string;
}

export const PRESETS: IdeaPreset[] = [
  {
    name: "🍞 Spaza Store",
    ideaName: "Mama Nomvula's Spaza",
    sector: "grocery",
    description: "We stock daily essentials (maize meal, sugar, bread, household soaps) sourced in bulk from wholesale distributors to provide low prices directly in our Guguletu neighborhood.",
    targetMarket: "Local household leaders, daily wage workers, and pensioners",
    capitalAvailable: "R 3,500",
    competitorDensity: "medium",
    communityInterestLevel: 12,
    unitSellingPrice: "18",
    unitCostPrice: "14",
    strategicFocus: "cooperative"
  },
  {
    name: "🥩 Shisanyama",
    ideaName: "Ekhaya Shisanyama",
    sector: "food",
    description: "An outdoor grill and local container kitchen preparing premium wood-fired meats, fresh vetkoek, chakalaka, and soft drinks with high-velocity evening cash trade.",
    targetMarket: "Night shift workers, weekend socializers, and local commuters",
    capitalAvailable: "R 1,800",
    competitorDensity: "low",
    communityInterestLevel: 18,
    unitSellingPrice: "45",
    unitCostPrice: "25",
    strategicFocus: "lowCapital"
  },
  {
    name: "♻️ Eco-Scrap Hub",
    ideaName: "Kasi Eco-Scrap Solutions",
    sector: "recycling",
    description: "We collect domestic recyclables (PET, cardboard) directly using electric cargo bikes and trade them in bulk to regional industrial processors, offering instant mobile data micro-payouts to residents.",
    targetMarket: "Low-income households & school networks looking for micro-rewards",
    capitalAvailable: "R 2,500",
    competitorDensity: "low",
    communityInterestLevel: 14,
    unitSellingPrice: "12",
    unitCostPrice: "4",
    strategicFocus: "standard"
  },
  {
    name: "💇 Premium Salon",
    ideaName: "Vivid Kasi Hair & Beauty",
    sector: "salon",
    description: "A modern container-based hair salon offering precision styling, braids, and organic hair products, powered by backup battery inverters during power outages.",
    targetMarket: "Working class youth, students, and local bridal events",
    capitalAvailable: "R 5,000",
    competitorDensity: "high",
    communityInterestLevel: 11,
    unitSellingPrice: "120",
    unitCostPrice: "30",
    strategicFocus: "solar"
  }
];

export interface GeneratedIdea {
  name: string;
  sector: string;
  oneLiner: string;
  description: string;
  estimatedCapital: string;
  estimatedMargin: string;
  whyItFits: string;
}

interface IdeaInputFormProps {
  ideaName: string;
  setIdeaName: (v: string) => void;
  sector: string;
  setSector: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  targetMarket: string;
  setTargetMarket: (v: string) => void;
  capitalAvailable: string;
  setCapitalAvailable: (v: string) => void;
  competitorDensity: string;
  setCompetitorDensity: (v: string) => void;
  communityInterestLevel: number;
  setCommunityInterestLevel: (v: number) => void;
  unitSellingPrice: string;
  setUnitSellingPrice: (v: string) => void;
  unitCostPrice: string;
  setUnitCostPrice: (v: string) => void;
  strategicFocus: string;
  setStrategicFocus: (v: string) => void;
  isValidating: boolean;
  onApplyPreset: (preset: IdeaPreset) => void;
  showIdeaGenerator: boolean;
  setShowIdeaGenerator: (v: boolean) => void;
  isGeneratingIdeas: boolean;
  generatedIdeas: GeneratedIdea[] | null;
  ideaGenerationSource: 'ai' | 'heuristic' | null;
  onGenerateIdeas: () => void;
  onUseGeneratedIdea: (idea: GeneratedIdea) => void;
  onValidate: () => void;
}

export function IdeaInputForm({
  ideaName, setIdeaName,
  sector, setSector,
  description, setDescription,
  targetMarket, setTargetMarket,
  capitalAvailable, setCapitalAvailable,
  competitorDensity, setCompetitorDensity,
  communityInterestLevel, setCommunityInterestLevel,
  unitSellingPrice, setUnitSellingPrice,
  unitCostPrice, setUnitCostPrice,
  strategicFocus, setStrategicFocus,
  isValidating,
  onApplyPreset,
  showIdeaGenerator, setShowIdeaGenerator,
  isGeneratingIdeas,
  generatedIdeas,
  ideaGenerationSource,
  onGenerateIdeas,
  onUseGeneratedIdea,
  onValidate
}: IdeaInputFormProps) {
  return (
    <div className="space-y-4 font-sans">
      {/* Quick-Load Venture Presets */}
      <div className="bg-slate-950/60 border border-slate-900 p-4 rounded-2xl space-y-2.5">
        <div className="flex items-center gap-1.5 pb-2 border-b border-slate-900/60">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
          <span className="text-[10px] font-extrabold uppercase text-slate-300 tracking-wider">
            Quick-Load Venture Templates
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PRESETS.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onApplyPreset(p)}
              className="px-2 py-1.5 bg-slate-900 hover:bg-indigo-950/40 border border-slate-800 hover:border-indigo-500/40 text-slate-400 hover:text-white rounded-xl text-[10px] font-extrabold text-center transition-all truncate cursor-pointer"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Idea Generation Panel -- proposes candidate ideas (distinct
          from the Forecast button below, which analyzes one the user
          already wrote). Reuses the sector/target/capital fields in the
          form below as its own inputs, so there's nothing to fill in
          twice. */}
      <div className="bg-slate-950/60 border border-indigo-900/40 p-4 rounded-2xl space-y-3">
        <button
          type="button"
          onClick={() => setShowIdeaGenerator(!showIdeaGenerator)}
          className="w-full flex items-center justify-between cursor-pointer"
        >
          <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-indigo-300 tracking-wider">
            <Wand2 className="w-3.5 h-3.5 text-indigo-400" />
            No Idea Yet? Generate Some
          </span>
          <ArrowRight className={`w-3.5 h-3.5 text-indigo-400 transition-transform ${showIdeaGenerator ? 'rotate-90' : ''}`} />
        </button>

        {showIdeaGenerator && (
          <div className="space-y-3 animate-fade-in">
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Uses the Sector, Target Customers, and Starting Capital fields below. Set those first, then generate -- you can change them any time and generate again.
            </p>
            <button
              type="button"
              onClick={onGenerateIdeas}
              disabled={isGeneratingIdeas}
              className={`w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xxs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 ${isGeneratingIdeas ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              {isGeneratingIdeas ? (
                <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating ideas...</>
              ) : (
                <><Sparkles className="w-3.5 h-3.5" /> Generate 4 Idea Concepts</>
              )}
            </button>

            {generatedIdeas && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-mono text-slate-500 uppercase">Pick one to load into the form</span>
                  {ideaGenerationSource === 'ai' ? (
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-black uppercase bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">AI Generated</span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-black uppercase bg-slate-800 border border-slate-700 text-slate-400" title="AI idea generation unavailable -- these are generic template angles, not tailored suggestions.">Rule-Based</span>
                  )}
                </div>
                {generatedIdeas.map((idea, idx) => (
                  <Card key={idx} radius="xl" padding="none" className="p-3 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h5 className="text-xs font-extrabold text-slate-100">{idea.name}</h5>
                      <span className="text-[9px] font-mono text-slate-500 whitespace-nowrap">{idea.estimatedCapital}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-relaxed">{idea.oneLiner}</p>
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-800/80">
                      <span className="text-[9px] font-mono text-emerald-400">Est. Margin: {idea.estimatedMargin}</span>
                      <button
                        type="button"
                        onClick={() => onUseGeneratedIdea(idea)}
                        className="text-[9px] font-extrabold uppercase text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                      >
                        Use This Idea <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </Card>
                ))}
                <button
                  type="button"
                  onClick={onGenerateIdeas}
                  disabled={isGeneratingIdeas}
                  className="w-full py-1.5 text-[9px] font-extrabold uppercase text-slate-400 hover:text-slate-100 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Generate Different Ideas
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="border border-slate-800/80 bg-slate-950/40 p-4 rounded-2xl space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-900 pb-2">
          <span className="w-4 h-4 rounded-full bg-indigo-500 text-white font-mono text-[9px] font-black flex items-center justify-center">1</span>
          <div className="text-xxs font-extrabold uppercase text-slate-300 tracking-wider">
            Venture Concept & Sector
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xxs text-slate-400 font-extrabold block uppercase">Proposed Business Name</label>
            <input
              type="text"
              value={ideaName}
              onChange={(e) => setIdeaName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 p-2.5 rounded-xl text-xs text-slate-100 outline-none font-bold transition-all"
              placeholder="e.g. Gugulethu Logistics"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xxs text-slate-400 font-extrabold block uppercase">Venture Sector</label>
            <select
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-300 p-2.5 rounded-xl text-xs outline-none font-extrabold font-sans focus:border-indigo-600"
            >
              <option value="grocery">Grocery Spaza Store 🍞</option>
              <option value="recycling">Community Recycling Platform ♻️</option>
              <option value="salon">Hair Salon & Spa Container 💇</option>
              <option value="food">Fast Food, Shisanyama, or Bakery 🥩</option>
              <option value="tech">Internet Café & Hardware Repairs 💻</option>
              <option value="delivery">Township Last-Mile Cartage 🚚</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xxs text-slate-400 font-extrabold block uppercase">Description (How do you make money?)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 p-3 rounded-xl text-xs text-slate-100 outline-none leading-relaxed transition-all font-sans placeholder-slate-600"
            placeholder="Explain what products/services you will trade, how you will source them, and where you intend to trade..."
          />
        </div>

        <div className="space-y-1">
          <label className="text-xxs text-slate-400 font-extrabold block uppercase">Target Customers / Audience</label>
          <input
            type="text"
            value={targetMarket}
            onChange={(e) => setTargetMarket(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 p-2.5 rounded-xl text-xs text-slate-100 outline-none transition-all"
            placeholder="e.g. Local daily wage workers, home bakers, transport commuters..."
          />
        </div>
      </div>

      <div className="border border-slate-800/80 bg-slate-950/40 p-4 rounded-2xl space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-900 pb-2">
          <span className="w-4 h-4 rounded-full bg-indigo-500 text-white font-mono text-[9px] font-black flex items-center justify-center">2</span>
          <div className="text-xxs font-extrabold uppercase text-slate-300 tracking-wider">
            Micro-Economic Variables & Unit Calculator
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xxs text-slate-400 font-extrabold block uppercase">Starting Capital Available</label>
            <input
              type="text"
              value={capitalAvailable}
              onChange={(e) => setCapitalAvailable(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 p-2.5 rounded-xl text-xs font-mono text-indigo-400 font-bold outline-none transition-all"
              placeholder="e.g. R 2,500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xxs text-slate-400 font-extrabold block uppercase">Competitor Density (500m radius)</label>
            <div className="grid grid-cols-3 gap-2">
              {['low', 'medium', 'high'].map(d => (
                <button
                  key={d}
                  onClick={() => setCompetitorDensity(d)}
                  className={`py-2 text-[10px] font-black uppercase rounded-xl transition-all border ${
                    competitorDensity === d
                      ? 'bg-blue-600 border-blue-500 text-white shadow shadow-blue-500/10'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* DYNAMIC UNIT ECONOMICS INPUTS */}
        <div className="grid grid-cols-2 gap-4 border-t border-slate-900/60 pt-3">
          <div className="space-y-1">
            <label className="text-xxs text-slate-400 font-extrabold block uppercase">Est. Selling Price / Unit (R)</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-500 font-bold text-xs">R</span>
              <input
                type="number"
                value={unitSellingPrice}
                onChange={(e) => setUnitSellingPrice(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 pl-7 pr-2.5 py-2.5 rounded-xl text-xs font-mono text-indigo-400 font-bold outline-none transition-all"
                placeholder="e.g. 50"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xxs text-slate-400 font-extrabold block uppercase">Est. Cost Price / Unit (R)</label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-500 font-bold text-xs">R</span>
              <input
                type="number"
                value={unitCostPrice}
                onChange={(e) => setUnitCostPrice(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 pl-7 pr-2.5 py-2.5 rounded-xl text-xs font-mono text-slate-300 font-bold outline-none transition-all"
                placeholder="e.g. 30"
              />
            </div>
          </div>
        </div>

        {/* LIVE PROFITABILITY INTERACTION BADGES */}
        {(() => {
          const sell = parseFloat(unitSellingPrice) || 0;
          const cost = parseFloat(unitCostPrice) || 0;
          const cap = parseFloat(capitalAvailable.replace(/[^0-9]/g, '')) || 0;
          const profit = Math.max(0, sell - cost);
          const margin = sell > 0 ? Math.round((profit / sell) * 100) : 0;
          const breakeven = profit > 0 ? Math.ceil(cap / profit) : 0;

          return (
            <div className="bg-slate-900/50 border border-slate-900/80 p-3 rounded-xl grid grid-cols-2 gap-3 text-xxs font-mono">
              <div className="space-y-0.5">
                <span className="text-slate-500 block uppercase font-black text-[8px] tracking-wider">Live Est. Unit Margin:</span>
                <span className={`text-[11px] font-extrabold flex items-center gap-1 ${margin >= 40 ? 'text-emerald-400' : margin >= 20 ? 'text-yellow-400' : 'text-rose-400'}`}>
                  {margin}% {profit > 0 ? `(+R${profit})` : 'R0'}
                </span>
              </div>
              <div className="space-y-0.5">
                <span className="text-slate-500 block uppercase font-black text-[8px] tracking-wider">Breakeven Volume:</span>
                <span className="text-[11px] font-extrabold text-indigo-400 block">
                  {breakeven > 0 && isFinite(breakeven) ? `${breakeven} Sales` : 'N/A'}
                </span>
              </div>
            </div>
          );
        })()}

        {/* STRATEGIC OPERATIONAL DIRECTIVE dropdown */}
        <div className="space-y-1 border-t border-slate-900/60 pt-3">
          <label className="text-xxs text-slate-400 font-extrabold block uppercase">Strategic Operational Focus Directive</label>
          <select
            value={strategicFocus}
            onChange={(e) => setStrategicFocus(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-slate-300 p-2.5 rounded-xl text-xs outline-none font-bold focus:border-indigo-600"
          >
            <option value="standard">Standard Balanced Setup ⚖️</option>
            <option value="solar">Load-shedding Proofing (Solar/Inverter) ☀️</option>
            <option value="lowCapital">Extreme Bootstrapping (Ultra Low Capital) 🥾</option>
            <option value="cooperative">Community Cooperative Model (Bulk Buying) 🤝</option>
          </select>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center text-xxs">
            <label className="text-slate-400 font-extrabold uppercase">Community Signal Support (Pre-vetted residents)</label>
            <span className="text-emerald-400 font-extrabold font-mono">{communityInterestLevel} Supportive Neighbors</span>
          </div>
          <input
            type="range"
            min="0"
            max="20"
            value={communityInterestLevel}
            onChange={(e) => setCommunityInterestLevel(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
          />
          <div className="flex justify-between text-[9px] text-slate-500 font-mono">
            <span>0 supportive</span>
            <span>Unvetted Concept</span>
            <span>20+ supportive neighbors</span>
          </div>
        </div>
      </div>

      <button
        onClick={onValidate}
        disabled={isValidating}
        className={`w-full py-3 bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-600 hover:from-indigo-600 hover:to-blue-600 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-indigo-500/10 transition-all flex items-center justify-center gap-2 ${
          isValidating ? 'opacity-80 cursor-not-allowed' : ''
        }`}
      >
        {isValidating ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-indigo-300" />
            Calculating neighborhood success chances & compiling playbook...
          </>
        ) : (
          <>
            <Rocket className="w-4 h-4 text-emerald-300 fill-emerald-300/10" />
            Forecast success prospects & build launch roadmap
          </>
        )}
      </button>
    </div>
  );
}
