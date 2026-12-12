// src/components/compliance/ComplianceStatusBadge.tsx
import React, { useState } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ExternalLink, 
  Building2, 
  FileCheck, 
  ChevronRight,
  Info,
  Sparkles,
  HelpCircle
} from 'lucide-react';
import { BusinessInfo } from '../../types';
import { isCipcVerified as checkCipcVerified, isSarsActive as checkSarsActive } from '../../lib/compliance/complianceStatus';

export interface ComplianceStatusBadgeProps {
  businessInfo?: Partial<BusinessInfo>;
  cipcStatus?: string;
  sarsStatus?: string;
  cipcNumber?: string;
  sarsNumber?: string;
  cipcVerified?: boolean;
  sarsActive?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'detailed';
  className?: string;
  onNavigateToCompliance?: () => void;
  showDetailsOnHover?: boolean;
}

export function ComplianceStatusBadge({
  businessInfo,
  cipcStatus: propCipcStatus,
  sarsStatus: propSarsStatus,
  cipcNumber: propCipcNumber,
  sarsNumber: propSarsNumber,
  cipcVerified: propCipcVerified,
  sarsActive: propSarsActive,
  size = 'md',
  className = '',
  onNavigateToCompliance,
  showDetailsOnHover = true
}: ComplianceStatusBadgeProps) {
  const [showPopover, setShowPopover] = useState(false);

  // Extract CIPC information. A business typing any CIPC/SARS number
  // into its own profile, or self-declaring itself "registered"/
  // "VAT registered" during onboarding, used to be enough on its own to
  // flip this badge to "✓ VERIFIED" -- none of that is independently
  // confirmed against CIPC or SARS. Only an explicit verified/active flag,
  // or a status already set to a verified-equivalent value, counts now.
  const cipcNum = propCipcNumber || businessInfo?.cipcNumber || '';
  const cipcStatusVal = (propCipcStatus || businessInfo?.cipcStatus || '').toLowerCase();
  const isCipcVerified = checkCipcVerified(businessInfo, propCipcVerified, propCipcStatus);
  const isCipcPending = cipcStatusVal === 'pending';
  const isCipcExpired = cipcStatusVal === 'expired' || cipcStatusVal === 'deregistered';

  // Extract SARS information
  const sarsNum = propSarsNumber || businessInfo?.sarsNumber || '';
  const sarsStatusVal = (propSarsStatus || businessInfo?.sarsStatus || '').toLowerCase();
  const isSarsActive = checkSarsActive(businessInfo, propSarsActive, propSarsStatus);
  const isSarsPending = sarsStatusVal === 'pending';
  const isSarsExpired = sarsStatusVal === 'non_compliant' || sarsStatusVal === 'expired';

  // Compute Overall Compliance State
  let state: 'full' | 'partial' | 'pending' | 'action_required' = 'action_required';

  if (isCipcVerified && isSarsActive) {
    state = 'full';
  } else if (isCipcPending || isSarsPending) {
    state = 'pending';
  } else if (isCipcVerified || isSarsActive) {
    state = 'partial';
  } else {
    state = 'action_required';
  }

  // Formatting strings
  const getCipcBadgeText = () => {
    if (isCipcVerified) return 'CIPC Verified';
    if (isCipcPending) return 'CIPC Audit Pending';
    if (isCipcExpired) return 'CIPC Expired';
    return 'CIPC Unregistered';
  };

  const getSarsBadgeText = () => {
    if (isSarsActive) return 'SARS Tax Compliant';
    if (isSarsPending) return 'SARS Audit Pending';
    if (isSarsExpired) return 'SARS Non-Compliant';
    return 'SARS Tax Unregistered';
  };

  // Rendering styles for badge container
  const styleConfigs = {
    full: {
      bg: 'bg-emerald-950/80 hover:bg-emerald-900/90',
      border: 'border-emerald-500/50 shadow-emerald-500/10',
      text: 'text-emerald-300',
      pillBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
      icon: <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />,
      label: '100% Fully Compliant',
      sublabel: 'CIPC Registered & SARS Tax Active',
      ping: 'bg-emerald-400'
    },
    partial: {
      bg: 'bg-amber-950/80 hover:bg-amber-900/90',
      border: 'border-amber-500/50 shadow-amber-500/10',
      text: 'text-amber-300',
      pillBg: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
      icon: <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />,
      label: 'Partially Compliant',
      sublabel: isCipcVerified ? 'CIPC Active • SARS Action Required' : 'SARS Active • CIPC Registration Needed',
      ping: 'bg-amber-400'
    },
    pending: {
      bg: 'bg-sky-950/80 hover:bg-sky-900/90',
      border: 'border-sky-500/50 shadow-sky-500/10',
      text: 'text-sky-300',
      pillBg: 'bg-sky-500/15 border-sky-500/30 text-sky-300',
      icon: <Clock className="w-4 h-4 text-sky-400 shrink-0 animate-pulse" />,
      label: 'Audit In Progress',
      sublabel: 'Verification Pending with Authorities',
      ping: 'bg-sky-400 animate-ping'
    },
    action_required: {
      bg: 'bg-slate-900 hover:bg-slate-800',
      border: 'border-rose-500/40 shadow-rose-500/5',
      text: 'text-rose-300',
      pillBg: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
      icon: <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />,
      label: 'Action Required',
      sublabel: 'Informal / Unregistered Entity',
      ping: 'bg-rose-500'
    }
  };

  const config = styleConfigs[state];

  // SMALL BADGE
  if (size === 'sm') {
    return (
      <div className="relative inline-block">
        <button
          type="button"
          onClick={() => {
            setShowPopover(!showPopover);
            if (onNavigateToCompliance) onNavigateToCompliance();
          }}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xxs font-mono font-bold tracking-tight transition-all shadow-md cursor-pointer ${config.bg} ${config.border} ${config.text} ${className}`}
          title="Click to view detailed CIPC & SARS compliance status"
        >
          <span className="relative flex h-2 w-2">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${config.ping}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${config.ping}`}></span>
          </span>
          {config.icon}
          <span>{config.label}</span>
        </button>
      </div>
    );
  }

  // DETAILED CARD VARIANT
  if (size === 'detailed') {
    return (
      <div className={`bg-slate-900 border ${config.border} rounded-2xl p-5 shadow-xl relative overflow-hidden font-sans space-y-4 ${className}`}>
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />

        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-xl border ${config.pillBg}`}>
              {config.icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase text-slate-100 tracking-wide">{config.label}</span>
                <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full border font-bold ${config.pillBg}`}>
                  {state === 'full' ? 'VERIFIED' : state === 'partial' ? 'PARTIAL' : 'INCOMPLETE'}
                </span>
              </div>
              <p className="text-xxs text-slate-400">{config.sublabel}</p>
            </div>
          </div>

          {onNavigateToCompliance && (
            <button
              onClick={onNavigateToCompliance}
              className="inline-flex items-center gap-1 text-xxs font-mono font-bold text-indigo-400 hover:text-indigo-300 bg-slate-950 hover:bg-slate-800 border border-slate-800 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
            >
              <span>Manage</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dynamic Fields Breakdown Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {/* CIPC Card */}
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-blue-400" />
                CIPC Registry
              </span>
              {isCipcVerified ? (
                <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                  <CheckCircle2 className="w-3 h-3" /> VERIFIED
                </span>
              ) : isCipcPending ? (
                <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded-md">
                  <Clock className="w-3 h-3" /> PENDING
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-md">
                  <XCircle className="w-3 h-3" /> UNREGISTERED
                </span>
              )}
            </div>
            <div className="text-xs font-mono font-bold text-slate-100 tracking-wide truncate">
              {cipcNum ? cipcNum : <span className="text-slate-500 italic">No Reg # Recorded</span>}
            </div>
            <p className="text-[9px] text-slate-400">
              {isCipcVerified ? 'Official Companies Act director listing active.' : 'Register CIPC to unlock tender readiness and formal bank credit lines.'}
            </p>
          </div>

          {/* SARS Card */}
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase flex items-center gap-1">
                <FileCheck className="w-3.5 h-3.5 text-indigo-400" />
                SARS Tax Pin
              </span>
              {isSarsActive ? (
                <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                  <CheckCircle2 className="w-3 h-3" /> ACTIVE
                </span>
              ) : isSarsPending ? (
                <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded-md">
                  <Clock className="w-3 h-3" /> PENDING
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-md">
                  <XCircle className="w-3 h-3" /> INACTIVE
                </span>
              )}
            </div>
            <div className="text-xs font-mono font-bold text-slate-100 tracking-wide truncate">
              {sarsNum ? sarsNum : <span className="text-slate-500 italic">No Tax Pin Linked</span>}
            </div>
            <p className="text-[9px] text-slate-400">
              {isSarsActive ? 'Tax Compliance Pin verified with SARS eFiling.' : 'Link SARS Pin to clear corporate procurement and municipal vendor requirements.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // STANDARD MEDIUM BADGE (DEFAULT)
  return (
    <div className="relative inline-block text-left font-sans">
      <button
        type="button"
        onClick={() => {
          setShowPopover(!showPopover);
          if (onNavigateToCompliance) onNavigateToCompliance();
        }}
        onMouseEnter={() => showDetailsOnHover && setShowPopover(true)}
        onMouseLeave={() => showDetailsOnHover && setShowPopover(false)}
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-lg cursor-pointer ${config.bg} ${config.border} ${config.text} ${className}`}
        aria-label="Compliance Status Indicator"
      >
        <div className="relative flex h-2.5 w-2.5">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${config.ping}`}></span>
          <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${config.ping}`}></span>
        </div>
        {config.icon}
        <div className="flex flex-col text-left">
          <span className="font-mono font-black text-xxs tracking-wider uppercase">{config.label}</span>
          <span className="text-[9px] opacity-80 font-mono font-normal hidden sm:inline">{getCipcBadgeText()} • {getSarsBadgeText()}</span>
        </div>
      </button>

      {/* Popover Card */}
      {showPopover && (
        <div 
          className="absolute top-full left-0 mt-2 w-72 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-2xl z-[200] space-y-3 animate-fade-in font-sans"
          onMouseEnter={() => setShowPopover(true)}
          onMouseLeave={() => setShowPopover(false)}
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-xs font-black text-slate-100 uppercase font-mono">Dynamic Compliance Status</span>
            </div>
            <span className={`text-[8px] font-mono font-bold px-2 py-0.5 rounded ${config.pillBg}`}>
              {state.toUpperCase()}
            </span>
          </div>

          <div className="space-y-2 text-xxs">
            {/* CIPC Row */}
            <div className="bg-slate-950 p-2 rounded-xl border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-slate-300 font-bold">CIPC Status</span>
              </div>
              <span className={`font-mono font-bold ${isCipcVerified ? 'text-emerald-400' : isCipcPending ? 'text-sky-400' : 'text-rose-400'}`}>
                {getCipcBadgeText()}
              </span>
            </div>

            {/* SARS Row */}
            <div className="bg-slate-950 p-2 rounded-xl border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <FileCheck className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-slate-300 font-bold">SARS Tax Status</span>
              </div>
              <span className={`font-mono font-bold ${isSarsActive ? 'text-emerald-400' : isSarsPending ? 'text-sky-400' : 'text-rose-400'}`}>
                {getSarsBadgeText()}
              </span>
            </div>
          </div>

          <p className="text-[9px] text-slate-400 leading-normal">
            Reflects this business's last saved CIPC & SARS verification status, not a live registry lookup.
          </p>

          {onNavigateToCompliance && (
            <button
              type="button"
              onClick={onNavigateToCompliance}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xxs rounded-xl transition-all uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>Manage Compliance Hub</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default ComplianceStatusBadge;
