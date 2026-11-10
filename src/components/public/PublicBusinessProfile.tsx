// src/components/public/PublicBusinessProfile.tsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Mail, Phone, MapPin, CheckCircle, Clock, 
  Send, Sparkles, Building2, ExternalLink, ArrowLeft, 
  Award, Star, Crown, Gem, Shield, Share2, Clipboard, Bookmark, QrCode, Download
} from 'lucide-react';
import { isFundingReady, getTrustTier, TRUST_SCORE_BASELINE, FUNDING_READY_SCORE } from '../../lib/score/trustScale';
import { VerifiedBusinessDNA } from '../../lib/verification/VerifiedDNA';
import { TrustBadgeSet } from '../trust/TrustBadge';
import { BusinessProfileSEO } from '../seo/BusinessProfileSEO';
import { PolishedPublicProfile } from './PolishedPublicProfile';
import BusinessContactCard from '../dashboard/BusinessContactCard';
import { BusinessQRCardModal } from './BusinessQRCardModal';
import { WebShareButton } from '../common/WebShareButton';
import { AnimatedTrustScore } from '../trust/AnimatedTrustScore';
import { getBusinessProfileUrl } from '../../lib/qr/qrUtility';
import { api } from '../../lib/api/APIClient';
import { supabase } from '../../lib/db/supabase';
import { Header } from '../layout/Header';
import { Footer } from '../layout/Footer';
import BackButton from '../ui/BackButton';
import { Card } from '../ui/Card';

interface PublicBusinessProfileProps {
  businessId?: string;
  onClose?: () => void;
  triggerNotification?: (msg: string, type: 'success' | 'alert' | 'info') => void;
}

