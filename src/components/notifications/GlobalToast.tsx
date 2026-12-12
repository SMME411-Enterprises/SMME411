import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { SyncPendingToast } from '../offline/SyncPendingToast';

export interface ToastMessage {
  id: string;
  title: string;
  desc: string;
  type: 'success' | 'alert' | 'error' | 'info';
  duration?: number;
}

export function triggerGlobalToast(
  title: string, 
  desc: string, 
  type: 'success' | 'alert' | 'error' | 'info' = 'success', 
  duration = 4000
) {
  const event = new CustomEvent('toast_notification', {
    detail: { title, desc, type, duration }
  });
  window.dispatchEvent(event);
}

export function GlobalToastContainer() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const handleToast = (e: Event) => {
      const customEvent = e as CustomEvent<{ title: string; desc: string; type?: string; duration?: number }>;
      if (!customEvent.detail) return;
      
      const { title, desc, type = 'success', duration = 4000 } = customEvent.detail;
      const id = `toast-${Date.now()}-${Math.random()}`;
      
      let mappedType: 'success' | 'alert' | 'error' | 'info' = 'success';
      if (type === 'error' || type === 'danger' || type === 'critical') {
        mappedType = 'error';
      } else if (type === 'alert' || type === 'warning') {
        mappedType = 'alert';
      } else if (type === 'info') {
        mappedType = 'info';
      }

      const newToast: ToastMessage = {
        id,
        title,
        desc,
        type: mappedType,
        duration
      };

      setToasts((prev) => [...prev, newToast]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    };

    window.addEventListener('toast_notification', handleToast);
    return () => {
      window.removeEventListener('toast_notification', handleToast);
    };
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => {
          const isSuccess = toast.type === 'success';
          const isError = toast.type === 'error';
          const isAlert = toast.type === 'alert';
          
          let bgColor = 'bg-slate-900/95';
          let borderColor = 'border-slate-800';
          let iconColor = 'text-indigo-400';
          let Icon = Info;

          if (isSuccess) {
            bgColor = 'bg-slate-950/95';
            borderColor = 'border-emerald-500/30';
            iconColor = 'text-emerald-400';
            Icon = CheckCircle;
          } else if (isError) {
            bgColor = 'bg-slate-950/95';
            borderColor = 'border-rose-500/30';
            iconColor = 'text-rose-400';
            Icon = XCircle;
          } else if (isAlert) {
            bgColor = 'bg-slate-950/95';
            borderColor = 'border-amber-500/30';
            iconColor = 'text-amber-400';
            Icon = AlertTriangle;
          }

          return (
            <motion.div
              key={toast.id}
              layout
              role={isError || isAlert ? 'alert' : 'status'}
              aria-live={isError || isAlert ? 'assertive' : 'polite'}
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85, y: -20, transition: { duration: 0.15 } }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border ${borderColor} ${bgColor} shadow-2xl backdrop-blur-md`}
            >
              <div className={`p-1.5 rounded-xl bg-slate-900 ${iconColor} shrink-0`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-slate-100 tracking-tight">{toast.title}</h4>
                <p className="text-[10px] text-slate-400 leading-relaxed mt-0.5">{toast.desc}</p>
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-slate-500 hover:text-slate-300 p-1 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
