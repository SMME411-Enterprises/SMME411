// src/components/dashboard/BusinessContactCard.tsx
import React, { useState } from 'react';
import { 
  Share2, 
  Copy, 
  Check, 
  Building2, 
  Award, 
  MapPin, 
  Calendar, 
  Smartphone, 
  QrCode, 
  Sparkles, 
  CheckCircle,
  FileBadge,
  Palette,
  ArrowRightLeft,
  Mail,
  Coins,
  ShieldCheck,
  TrendingUp,
  Download,
  ExternalLink
} from 'lucide-react';
import { BusinessInfo } from '../../types';
import { generateAndDownloadBusinessQRCardPDF } from '../../lib/certificates/BusinessQRCardGenerator';
import { useQRCode } from '../../lib/qr/useQRCode';
import { downloadQRCodePNG, getBusinessProfileUrl } from '../../lib/qr/qrUtility';
import { AnimatedTrustScore } from '../trust/AnimatedTrustScore';
import { WebShareButton } from '../common/WebShareButton';
import { formatTrustScore } from '../../lib/score/trustScale';
import { Card } from '../ui/Card';

interface BusinessContactCardProps {
  businessInfo: BusinessInfo;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

type CardTheme = 'emerald' | 'gold' | 'indigo' | 'sunset' | 'ebony';

const THEME_STYLES: Record<CardTheme, {
  name: string;
  bgGradient: string;
  borderClass: string;
  badgeClass: string;
  buttonClass: string;
  accentText: string;
}> = {
  emerald: {
    name: 'Gugulethu Emerald',
    bgGradient: 'from-emerald-950 via-slate-950 to-emerald-950/70',
    borderClass: 'border-emerald-500/30 shadow-emerald-950/20',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-600 border-emerald-600',
    accentText: 'text-emerald-400'
  },
  gold: {
    name: 'Gold Reef Premium',
    bgGradient: 'from-amber-950 via-slate-950 to-amber-950/70',
    borderClass: 'border-amber-500/30 shadow-amber-950/20',
    badgeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/30',
    buttonClass: 'bg-amber-600 hover:bg-amber-600 border-amber-600',
    accentText: 'text-amber-400'
  },
  indigo: {
    name: 'Cosmic Kasi Blue',
    bgGradient: 'from-indigo-950 via-slate-950 to-indigo-950/70',
    borderClass: 'border-indigo-500/30 shadow-indigo-950/20',
    badgeClass: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/30',
    buttonClass: 'bg-indigo-600 hover:bg-indigo-600 border-indigo-600',
    accentText: 'text-indigo-400'
  },
  sunset: {
    name: 'Table Mountain Sunset',
    bgGradient: 'from-rose-950 via-slate-950 to-orange-950/40',
    borderClass: 'border-rose-500/30 shadow-rose-950/20',
    badgeClass: 'bg-rose-500/10 text-rose-400 border border-rose-500/30',
    buttonClass: 'bg-rose-600 hover:bg-rose-600 border-rose-600',
    accentText: 'text-rose-400'
  },
  ebony: {
    name: 'Soweto Obsidian',
    bgGradient: 'from-slate-900 via-slate-950 to-zinc-900/60',
    borderClass: 'border-slate-800 shadow-slate-950/20',
    badgeClass: 'bg-slate-800 text-slate-100 border border-slate-700',
    buttonClass: 'bg-slate-800 hover:bg-slate-700 border-slate-700',
    accentText: 'text-slate-300'
  }
};

export default function BusinessContactCard({ businessInfo, triggerNotification }: BusinessContactCardProps) {
  const [theme, setTheme] = useState<CardTheme>('emerald');
  const [isFlipped, setIsFlipped] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const selectedStyle = THEME_STYLES[theme];

  const businessId = businessInfo.id || 'b-gugulethu-trader';
  const { qrDataUrl, loading: qrLoading, profileUrl } = useQRCode(businessId);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(profileUrl).then(() => {
      setIsCopied(true);
      if (triggerNotification) {
        triggerNotification(
          "Verified Card Shared ✓", 
          `Shareable micro-credential URL copied to clipboard! Built for direct investor verification.`, 
          "success"
        );
      }
      setTimeout(() => setIsCopied(false), 2500);
    }).catch(err => {
      console.error('Could not copy text: ', err);
    });
  };

