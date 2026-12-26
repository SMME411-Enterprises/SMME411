// src/components/crm/CRMPipelineKanban.tsx
import React, { useState } from 'react';
import { 
  Plus, 
  ChevronRight, 
  ChevronLeft, 
  Phone, 
  MessageSquare, 
  DollarSign, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  FileText,
  Trash2
} from 'lucide-react';
import { CRMDeal, DealStage } from '../../types/crm';
import { Card } from '../ui/Card';

interface CRMPipelineKanbanProps {
  deals: CRMDeal[];
  onMoveStage: (dealId: string, nextStage: DealStage) => void;
  onOpenNewDeal: () => void;
  onDeleteDeal: (dealId: string) => void;
  onQuickWhatsApp: (phone?: string, name?: string) => void;
}

interface ColumnConfig {
  id: DealStage;
  label: string;
  badgeColor: string;
  borderColor: string;
  bgColor: string;
  defaultProb: number;
}

const STAGES: ColumnConfig[] = [
  {
    id: 'prospecting',
    label: '1. Prospecting',
    badgeColor: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    borderColor: 'border-indigo-500/30',
    bgColor: 'bg-indigo-950/20',
    defaultProb: 20
  },
  {
    id: 'qualification',
    label: '2. Qualified',
    badgeColor: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    borderColor: 'border-sky-500/30',
    bgColor: 'bg-sky-950/20',
    defaultProb: 40
  },
  {
    id: 'proposal_quote',
    label: '3. Quote Sent',
    badgeColor: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    borderColor: 'border-amber-500/30',
    bgColor: 'bg-amber-950/20',
    defaultProb: 60
  },
  {
    id: 'negotiation',
    label: '4. Negotiation',
    badgeColor: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    borderColor: 'border-purple-500/30',
    bgColor: 'bg-purple-950/20',
    defaultProb: 80
  },
  {
    id: 'closed_won',
    label: '5. Won / Invoiced',
    badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    borderColor: 'border-emerald-500/30',
    bgColor: 'bg-emerald-950/20',
    defaultProb: 100
  },
  {
    id: 'paid',
    label: '6. Settled (Paid)',
    badgeColor: 'text-teal-400 bg-teal-500/10 border-teal-500/20',
    borderColor: 'border-teal-500/30',
    bgColor: 'bg-teal-950/20',
    defaultProb: 100
  }
];

