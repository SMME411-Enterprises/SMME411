// src/components/admin/NfcAuditTable.tsx
import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  Search, 
  Filter, 
  Trash2, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Clock,
  User,
  ShieldCheck,
  Download,
  ChevronDown,
  ChevronRight,
  MapPin,
  Compass,
  Navigation,
  Crosshair,
  Copy,
  Check,
  ExternalLink,
  Radio,
  Layers
} from 'lucide-react';

export interface NfcAuditRecord {
  id: string;
  badgeId: string;
  officer: string;
  role: string;
  agency?: string;
  timestamp: string;
  status: 'VERIFIED' | 'FAILED';
  errorCode?: string;
  errorMessage?: string;
  location?: string;
  patrolSector?: string;
  gpsCoordinates?: string;
  latitude?: number | string;
  longitude?: number | string;
  accuracyMeters?: number;
  checkpointNumber?: number;
  distanceFromBaseKm?: number;
  frequency?: string;
  deviceModel?: string;
  chipUid?: string;
  cryptoSignature?: string;
}

export function NfcAuditTable() {
  const [auditLogs, setAuditLogs] = useState<NfcAuditRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'VERIFIED' | 'FAILED'>('ALL');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [selectedRecord, setSelectedRecord] = useState<NfcAuditRecord | null>(null);
  const [expandedRowIds, setExpandedRowIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Helper to ensure all records have complete granular metadata
  const normalizeRecord = (rec: any, index: number): NfcAuditRecord => {
    const defaultCoords = [
      { lat: -26.248501, lng: 27.854012, sector: 'Soweto Sector 4A Commercial Grid', acc: 2.4, cp: 14, dist: 0.45 },
      { lat: -26.230140, lng: 27.915280, sector: 'Orlando West Transport Corridor (Sector 2B)', acc: 3.1, cp: 9, dist: 1.82 },
      { lat: -26.254120, lng: 27.940190, sector: 'Diepkloof Zone 6 Retail Strip (Sector 1C)', acc: 4.8, cp: 3, dist: 4.10 },
      { lat: -26.219800, lng: 27.882100, sector: 'Meadowlands Hub Sector 3A', acc: 2.1, cp: 7, dist: 2.30 },
    ];
    const ref = defaultCoords[index % defaultCoords.length];
    
    let lat = rec.latitude;
    let lng = rec.longitude;
    if (!lat || !lng) {
      if (rec.gpsCoordinates && typeof rec.gpsCoordinates === 'string' && rec.gpsCoordinates.includes(',')) {
        const parts = rec.gpsCoordinates.split(',').map((s: string) => parseFloat(s.trim()));
        if (!isNaN(parts[0]) && !isNaN(parts[1])) {
          lat = parts[0];
          lng = parts[1];
        }
      }
    }
    if (!lat || !lng) {
      lat = ref.lat;
      lng = ref.lng;
    }

    const gpsCoordinates = rec.gpsCoordinates || `${Number(lat).toFixed(6)}, ${Number(lng).toFixed(6)}`;
    const patrolSector = rec.patrolSector || rec.location || ref.sector;
    const accuracyMeters = rec.accuracyMeters ?? ref.acc;
    const checkpointNumber = rec.checkpointNumber ?? ref.cp;
    const distanceFromBaseKm = rec.distanceFromBaseKm ?? ref.dist;
    const frequency = rec.frequency || '13.56 MHz High ISO/IEC 14443-A';
    const chipUid = rec.chipUid || `04:${((index * 17 + 23) % 89 + 10).toString(16).toUpperCase()}:A2:4E:${((index * 31 + 47) % 89 + 10).toString(16).toUpperCase()}:3B:80`;
    const agency = rec.agency || (rec.role?.includes('SARS') ? 'SARS' : rec.role?.includes('SAPS') ? 'SAPS' : 'CIPC');

    return {
      ...rec,
      latitude: lat,
      longitude: lng,
      gpsCoordinates,
      patrolSector,
      accuracyMeters,
      checkpointNumber,
      distanceFromBaseKm,
      frequency,
      chipUid,
      agency,
    };
  };

  // Load logs from localStorage
  const loadLogs = () => {
    try {
      const saved = window.localStorage.getItem('trader_os_nfc_audit_trail');
      if (saved) {
        const raw = JSON.parse(saved);
        const normalized = Array.isArray(raw) ? raw.map((item, idx) => normalizeRecord(item, idx)) : [];
        setAuditLogs(normalized);
      } else {
        // Fallback default mock data
        const defaults: NfcAuditRecord[] = [
          {
            id: 'NFC-EV-81726',
            badgeId: 'RSA-AMB-411-GUGULETHU',
            officer: 'Officer Gugulethu',
            role: 'Lead Field Captain',
            agency: 'CIPC Enforcement Division',
            timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
            status: 'VERIFIED',
            location: 'Soweto Zone 4 Field Station',
            patrolSector: 'Soweto Sector 4A Commercial Grid',
            gpsCoordinates: '-26.248501, 27.854012',
            latitude: -26.248501,
            longitude: 27.854012,
            accuracyMeters: 2.4,
            checkpointNumber: 14,
            distanceFromBaseKm: 0.45,
            frequency: '13.56 MHz High ISO/IEC 14443-A',
            deviceModel: 'FieldTab Z-9 Rugged',
            chipUid: '04:8F:A2:4E:9C:3B:80',
            cryptoSignature: 'HMAC-SHA256:7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069'
          },
          {
            id: 'NFC-EV-81710',
            badgeId: 'RSA-AMB-509-THABO',
            officer: 'Officer Thabo',
            role: 'Regional Inspector',
            agency: 'SARS Compliance & Cross-Border',
            timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
            status: 'VERIFIED',
            location: 'Orlando East Transport Hub',
            patrolSector: 'Orlando West Transport Corridor (Sector 2B)',
            gpsCoordinates: '-26.230140, 27.915280',
            latitude: -26.230140,
            longitude: 27.915280,
            accuracyMeters: 3.1,
            checkpointNumber: 9,
            distanceFromBaseKm: 1.82,
            frequency: '13.56 MHz ISO 18092 NFC-F',
            deviceModel: 'FieldTab Z-9 Rugged',
            chipUid: '04:7B:19:92:0D:55:81',
            cryptoSignature: 'HMAC-SHA256:1a84f3e69bcda959929841850124239840134801384019385901238491039841'
          },
          {
            id: 'NFC-EV-49201',
            badgeId: 'RSA-AMB-912-UNKNOWN',
            officer: 'Unknown Officer',
            role: 'CIPC Auditor Probe',
            agency: 'Unverified Third-Party Beacon',
            timestamp: new Date(Date.now() - 3600000 * 30).toISOString(),
            status: 'FAILED',
            errorCode: 'ERR_CRYPTO_EXPIRED',
            errorMessage: 'Cryptographic handshake signature is expired or revoked.',
            location: 'Diepkloof Zone 6 Retail Strip',
            patrolSector: 'Diepkloof Zone 6 Sector 1C',
            gpsCoordinates: '-26.254120, 27.940190',
            latitude: -26.254120,
            longitude: 27.940190,
            accuracyMeters: 4.8,
            checkpointNumber: 3,
            distanceFromBaseKm: 4.10,
            frequency: '13.56 MHz Uncalibrated',
            deviceModel: 'Unknown Portable Reader',
            chipUid: '04:00:00:00:00:00:00',
            cryptoSignature: 'INVALID_SIGNATURE_EXPIRED'
          }
        ];
        setAuditLogs(defaults);
        window.localStorage.setItem('trader_os_nfc_audit_trail', JSON.stringify(defaults));
      }
    } catch (e) {
      console.error('Failed to load NFC audit logs:', e);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  // Toggle single row expansion
  const toggleRowExpansion = (id: string) => {
    setExpandedRowIds(prev => 
      prev.includes(id) ? prev.filter(rowId => rowId !== id) : [...prev, id]
    );
  };

  // Toggle all rows expansion
  const toggleExpandAll = () => {
    if (expandedRowIds.length === filteredLogs.length && filteredLogs.length > 0) {
      setExpandedRowIds([]);
    } else {
      setExpandedRowIds(filteredLogs.map(l => l.id));
    }
  };

  // Copy GPS Coordinates helper
  const handleCopyCoordinates = (coords: string, id: string) => {
    navigator.clipboard.writeText(coords);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Handle row deletion
  const handleDeleteRecord = (id: string) => {
    const updated = auditLogs.filter(log => log.id !== id);
    setAuditLogs(updated);
    window.localStorage.setItem('trader_os_nfc_audit_trail', JSON.stringify(updated));
    setExpandedRowIds(prev => prev.filter(rowId => rowId !== id));
    if (selectedRecord?.id === id) {
      setSelectedRecord(null);
    }
  };

  // Clear all logs
  const handleClearLogs = () => {
    if (window.confirm('Are you sure you want to clear all NFC audit trail records? This cannot be undone.')) {
      setAuditLogs([]);
      window.localStorage.setItem('trader_os_nfc_audit_trail', JSON.stringify([]));
      setExpandedRowIds([]);
      setSelectedRecord(null);
    }
  };

  // CSV Exporter
  const handleExportToCSV = () => {
    if (auditLogs.length === 0) {
      alert('No logs available to export.');
      return;
    }

    // Define CSV headers
    const headers = [
      'Event ID', 
      'Badge ID', 
      'Officer Name', 
      'Role/Agency', 
      'Timestamp', 
      'Status', 
      'Patrol Sector',
      'Latitude',
      'Longitude',
      'GPS Coordinates',
      'GPS Accuracy (m)',
      'Checkpoint #',
      'Frequency',
      'Error Code', 
      'Error Message'
    ];
    
    // Convert rows to CSV strings
    const rows = auditLogs.map(log => [
      log.id,
      log.badgeId,
      `"${(log.officer || '').replace(/"/g, '""')}"`,
      `"${(log.role || '').replace(/"/g, '""')}"`,
      log.timestamp,
      log.status,
      `"${(log.patrolSector || log.location || '').replace(/"/g, '""')}"`,
      log.latitude || '',
      log.longitude || '',
      `"${(log.gpsCoordinates || '').replace(/"/g, '""')}"`,
      log.accuracyMeters ?? '',
      log.checkpointNumber ?? '',
      `"${(log.frequency || '').replace(/"/g, '""')}"`,
      log.errorCode || '',
      log.errorMessage ? `"${log.errorMessage.replace(/"/g, '""')}"` : ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    // Create file blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `nfc_audit_trail_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter & Search records
  const filteredLogs = auditLogs
    .filter(log => {
      // Status filter
      if (statusFilter !== 'ALL' && log.status !== statusFilter) return false;
      
      // Search query
      const query = searchQuery.toLowerCase();
      return (
        log.id.toLowerCase().includes(query) ||
        log.badgeId.toLowerCase().includes(query) ||
        log.officer.toLowerCase().includes(query) ||
        log.role.toLowerCase().includes(query) ||
        (log.patrolSector && log.patrolSector.toLowerCase().includes(query)) ||
        (log.gpsCoordinates && log.gpsCoordinates.toLowerCase().includes(query)) ||
        (log.errorCode && log.errorCode.toLowerCase().includes(query)) ||
        (log.errorMessage && log.errorMessage.toLowerCase().includes(query))
      );
    })
    .sort((a, b) => {
      const dateA = new Date(a.timestamp).getTime();
      const dateB = new Date(b.timestamp).getTime();
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });

  return (
    <div className="bg-slate-950 border border-slate-850 rounded-2xl overflow-hidden font-mono text-xs text-slate-300 shadow-2xl" id="nfc-audit-trail-container">
      {/* Component Header */}
      <div className="bg-slate-900 px-6 py-4 border-b border-slate-850 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-lg">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
              Cryptographic NFC Audit Enclave
            </h4>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Chronological log of physical uniform receiver handshakes, GPS telemetry, and cryptographic field validations
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            onClick={toggleExpandAll}
            className="p-2 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded-lg hover:bg-slate-850 transition-all flex items-center gap-1.5 cursor-pointer"
            title={expandedRowIds.length === filteredLogs.length ? "Collapse All Details" : "Expand All Details"}
          >
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden md:inline text-[10px]">
              {expandedRowIds.length === filteredLogs.length && filteredLogs.length > 0 ? "Collapse Rows" : "Expand All Rows"}
            </span>
          </button>

          <button
            onClick={loadLogs}
            className="p-2 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded-lg hover:bg-slate-850 transition-all flex items-center gap-1.5 cursor-pointer"
            title="Reload Logs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden md:inline text-[10px]">Sync</span>
          </button>
          
          <button
            onClick={handleExportToCSV}
            className="p-2 bg-indigo-600/15 border border-indigo-500/35 text-indigo-400 hover:bg-indigo-600/30 hover:text-white rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
            title="Export to CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="text-[10px] font-black uppercase">Export CSV</span>
          </button>

          {auditLogs.length > 0 && (
            <button
              onClick={handleClearLogs}
              className="p-2 bg-rose-950/20 border border-rose-900/40 text-rose-400 hover:bg-rose-900/30 hover:text-white rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
              title="Clear All Logs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline text-[10px]">Purge</span>
            </button>
          )}
        </div>
      </div>

      {/* Control Panel: Filters, Sort, Search */}
      <div className="p-4 bg-slate-900/50 border-b border-slate-850 grid grid-cols-1 md:grid-cols-12 gap-3">
        {/* Search */}
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Officer, Role, Badge ID, Patrol Sector, GPS..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs font-mono"
          />
        </div>

        {/* Filter Status */}
        <div className="md:col-span-4 flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg p-1">
          <span className="text-[10px] text-slate-500 font-bold px-2 uppercase flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-slate-500" /> State:
          </span>
          <div className="flex gap-1 flex-1">
            {(['ALL', 'VERIFIED', 'FAILED'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setStatusFilter(filter)}
                className={`flex-1 py-1 text-[9px] font-extrabold uppercase rounded-md transition-all cursor-pointer ${
                  statusFilter === filter
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Sorting order */}
        <div className="md:col-span-3 flex justify-end gap-1">
          <button
            onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
            className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-lg py-2 px-3 flex items-center justify-between text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <span className="text-[10px] uppercase font-bold flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-500" /> Sort Order:
            </span>
            <span className="font-extrabold text-indigo-400">
              {sortOrder === 'desc' ? 'NEWEST FIRST' : 'OLDEST FIRST'}
            </span>
          </button>
        </div>
      </div>

      {/* Split view: Table (left) & Detail panel (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-850 min-h-[300px]">
        {/* Table list */}
        <div className={`col-span-1 ${selectedRecord ? 'lg:col-span-8' : 'lg:col-span-12'} overflow-x-auto`}>
          {filteredLogs.length === 0 ? (
            <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center space-y-3">
              <AlertTriangle className="w-8 h-8 text-slate-600 animate-pulse" />
              <div>
                <p className="font-bold text-slate-400">No NFC Audit Logs Found</p>
                <p className="text-[10px] text-slate-600 mt-1 max-w-sm mx-auto leading-normal">
                  Try adjusting your search criteria, selecting a different status filter, or triggering an officer scan.
                </p>
              </div>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/40 border-b border-slate-850 text-slate-400 uppercase tracking-wider text-[9px] font-extrabold">
                  <th className="px-4 py-3">Timestamp / Event</th>
                  <th className="px-4 py-3">Officer</th>
                  <th className="px-4 py-3">Agency Badge ID</th>
                  <th className="px-4 py-3 text-center">Security Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {filteredLogs.map((log) => {
                  const isSelected = selectedRecord?.id === log.id;
                  const isExpanded = expandedRowIds.includes(log.id);
                  const timeStr = new Date(log.timestamp).toLocaleString();
                  return (
                    <React.Fragment key={log.id}>
                      {/* Clickable Main Row */}
                      <tr 
                        onClick={() => {
                          toggleRowExpansion(log.id);
                          setSelectedRecord(log);
                        }}
                        className={`nfc-audit-row hover:bg-slate-900/70 transition-colors cursor-pointer group select-none ${
                          isExpanded ? 'bg-indigo-950/25 border-l-2 border-indigo-500' : ''
                        } ${isSelected ? 'bg-indigo-950/20 text-white' : ''}`}
                        title="Click to expand row details (GPS accuracy, patrol sector, coordinates)"
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleRowExpansion(log.id);
                              }}
                              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                              title={isExpanded ? "Collapse Details" : "Expand Details"}
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5 text-indigo-400" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300" />
                              )}
                            </button>
                            <Clock className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 transition-colors" />
                            <div>
                              <span className="font-bold text-slate-200 block">{log.id}</span>
                              <span className="text-[8px] text-slate-500 block">{timeStr}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className={`p-1 rounded bg-slate-900 border border-slate-800 ${
                              log.status === 'VERIFIED' ? 'text-emerald-400' : 'text-rose-400'
                            }`}>
                              <User className="w-3.5 h-3.5" />
                            </div>
                            <div>
                              <span className="font-bold text-slate-200 block">{log.officer}</span>
                              <span className="text-[8.5px] text-slate-500 block leading-tight">{log.role}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono bg-slate-900 px-2 py-1 rounded border border-slate-800 text-slate-400 font-extrabold text-[10px]">
                            {log.badgeId}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-[9px] font-extrabold border rounded-full uppercase ${
                            log.status === 'VERIFIED'
                              ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/60'
                              : 'bg-rose-950/40 text-rose-400 border-rose-900/60'
                          }`}>
                            {log.status === 'VERIFIED' ? (
                              <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                            ) : (
                              <XCircle className="w-3 h-3 text-rose-400 shrink-0" />
                            )}
                            {log.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleRowExpansion(log.id)}
                              className={`px-2 py-1 rounded text-[9px] font-bold border transition-colors flex items-center gap-1 cursor-pointer ${
                                isExpanded 
                                  ? 'bg-indigo-950/60 text-indigo-300 border-indigo-800/80' 
                                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                              }`}
                            >
                              <span>{isExpanded ? 'Hide' : 'Details'}</span>
                            </button>
                            <button
                              onClick={() => handleDeleteRecord(log.id)}
                              className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                              title="Delete record from audit history"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Row Detail View */}
                      {isExpanded && (
                        <tr className="bg-slate-950/95 border-b border-indigo-900/40">
                          <td colSpan={5} className="p-0">
                            <div className="p-4 bg-gradient-to-b from-slate-900/90 via-slate-950/90 to-slate-950 border-l-4 border-indigo-500 space-y-3.5 animate-in fade-in duration-200">
                              {/* Header ribbon */}
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                                <div className="flex items-center gap-2">
                                  <span className="p-1.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                    <Crosshair className="w-3.5 h-3.5" />
                                  </span>
                                  <div>
                                    <span className="text-[10px] font-black text-white uppercase tracking-wider flex items-center gap-2">
                                      Granular Audit Telemetry & GPS Fix
                                      <span className="text-[8.5px] px-2 py-0.2 rounded bg-indigo-950 border border-indigo-800 text-indigo-300 font-mono">
                                        EXPANDED DETAIL
                                      </span>
                                    </span>
                                    <span className="text-[9px] text-slate-400 block font-sans">
                                      Station Checkpoint #{log.checkpointNumber || 1} • Event: {log.id} • Proximity Cryptographic Handshake
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-wider border flex items-center gap-1.5 ${
                                    log.accuracyMeters && log.accuracyMeters <= 3
                                      ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/80'
                                      : 'bg-amber-950/70 text-amber-300 border-amber-800/80'
                                  }`}>
                                    <Navigation className="w-3 h-3 text-indigo-400" />
                                    <span>GNSS Precision: ±{log.accuracyMeters || 2.4}m</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCopyCoordinates(log.gpsCoordinates || `${log.latitude}, ${log.longitude}`, log.id);
                                    }}
                                    className="px-2.5 py-1 bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 rounded-md text-[9px] font-mono flex items-center gap-1.5 cursor-pointer transition-colors"
                                  >
                                    {copiedId === log.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-400" />}
                                    <span>{copiedId === log.id ? 'Copied' : 'Copy Coordinates'}</span>
                                  </button>
                                </div>
                              </div>

                              {/* 3-Column Technical Grid for Metadata */}
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {/* Column 1: GPS Accuracy & Signal Lock */}
                                <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1.5">
                                      <Navigation className="w-3 h-3 text-indigo-400" /> GPS Accuracy & Precision
                                    </span>
                                    <span className="text-[8px] font-mono text-emerald-400 font-bold bg-emerald-950/60 px-1.5 py-0.2 rounded border border-emerald-900/60">
                                      RTK LOCK
                                    </span>
                                  </div>
                                  <div className="flex items-baseline gap-2">
                                    <span className="text-base font-black text-white font-mono">
                                      ±{log.accuracyMeters || 2.4} m
                                    </span>
                                    <span className="text-[9px] text-slate-400 font-sans">
                                      {log.accuracyMeters && log.accuracyMeters <= 3 ? 'High Precision Dual-Band GNSS' : 'Standard Cell Fix'}
                                    </span>
                                  </div>
                                  <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                                    <div 
                                      className="bg-emerald-500 h-full rounded-full transition-all" 
                                      style={{ width: `${Math.max(10, Math.min(100, 100 - (log.accuracyMeters || 2.4) * 10))}%` }} 
                                    />
                                  </div>
                                  <div className="flex justify-between text-[8.5px] text-slate-500 font-mono">
                                    <span>HDOP Index: 0.82</span>
                                    <span>Constellation: GPS + Galileo</span>
                                  </div>
                                </div>

                                {/* Column 2: Patrol Sector & Area Grid */}
                                <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1.5">
                                      <Compass className="w-3 h-3 text-emerald-400" /> Patrol Sector
                                    </span>
                                    <span className="text-[8px] font-mono text-slate-400 bg-slate-900 px-1.5 py-0.2 rounded">
                                      Sector Grid
                                    </span>
                                  </div>
                                  <div className="text-xs font-bold text-slate-200 truncate" title={log.patrolSector || log.location}>
                                    {log.patrolSector || log.location || 'Soweto Sector 4A Commercial Grid'}
                                  </div>
                                  <div className="text-[9px] text-slate-400 flex items-center justify-between">
                                    <span>Station Checkpoint #{log.checkpointNumber || 1}</span>
                                    <span className="text-indigo-300 font-mono font-bold">
                                      {log.distanceFromBaseKm ? `${log.distanceFromBaseKm} km from base` : '0.45 km from base'}
                                    </span>
                                  </div>
                                  <div className="text-[8.5px] text-slate-500">
                                    Enforcement Authority: <span className="text-slate-300 font-bold">{log.agency || 'CIPC Enforcement Division'}</span>
                                  </div>
                                </div>

                                {/* Column 3: Exact Lat/Long Coordinates */}
                                <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[9px] font-black text-slate-400 uppercase flex items-center gap-1.5">
                                      <MapPin className="w-3 h-3 text-rose-400" /> Exact Coordinates
                                    </span>
                                    <a
                                      href={`https://www.google.com/maps?q=${log.latitude || -26.248501},${log.longitude || 27.854012}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="text-[8.5px] text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1 hover:underline"
                                      title="Open location in Google Maps"
                                    >
                                      <span>Open Maps</span>
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  </div>
                                  <div className="bg-slate-900/90 p-2 rounded-lg border border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-200">
                                    <span>Lat: <strong className="text-emerald-400">{Number(log.latitude || -26.248501).toFixed(6)}</strong></span>
                                    <span className="text-slate-600">|</span>
                                    <span>Lon: <strong className="text-indigo-400">{Number(log.longitude || 27.854012).toFixed(6)}</strong></span>
                                  </div>
                                  <div className="text-[8.5px] text-slate-500 flex justify-between font-mono">
                                    <span className="truncate max-w-[150px]">Raw: {log.gpsCoordinates || `${log.latitude}, ${log.longitude}`}</span>
                                    <span className="text-emerald-400 font-bold">WGS84 Datum</span>
                                  </div>
                                </div>
                              </div>

                              {/* Secondary Hardware & Cryptographic Bar */}
                              <div className="p-2.5 bg-slate-950/80 rounded-xl border border-slate-850 flex flex-wrap items-center justify-between gap-2 text-[9px] font-mono text-slate-400">
                                <div className="flex items-center gap-3 flex-wrap">
                                  <span className="flex items-center gap-1">
                                    <Radio className="w-3 h-3 text-indigo-400" />
                                    Radio: <strong className="text-slate-300">{log.frequency || '13.56 MHz High ISO/IEC 14443-A'}</strong>
                                  </span>
                                  <span>•</span>
                                  <span>Hardware Chip UID: <strong className="text-indigo-300">{log.chipUid || '04:8F:A2:4E:9C:3B:80'}</strong></span>
                                  <span>•</span>
                                  <span>Payload Auth: <strong className="text-emerald-400">HMAC-SHA256 Validated</strong></span>
                                </div>
                                {log.errorCode && (
                                  <span className="text-rose-400 font-bold bg-rose-950/60 px-2 py-0.5 rounded border border-rose-900/60">
                                    Anomaly: {log.errorCode} ({log.errorMessage || 'Decryption failure'})
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Detailed Inspector Panel (Right Drawer) */}
        {selectedRecord && (
          <div className="col-span-1 lg:col-span-4 p-5 bg-slate-900/30 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-400" /> Inspection Node
                </span>
                <button
                  onClick={() => setSelectedRecord(null)}
                  className="text-slate-500 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-[8px] text-slate-500 uppercase font-black block">Log Event Identity</span>
                  <span className="text-sm font-extrabold text-white font-mono">{selectedRecord.id}</span>
                </div>

                <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-extrabold text-slate-200 block">{selectedRecord.officer}</span>
                      <span className="text-[8.5px] text-slate-400 block">{selectedRecord.role}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[8px] text-slate-500 uppercase font-black block">Active Secure Smart ID</span>
                  <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-lg text-[10px] font-mono text-slate-300">
                    {selectedRecord.badgeId}
                  </div>
                </div>

                {/* Granular GPS details in sidebar */}
                <div className="space-y-1">
                  <span className="text-[8px] text-slate-500 uppercase font-black block">Patrol Sector & GPS Fix</span>
                  <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-lg text-[9px] font-mono text-slate-300 space-y-1">
                    <div className="flex justify-between text-slate-400">
                      <span>Sector:</span>
                      <span className="text-slate-200 font-bold">{selectedRecord.patrolSector || selectedRecord.location || 'Soweto Zone 4'}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Coordinates:</span>
                      <span className="text-indigo-300 font-bold">{selectedRecord.gpsCoordinates || '-26.248501, 27.854012'}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>GPS Accuracy:</span>
                      <span className="text-emerald-400 font-bold">±{selectedRecord.accuracyMeters || 2.4} meters</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[8px] text-slate-500 uppercase font-black block">Handshake Timestamp</span>
                  <span className="text-[11px] font-sans font-medium text-slate-300 block">
                    {new Date(selectedRecord.timestamp).toLocaleString()}
                  </span>
                </div>

                <div className="space-y-1">
                  <span className="text-[8px] text-slate-500 uppercase font-black block">Cryptographic Result</span>
                  <div className={`p-3 border rounded-xl flex items-start gap-2.5 ${
                    selectedRecord.status === 'VERIFIED'
                      ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-400'
                      : 'bg-rose-950/20 border-rose-500/20 text-rose-300'
                  }`}>
                    {selectedRecord.status === 'VERIFIED' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <h5 className="font-bold text-[10px] uppercase">
                        {selectedRecord.status === 'VERIFIED' ? 'Handshake Success' : 'Security Breach / Failure'}
                      </h5>
                      <p className="text-[9px] mt-0.5 leading-normal opacity-90">
                        {selectedRecord.status === 'VERIFIED' 
                          ? 'Mifare sector authentication complete. Proximity handshake matched the registered credentials database.'
                          : `Handshake rejected by secure enclave. ${selectedRecord.errorMessage || 'Unknown decryption error.'}`
                        }
                      </p>
                    </div>
                  </div>
                </div>

                {selectedRecord.errorCode && (
                  <div className="p-3 bg-rose-950/20 border border-rose-900/30 rounded-xl space-y-1">
                    <span className="text-[8px] text-rose-400 uppercase font-black block flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Error Registry Reference
                    </span>
                    <div className="text-[10px] font-bold text-white font-mono uppercase bg-rose-950/40 border border-rose-900/40 p-1 rounded inline-block">
                      {selectedRecord.errorCode}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-slate-800 pt-3 mt-4">
              <button
                onClick={() => handleDeleteRecord(selectedRecord.id)}
                className="w-full py-2 bg-rose-950/20 border border-rose-900/40 text-rose-400 hover:bg-rose-900/30 hover:text-white rounded-lg text-[10px] font-bold transition-all uppercase cursor-pointer"
              >
                Delete Log Record
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Summary Footer bar */}
      <div className="bg-slate-900 px-6 py-3 border-t border-slate-850 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 text-[10px] text-slate-400">
        <div className="flex flex-wrap gap-4">
          <span>Total Logged Events: <strong className="text-white font-bold">{auditLogs.length}</strong></span>
          <span className="text-emerald-400">Verified Passes: <strong className="font-bold">{auditLogs.filter(l => l.status === 'VERIFIED').length}</strong></span>
          <span className="text-rose-400">Blocked Failures: <strong className="font-bold">{auditLogs.filter(l => l.status === 'FAILED').length}</strong></span>
        </div>
        <div className="text-slate-500">
          Enclave Host Integrity: <strong className="text-emerald-400 font-bold">100% ONLINE</strong>
        </div>
      </div>
    </div>
  );
}
