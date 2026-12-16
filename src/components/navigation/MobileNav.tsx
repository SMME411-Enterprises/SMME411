// src/components/navigation/MobileNav.tsx
import React, { useState } from 'react';
import {
  Home,
  Search,
  Award,
  Wallet,
  Menu,
  X,
  Building,
  TrendingUp,
  Settings,
  QrCode,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Store,
  GraduationCap,
  MessageSquare,
  Terminal,
  Cpu,
  Bot
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { UserRole } from '../../types';

interface NavItem {
  label: string;
  icon: React.ReactNode;
  // Only read by handleItemClick when the item has no `tab` -- MobileNav is
  // mounted exactly once (HomePortal.tsx), always with a real onNavigate,
  // so an item that sets both `tab` and `href` would never actually read
  // `href`. Items below only set it where there's no `tab` (e.g. the real
  // top-level '/wallet' route, which isn't a HomePortal-internal tab).
  href?: string;
  tab?: string;
  badge?: string | number;
  description?: string;
}

interface MobileNavProps {
  onNavigate?: (tab: string) => void;
  activeTab?: string;
  trustScore?: number;
  role?: UserRole;
}

export function MobileNav({ onNavigate, activeTab, trustScore, role }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  
  const bottomBarItems: NavItem[] = [
    { label: 'Home', icon: <Home className="w-5 h-5" />, tab: 'home' },
    { label: 'Directory', icon: <Search className="w-5 h-5" />, tab: 'directory_search' },
    { label: 'Trust Score', icon: <Award className="w-5 h-5" />, tab: 'trust_centre' },
    { label: 'Funding', icon: <TrendingUp className="w-5 h-5" />, tab: 'funding' },
  ];

  const mainPortalItems: NavItem[] = [
    { label: 'Dashboard Overview', icon: <Home className="w-4 h-4" />, tab: 'home', description: 'Real-time metrics and quick actions' },
    { label: 'Verified Directory', icon: <Search className="w-4 h-4" />, tab: 'directory_search', description: 'Find registered township enterprises' },
    { label: 'Trust & Verification', icon: <Award className="w-4 h-4" />, tab: 'trust_centre', badge: trustScore !== undefined ? `${trustScore} Score` : undefined, description: 'CIPC, POPIA & bank-verified checks' },
    { label: 'Funding & Grants Hub', icon: <TrendingUp className="w-4 h-4" />, tab: 'funding', badge: 'SEFA / IDC', description: 'Match with capital providers' },
    { label: 'Digital Business Passport', icon: <Wallet className="w-4 h-4" />, tab: 'my_passport', description: 'Cryptographic credentials & QR badges' },
    { label: 'WhatsApp Business OS', icon: <MessageSquare className="w-4 h-4" />, tab: 'whatsapp_os', badge: 'Live', description: 'AI conversational business assistant' },
  ];

  const operationsItems: NavItem[] = [
    { label: 'Core Commerce & POS', icon: <Store className="w-4 h-4" />, tab: 'pos', description: 'Record cash & card sales' },
    // 'wallet' is a real top-level route (/wallet -> WalletDashboard in
    // App.tsx), not a HomePortal internal tab -- HomePortal has no 'wallet'
    // case in its tab renderer, so setting tab: 'wallet' used to make
    // handleItemClick call onNavigate('wallet') instead of falling through
    // to navigate(item.href), leaving the content area blank. This is the
    // one item below with no `tab` -- it's the only href actually read.
    { label: 'Township Digital Wallet', icon: <Wallet className="w-4 h-4" />, href: '/wallet', description: 'VAS vouchers & balance transfers' },
    { label: 'SME Training Academy', icon: <GraduationCap className="w-4 h-4" />, tab: 'academy', description: 'Free compliance & financial courses' },
    { label: 'Field Agent OS', icon: <Building className="w-4 h-4" />, href: '/agent', description: 'On-site verification portal' },
  ];

  // Used to show to every visitor regardless of role -- a trader saw real
  // links to admin-only destinations that BackendAccessGuard would just
  // reject them from on click. Same fix as Header.tsx's identical group.
  const backendItems: NavItem[] = role === 'admin' ? [
    // Used to point at '/admin?tab=agents', which the admin Command
    // Centre never reads -- see Header.tsx's identical fix for this link.
    { label: 'Agent Network & Orchestrator', icon: <Bot className="w-4 h-4 text-indigo-400" />, href: '/agents', badge: 'AI Agents', description: 'Multi-agent orchestration & cluster' },
    { label: 'Command Centre', icon: <Terminal className="w-4 h-4 text-emerald-400" />, href: '/admin', badge: 'Director', description: 'Executive server telemetry & monitoring' },
    { label: 'Automation Engine', icon: <Cpu className="w-4 h-4 text-purple-400" />, href: '/automations', badge: 'Backend', description: 'Webhooks & automated triggers' },
  ] : [];

  const handleItemClick = (item: NavItem) => {
    setIsOpen(false);
    if (item.tab && onNavigate) {
      onNavigate(item.tab);
    } else if (item.href) {
      navigate(item.href);
    }
  };
  
  return (
    <>
      {/* Bottom Navigation Bar with 44px+ touch targets */}
      <nav
        id="mobile-bottom-nav"
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 bg-slate-950/95 backdrop-blur-xl border-t border-slate-800/80 z-40 md:hidden shadow-2xl safe-bottom pb-safe"
      >
        <div className="flex items-center justify-around px-2 py-1.5 max-w-lg mx-auto">
          {bottomBarItems.map((item) => {
            const isActive = activeTab === item.tab || (activeTab === 'home' && item.tab === 'home');
            return (
              <button
                key={item.label}
                onClick={() => handleItemClick(item)}
                className={`flex flex-col items-center justify-center min-h-[48px] min-w-[56px] px-2 py-1 rounded-xl transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'text-indigo-400 font-bold bg-indigo-500/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 active:scale-95'
                }`}
                aria-label={item.label}
              >
                <div className="relative">
                  {item.icon}
                  {item.badge && (
                    <span className="absolute -top-1 -right-2 px-1 py-0.2 bg-rose-500 text-white text-[9px] font-mono font-bold rounded-full">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10.5px] mt-0.5 tracking-tight font-sans">{item.label}</span>
              </button>
            );
          })}
          
          <button
            onClick={() => setIsOpen(true)}
            className="flex flex-col items-center justify-center min-h-[48px] min-w-[56px] px-2 py-1 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-900 active:scale-95 transition-all duration-200 cursor-pointer"
            aria-label="Open Navigation Menu"
          >
            <Menu className="w-5 h-5" />
            <span className="text-[10.5px] mt-0.5 tracking-tight font-sans">Modules</span>
          </button>
        </div>
      </nav>
      
      {/* Mobile Navigation Drawer */}
      <div
        className={`fixed inset-0 z-50 md:hidden ${
          isOpen ? 'visible' : 'invisible'
        } transition-all duration-300`}
      >
        {/* Backdrop Overlay */}
        <div
          className={`absolute inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity duration-300 ${
            isOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setIsOpen(false)}
        />
        
        {/* Drawer Panel */}
        <div
          className={`absolute right-0 top-0 h-full w-full max-w-sm bg-slate-950 border-l border-slate-800 shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
            isOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/50 shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-100 font-sans">SMME411 Ecosystem</h2>
                <p className="text-[11px] text-slate-400 font-mono">Select a platform module</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 hover:bg-slate-800 rounded-xl transition text-slate-400 hover:text-slate-100 cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          {/* Scrollable Navigation Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {/* Primary Portals */}
            <div className="space-y-2">
              <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest px-1 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Core Portals
              </p>
              <div className="space-y-1">
                {mainPortalItems.map((item) => (
                  <button
                    key={item.label}
                    className="w-full flex items-center justify-between min-h-[48px] p-3 rounded-xl hover:bg-slate-900 border border-transparent hover:border-slate-800 text-slate-200 hover:text-slate-100 transition-all text-left cursor-pointer group"
                    onClick={() => handleItemClick(item)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-indigo-400 group-hover:text-indigo-300 group-hover:border-indigo-500/30">
                        {item.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs text-slate-100">{item.label}</span>
                          {item.badge && (
                            <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-[10.5px] text-slate-400 leading-tight mt-0.5">{item.description}</p>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition-colors" />
                  </button>
                ))}
              </div>
            </div>
            
            {/* Operations & Business Growth */}
            <div className="space-y-2">
              <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest px-1 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-indigo-400" /> Operations & Growth
              </p>
              <div className="space-y-1">
                {operationsItems.map((item) => (
                  <button
                    key={item.label}
                    className="w-full flex items-center justify-between min-h-[48px] p-3 rounded-xl hover:bg-slate-900 border border-transparent hover:border-slate-800 text-slate-200 hover:text-slate-100 transition-all text-left cursor-pointer group"
                    onClick={() => handleItemClick(item)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-indigo-400 group-hover:text-indigo-300">
                        {item.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs text-slate-100">{item.label}</span>
                          {item.badge && (
                            <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-[10.5px] text-slate-400 leading-tight mt-0.5">{item.description}</p>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition-colors" />
                  </button>
                ))}
              </div>
            </div>
            
            {/* Backend & Admin Modules -- admin role only, see backendItems above */}
            {backendItems.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest px-1 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" /> Backend & Infrastructure
              </p>
              <div className="space-y-1">
                {backendItems.map((item) => (
                  <button
                    key={item.label}
                    className="w-full flex items-center justify-between min-h-[48px] p-3 rounded-xl hover:bg-slate-900 border border-transparent hover:border-slate-800 text-slate-200 hover:text-slate-100 transition-all text-left cursor-pointer group"
                    onClick={() => handleItemClick(item)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-emerald-400 group-hover:text-emerald-300">
                        {item.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs text-slate-100">{item.label}</span>
                          {item.badge && (
                            <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-[10.5px] text-slate-400 leading-tight mt-0.5">{item.description}</p>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors" />
                  </button>
                ))}
              </div>
            </div>
            )}

            {/* Support & Quick QR Verify Shortcut */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <button
                className="w-full flex items-center gap-3 min-h-[48px] p-3 rounded-xl bg-gradient-to-r from-emerald-950/40 to-slate-900 border border-emerald-500/30 text-emerald-300 hover:text-emerald-200 transition text-left cursor-pointer"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/verify');
                }}
              >
                <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-xs text-emerald-200">Scan QR Certificate</span>
                  <p className="text-[10.5px] text-slate-400">Haptic instant credential verification</p>
                </div>
              </button>

              <button
                className="w-full flex items-center gap-3 min-h-[48px] p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-slate-100 transition text-left cursor-pointer"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/support');
                }}
              >
                <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-indigo-400">
                  <Settings className="w-4 h-4" />
                </div>
                <span className="font-semibold text-xs">Help & Support Centre</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
export default MobileNav;

