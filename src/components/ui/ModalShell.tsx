// src/components/ui/ModalShell.tsx
//
// Shared modal overlay + panel. ~32 components hand-roll the same
// "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80
// backdrop-blur-md" overlay with a "bg-slate-900 border border-slate-800
// rounded-3xl ... shadow-2xl" panel inside it, with no shared wrapper to
// import. This is that wrapper -- it owns the overlay/panel chrome only;
// callers still render their own header/body/footer as children, since
// those vary too much (icon+title+badge, close button placement, etc.)
// to force into one rigid API without a visual regression somewhere.
import React from 'react';

type ModalMaxWidth = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';

interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: ModalMaxWidth;
  /** Extra classes for the inner panel (e.g. to override padding or add a border color). */
  panelClassName?: string;
  /** z-50 covers the overwhelming majority of modals; bump this only for a modal that must stack above another already-open one. */
  zIndex?: 50 | 150 | 160 | 170 | 200 | 220;
  /** Clicking the backdrop calls onClose. Defaults to true, matching the existing convention most modals follow. */
  closeOnBackdropClick?: boolean;
  id?: string;
}

const MAX_WIDTH_STYLES: Record<ModalMaxWidth, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
};

const Z_INDEX_STYLES: Record<50 | 150 | 160 | 170 | 200 | 220, string> = {
  50: 'z-50',
  150: 'z-[150]',
  160: 'z-[160]',
  170: 'z-[170]',
  200: 'z-[200]',
  220: 'z-[220]',
};

export function ModalShell({
  isOpen,
  onClose,
  children,
  maxWidth = 'lg',
  panelClassName = '',
  zIndex = 50,
  closeOnBackdropClick = true,
  id,
}: ModalShellProps) {
  if (!isOpen) return null;

  return (
    <div
      id={id}
      className={`fixed inset-0 ${Z_INDEX_STYLES[zIndex]} flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in`}
      onClick={closeOnBackdropClick ? onClose : undefined}
    >
      <div
        className={`bg-slate-900 border border-slate-800 rounded-3xl ${MAX_WIDTH_STYLES[maxWidth]} w-full max-h-[90vh] overflow-y-auto shadow-2xl relative ${panelClassName}`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export default ModalShell;
