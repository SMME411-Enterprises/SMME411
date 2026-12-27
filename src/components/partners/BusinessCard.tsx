// src/components/partners/BusinessCard.tsx

import React, { useState } from 'react';
import { 
  Building, 
  User, 
  MapPin, 
  Share2, 
  Copy, 
  CheckCircle, 
  Award, 
  RefreshCw, 
  Database,
  QrCode,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { TRUST_SCORE_BASELINE, formatTrustScore, trustScorePercent } from '../../lib/score/trustScale';
import { Card } from '../ui/Card';

interface BusinessCardProps {
  businessName: string;
  ownerName: string;
  location: string;
  employees: number;
  revenue: number;
  status: string;
  trustScore?: number;
  // True only once a real business record with its own trust score backs
  // this card. Unset/false means there's nothing verified to show yet --
  // the card must not claim "Verified" in that case (a pending referral
  // with no linked business has no trustScore, so defaulting one in and
  // then calling it "verified" would be a false claim).
  verified?: boolean;
  businessId?: string;
  onClose?: () => void;
}

export function BusinessCard({
  businessName,
  ownerName,
  location,
  employees,
  revenue,
  status,
  trustScore = TRUST_SCORE_BASELINE,
  verified = false,
  businessId = 'bz-generic',
  onClose
}: BusinessCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [copied, setCopied] = useState(false);

  const getStatusColor = () => {
    switch (status) {
      case 'funded': return 'text-purple-400 bg-purple-900/40 border-purple-800';
      case 'onboarded': return 'text-emerald-400 bg-emerald-900/40 border-emerald-800';
      default: return 'text-amber-400 bg-amber-900/40 border-amber-800';
    }
  };

  const handleCopy = () => {
    const text = verified
      ? `SMME Passport ID Verification: ${businessId}\nBusiness: ${businessName}\nOwner: ${ownerName}\nLocation: ${location}\nTrust Score: ${formatTrustScore(trustScore)} Verified\nKasi Connected Double Ledger Attestation Check Verified ✓`
      : `SMME Passport ID (Not Yet Verified): ${businessId}\nBusiness: ${businessName}\nOwner: ${ownerName}\nLocation: ${location}\nThis business has not completed verification yet.`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6 max-w-sm mx-auto" id={`business-card-${businessId}`}>
      
      {/* HEADER CONTROLS */}
      <div className="flex items-center justify-between">
        <span className="text-[9px] uppercase tracking-widest font-black text-slate-500 font-mono">
          Interactive SMME Passport Card
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsFlipped(!isFlipped)}
            className="text-xs text-indigo-400 hover:text-white font-mono flex items-center gap-1 cursor-pointer bg-indigo-950/30 border border-indigo-900/40 px-2 py-0.5 rounded-lg active:scale-95 transition-all"
          >
            <RefreshCw className="w-3 h-3 text-indigo-400" />
            Flip Card
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-100 font-black cursor-pointer text-xs"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* CARD FLIP WRAPPER */}
      <div className="relative h-[210px] w-full preserve-3d perspective-lg transition-transform duration-500">
        
        {/* FRONT OF THE CARD */}
        <div 
          className={`absolute inset-0 w-full h-full rounded-2xl border p-5 flex flex-col justify-between transition-all duration-500 backface-hidden ${
            isFlipped ? 'opacity-0 scale-95 pointer-events-none' : 'opacity-100 scale-100'
          } ${
            status === 'funded' 
              ? 'bg-gradient-to-br from-slate-900 via-purple-950 to-slate-950 border-purple-500/40' 
              : 'bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 border-slate-800'
          }`}
          style={{ boxShadow: '0 15px 35px rgba(0,0,0,0.4)' }}
        >
          {/* TOP CARD BAR */}
          <div className="flex justify-between items-start">
            <div className="space-y-0.5">
              <span className={`text-[8px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border ${verified ? 'text-indigo-400 bg-indigo-950 border-indigo-900/40' : 'text-amber-400 bg-amber-950/40 border-amber-900/40'}`}>
                {verified ? 'Verified SMME Card' : 'Unverified -- Pending'}
              </span>
              <p className="text-[9px] text-slate-500 font-mono mt-1">ID: {businessId}</p>
            </div>
            
            {/* Hologram Circle */}
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-400 via-indigo-500 to-rose-400 opacity-60 flex items-center justify-center border border-white/10 shadow-lg relative">
              <Sparkles className="w-4 h-4 text-white hover:rotate-12 transition-transform" />
            </div>
          </div>

          {/* MAIN INFO */}
          <div className="space-y-1 my-3">
            <h4 className="text-base font-black text-slate-100 leading-tight tracking-tight uppercase truncate">
              {businessName}
            </h4>
            <div className="flex items-center gap-1.5 text-xs text-slate-300">
              <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="truncate">{ownerName}</span>
            </div>
          </div>

          {/* BOTTOM PROFILE BAR */}
          <div className="flex items-center justify-between border-t border-slate-800/60 pt-2 text-[10px] text-slate-400">
            <div className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
              <span className="truncate max-w-[120px] font-sans">{location.split(',')[0]}</span>
            </div>
            
            <div className="flex items-center gap-1.5">
              <Database className="w-3 h-3 text-indigo-400" />
              <span className="font-mono text-xxs tracking-wider uppercase text-slate-500">Double Ledger Sync</span>
            </div>
          </div>
        </div>

        {/* BACK OF THE CARD (COMPLIANCE OUTCOMES) */}
        <div 
          className={`absolute inset-0 w-full h-full rounded-2xl border bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border-slate-700/60 p-5 flex flex-col justify-between transition-all duration-500 backface-hidden ${
            isFlipped ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
          }`}
          style={{ boxShadow: '0 15px 35px rgba(0,0,0,0.4)' }}
        >
          {/* BACK HEADER */}
          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
            <div className="flex items-center gap-1 text-[9px] uppercase font-bold text-slate-400">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              <span>Business Passport Metrics</span>
            </div>
            
            <span className={`text-[8px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded border ${getStatusColor()}`}>
              {status}
            </span>
          </div>

          {/* INTERNAL BACK STATS */}
          <div className="py-2.5 grid grid-cols-2 gap-x-4 gap-y-2 text-[10px] font-sans">
            <div className="space-y-0.5">
              <span className="text-slate-500 text-[9px] block">{verified ? 'Verified Trust Score' : 'Trust Score (Unverified)'}</span>
              {verified ? (
                <div className="flex items-center gap-1.5">
                  <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className="h-full bg-indigo-500 rounded-full"
                      style={{ width: `${trustScorePercent(trustScore)}%` }}
                    />
                  </div>
                  <span className="font-extrabold text-slate-100 font-mono">{formatTrustScore(trustScore)}</span>
                </div>
              ) : (
                <span className="font-extrabold text-amber-400 font-mono">Not yet available</span>
              )}
            </div>

            <div className="space-y-0.5">
              <span className="text-slate-500 text-[9px] block">Est Monthly Turnover</span>
              <span className="font-extrabold font-mono text-slate-100">R {revenue.toLocaleString()}</span>
            </div>

            <div className="space-y-0.5">
              <span className="text-slate-500 text-[9px] block">Corporate Structure</span>
              <span className="font-bold text-slate-300 font-mono">
                {employees <= 3 ? 'Informal Micro' : 'General Cooperative'}
              </span>
            </div>

            <div className="space-y-0.5">
              <span className="text-slate-500 text-[9px] block">Collaborative Capacity</span>
              <span className="font-bold text-slate-300 font-mono">{employees} Employees</span>
            </div>
          </div>

          {/* BACK SCAN CHECK */}
          <Card radius="xl" padding="none" className="flex items-center gap-3 p-2">
            <div className="bg-white p-1 rounded-md shrink-0">
              <QrCode className="w-8 h-8 text-slate-900" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[8px] uppercase font-black text-slate-500 font-mono leading-none flex items-center gap-1">
                SEDA Digital Audit Ready <ExternalLink className="w-2.5 h-2.5 text-indigo-400" />
              </span>
              <p className="text-[8.5px] font-sans text-slate-400 leading-normal">
                NFC-link compliant barcode. Verify on official municipal registers.
              </p>
            </div>
          </Card>
        </div>

      </div>

      {/* SHARE CONTROLS AND DETAILS BLOCK */}
      <div className="grid grid-cols-2 gap-2 text-xxs font-mono">
        <button
          onClick={handleCopy}
          className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-200 transition-colors uppercase tracking-wider font-extrabold text-xxs flex items-center justify-center gap-2 cursor-pointer active:scale-95"
        >
          <Copy className="w-3.5 h-3.5 text-slate-400" />
          {copied ? 'Copied✓' : 'Copy Card'}
        </button>

        <button
          onClick={() => {
            const url = `https://wa.me/?text=${encodeURIComponent(verified
              ? `Check out our SEDA Verified SMME digital Business Card!\nBusiness Name: ${businessName}\nVerified trust score: ${formatTrustScore(trustScore)} on South African SMME Hub`
              : `Check out our SMME digital Business Card!\nBusiness Name: ${businessName}\n(Verification pending on South African SMME Hub)`)}`;
            window.open(url, '_blank');
          }}
          className="py-2.5 px-3 bg-[#075e54] hover:bg-[#096d61] hover:text-white border border-emerald-900/60 rounded-xl text-teal-100 transition-colors uppercase tracking-wider font-extrabold text-xxs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
        >
          <Share2 className="w-3.5 h-3.5" />
          Share WhatsApp
        </button>
      </div>

    </div>
  );
}
