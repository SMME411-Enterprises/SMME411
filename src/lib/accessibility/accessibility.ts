import React from 'react';

export const ACCESSIBILITY = {
  // Keyboard navigation
  keyboard: {
    focusable: 'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
    outline: '2px solid #4F46E5',
    outlineOffset: '2px',
  },
  
  // Color contrast (WCAG AA)
  contrast: {
    normal: {
      text: '#1F2937', // Gray 900
      background: '#FFFFFF',
      ratio: 15.6,
    },
    primary: {
      text: '#4F46E5', // Primary 500
      background: '#FFFFFF',
      ratio: 7.8,
    },
    success: {
      text: '#15803D', // Green 700
      background: '#F0FDF4',
      ratio: 8.2,
    },
    warning: {
      text: '#B45309', // Orange 700
      background: '#FFFBEB',
      ratio: 6.1,
    },
    error: {
      text: '#B91C1C', // Red 700
      background: '#FEF2F2',
      ratio: 7.3,
    },
  },
  
  // Touch targets
  touchTargets: {
    minSize: 44, // px
    minSpacing: 8, // px
  },
  
  // Screen readers
  screenReader: {
    hidden: 'sr-only',
    labels: 'aria-label',
    descriptions: 'aria-describedby',
    roles: {
      main: 'main',
      navigation: 'navigation',
      complementary: 'complementary',
      contentinfo: 'contentinfo',
    },
  },
};

// Accessibility utilities
export function srOnly(text: string): string {
  return `<span class="sr-only">${text}</span>`;
}

export function ariaLabel(label: string): string {
  return `aria-label="${label}"`;
}

export function withAccessibility<T extends object>(
  Component: React.ComponentType<T>,
  options: { label?: string; description?: string }
): React.ComponentType<T> {
  return function AccessibleComponent(props: T) {
    return React.createElement(
      'div',
      { 'aria-label': options.label, 'aria-describedby': options.description },
      React.createElement(Component, props)
    );
  };
}
