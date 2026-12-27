// src/components/dashboard/widgets/TrainingWidget.tsx
import React from 'react';
import { BookOpen, GraduationCap } from 'lucide-react';
import { Card } from '../../ui/Card';

interface WidgetProps {
  onAction?: (actionName: string) => void;
}

export function TrainingWidget({ onAction }: WidgetProps) {
  return (
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Learn Academy</span>
          <BookOpen className="w-4 h-4 text-indigo-400" />
        </div>

        <div className="space-y-1">
          <span className="text-xxs text-slate-500 uppercase font-mono block">Enrolled Courses</span>
          <span className="text-3xl font-black text-slate-100 block">2 Programs</span>
        </div>

        <p className="text-xxs text-slate-400 mt-2">
          Increase your Trust Score and match for larger supplier contracts by completing financial and corporate compliance masterclasses.
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-indigo-400 font-semibold flex items-center gap-1">
          <GraduationCap className="w-3.5 h-3.5" /> Next: Basic Bookkeeping
        </span>
        {onAction && (
          <button 
            onClick={() => onAction('view_academy')}
            className="text-[10px] font-mono text-indigo-400 hover:text-slate-100 transition"
          >
            Study →
          </button>
        )}
      </div>
    </Card>
  );
}

export default TrainingWidget;
