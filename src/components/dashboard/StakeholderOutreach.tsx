import React, { useState } from 'react';
import { Users, CheckCircle, Zap, BookOpen, Layers, Cpu, TrendingUp, Database, Terminal } from 'lucide-react';
import { Card } from '../ui/Card';
import { CrmTab } from './stakeholder-outreach/CrmTab';
import { ManualsTab, ManualType } from './stakeholder-outreach/ManualsTab';
import { MatrixTab } from './stakeholder-outreach/MatrixTab';
import { AgentsTab } from './stakeholder-outreach/AgentsTab';
import { ScenariosTab } from './stakeholder-outreach/ScenariosTab';
import { SchemaTab } from './stakeholder-outreach/SchemaTab';
import { TerminalTab } from './stakeholder-outreach/TerminalTab';

interface StakeholderOutreachProps {
  businessInfo?: any;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

// This component used to be ~2000 lines with all 7 tabs inlined --
// flagged in the duplication/size audit as too large to navigate or
// review safely. Split into src/components/dashboard/stakeholder-outreach/*
// (one file per tab), all pure presentation; every bit of real state
// (leads/logs -- this feature is a local-only CRM simulator, no
// Supabase/API calls anywhere in it) stays here, the only place that
// mutates it.
export type StakeholderType = 'smme' | 'supplier' | 'captain' | 'investor' | 'partner';

export interface MockStakeholderLead {
  id: number;
  name: string;
  type: StakeholderType;
  email: string;
  whatsapp: string;
  location: string;
  status: 'lead' | 'nurturing' | 'negotiation' | 'active' | 'opt_out';
  lead_score: number;
  consent: boolean;
  notes: string;
  manualSent?: {
    channel: 'WhatsApp' | 'Email';
    sentAt: string;
    version: string;
  };
}

// Starter example contacts so a first-time user can see how the CRM board works before
// adding their own. These are illustrative placeholders, not real pre-existing outreach
// relationships -- none use a real company's actual name or domain, matching the
// "@example-domain.co.za" convention used for manually-added leads below.
const INITIAL_LEADS: MockStakeholderLead[] = [
  { id: 1, name: "Thabo's Spaza Shop", type: 'smme', email: 'thabo@example-spaza.co.za', whatsapp: '+27768813401', location: 'Soweto, Ward 12', status: 'lead', lead_score: 88, consent: true, notes: 'Spaza category high turnover. Needs sugar & maize deals.' },
  { id: 2, name: "Example Wholesale Foods Co", type: 'supplier', email: 'b2b.sales@example-wholesale.co.za', whatsapp: '+27118404000', location: 'Bryanston HQ', status: 'nurturing', lead_score: 95, consent: true, notes: 'Analyzing bulk flour logistics pipeline.' },
  { id: 3, name: "Naledi Mabaso (Captain candidate)", type: 'captain', email: 'naledi.m@example-growthmail.net', whatsapp: '+27824159981', location: 'Soweto East, Block C', status: 'negotiation', lead_score: 74, consent: true, notes: 'Community organizer. Owns local delivery vehicle.' },
  { id: 4, name: "Example Angel Investor Syndicate", type: 'investor', email: 'investment@example-angels.org', whatsapp: '+27725912440', location: 'Sandton Gateway', status: 'lead', lead_score: 65, consent: true, notes: 'Focuses on financial inclusion infrastructure.' },
  { id: 5, name: "Example Partner Bank SA", type: 'partner', email: 'strategic.partners@example-bank.co.za', whatsapp: '+27835112222', location: 'Rosebank Office', status: 'active', lead_score: 98, consent: true, notes: 'Integrating API for instant merchant bank registration.', manualSent: { channel: 'Email', sentAt: '2026-06-07 10:14', version: 'v1.4 Corporate Partner Manual' } },
  { id: 6, name: "Lerato Beauty Salon", type: 'smme', email: 'leratokosmetik@example.co.za', whatsapp: '+27715201147', location: 'Mofolo North', status: 'lead', lead_score: 42, consent: true, notes: 'Low volume but high engagement.' },
  { id: 7, name: "Example Wholesale Distribution", type: 'supplier', email: 'dumi.sales@example-distribution.co.za', whatsapp: '+27814402213', location: 'Soweto West Ward', status: 'lead', lead_score: 82, consent: false, notes: 'Opted out of cold outreach, requires manual captain referral.' }
];

export default function StakeholderOutreach({ businessInfo, triggerNotification }: StakeholderOutreachProps) {
  const [activeTab, setActiveTab] = useState<'crm' | 'manuals' | 'matrix' | 'agents' | 'scenarios' | 'schema' | 'terminal'>('crm');
  const [selectedLeadType, setSelectedLeadType] = useState<'all' | StakeholderType>('all');

  // Leads list state for live schema table interactions
  const [leads, setLeads] = useState<MockStakeholderLead[]>(INITIAL_LEADS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedManualType, setSelectedManualType] = useState<ManualType>('smme');

  const handleSendManual = (leadId: number, channel: 'WhatsApp' | 'Email') => {
    const lead = leads.find(l => l.id === leadId);
    if (!lead) return;

    const formattedTime = new Date().toISOString().replace('T', ' ').substring(0, 16);
    let versionText = "";
    if (lead.type === 'smme') versionText = "v2.1 SMME Retail & FMCG Playbook";
    if (lead.type === 'supplier') versionText = "v1.8 Wholesale Integration SLA Guide";
    if (lead.type === 'captain') versionText = "v3.0 Zone Captain Field Operations Manual";
    if (lead.type === 'investor') versionText = "v2.5 Micro-Ledger Underwriting Guide";
    if (lead.type === 'partner') versionText = "v1.4 Corporate Partner API & Promo Booklet";

    setLeads(prev => prev.map(l => {
      if (l.id === leadId) {
        return {
          ...l,
          manualSent: {
            channel,
            sentAt: formattedTime,
            version: versionText
          }
        };
      }
      return l;
    }));

    const stamp = new Date().toLocaleTimeString();
    setLogs(prev => [
      ...prev,
      `[${stamp}] 📤 [Simulated]: Compiled PDF Onboarding Manual: ${versionText}`,
      `[${stamp}] 🛠️ Mapped variables: COMPANY_NAME="${lead.name}", OWNER="${businessInfo?.owner || 'Director'}", CONTACT="${lead.whatsapp || lead.email}"`,
      `[${stamp}] 📲 [${channel} Link Dispatch — Simulated]: No live ${channel} or email integration is connected yet, so nothing was actually sent to ${lead.name}. Marked as sent in the local pipeline only.`
    ]);

    if (triggerNotification) {
      triggerNotification(
        "Marked as Sent (Simulated) ✈️",
        `${versionText} was logged as sent to "${lead.name}" via ${channel} in this local demo -- no real message was transmitted.`,
        "info"
      );
    }
  };

  const handleChangeStatus = (leadId: number, nextStatus: 'lead' | 'nurturing' | 'negotiation' | 'active' | 'opt_out') => {
    const lead = leads.find(l => l.id === leadId);
    if (!lead) return;

    setLeads(prev => prev.map(l => {
      if (l.id === leadId) {
        const updated = { ...l, status: nextStatus };
        if (nextStatus === 'opt_out') {
          updated.consent = false;
        } else {
          updated.consent = true;
        }
        return updated;
      }
      return l;
    }));

    const stamp = new Date().toLocaleTimeString();
    setLogs(prev => [
      ...prev,
      `[${stamp}] 💼 CRM Database: UPDATE status of ${lead.name} to ${nextStatus.toUpperCase()}`
    ]);

    if (nextStatus === 'active') {
      const channelChoice = lead.type === 'supplier' || lead.type === 'partner' || lead.type === 'investor' ? 'Email' : 'WhatsApp';
      handleSendManual(leadId, channelChoice);
    } else {
      if (triggerNotification) {
        triggerNotification(
          "CRM Status Updated",
          `Moved "${lead.name}" to pipeline phase: ${nextStatus.toUpperCase()}`,
          "info"
        );
      }
    }
  };

  // Terminal log events
  const [logs, setLogs] = useState<string[]>([
    "🟢 [Agency-in-a-BOX] Autonomous Outreach Broker initialized.",
    "🤖 SMME Lead Qualifier agent online.",
    "🤖 Supplier Pitch Generator agent loaded.",
    "🤖 Captain Nurture Sequence sequencer online.",
    "🔒 Consent filter: POPIA legal verification trigger active.",
    "⚡ Listening for trigger events on stakeholders table..."
  ]);

  // New Lead Inputs Form State
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadType, setNewLeadType] = useState<StakeholderType>('smme');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newLeadLocation, setNewLeadLocation] = useState('');

  // Opt out simulator form state
  const [optOutQuery, setOptOutQuery] = useState('');
  const [optOutReason, setOptOutReason] = useState('Campaign Frequency');

  // Active view templates
  const [activeAgentId, setActiveAgentId] = useState<string>('smme_qualifier');
  const [activeScenarioId, setActiveScenarioId] = useState<string>('scenario-1');

  // Trigger scenario simulation logs
  const handleSimulateScenario = (scenarioId: string) => {
    setActiveScenarioId(scenarioId);
    let scenarioName = "";
    let mockType = "smme";

    if (scenarioId === 'scenario-1') {
      scenarioName = "NEW_SMME_ONBOARDING_FUNNEL";
      mockType = "smme";
    } else if (scenarioId === 'scenario-2') {
      scenarioName = "SUPPLIER_PARTNERSHIP_RECRUITMENT";
      mockType = "supplier";
    } else if (scenarioId === 'scenario-3') {
      scenarioName = "ZONE_CAPTAIN_RECRUITMENT_ENGINE";
      mockType = "captain";
    } else if (scenarioId === 'scenario-4') {
      scenarioName = "INVESTOR_MONTHLY_AUTO_UPDATE_CRON";
      mockType = "investor";
    } else if (scenarioId === 'scenario-5') {
      scenarioName = "PARTNER_CO_MARKETING_CRON";
      mockType = "partner";
    }

    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [
      ...prev,
      `[${timestamp}] 🚀 Triggering Make.com webhook: ${scenarioName}`,
      `[${timestamp}] 📊 Querying stakeholders queue for pending ${mockType} types...`
    ]);

    // Fast multi-step log simulator
    setTimeout(() => {
      setLogs(prev => [
        ...prev,
        `[${timestamp}] ⚙️ Executing Agency-in-a-BOX agent generation...`,
        `[${timestamp}] 📝 Fetching templates and scoring metrics...`
      ]);
    }, 600);

    setTimeout(() => {
      // Find leads of this type to simulate sending
      const matchLeads = leads.filter(l => l.type === mockType && l.consent);
      const outputLogs: string[] = [];

      if (matchLeads.length > 0) {
        matchLeads.forEach(ml => {
          if (mockType === 'smme') {
            outputLogs.push(`[${timestamp}] 📲 [WhatsApp Outbound] Successfully sent welcome packet to ${ml.name} (${ml.whatsapp}). Score: ${ml.lead_score}%.`);
            outputLogs.push(`[${timestamp}] 💾 Logged audit entry in benefits_delivered for benefit_id=smme-b1`);
          } else if (mockType === 'supplier') {
            outputLogs.push(`[${timestamp}] 📧 [Email Outbound] Sent CEO strategic pitch variant to ${ml.name} (${ml.email}).`);
          } else if (mockType === 'captain') {
            outputLogs.push(`[${timestamp}] 📲 [WhatsApp Outbound] Step 1 Captain Nurture sent to ${ml.name}.`);
          } else if (mockType === 'investor') {
            outputLogs.push(`[${timestamp}] 📧 [Email Outbound] Sent Monthly Performance Update with PDF chart links to ${ml.name}.`);
          } else if (mockType === 'partner') {
            outputLogs.push(`[${timestamp}] 📧 [Email Outbound] Sent co-branded banking-partner integration calendar to ${ml.name}.`);
          }
        });
      } else {
        outputLogs.push(`[${timestamp}] ⚠️ No active leads of type ${mockType.toUpperCase()} with active POPIA consent. Skipping delivery.`);
      }

      setLogs(prev => [
        ...prev,
        ...outputLogs,
        `[${timestamp}] ✔️ Scenario ${scenarioName} completed successfully.`
      ]);

      if (triggerNotification) {
        triggerNotification(
          "Outreach Scenario Triggered",
          `Make.com workflow ${scenarioName} ran successfully under Sandbox limits.`,
          "success"
        );
      }
    }, 1200);
  };

  // Add new lead helper
  const handleAddLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName) return;

    // Calculate dynamic lead score based on target region index
    let score = Math.floor(Math.random() * 40) + 50; // default 50 - 90
    if (newLeadLocation.toLowerCase().includes('soweto')) score += 10;
    if (newLeadType === 'supplier') score += 5;
    score = Math.min(100, score);

    const newLead: MockStakeholderLead = {
      id: leads.length + 1,
      name: newLeadName,
      type: newLeadType,
      email: `${newLeadName.toLowerCase().replace(/[^a-z0-9]/g, '')}@example-domain.co.za`,
      whatsapp: newLeadPhone || `+2776${Math.floor(1000000 + Math.random() * 9000000)}`,
      location: newLeadLocation || 'Soweto, Ward 10',
      status: 'lead',
      lead_score: score,
      consent: true,
      notes: 'Manually enrolled via front-end lead-acquisition portal.'
    };

    setLeads(prev => [newLead, ...prev]);

    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [
      ...prev,
      `[${timestamp}] ➕ Stakeholder DB: INSERT into stakeholders table values (${newLead.name}, Type: ${newLead.type})`,
      `[${timestamp}] 🧠 [Lead Qualifier Agent] Automatically evaluated new lead context. Score calculated: ${score}/100.`
    ]);

    setNewLeadName('');
    setNewLeadPhone('');
    setNewLeadLocation('');

    if (triggerNotification) {
      triggerNotification("Stakeholder Registered ✔", `Successfully added "${newLead.name}" in local simulated repository.`, "success");
    }
  };

  // Simulate Opt-Out trigger
  const handleSimulateOptOut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!optOutQuery) {
      if (triggerNotification) triggerNotification("Empty Input", "Please provide a valid simulated WhatsApp message or mobile number.", "alert");
      return;
    }

    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [
      ...prev,
      `[${timestamp}] ⚠️ Inbound hook received on unsubscribe broker. Message body: "${optOutQuery}"`
    ]);

    // Try finding the matching lead by part of name or phone
    const matchLeads = leads.filter(l =>
      l.whatsapp.includes(optOutQuery) ||
      l.email.includes(optOutQuery) ||
      l.name.toLowerCase().includes(optOutQuery.toLowerCase())
    );

    if (matchLeads.length > 0) {
      // Opt out matching leads
      setLeads(prev => prev.map(l => {
        if (l.whatsapp.includes(optOutQuery) || l.email.includes(optOutQuery) || l.name.toLowerCase().includes(optOutQuery.toLowerCase())) {
          return { ...l, consent: false, status: 'opt_out' };
        }
        return l;
      }));

      setLogs(prev => [
        ...prev,
        ...matchLeads.map(ml => `[${timestamp}] ❌ [POPIA Compliance Block]: Marked ${ml.name} (${ml.whatsapp}) as opted out in this local workspace. opt_out_reason: "${optOutReason}"`),
        `[${timestamp}] 🗑️ [Simulated]: No real SMS/WhatsApp/email integration is connected yet, so no confirmation message was actually sent to ${matchLeads.length} matching ${matchLeads.length === 1 ? 'contact' : 'contacts'}.`
      ]);

      if (triggerNotification) {
        triggerNotification(
          "Opt-Out Recorded Locally",
          `Marked ${matchLeads.length} matching ${matchLeads.length === 1 ? 'contact' : 'contacts'} as opted out in this workspace. No confirmation message was sent (no messaging integration is connected).`,
          "success"
        );
      }
    } else {
      setLogs(prev => [
        ...prev,
        `[${timestamp}] 🛑 No stakeholder matched "${optOutQuery}" by name, phone, or email. No lead was opted out.`
      ]);
      if (triggerNotification) {
        triggerNotification("No Match Found", `No stakeholder matched "${optOutQuery}". Nothing was opted out.`, "alert");
      }
    }
    setOptOutQuery('');
  };

  const handleResetSeeds = () => {
    setLeads(INITIAL_LEADS);
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ↻ Mock database states re-seeded.`]);
  };

  const handleForceRunDaemon = () => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [
      ...prev,
      `[${timestamp}] 🔄 Manual trigger: Running stakeholder_outreach.py daemon...`,
      `[${timestamp}] ⚙️ Loading dynamic environment keys`,
      `[${timestamp}] 👍 Database check: Evaluated ${leads.length} entities. 0 pending queues found.`,
      `[${timestamp}] 🏁 Process exited with code 0.`
    ]);
    if (triggerNotification) {
      triggerNotification("Outreach Daemon Executed", "Scanned all stakeholder lead objects. Systems running smooth.", "info");
    }
  };

  return (
    <Card radius="3xl" className="shadow-xl space-y-6" id="stakeholder-outreach-root">

      {/* HEADER SECTION WITH VALUE METRICS */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950/20 p-5 rounded-2xl border border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-teal-400 font-mono tracking-widest font-black uppercase bg-teal-500/10 px-2.5 py-0.5 rounded-full border border-teal-500/20">
              COMMUNICATIONS HUB
            </span>
            <span className="text-[10px] text-indigo-400 font-mono tracking-widest font-black uppercase bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" /> Local Workspace
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
            Stakeholder Outreach Board
          </h2>
          <p className="text-secondary text-xs text-slate-400 max-w-2xl leading-relaxed">
            Organize leads for SMMEs, suppliers, Zone Captains, investors, and partners, generate onboarding manuals, and track outreach consent -- all in this local workspace. The <b>Agency-in-a-BOX</b>, <b>Make.com</b>, and cron-daemon panels below are an illustrative preview of the planned backend automation and do not send real messages yet.
          </p>
        </div>

        <div className="self-stretch md:self-auto bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 shrink-0 text-left md:text-right font-mono flex items-center justify-between md:flex-col gap-1">
          <div>
            <span className="text-slate-500 text-[9px] uppercase font-black block">CONSENT TRACKING</span>
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 justify-end">
              <CheckCircle className="w-4 h-4" /> {leads.filter(l => l.consent).length}/{leads.length} Opted In
            </span>
          </div>
          <p className="text-slate-500 text-[8px] mt-1 hidden md:block">Tracked locally per POPIA opt-out requests</p>
        </div>
      </div>

      {/* CORE STATS GRID */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl">
          <span className="text-[8px] uppercase tracking-wider font-mono text-slate-500">Total Leads Registered</span>
          <span className="text-xl font-extrabold text-slate-100 mt-0.5 block">{leads.length} Contacts</span>
          <span className="text-[9px] text-indigo-400 font-mono block mt-1">✓ Across 5 Segment Tiers</span>
        </div>

        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl">
          <span className="text-[8px] uppercase tracking-wider font-mono text-slate-500">Average Onboarding Score</span>
          <span className="text-xl font-extrabold text-teal-400 mt-0.5 block">
            {Math.round(leads.reduce((acc, curr) => acc + curr.lead_score, 0) / leads.length)}%
          </span>
          <span className="text-[9px] text-slate-500 font-sans block mt-1">High conversion threshold</span>
        </div>

        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl">
          <span className="text-[8px] uppercase tracking-wider font-mono text-slate-500">In Nurture Pipeline</span>
          <span className="text-xl font-extrabold text-purple-300 mt-0.5 block">
            {leads.filter(l => l.status === 'nurturing' || l.status === 'negotiation').length} Leads
          </span>
          <span className="text-[9px] text-purple-400 font-mono block mt-1">🕒 In Nurturing or Custom Terms stage</span>
        </div>

        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl">
          <span className="text-[8px] uppercase tracking-wider font-mono text-slate-500">POPIA Opt-Out Tracker</span>
          <span className="text-xl font-extrabold text-amber-300 mt-0.5 block">
            {leads.filter(l => !l.consent).length} Blocked
          </span>
          <span className="text-[9px] text-emerald-400 font-sans block mt-1">✓ Tracked in this workspace</span>
        </div>
      </div>

      {/* SECTION NAVIGATION SYSTEM */}
      <div className="border-b border-slate-800 flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setActiveTab('crm')}
          className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'crm' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <Users className="w-4 h-4 text-teal-400" />
          Live CRM Board
        </button>

        <button
          onClick={() => setActiveTab('manuals')}
          className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'manuals' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4 text-emerald-400" />
          Onboarding Playbooks & Manuals
        </button>

        <button
          onClick={() => setActiveTab('matrix')}
          className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'matrix' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          Outreach Matrix
        </button>

        <button
          onClick={() => setActiveTab('agents')}
          className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'agents' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <Cpu className="w-4 h-4" />
          Agency-in-a-BOX Agents
        </button>

        <button
          onClick={() => setActiveTab('scenarios')}
          className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'scenarios' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Make Scenarios Simulator
        </button>

        <button
          onClick={() => setActiveTab('schema')}
          className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'schema' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <Database className="w-4 h-4" />
          Supabase Tables & Schema
        </button>

        <button
          onClick={() => setActiveTab('terminal')}
          className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'terminal' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800'
          }`}
        >
          <Terminal className="w-4 h-4" />
          Cron Script Logs ({logs.length})
        </button>
      </div>

      {/* RENDER ACTIVE TABS */}
      {activeTab === 'crm' && (
        <CrmTab
          leads={leads}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedLeadType={selectedLeadType}
          setSelectedLeadType={setSelectedLeadType}
          onSendManual={handleSendManual}
          onChangeStatus={handleChangeStatus}
        />
      )}

      {activeTab === 'manuals' && (
        <ManualsTab
          businessInfo={businessInfo}
          leads={leads}
          selectedManualType={selectedManualType}
          setSelectedManualType={setSelectedManualType}
          onSendManual={handleSendManual}
          triggerNotification={triggerNotification}
        />
      )}

      {activeTab === 'matrix' && (
        <MatrixTab
          newLeadName={newLeadName}
          setNewLeadName={setNewLeadName}
          newLeadType={newLeadType}
          setNewLeadType={setNewLeadType}
          newLeadPhone={newLeadPhone}
          setNewLeadPhone={setNewLeadPhone}
          newLeadLocation={newLeadLocation}
          setNewLeadLocation={setNewLeadLocation}
          onAddLead={handleAddLead}
          optOutQuery={optOutQuery}
          setOptOutQuery={setOptOutQuery}
          optOutReason={optOutReason}
          setOptOutReason={setOptOutReason}
          onSimulateOptOut={handleSimulateOptOut}
        />
      )}

      {activeTab === 'agents' && (
        <AgentsTab activeAgentId={activeAgentId} setActiveAgentId={setActiveAgentId} />
      )}

      {activeTab === 'scenarios' && (
        <ScenariosTab activeScenarioId={activeScenarioId} onSimulateScenario={handleSimulateScenario} logs={logs} />
      )}

      {activeTab === 'schema' && (
        <SchemaTab
          leads={leads}
          selectedLeadType={selectedLeadType}
          setSelectedLeadType={setSelectedLeadType}
          onResetSeeds={handleResetSeeds}
        />
      )}

      {activeTab === 'terminal' && (
        <TerminalTab onForceRun={handleForceRunDaemon} />
      )}

    </Card>
  );
}
