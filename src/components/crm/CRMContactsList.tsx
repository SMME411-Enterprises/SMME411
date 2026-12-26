// src/components/crm/CRMContactsList.tsx
import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  MessageSquare, 
  Phone, 
  Mail, 
  MapPin, 
  ShieldCheck, 
  Star, 
  AlertCircle, 
  MoreVertical, 
  UserCheck, 
  Plus, 
  Edit3, 
  Trash2, 
  FileText,
  Clock,
  Sparkles
} from 'lucide-react';
import { CRMContact, ContactStage, ContactType } from '../../types/crm';
import { Card } from '../ui/Card';

interface CRMContactsListProps {
  contacts: CRMContact[];
  onSelectContact: (contact: CRMContact) => void;
  onOpenAddContact: () => void;
  onDeleteContact: (contactId: string) => void;
  onQuickWhatsApp: (phone?: string, name?: string) => void;
  onUpdateStage: (contactId: string, stage: ContactStage) => void;
}

const TYPE_FILTERS: { id: ContactType | 'all'; label: string; icon: string }[] = [
  { id: 'all', label: 'All Contacts', icon: '👥' },
  { id: 'wholesale_client', label: 'Wholesale B2B', icon: '🏢' },
  { id: 'retail_customer', label: 'Retail Shoppers', icon: '🛍️' },
  { id: 'supplier', label: 'Suppliers & FMCG', icon: '🚚' },
  { id: 'partner', label: 'Partners & Captains', icon: '🤝' },
  { id: 'funder', label: 'Funders & Grants', icon: '🪙' }
];

