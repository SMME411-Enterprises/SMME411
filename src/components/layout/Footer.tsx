// src/components/layout/Footer.tsx
import React from 'react';
import { FooterAboutUs } from './FooterAboutUs';

interface FooterProps {
  onNavigate?: (tab: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return <FooterAboutUs onNavigate={onNavigate} />;
}

export default Footer;
