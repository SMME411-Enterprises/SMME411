import './globals.css';
import { ReactNode } from 'react';
import { Metadata } from 'next';
import Link from 'next/link';

const SITE_URL = 'https://www.smme411.co.za';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'SMME411 - South African Small Business Operating System',
    template: '%s | SMME411',
  },
  description: 'SMME411 helps South African SMMEs become fundable, compliant, and scalable through a verified digital Trust Score, a public business directory, and certificate verification.',
  applicationName: 'SMME411',
  keywords: ['South African SMME', 'spaza shop compliance', 'CIPC registration', 'SARS tax compliance', 'small business funding South Africa', 'trust score', 'business directory South Africa'],
  robots: { index: true, follow: true },
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'SMME411',
  url: SITE_URL,
  description: 'A compliance and trust-scoring platform for South African small, medium, and micro enterprises (SMMEs).',
  areaServed: {
    '@type': 'Country',
    name: 'South Africa',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-slate-950 text-slate-100 antialiased font-sans">
        {/* Navigation Header */}
        <header className="sticky top-0 z-50 w-full border-b border-slate-900 bg-slate-950/80 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-8">
              <Link href="/" className="flex items-center gap-2.5">
                <span className="text-xl font-black tracking-wider text-emerald-400 bg-emerald-950/40 px-3 py-1 rounded-lg border border-emerald-900/30 font-mono">
                  SMME411
                </span>
              </Link>
              <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
                <Link href="/" className="hover:text-emerald-400 transition-colors">Home</Link>
                <a href="/directory" className="hover:text-emerald-400 transition-colors">Directory</a>
                <a href="/blog" className="hover:text-emerald-400 transition-colors">Insights & Blog</a>
                <a href="/about" className="hover:text-emerald-400 transition-colors">About Us</a>
              </nav>
            </div>
            
            <div className="flex items-center gap-4">
              <a 
                href="/dashboard" 
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-lg transition-all tracking-wide shadow-md shadow-emerald-600/10"
              >
                Go to Dashboard
              </a>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-900 bg-slate-950 py-12 text-slate-500 text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="space-y-4">
              <span className="text-lg font-bold tracking-wider text-emerald-400 font-mono">SMME411</span>
              <p className="text-slate-400 leading-relaxed">
                The comprehensive South African Small Business Operating System. Empowering local SMMEs to become compliant, fundable, and scalable.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 font-mono">Platform</h4>
              <ul className="space-y-2">
                <li><a href="/directory" className="hover:text-slate-300">Public Directory</a></li>
                <li><a href="/dashboard" className="hover:text-slate-300">Merchant Portal</a></li>
                <li><a href="/blog" className="hover:text-slate-300">Knowledge Base</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 font-mono">Compliance</h4>
              <ul className="space-y-2 text-slate-400">
                <li>POPIA Certified</li>
                <li>SARS Registered</li>
                <li>CIPC Integrations</li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 font-mono">Contact</h4>
              <p className="text-slate-400 leading-relaxed">
                Support: info@smme411.biz<br />
                Cape Town & Johannesburg, South Africa
              </p>
            </div>
          </div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-6 border-t border-slate-900/50 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>© 2026 SMME411. All rights reserved.</p>
            <p>Designed for sustainable SMME growth & financial inclusion.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
