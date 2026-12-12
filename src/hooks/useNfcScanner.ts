// src/hooks/useNfcScanner.ts
import { useState, useRef, useEffect, useCallback } from 'react';

export interface NfcBadgeCredential {
  id: string;
  badgeId: string;
  officer: string;
  rank: string;
  municipality: string;
  issuedDate: string;
  expiryDate: string;
  securityHash: string;
  status: 'active' | 'revoked' | 'pending';
}

export interface NfcAuditEntry {
  id: string;
  timestamp: string;
  badgeId: string;
  officer: string;
  location: string;
  action: string;
  status: 'VERIFIED' | 'FAILED' | 'FLAGGED';
  frequency: string;
  // Always true for entries this hook creates -- there is no real NFC/Web
  // NFC hardware read or server-side credential check behind any of
  // this, only a timed sequence of client-side log lines against a
  // locally-entered credential vault. Lets display components (
  // NfcAuditTable.tsx, NfcComplianceAuditTrail.tsx) label this data
  // honestly instead of presenting it as a real hardware audit log.
  simulated: true;
}

export interface UseNfcScannerOptions {
  vaultCredentials?: NfcBadgeCredential[];
  currentArea?: string;
  onTriggerNotification?: (message: string, type: 'info' | 'success' | 'alert' | 'warning') => void;
}

