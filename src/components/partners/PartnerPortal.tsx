// src/components/partners/PartnerPortal.tsx

import React, { useState, useEffect } from 'react';
import { BusinessCard } from './BusinessCard';
import { PendingApplicationsPanel } from './PendingApplicationsPanel';
import { Card } from '../ui/Card';
import { supabase } from '../../lib/db/supabase';
import {
  agencyDistributionNetwork,
  AgencyPartner,
  PartnerReferral,
  CommissionSummary
} from '../../lib/partners/AgencyDistribution';
import { AgencyInABox } from '../../lib/agency';
import {
  Building,
  Coins,
  Award,
  Clock,
  CheckCircle,
  TrendingUp,
  Copy,
  Send,
  Plus,
  Sliders,
  ChevronRight,
  Handshake,
  AlertCircle,
  Bot,
  Sparkles
} from 'lucide-react';

export function PartnerPortal() {
  const [partners, setPartners] = useState<AgencyPartner[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('partner-sefa');
  const [stats, setStats] = useState({
    referrals: 0,
    activeBusinesses: 0,
    commissionEarned: 0,
    monthlyTarget: 0
  });
  
  const [referrals, setReferrals] = useState<PartnerReferral[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [selectedReferralId, setSelectedReferralId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  // New Referral Form state
  const [newBizName, setNewBizName] = useState('');
  const [newBizOwner, setNewBizOwner] = useState('');
  const [newBizLocation, setNewBizLocation] = useState('Khayelitsha, WC, ZA');
  const [newBizEmployees, setNewBizEmployees] = useState(3);
  const [newBizRevenue, setNewBizRevenue] = useState(12000);
  const [referralSuccess, setReferralSuccess] = useState('');

  // SEDA/NYDA onboarding state
  const [isAddingPartner, setIsAddingPartner] = useState(false);
  const [newPartnerName, setNewPartnerName] = useState('');
  const [newPartnerType, setNewPartnerType] = useState<'sefa' | 'nyda' | 'seda' | 'dti' | 'municipality' | 'fintech' | 'ngo'>('seda');
  const [newPartnerRegion, setNewPartnerRegion] = useState('Khayelitsha, Western Cape');
  const [newPartnerContact, setNewPartnerContact] = useState('');
  const [newPartnerEmail, setNewPartnerEmail] = useState('');
  const [newPartnerPhone, setNewPartnerPhone] = useState('');
  const [newPartnerUserId, setNewPartnerUserId] = useState('');

  // Interactive Webhooks & API states
  const [partnerWebhookUrl, setPartnerWebhookUrl] = useState('');
  const [partnerApiKey, setPartnerApiKey] = useState('');
  // The real SMME411 user account linked to this partner (435_agency_
  // partner_accounts.sql's user_id) -- lets that agency contact sign in
  // and see their own /agency dashboard via GET /partners/me.
  const [partnerUserId, setPartnerUserId] = useState('');
  const [webhookLogs, setWebhookLogs] = useState<string[]>([
    '🟢 System: SLA Event Dispatcher initialized.',
    '📡 Ready to stream transactional events to configured Webhook URI.'
  ]);
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);
  const [activePartnerTab, setActivePartnerTab] = useState<'pipeline' | 'integrations'>('pipeline');

  // Admin-gated referral verification/rejection (only an admin can confirm
  // a real, independently-registered business corresponds to a pending
  // referral -- there's no fabricated business creation here anymore).
  const [verifyBusinessId, setVerifyBusinessId] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [referralActionBusy, setReferralActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  // Real bank-batch commission payout, same pattern as loan disbursement.
  const [commissionSummary, setCommissionSummary] = useState<CommissionSummary | null>(null);
  const [pendingPayoutId, setPendingPayoutId] = useState<string | null>(null);
  const [bankReferenceInput, setBankReferenceInput] = useState('');
  const [payoutBusy, setPayoutBusy] = useState(false);

  // Reuses the existing, honest AgencyInABox (same content generator used
  // for award-winner PR in AwardsTab.tsx) to draft a real milestone
  // announcement from this partner's actual referral/commission counts --
  // no separate fabricated generator, just honest reuse with real data.
  const [agencyInABox] = useState(() => new AgencyInABox());
  const [milestoneAnnouncement, setMilestoneAnnouncement] = useState<Record<string, string> | null>(null);
  const [milestonePlatform, setMilestonePlatform] = useState<'linkedin' | 'facebook' | 'twitter' | 'instagram' | 'whatsapp'>('linkedin');
  const [isGeneratingAnnouncement, setIsGeneratingAnnouncement] = useState(false);
  const [announcementCopied, setAnnouncementCopied] = useState(false);

  useEffect(() => {
    loadData();
    setMilestoneAnnouncement(null);
    // listening for general DB updates to update referral stats dynamically
    window.addEventListener('db_updated', loadData);
    return () => window.removeEventListener('db_updated', loadData);
  }, [selectedPartnerId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const allPartners = await agencyDistributionNetwork.getPartners();
      setPartners(allPartners);

      // Fetch cached businesses to map details to credit/reputation cards
      const { data: bList } = await supabase.from('businesses').select('*');
      setBusinesses(bList || []);

      if (allPartners.length > 0) {
        // compute stats
        const activePartner = allPartners.find(p => p.id === selectedPartnerId) || allPartners[0];
        const refs = await agencyDistributionNetwork.getCompletedReferrals(activePartner.id);
        const commissionTotal = await agencyDistributionNetwork.calculateCommission(activePartner.id);
        
        setPartnerWebhookUrl(activePartner.webhookUrl || '');
        setPartnerApiKey(activePartner.apiKey || '');
        setPartnerUserId(activePartner.userId || '');
        setReferrals(refs);
        try {
          setCommissionSummary(await agencyDistributionNetwork.getCommissionSummary(activePartner.id));
        } catch (e) {
          setCommissionSummary(null);
        }
        if (refs.length > 0) {
          setSelectedReferralId(prev => {
            const exists = refs.some(r => r.id === prev);
            return exists ? prev : refs[0].id;
          });
        }
        setStats({
          referrals: refs.length,
          activeBusinesses: refs.filter(r => r.status === 'onboarded' || r.status === 'funded').length,
          commissionEarned: commissionTotal,
          monthlyTarget: activePartner.monthlyMinimum
        });
      }
    } catch (e) {
      console.error('Error loading partner data:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    const link = `https://smme411.biz/ref/${selectedPartnerId}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSubmitReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBizName.trim() || !newBizOwner.trim()) return;

    try {
      setLoading(true);
      await agencyDistributionNetwork.processReferral(selectedPartnerId, {
        name: newBizName,
        ownerName: newBizOwner,
        location: newBizLocation,
        employees: newBizEmployees,
        revenue: newBizRevenue
      });

      // Reset form & notify -- this business is not verified yet, and no
      // commission accrues until it's actually confirmed onboarded.
      setReferralSuccess(`Referral for "${newBizName}" submitted for verification. Commission is only earned once this business is confirmed onboarded.`);
      setNewBizName('');
      setNewBizOwner('');
      setNewBizRevenue(12000);
      setNewBizEmployees(3);

      await loadData();
      setTimeout(() => setReferralSuccess(''), 5500);
    } catch (e) {
      console.error('Referral issue:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleOnboardPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartnerName.trim() || !newPartnerContact.trim()) return;

    try {
      setActionError('');
      const newPartner = await agencyDistributionNetwork.onboardPartner({
        name: newPartnerName,
        type: newPartnerType,
        region: newPartnerRegion,
        contactPerson: newPartnerContact,
        email: newPartnerEmail || `info@${newPartnerType}-capetown.gov.za`,
        phone: newPartnerPhone || '+27 21 555 ' + Math.floor(Math.random() * 9000 + 1000),
        commission: newPartnerType === 'seda' ? 350 : 500,
        monthlyMinimum: 8,
        userId: newPartnerUserId.trim() || undefined
      });
      setSelectedPartnerId(newPartner.id);
      setIsAddingPartner(false);
      setNewPartnerName('');
      setNewPartnerContact('');
      setNewPartnerEmail('');
      setNewPartnerPhone('');
      setNewPartnerUserId('');
      await loadData();
    } catch (e: any) {
      console.error('Partner addition error:', e);
      setActionError(e?.message || 'Could not onboard partner. This action requires admin privileges.');
    }
  };

  const handleVerifyReferral = async (referralId: string) => {
    if (!verifyBusinessId.trim()) return;
    setReferralActionBusy(true);
    setActionError('');
    try {
      await agencyDistributionNetwork.verifyReferral(referralId, verifyBusinessId.trim());
      setVerifyBusinessId('');
      await loadData();
    } catch (e: any) {
      setActionError(e?.message || 'Could not verify referral. This action requires admin privileges.');
    } finally {
      setReferralActionBusy(false);
    }
  };

  const handleRejectReferral = async (referralId: string) => {
    setReferralActionBusy(true);
    setActionError('');
    try {
      await agencyDistributionNetwork.rejectReferral(referralId, rejectReason.trim() || 'Not a real/verifiable business');
      setRejectReason('');
      await loadData();
    } catch (e: any) {
      setActionError(e?.message || 'Could not reject referral. This action requires admin privileges.');
    } finally {
      setReferralActionBusy(false);
    }
  };

  const handleGeneratePayoutBatch = async () => {
    setPayoutBusy(true);
    setActionError('');
    try {
      const { blob, payoutId, filename } = await agencyDistributionNetwork.requestCommissionPayoutBatch(selectedPartnerId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setPendingPayoutId(payoutId);
    } catch (e: any) {
      setActionError(e?.message || 'Could not generate commission payout batch.');
    } finally {
      setPayoutBusy(false);
    }
  };

  const handleConfirmPayout = async () => {
    if (!pendingPayoutId || !bankReferenceInput.trim()) return;
    setPayoutBusy(true);
    setActionError('');
    try {
      const result = await agencyDistributionNetwork.confirmCommissionPayout(pendingPayoutId, bankReferenceInput.trim());
      if (result.success) {
        setPendingPayoutId(null);
        setBankReferenceInput('');
        await loadData();
      } else {
        setActionError(result.error || 'Could not confirm payout.');
      }
    } finally {
      setPayoutBusy(false);
    }
  };

  const handleGenerateMilestoneAnnouncement = async () => {
    if (!activePartnerObj) return;
    setIsGeneratingAnnouncement(true);
    try {
      const keyPoints: string[] = [
        `${stats.referrals} businesses referred to date`,
        `${stats.activeBusinesses} now actively onboarded and trading`,
      ];
      if (stats.commissionEarned > 0) {
        keyPoints.push(`R ${stats.commissionEarned.toLocaleString()} in verified commission earned`);
      }
      const snippets = await agencyInABox.generateSocialSnippets({
        title: `${activePartnerObj.name} Partners with SMME411 to Grow ${stats.referrals} Township Businesses`,
        url: `https://smme411.biz/ref/${activePartnerObj.id}`,
        keyPoints
      });
      setMilestoneAnnouncement(snippets);
      setAnnouncementCopied(false);
    } catch (e) {
      console.error('Milestone announcement generation error:', e);
    } finally {
      setIsGeneratingAnnouncement(false);
    }
  };

  const activePartnerObj = partners.find(p => p.id === selectedPartnerId);

  return (
    <Card radius="3xl" className="shadow-xl space-y-6">

      {/* HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="bg-indigo-600/15 p-2 rounded-xl text-indigo-400 border border-indigo-500/20">
              <Handshake className="w-5 h-5 animate-pulse" />
            </div>
            <h2 className="text-lg font-black text-slate-100 tracking-tight">Partner Network</h2>
          </div>
          <p className="text-xs text-slate-400">
            Link and audit referrals from public-private partnerships (sefa, NYDA, SEDA & Municipalities)
          </p>
        </div>

        {/* ACTIONS & SELECTOR */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <Sliders className="w-3.5 h-3.5 text-slate-500 ml-2" />
            <select
              value={selectedPartnerId}
              onChange={(e) => setSelectedPartnerId(e.target.value)}
              className="bg-transparent text-slate-200 text-xxs font-mono font-bold uppercase py-1 px-2.5 focus:outline-none cursor-pointer"
            >
              {partners.map(p => (
                <option key={p.id} value={p.id} className="bg-slate-950 text-slate-200">
                  {p.type.toUpperCase()}: {p.name.slice(0, 20)}...
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setIsAddingPartner(!isAddingPartner)}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold uppercase tracking-wider text-xxs font-mono py-2.5 px-4 rounded-xl shadow-lg transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Partner
          </button>
        </div>
      </div>

      <PendingApplicationsPanel />

      {/* DETAILED AGENCY CONFIG / ADD PARTNER MODAL IN-PLACE */}
      {isAddingPartner && (
        <form onSubmit={handleOnboardPartner} className="bg-slate-950/80 border border-indigo-900/30 p-5 rounded-2xl space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-black uppercase text-indigo-400">
              ➕ Onboard New Public/Agency Partner
            </h3>
            <button
              type="button"
              onClick={() => setIsAddingPartner(false)}
              className="text-slate-500 hover:text-slate-100 text-xxs font-mono"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs font-mono">
            <div className="space-y-1">
              <label className="text-slate-400">Agency Legal Name</label>
              <input
                type="text"
                placeholder="e.g. SEDA West Coast Branch"
                value={newPartnerName}
                onChange={(e) => setNewPartnerName(e.target.value)}
                required
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-xxs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-400">Partner Classification</label>
              <select
                value={newPartnerType}
                onChange={(e) => setNewPartnerType(e.target.value as any)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-xxs focus:outline-none focus:border-indigo-500"
              >
                <option value="seda">SEDA (Development)</option>
                <option value="sefa">sefa (Micro-funds)</option>
                <option value="nyda">NYDA (Youth Outreach)</option>
                <option value="municipality">Local Municipality Area</option>
                <option value="dti">Department of Trade (dti)</option>
                <option value="fintech">Fintech / Lender</option>
                <option value="ngo">NGO</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-slate-400">Operated Region</label>
              <input
                type="text"
                value={newPartnerRegion}
                onChange={(e) => setNewPartnerRegion(e.target.value)}
                placeholder="Region / Township"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-xxs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-400">Primary Contact Person</label>
              <input
                type="text"
                required
                placeholder="Contact Surname & Initials"
                value={newPartnerContact}
                onChange={(e) => setNewPartnerContact(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-xxs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-400">Primary Email Address</label>
              <input
                type="email"
                placeholder="e.g. contact@agency.gov.za"
                value={newPartnerEmail}
                onChange={(e) => setNewPartnerEmail(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-xxs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-400">Corporate Phone Prefix</label>
              <input
                type="text"
                placeholder="e.g. +27 21 444 9100"
                value={newPartnerPhone}
                onChange={(e) => setNewPartnerPhone(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-xxs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-400">Link SMME411 User ID (optional)</label>
              <input
                type="text"
                placeholder="UUID of the agency contact's own account"
                value={newPartnerUserId}
                onChange={(e) => setNewPartnerUserId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-xxs focus:outline-none focus:border-indigo-500"
              />
              <p className="text-[10px] text-slate-500">
                If the agency's own contact already has an SMME411 account, link it here so they can sign in and see their own /agency dashboard. Leave blank to link later.
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xxs font-mono px-5 py-2 rounded-xl font-bold uppercase shadow-md"
            >
              Onboard Partner Securely
            </button>
          </div>
        </form>
      )}

      {actionError && (
        <div className="bg-red-950/40 border border-red-900/40 p-3 rounded-xl text-red-400 text-xxs font-mono flex items-start gap-2 animate-fade-in">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {pendingPayoutId && (
        <div className="bg-slate-950/80 border border-amber-900/30 p-5 rounded-2xl space-y-3 animate-fade-in">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-black uppercase text-amber-400">
              Confirm Real Commission Payout
            </h3>
            <button
              type="button"
              onClick={() => { setPendingPayoutId(null); setBankReferenceInput(''); }}
              className="text-slate-500 hover:text-slate-100 text-xxs font-mono"
            >
              Cancel
            </button>
          </div>
          <p className="text-[10.5px] text-slate-400 leading-relaxed">
            A bulk-EFT batch CSV was downloaded. Run it through your bank's bulk payment portal, then enter the real reference number your bank gives back -- only then does this mark the commission as paid.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Real bank confirmation reference"
              value={bankReferenceInput}
              onChange={(e) => setBankReferenceInput(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-xxs font-mono focus:outline-none focus:border-amber-500"
            />
            <button
              onClick={handleConfirmPayout}
              disabled={payoutBusy || !bankReferenceInput.trim()}
              className="bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 text-white text-xxs font-mono font-bold uppercase tracking-wider px-4 rounded-xl shrink-0 cursor-pointer"
            >
              Confirm Paid
            </button>
          </div>
        </div>
      )}

      {/* METRIC SCORECARDS GRID */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* STAT 1: TOTAL REFERRALS */}
        <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-800 relative overflow-hidden">
          <div className="absolute top-2.5 right-2.5 p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
            <Building className="w-4 h-4" />
          </div>
          <p className="text-slate-400 text-xxs font-mono font-bold uppercase tracking-wider">Total Referrals</p>
          <p className="text-2xl font-black text-slate-100 mt-1.5">{stats.referrals}</p>
          <div className="flex items-center gap-1.5 mt-2.5 text-slate-500 text-xxs">
            <span className="text-indigo-400 font-extrabold font-mono">KYC Stack</span>
            <span>Registered</span>
          </div>
        </div>

        {/* STAT 2: ACTIVE ONBOARDED */}
        <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-800 relative overflow-hidden">
          <div className="absolute top-2.5 right-2.5 p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400">
            <CheckCircle className="w-4 h-4" />
          </div>
          <p className="text-slate-400 text-xxs font-mono font-bold uppercase tracking-wider">Active Businesses</p>
          <p className="text-2xl font-black text-slate-100 mt-1.5">{stats.activeBusinesses}</p>
          <div className="flex items-center gap-1.5 mt-2.5 text-emerald-400 text-xxs font-mono">
            <TrendingUp className="w-3 h-3" />
            <span>{Math.round((stats.activeBusinesses / Math.max(1, stats.referrals)) * 100)}% Conversion</span>
          </div>
        </div>

        {/* STAT 3: COMMISSION EARNED */}
        <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-800 relative overflow-hidden">
          <div className="absolute top-2.5 right-2.5 p-1.5 bg-amber-500/10 rounded-lg text-amber-400">
            <Coins className="w-4 h-4" />
          </div>
          <p className="text-slate-400 text-xxs font-mono font-bold uppercase tracking-wider">Comm. Earned</p>
          <p className="text-2xl font-black text-amber-400 mt-1.5">R {stats.commissionEarned.toLocaleString()}</p>
          <div className="flex items-center gap-1.5 mt-2.5 text-slate-500 text-xxs">
            <span>R {(commissionSummary?.unpaidCommission ?? 0).toLocaleString()} unpaid</span>
          </div>
          {(commissionSummary?.unpaidCommission ?? 0) > 0 && (
            <button
              onClick={handleGeneratePayoutBatch}
              disabled={payoutBusy}
              className="mt-2 w-full bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 text-white text-[9px] font-mono font-bold uppercase tracking-wider py-1.5 rounded-lg cursor-pointer"
            >
              {payoutBusy ? 'Generating...' : 'Generate Payout Batch'}
            </button>
          )}
        </div>

        {/* STAT 4: MONTHLY TARGET */}
        <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-800 relative overflow-hidden">
          <div className="absolute top-2.5 right-2.5 p-1.5 bg-violet-500/10 rounded-lg text-violet-400">
            <Award className="w-4 h-4" />
          </div>
          <p className="text-slate-400 text-xxs font-mono font-bold uppercase tracking-wider">Monthly Min Target</p>
          <p className="text-2xl font-black text-slate-100 mt-1.5">{stats.monthlyTarget}</p>
          <div className="flex items-center gap-1 mt-2 text-xxs font-mono">
            {stats.referrals >= stats.monthlyTarget ? (
              <span className="text-emerald-400 font-extrabold flex items-center gap-1">🏆 QUOTA REACHED</span>
            ) : (
              <span className="text-amber-400 flex items-center gap-1">⏳ {stats.monthlyTarget - stats.referrals} short of SLA</span>
            )}
          </div>
        </div>
      </div>

      {/* PARTNER PORTAL VIEW TAB SELECTOR */}
      <div className="flex border-b border-slate-800 pb-px gap-6">
        <button
          onClick={() => setActivePartnerTab('pipeline')}
          className={`pb-2.5 text-xs font-bold font-mono uppercase tracking-wider relative cursor-pointer transition-all ${
            activePartnerTab === 'pipeline' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          📁 Referral Pipelines & Funnels
          {activePartnerTab === 'pipeline' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />
          )}
        </button>

        <button
          onClick={() => setActivePartnerTab('integrations')}
          className={`pb-2.5 text-xs font-bold font-mono uppercase tracking-wider relative cursor-pointer transition-all ${
            activePartnerTab === 'integrations' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-400'
          }`}
        >
          🔌 API Keys & Webhook Console
          {activePartnerTab === 'integrations' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />
          )}
        </button>
      </div>

      {activePartnerTab === 'pipeline' && (
        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4 animate-fade-in" id="visual-pipeline-funnel">
          <div className="flex justify-between items-center">
            <div className="space-y-0.5">
              <h3 className="text-xs font-mono font-black uppercase text-indigo-400">
                📊 SLA Distribution Pipeline Funnel
              </h3>
              <p className="text-xxs text-slate-500">
                Visualizing progression of referred entities from initial contact log to active funded commerce status
              </p>
            </div>
            <div className="text-right font-mono text-[10px] text-slate-500">
              Total Managed: <span className="text-slate-300 font-bold">{referrals.length}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-left">
            {/* Stage 1: Referral Logged */}
            <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] text-indigo-400 font-bold font-mono">STAGE 1</span>
                <span className="text-xxs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full font-mono font-bold">
                  {referrals.filter(r => r.status === 'pending').length} Logged
                </span>
              </div>
              <div className="mt-3">
                <h4 className="text-xs font-bold text-slate-100">Referral Logged</h4>
                <p className="text-[10.5px] text-slate-400 mt-1 leading-normal">
                  Basic demographic record registered on verified public ledger.
                </p>
              </div>
            </div>

            {/* Stage 2: Audit Matched */}
            <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] text-indigo-400 font-bold font-mono">STAGE 2</span>
                <span className="text-xxs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-mono font-bold">
                  {referrals.length} Submitted
                </span>
              </div>
              <div className="mt-3">
                <h4 className="text-xs font-bold text-slate-100">Total Referrals Submitted</h4>
                <p className="text-[10.5px] text-slate-400 mt-1 leading-normal">
                  Running total of every referral submitted, pending or resolved.
                </p>
              </div>
            </div>

            {/* Stage 3: Onboarded */}
            <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] text-indigo-400 font-bold font-mono">STAGE 3</span>
                <span className="text-xxs bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-full font-mono font-bold">
                  {referrals.filter(r => r.status === 'onboarded' || r.status === 'funded').length} Active
                </span>
              </div>
              <div className="mt-3">
                <h4 className="text-xs font-bold text-slate-100">Verified Onboarding</h4>
                <p className="text-[10.5px] text-slate-400 mt-1 leading-normal">
                  SMME successfully logged sales and unlocked live business passport.
                </p>
              </div>
            </div>

            {/* Stage 4: Funded */}
            <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] text-indigo-400 font-bold font-mono">STAGE 4</span>
                <span className="text-xxs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full font-mono font-bold">
                  {referrals.filter(r => r.status === 'funded').length} Revolving
                </span>
              </div>
              <div className="mt-3">
                <h4 className="text-xs font-bold text-slate-100">Capital Matched</h4>
                <p className="text-[10.5px] text-slate-400 mt-1 leading-normal">
                  SMME revolving credit activated. Full partner commission for this referral is now payable.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activePartnerTab === 'pipeline' && (
        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4 animate-fade-in" id="milestone-announcement-panel">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="text-xs font-mono font-black uppercase text-indigo-400 flex items-center gap-2">
                <Bot className="text-indigo-400" size={14} />
                <span>Agency in a Box - Partner Milestone Announcement</span>
              </h3>
              <p className="text-xxs text-slate-500">
                Drafts a real, copyable social announcement from this partner's actual referral/commission counts above -- no fabricated stats.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateMilestoneAnnouncement}
              disabled={isGeneratingAnnouncement || !activePartnerObj}
              className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-mono font-bold text-xs uppercase rounded-xl shadow-lg cursor-pointer flex items-center gap-2 transition-all shrink-0"
            >
              <Sparkles size={14} />
              <span>{isGeneratingAnnouncement ? 'Generating...' : 'Generate Announcement'}</span>
            </button>
          </div>

          {milestoneAnnouncement && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
                {(['linkedin', 'facebook', 'twitter', 'instagram', 'whatsapp'] as const).map((plat) => (
                  <button
                    type="button"
                    key={plat}
                    onClick={() => { setMilestonePlatform(plat); setAnnouncementCopied(false); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold capitalize transition-all cursor-pointer shrink-0 ${
                      milestonePlatform === plat
                        ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {plat}
                  </button>
                ))}
              </div>

              <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-200 font-sans whitespace-pre-wrap leading-relaxed">
                {milestoneAnnouncement[milestonePlatform] || milestoneAnnouncement.linkedin}
              </div>

              <button
                type="button"
                onClick={() => {
                  const text = milestoneAnnouncement[milestonePlatform] || milestoneAnnouncement.linkedin || '';
                  navigator.clipboard.writeText(text);
                  setAnnouncementCopied(true);
                  setTimeout(() => setAnnouncementCopied(false), 2000);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold text-xs uppercase rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Copy size={14} />
                <span>{announcementCopied ? 'Copied to Clipboard!' : 'Copy Text'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {activePartnerTab === 'pipeline' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* REFERRAL FORM COLUMN */}
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4 lg:col-span-1">
            <div className="space-y-1">
              <h3 className="text-xs font-mono font-black uppercase text-indigo-400 text-left">
                ⚡ Refer New Business
              </h3>
              <p className="text-xxs text-slate-500 text-left">
                Instantly create a micro-retailer record with basic revenue profile
              </p>
            </div>

            <form onSubmit={handleSubmitReferral} className="space-y-3.5 text-xs font-mono text-left">
              <div className="space-y-1">
                <label className="text-slate-400 text-xxs">Business / Spaza Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Siyakha Khaye General Spaza"
                  value={newBizName}
                  onChange={(e) => setNewBizName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 text-xxs">Owner Representative Partner Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bongiwe Ndlovu"
                  value={newBizOwner}
                  onChange={(e) => setNewBizOwner(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-slate-400 text-xxs">Est. Revenue (ZAR)</label>
                  <input
                    type="number"
                    placeholder="12000"
                    value={newBizRevenue}
                    onChange={(e) => setNewBizRevenue(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-slate-200 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400 text-xxs">Employees Count</label>
                  <input
                    type="number"
                    placeholder="3"
                    value={newBizEmployees}
                    onChange={(e) => setNewBizEmployees(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white py-2.5 px-4 rounded-xl font-extrabold uppercase font-mono tracking-wider text-xxs flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Submit Live Referral
              </button>
            </form>

            {referralSuccess && (
              <div className="bg-emerald-950/40 border border-emerald-900/40 p-3 rounded-xl text-emerald-400 text-xxs font-mono flex items-start gap-2 animate-fade-in">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{referralSuccess}</span>
              </div>
            )}
          </div>

          {/* REFERRALS TABLE & DETAILS COLUMN */}
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4 lg:col-span-2 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-mono font-black uppercase text-slate-300 flex items-center gap-1.5">
                  📁 Referred Businesses Pipeline ({referrals.length})
                </h3>
                <span className="text-xxs font-mono text-indigo-400 font-extrabold">
                  {activePartnerObj?.name}
                </span>
              </div>

              {loading && referrals.length === 0 ? (
                <div className="text-slate-500 text-xs font-mono py-12 text-center">
                  Syncing ledger metrics...
                </div>
              ) : referrals.length === 0 ? (
                <div className="text-slate-600 text-xs font-mono py-12 text-center space-y-2">
                  <AlertCircle className="w-6 h-6 text-slate-700 mx-auto" />
                  <p>No referrals submitted under this partner yet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[220px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xxs font-mono">
                    <thead>
                      <tr className="border-b border-slate-900 text-slate-500 font-bold uppercase tracking-wider">
                        <th className="py-2 px-1">Business Name</th>
                        <th className="py-2 px-1">Referred At</th>
                        <th className="py-2 px-1">Status</th>
                        <th className="py-2 px-1 text-right">Commission</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {referrals.map((item) => (
                        <tr 
                          key={item.id} 
                          onClick={() => setSelectedReferralId(item.id)}
                          className={`cursor-pointer transition-all ${
                            selectedReferralId === item.id 
                              ? 'bg-indigo-950/40 text-white' 
                              : 'hover:bg-slate-900/30 text-slate-300'
                          }`}
                        >
                          <td className="py-2.5 px-2 text-slate-200 flex items-center gap-1.5">
                            <Building className={`w-3.5 h-3.5 shrink-0 ${selectedReferralId === item.id ? 'text-indigo-400' : 'text-slate-500'}`} />
                            <span className="font-extrabold truncate max-w-[130px]">{item.businessName}</span>
                            <span className="text-[9px] text-slate-500 font-mono">({item.businessId || 'unverified'})</span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-400 font-mono">
                            {item.referredAt.toLocaleDateString()}
                          </td>
                          <td className="py-2.5 px-2">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                              item.status === 'funded'
                                ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                                : item.status === 'onboarded'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            }`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-bold text-slate-200 font-mono">
                            R {item.commission}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* ACTIVE IDENTITY PASSPORT DETAILED CARD */}
            {(() => {
              const selectedRefObj = referrals.find(r => r.id === selectedReferralId);
              if (!selectedRefObj) return null;

              const matchedBiz = businesses.find(b => b.id === selectedRefObj.businessId);
              const cardEmployees = matchedBiz?.employee_count ?? selectedRefObj.submittedEmployees ?? 3;
              const cardOwner = selectedRefObj.submittedOwnerName ?? 'SMME Partner';
              const cardLocation = matchedBiz?.location ?? selectedRefObj.submittedLocation ?? 'Khayelitsha, WC, ZA';
              const cardRevenue = matchedBiz?.monthly_turnover ?? selectedRefObj.submittedRevenue ?? 12500;
              const cardTrust = matchedBiz?.trust_score;

              return (
                <>
                {selectedRefObj.status === 'pending' && (
                  <div className="bg-slate-900/60 border border-amber-900/30 p-4 rounded-xl space-y-3 mt-4 text-left" id="referral-verify-panel">
                    <div className="flex items-center gap-1.5 text-xxs text-amber-400 font-extrabold uppercase">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Admin: Verify or Reject This Referral</span>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      No business is created automatically. Link a real, already-registered business ID once it signs up on the platform to confirm this referral -- commission only accrues once linked.
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Real business ID (from its own signup)"
                        value={verifyBusinessId}
                        onChange={(e) => setVerifyBusinessId(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-slate-200 text-xxs font-mono focus:outline-none focus:border-amber-500"
                      />
                      <button
                        onClick={() => handleVerifyReferral(selectedRefObj.id)}
                        disabled={referralActionBusy || !verifyBusinessId.trim()}
                        className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white text-xxs font-mono font-bold uppercase px-3 rounded-lg shrink-0 cursor-pointer"
                      >
                        Verify
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Rejection reason (optional)"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-slate-200 text-xxs font-mono focus:outline-none focus:border-amber-500"
                      />
                      <button
                        onClick={() => handleRejectReferral(selectedRefObj.id)}
                        disabled={referralActionBusy}
                        className="bg-red-700 hover:bg-red-600 disabled:bg-slate-800 text-white text-xxs font-mono font-bold uppercase px-3 rounded-lg shrink-0 cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}
                <div className="bg-slate-900/40 border border-slate-800 p-4.5 rounded-2xl space-y-3 mt-4 animate-fade-in text-left" id="passport-preview-pane">
                  <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-extrabold uppercase">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                    <span>Business Passport Preview</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                    <div className="space-y-2">
                      <p className="text-[10.5px] text-slate-300 font-sans leading-relaxed">
                        Select any referred business to preview or copy their **SEDA Double Ledger Verified Card**. Verify live turnover matrices and micro-credit limits by clicking **Flip Card**.
                      </p>
                      <div className="space-y-1 bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-xxs font-mono">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Business Class:</span>
                          <span className="text-slate-300 text-right">{cardEmployees <= 3 ? 'Micro Spaza' : 'Retail Co-op'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Employees Count:</span>
                          <span className="text-slate-300 text-right">{cardEmployees} Logs</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Referral ID:</span>
                          <span className="text-indigo-400 font-bold tracking-tight text-right">{selectedRefObj.id}</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <BusinessCard
                        businessName={selectedRefObj.businessName}
                        ownerName={cardOwner}
                        location={cardLocation}
                        employees={cardEmployees}
                        revenue={cardRevenue}
                        status={selectedRefObj.status}
                        trustScore={cardTrust}
                        verified={cardTrust !== undefined && cardTrust !== null}
                        businessId={selectedRefObj.businessId ?? undefined}
                      />
                    </div>
                  </div>
                </div>
                </>
              );
            })()}

            {/* PARTNER REFERRAL SECURE LINK BAR */}
            <div className="bg-slate-900/60 p-4 border border-slate-800 rounded-xl space-y-2 mt-4 text-left">
              <div className="flex items-center justify-between text-xxs">
                <span className="font-bold text-slate-400 font-mono">Secure Referral URL Link</span>
                <span className="text-slate-600 text-[10px] font-mono">ID: {selectedPartnerId}</span>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={`https://smme411.biz/ref/${selectedPartnerId}`}
                  className="w-full bg-slate-950 font-mono text-xxs text-indigo-300 border border-slate-800 rounded-lg px-3 py-1.5 focus:outline-none"
                />
                <button
                  onClick={handleCopyLink}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xxs font-mono font-bold uppercase tracking-wider px-4 rounded-lg flex items-center gap-1 transition-all shrink-0 active:scale-95 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  {copiedLink ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

          </div>

        </div>
      )}

      {activePartnerTab === 'integrations' && (
        <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-6 animate-fade-in text-left" id="partner-integrations-tab">
          <div className="space-y-1">
            <h3 className="text-xs font-mono font-black uppercase text-indigo-400">
              🔌 Public Agency API & SLA Webhook Console
            </h3>
            <p className="text-xxs text-slate-500">
              Configure secure integration vectors to stream real-time compliance milestones and referral payout triggers
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Left: Credentials configuration */}
            <div className="space-y-4">
              {/* API Key */}
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider font-mono">SLA Access Token (API Key)</span>
                  <span className="text-[9px] font-bold text-slate-500 font-mono bg-slate-950 px-2 py-0.5 rounded-full border border-slate-800">SECRET</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    readOnly
                    value={partnerApiKey}
                    className="w-full bg-slate-950 font-mono text-xxs text-indigo-300 border border-slate-800 rounded-lg px-3 py-1.5 focus:outline-none"
                  />
                  <button
                    onClick={async () => {
                      try {
                        const newKey = await agencyDistributionNetwork.regenerateApiKey(selectedPartnerId);
                        setPartnerApiKey(newKey);
                        setWebhookLogs(prev => [
                          ...prev,
                          `🔑 [API Key Update] New secure token regenerated: ${newKey.slice(0, 15)}...`
                        ]);
                        window.dispatchEvent(new CustomEvent('toast_notification', {
                          detail: { title: "API Token Regenerated", desc: "SLA key updated for API routing.", type: "success" }
                        }));
                      } catch (e: any) {
                        setActionError(e?.message || 'Could not regenerate API key. This action requires admin privileges.');
                      }
                    }}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xxs font-mono font-bold uppercase tracking-wider px-3.5 rounded-lg flex items-center gap-1 transition-all shrink-0 active:scale-95 cursor-pointer"
                  >
                    Regen
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 font-mono leading-relaxed">
                  Real Bearer auth for your own read-only data: <code className="text-indigo-300">GET /api/partners/me-by-key/referrals</code> and <code className="text-indigo-300">GET /api/partners/me-by-key/commission</code>. No other endpoint accepts this key -- there is no "bulk SMME list matching" API.
                </p>
              </div>

              {/* Webhook Configuration */}
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider font-mono block">Webhook Delivery URI</span>
                  <p className="text-xxs text-slate-500 mt-0.5">Where our core engine dispatches on_onboarded and on_funded JSON payloads</p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={partnerWebhookUrl}
                    onChange={(e) => setPartnerWebhookUrl(e.target.value)}
                    className="w-full bg-slate-950 font-mono text-xxs text-slate-300 border border-slate-800 rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-600"
                  />
                  <button
                    onClick={async () => {
                      try {
                        await agencyDistributionNetwork.updatePartner(selectedPartnerId, { webhookUrl: partnerWebhookUrl });
                        setWebhookLogs(prev => [
                          ...prev,
                          `💾 [Config Saved] Webhook delivery target updated to: ${partnerWebhookUrl}`
                        ]);
                        window.dispatchEvent(new CustomEvent('toast_notification', {
                          detail: { title: "Webhook Config Saved", desc: "Target delivery URI successfully saved.", type: "success" }
                        }));
                      } catch (e: any) {
                        setActionError(e?.message || 'Could not save webhook URL. This action requires admin privileges.');
                      }
                    }}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xxs font-mono font-bold uppercase tracking-wider px-4 rounded-lg flex items-center gap-1 transition-all shrink-0 active:scale-95 cursor-pointer"
                  >
                    Save URL
                  </button>
                </div>
              </div>

              {/* Linked agency user account */}
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider font-mono block">Linked SMME411 User Account</span>
                  <p className="text-xxs text-slate-500 mt-0.5">The agency contact's own account, so they can sign in and see this dashboard at /agency.</p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="User UUID (blank = not linked)"
                    value={partnerUserId}
                    onChange={(e) => setPartnerUserId(e.target.value)}
                    className="w-full bg-slate-950 font-mono text-xxs text-slate-300 border border-slate-800 rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-600"
                  />
                  <button
                    onClick={async () => {
                      try {
                        await agencyDistributionNetwork.updatePartner(selectedPartnerId, { userId: partnerUserId.trim() || null });
                        window.dispatchEvent(new CustomEvent('toast_notification', {
                          detail: { title: "Agency Account Linked", desc: "This partner's dashboard access has been updated.", type: "success" }
                        }));
                        await loadData();
                      } catch (e: any) {
                        setActionError(e?.message || 'Could not link agency user account. This action requires admin privileges.');
                      }
                    }}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xxs font-mono font-bold uppercase tracking-wider px-4 rounded-lg flex items-center gap-1 transition-all shrink-0 active:scale-95 cursor-pointer"
                  >
                    Save Link
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Webhook simulator terminal log */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col justify-between">
              <div className="bg-slate-800 px-4 py-2.5 border-b border-slate-800 flex justify-between items-center">
                <span className="text-[9px] font-mono text-slate-300 font-extrabold uppercase tracking-widest">SLA Dispatch Simulator Terminal</span>
                <button
                  onClick={async () => {
                    setIsTestingWebhook(true);
                    setWebhookLogs(prev => [...prev, `📡 [POST Request] Sending real ping to ${partnerWebhookUrl}...`]);

                    try {
                      const result = await agencyDistributionNetwork.testWebhook(selectedPartnerId);
                      if (result.success) {
                        setWebhookLogs(prev => [
                          ...prev,
                          `🟢 [Webhook Response]: ${result.httpStatus} ${result.ok ? 'OK' : ''} (${result.latencyMs}ms)`
                        ]);
                        window.dispatchEvent(new CustomEvent('toast_notification', {
                          detail: { title: "Test Webhook Sent", desc: `Received real HTTP ${result.httpStatus} in ${result.latencyMs}ms.`, type: result.ok ? "success" : "warning" }
                        }));
                      } else {
                        setWebhookLogs(prev => [...prev, `🔴 [Webhook Failed]: ${result.error}`]);
                        setActionError(result.error || 'Webhook test failed.');
                      }
                    } catch (e: any) {
                      setWebhookLogs(prev => [...prev, `🔴 [Webhook Failed]: ${e?.message}`]);
                      setActionError(e?.message || 'Could not run webhook test. This action requires admin privileges.');
                    } finally {
                      setIsTestingWebhook(false);
                    }
                  }}
                  disabled={isTestingWebhook}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white font-extrabold uppercase text-[9px] font-mono py-1 px-3.5 rounded-lg shadow-lg transition-all cursor-pointer"
                >
                  {isTestingWebhook ? "Pinging..." : "Test Webhook Ping"}
                </button>
              </div>
              <div className="p-4 bg-slate-950 font-mono text-[10px] text-slate-400 space-y-2 h-[210px] overflow-y-auto scrollbar-thin">
                {webhookLogs.map((log, index) => (
                  <pre key={index} className="whitespace-pre-wrap font-mono leading-relaxed text-slate-300">
                    {log}
                  </pre>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

    </Card>
  );
}
