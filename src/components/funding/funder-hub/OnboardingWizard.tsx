// src/components/funding/funder-hub/OnboardingWizard.tsx
//
// Extracted from FunderHub.tsx (one of the 9 components flagged in the
// duplication/size audit as too large to navigate safely). Pure
// presentation: all state, all Supabase/automatedApplicationProcessor
// calls stay in the parent, which is the only place that talks to them.
import React from 'react';
import { CreditCard } from 'lucide-react';
import { Card } from '../../ui/Card';
import { FunderTier, funderTierPricing } from '../../../lib/funders/FunderTypes';

export interface PricingPlan {
  tier: FunderTier;
  name: string;
  desc: string;
  icon: React.ComponentType<any>;
  borrowLimit: string;
  pricing: (typeof funderTierPricing)[FunderTier];
  badge: string;
}

export interface FunderOnboardFormData {
  name: string;
  registrationNumber: string;
  ncrRegistration: string;
  contactPerson: string;
  email: string;
  phone: string;
  minLoan: number;
  maxLoan: number;
  minInterestRate: number;
  maxInterestRate: number;
  minTerm: number;
  maxTerm: number;
  preferredSectors: string[];
  preferredLocations: string[];
}

interface OnboardingWizardProps {
  onboardStep: number;
  setOnboardStep: (step: number) => void;
  pricingPlans: PricingPlan[];
  selectedTier: FunderTier | null;
  handleTierSelect: (tier: FunderTier) => void;
  formData: FunderOnboardFormData;
  setFormData: React.Dispatch<React.SetStateAction<FunderOnboardFormData>>;
  handleProfileSubmit: (e: React.FormEvent) => void;
  selectedChannel: 'card' | 'ozow';
  setSelectedChannel: (channel: 'card' | 'ozow') => void;
  handleSimulatePayment: () => void;
  isProductionEnv: boolean;
}

