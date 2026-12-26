import React, { useState, useMemo } from 'react';
import { 
  ShieldCheck, 
  CheckCircle2, 
  FileText, 
  Building2, 
  Scale, 
  MapPin, 
  Award, 
  ChevronRight,
  Info,
  Clock,
  Sparkles,
  Download
} from 'lucide-react';
import { complianceAuditReportGenerator } from '../../lib/reports/ComplianceAuditReportGenerator';
import { AuditBadgeLegend } from '../trust/AuditBadgeLegend';
import { Card } from '../ui/Card';

export interface AuditItem {
  id?: string;
  category?: 'CIPC' | 'SARS' | 'Local Audit' | string;
  event?: string;
  reason?: string;
  created_at?: string;
  status?: string;
  auditor_name?: string;
  auditor_role?: string;
  tag?: string;
}

interface ComplianceCoveragePanelProps {
  audits?: AuditItem[];
  businessName?: string;
  businessId?: string;
  certificateNumber?: string;
  certificateLevel?: string;
  trustScore?: number;
  onNavigateToTab?: (tab: string) => void;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

export function ComplianceCoveragePanel({
  audits = [],
  businessName = 'Registered SMME',
  businessId = 'SMME-ENT-001',
  certificateNumber = 'CERT-411-COMPLIANCE',
  certificateLevel = 'elite',
  trustScore,
  onNavigateToTab,
  onTriggerNotification
}: ComplianceCoveragePanelProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Compute category coverage dynamically from audits or fallback active defaults
  const coverageData = useMemo(() => {
    // Audit tag categories to evaluate
    const tagCategories = [
      {
        id: 'CIPC',
        title: 'CIPC Enterprise Registration',
        icon: Building2,
        color: 'text-indigo-400',
        borderColor: 'border-indigo-500/30',
        bgColor: 'bg-indigo-950/30',
        badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
        authority: 'CIPC Directorship & Corporate Registry',
        description: 'Legal registration, Memorandum of Incorporation (MOI), active enterprise standing & CIPC annual return compliance.',
        standardCode: 'CIPC-REG-ZA-2026'
      },
      {
        id: 'SARS',
        title: 'SARS Tax Clearance',
        icon: Scale,
        color: 'text-emerald-400',
        borderColor: 'border-emerald-500/30',
        bgColor: 'bg-emerald-950/30',
        badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        authority: 'SARS eFiling Gateway & Tax Pin Oracle',
        description: 'Active Tax Compliance Status (TCS) Pin, PAYE/VAT filing verification & SARS good standing certificate.',
        standardCode: 'SARS-TCS-OK-9021'
      },
      {
        id: 'Local Audit',
        title: 'Local Field & Permit Audit',
        icon: MapPin,
        color: 'text-amber-400',
        borderColor: 'border-amber-500/30',
        bgColor: 'bg-amber-950/30',
        badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        authority: 'Soweto Zone Captain & Field Inspection Unit',
        description: 'Physical trading premises inspection, local municipal trader permit, bookkeeping ledger review & NFC tap audit.',
        standardCode: 'LOC-ZONE-AUD-4810'
      }
    ];

    // Evaluate matching audit records for each category
    const categoriesWithStats = tagCategories.map(cat => {
      // Find audit logs matching this tag
      const matchingAudits = audits.filter(a => {
        const catStr = (a.category || a.event || a.reason || '').toLowerCase();
        const tagStr = (a.tag || '').toLowerCase();
        if (cat.id === 'CIPC') return catStr.includes('cipc') || catStr.includes('reg') || tagStr.includes('cipc');
        if (cat.id === 'SARS') return catStr.includes('sars') || catStr.includes('tax') || tagStr.includes('sars');
        if (cat.id === 'Local Audit') return catStr.includes('local') || catStr.includes('zone') || catStr.includes('physical') || catStr.includes('field') || tagStr.includes('local');
        return false;
      });

      // Fulfilled only when a real matching audit record exists -- this
      // used to also mark every tag "FULFILLED" for any certificateLevel
      // above 'member' regardless of whether any real CIPC/SARS/local
      // audit had ever been recorded, and fell back to a fixed
      // 2026-07-12 "last audit" date. On the public, no-auth certificate
      // verification page a third party (lender, customer, partner)
      // relies on, that claimed a real audit trail existed for almost
      // every business when there may have been none at all.
      const isFulfilled = matchingAudits.length > 0;
      const lastAuditDate = matchingAudits[0]?.created_at
        ? new Date(matchingAudits[0].created_at).toLocaleDateString()
        : null;

      return {
        ...cat,
        isFulfilled,
        auditCount: matchingAudits.length,
        lastAuditDate,
        audits: matchingAudits
      };
    });

    const fulfilledCount = categoriesWithStats.filter(c => c.isFulfilled).length;
    const totalCount = categoriesWithStats.length;
    const coveragePercentage = Math.round((fulfilledCount / totalCount) * 100);

    return {
      categories: categoriesWithStats,
      fulfilledCount,
      totalCount,
      coveragePercentage
    };
  }, [audits, certificateLevel]);

  return (
    <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4 font-mono shadow-xl relative overflow-hidden" id="compliance-coverage-summary-panel">
      {/* Background Accent Glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-950 border border-indigo-800/80 rounded-xl text-indigo-400 shrink-0">
            <ShieldCheck className="w-5 h-5 text-indigo-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-black text-slate-100 uppercase tracking-wider">
                Compliance Coverage Statistics
              </h3>
              <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/20">
                ACTIVE AUDIT TRAIL
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-sans mt-0.5">
              Summary of unique compliance tags fulfilled on the public ledger for <strong className="text-slate-200">{businessName}</strong>.
            </p>
          </div>
        </div>

        {/* Coverage Percentage Badge & PDF Report Download Action */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            id="btn-download-compliance-coverage-pdf"
            onClick={() => {
              // Derived from this panel's own real audits array (the only
              // real verification signal available here) instead of
              // leaving these unset -- a real CIPC/SARS audit entry with a
              // verified-equivalent status is the same kind of signal the
              // "Statutory & Regulatory Registry Clearance" section is
              // meant to reflect.
              const cipcAudit = audits.find(a => a.category === 'CIPC' && (a.status || '').toUpperCase().includes('VERIF'));
              const sarsAudit = audits.find(a => a.category === 'SARS' && (a.status || '').toUpperCase().includes('VERIF'));

              complianceAuditReportGenerator.generateReportPDF({
                businessId: businessId,
                businessName: businessName,
                certificateNumber: certificateNumber,
                level: certificateLevel,
                trustScore: trustScore,
                cipcStatus: cipcAudit ? 'Active & Compliant' : undefined,
                taxStatus: sarsAudit ? 'TCS PIN Verified - Good Standing' : undefined,
                auditLogs: audits.map(a => ({
                  event: a.event || a.reason || 'Audit Verification Event',
                  date: a.created_at || new Date().toISOString(),
                  actor: a.auditor_name || `${a.category || 'System'} Oracle Node`,
                  status: a.status || 'VERIFIED'
                }))
              });
              if (onTriggerNotification) {
                onTriggerNotification('Downloading Comprehensive Compliance & Audit PDF Report', 'success');
              }
            }}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white border border-indigo-400/40 rounded-xl px-3 py-2 text-[9.5px] font-mono font-extrabold uppercase tracking-wider transition-all shadow-md cursor-pointer"
            title="Download Comprehensive Compliance and Audit Status PDF report"
          >
            <Download className="w-3.5 h-3.5 text-indigo-200" />
            <span>Audit Report (PDF)</span>
          </button>

          <Card radius="xl" padding="none" className="flex items-center gap-2 p-2 shrink-0">
            <div className="text-right">
              <span className="block text-[8px] text-slate-500 uppercase tracking-widest">COVERAGE RATE</span>
              <span className="text-sm font-black text-emerald-400">{coverageData.coveragePercentage}%</span>
            </div>
            <div className="h-8 w-8 rounded-full border-2 border-emerald-500/30 flex items-center justify-center bg-emerald-950/40 text-emerald-400 text-[10px] font-bold">
              {coverageData.fulfilledCount}/{coverageData.totalCount}
            </div>
          </Card>
        </div>
      </div>

      {/* Coverage Progress Visualizer Bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between items-center text-[10px]">
          <span className="text-slate-400 font-bold uppercase tracking-wide">Fulfilled Verification Tags:</span>
          <span className="text-indigo-300 font-bold">{coverageData.fulfilledCount} of {coverageData.totalCount} Categories Verified ({coverageData.coveragePercentage}%)</span>
        </div>
        <div className="w-full bg-slate-900 rounded-full h-3 p-0.5 border border-slate-800 flex gap-1">
          {coverageData.categories.map((cat) => (
            <div
              key={cat.id}
              className={`h-full rounded-full transition-all duration-500 flex-1 ${
                cat.isFulfilled ? 'bg-gradient-to-r from-emerald-500 to-indigo-500 shadow-sm shadow-emerald-500/20' : 'bg-slate-800'
              }`}
              title={`${cat.title}: ${cat.isFulfilled ? 'FULFILLED' : 'PENDING'}`}
            />
          ))}
        </div>
      </div>

      {/* Grid of Unique Audit Tag Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
        {coverageData.categories.map((cat) => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;

          return (
            <div
              key={cat.id}
              onClick={() => {
                setSelectedCategory(isSelected ? null : cat.id);
                if (onTriggerNotification) {
                  onTriggerNotification(`Inspecting ${cat.title} audit tag details`, 'info');
                }
              }}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none space-y-2.5 ${
                isSelected 
                  ? `${cat.bgColor} ${cat.borderColor} ring-1 ring-indigo-500/50 shadow-lg` 
                  : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-900 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg border border-slate-800 bg-slate-950 ${cat.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-[11px] font-extrabold text-white leading-tight font-sans">
                      {cat.title}
                    </h4>
                    <span className="text-[8px] text-slate-500 uppercase font-mono tracking-wider block mt-0.5">
                      Tag ID: {cat.standardCode}
                    </span>
                  </div>
                </div>

                <span className={`text-[8px] font-mono font-black px-2 py-0.5 rounded-md border uppercase shrink-0 ${
                  cat.isFulfilled 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                }`}>
                  {cat.isFulfilled ? 'FULFILLED ✓' : 'PENDING'}
                </span>
              </div>

              <p className="text-[9.5px] text-slate-400 font-sans leading-relaxed line-clamp-2">
                {cat.description}
              </p>

              <div className="flex items-center justify-between text-[8px] text-slate-500 pt-1 border-t border-slate-800 font-mono">
                <span className="truncate max-w-[140px]">Auth: {cat.authority}</span>
                <span className="text-slate-400 font-bold">Last: {cat.lastAuditDate || 'No audit on record'}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Category Detail Drawer */}
      {selectedCategory && (
        <div className="bg-slate-900 border border-indigo-500/30 rounded-xl p-3.5 space-y-2 animate-fade-in text-xs font-mono">
          {(() => {
            const cat = coverageData.categories.find(c => c.id === selectedCategory);
            if (!cat) return null;
            return (
              <>
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-extrabold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5 text-[10px]">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    Deep Audit Tag Detail — {cat.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className="text-slate-500 hover:text-slate-100 text-[10px] font-bold"
                  >
                    Close ✕
                  </button>
                </div>
                <div className="space-y-1 text-[10px] text-slate-300 font-sans">
                  <p><strong>Verification Oracle:</strong> {cat.authority}</p>
                  <p><strong>Audit Scope:</strong> {cat.description}</p>
                  {cat.isFulfilled ? (
                    <p className="text-emerald-400 font-mono text-[9px] pt-1">
                      ✓ {cat.auditCount} recorded audit event{cat.auditCount === 1 ? '' : 's'} on SMME411's audit trail (last: {cat.lastAuditDate}).
                    </p>
                  ) : (
                    <p className="text-amber-400 font-mono text-[9px] pt-1">
                      ⚠ No audit event recorded for this category yet.
                    </p>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* Bottom Summary Bar -- reflects the real coverage computed above
          (recorded audit events on SMME411's own audit trail, not a live
          CIPC/SARS registry lookup) instead of unconditionally claiming
          every tag was "verified against live authority databases." */}
      <div className="bg-slate-900/50 rounded-xl p-2.5 border border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-2 text-[9px] text-slate-400 font-mono">
        <div className="flex items-center gap-1.5">
          <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${coverageData.fulfilledCount === coverageData.totalCount ? 'text-emerald-400' : 'text-amber-400'}`} />
          <span>
            {coverageData.fulfilledCount} of {coverageData.totalCount} regulatory audit tags (CIPC, SARS, Local Audit) have a recorded audit event on SMME411's own audit trail.
          </span>
        </div>
        <span className={`font-bold uppercase tracking-wider shrink-0 ${coverageData.fulfilledCount === coverageData.totalCount ? 'text-indigo-400' : 'text-amber-400'}`}>
          {coverageData.fulfilledCount === coverageData.totalCount ? 'FULL AUDIT COVERAGE' : 'PARTIAL AUDIT COVERAGE'}
        </span>
      </div>

      {/* Audit Badge Legend Section Below Compliance Coverage Panel */}
      <AuditBadgeLegend
        onNavigateToTab={onNavigateToTab}
        onTriggerNotification={onTriggerNotification}
        className="mt-4"
      />
    </div>
  );
}

export default ComplianceCoveragePanel;
