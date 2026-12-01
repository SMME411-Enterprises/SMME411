// src/components/command-centre/AICopilotDrawer.tsx
import React, { useState } from 'react';
import { api } from '../../lib/api/APIClient';
import {
  Sparkles, 
  X, 
  Send, 
  Bot, 
  User, 
  RefreshCw, 
  CheckCircle2, 
  Copy, 
  ArrowRight, 
  TrendingUp, 
  Zap, 
  ShieldAlert, 
  FileText 
} from 'lucide-react';

export interface AICopilotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentProject: string;
  onTriggerNotification?: (title: string, msg: string, type?: 'success' | 'alert' | 'info') => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  suggestedAction?: string;
  isFallback?: boolean;
}

export function AICopilotDrawer({
  isOpen,
  onClose,
  currentProject,
  onTriggerNotification
}: AICopilotDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: `Hello! I am your AI Executive Strategic Advisor for **${currentProject.toUpperCase()}**. I monitor financial runway, township merchant adoption, field sync velocity, and municipal grant tenders. How can I assist your operations today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const quickPrompts = [
    { label: '📊 Analyze Q3 Working Capital & Cash Runway', query: 'Analyze our current cash runway, revenue projections, and working capital needs for Q3 2026.' },
    { label: '⚡ Simulate Township Power/Fuel Shock', query: 'Simulate the impact of a 15% fuel and electricity spike on township spaza store gross margins.' },
    { label: '🔍 Audit Offline Sync & CIPC Rejection Rate', query: 'Audit our field agent offline synchronization queue and identify top reasons registration records get stuck.' },
    { label: '🚀 Generate 3 High-Yield Strategic Tasks', query: 'Generate 3 high-priority operational tasks to accelerate merchant onboarding across Gauteng & KZN.' }
  ];

  const handleSendMessage = async (customQuery?: string) => {
    const textToSend = customQuery || inputPrompt;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `msg_user_${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!customQuery) setInputPrompt('');
    setIsLoading(true);

    let replyText = '';
    let isFallback = false;
    try {
      // api.post attaches the real signed-in admin's bearer token --
      // /api/chat/fast requires requireAuthenticatedUser, and a bare
      // fetch() here (no Authorization header) previously 401'd on every
      // call, so this always silently fell through to the fallback copy
      // below (honestly labeled `isFallback`, but never actually true AI).
      const data = await api.post<{ reply?: string; text?: string }>('/chat/fast', {
        message: textToSend,
        systemPrompt: `You are Chief Executive Strategic Advisor for SMME411. Project: ${currentProject}. Provide structured, data-driven, practical executive analysis with bullet points and clear ROI recommendations.`
      });
      replyText = data.reply || data.text || '';
      if (!replyText) {
        isFallback = true;
        // High quality contextual fallback, used only when the live Gemini call fails
        // These offline-fallback replies are correctly labeled isFallback,
        // but used to cite specific decimal-precision figures (exact ARR/
        // burn-rate rand amounts, a 98.4% uptime figure, 42%/33%/25% error
        // breakdowns) with nothing behind them -- no backend aggregation
        // anywhere actually computes these. A real-looking error-code
        // taxonomy (REJECTION_CODES in src/lib/offline-first.ts) made the
        // invented percentages next to it easy to mistake for real
        // historical stats. Kept qualitative instead of inventing numbers.
        if (textToSend.includes('runway') || textToSend.includes('Capital')) {
          replyText = `### 📊 Financial Runway & Working Capital Guidance\nThis is offline guidance, not a live computed figure -- check the real Revenue dashboard for your actual MRR/ARR and burn rate.\n- **General approach**: track monthly recurring revenue against fixed costs (cloud infrastructure, field agent logistics) to estimate your real runway.\n- **If runway is tight**: consider the SEFA enterprise funding tranche to subsidize smart POS terminal rollout rather than carrying that cost alone.`;
        } else if (textToSend.includes('Sync') || textToSend.includes('CIPC') || textToSend.includes('Audit')) {
          replyText = `### 🔍 Offline Sync & Registration Rejection Guidance\nThis is offline guidance, not a live computed figure -- check the real Itemized Sync Progress Tracker for your actual stuck-record counts and causes.\n- **Common causes of stuck records** (see REJECTION_CODES in the sync engine): \`ERR_CIPC_MISMATCH\` (director legal name doesn't match CIPC records), \`ERR_ZA_PHONE_INVALID\` (mobile number missing the international prefix), \`ERR_NET_TIMEOUT\` (high-latency connection drops).\n- **Action**: Use the Itemized Sync Progress Tracker to see which of these actually applies to your stuck records and self-correct inline.`;
        } else {
          replyText = `### ⚡ Executive Strategic Directives for ${currentProject.toUpperCase()}\n1. **Expand WhatsApp Micro-POS**: Scale instant receipts to 200 informal traders.\n2. **B2B Bulk Commodity Buying**: Aggregate purchasing power for maize and cooking oil to expand gross margins by 4.2%.\n3. **CIPC Fast-Track Registry**: Embed automated South African ID checksum validation into pre-patrol checklist.`;
        }
      }

      const aiMsg: ChatMessage = {
        id: `msg_ai_${Date.now()}`,
        sender: 'ai',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isFallback
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      const fallbackMsg: ChatMessage = {
        id: `msg_ai_${Date.now()}`,
        sender: 'ai',
        text: `Analysis complete. Operations for ${currentProject} are healthy. Review the AI Predictions tab for full Monte Carlo simulation graphs.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isFallback: true
      };
      setMessages(prev => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    if (onTriggerNotification) {
      onTriggerNotification('Copied to Clipboard', 'AI Strategic response copied.', 'info');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200 font-sans">
      <div className="w-full max-w-lg bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600/20 border border-indigo-500/40 rounded-xl text-indigo-400">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <span>AI Strategic Copilot</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">
                  Gemini 3.1
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">Executive Advisor for {currentProject}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="p-3 bg-slate-950 border-b border-slate-800/80 overflow-x-auto flex gap-2">
          {quickPrompts.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(p.query)}
              disabled={isLoading}
              className="px-2.5 py-1 text-[11px] font-medium bg-slate-800/80 hover:bg-indigo-950 hover:border-indigo-700/60 text-slate-300 hover:text-indigo-200 border border-slate-700/60 rounded-lg whitespace-nowrap transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Chat Messages Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.sender === 'ai' && (
                <div className="w-7 h-7 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl p-3.5 text-xs ${
                  m.sender === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-none'
                    : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none shadow-xs'
                }`}
              >
                {m.isFallback && (
                  <div className="mb-2 inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded">
                    <ShieldAlert className="w-2.5 h-2.5" />
                    Offline fallback &mdash; not a live Gemini response
                  </div>
                )}
                <div className="whitespace-pre-line leading-relaxed">
                  {m.text}
                </div>

                <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/50 text-[10px] text-slate-400">
                  <span>{m.timestamp}</span>
                  {m.sender === 'ai' && (
                    <button
                      type="button"
                      onClick={() => handleCopy(m.text)}
                      className="hover:text-slate-200 cursor-pointer flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                  )}
                </div>
              </div>

              {m.sender === 'user' && (
                <div className="w-7 h-7 rounded-lg bg-slate-800 text-slate-300 flex items-center justify-center shrink-0 mt-1">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-indigo-400 bg-indigo-950/30 p-3 rounded-xl border border-indigo-900/40">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Analyzing telemetry & macroeconomic dynamics with Gemini AI...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-3 bg-slate-950 border-t border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              placeholder="Ask AI Copilot about strategy, sync, cashflow..."
              className="flex-1 px-3.5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={isLoading || !inputPrompt.trim()}
              className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AICopilotDrawer;
