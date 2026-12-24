import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu, X, ChevronDown, Sparkles, ArrowRight,
  Building2, ShieldCheck, Coins, Users, BookOpen,
  Handshake, LayoutDashboard, MapPin,
  MessageSquare, Award, Zap, Phone, Mail, Search,
  LogIn, LogOut, UserPlus, User, TrendingUp,
  History, Clock, Filter, Trash2, Terminal, Bot,
  Store, Calculator, Briefcase, ShieldAlert, PieChart, Globe,
  ShoppingBag, Cpu, FileText, Grid, Server, Layers, Settings, Crown
} from 'lucide-react';
import { Card } from '../ui/Card';
import { LogoSMME411 } from './LogoSMME411';
import { PLATFORM_IDENTITY } from './PlatformIdentity';
import NotificationCenter from '../notifications/NotificationCenter';
import { ThemeToggle } from '../theme/DarkMode';
import { getDirectoryService, DirectoryListing } from '../../lib/directory/directory-service';
import { api } from '../../lib/api/APIClient';
import { useAuth } from '../../lib/AuthContext';
import AuthModal from '../AuthModal';
import { GoogleOAuthButton } from '../auth/GoogleOAuthButton';
import type { UserRole } from '../../types';

// ─── Types ────────────────────────────────────────────────────────────────────

