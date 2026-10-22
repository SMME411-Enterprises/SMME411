// src/components/certificates/ShareCertificateModal.tsx
import React, { useState } from 'react';
import { 
  X, 
  Copy, 
  Check, 
  Share2, 
  ShieldCheck, 
  Award, 
  ExternalLink, 
  QrCode,
  Sparkles,
  MessageSquare,
  Mail,
  CheckCircle2,
  Building2,
  TrendingUp,
  Heart,
  Zap,
  Edit3,
  RefreshCw
} from 'lucide-react';

const FacebookIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const LinkedinIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
  </svg>
);

const TwitterIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

export interface CertificateShareData {
  id: string;
  businessName: string;
  trustLevel?: string;
  trustScore?: number;
  category?: string;
  issuedAt?: string;
  verificationHash?: string;
  verifyUrl?: string;
}

interface ShareCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  certificate: CertificateShareData;
}

export type PlatformType = 'whatsapp' | 'facebook' | 'linkedin' | 'twitter' | 'email' | 'direct';
export type TemplateStyle = 'formal' | 'milestone' | 'township' | 'quick';

export function ShareCertificateModal({
  isOpen,
  onClose,
  certificate
}: ShareCertificateModalProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformType>('whatsapp');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateStyle>('formal');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [customTextOverride, setCustomTextOverride] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  if (!isOpen) return null;

  const verifyUrl = certificate.verifyUrl || `https://smme411.biz/verify/${certificate.id}`;
  const businessName = certificate.businessName || 'Verified Enterprise';
  const trustLevel = (certificate.trustLevel || 'Verified Member').toUpperCase();
  // Used to substitute a confident-looking 885 for a genuinely 0/missing
  // score -- this text gets shared publicly (WhatsApp/Facebook/LinkedIn/
  // Twitter/email), so a fabricated number here is a real-world
  // misrepresentation risk, not just a cosmetic placeholder.
  const trustScore = certificate.trustScore ?? 0;
  const certId = certificate.id || 'CERT-2026-8801';

  // 1. Pre-configured Social Templates Matrix
  const templateMatrix: Record<TemplateStyle, Record<PlatformType, string>> = {
    formal: {
      whatsapp: `💼 *OFFICIAL COMPLIANCE ANNOUNCEMENT*\n\n*${businessName}* has been officially verified on the SMME411 Compliance Ledger & South African Business Directory.\n\n🛡️ *Trust Standing:* ${trustLevel} (${trustScore}/1000 PTS)\n📜 *Certificate ID:* ${certId}\n\nInspect our live, tamper-proof statutory credentials & passport:\n👉 ${verifyUrl}`,
      facebook: `Official Corporate Announcement: We are proud to share that ${businessName} has completed formal compliance verification on the SMME411 South African Business Directory! 🇿🇦\n\nOur statutory credentials, CIPC status, and verified Trust Rating (${trustScore}/1000 PTS) are live on the ledger.\n\nVerify our official certificate here:\n${verifyUrl}\n\n#BusinessCompliance #SouthAfrica #SMME411 #B2B #CorporateTrust`,
      linkedin: `We are pleased to announce that ${businessName} has achieved ${trustLevel} verification on the SMME411 Compliance Ledger.\n\nMaintaining verified compliance (${trustScore}/1000 PTS) reinforces our commitment to transparency, regulatory governance, and enterprise supplier readiness in South Africa.\n\nView our official public certificate:\n${verifyUrl}\n\n#Compliance #SMME #SouthAfrica #SupplierReadiness #SMME411 #B2B`,
      twitter: `🇿🇦 Official Compliance Update: ${businessName} is officially verified on @SMME411 with a Trust Rating of ${trustScore}/1000 PTS (${trustLevel} Level).\n\nInspect our live certificate on the ledger: ${verifyUrl}`,
      email: `Subject: Verified Compliance Credentials: ${businessName}\n\nDear Partner / Stakeholder,\n\nWe are pleased to share that ${businessName} has achieved official compliance verification on the SMME411 South African Business Directory.\n\nBusiness Name: ${businessName}\nTrust Standing: ${trustLevel} (${trustScore}/1000 PTS)\nCertificate Reference: ${certId}\nLive Verification URL: ${verifyUrl}\n\nPlease feel free to verify our credentials on the live ledger.`,
      direct: verifyUrl
    },
    milestone: {
      whatsapp: `🎉 *MILESTONE ACHIEVED!*\n\nWe scored *${trustScore}/1000 PTS* on the SMME411 Trust Index! 🚀\n\n*${businessName}* is officially certified at the *${trustLevel}* Level on South Africa's premier SMME ledger.\n\nCheck out our milestone certificate:\n👉 ${verifyUrl}`,
      facebook: `🎉 Huge milestone for ${businessName}! We've reached a Trust Score of ${trustScore}/1000 PTS on the SMME411 South African Business Registry! 🇿🇦\n\nThank you to our clients and partners for placing your trust in us. Check out our official verified badge:\n${verifyUrl}\n\n#SMME #GrowthMilestone #SouthAfricanBusiness #TrustScore #SMME411`,
      linkedin: `Excited to share that ${businessName} has reached a ${trustScore}/1000 Trust Score milestone on the SMME411 Compliance Ledger! 🏆\n\nThis achievement reflects our team's dedication to operational integrity and statutory compliance in South Africa.\n\nExplore our verified business profile:\n${verifyUrl}\n\n#Milestone #BusinessGrowth #SMME411 #SouthAfrica #TrustInBusiness`,
      twitter: `🎉 Hit ${trustScore}/1000 PTS on @SMME411! ${businessName} is officially certified at the ${trustLevel} Level. Check out our live credential: ${verifyUrl}`,
      email: `Subject: Milestone Achievement: ${businessName} Reaches ${trustScore} Trust Rating\n\nHello,\n\nWe are excited to share that ${businessName} has achieved a Trust Rating of ${trustScore}/1000 PTS on the SMME411 Ledger!\n\nView our verified certificate and business passport here: ${verifyUrl}\n\nThank you for your continued support!`,
      direct: verifyUrl
    },
    township: {
      whatsapp: `🇿🇦 *PROUD LOCAL ENTERPRISE*\n\n*${businessName}* is 100% verified & active on the SMME411 Township & Local Business Registry!\n\n⭐ *Trust Rating:* ${trustScore}/1000 PTS (${trustLevel})\n\nSupporting local business built on trust & verified quality:\n👉 ${verifyUrl}`,
      facebook: `Proudly representing township & local enterprise excellence! 🇿🇦 ${businessName} is officially verified on the SMME411 Business Ledger with a Trust Rating of ${trustScore}/1000 PTS.\n\nSupport verified local businesses:\n${verifyUrl}\n\n#TownshipEconomy #LocalBusiness #ProudlySA #SMME411 #Gauteng #WesternCape #KZN`,
      linkedin: `Building local economic impact with full transparency! ${businessName} is verified on the SMME411 South African Business Directory with a ${trustScore}/1000 Trust Rating.\n\nVerify our local enterprise credentials:\n${verifyUrl}\n\n#LocalEconomy #InclusiveGrowth #SMME411 #SouthAfrica`,
      twitter: `🇿🇦 Proud local enterprise! ${businessName} is 100% verified on @SMME411 with ${trustScore}/1000 PTS. Support verified local business: ${verifyUrl}`,
      email: `Subject: Verified Local Enterprise Certificate: ${businessName}\n\nHello,\n\n${businessName} is proud to share our verified status on the SMME411 Township & Local Business Registry.\n\nTrust Score: ${trustScore}/1000 PTS\nVerification Link: ${verifyUrl}\n\nThank you for supporting local enterprise!`,
      direct: verifyUrl
    },
    quick: {
      whatsapp: `🛡️ *Verified Credential:* ${businessName} (${trustScore}/1000 PTS)\nCertificate ID: ${certId}\nVerify Live: ${verifyUrl}`,
      facebook: `Check out ${businessName}'s official compliance certificate on SMME411 (${trustScore}/1000 PTS): ${verifyUrl}`,
      linkedin: `Official SMME411 Certificate for ${businessName} (${trustScore}/1000 PTS): ${verifyUrl}`,
      twitter: `Verified on @SMME411: ${businessName} (${trustScore} PTS). Live link: ${verifyUrl}`,
      email: `Subject: ${businessName} - SMME411 Certificate\n\nVerified Link: ${verifyUrl}`,
      direct: verifyUrl
    }
  };

  // Get active message text
  const baseMessage = templateMatrix[selectedTemplate][selectedPlatform];
  const activeMessage = customTextOverride !== null ? customTextOverride : baseMessage;

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleResetCustomText = () => {
    setCustomTextOverride(null);
    setIsEditing(false);
  };

  // Build platform share URL
  const getShareUrl = (): string => {
    const encodedText = encodeURIComponent(activeMessage);
    const encodedUrl = encodeURIComponent(verifyUrl);

    switch (selectedPlatform) {
      case 'whatsapp':
        return `https://wa.me/?text=${encodedText}`;
      case 'facebook':
        return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`;
      case 'linkedin':
        return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
      case 'twitter':
        return `https://twitter.com/intent/tweet?text=${encodedText}`;
      case 'email':
        return `mailto:?subject=${encodeURIComponent(`Verified Compliance Certificate: ${businessName}`)}&body=${encodedText}`;
      default:
        return verifyUrl;
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div 
        className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col gap-5 max-h-[92vh] overflow-y-auto font-sans text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Top Glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/15 border border-amber-500/30 text-amber-400 rounded-2xl">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                Share Certificate to Social
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Select social platform & message template to broadcast your verified standing
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* CERTIFICATE SNIPPET PREVIEW CARD */}
        <div className="border-2 border-amber-500/30 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/60 rounded-2xl p-4 space-y-3 relative overflow-hidden shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 bg-amber-500/20 text-amber-300 text-[10px] font-mono font-black px-2.5 py-0.5 rounded-full border border-amber-500/30 uppercase tracking-wide">
                🏆 OFFICIAL SMME411 LEDGER CERTIFICATE
              </span>
              <h4 className="text-xl font-black text-white mt-1 uppercase tracking-tight">
                {businessName}
              </h4>
              <p className="text-xs text-slate-400 font-mono">
                Ref: {certId} • {certificate.category || 'Verified Business Entity'}
              </p>
            </div>

            <div className="p-2.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 rounded-2xl text-left sm:text-right shrink-0">
              <span className="block text-[9px] font-mono font-bold uppercase text-slate-400">TRUST SCORE</span>
              <span className="text-sm font-black font-mono">{trustScore} / 1000 PTS</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs font-mono text-slate-400">
            <span className="flex items-center gap-1 text-emerald-400 font-bold">
              <ShieldCheck className="w-4 h-4" /> {trustLevel} STANDING
            </span>
            <span className="text-amber-400 truncate max-w-[220px]">
              {verifyUrl}
            </span>
          </div>
        </div>

        {/* 1. SELECT PLATFORM STRIP */}
        <div className="space-y-2">
          <label className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider block">
            1. Select Social Network
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[
              { id: 'whatsapp', name: 'WhatsApp', color: 'bg-[#25D366]/20 text-[#25D366] border-[#25D366]/40', icon: MessageSquare },
              { id: 'facebook', name: 'Facebook', color: 'bg-blue-600/20 text-blue-400 border-blue-500/40', icon: FacebookIcon },
              { id: 'linkedin', name: 'LinkedIn', color: 'bg-blue-500/20 text-blue-300 border-blue-400/40', icon: LinkedinIcon },
              { id: 'twitter', name: 'X / Twitter', color: 'bg-sky-500/20 text-sky-300 border-sky-400/40', icon: TwitterIcon },
              { id: 'email', name: 'Email', color: 'bg-purple-500/20 text-purple-300 border-purple-400/40', icon: Mail },
              { id: 'direct', name: 'Direct Link', color: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40', icon: ExternalLink }
            ].map((plat) => {
              const Icon = plat.icon;
              const isSelected = selectedPlatform === plat.id;
              return (
                <button
                  key={plat.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlatform(plat.id as PlatformType);
                    setCustomTextOverride(null);
                  }}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? `${plat.color} ring-2 ring-amber-400 shadow-md scale-105 font-bold`
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[11px] font-mono leading-none">{plat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. SELECT TEMPLATE TONE */}
        <div className="space-y-2">
          <label className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider block">
            2. Choose Message Template Style
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'formal', label: 'Formal Corporate', icon: Building2, desc: 'B2B & Enterprise suppliers' },
              { id: 'milestone', label: 'Milestone Pride', icon: TrendingUp, desc: 'Trust rating celebrations' },
              { id: 'township', label: 'Township SMME', icon: Heart, desc: 'Local community trust' },
              { id: 'quick', label: 'Quick Badge', icon: Zap, desc: 'Short link & summary' }
            ].map((tmpl) => {
              const Icon = tmpl.icon;
              const isSelected = selectedTemplate === tmpl.id;
              return (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => {
                    setSelectedTemplate(tmpl.id as TemplateStyle);
                    setCustomTextOverride(null);
                  }}
                  className={`p-2.5 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-950/60 border-amber-500 text-amber-200 ring-1 ring-amber-500'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <Icon className="w-3.5 h-3.5 text-amber-400" />
                    <span>{tmpl.label}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono leading-tight">{tmpl.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. DYNAMIC MESSAGE PREVIEW & EDITOR */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Message Preview ({selectedPlatform.toUpperCase()})
            </label>
            <div className="flex items-center gap-2">
              {customTextOverride !== null && (
                <button
                  type="button"
                  onClick={handleResetCustomText}
                  className="text-[10px] font-mono text-slate-400 hover:text-amber-400 flex items-center gap-1 transition"
                >
                  <RefreshCw className="w-3 h-3" /> Reset Template
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEditing(!isEditing)}
                className="text-[10px] font-mono text-amber-400 hover:text-amber-300 flex items-center gap-1 transition"
              >
                <Edit3 className="w-3 h-3" /> {isEditing ? 'Done Editing' : 'Edit Text'}
              </button>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 relative">
            {isEditing ? (
              <textarea
                value={activeMessage}
                onChange={(e) => setCustomTextOverride(e.target.value)}
                rows={5}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
              />
            ) : (
              <pre className="text-xs font-mono text-slate-300 whitespace-pre-wrap break-words font-sans leading-relaxed max-h-40 overflow-y-auto pr-2">
                {activeMessage}
              </pre>
            )}
          </div>
        </div>

        {/* ACTION BUTTONS */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-800">
          <div className="text-xs font-mono text-slate-400">
            {selectedPlatform === 'facebook' && 'Click Open Facebook to share link & prefilled text.'}
            {selectedPlatform === 'whatsapp' && 'Opens WhatsApp web or mobile app directly.'}
            {selectedPlatform === 'linkedin' && 'Shares official post on LinkedIn feed.'}
            {selectedPlatform === 'twitter' && 'Pre-fills tweet box with hashtag & link.'}
            {selectedPlatform === 'email' && 'Launches email client with pre-formatted body.'}
            {selectedPlatform === 'direct' && 'Copy direct verification link.'}
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => handleCopy('active_text', activeMessage)}
              className="flex-1 sm:flex-initial px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold rounded-xl border border-slate-700 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {copiedKey === 'active_text' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copiedKey === 'active_text' ? 'Copied!' : 'Copy Text'}</span>
            </button>

            {selectedPlatform !== 'direct' && (
              <a
                href={getShareUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-initial px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-mono font-black rounded-xl flex items-center justify-center gap-2 transition shadow-lg cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open {selectedPlatform.toUpperCase()}</span>
              </a>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

export default ShareCertificateModal;
