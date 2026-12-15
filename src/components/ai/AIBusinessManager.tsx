import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, 
  Sparkles, 
  AlertTriangle, 
  ArrowRight, 
  ShieldCheck, 
  CheckCircle, 
  TrendingUp,
  Volume2,
  VolumeX,
  Send,
  RefreshCw,
  FileText,
  Coins,
  Building2,
  HelpCircle,
  Zap,
  BookOpen,
  Award,
  Download,
  Search,
  CheckCircle2,
  MessageSquare,
  Calendar,
  Layers,
  Lock,
  Play,
  ShieldAlert,
  Clock,
  Sparkle
} from 'lucide-react';
import { KnowledgeBase } from '../knowledge/KnowledgeBase';
import { HighStakesConfirmationDialog, HighStakesActionType } from './HighStakesConfirmationDialog';
import { GrowthTrendsWidget } from './GrowthTrendsWidget';
import { fetchBusinessProactiveInsights, ProactiveInsight } from '../../lib/intelligence/insightsService';
import { useProactiveInsights } from '../../hooks/useProactiveInsights';
import { AGENT_NETWORK } from '../../lib/agents/agent-network';
import { AGENT_WORKFORCE } from '../../lib/agents/agent-workforce';
import { api } from '../../lib/api/APIClient';
import { supabase } from '../../lib/db/supabase';

export interface AIBusinessManagerProps {
  user?: {
    name?: string;
    businessName?: string;
    sector?: string;
    location?: string;
    yesterdayRevenue?: number;
    trustScore?: number;
    trustScoreChange?: number;
    hasSARSVerified?: boolean;
    hasCIPCVerified?: boolean;
    hasBankSynced?: boolean;
    qualifiesForSupplier?: string;
  };
  onPrepareFunding?: () => void;
  onNavigateToTab?: (tab: string) => void;
  triggerNotification?: (title: string, desc: string, type?: 'success' | 'alert' | 'info') => void;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  mode?: string;
}

