import React, { useState, useEffect } from 'react';
import { 
  Landmark, 
  ArrowUpRight, 
  Sparkles, 
  HelpCircle, 
  ShieldAlert, 
  BadgeCheck, 
  CheckCircle2,
  Plus,
  CreditCard,
  RotateCw,
  Award,
  DollarSign,
  ChevronRight,
  Check,
  ArrowRight
} from 'lucide-react';
import { BusinessInfo } from '../../types';

interface FundingPipelineProps {
  businessInfo?: BusinessInfo;
  onApplyFunding?: (partnerName: string) => void;
  onAdvanceTrustScore?: (increase: number) => void;
}

interface FunderProgram {
  name: string;
  description: string;
  minScore: number;
  offerAmount: string;
  interestRate: string;
  category: string;
}

const defaultBusinessInfo: BusinessInfo = {
  id: 'biz-default',
  name: 'Township Enterprise',
  owner: 'Thabo Mokoena',
  location: 'Soweto, Gauteng',
  registered: true,
  cipcNumber: '2024/000111/07',
  beeLevel: 'Level 1',
  vatRegistered: true,
  established: '2021',
  employees: 5,
  trustScore: 82,
  stage: 'fundable',
  bankAccountOpened: true,
  monthlyRevenue: 45000,
  hasSLA: true,
  permitStatus: 'approved'

};


