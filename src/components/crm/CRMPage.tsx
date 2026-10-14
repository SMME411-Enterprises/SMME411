// src/components/crm/CRMPage.tsx
import React, { useState, useEffect } from 'react';
import {
  Users,
  Kanban,
  FileText,
  Send,
  Activity,
  Sparkles,
  MessageSquare,
  ArrowUpRight,
  Loader2,
  RefreshCw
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
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [generatingRecFor, setGeneratingRecFor] = useState<string | null>(null);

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

  // Loads real, per-business CRM data from the backend (backend/routes/crm.js).
  const refreshData = async () => {
    try {
      const [c, d, q, cmp, inter] = await Promise.all([
        crmService.getContacts(),
        crmService.getDeals(),
        crmService.getQuotes(),
        crmService.getCampaigns(),
        crmService.getInteractions()
      ]);
      const m = await crmService.getMetrics();

      setContacts(c);
      setDeals(d);
      setQuotes(q);
      setCampaigns(cmp);
      setInteractions(inter);
      setTemplates(crmService.getTemplates());
      setMetrics(m);
      setLoadError(null);
    } catch (err: any) {
      console.warn('[CRM] Failed to load data:', err);
      setLoadError(err?.message || 'Could not load your CRM data. Please check your connection and try again.');
    }
  };

  useEffect(() => {
    (async () => {
      setIsLoading(true);
      await refreshData();
      setIsLoading(false);
    })();
  }, []);

  // Quick WhatsApp Launcher
  const handleQuickWhatsApp = (phone?: string, name?: string) => {
    if (!phone) {
      notify("No Phone Number", "This contact does not have a valid mobile or WhatsApp number.", "alert");
      return;
    }
    const cleanNumber = phone.replace(/[^0-9]/g, '');
    const formatted = cleanNumber.startsWith('0') ? '27' + cleanNumber.substring(1) : cleanNumber;
    const text = encodeURIComponent(`Sanibonani ${name || 'there'}! Reaching out regarding your account & orders.`);
    window.open(`https://wa.me/${formatted}?text=${text}`, '_blank');
    notify("WhatsApp Opened", `Redirected to chat with ${name || 'contact'}`, "info");
  };

  // Contacts Handlers
  const handleSaveContact = async (contactData: Partial<CRMContact>) => {
    try {
      if (contactData.id) {
        await crmService.updateContact(contactData.id, contactData);
        notify("Contact Updated", `Updated profile for ${contactData.name || 'contact'}.`, "success");
      } else {
        const created = await crmService.addContact(contactData as any);
        notify("Contact Registered", `Added ${created.name} to CRM directory.`, "success");
      }
      await refreshData();
    } catch (err: any) {
      notify("Save Failed", err?.message || 'Could not save this contact.', "alert");
    } finally {
      setSelectedContactForEdit(null);
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    try {
      await crmService.deleteContact(contactId);
      notify("Contact Removed", "Contact profile has been deleted.", "info");
      await refreshData();
      if (selectedContactForDetail?.id === contactId) {
        setSelectedContactForDetail(null);
      }
    } catch (err: any) {
      notify("Delete Failed", err?.message || 'Could not delete this contact.', "alert");
    }
  };

  const handleUpdateContactStage = async (contactId: string, stage: ContactStage) => {
    try {
      await crmService.updateContact(contactId, { stage });
      notify("Stage Updated", `Contact moved to stage: ${stage.replace('_', ' ')}`, "success");
      await refreshData();
    } catch (err: any) {
      notify("Update Failed", err?.message || 'Could not update contact stage.', "alert");
    }
  };

  const handleAddContactNote = async (contactId: string, text: string) => {
    try {
      const updated = await crmService.addNoteToContact(contactId, 'Store Operator', text);
      notify("Note Recorded", "Internal note added to client history.", "success");
      await refreshData();
      setSelectedContactForDetail(updated);
    } catch (err: any) {
      notify("Note Failed", err?.message || 'Could not save this note.', "alert");
    }
  };

  const handleGenerateAiRecommendation = async (contactId: string) => {
    setGeneratingRecFor(contactId);
    try {
      await crmService.generateAiRecommendation(contactId);
      await refreshData();
    } catch (err: any) {
      notify("AI Recommendation Unavailable", err?.message || 'Could not generate a recommendation right now.', "alert");
    } finally {
      setGeneratingRecFor(null);
    }
  };

  // Deals Handlers
  const handleSaveDeal = async (dealData: Partial<CRMDeal>) => {
    try {
      if (dealData.id) {
        await crmService.updateDeal(dealData.id, dealData);
        notify("Deal Updated", `Updated ${dealData.title}.`, "success");
      } else {
        const created = await crmService.addDeal(dealData as any);
        notify("Deal Created", `Added opportunity "${created.title}" to pipeline.`, "success");
      }
      await refreshData();
    } catch (err: any) {
      notify("Save Failed", err?.message || 'Could not save this deal.', "alert");
    } finally {
      setSelectedDealForEdit(null);
    }
  };

  const handleMoveDealStage = async (dealId: string, nextStage: DealStage) => {
    try {
      await crmService.moveDealStage(dealId, nextStage);
      notify("Deal Stage Shifted", `Moved to ${nextStage.replace('_', ' ')}`, "success");
      await refreshData();
    } catch (err: any) {
      notify("Update Failed", err?.message || 'Could not move this deal.', "alert");
    }
  };

  const handleDeleteDeal = async (dealId: string) => {
    try {
      await crmService.deleteDeal(dealId);
      notify("Deal Deleted", "Opportunity removed from pipeline.", "info");
      await refreshData();
    } catch (err: any) {
      notify("Delete Failed", err?.message || 'Could not delete this deal.', "alert");
    }
  };

  // Quotes Handlers
  const handleSaveQuote = async (quoteData: Omit<CRMQuote, 'id' | 'quoteNumber'>) => {
    try {
      const quote = await crmService.addQuote(quoteData);
      notify("Quotation Generated", `Quote #${quote.quoteNumber} created for ${quote.contactName}.`, "success");
      await refreshData();
    } catch (err: any) {
      notify("Save Failed", err?.message || 'Could not save this quote.', "alert");
    }
  };

  const handleUpdateQuoteStatus = async (quoteId: string, status: CRMQuote['status']) => {
    try {
      const updated = await crmService.updateQuoteStatus(quoteId, status);
      notify("Quote Status Updated", `Quote #${updated.quoteNumber} marked as ${status}.`, "success");
      await refreshData();
    } catch (err: any) {
      notify("Update Failed", err?.message || 'Could not update this quote.', "alert");
    }
  };

  const handleConvertQuoteToDeal = async (quote: CRMQuote) => {
    try {
      await crmService.addDeal({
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
      await crmService.updateQuoteStatus(quote.id, 'converted_invoice');
      notify("Converted to Deal", `Quote #${quote.quoteNumber} converted into pipeline opportunity.`, "success");
      await refreshData();
      setActiveTab('pipeline');
    } catch (err: any) {
      notify("Conversion Failed", err?.message || 'Could not convert this quote.', "alert");
    }
  };

  // Outreach Handlers
  const handleDispatchCampaign = async (campaignData: any) => {
    try {
      const cmp = await crmService.createCampaign(campaignData);
      const summary = cmp.deliveredCount === cmp.totalRecipients
        ? `Delivered to all ${cmp.deliveredCount} recipients.`
        : `Delivered to ${cmp.deliveredCount}/${cmp.totalRecipients} (${cmp.failedCount} failed, ${cmp.optedOutCount} opted out).`;
      notify("Broadcast Dispatched", `Campaign "${cmp.title}": ${summary}`, cmp.failedCount > 0 ? "alert" : "success");
      await refreshData();
    } catch (err: any) {
      notify("Broadcast Failed", err?.message || 'Could not dispatch this campaign.', "alert");
    }
  };

  // Interactions Handlers
  const handleLogInteraction = async (interactionData: Omit<CRMInteraction, 'id'>) => {
    try {
      await crmService.addInteraction(interactionData);
      notify("Activity Logged", `Recorded ${interactionData.type} event for ${interactionData.contactName}.`, "success");
      await refreshData();
    } catch (err: any) {
      notify("Log Failed", err?.message || 'Could not save this interaction.', "alert");
    }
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
    notify("CRM Data Exported", "Downloaded a JSON archive of your current CRM data.", "success");
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500 mb-4" />
        <h3 className="text-sm font-bold text-slate-200">Loading your CRM...</h3>
      </div>
    );
  }

  if (loadError && contacts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] bg-slate-900 border border-rose-500/30 rounded-3xl p-8 text-center gap-4">
        <p className="text-slate-300 text-sm">{loadError}</p>
        <button
          onClick={async () => { setIsLoading(true); await refreshData(); setIsLoading(false); }}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold rounded-xl flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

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
                Send bulk WhatsApp messages, SMS and emails to your registered, POPIA-consented contacts.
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
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                          camp.failedCount > 0
                            ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                            : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                        }`}>
                          {camp.status.toUpperCase()}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 bg-slate-900/60 p-2 rounded-xl font-sans">
                        "{camp.content}"
                      </p>

                      <div className="grid grid-cols-4 gap-2 pt-1 text-[11px] font-mono text-center">
                        <div className="bg-slate-900 p-1.5 rounded-lg border border-slate-800">
                          <span className="text-slate-500 block text-[9px]">Recipients</span>
                          <span className="text-white font-bold">{camp.totalRecipients}</span>
                        </div>
                        <div className="bg-slate-900 p-1.5 rounded-lg border border-slate-800">
                          <span className="text-slate-500 block text-[9px]">Delivered</span>
                          <span className="text-emerald-400 font-bold">{camp.deliveredCount}</span>
                        </div>
                        <div className="bg-slate-900 p-1.5 rounded-lg border border-slate-800">
                          <span className="text-slate-500 block text-[9px]">Failed</span>
                          <span className="text-rose-400 font-bold">{camp.failedCount}</span>
                        </div>
                        <div className="bg-slate-900 p-1.5 rounded-lg border border-slate-800">
                          <span className="text-slate-500 block text-[9px]">Opted-out</span>
                          <span className="text-slate-400 font-bold">{camp.optedOutCount}</span>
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
              <h3 className="text-lg font-bold text-white">AI Relationship Intelligence</h3>
              <p className="text-xs text-slate-400">
                Generate a real, on-demand Gemini recommendation for a contact based on their actual purchase and interaction history.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {contacts.length === 0 ? (
              <div className="col-span-full text-center py-8 text-slate-500 text-xs font-mono">
                No contacts yet -- add a contact to generate relationship insights.
              </div>
            ) : contacts.map(c => (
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
                        : c.churnRisk === 'medium'
                          ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                          : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                    }`}>
                      {c.churnRisk ? `${c.churnRisk} churn risk` : 'Stable'}
                    </span>
                  </div>

                  {c.aiRecommendation ? (
                    <div className="p-3 bg-indigo-950/20 border border-indigo-500/20 rounded-xl text-xs text-indigo-200 space-y-1">
                      <p>{c.aiRecommendation}</p>
                      <button
                        onClick={() => handleGenerateAiRecommendation(c.id)}
                        disabled={generatingRecFor === c.id}
                        className="text-[10px] text-indigo-400 hover:text-indigo-300 font-mono cursor-pointer disabled:opacity-50"
                      >
                        {generatingRecFor === c.id ? 'Regenerating...' : 'Regenerate'}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleGenerateAiRecommendation(c.id)}
                      disabled={generatingRecFor === c.id}
                      className="w-full px-3 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-mono font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {generatingRecFor === c.id ? (
                        <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>Generating...</span></>
                      ) : (
                        <><Sparkles className="w-3.5 h-3.5" /><span>Generate AI Recommendation</span></>
                      )}
                    </button>
                  )}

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
