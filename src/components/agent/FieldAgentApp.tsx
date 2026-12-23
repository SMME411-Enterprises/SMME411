// src/components/agent/FieldAgentApp.tsx
//
// NOTE: src/components/agents/ (plural) is a distinct module -- the AI
// Agent Workforce orchestrator UI. This directory (singular) is the
// human field-agent role's app.
import React, { useState, useEffect, Suspense } from 'react';
import { api } from '../../lib/api/APIClient';
import { PosCalculator, TaxCalculator } from '../../lib/modules';
import { useEventListener } from '../../hooks/useEventListener';
import { useTimerManager } from '../../hooks/useTimerManager';
import { usePersistentInterval, useGlobalSyncHeartbeat } from '../../hooks/usePersistentInterval';
import { useNfcScanner } from '../../hooks/useNfcScanner';
import { useNavigate } from 'react-router-dom';
import { getFieldAgentTier } from '../../lib/journey/roleProgress';
import { Card } from '../ui/Card';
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
import { useFieldAgentGps } from './hooks/useFieldAgentGps';
import { useFieldAgentShiftAndNfc } from './hooks/useFieldAgentShiftAndNfc';
import { useFieldAgentDispatchComms } from './hooks/useFieldAgentDispatchComms';
import { useFieldAgentVisits } from './hooks/useFieldAgentVisits';
import { useFieldAgentShiftReport } from './hooks/useFieldAgentShiftReport';
import { useFieldAgentRegistration } from './hooks/useFieldAgentRegistration';
import { useFieldAgentOfflineSync } from './hooks/useFieldAgentOfflineSync';

