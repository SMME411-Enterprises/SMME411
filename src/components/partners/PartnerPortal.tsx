// src/components/partners/PartnerPortal.tsx

import React, { useState, useEffect } from 'react';
import { BusinessCard } from './BusinessCard';
import { supabase } from '../../lib/db/supabase';
import { 
  agencyDistributionNetwork, 
  AgencyPartner, 
  PartnerReferral 
} from '../../lib/partners/AgencyDistribution';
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
  AlertCircle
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
  const [newPartnerType, setNewPartnerType] = useState<'sefa' | 'nyda' | 'seda' | 'dti' | 'municipality'>('seda');
  const [newPartnerRegion, setNewPartnerRegion] = useState('Khayelitsha, Western Cape');
  const [newPartnerContact, setNewPartnerContact] = useState('');
  const [newPartnerEmail, setNewPartnerEmail] = useState('');
  const [newPartnerPhone, setNewPartnerPhone] = useState('');

  useEffect(() => {
    loadData();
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
        
        setReferrals(refs);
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

      // Reset form & notify
      setReferralSuccess(`Successfully referred "${newBizName}"! Business inserted to verified ledger.`);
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
      const pId = `partner-${newPartnerType}-${Date.now().toString().slice(-4)}`;
      const pObj: AgencyPartner = {
        id: pId,
        name: newPartnerName,
        type: newPartnerType,
        region: newPartnerRegion,
        contactPerson: newPartnerContact,
        email: newPartnerEmail || `info@${newPartnerType}-capetown.gov.za`,
        phone: newPartnerPhone || '+27 21 555 ' + Math.floor(Math.random() * 9000 + 1000),
        commission: newPartnerType === 'seda' ? 350 : 500,
        monthlyMinimum: 8,
        canOnboard: true,
        canViewReports: true,
        canRefer: true,
        status: 'active',
        joinedAt: new Date(),
        lastActive: new Date()
      };

      await agencyDistributionNetwork.onboardPartner(pObj);
      setSelectedPartnerId(pId);
      setIsAddingPartner(false);
      setNewPartnerName('');
      setNewPartnerContact('');
      setNewPartnerEmail('');
      setNewPartnerPhone('');
      await loadData();
    } catch (e) {
      console.error('Partner addition error:', e);
    }
  };

  const activePartnerObj = partners.find(p => p.id === selectedPartnerId);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
      
      {/* HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="bg-indigo-600/15 p-2 rounded-xl text-indigo-400 border border-indigo-500/20">
              <Handshake className="w-5 h-5 animate-pulse" />
            </div>
            <h2 className="text-lg font-black text-white tracking-tight">Agency Distribution Network</h2>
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
              className="text-slate-500 hover:text-white text-xxs font-mono"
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

      {/* METRIC SCORECARDS GRID */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* STAT 1: TOTAL REFERRALS */}
        <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-850 relative overflow-hidden">
          <div className="absolute top-2.5 right-2.5 p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
            <Building className="w-4 h-4" />
          </div>
          <p className="text-slate-400 text-xxs font-mono font-bold uppercase tracking-wider">Total Referrals</p>
          <p className="text-2xl font-black text-white mt-1.5">{stats.referrals}</p>
          <div className="flex items-center gap-1.5 mt-2.5 text-slate-500 text-xxs">
            <span className="text-indigo-400 font-extrabold font-mono">KYC Stack</span>
            <span>Registered</span>
          </div>
        </div>

        {/* STAT 2: ACTIVE ONBOARDED */}
        <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-850 relative overflow-hidden">
          <div className="absolute top-2.5 right-2.5 p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400">
            <CheckCircle className="w-4 h-4" />
          </div>
          <p className="text-slate-400 text-xxs font-mono font-bold uppercase tracking-wider">Active Businesses</p>
          <p className="text-2xl font-black text-white mt-1.5">{stats.activeBusinesses}</p>
          <div className="flex items-center gap-1.5 mt-2.5 text-emerald-400 text-xxs font-mono">
            <TrendingUp className="w-3 h-3" />
            <span>{Math.round((stats.activeBusinesses / Math.max(1, stats.referrals)) * 100)}% Conversion</span>
          </div>
        </div>

        {/* STAT 3: COMMISSION EARNED */}
        <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-850 relative overflow-hidden">
          <div className="absolute top-2.5 right-2.5 p-1.5 bg-amber-500/10 rounded-lg text-amber-400">
            <Coins className="w-4 h-4" />
          </div>
          <p className="text-slate-400 text-xxs font-mono font-bold uppercase tracking-wider">Comm. Earned</p>
          <p className="text-2xl font-black text-amber-400 mt-1.5">R {stats.commissionEarned.toLocaleString()}</p>
          <div className="flex items-center gap-1.5 mt-2.5 text-slate-500 text-xxs">
            <span>Includes 1% Fund Bonus</span>
          </div>
        </div>

        {/* STAT 4: MONTHLY TARGET */}
        <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-850 relative overflow-hidden">
          <div className="absolute top-2.5 right-2.5 p-1.5 bg-violet-500/10 rounded-lg text-violet-400">
            <Award className="w-4 h-4" />
          </div>
          <p className="text-slate-400 text-xxs font-mono font-bold uppercase tracking-wider">Monthly Min Target</p>
          <p className="text-2xl font-black text-white mt-1.5">{stats.monthlyTarget}</p>
          <div className="flex items-center gap-1 mt-2 text-xxs font-mono">
            {stats.referrals >= stats.monthlyTarget ? (
              <span className="text-emerald-400 font-extrabold flex items-center gap-1">🏆 QUOTA REPRODUCED</span>
            ) : (
              <span className="text-amber-400 flex items-center gap-1">⏳ {stats.monthlyTarget - stats.referrals} short of SLA</span>
            )}
          </div>
        </div>
      </div>

      {/* SUBMIT REFERRAL & ACTIVE LINK SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* REFERRAL FORM COLUMN */}
        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4 lg:col-span-1">
          <div className="space-y-1">
            <h3 className="text-xs font-mono font-black uppercase text-indigo-400">
              ⚡ Refer New Business
            </h3>
            <p className="text-xxs text-slate-500">
              Instantly create a micro-retailer record with basic revenue profile
            </p>
          </div>

          <form onSubmit={handleSubmitReferral} className="space-y-3.5 text-xs font-mono">
            <div className="space-y-1">
              <label className="text-slate-400 text-xxs">Business / Spaza Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Siyakha Khaye General Spaza"
                value={newBizName}
                onChange={(e) => setNewBizName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-850 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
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
                className="w-full bg-slate-900 border border-slate-850 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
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
                  className="w-full bg-slate-900 border border-slate-850 rounded-xl px-2.5 py-1.5 text-slate-200 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 text-xxs">Employees Count</label>
                <input
                  type="number"
                  placeholder="3"
                  value={newBizEmployees}
                  onChange={(e) => setNewBizEmployees(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-850 rounded-xl px-2.5 py-1.5 text-slate-200 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white py-2.5 px-4 rounded-xl font-extrabold uppercase font-mono tracking-wider text-xxs flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all"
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
        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4 lg:col-span-2 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-black uppercase text-slate-350 flex items-center gap-1.5">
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
                          <span className="text-[9px] text-slate-500 font-mono">({item.businessId})</span>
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
            const cardEmployees = matchedBiz?.employees ?? 3;
            const cardOwner = matchedBiz?.owner ?? 'SMME Partner';
            const cardLocation = matchedBiz?.location ?? 'Khayelitsha, WC, ZA';
            const cardRevenue = matchedBiz?.monthlyRevenue ?? 12500;
            const cardTrust = matchedBiz?.trustScore ?? (selectedRefObj.status === 'funded' ? 82 : (selectedRefObj.status === 'onboarded' ? 66 : 45));

            return (
              <div className="bg-slate-900/40 border border-slate-850 p-4.5 rounded-2xl space-y-3 mt-4 animate-fade-in" id="passport-preview-pane">
                <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-extrabold uppercase">
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                  <span>Trade Passport Identity Preview</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                  <div className="space-y-2">
                    <p className="text-[10.5px] text-slate-300 font-sans leading-relaxed">
                      Select any referred business to preview or copy their **SEDA Double Ledger Verified Card**. Verify live turnover matrices and micro-credit limits by clicking **Flip Card**.
                    </p>
                    <div className="space-y-1 bg-slate-950 p-3.5 rounded-xl border border-slate-805 text-xxs font-mono">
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
                      businessId={selectedRefObj.businessId}
                    />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* PARTNER REFERRAL SECURE LINK BAR */}
          <div className="bg-slate-900/60 p-4 border border-slate-850 rounded-xl space-y-2 mt-4">
            <div className="flex items-center justify-between text-xxs">
              <span className="font-bold text-slate-400 font-mono">Secure Referral URL Link</span>
              <span className="text-slate-600 text-[10px] font-mono">ID: {selectedPartnerId}</span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={`https://smme411.co.za/ref/${selectedPartnerId}`}
                className="w-full bg-slate-950 font-mono text-xxs text-indigo-300 border border-slate-850 rounded-lg px-3 py-1.5 focus:outline-none"
              />
              <button
                onClick={handleCopyLink}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xxs font-mono font-bold uppercase tracking-wider px-4 rounded-lg flex items-center gap-1 transition-all shrink-0 active:scale-95"
              >
                <Copy className="w-3 h-3" />
                {copiedLink ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
