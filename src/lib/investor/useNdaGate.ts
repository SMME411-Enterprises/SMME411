// src/lib/investor/useNdaGate.ts
//
// Shared real-DocuSign NDA gate logic. Previously src/components/investor/
// InvestorDashboard.tsx and InvestorPitchHub.tsx each independently
// re-implemented this, and they drifted: InvestorPitchHub's copy marked
// the NDA 'signed' the instant an envelope was CREATED (i.e. the moment an
// email was sent), never actually waiting for the signer to sign it, real
// or simulated. One shared hook so there's exactly one place this logic
// can go wrong, and both gates behave identically.
import { useState, useEffect } from 'react';
import { api, parseApiErrorMessage } from '../api/APIClient';

export type NdaGateStatus = 'unsigned' | 'sending' | 'envelope_created' | 'signing' | 'signed';

export interface NdaNotifier {
  (title: string, message: string, type: 'success' | 'alert' | 'info'): void;
}

// Each caller gets its own localStorage key prefix so InvestorDashboard
// and InvestorPitchHub's gates don't collide if they're ever shown
// independently, while `trader_os_nda_signed` is kept as a single,
// globally-shared "has this browser completed ANY real/simulated NDA"
// flag some older code still reads.
export function useNdaGate(storageKeyPrefix: string, onTriggerNotification?: NdaNotifier) {
  const [ndaStatus, setNdaStatus] = useState<NdaGateStatus>('unsigned');
  const [envelopeId, setEnvelopeId] = useState('');
  const [ndaSimulated, setNdaSimulated] = useState(false);
  const [ndaError, setNdaError] = useState<string | null>(null);

  const idKey = `${storageKeyPrefix}_envelope_id`;
  const simulatedKey = `${storageKeyPrefix}_envelope_simulated`;
  const statusKey = `${storageKeyPrefix}_status`;

  // Real DocuSign envelopes are signed remotely -- DocuSign emails the
  // signer a real signing link, which they open and complete outside this
  // app. This never trusts a client-side "I signed it" claim: it asks the
  // backend to check the REAL envelope status against DocuSign's own API
  // (backend/lib/docusign.js), and only unlocks the gate when DocuSign
  // itself reports the envelope as completed. `silent` is used by the
  // mount-time re-verification below, which shouldn't pop a toast just
  // for loading the page.
  const verifyRealStatus = async (id: string, { silent }: { silent?: boolean } = {}) => {
    try {
      const response = await fetch(`/api/investor/nda/${id}/status`);
      const data = await response.json();

      if (data.success && data.status === 'completed') {
        setNdaStatus('signed');
        try {
          localStorage.setItem(statusKey, 'signed');
          localStorage.setItem('trader_os_nda_signed', 'true');
        } catch (e) {}
        if (onTriggerNotification && !silent) {
          onTriggerNotification("NDA Signature Confirmed ✓", "DocuSign confirms this envelope is fully executed. Access is now unlocked.", "success");
        }
        return true;
      }

      setNdaStatus('envelope_created');
      // Don't leave a stale 'signed' flag behind for an envelope DocuSign
      // no longer (or never did) report as completed.
      try {
        localStorage.removeItem(statusKey);
      } catch (e) {}
      if (onTriggerNotification && !silent) {
        onTriggerNotification(
          "Not Yet Signed",
          data.success
            ? `DocuSign reports this envelope's status as "${data.status}" -- check your email for the signing link and try again once you've completed it.`
            : (data.message || 'Could not check the envelope status right now.'),
          "alert"
        );
      }
      return false;
    } catch (err: any) {
      setNdaStatus('envelope_created');
      if (onTriggerNotification && !silent) {
        onTriggerNotification("Status Check Failed", err?.message || 'Could not reach the NDA status service. Please try again.', "alert");
      }
      return false;
    }
  };

  // On mount: resume a previously created envelope rather than always
  // starting from the form, but a REAL envelope is always re-verified
  // against DocuSign itself first -- a stored 'signed' flag is never
  // trusted on its own for anything but the simulated (non-production,
  // already-disclosed) path.
  useEffect(() => {
    let storedId = '';
    let storedSimulated = false;
    try {
      storedId = localStorage.getItem(idKey) || '';
      storedSimulated = localStorage.getItem(simulatedKey) === 'true';
    } catch (e) {}

    if (!storedId) return;
    setEnvelopeId(storedId);
    setNdaSimulated(storedSimulated);

    if (storedSimulated) {
      let storedStatus = '';
      try {
        storedStatus = localStorage.getItem(statusKey) || '';
      } catch (e) {}
      setNdaStatus(storedStatus === 'signed' ? 'signed' : 'envelope_created');
      return;
    }

    setNdaStatus('envelope_created');
    verifyRealStatus(storedId, { silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createEnvelope = async (form: { name: string; email: string; company: string }) => {
    setNdaError(null);
    setNdaStatus('sending');
    try {
      const data: any = await api.post('/investor/nda', form);

      setEnvelopeId(data.envelopeId);
      setNdaSimulated(!!data.simulated);
      setNdaStatus('envelope_created');
      try {
        localStorage.setItem(idKey, data.envelopeId);
        localStorage.setItem(simulatedKey, String(!!data.simulated));
        localStorage.removeItem(statusKey);
      } catch (e) {}

      if (onTriggerNotification) {
        onTriggerNotification(
          data.simulated ? "Envelope Recorded (Simulated) ✓" : "Envelope Dispatched ✓",
          data.simulated
            ? "No real e-signature provider is connected yet, so no legal envelope was actually dispatched."
            : `A real DocuSign signing request has been emailed to ${form.email}.`,
          "success"
        );
      }
      return data;
    } catch (err: any) {
      setNdaStatus('unsigned');
      const message = parseApiErrorMessage(err, 'NDA e-signature is not available right now.');
      setNdaError(message);
      if (onTriggerNotification) {
        onTriggerNotification("NDA Unavailable", message, "alert");
      }
      return null;
    }
  };

  // Only ever reachable when createEnvelope reported simulated: true --
  // explicitly disclosed, non-production-only, so a local "sign after a
  // short delay" demo is honest here. Never used for a real envelope.
  const confirmSimulatedSign = () => {
    setNdaStatus('signing');
    setTimeout(() => {
      setNdaStatus('signed');
      try {
        localStorage.setItem(statusKey, 'signed');
        localStorage.setItem('trader_os_nda_signed', 'true');
      } catch (e) {}
      if (onTriggerNotification) {
        onTriggerNotification("NDA Signature Recorded (Simulated) ✓", "Access unlocked for this preview. No real e-signature provider is connected, so no legal envelope was dispatched.", "success");
      }
    }, 1500);
  };

  const checkRealStatus = async () => {
    if (!envelopeId) return;
    setNdaStatus('signing');
    await verifyRealStatus(envelopeId);
  };

  // Explicit "lock keys" / sign-out of the gate -- clears all locally
  // stored state for this gate so the next visit starts from the form
  // again, real or simulated.
  const resetGate = () => {
    setNdaStatus('unsigned');
    setEnvelopeId('');
    setNdaSimulated(false);
    try {
      localStorage.removeItem(idKey);
      localStorage.removeItem(simulatedKey);
      localStorage.removeItem(statusKey);
    } catch (e) {}
  };

  return {
    ndaStatus,
    envelopeId,
    ndaSimulated,
    ndaError,
    createEnvelope,
    confirmSimulatedSign,
    checkRealStatus,
    resetGate,
  };
}
