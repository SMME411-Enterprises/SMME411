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
  Gauge,
  Send,
  Trash2
} from 'lucide-react';

import { aiAdvisorHub, AdvisorType, AdvisorResponse } from '../../lib/ai/AIAdvisorHub';
import { TRUST_SCORE_BASELINE } from '../../lib/score/trustScale';
import { walletEngine } from '../../lib/wallet/WalletEngine';
import { supabase } from '../../lib/db/supabase';
import { Card } from '../ui/Card';
import { api, APIError } from '../../lib/api/APIClient';
import { ExecutiveBusinessBriefing } from '../agents/ExecutiveBusinessBriefing';
import { KnowledgeHub } from '../knowledge/KnowledgeHub';
import { AgentOrchestratorPanel } from '../agents/AgentOrchestratorPanel';
import AIActionButtons from './AIActionButtons';

interface AIAdvisorDashboardProps {
  // The real signed-in trader's own business -- this component used to
  // self-query `supabase.from('businesses').select('id').limit(1)` with no
  // filter at all, i.e. whichever business happened to sort first in the
  // whole platform, then read/write that business's AI chat memory
  // (business_conversations) under that wrong id. Every caller now passes
  // the real one down instead.
  businessInfo?: { id?: string; trustScore?: number } | null;
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateToTab?: (tab: 'home' | 'ledger' | 'roadmap' | 'compliance' | 'procure' | 'funding' | 'help' | 'passport' | 'investor' | 'funder' | 'captain' | 'automations' | 'whatsapp' | 'tiers' | 'academy' | 'about' | 'revenue' | 'command') => void;
  defaultView?: 'coaches' | 'briefing' | 'knowledge' | 'orchestrator';
}

