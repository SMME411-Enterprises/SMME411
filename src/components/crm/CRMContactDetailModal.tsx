// src/components/crm/CRMContactDetailModal.tsx
import React, { useState } from 'react';
import { 
  X, 
  User, 
  Building, 
  Phone, 
  Mail, 
  MapPin, 
  ShieldCheck, 
  Star, 
  AlertCircle, 
  MessageSquare, 
  Plus, 
  Clock, 
  Edit3, 
  Send, 
  Sparkles,
  CreditCard,
  CheckCircle2,
  FileText,
  DollarSign
} from 'lucide-react';
import { CRMContact, CRMDeal, CRMInteraction, ContactStage } from '../../types/crm';

interface CRMContactDetailModalProps {
  contact: CRMContact | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (contact: CRMContact) => void;
  onAddNote: (contactId: string, text: string) => void;
  onLogInteraction: (interaction: Omit<CRMInteraction, 'id'>) => void;
  onUpdateStage: (contactId: string, stage: ContactStage) => void;
  onQuickWhatsApp: (phone?: string, name?: string) => void;
  deals: CRMDeal[];
}

export function CRMContactDetailModal({
  contact,
  isOpen,
  onClose,
  onEdit,
  onAddNote,
  onLogInteraction,
  onUpdateStage,
  onQuickWhatsApp,
  deals
}: CRMContactDetailModalProps) {
  if (!isOpen || !contact) return null;

  const [activeTab, setActiveTab] = useState<'overview' | 'notes' | 'interactions' | 'deals'>('overview');
  const [newNoteText, setNewNoteText] = useState('');
  
  // Quick Interaction Log State
  const [interactionType, setInteractionType] = useState<CRMInteraction['type']>('whatsapp');
  const [interactionSummary, setInteractionSummary] = useState('');
  const [interactionOutcome, setInteractionOutcome] = useState('');

  const contactDeals = deals.filter(d => d.contactId === contact.id);
  const totalDealValue = contactDeals.reduce((sum, d) => sum + d.value, 0);

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;
    onAddNote(contact.id, newNoteText.trim());
    setNewNoteText('');
  };

  const handleLogInteractionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!interactionSummary.trim()) return;

    onLogInteraction({
      contactId: contact.id,
      contactName: contact.name,
      type: interactionType,
      summary: interactionSummary.trim(),
      outcome: interactionOutcome.trim() || undefined,
      timestamp: new Date().toISOString(),
      staffName: 'Store Operator'
    });

    setInteractionSummary('');
    setInteractionOutcome('');
  };

  return (
    <div className="fixed inset-0 z-[170] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 my-8 max-h-[90vh] overflow-y-auto">
        {/* Top Header Card */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-bold text-xl font-mono shadow-inner">
              {contact.name.charAt(0)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h2 className="text-xl font-black text-white">{contact.name}</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 uppercase">
                  {contact.type.replace('_', ' ')}
                </span>
                {contact.churnRisk === 'high' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/10 border border-rose-500/20 text-rose-400">
                    High Churn Risk
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-medium flex items-center gap-2">
                <span>{contact.companyName || 'Individual Trader'}</span>
                <span>•</span>
                <span className="text-slate-300">{contact.township}, {contact.province}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              onClick={() => onQuickWhatsApp(contact.whatsapp || contact.phone, contact.name)}
              className="px-3 py-2 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>WhatsApp</span>
            </button>
            <button
              onClick={() => onEdit(contact)}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition cursor-pointer"
              title="Edit Profile"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-800 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* AI Action Recommendation Banner */}
        {contact.aiRecommendation && (
          <div className="p-3.5 bg-gradient-to-r from-indigo-950/40 via-purple-950/30 to-slate-900 border border-indigo-500/30 rounded-2xl flex items-start gap-3">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-300">
                  AI Relationship Intelligence
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Lead Score: {contact.leadScore}/100</span>
              </div>
              <p className="text-xs text-slate-200 font-sans mt-0.5">
                {contact.aiRecommendation}
              </p>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-1">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-1.5 text-xs font-mono font-bold rounded-xl transition cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('deals')}
            className={`px-3.5 py-1.5 text-xs font-mono font-bold rounded-xl transition cursor-pointer ${
              activeTab === 'deals'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            Deals ({contactDeals.length})
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            className={`px-3.5 py-1.5 text-xs font-mono font-bold rounded-xl transition cursor-pointer ${
              activeTab === 'notes'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            Notes ({contact.notes?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('interactions')}
            className={`px-3.5 py-1.5 text-xs font-mono font-bold rounded-xl transition cursor-pointer ${
              activeTab === 'interactions'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            Log Activity
          </button>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-950 border border-slate-800 p-3 rounded-2xl">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Total Lifetime Sales</span>
                <p className="text-base font-bold font-mono text-emerald-400 mt-0.5">
                  R {contact.totalPurchases.toLocaleString()}
                </p>
                <span className="text-[10px] text-slate-500 font-mono">{contact.orderCount} orders processed</span>
              </div>

              <div className="bg-slate-950 border border-slate-800 p-3 rounded-2xl">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Trade Credit Balance</span>
                <p className={`text-base font-bold font-mono mt-0.5 ${
                  (contact.outstandingBalance || 0) > 0 ? 'text-amber-400' : 'text-slate-300'
                }`}>
                  R {(contact.outstandingBalance || 0).toLocaleString()}
                </p>
                <span className="text-[10px] text-slate-500 font-mono">Limit: R {(contact.creditLimit || 0).toLocaleString()}</span>
              </div>

              <div className="bg-slate-950 border border-slate-800 p-3 rounded-2xl">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Pipeline Value</span>
                <p className="text-base font-bold font-mono text-indigo-300 mt-0.5">
                  R {totalDealValue.toLocaleString()}
                </p>
                <span className="text-[10px] text-slate-500 font-mono">{contactDeals.length} active deals</span>
              </div>

              <div className="bg-slate-950 border border-slate-800 p-3 rounded-2xl">
                <span className="text-[10px] font-mono text-slate-400 uppercase">POPIA Consent</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold font-mono text-white">Active</span>
                </div>
                <span className="text-[10px] text-slate-500 font-mono">
                  {contact.consentDate ? new Date(contact.consentDate).toLocaleDateString() : 'Verified'}
                </span>
              </div>
            </div>

            {/* Profile Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-950 border border-slate-800 p-4 rounded-2xl text-xs">
              <div className="space-y-3">
                <div>
                  <span className="text-slate-400 font-mono">Phone:</span>
                  <p className="text-white font-mono font-medium">{contact.phone}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-mono">WhatsApp:</span>
                  <p className="text-emerald-400 font-mono font-medium">{contact.whatsapp || contact.phone}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-mono">Email:</span>
                  <p className="text-white font-mono">{contact.email || 'Not provided'}</p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-slate-400 font-mono">Address:</span>
                  <p className="text-white">{contact.address || 'Township location'}, {contact.township}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-mono">Stage:</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <select
                      value={contact.stage}
                      onChange={e => onUpdateStage(contact.id, e.target.value as ContactStage)}
                      className="bg-slate-900 border border-slate-700 text-white rounded-lg px-2 py-1 text-xs font-mono cursor-pointer"
                    >
                      <option value="lead">Lead</option>
                      <option value="contacted">Contacted</option>
                      <option value="nurturing">Nurturing</option>
                      <option value="verified">Verified</option>
                      <option value="active_client">Active Client</option>
                      <option value="vip_client">VIP Buyer</option>
                      <option value="at_risk">At Risk</option>
                      <option value="churned">Churned</option>
                    </select>
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 font-mono">Tags:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {contact.tags.map(t => (
                      <span key={t} className="px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-[10px] text-slate-300 font-mono">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Deals */}
        {activeTab === 'deals' && (
          <div className="space-y-3">
            {contactDeals.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs font-mono bg-slate-950 border border-slate-800 rounded-2xl p-6">
                No pipeline deals recorded for this contact yet.
              </div>
            ) : (
              contactDeals.map(deal => (
                <div
                  key={deal.id}
                  className="bg-slate-950 border border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-white">{deal.title}</h4>
                    <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                      <span>Stage: {deal.stage.replace('_', ' ')}</span>
                      <span>•</span>
                      <span>Terms: {deal.paymentTerms.toUpperCase()}</span>
                      <span>•</span>
                      <span className="text-emerald-400">{deal.paymentStatus.toUpperCase()}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-bold font-mono text-emerald-400">
                      R {deal.value.toLocaleString()}
                    </span>
                    <p className="text-[10px] text-slate-500 font-mono">
                      Exp: {deal.expectedCloseDate}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 3: Notes */}
        {activeTab === 'notes' && (
          <div className="space-y-4">
            <form onSubmit={handleCreateNote} className="space-y-2">
              <textarea
                rows={3}
                required
                value={newNoteText}
                onChange={e => setNewNoteText(e.target.value)}
                placeholder="Log a client note, preference, delivery instruction, or stokvel detail..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-2xl p-3 text-xs text-white focus:outline-none resize-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Note</span>
                </button>
              </div>
            </form>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {contact.notes && contact.notes.length > 0 ? (
                contact.notes.map(note => (
                  <div
                    key={note.id}
                    className="p-3 bg-slate-950 border border-slate-800/80 rounded-2xl space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span className="text-indigo-400 font-bold">{note.author}</span>
                      <span>{new Date(note.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-200 font-sans">{note.text}</p>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-slate-500 text-xs font-mono">
                  No notes recorded yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Interactions Log */}
        {activeTab === 'interactions' && (
          <div className="space-y-4">
            <form onSubmit={handleLogInteractionSubmit} className="bg-slate-950 border border-slate-800 p-4 rounded-2xl space-y-3">
              <h4 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
                Log New Interaction
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 mb-1">Channel</label>
                  <select
                    value={interactionType}
                    onChange={e => setInteractionType(e.target.value as CRMInteraction['type'])}
                    className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded-xl px-2.5 py-1.5 focus:outline-none cursor-pointer"
                  >
                    <option value="whatsapp">WhatsApp</option>
                    <option value="call">Phone Call</option>
                    <option value="in_person">In-Person Visit</option>
                    <option value="quote">Quotation Dispatch</option>
                    <option value="purchase">Sale / Purchase</option>
                    <option value="email">Email</option>
                    <option value="sms">SMS</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-mono text-slate-400 mb-1">Summary *</label>
                  <input
                    type="text"
                    required
                    value={interactionSummary}
                    onChange={e => setInteractionSummary(e.target.value)}
                    placeholder="e.g. Sent pro-forma quote for 200kg Maize Meal"
                    className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded-xl px-3 py-1.5 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">Outcome / Next Step</label>
                <input
                  type="text"
                  value={interactionOutcome}
                  onChange={e => setInteractionOutcome(e.target.value)}
                  placeholder="e.g. Client agreed to EFT deposit tomorrow"
                  className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded-xl px-3 py-1.5 focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Save Interaction Log</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
