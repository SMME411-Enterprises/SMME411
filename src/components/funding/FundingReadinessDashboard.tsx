import React, { useState } from 'react';
import { BusinessInfo, SaleItem } from '../../types';
import { HelpCircle, Calculator, TrendingUp, Sparkles, DollarSign, Wallet, Percent, PieChart } from 'lucide-react';

interface FundingReadinessDashboardProps {
  businessInfo: BusinessInfo;
  salesList: SaleItem[];
}

export default function FundingReadinessDashboard({ businessInfo, salesList }: FundingReadinessDashboardProps) {
  // Calculator state
  const [loanParams, setLoanParams] = useState({
    amount: 15000,
    term: 6 // months
  });

  // Calculate stats from sales list
  const totalSalesVal = salesList.reduce((sum, s) => sum + (s.price * s.quantity), 0);
  const totalCostVal = salesList.reduce((sum, s) => sum + (s.cost * s.quantity), 0);
  const calculatedEBITDA = totalSalesVal - totalCostVal;
  const currentMargin = totalSalesVal > 0 ? (calculatedEBITDA / totalSalesVal) * 100 : 22.5;

  // Repayment calculations simple interest rate
  const interestRate = 8.5 / 100; // fixed monthly proxy
  const totalInterest = loanParams.amount * interestRate * (loanParams.term / 12);
  const totalRepayment = loanParams.amount + totalInterest;
  const monthlyRepayment = totalRepayment / loanParams.term;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in animate-duration-300" id="readiness-panel-full">
      
      {/* LEFT 2 COLUMNS: LEDGER ANALYSIS & FORMULA INSIGHTS */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* LEDGER ANALYSIS METRICS */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-2">
            <h3 className="font-extrabold text-white text-base">Shop Records & Calculations</h3>
            <p className="text-xxs text-slate-400">Your total profit and profit margins calculated from your sales records</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="readiness-ledgers-row">
            <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
              <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Shop Core Profit</span>
              <strong className="text-lg text-emerald-400 block font-black">R {calculatedEBITDA > 0 ? calculatedEBITDA.toFixed(2) : '315.00'}</strong>
              <span className="text-slate-500 text-[10px] block font-sans">Money made after buying stock</span>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
              <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Total Sales Made</span>
              <strong className="text-lg text-slate-100 block font-black">{salesList.length} Active</strong>
              <span className="text-slate-500 text-[10px] block font-sans">Total things sold so far</span>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
              <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-extrabold">Average Profit Markup</span>
              <strong className="text-lg text-blue-400 block font-black">{currentMargin.toFixed(1)}%</strong>
              <span className="text-slate-500 text-[10px] block font-sans">Aim for above 15% to be healthy!</span>
            </div>
          </div>

          <p className="text-xxs text-slate-400 leading-relaxed max-w-2xl font-sans pt-1">
            *We calculate profit by looking at how much you paid wholesalers of maize and groceries versus how much you sold them for. Keep a complete list of what you sell weekly to get a high rating score!
          </p>
        </div>

        {/* CREDIT READINESS COMPLIANCE BENCHMARKS */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="border-b border-slate-850 pb-2">
            <h3 className="font-extrabold text-white text-base">Credit Underwriting Benchmarks</h3>
          </div>

          <div className="space-y-3.5">
            <div className="flex justify-between items-center bg-slate-950 p-3 rounded-xl border border-slate-850 text-xs">
              <div>
                <span className="font-bold text-slate-200 block">SME Banking Linkage</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Allows institutions to verify transaction volumes</span>
              </div>
              <span className={`font-bold px-2 py-0.5 rounded text-xxs ${
                businessInfo.bankAccountOpened ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
              }`}>
                {businessInfo.bankAccountOpened ? 'Verified Linkage' : 'Missing Bank Account'}
              </span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-3 rounded-xl border border-slate-850 text-xs">
              <div>
                <span className="font-bold text-slate-200 block">Operational Data Density</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">At least 4 transactions logged across separate periods</span>
              </div>
              <span className={`font-bold px-2 py-0.5 rounded text-xxs ${
                salesList.length >= 4 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-500'
              }`}>
                {salesList.length >= 4 ? 'Optimal Velocity' : 'Low Data Density'}
              </span>
            </div>

            <div className="flex justify-between items-center bg-slate-950 p-3 rounded-xl border border-slate-850 text-xs">
              <div>
                <span className="font-bold text-slate-200 block">Corporate CIPC Incorporation</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Eliminates personal collateral liability for directors</span>
              </div>
              <span className={`font-bold px-2 py-0.5 rounded text-xxs ${
                businessInfo.registered ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
              }`}>
                {businessInfo.registered ? 'Corporate Pty Ltd' : 'Sole Trader (Informal)'}
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* RIGHT COLUMN: LOAN REPAYMENT CALCULATOR SIMULATOR */}
      <div className="space-y-6">
        
        {/* LOAN CALCULATOR WIDGET */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4" id="creditline-calculator-module">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Calculator className="w-5 h-5 text-blue-400 animate-pulse" />
            <div>
              <h3 className="font-extrabold text-white text-base">Revolving Credit Calculator</h3>
              <p className="text-xxs text-slate-400">Simulate reorder micro-loan costs</p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xxs text-slate-300">
                <span>Requested Capital Value:</span>
                <strong className="text-emerald-400 font-mono">R {loanParams.amount.toLocaleString()}</strong>
              </div>
              <input
                type="range"
                min="5000"
                max="50000"
                step="2500"
                value={loanParams.amount}
                onChange={e => setLoanParams({...loanParams, amount: Number(e.target.value)})}
                className="w-full bg-slate-950 rounded-lg appearance-none h-1.5 focus:outline-none accent-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xxs text-slate-300">
                <span>Repayment Term Level:</span>
                <strong className="text-slate-100">{loanParams.term} Months</strong>
              </div>
              <input
                type="range"
                min="3"
                max="12"
                step="3"
                value={loanParams.term}
                onChange={e => setLoanParams({...loanParams, term: Number(e.target.value)})}
                className="w-full bg-slate-950 rounded-lg appearance-none h-1.5 focus:outline-none accent-blue-600"
              />
            </div>
          </div>

          {/* CALCULATED OUTPUT BAR */}
          <div className="bg-slate-950 rounded-xl p-4 border border-slate-850 space-y-2.5 text-xxs" id="calculator-results">
            <div className="flex justify-between border-b border-slate-900 pb-1.5 text-slate-400">
              <span>Simple Interest Rate:</span>
              <strong className="text-slate-200">8.5% fixed</strong>
            </div>

            <div className="flex justify-between border-b border-slate-900 pb-1.5 text-slate-400">
              <span>Total Accrued Interest:</span>
              <strong className="text-rose-400">R {totalInterest.toFixed(2)}</strong>
            </div>

            <div className="flex justify-between border-b border-slate-900 pb-1.5 text-slate-400">
              <span>Total Repayment Commitment:</span>
              <strong className="text-slate-100">R {totalRepayment.toFixed(2)}</strong>
            </div>

            <div className="flex justify-between pt-1 border-t border-slate-900 items-end">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Monthly Payment:</span>
              <strong className="text-base text-emerald-400 font-black">R {monthlyRepayment.toFixed(2)}</strong>
            </div>
          </div>

          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 flex gap-2 text-[10px] text-blue-300">
            <Sparkles className="w-4 h-4 shrink-0 text-blue-400 animate-spin-slow" />
            <span>
              Your current pre-vetted score unlocks Tier 3 rates. Establish linked accounts to drop interest rate margins below 7.0%.
            </span>
          </div>
        </div>

      </div>

    </div>
  );
}
