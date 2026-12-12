import { X } from 'lucide-react';
import { BankVerification } from '../verification/BankVerification';

interface BankAccountLinkModalProps {
  businessId: string;
  isOpen: boolean;
  onClose: () => void;
  onVerified: () => void;
}

export function BankAccountLinkModal({ businessId, isOpen, onClose, onVerified }: BankAccountLinkModalProps) {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl relative shadow-2xl overflow-y-auto max-h-[90vh]">
        <button 
          onClick={onClose} 
          className="absolute right-6 top-6 text-slate-400 hover:text-slate-100 transition-colors cursor-pointer z-10"
          id="close-bank-modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-1">
          <BankVerification 
            businessId={businessId} 
            onSuccess={() => {
              onVerified();
              setTimeout(() => {
                onClose();
              }, 1500);
            }} 
          />
        </div>
      </div>
    </div>
  );
}
