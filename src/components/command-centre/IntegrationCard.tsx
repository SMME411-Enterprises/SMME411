import React from 'react';
import { ExternalLink, CheckCircle2, AlertCircle, FlaskConical, MinusCircle } from 'lucide-react';
import { Card } from '../ui/Card';

export interface IntegrationItem {
  id: string;
  name: string;
  status: 'connected' | 'available' | 'not_configured' | 'not_implemented' | 'sandbox' | string;
  icon: string;
  description: string;
  detail?: string;
}

export interface IntegrationCardProps {
  integration: IntegrationItem;
}

const STATUS_STYLES: Record<string, { label: string; className: string; Icon: typeof CheckCircle2 }> = {
  connected: {
    label: 'connected',
    className: 'bg-emerald-950 text-emerald-300 light:bg-emerald-100 light:text-emerald-800',
    Icon: CheckCircle2
  },
  sandbox: {
    label: 'sandbox only',
    className: 'bg-amber-950 text-amber-300 light:bg-amber-100 light:text-amber-800',
    Icon: FlaskConical
  },
  not_configured: {
    label: 'not configured',
    className: 'bg-rose-950 text-rose-300 light:bg-rose-100 light:text-rose-800',
    Icon: AlertCircle
  },
  not_implemented: {
    label: 'not built',
    className: 'bg-slate-800 text-slate-400',
    Icon: MinusCircle
  },
  available: {
    label: 'available',
    className: 'bg-slate-800 text-slate-400',
    Icon: MinusCircle
  }
};

export function IntegrationCard({ integration }: IntegrationCardProps) {
  const style = STATUS_STYLES[integration.status] || STATUS_STYLES.available;
  const { Icon } = style;

  return (
    <Card radius="xl" padding="none" className="shadow-sm p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-3">
            <span className="text-2xl p-2 rounded-xl bg-slate-800 flex items-center justify-center">
              {integration.icon}
            </span>
            <div>
              <h4 className="text-xs font-bold text-slate-100">{integration.name}</h4>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded capitalize ${style.className}`}
              >
                <Icon className="w-3 h-3" />
                {style.label}
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400 mt-2">{integration.description}</p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
        <span className="truncate">{integration.detail || 'No status detail available'}</span>
        <span className="flex items-center gap-0.5 shrink-0">
          Docs & API Keys <ExternalLink className="w-3 h-3" />
        </span>
      </div>
    </Card>
  );
}
