import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, X } from 'lucide-react';

export interface BackButtonProps {
  /** Optional custom click handler. If omitted, uses navigate(-1) or fallback to `to` or '/' */
  onClick?: () => void;
  /** Optional target path to navigate to instead of history back. Defaults to history back with '/' fallback */
  to?: string;
  /** Label for the button. Defaults to 'Go Back' */
  label?: string;
  /** Additional CSS class names */
  className?: string;
  /** Variant style */
  variant?: 'default' | 'outline' | 'ghost' | 'subtle';
  /** Whether to show a 'Back to Home' shortcut alongside */
  showHome?: boolean;
  /** Whether to show a 'Close' (X) button alongside */
  showClose?: boolean;
  /** Optional title attribute */
  title?: string;
  /** HTML element id */
  id?: string;
}

export function BackButton({
  onClick,
  to,
  label = 'Go Back',
  className = '',
  variant = 'default',
  showHome = false,
  showClose = false,
  title = 'Go back to previous page',
  id = 'go-back-btn'
}: BackButtonProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onClick) {
      onClick();
      return;
    }
    if (to) {
      navigate(to);
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const handleHome = () => {
    navigate('/');
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'outline':
        return 'bg-transparent hover:bg-slate-800 text-slate-300 hover:text-slate-100 border border-slate-700/80';
      case 'ghost':
        return 'bg-transparent hover:bg-slate-800/60 text-slate-400 hover:text-slate-100 border border-transparent';
      case 'subtle':
        return 'bg-slate-900/60 hover:bg-slate-800 text-slate-300 hover:text-slate-100 border border-slate-800/60';
      case 'default':
      default:
        return 'bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-slate-100 border border-slate-800 shadow-md';
    }
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={handleBack}
        id={id}
        title={title}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-medium transition-all cursor-pointer active:scale-95 ${getVariantStyles()}`}
      >
        <ArrowLeft className="w-4 h-4 shrink-0 text-indigo-400" />
        <span>{label}</span>
      </button>

      {showHome && (
        <button
          type="button"
          onClick={handleHome}
          id={`${id}-home`}
          title="Back to Home"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-100 rounded-xl border border-slate-800 text-xs font-mono transition-all cursor-pointer shadow-md"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Home</span>
        </button>
      )}

      {showClose && (
        <button
          type="button"
          onClick={handleHome}
          id={`${id}-close`}
          title="Close page"
          className="inline-flex items-center justify-center p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-100 rounded-full border border-slate-800 transition-all cursor-pointer shadow-md"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export default BackButton;
