// src/components/crm/CRMOutreachModal.tsx
import React, { useState } from 'react';
import { 
  X, 
  Send, 
  MessageSquare, 
  Smartphone, 
  Mail, 
  Users, 
  CheckCircle2, 
  Sparkles, 
  ShieldCheck, 
  FileText,
  AlertCircle
} from 'lucide-react';
import { CRMContact, CRMOutreachCampaign, CRMTemplate, ContactType } from '../../types/crm';

interface CRMOutreachModalProps {
  isOpen: boolean;
  onClose: () => void;
  templates: CRMTemplate[];
  contacts: CRMContact[];
  onDispatchCampaign: (campaign: {
    title: string;
    channel: CRMOutreachCampaign['channel'];
    targetSegment: CRMOutreachCampaign['targetSegment'];
    templateId?: string;
    content: string;
  }) => Promise<void>;
}

export function CRMOutreachModal({
  isOpen,
  onClose,
  templates,
  contacts,
  onDispatchCampaign
}: CRMOutreachModalProps) {
  if (!isOpen) return null;

  const [title, setTitle] = useState('Weekend FMCG Bulk Special Broadcast');
  const [channel, setChannel] = useState<'whatsapp' | 'sms' | 'email'>('whatsapp');
  const [targetSegment, setTargetSegment] = useState<ContactType | 'all' | 'vip' | 'at_risk'>('all');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(templates[1]?.id || '');
  const [messageBody, setMessageBody] = useState<string>(templates[1]?.body || '');
  const [isSending, setIsSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  // Filter contacts by segment
  const targetContacts = contacts.filter(c => {
    if (!c.popiaConsent) return false;
    if (targetSegment === 'all') return true;
    if (targetSegment === 'vip') return c.stage === 'vip_client' || c.totalPurchases > 20000;
    if (targetSegment === 'at_risk') return c.churnRisk === 'high' || c.stage === 'at_risk';
    return c.type === targetSegment;
  });

  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tpl = templates.find(t => t.id === templateId);
    if (tpl) {
      setMessageBody(tpl.body);
      setChannel(tpl.channel);
      setTitle(`${tpl.name} - Broadcast`);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !messageBody.trim() || targetContacts.length === 0) return;

    setIsSending(true);
    try {
      await onDispatchCampaign({
        title: title.trim(),
        channel,
        targetSegment,
        templateId: selectedTemplateId || undefined,
        content: messageBody
      });
      setSentSuccess(true);
      setTimeout(() => {
        setSentSuccess(false);
        onClose();
      }, 1800);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600/10 border border-emerald-500/20 text-emerald-400 rounded-2xl">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                Multi-Channel Stakeholder Outreach Broadcast
              </h2>
              <p className="text-xs text-slate-400">
                Dispatch targeted promotions, stokvel balance reminders & wholesale specials
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {sentSuccess ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white">Broadcast Dispatched</h3>
            <p className="text-xs text-slate-400 font-mono">
              Sent to up to {targetContacts.length} contacts via {channel.toUpperCase()} -- see the campaign history for exact delivery results.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSend} className="space-y-4">
            {/* Template Selector */}
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Select Pre-Configured Township Template
              </label>
              <select
                value={selectedTemplateId}
                onChange={e => handleTemplateChange(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none cursor-pointer"
              >
                <option value="">-- Custom Message (No Template) --</option>
                {templates.map(tpl => (
                  <option key={tpl.id} value={tpl.id}>
                    [{tpl.channel.toUpperCase()}] {tpl.name} ({tpl.category})
                  </option>
                ))}
              </select>
            </div>

            {/* Campaign Title */}
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Campaign Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. End of Month Bulk FMCG Special"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>

            {/* Channel & Target Segment */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                  Delivery Channel
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setChannel('whatsapp')}
                    className={`py-2 px-3 rounded-xl border text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      channel === 'whatsapp'
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setChannel('sms')}
                    className={`py-2 px-3 rounded-xl border text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      channel === 'sms'
                        ? 'bg-sky-600/20 border-sky-500 text-sky-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>SMS</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setChannel('email')}
                    className={`py-2 px-3 rounded-xl border text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      channel === 'email'
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                  Target Audience Segment
                </label>
                <select
                  value={targetSegment}
                  onChange={e => setTargetSegment(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none cursor-pointer"
                >
                  <option value="all">All Verified Contacts ({contacts.filter(c => c.popiaConsent).length})</option>
                  <option value="retail_customer">Retail Shoppers Only</option>
                  <option value="wholesale_client">Wholesale B2B Clients</option>
                  <option value="supplier">FMCG Suppliers</option>
                  <option value="vip">VIP High-Volume Buyers</option>
                  <option value="at_risk">At Churn Risk Clients</option>
                </select>
              </div>
            </div>

            {/* Content Body */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-mono font-medium text-slate-300">
                  Message Content (Dynamic variables supported)
                </label>
                <span className="text-[10px] text-slate-500 font-mono">
                  {messageBody.length} characters
                </span>
              </div>
              <textarea
                rows={5}
                required
                value={messageBody}
                onChange={e => setMessageBody(e.target.value)}
                placeholder="Type your broadcast message..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-2xl p-3 text-xs text-white focus:outline-none resize-none font-sans"
              />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                <span className="text-[10px] text-slate-500 font-mono">Variables:</span>
                {['{{contact_name}}', '{{business_name}}', '{{township}}', '{{balance}}', '{{combo_price}}'].map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setMessageBody(prev => prev + ' ' + v)}
                    className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 rounded text-[10px] font-mono cursor-pointer"
                  >
                    + {v}
                  </button>
                ))}
              </div>
            </div>

            {/* Reach Summary */}
            <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>
                  Estimated Reach: <strong className="text-white font-mono">{targetContacts.length} recipients</strong> (100% POPIA compliant)
                </span>
              </div>
              {channel === 'sms' && (
                <span className="text-[11px] font-mono text-amber-400 font-bold">
                  SMS costs apply once live credentials are configured
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-bold rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSending || targetContacts.length === 0}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-mono font-bold rounded-xl transition flex items-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{isSending ? 'Dispatching Broadcast...' : `Broadcast to ${targetContacts.length} Contacts`}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
