// src/components/agent/hooks/useFieldAgentDispatchComms.ts
//
// Extracted from FieldAgentApp.tsx -- see useFieldAgentGps.ts for
// context. Owns the HQ dispatch/PTT/SOS widget. Neither PTT control
// actually captures or sends anything (no MediaRecorder/getUserMedia,
// no network request) -- this only times how long the button was held
// and logs that duration locally, and the SOS countdown only locks this
// device's local UI; neither claims to notify a real dispatcher, per
// the original inline comments this carries forward verbatim.
//
// `onSosTriggered` and `appendToNfcLog` are one-directional callbacks
// into useFieldAgentShiftAndNfc (SOS resets the shift checklist; PTT
// start logs into the same NFC log panel in the original code) -- this
// hook never reaches into that hook's state directly, so the two stay
// independently testable.
import React, { useState } from 'react';
import { usePersistentInterval } from '../../../hooks/usePersistentInterval';
import { saveDispatchCommsState, loadDispatchCommsState } from '../../../lib/offline/field-agent-db';

export interface DispatchAlert {
  id: number;
  msg: string;
  time: string;
  type: 'info' | 'bounty' | 'emergency';
  acknowledged?: boolean;
}

export interface TransmissionLog {
  id: number;
  audioLength: string;
  time: string;
  status: string;
}

export function useFieldAgentDispatchComms({
  onTriggerNotification,
  onSosTriggered,
  appendToNfcLog,
}: {
  onTriggerNotification?: (msg: string, type: 'success' | 'info' | 'alert') => void;
  onSosTriggered: () => void;
  appendToNfcLog: (msg: string) => void;
}) {
  const [isCommsOpen, setIsCommsOpen] = useState(false);
  const [isPttRecording, setIsPttRecording] = useState(false);
  const [pttTimer, setPttTimer] = useState(0);
  const [pttVisualizer, setPttVisualizer] = useState<number[]>([]);
  // No real agent commission/bounty payout system exists (see task #153's
  // removal of the Zone Captain payout system) -- this dropped a seeded
  // "Double Bounty... double reward (R700) today only" dispatch alert that
  // promised real money with nothing behind it.
  const [dispatchAlerts, setDispatchAlerts] = useState<DispatchAlert[]>([
    { id: 1, msg: 'Soweto Central: Regional wholesale maize co-op pools updated with 15% discount.', time: '08:14', type: 'info', acknowledged: false },
    { id: 2, msg: 'Rain Warning: Ambient dampness alert for outdoor container traders. Ensure canvas covers are active.', time: '07:32', type: 'emergency', acknowledged: false },
  ]);
  // No real dispatch backend exists for this -- this used to start seeded
  // with a fake "ACKNOWLEDGED BY DISPATCH" entry implying a transmission
  // had already been received by a real dispatch center.
  const [transmissionLogs, setTransmissionLogs] = useState<TransmissionLog[]>([]);
  const [sosCountdown, setSosCountdown] = useState<number | null>(null);
  const [isSosActive, setIsSosActive] = useState(false);

  // These refs are cleared on unmount for parity with the previous
  // single combined cleanup effect; the actual interval timers are
  // managed internally by usePersistentInterval below, not via these.
  const pttTimerRef = React.useRef<any>(null);
  const pttVisualizerRef = React.useRef<any>(null);
  const sosIntervalRef = React.useRef<any>(null);

  React.useEffect(() => {
    return () => {
      if (pttTimerRef.current) clearInterval(pttTimerRef.current);
      if (pttVisualizerRef.current) clearInterval(pttVisualizerRef.current);
      if (sosIntervalRef.current) clearInterval(sosIntervalRef.current);
    };
  }, []);

  // 1. Initial load from IndexedDB on mount.
  React.useEffect(() => {
    let isMounted = true;
    loadDispatchCommsState().then((saved: any) => {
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
    return () => { isMounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Persist dispatch comms state to IndexedDB on change.
  React.useEffect(() => {
    saveDispatchCommsState({ isCommsOpen, dispatchAlerts, transmissionLogs }).catch(() => {});
  }, [isCommsOpen, dispatchAlerts, transmissionLogs]);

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

  // Centralized declarative interval for Emergency SOS Countdown -- this
  // only locks the local terminal UI. No location, alert, or message is
  // sent to anyone: there is no dispatch backend to send it to. The
  // notification used to claim "Local dispatch dispatched", which could
  // make a field agent in a real emergency believe help had been notified
  // when nothing left the device. If a real alerting pipeline is wanted,
  // call a backend endpoint here instead.
  usePersistentInterval(
    () => {
      setSosCountdown(prev => {
        if (prev !== null && prev > 1) {
          return prev - 1;
        } else {
          setIsSosActive(true);
          onSosTriggered();
          if (onTriggerNotification) {
            onTriggerNotification('🔴 Terminal locked (local safety lock only -- no alert was sent to dispatch, a supervisor, or anyone else). Use your phone to call for real help.', 'alert');
          }
          return null;
        }
      });
    },
    sosCountdown !== null ? 1000 : null
  );

  // Neither of these sends anything anywhere -- no microphone is captured
  // (no MediaRecorder/getUserMedia call exists here) and no network request
  // is made. This only times how long the PTT button was held and logs that
  // duration locally; it used to claim the result was "ACKNOWLEDGED BY
  // DISPATCH" and "broadcasted", which no real dispatch system ever saw.
  const startPttTransmission = () => {
    setIsPttRecording(true);
    setPttTimer(0);
    appendToNfcLog('[Comms Hub] PTT timer started (local only, no audio recorded or sent)...');
  };

  const stopPttTransmission = () => {
    setIsPttRecording(false);
    const finalLength = pttTimer;
    if (finalLength > 0.5) {
      const newTx = {
        id: Date.now(),
        audioLength: `${finalLength}s`,
        time: new Date().toLocaleTimeString().slice(0, 5),
        status: 'SAVED LOCALLY (not sent)',
      };
      setTransmissionLogs(prev => [newTx, ...prev]);
      if (onTriggerNotification) {
        onTriggerNotification(`PTT timer logged (${finalLength}s) -- saved on this device only, not sent to any dispatch system.`, 'info');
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
        onTriggerNotification('Distress beacon cancelled. Returning to standard standby.', 'info');
      }
      return;
    }

    setSosCountdown(3);
  };

  const cancelSosCountdown = () => {
    setSosCountdown(null);
    if (onTriggerNotification) {
      onTriggerNotification('SOS trigger aborted.', 'info');
    }
  };

  return {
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
  };
}
