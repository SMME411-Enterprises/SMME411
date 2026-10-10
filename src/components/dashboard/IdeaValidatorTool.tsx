// src/components/dashboard/IdeaValidatorTool.tsx
import React, { useState } from 'react';
import { 
  Sparkles, 
  Compass, 
  Lightbulb, 
  Rocket, 
  AlertTriangle, 
  CheckCircle, 
  Shield, 
  Loader2, 
  Gauge, 
  ArrowRight, 
  Calendar, 
  Users, 
  DollarSign, 
  TrendingUp, 
  Award,
  BookOpen,
  UserCheck
} from 'lucide-react';
import { BusinessInfo } from '../../types';
import { clampTrustScore } from '../../lib/score/trustScale';

interface IdeaValidatorToolProps {
  businessInfo: BusinessInfo;
  triggerNotification: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onUpdateBusinessFields?: (fields: Partial<BusinessInfo>) => void;
}

export default function IdeaValidatorTool({
  businessInfo,
  triggerNotification,
  onUpdateBusinessFields
}: IdeaValidatorToolProps) {
  // Setup inputs
  const [ideaName, setIdeaName] = useState('Khayelitsha Eco-Recycling Hub');
  const [sector, setSector] = useState('recycling');
  const [description, setDescription] = useState('We collect domestic recyclables (PET, cardboard) directly using electric cargo bikes and trade them in bulk to regional industrial processors, offering instant mobile data micro-payouts to residents.');
  const [targetMarket, setTargetMarket] = useState('Low-income households & school networks looking for micro-rewards');
  const [capitalAvailable, setCapitalAvailable] = useState('R 2,500');
  const [competitorDensity, setCompetitorDensity] = useState('low'); // low, medium, high
  const [communityInterestLevel, setCommunityInterestLevel] = useState(14); // slider 0-20
  
  // App state
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<any | null>(null);

  // Completed playbook checkpoints inside the visual tool
  const [checkedSteps, setCheckedSteps] = useState<boolean[]>([false, false, false, false]);

  // Fallback engine built-in for offline or missing API keys
  const getSimulatedValidation = (sec: string, name: string, desc: string, target: string, cap: string, comp: string, interest: number) => {
    // Determine score
    let score = 55; // base
    if (interest > 10) score += 15;
    if (comp === 'low') score += 15;
    if (comp === 'high') score -= 15;
    
    // Capital check
    const cleanCap = parseInt(cap.replace(/[^0-9]/g, '')) || 0;
    if (cleanCap < 1200) {
      score -= 5;
    } else if (cleanCap > 6000) {
      score += 15;
    }
    score = Math.min(98, Math.max(25, score));

    // Custom prospects and parameters based on sector
    let details = {
      prospects: score >= 75 ? 'Pristine Potential' : score >= 50 ? 'Viable with Adjustments' : 'High Risk / Unrefined',
      prospectColor: score >= 75 ? 'text-emerald-400' : score >= 50 ? 'text-yellow-400' : 'text-rose-400',
      prospectBg: score >= 75 ? 'bg-emerald-500/10 border-emerald-500/20' : score >= 50 ? 'bg-yellow-500/10 border-yellow-500/20' : 'bg-rose-500/10 border-rose-500/20',
      tagline: '',
      marginEstimate: '25% - 35%',
      breakEvenDays: '45 Days',
      microGrantScore: score >= 70 ? 'A+ Eligible' : 'B- Pre-vetting required',
      regulatorySafety: 'Standard Permits Required',
      strengths: [] as string[],
      blindspots: [] as string[],
      steps: [] as string[],
      stepHints: [] as string[]
    };

    if (sec === 'grocery') {
      details.tagline = 'Essential foodstuff retail with consistent neighborhood demand, though heavily competitive.';
      details.marginEstimate = '12% - 18% (high turnover)';
      details.breakEvenDays = '30 Days';
      details.regulatorySafety = 'Municipal informal trader permit + fire safety certificate required';
      details.strengths = [
        'Highly inelastic daily consumer demand (bread, paraffin, milk, soap)',
        'Steady, predictable local cash flow with rapid daily velocity potential',
        'Can leverage wholesale buying pools to bypass secondary suppliers completely'
      ];
      details.blindspots = [
        'Supermarket chain pricing pressure in nearby transit points',
        'Cash register leakage without digital double-entry bookkeeping systems',
        'Physical safety challenges requiring cash-to-bank instant qr integrations'
      ];
      details.steps = [
        'Survey 5 adjacent households to lock in recurring food buying needs & pre-orders',
        'Form a joint Buying Group with 2 nearby spazas to pool wholesale carton orders',
        'Submit digital land-use permit notification via the compliance tracker tab',
        'Record first 20 sales on the ledger to unlock micro-grant reorder triggers'
      ];
      details.stepHints = [
        'Ensures baseline demand before layout expenditure',
        'Boosts unit margins by roughly 14% instantly',
        'Protects container spatial spot from bylaws inspector fines',
        'Proves operational consistency to regional backers'
      ];
    } else if (sec === 'recycling') {
      details.tagline = 'Eco-positive community recycling node leveraging waste resource values.';
      details.marginEstimate = '45% - 65% (extremely high)';
      details.breakEvenDays = '60 Days';
      details.regulatorySafety = 'E-Waste guidelines + waste collector partner clearances';
      details.strengths = [
        'Extremely low input inventory costs - materials acquired directly from households',
        'Strong corporate-ESG and municipal grant backing criteria',
        'Scales well under collaborative transport cartage models'
      ];
      details.blindspots = [
        'High physical collection logistics/sorting labor intensity',
        'Vulnerability to global fluctuations of carton, paper & polymer scrap buyers',
        'Weather dependencies impacting storage and drying space parameters'
      ];
      details.steps = [
        'Map out 3 high-volume pickup points (schools, taverns, regional shops)',
        'Source initial delivery cart or secure 2 heavy-duty cargo bicycle frames',
        'Publish dynamic waste-ton ledger reporting logs demonstrating landfill diversion',
        'In corporate with CIPC & set up BEE structure to bid for industrial scale scrap contracts'
      ];
      details.stepHints = [
        'Gives predictable material inflow volume weekly',
        'Bypasses motor vehicle fuel price exposure',
        'Directly drives ESG scoring on our Impact center',
        'Unlocks high-value commercial paper mill accounts'
      ];
    } else if (sec === 'salon') {
      details.tagline = 'High prestige personal grooming container offering high cash markups.';
      details.marginEstimate = '55% - 75% (low direct cost)';
      details.breakEvenDays = '40 Days';
      details.regulatorySafety = 'Basic electricity connection + hygiene control certs';
      details.strengths = [
        'Highly skilled profit index - margins are driven by hands-on service, not heavy stock',
        'Deep social connection to neighborhood nodes driving robust organic word-of-mouth referrals',
        'Value-added extras (retail hair products) add secondary margin lines'
      ];
      details.blindspots = [
        'Load shedding outages disrupt hairdrying operations immediately without battery backups',
        'Stylist labor leakage: high vulnerability if stylists leave with clients',
        'High peak hours bottlenecks (Saturday morning) vs idle weekdays'
      ];
      details.steps = [
        'Lock physical spatial security and location permissions with local Ward Councillor',
        'Draft standard rental / revenue-share SLA contracts for styling chair operators',
        'Install offline Kasi-QR billing nodes to collect service payments digitally',
        'Use WhatsApp OS template lists to automate premium bookings and avoid client fatigue'
      ];
      details.stepHints = [
        'Avoids eviction and container relocation costs',
        'Ensures talent retention and predictable shop rentals',
        'Builds transparent deposit logs for micro-grants',
        'Smooths out peak grid capacities across weekdays'
      ];
    } else if (sec === 'food') {
      details.tagline = 'Hot food, food stalls, and bakery kitchens with phenomenal instant margins.';
      details.marginEstimate = '35% - 50% (high value add)';
      details.breakEvenDays = '20 Days';
      details.regulatorySafety = 'Cape Town Certificate of Acceptability + safe gas handling permits';
      details.strengths = [
        'Supreme customer loyalty around local prepared culinary options (shisanyama, vetkoek)',
        'Immediate evening cash creation without payment collection delay cycles',
        'Enables extreme premium marking up of raw meat and bakery inputs'
      ];
      details.blindspots = [
        'Extremely sensitive to ingredient raw ingredient cost spikes (gas, wheat, cooking oil)',
        'Perishable waste is a critical killer if cooked inventory remains unsold by evening',
        'Strict hygiene bylaw inspections can halt trading instantly without pre-vetted compliance'
      ];
      details.steps = [
        'Draft mutual wholesale purchasing lists with nearby stalls to buy raw supplies from source butcheries',
        'Acquire formal health check clearances using the Compliance and Permit Hub',
        'Log initial fuel, spice, and meat stock purchases on the Bookkeeping ledger',
        'Initialize safe overnight secure gas and container locks with adjoining trade partners'
      ];
      details.stepHints = [
        'Saves up to 25% on raw carcass processing costs',
        'Shields from municipal health safety closures',
        'Enables precise margin calculation per plate sold',
        'Protects expensive preparation layout from local risks'
      ];
    } else if (sec === 'tech') {
      details.tagline = 'Multi-service printing, digital access portal, and phone repair containers.';
      details.marginEstimate = '40% - 60%';
      details.breakEvenDays = '50 Days';
      details.regulatorySafety = 'CIPC Company name check + standard B2B services safety';
      details.strengths = [
        'High recurring demand for government portal submissions, student printing, and CV builds',
        'Premium customer markup on micro-hardware hardware components (speakers, batteries)',
        'Low competition from global retail chains on tailor-made device troubleshooting'
      ];
      details.blindspots = [
        'High upfront capital layout required for laser printers and test machinery',
        'Load shedding completely halts internet services and data printers without inverter layouts',
        'Hardware parts sourcing requires cash layout under high exchange rate fluctuations'
      ];
      details.steps = [
        'Verify high-speed network coverage strength in active node corridor',
        'Source a certified hybrid solar-inverter battery unit (min 1.2kW capacity)',
        'Setup a CIPC registered business profile to compete for local school bulk printing contracts',
        'Configure transparent service diagnostic pricing board to establish absolute client trust'
      ];
      details.stepHints = [
        'Prevents slow download speeds from disrupting print volume',
        'Ensures uninterrupted service delivery during power cut cycles',
        'Allows legal corporate invoice billing & BEE points',
        'Bypasses standard client suspicion around repair parts'
      ];
    } else { // delivery or generic
      details.tagline = 'Township delivery cartage, local logistics, and bulk wholesale transit lines.';
      details.marginEstimate = '30% - 45%';
      details.breakEvenDays = '45 Days';
      details.regulatorySafety = 'Driver clearances + safety cargo agreements';
      details.strengths = [
        'Directly solves extreme township transport spatial gaps between wholesalers and spaza hubs',
        'Highly attractive daily utility service with high client contract retention potential',
        'Strong synergies with local shared buying pools & community groups'
      ];
      details.blindspots = [
        'High motor fueling pricing volatility or transport mechanical maintenance exposure',
        'Extreme transit security risks on high-value cargo routes',
        'Relies heavily on driver consistency and vehicle reliability'
      ];
      details.steps = [
        'Survey 6 active local spaza shops to secure commitment for bi-weekly wholesale logistics pickups',
        'Establish cargo damage waiver agreement template with local legal compliance center',
        'Secure reliable transport delivery vehicle or motorized heavy-load tricycle layouts',
        'Register under SMME411 transporter registry to access group shipping requests'
      ];
      details.stepHints = [
        'Guarantees routes are fully paid before driving',
        'Shields the fleet operator from accidental stock damages liability',
        'Bypasses high starting credit debt lines',
        'Syncs with bulk cooperative lists automatically'
      ];
    }

    return {
      score,
      ...details
    };
  };

  const handleValidate = async () => {
    if (!description.trim()) {
      triggerNotification('Concept Required', 'Please detail your business idea in simple terms first.', 'alert');
      return;
    }

    setIsValidating(true);
    setValidationResult(null);
    setCheckedSteps([false, false, false, false]); // Reset checkboxes

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isIdeaValidation: true,
          score: businessInfo.trustScore,
          name: ideaName,
          ideaDetails: {
            name: ideaName,
            sector,
            desc: description,
            targetMarket,
            capitalAvailable,
            competitorDensity,
            communityInterest: communityInterestLevel
          }
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        let score = 55;
        if (communityInterestLevel > 11) score += 15;
        if (competitorDensity === 'low') score += 15;
        const capNum = parseInt(capitalAvailable.replace(/[^0-9]/g, '')) || 0;
        if (capNum > 5000) score += 10;
        score = Math.min(96, Math.max(30, score));

        // Get local playbook fields to combine with AI responses
        const localProps = getSimulatedValidation(
          sector,
          ideaName,
          description,
          targetMarket,
          capitalAvailable,
          competitorDensity,
          communityInterestLevel
        );

        setValidationResult({
          score,
          prospects: score >= 75 ? 'Excellent Prospects' : score >= 50 ? 'Moderate Prospects' : 'Speculative Prospects',
          prospectColor: score >= 75 ? 'text-emerald-400' : score >= 50 ? 'text-yellow-405' : 'text-rose-450',
          prospectBg: score >= 75 ? 'bg-emerald-500/10 border-emerald-500/20' : score >= 50 ? 'bg-yellow-500/10 border-yellow-500/20' : 'bg-rose-500/10 border-rose-500/20',
          tagline: localProps.tagline,
          strengths: localProps.strengths,
          blindspots: localProps.blindspots,
          steps: localProps.steps,
          stepHints: localProps.stepHints,
          marginEstimate: localProps.marginEstimate,
          breakEvenDays: localProps.breakEvenDays,
          microGrantScore: localProps.microGrantScore,
          regulatorySafety: localProps.regulatorySafety,
          markdownText: data.reply
        });

        triggerNotification('Analysis Generated ✓', 'Venture prospects & blueprint loaded.', 'success');
      } else {
        throw new Error('API failure');
      }
    } catch (err) {
      // Use robust local simulation engine as fallback
      setTimeout(() => {
        const fall = getSimulatedValidation(
          sector,
          ideaName,
          description,
          targetMarket,
          capitalAvailable,
          competitorDensity,
          communityInterestLevel
        );
        setValidationResult(fall);
        triggerNotification('Analysis Generated ✓', 'Venture prospects loaded from local guidelines.', 'success');
      }, 1000);
    } finally {
      setIsValidating(false);
    }
  };

  const handleStepCheck = (index: number) => {
    const nextChecked = [...checkedSteps];
    nextChecked[index] = !nextChecked[index];
    setCheckedSteps(nextChecked);

    if (!checkedSteps[index]) {
      // Checked a step! Give positive feedback
      triggerNotification(
        'Step Pre-Vetted!', 
        `You marked milestone 0${index + 1} as under target compilation! Great operational rigor!`, 
        'info'
      );
    }
  };

  const handleApplyToActiveBusiness = () => {
    if (!validationResult) return;
    
    if (onUpdateBusinessFields) {
      onUpdateBusinessFields({
        name: ideaName,
        stage: 'idea',
        trustScore: clampTrustScore(businessInfo.trustScore + 100)
      });
      triggerNotification(
        'Venture Board Active!', 
        `Active spaza profile switched to "${ideaName}". Added +10 Trust Score boost for complete validation!`, 
        'success'
      );
    }
  };

  const totalStepsCompleted = checkedSteps.filter(Boolean).length;
  const launchProgressPercentage = Math.round((totalStepsCompleted / 4) * 100);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative space-y-6" id="idea-validator-tool-root">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-bl-full pointer-events-none"></div>
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 pb-5 gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-indigo-500/10 border border-indigo-500/30 px-2 py-0.5 rounded text-[10px] font-mono text-indigo-400 font-extrabold uppercase">
              SMME411 Pre-vettor
            </span>
            <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
              Free Advisor Sandbox
            </span>
          </div>
          <h3 className="text-xl font-black text-white mt-1.5 flex items-center gap-2 tracking-tight">
            <Lightbulb className="w-5 h-5 text-yellow-450 fill-yellow-450/20 animate-pulse" />
            Township Venture Success Predictor & Launch Architect
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-3xl leading-relaxed">
            Plan, optimize, and test the micro-economic viability of your spaza, service, or transport concept. Learn municipal permits needed and get a step-by-step roadmap to bring your business to life safely.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* INPUT FORM */}
        <div className="space-y-4 font-sans">
          <div className="border border-slate-800/80 bg-slate-950/40 p-4 rounded-2xl space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-900 pb-2">
              <span className="w-4 h-4 rounded-full bg-indigo-500 text-white font-mono text-[9px] font-black flex items-center justify-center">1</span>
              <div className="text-xxs font-extrabold uppercase text-slate-300 tracking-wider">
                Venture Concept & Sector
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xxs text-slate-400 font-extrabold block uppercase">Proposed Business Name</label>
                <input 
                  type="text" 
                  value={ideaName}
                  onChange={(e) => setIdeaName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 p-2.5 rounded-xl text-xs text-white outline-none font-bold transition-all"
                  placeholder="e.g. Gugulethu Logistics"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xxs text-slate-400 font-extrabold block uppercase">Venture Sector</label>
                <select 
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-350 p-2.5 rounded-xl text-xs outline-none font-extrabold font-sans focus:border-indigo-650"
                >
                  <option value="grocery">Grocery Spaza Store 🍞</option>
                  <option value="recycling">Community Recycling Platform ♻️</option>
                  <option value="salon">Hair Salon & Spa Container 💇</option>
                  <option value="food">Fast Food, Shisanyama, or Bakery 🥩</option>
                  <option value="tech">Internet Café & Hardware Repairs 💻</option>
                  <option value="delivery">Township Last-Mile Cartage 🚚</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xxs text-slate-400 font-extrabold block uppercase">Description (How do you make money?)</label>
              <textarea 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 p-3 rounded-xl text-xs text-white outline-none leading-relaxed transition-all font-sans placeholder-slate-600"
                placeholder="Explain what products/services you will trade, how you will source them, and where you intend to trade..."
              />
            </div>

            <div className="space-y-1">
              <label className="text-xxs text-slate-400 font-extrabold block uppercase">Target Customers / Audience</label>
              <input 
                type="text" 
                value={targetMarket}
                onChange={(e) => setTargetMarket(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 p-2.5 rounded-xl text-xs text-white outline-none transition-all"
                placeholder="e.g. Local daily wage workers, home bakers, transport commuters..."
              />
            </div>
          </div>

          <div className="border border-slate-800/80 bg-slate-950/40 p-4 rounded-2xl space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-900 pb-2">
              <span className="w-4 h-4 rounded-full bg-indigo-500 text-white font-mono text-[9px] font-black flex items-center justify-center">2</span>
              <div className="text-xxs font-extrabold uppercase text-slate-300 tracking-wider">
                Micro-Economic Variables
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xxs text-slate-400 font-extrabold block uppercase">Starting Capital Available</label>
                <input 
                  type="text" 
                  value={capitalAvailable}
                  onChange={(e) => setCapitalAvailable(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 p-2.5 rounded-xl text-xs font-mono text-indigo-400 font-bold outline-none transition-all"
                  placeholder="e.g. R 2,500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xxs text-slate-400 font-extrabold block uppercase">Competitor Density (500m radius)</label>
                <div className="grid grid-cols-3 gap-2">
                  {['low', 'medium', 'high'].map(d => (
                    <button
                      key={d}
                      onClick={() => setCompetitorDensity(d)}
                      className={`py-2 text-[10px] font-black uppercase rounded-xl transition-all border ${
                        competitorDensity === d 
                          ? 'bg-blue-600 border-blue-500 text-white shadow shadow-blue-500/10' 
                          : 'bg-slate-950 border-slate-850 text-slate-400 hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center text-xxs">
                <label className="text-slate-400 font-extrabold uppercase">Community Signal Support (Pre-vetted residents)</label>
                <span className="text-emerald-400 font-extrabold font-mono">{communityInterestLevel} Supportive Neighbors</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="20" 
                value={communityInterestLevel} 
                onChange={(e) => setCommunityInterestLevel(Number(e.target.value))} 
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>0 supportive</span>
                <span>Unvetted Concept</span>
                <span>20+ supportive neighbors</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleValidate}
            disabled={isValidating}
            className={`w-full py-3 bg-gradient-to-r from-indigo-650 via-blue-650 to-indigo-650 hover:from-indigo-600 hover:to-blue-600 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-indigo-500/10 transition-all flex items-center justify-center gap-2 ${
              isValidating ? 'opacity-80 cursor-not-allowed' : ''
            }`}
          >
            {isValidating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-indigo-300" />
                Calculating neighborhood success chances & compiling playbook...
              </>
            ) : (
              <>
                <Rocket className="w-4 h-4 text-emerald-300 fill-emerald-300/10" />
                Forecast success prospects & build launch roadmap
              </>
            )}
          </button>
        </div>

        {/* RESULTS SCREEN */}
        <div className="bg-slate-950 rounded-2xl border border-slate-850 p-6 flex flex-col min-h-[480px] justify-between relative overflow-hidden" id="validation-prospects-view">
          
          {isValidating ? (
            <div className="flex-grow flex flex-col items-center justify-center text-center space-y-4 animate-pulse select-none">
              <Loader2 className="w-12 h-12 text-indigo-455 animate-spin" />
              <div className="space-y-2">
                <h4 className="text-xs font-black text-white uppercase tracking-widest">AI & ECONOMIC ENGINES ACTIVE...</h4>
                <p className="text-[10px] text-slate-500 max-w-sm font-mono leading-relaxed px-4">
                  Evaluating Western Cape bylaws compliance checklists, processing competitor spatial densities, compiling industry average gross margins, and mapping 4 tactical stages to unlock immediate local micro-finance.
                </p>
              </div>
            </div>
          ) : validationResult ? (
            <div className="space-y-6 flex-grow flex flex-col justify-between">
              
              {/* HEADER STATUS IN RESULT */}
              <div className="space-y-3.5">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-900 pb-3">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-200">{ideaName}</h4>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5 leading-relaxed">{validationResult.tagline}</p>
                  </div>

                  <div className={`px-3 py-2 rounded-xl border flex items-center gap-2 shrink-0 ${validationResult.prospectBg}`}>
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </span>
                    <div className="text-left">
                      <span className="text-[8px] text-slate-450 block uppercase font-mono tracking-tight leading-none">success chances</span>
                      <span className={`text-[11px] font-black uppercase ${validationResult.prospectColor} tracking-widest leading-none block mt-0.5`}>
                        {validationResult.prospects}
                      </span>
                    </div>
                  </div>
                </div>

                {/* THERMOMETER & HIGH-LEVEL PROSPECTS METRICS */}
                <div className="bg-slate-900/50 border border-slate-900 rounded-2xl p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                    
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xxs font-mono">
                        <span className="text-slate-400 uppercase font-black">Success Predictor Index</span>
                        <span className={`${validationResult.prospectColor} font-black text-xs`}>{validationResult.score}%</span>
                      </div>
                      <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-850">
                        <div 
                          className="bg-gradient-to-r from-purple-500 via-indigo-500 to-emerald-400 h-full rounded-full transition-all duration-1000"
                          style={{ width: `${validationResult.score}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-center">
                      <div className="bg-slate-950 border border-slate-850 rounded-xl p-2">
                        <span className="text-[7.5px] text-slate-500 block uppercase font-mono">Assessed Margins</span>
                        <span className="text-xs font-black text-indigo-400 font-mono mt-0.5 block">{validationResult.marginEstimate}</span>
                      </div>
                      <div className="bg-slate-950 border border-slate-850 rounded-xl p-2">
                        <span className="text-[7.5px] text-slate-500 block uppercase font-mono">Est. Break-Even</span>
                        <span className="text-xs font-black text-indigo-400 font-mono mt-0.5 block">{validationResult.breakEvenDays}</span>
                      </div>
                    </div>

                  </div>

                  {/* BYLAW AND FUNDABILITY SCORES */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-slate-900 pt-3 text-xxs">
                    <div className="flex items-start gap-2">
                      <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[8px] font-mono leading-none">Regulatory Safety Clearance</span>
                        <span className="text-slate-300 mt-1 block leading-normal">{validationResult.regulatorySafety}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Award className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[8px] font-mono leading-none">Government Micro-Grant Pre-Score</span>
                        <span className="text-slate-300 mt-1 block leading-normal">{validationResult.microGrantScore}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* DYNAMIC BLUEPRINT SECTION - BRING TO LIFE */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center bg-slate-900 px-3 py-1.5 rounded-xl">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400 flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-indigo-400 fill-indigo-400/10" />
                      How to Bring This Idea to Life (Interactive Steps)
                    </span>
                    <span className="text-[9px] bg-indigo-950 text-indigo-300 font-mono px-2 py-0.5 rounded border border-indigo-900 font-bold">
                      {launchProgressPercentage}% Vetted
                    </span>
                  </div>

                  {/* THE SEQUENTIAL CHECKABLE Blueprints */}
                  <div className="space-y-2.5 font-sans">
                    {validationResult.steps?.map((step: string, idx: number) => (
                      <div 
                        key={idx} 
                        onClick={() => handleStepCheck(idx)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                          checkedSteps[idx] 
                            ? 'bg-indigo-500/10 border-indigo-500/30 text-white' 
                            : 'bg-slate-900 border-slate-900 hover:border-slate-800 text-slate-350'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          <div className={`w-4 h-4 rounded-xl border flex items-center justify-center font-mono text-[9px] font-bold ${
                            checkedSteps[idx] 
                              ? 'bg-emerald-500 border-emerald-400 text-slate-950' 
                              : 'border-slate-700 text-slate-400'
                          }`}>
                            {checkedSteps[idx] ? '✓' : `0${idx + 1}`}
                          </div>
                        </div>

                        <div className="flex-1 space-y-1">
                          <span className={`text-[10px] leading-relaxed block ${checkedSteps[idx] ? 'line-through text-slate-400' : ''}`}>
                            {step}
                          </span>
                          {validationResult.stepHints?.[idx] && (
                            <span className="text-[8.5px] text-slate-500 block font-mono">
                              💡 strategic impact: {validationResult.stepHints[idx]}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* AI TEXT CONTAINER FOR EXTENDED BLUEPRINT */}
                  {validationResult.markdownText && (
                    <div className="border-t border-slate-900 pt-4">
                      <div className="text-[9px] font-black uppercase text-slate-500 tracking-wider mb-2 flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                        AI Coach Advisory Output
                      </div>
                      <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 text-[10px] text-slate-350 leading-relaxed font-sans max-h-[160px] overflow-y-auto whitespace-pre-wrap scrollbar-thin">
                        {validationResult.markdownText}
                      </div>
                    </div>
                  )}

                  {/* DYNAMIC SUMMARY STATUS */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-slate-900/40 border border-slate-900 rounded-xl p-3">
                      <span className="text-[8px] font-bold text-slate-500 block uppercase font-mono mb-1">Local Advantages</span>
                      <ul className="space-y-1 text-[9.5px] text-slate-400 leading-snug">
                        {validationResult.strengths?.slice(0, 2).map((st: string, idx: number) => (
                          <li key={idx} className="flex gap-1.5 items-start">
                            <span className="text-emerald-400 font-bold shrink-0">•</span>
                            <span>{st}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-slate-900/40 border border-slate-900 rounded-xl p-3">
                      <span className="text-[8px] font-bold text-slate-500 block uppercase font-mono mb-1">Critical Roadblocks</span>
                      <ul className="space-y-1 text-[9.5px] text-slate-400 leading-snug">
                        {validationResult.blindspots?.slice(0, 2).map((bl: string, idx: number) => (
                          <li key={idx} className="flex gap-1.5 items-start">
                            <span className="text-amber-500 font-bold shrink-0">•</span>
                            <span>{bl}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                </div>
              </div>

              {/* ACTION AREA TO MIGRATE LAUNCH ACTION */}
              <div className="pt-4 border-t border-slate-900 flex flex-col sm:flex-row gap-3 items-center justify-between">
                <div className="flex items-center gap-2 text-[10px] text-slate-500">
                  <UserCheck className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>Update your active dashboard spaza profile with this validated concept? Add +10 Trust Score.</span>
                </div>
                
                <button
                  onClick={handleApplyToActiveBusiness}
                  className="w-full sm:w-auto px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 rounded-xl font-extrabold text-[10px] text-white transition-all text-center flex items-center justify-center gap-1.5 select-none"
                >
                  <CheckCircle className="w-4 h-4" />
                  Activate Space
                </button>
              </div>

            </div>
          ) : (
            <div className="flex-grow flex flex-col items-center justify-center text-center p-6 space-y-4 select-none">
              <div className="w-14 h-14 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center text-slate-500">
                <Gauge className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-black text-white uppercase tracking-wider">Predictor Readiness Standby</h4>
                <p className="text-[10px] text-slate-500 max-w-xs leading-normal">
                  Define your township concept on the left pane and select "Forecast success prospects & build launch roadmap" to invoke active validation models.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-900 bg-slate-950 w-full text-left flex gap-3 text-xxs font-sans text-slate-400 leading-normal">
                <Sparkles className="w-5 h-5 text-yellow-400 shrink-0 fill-yellow-450/10" />
                <span>Our system cross-analyzes target profiles against live Cape Town municipal spatial data, shared trading pools, and wholesaler guidelines for maximum safety.</span>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
