// src/components/dashboard/supplier-network/SupplierTab.tsx
//
// Extracted from SupplierNetwork.tsx -- see PoolsTab.tsx for context.
// The onboarding wizard's actual mutation (handlePaymentSubmit, which
// writes the new Supplier/WholesaleItem into parent state) stays in
// the parent; this file only owns the form fields and a couple of
// static reference constants.
import React from 'react';
import { Award, ChevronRight, Check, CreditCard, RotateCw, TrendingDown } from 'lucide-react';
import { Card } from '../../ui/Card';

interface SupplierTabProps {
  isOnboardingSupplier: boolean;
  setIsOnboardingSupplier: (value: boolean) => void;
  onboardStep: 1 | 2 | 3;
  setOnboardStep: (value: 1 | 2 | 3) => void;
  subName: string;
  setSubName: (value: string) => void;
  subDistance: string;
  setSubDistance: (value: string) => void;
  subMinOrder: string;
  setSubMinOrder: (value: string) => void;
  subSLA: string;
  setSubSLA: (value: string) => void;
  subTier: 'bronze' | 'silver' | 'gold';
  setSubTier: (value: 'bronze' | 'silver' | 'gold') => void;
  subItemName: string;
  setSubItemName: (value: string) => void;
  subItemPrice: string;
  setSubItemPrice: (value: string) => void;
  subItemPack: string;
  setSubItemPack: (value: string) => void;
  isProcessingPayment: boolean;
  cardHolder: string;
  setCardHolder: (value: string) => void;
  cardNumber: string;
  setCardNumber: (value: string) => void;
  cardExpiry: string;
  setCardExpiry: (value: string) => void;
  cardCVV: string;
  setCardCVV: (value: string) => void;
  onOnboardSupplierSubmit: (e: React.FormEvent) => void;
  onPaymentSubmit: (e: React.FormEvent) => void;
  negoSavings: number;
  negoVolume: number;
  negoStatus: 'idle' | 'running' | 'success';
  onRunNegotiator: () => void;
  onCreateFlashSale: () => void;
}

// Corporate tier configuration
const TIER_DETAILS = {
  bronze: { label: 'Local Micro-Listings', price: 4500, description: 'List up to 2 items in our search directory with standard priority support.' },
  silver: { label: 'Pre-Vetted Corporate Wholesaler', price: 9500, description: 'List up to 10 stock items, claim first-page premium visual index rating, same-day routing SLA.' },
  gold: { label: 'Regional Supply Chain Sponsor', price: 16000, description: 'Unlimited catalog size, real-time push notifications to Ward Captains, pre-certified loan collateral underwriting.' }
};