interface NavItem {
  label: string;
  tab?: string;
  href?: string;
  icon: React.ReactNode;
  description: string;
  badge?: string;
  // Every link here used to be shown to every visitor regardless of role --
  // a trader saw real links to Municipality OS, Command Centre, Agent
  // Network, Automation Engine etc. that RequireSignedIn/BackendAccessGuard
  // would just reject them from on click. Matches those guards' own escape
  // hatch: admin always sees everything.
  requiredRole?: UserRole;
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

interface HeaderProps {
  onNavigate?: (tab: string) => void;
  activeTab?: string;
  businessName?: string;
  trustScore?: number;
  isAuthenticated?: boolean;
  onGetStarted?: () => void;
  onLogin?: () => void;
}

// ─── Navigation Schema ────────────────────────────────────────────────────────

const NAV_GROUPS: NavGroup[] = [
  {
    group: 'Platform & OS',
    items: [
      {
        label: 'All Platform Modules',
        tab: 'platform_modules',
        icon: <Grid className="w-4 h-4 text-blue-400" />,
        description: 'Interactive hub for all active platform modules',
        badge: 'Hub',
      },
      {
        label: 'Dashboard OS',
        tab: 'home',
        icon: <LayoutDashboard className="w-4 h-4 text-blue-400" />,
        description: 'Your full business operating system',
      },
      {
        label: 'WhatsApp OS',
        tab: 'whatsapp',
        icon: <MessageSquare className="w-4 h-4 text-emerald-400" />,
        description: 'Manage business operations on WhatsApp',
        badge: '24/7',
      },
      {
        label: 'Training Academy',
        tab: 'academy',
        icon: <BookOpen className="w-4 h-4 text-amber-400" />,
        description: 'Accredited courses & SETA credits',
      },
      {
        label: 'App Store & VAS',
        tab: 'marketplace',
        icon: <Store className="w-4 h-4 text-indigo-400" />,
        description: 'Micro-apps & VAS integrations',
      },
    ],
  },
  {
    group: 'Growth & Capital',
    items: [
      {
        label: 'Growth Journey',
        tab: 'growth_journey',
        icon: <TrendingUp className="w-4 h-4 text-emerald-400" />,
        description: 'Enterprise scaling roadmap & B-BBEE',
        badge: 'Roadmap',
      },
      {
        label: 'Funding Hub',
        tab: 'funding',
        icon: <Coins className="w-4 h-4 text-amber-400" />,
        description: 'SEFA, NEF, IDC & grant matching',
        badge: 'Capital',
      },
      {
        label: 'Compliance Engine',
        tab: 'compliance',
        icon: <ShieldCheck className="w-4 h-4 text-cyan-400" />,
        description: 'CIPC, POPIA, B-BBEE & Tax clearance',
      },
      {
        label: 'Trust System',
        tab: 'trust_centre',
        icon: <Award className="w-4 h-4 text-yellow-400" />,
        description: 'Kasi Trust score & cert verifications',
        badge: 'Verified',
      },
      {
        label: 'AI Co-Pilot',
        tab: 'ai_advisor',
        icon: <Bot className="w-4 h-4 text-cyan-400" />,
        description: 'Real-time intelligent business advisory',
        badge: 'Gemini',
      },
      {
        label: 'Tax & BEE Calculator',
        tab: 'tax_calculator',
        icon: <Calculator className="w-4 h-4 text-indigo-400" />,
        description: 'Instant tax & BEE level calculator',
      },
    ],
  },
  {
    group: 'Ecosystem & Ports',
    items: [
      {
        label: 'Directory & Sector Search',
        tab: 'directory_search',
        icon: <Search className="w-4 h-4 text-blue-400" />,
        description: 'Search verified SA enterprises by sector',
        badge: 'Search',
      },
      {
        label: 'Municipality OS',
        href: '/municipality',
        icon: <MapPin className="w-4 h-4 text-rose-400" />,
        description: 'Local government tools & licencing',
        badge: 'Gov',
        requiredRole: 'municipal',
      },
      {
        label: 'Agency Hub & Captains',
        tab: 'partners',
        icon: <Handshake className="w-4 h-4 text-emerald-400" />,
        description: 'Zone Captains & B2B networks',
      },
      {
        label: 'Investor & Pitch Hub',
        tab: 'investor',
        icon: <Briefcase className="w-4 h-4 text-amber-400" />,
        description: 'Pitch deck, cohorts & NDA signing',
        badge: 'Investors',
      },
      {
        label: 'Funder Portal',
        href: '/funder',
        icon: <PieChart className="w-4 h-4 text-cyan-400" />,
        description: 'Institutional funder analytics',
        requiredRole: 'investor',
      },
      {
        label: 'Community Network',
        tab: 'network',
        icon: <Users className="w-4 h-4 text-purple-400" />,
        description: 'Peer-to-peer township trade network',
      },
    ],
  },
  {
    group: 'Backend & Control',
    items: [
      {
        label: 'Owner Governance & Stakeholders',
        href: '/admin/governance',
        icon: <Crown className="w-4 h-4 text-amber-400" />,
        description: 'Onboard/remove stakeholders, system configs & feature flags',
        badge: 'Owner',
        requiredRole: 'admin',
      },
      {
        // Used to point at '/admin?tab=agents' -- the admin Command
        // Centre never reads a `tab` query param, so this always landed
        // on its generic dashboard. The real AI agent workforce panel
        // lives at the ungated '/agents' route (see App.tsx's comment on
        // that route for why).
        label: 'Agent Network & Orchestrator',
        href: '/agents',
        icon: <Bot className="w-4 h-4 text-indigo-400" />,
        description: 'Multi-agent orchestration, cluster telemetry & dispatch',
        badge: 'AI Agents',
        requiredRole: 'admin',
      },
      {
        label: 'Command Centre',
        href: '/admin',
        icon: <Terminal className="w-4 h-4 text-emerald-400" />,
        description: 'Executive telemetry, system logs & monitoring',
        badge: 'Director',
        requiredRole: 'admin',
      },
      {
        label: 'Automation Engine',
        href: '/automations',
        icon: <Cpu className="w-4 h-4 text-purple-400" />,
        description: 'Workflow scenarios, webhooks & backend triggers',
        badge: 'Backend',
        requiredRole: 'admin',
      },
      {
        label: 'API Gateway',
        href: '/gateway',
        icon: <Server className="w-4 h-4 text-blue-400" />,
        description: 'Central proxy, rate limiting & endpoint stats',
        badge: 'Infra',
        requiredRole: 'admin',
      },
      {
        label: 'Obsidian Docs Hub',
        href: '/admin/obsidian',
        icon: <Layers className="w-4 h-4 text-cyan-400" />,
        description: 'System architectural blueprints & operational logs',
        badge: 'Admin',
        requiredRole: 'admin',
      },
      {
        label: 'Environment Config',
        href: '/admin/env',
        icon: <Settings className="w-4 h-4 text-amber-400" />,
        description: 'Secrets verification, API keys & runtime checks',
        badge: 'Config',
        requiredRole: 'admin',
      },
      {
        label: 'Commerce & Stock POS',
        tab: 'pos',
        icon: <ShoppingBag className="w-4 h-4 text-indigo-400" />,
        description: 'Point of sale & stock ledger',
        badge: 'POS',
      },
    ],
  },
];

const TOP_LINKS = [
  { label: 'Directory & Sector Search', tab: 'directory_search' },
  { label: 'Ecosystem Ports', tab: 'ecosystem_ports' },
  { label: 'Verify Business', href: '/verify' },
];

// ─── Utility ──────────────────────────────────────────────────────────────────

function useScrolled(threshold = 16) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > threshold);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, [threshold]);
  return scrolled;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TrustScorePill({ score }: { score: number }) {
  const pct = Math.min(100, Math.round((score / 1000) * 100));
  const colour =
    pct >= 75 ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' :
    pct >= 50 ? 'text-amber-400 border-amber-500/30 bg-amber-500/10' :
                'text-blue-400 border-blue-500/30 bg-blue-500/10';
  return (
    <span
      className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
      aria-label={`Trust Score ${score} out of 1000`}
    >
      <Award className="w-3 h-3" />
      Trust Score {score}/1000
    </span>
  );
}

