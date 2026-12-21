// src/components/agent/hooks/useFieldAgentShiftAndNfc.ts
//
// Extracted from FieldAgentApp.tsx -- see useFieldAgentGps.ts for
// context. Owns the daily pre-shift checklist together with the NFC
// uniform-badge scan simulation, the local credential vault, and the
// local compliance audit trail -- these are kept in one hook (rather
// than split further) because a successful NFC scan directly completes
// the checklist's "brandedGear" item and sets the scanned badge, and
// both groups share one IndexedDB persistence effect; splitting them
// into fully separate hooks would mean one hook reaching into another's
// setters, which is more fragile than keeping the real coupling explicit
// here. `resetShift` is exposed so useFieldAgentDispatchComms's SOS
// handler (a one-directional trigger, not a two-way coupling) can reset
// the checklist/shift without this hook needing to know about SOS.
//
// vaultCredentials/nfcAuditTrail are a LOCAL, self-declared badge list
// and scan log -- nothing in them is verified against CIPC, SARS, SEFA,
// or any other government database, and "keySignature" is just a
// locally-generated reference string, not a real cryptographic
// signature (see the original inline comments this carries forward).
import React, { useState } from 'react';

export interface VaultCredential {
  id: string;
  badgeId: string;
  officer: string;
  role: string;
  agency: string;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  keySignature: string;
  color: string;
}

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
  gpsCoordinates?: string;
  accuracyMeters?: number;
  patrolSector?: string;
  checkpointNumber?: number;
  distanceFromBaseKm?: number;
}

