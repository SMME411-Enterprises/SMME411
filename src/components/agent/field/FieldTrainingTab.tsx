// src/components/agent/field/FieldTrainingTab.tsx
import React from 'react';
import { BookOpen, CheckCircle2, Award } from 'lucide-react';

export interface FieldTrainingTabProps {
  completedModules?: string[];
  onCompleteModule?: (id: string) => void;
}

export function FieldTrainingTab({
  completedModules = [],
  onCompleteModule
}: FieldTrainingTabProps) {
  const modules = [
    { id: 'm1', title: 'NFC Smart Passport Issuance', duration: '10 mins', points: 150 },
    { id: 'm2', title: 'CIPC Real-Time Verification', duration: '15 mins', points: 200 },
    { id: 'm3', title: 'Township Merchant Financial Literacy', duration: '20 mins', points: 250 },
    { id: 'm4', title: 'Dispute Resolution & Field Safety', duration: '12 mins', points: 180 },
  ];

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="flex items-center justify-between bg-slate-950 p-4 border border-slate-800 rounded-2xl">
        <div className="flex items-center gap-3">
          <BookOpen className="w-5 h-5 text-indigo-400" />
          <div>
            <h4 className="font-bold text-slate-200">Field Officer Training & Certification</h4>
            <p className="text-[10px] text-slate-400">Master compliance protocols and earn ambassador credentials</p>
          </div>
        </div>
        <span className="text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-3 py-1 rounded-full text-[10px] font-bold">
          Level 2 Ambassador
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {modules.map((m) => {
          const isDone = completedModules.includes(m.id);
          return (
            <div key={m.id} className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
              <div>
                <h5 className="font-bold text-slate-200">{m.title}</h5>
                <p className="text-[10px] text-slate-500 mt-1">{m.duration} • +{m.points} XP</p>
              </div>
              <button
                type="button"
                onClick={() => onCompleteModule?.(m.id)}
                className={`px-3 py-1.5 rounded-lg font-bold text-[10px] cursor-pointer ${
                  isDone
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    : 'bg-indigo-600 text-white hover:bg-indigo-500'
                }`}
              >
                {isDone ? 'Completed ✓' : 'Start Module'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
