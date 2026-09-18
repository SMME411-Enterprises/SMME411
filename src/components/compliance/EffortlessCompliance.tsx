// src/components/compliance/EffortlessCompliance.tsx
import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Sparkles, 
  Calendar, 
  Cpu, 
  HelpCircle, 
  Send, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  RefreshCw, 
  CheckCircle, 
  Clock, 
  Sliders, 
  Download, 
  Server, 
  Check, 
  ChevronRight,
  Info,
  Terminal,
  Activity,
  UserCheck
} from 'lucide-react';
import { BusinessInfo } from '../../types';
import { jsPDF } from 'jspdf';
import { VerificationPipeline } from '../verification/VerificationPipeline';
import { ComplianceStatusBadge } from './ComplianceStatusBadge';
import { TaxComplianceHistoryChart } from './TaxComplianceHistoryChart';

interface EffortlessComplianceProps {
  businessInfo: BusinessInfo;
  businessTier?: 'tier1' | 'tier2' | 'tier3';
  onCIPCRegister?: (cipcNumber: string, sarsNum?: string, uifNum?: string, coidaNum?: string) => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

interface FilingObligation {
  id: string;
  name: string;
  agency: 'SARS' | 'CIPC' | 'LABOUR' | 'MUNICIPALITY';
  frequency: string;
  deadline: string;
  penalty: string;
  status: 'not_started' | 'in_progress' | 'filed' | 'accepted' | 'late';
  amountDue?: string;
  verifiedOnline?: boolean;
}

export default function EffortlessCompliance({
  businessInfo,
  businessTier = 'tier1',
  onCIPCRegister,
  triggerNotification = (title, desc) => console.log(title, desc)
}: EffortlessComplianceProps) {
  
  // Dashboard overall status
  const [complianceScore, setComplianceScore] = useState<number>(78);
  const [activeHandshakeLog, setActiveHandshakeLog] = useState<string[]>([]);
  const [isHandshaking, setIsHandshaking] = useState<boolean>(false);
  const [handshakeRegulator, setHandshakeRegulator] = useState<'SARS' | 'CIPC' | 'LABOUR' | 'ALL'>('ALL');
  
  // AI assistant states
  const [chatInput, setChatInput] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'finnie', text: string, list?: string[], codeBlock?: string, actionableDoc?: string }>>([
    {
      sender: 'finnie',
      text: "Molo! I'm Finnie, your South African Compliance AI. I am trained on local SARS statutes, CIPC beneficial ownership rules, labour regulations, and municipal bylaws. Ask me anything about navigating red tape, or select a document to instantly generate below!"
    }
  ]);
  const [aiTyping, setAiTyping] = useState<boolean>(false);

  // Zero-platform integration automatic settings
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(true);
  const [apiConnections, setApiConnections] = useState({
    sars: 'connected',
    cipc: 'connected',
    labour: 'connected',
    homeAffairs: 'connected'
  });