  const handleDownloadQRPNG = async () => {
    try {
      await downloadQRCodePNG(profileUrl, `${businessInfo.name.replace(/\s+/g, '_')}_QR.png`);
      if (triggerNotification) {
        triggerNotification("QR Image Saved 🖼️", "High-res QR Code PNG downloaded.", "success");
      }
    } catch (err) {
      console.error('Could not download QR code:', err);
    }
  };

  const handleGenerateVCard = () => {
    const vCardData = `BEGIN:VCARD\nVERSION:3.0\nFN:${businessInfo.owner}\nORG:${businessInfo.name}\nTITLE:SMME Principal Owner\nADR;TYPE=WORK,POSTAL:${businessInfo.location}\nNOTE:Trust DNA Certified Spaza (Score: ${formatTrustScore(businessInfo.trustScore)}) - Level 1 B-BBEE contributor\nURL:${profileUrl}\nEND:VCARD`;
    const blob = new Blob([vCardData], { type: 'text/vcard' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${businessInfo.name.replace(/\s+/g, '_')}_vcard.vcf`;
    a.click();
    URL.revokeObjectURL(url);
    if (triggerNotification) {
      triggerNotification("Principal vCard Downloaded", "Unified trader contacts saved to micro-device directory.", "success");
    }
  };

  return (
    <Card radius="3xl" padding="md" className="shadow-xl space-y-6" id="business-contact-card-subview">
      
      {/* MODULE HEADER AND STYLE SELECTOR */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <span className="text-[10px] text-emerald-400 font-mono tracking-widest font-black uppercase block">SHAREABLE DIGITAL NFC CARD</span>
          <h3 className="font-extrabold text-slate-100 text-base">Your Unified Kasi Business Passport Card</h3>
          <p className="text-xxs text-slate-400">Share verifiable credentials, dynamic live QR codes, and performance metrics instantly with major wholesalers and lenders.</p>
        </div>

        {/* THEME PICKER ACCENT CONTROLS */}
        <div className="flex items-center gap-1 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
          <Palette className="w-3.5 h-3.5 text-slate-500 mx-1.5 shrink-0" />
          <div className="flex gap-1">
            {(Object.keys(THEME_STYLES) as CardTheme[]).map((themeKey) => (
              <button
                key={themeKey}
                onClick={() => setTheme(themeKey)}
                className={`w-4 h-4 rounded-full transition-transform active:scale-90 ${
                  themeKey === 'emerald' ? 'bg-emerald-500' :
                  themeKey === 'gold' ? 'bg-amber-500' :
                  themeKey === 'indigo' ? 'bg-indigo-500' :
                  themeKey === 'sunset' ? 'bg-rose-500' : 'bg-slate-400'
                } ${theme === themeKey ? 'ring-2 ring-white scale-110' : 'opacity-60 hover:opacity-100'}`}
                title={THEME_STYLES[themeKey].name}
              />
            ))}
          </div>
        </div>
      </div>

      {/* CARD FLIP FLOP CONTAINER */}
      <div className="flex flex-col lg:flex-row gap-6 items-center">
        
        {/* INTERACTIVE FLIP CARD GRAPHIC CAROUSEL */}
        <div className="relative w-full max-w-[420px] h-[250px] [perspective:1000px] select-none" id="nfc-verified-card-interactive shadow-lg">
          <div 
            className={`relative w-full h-full transition-transform duration-700 [transform-style:preserve-3d] cursor-pointer ${
              isFlipped ? '[transform:rotateY(180deg)]' : ''
            }`}
            onClick={() => setIsFlipped(!isFlipped)}
          >
            
            {/* FRONT SIDE */}
            <div className={`absolute w-full h-full rounded-2xl p-5 border bg-gradient-to-br ${selectedStyle.bgGradient} ${selectedStyle.borderClass} [backface-visibility:hidden] flex flex-col justify-between overflow-hidden shadow-2xl`}>
              {/* Card Holographic watermark overlay */}
              <div className="absolute -right-16 -top-16 w-44 h-44 rounded-full bg-gradient-to-br from-white/5 to-transparent blur-xl pointer-events-none" />
              
              <div className="flex justify-between items-start z-10">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Building2 className={`w-4 h-4 ${theme === 'gold' ? 'text-amber-400' : 'text-blue-400'}`} />
                    <span className="text-[9.5px] uppercase font-mono tracking-widest font-black text-slate-300">verified Township SMME</span>
                  </div>
                  <h4 className="text-sm font-black text-white leading-tight tracking-tight pt-1 truncate max-w-[240px]">
                    {businessInfo.name}
                  </h4>
                  <span className="text-[9px] text-slate-400 font-mono block">Established: {businessInfo.established}</span>
                </div>

                <div className={`text-[8.5px] font-black uppercase px-2.5 py-1 rounded-full border tracking-wider flex items-center gap-1 ${selectedStyle.badgeClass}`}>
                  <Award className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500 animate-pulse" />
                  <span className="text-[9px] font-mono">Trust:</span>
                  <AnimatedTrustScore score={businessInfo.trustScore} size="sm" />
                </div>
              </div>

              <div className="flex justify-between items-end z-10 border-t border-slate-900/80 pt-3">
                <div className="space-y-1 text-left text-[10px] font-mono">
                  <span className="text-slate-500 uppercase text-[8px] block">Company Principal</span>
                  <span className="font-extrabold text-white text-[11px] block">{businessInfo.owner}</span>
                  <div className="text-slate-400 text-[10px] flex items-center gap-1 mt-1 font-sans">
                    <MapPin className="w-3 h-3 text-red-500" />
                    <span>{businessInfo.location}</span>
                  </div>
                </div>

                {/* Scannable Dynamic QR Code */}
                <div 
                  className="bg-white p-1 rounded-lg border border-slate-800 shadow-md flex items-center justify-center hover:scale-105 transition-transform" 
                  title="Scan with phone to open verified business profile"
                >
                  {qrDataUrl ? (
                    <img 
                      src={qrDataUrl} 
                      alt="Business QR Code" 
                      className="w-10 h-10 select-none"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <QrCode className="w-10 h-10 text-slate-950" />
                  )}
                </div>
              </div>

              {/* CARD FOOTER */}
              <div className="text-[8px] uppercase tracking-widest font-mono text-slate-600 flex justify-between pt-1 leading-none select-none pointer-events-none">
                <span>Kasi Connected verification</span>
                <span className="animate-pulse">Click card to Flip ⟳</span>
              </div>
            </div>

            {/* BACK SIDE */}
            <div className={`absolute w-full h-full rounded-2xl p-5 border bg-slate-950 ${selectedStyle.borderClass} [backface-visibility:hidden] [transform:rotateY(180deg)] flex flex-col justify-between overflow-hidden shadow-2xl`}>
              <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                <span className="text-[9.5px] text-indigo-400 font-mono tracking-widest uppercase font-black">Live OS Verification Trails</span>
                <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1 font-serif">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Verified Active
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xxs font-mono py-2">
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">CIPC Incorp:</span>
                    <span className={`font-bold ${businessInfo.registered ? 'text-slate-300' : 'text-slate-500'}`}>
                      {businessInfo.registered ? 'Incorporated' : 'Unregistered'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">BEE Status:</span>
                    <span className="text-slate-300 truncate max-w-[100px] text-right font-bold">
                      {businessInfo.registered ? 'Level 1 Affirm' : 'None Verified'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">SMME Banking:</span>
                    <span className={`font-bold ${businessInfo.bankAccountOpened ? 'text-emerald-400' : 'text-rose-500'}`}>
                      {businessInfo.bankAccountOpened ? 'Linked ✓' : 'Required'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Municipal Permit:</span>
                    <span className={`font-bold capitalize ${businessInfo.permitStatus === 'approved' ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {businessInfo.permitStatus}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">VAT Status:</span>
                    <span className="text-slate-300 font-bold">{businessInfo.vatRegistered ? 'VAT Active' : 'Exempt'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">30D Revenue:</span>
                    <span className="text-indigo-400 font-bold">R {businessInfo.monthlyRevenue.toLocaleString()} ZAR</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-2 rounded-xl text-[8.5px] font-sans text-slate-400 leading-relaxed text-center flex items-center gap-1.5 justify-center">
                <Sparkles className="w-3.5 h-3.5 text-yellow-500 shrink-0" />
                <span>Double-entry ledger audited. Qualified for micro-finance routing up to **R{Math.round(businessInfo.trustScore * 140).toLocaleString()}**.</span>
              </div>

              <div className="text-[8px] uppercase tracking-widest font-mono text-slate-600 flex justify-between pt-1 leading-none select-none pointer-events-none">
                <span>POPI Compliance Certified</span>
                <span className="animate-pulse">Click card to Flip ⟳</span>
              </div>
            </div>

          </div>
        </div>

        {/* DETAILS & SHARING INTERACTION BUTTON MATRIX */}
        <div className="flex-1 space-y-4 font-sans text-xs w-full">
          <div className="space-y-1.5 bg-slate-950 p-4 border border-slate-800 rounded-2xl">
            <span className="text-[9px] uppercase font-black text-slate-500 tracking-wider block font-mono">Unified Business Directory QR Metadata</span>
            <div className="flex gap-4 items-center pt-1.5">
              <div className="w-16 h-16 bg-white p-1.5 rounded-2xl flex items-center justify-center shrink-0 border border-slate-800 hover:rotate-6 transition-transform shadow-md">
                {qrDataUrl ? (
                  <img 
                    src={qrDataUrl} 
                    alt="Live Scannable Profile QR" 
                    className="w-full h-full object-contain select-none"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <QrCode className="w-full h-full text-slate-950" />
                )}
              </div>
              <div className="space-y-1 leading-normal text-xxs">
                <span className="text-slate-200 font-extrabold block">Live URL Instant Verification Scan</span>
                <p className="text-slate-400">
                  Government entities, municipal officials, NYDA, and private suppliers can scan this QR code directly with any camera to verify live CIPC bylaws, VAT, and director stamps.
                </p>
                <div className="pt-1 flex items-center gap-2">
                  <button
                    onClick={handleDownloadQRPNG}
                    className="text-[9px] font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-bold transition-colors cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download QR Image (PNG)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ACTION BUTTON GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 font-mono text-[9.5px]">
            <button
              onClick={handleCopyLink}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border font-bold uppercase tracking-wider transition-all cursor-pointer active:scale-95 ${
                isCopied 
                  ? 'bg-emerald-600 border-emerald-500 text-white shadow shadow-emerald-500/10' 
                  : 'bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-300'
              }`}
            >
              {isCopied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>Card Link Copied ✓</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-400" />
                  <span>Copy Credential Link</span>
                </>
              )}
            </button>

            <button
              onClick={handleGenerateVCard}
              className="bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 flex items-center justify-center gap-2 py-2 px-3 rounded-xl font-bold uppercase tracking-wider transition-all cursor-pointer active:scale-95"
            >
              <Download className="w-4 h-4 text-slate-400" />
              <span>Download Principal vCard</span>
            </button>

            <button
              onClick={async () => {
                await generateAndDownloadBusinessQRCardPDF({
                  businessId: businessId,
                  businessName: businessInfo.name,
                  ownerName: businessInfo.owner,
                  sector: businessInfo.industry || businessInfo.businessType,
                  location: businessInfo.location,
                  cipcNumber: businessInfo.cipcNumber,
                  trustScore: businessInfo.trustScore
                });
                if (triggerNotification) {
                  triggerNotification("PDF Generated! 🎴", "Business QR Card downloaded successfully.", "success");
                }
              }}
              className="bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 hover:text-white flex items-center justify-center gap-2 py-2 px-3 rounded-xl font-bold uppercase tracking-wider transition-all cursor-pointer active:scale-95 shadow-lg shadow-emerald-950/20"
            >
              <QrCode className="w-4 h-4 text-emerald-400" />
              <span>Download Business QR Card (PDF)</span>
            </button>

            <WebShareButton
              title={`${businessInfo.name} - Verified SMME Profile`}
              text={`Check out the verified digital business profile for ${businessInfo.name} (Trust Score: ${formatTrustScore(businessInfo.trustScore)}):`}
              url={profileUrl}
              variant="whatsapp"
              className="w-full"
              triggerNotification={triggerNotification}
            />
          </div>
        </div>

      </div>

    </Card>
  );
}
