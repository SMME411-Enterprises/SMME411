// src/components/marketplace/BusinessAppsStore.tsx
import React, { useState } from 'react';
import { ShoppingBag, Box, Award, ShieldAlert, BadgeDollarSign, Code, Send, LayoutList, Puzzle, Check } from 'lucide-react';

export function BusinessAppsStore({ onTriggerNotification }: { onTriggerNotification?: (msg: string, type: 'success' | 'info') => void }) {
  const [activeTab, setActiveTab] = useState<'store' | 'developer'>('store');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  
  // App installation state
  const [installedApps, setInstalledApps] = useState<string[]>(['Spaza POS']);

  const categories = [
    'All',
    'Accounting & Tax',
    'Inventory Management',
    'Marketing & Sales',
    'HR & Payroll',
    'Logistics & Delivery',
    'AI Assistants',
    'Compliance & Legal'
  ];

  const apps = [
    { 
      id: 'app-pos', 
      name: 'Spaza POS', 
      tagline: 'Dual inventory + WhatsApp bookkeeping alignment.', 
      category: 'Inventory Management', 
      description: 'Automatically triggers automated re-order requests on WhatsApp whenever flour or paraffin drops below thresholds.', 
      tier: 'Free App (Tier 1)', 
      price: 'Free',
      rating: '4.8 ★'
    },
    { 
      id: 'app-vat', 
      name: 'VAT Calculator', 
      tagline: 'Seamless automated local tax compliance prep.', 
      category: 'Accounting & Tax', 
      description: 'Consolidates WhatsApp bookkeeping receipts into simplified SARS tax filing forms.', 
      tier: 'Included (Tier 2)', 
      price: 'R 49/month',
      rating: '4.5 ★'
    },
    { 
      id: 'app-broadcast', 
      name: 'WhatsApp Marketing', 
      tagline: 'Broadcast promotions directly to regular families.', 
      category: 'Marketing & Sales', 
      description: 'Auto-broadcasts weekly stock joint buyout discounts to mapped neighbors based on location.', 
      tier: 'Included (Tier 2)', 
      price: 'R 79/month',
      rating: '4.9 ★'
    },
    { 
      id: 'app-shedding', 
      name: 'Generator Optimization', 
      tagline: 'Keep cold beverages from spoiling.', 
      category: 'AI Assistants', 
      description: 'Reads local Eskom loadshedding schedule APIs and predicts battery charging peaks.', 
      tier: 'Premium App (Tier 3)', 
      price: 'R 120/month',
      rating: '4.7 ★'
    },
    { 
      id: 'app-logistics', 
      name: 'Supplier Rate Tracker', 
      tagline: 'Price comparison across 5 logistics carriers.', 
      category: 'Logistics & Delivery', 
      description: 'Cross-analyzes Metro Cash & Carry vs local wholesalers to fetch the cheapest daily delivery rates.', 
      tier: 'Free App (Tier 1)', 
      price: 'Free',
      rating: '4.6 ★'
    }
  ];

  const filteredApps = selectedCategory === 'All' 
    ? apps 
    : apps.filter(app => app.category === selectedCategory);

  const handleInstallApp = (appName: string) => {
    if (installedApps.includes(appName)) {
      setInstalledApps(prev => prev.filter(a => a !== appName));
      if (onTriggerNotification) {
        onTriggerNotification(`Uninstalled ${appName} successfully.`, 'info');
      }
    } else {
      setInstalledApps(prev => [...prev, appName]);
      if (onTriggerNotification) {
        onTriggerNotification(`Installed ${appName}! Data now synchronizes across core SMME411 ledger.`, 'success');
      }
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-850 rounded-3xl overflow-hidden shadow-2xl">
      {/* Visual Header */}
      <div className="bg-slate-950 p-6 border-b border-slate-850">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold text-white flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-indigo-400" />
              Business Apps Store
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              One-click digital plugin integration with your WhatsApp SMME411 ledger.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <button
              onClick={() => setActiveTab('store')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                activeTab === 'store' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-slate-350'
              }`}
            >
              Browse Apps
            </button>
            <button
              onClick={() => setActiveTab('developer')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                activeTab === 'developer' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-slate-350'
              }`}
            >
              <Code className="w-3.5 h-3.5 inline mr-1" />
              Developer Portal
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'store' ? (
        <div className="p-6 space-y-6">
          {/* Categories Horizontal Scroller */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none font-mono text-xs">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full whitespace-nowrap border transition-colors ${
                  selectedCategory === cat 
                    ? 'bg-indigo-950 text-indigo-300 border-indigo-500/50' 
                    : 'bg-slate-950 text-slate-400 border-transparent hover:border-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Grid Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredApps.map(app => {
              const isInstalled = installedApps.includes(app.name);
              return (
                <div key={app.id} className="bg-slate-950 border border-slate-850 p-5 rounded-2xl flex flex-col justify-between hover:border-slate-805 transition-all">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-mono tracking-wider bg-slate-900 px-2 py-0.5 rounded text-indigo-400">{app.category}</span>
                      <span className="text-xs font-mono text-amber-400 font-bold">{app.rating}</span>
                    </div>
                    <h4 className="text-base font-bold text-slate-100 mt-2">{app.name}</h4>
                    <p className="text-xs text-slate-400 font-medium italic">{app.tagline}</p>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-3">{app.description}</p>
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-900/60 font-mono text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-mono">{app.tier}</span>
                      <span className="text-sm font-bold text-slate-200">{app.price}</span>
                    </div>
                    <button
                      onClick={() => handleInstallApp(app.name)}
                      className={`px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-1.5 ${
                        isInstalled 
                          ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/40' 
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white'
                      }`}
                    >
                      {isInstalled ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Installed
                        </>
                      ) : (
                        'Install App'
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center font-mono text-xs">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-850/50">
              <span className="text-slate-500 block uppercase font-mono">Potential Base</span>
              <span className="text-lg font-bold text-indigo-400">10,000+ SMMEs</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-850/50">
              <span className="text-slate-500 block uppercase font-mono">Commission Split</span>
              <span className="text-lg font-bold text-emerald-400">70% Dev / 30% OS</span>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-850/50">
              <span className="text-slate-500 block uppercase font-mono">SDK Support</span>
              <span className="text-lg font-bold text-slate-300">Free Core APIs</span>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-850/60 p-5 rounded-2xl space-y-4">
            <h4 className="text-sm font-extrabold text-slate-200 uppercase font-mono flex items-center gap-2">
              <Puzzle className="w-4 h-4 text-indigo-400 animate-pulse" />
              Build for Township Commerce
            </h4>
            <p className="text-xs text-slate-450">
              Leverage the unique, secure Township Trader API. Connect to our SMS and WhatsApp routing backbones, sync location-guided stock pricing, and query offline customer trust metrics.
            </p>

            <ol className="text-xs text-slate-350 list-decimal pl-5 space-y-2 font-mono">
              <li>Register as certified merchant software engineer.</li>
              <li>Download the **SMME411 SDK plugin starter pack** (+ CIPC SARS hooks).</li>
              <li>Construct your app wrapper or specialized webhook integration channels.</li>
              <li>Submit for automatic sandboxed security code reviews (CIPC/Smile ID sandbox integration).</li>
              <li>Earn payout revenues straight to your direct settlement account.</li>
            </ol>
          </div>

          {/* Submission Mock Form */}
          <div className="bg-slate-950/50 p-5 border border-slate-850 rounded-2xl space-y-3">
            <h5 className="text-xs font-bold text-slate-200 font-mono">Register New App Draft</h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <input placeholder="Application Title (e.g. Spaza Logistics)" className="bg-slate-950 border border-slate-850 p-2 text-slate-200 rounded" />
              <select className="bg-slate-950 border border-slate-850 p-2 text-slate-200 rounded">
                <option>Accounting & Tax</option>
                <option>Logistics & Delivery</option>
                <option>AI Assistants</option>
              </select>
            </div>
            <textarea placeholder="Application capabilities description..." className="w-full h-16 bg-slate-950 border border-slate-850 p-2 text-slate-200 rounded text-xs" />
            <button
              onClick={() => {
                if (onTriggerNotification) {
                  onTriggerNotification("Draft application submitted for sandboxed security scoring review", "success");
                }
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-slate-800 transition-colors text-white text-xs font-semibold rounded font-mono flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" /> Submit App Draft
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