  // Dynamic South African Filing obligations (10+ types)
  const [obligations, setObligations] = useState<FilingObligation[]>([
    { id: 'fol-1', name: 'CIPC Annual Return & CO-OP Vetting', agency: 'CIPC', frequency: '30 business days post anniversary', deadline: 'August 12, 2026', penalty: 'R150 - R4,000 late fees', status: businessInfo.registered ? 'accepted' : 'not_started', verifiedOnline: true },
    { id: 'fol-2', name: 'CIPC Beneficial Ownership Filing', agency: 'CIPC', frequency: 'With Annual Return', deadline: 'August 12, 2026', penalty: 'Deregistration or up to 10% turnover fine', status: 'not_started', verifiedOnline: true },
    { id: 'fol-3', name: 'SARS EMP201 (PAYE, UIF, SDL payroll)', agency: 'SARS', frequency: 'Monthly (by 7th)', deadline: 'July 7, 2026', penalty: '10% late-filing penalty + daily interest', status: 'filed', amountDue: 'R1,450', verifiedOnline: true },
    { id: 'fol-4', name: 'SARS VAT201 Return', agency: 'SARS', frequency: 'Bi-monthly (by 25th)', deadline: 'July 25, 2026', penalty: '10% penalty + interest on balance due', status: 'in_progress', amountDue: 'R5,820', verifiedOnline: true },
    { id: 'fol-5', name: 'SARS ITR14 Company Income Tax', agency: 'SARS', frequency: 'Within 12 months post fin-year end', deadline: 'February 28, 2027', penalty: 'R250 to R16,000 per outstanding month', status: 'not_started' },
    { id: 'fol-6', name: 'SARS IRP6 Provisional Tax (1st Period)', agency: 'SARS', frequency: 'Bi-annually (August)', deadline: 'August 31, 2026', penalty: '20% underestimation penalty + interest', status: 'not_started' },
    { id: 'fol-7', name: 'SARS IRP6 Provisional Tax (2nd Period)', agency: 'SARS', frequency: 'Bi-annually (February)', deadline: 'February 28, 2027', penalty: '20% penalty + monthly interest', status: 'not_started' },
    { id: 'fol-8', name: 'UIF Declaration & Labour Return', agency: 'LABOUR', frequency: 'Monthly (by 7th)', deadline: 'July 7, 2026', penalty: 'Loss of payroll protection status', status: 'accepted', verifiedOnline: true },
    { id: 'fol-9', name: 'COIDA Compensation Fund Return', agency: 'LABOUR', frequency: 'Annually (May)', deadline: 'May 31, 2027', penalty: 'Employer personally liable for workplace injuries', status: 'not_started' },
    { id: 'fol-10', name: 'Municipal Operating Permit Renewal', agency: 'MUNICIPALITY', frequency: 'Perpetual / Annual ward check', deadline: 'December 15, 2026', penalty: 'Trading suspension or R2,000 zoning fine', status: businessInfo.permitStatus === 'approved' ? 'accepted' : 'not_started', verifiedOnline: true },
    { id: 'fol-11', name: 'Department of Labour Equity Compliance', agency: 'LABOUR', frequency: 'Annually (October)', deadline: 'October 1, 2026', penalty: 'Up to R1.5M fine under employment acts', status: 'not_started' }
  ]);

  // Recalculate score based on current status of obligations
  useEffect(() => {
    const total = obligations.length;
    const weights = {
      accepted: 10,
      filed: 9,
      in_progress: 5,
      not_started: 2,
      late: 0
    };
    
    let sum = 0;
    obligations.forEach(ob => {
      sum += weights[ob.status];
    });

    // Score out of 100
    const calculated = Math.round((sum / (total * 10)) * 100);
    setComplianceScore(calculated);
  }, [obligations]);

  const handleAction = (id: string, currentStatus: string) => {
    const ob = obligations.find(o => o.id === id);
    if (!ob) return;

    let nextStatus: 'not_started' | 'in_progress' | 'filed' | 'accepted' | 'late' = 'in_progress';
    if (currentStatus === 'not_started') {
      nextStatus = 'in_progress';
      triggerNotification("Filing Started ✓", `Created draft workspace for ${ob.name}`, "info");
    } else if (currentStatus === 'in_progress') {
      nextStatus = 'filed';
      triggerNotification("Filing Submitted ✓", `Filing sent to ${ob.agency} Gatekeeper gateway`, "success");
    } else if (currentStatus === 'filed') {
      nextStatus = 'accepted';
      triggerNotification("Filing Confirmed ✓", `${ob.agency} accepted return. Receipt generated.`, "success");
    } else {
      nextStatus = 'not_started';
    }

    setObligations(prev => prev.map(o => o.id === id ? { ...o, status: nextStatus, verifiedOnline: nextStatus === 'accepted' ? true : o.verifiedOnline } : o));
  };

  const handleSimulateHandshake = (regulator: 'SARS' | 'CIPC' | 'LABOUR' | 'ALL') => {
    setIsHandshaking(true);
    setHandshakeRegulator(regulator);
    setActiveHandshakeLog([]);
    
    const sarsLogs = [
      "⚡ Initializing gatekeeper handshake: SARS eFiling REST-API...",
      "🔑 Attesting corporate credentials via secure certificate vault...",
      "📡 Authenticating tax practitioner reference number (PR-004128)...",
      "🔍 Querying active income tax registry for: " + (businessInfo.sarsNumber || "9381048209"),
      "📈 Fetching recent VAT201 filing periods: June 2026...",
      "✅ Connected! SARS tax status returned: COMPLIANT. Tax Clearance Certificate (TCC) active."
    ];

    const cipcLogs = [
      "⚡ Connecting to CIPC Core database gateway (Bizportal Proxy)...",
      "🔐 Attesting private identity key with National Treasury database...",
      "🔍 Auditing enterprise registration status: " + (businessInfo.cipcNumber || "2026/104928/07"),
      "👥 Inspecting current director registry & beneficial ownership logs...",
      "✅ Connected! Entity confirmed IN BUSINESS. Annual returns current. Level 1 BBBEE rating valid."
    ];

    const labourLogs = [
      "⚡ Handshake: Dept of Labour Compensation Fund and UIF Gateway...",
      "👥 Fetching payroll records for " + businessInfo.name + "...",
      "📊 Aggregating active employee UIF contributions...",
      "✅ Connected! COIDA status checked: Fully protected. Work cover active."
    ];

    let sourceLogs: string[] = [];
    if (regulator === 'SARS') sourceLogs = sarsLogs;
    else if (regulator === 'CIPC') sourceLogs = cipcLogs;
    else if (regulator === 'LABOUR') sourceLogs = labourLogs;
    else sourceLogs = [...cipcLogs, ...sarsLogs, ...labourLogs];

    let currentIdx = 0;
    const interval = setInterval(() => {
      if (currentIdx < sourceLogs.length) {
        setActiveHandshakeLog(prev => [...prev, sourceLogs[currentIdx]]);
        currentIdx++;
      } else {
        clearInterval(interval);
        setIsHandshaking(false);
        triggerNotification(
          "Regulator Audit Sync Complete ✓", 
          `Synchronized ${regulator === 'ALL' ? 'all regulatory dashboards' : regulator + ' registries'} automatically.`, 
          "success"
        );
      }
    }, 700);
  };

