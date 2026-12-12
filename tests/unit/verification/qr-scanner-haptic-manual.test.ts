import {
  triggerHapticFeedback,
  hapticScanSuccess,
  hapticQuickTick,
  hapticWarning,
  isVibrationSupported
} from '../../../src/lib/qr/haptic';

describe('QR Scanner Haptic Feedback & Vibration API Utility', () => {
  const originalNavigator = global.navigator;

  afterEach(() => {
    Object.defineProperty(global, 'navigator', {
      value: originalNavigator,
      writable: true,
      configurable: true
    });
    jest.restoreAllMocks();
  });

  test('isVibrationSupported should return true when navigator.vibrate is defined', () => {
    Object.defineProperty(global, 'navigator', {
      value: { vibrate: jest.fn() },
      writable: true,
      configurable: true
    });

    expect(isVibrationSupported()).toBe(true);
  });

  test('isVibrationSupported should return false when navigator.vibrate is not available', () => {
    Object.defineProperty(global, 'navigator', {
      value: {},
      writable: true,
      configurable: true
    });

    expect(isVibrationSupported()).toBe(false);
  });

  test('triggerHapticFeedback should invoke navigator.vibrate with given pattern', () => {
    const vibrateMock = jest.fn().mockReturnValue(true);
    Object.defineProperty(global, 'navigator', {
      value: { vibrate: vibrateMock },
      writable: true,
      configurable: true
    });

    const result = triggerHapticFeedback([40, 30, 40]);
    expect(result).toBe(true);
    expect(vibrateMock).toHaveBeenCalledWith([40, 30, 40]);
  });

  test('hapticScanSuccess should trigger crisp target confirmation pattern [40, 30, 40]', () => {
    const vibrateMock = jest.fn().mockReturnValue(true);
    Object.defineProperty(global, 'navigator', {
      value: { vibrate: vibrateMock },
      writable: true,
      configurable: true
    });

    const result = hapticScanSuccess();
    expect(result).toBe(true);
    expect(vibrateMock).toHaveBeenCalledWith([40, 30, 40]);
  });

  test('hapticQuickTick should trigger single 25ms tick', () => {
    const vibrateMock = jest.fn().mockReturnValue(true);
    Object.defineProperty(global, 'navigator', {
      value: { vibrate: vibrateMock },
      writable: true,
      configurable: true
    });

    const result = hapticQuickTick();
    expect(result).toBe(true);
    expect(vibrateMock).toHaveBeenCalledWith(25);
  });

  test('hapticWarning should trigger double warning pattern [60, 50, 60]', () => {
    const vibrateMock = jest.fn().mockReturnValue(true);
    Object.defineProperty(global, 'navigator', {
      value: { vibrate: vibrateMock },
      writable: true,
      configurable: true
    });

    const result = hapticWarning();
    expect(result).toBe(true);
    expect(vibrateMock).toHaveBeenCalledWith([60, 50, 60]);
  });

  test('triggerHapticFeedback should gracefully return false when navigator.vibrate throws', () => {
    const vibrateMock = jest.fn().mockImplementation(() => {
      throw new Error('Permissions policy violation');
    });
    Object.defineProperty(global, 'navigator', {
      value: { vibrate: vibrateMock },
      writable: true,
      configurable: true
    });

    const result = triggerHapticFeedback(50);
    expect(result).toBe(false);
  });
});
