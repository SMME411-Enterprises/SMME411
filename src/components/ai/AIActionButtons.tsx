// src/components/ai/AIActionButtons.tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  Award, 
  Globe, 
  Send, 
  Coins, 
  TrendingUp, 
  CreditCard, 
  ShoppingCart, 
  Store, 
  ArrowRight,
  FileText
} from 'lucide-react';

export interface ActionItem {
  id: string;
  label: string;
  target: string; // route or tab name e.g. 'verification', 'certificate', 'directory', 'trust', 'funding', 'whatsapp', 'spaza'
  icon?: string;
  color?: string;
  description?: string;
}

interface AIActionButtonsProps {
  actions?: ActionItem[];
  onExecuteAction?: (target: string) => void;
  className?: string;
}

export function AIActionButtons({ actions, onExecuteAction, className = '' }: AIActionButtonsProps) {
  const navigate = useNavigate();

  // Fallback actions if none provided
  const defaultActions: ActionItem[] = [
    { id: 'act-1', label: 'Verify Identity & CIPC', target: 'verification', icon: 'ShieldCheck', color: 'emerald', description: 'Gain +150 Trust Score points' },
    { id: 'act-2', label: 'Generate Official Certificate', target: 'certificate', icon: 'Award', color: 'amber', description: 'Download QR-certified PDF badge' },
    { id: 'act-3', label: 'View Public Directory Profile', target: 'directory', icon: 'Globe', color: 'indigo', description: 'Showcase business to local buyers' },
    { id: 'act-4', label: 'Launch WhatsApp Broadcast', target: 'whatsapp', icon: 'Send', color: 'emerald', description: 'Engage customers via zero-data SMS/WhatsApp' },
  ];

  const itemsToRender = actions && actions.length > 0 ? actions : defaultActions;

  const handleActionClick = (target: string) => {
    if (onExecuteAction) {
      onExecuteAction(target);
      return;
    }

    // Default router navigation mapping
    switch (target) {
      case 'verification':
      case 'verify':
        navigate('/verify');
        break;
      case 'certificate':
      case 'cert':
        navigate('/certificate');
        break;
      case 'directory':
      case 'marketplace':
        navigate('/directory');
        break;
      case 'whatsapp':
      case 'broadcast':
        navigate('/whatsapp');
        break;
      case 'trust':
      case 'trust-score':
        navigate('/trust');
        break;
      case 'funding':
      case 'grants':
        navigate('/funding');
        break;
      case 'spaza':
      case 'ledger':
        navigate('/spaza');
        break;
      case 'dashboard':
      default:
        navigate('/');
        break;
    }
  };

  const getIcon = (iconName?: string) => {
    switch (iconName) {
      case 'ShieldCheck': return ShieldCheck;
      case 'Award': return Award;
      case 'Globe': return Globe;
      case 'Send': return Send;
      case 'Coins': return Coins;
      case 'TrendingUp': return TrendingUp;
      case 'CreditCard': return CreditCard;
      case 'ShoppingCart': return ShoppingCart;
      case 'Store': return Store;
      case 'FileText': return FileText;
      default: return ArrowRight;
    }
  };

  return (
    <div className={`mt-3 pt-3 border-t border-slate-800/80 space-y-2 ${className}`}>
      <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-400">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Concrete AI Next Actions
        </span>
        <span className="text-slate-500 text-[9px] font-sans font-normal">Click to execute directly</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {itemsToRender.map((action) => {
          const IconComponent = getIcon(action.icon);
          return (
            <button
              key={action.id}
              onClick={() => handleActionClick(action.target)}
              className="flex items-center justify-between p-2.5 bg-slate-950/80 hover:bg-slate-800/90 border border-indigo-500/30 hover:border-indigo-400 rounded-xl text-left transition-all cursor-pointer group shadow-sm hover:shadow-indigo-500/10"
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-colors shrink-0">
                  <IconComponent className="w-3.5 h-3.5" />
                </div>
                <div className="truncate">
                  <div className="text-xs font-bold text-slate-200 group-hover:text-slate-100 truncate">
                    {action.label}
                  </div>
                  {action.description && (
                    <div className="text-[10px] text-slate-400 font-sans truncate">
                      {action.description}
                    </div>
                  )}
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-300 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default AIActionButtons;
