import React, { useState, useEffect } from 'react';
import { 
  Megaphone, 
  Sparkles, 
  ArrowRight, 
  ArrowLeft,
  X, 
  ExternalLink, 
  CreditCard, 
  Clock, 
  Link as LinkIcon, 
  Building2,
  CheckCircle2,
  BarChart3,
  Eye,
  MousePointerClick,
  FileText,
  Send,
  TrendingUp,
  Download
} from 'lucide-react';
import { PaymentGatewayService } from '../../lib/revenue/PaymentGateways';
import { ModalShell } from '../ui/ModalShell';
import { adAnalyticsDB, AdAnalyticsRecord } from '../../lib/partners/ad-analytics-db';

export interface SponsorLink {
  id: string;
  name: string;
  url: string;
  logoText: string;
  logoBg: string;
  expiryDate: string;
  durationDays: number;
  feePaid: number;
}

interface SponsorPaymentProps {
  sponsorId?: string;
  amount?: number;
  currency?: string;
  onSuccess?: (transactionId: string) => void;
  onError?: (error: string) => void;
  onCancel?: () => void;
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
}

// Shown only while there are no real, paid sponsor listings to display
// (API fetch failed, or returned none) -- these are open-slot CTAs, not
// invented business identities. Clicking one opens the real sign-up
// modal (handleSponsorClick treats url === '#' as a CTA, not a link-out).
const OPEN_SLOT_CTAS: SponsorLink[] = [
  { id: 'sp-cta-placeholder-1', name: 'Feature Your Business Here', url: '#', logoText: 'AD', logoBg: 'bg-indigo-600', expiryDate: '2099-12-31', durationDays: 0, feePaid: 0 },
  { id: 'sp-cta-placeholder-2', name: 'Advertise To Township Traders', url: '#', logoText: 'AD', logoBg: 'bg-emerald-600', expiryDate: '2099-12-31', durationDays: 0, feePaid: 0 },
];

