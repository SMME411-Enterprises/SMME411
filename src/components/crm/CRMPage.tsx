// src/components/crm/CRMPage.tsx
import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Kanban, 
  FileText, 
  Send, 
  Activity, 
  Sparkles, 
  Download, 
  RotateCcw, 
  CheckCircle2, 
  MessageSquare, 
  Phone, 
  ShieldCheck, 
  ArrowUpRight,
  Plus
} from 'lucide-react';
import { 
  CRMContact, 
  CRMDeal, 
  CRMInteraction, 
  CRMOutreachCampaign, 
  CRMQuote, 
  CRMTemplate, 
  CRMMetrics, 
  ContactStage, 
  DealStage 
} from '../../types/crm';
import { crmService } from '../../lib/crm/crm-service';
import { CRMStatsHeader } from './CRMStatsHeader';
import { CRMPipelineKanban } from './CRMPipelineKanban';
import { CRMContactsList } from './CRMContactsList';
import { CRMQuotesList } from './CRMQuotesList';
import { CRMInteractionsLog } from './CRMInteractionsLog';
import { AddEditContactModal } from './AddEditContactModal';
import { AddEditDealModal } from './AddEditDealModal';
import { CRMContactDetailModal } from './CRMContactDetailModal';
import { CRMQuoteModal } from './CRMQuoteModal';
import { CRMOutreachModal } from './CRMOutreachModal';