export function SupplierTab({
  isOnboardingSupplier,
  setIsOnboardingSupplier,
  onboardStep,
  setOnboardStep,
  subName,
  setSubName,
  subDistance,
  setSubDistance,
  subMinOrder,
  setSubMinOrder,
  subSLA,
  setSubSLA,
  subTier,
  setSubTier,
  subItemName,
  setSubItemName,
  subItemPrice,
  setSubItemPrice,
  subItemPack,
  setSubItemPack,
  isProcessingPayment,
  cardHolder,
  setCardHolder,
  cardNumber,
  setCardNumber,
  cardExpiry,
  setCardExpiry,
  cardCVV,
  setCardCVV,
  onOnboardSupplierSubmit,
  onPaymentSubmit,
  negoSavings,
  negoVolume,
  negoStatus,
  onRunNegotiator,
  onCreateFlashSale
}: SupplierTabProps) {
  return (
    <div className="space-y-6 animate-fade-in" id="supplier-terminal-view">

      {/* PAID SUBSCRIPTION ANNUALLY AND ONBOARDING WIZARD */}
      <div className="bg-gradient-to-tr from-slate-900 via-slate-900 to-blue-950 border border-slate-800 rounded-3xl p-5 shadow-xl relative overflow-hidden" id="corporate-vendor-portal">
        <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/5 rounded-full blur-3xl -z-10 animate-pulse"></div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-800">
          <div className="space-y-1">
            <span className="bg-blue-600/20 text-blue-400 border border-blue-500/30 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider block w-fit">Wholesale Partner Channel</span>
            <h3 className="text-sm font-black text-slate-100 flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-400 animate-pulse" />
              Wholesale Supplier Onboarding Portal
            </h3>
            <p className="text-xxs text-slate-400 font-sans font-bold leading-normal">
              List your bulk stock directly on our app for Spazas to order. Choose an affordable annual matching subscription list package.
            </p>
          </div>

          <button
            onClick={() => {
              setIsOnboardingSupplier(!isOnboardingSupplier);
              setOnboardStep(1);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-[10px] uppercase tracking-wide rounded-xl shadow-md transition-all self-start sm:self-center cursor-pointer"
          >
            {isOnboardingSupplier ? 'Cancel Registration' : 'Onboard Supplier Now'}
          </button>
        </div>

        {isOnboardingSupplier && (
          <div className="mt-4 bg-slate-950 p-5 rounded-2xl border border-blue-500/30 space-y-5 animate-slide-down text-xs">

            {/* Steps indicator */}
            <div className="grid grid-cols-3 gap-2 text-center text-[10.5px] font-extrabold uppercase tracking-wide border-b border-slate-900 pb-3 font-mono" id="onboard-steps-header">
              <span className={`pb-1 ${onboardStep === 1 ? 'border-b-2 border-blue-500 text-blue-400 font-extrabold' : 'text-slate-500'}`}>1. Shop Details</span>
              <span className={`pb-1 ${onboardStep === 2 ? 'border-b-2 border-blue-500 text-blue-400' : 'text-slate-500'}`}>2. List Package</span>
              <span className={`pb-1 ${onboardStep === 3 ? 'border-b-2 border-blue-500 text-blue-400' : 'text-slate-500'}`}>3. Pay & Finish</span>
            </div>

            {/* STEP 1: FORM INPUT */}
            {onboardStep === 1 && (
              <form onSubmit={onOnboardSupplierSubmit} className="space-y-4 font-sans">
                <span className="text-[10px] text-blue-400 font-bold block uppercase tracking-wider font-mono">Fill in Your Store and Delivery Information</span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-300">Company / Supplier Name</label>
                    <input
                      type="text"
                      required
                      placeholder="eg. Cape Town Bulk Distributors"
                      value={subName}
                      onChange={e => setSubName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-300">How far are you from township center? (in Kilometers)</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      placeholder="eg. 3.5"
                      value={subDistance}
                      onChange={e => setSubDistance(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700 font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-300">Smallest order size you deliver (in Rands ZAR)</label>
                    <input
                      type="number"
                      required
                      placeholder="eg. 500"
                      value={subMinOrder}
                      onChange={e => setSubMinOrder(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700 font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-extrabold text-slate-300">Order Routing Commitment speed</label>
                    <select
                      value={subSLA}
                      onChange={e => setSubSLA(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-300 outline-none"
                    >
                      <option value="Same day delivery">Same day dispatch (within 8h)</option>
                      <option value="Within 2 hours">Express courier (within 2h)</option>
                      <option value="Next day delivery">Next day guaranteed delivery</option>
                      <option value="Within 48 hours">Economy container transit (under 48h)</option>
                    </select>
                  </div>
                </div>

                <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3">
                  <span className="text-[10px] text-indigo-400 font-bold block uppercase tracking-wider font-mono font-black">Specify Your Main Wholesale Product Catalog listing:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-slate-400 font-bold block text-xxs">Wholesale Item Name</label>
                      <input
                        type="text"
                        required
                        placeholder="eg. Wheat Flour 12.5kg"
                        value={subItemName}
                        onChange={e => setSubItemName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 p-2.5 rounded-xl text-slate-100 outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-400 font-bold block text-xxs">Package/Sizing Pack</label>
                      <input
                        type="text"
                        required
                        placeholder="eg. Pallet of 10"
                        value={subItemPack}
                        onChange={e => setSubItemPack(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 p-2.5 rounded-xl text-slate-100 outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-400 font-bold block text-xxs">Bulk Price (R)</label>
                      <input
                        type="number"
                        required
                        placeholder="eg. 180"
                        value={subItemPrice}
                        onChange={e => setSubItemPrice(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 p-2.5 rounded-xl text-slate-100 outline-none font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-3">
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-500 font-black text-white py-2.5 px-5 rounded-xl uppercase tracking-wider text-xxs transition-all flex items-center gap-1 shadow cursor-pointer"
                  >
                    Select Listing Package <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: PACKAGES SELECTION & BILL PAYMENT */}
            {onboardStep === 2 && !isProcessingPayment && (
              <div className="space-y-4 font-sans">
                <div>
                  <span className="text-[10px] text-blue-400 font-bold block uppercase tracking-wider">Step 2: Annual Listing Packages Onboarding Tiers</span>
                  <p className="text-xxs text-slate-400 mt-0.5">Choose your annual subscription package model below or verify via dynamic PayFast billing.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {(Object.keys(TIER_DETAILS) as Array<'bronze' | 'silver' | 'gold'>).map(tier => {
                    const d = TIER_DETAILS[tier];
                    const isSel = subTier === tier;
                    return (
                      <div
                        key={tier}
                        onClick={() => setSubTier(tier)}
                        className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                          isSel
                            ? 'bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/10'
                            : 'bg-slate-900 border-slate-800 hover:border-slate-800'
                        }`}
                      >
                        <div className="space-y-1.5 text-left">
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 font-mono">{tier} tier</span>
                            {isSel && <div className="bg-blue-600 text-white rounded-full p-0.5"><Check className="w-3 h-3 stroke-[3]" /></div>}
                          </div>
                          <span className="font-extrabold text-xs block text-slate-200">{d.label}</span>
                          <p className="text-[10px] text-slate-400 leading-relaxed font-sans mt-1">{d.description}</p>
                        </div>

                        <div className="border-t border-slate-800 pt-2 text-right">
                          <span className="text-lg font-black font-mono text-sky-400 block font-bold">R {d.price.toLocaleString()}</span>
                          <span className="text-[8.5px] text-slate-500 block uppercase">annually paid recurring</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* SECURE CHECKOUT */}
                <form onSubmit={onPaymentSubmit} className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                    <CreditCard className="w-4 h-4 text-blue-400" />
                    <span className="font-extrabold text-slate-200 text-xs">Simulated Card Checkout Gateway (PayFast Security SSL)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-[11px]">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-slate-400 font-bold block text-xxs uppercase">Cardholder Name</label>
                      <input
                        type="text"
                        required
                        placeholder="Zanele Spaza Wholesales"
                        value={cardHolder}
                        onChange={e => setCardHolder(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 p-2 rounded-xl text-slate-100 outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-400 font-bold block text-xxs uppercase">Card Number</label>
                      <input
                        type="text"
                        required
                        maxLength={16}
                        placeholder="4111 2222 3333 4444"
                        value={cardNumber}
                        onChange={e => setCardNumber(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 p-2 rounded-xl text-slate-100 outline-none font-mono"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-slate-400 block text-xxs uppercase font-bold">Expiry</label>
                        <input
                          type="text"
                          required
                          placeholder="12/28"
                          value={cardExpiry}
                          onChange={e => setCardExpiry(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 p-2 rounded-xl text-slate-100 outline-none font-mono text-center"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-slate-400 block text-xxs uppercase font-bold">CVV</label>
                        <input
                          type="password"
                          required
                          maxLength={3}
                          placeholder="***"
                          value={cardCVV}
                          onChange={e => setCardCVV(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 p-2 rounded-xl text-slate-100 outline-none font-mono text-center"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <button
                      type="button"
                      onClick={() => setOnboardStep(1)}
                      className="text-slate-400 hover:text-slate-100 hover:underline text-xxs"
                    >
                      ← Back to details
                    </button>

                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs py-2.5 px-5 rounded-xl uppercase tracking-wider flex items-center gap-1.5 shadow cursor-pointer"
                    >
                      Secure Annual Charge R {TIER_DETAILS[subTier].price.toLocaleString()}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* PROCESSING OVERLAY */}
            {isProcessingPayment && (
              <div className="p-8 text-center space-y-4 font-sans text-xs">
                <RotateCw className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
                <span className="font-extrabold text-slate-300 block">Validating municipal parameters & escrow settlement...</span>
                <p className="text-slate-500">Wait while we audit transaction parameters on PayFast servers.</p>
              </div>
            )}

            {/* STEP 3: SUCCESS VIEW */}
            {onboardStep === 3 && (
              <div className="p-5 text-center space-y-4 font-sans animate-fade-in text-xs">
                <div className="w-12 h-12 bg-emerald-500/15 border border-emerald-500/25 rounded-full flex items-center justify-center text-emerald-400 mx-auto animate-bounce">
                  <Check className="w-6 h-6 stroke-[3]" />
                </div>

                <div className="space-y-1">
                  <span className="text-sm font-black text-slate-100 block">Annual Supplier Listing Registered!</span>
                  <p className="text-slate-400 max-w-md mx-auto leading-relaxed">
                    Escrow payment of R {TIER_DETAILS[subTier].price} settled securely on active terminal. <strong>{subName}</strong> listed with verified same day delivery SLA.
                  </p>
                </div>

                <button
                  onClick={() => setIsOnboardingSupplier(false)}
                  className="bg-blue-600 hover:bg-blue-600 text-white font-bold py-2 px-5 rounded-xl text-xxs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Return to Dashboard
                </button>
              </div>
            )}

          </div>
        )}
      </div>

      <Card radius="3xl" className="space-y-6">
        <div className="space-y-1">
          <span className="text-[10px] text-emerald-400 uppercase tracking-widest font-black block font-mono">SUPPLIER VOLUME WORKSPACE</span>
          <h3 className="font-extrabold text-slate-100 text-base">Your Active Bulk Wholesale Orders</h3>
          <p className="text-xxs text-slate-400">Track aggregate purchase volume committed, businesses reached, and operational statistics.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-sans">
          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
            <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Total Volume Committed</span>
            <span className="text-xl font-black text-emerald-400 font-mono block">R 850,000 ZAR</span>
            <span className="text-[9.5px] text-slate-400 block">Accumulated over 4 active pools</span>
          </div>

          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
            <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Businesses Reached</span>
            <span className="text-xl font-black text-indigo-400 font-mono block">47 New SMMEs</span>
            <span className="text-[9.5px] text-slate-400 block">Unique ship-to-shop customers</span>
          </div>

          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
            <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Inventory Planning Accuracy</span>
            <span className="text-xl font-black text-teal-400 font-mono block">94%</span>
            <span className="text-[9.5px] text-slate-400 block">Pre-committed cooperative metrics</span>
          </div>

          {/* CAC ANALYTICS */}
          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-[9px] text-slate-500 uppercase font-black font-mono block">Acquisition Cost (CAC)</span>
              <span className="text-[8px] bg-emerald-500/10 text-emerald-400 font-bold px-1.5 rounded uppercase flex items-center gap-0.5">
                <TrendingDown className="w-2 h-2 text-emerald-400" /> down
              </span>
            </div>
            <span className="text-xl font-black text-amber-500 block">R 320 ZAR</span>
            <span className="text-[9.5px] text-slate-400 block">vs R 1,200 traditional sales CAC</span>
          </div>
        </div>

        {/* AUTOMATED NEGOTIATING CONSOLE */}
        <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 text-xs">
            <span className="text-[10px] text-indigo-400 uppercase tracking-widest font-black font-mono block">🤖 Automated Negotiation Engine Console</span>
            <h4 className="font-extrabold text-slate-200 text-xs">Instantly Renegotiate Rate Structures based on Escalated Volume</h4>
            <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
              Our system evaluates active group volume. When committed volume exceeds targeted caps by 20%, click Below to dynamically renegotiate with national carriers!
            </p>

            <div className="pt-2">
              <button
                onClick={onRunNegotiator}
                disabled={negoStatus === 'running'}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-600 text-white font-extrabold text-[10px] uppercase font-mono tracking-wider rounded-xl cursor-pointer"
              >
                {negoStatus === 'running' ? ' renegotiating rates... ' : negoStatus === 'success' ? ' renegotiation secured ✓ ' : ' Run Auto-Negotiation Engine '}
              </button>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between text-xxs font-mono space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Current Aggregated Volume:</span>
              <span className="font-black text-slate-200">R {negoVolume.toLocaleString()} ZAR</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Renegotiated Discount Tier:</span>
              <span className="font-bold text-emerald-400">{negoSavings}% Discount Rate</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Justified Argument:</span>
              <span className="text-slate-300 italic text-right truncate max-w-[200px]">"Co-op aggregate volume exceeded pool ceiling by 24%"</span>
            </div>
            <div className="text-right border-t border-slate-800 pt-2 text-[10px] font-sans">
              Status: {negoStatus === 'success' ? <span className="text-emerald-400 font-extrabold">Attestation Secured! Direct Contract rates reduced by 11%!</span> : <span className="text-slate-500">Waiting for volume limit</span>}
            </div>
          </div>
        </div>

        {/* CREATE FLASH SALE INTERACTION */}
        <div className="bg-slate-950 p-4 rounded-xl border border-blue-500/10 space-y-3">
          <span className="text-xs font-black text-slate-200 block uppercase">Create 24h Flash Sale Discount</span>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <input
              type="text"
              id="flash-item"
              placeholder="Flash Sale Stock Item Name..."
              className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-100"
            />
            <input
              type="number"
              id="flash-discount"
              placeholder="Discount Rate (e.g. 24%)..."
              className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-100 font-mono"
            />
            <input
              type="number"
              id="flash-limit"
              placeholder="Crates limit (e.g. 12)..."
              className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-slate-100 font-mono"
            />
            <button
              onClick={onCreateFlashSale}
              className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl py-2 cursor-pointer uppercase text-xxs tracking-wider active:scale-95"
            >
              Create active flash sale pool
            </button>
          </div>
        </div>

      </Card>

    </div>
  );
}
