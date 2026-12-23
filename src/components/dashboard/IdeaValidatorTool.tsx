// src/components/dashboard/IdeaValidatorTool.tsx
import React, { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { BusinessInfo } from '../../types';
import { api, APIError } from '../../lib/api/APIClient';
import { Card } from '../ui/Card';
import { IdeaInputForm, PRESETS, IdeaPreset, GeneratedIdea } from './idea-validator/IdeaInputForm';
import { ValidationResultsPanel } from './idea-validator/ValidationResultsPanel';
import { BusinessPlanModal } from './idea-validator/BusinessPlanModal';

const SECTOR_LABELS: Record<string, string> = {
  grocery: 'Grocery Spaza Store',
  recycling: 'Community Recycling Platform',
  salon: 'Hair Salon & Spa Container',
  food: 'Fast Food, Shisanyama, or Bakery',
  tech: 'Internet Café & Hardware Repairs',
  delivery: 'Township Last-Mile Cartage',
  general: 'General Township Enterprise'
};

// Rule-based idea seeds used only when AI idea generation isn't configured
// or the request fails -- deliberately generic "angles" rather than
// sector-specific inventions, so the Rule-Based label stays honest about
// what produced them (a template, not real market analysis).
const IDEA_ANGLES: Array<{ angle: string; oneLiner: (sectorLabel: string) => string; description: (sectorLabel: string, target: string) => string; marginRange: string }> = [
  {
    angle: 'Bulk Buying Co-op',
    oneLiner: (s) => `Pool orders with 2-3 nearby traders to unlock wholesale pricing in the ${s.toLowerCase()} space.`,
    description: (s, t) => `A ${s.toLowerCase()} venture that starts by forming a small buying co-op with neighboring traders to hit wholesale minimum order quantities, passing some of the savings on to ${t || 'local customers'} while keeping a healthy margin.`,
    marginRange: '20% - 30%'
  },
  {
    angle: 'Mobile / Delivery-First',
    oneLiner: (s) => `Skip the fixed storefront -- take the ${s.toLowerCase()} offering directly to customers on foot, bike, or WhatsApp order.`,
    description: (s, t) => `A low-overhead ${s.toLowerCase()} concept built around mobile delivery and WhatsApp ordering rather than a fixed container, reducing rent exposure while reaching ${t || 'local customers'} directly.`,
    marginRange: '25% - 40%'
  },
  {
    angle: 'Low-Capital Bootstrap',
    oneLiner: (s) => `A stripped-down version of the ${s.toLowerCase()} idea sized to launch on minimal starting capital.`,
    description: (s, t) => `The smallest viable version of a ${s.toLowerCase()} business -- a narrow starting product range and manual processes, aimed at proving demand from ${t || 'local customers'} before reinvesting profit into growth.`,
    marginRange: '15% - 25%'
  },
  {
    angle: 'Niche Specialization',
    oneLiner: (s) => `Narrow the ${s.toLowerCase()} offering to one specialty the nearest competitors don't cover well.`,
    description: (s, t) => `Rather than competing head-on, this ${s.toLowerCase()} venture picks one underserved niche within the category to specialize in, aiming to become the default choice for ${t || 'local customers'} who want exactly that.`,
    marginRange: '30% - 45%'
  }
];

interface IdeaValidatorToolProps {
  businessInfo: BusinessInfo;
  triggerNotification: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onUpdateBusinessFields?: (fields: Partial<BusinessInfo>) => void;
}

// This component used to be ~1878 lines with the input form, the 3-tab
// results panel, and the business plan modal all inlined -- flagged in
// the duplication/size audit as too large to navigate or review
// safely. Split into src/components/dashboard/idea-validator/* (pure
// presentation); every piece of scoring/plan-generation logic and
// every real API call stays here, the only place that owns this
// component's data flow.
export default function IdeaValidatorTool({
  businessInfo,
  triggerNotification,
  onUpdateBusinessFields
}: IdeaValidatorToolProps) {
  // Setup inputs -- left blank rather than pre-filled with a specific,
  // realistic-looking sample idea ("Khayelitsha Eco-Recycling Hub"), which
  // a user could previously click "Forecast" on unedited and get a
  // "validated business plan" for a venture that was never actually
  // theirs. The PRESETS templates (idea-validator/IdeaInputForm.tsx) are
  // the explicit, opt-in way to load example content.
  const [ideaName, setIdeaName] = useState('');
  const [sector, setSector] = useState('grocery');
  const [description, setDescription] = useState('');
  const [targetMarket, setTargetMarket] = useState('');
  const [capitalAvailable, setCapitalAvailable] = useState('');
  const [competitorDensity, setCompetitorDensity] = useState('low'); // low, medium, high
  const [communityInterestLevel, setCommunityInterestLevel] = useState(0); // slider 0-20

  // Refined & Enhanced States
  const [unitSellingPrice, setUnitSellingPrice] = useState('');
  const [unitCostPrice, setUnitCostPrice] = useState('');
  const [strategicFocus, setStrategicFocus] = useState('standard'); // standard, solar, lowCapital, cooperative

  // App state
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<any | null>(null);

  // Completed playbook checkpoints inside the visual tool
  const [checkedSteps, setCheckedSteps] = useState<boolean[]>([false, false, false, false]);

  const [resultsTab, setResultsTab] = useState<'blueprint' | 'financials' | 'swot'>('blueprint');
  const [monthlySalesVolumeAdjusted, setMonthlySalesVolumeAdjusted] = useState<number | null>(null);

  // Idea Generation ("Generate Ideas For Me") states -- a separate flow
  // from handleValidate above: this one proposes candidate ideas instead
  // of analyzing one the user already wrote.
  const [showIdeaGenerator, setShowIdeaGenerator] = useState(false);
  const [isGeneratingIdeas, setIsGeneratingIdeas] = useState(false);
  const [generatedIdeas, setGeneratedIdeas] = useState<GeneratedIdea[] | null>(null);
  const [ideaGenerationSource, setIdeaGenerationSource] = useState<'ai' | 'heuristic' | null>(null);

  // Business Plan Modal & Multi-format Export States
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [copiedPitch, setCopiedPitch] = useState(false);

  const handleApplyPreset = (preset: IdeaPreset) => {
    setIdeaName(preset.ideaName);
    setSector(preset.sector);
    setDescription(preset.description);
    setTargetMarket(preset.targetMarket);
    setCapitalAvailable(preset.capitalAvailable);
    setCompetitorDensity(preset.competitorDensity);
    setCommunityInterestLevel(preset.communityInterestLevel);
    setUnitSellingPrice(preset.unitSellingPrice);
    setUnitCostPrice(preset.unitCostPrice);
    setStrategicFocus(preset.strategicFocus);
    setResultsTab('blueprint');
    setMonthlySalesVolumeAdjusted(null);
    triggerNotification('Template Loaded ✓', `Venture structure for "${preset.name}" populated!`, 'info');
  };

  // Fallback engine built-in for offline or missing API keys
  const getSimulatedValidation = (
    sec: string,
    name: string,
    desc: string,
    target: string,
    cap: string,
    comp: string,
    interest: number,
    sellPrice?: string,
    costPrice?: string,
    focus?: string
  ) => {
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

    if (focus === 'solar') score += 5; // Bonus for load-shedding proofing
    if (focus === 'lowCapital' && cleanCap < 2000) score += 10; // Bonus for good bootstrap alignment
    if (focus === 'cooperative') score += 8; // Bonus for collaborative supply chain

    score = Math.min(98, Math.max(25, score));

    // Calculate dynamic profit margin and breakeven based on actual user pricing entries
    const sellNum = parseFloat(sellPrice || '0') || 0;
    const costNum = parseFloat(costPrice || '0') || 0;
    const computedMargin = sellNum > 0 ? Math.round(((sellNum - costNum) / sellNum) * 100) : 30;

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
      stepHints: [] as string[],
      subScores: {
        demand: Math.min(100, Math.max(20, Math.round(interest * 4.5 + (comp === 'low' ? 25 : comp === 'medium' ? 10 : -10)))),
        unitEconomics: Math.min(100, Math.max(15, Math.round(computedMargin * 1.2))),
        regulatorySafety: Math.min(100, Math.max(30, Math.round(score * 0.9 + (focus === 'solar' ? 10 : 0)))),
        grantReadiness: Math.min(100, Math.max(25, Math.round(score * 0.95 + (focus === 'cooperative' ? 10 : 0))))
      }
    };

    if (sellNum > 0) {
      details.marginEstimate = `${computedMargin}% (computed margin)`;

      const profitPerUnit = Math.max(1, sellNum - costNum);
      const estimatedDailySales = Math.max(3, Math.min(40, Math.round(interest * 1.2)));
      const dailyProfit = profitPerUnit * estimatedDailySales;
      const computedBreakEvenDays = dailyProfit > 0 ? Math.ceil(cleanCap / dailyProfit) : 45;
      details.breakEvenDays = `${Math.min(365, Math.max(5, computedBreakEvenDays))} Days`;
    }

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

  // Builds the score/prospects UI fields shared by both the real AI result
  // and the local heuristic fallback, so there's exactly one scoring
  // presentation instead of two independently-drifted copies.
  const buildProspectFields = (score: number) => ({
    score,
    prospects: score >= 75 ? 'Excellent Prospects' : score >= 50 ? 'Moderate Prospects' : 'Speculative Prospects',
    prospectColor: score >= 75 ? 'text-emerald-400' : score >= 50 ? 'text-yellow-400' : 'text-rose-400',
    prospectBg: score >= 75 ? 'bg-emerald-500/10 border-emerald-500/20' : score >= 50 ? 'bg-yellow-500/10 border-yellow-500/20' : 'bg-rose-500/10 border-rose-500/20'
  });

  const handleValidate = async () => {
    if (!description.trim()) {
      triggerNotification('Concept Required', 'Please detail your business idea in simple terms first.', 'alert');
      return;
    }

    setIsValidating(true);
    setValidationResult(null);
    setCheckedSteps([false, false, false, false]); // Reset checkboxes
    setResultsTab('blueprint');
    setMonthlySalesVolumeAdjusted(null);

    try {
      // Routed through the shared `api` client rather than a raw fetch() --
      // the raw call here previously sent no Authorization header at all,
      // so against the real backend (which requires a bearer token on this
      // route) it silently 401'd on every single request and fell back to
      // the rule-based estimate even when Gemini was fully configured.
      const data = await api.post<any>('/ideas/validate', {
        ideaName,
        sector,
        description,
        targetMarket,
        capitalAvailable,
        competitorDensity,
        communityInterestLevel,
        unitSellingPrice,
        unitCostPrice,
        strategicFocus
      });

      if (data.success) {
        // Real, per-idea Gemini analysis -- grounded in the actual
        // description, not a generic per-sector template.
        setValidationResult({
          ...buildProspectFields(data.score),
          tagline: data.tagline,
          strengths: data.strengths,
          blindspots: data.blindspots,
          steps: data.steps,
          stepHints: data.stepHints,
          marginEstimate: data.marginEstimate,
          breakEvenDays: data.breakEvenDays,
          microGrantScore: data.microGrantScore,
          regulatorySafety: data.regulatorySafety,
          markdownText: data.advisoryText,
          analysisSource: 'ai' as const
        });
        triggerNotification('AI Analysis Generated ✓', 'Venture prospects & blueprint analyzed from your actual description.', 'success');
      } else {
        throw new Error(data.error || 'AI analysis failed');
      }
    } catch (err) {
      // Either AI isn't configured for this deployment (503, configured:false)
      // or a genuine failure (network/timeout/auth) -- either way, fall back
      // to the local heuristic so the user isn't blocked, but label it
      // honestly as an estimate rather than the AI result they asked for.
      const isNotConfigured = err instanceof APIError && (() => {
        try { return JSON.parse(err.message)?.configured === false; } catch { return false; }
      })();
      const fall = getSimulatedValidation(sector, ideaName, description, targetMarket, capitalAvailable, competitorDensity, communityInterestLevel, unitSellingPrice, unitCostPrice, strategicFocus);
      setValidationResult({ ...fall, analysisSource: 'heuristic' as const });
      triggerNotification(
        'Rule-Based Estimate Loaded',
        isNotConfigured
          ? 'AI analysis is not configured for this deployment -- showing a generic sector-based estimate instead.'
          : 'Could not reach the AI analysis service -- showing a generic sector-based estimate instead.',
        isNotConfigured ? 'info' : 'alert'
      );
    } finally {
      setIsValidating(false);
    }
  };

  // Deterministic, honestly-labeled fallback for idea generation when AI
  // isn't configured or the request fails -- builds 4 angle-based
  // suggestions from IDEA_ANGLES rather than inventing sector-specific
  // facts it can't back up.
  const getHeuristicIdeas = (sec: string, target: string, capital: string): GeneratedIdea[] => {
    const sectorLabel = SECTOR_LABELS[sec] || SECTOR_LABELS.general;
    return IDEA_ANGLES.map((a) => ({
      name: `${sectorLabel.split(' ')[0]} ${a.angle}`,
      sector: sec,
      oneLiner: a.oneLiner(sectorLabel),
      description: a.description(sectorLabel, target),
      estimatedCapital: capital || 'Depends on scale -- start small and reinvest',
      estimatedMargin: a.marginRange,
      whyItFits: `A ${a.angle.toLowerCase()} approach to ${sectorLabel.toLowerCase()}, sized to the capital and market you specified.`
    }));
  };

  const handleGenerateIdeas = async () => {
    setIsGeneratingIdeas(true);
    setGeneratedIdeas(null);
    setIdeaGenerationSource(null);

    try {
      const data = await api.post<any>('/ideas/generate', { sector, targetMarket, capitalAvailable });
      if (data.success && Array.isArray(data.ideas) && data.ideas.length > 0) {
        setGeneratedIdeas(data.ideas);
        setIdeaGenerationSource('ai');
        triggerNotification('Ideas Generated ✓', 'Gemini proposed 4 venture concepts matching your sector and capital.', 'success');
      } else {
        throw new Error(data.error || 'Idea generation failed');
      }
    } catch (err) {
      const isNotConfigured = err instanceof APIError && (() => {
        try { return JSON.parse(err.message)?.configured === false; } catch { return false; }
      })();
      setGeneratedIdeas(getHeuristicIdeas(sector, targetMarket, capitalAvailable));
      setIdeaGenerationSource('heuristic');
      triggerNotification(
        'Rule-Based Suggestions Loaded',
        isNotConfigured
          ? 'AI idea generation is not configured for this deployment -- showing generic template angles instead.'
          : 'Could not reach the AI idea generation service -- showing generic template angles instead.',
        isNotConfigured ? 'info' : 'alert'
      );
    } finally {
      setIsGeneratingIdeas(false);
    }
  };

  const handleUseGeneratedIdea = (idea: GeneratedIdea) => {
    setIdeaName(idea.name);
    setSector(idea.sector);
    setDescription(idea.description);
    setShowIdeaGenerator(false);
    setGeneratedIdeas(null);
    triggerNotification('Idea Loaded ✓', `"${idea.name}" has been loaded into the form below -- review and adjust before forecasting.`, 'info');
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
        stage: 'idea'
      });
      triggerNotification(
        'Venture Board Active!',
        `Active spaza profile switched to "${ideaName}".`,
        'success'
      );
    }
  };

  const generatePlanContent = () => {
    if (!validationResult) return { textContent: '', mdContent: '', pitchSummary: '' };

    const dailyTx = monthlySalesVolumeAdjusted !== null
      ? monthlySalesVolumeAdjusted
      : Math.max(5, Math.round(communityInterestLevel * 1.5));

    const sellNum = parseFloat(unitSellingPrice) || 0;
    const costNum = parseFloat(unitCostPrice) || 0;
    const capNum = parseInt(capitalAvailable.replace(/[^0-9]/g, '')) || 0;

    const monthlyRev = dailyTx * sellNum * 30;
    const monthlyCOGS = dailyTx * costNum * 30;
    const overhead = strategicFocus === 'solar' ? 150 : strategicFocus === 'lowCapital' ? 150 : strategicFocus === 'cooperative' ? 200 : 400;
    const monthlyNetProfit = Math.max(0, (monthlyRev - monthlyCOGS) - overhead);
    const m1Cash = capNum + monthlyNetProfit;
    const m2Cash = capNum + (monthlyNetProfit * 2);
    const m3Cash = capNum + (monthlyNetProfit * 3);
    const paybackDays = monthlyNetProfit > 0 ? Math.round(capNum / (monthlyNetProfit / 30)) : 0;
    const roiPercentage = capNum > 0 ? Math.round(((monthlyNetProfit * 3) / capNum) * 100) : 0;

    let textContent = `=====================================================================
          ${ideaName.toUpperCase()} - FORMAL BUSINESS PLAN & PLAYBOOK
=====================================================================
SECTOR: ${sector.toUpperCase()}
STRATEGIC DIRECTION: ${strategicFocus.toUpperCase()}
COMPILED ON: ${new Date().toLocaleDateString()}
ANALYSIS SOURCE: ${validationResult.analysisSource === 'ai' ? 'AI Analysis (Gemini, grounded in your description)' : 'Rule-Based Estimate (generic sector template -- AI analysis unavailable)'}
REGULATORY STATUS: ${validationResult.regulatorySafety}
FUNDABILITY RATING: ${validationResult.score}/100
GOVERNMENT GRANT PRE-SCORE: ${validationResult.microGrantScore}

=====================================================================
1. EXECUTIVE SUMMARY & MICRO-ECONOMIC PROFILE
=====================================================================
Business Idea Name:  ${ideaName}
Core Sector:         ${sector}
Strategic Mandate:   ${strategicFocus === 'standard' ? 'Standard Balanced Setup' : strategicFocus === 'solar' ? 'Load-shedding Proofed (Solar Hybrid)' : strategicFocus === 'lowCapital' ? 'Extreme Bootstrapped Structure' : 'Cooperative/Bulk Logistics Pool'}
Target Audience:     ${targetMarket}
Competitor Density:  ${competitorDensity.toUpperCase()}
Pre-Vetted Traction: ${communityInterestLevel} Supportive Neighbors/Prospects

Venture Prognosis:
"${validationResult.tagline}"

=====================================================================
2. DYNAMIC 3-MONTH FINANCIAL & CASH FLOW PROJECTIONS
=====================================================================
Target Daily Sales:      ${dailyTx} Transactions
Unit Retail Price:       R ${sellNum.toFixed(2)}
Unit Cost Price:         R ${costNum.toFixed(2)}
Gross Profit per Unit:   R ${(sellNum - costNum).toFixed(2)}
Projected Unit Margin:   ${sellNum > 0 ? Math.round(((sellNum - costNum) / sellNum) * 100) : 0}%

Monthly Operational Overhead: R ${overhead.toFixed(2)}
Est. Monthly Revenue:         R ${monthlyRev.toLocaleString()}
Est. Monthly Cost of Goods:   R ${monthlyCOGS.toLocaleString()}
Est. Monthly Net Cash Profit: R ${monthlyNetProfit.toLocaleString()}

3-Month Running Cash Balance Runway:
--------------------------------------------------
 * Month 0 (Starting Capital): R ${capNum.toLocaleString()}
 * Month 1 Ending Balance:     R ${m1Cash.toLocaleString()}
 * Month 2 Ending Balance:     R ${m2Cash.toLocaleString()}
 * Month 3 Ending Balance:     R ${m3Cash.toLocaleString()}
--------------------------------------------------
Estimated Capital Payback Period: ${paybackDays > 0 ? `${paybackDays} Days` : 'Immediate/Unknown'}
90-Day Return on Investment (ROI): ${roiPercentage}%

=====================================================================
3. FOUR-QUADRANT SWOT STRATEGIC MATRIX
=====================================================================
[STRENGTHS (S)]
 - ${validationResult.strengths?.[0] || 'Local advantage in hands-on delivery.'}
 - High regional demand with ${communityInterestLevel} pre-committed neighbors.
 - Optimized ${strategicFocus} capital structure.

[WEAKNESSES (W)]
 - ${validationResult.blindspots?.[0] || 'Susceptible to initial cash flows.'}
 - Restricted starting cash of ${capitalAvailable} limits stock leverage.
 - Operational and labor capacity constraints.

[OPPORTUNITIES (O)]
 - SEDA and SEFA micro-grant pre-score indicates high micro-funding potential.
 - Bulk-buying cooperative logistics pool savings up to 25%.
 - ${strategicFocus === 'solar' ? 'Trading seamlessly through load-shedding.' : 'Fast-velocity micro-cash turns.'}

[THREATS (T)]
 - ${validationResult.blindspots?.[1] || 'Supplier pricing index increases.'}
 - Competitor encroachment under ${competitorDensity} density parameters.
 - Inflationary wholesale pricing spikes.

=====================================================================
4. TACTICAL LAUNCH STEPS & ACTION PLAN
=====================================================================
${validationResult.steps?.map((step: string, idx: number) => `[Stage 0${idx + 1}] ${step}
   * Strategic Benefit: ${validationResult.stepHints?.[idx] || 'N/A'}`).join('\n\n')}

=====================================================================
5. AI COACH SPECIALIST ADVISORY
=====================================================================
${validationResult.markdownText || (validationResult.analysisSource === 'ai' ? 'No extended coach feedback requested yet.' : 'Not available -- this plan used the rule-based estimate, which does not include AI coach commentary.')}

---------------------------------------------------------------------
Disclaimer: Generated automatically by the SMME411 Venture Prediction Sandbox.
Real financial outcomes may vary depending on local execution speed.
=====================================================================`;

    let mdContent = `# ${ideaName} - Business Plan & Launch Playbook
**Sector:** ${sector.toUpperCase()} | **Fundability Score:** ${validationResult.score}/100 | **Grant Qualification:** ${validationResult.microGrantScore}
**Analysis Source:** ${validationResult.analysisSource === 'ai' ? 'AI Analysis (Gemini, grounded in your description)' : 'Rule-Based Estimate (generic sector template -- AI analysis unavailable)'}

## 1. Executive Summary
- **Business Idea:** ${ideaName}
- **Target Audience:** ${targetMarket}
- **Strategic Direction:** ${strategicFocus}
- **Venture Prognosis:** ${validationResult.tagline}

## 2. Dynamic 3-Month Financial Projections
- **Target Daily Sales:** ${dailyTx} units
- **Unit Retail Price:** R ${sellNum.toFixed(2)}
- **Monthly Projected Revenue:** R ${monthlyRev.toLocaleString()}
- **Monthly Net Cash Profit:** R ${monthlyNetProfit.toLocaleString()}
- **90-Day ROI Yield:** ${roiPercentage}%

## 3. SWOT Strategic Matrix
### Strengths & Opportunities
- ${validationResult.strengths?.[0] || 'Strong local demand'}
- High community pre-vetting (${communityInterestLevel} neighbors)

### Weaknesses & Threats
- ${validationResult.blindspots?.[0] || 'Capital leverage limits'}

## 4. Tactical Launch Steps
${validationResult.steps?.map((s: string, i: number) => `${i + 1}. **${s}** (${validationResult.stepHints?.[i] || ''})`).join('\n')}
`;

    let pitchSummary = `🚀 *${ideaName.toUpperCase()} - EXECUTIVE PITCH SUMMARY*
📍 Sector: ${sector.toUpperCase()} (${targetMarket})
📊 Fundability Score: ${validationResult.score}/100 | SEDA Grant Status: ${validationResult.microGrantScore}
💰 Projected Monthly Revenue: R${monthlyRev.toLocaleString()} (Est. Net Profit: R${monthlyNetProfit.toLocaleString()}/mo)
📈 90-Day ROI: ${roiPercentage}% | Payback: ${paybackDays} Days
🤝 Pre-Vetted Community Signal: ${communityInterestLevel} Supportive Neighbors

Generated via SMME411 Pre-vettor Sandbox`;

    return { textContent, mdContent, pitchSummary };
  };

  const handleDownloadPlaybook = () => {
    const { textContent } = generatePlanContent();
    if (!textContent) return;
    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${ideaName.toLowerCase().replace(/\s+/g, '_')}_business_plan.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerNotification('Business Plan Saved ✓', 'Saved as formatted text document.', 'success');
  };

  const handleDownloadPlaybookMd = () => {
    const { mdContent } = generatePlanContent();
    if (!mdContent) return;
    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${ideaName.toLowerCase().replace(/\s+/g, '_')}_business_plan.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerNotification('Markdown Plan Saved ✓', 'Saved as Markdown report document.', 'success');
  };

  const handleCopyPitchSummary = () => {
    const { pitchSummary } = generatePlanContent();
    if (!pitchSummary) return;
    navigator.clipboard.writeText(pitchSummary);
    setCopiedPitch(true);
    setTimeout(() => setCopiedPitch(false), 2500);
    triggerNotification('Pitch Summary Copied ✓', 'Executive pitch copied to clipboard for WhatsApp or Email.', 'success');
  };

  const handlePrintBusinessPlan = () => {
    window.print();
  };

  const totalStepsCompleted = checkedSteps.filter(Boolean).length;
  const launchProgressPercentage = Math.round((totalStepsCompleted / 4) * 100);

  return (
    <Card radius="3xl" className="shadow-2xl relative space-y-6" id="idea-validator-tool-root">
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
          <h3 className="text-xl font-black text-slate-100 mt-1.5 flex items-center gap-2 tracking-tight">
            <Lightbulb className="w-5 h-5 text-yellow-400 fill-yellow-400/20 animate-pulse" />
            Township Venture Success Predictor & Launch Architect
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-3xl leading-relaxed">
            Plan, optimize, and test the micro-economic viability of your spaza, service, or transport concept. Learn municipal permits needed and get a step-by-step roadmap to bring your business to life safely.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <IdeaInputForm
          ideaName={ideaName} setIdeaName={setIdeaName}
          sector={sector} setSector={setSector}
          description={description} setDescription={setDescription}
          targetMarket={targetMarket} setTargetMarket={setTargetMarket}
          capitalAvailable={capitalAvailable} setCapitalAvailable={setCapitalAvailable}
          competitorDensity={competitorDensity} setCompetitorDensity={setCompetitorDensity}
          communityInterestLevel={communityInterestLevel} setCommunityInterestLevel={setCommunityInterestLevel}
          unitSellingPrice={unitSellingPrice} setUnitSellingPrice={setUnitSellingPrice}
          unitCostPrice={unitCostPrice} setUnitCostPrice={setUnitCostPrice}
          strategicFocus={strategicFocus} setStrategicFocus={setStrategicFocus}
          isValidating={isValidating}
          onApplyPreset={handleApplyPreset}
          showIdeaGenerator={showIdeaGenerator} setShowIdeaGenerator={setShowIdeaGenerator}
          isGeneratingIdeas={isGeneratingIdeas}
          generatedIdeas={generatedIdeas}
          ideaGenerationSource={ideaGenerationSource}
          onGenerateIdeas={handleGenerateIdeas}
          onUseGeneratedIdea={handleUseGeneratedIdea}
          onValidate={handleValidate}
        />

        <ValidationResultsPanel
          isValidating={isValidating}
          validationResult={validationResult}
          ideaName={ideaName}
          resultsTab={resultsTab}
          setResultsTab={setResultsTab}
          checkedSteps={checkedSteps}
          onStepCheck={handleStepCheck}
          launchProgressPercentage={launchProgressPercentage}
          communityInterestLevel={communityInterestLevel}
          monthlySalesVolumeAdjusted={monthlySalesVolumeAdjusted}
          setMonthlySalesVolumeAdjusted={setMonthlySalesVolumeAdjusted}
          unitSellingPrice={unitSellingPrice}
          unitCostPrice={unitCostPrice}
          capitalAvailable={capitalAvailable}
          strategicFocus={strategicFocus}
          competitorDensity={competitorDensity}
          onPreviewPlan={() => setShowPlanModal(true)}
          onDownloadPlaybook={handleDownloadPlaybook}
          onApplyToActiveBusiness={handleApplyToActiveBusiness}
        />
      </div>

      <BusinessPlanModal
        isOpen={showPlanModal && !!validationResult}
        onClose={() => setShowPlanModal(false)}
        ideaName={ideaName}
        sector={sector}
        targetMarket={targetMarket}
        strategicFocus={strategicFocus}
        unitSellingPrice={unitSellingPrice}
        unitCostPrice={unitCostPrice}
        capitalAvailable={capitalAvailable}
        validationResult={validationResult}
        copiedPitch={copiedPitch}
        onCopyPitch={handleCopyPitchSummary}
        onDownloadTxt={handleDownloadPlaybook}
        onDownloadMd={handleDownloadPlaybookMd}
        onPrint={handlePrintBusinessPlan}
      />
    </Card>
  );
}
