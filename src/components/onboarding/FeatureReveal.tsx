// src/components/onboarding/FeatureReveal.tsx
import React, { useState } from 'react';
import { 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  Lock,
  Compass,
  ArrowLeft
} from 'lucide-react';
import { BUSINESS_TYPES } from './BusinessTypeSelector';
import { GOALS } from './GoalSelector';

interface FeatureRevealProps {
  businessType: string;
  goal: string;
  onContinue: () => void;
  onBack?: () => void;
}

export function FeatureReveal({ businessType, goal, onContinue, onBack }: FeatureRevealProps) {
  const selectedType = BUSINESS_TYPES.find(t => t.id === businessType) || BUSINESS_TYPES[0];
  const selectedGoal = GOALS.find(g => g.id === goal) || GOALS[0];

  // Map of active features based on business type + goal
  const getActiveFeatures = () => {
    const list = [...selectedType.features];
    if (goal === 'funding' && !list.includes('funding')) list.push('funding');
    if (goal === 'register' && !list.includes('compliance')) list.push('compliance');
    if (goal === 'online' && !list.includes('sales')) list.push('sales');
    if (goal === 'records' && !list.includes('inventory')) list.push('inventory');
    if (goal === 'suppliers' && !list.includes('suppliers')) list.push('suppliers');
    return Array.from(new Set(list));
  };

  const activeFeatures = getActiveFeatures();

  const ALL_FEATURES_INFO: Record<string, { title: string; description: string; icon: string }> = {
    inventory: { title: 'Township Inventory Manager', description: 'Log commodities, set safety stock levels, and predict shortages.', icon: '📦' },
    suppliers: { title: 'Supplier Network Ledger', description: 'Connect with bulk local suppliers, comparison pricing, and bidding.', icon: '🚛' },
    sales: { title: 'Dynamic Sales & Public Catalog', description: 'Record daily cash/card transactions and spin up your online store.', icon: '📈' },
    booking: { title: 'Beauty & Client Booking Hub', description: 'Avoid overlaps with smart appointment scheduling and SMS logs.', icon: '💇' },
    clients: { title: 'Client Relationships (CRM)', description: 'Retain local clients with loyalty histories, vouchers, and feedback.', icon: '👥' },
    products: { title: 'Product & Stock Optimizer', description: 'Smart suggestions on pricing, reordering, and retail demand.', icon: '💄' },
    projects: { title: 'Construction Bidding & Project Ledger', description: 'Track milestones, raw material logs, and contractor schedules.', icon: '🏗️' },
    invoices: { title: 'South African Compliant Invoices', description: 'Generate professional invoices, quotes, and tax logs on-the-go.', icon: '📄' },
    compliance: { title: 'National Verification Passport', description: 'Prepare BEE documents, SARS status checks, and CIPC verifications.', icon: '✅' },
    funding: { title: 'Lending & Funder Matching Portal', description: 'Assess credit scores and apply for micro-lending directly in-app.', icon: '💰' },
    staff: { title: 'Township Job Creator & Staff Portal', description: 'Record employment, log shifts, and gain SEDA points for jobs.', icon: '🤝' },
    portfolio: { title: 'Digital Brand Portfolio', description: 'Host beautiful images of your shop, products, and community reviews.', icon: '🖼️' },
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl max-w-4xl mx-auto" id="feature-reveal-container">
      <div className="flex items-center justify-between mb-6">
        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to goal
          </button>
        )}
        <span className="text-xxs font-mono bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-1 rounded-md uppercase font-bold">
          Step 3 of 3
        </span>
      </div>

      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center p-3 bg-emerald-500/10 rounded-2xl text-emerald-400 border border-emerald-500/20 mb-4 animate-pulse">
          <Compass className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-black text-slate-100 tracking-tight sm:text-3xl">Your Custom Dashboard is Ready!</h2>
        <p className="text-slate-400 mt-2 text-sm max-w-lg mx-auto">
          We have customized the SMME411 OS specifically for a <strong className="text-indigo-400">{selectedType.label}</strong> focused on <strong className="text-violet-400">{selectedGoal.label}</strong>.
        </p>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <span>✨</span> Active Modules Configured for You
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeFeatures.map((featId) => {
              const info = ALL_FEATURES_INFO[featId] || { title: featId, description: 'Tailored operational utility', icon: '⚡' };
              return (
                <div
                  key={featId}
                  className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl flex gap-3.5 items-start transition-all hover:border-slate-700"
                >
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-xl shrink-0">
                    {info.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-200">{info.title}</h4>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    </div>
                    <p className="text-xxs text-slate-400 mt-1 leading-relaxed">{info.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Other modules on standby */}
        <div className="pt-4 border-t border-slate-800">
          <h3 className="text-xxs font-mono font-bold text-slate-500 uppercase tracking-wider mb-3">
            🔒 Standard Modules on Standby (Upgrade levels to unlock)
          </h3>
          <div className="flex flex-wrap gap-2">
            {Object.keys(ALL_FEATURES_INFO)
              .filter(id => !activeFeatures.includes(id))
              .slice(0, 4)
              .map(id => (
                <div key={id} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-950/40 border border-slate-900 rounded-lg text-xxs text-slate-500">
                  <Lock className="w-3 h-3 text-slate-600" />
                  <span>{ALL_FEATURES_INFO[id].title}</span>
                </div>
              ))
            }
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-6 flex justify-center">
          <button
            id="btn-generate-30-days"
            onClick={onContinue}
            className="group px-8 py-4 bg-gradient-to-r from-emerald-500 to-indigo-600 hover:from-emerald-400 hover:to-indigo-500 text-white rounded-2xl font-extrabold uppercase font-mono tracking-wider text-xs flex items-center gap-2 shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer"
          >
            <span>Generate Personalized 30-Day Road Map</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
}
