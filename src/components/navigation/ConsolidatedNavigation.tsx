import React, { useState } from 'react';
import { 
  Home, 
  Building2, 
  ShieldCheck, 
  Coins, 
  ShoppingBag, 
  GraduationCap, 
  Users, 
  FileText, 
  Award, 
  Settings, 
  Dna,
  User
} from 'lucide-react';

export const NAVIGATION = {
  // Primary - Always visible (max 7 items)
  primary: [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'business', label: 'My Business', icon: Building2 },
    { id: 'trust', label: 'Trust', icon: ShieldCheck },
    { id: 'funding', label: 'Funding', icon: Coins },
    { id: 'marketplace', label: 'Marketplace', icon: ShoppingBag },
    { id: 'learn', label: 'Learn', icon: GraduationCap },
    { id: 'community', label: 'Community', icon: Users },
  ],
  
  // Trust Module → Consolidated (Verification + Passport + Compliance)
  trust: {
    label: 'Trust',
    tabs: [
      { id: 'verification', label: 'Verification', icon: ShieldCheck },
      { id: 'passport', label: 'Business Passport', icon: FileText },
      { id: 'compliance', label: 'Compliance', icon: ShieldCheck },
      { id: 'certificates', label: 'Certificates', icon: Award },
    ],
  },
  
  // Business Module → Consolidated (Profile + DNA + Settings)
  business: {
    label: 'My Business',
    tabs: [
      { id: 'profile', label: 'Profile', icon: User },
      { id: 'dna', label: 'Business DNA', icon: Dna },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
};

// Consolidated Trust Journey
export const TRUST_JOURNEY = {
  steps: [
    { id: 'identity', label: 'Identity' },
    { id: 'verification', label: 'Verification' },
    { id: 'passport', label: 'Business Passport' },
    { id: 'trust-score', label: 'Trust Score' },
    { id: 'certificates', label: 'Certificates' },
  ],
};

export interface ConsolidatedNavigationProps {
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  activeSubTab?: string;
  onSubTabChange?: (subTabId: string) => void;
}

export function ConsolidatedNavigation({
  activeTab = 'home',
  onTabChange,
  activeSubTab,
  onSubTabChange
}: ConsolidatedNavigationProps) {
  const currentModule = activeTab === 'trust' ? NAVIGATION.trust : activeTab === 'business' ? NAVIGATION.business : null;

  return (
    <div className="w-full space-y-2 font-mono">
      {/* Primary Top Nav */}
      <nav className="flex items-center justify-between gap-1 bg-slate-900 border border-slate-800 p-2 rounded-2xl overflow-x-auto">
        {NAVIGATION.primary.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange?.(item.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Secondary Sub-tab Navigation for Consolidated Modules */}
      {currentModule && (
        <div className="flex items-center gap-2 bg-slate-950 p-1.5 border border-slate-800 rounded-xl overflow-x-auto">
          <span className="text-[10px] uppercase font-black text-slate-500 px-2 py-1">
            {currentModule.label}:
          </span>
          {currentModule.tabs.map((tab) => {
            const Icon = tab.icon;
            const isSubActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSubTabChange?.(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                  isSubActive
                    ? 'bg-slate-800 text-indigo-300 border border-indigo-500/40'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
