import { useCallback, useRef } from 'react';

/**
 * Audio hook for scanner that plays a specific 'verify-success' sound
 * when a certificate is successfully decoded.
 */
export function useVerifySuccessAudio() {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playVerifySuccessSound = useCallback(() => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      const ctx = audioCtxRef.current && audioCtxRef.current.state !== 'closed'
        ? audioCtxRef.current
        : new AudioContextClass();
      
      audioCtxRef.current = ctx;

      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const now = ctx.currentTime;

      // Triad chord progression: C5 (523.25 Hz) -> E5 (659.25 Hz) -> G5 (783.99 Hz) -> C6 (1046.50 Hz)
      const notes = [
        { freq: 523.25, time: 0, duration: 0.18, gainVal: 0.15 },
        { freq: 659.25, time: 0.08, duration: 0.22, gainVal: 0.18 },
        { freq: 783.99, time: 0.16, duration: 0.28, gainVal: 0.20 },
        { freq: 1046.50, time: 0.24, duration: 0.38, gainVal: 0.22 },
      ];

      notes.forEach(({ freq, time, duration, gainVal }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + time);

        gain.gain.setValueAtTime(0, now + time);
        gain.gain.linearRampToValueAtTime(gainVal, now + time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + time + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + time);
        osc.stop(now + time + duration);
      });
    } catch (e) {
      console.warn('Verify success audio playback prevented or unavailable:', e);
    }
  }, []);

  return { playVerifySuccessSound };
}

export default useVerifySuccessAudio;