export default function FundingPipeline({ 
  businessInfo = defaultBusinessInfo, 
  onApplyFunding = () => {},
  onAdvanceTrustScore
}: FundingPipelineProps) {


  const [successLogs, setSuccessLogs] = useState<string[]>([]);
  
  // Underwriting panel states
  const [activeUnderwritingPartner, setActiveUnderwritingPartner] = useState<FunderProgram | null>(null);
  const [underwritingStep, setUnderwritingStep] = useState<'audit' | 'proposal' | 'contract' | 'disbursed'>('audit');
  const [underwritingProgress, setUnderwritingProgress] = useState(0);
  const [underwritingLogs, setUnderwritingLogs] = useState<string[]>([]);
  const [fundingAmountSelected, setFundingAmountSelected] = useState(25000);
  const [fundingTermSelected, setFundingTermSelected] = useState(6);
  const [signName, setSignName] = useState('');
  const [isDisbursing, setIsDisbursing] = useState(false);

  // NEF interactive pre-vetting states
  const [expandedNef, setExpandedNef] = useState(false);
  const [nefBlackOwnershipPercent, setNefBlackOwnershipPercent] = useState<number>(100);
  const [nefSector, setNefSector] = useState<string>('retail');
  const [nefChecks, setNefChecks] = useState({
    cipc: true,
    sars: true,
    ledger: true,
    bEE: true
  });

  // Automated underwriting timer
  useEffect(() => {
    let interval: any;
    if (activeUnderwritingPartner && underwritingStep === 'audit') {
      const phrases = [
        `Resolving company credentials for: ${businessInfo.name || "SMME Corp"}`,
        `Analyzing CIPC active directors registration Pty profile...`,
        `Evaluating POS micro-ledger margins and EBITDA projections...`,
        `Querying national debt databases for credit worthiness profile...`,
        `Risk scoring calculation completed. Score matched: ${businessInfo.trustScore}%`
      ];
      
      let stepIndex = 0;
      setUnderwritingLogs(["[SYSTEM LOG] Initializing secure direct API underwriting gateway..."]);
      interval = setInterval(() => {
        if (stepIndex < phrases.length) {
          setUnderwritingLogs(prev => [...prev, phrases[stepIndex]]);
          setUnderwritingProgress(Math.round(((stepIndex + 1) / phrases.length) * 100));
          stepIndex++;
        } else {
          clearInterval(interval);
          setUnderwritingStep('proposal');
        }
      }, 700);
    }
    return () => clearInterval(interval);
  }, [activeUnderwritingPartner, underwritingStep, businessInfo]);

  const handleApply = (partner: FunderProgram) => {
    const coursesFinished = businessInfo.coursesFinished !== undefined ? businessInfo.coursesFinished : 0;
    const isAcademyIncomplete = !partner.name.includes('Ubuntu') && coursesFinished < 2;
    if (isAcademyIncomplete) return;
    if (businessInfo.trustScore < partner.minScore) return;
    setActiveUnderwritingPartner(partner);
    setUnderwritingStep('audit');
    setUnderwritingProgress(0);
    setUnderwritingLogs([]);
    setSignName('');
    
    // Choose sensible defaults based on partner offer limits
    if (partner.name.includes('Ubuntu')) {
      setFundingAmountSelected(15050);
    } else if (partner.name.includes('SEFA')) {
      setFundingAmountSelected(65050);
    } else {
      setFundingAmountSelected(350050);
    }
  };

  const handleDisburseFunds = () => {
    if (!signName.trim()) return;
    setIsDisbursing(true);
    setTimeout(() => {
      setIsDisbursing(false);
      setUnderwritingStep('disbursed');
      if (activeUnderwritingPartner) {
        onApplyFunding(activeUnderwritingPartner.name);
        setSuccessLogs(prev => [...prev, activeUnderwritingPartner.name]);
      }
    }, 1500);
  };
  
  // Local dynamic state of funder programs so newly onboarded ones show up instantly!
  const [partners, setPartners] = useState<FunderProgram[]>([
    {
      name: 'National Empowerment Fund (NEF)',
      description: 'Black-owned township SMME equity & debt financing program.',
      minScore: 80,
      offerAmount: 'R 250,000 - R 1,000,000',
      interestRate: '7.5% fixed annual',
      category: 'Institutional'
    },
    {
      name: 'SEFA Micro-Credit Scheme',
      description: 'Government backed low-interest informal/formal merchant reordering credit line.',
      minScore: 65,
      offerAmount: 'R 20,000 - R 150,000',
      interestRate: '9.0% simple prime',
      category: 'Government'
    },
    {
      name: 'Ubuntu Township Growth Fund',
      description: 'Regional community cooperative micro-grant initiative for small retail.',
      minScore: 45,
      offerAmount: 'R 5,000 - R 25,000',
      interestRate: '0.0% interest-free grant',
      category: 'Cooperative'
    }
  ]);

  // Funder Onboarding Wizard states
  const [isRegisteringFunder, setIsRegisteringFunder] = useState(false);
  const [funderStep, setFunderStep] = useState<1 | 2 | 3>(1); // 1: Info, 2: Pricing tier, 3: Success

  // Input states
  const [funName, setFunName] = useState('');
  const [funDesc, setFunDesc] = useState('');
  const [funMinScore, setFunMinScore] = useState('60');
  const [funAmount, setFunAmount] = useState('R 50,000 - R 200,000');
  const [funRate, setFunRate] = useState('8.5% Fixed');
  const [funCat, setFunCat] = useState('Private Funder');
  const [funTier, setFunTier] = useState<'angel' | 'commercial' | 'syndicate'>('commercial');

  // Checkout inputs
  const [funderCardHolder, setFunderCardHolder] = useState('');
  const [funderCardNumber, setFunderCardNumber] = useState('');
  const [funderCardExpiry, setFunderCardExpiry] = useState('06/29');
  const [funderCardCVV, setFunderCardCVV] = useState('883');
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);

  const TIER_DETAILS = {
    angel: { label: 'SMME Angel Matcher', price: 12500, desc: 'List structured micro-grants or debt, automated matching filter based on Trust Score.' },
    commercial: { label: 'Commercial Bank Tier', price: 25000, desc: 'Priority visual branding, pre-audited CIPC/VAT registration reporting exports, direct SMS leads.' },
    syndicate: { label: 'Development Equity Sponsor', price: 45000, desc: 'VIP ecosystem syndicate panel, automated legal contract templates, SLA default mediation access.' }
  };

  // Automated direct underwriting has replaced old simple apply function

  const handleOnboardFunderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!funName.trim() || !funDesc.trim()) return;
    setFunderStep(2);
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessingCheckout(true);

    setTimeout(() => {
      setIsProcessingCheckout(false);

      const newFunder: FunderProgram = {
        name: funName,
        description: funDesc,
        minScore: Number(funMinScore),
        offerAmount: funAmount,
        interestRate: funRate,
        category: funCat
      };

      setPartners(prev => [newFunder, ...prev]);
      setFunderStep(3); // success
    }, 1500);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5" id="funding-pipeline-panel">
      
      {/* HEADER BANNER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-850 pb-4">
        <div>
          <h3 className="font-extrabold text-white text-base">South Africa SMME Funding Pipeline</h3>
          <p className="text-xxs text-slate-400 font-sans mt-0.5">Apply for government non-collateral debt facilities under SMME411 guidelines</p>
        </div>

        <button
          onClick={() => {
            setIsRegisteringFunder(!isRegisteringFunder);
            setFunderStep(1);
          }}
          className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-black text-[10px] uppercase tracking-wider rounded-xl shadow-md transition-all self-start sm:self-center font-sans"
        >
          {isRegisteringFunder ? 'Close Onboard Form' : 'Onboard Donor / Funder'}
        </button>
      </div>

      {/* FUNDER ONBOARDING (ANNUALLY PAID WIZARD) */}
      {isRegisteringFunder && (
        <div className="bg-slate-950 p-4 rounded-xl border border-blue-550/30 space-y-4 font-sans text-xs animate-slide-down">
          
          {/* Steps indicator */}
          <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-extrabold uppercase tracking-wide border-b border-slate-900 pb-2.5 font-mono">
            <span className={`pb-1 ${funderStep === 1 ? 'border-b-2 border-blue-400 text-blue-400' : 'text-slate-500'}`}>1. Program Details</span>
            <span className={`pb-1 ${funderStep === 2 ? 'border-b-2 border-blue-400 text-blue-400' : 'text-slate-500'}`}>2. Integration Package</span>
            <span className={`pb-1 ${funderStep === 3 ? 'border-b-2 border-blue-400 text-blue-400' : 'text-slate-500'}`}>3. Match Verified</span>
          </div>

          {/* STEP 1: FORM */}
          {funderStep === 1 && (
            <form onSubmit={handleOnboardFunderSubmit} className="space-y-4">
              <span className="text-[10px] text-blue-400 font-bold block uppercase tracking-wider font-mono">Create Custom Institutional Lending Campaign</span>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="font-extrabold text-slate-350">Funding Institution / Program Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="eg. Cape Empowerment Capital"
                    value={funName}
                    onChange={e => setFunName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-white outline-none focus:border-slate-700"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-extrabold text-slate-355">Lending Category Classification</label>
                  <select 
                    value={funCat}
                    onChange={e => setFunCat(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-350 outline-none focus:border-slate-700"
                  >
                    <option value="Private Banker">Commercial Bank Group</option>
                    <option value="Municipal Grant">Municipal Development Grant</option>
                    <option value="Angel Syndicate">Cooperative Angels Group</option>
                    <option value="Venture Debt">High-Velocity SMME Debt fund</option>
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="font-extrabold text-slate-355">Short Program description & Eligibility rules</label>
                  <textarea 
                    required
                    rows={2}
                    placeholder="eg. Non-dilutive working capital lines for South African SMMEs with certified bookkeeping..."
                    value={funDesc}
                    onChange={e => setFunDesc(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-805 p-2.5 rounded-xl text-white outline-none focus:border-slate-705"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-extrabold text-slate-350">Range Size limits (ZAR)</label>
                  <input 
                    type="text" 
                    required
                    placeholder="eg. R 10,000 - R 80,000"
                    value={funAmount}
                    onChange={e => setFunAmount(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-white outline-none focus:border-slate-705 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-extrabold text-slate-355">Interest Rate & Structuring</label>
                  <input 
                    type="text" 
                    required
                    placeholder="eg. 6.5% interest-free grace"
                    value={funRate}
                    onChange={e => setFunRate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-white outline-none focus:border-slate-705 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-extrabold text-slate-350">Minimum Trust Score Filter Requirement (%)</label>
                  <input 
                    type="number" 
                    required
                    min="30"
                    max="100"
                    value={funMinScore}
                    onChange={e => setFunMinScore(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-white outline-none focus:border-slate-705 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-black py-2 px-5 rounded-xl uppercase tracking-wider text-xxs transition-all flex items-center gap-1 shadow"
                >
                  Configure Match Tier <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: PRICING PACKAGE & PORTAL */}
          {funderStep === 2 && !isProcessingCheckout && (
            <div className="space-y-4">
              <div>
                <span className="text-[10px] text-blue-400 font-bold block uppercase tracking-wider font-mono">Step 2: Funder Annual Matchmaking Subscription Packages</span>
                <p className="text-xxs text-slate-400 mt-1">Select your administrative integration package. This enables verified transaction ledger APIs.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {(Object.keys(TIER_DETAILS) as Array<'angel' | 'commercial' | 'syndicate'>).map(tier => {
                  const d = TIER_DETAILS[tier];
                  const isSel = funTier === tier;
                  return (
                    <div 
                      key={tier}
                      onClick={() => setFunTier(tier)}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between gap-2.5 ${
                        isSel 
                          ? 'bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/10' 
                          : 'bg-slate-900 border-slate-850 hover:border-slate-800'
                      }`}
                    >
                      <div className="space-y-1 text-left">
                        <div className="flex justify-between items-center">
                          <span className="text-[8px] font-black uppercase tracking-widest text-slate-500 font-mono">{tier} pack</span>
                          {isSel && <div className="bg-blue-600 text-white rounded-full p-0.5"><Check className="w-2.5 h-2.5 stroke-[3]" /></div>}
                        </div>
                        <span className="font-extrabold text-[11px] block text-slate-200">{d.label}</span>
                        <p className="text-[9.5px] text-slate-400 leading-normal font-sans">{d.desc}</p>
                      </div>

                      <div className="border-t border-slate-850 pt-2 text-right">
                        <span className="text-[15px] font-black font-mono text-sky-400 block font-bold">R {d.price.toLocaleString()}</span>
                        <span className="text-[8px] text-slate-500 block uppercase font-mono">annually paid recurring</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Secure payment form */}
              <form onSubmit={handleCheckoutSubmit} className="bg-slate-900 p-4 rounded-xl border border-slate-850 space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-850 pb-2">
                  <CreditCard className="w-4 h-4 text-blue-400" />
                  <span className="font-extrabold text-slate-200 text-xs">Escrow Funding Listing gateway (PayFast Secure)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-[11px]">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-slate-400 font-bold block text-xxs uppercase">Cardholder Name</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Ubuntu Angel Capital Fund"
                      value={funderCardHolder}
                      onChange={e => setFunderCardHolder(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 p-2 rounded-xl text-white outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-slate-400 font-bold block text-xxs uppercase">Card Number</label>
                    <input 
                      type="text" 
                      required
                      maxLength={16}
                      placeholder="3844 2221 4488 1234"
                      value={funderCardNumber}
                      onChange={e => setFunderCardNumber(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 p-2 rounded-xl text-white outline-none font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div className="space-y-1">
                      <label className="text-slate-400 block text-xxs uppercase font-bold">Expiry</label>
                      <input 
                        type="text" 
                        required
                        placeholder="06/29"
                        value={funderCardExpiry}
                        onChange={e => setFunderCardExpiry(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 p-2 rounded-xl text-white outline-none text-center"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-slate-405 block text-xxs uppercase font-bold text-center">CVV</label>
                      <input 
                        type="password" 
                        required
                        maxLength={3}
                        placeholder="***"
                        value={funderCardCVV}
                        onChange={e => setFunderCardCVV(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 p-2 rounded-xl text-white outline-none text-center"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2.5">
                  <button 
                    type="button" 
                    onClick={() => setFunderStep(1)} 
                    className="text-slate-400 hover:text-white hover:underline text-xxs"
                  >
                    ← Edit Details
                  </button>
                  
                  <button
                    type="submit"
                    className="bg-emerald-650 hover:bg-emerald-600 text-white font-black text-[11.5px] py-2 px-5 rounded-xl uppercase tracking-wider flex items-center gap-1.5 shadow"
                  >
                    Authorize Charge R {TIER_DETAILS[funTier].price.toLocaleString()}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 2 PROCESSING */}
          {isProcessingCheckout && (
            <div className="p-8 text-center space-y-4 text-xs font-sans">
              <RotateCw className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
              <span className="font-extrabold text-slate-300 block">Settle annual matching fee against escrow gateways...</span>
              <p className="text-slate-500">Wait while we query CIPC audit reporting credentials for SA banks.</p>
            </div>
          )}

          {/* STEP 3 SUCCESS */}
          {funderStep === 3 && (
            <div className="p-5 text-center space-y-4 font-sans animate-fade-in text-xs">
              <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-550/20 rounded-full flex items-center justify-center text-emerald-450 mx-auto animate-bounce">
                <Check className="w-6 h-6 stroke-[3] text-emerald-400" />
              </div>

              <div className="space-y-1">
                <span className="text-xs font-black text-white block">Annual Funding Program Incorporated Successfully!</span>
                <p className="text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Escrow payment for <strong>{TIER_DETAILS[funTier].label}</strong> settled securely. Funder program <strong>{funName}</strong> has been dynamically linked into the matchmaking pipeline with compliance verification.
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-850 p-3.5 rounded-xl max-w-sm mx-auto text-left font-mono text-[9.5px] space-y-1 leading-relaxed">
                <span className="text-slate-500 block">FUNDER BILLING RECORD:</span>
                <span className="text-slate-300 block">Program: {funName}</span>
                <span className="text-slate-300 block">Loan range cap: {funAmount}</span>
                <span className="text-slate-300 block">Required trust score: {funMinScore}%</span>
                <span className="text-emerald-400 block font-bold">STATUS: ENROLLED & MATCHING ✓</span>
              </div>

              <button
                onClick={() => setIsRegisteringFunder(false)}
                className="bg-blue-600 hover:bg-blue-505 text-white font-bold py-2 px-5 rounded-xl text-xxs uppercase tracking-wider transition-all"
              >
                Back to Funding Pipeline
              </button>
            </div>
          )}
        </div>
      )}

      {/* PIPELINE ROADMAP GRAPH */}
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-850" id="funding-pipeline-visual-roadmap">
        <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide block mb-3 font-mono">Your Journey to Loan Disbursement:</span>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800 flex justify-between items-center text-xxs">
            <div>
              <span className="text-slate-500 block">Step 1</span>
              <strong className="text-slate-200">Register CIPC</strong>
            </div>
            {businessInfo.registered ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <span className="w-2.5 h-2.5 bg-rose-400 rounded-full animate-pulse"></span>
            )}
          </div>

          <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800 flex justify-between items-center text-xxs">
            <div>
              <span className="text-slate-500 block">Step 2</span>
              <strong className="text-slate-200">Open SMME Bank</strong>
            </div>
            {businessInfo.bankAccountOpened ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <span className="w-2.5 h-2.5 bg-rose-400 rounded-full"></span>
            )}
          </div>

          <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800 flex justify-between items-center text-xxs">
            <div>
              <span className="text-slate-500 block">Step 3</span>
              <strong className="text-slate-100">Elevate Score</strong>
            </div>
            {businessInfo.trustScore >= 70 ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <span className="text-amber-500 font-bold font-mono">{businessInfo.trustScore}%</span>
            )}
          </div>

          <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800 flex justify-between items-center text-xxs">
            <div>
              <span className="text-slate-500 block">Step 4</span>
              <strong className="text-slate-200">Funding Out</strong>
            </div>
            {successLogs.length > 0 ? (
              <span className="text-[10px] text-emerald-400 font-extrabold uppercase animate-pulse">Disbursed</span>
            ) : (
              <span className="text-slate-500 italic">Pre-vetted</span>
            )}
          </div>
        </div>
      </div>

      {/* DIRECT UNDERWRITING & SMART CONTRACT WIZARD PANEL */}
      {activeUnderwritingPartner && (
        <div className="bg-gradient-to-br from-[#121620] via-slate-900 to-slate-950 border-2 border-indigo-400/40 rounded-2xl p-5 shadow-2xl space-y-4 animate-fade-in text-left">
          
          {/* HEADER ROW */}
          <div className="flex justify-between items-start border-b border-indigo-500/10 pb-3">
            <div>
              <span className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-widest font-mono">DUE DILIGENCE UNDERWRITER PORTAL</span>
              <h3 className="text-base font-black text-slate-100 mt-0.5">
                Automated Underwriting Engine — {activeUnderwritingPartner.name}
              </h3>
            </div>
            <button
              onClick={() => setActiveUnderwritingPartner(null)}
              className="text-slate-500 hover:text-white transition-all text-sm font-bold bg-slate-950 border border-slate-850 p-1 px-2.5 rounded-lg font-mono"
            >
              Cancel Setup
            </button>
          </div>

          {/* STEP 1: AUTOMATED AUDIT */}
          {underwritingStep === 'audit' && (
            <div className="space-y-4 font-mono text-xxs">
              <div className="flex justify-between items-center text-slate-400">
                <span>Phase 1/3: Real-Time Crawler Audit ({underwritingProgress}%)</span>
                <span className="animate-pulse text-indigo-400 font-bold">ACTIVE SCAN CHECKPOINTS</span>
              </div>
              <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-850">
                <div 
                  className="bg-indigo-500 h-full transition-all duration-350"
                  style={{ width: `${underwritingProgress}%` }}
                />
              </div>

              <div className="bg-black p-4 rounded-xl border border-indigo-500/15 overflow-y-auto max-h-36 text-slate-300 space-y-1.5 text-left leading-relaxed">
                {underwritingLogs.map((log, index) => (
                  <div key={index} className="flex gap-2 items-center">
                    <span className="text-indigo-400">&gt;</span>
                    <span>{log}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: PROPOSAL TERMS */}
          {underwritingStep === 'proposal' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 font-sans animate-fade-in mt-2 text-xxs leading-relaxed">
              
              <div className="space-y-3 bg-slate-950 p-4 border border-slate-850 rounded-xl">
                <span className="text-[9.5px] text-slate-500 uppercase font-mono font-bold tracking-wider block">1. Configure Capital Term Sheets</span>
                
                {/* AMOUNT SLIDER */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-slate-300 font-mono">
                    <span>Capital Size:</span>
                    <strong className="text-indigo-400">R {fundingAmountSelected.toLocaleString()}</strong>
                  </div>
                  <input
                    type="range"
                    min="10000"
                    max={activeUnderwritingPartner.name.includes('Ubuntu') ? "20000" : activeUnderwritingPartner.name.includes('SEFA') ? "100000" : "500000"}
                    step="500"
                    value={fundingAmountSelected}
                    onChange={(e) => setFundingAmountSelected(Number(e.target.value))}
                    className="w-full accent-indigo-505"
                  />
                  <span className="text-[9px] text-slate-450 italic leading-none block">Program range cap: {activeUnderwritingPartner.offerAmount}</span>
                </div>

                {/* TERM CHOOSER */}
                <div className="space-y-1.5 pt-1.5">
                  <span className="text-slate-300 font-mono block">Repayment SLA Cap:</span>
                  <div className="grid grid-cols-3 gap-2">
                    {[3, 6, 12].map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setFundingTermSelected(m)}
                        className={`py-1.5 font-mono font-bold rounded-lg border text-center transition-all ${
                          fundingTermSelected === m
                            ? 'bg-indigo-600 border-indigo-400 text-white'
                            : 'bg-slate-900 border-slate-850 text-slate-400 hover:text-white'
                        }`}
                      >
                        {m} Mos
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* INSTALLMENT ESTIMATE */}
              <div className="space-y-4 bg-slate-950 p-4 border border-slate-850 rounded-xl flex flex-col justify-between">
                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase font-mono font-bold tracking-wider block">Estimated Installment Details</span>
                  
                  <div className="grid grid-cols-2 gap-y-2 font-mono mt-3 text-slate-300 border-b border-slate-900 pb-2">
                    <span>Program Rate:</span>
                    <span className="text-right text-slate-300">{activeUnderwritingPartner.interestRate} / annum</span>
                    
                    <span>Est. Installment:</span>
                    <span className="text-right text-emerald-400 font-bold">
                      R {Math.round((fundingAmountSelected * 1.05) / fundingTermSelected).toLocaleString()} / mo
                    </span>

                    <span>Processing Fee:</span>
                    <span className="text-right text-slate-400 text-[10px]">Free (SMME Subsidy)</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => setUnderwritingStep('contract')}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-550 text-white font-extrabold uppercase tracking-widest text-[10px] rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    Accept Underwriting Term Sheet <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* STEP 3: SMART CONTRACT E-SIGN */}
          {underwritingStep === 'contract' && (
            <div className="space-y-4 animate-fade-in font-sans mt-2">
              <div className="bg-slate-950 p-4 border border-slate-855 rounded-xl text-xxs space-y-2 leading-relaxed">
                <span className="text-[9.5px] text-slate-500 uppercase font-mono font-bold block">Bi-Lateral Micro-Loan Agreement & Pledge</span>
                <p className="max-h-24 overflow-y-auto text-slate-400 text-[9.5px] font-mono leading-relaxed bg-black p-3 rounded border border-slate-900 select-none">
                  THIS BILATERAL SMME FINANCE SL/AGREEMENT was generated automatically on South African SMME Hub. Underwriter {activeUnderwritingPartner.name} agrees to disburse of R {fundingAmountSelected.toLocaleString()} to Borrower {businessInfo.name || "SMME Corp"}. The Borrower certifies that they are compliant with dynamic spatial bylaws, possess a linked business bank account, and that ledger transactions accurately track daily cashflows. Standard default mediation is governed under SEFA dispute panels. Signed dynamically with digital signature.
                </p>

                <div className="space-y-1.5 pt-2">
                  <label className="text-slate-300 font-mono text-[10px] block">Authorize with Dynamic Business Signature:</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Type your official full name..."
                      value={signName}
                      onChange={(e) => setSignName(e.target.value)}
                      className="bg-black border border-slate-800 focus:border-indigo-500 rounded-xl p-2 px-3 flex-1 text-slate-200 outline-none text-xxs max-w-sm"
                    />
                    <button
                      onClick={handleDisburseFunds}
                      disabled={!signName.trim() || isDisbursing}
                      className="bg-emerald-600 hover:bg-emerald-505 disabled:bg-slate-800 disabled:text-slate-500 text-white font-extrabold px-5 rounded-xl uppercase tracking-wider text-[10px] transition-all flex items-center gap-1.5"
                    >
                      {isDisbursing ? (
                        <>
                          <RotateCw className="w-3.5 h-3.5 animate-spin" /> Wiring Funds...
                        </>
                      ) : (
                        "Sign & Release Funds!"
                      )}
                    </button>
                  </div>
                  <span className="text-[9px] text-slate-500 block">Must match primary officer: <strong className="text-slate-400">{businessInfo.owner || "Primary Director"}</strong></span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: DISBURSED CONGRATULATIONS */}
          {underwritingStep === 'disbursed' && (
            <div className="p-6 bg-slate-950 rounded-xl border border-emerald-500/25 text-center space-y-3 font-sans max-w-lg mx-auto animate-fade-in text-xxs leading-relaxed">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto animate-bounce" />
              <div>
                <h4 className="text-slate-100 font-extrabold text-sm leading-none block uppercase">Capital Wire Transferred Successfully!</h4>
                <p className="text-slate-400 mt-1 max-w-sm mx-auto">
                  Matched grant/instalment capital of <strong>R {fundingAmountSelected.toLocaleString()}</strong> has been approved by {activeUnderwritingPartner.name} under SLA #{Math.floor(100000 + Math.random() * 900000)}.
                </p>
              </div>

              <div className="bg-black p-3 rounded-lg border border-slate-900 font-mono text-left space-y-1 max-w-xs mx-auto">
                <span className="text-slate-550 block">STATUS: WIRED SECURELY</span>
                <span className="text-slate-300 block">Capital: R {fundingAmountSelected.toLocaleString()} (Est. Gross)</span>
                <span className="text-slate-300 block">SMME Wallet link: Active ✓</span>
                <span className="text-emerald-400 block font-bold">TRANSACTION: CLEAR ON RETRIEVAL </span>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setActiveUnderwritingPartner(null)}
                  className="bg-emerald-600 hover:bg-emerald-505 text-white font-extrabold py-1.5 px-6 rounded-xl uppercase tracking-wider block mx-auto text-[10px]"
                >
                  Conclude Deal
                </button>
              </div>
            </div>
          )}

        </div>
      )}

      {/* INVESTMENT LISTING CARD SHAFTS */}
      <div className="space-y-4">
        {partners.map(partner => {
          const coursesFinished = businessInfo.coursesFinished !== undefined ? businessInfo.coursesFinished : 0;
          const isAcademyIncomplete = !partner.name.includes('Ubuntu') && coursesFinished < 2;
          const isEligible = businessInfo.trustScore >= partner.minScore && !isAcademyIncomplete;
          const wasApplied = successLogs.includes(partner.name);

          return (
            <div
              key={partner.name}
              className={`p-4 bg-slate-950 border rounded-xl flex flex-col justify-between gap-3 transition-all ${
                isEligible
                  ? 'border-blue-500/20 hover:border-blue-500/40 bg-slate-950'
                  : 'border-slate-850 opacity-70 bg-slate-950'
              }`}
            >
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                <div>
                  <div className="flex items-center gap-1.5 md:gap-2">
                    <span className="text-xs font-extrabold text-slate-100 block">{partner.name}</span>
                    <span className="text-[9px] bg-slate-800 text-slate-300 font-bold px-1.5 py-0.5 rounded font-mono">
                      {partner.category}
                    </span>
                  </div>
                  <span className="text-xxs text-slate-400 block mt-1 leading-relaxed max-w-xl font-sans">{partner.description}</span>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <span className="text-[10px] text-slate-500 block font-mono">Target Size</span>
                  <strong className="text-[12.5px] font-black text-sky-400 block font-bold">{partner.offerAmount}</strong>
                  <span className="text-[9px] text-slate-400 font-mono mt-0.5 block">{partner.interestRate}</span>
                </div>
              </div>

              {partner.name.includes('National Empowerment Fund') && (
                <div className="border-t border-slate-900/60 pt-3 space-y-3 font-sans">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setExpandedNef(!expandedNef)}
                      className="text-[10px] font-mono font-extrabold text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                    >
                      {expandedNef ? '▼ Close NEF Eligibility Assessor' : '▶ Open NEF Pre-vetting Alignment Assessor'}
                    </button>
                    <span className="text-[9px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-md font-mono">
                      Evaluation Tool
                    </span>
                  </div>

                  {expandedNef && (
                    <div className="bg-slate-900/30 border border-slate-900 p-3.5 rounded-xl space-y-3 text-xxs leading-relaxed">
                      <p className="text-slate-400">
                        The National Empowerment Fund (NEF) mandates 100% Black Ownership / Broad-Based BEE structures for small-to-medium retail & township cooperative funding. Use this helper tool to assess your profile compatibility:
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[9px] text-slate-500 block font-mono uppercase">Black-Ownership Equity Share</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={nefBlackOwnershipPercent}
                              onChange={(e) => setNefBlackOwnershipPercent(Number(e.target.value))}
                              className="w-full accent-indigo-500 bg-slate-800 rounded-lg appearance-none h-1.5 cursor-pointer"
                            />
                            <span className="font-mono font-bold text-slate-300 w-8 text-right">{nefBlackOwnershipPercent}%</span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] text-slate-500 block font-mono uppercase">Industry / Business Sector</label>
                          <select
                            value={nefSector}
                            onChange={(e) => setNefSector(e.target.value)}
                            className="bg-slate-950 border border-slate-850 rounded px-2 py-1 text-slate-300 w-full text-xxs font-mono focus:outline-none"
                          >
                            <option value="retail">Township Spaza / Grocery Retail</option>
                            <option value="agro">Agro-processing & Farming</option>
                            <option value="manufacturing">Local Manufacturing / Textiles</option>
                            <option value="logistics">SMME Transport / Delivery Logistics</option>
                          </select>
                        </div>
                      </div>

                      <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-850 space-y-2">
                        <span className="text-[9px] text-slate-500 uppercase font-mono block">Program Underwriting Prerequisites</span>
                        <div className="grid grid-cols-2 gap-2 font-mono text-[9px]">
                          <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 hover:text-white select-none">
                            <input
                              type="checkbox"
                              checked={nefChecks.cipc}
                              onChange={(e) => setNefChecks(prev => ({ ...prev, cipc: e.target.checked }))}
                              className="accent-indigo-500"
                            />
                            CIPC Active Registry
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 hover:text-white select-none">
                            <input
                              type="checkbox"
                              checked={nefChecks.sars}
                              onChange={(e) => setNefChecks(prev => ({ ...prev, sars: e.target.checked }))}
                              className="accent-indigo-500"
                            />
                            SARS Tax Compliance Pin
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 hover:text-white select-none">
                            <input
                              type="checkbox"
                              checked={nefChecks.ledger}
                              onChange={(e) => setNefChecks(prev => ({ ...prev, ledger: e.target.checked }))}
                              className="accent-indigo-500"
                            />
                            30-Day Digital Sales Ledger
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 hover:text-white select-none">
                            <input
                              type="checkbox"
                              checked={nefChecks.bEE}
                              onChange={(e) => setNefChecks(prev => ({ ...prev, bEE: e.target.checked }))}
                              className="accent-indigo-500"
                            />
                            Affidavit of BEE Status
                          </label>
                        </div>
                      </div>

                      {(() => {
                        const score = (nefBlackOwnershipPercent >= 51 ? 40 : 0) +
                          (nefChecks.cipc ? 20 : 0) +
                          (nefChecks.sars ? 15 : 0) +
                          (nefChecks.ledger ? 15 : 0) +
                          (nefChecks.bEE ? 10 : 0);

                        let ratingClass = 'text-rose-400 bg-rose-500/10 border-rose-500/20';
                        let recommendation = 'Critical Action Needed: Raise Black Ownership to 51%+ and complete your compliance checkpoints before submitting.';
                        if (score >= 80) {
                          ratingClass = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
                          recommendation = 'Fully Aligned! Your compliance profile matches all primary NEF requirements. Select "Standard Application Submission" below to commence automated underwriting.';
                        } else if (score >= 50) {
                          ratingClass = 'text-amber-400 bg-amber-500/10 border-amber-500/20';
                          recommendation = 'Moderate Alignment. Ensure your BEE Affidavit and SARS Tax Pin checkboxes are fully resolved to meet the underwriting threshold.';
                        }

                        return (
                          <div className={`p-3 rounded-lg border flex flex-col gap-1 ${ratingClass}`}>
                            <div className="flex items-center justify-between font-mono font-bold text-[10px]">
                              <span>Calculated Alignment: {score}%</span>
                              <span>{score >= 80 ? 'HIGH PROBABILITY' : score >= 50 ? 'MEDIUM PROBABILITY' : 'UNALIGNED'}</span>
                            </div>
                            <p className="text-[10px] leading-relaxed mt-1 font-sans font-medium">{recommendation}</p>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}

              {/* ACTION FOOTER */}
              <div className="flex border-t border-slate-900/60 pt-3 justify-between items-center text-xxs gap-4 font-mono">
                <span className="text-slate-400 font-sans">Min Score Required: <strong className="text-indigo-400">{partner.minScore}%</strong></span>

                {wasApplied ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 py-1 px-3 rounded-full uppercase tracking-wider text-[10px]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approved / Processing
                  </span>
                ) : isEligible ? (
                  <button
                    onClick={() => handleApply(partner)}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold py-1.5 px-4 rounded-xl text-xxs transition-all flex items-center gap-1 hover:scale-[1.01] active:scale-95 cursor-pointer"
                  >
                    🚀 Standard Application Submission
                  </button>
                ) : isAcademyIncomplete ? (
                  <div className="flex flex-col items-end gap-1 font-sans">
                    <span className="text-rose-400 bg-rose-500/10 border border-rose-500/20 py-1 px-2.5 rounded-xl text-[9.5px] uppercase font-bold flex items-center gap-1 leading-none select-none">
                      <ShieldAlert className="w-3.5 h-3.5 animate-pulse text-rose-400" /> Academy Courses Incomplete ({coursesFinished}/2)
                    </span>
                    <span className="text-[9.5px] text-slate-500">Requires 2+ Core Courses completed at the Academy</span>
                  </div>
                ) : (
                  <span className="text-rose-400 bg-rose-500/15 border border-rose-500/20 py-1 px-3 rounded-full text-[10px] uppercase font-bold flex items-center gap-1 leading-none select-none">
                    <ShieldAlert className="w-3.5 h-3.5 animate-pulse" /> High-Risk (Score Low)
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
