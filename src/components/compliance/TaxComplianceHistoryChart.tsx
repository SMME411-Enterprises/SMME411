import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  FileCheck,
  Landmark,
  TrendingUp,
  Download,
  Filter,
  CheckCircle,
  Clock,
  Building2,
  DollarSign,
  Shield,
  FileText,
  Award,
  ChevronRight,
  ExternalLink,
  Info
} from 'lucide-react';
import { BusinessInfo } from '../../types';

export interface TaxFilingRecord {
  id: string;
  agency: 'SARS' | 'CIPC' | 'LABOUR' | 'MUNICIPALITY';
  title: string;
  referenceNo: string;
  filedDate: string;
  amountZar?: number;
  status: 'verified' | 'pending' | 'late_waived';
  hash: string;
}

export interface MonthlyComplianceData {
  monthKey: string;
  monthName: string;
  year: number;
  overallScore: number;
  sarsScore: number;
  cipcScore: number;
  labourScore: number;
  municipalScore: number;
  filedOnTimeCount: number;
  totalObligationsCount: number;
  taxPaidZar: number;
  penaltiesSavedZar: number;
  status: 'compliant' | 'minor_delay' | 'audit_cleared';
  filings: TaxFilingRecord[];
}

export interface TaxComplianceHistoryChartProps {
  businessInfo?: Partial<BusinessInfo>;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

const HISTORICAL_12_MONTH_DATA: MonthlyComplianceData[] = [
  {
    monthKey: '2025-08',
    monthName: "Aug '25",
    year: 2025,
    overallScore: 84,
    sarsScore: 85,
    cipcScore: 90,
    labourScore: 80,
    municipalScore: 80,
    filedOnTimeCount: 3,
    totalObligationsCount: 3,
    taxPaidZar: 4200,
    penaltiesSavedZar: 1500,
    status: 'compliant',
    filings: [
      { id: 'f-801', agency: 'SARS', title: 'EMP201 Monthly PAYE/UIF', referenceNo: 'SARS-2025-08-9921', filedDate: 'Aug 05, 2025', amountZar: 3200, status: 'verified', hash: '0x8a92...ef31' },
      { id: 'f-802', agency: 'LABOUR', title: 'UIF Monthly Declaration', referenceNo: 'UIF-8812-AUG25', filedDate: 'Aug 06, 2025', amountZar: 1000, status: 'verified', hash: '0x12b4...441a' },
      { id: 'f-803', agency: 'CIPC', title: 'Annual Return Confirmation', referenceNo: 'CIPC-AR-2025-08', filedDate: 'Aug 12, 2025', amountZar: 450, status: 'verified', hash: '0x99a1...112c' }
    ]
  },
  {
    monthKey: '2025-09',
    monthName: "Sep '25",
    year: 2025,
    overallScore: 88,
    sarsScore: 90,
    cipcScore: 90,
    labourScore: 85,
    municipalScore: 85,
    filedOnTimeCount: 3,
    totalObligationsCount: 3,
    taxPaidZar: 5800,
    penaltiesSavedZar: 1800,
    status: 'compliant',
    filings: [
      { id: 'f-901', agency: 'SARS', title: 'EMP201 Monthly PAYE/UIF', referenceNo: 'SARS-2025-09-1029', filedDate: 'Sep 06, 2025', amountZar: 3400, status: 'verified', hash: '0x77c2...3211' },
      { id: 'f-902', agency: 'SARS', title: 'VAT201 Bi-Monthly Return', referenceNo: 'SARS-VAT-2025-04', filedDate: 'Sep 24, 2025', amountZar: 2400, status: 'verified', hash: '0x33e5...8912' }
    ]
  },
  {
    monthKey: '2025-10',
    monthName: "Oct '25",
    year: 2025,
    overallScore: 82,
    sarsScore: 80,
    cipcScore: 85,
    labourScore: 82,
    municipalScore: 80,
    filedOnTimeCount: 2,
    totalObligationsCount: 3,
    taxPaidZar: 3600,
    penaltiesSavedZar: 1200,
    status: 'minor_delay',
    filings: [
      { id: 'f-1001', agency: 'SARS', title: 'EMP201 Monthly PAYE/UIF', referenceNo: 'SARS-2025-10-8811', filedDate: 'Oct 07, 2025', amountZar: 2600, status: 'verified', hash: '0x66b1...9041' },
      { id: 'f-1002', agency: 'LABOUR', title: 'Workplace Equity Audit', referenceNo: 'DOL-EE-2025-10', filedDate: 'Oct 14, 2025', status: 'late_waived', hash: '0x44f9...1203' }
    ]
  },
  {
    monthKey: '2025-11',
    monthName: "Nov '25",
    year: 2025,
    overallScore: 91,
    sarsScore: 92,
    cipcScore: 95,
    labourScore: 88,
    municipalScore: 90,
    filedOnTimeCount: 3,
    totalObligationsCount: 3,
    taxPaidZar: 6200,
    penaltiesSavedZar: 2100,
    status: 'compliant',
    filings: [
      { id: 'f-1101', agency: 'SARS', title: 'EMP201 Monthly PAYE/UIF', referenceNo: 'SARS-2025-11-4402', filedDate: 'Nov 05, 2025', amountZar: 3800, status: 'verified', hash: '0x11a3...4490' },
      { id: 'f-1102', agency: 'SARS', title: 'VAT201 Bi-Monthly Return', referenceNo: 'SARS-VAT-2025-05', filedDate: 'Nov 22, 2025', amountZar: 2400, status: 'verified', hash: '0x55d8...0012' }
    ]
  },
  {
    monthKey: '2025-12',
    monthName: "Dec '25",
    year: 2025,
    overallScore: 94,
    sarsScore: 95,
    cipcScore: 95,
    labourScore: 92,
    municipalScore: 94,
    filedOnTimeCount: 4,
    totalObligationsCount: 4,
    taxPaidZar: 7800,
    penaltiesSavedZar: 2500,
    status: 'compliant',
    filings: [
      { id: 'f-1201', agency: 'SARS', title: 'EMP201 Monthly PAYE/UIF', referenceNo: 'SARS-2025-12-0091', filedDate: 'Dec 04, 2025', amountZar: 4100, status: 'verified', hash: '0x22c4...7710' },
      { id: 'f-1202', agency: 'MUNICIPALITY', title: 'Annual Spaza Operating License Renewal', referenceNo: 'MUNI-CPT-DEC25-881', filedDate: 'Dec 12, 2025', amountZar: 1200, status: 'verified', hash: '0x88e1...3304' },
      { id: 'f-1203', agency: 'CIPC', title: 'Beneficial Ownership Register Audit', referenceNo: 'CIPC-BOR-2025-12', filedDate: 'Dec 18, 2025', status: 'verified', hash: '0x99a4...6612' }
    ]
  },
  {
    monthKey: '2026-01',
    monthName: "Jan '26",
    year: 2026,
    overallScore: 90,
    sarsScore: 90,
    cipcScore: 92,
    labourScore: 88,
    municipalScore: 90,
    filedOnTimeCount: 3,
    totalObligationsCount: 3,
    taxPaidZar: 4900,
    penaltiesSavedZar: 1800,
    status: 'compliant',
    filings: [
      { id: 'f-101', agency: 'SARS', title: 'EMP201 Monthly PAYE/UIF', referenceNo: 'SARS-2026-01-3312', filedDate: 'Jan 06, 2026', amountZar: 3400, status: 'verified', hash: '0x77f1...8820' },
      { id: 'f-102', agency: 'SARS', title: 'VAT201 Bi-Monthly Return', referenceNo: 'SARS-VAT-2026-01', filedDate: 'Jan 23, 2026', amountZar: 1500, status: 'verified', hash: '0x44a2...9931' }
    ]
  },
  {
    monthKey: '2026-02',
    monthName: "Feb '26",
    year: 2026,
    overallScore: 96,
    sarsScore: 98,
    cipcScore: 95,
    labourScore: 94,
    municipalScore: 96,
    filedOnTimeCount: 4,
    totalObligationsCount: 4,
    taxPaidZar: 11200,
    penaltiesSavedZar: 3400,
    status: 'audit_cleared',
    filings: [
      { id: 'f-201', agency: 'SARS', title: 'EMP201 Monthly PAYE/UIF', referenceNo: 'SARS-2026-02-7714', filedDate: 'Feb 05, 2026', amountZar: 3800, status: 'verified', hash: '0x55b2...1109' },
      { id: 'f-202', agency: 'SARS', title: 'IRP6 Provisional Tax (2nd Period)', referenceNo: 'SARS-IRP6-2026-2', filedDate: 'Feb 26, 2026', amountZar: 7400, status: 'verified', hash: '0x33c1...4401' }
    ]
  },
  {
    monthKey: '2026-03',
    monthName: "Mar '26",
    year: 2026,
    overallScore: 92,
    sarsScore: 94,
    cipcScore: 92,
    labourScore: 90,
    municipalScore: 92,
    filedOnTimeCount: 3,
    totalObligationsCount: 3,
    taxPaidZar: 5500,
    penaltiesSavedZar: 2000,
    status: 'compliant',
    filings: [
      { id: 'f-301', agency: 'SARS', title: 'EMP201 Monthly PAYE/UIF', referenceNo: 'SARS-2026-03-9021', filedDate: 'Mar 06, 2026', amountZar: 3600, status: 'verified', hash: '0x11e4...8821' },
      { id: 'f-302', agency: 'SARS', title: 'VAT201 Bi-Monthly Return', referenceNo: 'SARS-VAT-2026-02', filedDate: 'Mar 24, 2026', amountZar: 1900, status: 'verified', hash: '0x88b3...2210' }
    ]
  },
  {
    monthKey: '2026-04',
    monthName: "Apr '26",
    year: 2026,
    overallScore: 95,
    sarsScore: 96,
    cipcScore: 96,
    labourScore: 92,
    municipalScore: 95,
    filedOnTimeCount: 3,
    totalObligationsCount: 3,
    taxPaidZar: 4800,
    penaltiesSavedZar: 1900,
    status: 'compliant',
    filings: [
      { id: 'f-401', agency: 'SARS', title: 'EMP201 Monthly PAYE/UIF', referenceNo: 'SARS-2026-04-1182', filedDate: 'Apr 05, 2026', amountZar: 3800, status: 'verified', hash: '0x33d1...9902' },
      { id: 'f-402', agency: 'LABOUR', title: 'UIF Monthly Declaration', referenceNo: 'UIF-8812-APR26', filedDate: 'Apr 06, 2026', amountZar: 1000, status: 'verified', hash: '0x66c3...1140' }
    ]
  },
  {
    monthKey: '2026-05',
    monthName: "May '26",
    year: 2026,
    overallScore: 97,
    sarsScore: 98,
    cipcScore: 98,
    labourScore: 95,
    municipalScore: 96,
    filedOnTimeCount: 4,
    totalObligationsCount: 4,
    taxPaidZar: 8900,
    penaltiesSavedZar: 2800,
    status: 'compliant',
    filings: [
      { id: 'f-501', agency: 'SARS', title: 'EMP201 Monthly PAYE/UIF', referenceNo: 'SARS-2026-05-4421', filedDate: 'May 06, 2026', amountZar: 4200, status: 'verified', hash: '0x99a2...3310' },
      { id: 'f-502', agency: 'LABOUR', title: 'COIDA Compensation Fund Annual Return', referenceNo: 'DOL-COIDA-2026', filedDate: 'May 28, 2026', amountZar: 2100, status: 'verified', hash: '0x22b1...7740' },
      { id: 'f-503', agency: 'SARS', title: 'VAT201 Bi-Monthly Return', referenceNo: 'SARS-VAT-2026-03', filedDate: 'May 24, 2026', amountZar: 2600, status: 'verified', hash: '0x77c4...5512' }
    ]
  },
  {
    monthKey: '2026-06',
    monthName: "Jun '26",
    year: 2026,
    overallScore: 96,
    sarsScore: 96,
    cipcScore: 98,
    labourScore: 94,
    municipalScore: 96,
    filedOnTimeCount: 3,
    totalObligationsCount: 3,
    taxPaidZar: 5100,
    penaltiesSavedZar: 2000,
    status: 'compliant',
    filings: [
      { id: 'f-601', agency: 'SARS', title: 'EMP201 Monthly PAYE/UIF', referenceNo: 'SARS-2026-06-8820', filedDate: 'Jun 05, 2026', amountZar: 4100, status: 'verified', hash: '0x44d2...0091' },
      { id: 'f-602', agency: 'LABOUR', title: 'UIF Monthly Declaration', referenceNo: 'UIF-8812-JUN26', filedDate: 'Jun 06, 2026', amountZar: 1000, status: 'verified', hash: '0x88e2...1142' }
    ]
  },
  {
    monthKey: '2026-07',
    monthName: "Jul '26",
    year: 2026,
    overallScore: 98,
    sarsScore: 99,
    cipcScore: 100,
    labourScore: 96,
    municipalScore: 97,
    filedOnTimeCount: 4,
    totalObligationsCount: 4,
    taxPaidZar: 10200,
    penaltiesSavedZar: 3200,
    status: 'audit_cleared',
    filings: [
      { id: 'f-701', agency: 'SARS', title: 'EMP201 Monthly PAYE/UIF', referenceNo: 'SARS-2026-07-0012', filedDate: 'Jul 04, 2026', amountZar: 4400, status: 'verified', hash: '0x11b5...9930' },
      { id: 'f-702', agency: 'SARS', title: 'VAT201 Bi-Monthly Return', referenceNo: 'SARS-VAT-2026-04', filedDate: 'Jul 22, 2026', amountZar: 5800, status: 'verified', hash: '0x55c3...4412' },
      { id: 'f-703', agency: 'CIPC', title: 'Annual Co-op Compliance Clearance', referenceNo: 'CIPC-ACC-2026-07', filedDate: 'Jul 29, 2026', status: 'verified', hash: '0x99e1...2210' }
    ]
  }
];

export function TaxComplianceHistoryChart({
  businessInfo = {},
  onTriggerNotification
}: TaxComplianceHistoryChartProps) {
  const [viewMode, setViewMode] = useState<'overall' | 'agencies' | 'filings' | 'payments'>('overall');
  const [selectedAgency, setSelectedAgency] = useState<'ALL' | 'SARS' | 'CIPC' | 'LABOUR' | 'MUNICIPALITY'>('ALL');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('2026-07');

  // Filtered dataset according to selected agency
  const chartData = useMemo(() => {
    return HISTORICAL_12_MONTH_DATA.map((d) => {
      let score = d.overallScore;
      if (selectedAgency === 'SARS') score = d.sarsScore;
      if (selectedAgency === 'CIPC') score = d.cipcScore;
      if (selectedAgency === 'LABOUR') score = d.labourScore;
      if (selectedAgency === 'MUNICIPALITY') score = d.municipalScore;

      return {
        ...d,
        displayScore: score
      };
    });
  }, [selectedAgency]);

  // Selected month detail record
  const selectedMonthData = useMemo(() => {
    return HISTORICAL_12_MONTH_DATA.find((m) => m.monthKey === selectedMonthKey) || HISTORICAL_12_MONTH_DATA[HISTORICAL_12_MONTH_DATA.length - 1];
  }, [selectedMonthKey]);

  // Calculate 12-Month Aggregate Metrics
  const aggregateMetrics = useMemo(() => {
    const totalScoreSum = HISTORICAL_12_MONTH_DATA.reduce((acc, curr) => acc + curr.overallScore, 0);
    const avgScore = Math.round((totalScoreSum / HISTORICAL_12_MONTH_DATA.length) * 10) / 10;
    const totalTaxPaid = HISTORICAL_12_MONTH_DATA.reduce((acc, curr) => acc + curr.taxPaidZar, 0);
    const totalPenaltiesSaved = HISTORICAL_12_MONTH_DATA.reduce((acc, curr) => acc + curr.penaltiesSavedZar, 0);
    const totalFiled = HISTORICAL_12_MONTH_DATA.reduce((acc, curr) => acc + curr.filedOnTimeCount, 0);
    const totalRequired = HISTORICAL_12_MONTH_DATA.reduce((acc, curr) => acc + curr.totalObligationsCount, 0);
    const onTimePercentage = Math.round((totalFiled / totalRequired) * 1000) / 10;

    return {
      avgScore,
      totalTaxPaid,
      totalPenaltiesSaved,
      totalFiled,
      totalRequired,
      onTimePercentage
    };
  }, []);

  const handleBarOrPointClick = (entry: any) => {
    if (entry && entry.monthKey) {
      setSelectedMonthKey(entry.monthKey);
    }
  };

  const handleExportCertificate = () => {
    try {
      const bName = businessInfo.name || 'Gugulethu Spaza Co-op';
      const payload = {
        title: '12-Month Tax & Regulatory Compliance Audit History',
        businessName: bName,
        generatedAt: new Date().toISOString(),
        metrics: aggregateMetrics,
        monthlyAuditHistory: HISTORICAL_12_MONTH_DATA
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `tax_regulatory_compliance_12mo_${bName.replace(/\s+/g, '_')}_${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      if (onTriggerNotification) {
        onTriggerNotification('12-Month Tax & Regulatory Audit Certificate exported successfully!', 'success');
      }
    } catch (e) {
      console.error('Failed to export compliance history JSON', e);
    }
  };

  // Custom Chart Tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data: MonthlyComplianceData = payload[0].payload;
      return (
        <div className="bg-slate-900 border border-slate-750 p-3 rounded-xl shadow-2xl font-mono text-xs space-y-2 max-w-xs z-50">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 gap-3">
            <span className="font-extrabold text-white flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              {data.monthName} {data.year}
            </span>
            <span className="text-emerald-400 font-bold bg-emerald-950 px-2 py-0.5 rounded text-[10px] border border-emerald-800">
              {data.overallScore}% Score
            </span>
          </div>

          <div className="space-y-1 text-[11px] font-sans">
            <div className="flex justify-between text-slate-300">
              <span>SARS Tax Standing:</span>
              <strong className="text-blue-400 font-mono">{data.sarsScore}%</strong>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>CIPC Governance:</span>
              <strong className="text-amber-400 font-mono">{data.cipcScore}%</strong>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Labour & COIDA:</span>
              <strong className="text-purple-400 font-mono">{data.labourScore}%</strong>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Municipal Bylaws:</span>
              <strong className="text-teal-400 font-mono">{data.municipalScore}%</strong>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-1.5 flex justify-between items-center text-[10px] font-mono text-slate-400">
            <span>Tax Settled:</span>
            <strong className="text-emerald-300 font-bold">R {data.taxPaidZar.toLocaleString()}</strong>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-2xl font-mono space-y-6">

      {/* HEADER BAR WITH CONTROLS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-850">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-950 border border-emerald-800 rounded-xl text-emerald-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                12-Month Tax & Regulatory Compliance History
              </h3>
              <p className="text-xs text-slate-400 font-sans mt-0.5">
                Interactive longitudinal trajectory of SARS tax, CIPC returns, Labour UIF & Municipal permits.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* AGENCY FILTER TOGGLE */}
          <div className="bg-slate-900 border border-slate-800 p-1 rounded-xl flex items-center gap-1">
            {(['ALL', 'SARS', 'CIPC', 'LABOUR', 'MUNICIPALITY'] as const).map((agency) => (
              <button
                key={agency}
                type="button"
                onClick={() => setSelectedAgency(agency)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                  selectedAgency === agency
                    ? 'bg-emerald-600 text-slate-950 font-black shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {agency === 'MUNICIPALITY' ? 'MUNI' : agency}
              </button>
            ))}
          </div>

          {/* VIEW MODE TOGGLE */}
          <div className="bg-slate-900 border border-slate-800 p-1 rounded-xl flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode('overall')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                viewMode === 'overall' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Score (%)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('agencies')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                viewMode === 'agencies' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Agencies
            </button>
            <button
              type="button"
              onClick={() => setViewMode('payments')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                viewMode === 'payments' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Tax Paid
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCertificate}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Download Compliance History Audit"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Export Audit</span>
          </button>
        </div>
      </div>

      {/* AGGREGATE SUMMARY METRIC CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 bg-slate-900/80 border border-slate-800 rounded-xl space-y-1">
          <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-emerald-400" />
            12-Mo Rating
          </div>
          <div className="text-xl font-black text-emerald-400 flex items-baseline gap-1.5">
            <span>{aggregateMetrics.avgScore}%</span>
            <span className="text-[10px] font-bold bg-emerald-950 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-800">
              Grade A+
            </span>
          </div>
          <div className="text-[10px] text-slate-400 font-sans">SARS & CIPC Good Standing</div>
        </div>

        <div className="p-3.5 bg-slate-900/80 border border-slate-800 rounded-xl space-y-1">
          <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
            On-Time Submissions
          </div>
          <div className="text-xl font-black text-white flex items-baseline gap-1.5">
            <span>{aggregateMetrics.onTimePercentage}%</span>
            <span className="text-[10px] text-slate-400 font-mono">
              ({aggregateMetrics.totalFiled}/{aggregateMetrics.totalRequired})
            </span>
          </div>
          <div className="text-[10px] text-slate-400 font-sans">Zero SARS Non-Filing Penalties</div>
        </div>

        <div className="p-3.5 bg-slate-900/80 border border-slate-800 rounded-xl space-y-1">
          <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1">
            <Landmark className="w-3.5 h-3.5 text-amber-400" />
            Total Tax & Fees Settled
          </div>
          <div className="text-xl font-black text-amber-300">
            R {aggregateMetrics.totalTaxPaid.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 font-sans">PAYE, VAT201 & Co-op Fees</div>
        </div>

        <div className="p-3.5 bg-slate-900/80 border border-slate-800 rounded-xl space-y-1">
          <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
            Late Penalties Avoided
          </div>
          <div className="text-xl font-black text-teal-300">
            R {aggregateMetrics.totalPenaltiesSaved.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 font-sans">Automated AI Reminders</div>
        </div>
      </div>

      {/* RECHARTS VISUAL CONTAINER */}
      <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-2xl relative space-y-3">
        
        {/* CHART TITLE & MODE INDICATOR */}
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-extrabold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <ActivityIcon className="w-4 h-4 text-emerald-400" />
            {viewMode === 'overall' && `12-Month Compliance Trajectory (${selectedAgency})`}
            {viewMode === 'agencies' && 'Multi-Agency Regulatory Performance (SARS, CIPC, Labour, Muni)'}
            {viewMode === 'payments' && 'Monthly Tax & Statutory Remittance Amounts (ZAR)'}
          </span>
          <span className="text-[10px] text-slate-500 font-mono">Click any data point for audit details</span>
        </div>

        <div className="w-full h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            {viewMode === 'overall' ? (
              <AreaChart data={chartData} onClick={handleBarOrPointClick}>
                <defs>
                  <linearGradient id="overallGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="monthName" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis domain={[60, 100]} stroke="#64748b" tick={{ fontSize: 11 }} unit="%" />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="displayScore"
                  name="Compliance Score (%)"
                  stroke="#10b981"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#overallGrad)"
                  activeDot={{ r: 6, stroke: '#ffffff', strokeWidth: 2 }}
                />
              </AreaChart>
            ) : viewMode === 'agencies' ? (
              <ComposedChart data={chartData} onClick={handleBarOrPointClick}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="monthName" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis domain={[60, 100]} stroke="#64748b" tick={{ fontSize: 11 }} unit="%" />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Line type="monotone" dataKey="sarsScore" name="SARS Tax" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="cipcScore" name="CIPC Corporate" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="labourScore" name="Labour & UIF" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="municipalScore" name="Municipal Bylaws" stroke="#14b8a6" strokeWidth={2.5} dot={{ r: 3 }} />
              </ComposedChart>
            ) : (
              <BarChart data={chartData} onClick={handleBarOrPointClick}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="monthName" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="taxPaidZar" name="Tax & Fees Settled (ZAR)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* MONTH BUTTON QUICK SELECTOR STRIP */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-850/80 pb-1 scrollbar-thin">
          {HISTORICAL_12_MONTH_DATA.map((m) => (
            <button
              key={m.monthKey}
              type="button"
              onClick={() => setSelectedMonthKey(m.monthKey)}
              className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border transition-all shrink-0 cursor-pointer ${
                selectedMonthKey === m.monthKey
                  ? 'bg-emerald-950 border-emerald-600 text-emerald-300 shadow'
                  : 'bg-slate-950/60 border-slate-850 text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>{m.monthName}</span>
              <span className="ml-1 font-mono text-emerald-400">({m.overallScore}%)</span>
            </button>
          ))}
        </div>

      </div>

      {/* SELECTED MONTH AUDIT BREAKDOWN LOG */}
      <div className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-slate-800 rounded-xl text-slate-200">
              <Calendar className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h4 className="text-sm font-black text-white uppercase tracking-wider">
                Audit Log for {selectedMonthData.monthName} {selectedMonthData.year}
              </h4>
              <span className="text-[10px] text-slate-400 font-sans">
                Verified eFiling submissions & official regulator timestamps
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-xs text-slate-400 block font-sans">Monthly Standing</span>
              <span className="text-sm font-black text-emerald-400">
                {selectedMonthData.overallScore}% Compliant
              </span>
            </div>
            <span className={`px-2.5 py-1 text-[10px] font-extrabold uppercase rounded border ${
              selectedMonthData.status === 'audit_cleared'
                ? 'bg-teal-950 text-teal-300 border-teal-800'
                : selectedMonthData.status === 'compliant'
                ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                : 'bg-amber-950 text-amber-300 border-amber-800'
            }`}>
              {selectedMonthData.status.replace('_', ' ')}
            </span>
          </div>
        </div>

        {/* DETAILED FILING ITEMS TABLE */}
        <div className="space-y-2">
          <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-slate-400" />
            Statutory Filings Executed in {selectedMonthData.monthName}:
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {selectedMonthData.filings.map((filing) => (
              <div
                key={filing.id}
                className="p-3 bg-slate-950 border border-slate-850 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                      filing.agency === 'SARS' ? 'bg-blue-950 text-blue-300 border border-blue-800' :
                      filing.agency === 'CIPC' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                      filing.agency === 'LABOUR' ? 'bg-purple-950 text-purple-300 border border-purple-800' :
                      'bg-teal-950 text-teal-300 border border-teal-800'
                    }`}>
                      {filing.agency}
                    </span>
                    <strong className="text-white font-bold">{filing.title}</strong>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono flex items-center gap-2">
                    <span>Ref: <strong className="text-slate-200">{filing.referenceNo}</strong></span>
                    <span>•</span>
                    <span>Filed: {filing.filedDate}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 font-mono">
                  {filing.amountZar !== undefined && (
                    <div className="text-right">
                      <span className="text-[9px] text-slate-500 block">Amount Paid</span>
                      <strong className="text-amber-300 text-xs">R {filing.amountZar.toLocaleString()}</strong>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 bg-emerald-950/80 text-emerald-300 border border-emerald-800 px-2 py-1 rounded text-[10px] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>eFiling Verified</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}

function ActivityIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
    </svg>
  );
}

export default TaxComplianceHistoryChart;