export function AIBusinessManager({
  user = {
    name: 'Thokozani',
    businessName: 'Gugulethu Spaza Traders (Pty) Ltd',
    sector: 'FMCG Retail & Wholesale',
    location: 'Gugulethu, Cape Town',
    yesterdayRevenue: 1450,
    trustScore: 885,
    trustScoreChange: 15,
    hasSARSVerified: false,
    hasCIPCVerified: true,
    hasBankSynced: true,
    qualifiesForSupplier: 'SAPS Regional Uniform & Provisions Procurement'
  },
  onPrepareFunding,
  onNavigateToTab,
  triggerNotification
}: AIBusinessManagerProps) {
  const [activeSubTab, setActiveSubTab] = useState<'debrief' | 'trends' | 'chat' | 'compliance' | 'funding' | 'knowledge' | 'agent_network'>('debrief');
  const [chatMode, setChatMode] = useState<'fast' | 'complex' | 'research'>('fast');
  const [chatInput, setChatInput] = useState('');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioProgressText, setAudioProgressText] = useState<string | null>(null);

  // High-Stakes Action Dialog State
  const [highStakesDialog, setHighStakesDialog] = useState<{
    isOpen: boolean;
    actionType: HighStakesActionType;
    details?: { title?: string; description?: string };
    onConfirmAction?: (input: { amount?: number }) => Promise<void> | void;
  }>({
    isOpen: false,
    actionType: 'APPLY_FUNDING'
  });

  const [isRunningWorkforceOps, setIsRunningWorkforceOps] = useState(false);
  const [workforceOpsResult, setWorkforceOpsResult] = useState<any>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  // Real verification flags off the businesses row -- the Funding Matcher
  // tab's readiness checklist used to be static markup (always showing
  // "CIPC Registration Verified"/"DHA 3D Director Biometrics -- Home
  // Affairs match passed"/"Bank Statement Feed Synced" with a fixed
  // "Readiness: 88%") regardless of whether any of that was actually true
  // for the signed-in business, sitting directly above a button that
  // files a real SEFA funding application.
  const [verificationFlags, setVerificationFlags] = useState<{
    cipc_active?: boolean;
    sars_active?: boolean;
    id_verified?: boolean;
    bank_account_opened?: boolean;
  }>({});

  // Resolve the caller's own business once -- the various callers of this
  // component (HomePortal, PlatformModulesHub) only pass cosmetic display
  // fields (name/trustScore/etc.), never a real businessId, so the agent
  // endpoints below (which are authenticated and scoped to the caller's
  // own business server-side) need it looked up here.
  useEffect(() => {
    let cancelled = false;
    api.get<{ success: boolean; business: { id: string; cipc_active?: boolean; sars_active?: boolean; id_verified?: boolean; bank_account_opened?: boolean } }>('/onboarding/business')
      .then((res) => {
        if (!cancelled && res.business) {
          setBusinessId(res.business.id);
          setVerificationFlags({
            cipc_active: res.business.cipc_active,
            sars_active: res.business.sars_active,
            id_verified: res.business.id_verified,
            bank_account_opened: res.business.bank_account_opened
          });
        }
      })
      .catch((e) => console.warn('Could not resolve own business for AI agent workforce:', e));
    return () => {
      cancelled = true;
    };
  }, []);

  // This tab's "Coach Thokozani" is the same funding advisor as
  // AIAdvisorDashboard's 'funding' coach (both ultimately call
  // POST /api/advisor/chat with advisorType: 'funding') -- but this
  // component used to keep its own separate, never-persisted chatHistory,
  // so a trader talking to "Coach Thokozani" here and the identical coach
  // in AIAdvisorDashboard saw two silently diverging conversations for
  // what's presented as one consistent advisor. Load/save through the
  // same business_conversations row (keyed by business_id + advisor_type)
  // AIAdvisorDashboard already uses, so both surfaces share one memory.
  useEffect(() => {
    if (!businessId) return;
    let cancelled = false;
    supabase
      .from('business_conversations')
      .select('messages')
      .eq('business_id', businessId)
      .eq('advisor_type', 'funding')
      .single()
      .then(({ data, error }: { data: { messages?: Array<{ role: string; content: string }> } | null; error: { message: string } | null }) => {
        if (cancelled || error || !data?.messages?.length) return;
        setChatHistory(
          data.messages.map((m, idx) => ({
            id: `shared-${idx}`,
            sender: m.role === 'assistant' ? 'ai' : 'user',
            text: m.content,
            timestamp: ''
          }))
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [businessId]);

  const saveSharedFundingConversation = (history: ChatMessage[]) => {
    if (!businessId) return;
    supabase
      .from('business_conversations')
      .upsert({
        id: `${businessId}_funding`,
        business_id: businessId,
        advisor_type: 'funding',
        messages: history.map(m => ({ role: m.sender === 'ai' ? 'assistant' : 'user', content: m.text })),
        updated_at: new Date()
      })
      .then(({ error }: { error: { message: string } | null }) => {
        if (error) console.warn('Could not save shared funding conversation:', error.message);
      })
      .catch((e: unknown) => console.warn('Could not save shared funding conversation:', e));
  };

  // Runs the real per-business agent orchestration (success/growth/
  // compliance/briefing agents) for the signed-in owner's own business.
  // This used to call POST /api/agents/daily-operations -- an admin-only
  // route that runs the scheduled workflow across EVERY business on the
  // platform -- from this trader-facing button, so any real (non-admin)
  // business owner clicking it always got a 403.
  const handleRunDailyOperationsCycle = async () => {
    if (!businessId) {
      triggerNotification?.('Not Ready', 'Still loading your business profile -- try again in a moment.', 'alert');
      return;
    }
    setIsRunningWorkforceOps(true);
    try {
      const res = await api.get<{ success: boolean; recommendations?: string[] }>(`/agents/daily-summary/${businessId}`);
      setWorkforceOpsResult(res);
      triggerNotification?.('Workforce Check-in Complete', 'Your success, growth, compliance, and briefing agents have refreshed their assessment.', 'success');
    } catch (e) {
      triggerNotification?.('Operations Error', 'Failed to run today’s agent check-in', 'alert');
    } finally {
      setIsRunningWorkforceOps(false);
    }
  };

  // Dynamic Proactive Insights Hook
  const {
    insights: proactiveInsights,
    taxDeadlines,
    expiringCertificates,
    fundingAlerts,
    isLoading: isFetchingInsights,
    refreshInsights
  } = useProactiveInsights(user.businessName || 'default-biz');

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      id: 'm-1',
      sender: 'ai',
      // Was "I'm connected directly to CIPC registries, SARS eFiling
      // guidelines, SEFA grant channels..." -- this is a Gemini chat
      // (backend/routes/ai.js's /advisor/chat) with guidance on those
      // topics in its system prompt, not a live registry integration.
      text: `Molo ${user.name}! I am Coach Thokozani, your Proactive Business Manager. I can guide you on CIPC registration, SARS eFiling, SEFA grant readiness, and local wholesale pricing pools. How can I assist your business growth today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isAiThinking]);

  // Voice synthesis player using SpeechSynthesis or API
  const handlePlayVoiceBriefing = (textToSpeak?: string) => {
    const text = textToSpeak || `Good morning ${user.name}. Yesterday you recorded R${user.yesterdayRevenue} in cash receipts. Your Trust Score is ${user.trustScore || 885} points. You qualify for ${user.qualifiesForSupplier} under SEFA preferred buyer credits. Verify your SARS Tax Pin now to unlock Gold Tier.`;

    if (isPlayingAudio) {
      window.speechSynthesis?.cancel();
      setIsPlayingAudio(false);
      setAudioProgressText(null);
      return;
    }

    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      
      utterance.onstart = () => {
        setIsPlayingAudio(true);
        setAudioProgressText('Playing Coach Thokozani Voice Briefing...');
      };

      utterance.onend = () => {
        setIsPlayingAudio(false);
        setAudioProgressText(null);
      };

      utterance.onerror = () => {
        setIsPlayingAudio(false);
        setAudioProgressText(null);
      };

      window.speechSynthesis.speak(utterance);
    } else {
      triggerNotification?.('Voice Synthesis', 'Speech playback is not supported in this browser.', 'info');
    }
  };

  // AI Chat submission handler calling backend /api/ai/advisor/chat
  const handleSendMessage = async (customPrompt?: string) => {
    const messageText = customPrompt || chatInput.trim();
    if (!messageText || isAiThinking) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: messageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatHistory(prev => [...prev, userMsg]);
    if (!customPrompt) setChatInput('');
    setIsAiThinking(true);

    try {
      const data = await api.post<{ success: boolean; text?: string; reply?: string }>('/ai/advisor/chat', {
        messages: [...chatHistory.map(m => ({ role: m.sender === 'ai' ? 'assistant' : 'user', content: m.text })), { role: 'user', content: messageText }],
        advisorType: 'funding',
        mode: chatMode
      });

      // No canned "I have analyzed your request..." claim when the API
      // call succeeds but returns no real text/reply -- that used to show
      // unconditionally on this specific edge case with no disclosure,
      // unlike the honest catch-block fallback below for an actual request
      // failure. An empty-but-successful response gets the same honest
      // treatment instead of a fabricated-sounding "analyzed" claim.
      const replyText = (data.success && data.text) ? data.text
        : data.reply ? data.reply
        : null;

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: replyText ?? `Sorry ${user.name}, the advisor service didn't return a response just now. Please try again in a moment.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mode: chatMode
      };

      setChatHistory(prev => {
        const next = [...prev, aiMsg];
        saveSharedFundingConversation(next);
        return next;
      });
    } catch (err: any) {
      console.error('AI Manager error:', err);
      // No fabricated, plausible-sounding personalized reply here --
      // that used to interpolate the real user's name/trust score into a
      // canned recommendation and present it as if the AI had actually
      // analyzed the request, when the request had in fact just failed.
      const fallbackMsg: ChatMessage = {
        id: `ai-err-${Date.now()}`,
        sender: 'ai',
        text: `Sorry ${user.name}, I couldn't reach the advisor service just now. Please try again in a moment.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatHistory(prev => [...prev, fallbackMsg]);
    } finally {
      setIsAiThinking(false);
    }
  };

  // High-stakes action trigger helpers
  // These three "High-Stakes Actions" used to be pure theatre: a
  // legal-sounding confirmation dialog (with an "I, as authorized
  // representative..." checkbox) followed by a fixed setTimeout and a
  // fabricated success notification -- e.g. a hardcoded
  // "Reference token #SEFA-78921" that no real SEFA system ever issued.
  // A township trader with no reason to doubt the UI could easily believe
  // they had actually submitted a funding application or a regulatory
  // filing. SEFA funding now calls the real, already-authenticated
  // funding.js service (submit + auto-underwrite). SARS/CIPC have no real
  // backend integration behind the specific one-click flow shown here (no
  // tax number or beneficial-ownership data is even collected), so those
  // two now say plainly that they're illustrative and hand off to the
  // real verification screens instead of claiming a submission occurred.
  const triggerSEFAFundingHighStakes = async () => {
    setHighStakesDialog({
      isOpen: true,
      actionType: 'APPLY_FUNDING',
      details: {
        title: 'High-Stakes Action: Submit SEFA Micro-Loan Application',
        description: `You are authorizing Coach Thokozani to submit a funding application for ${user.businessName}, underwritten automatically against your current Trust Score and compliance ledger.`
      },
      onConfirmAction: async ({ amount }) => {
        if (!businessId) {
          throw new Error('Your business profile is still loading -- please try again in a moment.');
        }
        const submitRes = await api.post<{ success: boolean; application: { id: string } }>('/funding/apply', { amount });
        const review = await api.post<{ success: boolean; decision: 'approved' | 'referred' | 'declined'; reason: string; underwrittenRate: string }>(
          `/funding/${submitRes.application.id}/review`,
          {}
        );
        setHighStakesDialog(prev => ({ ...prev, isOpen: false }));

        if (review.decision === 'approved') {
          triggerNotification?.(
            'SEFA Application Approved 💰',
            `R${(amount || 0).toLocaleString()} at ${review.underwrittenRate}. ${review.reason}`,
            'success'
          );
        } else if (review.decision === 'referred') {
          triggerNotification?.('SEFA Application Referred for Review', review.reason, 'info');
        } else {
          triggerNotification?.('SEFA Application Declined', review.reason, 'alert');
        }
        if (onPrepareFunding) onPrepareFunding();
      }
    });
  };

  const triggerSARSHighStakes = async () => {
    setHighStakesDialog({
      isOpen: true,
      actionType: 'SUBMIT_SARS_PIN',
      details: {
        title: 'High-Stakes Action: Connect SARS Tax Clearance Pin',
        description: `This walks through what connecting a SARS Tax Clearance Pin involves. No pin is collected here -- continue to Verification to enter it for real and earn Trust Score points.`
      },
      onConfirmAction: async () => {
        setHighStakesDialog(prev => ({ ...prev, isOpen: false }));
        triggerNotification?.(
          'Continue in Verification Centre',
          'Enter your real SARS Tax Clearance Pin there to complete verification and earn Trust Score points.',
          'info'
        );
        onNavigateToTab?.('verification');
      }
    });
  };

  const triggerCIPCHighStakes = async () => {
    setHighStakesDialog({
      isOpen: true,
      actionType: 'UPDATE_CIPC_BO',
      details: {
        title: 'High-Stakes Action: File CIPC Beneficial Ownership Declaration',
        description: `This walks through what a CIPC Beneficial Ownership filing involves. No filing happens here -- continue to Compliance to complete it through a registered CIPC channel.`
      },
      onConfirmAction: async () => {
        setHighStakesDialog(prev => ({ ...prev, isOpen: false }));
        triggerNotification?.(
          'Continue in Compliance Centre',
          'File your Beneficial Ownership declaration through a registered CIPC channel there.',
          'info'
        );
        onNavigateToTab?.('compliance');
      }
    });
  };

  return (
    <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-900 border border-indigo-500/30 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden space-y-6">
      {/* Background Glow FX */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-indigo-500/20 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/30 border border-indigo-500/50 flex items-center justify-center text-2xl shadow-inner shrink-0 text-white font-bold">
            🤖
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-indigo-400 uppercase tracking-widest block">
                Proactive AI Business Manager
              </span>
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold rounded-full border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live Engine
              </span>
            </div>
            <p className="text-xs text-slate-300 font-medium">
              Powered by Gemini 3.6 Flash & Coach Thokozani Strategic Advisor
            </p>
          </div>
        </div>

        {/* Audio Briefing Button */}
        <button
          onClick={() => handlePlayVoiceBriefing()}
          className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
            isPlayingAudio
              ? 'bg-rose-500/20 border-rose-500/40 text-rose-300 animate-pulse'
              : 'bg-indigo-900/40 hover:bg-indigo-800/60 border-indigo-500/30 text-indigo-200'
          }`}
        >
          {isPlayingAudio ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-indigo-400" />}
          <span>{isPlayingAudio ? 'Stop Audio' : 'Listen to Briefing'}</span>
        </button>
      </div>

      {audioProgressText && (
        <div className="p-3 bg-indigo-950/60 border border-indigo-500/30 rounded-xl text-xs text-indigo-200 font-mono flex items-center gap-2 animate-pulse">
          <Volume2 className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>{audioProgressText}</span>
        </div>
      )}

      {/* Navigation Tabs Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveSubTab('debrief')}
          className={`px-4 py-2 text-xs font-mono font-bold uppercase rounded-xl transition flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'debrief'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-amber-400" /> Daily Debrief
        </button>

        <button
          onClick={() => setActiveSubTab('trends')}
          className={`px-4 py-2 text-xs font-mono font-bold uppercase rounded-xl transition flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'trends'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Growth Trends
        </button>

        <button
          onClick={() => setActiveSubTab('chat')}
          className={`px-4 py-2 text-xs font-mono font-bold uppercase rounded-xl transition flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'chat'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 text-indigo-400" /> Live AI Advisor Chat
        </button>

        <button
          onClick={() => setActiveSubTab('compliance')}
          className={`px-4 py-2 text-xs font-mono font-bold uppercase rounded-xl transition flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'compliance'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Compliance Guard
        </button>

        <button
          onClick={() => setActiveSubTab('funding')}
          className={`px-4 py-2 text-xs font-mono font-bold uppercase rounded-xl transition flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'funding'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <Coins className="w-3.5 h-3.5 text-amber-300" /> Funding Matcher
        </button>

        <button
          onClick={() => setActiveSubTab('knowledge')}
          className={`px-4 py-2 text-xs font-mono font-bold uppercase rounded-xl transition flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'knowledge'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-purple-400" /> SMME Knowledge Base
        </button>

        <button
          onClick={() => setActiveSubTab('agent_network')}
          className={`px-4 py-2 text-xs font-mono font-bold uppercase rounded-xl transition flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'agent_network'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'bg-slate-900/80 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <Bot className="w-3.5 h-3.5 text-emerald-400" /> Agent Network ({AGENT_NETWORK.agents.length})
        </button>
      </div>

      {/* TAB 1: DAILY DEBRIEF */}
      {activeSubTab === 'debrief' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-100 tracking-tight">
              Good morning, {user.name} 👋
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Here is your daily proactive business intelligence summary for <strong className="text-slate-200">{user.businessName}</strong>.
            </p>
          </div>

          {/* Growth Trends Performance Analytics Widget */}
          <GrowthTrendsWidget
            businessName={user.businessName}
            currentTrustScore={user.trustScore || 885}
            onAskAI={(promptText) => {
              setActiveSubTab('chat');
              handleSendMessage(promptText);
            }}
            onPrepareFunding={triggerSEFAFundingHighStakes}
            triggerNotification={triggerNotification}
          />

          {/* DYNAMIC PROACTIVE INSIGHTS FEED */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100 tracking-tight flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" /> Dynamic AI Proactive Insights & Deadlines
              </h3>
              <button
                onClick={() => refreshInsights()}
                disabled={isFetchingInsights}
                className="text-xxs font-mono text-indigo-400 hover:text-slate-100 flex items-center gap-1 transition cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${isFetchingInsights ? 'animate-spin' : ''}`} /> Refresh Insights
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {proactiveInsights.map((ins) => (
                <div
                  key={ins.id}
                  className={`p-4 rounded-xl border space-y-2.5 transition ${
                    ins.severity === 'critical'
                      ? 'bg-rose-950/20 border-rose-500/30 text-rose-200'
                      : ins.severity === 'warning'
                      ? 'bg-amber-950/20 border-amber-500/30 text-amber-200'
                      : 'bg-indigo-950/20 border-indigo-500/30 text-indigo-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${
                        ins.severity === 'critical'
                          ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                          : ins.severity === 'warning'
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                          : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      }`}
                    >
                      {ins.severity}
                    </span>
                    {ins.dueDate && (
                      <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" /> Due: {ins.dueDate}
                      </span>
                    )}
                  </div>

                  <h4 className="font-bold text-xs text-slate-100 leading-snug">{ins.title}</h4>
                  <p className="text-xxs text-slate-300 leading-relaxed">{ins.description}</p>

                  <div className="pt-1 flex items-center justify-between border-t border-slate-800/60">
                    <span className="text-[9px] font-mono text-slate-500">Source: {ins.source}</span>
                    <button
                      onClick={() => {
                        if (ins.actionTab === 'funding') {
                          triggerSEFAFundingHighStakes();
                        } else if (ins.actionTab === 'compliance') {
                          triggerSARSHighStakes();
                        } else if (onNavigateToTab) {
                          onNavigateToTab(ins.actionTab);
                        }
                      }}
                      className="text-xxs font-bold text-indigo-300 hover:text-slate-100 flex items-center gap-1 transition cursor-pointer"
                    >
                      {ins.actionText} <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 font-sans text-sm text-slate-200 bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-inner">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>
                Yesterday you recorded <strong className="text-slate-100 font-mono text-base">R{user.yesterdayRevenue}</strong> in cash receipts via WhatsApp ledger.
              </span>
            </div>

            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-indigo-400 shrink-0" />
              <span>
                Your Trust Score reached <strong className="text-indigo-300 font-mono text-base">{user.trustScore || 885} PTS</strong> (+{user.trustScoreChange || 15} pts this week).
              </span>
            </div>

            {!user.hasSARSVerified && (
              <div className="flex items-center gap-3 text-amber-300 bg-amber-950/30 p-3 rounded-xl border border-amber-500/20">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <span className="text-xs sm:text-sm">
                  ⚠️ You need your <strong>SARS Tax Pin verification</strong> to unlock Gold Tier & SEFA funding guarantees.
                </span>
              </div>
            )}

            <div className="flex items-center gap-3 text-indigo-200 bg-indigo-950/30 p-3 rounded-xl border border-indigo-500/20">
              <Sparkles className="w-5 h-5 text-indigo-400 shrink-0" />
              <span className="text-xs sm:text-sm">
                💡 You qualify for <strong>{user.qualifiesForSupplier}</strong> under SEFA preferred buyer credits.
              </span>
            </div>
          </div>

          {/* Action Triggers Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={triggerSEFAFundingHighStakes}
              className="p-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition text-left font-medium text-sm shadow-lg shadow-indigo-600/20 flex items-center justify-between gap-3 cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-indigo-200 shrink-0" />
                <div>
                  <p className="font-bold">Prepare SEFA Funding Package</p>
                  <p className="text-xxs text-indigo-200">Auto-compile verified records for micro-loans</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
            </button>

            <button
              onClick={triggerSARSHighStakes}
              className="p-4 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition text-left font-medium text-sm border border-slate-700 flex items-center justify-between gap-3 cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="font-bold">Verify SARS Tax Pin</p>
                  <p className="text-xxs text-slate-400">Unlock +100 Trust Points instantly</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: GROWTH TRENDS ANALYTICS */}
      {activeSubTab === 'trends' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <GrowthTrendsWidget
            businessName={user.businessName}
            currentTrustScore={user.trustScore || 885}
            onAskAI={(promptText) => {
              setActiveSubTab('chat');
              handleSendMessage(promptText);
            }}
            onPrepareFunding={triggerSEFAFundingHighStakes}
            triggerNotification={triggerNotification}
          />
        </div>
      )}

      {/* TAB 3: LIVE AI ADVISOR CHAT */}
      {activeSubTab === 'chat' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/90 p-3 rounded-xl border border-slate-800">
            <span className="text-xs font-mono font-bold text-slate-300">
              AI Intelligence Mode:
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setChatMode('fast')}
                className={`px-3 py-1 text-xs font-mono rounded-lg transition ${
                  chatMode === 'fast'
                    ? 'bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-100'
                }`}
              >
                ⚡ Sub-Second Fast
              </button>

              <button
                onClick={() => setChatMode('complex')}
                className={`px-3 py-1 text-xs font-mono rounded-lg transition ${
                  chatMode === 'complex'
                    ? 'bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 font-bold'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-100'
                }`}
              >
                🧠 Deep Reasoning
              </button>

              <button
                onClick={() => setChatMode('research')}
                className={`px-3 py-1 text-xs font-mono rounded-lg transition ${
                  chatMode === 'research'
                    ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-100'
                }`}
              >
                🔎 Grounded Research
              </button>
            </div>
          </div>

          {/* Chat Messages Log */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 h-80 overflow-y-auto space-y-4 font-sans text-xs">
            {chatHistory.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'ai' && (
                  <div className="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-sm font-bold text-white shrink-0">
                    🤖
                  </div>
                )}

                <div
                  className={`max-w-xl p-3.5 rounded-2xl leading-relaxed space-y-2 ${
                    msg.sender === 'user'
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800/40">
                    <span className="font-mono">{msg.timestamp}</span>
                    {msg.sender === 'ai' && (
                      <button
                        onClick={() => handlePlayVoiceBriefing(msg.text)}
                        className="text-indigo-400 hover:text-slate-100 flex items-center gap-1 cursor-pointer font-mono"
                      >
                        <Volume2 className="w-3 h-3" /> Listen
                      </button>
                    )}
                  </div>
                </div>

                {msg.sender === 'user' && (
                  <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-slate-300 shrink-0">
                    👤
                  </div>
                )}
              </div>
            ))}

            {isAiThinking && (
              <div className="flex items-center gap-2 text-xs font-mono text-indigo-400 bg-indigo-950/40 p-3 rounded-xl border border-indigo-500/30 w-fit">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Coach Thokozani is formulating guidance...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Question Chips */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => handleSendMessage('How do I clear CIPC late annual return penalties?')}
              className="px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-[11px] rounded-lg border border-slate-700 transition cursor-pointer"
            >
              💡 How do I clear CIPC late return penalties?
            </button>
            <button
              onClick={() => handleSendMessage('What are the exact SARS VAT201 filing deadlines?')}
              className="px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-[11px] rounded-lg border border-slate-700 transition cursor-pointer"
            >
              📅 SARS VAT201 Filing Deadlines
            </button>
            <button
              onClick={() => handleSendMessage('How can I join a bulk wholesale buying pool in my township?')}
              className="px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-[11px] rounded-lg border border-slate-700 transition cursor-pointer"
            >
              📦 Wholesale Bulk Buying Pools
            </button>
          </div>

          {/* Chat Input Bar */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Ask Coach Thokozani anything about CIPC, SARS, SEFA, or wholesale stock..."
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-sans"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={isAiThinking || !chatInput.trim()}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl transition font-medium text-xs flex items-center gap-2 cursor-pointer shadow-md shadow-indigo-600/30"
            >
              <Send className="w-3.5 h-3.5" /> Send
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: COMPLIANCE GUARD */}
      {activeSubTab === 'compliance' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-100 tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" /> South African Regulatory & Compliance Guard
            </h3>
            <span className="text-xxs font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
              Audit Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-bold text-slate-200 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-indigo-400" /> CIPC Company Status
                </span>
                <span className="text-emerald-400 font-mono font-bold">VERIFIED</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                • <strong>Annual Returns:</strong> Filed within 30 business days of anniversary. Late filing penalty is R150–R4,000.
              </p>
              <p className="text-slate-300 leading-relaxed">
                • <strong>Beneficial Ownership (BO):</strong> Discloses direct/indirect voting shareholders (GLA Act AML code). Non-compliance risks up to R1M penalty.
              </p>
              <button
                onClick={triggerCIPCHighStakes}
                className="w-full py-2 bg-indigo-950 hover:bg-indigo-900 border border-indigo-800 text-indigo-300 rounded-lg transition font-medium flex items-center justify-center gap-1 cursor-pointer"
              >
                File Beneficial Ownership Disclosure <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-bold text-slate-200 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-amber-400" /> SARS Tax Compliance
                </span>
                <span className="text-amber-400 font-mono font-bold">PIN REQUIRED</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                • <strong>EMP201 Payroll (PAYE/UIF/SDL):</strong> Due by 7th monthly. Late penalty is 10% plus interest.
              </p>
              <p className="text-slate-300 leading-relaxed">
                • <strong>VAT201 Return:</strong> Due by 25th bi-monthly.
              </p>
              <button
                onClick={triggerSARSHighStakes}
                className="w-full py-2 bg-amber-950 hover:bg-amber-900 border border-amber-800 text-amber-300 rounded-lg transition font-medium flex items-center justify-center gap-1 cursor-pointer"
              >
                Submit SARS Tax Pin Now <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FUNDING MATCHER */}
      {activeSubTab === 'funding' && (() => {
        const checklist = [
          { key: 'cipc_active' as const, label: 'CIPC Registration', done: 'Format-verified & recorded', pending: 'Not yet verified' },
          { key: 'bank_account_opened' as const, label: 'Bank Account', done: 'Format-verified & recorded', pending: 'Not yet verified' },
          { key: 'id_verified' as const, label: 'Owner ID', done: 'Format-verified & recorded', pending: 'Not yet verified' },
          { key: 'sars_active' as const, label: 'SARS Tax Clearance', done: 'Format-verified & recorded', pending: 'Pending upload' }
        ];
        const doneCount = checklist.filter((c) => verificationFlags[c.key]).length;
        const readiness = Math.round((doneCount / checklist.length) * 100);

        return (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-100 tracking-tight flex items-center gap-2">
              <Coins className="w-5 h-5 text-amber-400" /> SEFA & Development Grant Readiness
            </h3>
            <span className="text-xs font-mono text-indigo-300 bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/30">
              Readiness: {readiness}% ({doneCount}/{checklist.length} checks recorded)
            </span>
          </div>

          <div className="p-5 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {checklist.map((item) => {
                const complete = !!verificationFlags[item.key];
                return (
                  <div key={item.key} className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center gap-3">
                    {complete ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                    )}
                    <div>
                      <p className="font-bold text-slate-200">{item.label}</p>
                      <p className={`text-xxs ${complete ? 'text-slate-400' : 'text-amber-300'}`}>
                        {complete ? item.done : item.pending}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-[10px] text-slate-500 font-sans">
              These reflect format-only verification checks recorded for your business, not a live CIPC/SARS/DHA registry or biometric confirmation.
            </p>

            <div className="p-4 bg-indigo-950/40 border border-indigo-500/30 rounded-xl space-y-2">
              <p className="font-bold text-indigo-200">💰 Micro-Loan & Grant Opportunities Ready:</p>
              <ul className="space-y-1 text-slate-300 pl-4 list-disc text-xxs sm:text-xs">
                <li><strong>SEFA Micro-Finance Loan:</strong> Up to R250,000 for equipment & working capital.</li>
                <li><strong>SEDA Technology Subsidy:</strong> 80% grant coverage for POS terminals and solar units.</li>
                <li><strong>NYDA Youth Grant:</strong> Up to R50,000 for entrepreneurs aged 18-35.</li>
              </ul>
            </div>

            <button
              onClick={triggerSEFAFundingHighStakes}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-indigo-200" /> Transmit SEFA Application Package
            </button>
          </div>
        </div>
        );
      })()}

      {/* TAB 5: KNOWLEDGE BASE REPOSITORY */}
      {activeSubTab === 'knowledge' && (
        <KnowledgeBase
          onAskAI={(promptText) => {
            setActiveSubTab('chat');
            handleSendMessage(promptText);
          }}
          onNavigateToTab={onNavigateToTab}
        />
      )}

      {/* TAB 6: AGENT NETWORK & WORKFORCE */}
      {activeSubTab === 'agent_network' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Permanent AI Agent Workforce Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/30 p-6 rounded-2xl shadow-2xl space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-400" /> Permanent AI Agent Workforce & Operations
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  8 Permanent AI Agents, running on a once-daily and once-weekly schedule across the platform (not a continuous morning/afternoon timetable).
                </p>
              </div>
              <button
                onClick={handleRunDailyOperationsCycle}
                disabled={isRunningWorkforceOps}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition cursor-pointer"
              >
                {isRunningWorkforceOps ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-indigo-200" /> Executing Daily Workflow...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 text-emerald-400 fill-emerald-400" /> Run Daily Operations Cycle
                  </>
                )}
              </button>
            </div>

            {/* Agent Check-in Summary -- reflects the real per-business
                orchestration result from POST /api/agents/daily-summary/:id
                (success/growth/compliance/briefing agents), not a
                platform-wide operations run. */}
            {workforceOpsResult && (
              <div className="p-4 bg-slate-950/90 border border-emerald-500/30 rounded-xl space-y-3 animate-in fade-in duration-300">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4" /> Agent Check-in Complete
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {new Date().toLocaleTimeString()}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-xxs text-slate-400 block">Health Score</span>
                    <span className="font-bold text-slate-100 text-sm">{workforceOpsResult.health?.health?.score ?? '--'}/100</span>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-xxs text-slate-400 block">Opportunities</span>
                    <span className="font-bold text-emerald-400 text-sm">{workforceOpsResult.opportunities?.length ?? 0} Found</span>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-xxs text-slate-400 block">Compliance</span>
                    <span className={`font-bold text-sm ${workforceOpsResult.compliance?.allCompliant ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {workforceOpsResult.compliance?.allCompliant ? 'All Clear' : `${workforceOpsResult.compliance?.issues?.length ?? 0} Issue(s)`}
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-xxs text-slate-400 block">Weekly Progress</span>
                    <span className="font-bold text-amber-400 text-sm">{workforceOpsResult.briefing?.weeklyProgress ?? '--'}%</span>
                  </div>
                </div>
                {workforceOpsResult.recommendations?.length > 0 && (
                  <div className="text-xxs text-slate-300 space-y-1 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                    <span className="font-bold text-indigo-300 block">Top Recommendation:</span>
                    <p>• {workforceOpsResult.recommendations[0]}</p>
                  </div>
                )}
              </div>
            )}

            {/* Permanent Agent Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              {Object.entries(AGENT_WORKFORCE).map(([key, agent]) => (
                <div
                  key={key}
                  className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2 hover:border-indigo-500/40 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-indigo-300 uppercase tracking-wider">
                      {agent.name}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/40">
                      {agent.schedule}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-200">{agent.role}</p>
                  <div className="space-y-1 text-xxs text-slate-400">
                    <span className="text-slate-500 font-bold block">Duties:</span>
                    <ul className="list-disc pl-3.5 space-y-0.5">
                      {agent.duties.slice(0, 3).map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <Bot className="w-5 h-5 text-emerald-400" /> Ask Coach Thokozani About...
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  One AI advisor, with your real Business DNA & Trust Score -- these are quick-start prompts for topics it can help with, not separate specialist systems.
                </p>
              </div>
              <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold rounded-full">
                10 Quick Prompts
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {AGENT_NETWORK.agents.map((agent) => (
                <div
                  key={agent.id}
                  onClick={() => {
                    setActiveSubTab('chat');
                    handleSendMessage(`Consult with ${agent.label} regarding ${agent.description}`);
                  }}
                  className="p-4 bg-slate-950 border border-slate-800 hover:border-indigo-500/50 rounded-xl transition cursor-pointer group space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{agent.icon}</span>
                    <span className="text-[10px] font-mono font-bold text-indigo-400 group-hover:underline flex items-center gap-1">
                      Ask About This <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-100 group-hover:text-indigo-300 transition-colors">
                    {agent.label}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {agent.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* HIGH-STAKES ACTION CONFIRMATION DIALOG */}
      <HighStakesConfirmationDialog
        isOpen={highStakesDialog.isOpen}
        actionType={highStakesDialog.actionType}
        businessName={user.businessName || 'Gugulethu Spaza Traders (Pty) Ltd'}
        details={highStakesDialog.details}
        onClose={() => setHighStakesDialog(prev => ({ ...prev, isOpen: false }))}
        onConfirm={async (input) => {
          if (highStakesDialog.onConfirmAction) {
            await highStakesDialog.onConfirmAction(input);
          }
        }}
      />
    </div>
  );
}
