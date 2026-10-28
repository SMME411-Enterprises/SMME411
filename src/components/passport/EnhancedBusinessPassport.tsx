import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Shield, Share2, Download, CheckCircle, XCircle, Mail, Phone, MapPin, Globe } from 'lucide-react';
import { PassportSharing } from '../../lib/passport/sharing';

interface PassportData {
  id: string;
  businessName: string;
  ownerName: string;
  registrationNumber: string;
  trustScore: number;
  identityVerified: boolean;
  businessVerified: boolean;
  bankVerified: boolean;
  sarsVerified: boolean;
  addressVerified: boolean;
  phoneVerified: boolean;
  emailVerified: boolean;
  industry?: string;
  location?: string;
}

interface EnhancedBusinessPassportProps {
  passport: PassportData;
}

function PassportBadge({ label, verified }: { label: string; verified: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono text-[9px] font-black uppercase tracking-wider transition-all duration-300 ${
      verified 
        ? 'bg-emerald-950/45 border-emerald-500/20 text-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.06)]' 
        : 'bg-slate-900 border-slate-800 text-slate-500'
    }`}>
      {verified ? <CheckCircle size={10} className="text-emerald-400" /> : <XCircle size={10} className="text-slate-600" />}
      {label}
    </div>
  );
}

export function EnhancedBusinessPassport({ passport }: EnhancedBusinessPassportProps) {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [shareLoading, setShareLoading] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(`https://smme411.biz/passport/${passport.id}`, {
      width: 160,
      margin: 1.5,
      color: {
        dark: '#ffffff',
        light: '#090a10', // Dark contrast background matching dark mode
      }
    })
      .then(url => {
        if (active) setQrCodeUrl(url);
      })
      .catch(err => {
        console.error('QR code generation failed:', err);
      });

    return () => {
      active = false;
    };
  }, [passport.id]);

  const handleShareWhatsApp = async () => {
    setShareLoading(true);
    try {
      await PassportSharing.shareViaWhatsApp(passport.id);
    } catch (e) {
      console.warn(e);
    } finally {
      setShareLoading(false);
    }
  };

  const handleShareLinkedIn = async () => {
    setShareLoading(true);
    try {
      await PassportSharing.shareViaLinkedIn(passport.id);
    } catch (e) {
      console.warn(e);
    } finally {
      setShareLoading(false);
    }
  };

  return (
    <div className="p-6 bg-slate-950/45 border-2 border-indigo-500/15 hover:border-indigo-500/25 rounded-3xl space-y-6 relative overflow-hidden group transition-all duration-300" id="enhanced-business-passport-widget">
      {/* Decorative glow */}
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-indigo-500/8 transition-all duration-500" />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-900 relative z-10">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Shield size={14} className="animate-pulse" />
            </div>
            <h2 className="text-sm font-black text-slate-100 uppercase tracking-wider font-mono">Business Passport</h2>
          </div>
          <p className="text-[10px] text-slate-500 font-mono mt-1">OFFICIAL TOWNSHIP TRADER TRUST COMPLIANCE CARD</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-wider">Trust Score</div>
            <div className="text-2xl font-black text-indigo-400 font-mono tracking-tight mt-0.5">{passport.trustScore}</div>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center relative z-10">
        {/* QR Code Container */}
        <div className="md:col-span-4 flex flex-col items-center justify-center p-4 bg-slate-900/40 rounded-2xl border border-slate-900">
          {qrCodeUrl ? (
            <div className="bg-slate-950 p-2 rounded-xl border border-slate-800 shadow-2xl relative overflow-hidden">
              <img 
                src={qrCodeUrl} 
                alt="Business Passport QR Code" 
                className="w-32 h-32 select-none"
                referrerPolicy="no-referrer"
              />
            </div>
          ) : (
            <div className="w-32 h-32 bg-slate-950/80 rounded-xl border border-dashed border-slate-800 flex items-center justify-center">
              <span className="text-[9px] font-mono text-slate-500">Generating QR...</span>
            </div>
          )}
          <span className="text-[8px] font-mono text-slate-500 mt-3 uppercase tracking-widest">Verify Ledger Status</span>
        </div>
        
        {/* Business Info Details */}
        <div className="md:col-span-8 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1 bg-slate-950/30 p-3 rounded-xl border border-slate-900/60">
              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Business Name</span>
              <p className="text-xs font-bold text-slate-100 truncate">{passport.businessName}</p>
            </div>
            <div className="space-y-1 bg-slate-950/30 p-3 rounded-xl border border-slate-900/60">
              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Authorized Representative</span>
              <p className="text-xs font-bold text-slate-100 truncate">{passport.ownerName}</p>
            </div>
            <div className="space-y-1 bg-slate-950/30 p-3 rounded-xl border border-slate-900/60">
              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">CIPC Registration</span>
              <p className="text-xs font-bold text-slate-100 font-mono truncate">{passport.registrationNumber || 'N/A'}</p>
            </div>
            <div className="space-y-1 bg-slate-950/30 p-3 rounded-xl border border-slate-900/60">
              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Ledger Status</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <p className="text-xxs font-black text-emerald-400 uppercase tracking-wider">Secured & Verified</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Verification Badges Container */}
      <div className="space-y-2 relative z-10">
        <h4 className="text-[9px] font-mono font-black text-slate-500 uppercase tracking-widest">Digital Trust Credentials</h4>
        <div className="flex flex-wrap gap-2">
          <PassportBadge label="Identity" verified={passport.identityVerified} />
          <PassportBadge label="CIPC" verified={passport.businessVerified} />
          <PassportBadge label="Banking" verified={passport.bankVerified} />
          <PassportBadge label="SARS" verified={passport.sarsVerified} />
          <PassportBadge label="Address" verified={passport.addressVerified} />
          <PassportBadge label="Phone" verified={passport.phoneVerified} />
          <PassportBadge label="Email" verified={passport.emailVerified} />
        </div>
      </div>
      
      {/* Footer Share & Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-900 relative z-10">
        <button 
          onClick={handleShareWhatsApp}
          disabled={shareLoading}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-500/20 rounded-xl font-mono text-xxs font-black uppercase tracking-wider transition-all cursor-pointer active:scale-95"
        >
          <Share2 size={12} /> Share WhatsApp
        </button>
        <button 
          onClick={handleShareLinkedIn}
          disabled={shareLoading}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20 rounded-xl font-mono text-xxs font-black uppercase tracking-wider transition-all cursor-pointer active:scale-95"
        >
          <Share2 size={12} /> Share LinkedIn
        </button>
        <button 
          onClick={() => {
            // Placeholder download trigger
            window.print();
          }}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl font-mono text-xxs font-black uppercase tracking-wider transition-all cursor-pointer active:scale-95"
        >
          <Download size={12} /> Download PDF
        </button>
      </div>
    </div>
  );
}
