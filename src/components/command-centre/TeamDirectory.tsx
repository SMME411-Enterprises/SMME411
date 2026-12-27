import React from 'react';
import { UserCheck, ShieldCheck, Mail, Phone, CheckCircle2 } from 'lucide-react';
import { Card } from '../ui/Card';

export interface TeamMember {
  id: number | string;
  name: string;
  role: string;
  department: string;
  tasks: { total: number; completed: number };
  status: 'online' | 'busy' | 'offline' | string;
  email?: string;
  phone?: string;
}

export interface TeamDirectoryProps {
  members: TeamMember[];
}

export function TeamDirectory({ members }: TeamDirectoryProps) {
  return (
    <Card radius="xl" padding="none" className="shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-bold text-base text-slate-100">Active Team Directory</h3>
          <p className="text-xs text-slate-500">Roles, department ownership & task velocity</p>
        </div>
        <span className="text-xs font-mono font-bold px-2 py-1 rounded bg-slate-800 text-slate-300">
          {members.length} Members
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {members.map((m) => {
          const completionRate = Math.round((m.tasks.completed / m.tasks.total) * 100) || 0;
          return (
            <div
              key={m.id}
              className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-sm flex items-center justify-center">
                      {m.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <span
                      className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-slate-900 light:ring-white ${
                        m.status === 'online'
                          ? 'bg-emerald-500'
                          : m.status === 'busy'
                          ? 'bg-amber-500'
                          : 'bg-slate-400'
                      }`}
                    />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-100">{m.name}</h4>
                    <p className="text-[11px] text-slate-500 font-medium">{m.role} • {m.department}</p>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded capitalize ${
                    m.status === 'online'
                      ? 'bg-emerald-950 text-emerald-300 light:bg-emerald-100 light:text-emerald-800'
                      : m.status === 'busy'
                      ? 'bg-amber-950 text-amber-300 light:bg-amber-100 light:text-amber-800'
                      : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {m.status}
                </span>
              </div>

              {/* Progress */}
              <div className="mt-2 pt-2 border-t border-slate-700/50">
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 font-mono">
                  <span>Task Velocity ({m.tasks.completed}/{m.tasks.total})</span>
                  <span>{completionRate}%</span>
                </div>
                <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full rounded-full" style={{ width: `${completionRate}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
