import React from 'react';
import { ShieldCheck, Award, MapPin, Mail, Phone, CheckCircle, Star, ExternalLink, QrCode, Download } from 'lucide-react';
import { useQRCode } from '../../lib/qr/useQRCode';
import { downloadQRCodePNG } from '../../lib/qr/qrUtility';
import { AnimatedTrustScore } from '../trust/AnimatedTrustScore';
import { WebShareButton } from '../common/WebShareButton';

interface PolishedPublicProfileProps {
  business?: {
    id: string;
    name: string;
    owner: string;
    sector: string;
    location: string;
    email: string;
    phone: string;
    trustScore: number;
    verified: boolean;
    lastVerified: string;
    reviews: Array<{ id: string; author: string; rating: number; comment: string; date: string }>;
    verifiedSources?: { cipc?: boolean; sars?: boolean; bank?: boolean; siteVisit?: boolean };
  };
}

export function PolishedPublicProfile({
  business = {
    id: 'ZA-8804-9988',
    name: 'Gugulethu Spaza Traders (Pty) Ltd',
    owner: 'Thokozani Nkwanyana',
    sector: 'FMCG Retail & Wholesale',
    location: 'Gugulethu Square, Section 3, Cape Town',
    email: 'thokozani@gugulethutraders.co.za',
    phone: '+27 82 555 0192',
    trustScore: 885,
    verified: true,
    lastVerified: '2026-07-25',
    reviews: [],
    verifiedSources: { cipc: true, sars: true, bank: true, siteVisit: true }
  }
}: PolishedPublicProfileProps) {
  const { qrDataUrl, profileUrl } = useQRCode(business.id);
  const sources = business.verifiedSources || {};

  const handleDownloadQR = async () => {
    try {
      await downloadQRCodePNG(profileUrl, `${business.name.replace(/\s+/g, '_')}_QR.png`);
    } catch (err) {
      console.error('Error downloading QR code:', err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header - LinkedIn & Corporate Style */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-900 border border-indigo-400/30 flex items-center justify-center text-3xl font-black text-white shadow-xl shrink-0">
            GST
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-white tracking-tight">{business.name}</h1>
                {business.verified && (
                  <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold rounded-full flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified SMME
                  </span>
                )}
              </div>

              <WebShareButton
                title={`${business.name} - Executive SMME Profile`}
                text={`View verified credentials and trust score for ${business.name}:`}
                url={profileUrl}
                variant="primary"
              />
            </div>

            <p className="text-sm text-slate-300">
              Owner / Managing Director: <strong className="text-white">{business.owner}</strong>
            </p>
            <p className="text-xs text-slate-400 font-mono">{business.sector}</p>

            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-400 font-mono font-bold">Trust Score:</span>
                <AnimatedTrustScore score={business.trustScore} showMax showBadge size="md" />
              </div>
              <span className="text-slate-400">
                Last Verified: {business.lastVerified}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid - Google Business Style Verification Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest">
            Identity & Compliance
          </div>
          <div className="space-y-2 text-xs">
            {[
              { verified: sources.cipc, verifiedLabel: 'CIPC Registration Active', pendingLabel: 'CIPC Registration Pending' },
              { verified: sources.bank, verifiedLabel: 'Bank Statement Audit Passed', pendingLabel: 'Bank Statement Not Yet Audited' },
              { verified: sources.sars, verifiedLabel: 'SARS Tax Clearance Pin', pendingLabel: 'SARS Tax Clearance Pending' },
              { verified: sources.siteVisit, verifiedLabel: 'Zone Captain Site Visit Passed', pendingLabel: 'Site Visit Pending' }
            ].map((item, i) => (
              <div key={i} className={`flex items-center gap-2 font-medium ${item.verified ? 'text-emerald-400' : 'text-slate-500'}`}>
                <CheckCircle className="w-4 h-4" /> {item.verified ? item.verifiedLabel : item.pendingLabel}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest">
            Certificates & Badges
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2 text-amber-400 font-medium">
              <Award className="w-4 h-4" /> Gold Tier Compliance
            </div>
            <div className="flex items-center gap-2 text-indigo-400 font-medium">
              <ShieldCheck className="w-4 h-4" /> Official Business Passport
            </div>
            <div className="flex items-center gap-2 text-cyan-400 font-medium">
              <ExternalLink className="w-4 h-4" /> Municipal Trading Permit
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest">
            Verified Contact & Premises
          </div>
          <div className="space-y-2 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" /> {business.location}
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" /> {business.email}
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-slate-400 shrink-0" /> {business.phone}
            </div>
          </div>
        </div>
      </div>

      {/* Business Passport - Moody's Credit Rating Style */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-white text-base tracking-tight">Verified Business Passport QR</h3>
          <button
            onClick={handleDownloadQR}
            className="text-xs font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-bold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download QR PNG</span>
          </button>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-6 bg-slate-950 p-4 rounded-xl border border-slate-800">
          <div className="w-28 h-28 bg-white p-2 rounded-xl flex items-center justify-center shrink-0 shadow-lg">
            {qrDataUrl ? (
              <img 
                src={qrDataUrl} 
                alt="Business QR Code" 
                className="w-full h-full object-contain select-none"
                referrerPolicy="no-referrer"
              />
            ) : (
              <QrCode className="w-24 h-24 text-slate-900" />
            )}
          </div>
          <div className="space-y-2 text-center sm:text-left flex-1">
            <p className="text-xs text-slate-300 font-medium">
              Scan QR code with any mobile camera to verify CIPC records, bank statement logs, and DHA director biometrics in real-time.
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <span className="px-3 py-1 bg-slate-800 text-slate-300 text-xs font-mono rounded-full border border-slate-700">
                Passport ID: {business.id}
              </span>
              <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 text-xs font-mono rounded-full border border-emerald-500/20">
                Live Status: ACTIVE
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews & Partner Testimonials */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="font-bold text-white text-base tracking-tight">Verified Partner Reviews</h3>
        <div className="space-y-3">
          {business.reviews.length === 0 && (
            <p className="text-xs text-slate-500">No partner reviews yet.</p>
          )}
          {business.reviews.map((review) => (
            <div key={review.id} className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-white">{review.author}</span>
                <div className="flex items-center text-amber-400">
                  {Array.from({ length: review.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-300">{review.comment}</p>
              <p className="text-xxs text-slate-500 font-mono">{review.date}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
