import React, { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import {
  Users, 
  Send, 
  Database, 
  Settings, 
  Layers, 
  CheckCircle, 
  XCircle, 
  Play, 
  Terminal, 
  Cpu, 
  Calendar, 
  TrendingUp, 
  BarChart4, 
  FileText, 
  ArrowRight, 
  RefreshCw, 
  BookOpen, 
  Mail, 
  MessageSquare, 
  PhoneCall, 
  ShieldAlert, 
  CheckCircle2, 
  Code,
  Sparkles,
  Search,
  Check,
  Zap,
  HelpCircle,
  FileCheck,
  Building,
  Target,
  BadgeAlert,
  Download
} from 'lucide-react';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';

interface StakeholderOutreachProps {
  businessInfo?: any;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

// Data structures for Matrix & Strategy
interface StakeholderMatrixItem {
  type: string;
  label: string;
  who: string;
  goal: string;
  channel: string;
  frequency: string;
  valueProp: string;
}

const STAKEHOLDER_MATRIX: StakeholderMatrixItem[] = [
  {
    type: 'smme',
    label: 'SMMEs (End Users)',
    who: 'Spaza shops, township businesses, informal traders',
    goal: 'Convert to active buy-pool participants',
    channel: 'WhatsApp (priority), SMS, Voice Calls',
    frequency: '3-5 messages/week',
    valueProp: 'Save R 500+ this month with dynamic co-ops'
  },
  {
    type: 'supplier',
    label: 'Suppliers (Partners)',
    who: 'Komani FMCG, Delta Foods, Mzansi Foods Group, local manufacturers',
    goal: 'Sign as dynamic supply tier-1 partners',
    channel: 'B2B Email, LinkedIn, Executive Calls',
    frequency: '1-2 touches/month',
    valueProp: 'Access 10,000+ ready township SMMEs instantly'
  },
  {
    type: 'captain',
    label: 'Zone Captains (Growth)',
    who: 'Local ward entrepreneurs, community leaders, trade ambassadors',
    goal: 'Recruit, certify, train, and activate logistics pipelines',
    channel: 'WhatsApp Groups, Voice Notes, Telegram Broadcasts',
    frequency: 'Daily operational tasks, weekly strategy sync',
    valueProp: 'Become the recognized trade leader for your ward -- a paid commission structure is in design, not live yet'
  },
  {
    type: 'investor',
    label: 'Investors / Funders',
    who: 'VC funds, angel networks, development finance offices, commercial banks',
    goal: 'Secure equity/debt capital funding rounds',
    channel: 'Automated Email Digests, LinkedIn, Cloud Data Room',
    frequency: 'Monthly KPI digests, quarterly pitch sessions',
    valueProp: 'Own the township economy data distribution monopoly'
  },
  {
    type: 'partner',
    label: 'Strategic Partners',
    who: 'Banks (TymeBank), Mobile Networks (MTN), Government (SEDA)',
    goal: 'Implement programmatic APIs and customer cross-sells',
    channel: 'Enterprise Email, Regional Forums, Partner Events',
    frequency: 'Quarterly reviews',
    valueProp: 'Surpass your township SMME impact targets through us'
  }
];

// Lead Mock Data
interface MockStakeholderLead {
  id: number;
  name: string;
  type: 'smme' | 'supplier' | 'captain' | 'investor' | 'partner';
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

const PLAYBOOKS = {
  smme: {
    title: "v2.6 SMME Retail & Co-operative Onboarding Manual",
    subtitle: "Standard Operating Procedures for Ledger Governance & Capital Disbursement",
    target: "SMME Retailers, Registered Spaza Shops, Fresh Produce Co-operatives, Municipal Traders",
    color: "emerald",
    checklist: [
      "Upload bank statement PDF for automated secure verification",
      "Upload SARS Tax Pin & B-BBEE Affidavit to complete the visual Compliance Gauge",
      "Qualify for SEFA non-collateralized credit dispatch",
      "Access bulk group-purchasing buy pools",
      "Maintain active POPIA compliance consent logs"
    ],
    markdown: `Welcome to the official **SMME411 Enterprises Merchant Network**. This document outlines standard operating procedures for formalizing local retail operations and optimizing supply-chain capital allocation under unified South African regulatory frameworks.

## 🔒 1. Secure Bank Account Verification (Standard SOP)
To ensure anti-money laundering (AML) compliance and unlock high-limit wholesale procurement credit lines, merchants must verify their business banking credentials:
- **Procedure**: Navigate to the **Compliance Hub** and access the **Secure Bank Verification** tab. Upload an official, unaltered 3-month bank statement in PDF format.
- **Vetting Engine**: The SMME411 secure system parses structural watermarks, verifies South African bank digital signature hashes, and aligns records with registered CIPC files.
- **Trust Score Impact**: Successful document verification instantly yields a **+15 Trust Score boost** and activates direct merchant-wholesale billing lanes.

## 📊 2. Compliance Document Ledger & Completeness Gauge
To establish bulletproof institutional transparency, SMMEs are equipped with a live Compliance Document suite:
- **Interactive Thumbnails**: The system renders live mini-deck thumbnails of uploaded **SARS Tax Pins** and **B-BBEE Sworn Affidavits**. Users and auditors can click these interactive thumbnails to pull up an encrypted high-resolution digital modal instantly.
- **Completeness Gauge**: A dynamic progress bar tracks the upload status of required filings (SARS Tax Pin, B-BBEE Affidavit, CIPC Enterprise Disclosure, and Municipal Trading Permit). Each document contributes 25% toward the 100% completion milestone, dramatically fast-tracking business financing eligibility.

## 📦 3. Consolidated Group Purchasing & Logistics
- **Buy Pools**: Join regional ward-level procurement groups to consolidate FMCG purchases.
- **Middleman Avoidance**: Direct dispatch lanes bypass intermediary distributor markups, securing a 15% to 22% cost reduction on high-volume products (e.g., maize meal, flour, cooking oil).

## 📈 4. Trust Score Maintenance
- Maintain daily digital point-of-sale (POS) ledger entries to record sales velocity.
- Settle outstanding group-procurement invoices within agreed 7-day windows to prevent ledger penalties.`
  },
  supplier: {
    title: "v2.2 Wholesale Integration & Logistics SLA Protocol",
    subtitle: "Real-Time Stock Pooling, Automated Clearing, & Depot Delivery Standards",
    target: "Tier-1 Manufacturers, Bulk Wholesalers, Depot Managers",
    color: "blue",
    checklist: [
      "Acknowledge secure bank-verified merchant credentials",
      "Monitor merchant Compliance Gauges to prioritize tier-1 wholesale logistics",
      "Synchronize warehouse inventory databases",
      "Access real-time aggregated buy-pool order books",
      "Optimize local township logistics corridors"
    ],
    markdown: `This technical service level agreement (SLA) governs supply-side interactions and automated clearing procedures for registered wholesalers within the SMME411 network.

## 🛡️ 1. Risk Mitigation & Merchant Vetting
- **Pre-Audited Entities**: All participating merchants must establish transactional legitimacy through the **SMME411 Secure Bank Verification System**. Only merchants with verified PDF statement uploads and active CIPC statuses are permitted to participate in bulk credit pools.
- **Visual Compliance Verification**: Wholesalers can query the real-time **Completeness Gauge** to verify compliance on the ledger. Instantly review thumbnails of verified SARS and B-BBEE filings directly on the ledger interface prior to shipping bulk stock, drastically reducing non-payment and legal risks.
- **Automated Settlement**: Verified bank-linked wallets execute real-time automated clearing, eliminating outstanding collection overheads.

## 🚛 2. Depot Logistics & Fulfillment
- **Fulfillment Window**: Depot managers must dispatch orders to Ward Captain distribution hubs within 24 hours of clearing.
- **SLA Disputations**: Standard delivery and quality disputes are arbitrated via municipal SEDA/SEFA Ward representatives.`
  },
  captain: {
    title: "v3.7 Zone Captain Field Operations Playbook",
    subtitle: "Territorial SMME Growth, KYC Auditing, & Compliance Governance",
    target: "Ward Ambassadors, Field Agents, Municipal Officers",
    color: "purple",
    checklist: [
      "Onboard local merchants and assist with secure bank statement uploads",
      "Track and drive compliance completeness toward 100% via the visual progress bar",
      "Verify B-BBEE Level-1 credentials and tax clearance PINs using the live previewer",
      "Conduct municipal spatial bylaw and trading permit audits",
      "Track ward-level onboarding and compliance progress for recognition standing"
    ],
    markdown: `This operational guide equips Ward Ambassadors and Zone Captains with standardized field procedures to audit and formalize local trade corridors.

## 🌟 1. Primary Responsibilities & KYC Support
- **Bank Onboarding Support**: Assisting merchants with executing the **Secure Bank Verification** flow is a high-priority task. Captains must ensure that merchants upload authentic, high-quality PDF statements to secure their bank account verification status.
- **Driving Compliance Completeness**: Zone Captains should inspect the merchant's **Compliance Completeness Gauge** and actively help them source outstanding documents. Guide them in uploading missing SARS Tax Pin and B-BBEE Affidavit documents.
- **Live Miniature Previews**: Audit submitted certificates on-the-go by clicking the interactive SARS or B-BBEE document thumbnails in the digital ledger. This displays the full-sized secure document mockup for swift visual confirmation.

## 💰 2. Compensation Status
- A transaction-based Zone Captain commission structure is still in design and **is not live yet** -- captains are not currently paid a commission on merchant FMCG volumes. Early captains are recruited today on a ward-leadership and recognition basis; a paid rollout will be communicated directly to active captains before it goes live, with no retroactive promises implied by onboarding today.`
  },
  investor: {
    title: "v3.0 Micro-Ledger Underwriting & Credit Risk SOP",
    subtitle: "AI-Driven Trust Scoring, Transactional Attestations, & Capital Allocation",
    target: "Lenders, DFI Analysts, Credit Underwriters, Fintech Syndicates",
    color: "amber",
    checklist: [
      "Verify 'Secure Bank-Verified Account' audit trails",
      "Check the interactive SARS/B-BBEE compliance preview thumbnails",
      "Require minimum 75% score on the dynamic Certification Completeness Gauge",
      "Evaluate trailing 30-day merchant POS ledger data",
      "Disburse programmatic reorder financing",
      "Monitor default limits and regional trade density"
    ],
    markdown: `This document outlines the credit underwriting parameters and underwriting standards for institutional lenders utilizing the SMME411 Trust DNA Ledger.

## 🔍 1. Key Underwriting Benchmarks
- **Bank Statement Validation**: Underwriters must verify that the borrowing entity possesses the **Secure Bank-Verified Account** badge, confirming that 3 months of bank-statement transactional velocity has been verified via the PDF parsing pipeline.
- **Compliance Gauge & Visual Auditing**: Lenders can leverage the **Certification Completeness Gauge** as an instantaneous compliance score. Ensure the enterprise has uploaded at least 75% of required documents (with SARS and B-BBEE thumbnails readily inspectable on the cryptographic deck) before deploying risk-capital. This mitigates operational and licensing-based default vectors.

## 🔒 2. Programmatic Risk Management
- All credit disbursements are programmatically locked to registered Tier-1 wholesale orders, ensuring that funds are utilized strictly for verified stock procurement.`
  },
  partner: {
    title: "v2.0 Public-Private OpenAPI & Integration Manual",
    subtitle: "Corporate API Integrations & Cross-Sells Guide",
    target: "Sponsor Banks, Telco Providers, Public Agencies, Tax Officers",
    color: "pink",
    checklist: [
      "Integrate mobile money and digital wallet interfaces",
      "Establish automated SARS tax submission gateways",
      "Query real-time compliance percentages and document hashes from the ledger",
      "Acknowledge secure POPIA-compliant data locks",
      "Coordinate municipal grant disbursements"
    ],
    markdown: `This API specification and partnership framework governs secure data exchange protocols and co-branding operations.

## 🔌 1. API Integration Quickstart
- **Secure Document Processing**: Document parsing pipelines for bank statement audits are isolated in secure, sandboxed server environments under strict POPIA information governance guidelines.
- **Compliance Registry API**: Integrators can query real-time validation hashes and dynamic completeness scores. The interactive previewer's underlying ledger records support digital signatures matching the cryptographic SHA-256 signatures displayed on the SARS and B-BBEE visual thumbnails.
- **Webhook Subscriptions**: Subscribe to instant merchant-creation events and verified banking status updates.

## 🏛️ 2. Compliance and Data Governance
- All partner integrations must respect the unified **SMME411 Enterprises Consent Matrix** to ensure complete compliance with the Protection of Personal Information Act (POPIA).`
  }
};

export default function StakeholderOutreach({ businessInfo, triggerNotification }: StakeholderOutreachProps) {
  const [activeTab, setActiveTab] = useState<'crm' | 'manuals' | 'matrix' | 'agents' | 'scenarios' | 'schema' | 'terminal'>('crm');
  const [selectedLeadType, setSelectedLeadType] = useState<'all' | 'smme' | 'supplier' | 'captain' | 'investor' | 'partner'>('all');
  
  // Leads list state for live schema table interactions
  const [leads, setLeads] = useState<MockStakeholderLead[]>(INITIAL_LEADS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedManualType, setSelectedManualType] = useState<'smme' | 'supplier' | 'captain' | 'investor' | 'partner'>('smme');
  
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
  const [newLeadType, setNewLeadType] = useState<'smme' | 'supplier' | 'captain' | 'investor' | 'partner'>('smme');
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

  const handleDownloadPlaybookPdf = (bookKey: keyof typeof PLAYBOOKS) => {
    const book = PLAYBOOKS[bookKey];
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const marginX = 18;
    const pageWidth = 210;
    const textWidth = pageWidth - marginX * 2;
    let y = 22;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(book.title, marginX, y);
    y += 8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(90, 90, 90);
    const subtitleLines = doc.splitTextToSize(book.subtitle, textWidth);
    doc.text(subtitleLines, marginX, y);
    y += subtitleLines.length * 5 + 2;

    doc.setFontSize(9);
    doc.text(`Target audience: ${book.target}`, marginX, y);
    y += 8;

    doc.setDrawColor(200, 200, 200);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 8;

    doc.setTextColor(20, 20, 20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Checklist', marginX, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    book.checklist.forEach((item) => {
      const lines = doc.splitTextToSize(`• ${item}`, textWidth);
      if (y > 275) { doc.addPage(); y = 20; }
      doc.text(lines, marginX, y);
      y += lines.length * 5 + 1.5;
    });

    y += 4;
    if (y > 270) { doc.addPage(); y = 20; }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Full Manual', marginX, y);
    y += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    // Strip markdown syntax (headers, bold markers) for plain-text PDF rendering.
    const plainText = book.markdown
      .replace(/^#{1,6}\s*/gm, '')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/`(.+?)`/g, '$1');

    plainText.split('\n\n').forEach((paragraph) => {
      const lines = doc.splitTextToSize(paragraph.trim(), textWidth);
      if (y + lines.length * 5 > 285) { doc.addPage(); y = 20; }
      doc.text(lines, marginX, y);
      y += lines.length * 5 + 4;
    });

    doc.save(`smme411-${bookKey}-onboarding-manual.pdf`);

    if (triggerNotification) {
      triggerNotification('Playbook Downloaded 📥', `${book.title} saved as a PDF.`, 'success');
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
        <div className="space-y-6">
          {/* SEARCH & FILTER CONTROLS */}
          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-4 text-left font-sans">
            <div className="relative w-full md:w-96">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <Search className="h-4 w-4 text-slate-500" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by contact name, territory, location..."
                className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-slate-700 font-mono"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 items-center w-full md:w-auto">
              <span className="text-[9px] font-mono text-slate-500 uppercase font-black mr-2">Filter Stakeholder Type:</span>
              {(['all', 'smme', 'supplier', 'captain', 'investor', 'partner'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setSelectedLeadType(t)}
                  className={`px-3 py-1.5 rounded-lg border uppercase text-[8px] font-mono font-black tracking-wider transition-all cursor-pointer ${
                    selectedLeadType === t
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm shadow-indigo-500/20'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-100'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* PIPELINE COLUMNS BOARD */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {([
              { key: 'lead', title: '1. Prospective Leads', color: 'slate', desc: 'New outreach list' },
              { key: 'nurturing', title: '2. Nurturer Drips', color: 'indigo', desc: 'WhatsApp / mail sequence' },
              { key: 'negotiation', title: '3. Custom Terms', color: 'purple', desc: 'SLA validation stage' },
              { key: 'active', title: '4. Onboarded Active', color: 'emerald', desc: 'Auto-sent manuals active' },
              { key: 'opt_out', title: '5. POPIA Unsubscribed', color: 'orange', desc: 'Opted-Out / Do not call' }
            ] as const).map((stage) => {
              const stageLeads = leads.filter(l => 
                l.status === stage.key &&
                (selectedLeadType === 'all' || l.type === selectedLeadType) &&
                (l.name.toLowerCase().includes(searchQuery.toLowerCase()) || l.location.toLowerCase().includes(searchQuery.toLowerCase()))
              );

              return (
                <div key={stage.key} className="bg-slate-950/40 p-3 rounded-2xl border border-slate-800 flex flex-col min-h-[500px] text-left">
                  <div className="pb-2 border-b border-slate-900 mb-3 flex items-center justify-between">
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-100 truncate max-w-[130px]" title={stage.title}>{stage.title}</h4>
                      <p className="text-[8px] text-slate-500 font-sans tracking-tight">{stage.desc}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[8.5px] font-mono font-black ${
                      stage.key === 'active' ? 'bg-emerald-500/10 text-emerald-400' :
                      stage.key === 'opt_out' ? 'bg-orange-500/10 text-orange-400' :
                      'bg-slate-800 text-slate-400'
                    }`}>
                      {stageLeads.length}
                    </span>
                  </div>

                  <div className="space-y-3.5 overflow-y-auto flex-1 pr-1 max-h-[600px] scrollbar-none">
                    {stageLeads.length === 0 ? (
                      <div className="border border-dashed border-slate-900 rounded-xl p-8 text-center flex flex-col items-center justify-center h-48">
                        <Users className="w-5 h-5 text-slate-800 mb-2" />
                        <span className="text-[9px] text-slate-600 font-mono uppercase font-black">LANE EMPTY</span>
                      </div>
                    ) : (
                      stageLeads.map((lead) => (
                        <div 
                          key={lead.id}
                          className={`p-3 bg-slate-950 border rounded-xl space-y-3 relative group transition-all ${
                            lead.status === 'active' 
                              ? 'border-emerald-500/20 hover:border-emerald-500/40 shadow-sm shadow-emerald-950/10' 
                              : 'border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          {/* CARD HEADER */}
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-1.5">
                              <span className="text-xxs font-extrabold text-slate-100 leading-snug truncate max-w-[110px]" title={lead.name}>
                                {lead.name}
                              </span>
                              <span className={`px-1.5 py-0.2 rounded text-[7px] font-mono tracking-wider font-extrabold uppercase shrink-0 ${
                                lead.type === 'smme' ? 'bg-teal-500/15 text-teal-400 border border-teal-500/10' :
                                lead.type === 'supplier' ? 'bg-blue-500/15 text-blue-400 border border-blue-500/10' :
                                lead.type === 'captain' ? 'bg-purple-500/15 text-purple-400 border border-purple-500/10' :
                                lead.type === 'investor' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/10' :
                                'bg-pink-500/15 text-pink-400 border border-pink-500/10'
                              }`}>
                                {lead.type}
                              </span>
                            </div>
                            <span className="text-[8px] text-slate-500 font-mono block truncate">{lead.location}</span>
                          </div>

                          {/* CONTACT META */}
                          <div className="text-[9px] text-slate-400 font-mono space-y-0.5">
                            <p className="truncate block" title={lead.whatsapp}>📱 {lead.whatsapp}</p>
                            <p className="truncate block text-slate-500" title={lead.email}>✉️ {lead.email}</p>
                          </div>

                          {/* DYNAMIC METRICS GAUGE */}
                          <div className="flex items-center justify-between text-[8px] font-mono pt-1 text-slate-500">
                            <span>LLM Lead Score:</span>
                            <span className={`font-black ${
                              lead.lead_score >= 80 ? 'text-emerald-400' :
                              lead.lead_score >= 60 ? 'text-amber-400' :
                              'text-rose-400'
                            }`}>{lead.lead_score}%</span>
                          </div>
                          <div className="w-full bg-slate-900 rounded-full h-1 overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${
                                lead.lead_score >= 80 ? 'bg-emerald-500' :
                                lead.lead_score >= 60 ? 'bg-amber-500' :
                                'bg-rose-500'
                              }`}
                              style={{ width: `${lead.lead_score}%` }}
                            />
                          </div>

                          {/* NOTES BLURB */}
                          <p className="text-[9px] text-slate-500 italic leading-normal border-t border-slate-900/50 pt-2 font-serif text-slate-400">
                            "{lead.notes}"
                          </p>

                          {/* AUTO SENT HANDBOOK SUCCESS BADGE */}
                          {lead.status === 'active' && lead.manualSent && (
                            <div className="bg-emerald-500/10 border border-emerald-500/15 rounded-lg p-2 space-y-1">
                              <span className="text-[7.5px] text-emerald-400 text-emerald-400 font-mono font-black uppercase flex items-center gap-1">
                                <Check className="w-3 h-3 text-emerald-400 font-extrabold" /> Playbook Auto-Sent
                              </span>
                              <div className="text-[8px] text-slate-400 text-slate-300 leading-tight space-y-0.5">
                                <p className="truncate font-sans font-semibold">📄 {lead.manualSent.version}</p>
                                <p className="font-mono text-slate-500 text-[7px]">🕒 {lead.manualSent.sentAt} • {lead.manualSent.channel}</p>
                              </div>
                            </div>
                          )}

                          {lead.status === 'active' && !lead.manualSent && (
                            <button
                              type="button"
                              onClick={() => {
                                const channelChoice = lead.type === 'supplier' || lead.type === 'partner' || lead.type === 'investor' ? 'Email' : 'WhatsApp';
                                handleSendManual(lead.id, channelChoice);
                              }}
                              className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[8px] font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Send className="w-2.5 h-2.5" /> Forcibly Dispatch Manual
                            </button>
                          )}

                          {/* MANUAL TRIGGER ACTION IF NOT ONBOARDED */}
                          {lead.status !== 'active' && (
                            <button
                              type="button"
                              onClick={() => handleChangeStatus(lead.id, 'active')}
                              className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[8px] font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-2.5 h-2.5 text-emerald-300" /> Complete Onboarding
                            </button>
                          )}

                          {/* CRM DROPDOWN STAGE CHANGER */}
                          <div className="space-y-1 pt-1 border-t border-slate-900/50">
                            <label className="text-[7.5px] font-mono uppercase font-black text-slate-500 block">Move CRM Pipeline Phase:</label>
                            <select
                              value={lead.status}
                              onChange={(e) => handleChangeStatus(lead.id, e.target.value as any)}
                              className="w-full bg-slate-900 border border-slate-800 text-[9px] text-slate-300 font-mono tracking-tight rounded px-2 py-1 outline-none focus:border-slate-700 cursor-pointer text-slate-300"
                            >
                              <option value="lead">1. Prospective Lead</option>
                              <option value="nurturing">2. Nurturing Drips</option>
                              <option value="negotiation">3. Custom Terms</option>
                              <option value="active">4. Active Onboarded (Sends Manual)</option>
                              <option value="opt_out">5. POPIA Blocked / Opt-Out</option>
                            </select>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'manuals' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* PLAYBOOK MENU STRIP */}
          <div className="lg:col-span-4 space-y-3 text-left">
            <span className="text-[9px] uppercase font-black text-slate-500 font-mono tracking-widest block">Available Onboarding Documents</span>
            
            {(Object.keys(PLAYBOOKS) as Array<keyof typeof PLAYBOOKS>).map((k) => {
              const book = PLAYBOOKS[k];
              return (
                <button
                  key={k}
                  onClick={() => setSelectedManualType(k)}
                  className={`w-full text-left p-4 rounded-xl border flex items-center gap-3.5 transition-all cursor-pointer ${
                    selectedManualType === k
                      ? 'bg-slate-950 border-indigo-500/50 shadow-md shadow-indigo-950/20'
                      : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950 hover:border-slate-800'
                  }`}
                >
                  <div className={`p-2.5 rounded-lg border uppercase font-mono font-black ${
                    k === 'smme' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                    k === 'supplier' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                    k === 'captain' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                    k === 'investor' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                    'bg-pink-500/10 text-pink-400 border-pink-500/20'
                  }`}>
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-slate-100 text-xs font-black block leading-none">{book.title}</span>
                    <span className="text-slate-400 text-[9.5px] block mt-1 leading-tight">{book.subtitle}</span>
                    <span className="text-[8px] text-slate-500 block font-mono mt-0.5">{book.target}</span>
                  </div>
                </button>
              );
            })}

            {/* LIVE DISPATCH LOGS SUB-PANEL */}
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3 mt-4">
              <span className="text-[8px] uppercase tracking-wider font-mono text-slate-500 block">Deliveries Outbox Audit Trails</span>
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {leads
                  .filter(l => l.manualSent)
                  .map((lead) => (
                    <div key={lead.id} className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg space-y-1.5 text-xxs">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-slate-100 truncate max-w-[120px]">{lead.name}</span>
                        <span className="text-emerald-400 text-emerald-400 font-mono text-[8px] font-black uppercase bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.2 rounded">Auto-Sent</span>
                      </div>
                      <p className="text-slate-400 leading-tight">📄 {lead.manualSent?.version}</p>
                      <p className="text-[7.5px] text-slate-500 font-mono">🕒 {lead.manualSent?.sentAt} via {lead.manualSent?.channel}</p>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* DYNAMIC EDITORIAL READING FRAME */}
          <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-6 text-left relative max-w-4xl font-sans">
            {/* STAGE HEADER METRICS */}
            <div className="border-b border-white/5 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <span className={`px-2 py-0.5 rounded text-[8.5px] font-mono tracking-widest font-black uppercase ${
                  selectedManualType === 'smme' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                  selectedManualType === 'supplier' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                  selectedManualType === 'captain' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' :
                  selectedManualType === 'investor' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                  'bg-pink-500/10 text-pink-400 border border-pink-500/20'
                }`}>
                  {selectedManualType} Manual Type
                </span>
                <h3 className="font-extrabold text-base text-slate-100 mt-2 leading-none">{PLAYBOOKS[selectedManualType].title}</h3>
                <p className="text-slate-400 text-xxs mt-1 font-sans font-semibold">{PLAYBOOKS[selectedManualType].subtitle}</p>
              </div>

              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadPlaybookPdf(selectedManualType)}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xxs font-mono font-black uppercase rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> PDF Playbook
                </button>
              </div>
            </div>

            {/* AUTOMATED WORKFLOW FLOWINFO CARD */}
            <Card radius="xl" padding="sm" className="space-y-2 text-xxs text-slate-300">
              <span className="text-teal-400 font-mono font-black tracking-wider uppercase block">// INTEGRATED OUTREACH AUTOMATION PLATFORM</span>
              <p className="leading-relaxed">
                This manual delivers immediately during registration or when a contact's CRM Pipeline stage transitions to <strong className="text-slate-100 uppercase">Onboarded Active</strong>. The auto-compiler maps local characteristics (e.g. Owner name: <code className="text-amber-300 font-mono font-bold">"{businessInfo?.owner || 'SMME Officer'}"</code> and brand <code className="text-amber-300 font-mono font-bold">"{businessInfo?.name || 'SMME Trader'}"</code>) directly inside the generated document variables logs.
              </p>
            </Card>

            {/* MANUAL HIGHLIGHTING STATS AND DOCK */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
              {/* PRIMARY CONTENT BLOCK */}
              <div className="space-y-4 border-r border-slate-900 pr-5">
                <span className="text-[10px] font-mono font-black text-slate-500 uppercase tracking-widest block font-bold">Core Directives Playground</span>
                
                <div className="prose prose-invert prose-xxs text-slate-300 select-text leading-relaxed font-sans space-y-4">
                  {PLAYBOOKS[selectedManualType].markdown.split('\n\n').map((paragraph, i) => {
                    if (paragraph.startsWith('##')) {
                      return (
                        <h4 key={i} className="text-xs font-bold text-white border-b border-slate-900 pb-1.5 pt-2 uppercase font-mono text-[#9da5b4]">
                          {paragraph.replace('##', '').trim()}
                        </h4>
                      );
                    }
                    if (paragraph.startsWith('-') || paragraph.startsWith('*')) {
                      return (
                        <ul key={i} className="list-disc pl-5 mt-1 space-y-1.5">
                          {paragraph.split('\n').map((li, j) => (
                            <li key={j} className="text-xxs text-slate-300">
                              {li.replace(/^[\s-*]+/, '').trim()}
                            </li>
                          ))}
                        </ul>
                      );
                    }
                    return (
                      <p key={i} className="text-xxs leading-relaxed pr-2">
                        {paragraph}
                      </p>
                    );
                  })}
                </div>
              </div>

              {/* SLA ASSIGNMENT CHECKLIST */}
              <div className="space-y-4 font-sans">
                <span className="text-[10px] font-mono font-black text-slate-500 uppercase tracking-widest block font-bold">SLA / Operational Checklist</span>
                
                <div className="space-y-2.5">
                  {PLAYBOOKS[selectedManualType].checklist.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 bg-slate-900/60 rounded-xl border border-slate-800">
                      <div className="h-5 w-5 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center border border-emerald-500/20 shrink-0">
                        <Check className="w-3.5 h-3.5 text-emerald-400 font-bold" />
                      </div>
                      <span className="text-xxs font-medium text-slate-200">{item}</span>
                    </div>
                  ))}
                </div>

                {/* TEST RE-SEND PANEL */}
                <div className="bg-slate-900/40 border border-slate-800/80 p-4 rounded-xl space-y-3">
                  <span className="text-[10px] font-mono uppercase font-black text-slate-400 block">Simulate On-demand Playbook Send</span>
                  <p className="text-[10px] text-slate-500">Pick any contact to immediately auto-deliver this manual version.</p>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      id="sim-dispatch-target-select"
                      className="bg-slate-950 border border-slate-800 text-[10px] text-slate-300 font-mono rounded p-1.5 outline-none cursor-pointer text-slate-300"
                    >
                      {leads
                        .filter(l => l.type === selectedManualType)
                        .map(l => (
                          <option key={l.id} value={l.id} className="text-slate-200">{l.name}</option>
                        ))
                      }
                      {leads.filter(l => l.type === selectedManualType).length === 0 && (
                        <option value="">No {selectedManualType} contacts</option>
                      )}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        const selectEl = document.getElementById('sim-dispatch-target-select') as HTMLSelectElement | null;
                        if (selectEl && selectEl.value) {
                          const targetId = Number(selectEl.value);
                          const chosen = leads.find(l => l.id === targetId);
                          if (chosen) {
                            const chan = chosen.type === 'supplier' || chosen.type === 'partner' || chosen.type === 'investor' ? 'Email' : 'WhatsApp';
                            handleSendManual(targetId, chan);
                          }
                        } else {
                          // fallback
                          const match = leads.find(l => l.type === selectedManualType);
                          if (match) {
                            const chan = match.type === 'supplier' || match.type === 'partner' || match.type === 'investor' ? 'Email' : 'WhatsApp';
                            handleSendManual(match.id, chan);
                          } else {
                            if (triggerNotification) triggerNotification("Manual Dispatch Warning", "Please register a contact of this type first.", "alert");
                          }
                        }
                      }}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[9px] uppercase font-bold px-2 py-1.5 rounded transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3 h-3 text-white fill-current" /> Auto-Deliver
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'matrix' && (
        <div className="space-y-6">
          <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-4">
            <h3 className="font-extrabold text-sm text-slate-100 flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-400" /> Stakeholder Value Matrix
            </h3>
            <p className="text-xxs text-slate-400 max-w-3xl leading-relaxed">
              We leverage existing data to give away high-value free strategic insights, then convert leads into paying customers inside our operational software loops (expected 30-40% upgrade rate).
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xxs border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 font-mono uppercase font-black">
                    <th className="py-2.5">Stakeholder</th>
                    <th className="py-2.5">Target Audience</th>
                    <th className="py-2.5">Channel Strategy</th>
                    <th className="py-2.5">Frequency</th>
                    <th className="py-2.5">Goal & Value Formula</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900">
                  {STAKEHOLDER_MATRIX.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/40 text-slate-300">
                      <td className="py-4 pr-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-mono tracking-wide font-black uppercase ${
                          item.type === 'smme' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          item.type === 'supplier' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                          item.type === 'captain' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' :
                          item.type === 'investor' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                          'bg-pink-500/10 text-pink-400 border border-pink-500/20'
                        }`}>
                          {item.label}
                        </span>
                      </td>
                      <td className="py-4 text-xs font-medium text-slate-100 max-w-[200px] whitespace-normal">
                        {item.who}
                      </td>
                      <td className="py-4 text-slate-400 font-mono text-[10px]">
                        {item.channel}
                      </td>
                      <td className="py-4 text-slate-400 text-xs">
                        {item.frequency}
                      </td>
                      <td className="py-4 text-slate-400 text-xxs leading-relaxed max-w-[250px] whitespace-normal">
                        <strong className="text-slate-200 block text-[10px]">{item.goal}</strong>
                        💡 Value prop: {item.valueProp}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* TWO PANEL SECTIONS: MOCK LEAD REGISTRATION & POPIA CONSENT BOARD */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* REGISTER LEADS PORTAL */}
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
              <h3 className="font-extrabold text-sm text-slate-100 flex items-center gap-1.5">
                <Target className="w-4.5 h-4.5 text-teal-400" /> Simulate High-Frequency Lead Registration
              </h3>
              <p className="text-xxs text-slate-400">
                Type details to trigger registration. Newly added entities are captured in the mock database of stakeholders and immediately scored by the qualification agent.
              </p>

              <form onSubmit={handleAddLead} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-mono uppercase font-black text-slate-400 block mb-1">Entity / Contact Name</label>
                    <input 
                      type="text"
                      required
                      value={newLeadName}
                      onChange={(e) => setNewLeadName(e.target.value)}
                      placeholder="e.g. Sipho's Poultry Yard"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-mono uppercase font-black text-slate-400 block mb-1">Stakeholder Type</label>
                    <select
                      value={newLeadType}
                      onChange={(e) => setNewLeadType(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-slate-700"
                    >
                      <option value="smme">SMME Trader (End User)</option>
                      <option value="supplier">Supplier Partner</option>
                      <option value="captain">Zone Captain (Onboarder)</option>
                      <option value="investor">Lender & Investor</option>
                      <option value="partner">Strategic corporate Partner</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-mono uppercase font-black text-slate-400 block mb-1">WhatsApp Cell (+27...)</label>
                    <input 
                      type="text"
                      value={newLeadPhone}
                      onChange={(e) => setNewLeadPhone(e.target.value)}
                      placeholder="e.g. +27794021182"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-mono uppercase font-black text-slate-400 block mb-1">Territory / Location HQ</label>
                    <input 
                      type="text"
                      value={newLeadLocation}
                      onChange={(e) => setNewLeadLocation(e.target.value)}
                      placeholder="e.g. Soweto East Ward"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-slate-700"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Register & Run AI Qualifier Agent
                </button>
              </form>
            </div>

            {/* POPIA PRIVACY & CONSENT HANDLER */}
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
              <h3 className="font-extrabold text-sm text-slate-100 flex items-center gap-1.5">
                <ShieldAlert className="w-4.5 h-4.5 text-orange-400" /> POPIA Legal Consent & Opt-Out Sandbox
              </h3>
              <p className="text-xxs text-slate-400 leading-relaxed">
                South African law (POPIA Act) demands immediate termination of communication on request. Inbound messages with keywords like <b>"STOP"</b>, <b>"UNSUBSCRIBE"</b>, or <b>"NO MORE"</b> will trigger an automated database purge, removing matching targets from upcoming campaigns.
              </p>

              <form onSubmit={handleSimulateOptOut} className="space-y-3">
                <div>
                  <label className="text-[9px] font-mono uppercase font-black text-slate-400 block mb-1">Simulated Inbound Unsubscribe Query (e.g. "STOP info", phone or contact name)</label>
                  <input 
                    type="text"
                    required
                    value={optOutQuery}
                    onChange={(e) => setOptOutQuery(e.target.value)}
                    placeholder="Enter phone, email or name containingSTOP"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-slate-700"
                  />
                  <span className="text-[7px] text-slate-500 block font-mono mt-1">
                    TEST PRESETS: Type <code className="text-amber-400">Lerato</code>, <code className="text-amber-400">Dumisani</code>, or <code className="text-amber-400">+2782</code> to find matches.
                  </span>
                </div>

                <div>
                  <label className="text-[9px] font-mono uppercase font-black text-slate-400 block mb-1">Unsubscribe Reason Code</label>
                  <select
                    value={optOutReason}
                    onChange={(e) => setOptOutReason(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-slate-700"
                  >
                    <option value="Campaign Frequency">Campaign Frequency too high</option>
                    <option value="No longer trading">Business Closed / No longer trading</option>
                    <option value="Prefers Manual Calls">Prefers WhatsApp manual calls only</option>
                    <option value="Prefers SEDA">Linked with government supplier direct</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white font-mono text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <XCircle className="w-3.5 h-3.5" /> Fire Inbound Opt-Out Webhook
                </button>
              </form>
            </div>

          </div>
        </div>
      )}

      {/* AGENTS CONFIGURATION VIEW */}
      {activeTab === 'agents' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LEFT SIDEBAR: AGENT SELECTION (4 COLS) */}
          <div className="lg:col-span-4 space-y-2.5">
            <span className="text-[9px] uppercase font-black text-slate-500 font-mono tracking-widest block">SMME411 Specific Core Agents</span>
            
            <button
              onClick={() => setActiveAgentId('smme_qualifier')}
              className={`w-full text-left p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                activeAgentId === 'smme_qualifier' 
                  ? 'bg-slate-950 border-indigo-500/50 shadow-md shadow-indigo-950/20' 
                  : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950 hover:border-slate-800'
              }`}
            >
              <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg border border-emerald-500/20">
                <Sparkles className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <span className="text-slate-100 text-xs font-extrabold block">Agent 1: SMME Qualifier</span>
                <span className="text-slate-500 text-[9px] block font-mono">smme_qualifier.md</span>
              </div>
            </button>

            <button
              onClick={() => setActiveAgentId('supplier_pitcher')}
              className={`w-full text-left p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                activeAgentId === 'supplier_pitcher' 
                  ? 'bg-slate-950 border-indigo-500/50 shadow-md shadow-indigo-950/20' 
                  : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950 hover:border-slate-800'
              }`}
            >
              <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg border border-blue-500/20">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <span className="text-slate-100 text-xs font-extrabold block">Agent 2: Supplier Pitcher</span>
                <span className="text-slate-500 text-[9px] block font-mono">supplier_pitcher.md</span>
              </div>
            </button>

            <button
              onClick={() => setActiveAgentId('captain_nurture')}
              className={`w-full text-left p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                activeAgentId === 'captain_nurture' 
                  ? 'bg-slate-950 border-indigo-500/50 shadow-md shadow-indigo-950/20' 
                  : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950 hover:border-slate-800'
              }`}
            >
              <div className="p-2 bg-purple-500/10 text-purple-400 rounded-lg border border-purple-500/20">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <span className="text-slate-100 text-xs font-extrabold block">Agent 3: Captain Nurturer</span>
                <span className="text-slate-500 text-[9px] block font-mono">captain_nurture.md</span>
              </div>
            </button>

            <button
              onClick={() => setActiveAgentId('investor_update')}
              className={`w-full text-left p-3.5 rounded-xl border flex items-center gap-3 transition-all cursor-pointer ${
                activeAgentId === 'investor_update' 
                  ? 'bg-slate-950 border-indigo-500/50 shadow-md shadow-indigo-950/20' 
                  : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950 hover:border-slate-800'
              }`}
            >
              <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg border border-amber-500/20">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <span className="text-slate-100 text-xs font-extrabold block">Agent 4: Investor Updates</span>
                <span className="text-slate-500 text-[9px] block font-mono">investor_update.md</span>
              </div>
            </button>
          </div>

          {/* RIGHT PANELS: AGENT SPEC DETAILS (8 COLS) */}
          <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
            {activeAgentId === 'smme_qualifier' && (
              <div className="space-y-4 text-left">
                <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
                  <div>
                    <h4 className="font-extrabold text-white text-sm">SMME Lead Qualifier Agent</h4>
                    <p className="text-[10px] text-slate-500 font-mono">path: agents/stakeholder_outreach/smme_qualifier.md</p>
                  </div>
                  <StatusBadge tone="success" size="xs" label="Score Processor" />
                </div>

                <div className="space-y-3.5 text-xs text-slate-300 leading-relaxed font-sans">
                  <div>
                    <h5 className="font-bold text-slate-400 text-xxs uppercase tracking-wider font-mono">Role Description:</h5>
                    <p className="mt-1">You are a leading-edge lead qualification analyst for SMME411. Your primary directive is to analyze informal business leads and formulate operational health scores that trigger high-value welcome packs.</p>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1 font-mono text-xxs">
                    <span className="text-teal-400 font-bold block">// Expected Input JSON Schema:</span>
                    <pre className="text-purple-300 text-left">{JSON.stringify({
                      business_name: "Thabo's Spaza",
                      location: "Soweto, Ward 12",
                      industry: "spaza | hair_salon | retail",
                      est_monthly_spend: "R 12,500",
                      source: "referred | direct"
                    }, null, 2)}</pre>
                  </div>

                  <div>
                    <h5 className="font-bold text-slate-400 text-xxs uppercase tracking-wider font-mono mb-1">Scoring Criteria Blueprint:</h5>
                    <ul className="list-disc list-inside space-y-1.5 pl-2 text-slate-300">
                      <li>Location is in active township cluster: <span className="text-emerald-400 font-extrabold">+30 Points</span></li>
                      <li>Industry aligns with high-volume co-op inventory items: <span className="text-emerald-400 font-extrabold">+25 Points</span></li>
                      <li>Estimated purchase spend &gt; R 10,000 / month: <span className="text-emerald-400 font-extrabold">+20 Points</span></li>
                      <li>Referred by certified existing spaza owner: <span className="text-emerald-400 font-extrabold">+25 Points</span></li>
                      <li>Has active WhatsApp Business account: <span className="text-emerald-400 font-extrabold">+10 Points</span></li>
                    </ul>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1 font-mono text-xxs text-amber-300">
                    <span className="font-bold block text-slate-400 uppercase tracking-widest text-[8px]">// OUTPUT SCHEMA INSTANCE:</span>
                    <pre className="text-left">{JSON.stringify({
                      lead_score: 85,
                      recommended_channel: "whatsapp",
                      priority: "high",
                      estimated_savings: "R 1,200",
                      objection_predictions: ["trust", "complexity"],
                      custom_message_variant: "A"
                    }, null, 2)}</pre>
                  </div>
                </div>
              </div>
            )}

            {activeAgentId === 'supplier_pitcher' && (
              <div className="space-y-4 text-left">
                <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
                  <div>
                    <h4 className="font-extrabold text-white text-sm">Supplier Pitch & Commitment Proposal Generator</h4>
                    <p className="text-[10px] text-slate-500 font-mono">path: agents/stakeholder_outreach/supplier_pitcher.md</p>
                  </div>
                  <span className="text-[9px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full font-mono uppercase font-black">B2B Pitcher</span>
                </div>

                <div className="space-y-3.5 text-xs text-slate-300 leading-relaxed">
                  <div>
                    <p className="font-medium text-slate-400">Translates informal purchasing power of thousands of aligned spaza shops into hard commitments that force wholesale producers (Komani FMCG, Mzansi Foods Group) to grant direct bulk supply channels.</p>
                  </div>

                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3 font-serif">
                    <h5 className="font-mono text-[9px] font-black tracking-widest text-slate-500 uppercase">// PITCH TEMPLATE SAMPLE (B2B CEO LETTER)</h5>
                    <p className="font-sans text-xs text-slate-300 leading-relaxed font-semibold">
                      Subject: Unlocking R 4.2M Unmapped Soweto Cash Volumes with SMME411
                    </p>
                    <p className="text-xxs text-slate-400 leading-normal font-sans">
                      Dear Chief Executive, <br/><br/>
                      The informal township retail grocery market loses over 15% margin on layered transport structures. SMME411 eliminates middlemen layers. <br/><br/>
                      Right now, 150 spaza operators within a 5km cluster inside Soweto coordinate buying pools monthly. In last 30 days we logged R 500k in consolidated maize demand. <br/><br/>
                      We propose establishing direct depot-clearance routes with your sales head, bypassing traditional wholesalers...
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeAgentId === 'captain_nurture' && (
              <div className="space-y-4 text-left">
                <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
                  <div>
                    <h4 className="font-extrabold text-white text-sm">Zone Captain Nurturer Sequence</h4>
                    <p className="text-[10px] text-slate-500 font-mono">path: agents/stakeholder_outreach/captain_nurture.md</p>
                  </div>
                  <span className="text-[9px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-full font-mono uppercase font-black">8-Step Sequence</span>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Automatically triggers when an SMME Trader logs a <b>Trust Score &gt; 85</b> and successfully completes more than 10 cooperative group orders. Deploys an 8-message educational WhatsApp journey over 14 days:
                </p>

                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  <div className="p-3.5 bg-slate-900 rounded-xl border border-purple-950/40 relative">
                    <span className="text-[9px] font-mono text-purple-400 font-black block">DAY 1 - RECOGNITION MESSAGE:</span>
                    <p className="text-xxs text-slate-300 font-sans mt-0.5 leading-normal italic">
                      "Hey, Thabo! You saved R 1,840 on bulk flour this month with SMME411. That's top 10% in Soweto Ward 12! Ever thought of helping neighbor shops do the same and becoming a recognized Zone Captain?"
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-900 rounded-xl border border-purple-950/40 relative">
                    <span className="text-[9px] font-mono text-purple-400 font-black block">DAY 2 - ZONE CAPTAIN ROLE:</span>
                    <p className="text-xxs text-slate-300 font-sans mt-0.5 leading-normal italic">
                      "Zone Captains lead onboarding and compliance certification for their ward -- just 5 hours a week. A paid commission structure is in design and not live yet, but early captains get recognized leadership status and first access when it rolls out."
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-900 rounded-xl border border-purple-950/40 relative">
                    <span className="text-[9px] font-mono text-purple-400 font-black block">DAY 4 - SOCIAL PROOF STOKVEL:</span>
                    <p className="text-xxs text-slate-300 font-sans mt-0.5 leading-normal italic">
                      "[Voice Note Attachment]: Hey guys, Sipho here from Ward 9! Onboarding neighbors is easy because they save money on day 1. Best side hustle for community builders."
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-900 rounded-xl border border-purple-950/40 relative">
                    <span className="text-[9px] font-mono text-purple-400 font-black block">DAY 7 - ACCREDITED TRAINING OFFER:</span>
                    <p className="text-xxs text-slate-300 font-sans mt-0.5 leading-normal italic">
                      "Join our free 3-Day WhatsApp Academy course. No commitment, clear certificate on completion. Reply 'TRAIN' to secure your spot."
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeAgentId === 'investor_update' && (
              <div className="space-y-4 text-left">
                <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
                  <div>
                    <h4 className="font-extrabold text-white text-sm">Investor Relations Monthly Updates</h4>
                    <p className="text-[10px] text-slate-500 font-mono">path: agents/stakeholder_outreach/investor_update.md</p>
                  </div>
                  <StatusBadge tone="warning" size="xs" label="Data-Driven CRM" />
                </div>

                <div className="space-y-3.5 text-xs text-slate-300">
                  <p>Synthesizes real-time metrics logs (MAU growth, GMV transacted, collective user savings, loan defaults) to output a detailed investor-relations memo. Emailed on the first day of every month at 9:00 AM SAST.</p>
                  
                  <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 font-mono text-xxs leading-normal text-slate-300 space-y-2">
                    <span className="text-amber-300 font-bold block"># SMME411 - Monthly Investor Update</span>
                    <p className="text-white font-extrabold font-sans">Headline: Soweto active buy-pools grow 47% MoM, logging R 2.4M transacted value.</p>
                    <p className="pt-2 text-slate-500">// Auto-generated Supabase Metrics Table:</p>
                    <div className="border border-slate-800 p-2 text-slate-400 font-mono text-[9px]">
                      | Metric | This Month | MoM Change | Target | <br/>
                      | Active SMMEs | 1,540 | +34% | 2,000 |<br/>
                      | Order Value | R 2.4M | +41% | R 3.0M |<br/>
                      | User Savings | R 843k | +18% | R 1.0M |
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* MAKE.COM AUTOMATED SCENARIOS SIMULATOR */}
      {activeTab === 'scenarios' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* FLOW SELECTION */}
          <div className="lg:col-span-5 space-y-3">
            <span className="text-[9px] uppercase font-black text-slate-500 font-mono tracking-widest block">Core Integration Scenarios</span>
            
            {[
              { id: 'scenario-1', name: 'Scenario 1: Onboard SMMEs', desc: 'Runs on new SMME signup: Scores, routes to Zone Captain and sends WhatsApp.' },
              { id: 'scenario-2', name: 'Scenario 2: Supplier Funnel', desc: 'Prepares personalized B2B CEO pitch and files in supplier review pipeline.' },
              { id: 'scenario-3', name: 'Scenario 3: Nurture Captains', desc: 'Triggers when user trust score is high. Delivers 8-day WhatsApp sequence.' },
              { id: 'scenario-4', name: 'Scenario 4: Investor Updates', desc: 'Monthly cron pulls GMV logs from Postgres and emails markdown reports.' },
              { id: 'scenario-5', name: 'Scenario 5: Partner Promotion', desc: 'Co-marketing webhooks proposing banking widgets to active partners.' }
            ].map((scen) => (
              <div 
                key={scen.id}
                className={`p-4 rounded-xl border transition-all relative group text-left ${
                  activeScenarioId === scen.id 
                    ? 'bg-slate-950 border-emerald-500/50 shadow-md' 
                    : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950 hover:border-slate-800'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-white text-xs font-extrabold block">{scen.name}</span>
                    <p className="text-[10.5px] text-slate-400 mt-1 leading-normal pr-12">{scen.desc}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleSimulateScenario(scen.id)}
                  className="mt-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[9px] font-black uppercase tracking-wider px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer transition-transform active:scale-95"
                >
                  <Play className="w-3 h-3 fill-current" /> Trigger Scenario
                </button>
              </div>
            ))}
          </div>

          {/* SIMULATION VISUAL DIAGRAM & PIPELINE */}
          <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 text-left">
            <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
              <h4 className="font-extrabold text-white text-sm">Make.com Live Sandbox Canvas</h4>
              <StatusBadge tone="success" size="xs" label="SUBSCRIBER ACTIVE" className="animate-pulse" />
            </div>

            {activeScenarioId === 'scenario-1' && (
              <div className="space-y-4">
                <span className="text-xxs text-indigo-400 font-mono font-bold block uppercase bg-indigo-500/10 px-2 py-1 rounded inline-block">Trigger Module: Supabase INSERTS on users</span>
                <p className="text-xs text-slate-300">Provides immediate multi-step routing on new informal trader signups:</p>
                
                {/* FLOW BLOCKS VISUAL DIAGRAM */}
                <div className="space-y-2.5 font-mono text-xxs">
                  <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800 flex items-center gap-3">
                    <div className="w-4 h-4 bg-emerald-500 rounded-full flex items-center justify-center font-black text-[9px] text-white">1</div>
                    <div>
                      <span className="text-emerald-400 font-bold block">Webhook Receiver</span>
                      <span className="text-slate-500 block">Payload: stakeholder_id, location, cell info</span>
                    </div>
                  </div>
                  
                  <div className="w-0.5 h-3 bg-slate-700 ml-5" />

                  <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800 flex items-center gap-3">
                    <div className="w-4 h-4 bg-indigo-500 rounded-full flex items-center justify-center font-black text-[9px] text-white">2</div>
                    <div>
                      <span className="text-indigo-400 font-bold block">Run Agency-In-A-BOX Qualifier</span>
                      <span className="text-slate-500 block">Calculates lead score & predicts monthly savings index.</span>
                    </div>
                  </div>

                  <div className="w-0.5 h-3 bg-slate-700 ml-5" />

                  <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800 flex items-center gap-3">
                    <div className="w-4 h-4 bg-purple-500 rounded-full flex items-center justify-center font-black text-[9px] text-white">3</div>
                    <div>
                      <span className="text-purple-400 font-bold block">Router Branch Block</span>
                      <span className="text-slate-500">If Score &gt; 70 → Assign Top Ward Captain • If Score &lt; 40 → Send basic SMS digest.</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeScenarioId === 'scenario-2' && (
              <div className="space-y-4">
                <span className="text-xxs text-indigo-400 font-mono font-bold block uppercase bg-indigo-500/10 px-2 py-1 rounded inline-block">Trigger: New Supplier Prospect Entry</span>
                
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-2">
                  <span className="text-teal-400 block font-bold font-mono text-xxs">AUTOMATED WORKFLOW CHECKLIST:</span>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Run B2B strategy analyst pitch prompts (Version A, B, and C).</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Log customized draft payloads inside Supabase <code>outreach_queue</code>.</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Schedule automated Mail dispatch interval constraints (e.g. CEO today, VP sales in 3 days).</span>
                  </div>
                </div>
              </div>
            )}

            {activeScenarioId === 'scenario-3' && (
              <div className="space-y-4 font-sans text-xs">
                <span className="text-xxs text-indigo-400 font-mono font-bold block uppercase bg-indigo-500/10 px-2 py-1 rounded inline-block">Trigger: Leaderboard order value limits exceeded</span>
                <p className="text-slate-300">We recruit our best-performing spaza buyers to act as local Ward Captains. Saves massive marketing costs by mobilizing localized street networks:</p>
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 space-y-2">
                  <span className="text-purple-400 font-mono text-[10px] block font-black">RECRUITMENT DRIP STATUS TRACKER:</span>
                  <p className="text-xxs leading-relaxed">System logs continuous responses based on answers: If contact replies <b>"YES"</b> → auto-assign training course links. If candidate clicks <b>"NO"</b> → set safety lock cool-down 180 days.</p>
                </div>
              </div>
            )}

            {activeScenarioId === 'scenario-4' && (
              <div className="space-y-4 text-xs">
                <span className="text-xxs text-amber-400 font-mono font-bold block uppercase bg-amber-500/10 px-2 py-1 rounded inline-block">Schedule: Monthly 1st at 09:00 SAST</span>
                
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 space-y-2">
                  <span className="text-amber-400 font-mono text-[9px] block">CRON DATABASE ROUTINE:</span>
                  <p className="text-xxs text-slate-400 leading-normal">
                    Queries dynamic consolidated spaza transactions, calculates average co-op savings, stores structured results, feeds the LLM broker and delivers formatted updates directly to registered Seed Investor list.
                  </p>
                </div>
              </div>
            )}

            {activeScenarioId === 'scenario-5' && (
              <div className="space-y-4">
                <span className="text-xxs text-pink-400 font-mono font-bold block uppercase bg-pink-500/10 px-2 py-1 rounded inline-block">Trigger: Active Corporate Partner Registered</span>
                <p className="text-xs text-slate-300">Creates mutual win integrations with corporate supporters (Banks, Mobile Operators) to push community co-branding campaigns.</p>
              </div>
            )}

            {/* LIVE CONSOLE LOGS SUB-SECTION */}
            <div className="border-t border-slate-900 pt-4 space-y-2">
              <span className="text-[9px] uppercase font-black text-slate-500 font-mono tracking-widest block">Live Sandbox Console Output</span>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 font-mono text-[9px] leading-relaxed max-h-[150px] overflow-y-auto text-slate-400 space-y-1 select-text">
                {logs.slice(-6).map((logLine, idx) => (
                  <div key={idx} className={`${logLine.includes('Successfully') || logLine.includes('Succeeded') ? 'text-emerald-400' : logLine.includes('❌') ? 'text-orange-400' : 'text-slate-400'}`}>
                    {logLine}
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* SCHEMA DATABASE CODE VIEW */}
      {activeTab === 'schema' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* SQL VIEW COLUMN */}
          <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 text-left">
            <div className="border-b border-white/5 pb-3 flex justify-between items-center">
              <h4 className="font-extrabold text-white text-sm">Supabase Schema Definition Scripts</h4>
              <StatusBadge tone="info" size="sm" icon={<Code className="w-3 h-3" />} label="postgresql.sql" />
            </div>

            <p className="text-xxs text-slate-400">
              The foundational tables supporting structured high-frequency lead lists, POPIA consensus records, automated queuing, and automated webhook tracking.
            </p>

            <Card radius="xl" padding="sm" className="font-mono text-[9.5px] leading-relaxed text-slate-400 max-h-[380px] overflow-y-auto select-text space-y-4">
              <div>
                <span className="text-purple-300 block font-bold">// 1. Unified Stakeholders Repository</span>
                <code>{`CREATE TABLE stakeholders (
  id SERIAL PRIMARY KEY,
  type TEXT CHECK (type IN ('smme', 'supplier', 'captain', 'investor', 'partner')),
  name TEXT,
  email TEXT,
  whatsapp TEXT,
  location TEXT,
  status TEXT DEFAULT 'lead',
  lead_score INT,
  custom_fields JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  last_contact_at TIMESTAMP
);`}</code>
              </div>

              <div>
                <span className="text-purple-300 block font-bold">// 2. Campaign Sequence Templates</span>
                <code>{`CREATE TABLE outreach_sequences (
  id SERIAL PRIMARY KEY,
  stakeholder_type TEXT,
  sequence_name TEXT,
  step_number INT,
  channel TEXT,
  content_template TEXT,
  delay_hours INT
);`}</code>
              </div>

              <div>
                <span className="text-purple-300 block font-bold">// 3. Inbound Queue & POPIA Compliance Log</span>
                <code>{`CREATE TABLE communication_consent (
  stakeholder_id INT REFERENCES stakeholders(id),
  channel TEXT, -- 'whatsapp', 'email', 'sms'
  consent_given BOOLEAN DEFAULT TRUE,
  consent_date TIMESTAMP DEFAULT NOW(),
  opt_out_date TIMESTAMP,
  opt_out_reason TEXT
);`}</code>
              </div>
            </Card>
          </div>

          {/* ACTIVE DATABASE LEADS GRID & QUERY */}
          <div className="lg:col-span-5 space-y-4 text-left">
            
            {/* LIVE QUERY RESULTS */}
            <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <span className="text-white text-xs font-extrabold flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-teal-400" /> stakeholders Table Raw Query
                </span>
                
                <div className="flex gap-1">
                  <button 
                    onClick={() => {
                      setLeads(INITIAL_LEADS);
                      const timestamp = new Date().toLocaleTimeString();
                      setLogs(prev => [...prev, `[${timestamp}] ↻ Mock database states re-seeded.`]);
                    }}
                    className="p-1.5 hover:bg-slate-900 rounded-lg text-slate-500 hover:text-slate-100 transition-all cursor-pointer" 
                    title="Reset seeds"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* SEARCH FILTER FOR TABLE MOCK */}
              <div className="flex items-center gap-1 text-[10px] font-mono pb-1">
                <span className="text-slate-500 mr-2">Filter Stakeholder Type:</span>
                {(['all', 'smme', 'supplier', 'captain', 'investor'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setSelectedLeadType(t)}
                    className={`px-2 py-0.5 rounded border uppercase text-[8px] font-black cursor-pointer ${
                      selectedLeadType === t 
                        ? 'bg-slate-900 text-white border-slate-700' 
                        : 'bg-slate-900 text-slate-500 border-slate-800'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* LIVE TABLE FEED */}
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {leads
                  .filter(l => selectedLeadType === 'all' || l.type === selectedLeadType)
                  .map((lead) => (
                    <div key={lead.id} className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-start justify-between gap-3 text-xxs leading-normal">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-white truncate max-w-[150px] block">{lead.name}</span>
                          <span className="text-[8px] uppercase tracking-wider font-mono text-slate-500">({lead.type})</span>
                        </div>
                        <span className="text-[9px] text-slate-400 block font-mono">{lead.whatsapp}</span>
                        <p className="text-[9.5px] text-slate-500 italic truncate max-w-[200px]" title={lead.notes}>
                          "{lead.notes}"
                        </p>
                      </div>

                      <div className="text-right flex flex-col items-end gap-1 font-mono shrink-0">
                        <span className="text-[9.5px] font-black text-indigo-400">Score: {lead.lead_score}%</span>
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[8px] font-black ${
                          lead.consent 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                        }`}>
                          {lead.consent ? '✓ POPIA OK' : '✕ Opted-Out'}
                        </span>
                      </div>
                    </div>
                  ))
                }
              </div>
            </div>

          </div>

        </div>
      )}

      {/* CRON RUNS & LIVE CRON SCRIPT */}
      {activeTab === 'terminal' && (
        <div className="space-y-4 text-left">
          
          {/* SECTION HEADER */}
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
            <h4 className="font-extrabold text-white text-sm flex items-center gap-1.5">
              <Terminal className="w-5 h-5 text-teal-400" /> Python Automation Script Detail
            </h4>
            <p className="text-xxs text-slate-400 leading-relaxed">
              This automated controller operates sequentially inside our central backend processes, mapping dynamic triggers daily (leads qualify), weekly (Zone Captains nurture), and monthly (investors pitch formats). Read absolute controller code:
            </p>

            <div className="relative">
              <span className="absolute top-3 right-3 text-[8px] bg-slate-950 text-slate-500 px-2 py-0.5 rounded font-mono font-bold uppercase tracking-widest leading-none border border-slate-800">python3</span>
              <pre className="bg-slate-900 p-4 border border-slate-800 rounded-xl font-mono text-[9.5px] leading-relaxed text-slate-300 max-h-[300px] overflow-y-auto select-text">
{`# scripts/stakeholder_outreach.py
# Executed daily, weekly, monthly under systemic cron commands

import os
import json
from supabase import create_client
from anthropic import Anthropic

supabase = create_client(os.getenv('SUPABASE_URL'), os.getenv('SUPABASE_KEY'))
anthropic = Anthropic(api_key=os.getenv('ANTHROPIC_API_KEY'))

def run_agent(agent_name, input_data):
    """Execute an Agency-in-a-BOX agent prompt and synthesize customized markdown values"""
    with open(f'agents/stakeholder_outreach/{agent_name}.md', 'r') as f:
        agent_prompt = f.read()
    
    response = anthropic.messages.create(
        model="claude-3-5-sonnet-20241022",
        max_tokens=4000,
        messages=[
            {"role": "system", "content": agent_prompt},
            {"role": "user", "content": json.dumps(input_data)}
        ]
    )
    return json.loads(response.content[0].text)

def process_new_stakeholders():
    """Daily evaluation routine: scores new informal spazas and outputs dynamic email pitches"""
    new_stakeholders = supabase.table('stakeholders')\\
        .select('*')\\
        .eq('status', 'lead')\\
        .is_('last_contact_at', 'null')\\
        .execute()
    
    for stakeholder in new_stakeholders.data:
        if stakeholder['type'] == 'smme':
            qualification = run_agent('smme_qualifier', stakeholder)
            supabase.table('stakeholders')\\
                .update({'lead_score': qualification['lead_score']})\\
                .eq('id', stakeholder['id'])\\
                .execute()
`}
              </pre>
            </div>
          </div>

          {/* BACKEND STATUS PANEL */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-3">
            <div className="space-y-0.5">
              <span className="text-white text-xs font-black">Force Run Outreach Sync Daemon</span>
              <span className="text-[10px] text-slate-500 block leading-tight">Test all daily, weekly and monthly criteria loops instantly.</span>
            </div>

            <button
              onClick={() => {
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
              }}
              className="bg-indigo-600 hover:bg-slate-800 hover:bg-indigo-500 text-white font-mono text-[10px] uppercase font-black tracking-widest px-4 py-2.5 rounded-xl cursor-pointer"
            >
              Force Daemon Sync run
            </button>
          </div>

        </div>
      )}

    </Card>
  );
}