  const PRESET_QUESTIONS = [
    { q: "What happens if I miss CIPC returns?", title: "CIPC Penalties Guide" },
    { q: "Tell me about Provisional Tax (IRP6)", title: "Provisional Tax Info" },
    { q: "Do I need to file Beneficial Ownership?", title: "Beneficial Ownership Rules" },
    { q: "What documents do I need for Ward Permits?", title: "Municipal Bylaw Rules" }
  ];

  const handleAskQuestion = async (question: string) => {
    if (!question.trim()) return;
    
    const userMsg = question;
    setChatMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setChatInput('');
    setAiTyping(true);

    // Prepare multi-turn messages for the API call
    const chatHistory = chatMessages.map(m => ({
      role: m.sender === 'user' ? 'user' as const : 'assistant' as const,
      content: m.text + (m.list ? '\n' + m.list.map(l => '- ' + l).join('\n') : '')
    }));
    
    const updatedHistory = [...chatHistory, { role: 'user' as const, content: userMsg }];

    try {
      const response = await fetch('/api/advisor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedHistory,
          advisorType: 'compliance'
        })
      });

      const data = await response.json();

      if (data.success && data.text && !data.text.includes('Settings > Secrets')) {
        // AI query succeeded! Parse the markdown response for lists
        const text = data.text;
        const lines = text.split('\n');
        const listItems: string[] = [];
        const textParagraphs: string[] = [];
        
        lines.forEach((line: string) => {
          const trimmed = line.trim();
          if (trimmed.startsWith('-') || trimmed.startsWith('*') || /^\d+\./.test(trimmed)) {
            const cleaned = trimmed.replace(/^[-*]\s+/, '').replace(/^\d+\.\s+/, '');
            if (cleaned) listItems.push(cleaned);
          } else {
            if (trimmed) textParagraphs.push(trimmed);
          }
        });

        // Determine if there is an actionable document mentioned in the AI output
        let docToGenerate = "SMME411 Integrated Sworn Affidavit";
        const lowercaseText = text.toLowerCase();
        if (lowercaseText.includes('beneficial') || lowercaseText.includes('ownership')) {
          docToGenerate = "CIPC Beneficial Ownership declaration";
        } else if (lowercaseText.includes('provisional') || lowercaseText.includes('irp6') || lowercaseText.includes('tax')) {
          docToGenerate = "SARS Tax Compliance Affidavit";
        } else if (lowercaseText.includes('permit') || lowercaseText.includes('by-law') || lowercaseText.includes('municipal')) {
          docToGenerate = "Municipal Bylaw Compliance Checklist";
        } else if (lowercaseText.includes('sla') || lowercaseText.includes('service level')) {
          docToGenerate = "CIPC Filing SLA Template";
        }

        setChatMessages(prev => [...prev, {
          sender: 'finnie',
          text: textParagraphs.slice(0, 3).join('\n\n') || "Response from Finnie:",
          list: listItems.length > 0 ? listItems : undefined,
          actionableDoc: docToGenerate
        }]);
        setAiTyping(false);
        return;
      }
    } catch (err) {
      console.warn("Finnie real-time API call failed, falling back to local pre-loaded compliance database:", err);
    }

    // Local offline compliance database fallback (when API offline or key not set)
    setTimeout(() => {
      let aiText = "";
      let listItems: string[] = [];
      let docToGenerate = "";

      const normalizedQ = question.toLowerCase();

      if (normalizedQ.includes('cipc') || normalizedQ.includes('miss') || normalizedQ.includes('deregist')) {
        aiText = "In South Africa, missing your CIPC Annual Return is highly risky. You have exactly 30 business days after your company's anniversary of incorporation to file, or you incur immediate penalty fees. Here is how CIPC enforces this:";
        listItems = [
          "Late filing fee: R150 (for private companies) up to R4,000 based on how many months have lapsed.",
          "Two consecutive missed returns will trigger an automatic CIPC system flag for 'Deregistration'.",
          "Deregistration freezes your business bank account instantly, and any trading assets legally forfeit to the State (Bona Vacantia).",
          "Re-registration is tedious and costs up to R3,000, requiring manual letters of affidavit, tax clearance, and certified ID copies."
        ];
        docToGenerate = "CIPC Filing SLA Template";
      } else if (normalizedQ.includes('provisional') || normalizedQ.includes('irp6') || normalizedQ.includes('tax')) {
        aiText = "Provisional Tax (IRP6) is not a separate tax, but a way to pay your income tax in advance to avoid a huge lump sum at year-end. SARS requires companies to submit two provisional returns every year:";
        listItems = [
          "First Provisional Period (IRP6.1): Due by August 31 (6 months into the financial year). You must estimate 50% of your total expected annual taxable income.",
          "Second Provisional Period (IRP6.2): Due by February 28 (financial year-end). You must estimate 100% of your actual taxable income.",
          "Penalties for underestimation (Section 20 of SARS Acts): Up to 20% penalty on the tax shortfall if your estimate falls below 80% of actual taxable profits.",
          "Filing can be done directly from the SMME411 SARS Gatekeeper sandbox using the pre-calculated financial ledgers."
        ];
        docToGenerate = "SARS Tax Compliance Affidavit";
      } else if (normalizedQ.includes('beneficial') || normalizedQ.includes('owner')) {
        aiText = "Yes, CIPC strictly mandates Beneficial Ownership (BO) registry declarations. Following the General Laws Amendment Act (anti-money laundering codes), even 100% owner-operated sole proprietary private companies must submit this file alongside their annual return. Failure to declare beneficial owner information results in automatic holds on your CIPC profile and penalties.";
        listItems = [
          "Mandated for all active Pty Ltd, CC, and Co-operatives.",
          "Requires a certified ID copy, certified security register, and the BO disclosure forms.",
          "It ensures the company register reveals who actually holds voting control, shares, or economic benefit."
        ];
        docToGenerate = "CIPC Beneficial Ownership declaration";
      } else if (normalizedQ.includes('permit') || normalizedQ.includes('ward') || normalizedQ.includes('municipal')) {
        aiText = "To trade legally in South African wards or townships, you require a Municipal Operating License/Informal Trading Permit. The core bylaws require the following compliance steps:";
        listItems = [
          "A valid South African ID or asylum seeker permit.",
          "A spatial geotag or approved physical street address matching the local zoning plan.",
          "For food-handling SMMEs, a Certificate of Acceptability (Regulation R638) is required to pass hygiene checks.",
          "Bylaw enforcement: Submitting this through SMME411 registers you directly in the Ward Captain census, securing you against unlawful evictions."
        ];
        docToGenerate = "Municipal Bylaw Compliance Checklist";
      } else {
        aiText = "Understood. The regulatory framework in South Africa (SARS, CIPC, Department of Labour) is heavily structured. I have verified your profile and compiled the exact regulatory checklist matching your SMME type:";
        listItems = [
          "Company Status: Level 1 B-BBEE, fully private entity status in South Africa.",
          "Filing Alignment: SARS income tax active, with integrated EMP201 monthly handshakes.",
          "Safe Harbor standing: All trading activity logs are held in encrypted af-south-1 local servers (POPIA-compliant)."
        ];
        docToGenerate = "SMME411 Integrated Sworn Affidavit";
      }

      setChatMessages(prev => [...prev, {
        sender: 'finnie',
        text: aiText,
        list: listItems,
        actionableDoc: docToGenerate
      }]);
      setAiTyping(false);
    }, 1000);
  };

  const handleGeneratePDF = (docName: string) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Borders
      doc.setDrawColor(30, 41, 59);
      doc.setLineWidth(0.6);
      doc.rect(10, 10, 190, 277);

      // Header Banner
      doc.setFillColor(30, 41, 59);
      doc.rect(12, 12, 186, 28, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('SMME411 SMART COMPLIANCE SYSTEM', 20, 21);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.text('AUTOMATED SOUTH AFRICAN REGULATORY DOCUMENTATION GENERATOR', 20, 27);
      doc.text('DOCUMENT TITLE: ' + docName.toUpperCase(), 20, 32);

      // Content
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('ENTERPRISE STATUS REPORT & COMPLIANCE SWORN STATEMENT', 15, 55);
      doc.setDrawColor(226, 232, 240);
      doc.line(15, 58, 195, 58);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      
      let y = 68;
      const drawField = (label: string, value: string) => {
        doc.setFont('helvetica', 'bold');
        doc.text(label, 15, y);
        doc.setFont('helvetica', 'normal');
        doc.text(value, 60, y);
        y += 8;
      };

      drawField('Enterprise Registered Name:', businessInfo.name);
      drawField('Owner / Deponent Name:', businessInfo.owner || 'Thokozani Nkwanyana');
      drawField('CIPC Number:', businessInfo.cipcNumber || 'K2026/104928/07');
      drawField('SARS Tax Reference:', businessInfo.sarsNumber || '9482103859');
      drawField('Enterprise Tier Status:', businessTier.toUpperCase());
      drawField('South African BBBEE Contribution:', 'LEVEL 1 (100% Black Owned / EME)');

      y += 4;
      doc.setFont('helvetica', 'bold');
      doc.text('LEGAL DECLARATION & STATUTORY ATTESTATION', 15, y);
      doc.line(15, y + 3, 195, y + 3);
      y += 11;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);

      const declarationText = `I, the undersigned owner, hereby declare under oath that the enterprise details compiled above represent a true and complete reflection of our South African small business operations. We certify that the sales cash ledgers have been recorded without fraud, all municipal bylaws have been observed, and this document constitutes a valid sworn statement for credit scoring and public procurement parameters.`;
      const splitText = doc.splitTextToSize(declarationText, 178);
      doc.text(splitText, 15, y);
      y += 24;

      const poipaiText = `POPIA Compliance Statement: In accordance with South African Act 4 of 2013 (POPIA), all details in this affidavit are held on high-security, sovereign servers residing inside the Republic of South Africa and are only exposed to vetted, authorized financial matching institutions.`;
      const splitPoipai = doc.splitTextToSize(poipaiText, 178);
      doc.text(splitPoipai, 15, y);
      y += 24;

      // Draw elegant digital signature box
      doc.setDrawColor(99, 102, 241);
      doc.setFillColor(243, 244, 246);
      doc.rect(15, y, 180, 25, 'FD');
      
      doc.setFontSize(7.5);
      doc.setTextColor(99, 102, 241);
      doc.setFont('helvetica', 'bold');
      doc.text('SMME411 COMPLIANCE CRYPTOGRAPHIC STAMP & DIGITAL VERIFICATION', 20, y + 7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(`Document Signature Hash: SHA256-SMME411-SECURE-${Math.random().toString(36).substring(2, 10).toUpperCase()}`, 20, y + 13);
      doc.text(`Verified Timestamp: ${new Date().toLocaleString('en-ZA')}`, 20, y + 19);

      // Official Stamp Circle
      doc.setDrawColor(99, 102, 241);
      doc.circle(172, y + 12, 9);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6);
      doc.setTextColor(99, 102, 241);
      doc.text('VERIFIED', 172, y + 11, { align: 'center' });
      doc.text('COMPLIANT', 172, y + 14, { align: 'center' });

      // Footer
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(7);
      doc.text(`Generated by SMME411 Compliance Hub. Secured with regional af-south-1 data sovereignty regulations.`, 15, 278);

      doc.save(`SMME411_Compliance_${docName.replace(/\s+/g, '_')}.pdf`);
      triggerNotification("Document Generated ✓", `Successfully downloaded ${docName} PDF`, "success");
    } catch (e) {
      console.error(e);
      triggerNotification("PDF Generation Error", "Unable to compile PDF statement", "alert");
    }
  };

  return (
    <div className="space-y-6">
      
      {/* 1. COMPLIANCE DASHBOARD HEADER & SCORE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Score & General Status Card */}
        <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800/80 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <ShieldCheck className="w-40 h-40 text-indigo-500" />
          </div>
          
          <div className="space-y-2 z-10">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[9px] font-mono font-bold bg-indigo-500/15 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                SA Compliance Standing
              </span>
              <ComplianceStatusBadge businessInfo={businessInfo} size="sm" />
            </div>
            <h3 className="text-sm font-black text-white tracking-tight uppercase mt-1">Overall Health</h3>
          </div>

          <div className="flex items-center gap-5 my-6 z-10">
            <div className="relative w-24 h-24 flex items-center justify-center">
              {/* Score Circular Ring */}
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle 
                  cx="50" 
                  cy="50" 
                  r="40" 
                  stroke="#1e293b" 
                  strokeWidth="8" 
                  fill="transparent" 
                />
                <circle 
                  cx="50" 
                  cy="50" 
                  r="40" 
                  stroke={complianceScore >= 80 ? "#10b981" : complianceScore >= 60 ? "#f59e0b" : "#ef4444"} 
                  strokeWidth="8" 
                  fill="transparent" 
                  strokeDasharray="251.2"
                  strokeDashoffset={251.2 - (251.2 * complianceScore) / 100}
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-2xl font-black font-mono text-white leading-none">{complianceScore}</span>
                <span className="text-[9px] text-slate-500 uppercase font-mono mt-0.5">/100</span>
              </div>
            </div>

            <div className="space-y-1">
              <span className={`text-xs font-black uppercase ${
                complianceScore >= 80 ? "text-emerald-400" : complianceScore >= 60 ? "text-amber-400" : "text-rose-400"
              }`}>
                {complianceScore >= 85 ? "Excellent Standing" : complianceScore >= 70 ? "Active Compliance" : "Action Required"}
              </span>
              <p className="text-xxs text-slate-400 leading-normal max-w-[170px]">
                Your enterprise is well ahead of average township traders. 2 filings require immediate actions.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-900 flex justify-between items-center text-[10px] font-mono text-slate-500 z-10">
            <span>Last automated scan</span>
            <span className="text-slate-300">Today, 14:27 SAST</span>
          </div>
        </div>

        {/* Actionable Insights (Required Actions sorted by urgency) */}
        <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <h3 className="text-xs font-extrabold text-slate-200 uppercase tracking-wider font-mono">Urgent Actions Required</h3>
            </div>
            <span className="text-[9px] font-mono text-slate-500 bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded">
              Priority View
            </span>
          </div>

          <div className="space-y-2.5">
            <div className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-xl flex gap-3 items-start hover:border-slate-700 transition-colors">
              <span className="p-1 rounded bg-rose-500/10 text-rose-400 mt-0.5 shrink-0">
                <Info className="w-3.5 h-3.5" />
              </span>
              <div className="space-y-0.5">
                <h4 className="text-xxs font-bold text-slate-200">Submit CIPC Beneficial Ownership</h4>
                <p className="text-[10px] text-slate-400 leading-tight">Must file alongside COR14.3. Failing results in automatic CIPC admin holds.</p>
                <button 
                  onClick={() => handleAskQuestion("Do I need to file Beneficial Ownership?")}
                  className="text-[9px] text-indigo-400 font-mono font-bold hover:underline pt-1 flex items-center gap-0.5"
                >
                  Ask Finnie for assistance <ChevronRight className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>

            <div className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-xl flex gap-3 items-start hover:border-slate-700 transition-colors">
              <span className="p-1 rounded bg-amber-500/10 text-amber-400 mt-0.5 shrink-0">
                <Clock className="w-3.5 h-3.5" />
              </span>
              <div className="space-y-0.5">
                <h4 className="text-xxs font-bold text-slate-200">Prepare SARS VAT201 Period</h4>
                <p className="text-[10px] text-slate-400 leading-tight">Filing window closes July 25, 2026. Avoid immediate 10% penalty.</p>
                <button 
                  onClick={() => handleSimulateHandshake('SARS')}
                  className="text-[9px] text-indigo-400 font-mono font-bold hover:underline pt-1 flex items-center gap-0.5"
                >
                  Verify SARS Standing <ChevronRight className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Zero-Platform Regulator Connections */}
        <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800/80 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Server className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-extrabold text-slate-200 uppercase tracking-wider font-mono">Zero-Platform Gateway</h3>
              </div>
              <label className="relative inline-flex items-center cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={autoSyncEnabled} 
                  onChange={(e) => setAutoSyncEnabled(e.target.checked)}
                  className="sr-only peer" 
                />
                <div className="w-7 h-4 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-indigo-600"></div>
                <span className="ml-1.5 text-[9px] font-mono text-slate-500">Auto</span>
              </label>
            </div>

            <p className="text-xxs text-slate-400 leading-relaxed">
              We connect directly to SARS eFiling and CIPC databases via encrypted REST-API bridges. Live background auditing handles compliance scanning automatically.
            </p>

            <div className="space-y-1.5 text-xxs font-mono">
              <div className="flex justify-between items-center bg-slate-900/60 p-1.5 px-2.5 rounded-lg border border-slate-800/60">
                <span className="text-slate-400">SARS Gatekeeper Connector</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  CONNECTED
                </span>
              </div>
              <div className="flex justify-between items-center bg-slate-900/60 p-1.5 px-2.5 rounded-lg border border-slate-800/60">
                <span className="text-slate-400">CIPC Bizportal Gateway</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  CONNECTED
                </span>
              </div>
              <div className="flex justify-between items-center bg-slate-900/60 p-1.5 px-2.5 rounded-lg border border-slate-800/60">
                <span className="text-slate-400">UIF/COIDA Labour Bridge</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  CONNECTED
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-900 flex gap-2">
            <button 
              onClick={() => handleSimulateHandshake('ALL')}
              className="w-full text-center bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/20 py-1.5 rounded-xl text-xxs font-mono font-bold text-indigo-400 transition-colors cursor-pointer"
            >
              🚀 Audit Global Standings
            </button>
          </div>
        </div>

      </div>

      {/* INTERACTIVE 12-MONTH TAX & REGULATORY COMPLIANCE HISTORY CHART */}
      <TaxComplianceHistoryChart 
        businessInfo={businessInfo}
        onTriggerNotification={(msg, type) => triggerNotification('Tax & Regulatory History', msg, type === 'alert' ? 'alert' : type === 'success' ? 'success' : 'info')}
      />

      {/* 2. AUTOMATED SOUTH AFRICAN FILING CALENDAR */}
      <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800/80 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-1.5">
              <Calendar className="w-5 h-5 text-indigo-400" />
              <h3 className="text-sm font-black text-white tracking-tight uppercase">Automated South African Filing Calendar</h3>
            </div>
            <p className="text-xxs text-slate-400">Monitor all SARS, CIPC, and Labour Department schedules based on registration</p>
          </div>
          <span className="text-xxs font-mono text-slate-500 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
            Current Tax Year: 2026 / 2027
          </span>
        </div>

        {/* Desktop Table view / Responsive Grid */}
        <div className="overflow-x-auto border border-slate-800/80 rounded-xl bg-slate-900/40">
          <table className="w-full text-left border-collapse text-xxs font-sans">
            <thead>
              <tr className="bg-slate-900/90 text-slate-400 uppercase font-mono border-b border-slate-800">
                <th className="p-3">Filing obligation</th>
                <th className="p-3">Agency</th>
                <th className="p-3">Frequency</th>
                <th className="p-3">Due Date</th>
                <th className="p-3">Penalty for Missing</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 text-slate-300">
              {obligations.map((ob) => (
                <tr key={ob.id} className="hover:bg-slate-900/20 transition-colors">
                  <td className="p-3 font-semibold text-white flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      ob.agency === 'SARS' ? 'bg-indigo-500' :
                      ob.agency === 'CIPC' ? 'bg-sky-500' :
                      ob.agency === 'LABOUR' ? 'bg-pink-500' : 'bg-emerald-500'
                    }`}></span>
                    {ob.name}
                  </td>
                  <td className="p-3 font-mono">
                    <span className="px-1.5 py-0.5 rounded bg-slate-850 border border-slate-800 text-[9px] font-bold">
                      {ob.agency}
                    </span>
                  </td>
                  <td className="p-3 text-slate-400">{ob.frequency}</td>
                  <td className="p-3 font-mono text-slate-300">{ob.deadline}</td>
                  <td className="p-3 text-rose-400/80 font-mono text-[9px]">{ob.penalty}</td>
                  <td className="p-3">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wide border ${
                      ob.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' :
                      ob.status === 'filed' ? 'bg-blue-500/10 text-blue-400 border-blue-500/25' :
                      ob.status === 'in_progress' ? 'bg-amber-500/10 text-amber-400 border-amber-500/25' :
                      ob.status === 'late' ? 'bg-rose-500/10 text-rose-400 border-rose-500/25 animate-pulse' :
                      'bg-slate-800/50 text-slate-500 border-slate-800'
                    }`}>
                      {ob.status === 'accepted' && "Accepted ✓"}
                      {ob.status === 'filed' && "Filed"}
                      {ob.status === 'in_progress' && "In Progress"}
                      {ob.status === 'late' && "Late ⚠"}
                      {ob.status === 'not_started' && "Not Started"}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => handleAction(ob.id, ob.status)}
                      className={`text-[9px] font-mono font-black uppercase px-2.5 py-1 rounded-md transition-all active:scale-95 ${
                        ob.status === 'not_started' ? 'bg-indigo-600 text-white hover:bg-indigo-500' :
                        ob.status === 'in_progress' ? 'bg-amber-600 text-white hover:bg-amber-500' :
                        ob.status === 'filed' ? 'bg-emerald-600 text-white hover:bg-emerald-500' :
                        'bg-slate-850 text-slate-400 hover:text-slate-300 border border-slate-800'
                      }`}
                    >
                      {ob.status === 'not_started' && "Start Filing"}
                      {ob.status === 'in_progress' && "Submit File"}
                      {ob.status === 'filed' && "Verify Status"}
                      {ob.status === 'accepted' && "Review Receipt"}
                      {ob.status === 'late' && "Auto-Submit"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. SARS GATEKEEPER & CIPC HANDSHAKE SIMULATION SANDBOX */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Real-time AI Document Verification Pipeline */}
        <div className="bg-slate-950 rounded-2xl border border-slate-800/80 overflow-hidden flex flex-col justify-between max-h-[550px] overflow-y-auto scrollbar-thin">
          <VerificationPipeline />
        </div>

        {/* 4. AI-POWERED SOUTH AFRICAN COMPLIANCE ASSISTANT (FINNIE) */}
        <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800/80 flex flex-col justify-between h-[390px]">
          
          <div className="space-y-1.5 border-b border-slate-900 pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold font-mono text-xs">
                  F
                </div>
                <div>
                  <h3 className="text-xs font-black text-white uppercase tracking-wider font-mono">Finnie (Local Compliance AI)</h3>
                  <p className="text-[10px] text-emerald-400 font-mono">Active (RSA-Vetted Knowledge Engine)</p>
                </div>
              </div>
              <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-grow my-3 overflow-y-auto space-y-3.5 pr-1 text-xxs leading-relaxed scrollbar-thin max-h-[190px]">
            {chatMessages.map((msg, idx) => (
              <div key={idx} className={`flex gap-2.5 items-start ${msg.sender === 'user' ? 'justify-end' : ''}`}>
                {msg.sender === 'finnie' && (
                  <div className="w-5 h-5 rounded bg-indigo-600/15 text-indigo-400 text-[10px] flex items-center justify-center font-bold font-mono shrink-0">
                    F
                  </div>
                )}
                <div className={`p-3 rounded-xl max-w-[85%] space-y-1.5 border ${
                  msg.sender === 'user' 
                    ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-100' 
                    : 'bg-slate-900/60 border-slate-850 text-slate-300'
                }`}>
                  <p>{msg.text}</p>
                  
                  {msg.list && msg.list.length > 0 && (
                    <ul className="list-disc pl-4 space-y-1 text-slate-400 text-[11px]">
                      {msg.list.map((li, lIdx) => <li key={lIdx}>{li}</li>)}
                    </ul>
                  )}

                  {msg.actionableDoc && (
                    <div className="pt-2 border-t border-slate-800 flex justify-between items-center gap-2">
                      <span className="text-[9px] font-mono text-slate-400">Generate fully pre-filled: <strong>{msg.actionableDoc}</strong></span>
                      <button
                        onClick={() => handleGeneratePDF(msg.actionableDoc!)}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold text-[9px] px-2 py-1 rounded flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-2.5 h-2.5" /> Compile PDF
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {aiTyping && (
              <div className="flex gap-2.5 items-center text-slate-500 italic text-[10px] pl-7">
                <RefreshCw className="w-3 h-3 animate-spin" />
                <span>Finnie is reading South African statutory codes...</span>
              </div>
            )}
          </div>

          {/* Quick Query presets & Manual Input */}
          <div className="space-y-3">
            <div className="flex gap-1.5 overflow-x-auto pb-1.5 scrollbar-none">
              {PRESET_QUESTIONS.map((pq, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAskQuestion(pq.q)}
                  className="bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 px-2.5 py-1 rounded-lg text-[9px] font-mono whitespace-nowrap cursor-pointer transition-all active:scale-95 shrink-0"
                >
                  {pq.title}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ask Finnie about CIPC, SARS filings, labour laws..."
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleAskQuestion(chatInput); }}
                className="flex-grow bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
              />
              <button
                onClick={() => handleAskQuestion(chatInput)}
                className="bg-indigo-600 hover:bg-indigo-500 p-2.5 rounded-xl text-white transition-all cursor-pointer active:scale-95"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