export default function PublicBusinessProfile({ 
  businessId: propBusinessId, 
  onClose,
  triggerNotification
}: PublicBusinessProfileProps) {
  const params = useParams();
  const navigate = useNavigate();
  
  // Use either the parameter from routing or the prop passed down
  const finalBusinessId = propBusinessId || params.id || 'b-gugulethu-trader';

  // This component is rendered two ways: as a standalone top-level page
  // at /business/:id or /passport/:id (e.g. a QR scan landing here, no
  // onClose prop) -- which should get the same Header/Footer site chrome
  // every other top-level page has -- or embedded inside an existing
  // modal/dashboard (BusinessDirectory.tsx passes onClose), where it
  // must not add a second nav bar inside someone else's dialog.
  const isStandalonePage = !onClose;

  const [loading, setLoading] = useState(true);
  const [verifiedDNA, setVerifiedDNA] = useState<VerifiedBusinessDNA | null>(null);
  const [business, setBusiness] = useState<any>(null);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [introRequested, setIntroRequested] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [profileMode, setProfileMode] = useState<'standard' | 'executive'>('standard');
  const [showQRCardModal, setShowQRCardModal] = useState(false);

  useEffect(() => {
    async function fetchProfileData() {
      try {
        setLoading(true);
        // Real, rate-limited backend read (GET /api/public/business/:id --
        // backend/routes/public.js) instead of the previous unthrottled
        // client-side VerifiedDNA.ts + direct Supabase calls. Wraps the
        // flat verifiedDNA the backend returns in a `.verified` key so the
        // rest of this component (written against VerifiedBusinessDNA's
        // shape) needs no other changes.
        const res = await api.get<{ success: boolean; business: any; verifiedDNA: any; certificates: any[] }>(
          `/public/business/${finalBusinessId}`
        );
        setBusiness(res.business);
        setVerifiedDNA({ verified: res.verifiedDNA } as VerifiedBusinessDNA);
        setCertificates(res.certificates || []);
      } catch (err) {
        console.error("Error setting up public business profile data:", err);
        setBusiness(null);
        setVerifiedDNA(null);
        setCertificates([]);
      } finally {
        setLoading(false);
      }
    }
    fetchProfileData();
  }, [finalBusinessId]);

  const handleRequestIntroduction = async () => {
    setIntroRequested(true);
    // No real integration notifies SEFA/Nedbank or any other funder --
    // record the request so an ops team can actually follow up, rather than
    // claiming partners were "alerted" when nothing was sent anywhere.
    try {
      await supabase.from('notifications').insert({
        id: `intro-request-${Date.now()}`,
        businessId: finalBusinessId,
        title: 'Capital Introduction Requested',
        description: `Business ${finalBusinessId} requested a capital introduction from their public profile. No funder has been contacted yet -- this requires manual follow-up.`,
        type: 'info',
        timestamp: new Date().toISOString(),
        read: false
      });
    } catch (e) {
      console.error('Failed to record introduction request:', e);
    }
    const message = "Introduction request recorded. Our team will review your profile and reach out to matching funding partners -- no partner has been contacted automatically yet.";
    if (triggerNotification) {
      triggerNotification(message, "success");
    } else {
      alert(message);
    }
  };

  const handleShareProfile = () => {
    const shareUrl = window.location.href;
    navigator.clipboard.writeText(shareUrl);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2500);
  };

  if (loading) {
    return (
      <>
        {isStandalonePage && <Header />}
        <div className="flex flex-col items-center justify-center min-h-[500px] text-slate-400 font-mono space-y-4">
          <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
          <p className="text-xs uppercase tracking-widest text-indigo-400">Compiling Verified Business Profile...</p>
        </div>
        {isStandalonePage && <Footer />}
      </>
    );
  }

  if (!business || !verifiedDNA) {
    return (
      <>
        {isStandalonePage && <Header />}
        <div className="min-h-[500px] flex flex-col items-center justify-center p-8 text-center text-slate-500 font-mono text-xs space-y-4">
          <p>Verified Business Profile Not Found</p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold uppercase rounded-lg border border-slate-800"
          >
            Return to Portal
          </button>
        </div>
        {isStandalonePage && <Footer />}
      </>
    );
  }

  const score = verifiedDNA.verified.trustScore || TRUST_SCORE_BASELINE;
  // Was a separate hardcoded 650 cutoff -- the canonical funding-ready
  // threshold (src/lib/score/trustScale.ts) is 700, so a business scoring
  // 650-699 used to be told here it "satisfies cooperative funding
  // requirements" while every other real surface in the app would say it
  // isn't funding-ready yet.
  const isEligibleForFunding = isFundingReady(score);

  // Real per-source verification status (src/lib/verification/VerifiedDNA.ts)
  // -- everything below that displays a compliance badge must read from
  // this, never from an arbitrary trust-score threshold or an unconditional
  // "verified" claim.
  const sourceStatus = (type: 'cipc' | 'bank' | 'sars' | 'gps' | 'photo' | 'utility') =>
    verifiedDNA.verified.verificationSources.find(s => s.type === type)?.status === 'verified';
  const verifiedSources = {
    cipc: sourceStatus('cipc'),
    sars: sourceStatus('sars'),
    bank: sourceStatus('bank'),
    siteVisit: sourceStatus('gps')
  };

  // Real certificates issued to this business (certificates table, status
  // 'active') -- this used to invent one or two certificate codes from the
  // trust score alone, with made-up issue/expiry dates, regardless of
  // whether the business had ever actually been issued a certificate.

  return (
    <>
      <BusinessProfileSEO business={business} />
      {isStandalonePage && <Header />}
      <div className="bg-slate-950 min-h-screen text-slate-200 font-sans flex flex-col" id="public-profile-root">

        {/* Navigation / Header utilities */}
        <div className="max-w-6xl w-full mx-auto px-4 py-4 flex justify-between items-center border-b border-slate-900">
          {isStandalonePage ? (
            <BackButton showHome id="public-profile-back-btn" />
          ) : (
            <button
              onClick={() => onClose!()}
              className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-slate-400 hover:text-slate-100 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Go Back</span>
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowQRCardModal(true)}
              className="px-3 py-1.5 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 hover:text-white text-xs font-mono font-bold uppercase rounded-xl border border-emerald-500/40 flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-emerald-950/20 active:scale-95"
            >
              <QrCode className="w-3.5 h-3.5 text-emerald-400" />
              <span>Business QR Card</span>
            </button>
            <button
              onClick={() => setProfileMode(prev => prev === 'standard' ? 'executive' : 'standard')}
              className="px-3 py-1.5 bg-indigo-950/60 hover:bg-indigo-900/60 text-indigo-300 text-xs font-mono font-bold uppercase rounded-xl border border-indigo-500/30 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Award className="w-3.5 h-3.5 text-indigo-400" />
              <span>{profileMode === 'standard' ? 'Executive Profile' : 'Standard Profile'}</span>
            </button>
            <WebShareButton
              title={`${business.name} - Verified SMME Profile`}
              text={`Check out this verified South African business profile on SMME411:`}
              url={getBusinessProfileUrl(finalBusinessId)}
              variant="secondary"
              onOpenQR={() => setShowQRCardModal(true)}
              triggerNotification={triggerNotification ? (title, desc, type) => triggerNotification(`${title}: ${desc}`, type) : undefined}
            />
          </div>
        </div>

        {/* Profile Content container */}
        <div className="max-w-6xl w-full mx-auto px-4 py-8 flex-1 space-y-6">
          {profileMode === 'executive' ? (
            <PolishedPublicProfile
              business={{
                id: business.id || finalBusinessId,
                // Was: specific plausible-looking demo values ('Gugulethu
                // Spaza Traders (Pty) Ltd', 'Thokozani Nkwanyana', a real-
                // looking phone number) shown as this business's real
                // identity/contact info whenever a field was genuinely
                // missing -- a visitor had no way to tell a fabricated
                // fallback from real data. Honest 'Not provided' instead,
                // matching the public-site Next.js profile's own '-' for a
                // missing trust score.
                name: business.name || 'Not provided',
                owner: business.ownerName || 'Not provided',
                sector: business.sector || 'Not provided',
                location: business.location || 'Not provided',
                email: business.contactEmail || business.email || 'Not provided',
                phone: business.phone || 'Not provided',
                trustScore: score,
                verified: verifiedSources.cipc || verifiedSources.sars || verifiedSources.bank,
                lastVerified: verifiedDNA.verified.lastVerified.slice(0, 10),
                verifiedSources,
                // No real reviews system exists yet -- previously two named
                // reviews were fabricated and shown for every business,
                // indistinguishable from genuine partner feedback.
                reviews: []
              }}
            />
          ) : (
            <>
          {/* Main Visual Profile Card Header */}
          <Card radius="3xl" padding="none" className="relative shadow-2xl">
            {/* Ambient Background Glow */}
            <div className="absolute right-0 top-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

            {/* Header Content Info */}
            <div className="p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 bg-gradient-to-br from-indigo-600 to-slate-900 border border-indigo-500/20 rounded-2xl flex items-center justify-center text-3xl shrink-0 shadow-lg">
                    🏢
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] uppercase font-mono tracking-wider text-indigo-400 bg-indigo-950/30 border border-indigo-900/50 px-2 py-0.5 rounded">
                        SA Registered Enterprise
                      </span>
                      {business.isPublished && (
                        <span className="text-[10px] uppercase font-mono tracking-wider text-emerald-400 bg-emerald-950/30 border border-emerald-900/50 px-2 py-0.5 rounded">
                          Published Listing
                        </span>
                      )}
                    </div>
                    <h1 className="text-xl md:text-2xl font-black text-slate-100 uppercase tracking-tight mt-1">{business.name}</h1>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400 font-mono">
                  <span className="flex items-center gap-1"><MapPin className="w-4 h-4 text-slate-500" /> {business.location || "Not provided"}</span>
                  {business.established && <span>• Est: {business.established}</span>}
                  {typeof business.employees === 'number' && <span>• Employees: {business.employees}</span>}
                  {business.cipcNumber && <span>• CIPC: {business.cipcNumber}</span>}
                </div>
              </div>

              {/* Verified badges displayed visually */}
              <div className="shrink-0">
                <TrustBadgeSet
                  trustScore={score}
                  level={getTrustTier(score).id.toUpperCase()}
                  verified={verifiedSources.cipc || verifiedSources.sars || verifiedSources.bank}
                  featured={score >= 750}
                  fundingReady={isEligibleForFunding}
                  size="lg"
                />
              </div>
            </div>
          </Card>

          {/* Grid Layout containing Main Details + Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left/Middle: Core details & breakdown */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* About description */}
              <Card radius="3xl" padding="md" className="md:p-8 space-y-4">
                <h3 className="font-bold text-xs text-slate-100 uppercase tracking-wider font-mono">Corporate Mission & Profile</h3>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  {/* Was a fallback claiming "Fully verified... confirming
                      active commercial operations, POPIA conformity, and
                      SARS digital compliance pin status" for ANY business
                      with no real description -- a false verification claim
                      regardless of this business's actual verifiedSources. */}
                  {business.description || 'No business description provided yet.'}
                </p>
                
                {business.industry && (
                  <div className="pt-2">
                    <span className="inline-block px-2.5 py-1 bg-slate-950 text-indigo-400 font-mono text-[10px] rounded-lg border border-slate-800">
                      Industry: {business.industry}
                    </span>
                  </div>
                )}
              </Card>

              {/* Dynamic Score breakdown */}
              <Card radius="3xl" padding="md" className="md:p-8 space-y-6">
                <div>
                  <h3 className="font-bold text-xs text-slate-100 uppercase tracking-wider font-mono">Verified DNA Trust Metrics</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-sans">Automated weights retrieved directly from connected governmental and commercial API gateways.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Progress Items */}
                  <div className="p-4 bg-slate-950/40 border border-slate-800 rounded-xl space-y-3">
                    <div className="flex justify-between items-center text-[10px] font-mono font-bold text-slate-300">
                      <span>CIPC & REGISTRATION</span>
                      <span className="text-indigo-400">{verifiedSources.cipc ? '100% Verified' : 'Not Yet Verified'}</span>
                    </div>
                    <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                      <div className={`bg-indigo-500 h-full ${verifiedSources.cipc ? 'w-[100%]' : 'w-[0%]'}`} />
                    </div>
                    <p className="text-[9px] text-slate-500 leading-normal">{verifiedSources.cipc ? 'Registration matches active CIPC records as a valid Private Company.' : 'No CIPC registration number on file yet.'}</p>
                  </div>

                  <div className="p-4 bg-slate-950/40 border border-slate-800 rounded-xl space-y-3">
                    <div className="flex justify-between items-center text-[10px] font-mono font-bold text-slate-300">
                      <span>SARS TAX STANDING</span>
                      <span className="text-indigo-400">{verifiedSources.sars ? '100% Compliant' : 'Not Yet Checked'}</span>
                    </div>
                    <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                      <div className={`bg-indigo-500 h-full ${verifiedSources.sars ? 'w-[100%]' : 'w-[0%]'}`} />
                    </div>
                    <p className="text-[9px] text-slate-500 leading-normal">{verifiedSources.sars ? 'Checked via eFiling digital query. Clean status compliance confirmation.' : 'No SARS tax number on file yet.'}</p>
                  </div>

                  <div className="p-4 bg-slate-950/40 border border-slate-800 rounded-xl space-y-3">
                    <div className="flex justify-between items-center text-[10px] font-mono font-bold text-slate-300">
                      <span>BANK ACCOUNT LINKED</span>
                      <span className="text-indigo-400">{verifiedSources.bank ? 'Verified' : 'Not Yet Verified'}</span>
                    </div>
                    <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                      <div className={`bg-indigo-500 h-full ${verifiedSources.bank ? 'w-[100%]' : 'w-[0%]'}`} />
                    </div>
                    <p className="text-[9px] text-slate-500 leading-normal">Secure transaction flows verified via POPIA bank ledger matching.</p>
                  </div>

                  <div className="p-4 bg-slate-950/40 border border-slate-800 rounded-xl space-y-3">
                    <div className="flex justify-between items-center text-[10px] font-mono font-bold text-slate-300">
                      <span>ZONE CAPTAIN SITE-VISIT</span>
                      <span className="text-indigo-400">{verifiedSources.siteVisit ? 'Approved' : 'Pending Verification'}</span>
                    </div>
                    <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                      <div className={`bg-indigo-500 h-full ${verifiedSources.siteVisit ? 'w-[100%]' : 'w-[0%]'}`} />
                    </div>
                    <p className="text-[9px] text-slate-500 leading-normal">Physical warehouse/shop existence physically mapped and coordinates authenticated.</p>
                  </div>
                </div>
              </Card>

              {/* Active Certificates Showcase */}
              <Card radius="3xl" padding="md" className="md:p-8 space-y-4">
                <h3 className="font-bold text-xs text-slate-100 uppercase tracking-wider font-mono">Issued Trust Certificates</h3>

                {certificates.length === 0 ? (
                  <p className="text-[10px] text-slate-500 font-mono">No active certificates have been issued to this business yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {certificates.map(cert => (
                      <div key={cert.certificate_number} className="p-4 bg-slate-950 border border-slate-800 rounded-2xl relative overflow-hidden space-y-2 text-xs">
                        <div className="flex justify-between items-start">
                          <span className="px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 text-[9px] font-mono font-extrabold rounded">
                            {cert.level?.toUpperCase()} ISSUANCE
                          </span>
                          <span className="text-emerald-400 font-bold uppercase text-[9px] font-mono flex items-center gap-1">
                            <CheckCircle className="w-3 h-3 text-emerald-400" /> ACTIVE
                          </span>
                        </div>
                        <div className="space-y-0.5 font-mono">
                          <p className="text-slate-100 font-bold text-[10px] select-all">{cert.certificate_number}</p>
                          <p className="text-[9px] text-slate-500">Issued: {cert.issue_date} • Expires: {cert.expiry_date}</p>
                        </div>
                        <a
                          href={`/verify/certificate/${cert.certificate_number}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[9px] font-mono font-bold text-indigo-400 hover:text-indigo-300 transition-colors pt-1"
                        >
                          <Shield className="w-3 h-3" /> Verified by SMME411 <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

            </div>

            {/* Right: Sidebar communications & funding actions */}
            <div className="space-y-6">

              {/* Institutional Funding matches / actions */}
              <Card radius="3xl" padding="md" className="space-y-4">
                <h3 className="font-bold text-xs text-slate-100 uppercase tracking-wider font-mono">Investor Readiness</h3>
                
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl text-center space-y-3">
                  <span className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">SMME CAPITAL PIPELINE</span>
                  
                  <div className="text-sm font-black tracking-tight uppercase flex items-center justify-center gap-1.5 font-mono">
                    {isEligibleForFunding ? (
                      <span className="text-emerald-400 flex items-center gap-1">✅ MATCHES READY</span>
                    ) : (
                      <span className="text-amber-500">⏳ UNLOCKING CONFIDENCE</span>
                    )}
                  </div>
                  
                  <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                    {isEligibleForFunding 
                      ? "This enterprise satisfies cooperative funding requirements. Introduce to commercial lenders & SEFA hubs."
                      : `Raise your Trust Score to ${FUNDING_READY_SCORE} or above to unlock direct introduction pipelines to Nedbank & IDC hubs.`}
                  </p>

                  <button 
                    disabled={introRequested || !isEligibleForFunding}
                    onClick={handleRequestIntroduction}
                    className={`w-full text-[10px] font-mono font-extrabold uppercase py-3 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      !isEligibleForFunding 
                        ? 'bg-slate-950 border border-slate-800 text-slate-600 cursor-not-allowed'
                        : introRequested 
                        ? 'bg-emerald-950/60 border border-emerald-900/30 text-emerald-400' 
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0 animate-pulse" />
                    {introRequested ? 'Request Dispatched ✓' : 'Introduce To Funders →'}
                  </button>
                </div>
              </Card>

              {/* Secure communications panel */}
              <Card radius="3xl" padding="md" className="space-y-4">
                <h3 className="font-bold text-xs text-slate-100 uppercase tracking-wider font-mono">Communications</h3>
                
                <div className="space-y-3 text-[10px] font-mono text-slate-400">
                  <div className="flex items-start gap-2">
                    <Mail className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[8px] text-slate-500 block uppercase font-bold">Public Email</span>
                      <a href={`mailto:${business.contactEmail || business.email}`} className="hover:text-indigo-400 text-slate-300 transition-colors">
                        {business.contactEmail || business.email || "Not provided"}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Phone className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[8px] text-slate-500 block uppercase font-bold">Vetted Phone</span>
                      <a href={`tel:${business.phone}`} className="hover:text-indigo-400 text-slate-300 transition-colors">
                        {business.phone || "Not provided"}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[8px] text-slate-500 block uppercase font-bold">Registered Office Address</span>
                      <span className="text-slate-300 leading-normal">{business.address || "Not provided"}</span>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Rendered BusinessContactCard Component */}
              <div className="mt-4">
                <BusinessContactCard 
                  businessInfo={business} 
                  triggerNotification={triggerNotification ? (title, desc, type) => triggerNotification(`${title}: ${desc}`, type) : undefined} 
                />
              </div>


            </div>


          </div>
          </>
          )}

        </div>

        {/* Global Footer */}
        <div className="p-6 border-t border-slate-900/80 text-center font-mono text-[9px] text-slate-500 uppercase tracking-widest bg-slate-950 flex flex-col sm:flex-row justify-between items-center gap-2 max-w-6xl w-full mx-auto">
          <span>Enterprise DNA Profile Code: EP-DNA-{finalBusinessId.slice(-6).toUpperCase()}</span>
          <span>© 2026 SMME411 Enterprises • Vetted Registry</span>
        </div>

      </div>

      {isStandalonePage && <Footer />}

      <BusinessQRCardModal
        isOpen={showQRCardModal}
        onClose={() => setShowQRCardModal(false)}
        businessData={{
          businessId: business.id || finalBusinessId,
          businessName: business.name || 'Not provided',
          ownerName: business.ownerName || business.owner || 'Not provided',
          sector: business.sector || business.industry || 'Not provided',
          location: business.location || 'Not provided',
          phone: business.phone || 'Not provided',
          email: business.contactEmail || business.email || 'Not provided',
          cipcNumber: business.cipcNumber || business.registrationNumber,
          trustScore: score,
          verifiedSources
        }}
        triggerNotification={triggerNotification}
      />
    </>
  );
}
