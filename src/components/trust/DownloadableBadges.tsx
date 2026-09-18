import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { 
  Download, 
  Copy, 
  Check, 
  Award, 
  ShieldCheck, 
  Sparkles, 
  ExternalLink,
  Laptop,
  Mail,
  Share2
} from 'lucide-react';

interface BadgeConfig {
  id: string;
  name: string;
  level: string;
  color: string;
  bgColor: string;
  accentColor: string;
  textColor: string;
  description: string;
  pointsRequired: string;
  svgFunc: (variant: 'classic' | 'modern' | 'minimalist') => string;
}

export function DownloadableBadges() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [badgeVariant, setBadgeVariant] = useState<'classic' | 'modern' | 'minimalist'>('classic');

  // Define dynamic SVG generators
  const getVerifiedSVG = (variant: 'classic' | 'modern' | 'minimalist') => {
    if (variant === 'minimalist') {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" width="100%" height="100%">
        <rect width="400" height="120" rx="16" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
        <circle cx="60" cy="60" r="32" fill="#10b981" fill-opacity="0.1"/>
        <path d="M48 60L56 68L72 52" stroke="#10b981" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <text x="110" y="55" font-family="'Inter', sans-serif" font-size="20" font-weight="800" fill="#0f172a">SMME411 VERIFIED</text>
        <text x="110" y="80" font-family="'Inter', sans-serif" font-size="13" font-weight="500" fill="#64748b">ID &amp; Business Registration Checked</text>
        <circle cx="360" cy="60" r="10" fill="#e2e8f0"/>
        <path d="M357 60l2 2 4-4" stroke="#64748b" stroke-width="2" stroke-linecap="round" fill="none"/>
      </svg>`;
    }

    if (variant === 'modern') {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="100%" height="100%">
        <defs>
          <linearGradient id="grad-verified-modern" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#059669" />
            <stop offset="100%" stop-color="#10b981" />
          </linearGradient>
        </defs>
        <rect width="300" height="300" rx="32" fill="#0f172a"/>
        <circle cx="150" cy="130" r="70" fill="url(#grad-verified-modern)"/>
        <!-- Shield and Checkmark -->
        <path d="M150 90 L185 105 V140 C185 165 150 185 150 185 C150 185 115 165 115 140 V105 Z" fill="#ffffff" />
        <path d="M138 138 L147 147 L165 125" stroke="#10b981" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        
        <text x="150" y="235" font-family="'Inter', sans-serif" font-size="18" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="2">SMME411 VERIFIED</text>
        <text x="150" y="260" font-family="'Inter', sans-serif" font-size="11" font-weight="600" fill="#a7f3d0" text-anchor="middle" letter-spacing="1">SOUTH AFRICA • SECURE COMPLIANCE</text>
      </svg>`;
    }

    // Classic Badge
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="100%" height="100%">
      <defs>
        <linearGradient id="gold-grad-1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#10b981" />
          <stop offset="100%" stop-color="#047857" />
        </linearGradient>
      </defs>
      <circle cx="150" cy="150" r="140" fill="#ffffff" stroke="url(#gold-grad-1)" stroke-width="8" />
      <circle cx="150" cy="150" r="125" fill="url(#gold-grad-1)" />
      
      <!-- Laurel Wreath Leaves Left -->
      <path d="M90 190 Q75 150 95 100" fill="none" stroke="#ffffff" stroke-width="3" stroke-dasharray="1 8" stroke-linecap="round"/>
      <!-- Laurel Wreath Leaves Right -->
      <path d="M210 190 Q225 150 205 100" fill="none" stroke="#ffffff" stroke-width="3" stroke-dasharray="1 8" stroke-linecap="round"/>
      
      <!-- Shield Check in Center -->
      <path d="M150 85 L180 98 V130 C180 152 150 170 150 170 C150 170 120 152 120 130 V98 Z" fill="#ffffff" />
      <path d="M138 128 L147 137 L163 115" stroke="#047857" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      
      <path id="curve-verified" d="M 60,150 A 90,90 0 0,1 240,150" fill="none" />
      <text fill="#ffffff" font-family="'Inter', sans-serif" font-size="12" font-weight="900" letter-spacing="3.5">
        <textPath href="#curve-verified" startOffset="50%" text-anchor="middle">SMME411 SECURE</textPath>
      </text>

      <text x="150" y="215" font-family="'Inter', sans-serif" font-size="18" font-weight="800" fill="#ffffff" text-anchor="middle">VERIFIED</text>
      <text x="150" y="235" font-family="'Inter', sans-serif" font-size="9" font-weight="700" fill="#a7f3d0" text-anchor="middle" letter-spacing="1.5">REGISTRATION COMPLIANT</text>
      <circle cx="150" cy="255" r="4" fill="#ffffff" />
    </svg>`;
  };

  const getTrustedSVG = (variant: 'classic' | 'modern' | 'minimalist') => {
    if (variant === 'minimalist') {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" width="100%" height="100%">
        <rect width="400" height="120" rx="16" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
        <circle cx="60" cy="60" r="32" fill="#2563eb" fill-opacity="0.1"/>
        <path d="M45 55 L60 40 L75 55 M60 40 V80" stroke="#2563eb" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <text x="110" y="55" font-family="'Inter', sans-serif" font-size="20" font-weight="800" fill="#0f172a">SMME411 TRUSTED</text>
        <text x="110" y="80" font-family="'Inter', sans-serif" font-size="13" font-weight="500" fill="#64748b">Verified Banking &amp; Financial Integrity</text>
        <circle cx="360" cy="60" r="10" fill="#dbeafe"/>
        <path d="M357 60l2 2 4-4" stroke="#2563eb" stroke-width="2" stroke-linecap="round" fill="none"/>
      </svg>`;
    }

    if (variant === 'modern') {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="100%" height="100%">
        <defs>
          <linearGradient id="grad-trusted-modern" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#1d4ed8" />
            <stop offset="100%" stop-color="#3b82f6" />
          </linearGradient>
        </defs>
        <rect width="300" height="300" rx="32" fill="#0f172a"/>
        <circle cx="150" cy="130" r="70" fill="url(#grad-trusted-modern)"/>
        <!-- Star and Ring -->
        <path d="M150 95 L155 115 L175 115 L160 128 L165 148 L150 135 L135 148 L140 128 L125 115 L145 115 Z" fill="#ffffff" />
        <circle cx="150" cy="130" r="48" stroke="#ffffff" stroke-width="3" stroke-dasharray="6 6" fill="none"/>
        
        <text x="150" y="235" font-family="'Inter', sans-serif" font-size="18" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="2">SMME411 TRUSTED</text>
        <text x="150" y="260" font-family="'Inter', sans-serif" font-size="11" font-weight="600" fill="#bfdbfe" text-anchor="middle" letter-spacing="1">SOUTH AFRICA • BANK VERIFIED</text>
      </svg>`;
    }

    // Classic Badge
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="100%" height="100%">
      <defs>
        <linearGradient id="trusted-grad-1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#2563eb" />
          <stop offset="100%" stop-color="#1d4ed8" />
        </linearGradient>
      </defs>
      <circle cx="150" cy="150" r="140" fill="#ffffff" stroke="url(#trusted-grad-1)" stroke-width="8" />
      <circle cx="150" cy="150" r="125" fill="url(#trusted-grad-1)" />
      
      <!-- Star pattern background -->
      <path d="M150 70 L158 98 L188 98 L164 116 L173 144 L150 126 L127 144 L136 116 L112 98 L142 98 Z" fill="#ffffff" />
      
      <circle cx="150" cy="120" r="5" fill="#1d4ed8" />

      <path id="curve-trusted" d="M 60,150 A 90,90 0 0,1 240,150" fill="none" />
      <text fill="#ffffff" font-family="'Inter', sans-serif" font-size="12" font-weight="900" letter-spacing="3.5">
        <textPath href="#curve-trusted" startOffset="50%" text-anchor="middle">SMME411 CERTIFIED</textPath>
      </text>

      <text x="150" y="215" font-family="'Inter', sans-serif" font-size="18" font-weight="800" fill="#ffffff" text-anchor="middle">TRUSTED</text>
      <text x="150" y="235" font-family="'Inter', sans-serif" font-size="9" font-weight="700" fill="#bfdbfe" text-anchor="middle" letter-spacing="1.5">FINANCIAL HEALTH CONFIRMED</text>
      <circle cx="150" cy="255" r="4" fill="#ffffff" />
    </svg>`;
  };

  const getEliteSVG = (variant: 'classic' | 'modern' | 'minimalist') => {
    if (variant === 'minimalist') {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" width="100%" height="100%">
        <rect width="400" height="120" rx="16" fill="#0f172a" stroke="#d97706" stroke-width="2"/>
        <circle cx="60" cy="60" r="32" fill="#d97706" fill-opacity="0.1"/>
        <path d="M45 70 L50 45 L60 55 L70 45 L75 70 Z" fill="#d97706" />
        <text x="110" y="55" font-family="'Inter', sans-serif" font-size="20" font-weight="800" fill="#ffffff">SMME411 ELITE</text>
        <text x="110" y="80" font-family="'Inter', sans-serif" font-size="13" font-weight="500" fill="#94a3b8">Funding Ready Premium Enterprise</text>
        <circle cx="360" cy="60" r="10" fill="#fef3c7"/>
        <path d="M357 60l2 2 4-4" stroke="#d97706" stroke-width="2" stroke-linecap="round" fill="none"/>
      </svg>`;
    }

    if (variant === 'modern') {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="100%" height="100%">
        <defs>
          <linearGradient id="grad-elite-modern" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#b45309" />
            <stop offset="50%" stop-color="#fbbf24" />
            <stop offset="100%" stop-color="#d97706" />
          </linearGradient>
        </defs>
        <rect width="300" height="300" rx="32" fill="#020617" stroke="url(#grad-elite-modern)" stroke-width="4"/>
        <circle cx="150" cy="130" r="70" fill="url(#grad-elite-modern)"/>
        <!-- Crown Shield -->
        <path d="M150 85 L180 95 V125 C180 150 150 165 150 165 C150 165 120 150 120 125 V95 Z" fill="#020617" />
        <path d="M132 125 L138 110 L150 120 L162 110 L168 125 Z" fill="url(#grad-elite-modern)" />
        
        <text x="150" y="235" font-family="'Inter', sans-serif" font-size="18" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="2">SMME411 ELITE</text>
        <text x="150" y="260" font-family="'Inter', sans-serif" font-size="11" font-weight="600" fill="#fde68a" text-anchor="middle" letter-spacing="1.5">SOUTH AFRICA • PLATINUM COMPLIANCE</text>
      </svg>`;
    }

    // Classic Badge
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="100%" height="100%">
      <defs>
        <linearGradient id="elite-grad-1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#d97706" />
          <stop offset="50%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#b45309" />
        </linearGradient>
      </defs>
      <circle cx="150" cy="150" r="140" fill="#020617" stroke="url(#elite-grad-1)" stroke-width="8" />
      <circle cx="150" cy="150" r="125" fill="url(#elite-grad-1)" />
      
      <!-- Shiny sparkles/ribbon representation -->
      <path d="M110 120 L150 80 L190 120 L150 160 Z" fill="#ffffff" fill-opacity="0.2"/>
      <path d="M150 70 L155 90 L175 90 L160 102 L165 122 L150 110 L135 122 L140 102 L125 90 L145 90 Z" fill="#ffffff" />
      
      <path id="curve-elite" d="M 60,150 A 90,90 0 0,1 240,150" fill="none" />
      <text fill="#ffffff" font-family="'Inter', sans-serif" font-size="12" font-weight="900" letter-spacing="3.5">
        <textPath href="#curve-elite" startOffset="50%" text-anchor="middle">SMME411 ELITE</textPath>
      </text>

      <text x="150" y="215" font-family="'Inter', sans-serif" font-size="18" font-weight="800" fill="#ffffff" text-anchor="middle">PREMIUM ENTERPRISE</text>
      <text x="150" y="235" font-family="'Inter', sans-serif" font-size="9" font-weight="700" fill="#fde68a" text-anchor="middle" letter-spacing="1.5">INVESTOR &amp; FUNDING READY</text>
      <circle cx="150" cy="255" r="4" fill="#ffffff" />
    </svg>`;
  };

  const badges: BadgeConfig[] = [
    {
      id: 'badge-verified',
      name: 'SMME411 Verified',
      level: 'Verified',
      color: 'from-emerald-50 to-teal-50 border-emerald-200 text-emerald-800',
      bgColor: 'bg-emerald-500',
      accentColor: '#10b981',
      textColor: 'text-emerald-700',
      description: 'Ideal for early stage compliant spazas and local builders. Demonstrates verified ID, location coordinates, and standard CIPC validation.',
      pointsRequired: '100 - 400 pts',
      svgFunc: getVerifiedSVG
    },
    {
      id: 'badge-trusted',
      name: 'SMME411 Trusted',
      level: 'Trusted',
      color: 'from-blue-50 to-indigo-50 border-blue-200 text-blue-800',
      bgColor: 'bg-blue-600',
      accentColor: '#2563eb',
      textColor: 'text-blue-700',
      description: 'Awarded to companies with continuous validated bank statements, verified SARS tax clearance, and sound operational records.',
      pointsRequired: '500 - 700 pts',
      svgFunc: getTrustedSVG
    },
    {
      id: 'badge-elite',
      name: 'SMME411 Elite Enterprise',
      level: 'Elite',
      color: 'from-amber-50 to-yellow-50 border-amber-300 text-amber-900',
      bgColor: 'bg-amber-500',
      accentColor: '#d97706',
      textColor: 'text-amber-800',
      description: 'Our top operational standard. Designed for high-performing enterprises that are fully audited, funding-ready, and verified for direct corporate procurement.',
      pointsRequired: '800+ pts',
      svgFunc: getEliteSVG
    }
  ];

  const handleDownload = (badge: BadgeConfig) => {
    const svgContent = badge.svgFunc(badgeVariant);
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smme411-${badge.level.toLowerCase()}-badge.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyCode = (badge: BadgeConfig) => {
    const svgContent = badge.svgFunc(badgeVariant);
    navigator.clipboard.writeText(svgContent);
    setCopiedId(badge.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="space-y-6" id="trust-badges-hub">
      {/* Overview Banner */}
      <Card className="p-6 bg-slate-900 border-slate-800 text-white">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase">
                Marketing Assets
              </span>
              <Sparkles className="w-4 h-4 text-amber-400" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              SMME Digital Trust Badges
            </h2>
            <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
              Enhance consumer trust and elevate your credibility. Embed these high-fidelity, light-weight badges on your website, email signature, invoice templates, or share them across your social channels.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 bg-slate-800/50 p-1.5 rounded-xl border border-slate-700/50">
            {(['classic', 'modern', 'minimalist'] as const).map((variant) => (
              <button
                key={variant}
                id={`variant-btn-${variant}`}
                onClick={() => setBadgeVariant(variant)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all capitalize ${
                  badgeVariant === variant
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {variant}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Badges Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {badges.map((badge) => {
          const svgMarkup = badge.svgFunc(badgeVariant);
          return (
            <Card 
              key={badge.id} 
              id={`card-${badge.id}`}
              className="flex flex-col h-full bg-slate-900 border border-slate-800 shadow-sm hover:border-slate-700 hover:shadow-md transition-all duration-350"
            >
              {/* Live Render Area */}
              <div className="p-8 bg-slate-950 flex items-center justify-center border-b border-slate-850 relative min-h-[220px]">
                <div 
                  className="w-44 h-44 drop-shadow-sm transition-transform duration-300 hover:scale-105"
                  dangerouslySetInnerHTML={{ __html: svgMarkup }} 
                />
                <span className="absolute top-3 right-3 text-[10px] font-mono font-semibold bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full uppercase">
                  Preview
                </span>
              </div>

              {/* Information Section */}
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white text-lg leading-tight">{badge.name}</h3>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 bg-slate-950 border border-slate-850 rounded text-slate-400">
                      {badge.pointsRequired}
                    </span>
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed min-h-[60px]">
                    {badge.description}
                  </p>
                </div>

                {/* Actions */}
                <div className="pt-2 space-y-2">
                  <Button 
                    id={`download-btn-${badge.id}`}
                    onClick={() => handleDownload(badge)}
                    className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white hover:bg-indigo-500 transition-all font-semibold"
                  >
                    <Download className="w-4 h-4" />
                    Download SVG Asset
                  </Button>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      id={`copy-code-btn-${badge.id}`}
                      variant="outline"
                      onClick={() => handleCopyCode(badge)}
                      className="flex items-center justify-center gap-1.5 text-xs text-slate-300 border-slate-800 hover:bg-slate-800 font-semibold"
                    >
                      {copiedId === badge.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                          <span>Copy SVG Code</span>
                        </>
                      )}
                    </Button>

                    <Button
                      id={`guide-btn-${badge.id}`}
                      variant="outline"
                      onClick={() => {
                        alert(`Usage Guidelines:\n1. Place the SVG directly in your website HTML code.\n2. Keep a minimum 10px breathing room buffer surrounding the badge.\n3. Do not skew or distort the aspect ratio (maintain 1:1 circular alignment).\n4. Link the badge image directly to your unique SMME411 compliance profile page.`);
                      }}
                      className="flex items-center justify-center gap-1.5 text-xs text-slate-400 border-slate-800 hover:bg-slate-800 font-medium"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                      Usage Rules
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Integration & Insertion Walkthrough */}
      <Card className="p-6 bg-slate-900 border border-slate-800 shadow-sm rounded-2xl">
        <h3 className="font-bold text-white text-base mb-5 flex items-center gap-2">
          <Award className="w-5 h-5 text-indigo-400" />
          How to Embed on Your Marketing Materials
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 font-bold font-mono shadow-sm">
              1
            </div>
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-200 text-sm flex items-center gap-1.5">
                <Laptop className="w-4 h-4 text-indigo-400" />
                Your Website
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                Copy the raw SVG code and paste it directly into your website footer, checkout landing pages, or contact forms to build immediate customer conversion trust.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 font-bold font-mono shadow-sm">
              2
            </div>
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-200 text-sm flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-indigo-400" />
                Email Signatures
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                Add the downloaded SVG file into your Outlook, Gmail, or corporate correspondence signatures to demonstrate compliant backing to corporate procurement officers.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 font-bold font-mono shadow-sm">
              3
            </div>
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-200 text-sm flex items-center gap-1.5">
                <Share2 className="w-4 h-4 text-indigo-400" />
                Social Profiles
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                Embed the Trust Badge onto your Facebook, WhatsApp Business catalog graphics, or Instagram banners to elevate professional stature with local stakeholders.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
