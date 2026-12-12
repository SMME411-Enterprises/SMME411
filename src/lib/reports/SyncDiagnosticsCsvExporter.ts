// src/lib/reports/SyncDiagnosticsCsvExporter.ts
import { OfflineQueueItem, REJECTION_CODES } from '../offline-first';

/**
 * Escapes fields for RFC 4180 CSV compliance.
 */
function escapeCsvField(val: any): string {
  if (val === null || val === undefined) return '""';
  const str = String(val);
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

export interface SyncCsvExportOptions {
  fileNamePrefix?: string;
  filterStatus?: 'all' | 'failed' | 'pending' | 'synced';
}

/**
 * Generates and downloads an RFC-4180 compliant CSV of all offline queue registration records.
 */
export function exportSyncDiagnosticsCsv(
  records: OfflineQueueItem[],
  options: SyncCsvExportOptions = {}
): { totalExported: number; filename: string } {
  const { fileNamePrefix = 'SMME411_Sync_Diagnostics_Report', filterStatus = 'all' } = options;

  let targetRecords = records;
  if (filterStatus === 'failed') {
    targetRecords = records.filter(r => r.failed);
  } else if (filterStatus === 'pending') {
    targetRecords = records.filter(r => !r.synced && !r.failed);
  } else if (filterStatus === 'synced') {
    targetRecords = records.filter(r => r.synced);
  }

  const headers = [
    'Queue Record ID',
    'ISO Timestamp',
    'Formatted Date',
    'Action Type',
    'Status',
    'Business Name',
    'Owner / Director Name',
    'Contact Phone',
    'District / Area',
    'Business Category',
    'Trust Score',
    'Priority',
    'Retry Count',
    'Error Code',
    'Specific Error Message',
    'Error Resolution Guide',
    'Non-Retryable Flag'
  ];

  const rows = targetRecords.map(item => {
    const data = item.data || {};
    const d = new Date(item.timestamp);
    const formattedDate = isNaN(d.getTime()) ? item.timestamp : d.toLocaleString('en-ZA');

    let statusText = 'PENDING';
    if (item.synced) statusText = 'SYNCED';
    else if (item.failed) statusText = 'FAILED';

    const rejectionInfo = item.errorCode ? REJECTION_CODES[item.errorCode] : undefined;
    const specificErrorMessage = item.errorMessage || rejectionInfo?.description || (item.failed ? 'Synchronization error occurred.' : '');
    const resolutionGuide = rejectionInfo?.resolutionHelp || '';

    return [
      escapeCsvField(item.id),
      escapeCsvField(item.timestamp),
      escapeCsvField(formattedDate),
      escapeCsvField(item.action || 'score'),
      escapeCsvField(statusText),
      escapeCsvField(data.businessName || data.name || 'N/A'),
      escapeCsvField(data.ownerName || data.directorName || 'N/A'),
      escapeCsvField(data.phone || data.mobile || 'N/A'),
      escapeCsvField(data.area || data.district || 'Unassigned'),
      escapeCsvField(data.category || data.sector || 'General'),
      escapeCsvField(data.score !== undefined ? data.score : 'N/A'),
      escapeCsvField(item.priority || 'medium'),
      escapeCsvField(item.retries ?? 0),
      escapeCsvField(item.errorCode || ''),
      escapeCsvField(specificErrorMessage),
      escapeCsvField(resolutionGuide),
      escapeCsvField(item.nonRetryable ? 'YES' : 'NO')
    ].join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(h => `"${h}"`).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const timeStr = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  const filename = `${fileNamePrefix}_${dateStr}_${timeStr}.csv`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return {
    totalExported: targetRecords.length,
    filename
  };
}
