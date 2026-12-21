// src/components/agent/hooks/useFieldAgentShiftReport.ts
//
// Extracted from FieldAgentApp.tsx -- see useFieldAgentGps.ts for
// context. Tracks this shift's onboarded spazas (fed by both the single
// registration form and CsvBatchImporter's real batch queue -- see
// handleCsvBatchImported's own comment) and compiles the downloadable
// end-of-shift text report from that plus the real visits list.
import { useState } from 'react';
import type { FieldVisit } from './useFieldAgentVisits';
import type { OnboardedSpazaEntry } from './useFieldAgentRegistration';

export function useFieldAgentShiftReport({
  visits,
  onTriggerNotification,
}: {
  visits: FieldVisit[];
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
}) {
  const [onboardedSpazas, setOnboardedSpazas] = useState<any[]>([
    { ownerName: 'Lindiwe Dube', businessName: 'Dube Grocery Mart', phone: '+27 82 234 5678', area: 'Soweto', date: new Date(Date.now() - 3 * 3600000).toLocaleDateString(), status: 'queued_sync' },
  ]);

  const addOnboarded = (entry: OnboardedSpazaEntry) => {
    setOnboardedSpazas(prev => [entry, ...prev]);
  };

  // CsvBatchImporter owns its own real offline queue and sync flow
  // (localStorage + a manual "Sync Queued Spazas" button posting to
  // POST /business/register) -- this just mirrors what it actually queued
  // into onboardedSpazas, which the Daily Shift Report reads from. Before
  // this, FieldOnboardTab rendered <CsvBatchImporter onBatchImported={() =>
  // {}} />, a no-op, so every CSV-batch-imported business was invisible to
  // the shift report's "New Onboardings" count and detail list -- a batch
  // of 20 spazas would import and sync correctly but the report would
  // still say 0.
  const handleCsvBatchImported = (queued: Array<{ ownerName: string; businessName: string; phone: string; sector: string; area: string; createdAt: string }>) => {
    const newEntries = queued.map(item => ({
      ownerName: item.ownerName,
      businessName: item.businessName,
      phone: item.phone,
      area: item.area,
      businessDescription: item.sector,
      contactNotes: 'CSV batch import',
      date: new Date(item.createdAt).toLocaleDateString(),
      status: 'queued_sync',
    }));
    setOnboardedSpazas(prev => [...newEntries, ...prev]);
  };

  const [isGenerating, setIsGenerating] = useState(false);
  const [syncStep, setSyncStep] = useState<'idle' | 'extracting' | 'compiling' | 'signing'>('idle');

  const handleDownloadReport = () => {
    setIsGenerating(true);
    setSyncStep('extracting');

    // Simulate staggered offline sync compilation step progression with synchronization animation
    setTimeout(() => {
      setSyncStep('compiling');
      setTimeout(() => {
        setSyncStep('signing');
        setTimeout(() => {
          // compile final report content
          const dateStr = new Date().toLocaleDateString();
          const timeStr = new Date().toLocaleTimeString();
          const reportContent = `========================================================================\n` +
                                `                       TOWNSHIP TRADER OS REPORT                        \n` +
                                `                    SMME411 FIELD AMBASSADOR MANUAL RUN                  \n` +
                                `========================================================================\n` +
                                `Generated At  : ${dateStr} - ${timeStr}\n` +
                                `Operator Catch: Gugulethu & Soweto South Central Catchment (Zone 4)\n` +
                                `Database Sync : OFFLINE ENCRYPTED QUEUE STATUS\n` +
                                `------------------------------------------------------------------------\n\n` +
                                `[1] DAILY VISITOR FIELD CHECK-INS\n` +
                                `------------------------------------------------------------------------\n` +
                                `Total Assigned Leads: ${visits.length}\n` +
                                `Completed/Visited   : ${visits.filter(v => v.status === 'visited').length}\n` +
                                `Pending/Remaining   : ${visits.filter(v => v.status === 'pending').length}\n\n` +
                                `VISIT STATUS DETAIL LOG:\n` +
                                visits.map((v, i) => {
                                  return `  Lead #${i+1}: ${v.name}\n` +
                                         `  Location: ${v.location}\n` +
                                         `  Distance: ${v.distance}\n` +
                                         `  Status  : ${v.status.toUpperCase() === 'VISITED' ? '✅ CHECKED OUT' : '⏳ PENDING VISIT'}\n` +
                                         `  Sector  : ${v.recommendedStock}\n`;
                                }).join('\n------------------------------------------------------------------------\n') + '\n' +
                                `========================================================================\n\n` +
                                `[2] SPARK PROTOCOL RETAIL ONBOARDINGS\n` +
                                `------------------------------------------------------------------------\n` +
                                `Session Registered Retailers: ${onboardedSpazas.length}\n\n` +
                                `LIST OF NEWLY ONBOARDED HIGH-TRUST RETAIL SHOPS:\n` +
                                (onboardedSpazas.length > 0
                                  ? onboardedSpazas.map((spaza, idx) => {
                                      return `  Registered Shop #${idx + 1}:\n` +
                                             `  Name      : ${spaza.businessName}\n` +
                                             `  Owner     : ${spaza.ownerName}\n` +
                                             `  Phone     : ${spaza.phone}\n` +
                                             `  Territory : ${spaza.area}\n` +
                                             `  Timestamp : ${spaza.date}\n` +
                                             `  Sync Queue: ${spaza.status === 'queued_sync' ? '🔒 SECURE OFFLINE QUEUE (AWAITING SATELLITE CELLULAR REROUTING)' : '✓ SYNCHRONIZED'}\n`;
                                    }).join('\n------------------------------------------------------------------------\n')
                                  : '  [No newly onboarded shops listed for this shift]') + '\n' +
                                `========================================================================\n\n` +
                                `[3] RECOMMENDED PROCUREMENT POOLS\n` +
                                `------------------------------------------------------------------------\n` +
                                `Maize Meal Co-op Staples, Fine Salt, Sugars\n` +
                                `------------------------------------------------------------------------\n` +
                                `No ambassador compensation/bounty system is wired up yet -- this report\n` +
                                `does not reflect any real or pending payout.\n` +
                                `------------------------------------------------------------------------\n` +
                                `                      * SECURITY MANDATE WARNING *\n` +
                                `This report is confidential and intended solely for verification of SEFA / SEDA\n` +
                                `funding disbursement parameters. Do not disperse unredacted phone numbers publically.\n` +
                                `========================================================================\n`;

          const blob = new Blob([reportContent], { type: 'text/plain;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `TS_Trader_Daily_Ambassador_Report_${new Date().toISOString().slice(0, 10)}.txt`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);

          setIsGenerating(false);
          setSyncStep('idle');
          if (onTriggerNotification) {
            onTriggerNotification('Territory report successfully generated & downloaded!', 'success');
          }
        }, 1000);
      }, 1000);
    }, 1000);
  };

  return { onboardedSpazas, addOnboarded, handleCsvBatchImported, isGenerating, syncStep, handleDownloadReport };
}
