// src/components/dashboard/BusinessPlanBuilder.tsx
//
// No BusinessPlan feature existed anywhere in this codebase before this
// file. Narrative sections (summary, problem/solution, market, strategy)
// are necessarily self-authored by the owner -- there is no way to
// independently verify someone's own business strategy -- but the
// Financial Snapshot and Operations & Compliance sections pull real data
// (the business's own posted ledger entries via /api/business/ledger, and
// its real trustScore/cipc/sars status) rather than inventing projections,
// and the PDF says plainly which parts are self-reported.
import React, { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { FileText, Loader2, Download, ClipboardList } from 'lucide-react';
import { BusinessInfo } from '../../types';
import { api } from '../../lib/api/APIClient';
import { Card } from '../ui/Card';

interface BusinessPlanBuilderProps {
  businessInfo?: Partial<BusinessInfo> | any;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

interface LedgerSummary {
  totalEntries: number;
  totalIncome: number;
  totalExpense: number;
}

export default function BusinessPlanBuilder({ businessInfo, triggerNotification }: BusinessPlanBuilderProps) {
  const [summary, setSummary] = useState('');
  const [problemSolution, setProblemSolution] = useState('');
  const [targetMarket, setTargetMarket] = useState('');
  const [strategy, setStrategy] = useState('');

  const [ledgerSummary, setLedgerSummary] = useState<LedgerSummary | null>(null);
  const [isLoadingLedger, setIsLoadingLedger] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    let isMounted = true;
    api.get<{ success: boolean; summary: LedgerSummary }>('/business/ledger')
      .then((data) => {
        if (isMounted) setLedgerSummary(data.summary || null);
      })
      .catch(() => {
        if (isMounted) setLedgerSummary(null);
      })
      .finally(() => {
        if (isMounted) setIsLoadingLedger(false);
      });
    return () => { isMounted = false; };
  }, []);

  const handleGenerate = () => {
    if (!summary.trim() && !problemSolution.trim() && !targetMarket.trim() && !strategy.trim()) {
      triggerNotification?.('Add Some Content First', 'Fill in at least one section below before generating your plan.', 'alert');
      return;
    }

    setIsGenerating(true);
    try {
      const doc = new jsPDF();
      const businessName = businessInfo?.name || 'My Business';
      const owner = businessInfo?.owner || 'Owner';
      let y = 20;

      const addSection = (title: string, body: string) => {
        if (y > 260) { doc.addPage(); y = 20; }
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text(title, 20, y);
        y += 7;
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        const lines = doc.splitTextToSize(body || 'Not yet provided.', 170);
        doc.text(lines, 20, y);
        y += lines.length * 5.5 + 8;
      };

      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('Business Plan', 20, y);
      y += 9;
      doc.setFontSize(14);
      doc.setTextColor(79, 70, 229);
      doc.text(businessName, 20, y);
      y += 7;
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(`Prepared by: ${owner} | Generated: ${new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' })}`, 20, y);
      y += 12;

      addSection('Executive Summary', summary);
      addSection('Problem & Solution', problemSolution);
      addSection('Target Market', targetMarket);
      addSection('Marketing & Sales Strategy', strategy);

      // Real data from here on -- not self-authored narrative.
      if (y > 230) { doc.addPage(); y = 20; }
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('Operations & Compliance (from your real business record)', 20, y);
      y += 8;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      const complianceLines = [
        `Trust Score: ${typeof businessInfo?.trustScore === 'number' ? businessInfo.trustScore : 'Not yet scored'}`,
        `CIPC Registration: ${businessInfo?.cipc_verified ? 'Verified' : 'Not yet verified'}`,
        `SARS Tax Status: ${businessInfo?.sars_active ? 'Active' : 'Not yet active'}`,
        `Business Stage: ${businessInfo?.stage || 'Not set'}`
      ];
      doc.text(complianceLines, 20, y);
      y += complianceLines.length * 6 + 10;

      if (y > 230) { doc.addPage(); y = 20; }
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('Financial Snapshot (from your own posted ledger entries)', 20, y);
      y += 8;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      if (ledgerSummary && ledgerSummary.totalEntries > 0) {
        const net = ledgerSummary.totalIncome - ledgerSummary.totalExpense;
        const financeLines = [
          `Total Ledger Entries: ${ledgerSummary.totalEntries}`,
          `Total Income Recorded: R ${ledgerSummary.totalIncome.toLocaleString()}`,
          `Total Expenses Recorded: R ${ledgerSummary.totalExpense.toLocaleString()}`,
          `Net Cashflow: R ${net.toLocaleString()}`
        ];
        doc.text(financeLines, 20, y);
        y += financeLines.length * 6 + 6;
      } else {
        doc.text('No ledger entries posted yet -- post sales and expenses on the Bookkeeping tab to populate this section with real figures.', 20, y, { maxWidth: 170 });
        y += 14;
      }

      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      const disclaimer = doc.splitTextToSize(
        'The Executive Summary, Problem & Solution, Target Market, and Strategy sections above are self-authored by the business owner. The Operations & Compliance and Financial Snapshot sections reflect this business\'s own real, posted records as of the generation date -- not an independently audited statement, and not a guarantee of future performance.',
        170
      );
      doc.text(disclaimer, 20, 280 - disclaimer.length * 4);

      const safeName = businessName.toLowerCase().replace(/[^a-z0-9]/g, '_');
      doc.save(`${safeName}_business_plan.pdf`);

      triggerNotification?.('Business Plan Downloaded ✓', 'Your business plan PDF has been saved to your device.', 'success');
    } catch (err) {
      triggerNotification?.('Could Not Generate Plan', 'Something went wrong building your PDF. Please try again.', 'alert');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card radius="2xl" padding="none" className="p-5 shadow-xl space-y-5" id="business-plan-builder">
      <div className="flex justify-between items-center border-b border-slate-800 pb-3">
        <div>
          <h3 className="font-extrabold text-slate-100 text-base flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            Business Plan Builder
          </h3>
          <p className="text-xxs text-slate-400">Write your strategy, we attach your real ledger & compliance data</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xxs text-slate-400 font-extrabold block uppercase">Executive Summary</label>
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={3}
            className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 p-2.5 rounded-xl text-xs text-slate-100 outline-none leading-relaxed transition-all"
            placeholder="What does your business do, in a few sentences?"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xxs text-slate-400 font-extrabold block uppercase">Problem & Solution</label>
          <textarea
            value={problemSolution}
            onChange={(e) => setProblemSolution(e.target.value)}
            rows={3}
            className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 p-2.5 rounded-xl text-xs text-slate-100 outline-none leading-relaxed transition-all"
            placeholder="What problem are you solving, and how?"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xxs text-slate-400 font-extrabold block uppercase">Target Market</label>
          <textarea
            value={targetMarket}
            onChange={(e) => setTargetMarket(e.target.value)}
            rows={3}
            className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 p-2.5 rounded-xl text-xs text-slate-100 outline-none leading-relaxed transition-all"
            placeholder="Who are your customers?"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xxs text-slate-400 font-extrabold block uppercase">Marketing & Sales Strategy</label>
          <textarea
            value={strategy}
            onChange={(e) => setStrategy(e.target.value)}
            rows={3}
            className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 p-2.5 rounded-xl text-xs text-slate-100 outline-none leading-relaxed transition-all"
            placeholder="How will you reach and sell to them?"
          />
        </div>
      </div>

      {/* Real data preview -- same figures that will be dropped into the PDF */}
      <div className="bg-slate-950/60 border border-slate-900 rounded-xl p-3.5 space-y-2">
        <span className="text-[9px] font-extrabold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
          <ClipboardList className="w-3.5 h-3.5" /> Will be attached automatically from your real records:
        </span>
        {isLoadingLedger ? (
          <div className="flex items-center gap-2 text-[10px] text-slate-500"><Loader2 className="w-3 h-3 animate-spin" /> Loading your ledger...</div>
        ) : ledgerSummary && ledgerSummary.totalEntries > 0 ? (
          <p className="text-[10px] text-slate-400">
            {ledgerSummary.totalEntries} ledger entries · R {ledgerSummary.totalIncome.toLocaleString()} income · R {ledgerSummary.totalExpense.toLocaleString()} expenses · Trust Score {typeof businessInfo?.trustScore === 'number' ? businessInfo.trustScore : 'Not yet scored'}
          </p>
        ) : (
          <p className="text-[10px] text-slate-400">No ledger entries yet -- the plan will note that your financial snapshot is still empty. Post entries on the Bookkeeping card above to populate it.</p>
        )}
      </div>

      <button
        onClick={handleGenerate}
        disabled={isGenerating}
        className={`w-full py-3 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-indigo-500/10 transition-all flex items-center justify-center gap-2 ${isGenerating ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        {isGenerating ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Building your plan...</>
        ) : (
          <><Download className="w-4 h-4" /> Download Business Plan (PDF)</>
        )}
      </button>
    </Card>
  );
}
