// src/components/admin/ObsidianAdminHub.tsx
import React, { useState } from 'react';
import { useAuth } from '../../lib/AuthContext';
import { ObsidianHub } from '../obsidian/ObsidianHub';
import { ShieldCheck, Lock, Unlock, ShieldAlert, Sparkles, AlertCircle, Layers, CheckCircle } from 'lucide-react';
import { api } from '../../lib/api/APIClient';
import type { LaunchChecklistGroup } from '../../lib/launch-readiness';
import type { Instance } from '../../lib/white-label/white-label-platform';

export function ObsidianAdminHub() {
  const { user } = useAuth();
  // user.role comes from the real profiles table now (AuthContext.tsx),
  // which a signed-up user can never self-elevate -- this used to also
  // accept two hardcoded ids ('admin1'/'admin2') or role 'funder' via a
  // fallback path, and separately tried the unrelated localStorage-backed
  // CommandCentreAuth system (keyed by username, not a Supabase user id,
  // so passing user.id there could never actually match anything).
  const isAuthorized = user?.role === 'admin';
  const [activeTab, setActiveTab] = useState<'control' | 'interface'>('control');

  if (!isAuthorized) {
    return (
      <div className="max-w-md mx-auto my-12 bg-slate-900 rounded-3xl border border-rose-900/40 p-8 shadow-xl text-center space-y-5 animate-fade-in">
        <div className="w-14 h-14 bg-rose-950/40 rounded-2xl flex items-center justify-center mx-auto text-rose-400">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-black text-slate-100">Administrative Access Required</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            The Obsidian Knowledge base connector targets local first physical directories (<code className="bg-slate-800 px-1 py-0.5 rounded font-mono text-indigo-400 light:text-indigo-600">127.0.0.1:27124</code>) mapped on developer workstations. Security controls restrict this tool to directors or system managers.
          </p>
        </div>
        <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-800 text-left text-[11px] text-slate-300 space-y-1">
          <span className="font-bold text-slate-100 block">How to gain access:</span>
          <span>Contact an administrator to grant your account (<strong className="font-mono text-slate-100">{user?.email || 'Guest user'}</strong>) authorized CommandCentre attributes.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-slate-100">

      {/* ADMIN HUB CONTROL PANEL PANEL BAR */}
      <div className="bg-indigo-900/10 border border-indigo-200/20 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-left">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-600 rounded-xl text-white">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-100 font-mono">Verified Admin Session Active</h4>
            <p className="text-[11px] text-slate-400">Authorized as: <strong className="text-slate-300">{user?.name || 'Director Admin'}</strong></p>
          </div>
        </div>

        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 select-none">
          <button
            onClick={() => setActiveTab('control')}
            className={`px-3 py-1.5 text-xxs font-extrabold uppercase rounded-lg transition-all ${
              activeTab === 'control' ? 'bg-[#006A4E] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            📋 Admin Controls
          </button>
          <button
            onClick={() => setActiveTab('interface')}
            className={`px-3 py-1.5 text-xxs font-extrabold uppercase rounded-lg transition-all ${
              activeTab === 'interface' ? 'bg-[#006A4E] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            💡 Interactive Vault
          </button>
        </div>
      </div>

      {activeTab === 'control' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
          <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 space-y-4">
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-widest flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" /> Compliance Document Generator
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Compile verified digital footprints into standardized markdown compliance records. These can be shared directly with funders or downloaded for legal validation audits.
            </p>
            <div className="pt-2">
              <button
                onClick={() => alert('This generator isn\'t wired up yet -- no document is produced and nothing is exported.')}
                className="bg-slate-700 hover:bg-slate-600 active:scale-95 text-slate-200 text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm"
              >
                📄 Generate Compliance Document
              </button>
            </div>
          </div>

          <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 space-y-4">
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-widest flex items-center gap-2">
              📋 Agent Prompt Manager (Obsidian Templates)
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Refine the system instructions, system prompts, and context layouts fed directly to the active Gemini agents. Updates sync with the local vault immediately.
            </p>
            <div className="pt-2">
              <button
                onClick={() => alert('This sync isn\'t wired up yet -- agent prompts live in source code and aren\'t editable from here.')}
                className="bg-slate-700 hover:bg-slate-600 active:scale-95 text-slate-200 text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm"
              >
                📝 Update Agent Prompts
              </button>
            </div>
          </div>

          <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 space-y-4">
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-widest flex items-center gap-2">
              📊 Knowledge Base Health Stats
            </h3>
            {/* The Obsidian vault only exists on whichever device has a
                local vault open and the Local REST API plugin running --
                there is no admin API that can count its documents or know
                when it last synced. This used to show a flat "127" and
                "Today 14:32" on every load, for every admin, regardless of
                whether any vault was even connected. */}
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 block font-mono">Total Documents</span>
                <strong className="text-lg font-mono text-slate-500">Not tracked</strong>
              </div>
              <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 block font-mono">Last Synchronized</span>
                <strong className="text-xs font-mono text-slate-500">Not tracked</strong>
              </div>
            </div>
            <p className="text-[10px] text-slate-500 leading-relaxed">
              No admin-facing API can see a document count or sync time for a vault that only exists on a local device.
            </p>
          </div>

          <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 space-y-4">
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-widest flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400 light:text-emerald-600" /> White-Label Enterprise Deployer
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Provision a customized enterprise portal instance for an enterprise sponsor using the white-label platform engine. Creates a real record -- not a demo.
            </p>
            <div className="pt-2">
              <button
                onClick={async () => {
                  const name = window.prompt('Enterprise portal name (e.g. "Acme Bank SMME Portal"):');
                  if (!name) return;
                  const brand = window.prompt('Sponsor brand name:');
                  if (!brand) return;
                  try {
                    const res = await api.post<{ success: boolean; instance: Instance }>('/command-centre/white-label/instances', { name, brand });
                    alert(`✅ White-label instance provisioned!\nInstance ID: ${res.instance.id}\nDomain: ${res.instance.domain || '(not set)'}`);
                  } catch (err: any) {
                    alert(`Could not provision instance: ${err?.message || 'Unknown error'}`);
                  }
                }}
                className="bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
              >
                🏢 Provision White-Label Tenant
              </button>
            </div>
          </div>

          <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 space-y-4">
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-widest flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-indigo-400 light:text-indigo-600" /> Launch Readiness Audit
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Verify platform release checks across security, database backup routines, rate limiters, and performance metrics.
            </p>
            <div className="pt-2">
              <button
                onClick={async () => {
                  try {
                    const res = await api.get<{ success: boolean; checklist: Record<string, LaunchChecklistGroup> }>('/command-centre/launch-readiness');
                    const categories = Object.keys(res.checklist);
                    const lines = categories.map((c) => {
                      const group = res.checklist[c];
                      const label = group.status === 'ready' ? 'READY' : 'IN PROGRESS';
                      if (group.status === 'ready') return `• ${c.toUpperCase()}: ${label}`;
                      const missing = group.items.filter((i) => !i.verified).map((i) => i.name).join(', ');
                      return `• ${c.toUpperCase()}: ${label} -- missing: ${missing}`;
                    });
                    alert(`🚀 Launch Readiness System Status (real, server-checked):\n${lines.join('\n')}`);
                  } catch (err: any) {
                    alert(`Could not load launch readiness checklist: ${err?.message || 'Unknown error'}`);
                  }
                }}
                className="bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer"
              >
                🚀 Audit Launch Checklist
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'interface' && (
        <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800">
          <ObsidianHub />
        </div>
      )}

    </div>
  );
}
