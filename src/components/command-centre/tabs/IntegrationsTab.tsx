import React from 'react';
import { IntegrationCard } from '@/components/command-centre/IntegrationCard';
import { CustomizationPanel } from '@/components/command-centre/CustomizationPanel';
import { DataExport } from '@/components/command-centre/DataExport';

export function IntegrationsTab({ project }: { project: string }) {
  const integrations = [
    { id: 'whatsapp', name: 'WhatsApp Business API (Meta Cloud)', status: 'connected', icon: '📱', description: 'Real-time two-way communication, OTP verification, and bot interactions' },
    { id: 'calendar', name: 'Google Workspace Calendar', status: 'connected', icon: '📅', description: 'Synchronize merchant field audits, director meetings, and renewal events' },
    { id: 'drive', name: 'Google Cloud & Supabase Storage', status: 'connected', icon: '📁', description: 'Encrypted document vault for CIPC, B-BBEE, and tax clearance certificates' },
    { id: 'kazang', name: 'Kazang VAS Gateway', status: 'connected', icon: '⚡', description: 'Airtime, prepaid electricity, and bill payments for spaza merchants' },
    { id: 'payments', name: 'PayFast / Ozow / Yoco API', status: 'connected', icon: '💳', description: 'South African card, instant EFT, and voucher payment processing' },
    { id: 'slack', name: 'Slack & Discord Webhooks', status: 'available', icon: '💬', description: 'Real-time server exceptions and high-priority fraud alerts' },
    { id: 'zapier', name: 'Zapier / Make.com Pipelines', status: 'available', icon: '🔄', description: 'Automated CRM sync, lead enrichment, and email newsletters' }
  ];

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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {integrations.map(integration => (
            <IntegrationCard key={integration.id} integration={integration} />
          ))}
        </div>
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
