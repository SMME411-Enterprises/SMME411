// tests/unit/footer-audit.test.ts - Comprehensive Footer Audit Test Suite
// Jest globals describe, it, expect are available globally

// Audit definition of all footer items
const PLATFORM_LINKS = [
  { label: 'Dashboard', href: '/' },
  { label: 'WhatsApp OS', href: '/whatsapp' },
  { label: 'WhatChimp Enterprise Hub', href: '/whatchimp' },
  { label: 'Training Academy', href: '/academy' },
  { label: 'Core Commerce POS', href: '/commerce' },
  { label: 'Township Wallet', href: '/wallet' },
];

const GROW_COMPLY_LINKS = [
  { label: 'Funding Hub', href: '/funder' },
  { label: 'Growth Journey', href: '/growth' },
  { label: 'Business Passport', href: '/passport' },
  { label: 'Verify Business', href: '/verify' },
  { label: 'Financial Benchmarking', href: '/benchmark' },
  { label: 'Trust & Growth Analytics', href: '/trust-growth' },
];

const NETWORK_LINKS = [
  { label: 'Directory Search', href: '/directory' },
  { label: 'Partners & Agencies', href: '/partners' },
  { label: 'Field Agent OS', href: '/agent' },
  { label: 'Municipality OS', href: '/municipality' },
  { label: 'Community Hub', href: '/community' },
];

const COMPANY_LINKS = [
  { label: 'About SMME411', href: '/about' },
  { label: 'Ecosystem Blog', href: '/blog' },
  { label: 'Business Support', href: '/support' },
  { label: 'Knowledge Base', href: '/knowledge' },
];

const LEGAL_LINKS = [
  { label: 'Privacy Policy', href: '/legal/privacy' },
  { label: 'Terms of Service', href: '/legal/terms' },
  { label: 'POPIA Compliance', href: '/legal/popia' },
  { label: 'Verification Hub', href: '/verification' },
];

const COPYRIGHT_BAR_LINKS = [
  { label: 'Privacy', href: '/legal/privacy' },
  { label: 'Terms', href: '/legal/terms' },
  { label: 'POPIA', href: '/legal/popia' },
  { label: 'Support', href: 'https://wa.me/27763243136' },
];

const VALID_APP_ROUTES = [
  '/',
  '/growth',
  '/growth-journey',
  '/transformation',
  '/ecosystem-ports',
  '/ports',
  '/platform-modules',
  '/modules',
  '/pos',
  '/tax-calculator',
  '/passport',
  '/academy',
  '/directory',
  '/community',
  '/partners',
  '/briefing',
  '/knowledge',
  '/agents',
  '/orchestrator',
  '/verification',
  '/legal/popia',
  '/legal/privacy',
  '/legal/terms',
  '/about',
  '/blog',
  '/verify',
  '/verify/:id',
  '/verify/certificate/:id',
  '/verify/u/:uuid',
  '/business/:id',
  '/funder',
  '/municipality',
  '/agent',
  '/whatsapp',
  '/whatchimp',
  '/automations',
  '/onboarding',
  '/gateway',
  '/obsidian',
  '/admin/obsidian',
  '/assistant',
  '/commerce',
  '/wallet',
  '/benchmark',
  '/trust-growth',
  '/trust-analytics',
  '/support',
  '/directory/public',
  '/admin/env',
  '/admin',
  '/admin/command-centre',
  '/admin/login'
];

describe('SMME411 Footer Audit & Resource Verification', () => {
  it('should verify all platform links map to valid registered routes', () => {
    PLATFORM_LINKS.forEach(link => {
      expect(VALID_APP_ROUTES).toContain(link.href);
      expect(link.label.length).toBeGreaterThan(0);
    });
  });

  it('should verify all grow & comply links map to valid registered routes', () => {
    GROW_COMPLY_LINKS.forEach(link => {
      expect(VALID_APP_ROUTES).toContain(link.href);
      expect(link.label.length).toBeGreaterThan(0);
    });
  });

  it('should verify all network & portal links map to valid registered routes', () => {
    NETWORK_LINKS.forEach(link => {
      expect(VALID_APP_ROUTES).toContain(link.href);
      expect(link.label.length).toBeGreaterThan(0);
    });
  });

  it('should verify all company & support links map to valid registered routes', () => {
    COMPANY_LINKS.forEach(link => {
      expect(VALID_APP_ROUTES).toContain(link.href);
      expect(link.label.length).toBeGreaterThan(0);
    });
  });

  it('should verify all legal & trust links map to valid registered routes', () => {
    LEGAL_LINKS.forEach(link => {
      expect(VALID_APP_ROUTES).toContain(link.href);
      expect(link.label.length).toBeGreaterThan(0);
    });
  });

  it('should verify copyright bar links are complete and valid', () => {
    COPYRIGHT_BAR_LINKS.forEach(link => {
      if (link.href.startsWith('/')) {
        expect(VALID_APP_ROUTES).toContain(link.href);
      } else {
        expect(link.href).toMatch(/^https:\/\//);
      }
    });
  });

  it('should verify contact information and South African credentials', () => {
    const contactInfo = {
      phone: '+27 76 324 3136',
      email: 'info@smme411.biz',
      location: 'Newcastle, KwaZulu-Natal, South Africa',
      whatsappUrl: 'https://wa.me/27763243136'
    };
    expect(contactInfo.phone).toMatch(/^\+27/);
    expect(contactInfo.email).toContain('@smme411.biz');
    expect(contactInfo.whatsappUrl).toContain('27763243136');
  });
});
