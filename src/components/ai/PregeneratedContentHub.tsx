// src/components/ai/PregeneratedContentHub.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, 
  Send, 
  HelpCircle, 
  CheckCircle2, 
  Megaphone, 
  MessageSquare, 
  Copy, 
  Check, 
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  Zap,
  Radio,
  Share2
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  WelcomeMessagePack, 
  OnboardingTip, 
  PlatformFAQ, 
  LaunchCampaignPack, 
  WhatsAppBroadcastTemplate,
  PREGENERATED_WELCOME_PACKS,
  PREGENERATED_ONBOARDING_TIPS,
  PREGENERATED_FAQS,
  PREGENERATED_LAUNCH_CAMPAIGNS,
  PREGENERATED_WHATSAPP_BROADCASTS
} from '../../lib/ai/pregenerated-content';

interface PregeneratedContentHubProps {
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  className?: string;
}

export function PregeneratedContentHub({ triggerNotification, className = '' }: PregeneratedContentHubProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'welcome' | 'tips' | 'faqs' | 'campaigns' | 'whatsapp'>('welcome');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [broadcastSent, setBroadcastSent] = useState<string | null>(null);

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    if (triggerNotification) {
      triggerNotification('Content Copied', 'Pre-generated AI content copied to clipboard!', 'info');
    }
  };

  const handleDispatchBroadcast = (id: string, title: string) => {
    setBroadcastSent(id);
    setTimeout(() => setBroadcastSent(null), 3000);
    if (triggerNotification) {
      triggerNotification('WhatsApp Broadcast Dispatched', `Pre-generated broadcast "${title}" sent to neighborhood customer list!`, 'success');
    }
  };

  return (
    <Card className={`p-6 bg-slate-900 border-indigo-500/30 text-slate-100 rounded-3xl shadow-2xl space-y-6 ${className}`} id="pregenerated-ai-hub">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 font-mono text-xs uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4 animate-spin-slow" />
            <span>Day-1 Active System Assets</span>
          </div>
          <h2 className="text-xl font-extrabold font-sans text-slate-100">
            Pre-Generated AI Content & Campaign Hub
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Pre-loaded welcome kits, micro-lessons, FAQs, and WhatsApp broadcast engines active from day one
          </p>
        </div>

        {/* Tab Selectors */}
        <div className="flex flex-wrap gap-1 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 text-xs font-mono">
          <button
            onClick={() => setActiveTab('welcome')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'welcome' ? 'bg-indigo-600 text-white font-bold shadow' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            👋 Welcome Kits
          </button>
          <button
            onClick={() => setActiveTab('tips')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'tips' ? 'bg-indigo-600 text-white font-bold shadow' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            💡 Onboarding Tips
          </button>
          <button
            onClick={() => setActiveTab('faqs')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'faqs' ? 'bg-indigo-600 text-white font-bold shadow' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            ❓ FAQs
          </button>
          <button
            onClick={() => setActiveTab('campaigns')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'campaigns' ? 'bg-indigo-600 text-white font-bold shadow' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            📢 Launch Campaigns
          </button>
          <button
            onClick={() => setActiveTab('whatsapp')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'whatsapp' ? 'bg-indigo-600 text-white font-bold shadow' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            📲 WhatsApp Broadcasts
          </button>
        </div>
      </div>

      {/* Content Rendering by Active Tab */}
      {activeTab === 'welcome' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PREGENERATED_WELCOME_PACKS.map((pack) => (
            <div key={pack.id} className="p-5 bg-slate-950 border border-slate-800 rounded-2xl space-y-3 relative group hover:border-indigo-500/50 transition-all">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono bg-indigo-950/80 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-md font-bold uppercase">
                  {pack.sector}
                </span>
                <button
                  onClick={() => handleCopyText(pack.id, pack.message)}
                  className="text-slate-500 hover:text-indigo-400 transition-colors p-1"
                  title="Copy welcome message"
                >
                  {copiedId === pack.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <h3 className="text-sm font-bold text-slate-100">{pack.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">{pack.message}</p>

              <div className="pt-2 border-t border-slate-900 flex justify-end">
                <Button
                  onClick={() => navigate(`/${pack.actionTarget}`)}
                  className="bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white text-xs border border-indigo-500/30 cursor-pointer"
                >
                  {pack.actionLabel}
                  <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'tips' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {PREGENERATED_ONBOARDING_TIPS.map((tip) => (
            <div key={tip.id} className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3 flex flex-col justify-between hover:border-indigo-500/40 transition-all">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[9px] font-mono font-bold text-amber-400 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded">
                    +{tip.impactPts} PTS
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">⏱️ {tip.timeToComplete}</span>
                </div>
                <h4 className="text-xs font-bold text-slate-100 mb-1">{tip.title}</h4>
                <p className="text-[11px] text-slate-300 leading-relaxed font-sans">{tip.tip}</p>
              </div>

              <Button
                onClick={() => navigate(`/${tip.actionTarget}`)}
                className="w-full mt-2 bg-slate-900 hover:bg-indigo-600 text-slate-200 hover:text-white text-xs border border-slate-800 cursor-pointer"
              >
                Execute Tip
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'faqs' && (
        <div className="space-y-3">
          {PREGENERATED_FAQS.map((faq) => (
            <div key={faq.id} className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono text-indigo-400 uppercase font-bold">
                  [{faq.category}]
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                {faq.question}
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed font-sans pl-6">{faq.answer}</p>
              {faq.nextActionLabel && faq.nextActionTarget && (
                <div className="pt-2 pl-6">
                  <button
                    onClick={() => navigate(`/${faq.nextActionTarget}`)}
                    className="inline-flex items-center text-xs font-mono font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer"
                  >
                    → {faq.nextActionLabel}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'campaigns' && (
        <div className="space-y-4">
          {PREGENERATED_LAUNCH_CAMPAIGNS.map((camp) => (
            <div key={camp.id} className="p-5 bg-slate-950 border border-slate-800 rounded-2xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono bg-purple-950/80 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded font-bold uppercase">
                    Target: {camp.targetAudience}
                  </span>
                  <h3 className="text-base font-bold text-white mt-1">{camp.name}</h3>
                  <p className="text-xs text-indigo-300 font-mono">{camp.tagline}</p>
                </div>
                <Button
                  onClick={() => handleCopyText(camp.id, camp.whatsappBroadcast)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs cursor-pointer self-start sm:self-auto"
                >
                  <Copy className="w-3.5 h-3.5 mr-1.5" />
                  Copy WhatsApp Campaign
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                  <div className="font-mono text-[10px] text-emerald-400 font-bold uppercase flex items-center gap-1">
                    <Send className="w-3 h-3" /> WhatsApp Broadcast Text:
                  </div>
                  <p className="text-slate-300 font-sans whitespace-pre-line">{camp.whatsappBroadcast}</p>
                </div>

                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                  <div className="font-mono text-[10px] text-purple-400 font-bold uppercase flex items-center gap-1">
                    <Radio className="w-3 h-3" /> Local Community Radio Script:
                  </div>
                  <p className="text-slate-300 font-sans italic">{camp.radioScript}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'whatsapp' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PREGENERATED_WHATSAPP_BROADCASTS.map((wa) => (
            <div key={wa.id} className="p-5 bg-slate-950 border border-slate-800 rounded-2xl space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/80 border border-emerald-500/30 px-2 py-0.5 rounded font-bold">
                    {wa.triggerEvent}
                  </span>
                  <span className="text-[10px] text-indigo-300 font-mono">{wa.estimatedConversionRate}</span>
                </div>

                <h4 className="text-sm font-bold text-white mb-2">{wa.title}</h4>

                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-200 font-sans leading-relaxed whitespace-pre-line">
                  {wa.messageBody}
                </div>

                <div className="mt-2 flex flex-wrap gap-1">
                  {wa.quickReplyOptions.map((opt, oIdx) => (
                    <span key={oIdx} className="text-[9.5px] font-mono bg-slate-900 text-slate-400 px-2 py-0.5 rounded border border-slate-800">
                      Reply "{opt}"
                    </span>
                  ))}
                </div>
              </div>

              <Button
                onClick={() => handleDispatchBroadcast(wa.id, wa.title)}
                disabled={broadcastSent === wa.id}
                className="w-full mt-3 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs cursor-pointer shadow-lg shadow-emerald-600/20"
              >
                {broadcastSent === wa.id ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Broadcast Sent Live!
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Dispatch WhatsApp Broadcast Now
                  </>
                )}
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export default PregeneratedContentHub;
