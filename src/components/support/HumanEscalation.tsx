import React, { useState } from 'react';
import { ShieldAlert, HelpCircle, MessageSquare, Phone, CheckCircle2, UserCheck, Play, Send, RefreshCw } from 'lucide-react';
import { SLAContract } from '../../types';

interface HumanEscalationProps {
  contracts: SLAContract[];
  onEscalateSLA: (id: string, reason: string) => void;
}

export default function HumanEscalation({ contracts, onEscalateSLA }: HumanEscalationProps) {
  const [escalateSlaId, setEscalateSlaId] = useState('');
  const [escalateReason, setEscalateReason] = useState('');
  const [successMsg, setSuccessMsg] = useState(false);

  // Avatar states
  const [avatarMessage, setAvatarMessage] = useState('Welcome! I am Thabile, your municipal assistance agent. How can I help resolve your trade concern?');
  const [userInput, setUserInput] = useState('');
  const [avatarVideoPlaying, setAvatarVideoPlaying] = useState(false);

  const handleEscalateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!escalateSlaId || !escalateReason.trim()) return;

    onEscalateSLA(escalateSlaId, escalateReason);
    setSuccessMsg(true);
    setEscalateReason('');
    setEscalateSlaId('');

    setTimeout(() => {
      setSuccessMsg(false);
    }, 3000);
  };

  const triggerAvatarSpeak = () => {
    setAvatarVideoPlaying(true);
    setAvatarMessage("Generating video avatar stream. 'Hello Lwazi, I have analyzed your Gugulethu Spaza SLA violation. Connecting directly with Tiger Brands regional managers to resolve. Status is updated to escalated on municipal ledger.'");
    setTimeout(() => {
      setAvatarVideoPlaying(false);
    }, 4000);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in" id="human-escalation-panel">
      
      {/* LEFT COLUMN: SLA CONTRACT ESCALATION */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <ShieldAlert className="w-5 h-5 text-rose-500 animate-pulse" />
          <div>
            <h3 className="font-extrabold text-white text-base">Human SLA Escalation Center</h3>
            <p className="text-xxs text-slate-400">Escalate partner SLA defaults directly to municipal retail regulators</p>
          </div>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed font-sans">
          Are wholesalers violating bulk price caps or delaying delivery times? File a direct dispute ledger entry to initiate a cooperative mediation process.
        </p>

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xxs p-3 rounded-lg font-bold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> SLA contract escalated successfully. Municipal mediators notified.
          </div>
        )}

        <form onSubmit={handleEscalateSubmit} className="space-y-3 pt-1">
          <div>
            <label className="block text-xxs text-slate-400 mb-1">Select Defaulting Partner Contract</label>
            <select
              required
              value={escalateSlaId}
              onChange={e => setEscalateSlaId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-100"
            >
              <option value="">-- Choose active SLA contract --</option>
              {contracts.map(c => (
                <option key={c.id} value={c.id}>
                  {c.partnerName} ({c.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xxs text-slate-400 mb-1">Breach Parameter Dispute & Reason</label>
            <textarea
              required
              rows={2}
              value={escalateReason}
              onChange={e => setEscalateReason(e.target.value)}
              placeholder="e.g. Supplier failed on-time delivery metric twice. Caused empty shelf stock for Maize meal."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-2 px-3 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-md shadow-rose-500/10"
          >
            🔥 File Official SLA Escalation Claim
          </button>
        </form>
      </div>

      {/* RIGHT COLUMN: AI VIDEO AVATAR & SUPPORT COMPONENT */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <UserCheck className="w-5 h-5 text-emerald-400" />
          <div>
            <h3 className="font-extrabold text-white text-base">Virtual Municipal Assistant</h3>
            <p className="text-xxs text-slate-400">Generate on-demand visual status feedback with live video agents</p>
          </div>
        </div>

        {/* REPLICATING A VIDEO CELL GENERATION SCREEN */}
        <div className="relative bg-slate-950 aspect-video rounded-xl border border-slate-850 overflow-hidden flex items-center justify-center" id="avatar-video-screen">
          
          {/* Avatar visual proxy */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-slate-950 flex flex-col justify-end p-4">
            <span className="text-[9px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 px-2 py-0.5 rounded-full uppercase tracking-wider font-extrabold w-max">
              Agent Thabile live
            </span>
          </div>

          {avatarVideoPlaying ? (
            <div className="z-10 text-center space-y-2">
              <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin mx-auto" />
              <span className="text-[10px] text-emerald-400 font-bold tracking-widest uppercase block animate-pulse">Streaming Generated Video Frame...</span>
            </div>
          ) : (
            <button
              onClick={triggerAvatarSpeak}
              className="z-10 bg-blue-600 hover:bg-blue-500 text-white p-4 rounded-full shadow-lg shadow-blue-500/20 flex items-center justify-center transition-all hover:scale-105 active:scale-95"
            >
              <Play className="w-6 h-6 fill-white ml-0.5" />
            </button>
          )}
        </div>

        <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 text-xxs leading-relaxed font-mono text-slate-300">
          🎙️ "{avatarMessage}"
        </div>

        <form onSubmit={(e) => { e.preventDefault(); setUserInput(''); triggerAvatarSpeak(); }} className="flex gap-2">
          <input
            type="text"
            value={userInput}
            onChange={e => setUserInput(e.target.value)}
            placeholder="Type your claim or ask Thabile about permit statuses..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-250 placeholder-slate-505"
          />
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 rounded-lg text-xs font-bold shadow transition-all active:scale-95 flex items-center justify-center shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

    </div>
  );
}
