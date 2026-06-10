// src/components/onboarding/PathSelection.tsx
import React from 'react';
import { ShieldCheck, HelpCircle, ArrowRight, Sparkles } from 'lucide-react';

interface PathSelectionProps {
  onSelectPath: (path: 'spaza' | 'small_business') => void;
  currentPath?: 'spaza' | 'small_business' | null;
}

export function PathSelection({ onSelectPath, currentPath }: PathSelectionProps) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:p-8 space-y-8" id="path-selection-wizard">
      
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950 border border-slate-800 text-[10px] font-mono font-bold text-sky-400">
          <Sparkles className="w-3.5 h-3.5" />
          ONBOARDING CONFIGURATION
        </div>
        <h1 className="text-2xl font-black text-white tracking-tight">Choose Your Business Path</h1>
        <p className="text-xxs text-slate-400 max-w-lg mx-auto leading-relaxed">
          Both paths get the same powerful tools. Choose the journey tailored to you, and we'll configure your ledger, compliance checklists, and training resources.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* SPAZA PATH OPTION */}
        <div className={`bg-slate-950 border rounded-2xl p-6 relative flex flex-col justify-between space-y-5 transition-all duration-300 ${
          currentPath === 'spaza' 
            ? 'border-emerald-500 shadow-xl shadow-emerald-500/5 ring-1 ring-emerald-500' 
            : 'border-slate-850 hover:border-slate-750'
        }`}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-2xl" role="img" aria-label="Spaza Shop">🏪</span>
              <span className="text-[8px] bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-sky-400 font-mono font-black uppercase">
                Informal / Retail
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-sm font-black text-white">Spaza Shop Owner</h2>
              <p className="text-xxs text-slate-400 leading-normal">
                I run a local spaza shop, informal street vending stall, or micro food distribution business.
              </p>
            </div>

            <ul className="space-y-2 text-[10px] text-slate-350">
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold shrink-0">✓</span>
                <span>Formalize your business securely</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold shrink-0">✓</span>
                <span>Access local group wholesale pricing</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold shrink-0">✓</span>
                <span>Get revolving stock-up loans & grants</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold shrink-0">✓</span>
                <span>Build generational retail wealth</span>
              </li>
            </ul>
          </div>

          <button 
            onClick={() => onSelectPath('spaza')}
            className={`w-full py-2.5 px-4 font-black text-xxs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              currentPath === 'spaza'
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                : 'bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white'
            }`}
          >
            Start Journey →
          </button>
        </div>

        {/* SMALL BUSINESS PATH OPTION */}
        <div className={`bg-slate-950 border rounded-2xl p-6 relative flex flex-col justify-between space-y-5 transition-all duration-300 ${
          currentPath === 'small_business' 
            ? 'border-blue-500 shadow-xl shadow-blue-500/5 ring-1 ring-blue-500' 
            : 'border-slate-850 hover:border-slate-755'
        }`}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-2xl" role="img" aria-label="Small Business">🏢</span>
              <span className="text-[8px] bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-indigo-400 font-mono font-black uppercase">
                Registered Pty SRL
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-sm font-black text-white">Small Business Owner</h2>
              <p className="text-xxs text-slate-400 leading-normal">
                I run a registered PTY, cooperative, local service agency, or logistics company in South Africa.
              </p>
            </div>

            <ul className="space-y-2 text-[10px] text-slate-350">
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold shrink-0">✓</span>
                <span>Access intelligent growth planners</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold shrink-0">✓</span>
                <span>AI-powered cashflow insights</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold shrink-0">✓</span>
                <span>Scale commercial operations & SLAs</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-bold shrink-0">✓</span>
                <span>Investor-ready report compilation</span>
              </li>
            </ul>
          </div>

          <button 
            onClick={() => onSelectPath('small_business')}
            className={`w-full py-2.5 px-4 font-black text-xxs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              currentPath === 'small_business'
                ? 'bg-blue-600 hover:bg-blue-500 text-white'
                : 'bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white'
            }`}
          >
            Start Journey →
          </button>
        </div>

      </div>

      <div className="p-4 bg-slate-950/60 border border-slate-850 rounded-2xl space-y-2 text-xxs font-medium leading-relaxed">
        <p className="flex items-center gap-1.5 text-slate-200">
          <span className="text-sky-400">💡</span>
          <strong>Same platform. Same powerful tools. Different visual journey.</strong>
        </p>
        <p className="text-slate-450 pl-5">
          Whichever pathway you select, you will retain absolute access to our Trust Score metrics, micro-funding tools, wholesale buying pools, and legal POPIA/corporate compliance services.
        </p>
      </div>

    </div>
  );
}
export default PathSelection;
