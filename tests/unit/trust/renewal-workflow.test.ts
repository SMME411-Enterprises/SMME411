import { EliteHeartbeatService } from '../../../src/lib/certificates/EliteHeartbeatService';
import { CertificateRenewalSystem } from '../../../src/lib/certificates/renewal-system';

describe('RenewalWorkflow & ELITE 24-Hour Heartbeat Unit Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('EliteHeartbeatService executes 24-hour compliance check for ELITE certificate', () => {
    const certId = 'CERT-ELITE-001';
    const result = EliteHeartbeatService.performHeartbeat(certId, 'elite', true);

    expect(result.ran).toBe(true);
    expect(result.verified).toBe(true);
    expect(result.nextCheckInHours).toBe(24);
    expect(result.details.cipcStatus).toBe('ACTIVE');
    expect(result.details.sarsTaxPinStatus).toBe('COMPLIANT');
    expect(result.auditLogEntry).toBeDefined();
    expect(result.auditLogEntry?.event).toBe('24-Hour ELITE Compliance Heartbeat');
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

  test('CertificateRenewalSystem processes certificate renewal record', async () => {
    const renewalSystem = new CertificateRenewalSystem();
    const certId = 'CERT-RENEW-123';
    
    const result = await renewalSystem.renewCertificate(certId, {
      renewed_for_days: 365,
      new_expiry: '2028-08-07'
    });

    expect(result.success).toBe(true);
    expect(result.message).toContain('renewed successfully');
  });
});
