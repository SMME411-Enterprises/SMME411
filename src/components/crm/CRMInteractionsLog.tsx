// src/components/crm/CRMInteractionsLog.tsx
import React, { useState } from 'react';
import { 
  MessageSquare, 
  Phone, 
  Mail, 
  MapPin, 
  FileText, 
  ShoppingBag, 
  Clock, 
  Filter, 
  Search, 
  Plus, 
  UserCheck, 
  DollarSign
} from 'lucide-react';
import { CRMInteraction, InteractionType } from '../../types/crm';

interface CRMInteractionsLogProps {
  interactions: CRMInteraction[];
  onQuickWhatsApp: (phone?: string, name?: string) => void;
  onOpenNewInteraction: () => void;
}

const TYPE_ICONS: Record<InteractionType, React.ReactNode> = {
  whatsapp: <MessageSquare className="w-4 h-4 text-emerald-400" />,
  call: <Phone className="w-4 h-4 text-sky-400" />,
  in_person: <MapPin className="w-4 h-4 text-amber-400" />,
  email: <Mail className="w-4 h-4 text-indigo-400" />,
  sms: <MessageSquare className="w-4 h-4 text-cyan-400" />,
  purchase: <ShoppingBag className="w-4 h-4 text-emerald-400" />,
  quote: <FileText className="w-4 h-4 text-amber-400" />,
  note: <Clock className="w-4 h-4 text-slate-400" />
};

export function CRMInteractionsLog({
  interactions,
  onQuickWhatsApp,
  onOpenNewInteraction
}: CRMInteractionsLogProps) {
  const [selectedType, setSelectedType] = useState<InteractionType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredInteractions = interactions.filter(interaction => {
    if (selectedType !== 'all' && interaction.type !== selectedType) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return (
        interaction.contactName.toLowerCase().includes(q) ||
        interaction.summary.toLowerCase().includes(q) ||
        (interaction.details && interaction.details.toLowerCase().includes(q)) ||
        (interaction.outcome && interaction.outcome.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
      {/* Top Filter Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <span>Stakeholder Interactions & Activity Trail</span>
            <span className="text-xs font-mono font-normal text-slate-400">({interactions.length} entries)</span>
          </h3>
          <p className="text-xs text-slate-400">
            Real-time omnichannel log across WhatsApp, phone calls, in-person spaza visits & pro-forma dispatches
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search contact, notes..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-100 focus:outline-none"
            />
          </div>
          <button
            onClick={onOpenNewInteraction}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold rounded-xl transition flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Event</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-3">
        {(['all', 'whatsapp', 'call', 'in_person', 'quote', 'purchase', 'email'] as const).map(type => (
          <button
            key={type}
            onClick={() => setSelectedType(type)}
            className={`px-3 py-1 text-xs font-mono rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
              selectedType === type
                ? 'bg-indigo-600 text-white font-bold'
                : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {type !== 'all' && TYPE_ICONS[type]}
            <span className="capitalize">{type.replace('_', ' ')}</span>
          </button>
        ))}
      </div>

      {/* Interactions Feed */}
      <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
        {filteredInteractions.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-xs font-mono bg-slate-950 border border-slate-800 rounded-2xl p-6">
            No interactions matching your selected filter.
          </div>
        ) : (
          filteredInteractions.map(item => (
            <div
              key={item.id}
              className="p-3.5 bg-slate-950 border border-slate-800/80 hover:border-slate-700 rounded-2xl transition flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 bg-slate-900 border border-slate-800 rounded-xl shrink-0 mt-0.5">
                  {TYPE_ICONS[item.type] || <MessageSquare className="w-4 h-4 text-slate-400" />}
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-100 font-sans">{item.contactName}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-slate-900 border border-slate-800 text-slate-300">
                      {item.type.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Logged by {item.staffName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-sans">{item.summary}</p>
                  {item.details && (
                    <p className="text-[11px] text-slate-400 italic">{item.details}</p>
                  )}
                  {item.outcome && (
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono">
                      <span>Outcome:</span>
                      <span className="font-semibold">{item.outcome}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-[10px] text-slate-500 font-mono block">
                  {new Date(item.timestamp).toLocaleDateString()}
                </span>
                <span className="text-[10px] text-slate-600 font-mono block">
                  {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {item.value && (
                  <span className="text-xs font-bold font-mono text-emerald-400 mt-1 block">
                    R {item.value.toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
