// src/components/crm/AddEditContactModal.tsx
import React, { useState } from 'react';
import { 
  X, 
  User, 
  Building, 
  Phone, 
  Mail, 
  MapPin, 
  ShieldCheck, 
  Tag, 
  Save, 
  Sparkles,
  CreditCard,
  MessageCircle
} from 'lucide-react';
import { CRMContact, ContactStage, ContactType, PreferredChannel } from '../../types/crm';
import { ModalShell } from '../ui/ModalShell';

interface AddEditContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (contact: Partial<CRMContact>) => void;
  initialContact?: CRMContact | null;
}

const TOWNSHIPS = [
  'Gugulethu',
  'Khayelitsha',
  'Langa',
  'Mitchells Plain',
  'Soweto (Pimville/Diepkloof)',
  'Tembisa',
  'Mamelodi',
  'Umlazi',
  'KwaMashu',
  'Alexandra',
  'Mdantsane',
  'Foreshore / Central Depot'
];

const PROVINCES = [
  'Western Cape',
  'Gauteng',
  'KwaZulu-Natal',
  'Eastern Cape',
  'Free State',
  'Limpopo',
  'Mpumalanga',
  'North West',
  'Northern Cape'
];

export function AddEditContactModal({
  isOpen,
  onClose,
  onSave,
  initialContact
}: AddEditContactModalProps) {
  if (!isOpen) return null;

  const [name, setName] = useState(initialContact?.name || '');
  const [companyName, setCompanyName] = useState(initialContact?.companyName || '');
  const [role, setRole] = useState(initialContact?.role || '');
  const [type, setType] = useState<ContactType>(initialContact?.type || 'retail_customer');
  const [phone, setPhone] = useState(initialContact?.phone || '');
  const [whatsapp, setWhatsapp] = useState(initialContact?.whatsapp || '');
  const [email, setEmail] = useState(initialContact?.email || '');
  const [address, setAddress] = useState(initialContact?.address || '');
  const [township, setTownship] = useState(initialContact?.township || 'Gugulethu');
  const [province, setProvince] = useState(initialContact?.province || 'Western Cape');
  const [stage, setStage] = useState<ContactStage>(initialContact?.stage || 'lead');
  const [leadScore, setLeadScore] = useState<number>(initialContact?.leadScore || 70);
  const [preferredChannel, setPreferredChannel] = useState<PreferredChannel>(initialContact?.preferredChannel || 'whatsapp');
  const [popiaConsent, setPopiaConsent] = useState(initialContact?.popiaConsent ?? true);
  const [creditLimit, setCreditLimit] = useState(initialContact?.creditLimit || 0);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(initialContact?.tags || ['Township SMME']);
  const [initialNote, setInitialNote] = useState('');

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;

    const contactPayload: Partial<CRMContact> = {
      ...(initialContact ? { id: initialContact.id } : {}),
      name: name.trim(),
      companyName: companyName.trim() || undefined,
      role: role.trim() || undefined,
      type,
      phone: phone.trim(),
      whatsapp: whatsapp.trim() || phone.trim(),
      email: email.trim() || undefined,
      address: address.trim() || undefined,
      township,
      province,
      stage,
      leadScore: Number(leadScore),
      preferredChannel,
      popiaConsent,
      consentDate: popiaConsent ? (initialContact?.consentDate || new Date().toISOString()) : undefined,
      creditLimit: Number(creditLimit) || 0,
      tags
    };

    if (initialNote.trim() && !initialContact) {
      contactPayload.notes = [
        {
          id: `n_${Date.now()}`,
          author: 'Store Admin',
          text: initialNote.trim(),
          createdAt: new Date().toISOString()
        }
      ];
    }

    onSave(contactPayload);
    onClose();
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      closeOnBackdropClick={false}
      maxWidth="2xl"
      zIndex={170}
      panelClassName="p-6 space-y-5 my-8"
    >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-2xl">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">
                {initialContact ? 'Edit Contact Profile' : 'Register New CRM Contact'}
              </h2>
              <p className="text-xs text-slate-400">
                POPIA-compliant customer, distributor, supplier, or funder record
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-100 bg-slate-800/50 hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Identity Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Nomsa Dlamini"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Company / Organization
              </label>
              <input
                type="text"
                value={companyName}
                onChange={e => setCompanyName(e.target.value)}
                placeholder="e.g. Mama Dlamini Catering"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Contact Type
              </label>
              <select
                value={type}
                onChange={e => setType(e.target.value as ContactType)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none cursor-pointer"
              >
                <option value="retail_customer">Retail Shopper</option>
                <option value="wholesale_client">Wholesale Client (B2B)</option>
                <option value="supplier">FMCG Supplier / Distributor</option>
                <option value="partner">Strategic Partner</option>
                <option value="funder">Funder / Grant Body</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Role / Title
              </label>
              <input
                type="text"
                value={role}
                onChange={e => setRole(e.target.value)}
                placeholder="e.g. Managing Director"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Relationship Stage
              </label>
              <select
                value={stage}
                onChange={e => setStage(e.target.value as ContactStage)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none cursor-pointer"
              >
                <option value="lead">Lead / Prospect</option>
                <option value="contacted">Contacted</option>
                <option value="nurturing">Nurturing / Stokvel</option>
                <option value="verified">Verified / KYC Passed</option>
                <option value="active_client">Active Client</option>
                <option value="vip_client">VIP Buyer (High Vol)</option>
                <option value="at_risk">At Churn Risk</option>
                <option value="churned">Inactive / Churned</option>
              </select>
            </div>
          </div>

          {/* Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Phone Number *
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="072 555 1892"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                WhatsApp Number
              </label>
              <div className="relative">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={whatsapp}
                  onChange={e => setWhatsapp(e.target.value)}
                  placeholder="+27 72 555 1892"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="nomsa@dlaminicatering.co.za"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Location & Township */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Township / Ward
              </label>
              <select
                value={township}
                onChange={e => setTownship(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none cursor-pointer"
              >
                {TOWNSHIPS.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Province
              </label>
              <select
                value={province}
                onChange={e => setProvince(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none cursor-pointer"
              >
                {PROVINCES.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Street / Stand Address
              </label>
              <input
                type="text"
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="Section 4, Stand 1042"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          {/* Scoring & Credit */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Preferred Channel
              </label>
              <select
                value={preferredChannel}
                onChange={e => setPreferredChannel(e.target.value as PreferredChannel)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none cursor-pointer"
              >
                <option value="whatsapp">WhatsApp Direct</option>
                <option value="sms">SMS Text</option>
                <option value="phone">Phone Call</option>
                <option value="email">Email Official</option>
                <option value="in_person">In-Person Spaza Visit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Lead / Reliability Score ({leadScore}/100)
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={leadScore}
                onChange={e => setLeadScore(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Trade Float / Credit Limit (ZAR)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-slate-500 text-xs font-mono">R</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={creditLimit}
                  onChange={e => setCreditLimit(Number(e.target.value))}
                  placeholder="0"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pl-8 pr-3 py-2 text-sm text-slate-100 focus:outline-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
              Segmentation Tags
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Type tag and press Enter (e.g. VIP Buyer, Stokvel)"
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono rounded-xl cursor-pointer"
              >
                Add Tag
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {tags.map(tag => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-mono"
                >
                  <Tag className="w-3 h-3" />
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="text-slate-400 hover:text-rose-400 ml-1"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* POPIA Compliance Check */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex items-start gap-3">
            <input
              type="checkbox"
              id="popiaConsent"
              checked={popiaConsent}
              onChange={e => setPopiaConsent(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            />
            <label htmlFor="popiaConsent" className="text-xs text-slate-300 cursor-pointer">
              <span className="font-bold text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 inline" />
                POPIA Section 69 Marketing & Privacy Consent
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Contact has granted explicit permission to store contact details and receive localized orders, specials, and transaction updates.
              </p>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-bold rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold rounded-xl transition flex items-center gap-2 shadow-lg shadow-indigo-600/20 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{initialContact ? 'Save Changes' : 'Create Contact'}</span>
            </button>
          </div>
        </form>
    </ModalShell>
  );
}
