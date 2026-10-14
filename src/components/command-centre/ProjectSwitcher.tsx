import React, { useState } from 'react';
import { ChevronDown, Briefcase, Check, Building, Sparkles } from 'lucide-react';

export interface ProjectSwitcherProps {
  currentProject: string;
  onProjectChange: (project: string) => void;
}

export const PROJECTS = [
  {
    id: 'smme411',
    name: 'SMME411 SuperApp',
    organization: 'National Township Platform',
    badge: 'Core Engine',
    color: 'emerald',
    icon: '🇿🇦'
  },
  {
    id: 'hipcastle',
    name: 'Hipcastle Agency',
    organization: 'Digital Brand & B2B Solutions',
    badge: 'Agency In-a-Box',
    color: 'indigo',
    icon: '🏰'
  },
  {
    id: 'kasi_growth',
    name: 'Kasi Enterprise Fund',
    organization: 'Township SME Acceleration',
    badge: 'Financing & Grants',
    color: 'amber',
    icon: '📈'
  }
];

export function ProjectSwitcher({ currentProject, onProjectChange }: ProjectSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);

  const selected = PROJECTS.find(p => p.id === currentProject) || PROJECTS[0];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-3.5 py-2 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700 rounded-xl transition-all cursor-pointer text-left"
      >
        <span className="text-xl shrink-0">{selected.icon}</span>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{selected.name}</span>
            <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">
              {selected.badge}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-none mt-0.5">
            {selected.organization}
          </p>
        </div>
        <ChevronDown className={`w-4 h-4 text-slate-400 ml-1 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 mt-2 w-72 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                Switch Operational Project
              </p>
            </div>
            <div className="p-1 space-y-1">
              {PROJECTS.map((proj) => {
                const isCurrent = proj.id === currentProject;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => {
                      onProjectChange(proj.id);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-lg text-left transition-all ${
                      isCurrent
                        ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-200 font-semibold'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-lg">{proj.icon}</span>
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          {proj.name}
                        </div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          {proj.organization}
                        </div>
                      </div>
                    </div>
                    {isCurrent && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