interface CRMPageProps {
  onNavigateToTab?: (tab: string) => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export function CRMPage({
  onNavigateToTab,
  triggerNotification
}: CRMPageProps) {
  // Data States
  const [contacts, setContacts] = useState<CRMContact[]>([]);
  const [deals, setDeals] = useState<CRMDeal[]>([]);
  const [quotes, setQuotes] = useState<CRMQuote[]>([]);
  const [campaigns, setCampaigns] = useState<CRMOutreachCampaign[]>([]);
  const [interactions, setInteractions] = useState<CRMInteraction[]>([]);
  const [templates, setTemplates] = useState<CRMTemplate[]>([]);
  const [metrics, setMetrics] = useState<CRMMetrics | null>(null);

  // Active View Tab
  const [activeTab, setActiveTab] = useState<
    'pipeline' | 'contacts' | 'quotes' | 'interactions' | 'outreach' | 'ai_insights'
  >('pipeline');

  // Modal States
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [isAddDealOpen, setIsAddDealOpen] = useState(false);
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [isOutreachModalOpen, setIsOutreachModalOpen] = useState(false);
  const [selectedContactForDetail, setSelectedContactForDetail] = useState<CRMContact | null>(null);
  const [selectedContactForEdit, setSelectedContactForEdit] = useState<CRMContact | null>(null);
  const [selectedDealForEdit, setSelectedDealForEdit] = useState<CRMDeal | null>(null);

  const notify = (title: string, desc: string, type: 'success' | 'alert' | 'info' = 'success') => {
    if (triggerNotification) {
      triggerNotification(title, desc, type);
    } else {
      window.dispatchEvent(new CustomEvent('toast_notification', {
        detail: { title, desc, type }
      }));
    }
  };

  // Initial Load from Service & Optional Backend Sync
  const refreshData = () => {
    try {
      const c = crmService.getContacts();
      const d = crmService.getDeals();
      const q = crmService.getQuotes();
      const cmp = crmService.getCampaigns();
      const inter = crmService.getInteractions();
      const tpls = crmService.getTemplates();
      const m = crmService.getMetrics();

      setContacts(c);
      setDeals(d);
      setQuotes(q);
      setCampaigns(cmp);
      setInteractions(inter);
      setTemplates(tpls);
      setMetrics(m);
    } catch (err) {
      console.warn('[CRM] Local load error:', err);
    }
  };

  useEffect(() => {
    refreshData();

    // Optionally check if backend is available
    fetch('/api/crm/analytics')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          // Backend is live and responded
        }
      })
      .catch(() => {
        // Fallback silently to client-side localStorage store
      });
  }, []);

  // Quick WhatsApp Launcher
  const handleQuickWhatsApp = (phone?: string, name?: string) => {
    if (!phone) {
      notify("No Phone Number", "This contact does not have a valid mobile or WhatsApp number.", "alert");
      return;
    }
    const cleanNumber = phone.replace(/[^0-9]/g, '');
    const formatted = cleanNumber.startsWith('0') ? '27' + cleanNumber.substring(1) : cleanNumber;
    const text = encodeURIComponent(`Sanibonani ${name || 'there'}! Reaching out from Gugulethu Enterprise Hub regarding your account & orders.`);
    window.open(`https://wa.me/${formatted}?text=${text}`, '_blank');
    notify("WhatsApp Opened", `Redirected to chat with ${name || 'contact'}`, "info");
  };

  // Contacts Handlers
  const handleSaveContact = (contactData: Partial<CRMContact>) => {
    if (contactData.id) {
      crmService.updateContact(contactData.id, contactData);
      notify("Contact Updated", `Updated profile for ${contactData.name || 'contact'}.`, "success");
    } else {
      const created = crmService.addContact(contactData as any);
      notify("Contact Registered", `Added ${created.name} to CRM directory.`, "success");
    }
    refreshData();
    setSelectedContactForEdit(null);
  };

  const handleDeleteContact = (contactId: string) => {
    crmService.deleteContact(contactId);
    notify("Contact Removed", "Contact profile has been deleted.", "info");
    refreshData();
    if (selectedContactForDetail?.id === contactId) {
      setSelectedContactForDetail(null);
    }
  };

  const handleUpdateContactStage = (contactId: string, stage: ContactStage) => {
    crmService.updateContact(contactId, { stage });
    notify("Stage Updated", `Contact moved to stage: ${stage.replace('_', ' ')}`, "success");
    refreshData();
  };

  const handleAddContactNote = (contactId: string, text: string) => {
    crmService.addNoteToContact(contactId, 'Store Operator', text);
    notify("Note Recorded", "Internal note added to client history.", "success");
    refreshData();
    const updated = crmService.getContacts().find(c => c.id === contactId);
    if (updated) setSelectedContactForDetail(updated);
  };

  // Deals Handlers
  const handleSaveDeal = (dealData: Partial<CRMDeal>) => {
    if (dealData.id) {
      crmService.updateDeal(dealData.id, dealData);
      notify("Deal Updated", `Updated ${dealData.title}.`, "success");
    } else {
      const created = crmService.addDeal(dealData as any);
      notify("Deal Created", `Added opportunity "${created.title}" to pipeline.`, "success");
    }
    refreshData();
    setSelectedDealForEdit(null);
  };

  const handleMoveDealStage = (dealId: string, nextStage: DealStage) => {
    crmService.moveDealStage(dealId, nextStage);
    notify("Deal Stage Shifted", `Moved to ${nextStage.replace('_', ' ')}`, "success");
    refreshData();
  };

  const handleDeleteDeal = (dealId: string) => {
    crmService.deleteDeal(dealId);
    notify("Deal Deleted", "Opportunity removed from pipeline.", "info");
    refreshData();
  };

  // Quotes Handlers
  const handleSaveQuote = (quoteData: Omit<CRMQuote, 'id' | 'quoteNumber'>) => {
    const quote = crmService.addQuote(quoteData);
    notify("Quotation Generated", `Quote #${quote.quoteNumber} created for ${quote.contactName}.`, "success");
    refreshData();
  };

  const handleUpdateQuoteStatus = (quoteId: string, status: CRMQuote['status']) => {
    const qList = crmService.getQuotes();
    const target = qList.find(q => q.id === quoteId);
    if (target) {
      target.status = status;
      crmService['save']();
      notify("Quote Status Updated", `Quote #${target.quoteNumber} marked as ${status}.`, "success");
      refreshData();
    }
  };

  const handleConvertQuoteToDeal = (quote: CRMQuote) => {
    crmService.addDeal({
      contactId: quote.contactId,
      contactName: quote.contactName,
      contactPhone: quote.contactPhone,
      title: `Order from Quote #${quote.quoteNumber}`,
      value: quote.total,
      stage: 'proposal_quote',
      probability: 75,
      expectedCloseDate: quote.expiryDate,
      products: quote.items,
      paymentTerms: 'cod',
      paymentStatus: 'unpaid'
    });
    handleUpdateQuoteStatus(quote.id, 'converted_invoice');
    notify("Converted to Deal", `Quote #${quote.quoteNumber} converted into pipeline opportunity.`, "success");
    setActiveTab('pipeline');
  };

  // Outreach Handlers
  const handleDispatchCampaign = (campaignData: any) => {
    const cmp = crmService.createCampaign(campaignData);
    notify("Broadcast Sent", `Campaign "${cmp.title}" dispatched across ${cmp.totalRecipients} contacts.`, "success");
    refreshData();
  };

  // Interactions Handlers
  const handleLogInteraction = (interactionData: Omit<CRMInteraction, 'id'>) => {
    crmService.addInteraction(interactionData);
    notify("Activity Logged", `Recorded ${interactionData.type} event for ${interactionData.contactName}.`, "success");
    refreshData();
  };

  // Export Data Handler
  const handleExportData = () => {
    const payload = {
      exportTimestamp: new Date().toISOString(),
      contacts,
      deals,
      quotes,
      campaigns,
      interactions,
      metrics
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smme411_crm_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("CRM Data Exported", "Downloaded offline-compatible JSON archive.", "success");
  };

  const handleResetDefaults = () => {
    if (window.confirm("Reset all CRM contacts, deals and quotes back to sample seed dataset?")) {
      crmService.resetToDefaults();
      refreshData();
      notify("CRM Reset", "Restored demo township enterprise data.", "info");
    }
  };

  return (
    <div className="w-full space-y-6 animate-slide-up">
      {/* Top Header with KPI Metrics and Global Action Buttons */}
      {metrics && (
        <CRMStatsHeader
          metrics={metrics}
          onOpenAddContact={() => {
            setSelectedContactForEdit(null);
            setIsAddContactOpen(true);
          }}
          onOpenAddDeal={() => {
            setSelectedDealForEdit(null);
            setIsAddDealOpen(true);
          }}
          onOpenOutreach={() => setIsOutreachModalOpen(true)}
          onOpenQuoteGenerator={() => setIsQuoteModalOpen(true)}
          onExportData={handleExportData}
        />
      )}

      {/* Main Module Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-2 rounded-2xl shadow-lg">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveTab('pipeline')}
            className={`px-4 py-2 text-xs font-mono font-bold rounded-xl transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'pipeline'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Kanban className="w-4 h-4" />
            <span>Sales Pipeline</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-950/60 text-slate-300 font-mono">
              {deals.filter(d => !['closed_lost', 'paid'].includes(d.stage)).length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('contacts')}
            className={`px-4 py-2 text-xs font-mono font-bold rounded-xl transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'contacts'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Contacts Directory</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-950/60 text-slate-300 font-mono">
              {contacts.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('quotes')}
            className={`px-4 py-2 text-xs font-mono font-bold rounded-xl transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'quotes'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Quotations & Invoicing</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-950/60 text-slate-300 font-mono">
              {quotes.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('interactions')}
            className={`px-4 py-2 text-xs font-mono font-bold rounded-xl transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'interactions'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Interaction Logs</span>
          </button>

          <button
            onClick={() => setActiveTab('outreach')}
            className={`px-4 py-2 text-xs font-mono font-bold rounded-xl transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'outreach'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Broadcasts & Campaigns</span>
          </button>

          <button
            onClick={() => setActiveTab('ai_insights')}
            className={`px-4 py-2 text-xs font-mono font-bold rounded-xl transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'ai_insights'
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-slate-400 hover:text-indigo-300 hover:bg-slate-800/60'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>AI Client Intelligence</span>
          </button>
        </div>

        <div className="flex items-center gap-2 pr-1">
          <button
            onClick={handleResetDefaults}
            title="Reset to Sample CRM Data"
            className="p-2 text-slate-500 hover:text-slate-300 bg-slate-950 hover:bg-slate-800 rounded-xl transition border border-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Tab Views */}
      {activeTab === 'pipeline' && (
        <CRMPipelineKanban
          deals={deals}
          onMoveStage={handleMoveDealStage}
          onOpenNewDeal={() => {
            setSelectedDealForEdit(null);
            setIsAddDealOpen(true);
          }}
          onDeleteDeal={handleDeleteDeal}
          onQuickWhatsApp={handleQuickWhatsApp}
        />
      )}

      {activeTab === 'contacts' && (
        <CRMContactsList
          contacts={contacts}
          onSelectContact={contact => setSelectedContactForDetail(contact)}
          onOpenAddContact={() => {
            setSelectedContactForEdit(null);
            setIsAddContactOpen(true);
          }}
          onDeleteContact={handleDeleteContact}
          onQuickWhatsApp={handleQuickWhatsApp}
          onUpdateStage={handleUpdateContactStage}
        />
      )}

      {activeTab === 'quotes' && (
        <CRMQuotesList
          quotes={quotes}
          onOpenNewQuote={() => setIsQuoteModalOpen(true)}
          onUpdateQuoteStatus={handleUpdateQuoteStatus}
          onConvertToDeal={handleConvertQuoteToDeal}
        />
      )}

      {activeTab === 'interactions' && (
        <CRMInteractionsLog
          interactions={interactions}
          onQuickWhatsApp={handleQuickWhatsApp}
          onOpenNewInteraction={() => {
            if (contacts[0]) {
              setSelectedContactForDetail(contacts[0]);
            }
          }}
        />
      )}

      {activeTab === 'outreach' && (
        <div className="space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Send className="w-5 h-5 text-emerald-400" />
                <span>Multi-Channel Outreach & Promotion Campaigns</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Send localized bulk SMS, WhatsApp messages and emails directly to registered township enterprise buyers.
              </p>
            </div>

            <button
              onClick={() => setIsOutreachModalOpen(true)}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold rounded-xl transition flex items-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Launch New Broadcast</span>
            </button>
          </div>

          {/* Campaign History & Pre-built Templates */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Sent Campaigns */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <h4 className="text-sm font-mono font-bold text-slate-300 uppercase tracking-wider">
                Recent Broadcast Dispatches ({campaigns.length})
              </h4>
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                {campaigns.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-xs font-mono">
                    No outreach broadcasts launched yet.
                  </div>
                ) : (
                  campaigns.map(camp => (
                    <div
                      key={camp.id}
                      className="bg-slate-950 border border-slate-800 p-3.5 rounded-2xl space-y-2"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-xs font-bold text-white">{camp.title}</span>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono mt-0.5">
                            <span className="uppercase text-emerald-400 font-bold">{camp.channel}</span>
                            <span>•</span>
                            <span>Target: {camp.targetSegment}</span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                          {camp.status.toUpperCase()}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 bg-slate-900/60 p-2 rounded-xl font-sans">
                        "{camp.content}"
                      </p>

                      <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono text-center">
                        <div className="bg-slate-900 p-1.5 rounded-lg border border-slate-800">
                          <span className="text-slate-500 block text-[9px]">Recipients</span>
                          <span className="text-white font-bold">{camp.totalRecipients}</span>
                        </div>
                        <div className="bg-slate-900 p-1.5 rounded-lg border border-slate-800">
                          <span className="text-slate-500 block text-[9px]">Delivered</span>
                          <span className="text-emerald-400 font-bold">{camp.deliveredCount}</span>
                        </div>
                        <div className="bg-slate-900 p-1.5 rounded-lg border border-slate-800">
                          <span className="text-slate-500 block text-[9px]">Engaged</span>
                          <span className="text-indigo-400 font-bold">{camp.responseCount}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Template Library */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <h4 className="text-sm font-mono font-bold text-slate-300 uppercase tracking-wider">
                Township Messaging Templates ({templates.length})
              </h4>
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                {templates.map(tpl => (
                  <div
                    key={tpl.id}
                    className="bg-slate-950 border border-slate-800 p-3.5 rounded-2xl space-y-2 hover:border-slate-700 transition"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white font-sans">{tpl.name}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-indigo-500/10 border border-indigo-500/20 text-indigo-300">
                        {tpl.channel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 font-sans">
                      {tpl.body}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-slate-500">
                      <span>Category: {tpl.category}</span>
                      <button
                        onClick={() => setIsOutreachModalOpen(true)}
                        className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <span>Use in Broadcast</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'ai_insights' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="p-3 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 rounded-2xl text-indigo-400">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">AI Relationship Intelligence & Retention Engine</h3>
              <p className="text-xs text-slate-400">
                Machine-learning recommendations tailored for township spaza replenishment, stokvel seasonal surges & credit float optimization
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {contacts
              .filter(c => c.aiRecommendation)
              .map(c => (
                <div
                  key={c.id}
                  className="bg-slate-950 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-4 transition space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-white">{c.name}</h4>
                      <p className="text-xs text-slate-400 font-mono">
                        {c.companyName || c.township} • Score: {c.leadScore}/100
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                      c.churnRisk === 'high'
                        ? 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                        : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                    }`}>
                      {c.churnRisk ? `${c.churnRisk} churn risk` : 'Stable'}
                    </span>
                  </div>

                  <div className="p-3 bg-indigo-950/20 border border-indigo-500/20 rounded-xl text-xs text-indigo-200">
                    {c.aiRecommendation}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-mono text-slate-500">
                      Lifetime Spend: R {c.totalPurchases.toLocaleString()}
                    </span>
                    <button
                      onClick={() => handleQuickWhatsApp(c.whatsapp || c.phone, c.name)}
                      className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-mono font-bold rounded-lg transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Action via WhatsApp</span>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Modals */}
      <AddEditContactModal
        isOpen={isAddContactOpen}
        onClose={() => {
          setIsAddContactOpen(false);
          setSelectedContactForEdit(null);
        }}
        onSave={handleSaveContact}
        initialContact={selectedContactForEdit}
      />

      <AddEditDealModal
        isOpen={isAddDealOpen}
        onClose={() => {
          setIsAddDealOpen(false);
          setSelectedDealForEdit(null);
        }}
        onSave={handleSaveDeal}
        contacts={contacts}
        initialDeal={selectedDealForEdit}
      />

      <CRMContactDetailModal
        isOpen={!!selectedContactForDetail}
        onClose={() => setSelectedContactForDetail(null)}
        contact={selectedContactForDetail}
        deals={deals}
        onEdit={contact => {
          setSelectedContactForDetail(null);
          setSelectedContactForEdit(contact);
          setIsAddContactOpen(true);
        }}
        onAddNote={handleAddContactNote}
        onLogInteraction={handleLogInteraction}
        onUpdateStage={handleUpdateContactStage}
        onQuickWhatsApp={handleQuickWhatsApp}
      />

      <CRMQuoteModal
        isOpen={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
        onSaveQuote={handleSaveQuote}
        contacts={contacts}
      />

      <CRMOutreachModal
        isOpen={isOutreachModalOpen}
        onClose={() => setIsOutreachModalOpen(false)}
        templates={templates}
        contacts={contacts}
        onDispatchCampaign={handleDispatchCampaign}
      />
    </div>
  );
}
export default CRMPage;
