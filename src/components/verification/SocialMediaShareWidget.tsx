// src/components/verification/SocialMediaShareWidget.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Share2,
  Download,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  ShieldCheck,
  Award,
  Image as ImageIcon,
  Loader2,
  Send,
  MessageSquare,
  CheckCircle2,
  Smartphone
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  VerificationQrData,
  generateCertifiedTrustedBusinessSocialCard,
  downloadCertifiedTrustedBusinessSocialCardPng
} from '../../lib/certificates/VerificationQrGenerator';

const LinkedinIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.75-1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
  </svg>
);

const TwitterIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const FacebookIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

interface SocialMediaShareWidgetProps {
  certificate: VerificationQrData;
  onNotification?: (msg: string) => void;
}

export function SocialMediaShareWidget({ certificate, onNotification }: SocialMediaShareWidgetProps) {
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState<'official' | 'growth' | 'township'>('official');
  const [canNativeShareFiles, setCanNativeShareFiles] = useState(false);

  const businessName = certificate.businessName || 'Our Business';
  const trustLevel = (certificate.trustLevel || 'VERIFIED').toUpperCase();
  // A missing/zero trustScore used to fall back to 850 -- a fabricated
  // high score on a real, shareable social media image.
  const trustScore = certificate.trustScore && certificate.trustScore > 0 ? certificate.trustScore : 0;
  const certId = certificate.certificateNumber || 'CERT-411';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://smme411.biz';
  const verifyUrl = certificate.verifyUrl || `${origin}/verify/certificate/${certId}`;

  // Pre-generate image preview when certificate or style changes
  useEffect(() => {
    let isMounted = true;
    async function renderPreview() {
      try {
        setIsGenerating(true);
        const canvas = await generateCertifiedTrustedBusinessSocialCard({
          ...certificate,
          trustLevel,
          trustScore,
          verifyUrl
        });
        if (isMounted) {
          setImagePreviewUrl(canvas.toDataURL('image/png'));
        }
      } catch (err) {
        console.error('Failed to generate social card preview:', err);
      } finally {
        if (isMounted) setIsGenerating(false);
      }
    }
    renderPreview();
    return () => {
      isMounted = false;
    };
  }, [certificate.certificateNumber, certificate.businessName, certificate.trustLevel, certificate.trustScore]);

  // Detect Web Share API file sharing capability
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'canShare' in navigator) {
      setCanNativeShareFiles(true);
    }
  }, []);

  // Post captions according to style
  const captions: Record<string, { linkedin: string; whatsapp: string; x: string }> = {
    official: {
      linkedin: `We are proud to announce that ${businessName} has been officially certified as a Certified Trusted Business (${trustLevel} Level, ${trustScore}/1000 PTS) on the SMME411 Compliance Ledger! 🇿🇦🛡️\n\nOur statutory credentials, CIPC standing, and SARS tax validation are publicly verified on-grid.\n\nInspect our live verified credential:\n👉 ${verifyUrl}\n\n#CertifiedTrustedBusiness #SMME411 #CorporateTrust #SupplierReadiness #SouthAfrica`,
      whatsapp: `🛡️ *OFFICIALLY CERTIFIED TRUSTED BUSINESS*\n\nWe are proud to share that *${businessName}* has achieved *${trustLevel} Level* compliance (${trustScore}/1000 PTS) on the SMME411 Compliance Ledger! 🇿🇦\n\nInspect our live verified business credential:\n👉 ${verifyUrl}`,
      x: `Proud to share that ${businessName} is officially verified at the ${trustLevel} Level (${trustScore}/1000 PTS) on @SMME411! Check our live credentials: ${verifyUrl} 🇿🇦 #CertifiedTrustedBusiness`
    },
    growth: {
      linkedin: `Excited to celebrate a major milestone: ${businessName} has earned an official ${trustScore}/1000 Trust Score on South Africa's SMME411 Business Registry! 🚀🏆\n\nMaintaining verified compliance demonstrates our dedication to client satisfaction, operational transparency, and enterprise governance.\n\nView our official certificate:\n👉 ${verifyUrl}\n\n#BusinessGrowth #CertifiedTrustedBusiness #SMME411 #B2B #Enterprise`,
      whatsapp: `🚀 *MILESTONE: ${trustScore}/1000 TRUST SCORE!*\n\n*${businessName}* is officially recognized as a Certified Trusted Business on the SMME411 Business Registry!\n\nView our live verified credentials:\n👉 ${verifyUrl}`,
      x: `Milestone unlocked! 🏆 ${businessName} reached ${trustScore}/1000 PTS on @SMME411. Verify our official standing: ${verifyUrl}`
    },
    township: {
      linkedin: `Building local economic impact with integrity and trust! 🇿🇦 ${businessName} is officially verified on the SMME411 Township & Local Enterprise Registry (${trustLevel} Level).\n\nSupport verified local South African businesses:\n👉 ${verifyUrl}\n\n#TownshipEconomy #ProudlySA #LocalBusiness #SMME411 #InclusiveGrowth`,
      whatsapp: `🇿🇦 *PROUD LOCAL ENTERPRISE*\n\n*${businessName}* is officially verified on the SMME411 Local Business Registry with a *${trustScore}/1000* Trust Rating!\n\nSupporting verified local businesses:\n👉 ${verifyUrl}`,
      x: `🇿🇦 Proud local enterprise! ${businessName} is 100% verified on @SMME411 with a ${trustScore}/1000 Trust Score. Verify live: ${verifyUrl}`
    }
  };

  const currentCaption = captions[selectedStyle] || captions.official;

  const handleDownloadImage = async () => {
    try {
      setIsDownloading(true);
      await downloadCertifiedTrustedBusinessSocialCardPng({
        ...certificate,
        trustLevel,
        trustScore,
        verifyUrl
      });
      if (onNotification) {
        onNotification("Downloaded 'Certified Trusted Business' high-res social image (PNG)!");
      }
    } catch (err) {
      console.error('Download error:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyCaption = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCaption(true);
    if (onNotification) {
      onNotification('Post caption and verification link copied to clipboard!');
    }
    setTimeout(() => setCopiedCaption(false), 3000);
  };

  // Direct share to WhatsApp
  const handleShareWhatsApp = () => {
    const encoded = encodeURIComponent(currentCaption.whatsapp);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encoded}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  // Direct share to LinkedIn
  const handleShareLinkedIn = () => {
    // Copy the rich caption to clipboard first for easy pasting
    navigator.clipboard.writeText(currentCaption.linkedin);
    if (onNotification) {
      onNotification('LinkedIn post copy copied to clipboard! Opening LinkedIn share window...');
    }
    const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verifyUrl)}`;
    window.open(linkedinUrl, '_blank', 'noopener,noreferrer,width=600,height=650');
  };

  // Direct share to Twitter / X
  const handleShareTwitter = () => {
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(currentCaption.x)}`;
    window.open(twitterUrl, '_blank', 'noopener,noreferrer,width=600,height=500');
  };

  // Native Device Share with Image Attachment
  const handleNativeShare = async () => {
    try {
      if (!imagePreviewUrl) return;
      const res = await fetch(imagePreviewUrl);
      const blob = await res.blob();
      const file = new File([blob], `Certified_Trusted_Business_${certId}.png`, { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Certified Trusted Business: ${businessName}`,
          text: currentCaption.whatsapp,
          url: verifyUrl,
          files: [file]
        });
        if (onNotification) onNotification('Shared via native device share!');
      } else if (navigator.share) {
        await navigator.share({
          title: `Certified Trusted Business: ${businessName}`,
          text: currentCaption.whatsapp,
          url: verifyUrl
        });
      } else {
        handleShareWhatsApp();
      }
    } catch (err) {
      if ((err as any)?.name !== 'AbortError') {
        console.warn('Native share error, falling back to direct link:', err);
        handleShareWhatsApp();
      }
    }
  };

  return (
    <div className="social-share-widget bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border border-indigo-500/30 rounded-3xl p-5 sm:p-6 space-y-5 shadow-2xl relative overflow-hidden" id="social-share-widget-container">
      {/* Decorative Glow */}
      <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Widget Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-amber-500/20 to-indigo-500/20 border border-amber-500/40 text-amber-400 rounded-2xl shadow-inner">
            <Share2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black uppercase tracking-tight text-slate-100 flex items-center gap-2">
                Social Media Sharing Hub
              </h3>
              <span className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full uppercase">
                Image Card Ready
              </span>
            </div>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Post a pre-generated <strong className="text-amber-300">‘Certified Trusted Business’</strong> image directly to LinkedIn, WhatsApp, and networks.
            </p>
          </div>
        </div>

        {/* Style Selector Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 shrink-0">
          {(['official', 'growth', 'township'] as const).map((style) => (
            <button
              key={style}
              type="button"
              onClick={() => setSelectedStyle(style)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase transition-all cursor-pointer ${
                selectedStyle === style
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
              }`}
            >
              {style}
            </button>
          ))}
        </div>
      </div>

      {/* PRE-GENERATED 'CERTIFIED TRUSTED BUSINESS' IMAGE CARD PREVIEW */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
            Pre-Generated 'Certified Trusted Business' Image Preview (PNG)
          </label>
          <span className="text-[9px] font-mono text-slate-500">1200 × 630 px • High-Resolution Card</span>
        </div>

        <div className="relative rounded-2xl overflow-hidden border-2 border-amber-500/40 bg-slate-950 shadow-2xl group">
          {isGenerating ? (
            <div className="aspect-[1200/630] w-full flex flex-col items-center justify-center gap-2 bg-slate-950 text-indigo-400 font-mono text-xs">
              <Loader2 className="w-8 h-8 animate-spin" />
              <span>Generating Certified Trusted Business Image Card...</span>
            </div>
          ) : imagePreviewUrl ? (
            <div className="relative">
              <img
                src={imagePreviewUrl}
                alt="Certified Trusted Business Social Card Preview"
                className="w-full h-auto object-cover rounded-xl transition-transform duration-300 group-hover:scale-[1.01]"
              />
              <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-[2px]">
                <button
                  type="button"
                  onClick={handleDownloadImage}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono font-black text-xs uppercase rounded-xl flex items-center gap-2 shadow-2xl cursor-pointer hover:scale-105 transition-transform"
                >
                  <Download className="w-4 h-4" /> Download Image (PNG)
                </button>
              </div>
            </div>
          ) : (
            <div className="aspect-[1200/630] w-full flex items-center justify-center text-slate-500 text-xs font-mono">
              Image preview loading...
            </div>
          )}
        </div>
      </div>

      {/* ONE-CLICK DIRECT POSTING & SHARING ACTIONS */}
      <div className="space-y-3">
        <label className="text-[10px] font-mono font-bold text-slate-300 uppercase tracking-wider block">
          Post Directly to Social Media & Messaging Platforms
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* WhatsApp Direct Share Button */}
          <button
            type="button"
            id="btn-share-whatsapp-direct"
            onClick={handleShareWhatsApp}
            className="flex items-center justify-center gap-2.5 p-3 rounded-2xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 hover:border-[#25D366] text-[#25D366] font-mono font-bold text-xs uppercase tracking-wider transition-all shadow-lg active:scale-95 cursor-pointer text-center"
            title="Post directly to WhatsApp chat or status"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>Post to WhatsApp</span>
          </button>

          {/* LinkedIn Direct Share Button */}
          <button
            type="button"
            id="btn-share-linkedin-direct"
            onClick={handleShareLinkedIn}
            className="flex items-center justify-center gap-2.5 p-3 rounded-2xl bg-[#0A66C2]/15 hover:bg-[#0A66C2]/25 border border-[#0A66C2]/40 hover:border-[#0A66C2] text-sky-400 font-mono font-bold text-xs uppercase tracking-wider transition-all shadow-lg active:scale-95 cursor-pointer text-center"
            title="Post directly to LinkedIn network with pre-composed text"
          >
            <LinkedinIcon className="w-4 h-4 shrink-0" />
            <span>Post to LinkedIn</span>
          </button>

          {/* Twitter / X Direct Button */}
          <button
            type="button"
            id="btn-share-x-direct"
            onClick={handleShareTwitter}
            className="flex items-center justify-center gap-2.5 p-3 rounded-2xl bg-[#1DA1F2]/15 hover:bg-[#1DA1F2]/25 border border-[#1DA1F2]/40 hover:border-[#1DA1F2] text-[#1DA1F2] font-mono font-bold text-xs uppercase tracking-wider transition-all shadow-lg active:scale-95 cursor-pointer text-center"
            title="Post update on X / Twitter"
          >
            <TwitterIcon className="w-4 h-4 shrink-0" />
            <span>Post to X / Twitter</span>
          </button>

          {/* Native Device Share / Download Image */}
          <button
            type="button"
            id="btn-download-social-card-png"
            onClick={handleDownloadImage}
            disabled={isDownloading}
            className="flex items-center justify-center gap-2.5 p-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 active:scale-95 cursor-pointer text-center disabled:opacity-50"
            title="Download the full 1200x630 'Certified Trusted Business' PNG image"
          >
            {isDownloading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4 shrink-0 text-slate-950" />
            )}
            <span>Download PNG Card</span>
          </button>
        </div>

        {/* Native Mobile Share Button if on device with share sheet */}
        {canNativeShareFiles && (
          <button
            type="button"
            id="btn-native-device-share"
            onClick={handleNativeShare}
            className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 font-mono font-bold text-xs uppercase rounded-xl transition-all cursor-pointer shadow-md"
          >
            <Smartphone className="w-4 h-4 text-indigo-400" />
            <span>Share Image via Device Apps (WhatsApp, Instagram, Telegram)</span>
          </button>
        )}
      </div>

      {/* PRE-COMPOSED POST CAPTION BOX */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono font-bold uppercase text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            Pre-Generated Post Caption & Hashtags
          </span>
          <button
            type="button"
            onClick={() => handleCopyCaption(currentCaption.linkedin)}
            className="flex items-center gap-1 text-[10px] font-mono font-bold text-indigo-400 hover:text-slate-100 transition-colors cursor-pointer bg-slate-900 hover:bg-slate-800 border border-slate-800 px-2.5 py-1 rounded-lg"
          >
            {copiedCaption ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Caption</span>
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-slate-300 font-sans leading-relaxed whitespace-pre-line bg-slate-900/90 p-3 rounded-xl border border-slate-800 select-all">
          {currentCaption.linkedin}
        </p>

        <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 pt-1">
          <span>Official Verification URL: {verifyUrl}</span>
          <span className="text-emerald-400">Cryptographically Signed</span>
        </div>
      </div>
    </div>
  );
}
