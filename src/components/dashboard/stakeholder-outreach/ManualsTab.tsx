// src/components/dashboard/stakeholder-outreach/ManualsTab.tsx
//
// Extracted from StakeholderOutreach.tsx -- see CrmTab.tsx for context.
// PLAYBOOKS and the PDF export moved here since this is their only
// consumer; handleDownloadPlaybookPdf is pure client-side jsPDF
// generation from static local copy (no Supabase/API call), so it's
// fine to live here rather than in the parent.
import React from 'react';
import { jsPDF } from 'jspdf';
import { BookOpen, Download, Check, Send } from 'lucide-react';
import { Card } from '../../ui/Card';
import { MockStakeholderLead, StakeholderType } from '../StakeholderOutreach';

export type ManualType = StakeholderType;

export const PLAYBOOKS = {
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

function handleDownloadPlaybookPdf(bookKey: keyof typeof PLAYBOOKS, triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void) {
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
}

interface ManualsTabProps {
  businessInfo?: any;
  leads: MockStakeholderLead[];
  selectedManualType: ManualType;
  setSelectedManualType: (value: ManualType) => void;
  onSendManual: (leadId: number, channel: 'WhatsApp' | 'Email') => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export function ManualsTab({ businessInfo, leads, selectedManualType, setSelectedManualType, onSendManual, triggerNotification }: ManualsTabProps) {
  return (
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
              onClick={() => handleDownloadPlaybookPdf(selectedManualType, triggerNotification)}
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
                        onSendManual(targetId, chan);
                      }
                    } else {
                      // fallback
                      const match = leads.find(l => l.type === selectedManualType);
                      if (match) {
                        const chan = match.type === 'supplier' || match.type === 'partner' || match.type === 'investor' ? 'Email' : 'WhatsApp';
                        onSendManual(match.id, chan);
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
  );
}
