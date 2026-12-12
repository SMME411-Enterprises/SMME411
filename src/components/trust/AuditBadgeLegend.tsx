import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  ShieldCheck, 
  HelpCircle, 
  ChevronDown, 
  ChevronUp, 
  FileText, 
  Building2, 
  Scale, 
  MapPin, 
  Sparkles,
  ArrowRight
} from 'lucide-react';

interface AuditBadgeLegendProps {
  onNavigateToTab?: (tab: string) => void;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
  className?: string;
}

export function AuditBadgeLegend({
  onNavigateToTab,
  onTriggerNotification,
  className = ''
}: AuditBadgeLegendProps) {
  const [expandedBadge, setExpandedBadge] = useState<string | null>(null);

  const badgeDefinitions = [
    {
      id: 'green',
      status: 'FULFILLED / VERIFIED',
      labelColor: 'text-emerald-400',
      bgColor: 'bg-emerald-950/40',
      borderColor: 'border-emerald-500/40',
      badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
      dotColor: 'bg-emerald-400',
      shortDesc: 'Fully authenticated & cryptographically verified by authority registers (CIPC, SARS, Municipal Permits).',
      details: {
        whatItMeans: 'All legal registration papers, active Tax Compliance Status (TCS) pins, and physical site inspections have been checked against official databases.',
        documentsNeeded: 'CIPC Certificate of Incorporation (COR14.3), SARS Tax Pin, Zone Captain On-site Verification Report.',
        ownerAction: 'No action required. Maintaining valid credentials ensures ongoing verified status.',
        resolutionTime: 'Instant / Active',
        targetTab: 'compliance'
      }
    },
    {
      id: 'orange',
      status: 'PENDING / IN REVIEW',
      labelColor: 'text-amber-400',
      bgColor: 'bg-amber-950/40',
      borderColor: 'border-amber-500/40',
      badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      icon: <Clock className="w-4 h-4 text-amber-400 shrink-0" />,
      dotColor: 'bg-amber-400 animate-ping',
      shortDesc: 'Submitted paperwork or local site audit is under active verification review by SMME411 Zone Captains.',
      details: {
        whatItMeans: 'Your audit paperwork has been uploaded to the SMME411 ledger. Our automated verification oracle or field team is validating the records.',
        documentsNeeded: 'Pending municipal trader permit renewal, recent utility bill proof of address, or bank statement verification.',
        ownerAction: 'Allow 24–48 hours for automated oracle verification, or upload missing proof documents.',
        resolutionTime: '24–48 Hours',
        targetTab: 'compliance'
      }
    },
    {
      id: 'red',
      status: 'ATTENTION NEEDED / EXPIRED',
      labelColor: 'text-rose-400',
      bgColor: 'bg-rose-950/40',
      borderColor: 'border-rose-500/40',
      badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
      icon: <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />,
      dotColor: 'bg-rose-500',
      shortDesc: 'Compliance gap detected (e.g., expired Tax Pin, missing MOI, or unverified physical trading location).',
      details: {
        whatItMeans: 'A required regulatory document is missing, expired, or failed cryptographic verification checks.',
        documentsNeeded: 'Updated SARS TCS Pin, CIPC Annual Return Proof, or Updated Lease Agreement.',
        ownerAction: 'Immediate action required! Upload valid documentation to prevent a deduction in your Trust Score.',
        resolutionTime: 'Action Required (Urgent)',
        targetTab: 'my_passport'
      }
    },
    {
      id: 'blue',
      status: 'PREMIUM / ADVANCED ACCREDITATION',
      labelColor: 'text-indigo-400',
      bgColor: 'bg-indigo-950/40',
      borderColor: 'border-indigo-500/40',
      badgeClass: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
      icon: <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />,
      dotColor: 'bg-indigo-400',
      shortDesc: 'Voluntary high-tier accreditation (e.g., B-BBEE Level 1, ISO 9001, ESG Rating) for B2B funding matching.',
      details: {
        whatItMeans: 'Advanced corporate badges earned through superior compliance, certified supply chain standing, and ESG practices.',
        documentsNeeded: 'B-BBEE Sworn Affidavit, ISO Quality Certificate, Auditor General Financial Report.',
        ownerAction: 'Optional upgrade to unlock high-value SEFA, IDC, and corporate supply chain procurement tenders.',
        resolutionTime: 'Unlocks Funding Matching',
        targetTab: 'trust_centre'
      }
    }
  ];

  const toggleExpand = (id: string) => {
    setExpandedBadge(prev => prev === id ? null : id);
  };

  const handleAction = (tab: string, badgeName: string) => {
    if (onNavigateToTab) {
      onNavigateToTab(tab);
    }
    if (onTriggerNotification) {
      onTriggerNotification(`Opening ${badgeName} task module...`, 'info');
    }
  };

  return (
    <div 
      className={`bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4 shadow-xl text-slate-100 ${className}`}
      id="audit-badge-legend-section"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
            <HelpCircle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-black text-slate-100 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <span>Audit Badge Status Guide</span>
              <span className="text-[9px] font-normal text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                Regulatory Legend
              </span>
            </h3>
            <p className="text-[10.5px] text-slate-400 font-sans">
              Quickly understand what each audit badge color means for your enterprise regulatory status.
            </p>
          </div>
        </div>
      </div>

      {/* Grid of Badge Meanings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {badgeDefinitions.map((item) => {
          const isExpanded = expandedBadge === item.id;
          return (
            <div
              key={item.id}
              className={`rounded-xl border transition-all duration-200 ${item.bgColor} ${item.borderColor} p-3.5 space-y-2 relative overflow-hidden group`}
            >
              {/* Badge Header Row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex items-center justify-center">
                    {item.icon}
                  </div>
                  <span className={`text-[10px] font-mono font-black tracking-wider uppercase px-2 py-0.5 rounded-md border ${item.badgeClass}`}>
                    {item.status}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleExpand(item.id)}
                  className="text-[10px] font-mono text-slate-400 hover:text-slate-100 flex items-center gap-1 px-2 py-1 rounded bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition cursor-pointer"
                >
                  <span>{isExpanded ? 'Hide Details' : 'Details'}</span>
                  {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              </div>

              {/* Short Description */}
              <p className="text-[11px] text-slate-300 font-sans leading-relaxed">
                {item.shortDesc}
              </p>

              {/* Expanded Details Drawer */}
              {isExpanded && (
                <div className="pt-2 border-t border-slate-800/80 space-y-2 text-[10px] font-mono text-slate-300 animate-fadeIn">
                  <div className="space-y-1 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                    <p><strong className="text-slate-100">What it Means:</strong> {item.details.whatItMeans}</p>
                    <p><strong className="text-indigo-300">Target Documents:</strong> {item.details.documentsNeeded}</p>
                    <p><strong className="text-emerald-400">Required Action:</strong> {item.details.ownerAction}</p>
                    <div className="flex items-center justify-between pt-1 text-[9px]">
                      <span className="text-slate-400">Est. SLA: <span className="text-amber-400 font-bold">{item.details.resolutionTime}</span></span>
                      <button
                        type="button"
                        onClick={() => handleAction(item.details.targetTab, item.status)}
                        className="text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1 uppercase tracking-wider underline cursor-pointer"
                      >
                        <span>Open Module</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Helpful Tip Box for Small Business Owners */}
      <div className="bg-slate-950/70 border border-slate-800 p-2.5 rounded-xl flex items-center justify-between gap-3 text-[10px] font-mono text-slate-400">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            <strong className="text-slate-200">Owner Tip:</strong> Keep SARS & CIPC badges <span className="text-emerald-400 font-bold">Green</span> to qualify for automatic SEFA micro-grants and township procurement preferences.
          </span>
        </div>
      </div>
    </div>
  );
}

export default AuditBadgeLegend;
