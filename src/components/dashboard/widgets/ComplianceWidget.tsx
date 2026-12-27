// src/components/dashboard/widgets/ComplianceWidget.tsx
import React from 'react';
import { ClipboardCheck, Building2, FileCheck } from 'lucide-react';
import { Card } from '../../ui/Card';
import { BusinessInfo } from '../../../types';
import { ComplianceStatusBadge } from '../../compliance/ComplianceStatusBadge';
import { StatusBadge } from '../../ui/StatusBadge';
import { isCipcVerified as checkCipcVerified, isSarsActive as checkSarsActive } from '../../../lib/compliance/complianceStatus';

interface WidgetProps {
  businessInfo?: BusinessInfo;
  onAction?: (actionName: string) => void;
}

export function ComplianceWidget({ businessInfo, onAction }: WidgetProps) {
  const cipcNum = businessInfo?.cipcNumber;
  const isCipcVerified = checkCipcVerified(businessInfo);

  const sarsNum = businessInfo?.sarsNumber;
  const isSarsActive = checkSarsActive(businessInfo);

  return (
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between font-sans">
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
          <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex items-center justify-between text-xxs">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-slate-300 font-medium">CIPC Registration</span>
            </div>
            {isCipcVerified ? (
              <StatusBadge tone="success" size="xs" label={cipcNum && cipcNum !== 'None' ? cipcNum : 'VERIFIED'} />
            ) : (
              <StatusBadge tone="error" size="xs" label="UNREGISTERED" />
            )}
          </div>

          {/* SARS Item */}
          <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex items-center justify-between text-xxs">
            <div className="flex items-center gap-1.5">
              <FileCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-slate-300 font-medium">SARS Tax Pin</span>
            </div>
            {isSarsActive ? (
              <StatusBadge tone="success" size="xs" label={sarsNum ? sarsNum : 'ACTIVE'} />
            ) : (
              <StatusBadge tone="error" size="xs" label="INACTIVE" />
            )}
          </div>

          {/* B-BBEE Item */}
          <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex items-center justify-between text-xxs">
            <span className="text-slate-400 pl-5">B-BBEE Recognition</span>
            <span className="text-slate-100 font-mono font-bold">{businessInfo?.beeLevel || 'Not Rated'}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-slate-400">Max Trust Score boost: <strong className="text-indigo-400">+100 pts</strong> (compliance component)</span>
        {onAction && (
          <button 
            onClick={() => onAction('view_compliance')}
            className="text-[10px] font-mono font-bold text-indigo-400 hover:text-slate-100 transition cursor-pointer"
          >
            Manage Records →
          </button>
        )}
      </div>
    </Card>
  );
}

export default ComplianceWidget;
