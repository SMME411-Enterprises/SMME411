// src/components/dashboard/widgets/TeamWidget.tsx
import React from 'react';
import { Users, Smile } from 'lucide-react';
import { BusinessInfo } from '../../../types';
import { Card } from '../../ui/Card';

interface WidgetProps {
  businessInfo?: BusinessInfo;
  onAction?: (actionName: string) => void;
}

export function TeamWidget({ businessInfo, onAction }: WidgetProps) {
  const staffCount = businessInfo?.employees || 3;

  return (
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Team Profile</span>
          <Users className="w-4 h-4 text-indigo-400" />
        </div>

        <div className="space-y-1">
          <span className="text-xxs text-slate-500 uppercase font-mono block">Active Staff Size</span>
          <span className="text-3xl font-black text-slate-100 block">{staffCount} Employee{staffCount !== 1 ? 's' : ''}</span>
        </div>

        <p className="text-xxs text-slate-400 mt-2">
          Your employment headcount is synchronized to your verified B-BBEE rating and SMME status.
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-slate-400 flex items-center gap-1"><Smile className="w-3.5 h-3.5 text-indigo-400" /> 100% Local Hires</span>
        {onAction && (
          <button 
            onClick={() => onAction('view_passport')}
            className="text-[10px] font-mono text-indigo-400 hover:text-slate-100 transition"
          >
            Manage →
          </button>
        )}
      </div>
    </Card>
  );
}

export default TeamWidget;