export function CRMPipelineKanban({
  deals,
  onMoveStage,
  onOpenNewDeal,
  onDeleteDeal,
  onQuickWhatsApp
}: CRMPipelineKanbanProps) {
  const [selectedDealForDetails, setSelectedDealForDetails] = useState<CRMDeal | null>(null);

  const getStageIndex = (stage: DealStage) => {
    return STAGES.findIndex(s => s.id === stage);
  };

  return (
    <div className="space-y-4">
      {/* Header with Quick Info */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <span>Sales & Order Deal Pipeline</span>
            <span className="text-xs font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
              {deals.length} Active Deals
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Click arrows to advance deals through the sales lifecycle or record settlement.
          </p>
        </div>

        <button
          onClick={onOpenNewDeal}
          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-600/20"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Deal</span>
        </button>
      </div>

      {/* Kanban Horizontal Columns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 overflow-x-auto pb-2">
        {STAGES.map((col, colIdx) => {
          const colDeals = deals.filter(d => d.stage === col.id);
          const colValue = colDeals.reduce((sum, d) => sum + d.value, 0);

          return (
            <div
              key={col.id}
              className={`flex flex-col rounded-2xl border ${col.borderColor} ${col.bgColor} p-3 min-w-[240px] max-h-[750px]`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-800/80 mb-3">
                <div className="flex items-center gap-1.5">
                  <span className={`text-[11px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border ${col.badgeColor}`}>
                    {col.label}
                  </span>
                  <span className="text-xs font-mono text-slate-400 font-bold">
                    ({colDeals.length})
                  </span>
                </div>
              </div>

              {/* Column Sum Value */}
              <div className="text-[11px] font-mono text-slate-400 mb-3 flex items-center justify-between">
                <span>Stage Value:</span>
                <span className="text-slate-100 font-bold">R{colValue.toLocaleString()}</span>
              </div>

              {/* Cards Container */}
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 custom-scrollbar">
                {colDeals.length === 0 ? (
                  <div className="h-28 flex flex-col items-center justify-center text-center p-3 border border-dashed border-slate-800 rounded-xl">
                    <span className="text-xs text-slate-500 font-mono">No deals in stage</span>
                  </div>
                ) : (
                  colDeals.map((deal) => {
                    const currentIdx = getStageIndex(deal.stage);
                    const canMoveLeft = currentIdx > 0;
                    const canMoveRight = currentIdx < STAGES.length - 1;

                    return (
                      <div
                        key={deal.id}
                        className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-xl p-3 shadow-md hover:shadow-lg transition-all space-y-2 group"
                      >
                        {/* Top Deal Row */}
                        <div className="flex items-start justify-between gap-1">
                          <h4 className="text-xs font-bold text-slate-200 line-clamp-2 leading-tight">
                            {deal.title}
                          </h4>
                          <span className="text-xs font-black font-mono text-amber-300 whitespace-nowrap">
                            R{deal.value.toLocaleString()}
                          </span>
                        </div>

                        {/* Client Info */}
                        <div className="space-y-0.5">
                          <div className="text-[11px] font-medium text-slate-300 flex items-center gap-1">
                            <span>👤 {deal.contactName}</span>
                          </div>
                          {deal.companyName && (
                            <div className="text-[10px] text-slate-400 truncate">
                              🏢 {deal.companyName}
                            </div>
                          )}
                        </div>

                        {/* Products list preview */}
                        {deal.products && deal.products.length > 0 && (
                          <div className="text-[9.5px] font-mono text-slate-400 bg-slate-950/60 p-1.5 rounded-lg border border-slate-800 truncate">
                            📦 {deal.products.length} line items: {deal.products.map(p => p.name).join(', ')}
                          </div>
                        )}

                        {/* Payment terms & probability badge */}
                        <div className="flex items-center justify-between text-[10px] font-mono pt-1 border-t border-slate-800 text-slate-400">
                          <span className="uppercase text-[9px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-300">
                            {deal.paymentTerms}
                          </span>
                          <span className="text-emerald-400 font-bold">
                            {deal.probability}% Win Prob
                          </span>
                        </div>

                        {/* Action Buttons Row */}
                        <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                          <div className="flex items-center gap-1">
                            {deal.contactPhone && (
                              <button
                                onClick={() => onQuickWhatsApp(deal.contactPhone, deal.contactName)}
                                title="Send WhatsApp message"
                                className="p-1 text-emerald-400 hover:bg-emerald-500/10 rounded transition cursor-pointer"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              onClick={() => setSelectedDealForDetails(deal)}
                              title="View Deal Details"
                              className="p-1 text-indigo-400 hover:bg-indigo-500/10 rounded transition cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteDeal(deal.id)}
                              title="Delete Deal"
                              className="p-1 text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 rounded transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Stage Transition Arrows */}
                          <div className="flex items-center gap-1">
                            {canMoveLeft && (
                              <button
                                onClick={() => onMoveStage(deal.id, STAGES[currentIdx - 1].id)}
                                title={`Move back to ${STAGES[currentIdx - 1].label}`}
                                className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded transition cursor-pointer"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canMoveRight && (
                              <button
                                onClick={() => onMoveStage(deal.id, STAGES[currentIdx + 1].id)}
                                title={`Advance to ${STAGES[currentIdx + 1].label}`}
                                className="p-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded transition cursor-pointer shadow-sm"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Deal Detail Modal */}
      {selectedDealForDetails && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card radius="2xl" padding="md" className="max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 font-bold">
                  Deal Details
                </span>
                <h3 className="text-lg font-bold text-slate-100">{selectedDealForDetails.title}</h3>
              </div>
              <button
                onClick={() => setSelectedDealForDetails(null)}
                className="text-slate-400 hover:text-slate-100 text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div>
                <span className="text-slate-500 font-mono text-[10px] block">Client Name:</span>
                <span className="text-slate-200 font-bold">{selectedDealForDetails.contactName}</span>
              </div>
              <div>
                <span className="text-slate-500 font-mono text-[10px] block">Deal Value:</span>
                <span className="text-amber-300 font-mono font-bold">R{selectedDealForDetails.value.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-500 font-mono text-[10px] block">Current Stage:</span>
                <span className="text-indigo-400 font-mono font-bold capitalize">
                  {selectedDealForDetails.stage.replace('_', ' ')}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-mono text-[10px] block">Payment Terms:</span>
                <span className="text-slate-300 font-mono uppercase">{selectedDealForDetails.paymentTerms}</span>
              </div>
            </div>

            {/* Line items */}
            {selectedDealForDetails.products && selectedDealForDetails.products.length > 0 && (
              <div>
                <span className="text-xs font-mono text-slate-400 font-bold block mb-2">Order Line Items:</span>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {selectedDealForDetails.products.map(p => (
                    <div key={p.id} className="flex items-center justify-between text-xs bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                      <span className="text-slate-300">{p.name} (x{p.quantity})</span>
                      <span className="font-mono text-amber-300 font-bold">R{p.totalPrice.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedDealForDetails.notes && (
              <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800 text-xs text-slate-300">
                <span className="text-[10px] font-mono text-slate-500 block uppercase font-bold mb-1">Internal Notes:</span>
                <p>{selectedDealForDetails.notes}</p>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedDealForDetails(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-xs font-mono font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default CRMPipelineKanban;
