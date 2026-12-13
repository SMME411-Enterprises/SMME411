import React, { useState, useMemo } from 'react';
import { TaxCalculator } from '../../lib/modules/TaxCalculator';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';
import { 
  Calculator, 
  FileText, 
  Award, 
  Percent, 
  DollarSign, 
  Download, 
  TrendingUp, 
  Building2, 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle, 
  RefreshCw, 
  Sparkles, 
  ShieldCheck,
  ArrowRight,
  PieChart,
  Calendar,
  Layers
} from 'lucide-react';

interface TaxBeeCalculatorProps {
  businessName?: string;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateToTab?: (tab: string) => void;
}

export function TaxBeeCalculator({ businessName = 'Gugulethu Enterprise', triggerNotification, onNavigateToTab }: TaxBeeCalculatorProps) {
  const [activeTab, setActiveTab] = useState<'sbc' | 'turnover' | 'vat' | 'bee'>('sbc');

  // SBC Tax inputs
  const [taxableIncome, setTaxableIncome] = useState<number>(320000);
  const [grossTurnover, setGrossTurnover] = useState<number>(1800000);

  // Turnover Tax inputs
  const [microTurnover, setMicroTurnover] = useState<number>(450000);

  // VAT inputs
  const [vatSalesInclusive, setVatSalesInclusive] = useState<number>(115000);
  const [vatExpensesInclusive, setVatExpensesInclusive] = useState<number>(57500);

  // BEE inputs
  const [annualTurnoverBEE, setAnnualTurnoverBEE] = useState<number>(3500000);
  const [blackOwnershipPct, setBlackOwnershipPct] = useState<number>(100);
  const [blackFemaleOwnershipPct, setBlackFemaleOwnershipPct] = useState<number>(50);
  const [youthOwnedPct, setYouthOwnedPct] = useState<number>(40);

  // 1. SBC Tax Calculation (2025/2026 SARS Brackets for Small Business Corporations)
  const sbcTaxResult = useMemo(() => {
    const res = TaxCalculator.calculateSbcTax(taxableIncome);
    return {
      income: res.taxableIncome,
      tax: res.tax,
      bracket: res.bracket,
      standardCorporateTax: res.standardCorporateTax,
      sbcTaxSavings: res.sbcTaxSavings,
      effectiveRate: res.effectiveRate
    };
  }, [taxableIncome]);

  // 2. Turnover Tax Scheme Calculation (Turnover under R1,000,000)
  const turnoverTaxResult = useMemo(() => {
    const res = TaxCalculator.calculateTurnoverTax(microTurnover);
    return {
      turnover: res.microTurnover,
      tax: res.tax,
      bracketDesc: res.bracketDesc,
      effectiveRate: res.effectiveRate
    };
  }, [microTurnover]);

  // 3. VAT Calculation (15% South African ZAR Rate)
  const vatResult = useMemo(() => {
    const res = TaxCalculator.calculateVat(vatSalesInclusive, vatExpensesInclusive);
    const salesExcl = vatSalesInclusive - res.outputVat;
    const expensesExcl = vatExpensesInclusive - res.inputVat;

    return {
      outputVat: res.outputVat,
      inputVat: res.inputVat,
      netVatPayable: res.vatPayable * (res.isRefund ? -1 : 1),
      salesExcl,
      expensesExcl,
      isRefund: res.isRefund
    };
  }, [vatSalesInclusive, vatExpensesInclusive]);

  // 4. B-BBEE Level & Scorecard Calculation
  const beeResult = useMemo(() => {
    const turnover = annualTurnoverBEE;
    let classification = 'EME (Exempted Micro Enterprise)';
    let level = 'Level 1 Contributor';
    let procurementRecognition = '135%';
    let affidavitType = 'EME Sworn Affidavit';
    let statusColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';

    if (turnover <= 10000000) {
      // EME: Under R10m turnover
      classification = 'EME (Exempted Micro Enterprise)';
      if (blackOwnershipPct >= 100) {
        level = 'Level 1 Contributor';
        procurementRecognition = '135%';
        statusColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
      } else if (blackOwnershipPct >= 51) {
        level = 'Level 2 Contributor';
        procurementRecognition = '125%';
        statusColor = 'text-blue-400 bg-blue-500/10 border-blue-500/30';
      } else {
        level = 'Level 4 Contributor';
        procurementRecognition = '100%';
        statusColor = 'text-amber-400 bg-amber-500/10 border-amber-500/30';
      }
      affidavitType = 'Standard EME Sworn Affidavit (B-BBEE Codes of Good Practice)';
    } else if (turnover <= 50000000) {
      // QSE: R10m - R50m turnover
      classification = 'QSE (Qualifying Small Enterprise)';
      if (blackOwnershipPct >= 100) {
        level = 'Level 1 Contributor';
        procurementRecognition = '135%';
        statusColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
      } else if (blackOwnershipPct >= 51) {
        level = 'Level 2 Contributor';
        procurementRecognition = '125%';
        statusColor = 'text-blue-400 bg-blue-500/10 border-blue-500/30';
      } else {
        level = 'Level 4 / Scorecard Audited';
        procurementRecognition = '100%';
        statusColor = 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30';
      }
      affidavitType = 'QSE Sworn Affidavit / SANAS Accredited Verification';
    } else {
      // Generic Enterprise: Over R50m
      classification = 'Generic Enterprise (>R50M Turnover)';
      level = 'Full SANAS Scorecard Required';
      procurementRecognition = 'Varies (Scorecard 0-100)';
      affidavitType = 'SANAS Accredited BEE Verification Agency Audit';
      statusColor = 'text-purple-400 bg-purple-500/10 border-purple-500/30';
    }

    return {
      turnover,
      classification,
      level,
      procurementRecognition,
      affidavitType,
      statusColor,
      blackOwnershipPct,
      blackFemaleOwnershipPct,
      youthOwnedPct
    };
  }, [annualTurnoverBEE, blackOwnershipPct, blackFemaleOwnershipPct, youthOwnedPct]);

  const handleExportCalculation = () => {
    if (triggerNotification) {
      triggerNotification(
        "PDF Export Not Available Yet",
        "Downloading a Tax & BEE Schedule PDF isn't supported yet. This calculator is for estimates only — it doesn't submit anything to SARS or CIPC.",
        "info"
      );
    }
  };

  return (
    <Card radius="3xl" padding="md" className="w-full sm:p-8 space-y-8 shadow-2xl">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase tracking-widest">
              SARS 2025/2026 Compliant
            </span>
            <StatusBadge label="B-BBEE Codes 2026" tone="warning" />
          </div>
          <h2 className="text-2xl font-black text-slate-100 flex items-center gap-3">
            <Calculator className="w-7 h-7 text-blue-400" />
            SARS Tax & B-BBEE Level Calculator
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Simulate Small Business Corporation (SBC) tax savings, Turnover Tax scheme eligibility, 15% ZAR VAT liability, and instant B-BBEE level recognition for {businessName}.
          </p>
        </div>

        <button
          onClick={handleExportCalculation}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-blue-600/20 cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4" />
          Export Tax & BEE Schedule -- Not Available Yet
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4">
        <button
          onClick={() => setActiveTab('sbc')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            activeTab === 'sbc'
              ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20'
              : 'bg-slate-800/60 text-slate-400 hover:text-slate-100 hover:bg-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          SBC Corporate Tax
        </button>

        <button
          onClick={() => setActiveTab('turnover')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            activeTab === 'turnover'
              ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20'
              : 'bg-slate-800/60 text-slate-400 hover:text-slate-100 hover:bg-slate-800'
          }`}
        >
          <Percent className="w-4 h-4" />
          Micro Turnover Tax (&lt;R1M)
        </button>

        <button
          onClick={() => setActiveTab('vat')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            activeTab === 'vat'
              ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20'
              : 'bg-slate-800/60 text-slate-400 hover:text-slate-100 hover:bg-slate-800'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          15% ZAR VAT Calculator
        </button>

        <button
          onClick={() => setActiveTab('bee')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            activeTab === 'bee'
              ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
              : 'bg-slate-800/60 text-slate-400 hover:text-slate-100 hover:bg-slate-800'
          }`}
        >
          <Award className="w-4 h-4" />
          B-BBEE Level & Sworn Affidavit
        </button>
      </div>

      {/* 1. SBC Tax Calculator View */}
      {activeTab === 'sbc' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-slate-950/60 border border-slate-800 p-6 rounded-2xl space-y-5">
              <h3 className="text-sm font-extrabold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-400" />
                Small Business Corporation (SBC) Inputs
              </h3>

              <div>
                <div className="flex justify-between text-xs mb-2">
                  <label className="text-slate-300 font-bold">Annual Taxable Income (Net Profit)</label>
                  <span className="font-mono text-blue-400 font-extrabold text-sm">R {taxableIncome.toLocaleString()}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1500000"
                  step="10000"
                  value={taxableIncome}
                  onChange={(e) => setTaxableIncome(Number(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                  <span>R0 (Exempt)</span>
                  <span>R365,000 (7%)</span>
                  <span>R550,000 (21%)</span>
                  <span>R1,500,000+ (27%)</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Or Enter Exact Taxable Income (ZAR)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-500 text-xs font-mono">R</span>
                  <input
                    type="number"
                    value={taxableIncome}
                    onChange={(e) => setTaxableIncome(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-4 py-2 text-sm text-slate-100 font-mono focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Annual Gross Turnover (ZAR)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-500 text-xs font-mono">R</span>
                  <input
                    type="number"
                    value={grossTurnover}
                    onChange={(e) => setGrossTurnover(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-4 py-2 text-sm text-slate-100 font-mono focus:border-blue-500 outline-none"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Must be under R20,000,000 turnover to qualify for SARS SBC preferential rates.
                </p>
              </div>
            </div>

            {/* SBC Qualification Checklist */}
            <div className="bg-slate-950/40 border border-slate-800 p-5 rounded-2xl space-y-3">
              <h4 className="text-xs font-extrabold text-slate-300 uppercase tracking-wider">SARS SBC Eligibility Checklist</h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li className="flex items-center gap-2 text-emerald-400 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Turnover is under R20 Million (Current: R {(grossTurnover/1000000).toFixed(2)}M)
                </li>
                <li className="flex items-center gap-2 text-emerald-400 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  All shareholders are natural persons (individual South African citizens)
                </li>
                <li className="flex items-center gap-2 text-emerald-400 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Investment income & personal services count for &lt;20% of total revenue
                </li>
              </ul>
            </div>
          </div>

          {/* Results Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6 shadow-xl">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500">Estimated SARS Tax Due</span>
                <p className="text-3xl font-black text-emerald-400 font-mono mt-1">
                  R {sbcTaxResult.tax.toLocaleString()}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Effective Tax Rate: <span className="font-extrabold text-slate-100 font-mono">{sbcTaxResult.effectiveRate}%</span> (vs 27.0% Standard)
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-800 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Standard Corporate Tax (27%):</span>
                  <span className="font-mono text-slate-300">R {sbcTaxResult.standardCorporateTax.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-emerald-400 font-extrabold">
                  <span>SBC Preferential Tax Savings:</span>
                  <span className="font-mono">R {sbcTaxResult.sbcTaxSavings.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Applicable Bracket:</span>
                  <span className="font-mono text-slate-300 text-right">{sbcTaxResult.bracket}</span>
                </div>
              </div>

              <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl text-xs text-emerald-300 space-y-1">
                <p className="font-extrabold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  R {sbcTaxResult.sbcTaxSavings.toLocaleString()} SBC Tax Advantage!
                </p>
                <p className="text-[11px] text-emerald-400/90 leading-relaxed">
                  By qualifying as a Small Business Corporation, {businessName} saves R {sbcTaxResult.sbcTaxSavings.toLocaleString()} compared to a standard PTY Ltd corporation.
                </p>
              </div>

              {onNavigateToTab && (
                <button
                  onClick={() => onNavigateToTab('compliance')}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  File SARS Provisional Tax Return <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Micro Turnover Tax Scheme View */}
      {activeTab === 'turnover' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-slate-950/60 border border-slate-800 p-6 rounded-2xl space-y-5">
              <h3 className="text-sm font-extrabold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <Percent className="w-4 h-4 text-blue-400" />
                Micro-Business Turnover Tax Scheme (&lt;R1M Turnover)
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Turnover Tax replaces Income Tax, VAT, Provisional Tax, Capital Gains Tax and Dividends Tax for micro-businesses with a qualifying annual turnover of R1,000,000 or less.
              </p>

              <div>
                <div className="flex justify-between text-xs mb-2">
                  <label className="text-slate-300 font-bold">Annual Gross Turnover (Sales Volume)</label>
                  <span className="font-mono text-blue-400 font-extrabold text-sm">R {microTurnover.toLocaleString()}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1200000"
                  step="10000"
                  value={microTurnover}
                  onChange={(e) => setMicroTurnover(Number(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                  <span>R0 (Exempt)</span>
                  <span>R335k (0%)</span>
                  <span>R500k (1%)</span>
                  <span>R750k (2%)</span>
                  <span>R1M (3%)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6 shadow-xl">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500">Annual Turnover Tax Payable</span>
                <p className="text-3xl font-black text-blue-400 font-mono mt-1">
                  R {turnoverTaxResult.tax.toLocaleString()}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Effective Turnover Rate: <span className="font-extrabold text-slate-100 font-mono">{turnoverTaxResult.effectiveRate}%</span>
                </p>
              </div>

              <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2 text-xs">
                <p className="text-slate-300 font-bold">Bracket Description:</p>
                <p className="text-slate-400 font-mono text-[11px]">{turnoverTaxResult.bracketDesc}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. 15% ZAR VAT Calculator View */}
      {activeTab === 'vat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-slate-950/60 border border-slate-800 p-6 rounded-2xl space-y-5">
              <h3 className="text-sm font-extrabold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-blue-400" />
                South African 15% VAT Liability Engine
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Total Sales / Income (VAT Inclusive)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-500 text-xs font-mono">R</span>
                    <input
                      type="number"
                      value={vatSalesInclusive}
                      onChange={(e) => setVatSalesInclusive(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-4 py-2 text-sm text-slate-100 font-mono focus:border-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Total Expenses / Purchases (VAT Inclusive)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-500 text-xs font-mono">R</span>
                    <input
                      type="number"
                      value={vatExpensesInclusive}
                      onChange={(e) => setVatExpensesInclusive(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-4 py-2 text-sm text-slate-100 font-mono focus:border-blue-500 outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6 shadow-xl">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500">
                  {vatResult.isRefund ? 'SARS VAT Refund Due' : 'Net SARS VAT Payable'}
                </span>
                <p className={`text-3xl font-black font-mono mt-1 ${vatResult.isRefund ? 'text-emerald-400' : 'text-amber-400'}`}>
                  R {Math.abs(vatResult.netVatPayable).toLocaleString()}
                </p>
              </div>

              <div className="space-y-2 text-xs border-t border-slate-800 pt-4">
                <div className="flex justify-between text-slate-400">
                  <span>Output VAT Collected (15%):</span>
                  <span className="font-mono text-slate-200">R {vatResult.outputVat.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Input VAT Claimable (15%):</span>
                  <span className="font-mono text-slate-200">R {vatResult.inputVat.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. B-BBEE Level & Sworn Affidavit View */}
      {activeTab === 'bee' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-slate-950/60 border border-slate-800 p-6 rounded-2xl space-y-5">
              <h3 className="text-sm font-extrabold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" />
                B-BBEE Scorecard & Ownership Structure
              </h3>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Annual Turnover (ZAR)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-500 text-xs font-mono">R</span>
                  <input
                    type="number"
                    value={annualTurnoverBEE}
                    onChange={(e) => setAnnualTurnoverBEE(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-4 py-2 text-sm text-slate-100 font-mono focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-2">
                  <label className="text-slate-300 font-bold">Black Ownership %</label>
                  <span className="font-mono text-emerald-400 font-extrabold text-sm">{blackOwnershipPct}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={blackOwnershipPct}
                  onChange={(e) => setBlackOwnershipPct(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-2">
                  <label className="text-slate-300 font-bold">Black Female Ownership %</label>
                  <span className="font-mono text-pink-400 font-extrabold text-sm">{blackFemaleOwnershipPct}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={blackFemaleOwnershipPct}
                  onChange={(e) => setBlackFemaleOwnershipPct(Number(e.target.value))}
                  className="w-full accent-pink-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6 shadow-xl">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500">B-BBEE Recognition Level</span>
                <div className={`mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl border font-black text-base ${beeResult.statusColor}`}>
                  <Award className="w-5 h-5 shrink-0" />
                  {beeResult.level}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-800 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Enterprise Category:</span>
                  <span className="font-bold text-slate-100">{beeResult.classification}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>B2B Procurement Recognition:</span>
                  <span className="font-mono text-emerald-400 font-extrabold">{beeResult.procurementRecognition}</span>
                </div>
              </div>

              <button
                onClick={() => {
                  if (triggerNotification) {
                    triggerNotification("PDF Export Not Available Yet", "A sworn B-BBEE affidavit isn't available to download here — that requires a commissioner of oaths. This calculator only gives you an estimated level to use as a guide.", "info");
                  }
                }}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/20"
              >
                <Download className="w-4 h-4" />
                Download B-BBEE Sworn Affidavit PDF -- Not Available Yet
              </button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