export function useNfcScanner(options: UseNfcScannerOptions = {}) {
  const { vaultCredentials = [], currentArea = 'Soweto Ward 12', onTriggerNotification } = options;

  const [isNfcModalOpen, setIsNfcModalOpen] = useState(false);
  const [selectedNfcBadge, setSelectedNfcBadge] = useState<string>('cred-gugulethu');
  const [nfcState, setNfcState] = useState<'idle' | 'scanning' | 'processing' | 'success' | 'error'>('idle');
  const [nfcProgress, setNfcProgress] = useState(0);
  const [nfcLog, setNfcLog] = useState<string[]>([]);
  const [nfcMode, setNfcMode] = useState<'single' | 'batch'>('single');
  const [batchScanResults, setBatchScanResults] = useState<Array<{ badgeId: string; officer: string; status: string }>>([]);

  // Local storage backed audit trail -- starts empty rather than seeded
  // with fabricated-looking historical entries (two invented officer
  // names/badge scans that never happened) before any real simulated
  // scan has run.
  const [nfcAuditTrail, setNfcAuditTrail] = useState<NfcAuditEntry[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = window.localStorage.getItem('trader_os_nfc_audit_trail');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to load initial NFC audit trail:', e);
    }
    return [];
  });

  const nfcTimeoutsRef = useRef<number[]>([]);

  const clearNfcTimers = useCallback(() => {
    nfcTimeoutsRef.current.forEach(id => window.clearTimeout(id));
    nfcTimeoutsRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearNfcTimers();
    };
  }, [clearNfcTimers]);

  const resetNfcState = useCallback(() => {
    clearNfcTimers();
    setNfcState('idle');
    setNfcProgress(0);
    setNfcLog([`[NFC Core] Engine standing by...`]);
  }, [clearNfcTimers]);

  const openScanner = useCallback(() => {
    resetNfcState();
    setIsNfcModalOpen(true);
  }, [resetNfcState]);

  const closeScanner = useCallback(() => {
    clearNfcTimers();
    setIsNfcModalOpen(false);
    setNfcState('idle');
  }, [clearNfcTimers]);

  const handleStartNfcScan = useCallback(() => {
    clearNfcTimers();
    setNfcState('scanning');
    setNfcProgress(5);
    setNfcLog([`[NFC Receiver] Active. Awaiting uniform tag or smart ID badge proximity...`]);

    const activeCred = vaultCredentials.find(c => c.id === selectedNfcBadge) || vaultCredentials[0] || {
      id: 'cred-gugulethu',
      badgeId: 'ZA-FIELD-8841',
      officer: 'Sgt. Gugulethu Mkhize',
      rank: 'Senior Field Compliance Inspector',
      municipality: 'City of Johannesburg Metropolitan Municipality',
      issuedDate: '2025-01-15',
      expiryDate: '2027-01-15',
      securityHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      status: 'active',
    };

    const steps = [
      { progress: 25, log: 'Reading ISO/IEC 14443 Type A radio signal at 13.56 MHz...' },
      { progress: 50, log: `Tag detected: UID [04:8F:A2:${Math.floor(10 + Math.random() * 89)}:9C:3B:80]. Unpacking cryptographic payload...` },
      { progress: 75, log: `Authenticating HMAC-SHA256 signature against CIPC & Municipal database...` },
      { progress: 95, log: `Signature verified. Officer ID ${activeCred.badgeId} confirmed active.` },
      { progress: 100, log: `[SUCCESS] Single Badge Tap Authenticated!` },
    ];

    steps.forEach((step, idx) => {
      const timerId = window.setTimeout(() => {
        setNfcProgress(step.progress);
        setNfcLog(prev => [...prev, `[NFC System] ${step.log}`]);

        if (step.progress === 100) {
          if (activeCred.status === 'active') {
            setNfcState('success');
            const newBadge: NfcAuditEntry = {
              id: `NFC-EV-${Math.floor(10000 + Math.random() * 90000)}`,
              timestamp: new Date().toISOString(),
              badgeId: activeCred.badgeId,
              officer: activeCred.officer,
              location: currentArea,
              action: 'Single Badge Cryptographic Handshake',
              status: 'VERIFIED',
              frequency: '13.56 MHz High ISO/IEC 14443',
              simulated: true,
            };

            setNfcAuditTrail(prev => {
              const updated = [newBadge, ...prev];
              try {
                window.localStorage.setItem('trader_os_nfc_audit_trail', JSON.stringify(updated));
              } catch (e) {
                console.warn('Could not save audit log:', e);
              }
              return updated;
            });

            if (onTriggerNotification) {
              onTriggerNotification(`NFC Verification Complete! ${newBadge.officer} ID badge confirmed.`, 'success');
            }

            const autoCloseId = window.setTimeout(() => {
              setIsNfcModalOpen(false);
              setNfcState('idle');
            }, 3000);
            nfcTimeoutsRef.current.push(autoCloseId);
          } else {
            setNfcState('error');
            const failedEntry: NfcAuditEntry = {
              id: `NFC-EV-${Math.floor(10000 + Math.random() * 90000)}`,
              timestamp: new Date().toISOString(),
              badgeId: activeCred.badgeId,
              officer: activeCred.officer,
              location: currentArea,
              action: 'Single Badge Tap Security Check',
              status: 'FAILED',
              frequency: '13.56 MHz Security Certificate Mismatch',
              simulated: true,
            };

            setNfcAuditTrail(prev => {
              const updated = [failedEntry, ...prev];
              try {
                window.localStorage.setItem('trader_os_nfc_audit_trail', JSON.stringify(updated));
              } catch (e) {
                console.warn('Could not save audit log:', e);
              }
              return updated;
            });

            if (onTriggerNotification) {
              onTriggerNotification('NFC Decryption Failed! Security certificate mismatch detected.', 'alert');
            }
          }
        }
      }, (idx + 1) * 700);

      nfcTimeoutsRef.current.push(timerId);
    });
  }, [selectedNfcBadge, vaultCredentials, currentArea, onTriggerNotification, clearNfcTimers]);

  const handleStartBatchNfcScan = useCallback(() => {
    clearNfcTimers();
    setNfcState('scanning');
    setNfcProgress(5);
    setNfcLog([`[NFC Multi-Receiver] Coupling array active. Awaiting multiple tag signatures...`]);

    const batchSteps = [
      { progress: 20, log: 'Scanning 13.56 MHz field for multi-tag anti-collision response...' },
      { progress: 45, log: 'Detected 3 proximity tags (2 Municipal Inspector, 1 SAPS Compliance Officer)...' },
      { progress: 70, log: 'Batch decrypting ISO 18092 peer-to-peer payloads...' },
      { progress: 90, log: 'All 3 security credentials cross-referenced with CIPC CSD ledger...' },
      { progress: 100, log: '[SUCCESS] Batch Cluster NFC Array Authenticated!' },
    ];

    batchSteps.forEach((step, idx) => {
      const timerId = window.setTimeout(() => {
        setNfcProgress(step.progress);
        setNfcLog(prev => [...prev, `[NFC System] ${step.log}`]);

        if (step.progress === 100) {
          setNfcState('success');
          const batchResults = [
            { badgeId: 'ZA-FIELD-8841', officer: 'Sgt. Gugulethu Mkhize', status: 'VERIFIED' },
            { badgeId: 'ZA-FIELD-7720', officer: 'Insp. Thabo Molefe', status: 'VERIFIED' },
            { badgeId: 'ZA-SAPS-1092', officer: 'Capt. Naledi Dlamini', status: 'VERIFIED' },
          ];
          setBatchScanResults(batchResults);

          const batchAudit: NfcAuditEntry = {
            id: `NFC-EV-${Math.floor(10000 + Math.random() * 90000)}`,
            timestamp: new Date().toISOString(),
            badgeId: 'MULTI-TAG-CLUSTER',
            officer: '3 Officers (Inspection Team)',
            location: currentArea,
            action: 'Batch Array Proximity Handshake',
            status: 'VERIFIED',
            frequency: '13.56 MHz ISO 18092 NFC-F',
            simulated: true,
          };

          setNfcAuditTrail(prev => {
            const updated = [batchAudit, ...prev];
            try {
              window.localStorage.setItem('trader_os_nfc_audit_trail', JSON.stringify(updated));
            } catch (e) {
              console.warn('Could not save audit log:', e);
            }
            return updated;
          });

          if (onTriggerNotification) {
            onTriggerNotification('Batch NFC Scan Complete! 3 Security ID Badges authenticated simultaneously.', 'success');
          }
        }
      }, (idx + 1) * 800);

      nfcTimeoutsRef.current.push(timerId);
    });
  }, [currentArea, onTriggerNotification, clearNfcTimers]);

  return {
    isNfcModalOpen,
    setIsNfcModalOpen,
    selectedNfcBadge,
    setSelectedNfcBadge,
    nfcState,
    setNfcState,
    nfcProgress,
    setNfcProgress,
    nfcLog,
    setNfcLog,
    nfcMode,
    setNfcMode,
    nfcAuditTrail,
    setNfcAuditTrail,
    batchScanResults,
    openScanner,
    closeScanner,
    resetNfcState,
    handleStartNfcScan,
    handleStartBatchNfcScan,
  };
}