export function AIAdvisorDashboard({ businessInfo, triggerNotification, onNavigateToTab, defaultView = 'coaches' }: AIAdvisorDashboardProps) {
  const [activeSubView, setActiveSubView] = useState<'coaches' | 'briefing' | 'knowledge' | 'orchestrator'>(defaultView);
  const [selectedType, setSelectedType] = useState<AdvisorType>('funding');
  const [advice, setAdvice] = useState<AdvisorResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAdvice();
  }, [selectedType, businessInfo?.trustScore]);

  // The real, backend-persisted trust score -- this used to read a
  // 'smme411_trust_score' localStorage shadow value that POSEngine.ts
  // bumped independently, so it could silently diverge from the real
  // score shown everywhere else in the app.
  const trustScore = businessInfo?.trustScore ?? TRUST_SCORE_BASELINE;

  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string; sources?: Array<{ title: string; uri: string }>; model?: string; latencyMs?: number }>>([]);
  const [userInput, setUserInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMode, setChatMode] = useState<'fast' | 'complex' | 'general'>('fast');
  const businessId = businessInfo?.id || '';

  // Load chat memory from Supabase (business_conversations table)
  useEffect(() => {
    const loadConversation = async () => {
      if (!businessId) return;
      const memoryKey = `smme411_chat_memory_${selectedType}`;
      try {
        const { data, error } = await supabase
          .from('business_conversations')
          .select('messages')
          .eq('business_id', businessId)
          .eq('advisor_type', selectedType)
          .single();

        if (error) {
          throw new Error(error.message || 'Supabase returned an error');
        }

        if (data && data.messages) {
          setChatMessages(data.messages);
          localStorage.setItem(memoryKey, JSON.stringify(data.messages));
        } else {
          throw new Error('No messages found');
        }
      } catch (err) {
        console.warn('Failed to load conversation from Supabase, falling back to local storage:', err);
        const saved = localStorage.getItem(memoryKey);
        if (saved) {
          try {
            setChatMessages(JSON.parse(saved));
          } catch (jsonErr) {
            console.error('Failed to parse saved local conversation:', jsonErr);
          }
        } else {
          const greetings: Record<AdvisorType, string> = {
            funding: `Hello! I am Coach Thokozani, your Capital & Grant Matcher. Ask me anything about qualifying for SEFA microloans, SEDA grants, or optimizing your Trust Score!`,
            compliance: `Hello! I am Coach Lindiwe, your Incorporation Shield. Let me help you clear CIPC business registration, secure your SARS Tax PIN, or file for local municipal operating permits!`,
            procurement: `Greetings! I am Coach Zolani, your Cooperative Broker. Ask me how to join spaza buying pools, negotiate bulk wholesale pricing, or secure credit terms!`,
            growth: `Hi there! I am Coach Sibongile, your WhatsApp Broadcaster. Let me help you set up digital WhatsApp catalog menus, launch micro-SMS alerts, or boost customer retention!`,
            health: `Hello! I am Coach Jabu, your Cashflow Auditor. Ask me how to reconcile physical cash registers, prevent stock leakage, or set up secure card payment systems!`,
            grant: `Hi! I am Coach Lerato, your Grant Stipend Advocate. Ask me how to tap NYDA youth funds or structure your books to secure development grants!`,
            research: `Molo! I am Coach Sipho, your Lead Economic Researcher & Fact-Checking Agent. I am connected directly to real-time Google Search. Ask me any questions to verify current events, cite recent South African and global business news, or fact-check complex compliance & tax rules!`
          };
          const initialGreeting = greetings[selectedType] || `Hello! I am your AI Coach. How can I assist you today?`;
          const defaultMsg = [{ role: 'assistant' as const, content: initialGreeting }];
          setChatMessages(defaultMsg);
          localStorage.setItem(memoryKey, JSON.stringify(defaultMsg));

          // Try to save initial in Supabase in background
          supabase
            .from('business_conversations')
            .upsert({
              id: `${businessId}_${selectedType}`,
              business_id: businessId,
              advisor_type: selectedType,
              messages: defaultMsg,
              updated_at: new Date()
            })
            .then(({ error: upsertErr }: { error: { message: string } | null }) => {
              if (upsertErr) {
                console.warn('Could not save default conversation to Supabase:', upsertErr.message);
              }
            })
            .catch((saveErr: unknown) => console.warn('Could not save default conversation to Supabase:', saveErr));
        }
      }
    };

    loadConversation();
  }, [selectedType, businessId]);

  const saveChatMessage = async (messages: Array<{ role: 'user' | 'assistant'; content: string; sources?: Array<{ title: string; uri: string }>; model?: string; latencyMs?: number }>) => {
    setChatMessages(messages);
    localStorage.setItem(`smme411_chat_memory_${selectedType}`, JSON.stringify(messages));
    
    if (businessId) {
      try {
        await supabase
          .from('business_conversations')
          .upsert({
            id: `${businessId}_${selectedType}`,
            business_id: businessId,
            advisor_type: selectedType,
            messages: messages,
            updated_at: new Date()
          });
      } catch (err) {
        console.error('Failed to sync conversation to Supabase:', err);
      }
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const msgText = textToSend || userInput;
    if (!msgText.trim() || chatLoading) return;

    if (!textToSend) {
      setUserInput('');
    }

    const updated = [...chatMessages, { role: 'user' as const, content: msgText }];
    await saveChatMessage(updated);
    setChatLoading(true);

    try {
      // Real backend call via the shared API client so the Supabase auth
      // bearer token and CSRF token are actually attached -- a bare fetch()
      // here previously omitted both, so backend/routes/ai.js's
      // requireAuthenticatedUser guard rejected every request with a 401
      // and this panel silently fell back to the "offline" message on
      // every single message, regardless of whether Gemini was configured.
      const data = await api.post<{ success: boolean; text?: string; sources?: any; model?: string; latencyMs?: number }>('/advisor/chat', {
        messages: updated,
        advisorType: selectedType,
        mode: chatMode
      });
      if (data.success && data.text) {
        await saveChatMessage([...updated, {
          role: 'assistant' as const,
          content: data.text,
          sources: data.sources,
          model: data.model,
          latencyMs: data.latencyMs
        }]);
      } else {
        await saveChatMessage([...updated, { role: 'assistant' as const, content: "My server-side connection is offline right now, but feel free to ask again in a second!" }]);
      }
    } catch (err) {
      console.error("Advisor chat error:", err);
      const message = err instanceof APIError && err.status === 401
        ? "You need to be signed in to chat with your AI Coach. Please log in and try again."
        : "Apologies, I hit a slight connection glitch. Let's try that again.";
      await saveChatMessage([...updated, { role: 'assistant' as const, content: message }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleClearHistory = async () => {
    const memoryKey = `smme411_chat_memory_${selectedType}`;
    localStorage.removeItem(memoryKey);
    const greetings: Record<AdvisorType, string> = {
      funding: `Hello! I am Coach Thokozani, your Capital & Grant Matcher. Ask me anything about qualifying for SEFA microloans, SEDA grants, or optimizing your Trust Score!`,
      compliance: `Hello! I am Coach Lindiwe, your Incorporation Shield. Let me help you clear CIPC business registration, secure your SARS Tax PIN, or file for local municipal operating permits!`,
      procurement: `Greetings! I am Coach Zolani, your Cooperative Broker. Ask me how to join spaza buying pools, negotiate bulk wholesale pricing, or secure credit terms!`,
      growth: `Hi there! I am Coach Sibongile, your WhatsApp Broadcaster. Let me help you set up digital WhatsApp catalog menus, launch micro-SMS alerts, or boost customer retention!`,
      health: `Hello! I am Coach Jabu, your Cashflow Auditor. Ask me how to reconcile physical cash registers, prevent stock leakage, or set up secure card payment systems!`,
      grant: `Hi! I am Coach Lerato, your Grant Stipend Advocate. Ask me how to tap NYDA youth funds or structure your books to secure development grants!`,
      research: `Molo! I am Coach Sipho, your Lead Economic Researcher & Fact-Checking Agent. I am connected directly to real-time Google Search. Ask me any questions to verify current events, cite recent South African and global business news, or fact-check complex compliance & tax rules!`
    };
    const initialGreeting = greetings[selectedType] || `Hello! I am your AI Coach. How can I assist you today?`;
    const defaultMsg = [{ role: 'assistant' as const, content: initialGreeting }];
    setChatMessages(defaultMsg);

    if (businessId) {
      try {
        await supabase
          .from('business_conversations')
          .upsert({
            id: `${businessId}_${selectedType}`,
            business_id: businessId,
            advisor_type: selectedType,
            messages: defaultMsg,
            updated_at: new Date()
          });
      } catch (err) {
        console.error('Failed to clear conversation in Supabase:', err);
      }
    }
  };

  const loadAdvice = async () => {
    setLoading(true);
    try {
      // Real current wallet balance/cash drawer -- see AIAdvisorHub.getAdvice's
      // own comment on why this is passed in rather than read from a
      // (now removed) local-only shadow value.
      let walletBalance = 0;
      let cashInHand = 0;
      try {
        const [wallet, drawer] = await Promise.all([walletEngine.getWallet(), walletEngine.getCashDrawerBalance()]);
        walletBalance = wallet.balance;
        cashInHand = drawer;
      } catch (walletErr) {
        console.warn('Could not load wallet balance for AI advisor context:', walletErr);
      }

      const resp = await aiAdvisorHub.getAdvice(selectedType, trustScore, walletBalance, cashInHand);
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
      case 'research':
        return { title: 'Economic Research & Fact-Checker', role: 'Real-Time News & Policy Analyst', avatar: '🔍', bg: 'from-indigo-600/10 to-indigo-900/10', text: 'text-indigo-400', border: 'border-indigo-600/25', slogan: 'Grounded search fact-checking engine' };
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
      <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="absolute inset-y-0 left-0 w-1 bg-indigo-500"></div>
        <div className="space-y-1">
          <span className="text-[10px] bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 px-3 py-1 rounded-full uppercase font-mono font-bold tracking-widest">
            SMME411 AI COOPERATIVE ADVISORS
          </span>
          <h1 className="text-xl font-black text-slate-100 uppercase tracking-tight font-mono mt-2">
            Ask Your Dedicated Township Advisors
          </h1>
          <p className="text-xxs text-slate-400 max-w-xl">
            Smarter compliance checklists, loan qualifications calculations, and savings estimations calibrated live against your current Trust Score index of <strong className="text-indigo-400">{trustScore} PTS</strong>.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2 text-right shrink-0">
          <span className="text-xs text-slate-400 font-mono block">Ecosystem Trust Meter:</span>
          <strong className="text-sm font-black text-slate-100 font-mono">{trustScore} / 1000</strong>
        </div>
      </div>

      {/* AGENT SUBSYSTEM SUB-NAVIGATION */}
      <div className="flex items-center gap-2 bg-slate-950 p-2 rounded-2xl border border-slate-800 overflow-x-auto">
        {[
          { id: 'coaches', label: '💬 AI Coaches Chat', desc: 'Interactive Township Advisors' },
          { id: 'briefing', label: '🌅 Executive Daily Briefing', desc: 'Daily Health & Metrics' },
          { id: 'knowledge', label: '📚 Sovereign Knowledge Hub', desc: 'Milestones & SA Rules' },
          { id: 'orchestrator', label: '🤖 Agent Orchestrator & Cluster', desc: 'Subsystem Controls' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveSubView(tab.id as any)}
            className={`flex flex-col text-left px-4 py-2 rounded-xl transition-all cursor-pointer shrink-0 font-mono ${
              activeSubView === tab.id
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800'
            }`}
          >
            <span className="text-xs font-black">{tab.label}</span>
            <span className="text-[9px] opacity-75 font-sans">{tab.desc}</span>
          </button>
        ))}
      </div>

      {activeSubView === 'briefing' && (
        <div className="animate-fade-in">
          <ExecutiveBusinessBriefing businessId={businessId} onActionClick={(task) => triggerNotification && triggerNotification('Task Actioned', task, 'success')} />
        </div>
      )}

      {activeSubView === 'knowledge' && (
        <div className="animate-fade-in bg-slate-900 border border-slate-800 p-6 rounded-3xl">
          <KnowledgeHub businessId={businessId} />
        </div>
      )}

      {activeSubView === 'orchestrator' && (
        <div className="animate-fade-in">
          <AgentOrchestratorPanel businessId={businessId} triggerNotification={triggerNotification} />
        </div>
      )}

      {activeSubView === 'coaches' && (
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
            { id: 'grant', icon: '🎁', name: 'Grants Advisor' },
            { id: 'research', icon: '🔍', name: 'Research Agent' }
          ].map(btn => (
            <button 
              key={btn.id}
              onClick={() => setSelectedType(btn.id as any)}
              className={`w-full p-2.5 rounded-xl text-xxs font-mono font-bold flex items-center justify-between text-left transition-all ${
                selectedType === btn.id 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/10' 
                  : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="text-sm">{btn.icon}</span>
                {btn.name}
              </span>
              <span className="text-[8px] opacity-60">SELECT →</span>
            </button>
          ))}

          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1 pt-3 mt-4 text-center">
            <span className="text-[10px] text-indigo-400 font-bold block">Need Help?</span>
            <p className="text-[9px] text-slate-500">Each coach evaluates standard municipal rules, SEFA frameworks, and regional Cash & Carries to optimize your business.</p>
          </div>
        </div>

        {/* Selected Advisor Advice Card Panel (3 Cols) */}
        <Card radius="3xl" className="lg:col-span-3 space-y-6 flex flex-col justify-between">

          {loading ? (
            <div className="py-24 text-center font-mono text-xxs space-y-2">
              <RefreshCw className="w-5 h-5 text-indigo-400 animate-spin mx-auto" />
              <span className="text-slate-500 uppercase">Calculating your checklist...</span>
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
                    <h3 className="font-extrabold text-slate-100 text-sm uppercase tracking-tight font-mono">{coach.title}</h3>
                    <span className="text-[10px] text-slate-400 block">{coach.role}  ●  {coach.slogan}</span>
                  </div>
                </div>

                {typeof advice?.confidence === 'number' && (
                  <div className="flex flex-col items-end gap-1 font-mono shrink-0">
                    <span className="text-[9px] text-slate-400">MATCH TO YOUR TRUST SCORE:</span>
                    <span className={`text-[11px] font-black tracking-wider ${coach.text}`}>
                      ★ {advice.confidence}%
                    </span>
                  </div>
                )}
              </div>

              {/* Central Recommendation */}
              <div className="bg-slate-950/70 p-5 border border-slate-800 rounded-2xl space-y-2">
                <span className="text-[9px] uppercase tracking-wider text-slate-400 font-mono block">Rule-Based Checklist Recommendation (not AI-generated):</span>
                <p className="text-xs md:text-sm tracking-tight text-slate-100 font-mono leading-relaxed">
                  "{advice?.recommendation}"
                </p>
                <button
                  type="button"
                  onClick={() => advice && handleSendMessage(`Can you expand on this recommendation with a personalized plan for my business? Here is the full reasoning behind it:\n\n${advice.thinkingModeText}`)}
                  className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer"
                >
                  <Send className="w-3 h-3" /> Ask AI Coach To Elaborate (real AI, below)
                </button>
              </div>

              {/* Reasoning (Part 2.2 Specs) */}
              <div className="space-y-3">
                <h4 className="font-mono text-[10px] font-extrabold text-slate-100 uppercase tracking-widest flex items-center gap-1.5 border-b border-slate-800 pb-2">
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
                <h4 className="font-mono text-[10px] font-extrabold text-slate-100 uppercase tracking-widest flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-emerald-400" />
                  Interactive Action Items
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {advice?.actionItems.map((act, idx) => (
                    <button 
                      key={idx}
                      onClick={() => handleActionClick(act.link)}
                      className="p-3 bg-slate-950 hover:bg-indigo-950/20 border border-slate-800 hover:border-slate-700 text-left text-xxs font-mono text-slate-100 rounded-xl flex justify-between items-center transition-all group cursor-pointer"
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
                <div className="bg-slate-950/30 p-4 border border-slate-800 rounded-2xl space-y-2">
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

              {/* LIVE CHAT CONSULTATION PANEL SPEC - PART 2 */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden flex flex-col mt-4">
                {/* Chat Header */}
                <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-[10px] font-mono font-bold text-slate-200">
                      LIVE MEMORY CONSULTATION: {coach.title.toUpperCase()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[9px] font-mono">
                      <button
                        onClick={() => setChatMode('fast')}
                        className={`px-2 py-0.5 rounded-lg font-bold transition-all ${
                          chatMode === 'fast'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                        title="Low-latency fast mode using gemini-3.1-flash-lite"
                      >
                        ⚡ Fast
                      </button>
                      <button
                        onClick={() => setChatMode('complex')}
                        className={`px-2 py-0.5 rounded-lg font-bold transition-all ${
                          chatMode === 'complex'
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                        title="Deep reasoning complex analysis using gemini-3.1-pro-preview"
                      >
                        🧠 Complex
                      </button>
                      <button
                        onClick={() => setChatMode('general')}
                        className={`px-2 py-0.5 rounded-lg font-bold transition-all ${
                          chatMode === 'general'
                            ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                        title="General tasks using gemini-3.5-flash"
                      >
                        ✨ General
                      </button>
                    </div>

                    <button
                      onClick={handleClearHistory}
                      className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                      title="Clear Conversation Memory"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Messages Display */}
                <div className="p-4 max-h-64 overflow-y-auto space-y-3 flex flex-col">
                  {chatMessages.map((msg, idx) => (
                    <div 
                      key={idx}
                      className={`max-w-[85%] p-3 rounded-xl text-xxs leading-relaxed font-sans ${
                        msg.role === 'user'
                          ? 'bg-indigo-950/40 border border-indigo-500/20 text-indigo-100 self-end rounded-tr-none'
                          : 'bg-slate-900 border border-slate-800 text-slate-300 self-start rounded-tl-none'
                      }`}
                    >
                      <div className="font-mono text-[9px] text-slate-500 mb-1 font-bold">
                        {msg.role === 'user' ? 'YOU (SMME)' : coach.title.toUpperCase()}
                      </div>
                      <p className="whitespace-pre-line">{msg.content}</p>
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-1.5">
                          <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            Verified Google Search Citations:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.sources.map((src, sIdx) => (
                              <a
                                key={sIdx}
                                href={src.uri}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2 py-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[8.5px] font-mono text-indigo-400 hover:text-indigo-300 rounded-lg flex items-center gap-1 transition-all"
                              >
                                🌐 {src.title || 'Source'}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Concrete AI Next Actions */}
                      {msg.role === 'assistant' && (
                        <AIActionButtons 
                          actions={(msg as any).recommendedActions} 
                          onExecuteAction={(target) => {
                            if (onNavigateToTab) {
                              onNavigateToTab(target as any);
                            }
                          }}
                        />
                      )}
                    </div>
                  ))}

                  {chatLoading && (
                    <div className="bg-slate-900 border border-slate-800 text-slate-400 p-3 rounded-xl rounded-tl-none text-xxs self-start max-w-[85%] flex items-center gap-2">
                      <RefreshCw className="w-3 h-3 animate-spin text-indigo-400" />
                      <span>{coach.title} is thinking...</span>
                    </div>
                  )}
                </div>

                {/* Smart Suggestion Chips */}
                <div className="px-4 pb-2 flex flex-wrap gap-1.5 border-t border-slate-900 pt-2.5">
                  {[
                    "How do I start?",
                    "What are the specific rules?",
                    "Is there a faster option?"
                  ].map((chip, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(chip)}
                      disabled={chatLoading}
                      className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 border border-slate-800 hover:border-indigo-500/30 text-[9px] font-mono text-slate-400 hover:text-indigo-400 rounded-lg cursor-pointer transition-all"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {/* Input Controls */}
                <div className="p-2 bg-slate-900 border-t border-slate-800 flex items-center gap-2">
                  <input
                    type="text"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSendMessage();
                    }}
                    placeholder={`Ask Coach ${coach.title} anything...`}
                    disabled={chatLoading}
                    className="flex-1 bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:outline-none rounded-xl px-3 py-2 text-xxs text-slate-200 disabled:opacity-50"
                  />
                  <button
                    onClick={() => handleSendMessage()}
                    disabled={!userInput.trim() || chatLoading}
                    className="p-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-950 disabled:text-slate-600 disabled:border-slate-800 border border-transparent rounded-xl text-white transition-all cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* Card action refresh */}
          <div className="border-t border-slate-800 pt-4 flex items-center justify-between font-mono text-xxs text-slate-400">
            <span>Coach Last Synchronized: Just now</span>
            <button 
              onClick={loadAdvice}
              className="flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 py-1.5 px-3 rounded-lg cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              REFRESH REASONING ADVICE
            </button>
          </div>

        </Card>

      </div>
      )}

    </div>
  );
}
