// tests/unit/lib/ThemeContext.test.tsx
//
// src/lib/ThemeContext.tsx drives this app's dark/light toggle: it
// persists the choice to localStorage and toggles BOTH `.light` and
// `.dark` classes on <html>, since two separate theming mechanisms read
// them (the native dark-first slate-ramp inversion needs `.light`; the
// command-centre/-style `dark:`-variant convention needs `.dark`). A
// regression in either the class toggling or the persistence would
// silently break theming across the whole app with no type error to
// catch it, so this is covered directly.
import React from 'react';
import { renderHook, act } from '@testing-library/react';
import { ThemeProvider, useTheme } from '../../../src/lib/ThemeContext';

const STORAGE_KEY = 'smme411-theme';

function renderThemeHook() {
  return renderHook(() => useTheme(), {
    wrapper: ({ children }) => <ThemeProvider>{children}</ThemeProvider>
  });
}

describe('ThemeContext', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('light', 'dark');
  });

  test('defaults to dark theme when localStorage is empty', () => {
    const { result } = renderThemeHook();
    expect(result.current.theme).toBe('dark');
  });

  test('reads a stored "light" value on mount', () => {
    localStorage.setItem(STORAGE_KEY, 'light');
    const { result } = renderThemeHook();
    expect(result.current.theme).toBe('light');
  });

  test('an unrecognized stored value falls back to dark, not a crash', () => {
    localStorage.setItem(STORAGE_KEY, 'solarized');
    const { result } = renderThemeHook();
    expect(result.current.theme).toBe('dark');
  });

  test('toggleTheme flips dark -> light -> dark', () => {
    const { result } = renderThemeHook();
    expect(result.current.theme).toBe('dark');

    act(() => result.current.toggleTheme());
    expect(result.current.theme).toBe('light');

    act(() => result.current.toggleTheme());
    expect(result.current.theme).toBe('dark');
  });

  test('setTheme sets an explicit value regardless of the current one', () => {
    const { result } = renderThemeHook();
    act(() => result.current.setTheme('light'));
    expect(result.current.theme).toBe('light');

    act(() => result.current.setTheme('light'));
    expect(result.current.theme).toBe('light');
  });

  test('dark theme toggles .dark on <html> and removes .light', () => {
    renderThemeHook();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('light')).toBe(false);
  });

  test('light theme toggles .light on <html> and removes .dark', () => {
    const { result } = renderThemeHook();
    act(() => result.current.setTheme('light'));
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  test('persists the chosen theme to localStorage on change', () => {
    const { result } = renderThemeHook();
    expect(localStorage.getItem(STORAGE_KEY)).toBe('dark');

    act(() => result.current.toggleTheme());
    expect(localStorage.getItem(STORAGE_KEY)).toBe('light');
  });

  test('a localStorage write failure (private browsing / blocked storage) does not crash the toggle', () => {
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });

    const { result } = renderThemeHook();
    expect(() => act(() => result.current.toggleTheme())).not.toThrow();
    // Theme still applies for the session even though persistence failed.
    expect(result.current.theme).toBe('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);

    setItemSpy.mockRestore();
  });

  test('a localStorage read failure on mount does not crash -- falls back to dark', () => {
    const getItemSpy = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('SecurityError');
    });

    const { result } = renderThemeHook();
    expect(result.current.theme).toBe('dark');

    getItemSpy.mockRestore();
  });

  test('useTheme throws when used outside a ThemeProvider', () => {
    // Swallow the expected React error-boundary console.error noise for
    // this one assertion only.
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useTheme())).toThrow('useTheme must be used within a ThemeProvider');
    consoleSpy.mockRestore();
  });
});