export function useFieldAgentShiftAndNfc({
  area,
  currentGps,
  onTriggerNotification,
  loadChecklistState,
  saveChecklistState,
}: {
  area: string;
  currentGps: { latitude: number; longitude: number };
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
  loadChecklistState: () => Promise<any>;
  saveChecklistState: (state: any) => Promise<void>;
}) {
  // Daily Pre-Shift Checklist state
  const [checklist, setChecklist] = useState({
    brandedGear: false,
    tabletCharge: false,
    printedManuals: false,
  });
  const [shiftStarted, setShiftStarted] = useState(false);
  const [scannedBadge, setScannedBadge] = useState<{ id: string; role: string; officer: string; timestamp: string } | null>(null);

  // Hardware NFC Uniform ID Badge Scan Simulation State
  const [isNfcModalOpen, setIsNfcModalOpen] = useState(false);
  const [selectedNfcBadge, setSelectedNfcBadge] = useState<string>('cred-gugulethu');
  const [nfcState, setNfcState] = useState<'idle' | 'scanning' | 'processing' | 'success' | 'error'>('idle');
  const [nfcProgress, setNfcProgress] = useState(0);
  const [nfcLog, setNfcLog] = useState<string[]>([]);
  const [nfcMode, setNfcMode] = useState<'single' | 'batch'>('single');
  const [batchScanResults, setBatchScanResults] = useState<Array<{
    id: string; badgeId: string; officer: string; role: string; agency: string; status: 'ACTIVE' | 'EXPIRED' | 'REVOKED'; verified: boolean;
  }>>([]);
  const [batchFilter, setBatchFilter] = useState<'ALL' | 'ACTIVE' | 'EXPIRED' | 'REVOKED'>('ALL');

  // Credential Vault State -- see file header.
  const [vaultCredentials, setVaultCredentials] = useState<VaultCredential[]>(() => {
    try {
      const saved = window.localStorage.getItem('trader_os_credential_vault');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [showAddCredForm, setShowAddCredForm] = useState(false);
  const [newOfficer, setNewOfficer] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newAgency, setNewAgency] = useState('CIPC');
  const [newBadgeId, setNewBadgeId] = useState('');
  const [newStatus, setNewStatus] = useState<'ACTIVE' | 'EXPIRED' | 'REVOKED'>('ACTIVE');
  const [newColor, setNewColor] = useState('emerald');

  // NFC Badge local compliance audit trail -- see file header.
  const [nfcAuditTrail, setNfcAuditTrail] = useState<NfcAuditRecord[]>(() => {
    try {
      const saved = window.localStorage.getItem('trader_os_nfc_audit_trail');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const nfcTimeoutsRef = React.useRef<any[]>([]);

  // 1. Initial load from IndexedDB on mount.
  React.useEffect(() => {
    let isMounted = true;
    loadChecklistState().then((saved: any) => {
      if (isMounted && saved) {
        if (saved.checklist) setChecklist(saved.checklist);
        if (saved.scannedBadge) setScannedBadge(saved.scannedBadge);
        if (typeof saved.shiftStarted === 'boolean') setShiftStarted(saved.shiftStarted);
      }
    }).catch(() => {});
    return () => { isMounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Persist checklist/badge/shift state to IndexedDB on change.
  React.useEffect(() => {
    saveChecklistState({ checklist, scannedBadge, shiftStarted }).catch(() => {});
  }, [checklist, scannedBadge, shiftStarted, saveChecklistState]);

  // Cleanup any in-flight NFC scan step timers on unmount.
  React.useEffect(() => {
    return () => {
      nfcTimeoutsRef.current.forEach(id => clearTimeout(id));
    };
  }, []);

  const resetShift = () => {
    setShiftStarted(false);
    setChecklist({ brandedGear: false, tabletCharge: false, printedManuals: false });
  };

  // Hardware NFC badge scanning handler
  const handleStartNfcScan = () => {
    setNfcState('scanning');
    setNfcProgress(5);
    setNfcLog(prev => [...prev, `[NFC Receiver] Active. Awaiting uniform tag or smart ID badge proximity...`]);

    // Retrieve selected credential details from our dynamic Vault
    const activeCred = vaultCredentials.find(c => c.id === selectedNfcBadge) || vaultCredentials[0];
    const isFailure = activeCred ? (activeCred.status === 'EXPIRED' || activeCred.status === 'REVOKED') : false;

    const steps = isFailure ? [
      { progress: 20, log: '📡 Magnetic induction loop established. Awaiting hardware-bound handshake...' },
      { progress: 45, log: `📶 High-frequency tag detected (ISO/IEC 14443-A). Coupling: Good. Agency: ${activeCred?.agency || 'UNKNOWN'}` },
      { progress: 65, log: '🔒 Initiating sector-level handshake (Mifare RFID security sector #4)...' },
      { progress: 85, log: `❌ SECURITY HANDSHAKE REJECTED: Cryptographic key signature expired / revoked (${activeCred?.keySignature || 'REVOKED'}).` },
    ] : [
      { progress: 20, log: '📡 Magnetic induction loop established. Awaiting hardware-bound handshake...' },
      { progress: 45, log: `📶 High-frequency tag detected (ISO/IEC 14443-A). Coupling: Excellent. Agency: ${activeCred?.agency || 'UNKNOWN'}` },
      { progress: 65, log: '🔒 Initiating sector-level handshake (Mifare RFID security sector #4)...' },
      { progress: 85, log: `🔑 Cryptographic key decrypted. Re-routing payload to ${activeCred?.agency || 'SEFA'} national server registry...` },
      { progress: 100, log: `✓ DECODED PAYLOAD: ID-${activeCred?.badgeId || 'UNKNOWN'} (Officer: ${activeCred?.officer || 'Unknown'}; Status: Active ${activeCred?.agency || 'SEFA'} Credentials).` },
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
              timestamp: new Date().toLocaleTimeString(),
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
              gpsCoordinates: `${currentGps.latitude.toFixed(4)}, ${currentGps.longitude.toFixed(4)}`,
            };
            setNfcAuditTrail(prev => {
              const updated = [auditRecord, ...prev];
              window.localStorage.setItem('trader_os_nfc_audit_trail', JSON.stringify(updated));
              return updated;
            });

            if (onTriggerNotification) {
              onTriggerNotification(`NFC Verification Complete! ${newBadge.officer} ID badge confirmed.`, 'success');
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
              gpsCoordinates: `${currentGps.latitude.toFixed(4)}, ${currentGps.longitude.toFixed(4)}`,
            };
            setNfcAuditTrail(prev => {
              const updated = [auditRecord, ...prev];
              window.localStorage.setItem('trader_os_nfc_audit_trail', JSON.stringify(updated));
              return updated;
            });

            if (onTriggerNotification) {
              onTriggerNotification('NFC Decryption Failed! Security certificate mismatch detected.', 'alert');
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
      { progress: 15, log: '📡 Magnetic induction grid matching. 13.56 MHz loop calibration complete.' },
      { progress: 35, log: `📶 Broad-spectrum sweep detected ${activeCredentials.length} distinct ISO/IEC 14443-A tags in receiver field.` },
      { progress: 60, log: '🔒 Parallel sector handshake initiated (Mifare RFID security arrays #4)...' },
      { progress: 85, log: '🔑 Handshake decryption results processing. Re-routing payload array to SMME411 National Trust Hub...' },
      { progress: 100, log: `✓ BATCH COMPLETE: Decoded ${activeCredentials.filter(c => c.status === 'ACTIVE').length} verified, ${activeCredentials.filter(c => c.status !== 'ACTIVE').length} blocked. Displaying summary...` },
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
              verified: cred.status === 'ACTIVE',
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
                errorMessage: `Cryptographic handshake signature is expired or revoked. Contact ${cred.agency} IT Division.`,
              } : {}),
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
                timestamp: new Date().toLocaleTimeString(),
              });
              setChecklist(prev => ({ ...prev, brandedGear: true }));
            }

            if (onTriggerNotification) {
              onTriggerNotification(`Batch scan secured. ${activeCredentials.filter(c => c.status === 'ACTIVE').length} uniform badges verified in vault.`, 'success');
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

  return {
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
  };
}
