// src/components/admin/WhatChimpIntegrationDashboard.tsx - Complete WhatChimp WhatsApp Enterprise Hub
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../ui/BackButton';
import { Card } from '../ui/Card';
import { Header } from '../layout/Header';
import { Footer } from '../layout/Footer';
import {
  MessageSquare,
  Sparkles,
  ShieldCheck,
  Send,
  Radio,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Users,
  Copy,
  ExternalLink,
  Layers,
  ArrowRight,
  TrendingUp,
  Sliders,
  Cpu,
  Clock,
  Check,
  XCircle,
  HelpCircle,
  Play,
  Share2,
  Lock,
  Download,
  Flame,
  UserCheck
} from 'lucide-react';
import { WHATCHIMP_TEMPLATES, WhatsAppTemplate } from '../../lib/whatsapp/templates';
import { sendWhatsAppMessage, sendBroadcastCampaign, getOptOutList } from '../../lib/whatsapp/whatchimp-client';
import { api } from '../../lib/api/APIClient';
// Type-only import: message-processor.ts constructs a privileged
// service-role Supabase client at module scope and must never actually be
// loaded into the browser bundle (it previously was, via the now-removed
// runtime import below, crashing this entire page with
// "ReferenceError: process is not defined"). `import type` is erased by
// the compiler, so no runtime import of that module happens here.
import type { HandoffTicket } from '../../lib/whatsapp/message-processor';

