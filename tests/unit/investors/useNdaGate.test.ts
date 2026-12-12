// tests/unit/investors/useNdaGate.test.ts
//
// src/lib/investor/useNdaGate.ts is the one shared real-verification NDA
// gate used by both InvestorDashboard.tsx and InvestorPitchHub.tsx.
// InvestorPitchHub's own previous copy of this logic had a severe bug:
// it marked the NDA 'signed' the instant an envelope was CREATED (i.e.
// the moment DocuSign emailed a signing link), before anyone had
// actually signed anything. These tests exist specifically so that bug
// can't come back in either component without immediately failing here.
import { renderHook, act } from '@testing-library/react';
import { useNdaGate } from '../../../src/lib/investor/useNdaGate';

jest.mock('../../../src/lib/api/APIClient', () => {
  const actual = jest.requireActual('../../../src/lib/api/APIClient');
  return { ...actual, api: { post: jest.fn() } };
});
import { api } from '../../../src/lib/api/APIClient';

function clearGateStorage() {
  localStorage.clear();
}

describe('useNdaGate', () => {
  beforeEach(() => {
    clearGateStorage();
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  test('creating a REAL envelope never marks the gate signed -- only a verified signature does', async () => {
    (api.post as jest.Mock).mockResolvedValue({ envelopeId: 'env-real-1', simulated: false });
    const { result } = renderHook(() => useNdaGate('test_nda'));

    expect(result.current.ndaStatus).toBe('unsigned');

    await act(async () => {
      await result.current.createEnvelope({ name: 'Liam', email: 'liam@fund.co.za', company: 'Oasis Fund' });
    });

    // This is the exact bug: creating/dispatching an envelope is NOT the
    // same as it being signed.
    expect(result.current.ndaStatus).toBe('envelope_created');
    expect(result.current.ndaSimulated).toBe(false);
    expect(localStorage.getItem('test_nda_status')).not.toBe('signed');
  });

  test('checkRealStatus only signs the gate when DocuSign reports status: completed', async () => {
    (api.post as jest.Mock).mockResolvedValue({ envelopeId: 'env-real-2', simulated: false });
    const fetchMock = jest.fn().mockResolvedValue({ json: async () => ({ success: true, status: 'sent' }) });
    (global as any).fetch = fetchMock;

    const { result } = renderHook(() => useNdaGate('test_nda'));
    await act(async () => {
      await result.current.createEnvelope({ name: 'Liam', email: 'liam@fund.co.za', company: 'Oasis Fund' });
    });

    await act(async () => {
      await result.current.checkRealStatus();
    });
    expect(result.current.ndaStatus).toBe('envelope_created'); // still 'sent', not completed

    fetchMock.mockResolvedValue({ json: async () => ({ success: true, status: 'completed' }) });
    await act(async () => {
      await result.current.checkRealStatus();
    });
    expect(result.current.ndaStatus).toBe('signed');
  });

  test('simulated envelopes still require an explicit confirm step before signing', async () => {
    (api.post as jest.Mock).mockResolvedValue({ envelopeId: 'SIMULATED-ENV-123', simulated: true });
    const { result } = renderHook(() => useNdaGate('test_nda'));

    await act(async () => {
      await result.current.createEnvelope({ name: 'Liam', email: 'liam@fund.co.za', company: 'Oasis Fund' });
    });
    expect(result.current.ndaStatus).toBe('envelope_created');

    jest.useFakeTimers();
    act(() => {
      result.current.confirmSimulatedSign();
    });
    expect(result.current.ndaStatus).toBe('signing');

    await act(async () => {
      jest.advanceTimersByTime(1600);
    });
    expect(result.current.ndaStatus).toBe('signed');
    jest.useRealTimers();
  });

  test('on mount, a stale "signed" flag for a REAL envelope is never trusted -- it is re-verified against DocuSign', async () => {
    localStorage.setItem('test_nda_envelope_id', 'env-real-stale');
    localStorage.setItem('test_nda_envelope_simulated', 'false');
    // Someone could have set this directly in devtools, or it could be
    // genuinely stale (DocuSign later reports the envelope as voided).
    localStorage.setItem('test_nda_status', 'signed');

    const fetchMock = jest.fn().mockResolvedValue({ json: async () => ({ success: true, status: 'voided' }) });
    (global as any).fetch = fetchMock;

    const { result } = renderHook(() => useNdaGate('test_nda'));

    await act(async () => {
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/investor/nda/env-real-stale/status');
    expect(result.current.ndaStatus).not.toBe('signed');
    expect(localStorage.getItem('test_nda_status')).not.toBe('signed');
  });

  test('on mount, a stale "signed" flag for a SIMULATED envelope is trusted (non-production, already disclosed)', async () => {
    localStorage.setItem('test_nda_envelope_id', 'SIMULATED-ENV-999');
    localStorage.setItem('test_nda_envelope_simulated', 'true');
    localStorage.setItem('test_nda_status', 'signed');
    const fetchMock = jest.fn();
    (global as any).fetch = fetchMock;

    const { result } = renderHook(() => useNdaGate('test_nda'));
    await act(async () => {
      await Promise.resolve();
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.ndaStatus).toBe('signed');
  });

  test('resetGate clears all stored state back to unsigned', async () => {
    (api.post as jest.Mock).mockResolvedValue({ envelopeId: 'SIMULATED-ENV-1', simulated: true });
    const { result } = renderHook(() => useNdaGate('test_nda'));
    await act(async () => {
      await result.current.createEnvelope({ name: 'Liam', email: 'liam@fund.co.za', company: 'Oasis Fund' });
    });
    act(() => {
      result.current.resetGate();
    });

    expect(result.current.ndaStatus).toBe('unsigned');
    expect(result.current.envelopeId).toBe('');
    expect(localStorage.getItem('test_nda_envelope_id')).toBeNull();
  });
});
