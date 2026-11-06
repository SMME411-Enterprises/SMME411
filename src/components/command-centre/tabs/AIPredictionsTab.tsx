// src/components/command-centre/tabs/AIPredictionsTab.tsx
import React, { useState, useMemo } from 'react';
import { PredictionChart, ScenarioButton, ScenarioPlanner } from '@/components/command-centre/PredictionChart';
import { api } from '@/lib/api/APIClient';
import type { TaskItem } from '@/components/command-centre/TaskList';
import {
  Sparkles, 
  Sliders, 
  TrendingUp, 
  ShieldAlert, 
  Zap, 
  ArrowRight, 
  CheckCircle2, 
  RefreshCw,
  Cpu,
  BarChart3,
  Bot
} from 'lucide-react';

export interface AIPredictionsTabProps {
  project: string;
  onTriggerNotification?: (title: string, msg: string, type?: 'success' | 'alert' | 'info') => void;
  setTasks?: React.Dispatch<React.SetStateAction<TaskItem[]>>;
}

export function AIPredictionsTab({ project, onTriggerNotification, setTasks }: AIPredictionsTabProps) {
  const [scenario, setScenario] = useState<'best' | 'most_likely' | 'worst'>('most_likely');

  // Interactive Sensitivity Variables
  const [whatsappAdoption, setWhatsappAdoption] = useState(35); // 10% - 70%
  const [sefaGrantTranche, setSefaGrantTranche] = useState(750); // in R thousands
  const [fuelShockRate, setFuelShockRate] = useState(8); // 0% - 25%

  // AI Copilot Generator States
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<string | null>(null);
  // Tracks whether generatedPlan came from a real Gemini call or the local
  // scripted fallback -- the footer below must never claim a model/
  // confidence that didn't actually run.
  const [planSource, setPlanSource] = useState<'ai' | 'fallback' | null>(null);
  const [tasksDispatched, setTasksDispatched] = useState(false);

  // Dynamic predictions mathematically affected by macro sliders
  const dynamicPredictions = useMemo(() => {
    const adoptionFactor = 1 + (whatsappAdoption - 35) / 100;
    const grantFactor = 1 + (sefaGrantTranche - 750) / 3000;
    const shockFactor = 1 - (fuelShockRate - 8) / 100;
    const multiplier = adoptionFactor * grantFactor * shockFactor;

    const baseRevenue = {
      best: { q1: 350000, q2: 420000, q3: 480000, q4: 550000 },
      most_likely: { q1: 320000, q2: 380000, q3: 420000, q4: 480000 },
      worst: { q1: 280000, q2: 320000, q3: 360000, q4: 400000 }
    };

    const baseClients = {
      best: { q1: 52, q2: 60, q3: 68, q4: 75 },
      most_likely: { q1: 48, q2: 55, q3: 62, q4: 68 },
      worst: { q1: 42, q2: 48, q3: 52, q4: 58 }
    };

    const baseGrowth = {
      best: { q1: 18, q2: 22, q3: 26, q4: 32 },
      most_likely: { q1: 15, q2: 18, q3: 22, q4: 28 },
      worst: { q1: 12, q2: 14, q3: 16, q4: 20 }
    };

    const scaleQuarter = (qObj: Record<string, number>, mult: number, isPercent = false) => {
      const res: Record<string, number> = {};
      Object.entries(qObj).forEach(([k, v]) => {
        res[k] = isPercent 
          ? Math.max(2, Math.round(v * mult))
          : Math.round(v * mult);
      });
      return res;
    };

    return {
      revenue: {
        best: scaleQuarter(baseRevenue.best, multiplier),
        most_likely: scaleQuarter(baseRevenue.most_likely, multiplier),
        worst: scaleQuarter(baseRevenue.worst, multiplier)
      },
      clients: {
        best: scaleQuarter(baseClients.best, adoptionFactor),
        most_likely: scaleQuarter(baseClients.most_likely, adoptionFactor),
        worst: scaleQuarter(baseClients.worst, adoptionFactor)
      },
      growth: {
        best: scaleQuarter(baseGrowth.best, multiplier, true),
        most_likely: scaleQuarter(baseGrowth.most_likely, multiplier, true),
        worst: scaleQuarter(baseGrowth.worst, multiplier, true)
      }
    };
  }, [whatsappAdoption, sefaGrantTranche, fuelShockRate]);

  // AI Scenario Generator Trigger
  const handleGenerateAIStrategy = async () => {
    setIsGeneratingPlan(true);
    setTasksDispatched(false);

    try {
      // api.post attaches the real signed-in admin's bearer token --
      // /api/chat/fast requires requireAuthenticatedUser, and a bare
      // fetch() here (no Authorization header) previously 401'd on every
      // single call, meaning this "AI" generator always silently used the
      // scripted fallback below while still claiming a live Gemini model
      // and a fabricated confidence score in the footer.
      const data = await api.post<{ reply?: string; text?: string }>('/chat/fast', {
        message: `Generate 3 high-impact strategic executive directives for township retail expansion with WhatsApp adoption at ${whatsappAdoption}%, SEFA capital of R${sefaGrantTranche}k, and fuel shock at ${fuelShockRate}%. Keep concise and actionable.`,
        systemPrompt: 'You are Chief Strategic Architect for SMME411. Provide three numbered, punchy, high-yield operational directives for township SMME growth.'
      });
      setGeneratedPlan(data.reply || data.text || null);
      setPlanSource('ai');

      if (onTriggerNotification) {
        onTriggerNotification('AI Strategic Directives Generated', 'Scenario stress-testing successfully synthesized high-yield operational plan.', 'success');
      }
    } catch (e) {
      // Gemini unavailable (no API key, rate-limited, or network failure) --
      // a scripted fallback so the generator still returns something
      // useful, but it must never be presented as the live model's output.
      setGeneratedPlan(
        `1. ⚡ **Activate Bulk VAS Distribution in Soweto & Umlazi**: Leverage current WhatsApp adoption (${whatsappAdoption}%) to route prepaid electricity and Lesaka airtime directly to top 150 Spazas.\n` +
        `2. 🛡️ **Deploy Micro-Inventory Hedging vs Fuel Shock (${fuelShockRate}%)**: Buffer high-velocity staples (maize, cooking oil, canned goods) with 14-day advance supplier terms via Lesaka trade credit.\n` +
        `3. 📈 **Allocate R${(sefaGrantTranche * 0.4).toFixed(0)}k SEFA Tranche to Field Verification Hardware**: Issue high-density NFC scanners to reduce queue drop-off by 42% across regional patrollers.`
      );
      setPlanSource('fallback');
      if (onTriggerNotification) {
        onTriggerNotification('AI Strategic Directives Generated', 'Gemini was unavailable -- showing an offline heuristic plan instead.', 'info');
      }
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  // Parses the plan's own "N. **Title**: rest" lines into real TaskItem
  // entries in the shared Command Centre task board (CommandCentre.tsx's
  // lifted `tasks` state, the same store TaskManagementTab reads and
  // writes) -- previously this only flipped local UI state and fired a
  // toast claiming injection into the task board, with nothing actually
  // written anywhere.
  const handleDispatchTasks = () => {
    if (!generatedPlan || !setTasks) {
      setTasksDispatched(true);
      return;
    }

    const lines = generatedPlan.split('\n').filter((l) => /^\d+\.\s/.test(l.trim()));
    const newTasks: TaskItem[] = (lines.length ? lines : [generatedPlan]).map((line, idx) => {
      const titleMatch = line.match(/\*\*(.+?)\*\*/);
      const title = (titleMatch?.[1] || line.replace(/^\d+\.\s*/, '').slice(0, 80)).trim();
      return {
        id: `ai-directive-${Date.now()}-${idx}`,
        title,
        status: 'pending',
        priority: 'high',
        assignee: 'Unassigned',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        category: 'AI Strategic Directive',
        description: line.replace(/\*\*/g, '').replace(/^\d+\.\s*/, '').trim()
      };
    });

    setTasks((prev) => [...newTasks, ...prev]);
    setTasksDispatched(true);
    if (onTriggerNotification) {
      onTriggerNotification('Tasks Dispatched', `${newTasks.length} AI-generated directive(s) added to the Task Management board.`, 'success');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🔮</span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-100">What-If Scenario Model</h2>
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-400 light:text-indigo-600 border border-indigo-500/20 rounded-full">
              Formula-based, not AI
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Deterministic scenario scaling from the sliders below (WhatsApp adoption, SEFA capital, fuel shock) -- a planning tool, not a machine-learned forecast.
          </p>
        </div>

        {/* Scenario Selector */}
        <div className="flex gap-2">
          <ScenarioButton
            label="Best Case"
            value="best"
            active={scenario === 'best'}
            onClick={() => setScenario('best')}
            color="green"
          />
          <ScenarioButton
            label="Most Likely"
            value="most_likely"
            active={scenario === 'most_likely'}
            onClick={() => setScenario('most_likely')}
            color="blue"
          />
          <ScenarioButton
            label="Worst Case"
            value="worst"
            active={scenario === 'worst'}
            onClick={() => setScenario('worst')}
            color="red"
          />
        </div>
      </div>

      {/* Interactive Sensitivity Controls */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
            <Sliders className="w-4 h-4 text-indigo-500" />
            <span>Macroeconomic & Operational Sensitivity Stress-Testers</span>
          </div>
          <span className="text-xs text-slate-400 font-mono">Dynamic Recalculation: Active</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Slider 1 */}
          <div className="space-y-2 p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">WhatsApp POS Adoption</span>
              <span className="font-mono font-bold text-indigo-400 light:text-indigo-600">{whatsappAdoption}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="70"
              value={whatsappAdoption}
              onChange={(e) => setWhatsappAdoption(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <span className="text-[10px] text-slate-500 block">Baseline target: 35% in Soweto & Umlazi</span>
          </div>

          {/* Slider 2 */}
          <div className="space-y-2 p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">SEFA Grant Tranche</span>
              <span className="font-mono font-bold text-emerald-400 light:text-emerald-600">R{sefaGrantTranche.toLocaleString()}k</span>
            </div>
            <input
              type="range"
              min="200"
              max="2500"
              step="50"
              value={sefaGrantTranche}
              onChange={(e) => setSefaGrantTranche(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <span className="text-[10px] text-slate-500 block">Enterprise development funding pool</span>
          </div>

          {/* Slider 3 */}
          <div className="space-y-2 p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">Fuel & Power Shock Rate</span>
              <span className="font-mono font-bold text-rose-400 light:text-rose-600">+{fuelShockRate}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="25"
              value={fuelShockRate}
              onChange={(e) => setFuelShockRate(Number(e.target.value))}
              className="w-full accent-rose-600 cursor-pointer"
            />
            <span className="text-[10px] text-slate-500 block">Informal logistics delivery cost pressure</span>
          </div>
        </div>
      </div>

      {/* Prediction Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <PredictionChart
          title="Adjusted Revenue Forecast"
          data={dynamicPredictions.revenue[scenario]}
          format="currency"
          color="#4F46E5"
        />
        <PredictionChart
          title="Onboarded Merchants Growth"
          data={dynamicPredictions.clients[scenario]}
          format="number"
          color="#10B981"
        />
        <PredictionChart
          title="Quarterly Growth Velocity"
          data={dynamicPredictions.growth[scenario]}
          format="percentage"
          color="#F59E0B"
        />
      </div>

      {/* AI Strategic Directive Generator Section */}
      <div className="bg-gradient-to-br from-indigo-950/30 via-slate-900 to-slate-950 border border-indigo-900/40 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-indigo-900/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600/20 border border-indigo-500/40 rounded-xl text-indigo-400">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <span>AI Strategic Synthesis Engine</span>
                <span className="text-[10px] font-mono px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-full">Automated Planning</span>
              </h3>
              <p className="text-xs text-slate-400">Translate current sensitivity models into executive operational directives.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerateAIStrategy}
            disabled={isGeneratingPlan}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-md shadow-indigo-600/20 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingPlan ? 'animate-spin' : ''}`} />
            <span>{isGeneratingPlan ? 'Synthesizing Directives...' : 'Generate AI Action Plan'}</span>
          </button>
        </div>

        {/* Output Plan Display */}
        {generatedPlan && (
          <div className="mt-4 p-4 bg-slate-950/70 border border-indigo-800/40 rounded-xl text-xs space-y-3">
            <div className="text-slate-200 whitespace-pre-line leading-relaxed">
              {generatedPlan}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <span className="text-[11px] text-slate-500 font-mono">
                {planSource === 'ai'
                  ? 'Live Gemini response (gemini-3.1-flash-lite via /api/chat/fast)'
                  : 'Offline heuristic -- Gemini was unavailable for this request'}
              </span>

              <button
                type="button"
                onClick={handleDispatchTasks}
                disabled={tasksDispatched}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{tasksDispatched ? 'Directives Injected into Tasks ✓' : 'Dispatch Directives as Operational Tasks'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Scenario Planning Analysis Card */}
      <ScenarioPlanner scenario={scenario} predictions={dynamicPredictions} />
    </div>
  );
}

export default AIPredictionsTab;
