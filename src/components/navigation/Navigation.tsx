// src/components/navigation/Navigation.tsx
import React from 'react';
import { ConsolidatedNavigation } from './ConsolidatedNavigation';

export const NAVIGATION = [
  {
    section: 'Main',
    items: [
      { icon: '🏠', label: 'Dashboard', href: '/' },
      { icon: '📊', label: 'My Business', href: '/business' },
      { icon: '🛡️', label: 'Trust & Verification', href: '/trust' },
      { icon: '💰', label: 'Funding', href: '/funding' },
    ],
  },
  {
    section: 'Tools',
    items: [
      { icon: '📚', label: 'Learn', href: '/academy' },
      { icon: '📋', label: 'Directory', href: '/directory' },
      { icon: '🤝', label: 'Community', href: '/community' },
    ],
  },
  {
    section: 'Reports',
    items: [
      { icon: '📈', label: 'Reports', href: '/reports' },
      { icon: '📊', label: 'Impact', href: '/impact' },
    ],
  },
  {
    section: 'Settings',
    items: [
      { icon: '⚙️', label: 'Settings', href: '/settings' },
      { icon: '👤', label: 'Profile', href: '/profile' },
    ],
  },
];

interface NavigationSidebarProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
}

export function NavigationSidebar({ activeTab, onNavigate }: NavigationSidebarProps) {
  // Map simplified navigation labels to actual tab IDs
  const tabMapping: Record<string, string> = {
    'Dashboard': 'home',
    'My Business': 'health',
    'Trust & Verification': 'trust_centre',
    'Funding': 'funding',
    'Learn': 'academy',
    'Directory': 'directory_search',
    'Community': 'network',
    'Reports': 'ledger',
    'Impact': 'procure',
    'Settings': 'tiers',
    'Profile': 'home'
  };

  return (
    <div className="w-64 bg-slate-950 border-r border-slate-900 min-h-screen p-5 flex flex-col justify-between hidden lg:flex">
      <div className="space-y-6">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-black text-sm">
            411
          </div>
          <div>
            <span className="text-[10px] font-black tracking-widest text-indigo-400 block font-mono uppercase">SMME411</span>
            <span className="text-[9px] text-slate-500 block">Growth Console v2.0</span>
          </div>
        </div>

        <div className="space-y-4">
          {NAVIGATION.map((sec, secIdx) => (
            <div key={secIdx} className="space-y-1.5">
              <span className="text-[9px] font-mono font-black text-slate-600 uppercase tracking-widest block px-2">
                {sec.section}
              </span>
              <div className="space-y-0.5">
                {sec.items.map((item, itemIdx) => {
                  const targetTab = tabMapping[item.label] || 'home';
                  const isActive = activeTab === targetTab;
                  
                  return (
                    <button
                      key={itemIdx}
                      onClick={() => onNavigate(targetTab)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xxs font-bold transition-all text-left ${
                        isActive
                          ? 'bg-indigo-600 text-slate-950'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                      }`}
                    >
                      <span className="text-sm select-none">{item.icon}</span>
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl space-y-1.5">
        <span className="text-[8px] font-mono text-slate-500 block uppercase tracking-widest">Active System Connection</span>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
          <span className="text-[9px] font-mono text-slate-300">Secure Cluster Node 3000</span>
        </div>
      </div>
    </div>
  );
}
