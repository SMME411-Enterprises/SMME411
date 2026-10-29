import React, { useState, useEffect } from 'react';
import { QrCode, Download, Printer, X, ShieldCheck, ExternalLink, Sparkles, Building2, CheckCircle } from 'lucide-react';
import QRCode from 'qrcode';
import { generateAndDownloadBusinessQRCardPDF, BusinessQRCardData } from '../../lib/certificates/BusinessQRCardGenerator';

interface BusinessQRCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessData: BusinessQRCardData;
  triggerNotification?: (arg1: string, arg2: any, arg3?: any) => void;
}

export function BusinessQRCardModal({
  isOpen,
  onClose,
  businessData,
  triggerNotification
}: BusinessQRCardModalProps) {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [downloading, setDownloading] = useState(false);
  const [cardSide, setCardSide] = useState<'front' | 'back'>('front');

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://smme411.biz';
  const verifyUrl = `${origin}/business/${businessData.businessId}`;

  useEffect(() => {
    if (isOpen) {
      QRCode.toDataURL(verifyUrl, { margin: 1, width: 250, color: { dark: '#0f172a', light: '#ffffff' } })
        .then(url => setQrCodeDataUrl(url))
        .catch(err => console.error('Error generating QR code preview:', err));
    }
  }, [isOpen, verifyUrl]);

  if (!isOpen) return null;

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true);
      await generateAndDownloadBusinessQRCardPDF(businessData);
      if (triggerNotification) {
        triggerNotification(
          "QR Business Card Downloaded! 🎴",
          "Printable PDF saved. Includes front & back sides with verified QR code.",
          "success"
        );
      }
    } catch (err) {
      console.error("Error generating Business QR Card PDF:", err);
      if (triggerNotification) {
        triggerNotification("Download Error", "Failed to generate Business QR Card PDF.", "alert");
      }
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // A missing/zero trustScore used to fall back to 850 ("ELITE VETTED") in
  // this preview, which then matched the same fabricated fallback the PDF
  // generator used to apply -- both now show an honest "not yet scored"
  // state instead.
  const hasScore = typeof businessData.trustScore === 'number' && businessData.trustScore > 0;
  const score = hasScore ? businessData.trustScore! : 0;
  const levelLabel = !hasScore ? 'NOT YET SCORED' : score >= 750 ? 'ELITE VETTED' : score >= 650 ? 'GOLD COMPLIANT' : score >= 500 ? 'SILVER VERIFIED' : 'MEMBER';

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div 
        className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative space-y-6 text-slate-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow accent background */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">Verified Business QR Card</h3>
              <p className="text-[11px] text-slate-400 font-sans">Export printable PDF business card with SMME411 QR code</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-100 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Card Side Toggle */}
        <div className="flex justify-center gap-2 relative z-10">
          <button
            onClick={() => setCardSide('front')}
            className={`px-4 py-1.5 rounded-xl text-xs font-mono font-bold uppercase transition-all cursor-pointer ${
              cardSide === 'front' 
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-100'
            }`}
          >
            🎴 Front Preview
          </button>
          <button
            onClick={() => setCardSide('back')}
            className={`px-4 py-1.5 rounded-xl text-xs font-mono font-bold uppercase transition-all cursor-pointer ${
              cardSide === 'back' 
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-100'
            }`}
          >
            🔄 Back Side
          </button>
        </div>

        {/* Interactive Visual Card Preview Container */}
        <div className="relative z-10 flex justify-center">
          <div 
            id="printable-business-qr-card"
            className="w-[360px] h-[216px] rounded-2xl bg-slate-950 border border-slate-800 p-4 relative shadow-2xl flex flex-col justify-between overflow-hidden group select-none transition-all duration-300"
          >
            {cardSide === 'front' ? (
              <>
                {/* Emerald Accent Left Bar */}
                <div className="absolute left-0 top-0 bottom-0 w-2 bg-gradient-to-b from-emerald-400 to-teal-600" />

                {/* Top Row: Brand & Verification */}
                <div className="flex justify-between items-start pl-2">
                  <div className="space-y-0.5">
                    <span className="text-[8px] uppercase font-mono tracking-widest text-indigo-400 font-bold block">
                      SMME411 VERIFIED ENTERPRISE
                    </span>
                    <h4 className="text-sm font-black text-slate-100 uppercase tracking-tight truncate max-w-[200px]">
                      {businessData.businessName}
                    </h4>
                    <p className="text-[10px] text-slate-300 font-mono">
                      {businessData.ownerName || 'Managing Director'}
                    </p>
                  </div>
                  <div className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 text-[8px] font-mono font-bold text-emerald-400 uppercase">
                    {levelLabel}
                  </div>
                </div>

                {/* Middle Row: Details & QR code */}
                <div className="grid grid-cols-5 gap-2 items-center pl-2 my-1">
                  <div className="col-span-3 space-y-1 text-[9px] font-mono text-slate-400">
                    <p className="truncate"><span className="text-slate-500">Sector:</span> {businessData.sector || 'SMME Retail'}</p>
                    {businessData.cipcNumber && (
                      <p className="truncate"><span className="text-slate-500">CIPC:</span> {businessData.cipcNumber}</p>
                    )}
                    {businessData.phone && (
                      <p className="truncate"><span className="text-slate-500">Tel:</span> {businessData.phone}</p>
                    )}
                    {businessData.email && (
                      <p className="truncate"><span className="text-slate-500">Email:</span> {businessData.email}</p>
                    )}
                  </div>

                  {/* QR Code Container */}
                  <div className="col-span-2 flex flex-col items-center justify-center bg-white p-1.5 rounded-xl border border-slate-700 shadow-md">
                    {qrCodeDataUrl ? (
                      <img src={qrCodeDataUrl} alt="SMME411 QR Code" className="w-16 h-16 object-contain" />
                    ) : (
                      <div className="w-16 h-16 bg-slate-200 animate-pulse rounded" />
                    )}
                    <span className="text-[7px] font-mono font-bold text-emerald-700 uppercase tracking-tighter mt-0.5">
                      SCAN TO VERIFY
                    </span>
                  </div>
                </div>

                {/* Bottom Footer: Location & Trust Score */}
                <div className="flex justify-between items-center pl-2 pt-2 border-t border-slate-900 text-[9px] font-mono">
                  <span className="text-slate-400 truncate max-w-[180px]">
                    📍 {businessData.location || 'South Africa'}
                  </span>
                  <div className="px-2.5 py-1 rounded-full bg-slate-900 border border-emerald-500/40 text-emerald-400 font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                    <span>{hasScore ? `SCORE: ${score}` : 'SCORE: PENDING'}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col justify-between p-2 text-center relative">
                <div className="absolute inset-2 border border-indigo-500/30 rounded-xl pointer-events-none" />
                
                <div className="pt-2 space-y-1">
                  <h4 className="text-xs font-black text-slate-100 uppercase tracking-wider font-mono">SMME411 TRUSTED ENTERPRISE</h4>
                  <p className="text-[9px] text-indigo-300 font-mono">Official South African SMME Ecosystem Passport</p>
                </div>

                <div className="space-y-1 text-[9px] font-mono text-slate-300">
                  {[
                    { key: 'cipc', verified: businessData.verifiedSources?.cipc, label: 'CIPC Registration', pending: 'CIPC Registration Not Yet Verified', verifiedLabel: 'CIPC Registration Verified' },
                    { key: 'sars', verified: businessData.verifiedSources?.sars, label: 'SARS Tax Pin', pending: 'SARS Tax Status Not Yet Verified', verifiedLabel: 'SARS Active Tax Pin Status' },
                    { key: 'bank', verified: businessData.verifiedSources?.bank, label: 'Bank Account', pending: 'Bank Account Not Yet Verified', verifiedLabel: 'Bank Account & POPIA Authenticated' }
                  ].map(item => (
                    <p key={item.key} className={`flex items-center justify-center gap-1 ${item.verified ? 'text-emerald-400' : 'text-slate-500'}`}>
                      <CheckCircle className="w-3 h-3" /> {item.verified ? item.verifiedLabel : item.pending}
                    </p>
                  ))}
                </div>

                <div className="pb-2">
                  <span className="text-[9px] font-mono font-bold text-indigo-400 underline">
                    {verifyUrl}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="space-y-3 pt-2 border-t border-slate-800 relative z-10">
          <button
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
          >
            {downloading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Generating Printable PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download Printable PDF Business Card</span>
              </>
            )}
          </button>

          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="flex-1 py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-mono font-bold uppercase flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Direct</span>
            </button>
            <a
              href={verifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-indigo-400 border border-slate-800 text-xs font-mono font-bold uppercase flex items-center justify-center gap-1.5 transition text-center"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Public Link</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
