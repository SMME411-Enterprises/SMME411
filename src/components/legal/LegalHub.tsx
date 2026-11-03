// src/components/legal/LegalHub.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Shield,
  Lock,
  Scale,
  ArrowLeft,
  CheckCircle,
  FileText,
  Info,
  ExternalLink,
  LockKeyhole,
  Receipt
} from 'lucide-react';
import POPIADashboard from './POPIADashboard';
import { DataSubjectRights } from './DataSubjectRights';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import BackButton from '../ui/BackButton';
import { Header } from '../layout/Header';
import { Footer } from '../layout/Footer';
import { api } from '../../lib/api/APIClient';

interface LegalHubProps {
  activeTab?: 'popia' | 'privacy' | 'terms' | 'refund' | 'rights';
}

export default function LegalHub({ activeTab: propActiveTab }: LegalHubProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<'popia' | 'privacy' | 'terms' | 'refund' | 'rights'>(propActiveTab || 'popia');

  useEffect(() => {
    if (propActiveTab) {
      setActiveTab(propActiveTab);
    }
  }, [propActiveTab]);

  // Read URL query parameter as backup
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const tabParam = searchParams.get('tab');
    if (tabParam && ['popia', 'privacy', 'terms', 'refund', 'rights'].includes(tabParam)) {
      setActiveTab(tabParam as any);
    }
  }, [location]);

  const handleTabChange = (tab: 'popia' | 'privacy' | 'terms' | 'refund' | 'rights') => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const triggerNotification = (title: string, desc: string, type: 'success' | 'alert' | 'info') => {
    console.log(`[LegalHub Notification] ${title}: ${desc}`);
  };

  // The POPIA Compliance Centre and Data Subject Rights tabs operate on the
  // signed-in caller's own business -- previously hardcoded to a single
  // demo business id ('b-gugulethu-trader') for every visitor, meaning
  // every signed-in user would have read and written the same shared
  // demo business's consent/export/erasure records instead of their own.
  // Resolve the real id server-side via GET /api/business/me instead.
  const [myBusinessId, setMyBusinessId] = useState<string | null>(null);
  const [myBusinessStatus, setMyBusinessStatus] = useState<'loading' | 'ready' | 'signed-out'>('loading');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<{ success: boolean; id: string }>('/business/me');
        if (!cancelled && data?.success && data.id) {
          setMyBusinessId(data.id);
          setMyBusinessStatus('ready');
        } else if (!cancelled) {
          setMyBusinessStatus('signed-out');
        }
      } catch {
        if (!cancelled) setMyBusinessStatus('signed-out');
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const SignInRequiredNotice = () => (
    <Card className="p-8 bg-slate-900 border border-slate-800 space-y-3 rounded-2xl text-center">
      <LockKeyhole className="w-8 h-8 text-slate-500 mx-auto" />
      <p className="text-sm text-slate-300 font-bold">Sign in to manage your personal data</p>
      <p className="text-xs text-slate-500 max-w-md mx-auto">
        Consent preferences, data exports, and erasure requests are tied to your own signed-in business -- there's nothing to show here until you're signed in.
      </p>
    </Card>
  );

  return (
    <>
      <Header />
      <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-16">
      {/* Page Header */}
      <div className="bg-slate-900 border-b border-slate-800 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-indigo-400">
              <Scale className="w-5 h-5" />
              <span className="text-xs font-mono uppercase tracking-wider font-bold">SMME411 Compliance Platform</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-100">
              Legal & POPIA Governance Hub
            </h1>
            <p className="text-slate-400 text-sm max-w-2xl leading-relaxed">
              Transparent South African regulatory alignment. Access your consent registries, request direct data exports/redactions, and audit our privacy principles.
            </p>
          </div>
          <BackButton showHome label="Go Back" id="legal-back-btn" />
        </div>
      </div>

      {/* Main Tabbed Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Navigation Sidebar */}
          <div className="space-y-2">
            {[
              { id: 'popia', label: 'POPIA Compliance Centre', icon: Shield, desc: 'Manage data consent records' },
              { id: 'privacy', label: 'Privacy Policy', icon: Lock, desc: 'How we manage township trade files' },
              { id: 'terms', label: 'Terms of Service', icon: FileText, desc: 'User agreement & safe harbor SLA' },
              { id: 'refund', label: 'Refund Policy', icon: Receipt, desc: 'When a purchase qualifies for a refund' },
              { id: 'rights', label: 'Data Subject Rights', icon: LockKeyhole, desc: 'POPIA data exports and redactions' }
            ].map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id as any)}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex gap-3.5 items-start ${
                    isSelected 
                      ? 'bg-indigo-600/10 border-indigo-500 text-slate-100 shadow-lg shadow-indigo-950/20'
                      : 'bg-slate-900 border-slate-800/80 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <span className={`p-2 rounded-lg mt-0.5 ${
                    isSelected ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-950 text-slate-500'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-xs font-black tracking-wide uppercase font-mono">{tab.label}</h3>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-normal">{tab.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Content Area */}
          <div className="lg:col-span-3">
            
            {activeTab === 'popia' && (
              <div className="space-y-6">
                {myBusinessStatus === 'ready' && myBusinessId ? (
                  <POPIADashboard businessId={myBusinessId} />
                ) : myBusinessStatus === 'signed-out' ? (
                  <SignInRequiredNotice />
                ) : (
                  <Card className="p-8 bg-slate-900 border border-slate-800 text-center text-xs text-slate-500">Loading your business...</Card>
                )}
              </div>
            )}

            {activeTab === 'privacy' && (
              <Card className="p-8 bg-slate-900 border border-slate-800 space-y-6 rounded-2xl">
                <div className="flex items-center gap-3 border-b border-slate-800 pb-5">
                  <span className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl">
                    <Lock className="w-6 h-6" />
                  </span>
                  <div>
                    <h2 className="text-lg font-black text-slate-100 tracking-tight">Privacy Policy</h2>
                    <p className="text-xs text-slate-500 font-mono">Last updated: July 2, 2026</p>
                  </div>
                </div>

                <div className="space-y-6 text-sm text-slate-300 leading-relaxed font-sans">
                  <div className="bg-slate-950/60 p-4 border border-slate-800 rounded-xl flex gap-3">
                    <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-400">
                      Our Privacy Policy is tailored specifically to protect informal, micro, and small traders in South African townships in strict compliance with the Protection of Personal Information Act (POPIA), Act 4 of 2013.
                    </p>
                  </div>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">1. Information We Collect</h3>
                    <p>
                      We collect minimal information necessary to generate secure digital identities and compliance verification certificates for township SMMEs:
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-400">
                      <li><strong>Business Profile Details:</strong> Legal entity name, CIPC registration numbers, trading name, location (ward, street, or municipal area).</li>
                      <li><strong>Owner Credentials:</strong> Verified South African ID or passport number, telephone numbers, and email.</li>
                      <li><strong>Trading Records:</strong> Cashflow ledgers, purchase transactions, and supplier invoices fed through the digital ledger system.</li>
                      <li><strong>Consent Registries:</strong> Explicit preferences for bank sharing, third-party vetting, and outbound marketing campaigns.</li>
                    </ul>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">2. How We Use Your Data</h3>
                    <p>
                      Your data is exclusively processed to establish creditability indicators, unlock supply chain access, and match your enterprise with accredited capital partners:
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-400">
                      <li>Automated cashflow and trade analysis inside secure cloud instances.</li>
                      <li>Creating verified Trust Badges, reflecting your live Trust Score, that you can embed on digital profiles.</li>
                      <li>Linking trading performance data to micro-funding platforms to pre-qualify you for financing.</li>
                      <li>Enabling local ward, zone captains, or municipal inspectors to verify permit validity in a secure, non-punitive manner.</li>
                    </ul>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">3. Security Safeguards</h3>
                    <p>
                      We utilize enterprise-grade security structures. Your personal information is protected with state-of-the-art encryption protocols in flight and at rest.
                    </p>
                    <p className="text-xs text-slate-400">
                      Our isolated database schema ensures strict tenant isolation—preventing competitor profiling or unauthorized access by external entities. Security audits are executed periodically to identify and patch vulnerabilities proactively.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">4. Your Rights under POPIA</h3>
                    <p>
                      As a South African data subject, you hold absolute authority over your business data under POPIA:
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-400">
                      <li>The right to withdraw consent for any processing activity at any moment.</li>
                      <li>The right to request a full, downloadable archive of all information stored on your business.</li>
                      <li>The right to request permanent, irreversible redaction (erasure) of your profile under Section 24.</li>
                    </ul>
                  </section>

                  <div className="pt-4 border-t border-slate-800 flex justify-between items-center text-xs text-slate-500 font-mono">
                    <span>SMME411 Compliance Team</span>
                    <a href="mailto:compliance@smme411.biz" className="text-indigo-400 hover:underline flex items-center gap-1">
                      compliance@smme411.biz <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </Card>
            )}

            {activeTab === 'terms' && (
              <Card className="p-8 bg-slate-900 border border-slate-800 space-y-6 rounded-2xl">
                <div className="flex items-center gap-3 border-b border-slate-800 pb-5">
                  <span className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl">
                    <FileText className="w-6 h-6" />
                  </span>
                  <div>
                    <h2 className="text-lg font-black text-slate-100 tracking-tight">Terms of Service</h2>
                    <p className="text-xs text-slate-500 font-mono">Last updated: October 15, 2026</p>
                  </div>
                </div>

                <div className="space-y-6 text-sm text-slate-300 leading-relaxed font-sans">
                  <div className="bg-slate-950/60 p-4 border border-slate-800 rounded-xl flex gap-3">
                    <Scale className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-400">
                      By accessing the SMME411 application, you agree to these Terms of Service. Please read them carefully. These terms guarantee a secure, non-punitive, and supportive environment for South African micro-businesses.
                    </p>
                  </div>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">1. User Account & Eligibility</h3>
                    <p>
                      Our services are designed exclusively for South African micro, small, and medium enterprises (SMMEs), including sole proprietors, informal spaza shops, township traders, and registered close corporations:
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-400">
                      <li>You must provide accurate, non-fraudulent information about your trade operations.</li>
                      <li>You represent that you are an authorized representative of the business named in your registration.</li>
                      <li>Your account is linked to your verified identity, ensuring the authenticity of all public Trust Badges.</li>
                    </ul>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">2. Accurate Recording & Ledger Use</h3>
                    <p>
                      The accuracy of your verified Creditability and Trust Score depends on the authenticity of records entered into your Sales Cash Ledger:
                    </p>
                    <p className="text-xs text-slate-400">
                      Artificially inflating transaction lists, inputting synthetic invoices, or forging CIPC certificates constitutes a breach of service guidelines. We reserve the right to downgrade trust levels or restrict access to capital matching partners if active fraud is detected during a third-party automated banking handshake audit.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">3. Partner Directory & Content Hosting</h3>
                    <p>
                      Our public directory serves to promote local township trade and link micro-businesses with surrounding corporate supply chains. SMME411 makes no guarantees regarding external corporate procurement SLA outcomes but guarantees transparent verification audit trails.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">4. Fees &amp; Payments</h3>
                    <p>
                      Some SMME411 services are paid. Pricing is shown before you confirm any purchase, and all payments are processed by Payfast or Ozow, our third-party payment gateways -- SMME411 never stores your card or online banking credentials; that data is handled entirely within Payfast's/Ozow's own PCI-compliant systems.
                    </p>
                    <p className="text-xs text-slate-400">
                      <strong className="text-slate-300">Paid services currently offered:</strong> annual business certification tiers (billed to your business) and sponsor directory listings (billed to the sponsor). POS "Pay by Link" sales processed through your own storefront are payments between you and your customer, not a fee you pay SMME411.
                    </p>
                    <p className="text-xs text-slate-400">
                      See the full <button type="button" onClick={() => handleTabChange('refund')} className="text-indigo-400 hover:underline font-bold">Refund Policy</button> for when a paid purchase qualifies for a refund and how to request one.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">5. Safe Harbor Declaration</h3>
                    <p>
                      SMME411 operates as a safe, non-punitive platform. Informing municipal officers of your trading presence through our permit portal is designed to streamline registration, prevent illegal municipal evictions, and unlock compliance-driven sponsorships. Your trade logs are never shared with regulatory bodies for punitive taxation audits.
                    </p>
                  </section>

                  <div className="pt-4 border-t border-slate-800 text-xs text-slate-500 font-mono text-center">
                    <span>© 2026 SMME411. All legal rights and safe harbors reserved.</span>
                  </div>
                </div>
              </Card>
            )}

            {activeTab === 'refund' && (
              <Card className="p-8 bg-slate-900 border border-slate-800 space-y-6 rounded-2xl">
                <div className="flex items-center gap-3 border-b border-slate-800 pb-5">
                  <span className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl">
                    <Receipt className="w-6 h-6" />
                  </span>
                  <div>
                    <h2 className="text-lg font-black text-slate-100 tracking-tight">Refund Policy</h2>
                    <p className="text-xs text-slate-500 font-mono">Last updated: October 29, 2026</p>
                  </div>
                </div>

                <div className="space-y-6 text-sm text-slate-300 leading-relaxed font-sans">
                  <div className="bg-slate-950/60 p-4 border border-slate-800 rounded-xl flex gap-3">
                    <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-400">
                      Pricing is shown before you confirm any purchase, and all payments are processed by Payfast or Ozow, our third-party payment gateways -- SMME411 never stores your card or online banking credentials; that data is handled entirely within Payfast's/Ozow's own PCI-compliant systems.
                    </p>
                  </div>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">1. Paid Services Covered</h3>
                    <p className="text-xs text-slate-400">
                      This policy covers annual business certification tiers (billed to your business) and sponsor directory listings (billed to the sponsor). POS "Pay by Link" sales processed through your own storefront are payments between you and your customer, not a fee you pay SMME411 -- see Section 4 below.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">2. You're Entitled to a Refund When</h3>
                    <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-400">
                      <li>You were charged but your certificate could not be issued (e.g. a processing error on our side, or you lost eligibility between payment and issuance).</li>
                      <li>You were charged twice for the same purchase.</li>
                      <li>A paid sponsor listing was not published as described.</li>
                      <li>The charge was made without your authorization.</li>
                    </ul>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">3. A Refund Does Not Apply When</h3>
                    <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-400">
                      <li>Your certificate was successfully issued and is active -- the fee covers the verification and issuance work performed, not a right of first use, so a later change of mind isn't grounds for a refund.</li>
                      <li>Your certification requirements weren't met because information you submitted (CIPC, SARS, banking) was inaccurate or incomplete -- correct and resubmit it instead, or use the verification dispute process if you believe a rejection was wrong.</li>
                      <li>A sponsor listing was published as agreed and later removed for violating these Terms.</li>
                    </ul>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">4. POS "Pay by Link" Sales</h3>
                    <p className="text-xs text-slate-400">
                      When a customer of yours pays you through SMME411's point-of-sale link feature, that's a transaction between you and your customer. Handling a refund for that sale is your responsibility as the merchant -- SMME411 only facilitates the payment rail and does not arbitrate those disputes.
                    </p>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">5. How to Request One</h3>
                    <p className="text-xs text-slate-400">
                      Refunds are reviewed by a person, not issued automatically in-app. Email <a href="mailto:compliance@smme411.biz" className="text-indigo-400 hover:underline">compliance@smme411.biz</a> with your purchase ID (from your payment confirmation) and the reason for your request. We'll acknowledge it within 2 business days, and where approved, send it back to your original Payfast/Ozow payment method within 10 business days of approval -- how long it then takes to reach your account or card depends on your bank or Payfast/Ozow, not SMME411.
                    </p>
                  </section>

                  <div className="pt-4 border-t border-slate-800 flex justify-between items-center text-xs text-slate-500 font-mono">
                    <span>SMME411 Compliance Team</span>
                    <a href="mailto:compliance@smme411.biz" className="text-indigo-400 hover:underline flex items-center gap-1">
                      compliance@smme411.biz <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </Card>
            )}

            {activeTab === 'rights' && (
              <div className="space-y-6">
                {myBusinessStatus === 'ready' && myBusinessId ? (
                  <DataSubjectRights
                    businessId={myBusinessId}
                    triggerNotification={triggerNotification}
                  />
                ) : myBusinessStatus === 'signed-out' ? (
                  <SignInRequiredNotice />
                ) : (
                  <Card className="p-8 bg-slate-900 border border-slate-800 text-center text-xs text-slate-500">Loading your business...</Card>
                )}
              </div>
            )}

          </div>

        </div>
      </div>
      </div>
      <Footer />
    </>
  );
}
