/**
 * Haptic feedback utility using the HTML5 Vibration API.
 * Provides subtle tactile feedback for field agents in noisy, outdoor, or busy industrial environments.
 */

export interface HapticOptions {
  fallbackAudio?: boolean;
}

/**
 * Checks whether the Vibration API is supported in the current environment.
 */
export function isVibrationSupported(): boolean {
  return typeof window !== 'undefined' && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

/**
 * Triggers subtle haptic feedback vibration.
 * @param pattern Vibration duration in ms or pattern array (e.g. [40, 30, 40])
 */
export function triggerHapticFeedback(pattern: number | number[] = [40, 30, 40]): boolean {
  try {
    if (isVibrationSupported()) {
      return navigator.vibrate(pattern);
    }
  } catch (err) {
    // Vibration may be restricted by user preferences or permissions policy
    console.debug('Haptic feedback unavailable or restricted:', err);
  }
  return false;
}

/**
 * Trigger short crisp confirmation haptic pulse (ideal for QR code scan target locked).
 */
export function hapticScanSuccess(): boolean {
  return triggerHapticFeedback([40, 30, 40]);
}

/**
 * Trigger single quick tactile tick (e.g., button clicks or mode switches).
 */
export function hapticQuickTick(): boolean {
  return triggerHapticFeedback(25);
}

/**
 * Trigger double warning tactile pulse (e.g., invalid manual input or damaged QR error).
 */
export function hapticWarning(): boolean {
  return triggerHapticFeedback([60, 50, 60]);
}
