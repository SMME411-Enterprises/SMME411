// src/components/public/PublicTrustProfile.tsx
import React from 'react';
import { ShieldCheck, Award, MapPin, Mail, Phone, CheckCircle2, Star, QrCode as QrIcon, Building2, Calendar, Lock } from 'lucide-react';

export interface PublicTrustProfileProps {
  business?: {
    id: string;
    name: string;
    ownerName: string;
    trustScore: number;
    trustLevel: string;
    registrationNumber: string;
    location: string;
    province: string;
    email: string;
    phone: string;
    isVerified: boolean;
    lastVerified?: string;
    verifications?: {
      cipc: boolean;
      sars: boolean;
      bank: boolean;
      identity: boolean;
    };
    reviews?: Array<{
      id: string;
      author: string;
      rating: number;
      comment: string;
      date: string;
    }>;
  };
  onAction?: (action: string) => void;
}

export function PublicTrustProfile({ business, onAction }: PublicTrustProfileProps) {
  const biz = business || {
    id: 'b-gugulethu-trader',
    name: 'Gugulethu Spaza Traders (Pty) Ltd',
    ownerName: 'Thokozani Nkwanyana',
    trustScore: 785,
    trustLevel: 'SILVER',
    registrationNumber: '2023/485938/07',
    location: '1423 NY 1, Gugulethu, Cape Town',
    province: 'Western Cape',
    email: 'thokozani@gugulethutraders.co.za',
    phone: '+27 82 123 4567',
    isVerified: true,
    lastVerified: '22 July 2026',
    verifications: {
      cipc: true,
      sars: true,
      bank: true,
      identity: true,
    },
    reviews: [
      {
        id: 'rev-1',
        author: 'Tiger Brands Wholesale',
        rating: 5,
        comment: 'Punctual trade settlement and consistent ledger logs for bulk FMCG shipments.',
        date: '14 July 2026',
      },
      {
        id: 'rev-2',
        author: 'Nedbank Enterprise Development',
        rating: 5,
        comment: 'Verified financial turnover and active double-entry ledger bookkeeping.',
        date: '02 June 2026',
      },
    ],
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 bg-slate-950 text-slate-100 min-h-screen">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/30 rounded-2xl p-6 shadow-2xl mb-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 relative z-10">
          <div className="w-20 h-20 rounded-2xl bg-indigo-900/80 border-2 border-indigo-500/50 flex items-center justify-center text-3xl font-bold font-mono text-indigo-300 shadow-inner">
            {biz.name.charAt(0)}
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold font-sans text-white tracking-tight">{biz.name}</h1>
              {biz.isVerified && (
                <span className="flex items-center gap-1 text-xs font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-500/40 shadow-sm">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified SMME
                </span>
              )}
            </div>

            <p className="text-slate-300 text-sm mt-1">
              Owner: <span className="font-semibold text-white">{biz.ownerName}</span> • Reg: <span className="font-mono text-slate-400">{biz.registrationNumber}</span>
            </p>

            <div className="flex flex-wrap items-center gap-4 mt-3">
              <div className="flex items-center gap-2 bg-slate-900/80 px-3 py-1 rounded-lg border border-slate-700 text-xs font-mono">
                <Award className="w-4 h-4 text-amber-400" />
                <span>Trust DNA: <strong className="text-emerald-400 font-mono text-sm">{biz.trustScore}</strong> ({biz.trustLevel})</span>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
                <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                <span>{biz.location}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trust Indicators Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Verification Status */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-400" /> Compliance DNA
            </span>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-500/30">100% Active</span>
          </div>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between text-slate-200">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> CIPC Cor14.3 Active</span>
              <span className="text-[10px] text-slate-400">Gov. Verified</span>
            </div>
            <div className="flex items-center justify-between text-slate-200">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> SARS Tax Pin Active</span>
              <span className="text-[10px] text-slate-400">Gov. Verified</span>
            </div>
            <div className="flex items-center justify-between text-slate-200">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Bank Statement AI Audit</span>
              <span className="text-[10px] text-slate-400">Standard Bank</span>
            </div>
            <div className="flex items-center justify-between text-slate-200">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Director ID Biometrics</span>
              <span className="text-[10px] text-slate-400">SA Home Affairs</span>
            </div>
          </div>
        </div>

        {/* Certificates & Badges */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" /> Badges & Credentials
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="p-2 bg-slate-800/80 rounded-lg border border-slate-700/60 flex items-center gap-2">
              <span className="text-base">🥇</span>
              <div>
                <div className="font-semibold text-white">Silver Trust DNA Stamp</div>
                <div className="text-[10px] text-slate-400">Score 750+ verified by SMME411</div>
              </div>
            </div>

            <div className="p-2 bg-slate-800/80 rounded-lg border border-slate-700/60 flex items-center gap-2">
              <span className="text-base">📕</span>
              <div>
                <div className="font-semibold text-white">Verified Business Passport</div>
                <div className="text-[10px] text-slate-400">SADC Commercial Trade Clearance</div>
              </div>
            </div>
          </div>
        </div>

        {/* Contact & Verification QR */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold mb-3 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-indigo-400" /> Verified Contact
            </div>
            <div className="space-y-1.5 text-xs text-slate-300 font-mono">
              <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-slate-500" /> {biz.location}</div>
              <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-slate-500" /> {biz.email}</div>
              <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-slate-500" /> {biz.phone}</div>
            </div>
          </div>

          <button
            onClick={() => onAction?.('passport')}
            className="mt-4 w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Lock className="w-3.5 h-3.5" /> View Cryptographic Passport
          </button>
        </div>
      </div>

      {/* QR Code Seal & Passport Validation */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl mb-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="p-3 bg-white rounded-2xl shadow-inner flex-shrink-0">
          {/* Visual QR representation placeholder or canvas */}
          <div className="w-28 h-28 bg-slate-100 flex flex-col items-center justify-center text-slate-900 border border-slate-300 rounded-xl font-mono text-[10px] p-2 text-center">
            <QrIcon className="w-16 h-16 text-indigo-900 mb-1" />
            <span>SCAN TO VERIFY</span>
          </div>
        </div>

        <div className="flex-1 text-center sm:text-left">
          <h3 className="text-lg font-bold text-white font-sans flex items-center gap-2 justify-center sm:justify-start">
            <span>Official SMME411 Business Passport</span>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/30">GENUINE</span>
          </h3>
          <p className="text-slate-300 text-xs mt-1">
            Scan this cryptographic seal using any smartphone camera to independently confirm CIPC status, bank audit history, and SARS clearance in real time.
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2 justify-center sm:justify-start text-xs font-mono">
            <span className="px-2.5 py-1 bg-slate-800 text-slate-300 rounded-lg border border-slate-700">ID: {biz.id}</span>
            <span className="px-2.5 py-1 bg-slate-800 text-slate-300 rounded-lg border border-slate-700">Last Audited: {biz.lastVerified}</span>
            <span className="px-2.5 py-1 bg-indigo-950 text-indigo-300 rounded-lg border border-indigo-500/30">SEAL-ZA-2026-X9</span>
          </div>
        </div>
      </div>

      {/* Reviews & Partner Trade Endorsements */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <h3 className="text-base font-bold text-white font-sans mb-4 flex items-center justify-between">
          <span>Enterprise Trade Endorsements ({biz.reviews?.length || 0})</span>
          <span className="text-xs font-mono text-amber-400 flex items-center gap-1">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> 5.0 Rating
          </span>
        </h3>

        <div className="space-y-3">
          {biz.reviews?.map((rev) => (
            <div key={rev.id} className="p-4 bg-slate-800/60 border border-slate-700/50 rounded-xl">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-white text-sm font-sans">{rev.author}</span>
                <span className="text-amber-400 text-xs font-mono">{'★'.repeat(rev.rating)}</span>
              </div>
              <p className="text-slate-300 text-xs italic">"{rev.comment}"</p>
              <div className="mt-2 text-[10px] text-slate-500 font-mono text-right">{rev.date}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