export function CRMContactsList({
  contacts,
  onSelectContact,
  onOpenAddContact,
  onDeleteContact,
  onQuickWhatsApp,
  onUpdateStage
}: CRMContactsListProps) {
  const [selectedType, setSelectedType] = useState<ContactType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStageFilter, setSelectedStageFilter] = useState<ContactStage | 'all'>('all');

  const filteredContacts = contacts.filter(contact => {
    if (selectedType !== 'all' && contact.type !== selectedType) return false;
    if (selectedStageFilter !== 'all' && contact.stage !== selectedStageFilter) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      const matchName = contact.name.toLowerCase().includes(q);
      const matchCompany = contact.companyName?.toLowerCase().includes(q);
      const matchPhone = contact.phone.includes(q);
      const matchTownship = contact.township.toLowerCase().includes(q);
      const matchTag = contact.tags.some(t => t.toLowerCase().includes(q));
      return matchName || matchCompany || matchPhone || matchTownship || matchTag;
    }
    return true;
  });

  const getStageBadge = (stage: ContactStage) => {
    switch (stage) {
      case 'vip_client':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20">⭐ VIP Client</span>;
      case 'active_client':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">✅ Active</span>;
      case 'nurturing':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">🌱 Nurturing</span>;
      case 'verified':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-500/10 text-sky-300 border border-sky-500/20">🛡️ Verified</span>;
      case 'at_risk':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/10 text-rose-300 border border-rose-500/20">⚠️ At Risk</span>;
      case 'churned':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-800 text-slate-400 border border-slate-700">Inactive</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700">Lead</span>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Segment Selector */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-4 shadow-lg">
        {/* Search Bar & Add Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, shop name, township, phone, or tags (e.g. Gugulethu, Kota, VIP)..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition font-sans"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-100 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          <button
            onClick={onOpenAddContact}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-mono font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Contact</span>
          </button>
        </div>

        {/* Segment Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {TYPE_FILTERS.map(filter => {
            const isSelected = selectedType === filter.id;
            const count = filter.id === 'all' 
              ? contacts.length 
              : contacts.filter(c => c.type === filter.id).length;

            return (
              <button
                key={filter.id}
                onClick={() => setSelectedType(filter.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-medium transition flex items-center gap-1.5 cursor-pointer border ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/20'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border-slate-800 hover:border-slate-800'
                }`}
              >
                <span>{filter.icon}</span>
                <span>{filter.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-indigo-800 text-white' : 'bg-slate-800 text-slate-400'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Contacts List Grid */}
      <div className="space-y-2.5">
        {filteredContacts.length === 0 ? (
          <Card radius="2xl" padding="none" className="p-12 text-center space-y-3">
            <UserCheck className="w-10 h-10 text-slate-600 mx-auto" />
            <h3 className="text-base font-bold text-slate-100">No matching contacts found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Try adjusting your search criteria or add a new customer or business lead to your CRM.
            </p>
            <button
              onClick={onOpenAddContact}
              className="mt-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold rounded-xl transition cursor-pointer"
            >
              + Create First Contact
            </button>
          </Card>
        ) : (
          filteredContacts.map(contact => (
            <div
              key={contact.id}
              className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 shadow-md transition-all space-y-3 group"
            >
              {/* Header Line */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600/30 to-violet-600/30 border border-indigo-500/30 flex items-center justify-center text-white font-bold font-mono text-sm shrink-0">
                    {contact.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-100 font-sans">{contact.name}</h3>
                      {contact.companyName && (
                        <span className="text-xs text-slate-300 font-medium">
                          • {contact.companyName}
                        </span>
                      )}
                      {getStageBadge(contact.stage)}
                      {contact.popiaConsent && (
                        <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-0.5" title="POPIA Opt-in verified">
                          <ShieldCheck className="w-3 h-3 text-emerald-400" />
                          <span>POPIA Consented</span>
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 flex flex-wrap items-center gap-3 mt-0.5 font-mono">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        {contact.township}, {contact.province}
                      </span>
                      <span>•</span>
                      <span>📞 {contact.phone}</span>
                      {contact.email && (
                        <>
                          <span>•</span>
                          <span>✉️ {contact.email}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Score & Purchases */}
                <div className="flex items-center gap-4 self-end sm:self-center">
                  <div className="text-right">
                    <span className="text-[10px] font-mono text-slate-500 uppercase block">Total Purchases</span>
                    <span className="text-sm font-black font-mono text-amber-300">
                      R{contact.totalPurchases.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-right pl-3 border-l border-slate-800">
                    <span className="text-[10px] font-mono text-slate-500 uppercase block">Lead Score</span>
                    <div className="flex items-center gap-1 font-mono font-bold text-xs">
                      <div className="w-12 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${contact.leadScore >= 80 ? 'bg-emerald-400' : contact.leadScore >= 60 ? 'bg-amber-400' : 'bg-rose-400'}`}
                          style={{ width: `${contact.leadScore}%` }}
                        />
                      </div>
                      <span className="text-slate-300">{contact.leadScore}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tags & AI Recommendation Bar */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  {contact.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 bg-slate-950 text-slate-400 border border-slate-800 rounded-lg text-[10px] font-mono"
                    >
                      #{tag}
                    </span>
                  ))}
                  {contact.outstandingBalance && contact.outstandingBalance > 0 ? (
                    <span className="px-2 py-0.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg text-[10px] font-mono font-bold">
                      Outstanding: R{contact.outstandingBalance.toLocaleString()}
                    </span>
                  ) : null}
                </div>

                {contact.aiRecommendation && (
                  <div className="text-[11px] text-indigo-300 bg-indigo-950/40 border border-indigo-500/20 px-2.5 py-1 rounded-xl flex items-center gap-1.5 max-w-lg">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">{contact.aiRecommendation}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-800/60">
                <div className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-600" />
                  <span>Last active: {new Date(contact.lastInteractionDate).toLocaleDateString()}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onQuickWhatsApp(contact.whatsapp || contact.phone, contact.name)}
                    className="px-2.5 py-1 bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-mono font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    onClick={() => onSelectContact(contact)}
                    className="px-2.5 py-1 bg-indigo-600/15 hover:bg-indigo-600/25 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-mono font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Profile & Notes</span>
                  </button>

                  {/* Stage Dropdown */}
                  <select
                    value={contact.stage}
                    onChange={(e) => onUpdateStage(contact.id, e.target.value as ContactStage)}
                    className="bg-slate-950 text-slate-300 border border-slate-800 text-[10px] font-mono rounded-lg px-2 py-1 focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="lead">Lead</option>
                    <option value="contacted">Contacted</option>
                    <option value="nurturing">Nurturing</option>
                    <option value="verified">Verified</option>
                    <option value="active_client">Active Client</option>
                    <option value="vip_client">VIP Client</option>
                    <option value="at_risk">At Risk</option>
                    <option value="churned">Churned</option>
                  </select>

                  <button
                    onClick={() => onDeleteContact(contact.id)}
                    title="Delete Contact"
                    className="p-1 text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 rounded transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default CRMContactsList;
