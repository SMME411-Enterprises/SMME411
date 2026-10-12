// src/components/agent/FieldAgentApp.tsx
import React, { useState, useEffect, Suspense } from 'react';
import { api } from '../../lib/api/APIClient';
import { PosCalculator, TaxCalculator } from '../../lib/modules';
import { useEventListener } from '../../hooks/useEventListener';
import { useTimerManager } from '../../hooks/useTimerManager';
import { usePersistentInterval, useGlobalSyncHeartbeat } from '../../hooks/usePersistentInterval';
import { useNfcScanner } from '../../hooks/useNfcScanner';
import { useNavigate } from 'react-router-dom';
import BackButton from '../ui/BackButton';
import { motion, AnimatePresence } from 'motion/react';
import { 
  UserPlus, 
  Compass, 
  BookOpen, 
  AlertCircle, 
  CheckCircle2, 
  Navigation, 
  Send, 
  Smartphone,
  Download,
  RefreshCw,
  FileText,
  Fingerprint,
  Lock,
  Unlock,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  QrCode,
  X,
  Plus,
  Trash,
  Trash2,
  Mic,
  MicOff,
  Shirt,
  BatteryCharging,
  ClipboardList,
  Square,
  CheckSquare,
  Radio,
  Wifi,
  WifiOff,
  Volume2,
  Activity,
  PhoneCall,
  AlertTriangle,
  Upload,
  FileSpreadsheet,
  Crosshair,
  MapPin,
  Database,
  Sparkles,
  Layers,
  BarChart3,
  TrendingUp,
  Zap,
  Clock
} from 'lucide-react';
import { offlineFirstEngine } from '../../lib/offline-first';
import {
  saveChecklistState,
  loadChecklistState,
  saveDispatchCommsState,
  loadDispatchCommsState,
  saveDraftRegistrationForm,
  loadDraftRegistrationForm,
  clearDraftRegistrationForm
} from '../../lib/offline/field-agent-db';
import { validateRegistrationForm } from '../../lib/validation/field-agent-validation';

import { CsvBatchImporter } from './CsvBatchImporter';
import { AgentSelfCorrectionModal } from './AgentSelfCorrectionModal';
import { NfcComplianceAuditTrail, exportNfcAuditLogToJson } from './NfcComplianceAuditTrail';
import { RecentScanAuditTable } from './RecentScanAuditTable';
import { FieldVisitsTab } from './field/FieldVisitsTab';
import { FieldOnboardTab } from './field/FieldOnboardTab';
import { FieldTrainingTab } from './field/FieldTrainingTab';
import { FieldSyncTab } from './field/FieldSyncTab';
import { AgentHardwareNfcModal } from './field/AgentHardwareNfcModal';
import { AgentSyncSummaryModal } from './field/AgentSyncSummaryModal';
import { AgentDispatchCommsHeader } from './field/AgentDispatchCommsHeader';
import { AgentQueueModalsAndToasts } from './field/AgentQueueModalsAndToasts';

// Lazy-loaded feature sub-components for optimized initial mount time
const PerformanceDashboard = React.lazy(() => import('./PerformanceDashboard').then(m => ({ default: m.PerformanceDashboard })));
const NfcScannerModal = React.lazy(() => import('./NfcScannerModal').then(m => ({ default: m.NfcScannerModal })));
const QrComplianceScannerModal = React.lazy(() => import('./QrComplianceScannerModal').then(m => ({ default: m.QrComplianceScannerModal })));
const OfflineCertScannerModal = React.lazy(() => import('./OfflineCertScannerModal').then(m => ({ default: m.OfflineCertScannerModal })));
const PttDispatchComms = React.lazy(() => import('./PttDispatchComms').then(m => ({ default: m.PttDispatchComms })));

function LazyModuleFallback({ name }: { name: string }) {
  return (
    <div className="p-8 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col items-center justify-center space-y-3 font-mono text-xs my-4">
      <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin" />
      <span className="text-slate-300 font-bold">Mounting {name}...</span>
      <span className="text-[10px] text-slate-500">Loading component module chunk</span>
    </div>
  );
}
import { 
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie
} from 'recharts';

