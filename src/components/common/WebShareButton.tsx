import React, { useState } from 'react';
import { Share2, Check, Copy, MessageSquare, Mail, ExternalLink, QrCode } from 'lucide-react';

export interface WebShareButtonProps {
  title?: string;
  text?: string;
  url?: string;
  className?: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'compact' | 'whatsapp';
  onShareSuccess?: () => void;
  onOpenQR?: () => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

export function WebShareButton({
  title = 'Verified South African SMME Profile',
  text = 'Check out this verified South African business profile on SMME411:',
  url,
  className = '',
  variant = 'secondary',
  onShareSuccess,
  onOpenQR,
  triggerNotification
}: WebShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const [showFallbackMenu, setShowFallbackMenu] = useState(false);

  const getShareUrl = () => {
    if (url) return url;
    if (typeof window !== 'undefined') return window.location.href;
    return 'https://smme411.biz';
  };

  const handleNativeShare = async () => {
    const targetUrl = getShareUrl();
    const shareData = {
      title,
      text,
      url: targetUrl
    };

    if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        if (onShareSuccess) onShareSuccess();
        if (triggerNotification) {
          triggerNotification('Profile Shared ✓', 'Shared successfully via native device apps.', 'success');
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.warn('Native share failed, toggling fallback menu:', err);
          setShowFallbackMenu(true);
        }
      }
    } else {
      // Fallback for browsers / devices without native Web Share API
      setShowFallbackMenu(prev => !prev);
    }
  };

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    const targetUrl = getShareUrl();
    navigator.clipboard.writeText(targetUrl).then(() => {
      setCopied(true);
      setShowFallbackMenu(false);
      if (triggerNotification) {
        triggerNotification('Link Copied 📋', 'Business profile link copied to clipboard.', 'success');
      }
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const handleShareWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation();
    const targetUrl = getShareUrl();
    const message = `${text} ${targetUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    setShowFallbackMenu(false);
    if (onShareSuccess) onShareSuccess();
  };

  const handleShareEmail = (e: React.MouseEvent) => {
    e.stopPropagation();
    const targetUrl = getShareUrl();
    const subject = encodeURIComponent(title);
    const body = encodeURIComponent(`${text}\n\n${targetUrl}`);
    window.open(`mailto:?subject=${subject}&body=${body}`, '_self');
    setShowFallbackMenu(false);
  };

  // Base styling classes
  const VARIANT_CLASSES = {
    primary: 'bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500 shadow-lg shadow-indigo-600/20',
    secondary: 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-slate-100 border border-slate-800',
    outline: 'bg-transparent hover:bg-slate-900 text-slate-300 hover:text-slate-100 border border-slate-700',
    compact: 'p-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-slate-100 border border-slate-800 rounded-xl',
    whatsapp: 'bg-emerald-950/60 hover:bg-emerald-900/60 text-[#25D366] hover:text-white border border-emerald-500/40'
  };

  return (
    <div className="relative inline-block" id="web-share-button-container">
      <button
        onClick={handleNativeShare}
        className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold uppercase flex items-center gap-2 transition-all cursor-pointer active:scale-95 ${VARIANT_CLASSES[variant]} ${className}`}
        title="Share profile via mobile apps, WhatsApp, or email"
        id="web-share-native-button"
      >
        <Share2 className="w-3.5 h-3.5" />
        <span>{copied ? 'Copied Link ✓' : 'Share Profile'}</span>
      </button>

      {/* Fallback Menu for Desktop / Browsers without Web Share API */}
      {showFallbackMenu && (
        <div 
          className="absolute right-0 mt-2 w-56 p-2 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 space-y-1 text-xs font-mono"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-2 py-1 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">
            Share Options
          </div>

          <button
            onClick={handleCopyLink}
            className="w-full px-2.5 py-2 hover:bg-slate-800 text-slate-300 hover:text-slate-100 rounded-xl flex items-center gap-2 transition cursor-pointer text-left"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
            <span>{copied ? 'Link Copied ✓' : 'Copy Profile Link'}</span>
          </button>

          <button
            onClick={handleShareWhatsApp}
            className="w-full px-2.5 py-2 hover:bg-slate-800 text-[#25D366] rounded-xl flex items-center gap-2 transition cursor-pointer text-left"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
            <span>Share on WhatsApp</span>
          </button>

          <button
            onClick={handleShareEmail}
            className="w-full px-2.5 py-2 hover:bg-slate-800 text-slate-300 hover:text-slate-100 rounded-xl flex items-center gap-2 transition cursor-pointer text-left"
          >
            <Mail className="w-3.5 h-3.5 text-indigo-400" />
            <span>Share via Email</span>
          </button>

          {onOpenQR && (
            <button
              onClick={() => {
                setShowFallbackMenu(false);
                onOpenQR();
              }}
              className="w-full px-2.5 py-2 hover:bg-slate-800 text-emerald-400 rounded-xl flex items-center gap-2 transition cursor-pointer text-left"
            >
              <QrCode className="w-3.5 h-3.5 text-emerald-400" />
              <span>Show QR Code</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default WebShareButton;
