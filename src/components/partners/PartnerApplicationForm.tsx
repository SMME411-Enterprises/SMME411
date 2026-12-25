// src/components/partners/PartnerApplicationForm.tsx
//
// Public, unauthenticated "become a partner" application form. Posts to
// the real POST /api/partners/applications route (backend/routes/
// partners.js), which inserts a pending row into partner_applications
// (supabase/migrations/456_partner_applications.sql) for an admin to
// review via PartnerPortal.tsx's pending-applications panel. No
// optimistic "you're approved" messaging -- only ever reports that the
// application was recorded for review.
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Handshake, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { agencyDistributionNetwork } from '../../lib/partners/AgencyDistribution';
import { Card } from '../ui/Card';

// 'fintech'/'ngo' added alongside the original 5 government-agency codes
// (507_partner_api_fintech_ngo_types.sql) -- the new Partner API
// (backend/routes/partners.js's business-lookup/referral-by-key routes)
// is explicitly for external fintechs and NGOs, who previously couldn't
// even apply: the DB's own CHECK constraint rejected any other type.
const PARTNER_TYPES: { value: '' | 'sefa' | 'nyda' | 'seda' | 'dti' | 'municipality' | 'fintech' | 'ngo'; label: string }[] = [
  { value: '', label: 'Select a partner type...' },
  { value: 'sefa', label: 'SEFA' },
  { value: 'nyda', label: 'NYDA' },
  { value: 'seda', label: 'SEDA' },
  { value: 'dti', label: 'DTI' },
  { value: 'municipality', label: 'Municipality' },
  { value: 'fintech', label: 'Fintech / Lender' },
  { value: 'ngo', label: 'NGO' },
];

export default function PartnerApplicationForm() {
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [partnerType, setPartnerType] = useState<'' | 'sefa' | 'nyda' | 'seda' | 'dti' | 'municipality' | 'fintech' | 'ngo'>('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !contactName.trim() || !contactEmail.trim()) {
      setError('Organisation name, contact name and contact email are required.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await agencyDistributionNetwork.submitApplication({
        businessName: businessName.trim(),
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim() || undefined,
        partnerType: partnerType || undefined,
        message: message.trim() || undefined,
      });
      if (res.success) {
        setSubmitted(true);
      } else {
        setError(res.error || 'Could not submit your application. Please try again.');
      }
    } catch (err: any) {
      setError(err?.message || 'Could not submit your application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <Card radius="3xl" padding="lg" className="max-w-lg w-full space-y-6">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-900/40 border border-indigo-700/40 flex items-center justify-center">
            <Handshake className="w-7 h-7 text-indigo-300" />
          </div>
          <h1 className="text-xl font-black text-slate-100">Become an SMME411 Partner</h1>
          <p className="text-sm text-slate-400">
            For funding agencies, government bodies, and municipalities who want to refer township SMMEs to SMME411
            and earn commission on verified onboardings. An SMME411 admin reviews every application.
          </p>
        </div>

        {submitted ? (
          <div className="bg-emerald-950/30 border border-emerald-800/50 rounded-2xl p-5 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <h2 className="text-sm font-bold text-emerald-300">Application received</h2>
            <p className="text-xs text-emerald-200/80">
              Your application has been recorded for review. An SMME411 admin will contact you at the email provided
              once it's been reviewed -- this is not an approval yet.
            </p>
            <Link to="/" className="inline-block mt-2 text-xs font-mono text-slate-400 hover:text-slate-200 underline">
              Return to SMME411
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-950/40 border border-red-800/50 rounded-xl p-3 flex items-start gap-2 text-xs text-red-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono text-slate-500 uppercase">Organisation name *</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-600"
                placeholder="e.g. City of Cape Town Economic Development"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono text-slate-500 uppercase">Partner type</label>
              <select
                value={partnerType}
                onChange={(e) => setPartnerType(e.target.value as typeof partnerType)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-600"
              >
                {PARTNER_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-500 uppercase">Contact name *</label>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-500 uppercase">Contact phone</label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono text-slate-500 uppercase">Contact email *</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono text-slate-500 uppercase">Message (optional)</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-600 resize-none"
                placeholder="Tell us about your organisation and referral volume..."
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-sm py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>

            <Link to="/" className="block text-center text-xs font-mono text-slate-500 hover:text-slate-300">
              Cancel and return to SMME411
            </Link>
          </form>
        )}
      </Card>
    </div>
  );
}
