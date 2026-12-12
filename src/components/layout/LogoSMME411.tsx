import React from 'react';
import logoImage from '../../assets/images/smme411-logo.png';

interface LogoSMME411Props {
  size?: number; // rendered height in pixels (e.g. 32, 48, 64) -- width follows the logo's own aspect ratio
  className?: string;
  // The logo image already has the "SMME 411" wordmark baked in, so there's
  // no separate icon-only variant to render -- kept for backward API
  // compatibility with existing callers (Header.tsx, FooterAboutUs.tsx),
  // both of which already pass withText, but it's a no-op now.
  withText?: boolean;
}

export function LogoSMME411({ size = 48, className = '' }: LogoSMME411Props) {
  return (
    <img
      src={logoImage}
      alt="SMME411"
      height={size}
      style={{ height: size, width: 'auto' }}
      className={`shrink-0 select-none transition-transform hover:scale-105 duration-200 ${className}`}
      id="smme411-logo-image"
    />
  );
}

export default LogoSMME411;