interface MegaMenuProps {
  groups: NavGroup[];
  onNavigate: (item: NavItem) => void;
  onClose: () => void;
}

function MegaMenu({ groups, onNavigate, onClose }: MegaMenuProps) {
  return (
    <div
      className="absolute top-full left-0 mt-3 w-[920px] max-w-[calc(100vw-2rem)] bg-slate-900/95 backdrop-blur-xl border border-slate-700/60 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden animate-slide-up z-50"
      role="dialog"
      aria-label="Navigation menu"
    >
      {/* Ambient glow */}
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-24 bg-blue-500/10 blur-3xl pointer-events-none" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 p-4 relative">
        {groups.map((group) => (
          <div key={group.group} className="px-2">
            <p className="text-[9px] font-black uppercase tracking-[0.15em] text-slate-500 mb-3 font-mono px-2">
              {group.group}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <button
                  key={item.label}
                  onClick={() => { onNavigate(item); onClose(); }}
                  className="w-full text-left group flex items-start gap-3 px-2.5 py-2.5 rounded-xl hover:bg-slate-800/70 transition-all duration-150 cursor-pointer text-slate-300"
                >
                  <span className="mt-0.5 p-1.5 rounded-lg bg-slate-800 group-hover:bg-blue-500/15 text-slate-400 group-hover:text-blue-400 transition-colors shrink-0">
                    {item.icon}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-200 group-hover:text-slate-100 transition-colors">
                        {item.label}
                      </span>
                      {item.badge && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 uppercase tracking-wider">
                          {item.badge}
                        </span>
                      )}
                    </span>
                    <span className="block text-[11px] text-slate-500 group-hover:text-slate-400 leading-tight mt-0.5 transition-colors">
                      {item.description}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Footer CTA strip */}
      <div className="border-t border-slate-800 px-6 py-3 flex items-center justify-between bg-slate-950/50">
        <button
          onClick={() => { 
            onNavigate({ 
              label: 'All Platform Modules', 
              tab: 'platform_modules',
              icon: <Grid className="w-4 h-4 text-blue-400" />,
              description: 'Platform Modules Ecosystem'
            }); 
            onClose(); 
          }}
          className="flex items-center gap-2 text-xs font-extrabold text-blue-400 hover:text-blue-300 transition-colors cursor-pointer"
        >
          <Grid className="w-4 h-4" />
          <span>Launch Interactive Platform Modules Hub →</span>
        </button>
        <a
          href="https://wa.me/27763243136"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] font-bold text-[#25D366] hover:underline flex items-center gap-1"
        >
          Chat now <ArrowRight className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}

// ─── Main Header ──────────────────────────────────────────────────────────────

/**
 * SMME411 — Site Header
 */
export function Header({
  onNavigate,
  activeTab,
  businessName,
  trustScore,
  isAuthenticated: propIsAuth,
  onGetStarted,
}: HeaderProps) {
  const { user, logout } = useAuth();
  const isAuthenticated = propIsAuth || !!user;

  // Filters out cross-portal links the signed-in user's role can't use --
  // same escape hatch RequireSignedIn/BackendAccessGuard already give
  // admin. Groups that end up with no visible items (e.g. "Backend &
  // Control" for a trader) are dropped entirely rather than shown empty.
  const visibleNavGroups = NAV_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.requiredRole || item.requiredRole === user?.role || user?.role === 'admin'),
    }))
    .filter((group) => group.items.length > 0);
  const navigate = useNavigate();
  const scrolled = useScrolled();
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const megaRef = useRef<HTMLDivElement>(null);
  const megaBtnRef = useRef<HTMLButtonElement>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('signup');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState('');
  const [selectedTier, setSelectedTier] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [searchResults, setSearchResults] = useState<DirectoryListing[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Notification center state. This used to seed 3 hardcoded mock items
  // ("CIPC Verification Complete", "SEDA Grant Match Available", "SARS Tax
  // Compliance Pin Active") shown to every signed-in user as if real
  // compliance events had just occurred, and later started honestly empty
  // once that was removed -- but GET /api/business/notifications (backend/
  // routes/business.js) is now a real backend route over the real
  // `notifications` table (004_tenant_isolation.sql), with QuietAIEngine
  // (src/lib/ai/quiet-ai-engine.ts) as a real writer for the critical-
  // urgency tier, so this fetches the caller's own real rows instead.
  const [showNotificationCenter, setShowNotificationCenter] = useState(false);
  const [headerNotifications, setHeaderNotifications] = useState<Array<{ id: string; title: string; description: string; type: 'success' | 'alert' | 'info'; time: string }>>([]);

  useEffect(() => {
    if (!isAuthenticated) {
      setHeaderNotifications([]);
      return;
    }
    let cancelled = false;
    api.get<{ success: boolean; notifications: Array<{ id: string; type: string; message: string; read: boolean; created_at: string }> }>('/business/notifications')
      .then((res) => {
        if (cancelled || !res.success) return;
        setHeaderNotifications(
          (res.notifications || [])
            .filter((n) => !n.read)
            .map((n) => ({
              id: n.id,
              title: n.type === 'certificate_expiry' ? 'Certificate Expiring Soon' : 'Account Notice',
              description: n.message,
              type: 'alert' as const,
              time: new Date(n.created_at).toLocaleString()
            }))
        );
      })
      .catch((err) => console.warn('Failed to load notifications:', err));
    return () => { cancelled = true; };
  }, [isAuthenticated]);

  const handleClearHeaderNotification = (id: string) => {
    setHeaderNotifications(prev => prev.filter(n => n.id !== id));
    api.put(`/business/notifications/${id}/read`, {}).catch((err) => console.warn('Failed to mark notification read:', err));
  };

  // Recent Searches stored in localStorage
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('smme411_recent_searches');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 5);
      }
    } catch (e) {
      console.warn('Failed to parse recent searches:', e);
    }
    return ['Spaza Logistics', 'Retail FMCG', 'Gugulethu Traders', 'Platinum Tier'];
  });

  const saveRecentSearch = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setRecentSearches(prev => {
      const filtered = prev.filter(q => q.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 5);
      try {
        localStorage.setItem('smme411_recent_searches', JSON.stringify(updated));
      } catch (e) {
        console.warn('LocalStorage save failed:', e);
      }
      return updated;
    });
  };

  const deleteRecentSearch = (queryToRemove: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setRecentSearches(prev => {
      const updated = prev.filter(q => q !== queryToRemove);
      try {
        localStorage.setItem('smme411_recent_searches', JSON.stringify(updated));
      } catch (e) {
        console.warn('LocalStorage delete failed:', e);
      }
      return updated;
    });
  };

  const clearAllRecentSearches = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setRecentSearches([]);
    try {
      localStorage.removeItem('smme411_recent_searches');
    } catch (e) {
      console.warn('LocalStorage clear failed:', e);
    }
  };

  const handleSearch = async (val: string, sector = selectedSector, tier = selectedTier, area = selectedArea) => {
    setSearchQuery(val);
    if (!val.trim() && !sector && !tier && !area) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    try {
      const service = getDirectoryService();
      const res = await service.searchListings({
        query: val.trim() || undefined,
        industries: sector ? [sector] : undefined,
        trustLevel: tier || undefined,
        province: area || undefined,
        limit: 5
      });
      setSearchResults(res.listings);
      setShowResults(true);
    } catch (err) {
      console.warn('Search lookup failed in navbar:', err);
    }
  };

  const handleSectorChange = (sector: string) => {
    setSelectedSector(sector);
    handleSearch(searchQuery, sector, selectedTier, selectedArea);
  };

  const handleTierChange = (tier: string) => {
    setSelectedTier(tier);
    handleSearch(searchQuery, selectedSector, tier, selectedArea);
  };

  const handleAreaChange = (area: string) => {
    setSelectedArea(area);
    handleSearch(searchQuery, selectedSector, selectedTier, area);
  };

  const executeSearchSubmit = (overrideQuery?: string) => {
    const q = (overrideQuery !== undefined ? overrideQuery : searchQuery).trim();
    if (q) {
      saveRecentSearch(q);
    }
    setShowResults(false);
    setIsSearchFocused(false);
    navigate(`/directory?fromNavbar=true&q=${encodeURIComponent(q)}&sector=${encodeURIComponent(selectedSector)}&tier=${encodeURIComponent(selectedTier)}&area=${encodeURIComponent(selectedArea)}`);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSelectedSector('');
    setSelectedTier('');
    setSelectedArea('');
    setSearchResults([]);
    setShowResults(false);
  };

  const handleResultClick = (listing: DirectoryListing) => {
    clearSearch();
    setMobileOpen(false);
    setIsSearchFocused(false);
    navigate(`/business/${listing.businessId || listing.id}`);
  };

  // Close mega and search on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (
        megaRef.current && !megaRef.current.contains(e.target as Node) &&
        megaBtnRef.current && !megaBtnRef.current.contains(e.target as Node)
      ) {
        setMegaOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Lock body scroll when mobile nav is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  function handleNavItem(item: NavItem) {
    if (item.href) {
      if (item.href.startsWith('/')) {
        navigate(item.href);
      } else {
        window.open(item.href, '_blank', 'noopener,noreferrer');
      }
    } else if (item.tab) {
      if (onNavigate && window.location.pathname === '/') {
        onNavigate(item.tab);
      } else {
        navigate(`/?tab=${encodeURIComponent(item.tab)}`);
      }
    }
    setMobileOpen(false);
    setMegaOpen(false);
  }

  return (
    <>
      {/* ── Skip navigation ── */}
      <a
        href="#home-portal-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[200] focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-lg focus:text-sm focus:font-bold"
      >
        Skip to content
      </a>

      {/* ── Structured data ── */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'SMME411',
            alternateName: 'SMME 411',
            url: 'https://smme411.biz',
            logo: 'https://smme411.biz/logo.png',
            description:
              "South Africa's first AI-powered business operating system for township and informal sector entrepreneurs.",
            contactPoint: {
              '@type': 'ContactPoint',
              telephone: '+27-76-324-3136',
              contactType: 'customer support',
              areaServed: 'ZA',
              availableLanguage: ['English', 'Zulu', 'Xhosa', 'Afrikaans'],
            },
            address: {
              '@type': 'PostalAddress',
              addressCountry: 'ZA',
              addressRegion: 'KwaZulu-Natal',
              addressLocality: 'Newcastle',
            },
            sameAs: [
              'https://facebook.com/smme411',
              'https://twitter.com/smme411',
              'https://linkedin.com/company/smme411',
              'https://instagram.com/smme411',
            ],
          }),
        }}
      />

      {/* ── Announcement bar ── */}
      <div
        className="relative bg-gradient-to-r from-blue-600/90 via-indigo-600/90 to-blue-700/90 text-white text-center py-2 px-4 text-[11px] font-medium tracking-wide"
        role="banner"
        aria-label="Announcement"
      >
        <span className="inline-flex items-center gap-2 flex-wrap justify-center">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>
            <strong>New:</strong> Secure Bank-verified Trust Score — get your business funding-ready in 24 hours.
          </span>
          <button
            onClick={() => onNavigate?.('funding')}
            className="underline underline-offset-2 hover:text-amber-300 font-bold transition-colors cursor-pointer bg-transparent border-none p-0 text-[11px]"
          >
            Learn more →
          </button>
        </span>
      </div>

      {/* ── Main header ── */}
      <header
        role="banner"
        id="site-header"
        className={`sticky top-0 z-[100] w-full transition-all duration-300 ${
          scrolled
            ? 'bg-slate-950/90 backdrop-blur-2xl border-b border-slate-800/60 shadow-xl shadow-black/40'
            : 'bg-slate-950/70 backdrop-blur-lg border-b border-slate-900/40'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">

            {/* ── Brand ── */}
            <div className="flex items-center gap-4 xl:gap-6 shrink-0">
              <button
                aria-label="SMME411 — Home"
                className="flex items-center gap-2 group cursor-pointer bg-transparent border-none p-0"
                onClick={() => onNavigate?.('home')}
              >
                <LogoSMME411 size={36} withText />
              </button>

              {/* Slogan — desktop only */}
              <span
                className="hidden 2xl:block text-[10px] font-mono text-slate-500 border-l border-slate-800 pl-4 leading-tight max-w-[140px]"
                aria-label="Tagline"
              >
                From WhatsApp to<br />
                <strong className="text-slate-400">bank-verified business.</strong>
              </span>
            </div>

            {/* ── Desktop nav ── */}
            <nav
              className="hidden md:flex items-center gap-1 xl:gap-1.5 shrink-0"
              aria-label="Primary navigation"
            >
              {/* Mega menu trigger */}
              <div className="relative" ref={megaRef}>
                <button
                  ref={megaBtnRef}
                  onClick={() => setMegaOpen((v) => !v)}
                  aria-expanded={megaOpen}
                  aria-haspopup="true"
                  aria-controls="mega-menu"
                  className={`h-9 flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                    megaOpen
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>Platform Modules</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${megaOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {megaOpen && (
                  <div id="mega-menu">
                    <MegaMenu
                      groups={visibleNavGroups}
                      onNavigate={handleNavItem}
                      onClose={() => setMegaOpen(false)}
                    />
                  </div>
                )}
              </div>

              {/* Top-level links */}
              {TOP_LINKS.map((link) => (
                link.href ? (
                  link.href.startsWith('/') ? (
                    <button
                      key={link.label}
                      onClick={() => navigate(link.href!)}
                      className="h-9 flex items-center px-3 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-all duration-150 text-left cursor-pointer"
                    >
                      {link.label}
                    </button>
                  ) : (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 flex items-center px-3 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-all duration-150"
                    >
                      {link.label}
                    </a>
                  )
                ) : (
                  <button
                    key={link.label}
                    onClick={() => link.tab && onNavigate?.(link.tab)}
                    className={`h-9 flex items-center px-3 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer ${
                      activeTab === link.tab
                        ? 'bg-blue-500/15 text-blue-400 border border-blue-500/20 font-extrabold'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                    }`}
                  >
                    {link.label}
                  </button>
                )
              ))}
            </nav>

            {/* ── Right actions ── */}
            <div className="flex items-center gap-2 shrink-0">

              {/* Theme toggle & Notifications */}
              <ThemeToggle />

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowNotificationCenter(!showNotificationCenter)}
                  className="h-9 w-9 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-slate-100 transition cursor-pointer relative"
                  title="Notifications"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  {headerNotifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-mono font-bold flex items-center justify-center">
                      {headerNotifications.length}
                    </span>
                  )}
                </button>

                {showNotificationCenter && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 z-50 shadow-2xl">
                    <NotificationCenter
                      notifications={headerNotifications}
                      onClearNotification={handleClearHeaderNotification}
                    />
                  </div>
                )}
              </div>

              {/* Trust score pill (authenticated) */}
              {isAuthenticated && trustScore !== undefined && (
                <TrustScorePill score={trustScore} />
              )}


              {/* Business name chip */}
              {isAuthenticated && businessName && (
                <span className="hidden lg:inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-slate-800 border border-slate-700 text-[11px] text-slate-300 font-medium max-w-[120px] truncate">
                  <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="truncate">{businessName}</span>
                </span>
              )}

              {/* WhatsApp CTA */}
              <a
                href="https://wa.me/27763243136?text=Hi%20SMME411%2C%20I%20want%20to%20register%20my%20business"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/20 hover:border-[#25D366]/40 text-[#25D366] text-xs font-bold transition-all duration-200 shrink-0"
                aria-label="Chat on WhatsApp"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                </svg>
                <span>WhatsApp</span>
              </a>

              {/* Primary Auth & CTA Cluster */}
              {!isAuthenticated ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalMode('login');
                      setAuthModalOpen(true);
                    }}
                    className="hidden sm:inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95 text-xs font-bold transition-all cursor-pointer shrink-0"
                  >
                    <LogIn className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span>Log In</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalMode('signup');
                      setAuthModalOpen(true);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 active:scale-95 text-white text-xs font-bold tracking-wide transition-all duration-200 shadow-lg shadow-blue-500/20 cursor-pointer shrink-0"
                    aria-label="Sign up for SMME411"
                  >
                    <UserPlus className="w-3.5 h-3.5 shrink-0" />
                    <span>Sign Up</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onNavigate?.('home')}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 active:scale-95 text-slate-100 text-xs font-bold transition-all duration-200 cursor-pointer shrink-0"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="hidden sm:inline">Dashboard</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => logout()}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 active:scale-95 text-xs font-bold transition-all cursor-pointer shrink-0"
                    title="Log Out"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden md:inline">Log Out</span>
                  </button>
                </div>
              )}

              {/* Mobile hamburger */}
              <button
                className="md:hidden flex items-center justify-center w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-slate-100 hover:bg-slate-700 transition-all cursor-pointer shrink-0"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav"
              >
                {mobileOpen ? <X className="w-4 h-4 shrink-0" /> : <Menu className="w-4 h-4 shrink-0" />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Mobile nav drawer ── */}
        {mobileOpen && (
          <div
            id="mobile-nav"
            className="md:hidden fixed inset-0 top-[calc(2.5rem+4rem)] bg-slate-950/98 backdrop-blur-2xl border-t border-slate-800 z-[99] overflow-y-auto animate-slide-up"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <div className="px-4 py-6 space-y-3 max-w-sm mx-auto">

              {/* Business / Trust info */}
              {isAuthenticated && (businessName || trustScore !== undefined) && (
                <Card radius="xl" padding="none" className="flex items-center gap-3 p-3 mb-4">
                  {businessName && (
                    <span className="flex items-center gap-2 text-xs text-slate-300 font-medium">
                      <Building2 className="w-3.5 h-3.5 text-slate-500" />
                      {businessName}
                    </span>
                  )}
                  {trustScore !== undefined && (
                    <span className="ml-auto flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400">
                      <Award className="w-3 h-3" />
                      {trustScore}/1000
                    </span>
                  )}
                </Card>
              )}

              {/* Nav groups */}
              {visibleNavGroups.map((group) => (
                <div key={group.group}>
                  <button
                    onClick={() =>
                      setMobileExpanded(mobileExpanded === group.group ? null : group.group)
                    }
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-slate-500 hover:text-slate-300 hover:bg-slate-900 transition-all font-mono cursor-pointer bg-transparent border-none"
                  >
                    {group.group}
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        mobileExpanded === group.group ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {mobileExpanded === group.group && (
                    <div className="mt-1 ml-2 space-y-0.5 animate-slide-up">
                      {group.items.map((item) => (
                        <button
                          key={item.label}
                          onClick={() => handleNavItem(item)}
                          className="w-full flex items-start gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-800/60 text-left transition-all cursor-pointer bg-transparent border-none text-slate-300"
                        >
                          <span className="p-1.5 rounded-lg bg-slate-800 text-slate-400 shrink-0 mt-0.5">
                            {item.icon}
                          </span>
                          <span>
                            <span className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-slate-200">{item.label}</span>
                              {item.badge && (
                                <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 uppercase">
                                  {item.badge}
                                </span>
                              )}
                            </span>
                            <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">{item.description}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              <div className="border-t border-slate-800 pt-4 mt-4 space-y-2">
                {TOP_LINKS.map((link) => (
                  link.href ? (
                    link.href.startsWith('/') ? (
                      <button
                        key={link.label}
                        onClick={() => { navigate(link.href!); setMobileOpen(false); }}
                        className="w-full text-left block px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-all cursor-pointer bg-transparent border-none"
                      >
                        {link.label}
                      </button>
                    ) : (
                      <a
                        key={link.label}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-all"
                      >
                        {link.label}
                      </a>
                    )
                  ) : (
                    <button
                      key={link.label}
                      onClick={() => { link.tab && onNavigate?.(link.tab); setMobileOpen(false); }}
                      className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-all cursor-pointer bg-transparent border-none"
                    >
                      {link.label}
                    </button>
                  )
                ))}
              </div>

              {/* Mobile CTA cluster */}
              <div className="pt-4 space-y-3">
                <a
                  href="https://wa.me/27763243136?text=Hi%20SMME411%2C%20I%20want%20to%20register%20my%20business"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 flex items-center justify-center gap-2 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/30 text-[#25D366] text-sm font-bold transition-all active:scale-98"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current shrink-0" aria-hidden="true">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                  </svg>
                  <span>Chat on WhatsApp</span>
                </a>

                {!isAuthenticated ? (
                  <div className="space-y-2">
                    <button
                      onClick={() => {
                        setAuthModalMode('login');
                        setAuthModalOpen(true);
                        setMobileOpen(false);
                      }}
                      className="w-full h-11 flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm font-bold transition-all active:scale-95 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4 text-indigo-400 shrink-0" />
                      <span>Log In to Your Account</span>
                    </button>

                    <button
                      onClick={() => {
                        setAuthModalMode('signup');
                        setAuthModalOpen(true);
                        setMobileOpen(false);
                      }}
                      className="w-full h-11 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 text-white text-sm font-bold transition-all active:scale-95 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4 shrink-0" />
                      <span>Sign Up Free</span>
                    </button>

                    <div className="pt-2">
                      <GoogleOAuthButton
                        label="Sign up with Google"
                        onSuccess={() => setMobileOpen(false)}
                        className="h-11 text-xs"
                      />
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="w-full h-11 flex items-center justify-center gap-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 text-sm font-bold transition-all active:scale-95 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Log Out</span>
                  </button>
                )}
              </div>

              {/* Contact strip */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-center gap-4 text-xs text-slate-600">
                <a href="tel:+27763243136" className="flex items-center gap-1 hover:text-slate-400 transition-colors">
                  <Phone className="w-3 h-3" /> +27 76 324 3136
                </a>
                <a href="mailto:info@smme411.biz" className="flex items-center gap-1 hover:text-slate-400 transition-colors">
                  <Mail className="w-3 h-3" /> info@smme411.biz
                </a>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Global Header Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        authMode={authModalMode}
        setAuthMode={setAuthModalMode}
        triggerNotification={(title, desc) => {
          console.log('Notification:', title, desc);
        }}
      />
    </>
  );
}

export default Header;
