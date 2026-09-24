import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { IntegrationCard, IntegrationItem } from '@/components/command-centre/IntegrationCard';
import { CustomizationPanel } from '@/components/command-centre/CustomizationPanel';
import { DataExport } from '@/components/command-centre/DataExport';
import { api } from '@/lib/api/APIClient';

const INTEGRATION_ICONS: Record<string, string> = {
  whatsapp: '📱',
  calendar: '📅',
  drive: '📁',
  kazang: '⚡',
  payments: '💳',
  slack: '💬',
  zapier: '🔄'
};

export function IntegrationsTab({ project }: { project: string }) {
  const [integrations, setIntegrations] = useState<IntegrationItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchStatus() {
      setLoading(true);
      setError(null);
      try {
        const result = await api.get<{ success: boolean; integrations: any[] }>('/command-centre/integrations/status');
        if (!cancelled && result.success) {
          setIntegrations(result.integrations.map(i => ({ ...i, icon: INTEGRATION_ICONS[i.id] || '🔗' })));
        }
      } catch (err) {
        if (!cancelled) setError('Could not reach the backend to check live integration status.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchStatus();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">🔗 Connected Ecosystem & Integrations</h2>
        <p className="text-xs text-slate-500">Connect SMME411 and Hipcastle Agency with South African banking, messaging, and cloud infrastructure</p>
      </div>

      {/* Connected Systems */}
      <div>
        <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-3">Active Integration Pipelines</h3>
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-slate-500 p-6">
            <Loader2 className="w-4 h-4 animate-spin" />
            Checking live integration status...
          </div>
        ) : error ? (
          <p className="text-xs text-rose-600 dark:text-rose-400 p-4">{error}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(integrations || []).map(integration => (
              <IntegrationCard key={integration.id} integration={integration} />
            ))}
          </div>
        )}
      </div>

      {/* Customization Panel */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200/80 dark:border-slate-800 p-6">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-4">⚙️ Platform Automation & Trigger Rules</h3>
        <CustomizationPanel project={project} />
      </div>

      {/* Data & Export */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200/80 dark:border-slate-800 p-6">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-4">📊 Data Extraction & Compliance Export</h3>
        <DataExport project={project} />
      </div>
    </div>
  );
}