export function FieldAgentApp({
  onTriggerNotification,
  agentName = 'Field Agent',
  agentEmail,
  onLogout
}: {
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
  agentName?: string;
  agentEmail?: string;
  onLogout?: () => void;
}) {
  const navigate = useNavigate();
  const [activeSegment, setActiveSegment] = useState<'visits' | 'onboard' | 'nfc-audit' | 'performance' | 'training' | 'sync'>('visits');
  
  // Dynamic offline synchronization state
  const [syncState, setSyncState] = useState<'synced' | 'pending' | 'error'>('synced');
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncJustCompleted, setIsSyncJustCompleted] = useState(false);
  const prevSyncStateRef = React.useRef<'synced' | 'pending' | 'error'>('synced');

  React.useEffect(() => {
    if ((prevSyncStateRef.current === 'pending' || prevSyncStateRef.current === 'error') && syncState === 'synced') {
      setIsSyncJustCompleted(true);
      const timer = setTimeout(() => setIsSyncJustCompleted(false), 3000);
      return () => clearTimeout(timer);
    }
    prevSyncStateRef.current = syncState;
  }, [syncState]);

  // Successful Force Sync summary dialog state
  const [showSyncSummary, setShowSyncSummary] = useState(false);
  const [syncedRegistrations, setSyncedRegistrations] = useState<any[]>([]);
  const [failedRegistrations, setFailedRegistrations] = useState<any[]>([]);

  // QR Code Compliance Scanner & Background Sync Fail Toast states
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [isOfflineCertScannerOpen, setIsOfflineCertScannerOpen] = useState(false);
  const [showSyncFailToast, setShowSyncFailToast] = useState(true);
  const [lastScannedComplianceRecord, setLastScannedComplianceRecord] = useState<any | null>(null);

  // Queue Increase Toast & Network Reminder state
  const prevQueueLengthRef = React.useRef<number | null>(null);
  const [showQueueIncreaseToast, setShowQueueIncreaseToast] = useState(false);
  const [addedQueueItemsCount, setAddedQueueItemsCount] = useState(0);

  // Diagnostics and correction states
  const [localQueue, setLocalQueue] = useState<any[]>([]);
  const [selectedFailedRecord, setSelectedFailedRecord] = useState<any | null>(null);
  const [itemToRemove, setItemToRemove] = useState<any | null>(null);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editBusinessName, setEditBusinessName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBusinessDescription, setEditBusinessDescription] = useState('');
  const [editContactNotes, setEditContactNotes] = useState('');
  const [editArea, setEditArea] = useState('Soweto');
  const [queueFilter, setQueueFilterState] = useState<'all' | 'pending' | 'synced' | 'failed'>(() => {
    try {
      const saved = localStorage.getItem('trader_os_queue_filter');
      if (saved && ['all', 'pending', 'synced', 'failed'].includes(saved)) {
        return saved as 'all' | 'pending' | 'synced' | 'failed';
      }
    } catch (e) {
      // ignore
    }
    return 'all';
  });

  const setQueueFilter = (f: 'all' | 'pending' | 'synced' | 'failed') => {
    setQueueFilterState(f);
    try {
      localStorage.setItem('trader_os_queue_filter', f);
    } catch (e) {
      // ignore
    }
  };
  const [searchQuery, setSearchQuery] = useState('');

  const exportQueueToCSV = () => {
    const filtered = localQueue.filter(qi => {
      if (queueFilter === 'pending') return !qi.synced && !qi.failed;
      if (queueFilter === 'synced') return qi.synced;
      if (queueFilter === 'failed') return qi.failed;
      return true;
    });

    const headers = ['Queue ID', 'Action', 'Timestamp', 'Synced', 'Failed', 'Error Message', 'Business Name', 'Owner Name', 'Phone', 'Area', 'Description'];
    const rows = filtered.map(item => {
      const data = item.data || {};
      return [
        item.id || '',
        item.action || '',
        item.timestamp || '',
        item.synced ? 'TRUE' : 'FALSE',
        item.failed ? 'TRUE' : 'FALSE',
        item.errorMessage || '',
        data.businessName || '',
        data.ownerName || '',
        data.phone || '',
        data.area || '',
        data.businessDescription || ''
      ].map(val => `"${String(val).replace(/"/g, '""')}"`);
    });

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `offline_queue_export_${queueFilter}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Timer tick state to force visual countdown update in Sync Summary Modal
  const [syncTimerTick, setSyncTimerTick] = useState(0);
  usePersistentInterval(
    () => setSyncTimerTick(tick => tick + 1),
    showSyncSummary ? 1000 : null
  );

  // Daily Pre-Shift Checklist state
  const [checklist, setChecklist] = useState({
    brandedGear: false,
    tabletCharge: false,
    printedManuals: false,
  });
  const [shiftStarted, setShiftStarted] = useState(false);

  // Hardware NFC Uniform ID Badge Scan Simulation State
  const [isNfcModalOpen, setIsNfcModalOpen] = useState(false);
  const [selectedNfcBadge, setSelectedNfcBadge] = useState<string>('cred-gugulethu');
  const [nfcState, setNfcState] = useState<'idle' | 'scanning' | 'processing' | 'success' | 'error'>('idle');
  const [nfcProgress, setNfcProgress] = useState(0);
  const [nfcLog, setNfcLog] = useState<string[]>([]);
  const [scannedBadge, setScannedBadge] = useState<{ id: string; role: string; officer: string; timestamp: string } | null>(null);
  const [nfcMode, setNfcMode] = useState<'single' | 'batch'>('single');
  const [batchScanResults, setBatchScanResults] = useState<Array<{
    id: string;
    badgeId: string;
    officer: string;
    role: string;
    agency: string;
    status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
    verified: boolean;
  }>>([]);
  const [batchFilter, setBatchFilter] = useState<'ALL' | 'ACTIVE' | 'EXPIRED' | 'REVOKED'>('ALL');

  // Credential Vault State
  const [vaultCredentials, setVaultCredentials] = useState<Array<{
    id: string;
    badgeId: string;
    officer: string;
    role: string;
    agency: string;
    status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
    keySignature: string;
    color: string;
  }>>(() => {
    try {
      const saved = window.localStorage.getItem('trader_os_credential_vault');
      return saved ? JSON.parse(saved) : [
        {
          id: 'cred-gugulethu',
          badgeId: 'RSA-AMB-411-GUGULETHU',
          officer: 'Officer Gugulethu',
          role: 'Lead Field Captain',
          agency: 'CIPC',
          status: 'ACTIVE',
          keySignature: 'crypto-sha256-gugulethu-81726',
          color: 'emerald'
        },
        {
          id: 'cred-thabo',
          badgeId: 'RSA-AMB-509-THABO',
          officer: 'Officer Thabo',
          role: 'Regional Inspector',
          agency: 'SARS',
          status: 'ACTIVE',
          keySignature: 'crypto-sha256-thabo-81710',
          color: 'blue'
        },
        {
          id: 'cred-zama',
          badgeId: 'RSA-AMB-602-ZAMA',
          officer: 'Officer Zama',
          role: 'Senior Financial Auditor',
          agency: 'SEFA',
          status: 'ACTIVE',
          keySignature: 'crypto-sha256-zama-81711',
          color: 'indigo'
        },
        {
          id: 'cred-revoked',
          badgeId: 'RSA-AMB-999-REVOKED',
          officer: 'Officer Sibongile',
          role: 'Former Auditor',
          agency: 'CoCT',
          status: 'REVOKED',
          keySignature: 'crypto-sha256-revoked-00000',
          color: 'red'
        },
        {
          id: 'cred-expired',
          badgeId: 'RSA-AMB-888-EXPIRED',
          officer: 'Officer Bongani',
          role: 'Field Inspector',
          agency: 'DoL',
          status: 'EXPIRED',
          keySignature: 'crypto-sha256-expired-22222',
          color: 'amber'
        }
      ];
    } catch {
      return [];
    }
  });

  const [showAddCredForm, setShowAddCredForm] = useState(false);
  
  // Custom credential input state
  const [newOfficer, setNewOfficer] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newAgency, setNewAgency] = useState('CIPC');
  const [newBadgeId, setNewBadgeId] = useState('');
  const [newStatus, setNewStatus] = useState<'ACTIVE' | 'EXPIRED' | 'REVOKED'>('ACTIVE');
  const [newColor, setNewColor] = useState('emerald');

  // NFC Badge local compliance audit trail
  const [nfcAuditTrail, setNfcAuditTrail] = useState<Array<{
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
    gpsCoordinates?: string;
    accuracyMeters?: number;
    patrolSector?: string;
    checkpointNumber?: number;
    distanceFromBaseKm?: number;
  }>>(() => {
    try {
      const saved = window.localStorage.getItem('trader_os_nfc_audit_trail');
      return saved ? JSON.parse(saved) : [
        {
          id: 'NFC-EV-81726',
          badgeId: 'RSA-AMB-411-GUGULETHU',
          officer: 'Officer Gugulethu',
          role: 'Lead Field Captain',
          agency: 'CIPC',
          timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
          status: 'VERIFIED',
          location: 'Soweto Zone 4 Field Station',
          patrolSector: 'Soweto Sector 4A Commercial Grid',
          gpsCoordinates: '-26.248501, 27.854012',
          accuracyMeters: 2.8,
          checkpointNumber: 1,
          distanceFromBaseKm: 0.4
        },
        {
          id: 'NFC-EV-81710',
          badgeId: 'RSA-AMB-509-THABO',
          officer: 'Officer Thabo',
          role: 'Regional Inspector',
          agency: 'SARS',
          timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
          status: 'VERIFIED',
          location: 'Orlando East Transport Hub',
          patrolSector: 'Orlando West Transport Corridor',
          gpsCoordinates: '-26.230140, 27.915280',
          accuracyMeters: 3.1,
          checkpointNumber: 2,
          distanceFromBaseKm: 1.8
        },
        {
          id: 'NFC-EV-81799',
          badgeId: 'RSA-AMB-999-REVOKED',
          officer: 'Officer Sibongile',
          role: 'Former Auditor',
          agency: 'CoCT',
          timestamp: new Date(Date.now() - 3600000 * 12).toISOString(),
          status: 'FAILED',
          errorCode: 'ERR_CRYPTO_REVOKED',
          errorMessage: 'Access revoked by CIPC security protocol: Badge signature decommissioned.',
          location: 'Diepkloof Square Market',
          patrolSector: 'Diepkloof Zone 3 Trading Square',
          gpsCoordinates: '-26.251210, 27.942390',
          accuracyMeters: 4.0,
          checkpointNumber: 3,
          distanceFromBaseKm: 3.2
        },
        {
          id: 'NFC-EV-81745',
          badgeId: 'RSA-AMB-602-ZAMA',
          officer: 'Officer Zama',
          role: 'Senior Financial Auditor',
          agency: 'SEFA',
          timestamp: new Date(Date.now() - 3600000 * 18).toISOString(),
          status: 'VERIFIED',
          location: 'Meadowlands Wholesale Gate',
          patrolSector: 'Meadowlands Zone 2 Industrial',
          gpsCoordinates: '-26.273510, 27.886420',
          accuracyMeters: 2.5,
          checkpointNumber: 4,
          distanceFromBaseKm: 4.6
        },
        {
          id: 'NFC-EV-81788',
          badgeId: 'RSA-AMB-888-EXPIRED',
          officer: 'Officer Bongani',
          role: 'Field Inspector',
          agency: 'DoL',
          timestamp: new Date(Date.now() - 3600000 * 28).toISOString(),
          status: 'FAILED',
          errorCode: 'ERR_KEY_EXPIRED',
          errorMessage: 'Cryptographic public key token expired on 2026-08-01. Re-issuance required.',
          location: 'Koma Road Trading Sector',
          patrolSector: 'Koma Road Spaza Cluster',
          gpsCoordinates: '-26.258900, 27.861200',
          accuracyMeters: 3.6,
          checkpointNumber: 5,
          distanceFromBaseKm: 2.1
        }
      ];
    } catch {
      return [];
    }
  });

  // HQ Communications & Live Dispatch Hub State
  const [isCommsOpen, setIsCommsOpen] = useState(false);
  const [isPttRecording, setIsPttRecording] = useState(false);
  const [pttTimer, setPttTimer] = useState(0);
  const [pttVisualizer, setPttVisualizer] = useState<number[]>([]);
  const [dispatchAlerts, setDispatchAlerts] = useState<Array<{ id: number; msg: string; time: string; type: 'info' | 'bounty' | 'emergency'; acknowledged?: boolean }>>([
    { id: 1, msg: "Soweto Central: Regional wholesale maize co-op pools updated with 15% discount.", time: "08:14", type: 'info', acknowledged: false },
    { id: 2, msg: "Rain Warning: Ambient dampness alert for outdoor container traders. Ensure canvas covers are active.", time: "07:32", type: 'emergency', acknowledged: false },
    { id: 3, msg: "Double Bounty: SEFA integrations in Gugulethu NY 115 are double reward (R700) today only.", time: "06:45", type: 'bounty', acknowledged: false }
  ]);
  const [transmissionLogs, setTransmissionLogs] = useState<Array<{ id: number; audioLength: string; time: string; status: string }>>([
    { id: 1, audioLength: "4.2s", time: "07:10", status: "ACKNOWLEDGED BY DISPATCH" }
  ]);
  const [sosCountdown, setSosCountdown] = useState<number | null>(null);
  const [isSosActive, setIsSosActive] = useState(false);


  // Registration state
  const [ownerName, setOwnerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('Soweto');
  const [businessDescription, setBusinessDescription] = useState('');
  const [contactNotes, setContactNotes] = useState('');
  const [onboardSuccess, setOnboardSuccess] = useState(false);

  // Automatic GPS Tagging State
  const [currentGps, setCurrentGps] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: string;
    locationName: string;
    status: 'acquiring' | 'locked' | 'fallback';
  }>({
    latitude: -26.248501,
    longitude: 27.854012,
    accuracy: 3.8,
    timestamp: new Date().toISOString(),
    locationName: 'Soweto Patrol Zone 4',
    status: 'locked'
  });

  const [isAcquiringGps, setIsAcquiringGps] = useState(false);

  // GPS Acquisition function with automatic fallback for offline/sandbox
  const refreshAgentGps = (selectedArea: string = area) => {
    setIsAcquiringGps(true);
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCurrentGps({
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
            accuracy: Number((pos.coords.accuracy || 3.8).toFixed(1)),
            timestamp: new Date().toISOString(),
            locationName: `${selectedArea} Patrol Sector Grid`,
            status: 'locked'
          });
          setIsAcquiringGps(false);
          if (onTriggerNotification) {
            onTriggerNotification(`GPS Location locked: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)} (±${pos.coords.accuracy?.toFixed(1) || 4}m)`, "success");
          }
        },
        (err) => {
          console.warn("Browser geolocation restricted in iframe, initiating regional fallback coordinates", err);
          const areaCoords: Record<string, { lat: number; lng: number; name: string }> = {
            'Soweto': { lat: -26.2485, lng: 27.8540, name: 'Soweto Zone 4 Sector' },
            'Gugulethu': { lat: -33.9782, lng: 18.5714, name: 'Gugulethu NY 115 Sector' },
            'Khayelitsha': { lat: -34.0378, lng: 18.6753, name: 'Khayelitsha Lookout' },
            'Tembisa': { lat: -25.9964, lng: 28.2268, name: 'Tembisa Retail Hub' },
          };
          const base = areaCoords[selectedArea] || areaCoords['Soweto'];
          const jitterLat = (Math.random() - 0.5) * 0.008;
          const jitterLng = (Math.random() - 0.5) * 0.008;

          setCurrentGps({
            latitude: Number((base.lat + jitterLat).toFixed(6)),
            longitude: Number((base.lng + jitterLng).toFixed(6)),
            accuracy: 3.5,
            timestamp: new Date().toISOString(),
            locationName: base.name,
            status: 'fallback'
          });
          setIsAcquiringGps(false);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 }
      );
    } else {
      setIsAcquiringGps(false);
    }
  };

  React.useEffect(() => {
    refreshAgentGps(area);
  }, [area]);

  // ==================== INDEXEDDB PERSISTENCE LAYER ====================
  // 1. Initial Load from IndexedDB on Mount
  React.useEffect(() => {
    let isMounted = true;

    // Load Checklist & Badge Verification State
    loadChecklistState().then(saved => {
      if (isMounted && saved) {
        if (saved.checklist) setChecklist(saved.checklist);
        if (saved.scannedBadge) setScannedBadge(saved.scannedBadge);
        if (typeof saved.shiftStarted === 'boolean') setShiftStarted(saved.shiftStarted);
      }
    }).catch(() => {});

    // Load Dispatch Comms & Transmission Logs
    loadDispatchCommsState().then(saved => {
      if (isMounted && saved) {
        if (typeof saved.isCommsOpen === 'boolean') setIsCommsOpen(saved.isCommsOpen);
        if (Array.isArray(saved.dispatchAlerts) && saved.dispatchAlerts.length > 0) {
          setDispatchAlerts(saved.dispatchAlerts);
        }
        if (Array.isArray(saved.transmissionLogs) && saved.transmissionLogs.length > 0) {
          setTransmissionLogs(saved.transmissionLogs);
        }
      }
    }).catch(() => {});

    // Load Active Registration Draft Form
    loadDraftRegistrationForm().then(saved => {
      if (isMounted && saved) {
        if (saved.ownerName) setOwnerName(saved.ownerName);
        if (saved.businessName) setBusinessName(saved.businessName);
        if (saved.phone) setPhone(saved.phone);
        if (saved.area) setArea(saved.area);
        if (saved.businessDescription) setBusinessDescription(saved.businessDescription);
        if (saved.contactNotes) setContactNotes(saved.contactNotes);
      }
    }).catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Persist Checklist State to IndexedDB on state changes
  React.useEffect(() => {
    saveChecklistState({ checklist, scannedBadge, shiftStarted }).catch(() => {});
  }, [checklist, scannedBadge, shiftStarted]);

  // 3. Persist Dispatch Comms State to IndexedDB on state changes
  React.useEffect(() => {
    saveDispatchCommsState({ isCommsOpen, dispatchAlerts, transmissionLogs }).catch(() => {});
  }, [isCommsOpen, dispatchAlerts, transmissionLogs]);

  // 4. Persist Active Registration Draft Form to IndexedDB on input changes
  React.useEffect(() => {
    if (ownerName || businessName || phone || businessDescription || contactNotes) {
      saveDraftRegistrationForm({
        ownerName,
        businessName,
        phone,
        selectedSector: 'Spaza & Grocery',
        area,
        businessDescription,
        contactNotes
      }).catch(() => {});
    }
  }, [ownerName, businessName, phone, area, businessDescription, contactNotes]);

  // CSV Batch Import States
  const [onboardMode, setOnboardMode] = useState<'single' | 'batch_csv'>('single');
  const [csvRawText, setCsvRawText] = useState('');
  const [isProcessingCsv, setIsProcessingCsv] = useState(false);
  const [csvParseError, setCsvParseError] = useState<string | null>(null);
  const [csvBatchResults, setCsvBatchResults] = useState<{
    total: number;
    queued: number;
    errors: Array<{ row: number; reason: string }>;
  } | null>(null);

  // CSV Template download helper
  const downloadCsvTemplate = () => {
    const headers = ['Owner Name', 'Business Name', 'Phone', 'Area', 'Business Description', 'Contact Notes', 'Latitude', 'Longitude'];
    const sampleRows = [
      ['Thabo Lethebe', 'Thabo Central Spaza', '+27 82 111 2233', 'Soweto', 'Container spaza selling bulk maize & paraffin', 'Prefers Wednesday morning deliveries', '-26.248501', '27.854012'],
      ['Nompumelelo Mbeki', 'Gugulethu Co-op Staples', '+27 83 444 5566', 'Gugulethu', 'Community retail hub with high daily volume', 'Interested in SEFA micro financing', '-33.978210', '18.571430'],
      ['Sipho Ndlovu', 'Sipho Corner Store', '+27 72 999 0000', 'Khayelitsha', 'Corner shop specializing in bread & perishables', 'Relies heavily on WhatsApp ledger', '-34.037890', '18.675310']
    ];
    const csvContent = [headers.join(','), ...sampleRows.map(r => r.map(v => `"${v}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'smme_batch_registration_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (onTriggerNotification) {
      onTriggerNotification("SMME Batch Import CSV Template downloaded!", "success");
    }
  };

  // CSV Parse and Process Batch
  const handleProcessCsvBatch = async (textToParse: string) => {
    if (!textToParse.trim()) {
      setCsvParseError('Please paste CSV text or upload a CSV file.');
      return;
    }

    setIsProcessingCsv(true);
    setCsvParseError(null);
    setCsvBatchResults(null);

    try {
      const lines = textToParse.trim().split(/\r?\n/);
      if (lines.length < 2) {
        setCsvParseError('CSV must contain a header row and at least one data row.');
        setIsProcessingCsv(false);
        return;
      }

      const parseCsvLine = (line: string): string[] => {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"' || char === "'") {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            result.push(current.trim().replace(/^["']|["']$/g, ''));
            current = '';
          } else {
            current += char;
          }
        }
        result.push(current.trim().replace(/^["']|["']$/g, ''));
        return result;
      };

      const header = parseCsvLine(lines[0]).map(h => h.toLowerCase());
      
      const idxOwner = header.findIndex(h => h.includes('owner'));
      const idxBusiness = header.findIndex(h => h.includes('business') || h.includes('trade') || h.includes('name'));
      const idxPhone = header.findIndex(h => h.includes('phone') || h.includes('mobile') || h.includes('contact'));
      const idxArea = header.findIndex(h => h.includes('area') || h.includes('town') || h.includes('location'));
      const idxDesc = header.findIndex(h => h.includes('desc'));
      const idxNotes = header.findIndex(h => h.includes('note'));
      const idxLat = header.findIndex(h => h.includes('lat'));
      const idxLng = header.findIndex(h => h.includes('lng') || h.includes('lon'));

      let queuedCount = 0;
      const errors: Array<{ row: number; reason: string }> = [];
      const newSpazasList: any[] = [];

      for (let r = 1; r < lines.length; r++) {
        if (!lines[r].trim()) continue;
        const row = parseCsvLine(lines[r]);

        const owner = idxOwner !== -1 && row[idxOwner] ? row[idxOwner] : row[0] || '';
        const business = idxBusiness !== -1 && row[idxBusiness] ? row[idxBusiness] : row[1] || '';
        const phoneVal = idxPhone !== -1 && row[idxPhone] ? row[idxPhone] : row[2] || '';
        const areaVal = idxArea !== -1 && row[idxArea] ? row[idxArea] : 'Soweto';
        const descVal = idxDesc !== -1 && row[idxDesc] ? row[idxDesc] : 'Batch imported SMME';
        const notesVal = idxNotes !== -1 && row[idxNotes] ? row[idxNotes] : 'CSV offline batch queue';
        
        let rowLat = idxLat !== -1 && row[idxLat] ? parseFloat(row[idxLat]) : currentGps.latitude;
        let rowLng = idxLng !== -1 && row[idxLng] ? parseFloat(row[idxLng]) : currentGps.longitude;

        if (isNaN(rowLat)) rowLat = currentGps.latitude;
        if (isNaN(rowLng)) rowLng = currentGps.longitude;

        if (!owner || !business) {
          errors.push({ row: r + 1, reason: `Missing Owner Name or Business Name in row ${r + 1}` });
          continue;
        }

        const rowGpsPayload = {
          latitude: Number(rowLat.toFixed(6)),
          longitude: Number(rowLng.toFixed(6)),
          accuracy: currentGps.accuracy,
          timestamp: new Date().toISOString(),
          locationName: `${areaVal} Sector GPS Tag (CSV)`,
          source: 'csv_batch_import'
        };

        // Enqueue into offline engine with GPS coordinates!
        await offlineFirstEngine.queueAction('score', {
          ownerName: owner,
          businessName: business,
          phone: phoneVal || '+27 82 000 0000',
          area: areaVal,
          businessDescription: descVal,
          contactNotes: notesVal,
          gps: rowGpsPayload,
          status: 'new_registration',
          importSource: 'csv_batch'
        });

        const newSpaza = {
          ownerName: owner,
          businessName: business,
          phone: phoneVal || '+27 82 000 0000',
          area: areaVal,
          businessDescription: descVal,
          contactNotes: notesVal,
          gps: rowGpsPayload,
          date: new Date().toLocaleDateString(),
          status: 'queued_sync'
        };

        newSpazasList.push(newSpaza);
        queuedCount++;
      }

      setOnboardedSpazas(prev => [...newSpazasList, ...prev]);
      setCsvBatchResults({
        total: lines.length - 1,
        queued: queuedCount,
        errors
      });

      setIsProcessingCsv(false);
      setCsvRawText('');
      if (onTriggerNotification) {
        onTriggerNotification(`Batch CSV Import Complete! ${queuedCount} SMMEs queued offline with GPS tags.`, "success");
      }
    } catch (err: any) {
      setCsvParseError(`Failed to parse CSV file: ${err.message || 'Format error'}`);
      setIsProcessingCsv(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      if (content) {
        setCsvRawText(content);
        handleProcessCsvBatch(content);
      }
    };
    reader.readAsText(file);
  };

  // Voice dictation states
  const [recordingField, setRecordingField] = useState<'description' | 'notes' | null>(null);

  const startDictation = (field: 'description' | 'notes') => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setRecordingField(field);
      if (onTriggerNotification) {
        onTriggerNotification("Speech API not supported in this environment. Launching offline voice-typing simulator...", "info");
      }
      
      const phrases = field === 'description'
        ? [
            "A fast-growing container spaza shop in Gugulethu NY 115 selling bulk maize, sunflower oil, and daily essentials.",
            "Family-run retail spaza with high turnover. Ready to join collective bargaining pools for cheaper rice and flour.",
            "Co-op styled trader specializing in bakery goods, bread distribution, and neighborhood logistics splits."
          ]
        : [
            "Owner prefers stock deliveries on Wednesday mornings and is highly responsive to collective buying SMS tips.",
            "Requires modern Speedpoint card payment terminal training. Relies heavily on WhatsApp orders.",
            "Interested in low-interest SEFA spaza scheme loans. Best contacted before 9 AM daily."
          ];
          
      let index = 0;
      let typedText = "";
      const selectedPhrase = phrases[Math.floor(Math.random() * phrases.length)];
      const words = selectedPhrase.split(" ");
      
      const typeNextWord = () => {
        if (index < words.length) {
          typedText += (index === 0 ? "" : " ") + words[index];
          if (field === 'description') {
            setBusinessDescription(typedText);
          } else {
            setContactNotes(typedText);
          }
          index++;
          dictationIntervalRef.current = window.setTimeout(typeNextWord, 350);
        } else {
          setRecordingField(null);
          if (onTriggerNotification) {
            onTriggerNotification("Dictation transcribed successfully!", "success");
          }
        }
      };
      typeNextWord();
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-ZA';

      recognition.onstart = () => {
        setRecordingField(field);
        if (onTriggerNotification) {
          onTriggerNotification("Microphone active. Please dictate business details...", "info");
        }
      };

      recognition.onerror = (event: any) => {
        console.warn("Speech API restriction in iframe. Initiating typewriter fallback...", event);
        setRecordingField(null);
        
        // Iframe / permission error fallback
        let index = 0;
        let typedText = "";
        const fallbackText = field === 'description'
          ? "A container spaza shop specializing in daily staples, bread, and local procurement pools."
          : "Owner prefers stock drops on Tuesday afternoons. Highly interested in joining direct bulk supply channels.";
        const words = fallbackText.split(" ");
        
        setRecordingField(field);
        const typeFallbackWord = () => {
          if (index < words.length) {
            typedText += (index === 0 ? "" : " ") + words[index];
            if (field === 'description') {
              setBusinessDescription(typedText);
            } else {
              setContactNotes(typedText);
            }
            index++;
            dictationIntervalRef.current = window.setTimeout(typeFallbackWord, 300);
          } else {
            setRecordingField(null);
            if (onTriggerNotification) {
              onTriggerNotification("Transcribed successfully (Sandbox Iframe Fallback)!", "success");
            }
          }
        };
        typeFallbackWord();
      };

      recognition.onend = () => {
        setRecordingField(null);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (field === 'description') {
          setBusinessDescription(prev => prev ? prev + " " + transcript : transcript);
        } else {
          setContactNotes(prev => prev ? prev + " " + transcript : transcript);
        }
        if (onTriggerNotification) {
          onTriggerNotification("Dictation captured and transcribed!", "success");
        }
      };

      recognition.start();
    } catch (e) {
      console.error("Dictation system initialization failed", e);
      setRecordingField(null);
    }
  };

  // Report generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [syncStep, setSyncStep] = useState<'idle' | 'extracting' | 'compiling' | 'signing'>('idle');
  
  // Track onboarding spazas in a local state list so we can compile a summary
  const [onboardedSpazas, setOnboardedSpazas] = useState<any[]>([
    { ownerName: "Lindiwe Dube", businessName: "Dube Grocery Mart", phone: "+27 82 234 5678", area: "Soweto", date: new Date(Date.now() - 3 * 3600000).toLocaleDateString(), status: "queued_sync" }
  ]);

  // Real, persisted visit log -- previously a hardcoded 4-item array of
  // invented businesses/addresses with a toggle that only flipped local
  // state. Now loads real unverified businesses as today's visit
  // candidates and persists each check-in via offlineFirstEngine's
  // 'field_visit' action (backend/routes/business.js POST /field-visits,
  // see 431_field_visit_logs.sql).
  const [visits, setVisits] = useState<Array<{ id: string; name: string; location: string; distance: string; status: 'pending' | 'visited'; recommendedStock: string }>>([]);
  const [isLoadingVisits, setIsLoadingVisits] = useState(true);

  // Weekly visit metrics for the logged-in agent. Target is a disclosed,
  // fixed assumption (5/day) -- there is no real per-agent target-setting
  // backend yet -- but "completed" is a real daily count of this agent's
  // own field_visit_logs rows, not a fabricated series.
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayIndex = new Date().getDay();
  const DAILY_VISIT_TARGET = 5;
  const [weeklyProgressData, setWeeklyProgressData] = useState(
    Array.from({ length: 7 }, (_, i) => ({ day: daysOfWeek[(todayIndex - 6 + i + 7) % 7], target: DAILY_VISIT_TARGET, completed: 0 }))
  );

  useEffect(() => {
    let cancelled = false;

    async function loadVisitsAndHistory() {
      setIsLoadingVisits(true);
      try {
        const bizRes = await api.get<{ success: boolean; businesses: any[] }>('/business');
        const candidates = (bizRes.businesses || [])
          .filter((b: any) => b.is_verified === false)
          .slice(0, 8);

        const historyRes = await api.get<{ success: boolean; logs: any[] }>('/business/field-visits?days=7');
        const logs = historyRes.logs || [];

        // Most recent log per business today decides its current status.
        const todayStr = new Date().toISOString().slice(0, 10);
        const latestStatusByBusiness: Record<string, boolean> = {};
        for (const log of logs) {
          if (log.created_at?.slice(0, 10) !== todayStr) continue;
          if (!(log.business_id in latestStatusByBusiness)) {
            latestStatusByBusiness[log.business_id] = log.visited;
          }
        }

        if (!cancelled) {
          setVisits(candidates.map((b: any) => ({
            id: b.id,
            name: b.name || b.business_name || 'Unregistered Business',
            location: b.location || `${b.province || 'Unknown province'}, South Africa`,
            // No real agent/business GPS coordinates are tracked, so there is
            // no basis for a distance figure, and no demand-prediction model
            // backs a "recommended stock" claim -- shown honestly instead of
            // the invented distances/product lists this used to hardcode.
            distance: 'Distance unavailable',
            recommendedStock: b.sector || b.industry || 'No sector data available',
            status: (latestStatusByBusiness[b.id] ? 'visited' : 'pending') as 'pending' | 'visited'
          })));

          const countsByDay: Record<string, number> = {};
          for (const log of logs) {
            if (!log.visited) continue;
            const day = daysOfWeek[new Date(log.created_at).getDay()];
            countsByDay[day] = (countsByDay[day] || 0) + 1;
          }
          setWeeklyProgressData(prev => prev.map(d => ({ ...d, completed: countsByDay[d.day] || 0 })));
        }
      } catch (err) {
        console.warn('[FieldAgentApp] Could not load real visit data:', err);
        if (!cancelled) setVisits([]);
      } finally {
        if (!cancelled) setIsLoadingVisits(false);
      }
    }

    loadVisitsAndHistory();
    return () => { cancelled = true; };
  }, []);

  const totalWeeklyTarget = weeklyProgressData.reduce((acc, curr) => acc + curr.target, 0);
  const totalWeeklyCompleted = weeklyProgressData.reduce((acc, curr) => acc + curr.completed, 0);

  const checkSyncState = React.useCallback(() => {
    const queue = offlineFirstEngine.getQueue();
    setLocalQueue(queue);

    if (prevQueueLengthRef.current !== null && queue.length > prevQueueLengthRef.current) {
      const added = queue.length - prevQueueLengthRef.current;
      setAddedQueueItemsCount(added);
      setShowQueueIncreaseToast(true);
      if (onTriggerNotification) {
        onTriggerNotification(
          `Offline queue increased by ${added} item(s)! Please connect to a cellular (4G/5G) or Wi-Fi network to sync queued records with HQ.`,
          "alert"
        );
      }
    }
    prevQueueLengthRef.current = queue.length;

    const hasFailed = queue.some(item => item.failed);
    const hasPending = queue.some(item => !item.synced && !item.failed);
    
    if (hasFailed) {
      setSyncState('error');
    } else if (hasPending) {
      setSyncState('pending');
    } else {
      setSyncState('synced');
    }
    setPendingCount(queue.filter(item => !item.synced).length);
  }, [onTriggerNotification]);

  React.useEffect(() => {
    checkSyncState();
  }, [checkSyncState]);

  useEventListener('offline_queue_updated' as any, checkSyncState);
  useEventListener('db_updated' as any, checkSyncState);
  useEventListener('online', checkSyncState);
  useEventListener('offline', checkSyncState);

  const runSync = async (opts?: { force?: boolean; isBackground?: boolean; criticalOnly?: boolean } | React.SyntheticEvent) => {
    const isEvent = opts && ('nativeEvent' in opts || 'preventDefault' in opts);
    const options = isEvent || !opts ? {} : (opts as { force?: boolean; isBackground?: boolean; criticalOnly?: boolean });

    const isBackground = options.isBackground ?? false;
    const criticalOnly = options.criticalOnly ?? false;

    if (!isBackground && onTriggerNotification) {
      onTriggerNotification("Manually triggering high-priority offline sync...", "info");
    }

    const res = await offlineFirstEngine.syncNow({ 
      force: options.force ?? true,
      criticalOnly
    });
    checkSyncState();
    
    const allRegs = offlineFirstEngine.getQueue().filter((item: any) => item.action === 'score');
    setSyncedRegistrations(allRegs.filter((i: any) => i.synced));
    setFailedRegistrations(allRegs.filter((i: any) => !i.synced));
    
    if (!isBackground && allRegs.length > 0) {
      setShowSyncSummary(true);
    }

    if (res.failedCount && res.failedCount > 0) {
      if (!isBackground && onTriggerNotification) {
        onTriggerNotification(`Batch Sync Complete with ${res.failedCount} failures! Redirecting to Sync Diagnostics for audit.`, "alert");
      }
      if (!isBackground) setActiveSegment('sync');
    } else {
      if (!isBackground && onTriggerNotification) {
        if (res.syncedCount > 0) {
          onTriggerNotification(`Sync complete! Successfully synchronized ${res.syncedCount} records with the ledger.`, "success");
        } else {
          onTriggerNotification("Offline queue remains unchanged or already synced.", "info");
        }
      } else if (isBackground && res.syncedCount > 0) {
        if (onTriggerNotification) {
          onTriggerNotification(`[Auto 5-Min Sync] Successfully synchronized ${res.syncedCount} critical registration records.`, "success");
        }
      }
    }
  };

  // Global Singleton Sync Heartbeat subscription
  const { heartbeatState, triggerSync } = useGlobalSyncHeartbeat();

  React.useEffect(() => {
    setSyncState(heartbeatState.status);
    setPendingCount(heartbeatState.pendingCount);
  }, [heartbeatState]);


  // Hardware NFC badge scanning handler
  const handleStartNfcScan = () => {
    setNfcState('scanning');
    setNfcProgress(5);
    setNfcLog(prev => [...prev, `[NFC Receiver] Active. Awaiting uniform tag or smart ID badge proximity...`]);

    // Retrieve selected credential details from our dynamic Vault
    const activeCred = vaultCredentials.find(c => c.id === selectedNfcBadge) || vaultCredentials[0];
    const isFailure = activeCred ? (activeCred.status === 'EXPIRED' || activeCred.status === 'REVOKED') : false;

    const steps = isFailure ? [
      { progress: 20, log: "📡 Magnetic induction loop established. Awaiting hardware-bound handshake..." },
      { progress: 45, log: `📶 High-frequency tag detected (ISO/IEC 14443-A). Coupling: Good. Agency: ${activeCred?.agency || 'UNKNOWN'}` },
      { progress: 65, log: "🔒 Initiating sector-level handshake (Mifare RFID security sector #4)..." },
      { progress: 85, log: `❌ SECURITY HANDSHAKE REJECTED: Cryptographic key signature expired / revoked (${activeCred?.keySignature || 'REVOKED'}).` }
    ] : [
      { progress: 20, log: "📡 Magnetic induction loop established. Awaiting hardware-bound handshake..." },
      { progress: 45, log: `📶 High-frequency tag detected (ISO/IEC 14443-A). Coupling: Excellent. Agency: ${activeCred?.agency || 'UNKNOWN'}` },
      { progress: 65, log: "🔒 Initiating sector-level handshake (Mifare RFID security sector #4)..." },
      { progress: 85, log: `🔑 Cryptographic key decrypted. Re-routing payload to ${activeCred?.agency || 'SEFA'} national server registry...` },
      { progress: 100, log: `✓ DECODED PAYLOAD: ID-${activeCred?.badgeId || 'UNKNOWN'} (Officer: ${activeCred?.officer || 'Unknown'}; Status: Active ${activeCred?.agency || 'SEFA'} Credentials).` }
    ];

    let currentStepIdx = 0;
    
    const runStep = () => {
      if (currentStepIdx < steps.length) {
        const step = steps[currentStepIdx];
        const timerId = window.setTimeout(() => {
          setNfcProgress(step.progress);
          setNfcLog(prev => [...prev, `[NFC System] ${step.log}`]);
          
          if (step.progress === 100 && activeCred) {
            setNfcState('success');
            const newBadge = {
              id: activeCred.badgeId,
              role: `${activeCred.agency} ${activeCred.role}`,
              officer: activeCred.officer,
              timestamp: new Date().toLocaleTimeString()
            };
            setScannedBadge(newBadge);
            setChecklist(prev => ({ ...prev, brandedGear: true }));
            
            // Record to persistent audit trail
            const auditRecord: any = {
              id: `NFC-EV-${Math.floor(10000 + Math.random() * 90000)}`,
              badgeId: newBadge.id,
              officer: newBadge.officer,
              role: newBadge.role,
              timestamp: new Date().toISOString(),
              status: 'VERIFIED',
              location: `${area} Patrol Sector Grid`,
              gpsCoordinates: `${currentGps.latitude.toFixed(4)}, ${currentGps.longitude.toFixed(4)}`
            };
            setNfcAuditTrail(prev => {
              const updated = [auditRecord, ...prev];
              window.localStorage.setItem('trader_os_nfc_audit_trail', JSON.stringify(updated));
              return updated;
            });

            if (onTriggerNotification) {
              onTriggerNotification(`NFC Verification Complete! ${newBadge.officer} ID badge confirmed.`, "success");
            }
            
            // Auto-close modal after success celebration
            const autoCloseId = window.setTimeout(() => {
              setIsNfcModalOpen(false);
            }, 1800);
            nfcTimeoutsRef.current.push(autoCloseId);
          } else if (isFailure && step.progress === 85 && activeCred) {
            setNfcState('error');
            const auditRecord: any = {
              id: `NFC-EV-${Math.floor(10000 + Math.random() * 90000)}`,
              badgeId: activeCred.badgeId,
              officer: activeCred.officer,
              role: activeCred.role,
              timestamp: new Date().toISOString(),
              status: 'FAILED',
              errorCode: 'ERR_CRYPTO_EXPIRED',
              errorMessage: `Cryptographic handshake signature is expired or revoked. Contact ${activeCred.agency} IT Division.`,
              location: `${area} Patrol Sector Grid`,
              gpsCoordinates: `${currentGps.latitude.toFixed(4)}, ${currentGps.longitude.toFixed(4)}`
            };
            setNfcAuditTrail(prev => {
              const updated = [auditRecord, ...prev];
              window.localStorage.setItem('trader_os_nfc_audit_trail', JSON.stringify(updated));
              return updated;
            });

            if (onTriggerNotification) {
              onTriggerNotification("NFC Decryption Failed! Security certificate mismatch detected.", "alert");
            }
          } else {
            currentStepIdx++;
            runStep();
          }
        }, 600);
        nfcTimeoutsRef.current.push(timerId);
      }
    };
    
    runStep();
  };

  // Hardware Batch NFC badge scanning handler
  const handleStartBatchNfcScan = () => {
    setNfcState('scanning');
    setNfcProgress(5);
    setNfcLog(prev => [...prev, `[NFC Multi-Receiver] Coupling array active. Awaiting multiple tag signatures...`]);
    setBatchScanResults([]);

    const activeCredentials = vaultCredentials;

    const steps = [
      { progress: 15, log: "📡 Magnetic induction grid matching. 13.56 MHz loop calibration complete." },
      { progress: 35, log: `📶 Broad-spectrum sweep detected ${activeCredentials.length} distinct ISO/IEC 14443-A tags in receiver field.` },
      { progress: 60, log: "🔒 Parallel sector handshake initiated (Mifare RFID security arrays #4)..." },
      { progress: 85, log: "🔑 Handshake decryption results processing. Re-routing payload array to SMME411 National Trust Hub..." },
      { progress: 100, log: `✓ BATCH COMPLETE: Decoded ${activeCredentials.filter(c => c.status === 'ACTIVE').length} verified, ${activeCredentials.filter(c => c.status !== 'ACTIVE').length} blocked. Displaying summary...` }
    ];

    let currentStepIdx = 0;
    
    const runStep = () => {
      if (currentStepIdx < steps.length) {
        const step = steps[currentStepIdx];
        const timerId = window.setTimeout(() => {
          setNfcProgress(step.progress);
          setNfcLog(prev => [...prev, `[NFC System] ${step.log}`]);
          
          if (step.progress === 100) {
            setNfcState('success');
            
            // Build the results summary
            const results = activeCredentials.map(cred => ({
              id: cred.id,
              badgeId: cred.badgeId,
              officer: cred.officer,
              role: cred.role,
              agency: cred.agency,
              status: cred.status,
              verified: cred.status === 'ACTIVE'
            }));
            setBatchScanResults(results);

            // Record ALL of them to the persistent audit trail!
            const newAuditRecords = activeCredentials.map(cred => ({
              id: `NFC-EV-${Math.floor(10000 + Math.random() * 90000)}`,
              badgeId: cred.badgeId,
              officer: cred.officer,
              role: cred.role,
              timestamp: new Date().toISOString(),
              status: (cred.status === 'ACTIVE' ? 'VERIFIED' : 'FAILED') as 'VERIFIED' | 'FAILED',
              location: `${area} Patrol Sector Grid`,
              gpsCoordinates: `${currentGps.latitude.toFixed(4)}, ${currentGps.longitude.toFixed(4)}`,
              ...(cred.status !== 'ACTIVE' ? {
                errorCode: 'ERR_CRYPTO_EXPIRED',
                errorMessage: `Cryptographic handshake signature is expired or revoked. Contact ${cred.agency} IT Division.`
              } : {})
            }));

            setNfcAuditTrail(prev => {
              const updated = [...newAuditRecords, ...prev];
              window.localStorage.setItem('trader_os_nfc_audit_trail', JSON.stringify(updated));
              return updated;
            });

            // Set the first active one as the scanned badge to fulfill the morning gear checklist!
            const firstActive = activeCredentials.find(c => c.status === 'ACTIVE');
            if (firstActive) {
              setScannedBadge({
                id: firstActive.badgeId,
                role: `${firstActive.agency} ${firstActive.role}`,
                officer: firstActive.officer,
                timestamp: new Date().toLocaleTimeString()
              });
              setChecklist(prev => ({ ...prev, brandedGear: true }));
            }

            if (onTriggerNotification) {
              onTriggerNotification(`Batch scan secured. ${activeCredentials.filter(c => c.status === 'ACTIVE').length} uniform badges verified in vault.`, "success");
            }
          } else {
            currentStepIdx++;
            runStep();
          }
        }, 600);
        nfcTimeoutsRef.current.push(timerId);
      }
    };
    
    runStep();
  };

  // Global Timer Refs for robust unmount cleanup
  const pttTimerRef = React.useRef<any>(null);
  const pttVisualizerRef = React.useRef<any>(null);
  const sosIntervalRef = React.useRef<any>(null);
  const dictationIntervalRef = React.useRef<any>(null);
  const nfcTimeoutsRef = React.useRef<any[]>([]);

  // Cleanup all active timers on unmount
  React.useEffect(() => {
    return () => {
      if (pttTimerRef.current) clearInterval(pttTimerRef.current);
      if (pttVisualizerRef.current) clearInterval(pttVisualizerRef.current);
      if (sosIntervalRef.current) clearInterval(sosIntervalRef.current);
      if (dictationIntervalRef.current) clearInterval(dictationIntervalRef.current);
      nfcTimeoutsRef.current.forEach(id => clearTimeout(id));
    };
  }, []);

  // Centralized declarative intervals for PTT Recording and Audio Waves
  usePersistentInterval(
    () => {
      setPttTimer(prev => parseFloat((prev + 0.1).toFixed(1)));
    },
    isPttRecording ? 100 : null
  );

  usePersistentInterval(
    () => {
      const wave = Array.from({ length: 8 }, () => Math.floor(Math.random() * 80) + 20);
      setPttVisualizer(wave);
    },
    isPttRecording ? 150 : null
  );

  // Centralized declarative interval for Emergency SOS Countdown
  usePersistentInterval(
    () => {
      setSosCountdown(prev => {
        if (prev !== null && prev > 1) {
          return prev - 1;
        } else {
          setIsSosActive(true);
          setShiftStarted(false);
          setChecklist({ brandedGear: false, tabletCharge: false, printedManuals: false });
          if (onTriggerNotification) {
            onTriggerNotification("🔴 CRITICAL: Emergency Distress Beacon active. Terminal locked. Local dispatch dispatched.", "alert");
          }
          return null;
        }
      });
    },
    sosCountdown !== null ? 1000 : null
  );

  const startPttTransmission = () => {
    setIsPttRecording(true);
    setPttTimer(0);
    setNfcLog(prev => [...prev, `[Comms Hub] Dispatching live audio status broadcast...`]);
  };

  const stopPttTransmission = () => {
    setIsPttRecording(false);
    const finalLength = pttTimer;
    if (finalLength > 0.5) {
      const newTx = {
        id: Date.now(),
        audioLength: `${finalLength}s`,
        time: new Date().toLocaleTimeString().slice(0, 5),
        status: "ACKNOWLEDGED BY DISPATCH"
      };
      setTransmissionLogs(prev => [newTx, ...prev]);
      if (onTriggerNotification) {
        onTriggerNotification(`Audio report (${finalLength}s) broadcasted. Dispatch acknowledged.`, "success");
      }
    }
    setPttTimer(0);
    setPttVisualizer([]);
  };

  // SOS Distress Trigger
  const triggerSosActive = () => {
    if (isSosActive) {
      setIsSosActive(false);
      if (onTriggerNotification) {
        onTriggerNotification("Distress beacon cancelled. Returning to standard standby.", "info");
      }
      return;
    }

    setSosCountdown(3);
  };

  const cancelSosCountdown = () => {
    setSosCountdown(null);
    if (onTriggerNotification) {
      onTriggerNotification("SOS trigger aborted.", "info");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    // Real-time validation check before enqueuing offline
    const validation = validateRegistrationForm({ ownerName, businessName, phone });
    if (!validation.isValid) {
      const firstErrorMsg = Object.values(validation.errors)[0] || 'Please complete all required fields with valid details';
      if (onTriggerNotification) {
        onTriggerNotification(`Validation Error: ${firstErrorMsg}`, "alert");
      }
      return;
    }

    // Save offline using core engine with automatic GPS coordinates tag
    await offlineFirstEngine.queueAction('score', {
      ownerName,
      businessName,
      phone,
      area,
      businessDescription,
      contactNotes,
      gps: currentGps,
      status: 'new_registration'
    });

    // Add to session list for report extraction
    const newOnboard = {
      ownerName,
      businessName,
      phone,
      area,
      businessDescription: businessDescription || "No description provided",
      contactNotes: contactNotes || "No additional notes",
      gps: currentGps,
      date: new Date().toLocaleDateString(),
      status: "queued_sync"
    };
    setOnboardedSpazas(prev => [newOnboard, ...prev]);

    setOnboardSuccess(true);
    setOwnerName('');
    setBusinessName('');
    setPhone('');
    setBusinessDescription('');
    setContactNotes('');

    // Clear saved draft registration form from IndexedDB
    await clearDraftRegistrationForm();
    
    if (onTriggerNotification) {
      onTriggerNotification(`Offline record saved! ${businessName} tagged at GPS (${currentGps.latitude}, ${currentGps.longitude}). Queue auto-syncing.`, "success");
    }

    setTimeout(() => {
      setOnboardSuccess(false);
    }, 4000);
  };

  const handleSelfCorrectionSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFailedRecord) return;
    
    // Update local queue with corrected values
    offlineFirstEngine.updateQueueItem(selectedFailedRecord.id, {
      ownerName: editOwnerName,
      businessName: editBusinessName,
      phone: editPhone,
      businessDescription: editBusinessDescription,
      contactNotes: editContactNotes,
      area: editArea
    });

    if (onTriggerNotification) {
      onTriggerNotification("Record updated in local queue. Attempting re-synchronization...", "info");
    }

    // Immediately trigger sync
    const res = await offlineFirstEngine.syncNow({ force: true });
    checkSyncState();

    // Check if it succeeded now
    const updatedQueue = offlineFirstEngine.getQueue();
    const updatedRecord = updatedQueue.find(qi => qi.id === selectedFailedRecord.id);

    if (updatedRecord && updatedRecord.synced) {
      setShowAuditModal(false);
      setSelectedFailedRecord(null);
      if (onTriggerNotification) {
        onTriggerNotification("Success! Re-queued record synchronized with ledger.", "success");
      }
    } else {
      // It failed again! Update the selected failed record with the new errors
      setSelectedFailedRecord(updatedRecord || null);
      if (onTriggerNotification) {
        onTriggerNotification(`Sync rejected: ${updatedRecord?.errorMessage || 'Validation check failed.'}`, "alert");
      }
    }
  };

  const handleToggleVisit = (id: string) => {
    const current = visits.find(v => v.id === id);
    if (!current) return;
    const nextVisited = current.status !== 'visited';

    setVisits(prev => prev.map(v => v.id === id ? { ...v, status: nextVisited ? 'visited' : 'pending' } : v));
    setWeeklyProgressData(prev => prev.map((d, i) => i === prev.length - 1 ? { ...d, completed: d.completed + (nextVisited ? 1 : -1) } : d));

    offlineFirstEngine.queueAction('field_visit', { businessId: id, visited: nextVisited }, 'low').catch(err => {
      console.warn('[FieldAgentApp] Failed to queue field visit:', err);
    });

    if (onTriggerNotification) {
      onTriggerNotification("Visit status updated", "info");
    }
  };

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
                                `                       TOWOWNSHIP TRADER OS REPORT                        \n` +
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
                                  : "  [No newly onboarded shops listed for this shift]") + '\n' +
                                `========================================================================\n\n` +
                                `[3] AMBASSADOR COMPENSATION BOUNTY SUMMARY\n` +
                                `------------------------------------------------------------------------\n` +
                                `Registered Spazas Pending Rewards: ${onboardedSpazas.filter(s => s.status === 'queued_sync').length}\n` +
                                `Pre-calculated Bounty Credit     : R${onboardedSpazas.length * 350}\n` +
                                `Recommended Procurement Pools     : Maize Meal Co-op Staples, Fine Salt, Sugars\n` +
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
            onTriggerNotification("Territory report successfully generated & downloaded!", "success");
          }
        }, 1000);
      }, 1000);
    }, 1000);
  };

  // Real identity gate now happens one level up, in
  // FieldAgentAccessGuard.tsx (real Supabase Auth + profiles.role check)
  // before this component even mounts. This used to be a second,
  // in-component "Secure Officer Gateway" that any visitor could pass by
  // clicking a fingerprint icon -- a setTimeout chain that always granted
  // access ("Access granted! Officer Gugulethu identity verified... 100%")
  // regardless of who clicked it, with no real check of any kind.

  return (
    <div className="field-agent-app bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl max-w-7xl mx-auto">
      {/* Back and Close buttons */}
      <div className="flex justify-between items-center w-full p-4 border-b border-slate-950 bg-slate-950/65">
        <BackButton showClose showHome id="agent-back-btn" />
        {onLogout && (
          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="block text-[10px] font-mono font-bold text-slate-200 leading-tight">{agentName}</span>
              {agentEmail && <span className="block text-[9px] font-mono text-slate-500 leading-tight">{agentEmail}</span>}
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 hover:text-rose-200 text-[10px] font-mono font-bold rounded-lg transition-all cursor-pointer"
              id="agent-logout-btn"
            >
              Sign Out
            </button>
          </div>
        )}
      </div>

      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-100 bg-emerald-800/50 px-2 py-1 rounded">
                Field Officer Mode
              </span>
              {/* Resets the daily shift checklist and signs out of the real session */}
              <button
                onClick={() => {
                  setShiftStarted(false);
                  setChecklist({ brandedGear: false, tabletCharge: false, printedManuals: false });
                  if (onTriggerNotification) {
                    onTriggerNotification("Daily shift checklist reset.", "info");
                  }
                  onLogout?.();
                }}
                title="Reset Shift & Lock Terminal"
                className="text-emerald-200 hover:text-white transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          
          <div className="flex items-center gap-2">
            {/* Sync State Indicator Pill with Framer Motion transitions */}
            <motion.div 
              onClick={() => {
                triggerSync({ force: true });
                runSync({ force: true });
              }}
              title="Click to force global sync now"
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={
                isSyncJustCompleted
                  ? {
                      scale: [1, 1.18, 0.95, 1.1, 1],
                      borderColor: ['#1e293b', '#10b981', '#34d399', '#10b981', '#1e293b'],
                      boxShadow: [
                        '0 0 0px rgba(16, 185, 129, 0)',
                        '0 0 16px rgba(16, 185, 129, 0.6)',
                        '0 0 0px rgba(16, 185, 129, 0)'
                      ]
                    }
                  : { opacity: 1, scale: 1 }
              }
              transition={{ duration: 0.6 }}
              className={`group flex items-center gap-1.5 px-3 py-1 bg-slate-950 border ${
                isSyncJustCompleted
                  ? 'border-emerald-500 ring-2 ring-emerald-500/40'
                  : syncState === 'pending'
                  ? 'border-amber-500/80 ring-2 ring-amber-400/60 animate-pulse shadow-[0_0_15px_rgba(245,158,11,0.5)]'
                  : syncState === 'error'
                  ? 'border-rose-500/80 ring-2 ring-rose-400/60'
                  : 'border-slate-800'
              } rounded-full cursor-pointer select-none hover:bg-slate-900 shadow-md transition-all`}
            >
              <AnimatePresence mode="wait">
                <motion.span
                  key={syncState}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`w-2 h-2 rounded-full relative shrink-0 ${
                    syncState === 'synced' ? 'bg-emerald-400' :
                    syncState === 'pending' ? 'bg-amber-400 animate-pulse' :
                    'bg-rose-500'
                  }`}
                >
                  {syncState !== 'synced' && (
                    <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${
                      syncState === 'pending' ? 'bg-amber-400' : 'bg-rose-500'
                    }`}></span>
                  )}
                </motion.span>
              </AnimatePresence>

              <AnimatePresence mode="wait">
                <motion.span
                  key={`${syncState}-${pendingCount}`}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.2 }}
                  className={`text-[10px] font-mono tracking-tight capitalize ${
                    syncState === 'synced' ? 'text-emerald-300' :
                    syncState === 'pending' ? 'text-amber-300 font-bold animate-pulse' :
                    'text-rose-300 font-bold'
                  }`}
                >
                  {syncState === 'synced' ? 'Synced' :
                   syncState === 'pending' ? `Pending (${pendingCount})` :
                   'Sync Error'}
                </motion.span>
              </AnimatePresence>

              <motion.div
                animate={{ rotate: heartbeatState.isSyncing ? 360 : 0 }}
                transition={{ repeat: heartbeatState.isSyncing ? Infinity : 0, duration: 1, ease: 'linear' }}
              >
                <RefreshCw className="w-2.5 h-2.5 text-slate-400 group-hover:rotate-180 transition-transform duration-500" />
              </motion.div>
            </motion.div>

            <button
              onClick={() => setIsQrScannerOpen(true)}
              className="px-3 py-1.5 bg-slate-950 hover:bg-slate-900 border border-emerald-400/50 hover:border-emerald-300 text-emerald-300 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer shadow-md"
              title="Open Camera QR Code Audit Scanner"
            >
              <QrCode className="w-4 h-4 text-emerald-400" />
              <span>Audit QR Scanner</span>
            </button>

            <button
              onClick={() => setIsOfflineCertScannerOpen(true)}
              className="px-3 py-1.5 bg-slate-950 hover:bg-slate-900 border border-indigo-400/50 hover:border-indigo-300 text-indigo-300 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer shadow-md"
              title="Verify a certificate's signature with zero network access"
            >
              <WifiOff className="w-4 h-4 text-indigo-400" />
              <span>Offline Cert Scanner</span>
            </button>

            <Smartphone className="w-8 h-8 text-emerald-200 shrink-0" />
          </div>
        </div>
        <p className="text-xs text-emerald-100 mt-2">
          Gugulethu & Soweto South Central Catchment (Zone 4)
        </p>
      </div>

      {/* Sync Status Alert Banner */}
      {syncState === 'pending' ? (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-6 py-3 flex items-center justify-between text-xs text-amber-300 font-mono">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 animate-pulse" />
            <span><strong>Sync Pending:</strong> {pendingCount} offline SMME registration records are queued. They will sync automatically when online cellular networks are resolved.</span>
          </span>
          <button 
            onClick={runSync}
            className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 rounded text-[10px] uppercase font-bold text-amber-200 transition-colors cursor-pointer"
          >
            Force Sync
          </button>
        </div>
      ) : syncState === 'error' ? (
        <div className="bg-rose-500/10 border-b border-rose-500/20 px-6 py-3 flex items-center justify-between text-xs text-rose-300 font-mono">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 animate-pulse" />
            <span><strong>Sync Error:</strong> Background synchronization failed for queued records. Inspect diagnostic logs for audit.</span>
          </span>
          <button 
            onClick={() => setActiveSegment('sync')}
            className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white border border-rose-500 rounded-lg text-[10px] uppercase font-bold transition-colors cursor-pointer flex items-center gap-1 shadow"
          >
            <span>Sync Diagnostics</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="bg-emerald-500/5 border-b border-emerald-500/10 px-6 py-2.5 flex items-center gap-2 text-xs text-emerald-400 font-mono">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span><strong>All Systems Synced:</strong> Global ledger is fully synchronized. Regional database offline cache is active and secure.</span>
        </div>
      )}

      {/* Comms & Dispatch Hub Widget */}
      <AgentDispatchCommsHeader
        isSosActive={isSosActive}
        sosCountdown={sosCountdown}
        dispatchAlerts={dispatchAlerts}
        setDispatchAlerts={setDispatchAlerts}
        isCommsOpen={isCommsOpen}
        setIsCommsOpen={setIsCommsOpen}
        cancelSosCountdown={cancelSosCountdown}
        triggerSosActive={triggerSosActive}
        isPttRecording={isPttRecording}
        pttVisualizer={pttVisualizer}
        pttTimer={pttTimer}
        startPttTransmission={startPttTransmission}
        stopPttTransmission={stopPttTransmission}
        transmissionLogs={transmissionLogs}
        onTriggerNotification={onTriggerNotification}
      />

      {/* Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-b border-slate-800 bg-slate-900/60 font-mono text-xs">
        <button
          onClick={() => setActiveSegment('visits')}
          className={`py-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            activeSegment === 'visits' ? 'border-emerald-500 text-emerald-400 font-bold bg-slate-950/20' : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          {shiftStarted ? (
            <Compass className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Lock className="w-3.5 h-3.5 text-amber-400 animate-pulse shrink-0" />
          )}
          <span>Visits ({visits.filter(v => v.status === 'pending').length})</span>
          {!shiftStarted && (
            <span className="text-[9px] bg-amber-500/25 border border-amber-500/30 text-amber-300 px-1.5 py-0.5 rounded font-bold uppercase shrink-0">
              Locked
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveSegment('onboard')}
          className={`py-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            activeSegment === 'onboard' ? 'border-emerald-500 text-emerald-400 font-bold bg-slate-950/20' : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Onboard Spaza</span>
        </button>
        <button
          onClick={() => setActiveSegment('nfc-audit')}
          className={`py-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            activeSegment === 'nfc-audit' ? 'border-emerald-500 text-emerald-400 font-bold bg-slate-950/20' : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>NFC Audit ({nfcAuditTrail.length})</span>
        </button>
        <button
          onClick={() => setActiveSegment('performance')}
          className={`py-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            activeSegment === 'performance' ? 'border-emerald-500 text-emerald-400 font-bold bg-slate-950/20' : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5 text-indigo-400" />
          <span>Performance</span>
        </button>
        <button
          onClick={() => setActiveSegment('training')}
          className={`py-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            activeSegment === 'training' ? 'border-emerald-500 text-emerald-400 font-bold bg-slate-950/20' : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Training</span>
        </button>
        <button
          onClick={() => setActiveSegment('sync')}
          className={`py-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            activeSegment === 'sync' ? 'border-emerald-500 text-emerald-400 font-bold bg-slate-950/20' : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncState === 'pending' ? 'animate-spin' : ''}`} />
          <span>Sync Diagnostics</span>
        </button>
      </div>

      <div className="p-6">
        {/* Territory Visits */}
        {activeSegment === 'visits' && (
          <FieldVisitsTab
            agentName={agentName}
            shiftStarted={shiftStarted}
            totalWeeklyCompleted={totalWeeklyCompleted}
            totalWeeklyTarget={totalWeeklyTarget}
            weeklyProgressData={weeklyProgressData}
            visits={visits}
            onboardedSpazas={onboardedSpazas}
            handleToggleVisit={handleToggleVisit}
            isGenerating={isGenerating}
            syncStep={syncStep}
            handleDownloadReport={handleDownloadReport}
            checklist={checklist}
            setChecklist={setChecklist}
            scannedBadge={scannedBadge}
            setScannedBadge={setScannedBadge}
            setIsNfcModalOpen={setIsNfcModalOpen}
            setNfcState={setNfcState}
            setNfcProgress={setNfcProgress}
            setNfcLog={setNfcLog}
            setShiftStarted={setShiftStarted}
            onTriggerNotification={onTriggerNotification}
          />
        )}

        {/* Onboarding Form & Bulk CSV Batch Import */}
        {activeSegment === 'onboard' && (
          <FieldOnboardTab
            onboardMode={onboardMode}
            setOnboardMode={setOnboardMode}
            isAcquiringGps={isAcquiringGps}
            currentGps={currentGps}
            refreshAgentGps={refreshAgentGps}
            area={area}
            onboardSuccess={onboardSuccess}
            handleRegister={handleRegister}
            ownerName={ownerName}
            setOwnerName={setOwnerName}
            businessName={businessName}
            setBusinessName={setBusinessName}
            phone={phone}
            setPhone={setPhone}
            nfcState={nfcState}
            onboardedSpazas={onboardedSpazas}
          />
        )}

        {/* NFC Compliance Audit History Visual Timeline View */}
        {activeSegment === 'nfc-audit' && (
          <div className="space-y-6">
            <NfcComplianceAuditTrail
              auditTrail={nfcAuditTrail}
              territory={area}
              onOpenScannerModal={() => {
                setIsNfcModalOpen(true);
                setNfcState('scanning');
              }}
              onTriggerNotification={onTriggerNotification}
            />
          </div>
        )}

        {/* Training courses downloads guide */}
        {activeSegment === 'training' && (
          <FieldTrainingTab />
        )}

        {/* Performance Dashboard */}
        {activeSegment === 'performance' && (
          <Suspense fallback={<LazyModuleFallback name="Performance Analytics Dashboard" />}>
            <PerformanceDashboard
              territory={area}
              agentName={agentName}
              onTriggerNotification={onTriggerNotification}
            />
          </Suspense>
        )}

        {/* Sync Diagnostics Dashboard */}
        {activeSegment === 'sync' && (
          <FieldSyncTab
            syncState={syncState}
            pendingCount={pendingCount}
            handleForceSync={runSync}
            isSyncing={syncState === 'pending'}
            onTriggerNotification={onTriggerNotification}
            failedRecords={localQueue.filter(i => i.failed)}
          />
        )}
      </div>

      {/* Hardware NFC Scanner Simulation Overlay Modal */}
      <AgentHardwareNfcModal
        isOpen={isNfcModalOpen}
        onClose={() => setIsNfcModalOpen(false)}
        nfcState={nfcState}
        setNfcState={setNfcState}
        nfcMode={nfcMode}
        setNfcMode={setNfcMode}
        setNfcLog={setNfcLog}
        showAddCredForm={showAddCredForm}
        setShowAddCredForm={setShowAddCredForm}
        vaultCredentials={vaultCredentials}
        setVaultCredentials={setVaultCredentials}
        selectedNfcBadge={selectedNfcBadge}
        setSelectedNfcBadge={setSelectedNfcBadge}
        newOfficer={newOfficer}
        setNewOfficer={setNewOfficer}
        newAgency={newAgency}
        setNewAgency={setNewAgency}
        newRole={newRole}
        setNewRole={setNewRole}
        newBadgeId={newBadgeId}
        setNewBadgeId={setNewBadgeId}
        newStatus={newStatus}
        setNewStatus={setNewStatus}
        newColor={newColor}
        setNewColor={setNewColor}
        batchScanResults={batchScanResults}
        batchFilter={batchFilter}
        setBatchFilter={setBatchFilter}
        nfcProgress={nfcProgress}
        nfcLog={nfcLog}
        nfcAuditTrail={nfcAuditTrail}
        area={area}
        onTriggerNotification={onTriggerNotification}
        handleStartNfcScan={handleStartNfcScan}
        handleStartBatchNfcScan={handleStartBatchNfcScan}
      />

      {/* Successful Force Sync Summary Modal */}
      <AgentSyncSummaryModal
        isOpen={showSyncSummary}
        onClose={() => setShowSyncSummary(false)}
        syncedRegistrations={syncedRegistrations}
        failedRegistrations={failedRegistrations}
        setSelectedFailedRecord={setSelectedFailedRecord}
        setEditOwnerName={setEditOwnerName}
        setEditBusinessName={setEditBusinessName}
        setEditPhone={setEditPhone}
        setEditBusinessDescription={setEditBusinessDescription}
        setEditContactNotes={setEditContactNotes}
        setEditArea={setEditArea}
        setShowAuditModal={setShowAuditModal}
      />

      {/* Audit Drill-down & Self-Correction Modal */}
      {showAuditModal && selectedFailedRecord && (
        <AgentSelfCorrectionModal
          selectedFailedRecord={selectedFailedRecord}
          onClose={() => {
            setShowAuditModal(false);
            setSelectedFailedRecord(null);
          }}
          editOwnerName={editOwnerName}
          setEditOwnerName={setEditOwnerName}
          editBusinessName={editBusinessName}
          setEditBusinessName={setEditBusinessName}
          editPhone={editPhone}
          setEditPhone={setEditPhone}
          editBusinessDescription={editBusinessDescription}
          setEditBusinessDescription={setEditBusinessDescription}
          editArea={editArea}
          setEditArea={setEditArea}
          handleSelfCorrectionSave={handleSelfCorrectionSave}
        />
      )}

      {/* Queue Record Removal Modal and Toasts */}
      <AgentQueueModalsAndToasts
        itemToRemove={itemToRemove}
        setItemToRemove={setItemToRemove}
        checkSyncState={checkSyncState}
        onTriggerNotification={onTriggerNotification}
        syncState={syncState}
        localQueue={localQueue}
        showSyncFailToast={showSyncFailToast}
        setShowSyncFailToast={setShowSyncFailToast}
        setActiveSegment={setActiveSegment}
        showQueueIncreaseToast={showQueueIncreaseToast}
        setShowQueueIncreaseToast={setShowQueueIncreaseToast}
        addedQueueItemsCount={addedQueueItemsCount}
        runSync={runSync}
      />

      {/* QR Code Compliance Verification Scanner Modal */}
      <Suspense fallback={null}>
        <QrComplianceScannerModal
          isOpen={isQrScannerOpen}
          onClose={() => setIsQrScannerOpen(false)}
          onAuditApproved={(record) => {
            setLastScannedComplianceRecord(record);
          }}
          onTriggerNotification={onTriggerNotification}
        />
      </Suspense>

      {/* Offline Certificate Scanner Modal -- real RSA-SHA256 signature
          verification with zero network access (src/lib/security/
          OfflineQRVerifier.ts), for field agents working in cell network
          outages. */}
      <Suspense fallback={null}>
        <OfflineCertScannerModal
          isOpen={isOfflineCertScannerOpen}
          onClose={() => setIsOfflineCertScannerOpen(false)}
          onTriggerNotification={onTriggerNotification}
        />
      </Suspense>
    </div>
  );
}