export function OnboardingWizard({
  onboardStep,
  setOnboardStep,
  pricingPlans,
  selectedTier,
  handleTierSelect,
  formData,
  setFormData,
  handleProfileSubmit,
  selectedChannel,
  setSelectedChannel,
  handleSimulatePayment,
  isProductionEnv
}: OnboardingWizardProps) {
  return (
    <Card radius="3xl" padding="md" className="space-y-8 shadow-2xl relative lg:p-8">

      {/* HEADER HERO */}
      <div className="relative z-10 space-y-2 text-center max-w-2xl mx-auto">
        <h1 className="text-2xl lg:text-3xl font-black text-slate-100 tracking-tight uppercase">Become an SMME411 Funding Partner</h1>
        <p className="text-xs text-slate-300 leading-relaxed font-sans">
          Access pre-screened, credit-underwritten, and compliance-certified South African township enterprises backed by continuous digital ledger histories.
        </p>
      </div>

      {/* STEP INDICATORS */}
      <div className="grid grid-cols-4 max-w-xl mx-auto gap-1 relative z-10">
        {[1, 2, 3, 4].map((s) => (
          <div key={s} className="flex flex-col items-center gap-1.5">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all ${
              onboardStep === s
                ? 'bg-blue-600 border-2 border-white text-white scale-110 shadow-lg'
                : onboardStep > s
                  ? 'bg-emerald-500 text-slate-950 font-sans'
                  : 'bg-slate-950 border border-slate-800 text-slate-500'
            }`}>
              {onboardStep > s ? '✓' : s}
            </div>
            <span className={`text-[9px] font-bold tracking-widest uppercase block ${
              onboardStep === s ? 'text-blue-400' : 'text-slate-500'
            }`}>
              {s === 1 ? 'Tier' : s === 2 ? 'Details' : s === 3 ? 'Payment' : 'Access'}
            </span>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-800/50 pt-3 relative z-10">

        {/* STEP 1: SELECT TIER */}
        {onboardStep === 1 && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center space-y-1">
              <h2 className="text-base font-bold text-slate-100 uppercase tracking-wide">Select Your Institutional Tier</h2>
              <p className="text-xxs text-slate-400">Classified under standard SMME411 volume margins & compliance fee splits</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {pricingPlans.map((plan) => {
                const PlanIcon = plan.icon;
                return (
                  <button
                    key={plan.tier}
                    onClick={() => handleTierSelect(plan.tier)}
                    className="p-5 bg-slate-950/80 border border-slate-800 hover:border-blue-500/50 rounded-2xl text-left flex flex-col justify-between hover:bg-slate-950 transition-all gap-4 group cursor-pointer"
                  >
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <div className="p-2 bg-slate-900 border border-slate-800 group-hover:border-slate-700 text-blue-400 rounded-xl">
                          <PlanIcon className="w-5 h-5" />
                        </div>
                        <span className="text-[9px] font-mono uppercase bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full font-bold">
                          {plan.badge}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-extrabold text-xs text-slate-100 group-hover:text-blue-400 transition-colors leading-tight">{plan.name}</h3>
                        <p className="text-[10px] text-slate-500 mt-1 leading-snug">{plan.desc}</p>
                      </div>
                    </div>

                    <div className="border-t border-slate-900 pt-3 mt-1 w-full space-y-1">
                      <div className="flex justify-between items-baseline">
                        <span className="text-[9px] text-slate-500">Target Range:</span>
                        <span className="text-[10px] font-black text-emerald-400 font-mono">{plan.borrowLimit}</span>
                      </div>
                      <div className="flex justify-between items-baseline">
                        <span className="text-[9px] text-slate-500">Annual Fee:</span>
                        <span className="text-[10px] font-mono text-slate-200">R {plan.pricing.annualFee.toLocaleString()}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2: DETAILS FORM */}
        {onboardStep === 2 && selectedTier && (
          <form onSubmit={handleProfileSubmit} className="max-w-3xl mx-auto space-y-6 animate-fade-in bg-slate-950 border border-slate-800 p-6 rounded-2xl">
            <div className="border-b border-slate-900 pb-3 flex justify-between items-center">
              <div>
                <h2 className="text-sm font-black text-slate-100 uppercase tracking-wider">Organizational Credentials & Lending parameters</h2>
                <p className="text-xxs text-slate-400">Pre-populate compliance tokens used for standard NCR risk-score cards</p>
              </div>
              <button
                type="button"
                onClick={() => setOnboardStep(1)}
                className="text-xxs text-slate-400 hover:text-slate-100"
              >
                ← Back
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">

              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 block">Registered Business Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-slate-100 focus:outline-none placeholder-slate-600"
                  placeholder="e.g. township micro capital ltd"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 block">CIPC Registration Number *</label>
                <input
                  type="text"
                  required
                  value={formData.registrationNumber}
                  onChange={e => setFormData({ ...formData, registrationNumber: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-slate-100 focus:outline-none placeholder-slate-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 block">National Credit Regulator ID (NCR) *</label>
                <input
                  type="text"
                  required
                  value={formData.ncrRegistration}
                  onChange={e => setFormData({ ...formData, ncrRegistration: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-slate-100 focus:outline-none placeholder-slate-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 block">Managing Officer Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.contactPerson}
                  onChange={e => setFormData({ ...formData, contactPerson: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-slate-100 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 block">Official Email Address *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-slate-100 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 block">Secure Mobile Contact *</label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-slate-700 px-3 py-2 rounded-xl text-slate-100 focus:outline-none"
                />
              </div>

            </div>

            <div className="border-t border-slate-900 pt-5 space-y-4">
              <h3 className="text-xs font-black text-slate-200 uppercase tracking-wider block">Defined Underwriting Parameters</h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-sans">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-400 block">Min Loan Threshold (R)</label>
                  <input
                    type="number"
                    value={formData.minLoan}
                    onChange={e => setFormData({ ...formData, minLoan: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-slate-100 focus:outline-none font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-400 block">Max loan threshold (r)</label>
                  <input
                    type="number"
                    value={formData.maxLoan}
                    onChange={e => setFormData({ ...formData, maxLoan: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-slate-100 focus:outline-none font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-400 block">Base interest rate range (%)</label>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.1"
                      value={formData.minInterestRate}
                      onChange={e => setFormData({ ...formData, minInterestRate: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-800 px-2.5 py-2 rounded-xl text-slate-100 focus:outline-none font-mono"
                    />
                    <span className="text-slate-500 text-xs font-sans">to</span>
                    <input
                      type="number"
                      step="0.1"
                      value={formData.maxInterestRate}
                      onChange={e => setFormData({ ...formData, maxInterestRate: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-800 px-2.5 py-2 rounded-xl text-slate-100 focus:outline-none font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-extrabold px-6 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
              >
                Continue to Payment Setup
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: SUBSCRIPTION PAYMENT */}
        {onboardStep === 3 && selectedTier && (
          <div className="max-w-lg mx-auto space-y-6 animate-fade-in bg-slate-950 border border-slate-800 p-6 rounded-2xl relative">
            <div className="text-center space-y-2">
              <CreditCard className="w-8 h-8 text-indigo-400 mx-auto animate-bounce" />
              <h2 className="text-sm font-black text-slate-100 uppercase tracking-wider">Commit Institutional Subscription</h2>
              {!isProductionEnv && (
                <p className="text-xxs text-amber-400 font-bold uppercase">Demo mode -- no real payment gateway is connected; nothing is actually charged</p>
              )}
            </div>

            <Card padding="sm" className="space-y-3 Divide-y divide-slate-800 text-xs font-sans">
              <div className="flex justify-between pb-2 text-slate-300">
                <span>Selected Plan:</span>
                <strong className="text-slate-100">{pricingPlans.find(p => p.tier === selectedTier)?.name}</strong>
              </div>
              <div className="flex justify-between py-2 text-slate-300">
                <span>Base Subscription Cycle:</span>
                <strong className="text-slate-100">12 Months (Prorated)</strong>
              </div>
              <div className="flex justify-between py-2 text-slate-300">
                <span>Per Application Audit Fee:</span>
                <strong className="text-slate-100">R {funderTierPricing[selectedTier].perApplicationFee} / check</strong>
              </div>
              <div className="flex justify-between py-2 text-slate-300">
                <span>Success Fee Rate:</span>
                <strong className="text-slate-100">{(funderTierPricing[selectedTier].successFee * 100).toFixed(1)}% of approval volume</strong>
              </div>
              <div className="flex justify-between pt-2.5 items-baseline border-t border-slate-800">
                <span className="font-extrabold text-slate-100 text-[11px] uppercase">Immediate Due:</span>
                <strong className="text-lg text-emerald-400 font-mono font-black">
                  R {funderTierPricing[selectedTier].annualFee.toLocaleString()}
                </strong>
              </div>
            </Card>

            <div className="space-y-3">
              <h3 className="text-xxs font-black text-slate-400 uppercase tracking-widest block">Choose Clearing Channel</h3>
              <div className="grid grid-cols-2 gap-2 text-xxs font-mono">
                <button
                  onClick={() => setSelectedChannel('card')}
                  className={`p-3 bg-slate-900 rounded-xl flex items-center gap-1.5 text-left ${selectedChannel === 'card' ? 'border border-blue-500/40 text-slate-100' : 'border border-slate-800 hover:border-slate-700 text-slate-400'}`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${selectedChannel === 'card' ? 'bg-blue-500' : 'bg-slate-700'}`}></span>
                  RSA Credit Card
                </button>
                <button
                  onClick={() => setSelectedChannel('ozow')}
                  className={`p-3 bg-slate-900 rounded-xl flex items-center gap-1.5 text-left ${selectedChannel === 'ozow' ? 'border border-blue-500/40 text-slate-100' : 'border border-slate-800 hover:border-slate-700 text-slate-400'}`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${selectedChannel === 'ozow' ? 'bg-blue-500' : 'bg-slate-700'}`}></span>
                  Ozow Instant EFT
                </button>
              </div>
            </div>

            <button
              onClick={handleSimulatePayment}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs py-3 rounded-xl transition-all cursor-pointer block text-center"
            >
              Pay R {funderTierPricing[selectedTier].annualFee.toLocaleString()} & Access Pipeline
            </button>

            <p className="text-[10px] text-slate-500 text-center font-sans">
              🔐 Over The Air encryption standards active. Access criteria subject to standard compliance checks.
            </p>
          </div>
        )}

      </div>

      <div className="border-t border-slate-800/50 pt-5 mt-5 flex justify-center gap-6 text-slate-500 text-xxs font-mono max-w-lg mx-auto">
        <span>Annual Fee: R5k - R50k</span>
        <span>•</span>
        <span>Application check: R50 - R500</span>
        <span>•</span>
        <span>Success fee rate: 0.5% - 2%</span>
      </div>

    </Card>
  );
}
