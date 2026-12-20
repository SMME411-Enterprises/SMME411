// src/components/verification/verify-page/ShareAndDownloadBar.tsx
//
// Extracted from VerifyPage.tsx -- see SearchPanel.tsx for context on
// this split. Covers the "Showcase Trust Level" social-share buttons,
// the certificate download/share action bar, and the result footer.
// All real file generation (downloadCertificateSVG,
// handleDownloadMilestoneReport, generateAndDownloadStorefrontQrPoster)
// and link handling (handleCopyLink/handleShareCertificate) stay in
// the parent as callbacks; this is pure presentation.
import React from 'react';
import { Check, Copy, Mail, Share2, QrCode, Download } from 'lucide-react';
import { VerifiedResult } from './types';

interface ShareAndDownloadBarProps {
  result: VerifiedResult;
  shareCopied: boolean;
  shareSupported: boolean;
  onCopyLink: (url: string) => void;
  onShareCertificate: () => void;
  onDownloadStorefrontQr: () => void;
  onDownloadCertificateSvg: () => void;
  onDownloadMilestoneReport: () => void;
}

export function ShareAndDownloadBar({
  result,
  shareCopied,
  shareSupported,
  onCopyLink,
  onShareCertificate,
  onDownloadStorefrontQr,
  onDownloadCertificateSvg,
  onDownloadMilestoneReport
}: ShareAndDownloadBarProps) {
  const verifyUrl = `${window.location.origin}/verify/${result.verificationId}`;
  const shareMessage = `Trust compliance verified: ${result.businessName} has been vetted by SMME411 Trust Network with a Trust Score of ${result.trustScore} pts. View official certificate: ${verifyUrl}`;
  const emailSubject = `Verified Compliance Certificate: ${result.businessName}`;
  const emailBody = `Please find the verified business compliance certificate and Trust Score details for ${result.businessName} on the SMME411 Trust Network.\n\nBusiness Name: ${result.businessName}\nTrust Score: ${result.trustScore} PTS\nVerification Link: ${verifyUrl}\n\nThis verification is secured and updated in real-time via the SMME411 public ledger.`;

  return (
    <>
      {/* Social Showcase Trust Level Buttons */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
        <div className="space-y-1 text-left">
          <span className="text-[10px] font-mono text-indigo-400 font-extrabold uppercase tracking-widest block">Showcase Trust Level</span>
          <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
            Instantly broadcast your verified trust score and certification badge to partners, customers, and investors.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          <a
            href={`https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/30 hover:border-[#25D366] text-[#25D366] font-mono font-bold py-2 px-3 rounded-xl text-[10px] tracking-wider uppercase transition-all duration-300 cursor-pointer shadow-md active:scale-95"
            title="Share Certificate on WhatsApp"
          >
            <span>💬 WhatsApp</span>
          </a>
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verifyUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 bg-[#0A66C2]/15 hover:bg-[#0A66C2]/25 border border-[#0A66C2]/30 hover:border-[#0A66C2] text-[#0A66C2] font-mono font-bold py-2 px-3 rounded-xl text-[10px] tracking-wider uppercase transition-all duration-300 cursor-pointer shadow-md active:scale-95"
            title="Share Certificate on LinkedIn"
          >
            <span>🔗 LinkedIn</span>
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Trust compliance verified: ${result.businessName} has been vetted by SMME411 Trust Network with a Trust Score of ${result.trustScore} pts. View official certificate:`)}&url=${encodeURIComponent(verifyUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 bg-[#1DA1F2]/15 hover:bg-[#1DA1F2]/25 border border-[#1DA1F2]/30 hover:border-[#1DA1F2] text-[#1DA1F2] font-mono font-bold py-2 px-3 rounded-xl text-[10px] tracking-wider uppercase transition-all duration-300 cursor-pointer shadow-md active:scale-95"
            title="Share Certificate on X / Twitter"
          >
            <span>𝕏 Twitter</span>
          </a>
          <a
            href={`mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`}
            className="flex items-center gap-1.5 bg-[#ea4335]/15 hover:bg-[#ea4335]/25 border border-[#ea4335]/30 hover:border-[#ea4335] text-[#ea4335] font-mono font-bold py-2 px-3 rounded-xl text-[10px] tracking-wider uppercase transition-all duration-300 cursor-pointer shadow-md active:scale-95"
            title="Share Certificate via Email"
          >
            <span>📧 Email</span>
          </a>
        </div>
      </div>

      {/* Certificate Download & Share Action Bar */}
      <div className="flex flex-col sm:flex-row justify-end items-center gap-3 pt-3 border-t border-slate-800/80">
        <button
          type="button"
          id="btn-copy-verification-link"
          onClick={() => onCopyLink(verifyUrl)}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-slate-100 font-mono font-bold py-2.5 px-5 rounded-2xl text-[10px] tracking-wider uppercase transition-all cursor-pointer shadow-lg active:scale-95 border border-slate-800"
          title="Copy certificate verification link to clipboard"
        >
          {shareCopied ? (
            <>
              <Check size={14} className="text-emerald-300" /> Copied Link
            </>
          ) : (
            <>
              <Copy size={14} className="text-indigo-300" /> Copy Link
            </>
          )}
        </button>

        <a
          id="btn-share-via-email"
          href={`mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#ea4335]/15 hover:bg-[#ea4335]/25 border border-[#ea4335]/30 hover:border-[#ea4335] text-[#ea4335] font-mono font-bold py-2.5 px-5 rounded-2xl text-[10px] tracking-wider uppercase transition-all cursor-pointer shadow-lg active:scale-95 text-center"
          title="Share certificate verification link via Email"
        >
          <Mail size={14} className="text-[#ea4335]" /> Share via Email
        </a>

        {shareSupported && (
          <button
            type="button"
            id="btn-share-certificate"
            onClick={onShareCertificate}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 hover:text-white text-white font-mono font-bold py-2.5 px-5 rounded-2xl text-[10px] tracking-wider uppercase transition-all cursor-pointer shadow-lg shadow-indigo-600/10 active:scale-95 border border-indigo-500/20"
            title="Share this certificate with native device share dialog"
          >
            <Share2 size={14} className="text-indigo-200" /> Share Certificate
          </button>
        )}
        <button
          type="button"
          id="btn-download-storefront-qr-poster"
          onClick={onDownloadStorefrontQr}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 hover:text-white text-white font-mono font-bold py-2.5 px-5 rounded-2xl text-[10px] tracking-wider uppercase transition-all cursor-pointer shadow-lg shadow-amber-600/10 active:scale-95 border border-amber-500/30"
          title="Generate and download printable Storefront Window QR Poster (PNG)"
        >
          <QrCode size={14} className="text-amber-200" /> Storefront QR (PNG)
        </button>
        <button
          type="button"
          id="btn-download-certificate"
          onClick={onDownloadCertificateSvg}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 hover:text-slate-100 text-slate-100 font-mono font-bold py-2.5 px-5 rounded-2xl text-[10px] tracking-wider uppercase transition-all cursor-pointer shadow-lg shadow-slate-600/10 active:scale-95 border border-slate-700/50"
          title="Download official compliance certificate as SVG document"
        >
          <Download size={14} className="text-slate-300" /> SVG Certificate
        </button>
        <button
          type="button"
          id="btn-download-milestone-report"
          onClick={onDownloadMilestoneReport}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 hover:text-white text-white font-mono font-bold py-2.5 px-5 rounded-2xl text-[10px] tracking-wider uppercase transition-all cursor-pointer shadow-lg shadow-emerald-600/10 active:scale-95 border border-emerald-500/20"
          title="Download verified enterprise growth timeline and milestone pathway as PDF"
        >
          <Download size={14} className="text-emerald-200" /> Milestone Report (PDF)
        </button>
      </div>

      <div className="result-footer border-t border-slate-800/55 pt-4 text-center font-mono text-[10px] text-slate-500 flex flex-col sm:flex-row justify-between items-center gap-2">
        <p>Verified securely by SMME411 Trust Infrastructure</p>
        <p className="timestamp">{new Date().toLocaleString()}</p>
      </div>
    </>
  );
}
