// src/components/dashboard/widgets/FundingStatusWidget.tsx
import React from 'react';
import { Coins, HelpCircle, CheckCircle } from 'lucide-react';
import { BusinessInfo } from '../../../types';
import { Card } from '../../ui/Card';

interface WidgetProps {
  businessInfo?: BusinessInfo;
  onAction?: (actionName: string) => void;
}

export function FundingStatusWidget({ businessInfo, onAction }: WidgetProps) {
  const readinessScore = businessInfo?.trustScore ? Math.min(100, Math.round((businessInfo.trustScore / 950) * 100)) : 72;

  return (
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Funding Insights</span>
          <Coins className="w-4 h-4 text-indigo-400" />
        </div>

        <div className="mb-2">
          <span className="text-xxs text-slate-400 uppercase font-black block">Readiness Match Rate</span>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex-1 bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
              <div 
                className="bg-indigo-500 h-full rounded-full" 
                style={{ width: `${readinessScore}%` }}
              />
            </div>
            <span className="text-sm font-black text-slate-100 font-mono shrink-0">{readinessScore}%</span>
          </div>
        </div>

        <p className="text-xxs text-slate-400 mt-2">
          Your credit readiness score is based on recent transactions and verification status. Complete 1 more task to hit 85% readiness!
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-slate-400">Matched opportunities: <strong>4</strong></span>
        {onAction && (
          <button 
            onClick={() => onAction('view_funding')}
            className="text-[10px] font-mono text-indigo-400 hover:text-slate-100 transition"
          >
            Apply Now →
          </button>
        )}
      </div>
    </Card>
  );
}

export default FundingStatusWidget;
