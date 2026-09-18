// src/components/dashboard/widgets/ComplianceWidget.tsx
import React from 'react';
import { ClipboardCheck, Building2, FileCheck } from 'lucide-react';
import { BusinessInfo } from '../../../types';
import { ComplianceStatusBadge } from '../../compliance/ComplianceStatusBadge';

interface WidgetProps {
  businessInfo?: BusinessInfo;
  onAction?: (actionName: string) => void;
}

export function ComplianceWidget({ businessInfo, onAction }: WidgetProps) {
  const cipcNum = businessInfo?.cipcNumber;
  const isCipcVerified = businessInfo?.cipc_verified ?? (businessInfo?.registered || (!!cipcNum && cipcNum !== 'None' && cipcNum.length > 3));

  const sarsNum = businessInfo?.sarsNumber;
  const isSarsActive = businessInfo?.sars_active ?? (businessInfo?.vatRegistered || (!!sarsNum && sarsNum.length > 3));

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg h-full flex flex-col justify-between font-sans">
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Compliance Status</span>
          <ClipboardCheck className="w-4 h-4 text-indigo-400" />
        </div>

        <div className="mb-4">
          <ComplianceStatusBadge 
            businessInfo={businessInfo} 
            size="md"
            className="w-full justify-between"
            onNavigateToCompliance={() => onAction && onAction('view_compliance')}
          />
        </div>

        <div className="space-y-2">
          {/* CIPC Item */}
          <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-850 flex items-center justify-between text-xxs">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-slate-300 font-medium">CIPC Registration</span>
            </div>
            {isCipcVerified ? (
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-bold">
                {cipcNum && cipcNum !== 'None' ? cipcNum : 'VERIFIED'}
              </span>
            ) : (
              <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded font-mono font-bold">
                UNREGISTERED
              </span>
            )}
          </div>

          {/* SARS Item */}
          <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-850 flex items-center justify-between text-xxs">
            <div className="flex items-center gap-1.5">
              <FileCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-slate-300 font-medium">SARS Tax Pin</span>
            </div>
            {isSarsActive ? (
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-bold">
                {sarsNum ? sarsNum : 'ACTIVE'}
              </span>
            ) : (
              <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded font-mono font-bold">
                INACTIVE
              </span>
            )}
          </div>

          {/* B-BBEE Item */}
          <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-850 flex items-center justify-between text-xxs">
            <span className="text-slate-400 pl-5">B-BBEE Recognition</span>
            <span className="text-white font-mono font-bold">{businessInfo?.beeLevel || 'Level 1 B-BBEE'}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-850 flex items-center justify-between">
        <span className="text-[10px] text-slate-400">Trust Score boost: <strong className="text-indigo-400">+250 pts</strong></span>
        {onAction && (
          <button 
            onClick={() => onAction('view_compliance')}
            className="text-[10px] font-mono font-bold text-indigo-400 hover:text-white transition cursor-pointer"
          >
            Manage Records →
          </button>
        )}
      </div>
    </div>
  );
}

export default ComplianceWidget;