export function SlidingSponsorStrip({
  triggerNotification
}: SponsorPaymentProps) {
  const [sponsors, setSponsors] = useState<SponsorLink[]>(OPEN_SLOT_CTAS);
  const [usingOpenSlots, setUsingOpenSlots] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDemoUpgrade, setIsDemoUpgrade] = useState(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [selectedAdForReport, setSelectedAdForReport] = useState<string>('sp-cta-placeholder-1');
  const [analyticsRecord, setAnalyticsRecord] = useState<AdAnalyticsRecord | null>(null);
  const [reportEmailNoticeShown, setReportEmailNoticeShown] = useState(false);

  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [duration, setDuration] = useState('30'); // '30', '90', '180'
  const [logoBg, setLogoBg] = useState('bg-indigo-600');
  const [submitting, setSubmitting] = useState(false);
  const [paid, setPaid] = useState(false);
  const [selectedGateway, setSelectedGateway] = useState<'payfast' | 'ozow'>('ozow');
  const [paymentDetails, setPaymentDetails] = useState<{ paymentUrl?: string; transactionId?: string; signature?: string } | null>(null);

  // Load dynamically added links from real server database API and track view impressions
  useEffect(() => {
    async function loadSponsors() {
      try {
        const res = await fetch('/api/sponsor/sponsors');
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        if (data && data.success && Array.isArray(data.sponsors) && data.sponsors.length > 0) {
          const now = new Date();
          const active = data.sponsors.filter((s: SponsorLink) => !s.expiryDate || new Date(s.expiryDate) > now);
          if (active.length > 0) {
            setSponsors(active);
            setUsingOpenSlots(false);
            active.forEach((s: SponsorLink) => {
              adAnalyticsDB.recordImpression(s.id, s.name, s.url);
            });
            return;
          }
        }
        // No real sponsors yet -- keep showing open-slot CTAs. These
        // aren't real ads, so they don't get counted as impressions.
        setUsingOpenSlots(true);
      } catch (e) {
        console.warn('[SponsorStrip] API sponsor fetch notice (showing open slots):', e);
        setUsingOpenSlots(true);
      }
    }
    loadSponsors();
  }, []);

  // Update selected analytics record whenever selectedAdForReport or isAnalyticsOpen changes
  useEffect(() => {
    if (selectedAdForReport) {
      const rec = adAnalyticsDB.getAnalytics(selectedAdForReport);
      setAnalyticsRecord(rec);
    }
  }, [selectedAdForReport, isAnalyticsOpen]);

  const handleSponsorClick = (sp: SponsorLink) => {
    const isDemo = sp.url === '#' || sp.id === 'sp-cta-placeholder';
    if (isDemo) {
      setIsDemoUpgrade(true);
      setPaid(false);
      setIsModalOpen(true);
    } else {
      // Record automated visit click analytics
      adAnalyticsDB.recordClick(sp.id, sp.name, sp.url, 'SMME411 Partner Ad Strip');
      window.open(sp.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDownloadPDFReport = async (adId: string) => {
    const success = await adAnalyticsDB.generateAutomatedReportPDF(adId);
    if (success && triggerNotification) {
      triggerNotification("Report Generated ✓", "Automated Ad Performance & Visit Report (PDF) downloaded.", "success");
    }
  };

  // No sponsor email is ever captured (SponsorLink has no email field) and
  // no backend route sends this report -- this used to pop a success toast
  // claiming the report was "Sent to registered business email" when
  // nothing was ever sent. Being honest instead: point the sponsor to the
  // PDF download above, which does actually work.
  const handleSendAutomatedReportNotification = (adId: string) => {
    setReportEmailNoticeShown(true);
    if (triggerNotification) {
      triggerNotification(
        "Email Delivery Not Connected",
        "Report generation is not yet connected to email delivery. Use \"Download PDF Report\" above to get this report now.",
        "info"
      );
    }
    setTimeout(() => setReportEmailNoticeShown(false), 4000);
  };

  const calculateFee = (days: string) => {
    if (days === '30') return 299;
    if (days === '90') return 799; // discounted
    return 1499; // 180 days deep discount
  };

  const handleApplySponsor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      if (triggerNotification) triggerNotification("Missing Name", "Please enter your business name.", "alert");
      return;
    }
    if (!url.trim() || !url.startsWith('http')) {
      if (triggerNotification) triggerNotification("Invalid Link", "Please enter a valid website URL starting with http:// or https://", "alert");
      return;
    }

    setSubmitting(true);
    
    try {
      const gatewayService = new PaymentGatewayService();
      const fee = calculateFee(duration) * 1.15; // total with 15% VAT
      // Same id is used for both the Payfast/Ozow order AND the sponsor
      // listing created below -- the ITN webhook's m_payment_id has to
      // match the listing's own id for the payment-confirmed update to
      // ever land on the right row. These used to be two separately
      // generated ids (`SP-${Date.now()}` for the order vs
      // `sp-user-${Date.now()}` for the listing, from two different
      // Date.now() calls), so the webhook could never find a matching
      // listing to confirm.
      const orderId = `sp-user-${Date.now()}`;

      const response = await gatewayService.initializePayment({
        id: orderId,
        amount: fee,
        itemName: `Sponsor Strip Display - ${duration} Days`,
        itemDescription: `Business advertisement listing fee for ${name}`,
        customerName: name,
        customerEmail: 'sponsor@smme411.biz',
        paymentMethod: selectedGateway
      });

      setPaymentDetails({
        paymentUrl: response.paymentUrl,
        transactionId: response.transactionId,
        signature: response.signature
      });

      if (response.success && response.paymentUrl) {
        const days = parseInt(duration, 10);
        const feeBase = calculateFee(duration);
        const expiry = new Date();
        expiry.setDate(expiry.getDate() + days);
        const initials = name.split(' ').map(w => w[0]).join('').slice(0, 3).toUpperCase();

        const newSponsor: SponsorLink = {
          id: orderId,
          name,
          url,
          logoText: initials || 'SMME',
          logoBg,
          expiryDate: expiry.toISOString().split('T')[0],
          durationDays: days,
          feePaid: feeBase
        };

        // Must persist the (unpaid) listing row BEFORE sending anyone to pay --
        // the ITN webhook can only confirm a row that already exists, matched
        // on this same orderId. Fail closed on a persistence error instead of
        // opening the payment tab anyway: that would let someone pay for a
        // listing that can never be confirmed or go live.
        let persisted = false;
        try {
          const saveRes = await fetch('/api/sponsor/sponsors', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newSponsor)
          });
          const saveData = await saveRes.json();
          persisted = saveRes.ok && !!saveData?.success;
        } catch (err) {
          console.warn('Failed to save sponsor to database:', err);
        }

        setSubmitting(false);

        if (!persisted) {
          if (triggerNotification) {
            triggerNotification(
              "Could Not Create Listing",
              "We couldn't save your sponsor listing, so we're not sending you to pay for it. Please try again.",
              "alert"
            );
          }
          return;
        }

        setPaid(true);
        setSponsors(prev => [...prev, newSponsor]);

        if (triggerNotification) {
          triggerNotification(
            "Redirecting to Secure Gateway... 💳",
            `Processing listing via ${selectedGateway === 'payfast' ? 'Payfast Card' : 'Ozow InstantEFT'} payment page.`,
            "success"
          );
        }

        // Open secure external payment portal tab (or redirect)
        setTimeout(() => {
          window.open(response.paymentUrl, '_blank');
        }, 1200);
      }
    } catch (err) {
      console.error(err);
      setSubmitting(false);
      if (triggerNotification) triggerNotification("Payment Error", "Failed to contact payment clearing interface.", "alert");
    }
  };

  return (
    <div className="w-full bg-slate-950/80 border-t border-b border-slate-900 py-3.5 relative overflow-hidden" id="sliding-sponsor-strip-container">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 relative z-10">
        
        {/* Label & Call to action */}
        <div className="flex items-center gap-2.5 shrink-0 self-start md:self-center">
          <div className="bg-amber-500/10 border border-amber-500/20 p-2 rounded-xl text-amber-400">
            <Megaphone size={14} className="animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h4 className="text-[10px] font-mono font-black uppercase tracking-wider text-slate-400">Featured Business Partners</h4>
              {usingOpenSlots ? (
                <span className="bg-slate-800 text-slate-400 text-[8px] font-mono px-1.5 py-0.5 rounded border border-slate-700">Open Slots</span>
              ) : (
                <span className="bg-emerald-500/15 text-emerald-400 text-[8px] font-mono px-1.5 py-0.5 rounded border border-emerald-500/25">Live</span>
              )}
            </div>
            <p className="text-[10px] text-slate-500">
              {usingOpenSlots ? 'No paid partners yet -- these slots are open.' : 'External trade networks & validated retail suppliers.'}
            </p>
          </div>
        </div>

        {/* Sliding strip container */}
        <div className="flex-1 w-full overflow-hidden relative mx-0 md:mx-6">
          <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-slate-950 to-transparent z-10 pointer-events-none"></div>
          <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-slate-950 to-transparent z-10 pointer-events-none"></div>
          
          <div className="flex items-center gap-6 animate-marquee py-1.5 select-none whitespace-nowrap overflow-x-auto no-scrollbar scroll-smooth">
            {sponsors.map((sp) => {
              return (
                <div
                  key={sp.id}
                  onClick={() => handleSponsorClick(sp)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700/60 rounded-xl transition-all shadow-sm shrink-0 hover:scale-102 group cursor-pointer"
                  title={sp.url === '#' ? `${sp.name} -- open slot, click to apply` : `Visit ${sp.name} (Valid till ${sp.expiryDate})`}
                >
                  <div className={`w-6 h-6 rounded-lg ${sp.logoBg} flex items-center justify-center text-white text-[9px] font-black font-mono shadow-inner`}>
                    {sp.logoText}
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-[10px] font-bold text-slate-300 group-hover:text-slate-100 flex items-center gap-0.5 transition-colors">
    {sp.name}
                      <ExternalLink size={8} className="text-slate-500 group-hover:text-sky-400 transition-colors" />
                    </span>
                    <span className="text-[8px] text-slate-500 font-mono">{sp.url === '#' ? 'Open Slot -- Apply' : 'Supplier Hub'}</span>
                  </div>
                </div>
              );
            })}
            {sponsors.map((sp) => {
              return (
                <div
                  key={`${sp.id}-dup`}
                  onClick={() => handleSponsorClick(sp)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700/60 rounded-xl transition-all shadow-sm shrink-0 hover:scale-102 group cursor-pointer"
                  title={sp.url === '#' ? `${sp.name} -- open slot, click to apply` : `Visit ${sp.name} (Valid till ${sp.expiryDate})`}
                >
                  <div className={`w-6 h-6 rounded-lg ${sp.logoBg} flex items-center justify-center text-white text-[9px] font-black font-mono shadow-inner`}>
                    {sp.logoText}
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-[10px] font-bold text-slate-300 group-hover:text-slate-100 flex items-center gap-0.5 transition-colors">
    {sp.name}
                      <ExternalLink size={8} className="text-slate-500 group-hover:text-sky-400 transition-colors" />
                    </span>
                    <span className="text-[8px] text-slate-500 font-mono">{sp.url === '#' ? 'Open Slot -- Apply' : 'Supplier Hub'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Triggers */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsAnalyticsOpen(true)}
            className="flex items-center gap-1.5 py-2 px-3 bg-slate-900 hover:bg-slate-800 border border-indigo-500/30 hover:border-indigo-500/50 text-indigo-300 rounded-xl text-[10px] font-black uppercase tracking-wider font-mono transition-all cursor-pointer shadow-sm"
            id="partner-ad-analytics-trigger"
            title="View automated traffic, impressions, and direct web link visit reports for your business"
          >
            <BarChart3 size={12} className="text-indigo-400" />
            <span>Ad Reports & Traffic</span>
          </button>

          <button
            onClick={() => { setIsDemoUpgrade(false); setPaid(false); setIsModalOpen(true); }}
            className="flex items-center gap-1.5 py-2 px-3.5 bg-gradient-to-r from-amber-600/90 to-amber-700/90 hover:from-amber-500 hover:to-amber-600 active:scale-95 text-white rounded-xl text-[10px] font-black uppercase tracking-wider font-mono transition-all shadow-md shadow-amber-900/10 cursor-pointer"
            id="apply-sponsor-banner-trigger"
          >
            <Sparkles size={11} className="text-yellow-200" />
            Feature Your Logo & Link (R 299)
            <ArrowRight size={10} className="text-amber-200" />
          </button>
        </div>

      </div>

      {/* MODAL APPLICATION FORM */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto" id="sponsor-ad-application-modal">
          <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl my-auto text-left animate-slide-up max-h-[90vh] flex flex-col overflow-hidden">
            
            {/* Top Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-3 shrink-0">
              <div className="flex items-center gap-2">
                {paid ? (
                  <button
                    type="button"
                    onClick={() => { setPaid(false); setSubmitting(false); }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-slate-100 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer"
                    title="Go Back to Form"
                  >
                    <ArrowLeft size={13} />
                    <span>Go Back</span>
                  </button>
                ) : !isDemoUpgrade ? (
                  <button
                    type="button"
                    onClick={() => setIsDemoUpgrade(true)}
                    className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-slate-100 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer"
                    title="Go Back to Program Overview"
                  >
                    <ArrowLeft size={13} />
                    <span>Go Back</span>
                  </button>
                ) : null}
                
                <div className="flex items-center gap-1.5 text-amber-400">
                  <Megaphone size={16} />
                  <span className="text-xs font-black uppercase tracking-wider font-mono">
                    {paid ? 'Payment Processing' : 'External Sponsor Program'}
                  </span>
                </div>
              </div>

              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-100 bg-slate-800/50 hover:bg-slate-800 rounded-xl transition-all cursor-pointer shrink-0"
                title="Close Dialog"
              >
                <X size={16} />
              </button>
            </div>

            {/* Scrollable Body Content */}
            <div className="overflow-y-auto pr-1 space-y-4 flex-1">
              {!paid ? (
                isDemoUpgrade ? (
                  <div className="space-y-4 text-center py-2">
                    <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full flex items-center justify-center mx-auto">
                      <Sparkles size={24} />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-base font-black uppercase tracking-wider font-mono text-slate-100 text-center">Upgrade to list your business here</h3>
                      <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto text-center">
                        Replace this demo placeholder with your own company logo, custom redirect link, and business details. Reach over 2,500 active township SMMEs and retail suppliers.
                      </p>
                    </div>
                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-left space-y-1 text-xs">
                      <div className="flex justify-between text-slate-400">
                        <span>Display Duration:</span>
                        <span className="text-slate-100 font-bold">30 Days</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Monthly Rate:</span>
                        <span className="text-amber-400 font-bold font-mono">R 299.00 / mo</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsDemoUpgrade(false)}
                        className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider font-mono transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                      >
                        <CreditCard size={14} />
                        Proceed to Sponsor Checkout
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsModalOpen(false)}
                        className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs uppercase tracking-wider font-mono transition-all cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleApplySponsor} className="space-y-4">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-400 leading-relaxed font-sans">
                        Instantly showcase your wholesale business, retail network, or logistics tools directly to over 2,500 active township SMMEs and micro-businesses.
                      </p>
                    </div>

                    <div className="border-t border-slate-800/60 my-2"></div>

                    <div className="space-y-3.5">
                      {/* Business Name */}
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400 flex items-center gap-1">
                          <Building2 size={12} className="text-indigo-400" /> Business Name
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g., Khayelitsha Fresh Fruits"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl focus:border-indigo-500 outline-none font-sans text-slate-100 placeholder-slate-600 transition-colors"
                        />
                      </div>

                      {/* Web Link URL */}
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400 flex items-center gap-1">
                          <LinkIcon size={12} className="text-indigo-400" /> Website / Social URL Link
                        </label>
                        <input
                          type="url"
                          required
                          placeholder="https://yourwebsite.co.za"
                          value={url}
                          onChange={(e) => setUrl(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-xs bg-slate-950 border border-slate-800 rounded-xl focus:border-indigo-500 outline-none font-sans text-slate-100 placeholder-slate-600 transition-colors"
                        />
                      </div>

                      {/* Duration Slider / Selection */}
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400 block">
                          Select Display Duration
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { val: '30', label: '30 Days', fee: 'R 299', desc: 'Standard' },
                            { val: '90', label: '90 Days', fee: 'R 799', desc: 'Save 10%' },
                            { val: '180', label: '180 Days', fee: 'R 1499', desc: 'Save 15%' }
                          ].map((opt) => (
                            <button
                              type="button"
                              key={opt.val}
                              onClick={() => setDuration(opt.val)}
                              className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                                duration === opt.val
                                  ? 'bg-amber-600/15 border-amber-500 text-amber-400'
                                  : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-300'
                              }`}
                            >
                              <span className="block text-xs font-black uppercase font-mono">{opt.label}</span>
                              <span className="block text-xs font-bold text-slate-100 mt-0.5">{opt.fee}</span>
                              <span className="block text-[9px] text-slate-500 font-sans mt-0.5">{opt.desc}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Aesthetic Badge Color Selection */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400 block">
                          Choose Badge Accent Color
                        </label>
                        <div className="flex gap-2">
                          {[
                            { bg: 'bg-emerald-600', name: 'Green' },
                            { bg: 'bg-indigo-600', name: 'Indigo' },
                            { bg: 'bg-amber-600', name: 'Amber' },
                            { bg: 'bg-blue-600', name: 'Blue' },
                            { bg: 'bg-rose-600', name: 'Rose' },
                            { bg: 'bg-teal-600', name: 'Teal' }
                          ].map((col) => (
                            <button
                              type="button"
                              key={col.bg}
                              onClick={() => setLogoBg(col.bg)}
                              className={`w-7 h-7 rounded-lg ${col.bg} flex items-center justify-center transition-all cursor-pointer ${
                                logoBg === col.bg ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110' : 'opacity-80 hover:opacity-100'
                              }`}
                              title={col.name}
                            />
                          ))}
                        </div>
                      </div>

                      {/* South African Payment Gateway Selector */}
                      <div className="space-y-1.5 pt-1">
                        <label className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-400 block">
                          Select South African Clearing Gateway
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedGateway('payfast')}
                            className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 transition-all cursor-pointer ${
                              selectedGateway === 'payfast'
                                ? 'bg-rose-500/10 border-rose-500/60 text-rose-400'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-300'
                            }`}
                          >
                            <span className="text-xs font-bold font-mono">🔴 Payfast Card</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedGateway('ozow')}
                            className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 transition-all cursor-pointer ${
                              selectedGateway === 'ozow'
                                ? 'bg-emerald-500/10 border-emerald-500/60 text-emerald-400'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-300'
                            }`}
                          >
                            <span className="text-xs font-bold font-mono">🟢 Ozow InstantEFT</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-800/60 my-2"></div>

                    {/* Instant Verification Checkout Actions */}
                    <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                        <span>Listing Fee ({duration} Days):</span>
                        <strong className="text-slate-100">R {calculateFee(duration)}.00</strong>
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                        <span>Platform Service VAT (15%):</span>
                        <strong className="text-slate-100">R {(calculateFee(duration) * 0.15).toFixed(2)}</strong>
                      </div>
                      <div className="border-t border-slate-800 my-1"></div>
                      <div className="flex items-center justify-between text-xs font-mono text-amber-400">
                        <span>TOTAL CHARGE DUE:</span>
                        <strong className="text-base font-black">R {(calculateFee(duration) * 1.15).toFixed(2)}</strong>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsDemoUpgrade(true)}
                        className="sm:w-1/3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs uppercase tracking-wider font-mono transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft size={13} />
                        Go Back
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="sm:w-2/3 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-wider font-mono transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                      >
                        {submitting ? (
                          <>
                            <Clock size={14} className="animate-spin text-white" />
                            Redirecting Gateway...
                          </>
                        ) : (
                          <>
                            <CreditCard size={14} />
                            Authorize Payment
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )
              ) : (
                <div className="text-center py-4 space-y-4">
                  <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center mx-auto animate-pulse shadow-lg shadow-emerald-950/40">
                    <CheckCircle2 size={28} />
                  </div>
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-400 font-bold">
                      <span>Gateway Active:</span>
                      <span className="text-slate-100 uppercase">{selectedGateway === 'payfast' ? '🔴 Payfast Card' : '🟢 Ozow InstantEFT'}</span>
                    </div>
                    <h3 className="text-base font-black uppercase tracking-wider font-mono text-slate-100">Redirecting to Secure Checkout</h3>
                    <p className="text-xs text-slate-300 leading-relaxed max-w-sm mx-auto">
                      Your secure {selectedGateway === 'payfast' ? 'Payfast Card' : 'Ozow InstantEFT'} payment portal is opening in a new tab. Your sponsor ad will remain active once completed.
                    </p>
                  </div>

                  {/* Transaction Details Card */}
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 max-w-sm mx-auto text-left space-y-2 font-mono text-xs shadow-inner">
                    <div className="flex justify-between items-center text-slate-400 border-b border-slate-800 pb-1.5">
                      <span>BUSINESS NAME:</span>
                      <strong className="text-slate-100 truncate max-w-[170px]">{name || 'Partner Sponsor'}</strong>
                    </div>
                    <div className="flex justify-between items-center text-slate-400 border-b border-slate-800 pb-1.5">
                      <span>TRANSACTION REF:</span>
                      <strong className="text-indigo-400 font-bold">{paymentDetails?.transactionId || `TXN-${Date.now()}`}</strong>
                    </div>
                    <div className="flex justify-between items-center text-slate-400 border-b border-slate-800 pb-1.5">
                      <span>GATEWAY SIGNATURE:</span>
                      <strong className="text-amber-400 font-bold truncate max-w-[140px]">{paymentDetails?.signature || 'N/A'}</strong>
                    </div>
                    <div className="flex justify-between items-center text-slate-400 pt-0.5">
                      <span>EXPIRY DATE:</span>
                      <strong className="text-emerald-400 font-bold">
                        {new Date(Date.now() + parseInt(duration, 10) * 86400000).toISOString().split('T')[0]} ({duration} Days)
                      </strong>
                    </div>
                  </div>

                  {/* Payment Navigation Buttons */}
                  <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPaid(false);
                        setSubmitting(false);
                      }}
                      className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-slate-700 shadow-sm"
                    >
                      <ArrowLeft size={14} />
                      Go Back & Edit Details
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="py-2.5 px-5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer shadow-md"
                    >
                      Close & View Strip
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* AUTOMATED PARTNER AD PERFORMANCE & VISIT ANALYTICS MODAL */}
      <ModalShell
        isOpen={isAnalyticsOpen}
        onClose={() => setIsAnalyticsOpen(false)}
        maxWidth="2xl"
        closeOnBackdropClick={false}
        panelClassName="relative p-6 shadow-2xl space-y-5 text-left"
        id="partner-ad-analytics-modal"
      >
            <button
              onClick={() => setIsAnalyticsOpen(false)}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-100 bg-slate-800/60 hover:bg-slate-800 rounded-2xl transition-all z-10 cursor-pointer"
              title="Close Dialog"
            >
              <X size={18} />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3 border-b border-slate-800/80 pb-4">
              <div className="bg-indigo-500/10 border border-indigo-500/25 p-2.5 rounded-2xl text-indigo-400">
                <BarChart3 size={22} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black uppercase tracking-wider font-mono text-slate-100">Automated Partner Ad Reports</h3>
                  <span className="bg-amber-500/15 text-amber-400 text-[9px] font-mono px-2 py-0.5 rounded-md border border-amber-500/25">This Device Only</span>
                </div>
                <p className="text-xs text-slate-400 font-sans">Automated traffic, impressions, and direct web link visit ledger for business advertisements.</p>
                <p className="text-[10px] text-amber-300/80 font-mono mt-1">
                  Counts are recorded in this browser only -- not an aggregated, site-wide visitor count across all devices.
                </p>
              </div>
            </div>

            {/* Select Partner Advertisement */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
              <label className="text-xs font-mono font-bold text-slate-300 uppercase shrink-0">Select Partner Listing:</label>
              <select
                value={selectedAdForReport}
                onChange={(e) => setSelectedAdForReport(e.target.value)}
                className="w-full sm:w-auto bg-slate-900 border border-slate-800 focus:border-indigo-500 text-slate-100 rounded-xl px-3 py-1.5 text-xs font-mono outline-none cursor-pointer"
              >
                {sponsors.map(sp => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name} ({sp.url.replace('https://', '')})
                  </option>
                ))}
              </select>
            </div>

            {/* Key Metrics Cards */}
            {analyticsRecord ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  
                  {/* Views / Impressions */}
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Ad Views (Impressions)</span>
                      <Eye size={14} className="text-sky-400" />
                    </div>
                    <div className="text-2xl font-black font-mono text-slate-100">
                      {analyticsRecord.views.toLocaleString()}
                    </div>
                    <div className="text-[9px] text-slate-500 font-mono">
                      Last viewed: {new Date(analyticsRecord.lastViewedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>

                  {/* Clicks / Web Visits */}
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Direct Web Visits</span>
                      <MousePointerClick size={14} className="text-emerald-400" />
                    </div>
                    <div className="text-2xl font-black font-mono text-emerald-400">
                      {analyticsRecord.clicks.toLocaleString()}
                    </div>
                    <div className="text-[9px] text-slate-500 font-mono">
                      Last visit: {new Date(analyticsRecord.lastClickedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>

                  {/* CTR % */}
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Click-Through Rate</span>
                      <TrendingUp size={14} className="text-indigo-400" />
                    </div>
                    <div className="text-2xl font-black font-mono text-indigo-400">
                      {analyticsRecord.ctr.toFixed(1)}%
                    </div>
                    <div className={`text-[9px] font-mono ${
                      analyticsRecord.views === 0 ? 'text-slate-500'
                      : analyticsRecord.ctr >= 5 ? 'text-emerald-400'
                      : analyticsRecord.ctr >= 2 ? 'text-amber-400'
                      : 'text-slate-500'
                    }`}>
                      {analyticsRecord.views === 0
                        ? 'No Views Yet'
                        : analyticsRecord.ctr >= 5 ? 'High Conversion Tier'
                        : analyticsRecord.ctr >= 2 ? 'Moderate Conversion Tier'
                        : 'Low Conversion Tier'}
                    </div>
                  </div>

                </div>

                {/* Automated Actions Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-indigo-950/20 p-4 rounded-2xl border border-indigo-500/20">
                  <div>
                    <h4 className="text-xs font-bold text-indigo-200">Automated Performance Reports</h4>
                    <p className="text-[10px] text-slate-400">Download or dispatch weekly traffic audits directly to the business.</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDownloadPDFReport(analyticsRecord.adId)}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-md cursor-pointer"
                    >
                      <Download size={13} />
                      <span>Download PDF Report</span>
                    </button>

                    <button
                      onClick={() => handleSendAutomatedReportNotification(analyticsRecord.adId)}
                      disabled={reportEmailNoticeShown}
                      title="Weekly report emailing isn't wired up yet -- use Download PDF Report above instead."
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-mono font-bold transition-all border border-slate-700 cursor-pointer disabled:opacity-50"
                    >
                      <Send size={13} className="text-indigo-400" />
                      <span>{reportEmailNoticeShown ? 'Notice Shown' : 'Email Report (Not Connected)'}</span>
                    </button>
                  </div>
                </div>

                {/* Recent Visits Table */}
                <div className="space-y-2">
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
                    Recent Direct Traffic & Visitor Log ({analyticsRecord.recentVisits.length})
                  </h4>
                  <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden">
                    <div className="overflow-x-auto max-h-48 scrollbar-thin">
                      <table className="w-full text-left text-[10px] font-mono">
                        <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 uppercase">
                          <tr>
                            <th className="px-3.5 py-2">Timestamp</th>
                            <th className="px-3.5 py-2">Referrer</th>
                            <th className="px-3.5 py-2">Device</th>
                            <th className="px-3.5 py-2">Location</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 text-slate-300">
                          {analyticsRecord.recentVisits.length > 0 ? (
                            analyticsRecord.recentVisits.map((v) => (
                              <tr key={v.id} className="hover:bg-slate-900/50 transition-colors">
                                <td className="px-3.5 py-2 text-slate-400 whitespace-nowrap">
                                  {new Date(v.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                </td>
                                <td className="px-3.5 py-2 font-bold text-indigo-300">{v.referrer}</td>
                                <td className="px-3.5 py-2">{v.device}</td>
                                <td className="px-3.5 py-2 text-emerald-400">{v.location}</td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={4} className="px-3.5 py-4 text-center text-slate-500">
                                No visits logged yet. Click the partner link above to record live traffic!
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <div className="py-8 text-center text-slate-500 text-xs font-mono">
                No analytics record found for this advertisement.
              </div>
            )}

            {/* Modal Footer */}
            <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between text-[10px] font-mono text-slate-500">
              <span>SMME411 Partner Ad Analytics Engine</span>
              <button
                onClick={() => setIsAnalyticsOpen(false)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl transition-all cursor-pointer font-bold"
              >
                Close Reports
              </button>
            </div>

      </ModalShell>

    </div>
  );
}

export default SlidingSponsorStrip;
