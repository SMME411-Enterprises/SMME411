import { EliteHeartbeatService } from '../../../src/lib/certificates/EliteHeartbeatService';

describe('RenewalWorkflow & ELITE 24-Hour Heartbeat Unit Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // There is no real SARS/CIPC/UIF/COIDA registry integration anywhere in
  // this codebase, so performHeartbeat() must never claim a passing
  // compliance result or write a fabricated entry into the certificate's
  // audit trail -- it previously hardcoded verified: true with
  // ACTIVE/COMPLIANT statuses and a 'SARS & CIPC Verified' audit log entry
  // on every call, indistinguishable from a real automated check. This
  // asserts the honest, corrected behavior: an attempted run (`ran: true`)
  // that reports nothing was actually verified.
  test('EliteHeartbeatService honestly reports no real compliance check for ELITE certificate', () => {
    const certId = 'CERT-ELITE-001';
    const result = EliteHeartbeatService.performHeartbeat(certId, 'elite', true);

    expect(result.ran).toBe(true);
    expect(result.verified).toBe(false);
    expect(result.nextCheckInHours).toBe(24);
    expect(result.details.cipcStatus).toBe('NOT_CONFIGURED');
    expect(result.details.sarsTaxPinStatus).toBe('NOT_CONFIGURED');
    expect(result.details.uifStatus).toBe('NOT_CONFIGURED');
    expect(result.details.coidaStatus).toBe('NOT_CONFIGURED');
    // No fabricated audit trail entry -- nothing real happened, so
    // nothing is merged into the certificate's visible audit trail and
    // nothing is written to the database.
    expect(result.auditLogEntry).toBeUndefined();
  });

  test('EliteHeartbeatService caches result within 24-hour window', () => {
    const certId = 'CERT-ELITE-002';
    // First run
    EliteHeartbeatService.performHeartbeat(certId, 'elite', true);

    // Second run immediately after without force
    const cachedResult = EliteHeartbeatService.performHeartbeat(certId, 'elite', false);

    expect(cachedResult.ran).toBe(false);
    expect(cachedResult.nextCheckInHours).toBeLessThanOrEqual(24);
  });
});
