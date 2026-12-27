import React, { useState } from 'react';
import BackButton from './ui/BackButton';
import AIActionButtons from './ai/AIActionButtons';
import EconomicAcademyPanel from './academy/EconomicAcademyPanel';
import { Card } from './ui/Card';
import {
  Sparkles,
  GraduationCap,
  Map,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';

interface GlobalAssistantProps {
  score: number;
  businessName: string;
  onAdvanceTrustScore?: (increase: number) => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export default function GlobalAssistant({
  score,
  businessName,
  onAdvanceTrustScore,
  triggerNotification
}: GlobalAssistantProps) {
  const [activeAssistant, setActiveAssistant] = useState<'kasi' | 'compliance' | 'funding' | 'academy'>('kasi');
  const [aiMode, setAiMode] = useState<'fast' | 'complex' | 'general'>('fast');
  const [activeModelInfo, setActiveModelInfo] = useState<{ model: string; latencyMs?: number }>({ model: 'gemini-3.1-flash-lite' });
  const [assistantReply, setAssistantReply] = useState<string>('');
  const [interestInput, setInterestInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleQuerySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interestInput.trim()) return;

    setIsLoading(true);
    setAssistantReply('');

    let promptSuffix = '';
    if (activeAssistant === 'compliance') promptSuffix = ' Focus exclusively on municipal permits, CIPC bylaws, tax exemption affidavits, and BBBEE levels.';
    if (activeAssistant === 'funding') promptSuffix = ' Focus exclusively on NEF/SEFA micro-loan parameters, cash balance ratios, and bank account linkages.';

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: interestInput + promptSuffix,
          score,
          name: businessName,
          mode: aiMode
        })
      });

      if (res.ok) {
        const data = await res.json();
        setAssistantReply(data.reply);
        setActiveModelInfo({
          model: data.model || (aiMode === 'fast' ? 'gemini-3.1-flash-lite' : aiMode === 'complex' ? 'gemini-3.1-pro-preview' : 'gemini-3.5-flash'),
          latencyMs: data.latencyMs
        });
      } else {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || 'API failure');
      }
    } catch (err: any) {
      // Previously this showed a fabricated, confident-sounding answer to
      // the user's actual question (with an artificial delay to mimic real
      // AI latency) whenever the request failed for ANY reason -- missing
      // API key, network error, rate limit -- with nothing to tell it apart
      // from a genuine AI reply. Show an honest unavailability message
      // instead.
      setAssistantReply(
        err?.message?.includes('GEMINI_API_KEY')
          ? "⚠️ Coach Thokozani's AI isn't configured for this deployment yet. Please try again later or contact support."
          : "⚠️ Coach Thokozani is temporarily unavailable. Please check your connection and try again in a moment."
      );
    } finally {
      setIsLoading(false);
      setInterestInput('');
    }
  };

  return (
    <Card radius="3xl" padding="none" className="p-5 shadow-xl space-y-5" id="global-assistants-panel">
      <div className="flex justify-between items-center border-b border-slate-800 pb-3">
        <BackButton showHome id="assistant-back-btn" />
      </div>

      {/* SELECTION TABS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 border-b border-slate-800 pb-3" id="assistants-grid-layout">
        <button
          onClick={() => setActiveAssistant('kasi')}
          className={`p-3 rounded-xl border text-center space-y-1 transition-all ${
            activeAssistant === 'kasi'
              ? 'border-blue-500/30 bg-blue-500/10 text-slate-100'
              : 'border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-100'
          }`}
        >
          <Sparkles className="w-4 h-4 mx-auto text-blue-400" />
          <span className="font-extrabold block text-xxs leading-none pt-1">General Assistant</span>
        </button>

        <button
          onClick={() => setActiveAssistant('compliance')}
          className={`p-3 rounded-xl border text-center space-y-1 transition-all ${
            activeAssistant === 'compliance'
              ? 'border-blue-500/30 bg-blue-500/10 text-slate-100'
              : 'border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-100'
          }`}
        >
          <ShieldCheck className="w-4 h-4 mx-auto text-emerald-400" />
          <span className="font-extrabold block text-xxs leading-none pt-1">Compliance Assistant</span>
        </button>

        <button
          onClick={() => setActiveAssistant('funding')}
          className={`p-3 rounded-xl border text-center space-y-1 transition-all ${
            activeAssistant === 'funding'
              ? 'border-blue-500/30 bg-blue-500/10 text-slate-100'
              : 'border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-100'
          }`}
        >
          <Map className="w-4 h-4 mx-auto text-sky-400" />
          <span className="font-extrabold block text-xxs leading-none pt-1">Funding Assistant</span>
        </button>

        <button
          onClick={() => setActiveAssistant('academy')}
          className={`p-3 rounded-xl border text-center space-y-1 transition-all relative ${
            activeAssistant === 'academy'
              ? 'border-blue-500/30 bg-blue-500/10 text-slate-100'
              : 'border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-100'
          }`}
        >
          <div className="absolute top-1.5 right-1.5 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
          </div>
          <GraduationCap className="w-4 h-4 mx-auto text-purple-400 animate-pulse" />
          <span className="font-extrabold block text-xxs leading-none pt-1">Economic Academy</span>
        </button>
      </div>

      <div className="space-y-4">

        {/* ASSISTANT AI MODULE */}
        {activeAssistant !== 'academy' ? (
          <div className="space-y-4">
            {/* Model Mode Selection Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 p-2 border border-slate-800 rounded-xl font-mono text-xxs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 font-bold uppercase tracking-wider text-[9px] mr-1">AI Speed/Reasoning:</span>
                <button
                  type="button"
                  onClick={() => setAiMode('fast')}
                  className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all ${
                    aiMode === 'fast'
                      ? 'bg-amber-500/20 border border-amber-500/40 text-amber-300 shadow-sm'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                  }`}
                >
                  ⚡ Fast (gemini-3.1-flash-lite)
                </button>
                <button
                  type="button"
                  onClick={() => setAiMode('complex')}
                  className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all ${
                    aiMode === 'complex'
                      ? 'bg-purple-500/20 border border-purple-500/40 text-purple-300 shadow-sm'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                  }`}
                >
                  🧠 Complex (gemini-3.1-pro-preview)
                </button>
                <button
                  type="button"
                  onClick={() => setAiMode('general')}
                  className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all ${
                    aiMode === 'general'
                      ? 'bg-blue-500/20 border border-blue-500/40 text-blue-300 shadow-sm'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                  }`}
                >
                  ✨ General (gemini-3.5-flash)
                </button>
              </div>

              {activeModelInfo.latencyMs !== undefined && (
                <span className="text-emerald-400 font-mono text-[9px] font-bold bg-emerald-950/40 border border-emerald-800/40 px-2 py-0.5 rounded-md">
                  ⚡ Latency: {activeModelInfo.latencyMs}ms ({activeModelInfo.model})
                </span>
              )}
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 min-h-[120px] flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed font-sans relative">
              <span className="absolute bottom-1 right-2.5 text-[9px] font-mono text-slate-600 uppercase select-none">
                Model: {activeModelInfo.model || 'gemini-3.1-flash-lite'} ● SMME411 AI
              </span>

              {isLoading ? (
                <div className="flex items-center gap-2 text-slate-400">
                  <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                  <span>
                    {aiMode === 'fast' ? '⚡ Gemini Flash Lite generating sub-second response...' : aiMode === 'complex' ? '🧠 Gemini Pro Preview analyzing deep strategic business reasoning...' : '✨ Gemini 3.5 Flash processing request...'}
                  </span>
                </div>
              ) : (
                <div className="w-full space-y-3">
                  <div className="whitespace-pre-wrap">{assistantReply || "Molo! Ask me anything about growing your township business, CIPC compliance, SARS PINs, or SEFA funding lines."}</div>
                  {assistantReply && <AIActionButtons />}
                </div>
              )}
            </div>

            <form onSubmit={handleQuerySubmit} className="flex gap-2">
              <input
                type="text"
                required
                value={interestInput}
                onChange={e => setInterestInput(e.target.value)}
                placeholder={
                  activeAssistant === 'compliance'
                    ? 'Ask about bylaws, permits, corporate tax affidavits, B-BBEE...'
                    : activeAssistant === 'funding'
                    ? 'Ask about EBITDA margin ratios, financial pitch decks, SEFA lines...'
                    : 'Ask any township trading optimization or customer growth questions...'
                }
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center shadow"
              >
                Query
              </button>
            </form>
          </div>

        ) : (
          <EconomicAcademyPanel
            businessName={businessName}
            onAdvanceTrustScore={onAdvanceTrustScore}
            triggerNotification={triggerNotification}
          />
        )}

      </div>

    </Card>
  );
}
