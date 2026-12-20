// src/components/verification/verify-page/WhatsAppSharePanel.tsx
//
// Extracted from VerifyPage.tsx -- see SearchPanel.tsx for context on
// this split. The interactive "share via WhatsApp" panel shown under
// the result header. The real POST /api/whatsapp/send-compliance call
// (handleSendWhatsApp) stays in the parent; this owns only the form.
import React from 'react';
import { X, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { VerifiedResult } from './types';

interface WhatsAppSharePanelProps {
  result: VerifiedResult;
  stageLabel: string;
  whatsappPhone: string;
  setWhatsappPhone: (value: string) => void;
  whatsappSending: boolean;
  whatsappSuccess: string | null;
  whatsappError: string | null;
  onSend: () => void;
  onClose: () => void;
}

export function WhatsAppSharePanel({
  result,
  stageLabel,
  whatsappPhone,
  setWhatsappPhone,
  whatsappSending,
  whatsappSuccess,
  whatsappError,
  onSend,
  onClose
}: WhatsAppSharePanelProps) {
  return (
    <div className="whatsapp-panel bg-slate-950/80 border border-[#25D366]/20 p-4 rounded-2xl animate-fade-in space-y-3.5 relative" id="whatsapp-verification-share-panel">
      <div className="flex items-center justify-between border-b border-slate-800/85 pb-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#25D366] animate-ping" />
          <h4 className="text-[11px] font-bold font-mono uppercase tracking-wider text-slate-200">WhatsApp Business API Gateway</h4>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-500 hover:text-slate-300 cursor-pointer p-0.5"
        >
          <X size={14} />
        </button>
      </div>

      <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
        Directly transmit a secure, pre-filled compliance confirmation message containing this official certificate link and Trust Score index to any WhatsApp recipient.
      </p>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-grow">
          <input
            type="tel"
            id="whatsapp-phone-input"
            value={whatsappPhone}
            onChange={(e) => setWhatsappPhone(e.target.value)}
            placeholder="e.g. +27821234567"
            className="w-full bg-slate-900 border border-slate-800 focus:border-[#25D366] text-slate-100 font-mono text-xs py-2 px-3.5 rounded-xl outline-none transition-all"
          />
          {whatsappPhone && (
            <span className="absolute right-3 top-2 text-[8px] font-mono text-[#25D366] font-bold uppercase">Ready</span>
          )}
        </div>

        <button
          type="button"
          onClick={onSend}
          disabled={whatsappSending}
          className="bg-[#25D366] hover:bg-[#20ba59] text-slate-950 font-mono font-bold py-2 px-5 rounded-xl text-[10px] tracking-wider uppercase transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 shrink-0 shadow-md shadow-[#25D366]/10"
        >
          {whatsappSending ? (
            <>
              <Loader2 size={12} className="animate-spin" />
              <span>Sending...</span>
            </>
          ) : (
            <span>Send Message</span>
          )}
        </button>
      </div>

      {whatsappError && (
        <div className="text-[9px] font-mono text-red-400 bg-red-950/15 border border-red-500/10 py-2 px-3 rounded-lg flex items-center gap-2">
          <AlertCircle size={12} className="text-red-500 shrink-0" />
          <span>{whatsappError}</span>
        </div>
      )}

      {whatsappSuccess && (
        <div className="text-[9px] font-mono text-emerald-400 bg-emerald-950/15 border border-emerald-500/10 py-2 px-3 rounded-lg flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <CheckCircle size={12} className="text-emerald-400 shrink-0" />
            <span className="font-bold">{whatsappSuccess}</span>
          </div>
          <div className="text-[8px] text-slate-400 bg-slate-900/60 p-2 rounded border border-slate-800/40">
            <div className="font-bold text-slate-300 mb-0.5 uppercase tracking-wider text-[7px] font-mono">Transmitted Copy:</div>
            <pre className="whitespace-pre-wrap font-mono text-[8px] text-slate-300 leading-tight">
              *SMME411 Compliance & Trust Network*
              {"\n\n"}Official Compliance Confirmation:
              {"\n"}Enterprise: *{result.businessName}*
              {"\n"}Verification ID: `{result.verificationId}`
              {"\n"}Trust Score Index: *{result.trustScore} PTS*
              {"\n"}Status: *ACTIVE / {stageLabel.toUpperCase()}*
              {"\n\n"}Verification level: {stageLabel}.
              {"\n\n"}Verify official certificate online at:
              {"\n"}{window.location.origin}/verify/{result.verificationId}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
