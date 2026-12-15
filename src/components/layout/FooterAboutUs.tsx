import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail, Phone, MapPin, ArrowRight, ShieldCheck,
  Building2, Award, Sparkles, ChevronRight,
  ExternalLink, Heart, Zap
} from 'lucide-react';
import { LogoSMME411 } from './LogoSMME411';
import { triggerGlobalToast } from '../notifications/GlobalToast';
import { api, parseApiErrorMessage } from '../../lib/api/APIClient';

// ─── Types ────────────────────────────────────────────────────────────────────

interface FooterLink {
  label: string;
  tab?: string;
  href?: string;
  badge?: string;
  external?: boolean;
}

interface FooterColumn {
  heading: string;
  links: FooterLink[];
}

interface FooterAboutUsProps {
  onNavigate?: (tab: string) => void;
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const FOOTER_COLUMNS: FooterColumn[] = [
  {
    heading: 'Platform',
    links: [
      { label: 'Dashboard', href: '/' },
      { label: 'WhatsApp OS', href: '/whatsapp', badge: 'Live' },
      { label: 'WhatChimp Enterprise Hub', href: '/whatchimp', badge: 'Meta API' },
      { label: 'Training Academy', href: '/academy' },
      { label: 'Core Commerce POS', href: '/commerce' },
      { label: 'Township Wallet', href: '/wallet' },
    ],
  },
  {
    heading: 'Grow & Comply',
    links: [
      { label: 'Funding Hub', href: '/funder' },
      { label: 'Growth Journey', href: '/growth' },
      { label: 'Business Passport', href: '/passport' },
      { label: 'Verify Business', href: '/verify' },
      { label: 'Financial Benchmarking', href: '/benchmark' },
      { label: 'Trust & Growth Analytics', href: '/trust-growth', badge: 'D3' },
    ],
  },
  {
    heading: 'Network & Portals',
    links: [
      { label: 'Directory Search', href: '/directory' },
      { label: 'Partners & Agencies', href: '/agency' },
      { label: 'Become a Partner', href: '/partners/apply' },
      { label: 'Field Agent OS', href: '/agent' },
      { label: 'Municipality OS', href: '/municipality' },
      { label: 'Community Hub', href: '/community' },
    ],
  },
  {
    heading: 'Company & Support',
    links: [
      { label: 'About SMME411', href: '/about' },
      { label: 'Developer & Architecture Docs', href: '/docs' },
      { label: 'Ecosystem Blog', href: '/blog', badge: 'AEO / GEO' },
      { label: 'Business Support', href: '/support' },
      { label: 'Knowledge Base', href: '/knowledge' },
    ],
  },
  {
    heading: 'Legal & Trust',
    links: [
      { label: 'Privacy Policy', href: '/legal/privacy' },
      { label: 'Terms of Service', href: '/legal/terms' },
      { label: 'Refund Policy', href: '/legal/refund' },
      { label: 'POPIA Compliance', href: '/legal/popia' },
      { label: 'Verification Hub', href: '/verification' },
    ],
  },
];

const SOCIAL_LINKS = [
  {
    label: 'Facebook',
    href: 'https://facebook.com/smme411',
    hoverClass: 'hover:bg-gradient-to-br hover:from-blue-600 hover:to-blue-800 hover:border-blue-500/30',
    icon: (
      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z" />
      </svg>
    ),
  },
  {
    label: 'X / Twitter',
    href: 'https://twitter.com/smme411',
    hoverClass: 'hover:bg-slate-950 hover:border-slate-600',
    icon: (
      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com/company/smme411',
    hoverClass: 'hover:bg-gradient-to-br hover:from-[#0077B5] hover:to-[#005987] hover:border-[#0077B5]/30',
    icon: (
      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.779-1.75-1.75s.784-1.75 1.75-1.75 1.75.779 1.75 1.75-.784 1.75-1.75 1.75zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
      </svg>
    ),
  },
  {
    label: 'Instagram',
    href: 'https://instagram.com/smme411',
    hoverClass: 'hover:bg-gradient-to-tr hover:from-[#f9ce34] hover:via-[#ee2a7b] hover:to-[#6228d7] hover:border-[#ee2a7b]/30',
    icon: (
      <svg className="w-4 h-4 fill-none stroke-current stroke-2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    ),
  },
  {
    label: 'YouTube',
    href: 'https://youtube.com/@smme411',
    hoverClass: 'hover:bg-gradient-to-br hover:from-red-500 hover:to-red-700 hover:border-red-500/30',
    icon: (
      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.108C19.522 3.5 12 3.5 12 3.5s-7.522 0-9.388.555A3.002 3.002 0 0 0 .502 6.163C0 8.07 0 12 0 12s0 3.93.502 5.837a3.003 3.003 0 0 0 2.11 2.108C4.478 20.5 12 20.5 12 20.5s7.522 0 9.388-.555a3.002 3.002 0 0 0 2.11-2.108C24 15.93 24 12 24 12s0-3.93-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
];

const TRUST_BADGES = [
  { icon: <ShieldCheck className="w-3.5 h-3.5" />, label: 'POPIA Compliant' },
  { icon: <Award className="w-3.5 h-3.5" />, label: 'B-BBEE Verified' },
  { icon: <Building2 className="w-3.5 h-3.5" />, label: 'CIPC Registered' },
  { icon: <Sparkles className="w-3.5 h-3.5" />, label: 'Secure Bank-Verified' },
];

interface PublicImpactStats {
  total_businesses: number;
  total_funding_unlocked: number;
  businesses_funded: number;
  jobs_created: number;
}

const IMPACT_STAT_META = [
  { key: 'total_businesses' as const, label: 'Businesses Supported', color: 'text-blue-400', format: (n: number) => n.toLocaleString() },
  { key: 'total_funding_unlocked' as const, label: 'Funding Unlocked', color: 'text-amber-400', format: (n: number) => `R ${n.toLocaleString()}` },
  { key: 'jobs_created' as const, label: 'Jobs Created', color: 'text-emerald-400', format: (n: number) => n.toLocaleString() },
  { key: 'businesses_funded' as const, label: 'Businesses Funded', color: 'text-indigo-400', format: (n: number) => n.toLocaleString() },
];

// ─── Newsletter ───────────────────────────────────────────────────────────────

function useImpactStats() {
  const [stats, setStats] = useState<PublicImpactStats | null>(null);
  useEffect(() => {
    fetch('/api/public/stats')
      .then(res => res.json())
      .then(data => {
        if (data?.success) setStats(data);
      })
      .catch(() => {});
  }, []);
  return stats;
}

function NewsletterForm({ onNavigate, triggerNotification }: { onNavigate?: (tab: string) => void; triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void }) {
  // App.tsx renders <Footer /> with no props, so this is never actually
  // supplied in the live app -- triggerGlobalToast (already wired to the
  // real GlobalToastContainer App.tsx mounts) is the fallback so these
  // notifications fire for real instead of silently no-op'ing.
  const notify = triggerNotification || triggerGlobalToast;
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  // POST /api/public/newsletter-subscribe (backend/routes/public.js) --
  // this used to show "Subscribed!" unconditionally with no backend call
  // at all, for any input including an invalid address. Now only reports
  // success once a real row is written to newsletter_subscribers.
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !email.includes('@')) { setStatus('error'); setErrorMsg('Please enter a valid email address.'); return; }

    setStatus('submitting');
    try {
      // api.post (not a raw fetch) is what actually knows how to attach the
      // CSRF token this mutating endpoint requires.
      await api.post<{ success: boolean }>('/public/newsletter-subscribe', { email });

      setStatus('sent');
      setEmail('');
      notify('Subscription Success', "You're subscribed for funding & compliance alerts!", 'success');
      setTimeout(() => setStatus('idle'), 4000);
    } catch (err) {
      setStatus('error');
      setErrorMsg(parseApiErrorMessage(err, 'Could not save your subscription. Please try again.'));
    }
  }

  return (
    <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4 text-left">
      <div>
        <h3 className="text-sm font-bold text-slate-100 font-display mb-1">
          Stay ahead of your business
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Get funding alerts, compliance reminders, and township business intelligence — straight to your inbox.
        </p>
      </div>

      {status === 'sent' ? (
        <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold animate-fade-in">
          <ShieldCheck className="w-4 h-4" />
          Subscribed! You're on the list.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2" noValidate>
          <label htmlFor="footer-email" className="sr-only">Email address</label>
          <input
            id="footer-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.co.za"
            autoComplete="email"
            disabled={status === 'submitting'}
            className={`flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-slate-800 border text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all disabled:opacity-60 ${
              status === 'error' ? 'border-red-500/50' : 'border-slate-700 focus:border-slate-600'
            }`}
          />
          <button
            type="submit"
            disabled={status === 'submitting'}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 text-white text-xs font-bold transition-all active:scale-95 shrink-0 cursor-pointer border-none disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {status === 'submitting' ? 'Subscribing…' : 'Subscribe'} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>
      )}
      {status === 'error' && (
        <p className="text-[11px] text-red-400">{errorMsg || 'Please enter a valid email address.'}</p>
      )}

      <p className="text-[10px] text-slate-600">
        No spam. Unsubscribe anytime. By subscribing you agree to our{' '}
        <a
          href="/legal/privacy"
          onClick={(e) => {
            e.preventDefault();
            window.location.href = '/legal/privacy';
          }}
          className="underline hover:text-slate-400 transition-colors cursor-pointer bg-transparent border-none p-0 text-[10px]"
        >
          Privacy Policy
        </a>.
      </p>
    </div>
  );
}

// ─── Main Footer ──────────────────────────────────────────────────────────────

/**
 * SMME411 — Site Footer (FooterAboutUs)
 */
export function FooterAboutUs({ onNavigate, triggerNotification }: FooterAboutUsProps) {
  const navigate = useNavigate();
  const impactStats = useImpactStats();
  // App.tsx renders <Footer /> with no props, so triggerNotification is
  // never actually supplied in the live app -- triggerGlobalToast
  // (already wired to the real GlobalToastContainer App.tsx mounts) is
  // the fallback so these notifications fire for real.
  const notify = triggerNotification || triggerGlobalToast;

  function handleNavClick(tab: string, label: string) {
    if (onNavigate) {
      onNavigate(tab);
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (scrollError) {
        console.warn('DOM window.scrollTo is restricted or unavailable:', scrollError);
      }
    }
    notify(`${label} Section`, `Showing the ${label} hub.`, 'info');
  }

  function link(item: FooterLink) {
    const handleClick = () => {
      if (item.external || (item.href && item.href.startsWith('http'))) {
        if (item.href) window.open(item.href, '_blank', 'noopener,noreferrer');
        return;
      }
      if (item.tab) {
        handleNavClick(item.tab, item.label);
      } else if (item.href) {
        navigate(item.href);
        try {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (e) {
          console.warn(e);
        }
        notify(item.label, `Navigated to ${item.label}.`, 'info');
      }
    };

    return (
      <button
        key={item.label}
        type="button"
        onClick={handleClick}
        className="group inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-100 transition-colors duration-150 text-left cursor-pointer bg-transparent border-none p-0"
      >
        <ChevronRight className="w-2.5 h-2.5 opacity-0 group-hover:opacity-60 -ml-1 transition-opacity text-blue-400" />
        <span className="hover:underline">{item.label}</span>
        {item.badge && (
          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider ${
            item.badge === 'Backend'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
              : item.badge === 'API' || item.badge === 'Admin' || item.badge === 'System'
              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
          }`}>
            {item.badge}
          </span>
        )}
        {(item.external || (item.href && item.href.startsWith('http'))) && (
          <ExternalLink className="w-2.5 h-2.5 opacity-0 group-hover:opacity-60 transition-opacity" />
        )}
      </button>
    );
  }

  return (
    <footer
      role="contentinfo"
      id="site-footer"
      className="relative bg-slate-950 border-t border-slate-800/60 mt-16 w-full"
      aria-label="Site footer"
    >
      {/* Structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'LocalBusiness',
            name: 'SMME411',
            description:
              "South Africa's first AI-powered business operating system for township and informal sector entrepreneurs. Register, get funded, stay compliant and scale — all from WhatsApp.",
            url: 'https://smme411.biz',
            logo: 'https://smme411.biz/logo.png',
            telephone: '+27-76-324-3136',
            email: 'info@smme411.biz',
            address: {
              '@type': 'PostalAddress',
              streetAddress: 'Newcastle',
              addressRegion: 'KwaZulu-Natal',
              addressCountry: 'ZA',
            },
            geo: { '@type': 'GeoCoordinates', latitude: -27.7572, longitude: 29.9318 },
            openingHours: 'Mo-Su 00:00-24:00',
            // Real certification tiers (src/lib/certificates/CertificationLevels.ts):
            // Member is free; paid tiers are annual fees (R149/R399/R999),
            // not a monthly subscription -- this used to claim a fabricated
            // "R99 - R1999/month".
            priceRange: 'Free - R999/year',
            areaServed: {
              '@type': 'Country',
              name: 'South Africa',
            },
          }),
        }}
      />

      {/* ── Ambient glow ── */}
      <div className="absolute top-0 left-1/4 w-96 h-32 bg-blue-500/5 blur-3xl pointer-events-none" />
      <div className="absolute top-0 right-1/4 w-96 h-32 bg-indigo-500/5 blur-3xl pointer-events-none" />

      {/* ── Impact band ── */}
      <div className="border-b border-slate-800/60 bg-slate-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
            {IMPACT_STAT_META.map((stat) => (
              <div key={stat.label} className="text-center sm:text-left">
                <span className={`block text-2xl font-black tracking-tight ${stat.color}`}>
                  {impactStats ? stat.format(impactStats[stat.key]) : '—'}
                </span>
                <span className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mt-0.5">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main grid ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-7 gap-10 lg:gap-8">

          {/* Brand column — spans 2 */}
          <div className="lg:col-span-2 space-y-6 text-left">

            <div>
              <LogoSMME411 size={40} withText />
              <p className="mt-3 text-[11px] font-mono font-semibold text-slate-500 leading-snug max-w-[200px]">
                From WhatsApp to{' '}
                <span className="text-slate-400">bank-verified business.</span>
              </p>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
              South Africa's first AI-powered business operating system for spaza shops,
              informal traders, and growing SMMEs. Register, get funded, comply with
              regulations, and scale — all from WhatsApp.
            </p>

            {/* Social row */}
            <div>
              <p className="text-[9px] font-mono font-black uppercase tracking-[0.15em] text-slate-600 mb-3">
                Follow Us
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {SOCIAL_LINKS.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className={`w-9 h-9 rounded-xl bg-slate-800/80 border border-slate-700/50 flex items-center justify-center text-slate-400 hover:text-slate-100 hover:scale-110 active:scale-95 transition-all duration-300 shadow-md ${s.hoverClass}`}
                  >
                    {s.icon}
                  </a>
                ))}
              </div>
            </div>

            {/* WhatsApp CTA */}
            <a
              href="https://wa.me/27763243136?text=Hi%20SMME411%2C%20I%20want%20to%20register%20my%20business"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#20bd5a] active:scale-95 font-bold px-4 py-2.5 rounded-full text-xs text-white transition-all shadow-lg shadow-[#25D366]/20 duration-200"
              aria-label="Start WhatsApp conversation with SMME411"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
              </svg>
              Chat on WhatsApp
            </a>
          </div>

          {/* Nav columns — spans 3 */}
          <nav
            className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-8"
            aria-label="Footer navigation"
          >
            {FOOTER_COLUMNS.slice(0, 3).map((col) => (
              <div key={col.heading} className="text-left">
                <h3 className="text-[9px] font-black uppercase tracking-[0.15em] text-slate-500 mb-4 font-mono">
                  {col.heading}
                </h3>
                <ul className="space-y-2.5 p-0 m-0 list-none">
                  {col.links.map((item) => (
                    <li key={item.label} className="p-0 m-0 leading-none">{link(item)}</li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          {/* Right column — spans 2 */}
          <div className="lg:col-span-2 space-y-8">

            {/* Company + Legal columns */}
            <div className="grid grid-cols-2 gap-6">
              {FOOTER_COLUMNS.slice(3).map((col) => (
                <div key={col.heading} className="text-left">
                  <h3 className="text-[9px] font-black uppercase tracking-[0.15em] text-slate-500 mb-4 font-mono">
                    {col.heading}
                  </h3>
                  <ul className="space-y-2.5 p-0 m-0 list-none">
                    {col.links.map((item) => (
                      <li key={item.label} className="p-0 m-0 leading-none">{link(item)}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Contact */}
            <div className="text-left">
              <h3 className="text-[9px] font-black uppercase tracking-[0.15em] text-slate-500 mb-4 font-mono">
                Contact
              </h3>
              <address className="not-italic space-y-2.5 text-xs text-slate-400">
                <a
                  href="mailto:info@smme411.biz"
                  className="flex items-center gap-2 hover:text-slate-100 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  info@smme411.biz
                </a>
                <a
                  href="tel:+27763243136"
                  className="flex items-center gap-2 hover:text-slate-100 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  +27 76 324 3136
                </a>
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-600 shrink-0 mt-0.5" />
                  <span>Newcastle, KwaZulu-Natal<br />South Africa</span>
                </div>
              </address>
            </div>

            {/* Newsletter */}
            <NewsletterForm onNavigate={onNavigate} triggerNotification={triggerNotification} />
          </div>
        </div>
      </div>

      {/* ── Trust badges ── */}
      <div className="border-t border-slate-800/40 bg-slate-900/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6">
            {TRUST_BADGES.map((b) => (
              <div
                key={b.label}
                className="flex items-center gap-1.5 text-[10px] font-mono text-slate-500 font-semibold"
              >
                <span className="text-slate-600">{b.icon}</span>
                {b.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Copyright bar ── */}
      <div className="border-t border-slate-800/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-600 font-mono">

            <div className="flex items-center gap-1.5">
              © {new Date().getFullYear()} SMME411 Enterprises (Pty) Ltd · All rights reserved.
            </div>

            <div className="flex items-center gap-1 text-slate-700">
              Built with
              <Heart className="w-3 h-3 text-red-500/70 mx-0.5 fill-current" />
              for South African entrepreneurs ·
              <Zap className="w-3 h-3 text-amber-500/70 mx-0.5" />
              Powered by AI
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => { navigate('/legal/privacy'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="hover:text-slate-400 transition-colors cursor-pointer bg-transparent border-none p-0 text-[11px]"
              >
                Privacy
              </button>
              <button
                onClick={() => { navigate('/legal/terms'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="hover:text-slate-400 transition-colors cursor-pointer bg-transparent border-none p-0 text-[11px]"
              >
                Terms
              </button>
              <button
                onClick={() => { navigate('/legal/popia'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="hover:text-slate-400 transition-colors cursor-pointer bg-transparent border-none p-0 text-[11px]"
              >
                POPIA
              </button>
              <a
                href="https://wa.me/27763243136"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#25D366] transition-colors"
              >
                Support
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default FooterAboutUs;
