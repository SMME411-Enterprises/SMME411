// src/lib/certificates/EliteHeartbeatService.ts
//
// This used to hardcode a "passing" CIPC/SARS/UIF/COIDA compliance result
// on every call (cipcStatus: 'ACTIVE', sarsTaxPinStatus: 'COMPLIANT', etc,
// with verified simply set to `level === 'elite'`) and write it into the
// real `audit_logs` table as a `'SARS & CIPC Verified'` entry attributed
// to a `'SMME411 Automated Heartbeat Daemon'` actor -- indistinguishable,
// to a business owner, funder or auditor reading that trail, from a real
// recurring compliance check. There is no SARS/CIPC/UIF/COIDA registry
// integration anywhere in this codebase (the live /verify/manual CIPC/SARS
// routes in backend/routes/trust/verification.js only format-validate a
// number and explicitly refuse in production for exactly this reason), so
// that result and that audit-log entry were fabricated every single time.
//
// Fixed to report honestly: performHeartbeat() now always returns
// verified: false with a 'NOT_CONFIGURED'/'PENDING' status in every field,
// never claims a real check happened, and never writes anything to
// audit_logs. The 24-hour caching shape is kept only so the existing
// caller (IntegratedCertificate.tsx's heartbeatResult.nextCheckInHours
// countdown) keeps working unchanged; nothing is actually re-checked on
// that schedule since there is nothing real to check yet.

export interface AuditTrailLog {
  event: string;
  date: string;
  actor: string;
  status: string;
}

export interface HeartbeatCheckResult {
  ran: boolean;
  timestamp: string;
  verified: boolean;
  nextCheckInHours: number;
  details: {
    cipcStatus: 'ACTIVE' | 'PENDING' | 'INACTIVE' | 'NOT_CONFIGURED';
    sarsTaxPinStatus: 'COMPLIANT' | 'NON_COMPLIANT' | 'NOT_CONFIGURED';
    uifStatus: 'IN_GOOD_STANDING' | 'AUDIT_REQUIRED' | 'NOT_CONFIGURED';
    coidaStatus: 'ACTIVE' | 'PENDING' | 'NOT_CONFIGURED';
  };
  auditLogEntry?: AuditTrailLog;
}

const STORAGE_KEY_PREFIX = 'smme_elite_heartbeat_';

export class EliteHeartbeatService {
  /**
   * Reports the (currently unimplemented) 24-hour compliance heartbeat
   * state for an ELITE-level certificate. No SARS/CIPC/UIF/COIDA registry
   * integration exists yet, so this never claims a real verification
   * happened and never writes to any audit log -- it only honestly
   * reports "not yet implemented" on the same 24-hour cadence the UI
   * already expects.
   */
  static performHeartbeat(
    certificateId: string,
    level: string = 'elite',
    forceRun: boolean = false
  ): HeartbeatCheckResult {
    const isElite = level.toLowerCase() === 'elite';
    const storageKey = `${STORAGE_KEY_PREFIX}${certificateId}`;
    const now = new Date();
    const nowIso = now.toISOString();

    // Retrieve cached heartbeat if available
    let cachedData: any = null;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        cachedData = JSON.parse(raw);
      }
    } catch (err) {
      console.warn('[EliteHeartbeatService] Failed to read cached heartbeat from localStorage:', err);
    }

    const lastChecked = cachedData?.timestamp ? new Date(cachedData.timestamp) : null;
    const hoursSinceLastCheck = lastChecked
      ? (now.getTime() - lastChecked.getTime()) / (1000 * 60 * 60)
      : 999;

    // Check if 24 hours have elapsed or if force run requested
    const shouldRun = isElite && (forceRun || !lastChecked || hoursSinceLastCheck >= 24);

    if (!shouldRun && cachedData) {
      const remainingHours = Math.max(0, Math.round(24 - hoursSinceLastCheck));
      return {
        ran: false,
        timestamp: cachedData.timestamp,
        verified: false,
        nextCheckInHours: remainingHours,
        details: cachedData.details || this.notConfiguredDetails(),
      };
    }

    // No real SARS/CIPC/UIF/COIDA registry integration exists -- report
    // honestly that nothing was actually verified rather than fabricating
    // a passing result.
    const resultDetails: HeartbeatCheckResult['details'] = this.notConfiguredDetails();

    const newCheckResult: HeartbeatCheckResult = {
      ran: true,
      timestamp: nowIso,
      verified: false,
      nextCheckInHours: 24,
      details: resultDetails,
      // No auditLogEntry -- there is nothing real to record, so nothing is
      // merged into the certificate's visible audit trail and nothing is
      // written to the database (see the removed asyncSyncAuditLog below).
      auditLogEntry: undefined,
    };

    // Save persistent heartbeat state (still just an honest "not checked"
    // marker, kept so the 24-hour cadence/caching behaviour is unchanged).
    try {
      localStorage.setItem(storageKey, JSON.stringify(newCheckResult));
    } catch (err) {
      console.warn('[EliteHeartbeatService] Failed to persist heartbeat state:', err);
    }

    return newCheckResult;
  }

  private static notConfiguredDetails(): HeartbeatCheckResult['details'] {
    return {
      cipcStatus: 'NOT_CONFIGURED',
      sarsTaxPinStatus: 'NOT_CONFIGURED',
      uifStatus: 'NOT_CONFIGURED',
      coidaStatus: 'NOT_CONFIGURED',
    };
  }

  /**
   * Helper to append heartbeat audit log to existing audit trail if not already present
   */
  static mergeAuditTrail(existingTrail: AuditTrailLog[], heartbeatLog?: AuditTrailLog): AuditTrailLog[] {
    if (!heartbeatLog) return existingTrail;

    // Avoid duplicate entries logged within same minute
    const exists = existingTrail.some(
      (log) => log.event === heartbeatLog.event && log.date === heartbeatLog.date
    );

    if (exists) return existingTrail;

    return [heartbeatLog, ...existingTrail];
  }
}