// Lazy-loaded feature sub-components for optimized initial mount time
const PerformanceDashboard = React.lazy(() => import('./PerformanceDashboard').then(m => ({ default: m.PerformanceDashboard })));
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

  // Progressive disclosure: NFC Audit, an advanced capability, unlocks at
  // silver tier (10+ real businesses onboarded by this agent). Everything
  // else stays open -- these are the core day-one operational tools, and
  // Performance in particular must stay visible unconditionally since it's
  // where the agent sees this count. See src/lib/journey/roleProgress.ts.
  const [onboardedCount, setOnboardedCount] = useState(0);
  useEffect(() => {
    api.get<any>('/business/agent/performance-summary')
      .then((res) => { if (res?.success) setOnboardedCount(res.onboardedCount || 0); })
      .catch(() => {});
  }, []);
  const fieldAgentTier = getFieldAgentTier(onboardedCount);
  const nfcAuditLocked = fieldAgentTier === 'bronze';

  const [area, setArea] = useState('Soweto');

  // QR Code Compliance Scanner & Offline Cert Scanner modal states
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [isOfflineCertScannerOpen, setIsOfflineCertScannerOpen] = useState(false);
  const [lastScannedComplianceRecord, setLastScannedComplianceRecord] = useState<any | null>(null);

  // CSV Batch Import mode toggle (single vs batch_csv). The actual batch
  // parsing/offline-queueing/sync logic lives entirely inside
  // CsvBatchImporter now -- this file used to carry its own complete,
  // separate implementation (parsing, GPS tagging, queuing to
  // offlineFirstEngine) that FieldOnboardTab never actually wired up
  // (it rendered <CsvBatchImporter onBatchImported={() => {}} />), so it
  // was dead code duplicating what CsvBatchImporter already does on its
  // own. Removed rather than kept alongside a second, unreachable
  // implementation; see handleCsvBatchImported for the one real bridge
  // this file still needs (feeding the shift report's onboardedSpazas list).
  const [onboardMode, setOnboardMode] = useState<'single' | 'batch_csv'>('single');

  const { currentGps, isAcquiringGps, refreshAgentGps } = useFieldAgentGps({ area, onTriggerNotification });

  const {
    checklist, setChecklist,
    shiftStarted, setShiftStarted,
    scannedBadge, setScannedBadge,
    isNfcModalOpen, setIsNfcModalOpen,
    selectedNfcBadge, setSelectedNfcBadge,
    nfcState, setNfcState,
    nfcProgress, setNfcProgress,
    nfcLog, setNfcLog,
    nfcMode, setNfcMode,
    batchScanResults, setBatchScanResults,
    batchFilter, setBatchFilter,
    vaultCredentials, setVaultCredentials,
    showAddCredForm, setShowAddCredForm,
    newOfficer, setNewOfficer,
    newRole, setNewRole,
    newAgency, setNewAgency,
    newBadgeId, setNewBadgeId,
    newStatus, setNewStatus,
    newColor, setNewColor,
    nfcAuditTrail, setNfcAuditTrail,
    handleStartNfcScan,
    handleStartBatchNfcScan,
    resetShift,
  } = useFieldAgentShiftAndNfc({ area, currentGps, onTriggerNotification, loadChecklistState, saveChecklistState });

  const {
    isCommsOpen, setIsCommsOpen,
    isPttRecording,
    pttTimer,
    pttVisualizer,
    dispatchAlerts, setDispatchAlerts,
    transmissionLogs,
    sosCountdown,
    isSosActive,
    startPttTransmission,
    stopPttTransmission,
    triggerSosActive,
    cancelSosCountdown,
  } = useFieldAgentDispatchComms({
    onTriggerNotification,
    onSosTriggered: resetShift,
    appendToNfcLog: (msg: string) => setNfcLog(prev => [...prev, msg]),
  });

  const {
    visits,
    isLoadingVisits,
    weeklyProgressData,
    totalWeeklyTarget,
    totalWeeklyCompleted,
    handleToggleVisit,
  } = useFieldAgentVisits({ onTriggerNotification });

  const {
    onboardedSpazas,
    addOnboarded,
    handleCsvBatchImported,
    isGenerating,
    syncStep,
    handleDownloadReport,
  } = useFieldAgentShiftReport({ visits, onTriggerNotification });

  const {
    ownerName, setOwnerName,
    businessName, setBusinessName,
    phone, setPhone,
    businessDescription, setBusinessDescription,
    contactNotes, setContactNotes,
    onboardSuccess,
    recordingField,
    startDictation,
    handleRegister,
  } = useFieldAgentRegistration({ area, setArea, currentGps, onTriggerNotification, onRegistered: addOnboarded });

  const {
    syncState,
    pendingCount,
    isSyncJustCompleted,
    showSyncSummary, setShowSyncSummary,
    syncedRegistrations,
    failedRegistrations,
    showSyncFailToast, setShowSyncFailToast,
    showQueueIncreaseToast, setShowQueueIncreaseToast,
    addedQueueItemsCount,
    localQueue,
    selectedFailedRecord, setSelectedFailedRecord,
    itemToRemove, setItemToRemove,
    showAuditModal, setShowAuditModal,
    editOwnerName, setEditOwnerName,
    editBusinessName, setEditBusinessName,
    editPhone, setEditPhone,
    editBusinessDescription, setEditBusinessDescription,
    editContactNotes, setEditContactNotes,
    editArea, setEditArea,
    queueFilter, setQueueFilter,
    searchQuery, setSearchQuery,
    exportQueueToCSV,
    checkSyncState,
    runSync,
    handleSelfCorrectionSave,
    heartbeatState,
    triggerSync,
  } = useFieldAgentOfflineSync({ onTriggerNotification, onSwitchToSyncTab: () => setActiveSegment('sync') });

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
          onClick={() => !nfcAuditLocked && setActiveSegment('nfc-audit')}
          disabled={nfcAuditLocked}
          title={nfcAuditLocked ? 'Unlocks at Silver tier (10+ businesses onboarded)' : undefined}
          className={`py-4 text-center border-b-2 flex items-center justify-center gap-2 ${
            nfcAuditLocked
              ? 'border-transparent text-slate-600 cursor-not-allowed opacity-60'
              : activeSegment === 'nfc-audit' ? 'border-emerald-500 text-emerald-400 font-bold bg-slate-950/20' : 'border-transparent text-slate-400 hover:text-slate-300'
          }`}
        >
          {nfcAuditLocked ? <Lock className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />}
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
            onBatchImported={handleCsvBatchImported}
          />
        )}

        {/* NFC Compliance Audit History Visual Timeline View */}
        {activeSegment === 'nfc-audit' && nfcAuditLocked && (
          <Card radius="2xl" padding="lg" className="text-center space-y-3 max-w-md mx-auto">
            <div className="w-12 h-12 bg-slate-950 border border-slate-800 rounded-full flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5 text-slate-500" />
            </div>
            <h3 className="text-sm font-bold text-slate-100">NFC Audit isn't unlocked yet</h3>
            <p className="text-xs text-slate-400">Unlocks at Silver tier -- onboard 10 real businesses to access it. You've onboarded {onboardedCount} so far.</p>
          </Card>
        )}
        {activeSegment === 'nfc-audit' && !nfcAuditLocked && (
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