export function WhatChimpIntegrationDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'phase1' | 'phase2' | 'phase3' | 'phase4'>('phase1');
  const [statusLoading, setStatusLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Template Search / Filter
  const [templateCategory, setTemplateCategory] = useState<'ALL' | 'AUTHENTICATION' | 'UTILITY' | 'MARKETING'>('ALL');
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<string>('trust_score_update');

  // Phase 2: Webhook & Dispatch Test State
  const [testPhoneNumber, setTestPhoneNumber] = useState('+27768883000');
  const [testIncomingMessage, setTestIncomingMessage] = useState('2');
  const [webhookSimResult, setWebhookSimResult] = useState<any | null>(null);
  const [isProcessingWebhook, setIsProcessingWebhook] = useState(false);

  // Phase 2: Outgoing Direct Dispatch State
  const [outgoingPhone, setOutgoingPhone] = useState('+27768883000');
  const [outgoingTemplate, setOutgoingTemplate] = useState('trust_score_update');
  const [templateVar1, setTemplateVar1] = useState('785');
  const [templateVar2, setTemplateVar2] = useState('https://smme411.biz/passport/BIZ-SOWETO-001');
  const [outgoingStatus, setOutgoingStatus] = useState<any | null>(null);
  const [isSendingDirect, setIsSendingDirect] = useState(false);

  // Phase 3: Broadcast Campaign Dispatcher. There is no real opted-in
  // subscriber list or audience-segmentation system behind this yet (no
  // "funding-ready businesses" / "expiring compliance" query exists
  // anywhere in the backend) -- this used to show a fixed "128 verified
  // contacts" count and silently dispatch to 3 hardcoded numbers no
  // matter what the UI implied the audience was. It's now an explicit,
  // editable test-recipient list: what you see here is exactly who a
  // real WhatChimp-configured send goes to.
  const [selectedCampaign, setSelectedCampaign] = useState<'business_tip' | 'funding_opportunity' | 'weekly_newsletter' | 'compliance_reminder'>('funding_opportunity');
  const [broadcastRecipientsText, setBroadcastRecipientsText] = useState('+27768883000\n+27821234567\n+27839991234');
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastSummary, setBroadcastSummary] = useState<any | null>(null);

  // Phase 3: Handoff Queue State
  const [handoffQueue, setHandoffQueue] = useState<HandoffTicket[]>([]);

  // Real count from GET /whatchimp/unknown-message-counts -- how many
  // WhatsApp numbers currently have unrecognized messages that haven't
  // yet hit the 2-in-a-row threshold that escalates to a handoff ticket.
  // This table (whatsapp_unknown_message_counts, migration 437) had zero
  // admin-facing readers before this -- an admin could only see a number
  // AFTER it escalated.
  const [unknownMessageCounts, setUnknownMessageCounts] = useState<Array<{ phone: string; count: number; updated_at: string }>>([]);

  const [optOuts, setOptOuts] = useState<string[]>([]);

  // Real status from GET /api/whatsapp/whatchimp/status -- the Top Status
  // Bar below used to show a hardcoded "Tier 1 Active", "Quality: HIGH
  // (99.8%)", and a specific "+27 76 888 3000... SYNCED / Dual-Linked"
  // phone number claim, none of it backed by any real connection or
  // quality-rating check. This fetches what the server can actually verify
  // instead.
  const [chimpStatus, setChimpStatus] = useState<{ configured: boolean; phoneNumberId: string | null } | null>(null);

  // Fetches the handoff queue from the real backend route (GET
  // /whatchimp/handoff-queue) instead of calling getHandoffQueue() directly
  // -- that function lives in the server-only message-processor.ts module.
  const refreshHandoffQueue = () => {
    api.get<{ queue: HandoffTicket[] }>('/whatsapp/whatchimp/handoff-queue')
      .then(data => setHandoffQueue(data.queue || []))
      .catch(() => setHandoffQueue([]));
  };

  useEffect(() => {
    refreshHandoffQueue();
    getOptOutList().then(setOptOuts);
    fetch('/api/whatsapp/whatchimp/status')
      .then(res => res.json())
      .then(data => setChimpStatus({ configured: !!data.configured, phoneNumberId: data.phoneNumberId || null }))
      .catch(() => setChimpStatus({ configured: false, phoneNumberId: null }));
    api.get<{ entries: Array<{ phone: string; count: number; updated_at: string }> }>('/whatsapp/whatchimp/unknown-message-counts')
      .then(data => setUnknownMessageCounts(data.entries || []))
      .catch(() => setUnknownMessageCounts([]));
  }, []);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleTestIncomingWebhook = async () => {
    setIsProcessingWebhook(true);
    try {
      const result = await api.post<any>('/whatsapp/whatchimp/simulate-incoming', {
        phoneNumber: testPhoneNumber,
        message: testIncomingMessage
      });
      setWebhookSimResult(result);
      refreshHandoffQueue();
    } catch (err: any) {
      setWebhookSimResult({ error: err.message });
    } finally {
      setIsProcessingWebhook(false);
    }
  };

  const handleSendDirectTemplate = async () => {
    setIsSendingDirect(true);
    try {
      const vars = [templateVar1, templateVar2].filter(Boolean);
      const res = await sendWhatsAppMessage(outgoingPhone, '', outgoingTemplate, vars);
      setOutgoingStatus(res);
    } catch (err: any) {
      setOutgoingStatus({ success: false, error: err.message });
    } finally {
      setIsSendingDirect(false);
    }
  };

  // Real template placeholders (src/lib/whatsapp/templates.ts): {{1}} is
  // the topic/subject line, {{2}} is the link -- the old hardcoded
  // mockRecipients sent the same funding-themed {{1}} text regardless of
  // which campaign (business_tip/weekly_newsletter/compliance_reminder)
  // was actually selected, so e.g. picking "Compliance Reminders" would
  // dispatch a message that read like a SEFA funding alert.
  function getSampleVariablesForCampaign(campaign: typeof selectedCampaign): string[] {
    switch (campaign) {
      case 'business_tip':
        return ['Track daily cash sales in your SMME411 ledger to build a stronger Trust Score', 'https://smme411.biz/academy'];
      case 'weekly_newsletter':
        return ['This week\'s township wholesale deals and platform digest', 'https://smme411.biz/blog'];
      case 'compliance_reminder':
        return ['CIPC Annual Return', 'https://smme411.biz/compliance'];
      case 'funding_opportunity':
      default:
        return ['R100,000 SEFA Facility', 'https://smme411.biz/funding'];
    }
  }

  const parsedBroadcastRecipients = broadcastRecipientsText
    .split(/[\n,]/)
    .map(p => p.trim())
    .filter(p => p.length > 0);

  const handleTriggerBroadcast = async () => {
    if (parsedBroadcastRecipients.length === 0) return;
    setIsBroadcasting(true);
    try {
      const variables = getSampleVariablesForCampaign(selectedCampaign);
      const recipients = parsedBroadcastRecipients.map(phone => ({ phone, variables }));

      const res = await sendBroadcastCampaign(`Broadcast-${selectedCampaign}-${Date.now()}`, selectedCampaign, recipients);
      setBroadcastSummary(res);
    } catch (err: any) {
      setBroadcastSummary({ error: err.message });
    } finally {
      setIsBroadcasting(false);
    }
  };

  const filteredTemplates = Object.entries(WHATCHIMP_TEMPLATES).filter(([_, t]) => {
    if (templateCategory === 'ALL') return true;
    return t.category === templateCategory;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Header />
      <div className="flex-1 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <BackButton />
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-100 flex items-center gap-3">
                  WhatChimp WhatsApp Enterprise Engine
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-medium border border-emerald-500/30">
                    Phase 1–4 Ready
                  </span>
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Meta Business Co-existence, Cloud API Webhooks, N8N Multi-Agent Routing & Compliance Escalation
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/automations')}
              className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-mono text-slate-300 border border-slate-700 transition flex items-center gap-2"
            >
              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
              Automation Engine
            </button>
            <button
              onClick={() => navigate('/whatsapp')}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-lg shadow-emerald-950 transition flex items-center gap-2"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Open WhatsApp OS
            </button>
          </div>
        </div>

        {/* Top Status Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono mb-1">
              <span>API CONNECTION</span>
              <span className={`font-bold ${chimpStatus?.configured ? 'text-emerald-400' : 'text-amber-400'}`}>
                {chimpStatus === null ? 'CHECKING...' : chimpStatus.configured ? 'CONNECTED' : 'NOT CONFIGURED'}
              </span>
            </div>
            <div className="text-lg font-black text-slate-100 font-mono flex items-center gap-2">
              {chimpStatus?.configured
                ? <ShieldCheck className="w-4 h-4 text-emerald-400" />
                : <XCircle className="w-4 h-4 text-amber-400" />}
              {chimpStatus?.configured ? 'API Key Set' : 'API Key Missing'}
            </div>
            <div className="mt-2 text-[11px] text-slate-400">
              {/* Real per-tier daily limits, quality rating, and usage require Meta's own API data,
                  which isn't integrated here yet -- not shown rather than guessed at. */}
              Tier/quality data requires Meta API integration (not yet built)
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono mb-1">
              <span>PHONE NUMBER ID</span>
              <span className={`font-bold ${chimpStatus?.phoneNumberId ? 'text-emerald-400' : 'text-amber-400'}`}>
                {chimpStatus === null ? 'CHECKING...' : chimpStatus.phoneNumberId ? 'SET' : 'NOT SET'}
              </span>
            </div>
            <div className="text-lg font-black text-slate-100 font-mono flex items-center gap-2">
              <QrCode className="w-4 h-4 text-indigo-400" />
              {chimpStatus?.phoneNumberId ? 'Configured' : 'Not Configured'}
            </div>
            <div className="mt-2 text-[11px] text-slate-400 truncate">
              {chimpStatus?.phoneNumberId || 'WHATCHIMP_PHONE_NUMBER_ID not set'}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono mb-1">
              <span>MESSAGE TEMPLATES</span>
              <span className="text-emerald-400 font-bold">{Object.keys(WHATCHIMP_TEMPLATES).length} REGISTERED</span>
            </div>
            <div className="text-lg font-black text-slate-100 font-mono flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              In Template Registry
            </div>
            {/* This codebase has no live Meta approval-status field for templates --
                "registered" means present in src/lib/whatsapp/templates.ts, not that
                Meta has actually approved them. See whatsapp-verification.ts. */}
            <div className="mt-2 text-[11px] text-slate-400">Auth, Utility & Marketing (Meta approval not tracked here)</div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono mb-1">
              <span>POPIA & META OPT-OUT</span>
              <span className="text-amber-400 font-bold">ACTIVE</span>
            </div>
            <div className="text-lg font-black text-slate-100 font-mono flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-400" />
              "STOP" Handled
            </div>
            <div className="mt-2 text-[11px] text-slate-400">{optOuts.length} Blacklisted numbers</div>
          </div>
        </div>

        {/* Phase Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-900/50 rounded-xl p-1 font-mono text-xs overflow-x-auto">
          <button
            onClick={() => setActiveTab('phase1')}
            className={`flex-1 py-3 px-4 rounded-lg flex items-center justify-center gap-2 whitespace-nowrap transition ${
              activeTab === 'phase1' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Phase 1: Setup & Meta Templates</span>
          </button>

          <button
            onClick={() => setActiveTab('phase2')}
            className={`flex-1 py-3 px-4 rounded-lg flex items-center justify-center gap-2 whitespace-nowrap transition ${
              activeTab === 'phase2' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>Phase 2: Core Integration & N8N</span>
          </button>

          <button
            onClick={() => setActiveTab('phase3')}
            className={`flex-1 py-3 px-4 rounded-lg flex items-center justify-center gap-2 whitespace-nowrap transition ${
              activeTab === 'phase3' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Phase 3: Bot Flows & Broadcasts</span>
          </button>

          <button
            onClick={() => setActiveTab('phase4')}
            className={`flex-1 py-3 px-4 rounded-lg flex items-center justify-center gap-2 whitespace-nowrap transition ${
              activeTab === 'phase4' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Phase 4: Monitoring & Tier Limits</span>
          </button>
        </div>

        {/* TAB 1: PHASE 1 SETUP & META TEMPLATES */}
        {activeTab === 'phase1' && (
          <div className="space-y-6">
            {/* 3.1 & 3.2 Prerequisites & Co-existence */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Prerequisites Card */}
              <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  3.1 Prerequisites Checklist
                </h3>
                <p className="text-xs text-slate-400">
                  Verify infrastructure accounts prior to embedded signup provisioning:
                </p>

                <p className="text-[10px] text-amber-400 font-mono">
                  Not verified by this app -- confirm each of these directly in Meta Business Suite before going live.
                </p>
                <div className="space-y-2.5">
                  {[
                    { key: 'fbManager', title: 'Facebook Business Manager', desc: 'Active Meta Business Manager organization account' },
                    { key: 'portfolio', title: 'Business Portfolio', desc: 'Configured in Meta Business Suite under SMME411' },
                    { key: 'whatsappApp', title: 'WhatsApp Business App', desc: 'Installed on field dispatcher phone with SIM access' },
                    { key: 'phoneReady', title: 'Phone Number Allocation', desc: 'Dedicated WhatsApp Business line' },
                    { key: 'paymentMethod', title: 'Meta Payment Method', desc: 'Active credit card on file for WhatsApp Cloud API conversations' },
                  ].map(item => (
                    <div key={item.key} className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                      <div>
                        <div className="text-xs font-bold text-slate-200">{item.title}</div>
                        <div className="text-[11px] text-slate-400">{item.desc}</div>
                      </div>
                      <span className="px-2 py-1 rounded bg-slate-800 text-slate-400 border border-slate-700 text-xs font-mono font-bold flex items-center gap-1">
                        <HelpCircle className="w-3 h-3" /> Self-attested
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Co-Existence & QR Code Linking */}
              <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-indigo-400" />
                  3.2 & 3.3 WhatChimp Account Setup & Co-existence
                </h3>
                <p className="text-xs text-slate-400">
                  Dual-channel co-existence allows both WhatChimp Cloud API and WhatsApp Business mobile app to operate concurrently on the same number.
                </p>

                <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/20 flex items-start gap-4">
                  <div className="p-3 bg-white rounded-lg shrink-0">
                    <QrCode className="w-16 h-16 text-slate-950" />
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="font-bold text-indigo-200">Co-Existence QR Pairing Status</div>
                    <p className="text-slate-300 text-[11px]">
                      Scan QR from WhatsApp Business Mobile App: <em>Settings → Linked Devices → Link a Device</em>.
                    </p>
                    <div className="flex items-center gap-2 text-amber-400 font-mono text-[11px] font-bold">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      NOT TRACKED BY THIS APP -- check WhatsApp Business App &gt; Linked Devices directly
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 block text-[10px]">PHONE NUMBER ID</span>
                    <span className={`font-bold ${chimpStatus?.phoneNumberId ? 'text-slate-200' : 'text-amber-400'}`}>
                      {chimpStatus?.phoneNumberId || 'Not Set'}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 block text-[10px]">DEFAULT SENDER DISPLAY</span>
                    <span className="text-slate-200 font-bold">noreply@smme411.biz</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3.4 & 3.5 Meta Message Template Registry */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    3.4 Meta Approved Message Templates ({Object.keys(WHATCHIMP_TEMPLATES).length})
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Pre-approved WhatsApp templates for first-contact and outside 24-hour customer care windows
                  </p>
                </div>

                {/* Filter pills */}
                <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-lg border border-slate-800 text-xs font-mono">
                  {(['ALL', 'AUTHENTICATION', 'UTILITY', 'MARKETING'] as const).map(cat => (
                    <button
                      key={cat}
                      onClick={() => setTemplateCategory(cat)}
                      className={`px-2.5 py-1 rounded transition ${
                        templateCategory === cat ? 'bg-emerald-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTemplates.map(([key, tmpl]) => (
                  <div
                    key={key}
                    onClick={() => setSelectedTemplateKey(key)}
                    className={`p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                      selectedTemplateKey === key
                        ? 'bg-slate-900 border-emerald-500/60 shadow-lg shadow-emerald-950/30'
                        : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                          tmpl.category === 'AUTHENTICATION'
                            ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                            : tmpl.category === 'UTILITY'
                            ? 'bg-blue-500/10 text-blue-300 border-blue-500/20'
                            : 'bg-purple-500/10 text-purple-300 border-purple-500/20'
                        }`}>
                          {tmpl.category}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1" title="Registered in this codebase's template set -- not a live Meta approval-status check">
                          <CheckCircle2 className="w-3 h-3" /> REGISTERED
                        </span>
                      </div>

                      <div className="font-mono text-xs font-bold text-slate-100">{tmpl.name}</div>
                      <div className="text-[11px] text-slate-400 leading-relaxed font-sans">{tmpl.purpose}</div>

                      <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-slate-300 text-xs font-mono">
                        "{tmpl.content}"
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                      <span>Lang: {tmpl.language}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          copyToClipboard(tmpl.content, key);
                        }}
                        className="hover:text-emerald-400 flex items-center gap-1"
                      >
                        {copiedId === key ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        {copiedId === key ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* 3.5 Submission Checklist */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                <div className="font-bold text-slate-200 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  3.5 Meta Template Submission Compliance Criteria
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-slate-400 text-[11px]">
                  <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-400" /> All variables (&#123;&#123;1&#125;&#125;, &#123;&#123;2&#125;&#125;) clearly placed</div>
                  <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-400" /> No promotional content in Utility templates</div>
                  <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-400" /> Opt-out (STOP) instruction on Marketing</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PHASE 2 CORE INTEGRATION & N8N */}
        {activeTab === 'phase2' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 4.1 Incoming Webhook Simulator */}
              <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Radio className="w-4 h-4 text-emerald-400" />
                  4.1 Incoming Message Webhook Simulator
                </h3>
                <p className="text-xs text-slate-400">
                  Simulate incoming WhatsApp payload hitting <code>/api/whatsapp/webhook/whatchimp/incoming</code>:
                </p>

                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-mono text-slate-400 block mb-1">SENDER PHONE NUMBER</label>
                    <input
                      type="text"
                      value={testPhoneNumber}
                      onChange={e => setTestPhoneNumber(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 focus:border-emerald-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-mono text-slate-400 block mb-1">INCOMING MESSAGE / INTENT KEYWORD</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={testIncomingMessage}
                        onChange={e => setTestIncomingMessage(e.target.value)}
                        placeholder="e.g. 1, funding, verify, passport, agent, stop..."
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 focus:border-emerald-500 outline-none"
                      />
                      <button
                        onClick={handleTestIncomingWebhook}
                        disabled={isProcessingWebhook}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg transition shrink-0 flex items-center gap-1.5"
                      >
                        {isProcessingWebhook ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                        Process
                      </button>
                    </div>
                  </div>

                  {/* Preset quick test buttons */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      { label: 'Trust Score ("1")', val: '1' },
                      { label: 'Funding ("2")', val: '2' },
                      { label: 'Verify ("3")', val: '3' },
                      { label: 'Passport ("4")', val: '4' },
                      { label: 'Human Agent ("agent")', val: 'agent' },
                      { label: 'Opt Out ("stop")', val: 'stop' }
                    ].map(btn => (
                      <button
                        key={btn.label}
                        onClick={() => {
                          setTestIncomingMessage(btn.val);
                        }}
                        className="px-2 py-1 bg-slate-950 hover:bg-slate-800 text-[10px] font-mono text-slate-300 rounded border border-slate-800"
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>

                  {/* Execution Output */}
                  {webhookSimResult && (
                    <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-slate-400">CLASSIFIED INTENT:</span>
                        <span className="text-emerald-400 font-bold uppercase">{webhookSimResult.intent}</span>
                      </div>
                      {webhookSimResult.handoffAlert && (
                        <div className="p-2 rounded bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[11px] font-bold flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          HUMAN ADVISOR TICKET GENERATED
                        </div>
                      )}
                      <div className="p-2.5 rounded bg-slate-900 font-mono text-[11px] text-slate-200 whitespace-pre-wrap">
                        {webhookSimResult.response}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 4.2 Outgoing Dispatcher via WhatChimp API */}
              <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Send className="w-4 h-4 text-indigo-400" />
                  4.2 Outgoing WhatChimp API Dispatcher
                </h3>
                <p className="text-xs text-slate-400">
                  Send live or simulated template dispatches via <code>https://api.whatchimp.com/v1/messages</code>:
                </p>

                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-mono text-slate-400 block mb-1">DESTINATION PHONE NUMBER</label>
                    <input
                      type="text"
                      value={outgoingPhone}
                      onChange={e => setOutgoingPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 focus:border-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-mono text-slate-400 block mb-1">SELECT APPROVED TEMPLATE</label>
                    <select
                      value={outgoingTemplate}
                      onChange={e => setOutgoingTemplate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 focus:border-indigo-500 outline-none"
                    >
                      {Object.keys(WHATCHIMP_TEMPLATES).map(k => (
                        <option key={k} value={k}>{k} ({WHATCHIMP_TEMPLATES[k].category})</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 block mb-1">VARIABLE &#123;&#123;1&#125;&#125;</label>
                      <input
                        type="text"
                        value={templateVar1}
                        onChange={e => setTemplateVar1(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 block mb-1">VARIABLE &#123;&#123;2&#125;&#125;</label>
                      <input
                        type="text"
                        value={templateVar2}
                        onChange={e => setTemplateVar2(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 outline-none"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleSendDirectTemplate}
                    disabled={isSendingDirect}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg transition flex items-center justify-center gap-2"
                  >
                    {isSendingDirect ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    Send via WhatChimp API
                  </button>

                  {outgoingStatus && (
                    <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-slate-400">DISPATCH STATUS:</span>
                        <span className={outgoingStatus.success ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                          {outgoingStatus.success
                            ? (outgoingStatus.status?.toUpperCase() || 'SUCCESS')
                            : 'FAILED'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 break-all">
                        {outgoingStatus.success
                          ? `ID: ${outgoingStatus.messageId || 'SIMULATED'}`
                          : (outgoingStatus.error || 'No error detail returned.')}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 4.3 N8N AI Agent Integration Workflow Schema */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-amber-400" />
                4.3 N8N AI Agent Workflow Blueprint (Advanced Multi-Step Automation)
              </h3>
              <p className="text-xs text-slate-400">
                When WhatChimp built-in bot is disabled in Bot Manager, N8N executes agentic multi-tool reasoning:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="text-amber-400 font-bold flex items-center gap-1.5">
                    <Radio className="w-4 h-4" /> Node 1: Webhook
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Listens on <code>POST /webhook/whatsapp</code> for incoming WhatChimp triggers.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="text-indigo-400 font-bold flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> Node 2: AI Agent (GPT-4o Mini)
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Context window: 5 messages. SMME411 township advisor system prompt with tool execution.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="text-emerald-400 font-bold flex items-center gap-1.5">
                    <Send className="w-4 h-4" /> Node 3: Send Message Tool
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Executes POST to WhatChimp endpoint with resolved body and recipient parameters.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PHASE 3 BOT FLOWS & BROADCASTS */}
        {activeTab === 'phase3' && (
          <div className="space-y-6">
            {/* 5.1 Interactive Bot Manager Flows */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="text-xs font-mono font-bold text-emerald-400">WELCOME FLOW</div>
                <div className="text-xs text-slate-100 font-bold">New Contact Greeting</div>
                <div className="text-[11px] text-slate-400 space-y-1 font-mono">
                  <div>1️⃣ → Trust Score flow</div>
                  <div>2️⃣ → Funding flow</div>
                  <div>3️⃣ → Verification flow</div>
                  <div>4️⃣ → Business Passport</div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="text-xs font-mono font-bold text-indigo-400">TRUST SCORE FLOW</div>
                <div className="text-xs text-slate-100 font-bold">Algorithmic Assessment</div>
                <div className="text-[11px] text-slate-400 space-y-1">
                  <div>• Fetch live score via API</div>
                  <div>• Send improvement steps</div>
                  <div>• Schedule weekly update digest</div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="text-xs font-mono font-bold text-purple-400">FUNDING FLOW</div>
                <div className="text-xs text-slate-100 font-bold">SEFA & Micro-Loans</div>
                <div className="text-[11px] text-slate-400 space-y-1">
                  <div>• Audit pre-approval status</div>
                  <div>• Instant application link</div>
                  <div>• Verification checklist fallback</div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="text-xs font-mono font-bold text-amber-400">HANDOFF RULES</div>
                <div className="text-xs text-slate-100 font-bold">Advisor Escalation</div>
                <div className="text-[11px] text-slate-400 space-y-1">
                  <div>• Triggered on "agent/human"</div>
                  <div>• Auto-escalates on 2 errors</div>
                  <div>• Immediate billing triage</div>
                </div>
              </div>
            </div>

            {/* 5.2 Broadcast Campaigns Dispatcher */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400" />
                5.2 WhatChimp Broadcast Campaign Dispatcher
              </h3>
              <p className="text-xs text-slate-400">
                There is no real opted-in subscriber list or audience-segmentation system behind this yet -- choose a template and enter the real recipient numbers to send to below.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { key: 'business_tip', title: 'Daily Business Tips', freq: 'Daily', tmpl: 'business_tip' },
                  { key: 'funding_opportunity', title: 'Funding Alerts', freq: 'Weekly', tmpl: 'funding_opportunity' },
                  { key: 'weekly_newsletter', title: 'Weekly Newsletter', freq: 'Weekly', tmpl: 'weekly_newsletter' },
                  { key: 'compliance_reminder', title: 'Compliance Reminders', freq: 'As needed', tmpl: 'compliance_reminder' },
                ].map(c => (
                  <div
                    key={c.key}
                    onClick={() => setSelectedCampaign(c.key as any)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition ${
                      selectedCampaign === c.key
                        ? 'bg-slate-900 border-emerald-500'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-100">{c.title}</div>
                    <div className="text-[10px] text-slate-400 mt-1">Freq: {c.freq}</div>
                    <div className="text-[10px] font-mono text-emerald-400 mt-1">Template: {c.tmpl}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                  Recipient numbers (one per line) -- this sends a REAL WhatsApp message to each if WhatChimp credentials are configured
                </label>
                <textarea
                  value={broadcastRecipientsText}
                  onChange={(e) => setBroadcastRecipientsText(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-600"
                  placeholder="+27XXXXXXXXX"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="text-xs font-mono text-slate-400">
                  Will send to: <strong className="text-slate-100">{parsedBroadcastRecipients.length} number{parsedBroadcastRecipients.length === 1 ? '' : 's'}</strong>
                </div>
                <button
                  onClick={handleTriggerBroadcast}
                  disabled={isBroadcasting || parsedBroadcastRecipients.length === 0}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-950 transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isBroadcasting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Flame className="w-3.5 h-3.5" />}
                  Dispatch Broadcast Campaign
                </button>
              </div>

              {broadcastSummary && (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono space-y-2">
                  {broadcastSummary.error ? (
                    <>
                      <div className="text-rose-400 font-bold">BROADCAST FAILED:</div>
                      <div className="text-[11px] text-rose-300">{broadcastSummary.error}</div>
                    </>
                  ) : (
                    <>
                      <div className="text-emerald-400 font-bold">BROADCAST RESULTS:</div>
                      <div className="grid grid-cols-3 gap-2 text-[11px]">
                        <div>Total: {broadcastSummary.totalRecipients ?? 0}</div>
                        <div className="text-emerald-400">Successful: {broadcastSummary.successful ?? 0}</div>
                        <div>Opted-Out Blocked: {broadcastSummary.optedOutCount ?? 0}</div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Live Advisor Handoff Queue */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-amber-400" />
                  Live Human Advisor Escalation Queue ({handoffQueue.length})
                </h3>
                <button
                  onClick={refreshHandoffQueue}
                  className="text-xs font-mono text-slate-400 hover:text-slate-100 flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Refresh
                </button>
              </div>

              {handoffQueue.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-950 border border-slate-800/80 text-center text-xs text-slate-500 font-mono">
                  No active human advisor handoff tickets in queue.
                </div>
              ) : (
                <div className="space-y-2">
                  {handoffQueue.map(ticket => (
                    <div key={ticket.id} className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/30 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-100 flex items-center gap-2">
                          <span>{ticket.businessName}</span>
                          <span className="text-[10px] font-mono text-slate-400">({ticket.from})</span>
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold">
                            {ticket.priority}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{ticket.reason}</div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-mono text-emerald-400 font-bold block">{ticket.status}</span>
                        <span className="text-[10px] text-slate-500">{new Date(ticket.timestamp).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Unrecognized-Message Signal -- real count from whatsapp_unknown_
                message_counts (migration 437). This table had zero admin-facing
                readers before this panel: an admin could only see a number AFTER
                it escalated into the handoff queue above (at 2 consecutive
                unrecognized messages), with no platform-wide view of how many
                users are currently getting unrecognized replies right now. */}
            <Card padding="none" radius="2xl" className="bg-slate-900/80 p-5 space-y-4">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-sky-400" />
                Unrecognized-Message Signal ({unknownMessageCounts.length})
              </h3>

              {unknownMessageCounts.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-950 border border-slate-800/80 text-center text-xs text-slate-500 font-mono">
                  No numbers currently have an unrecognized message pending.
                </div>
              ) : (
                <div className="space-y-2">
                  {unknownMessageCounts.map((entry) => (
                    <div key={entry.phone} className="p-3 rounded-xl bg-slate-950 border border-sky-500/20 flex items-center justify-between text-xs">
                      <span className="font-mono text-slate-200">{entry.phone}</span>
                      <div className="text-right">
                        <span className="text-[10px] font-mono text-sky-300 font-bold block">{entry.count} unrecognized</span>
                        <span className="text-[10px] text-slate-500">{new Date(entry.updated_at).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {/* TAB 4: PHASE 4 MONITORING & TIER ESCALATION */}
        {activeTab === 'phase4' && (
          <div className="space-y-6">
            {/* 6.1 Analytics & Reporting KPIs
                This used to render 5 tiles (ad-to-chat CTR, chat reply rate,
                qualification rate, time-to-first-human, cost/qualified lead)
                from a kpiData object that was a static useState literal --
                never updated, same fixed numbers on every load. No WhatChimp
                analytics API call exists anywhere in this codebase, and no
                message-log table tracks delivery/reply/qualification data,
                so there's no real source for any of these yet. Replaced with
                an honest "not available" panel rather than numbers that look
                live but never change. */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-slate-100">Analytics & Reporting KPIs not yet available</h3>
              </div>
              <p className="text-xs text-slate-400">
                Ad-to-chat CTR, chat reply rate, qualification rate, time-to-first-human, and cost-per-qualified-lead
                require a real WhatChimp analytics API integration, which hasn't been built yet. This panel will populate
                once that integration exists -- it will not show placeholder numbers in the meantime.
              </p>
            </div>

            {/* 6.3 Tier Escalation Path */}
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                6.3 Meta WhatsApp Cloud API Tier Escalation Path
              </h3>
              <p className="text-xs text-slate-400">
                Reference info on Meta's own tier thresholds (this dashboard doesn't yet track real daily conversation
                volume against them -- see the analytics panel above):
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 font-mono text-xs">
                <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-400 font-bold">TIER 1</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px]">DEFAULT</span>
                  </div>
                  <div className="text-lg font-black text-white">1,000 / day</div>
                  <p className="text-[11px] text-slate-300 font-sans">Default for all verified Meta Business WhatsApp accounts.</p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold">TIER 2</span>
                  </div>
                  <div className="text-lg font-black text-white">10,000 / day</div>
                  <p className="text-[11px] text-slate-400 font-sans">High quality + utilize 50%+ of Tier 1 capacity for 7 consecutive days.</p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold">TIER 3</span>
                    <span className="text-[10px] text-slate-500">Locked</span>
                  </div>
                  <div className="text-lg font-black text-white">100,000 / day</div>
                  <p className="text-[11px] text-slate-400 font-sans">High quality + utilize 50%+ of Tier 2 capacity for 7 consecutive days.</p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-indigo-400 font-bold">UNLIMITED</span>
                    <span className="text-[10px] text-slate-500">Enterprise</span>
                  </div>
                  <div className="text-lg font-black text-white">No Cap</div>
                  <p className="text-[11px] text-slate-400 font-sans">Full Business Verification + consistent High Quality Rating maintenance.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      </div>
      <Footer />
    </div>
  );
}

export default WhatChimpIntegrationDashboard;
