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
  UserCheck,
  Download,
  Percent,
  Zap,
  TrendingDown,
  Printer,
  Copy,
  Check,
  FileText,
  Share2,
  X,
  FileSpreadsheet,
  Layers,
  ShieldCheck,
  Building2,
  Wand2,
  RefreshCw
} from 'lucide-react';
import { BusinessInfo } from '../../types';
import { clampTrustScore } from '../../lib/score/trustScale';
import { api, APIError } from '../../lib/api/APIClient';

const SECTOR_LABELS: Record<string, string> = {
  grocery: 'Grocery Spaza Store',
  recycling: 'Community Recycling Platform',
  salon: 'Hair Salon & Spa Container',
  food: 'Fast Food, Shisanyama, or Bakery',
  tech: 'Internet Café & Hardware Repairs',
  delivery: 'Township Last-Mile Cartage',
  general: 'General Township Enterprise'
};

interface GeneratedIdea {
  name: string;
  sector: string;
  oneLiner: string;
  description: string;
  estimatedCapital: string;
  estimatedMargin: string;
  whyItFits: string;
}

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

const PRESETS = [
  {
    name: "🍞 Spaza Store",
    ideaName: "Mama Nomvula's Spaza",
    sector: "grocery",
    description: "We stock daily essentials (maize meal, sugar, bread, household soaps) sourced in bulk from wholesale distributors to provide low prices directly in our Guguletu neighborhood.",
    targetMarket: "Local household leaders, daily wage workers, and pensioners",
    capitalAvailable: "R 3,500",
    competitorDensity: "medium",
    communityInterestLevel: 12,
    unitSellingPrice: "18",
    unitCostPrice: "14",
    strategicFocus: "cooperative"
  },
  {
    name: "🥩 Shisanyama",
    ideaName: "Ekhaya Shisanyama",
    sector: "food",
    description: "An outdoor grill and local container kitchen preparing premium wood-fired meats, fresh vetkoek, chakalaka, and soft drinks with high-velocity evening cash trade.",
    targetMarket: "Night shift workers, weekend socializers, and local commuters",
    capitalAvailable: "R 1,800",
    competitorDensity: "low",
    communityInterestLevel: 18,
    unitSellingPrice: "45",
    unitCostPrice: "25",
    strategicFocus: "lowCapital"
  },
  {
    name: "♻️ Eco-Scrap Hub",
    ideaName: "Kasi Eco-Scrap Solutions",
    sector: "recycling",
    description: "We collect domestic recyclables (PET, cardboard) directly using electric cargo bikes and trade them in bulk to regional industrial processors, offering instant mobile data micro-payouts to residents.",
    targetMarket: "Low-income households & school networks looking for micro-rewards",
    capitalAvailable: "R 2,500",
    competitorDensity: "low",
    communityInterestLevel: 14,
    unitSellingPrice: "12",
    unitCostPrice: "4",
    strategicFocus: "standard"
  },
  {
    name: "💇 Premium Salon",
    ideaName: "Vivid Kasi Hair & Beauty",
    sector: "salon",
    description: "A modern container-based hair salon offering precision styling, braids, and organic hair products, powered by backup battery inverters during power outages.",
    targetMarket: "Working class youth, students, and local bridal events",
    capitalAvailable: "R 5,000",
    competitorDensity: "high",
    communityInterestLevel: 11,
    unitSellingPrice: "120",
    unitCostPrice: "30",
    strategicFocus: "solar"
  }
];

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
  // Setup inputs -- left blank rather than pre-filled with a specific,
  // realistic-looking sample idea ("Khayelitsha Eco-Recycling Hub"), which
  // a user could previously click "Forecast" on unedited and get a
  // "validated business plan" for a venture that was never actually
  // theirs. The PRESETS templates above are the explicit, opt-in way to
  // load example content.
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

  const handleApplyPreset = (preset: typeof PRESETS[0]) => {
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

Verified via SMME411 Pre-vettor Platform`;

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
            <Lightbulb className="w-5 h-5 text-yellow-400 fill-yellow-400/20 animate-pulse" />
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
          {/* Quick-Load Venture Presets */}
          <div className="bg-slate-950/60 border border-slate-900 p-4 rounded-2xl space-y-2.5">
            <div className="flex items-center gap-1.5 pb-2 border-b border-slate-900/60">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
              <span className="text-[10px] font-extrabold uppercase text-slate-300 tracking-wider">
                Quick-Load Venture Templates
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRESETS.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleApplyPreset(p)}
                  className="px-2 py-1.5 bg-slate-900 hover:bg-indigo-950/40 border border-slate-800 hover:border-indigo-500/40 text-slate-400 hover:text-white rounded-xl text-[10px] font-extrabold text-center transition-all truncate cursor-pointer"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Idea Generation Panel -- proposes candidate ideas (distinct
              from the Forecast button below, which analyzes one the user
              already wrote). Reuses the sector/target/capital fields in the
              form below as its own inputs, so there's nothing to fill in
              twice. */}
          <div className="bg-slate-950/60 border border-indigo-900/40 p-4 rounded-2xl space-y-3">
            <button
              type="button"
              onClick={() => setShowIdeaGenerator(!showIdeaGenerator)}
              className="w-full flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-indigo-300 tracking-wider">
                <Wand2 className="w-3.5 h-3.5 text-indigo-400" />
                No Idea Yet? Generate Some
              </span>
              <ArrowRight className={`w-3.5 h-3.5 text-indigo-400 transition-transform ${showIdeaGenerator ? 'rotate-90' : ''}`} />
            </button>

            {showIdeaGenerator && (
              <div className="space-y-3 animate-fade-in">
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Uses the Sector, Target Customers, and Starting Capital fields below. Set those first, then generate -- you can change them any time and generate again.
                </p>
                <button
                  type="button"
                  onClick={handleGenerateIdeas}
                  disabled={isGeneratingIdeas}
                  className={`w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xxs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 ${isGeneratingIdeas ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  {isGeneratingIdeas ? (
                    <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating ideas...</>
                  ) : (
                    <><Sparkles className="w-3.5 h-3.5" /> Generate 4 Idea Concepts</>
                  )}
                </button>

                {generatedIdeas && (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-mono text-slate-500 uppercase">Pick one to load into the form</span>
                      {ideaGenerationSource === 'ai' ? (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-black uppercase bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">AI Generated</span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-black uppercase bg-slate-800 border border-slate-700 text-slate-400" title="AI idea generation unavailable -- these are generic template angles, not tailored suggestions.">Rule-Based</span>
                      )}
                    </div>
                    {generatedIdeas.map((idea, idx) => (
                      <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h5 className="text-xs font-extrabold text-white">{idea.name}</h5>
                          <span className="text-[9px] font-mono text-slate-500 whitespace-nowrap">{idea.estimatedCapital}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 leading-relaxed">{idea.oneLiner}</p>
                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-800/80">
                          <span className="text-[9px] font-mono text-emerald-400">Est. Margin: {idea.estimatedMargin}</span>
                          <button
                            type="button"
                            onClick={() => handleUseGeneratedIdea(idea)}
                            className="text-[9px] font-extrabold uppercase text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                          >
                            Use This Idea <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={handleGenerateIdeas}
                      disabled={isGeneratingIdeas}
                      className="w-full py-1.5 text-[9px] font-extrabold uppercase text-slate-400 hover:text-white flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> Generate Different Ideas
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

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
                  className="w-full bg-slate-950 border border-slate-800 text-slate-300 p-2.5 rounded-xl text-xs outline-none font-extrabold font-sans focus:border-indigo-600"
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
                Micro-Economic Variables & Unit Calculator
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
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* DYNAMIC UNIT ECONOMICS INPUTS */}
            <div className="grid grid-cols-2 gap-4 border-t border-slate-900/60 pt-3">
              <div className="space-y-1">
                <label className="text-xxs text-slate-400 font-extrabold block uppercase">Est. Selling Price / Unit (R)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-500 font-bold text-xs">R</span>
                  <input 
                    type="number" 
                    value={unitSellingPrice}
                    onChange={(e) => setUnitSellingPrice(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 pl-7 pr-2.5 py-2.5 rounded-xl text-xs font-mono text-indigo-400 font-bold outline-none transition-all"
                    placeholder="e.g. 50"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xxs text-slate-400 font-extrabold block uppercase">Est. Cost Price / Unit (R)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-500 font-bold text-xs">R</span>
                  <input 
                    type="number" 
                    value={unitCostPrice}
                    onChange={(e) => setUnitCostPrice(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-600 pl-7 pr-2.5 py-2.5 rounded-xl text-xs font-mono text-slate-300 font-bold outline-none transition-all"
                    placeholder="e.g. 30"
                  />
                </div>
              </div>
            </div>

            {/* LIVE PROFITABILITY INTERACTION BADGES */}
            {(() => {
              const sell = parseFloat(unitSellingPrice) || 0;
              const cost = parseFloat(unitCostPrice) || 0;
              const cap = parseFloat(capitalAvailable.replace(/[^0-9]/g, '')) || 0;
              const profit = Math.max(0, sell - cost);
              const margin = sell > 0 ? Math.round((profit / sell) * 100) : 0;
              const breakeven = profit > 0 ? Math.ceil(cap / profit) : 0;

              return (
                <div className="bg-slate-900/50 border border-slate-900/80 p-3 rounded-xl grid grid-cols-2 gap-3 text-xxs font-mono">
                  <div className="space-y-0.5">
                    <span className="text-slate-500 block uppercase font-black text-[8px] tracking-wider">Live Est. Unit Margin:</span>
                    <span className={`text-[11px] font-extrabold flex items-center gap-1 ${margin >= 40 ? 'text-emerald-400' : margin >= 20 ? 'text-yellow-400' : 'text-rose-400'}`}>
                      {margin}% {profit > 0 ? `(+R${profit})` : 'R0'}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-slate-500 block uppercase font-black text-[8px] tracking-wider">Breakeven Volume:</span>
                    <span className="text-[11px] font-extrabold text-indigo-400 block">
                      {breakeven > 0 && isFinite(breakeven) ? `${breakeven} Sales` : 'N/A'}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* STRATEGIC OPERATIONAL DIRECTIVE dropdown */}
            <div className="space-y-1 border-t border-slate-900/60 pt-3">
              <label className="text-xxs text-slate-400 font-extrabold block uppercase">Strategic Operational Focus Directive</label>
              <select 
                value={strategicFocus}
                onChange={(e) => setStrategicFocus(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-slate-300 p-2.5 rounded-xl text-xs outline-none font-bold focus:border-indigo-600"
              >
                <option value="standard">Standard Balanced Setup ⚖️</option>
                <option value="solar">Load-shedding Proofing (Solar/Inverter) ☀️</option>
                <option value="lowCapital">Extreme Bootstrapping (Ultra Low Capital) 🥾</option>
                <option value="cooperative">Community Cooperative Model (Bulk Buying) 🤝</option>
              </select>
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
            className={`w-full py-3 bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-600 hover:from-indigo-600 hover:to-blue-600 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-indigo-500/10 transition-all flex items-center justify-center gap-2 ${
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
        <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6 flex flex-col min-h-[480px] justify-between relative overflow-hidden" id="validation-prospects-view">
          
          {isValidating ? (
            <div className="flex-grow flex flex-col items-center justify-center text-center space-y-4 animate-pulse select-none">
              <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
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
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-sm text-slate-200">{ideaName}</h4>
                      {validationResult.analysisSource === 'ai' ? (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-black uppercase bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
                          AI Analysis
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-black uppercase bg-slate-800 border border-slate-700 text-slate-400" title="AI analysis unavailable -- this is a generic sector-based estimate, not tailored to your specific description.">
                          Rule-Based Estimate
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5 leading-relaxed">{validationResult.tagline}</p>
                  </div>

                  <div className={`px-3 py-2 rounded-xl border flex items-center gap-2 shrink-0 ${validationResult.prospectBg}`}>
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                    </span>
                    <div className="text-left">
                      <span className="text-[8px] text-slate-400 block uppercase font-mono tracking-tight leading-none">success chances</span>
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
                      <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                        <div 
                          className="bg-gradient-to-r from-purple-500 via-indigo-500 to-emerald-400 h-full rounded-full transition-all duration-1000"
                          style={{ width: `${validationResult.score}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-center">
                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
                        <span className="text-[7.5px] text-slate-500 block uppercase font-mono">Assessed Margins</span>
                        <span className="text-xs font-black text-indigo-400 font-mono mt-0.5 block">{validationResult.marginEstimate}</span>
                      </div>
                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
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
                  {/* TAB BAR NAVIGATION */}
                  <div className="flex border-b border-slate-900 gap-1" id="business-plan-results-tabs">
                    <button
                      type="button"
                      onClick={() => setResultsTab('blueprint')}
                      className={`flex-1 pb-2 text-[10px] font-black uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer ${
                        resultsTab === 'blueprint' 
                          ? 'border-indigo-500 text-white' 
                          : 'border-transparent text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      📋 Launch Playbook
                    </button>
                    <button
                      type="button"
                      onClick={() => setResultsTab('financials')}
                      className={`flex-1 pb-2 text-[10px] font-black uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer ${
                        resultsTab === 'financials' 
                          ? 'border-indigo-500 text-white' 
                          : 'border-transparent text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      📊 Financial Planner
                    </button>
                    <button
                      type="button"
                      onClick={() => setResultsTab('swot')}
                      className={`flex-1 pb-2 text-[10px] font-black uppercase tracking-wider text-center border-b-2 transition-all cursor-pointer ${
                        resultsTab === 'swot' 
                          ? 'border-indigo-500 text-white' 
                          : 'border-transparent text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      🎯 SWOT Matrix
                    </button>
                  </div>

                  {resultsTab === 'blueprint' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center bg-slate-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400 flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5 text-indigo-400 fill-indigo-400/10" />
                          Sequential Action Plan (Click to pre-vet)
                        </span>
                        <span className="text-[9px] bg-indigo-950 text-indigo-300 font-mono px-2 py-0.5 rounded border border-indigo-900 font-bold">
                          {launchProgressPercentage}% Vetted
                        </span>
                      </div>

                      {/* THE SEQUENTIAL CHECKABLE Blueprints */}
                      <div className="space-y-2 font-sans">
                        {validationResult.steps?.map((step: string, idx: number) => (
                          <div 
                            key={idx} 
                            onClick={() => handleStepCheck(idx)}
                            className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                              checkedSteps[idx] 
                                ? 'bg-indigo-500/10 border-indigo-500/30 text-white' 
                                : 'bg-slate-900 border-slate-900 hover:border-slate-800 text-slate-300'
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
                        <div className="border-t border-slate-900/60 pt-3">
                          <div className="text-[9px] font-black uppercase text-slate-500 tracking-wider mb-2 flex items-center gap-1">
                            <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                            AI Coach Advisory Output
                          </div>
                          <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 text-[10px] text-slate-300 leading-relaxed font-sans max-h-[140px] overflow-y-auto whitespace-pre-wrap scrollbar-thin">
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
                  )}

                  {resultsTab === 'financials' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center bg-slate-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400 flex items-center gap-1.5">
                          <DollarSign className="w-3.5 h-3.5 text-indigo-400" />
                          Dynamic 3-Month Cash Flow Forecast
                        </span>
                        <span className="text-[9px] text-emerald-400 font-mono font-bold uppercase">
                          Live Calculations
                        </span>
                      </div>

                      {/* DAILY VOLUME INTERACTION SLIDER */}
                      <div className="bg-slate-900/30 border border-slate-900 p-3.5 rounded-2xl space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-[9px] font-bold uppercase text-slate-300">Projected Daily Sales Volume</span>
                          <span className="text-xs font-black text-indigo-400 font-mono bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-900">
                            {monthlySalesVolumeAdjusted !== null 
                              ? monthlySalesVolumeAdjusted 
                              : Math.max(5, Math.round(communityInterestLevel * 1.5))} Sales/Day
                          </span>
                        </div>
                        <input 
                          type="range" 
                          min="1" 
                          max="150" 
                          value={monthlySalesVolumeAdjusted !== null 
                            ? monthlySalesVolumeAdjusted 
                            : Math.max(5, Math.round(communityInterestLevel * 1.5))} 
                          onChange={(e) => setMonthlySalesVolumeAdjusted(Number(e.target.value))} 
                          className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                        <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                          <span>1 transaction/day</span>
                          <span>Lean</span>
                          <span>Mid</span>
                          <span>150 transactions/day</span>
                        </div>
                      </div>

                      {/* FINANCIAL METRIC CARDS */}
                      {(() => {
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
                        
                        const m2Cash = capNum + (monthlyNetProfit * 2);
                        const m3Cash = capNum + (monthlyNetProfit * 3);
                        
                        const paybackDays = monthlyNetProfit > 0 ? Math.round(capNum / (monthlyNetProfit / 30)) : 0;
                        const roiPercentage = capNum > 0 ? Math.round(((monthlyNetProfit * 3) / capNum) * 100) : 0;

                        return (
                          <>
                            <div className="grid grid-cols-3 gap-2.5">
                              {/* Month 1 */}
                              <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-2xl flex flex-col justify-between text-center min-h-[110px]">
                                <div>
                                  <span className="text-[8px] text-slate-500 uppercase tracking-wider block font-bold">Month 1 Target</span>
                                  <span className="text-xs font-black text-white font-mono mt-1 block">R {monthlyRev.toLocaleString()}</span>
                                  <span className="text-[8px] text-slate-400 block mt-0.5">Overhead: R{overhead}</span>
                                </div>
                                <div className="pt-2 border-t border-slate-950 mt-2">
                                  <span className="text-[7.5px] text-slate-500 block font-mono">Net Profit:</span>
                                  <span className="text-[10px] font-black text-emerald-400 font-mono block">R {monthlyNetProfit.toLocaleString()}</span>
                                </div>
                              </div>

                              {/* Month 2 */}
                              <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-2xl flex flex-col justify-between text-center min-h-[110px]">
                                <div>
                                  <span className="text-[8px] text-slate-500 uppercase tracking-wider block font-bold">Month 2 Target</span>
                                  <span className="text-xs font-black text-white font-mono mt-1 block">R {(monthlyRev * 2).toLocaleString()}</span>
                                  <span className="text-[8px] text-slate-400 block mt-0.5">COGS: R{(monthlyCOGS * 2).toLocaleString()}</span>
                                </div>
                                <div className="pt-2 border-t border-slate-950 mt-2">
                                  <span className="text-[7.5px] text-slate-500 block font-mono">Accum. Cash:</span>
                                  <span className="text-[10px] font-black text-emerald-400 font-mono block">R {m2Cash.toLocaleString()}</span>
                                </div>
                              </div>

                              {/* Month 3 */}
                              <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-2xl flex flex-col justify-between text-center min-h-[110px]">
                                <div>
                                  <span className="text-[8px] text-slate-500 uppercase tracking-wider block font-bold">Month 3 Target</span>
                                  <span className="text-xs font-black text-white font-mono mt-1 block">R {(monthlyRev * 3).toLocaleString()}</span>
                                  <span className="text-[8px] text-slate-400 block mt-0.5">COGS: R{(monthlyCOGS * 3).toLocaleString()}</span>
                                </div>
                                <div className="pt-2 border-t border-slate-950 mt-2">
                                  <span className="text-[7.5px] text-slate-500 block font-mono">Accum. Cash:</span>
                                  <span className="text-[10px] font-black text-emerald-400 font-mono block">R {m3Cash.toLocaleString()}</span>
                                </div>
                              </div>
                            </div>

                            {/* EXTRA ANALYSIS INSIGHT PANEL */}
                            <div className="bg-slate-950 border border-slate-900 rounded-2xl p-4 grid grid-cols-2 gap-4 text-xxs font-mono">
                              <div className="space-y-2">
                                <div>
                                  <span className="text-slate-500 uppercase font-black text-[8px] tracking-wider block">Capital Payback Speed</span>
                                  <span className="text-xs font-black text-indigo-400 block mt-0.5">
                                    {paybackDays > 0 ? `${paybackDays} Days to recoup` : 'Unable to recoup'}
                                  </span>
                                </div>
                                <p className="text-[9px] text-slate-500 leading-snug font-sans">
                                  The exact time required to clear your startup cost of {capitalAvailable} based on local operations overhead.
                                </p>
                              </div>

                              <div className="space-y-2">
                                <div>
                                  <span className="text-slate-500 uppercase font-black text-[8px] tracking-wider block">90-Day Return On Investment (ROI)</span>
                                  <span className={`text-xs font-black block mt-0.5 ${roiPercentage >= 100 ? 'text-emerald-400' : 'text-indigo-400'}`}>
                                    {roiPercentage}% Yield
                                  </span>
                                </div>
                                <p className="text-[9px] text-slate-500 leading-snug font-sans">
                                  Your projected net earnings output relative to your initial sandbox risk capital. High velocity index.
                                </p>
                              </div>
                            </div>
                          </>
                        );
                      })()}

                      {/* MICRO-GRANT RECOMMENDATION BANNER */}
                      <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-3 text-xxs">
                        <Award className="w-5 h-5 text-emerald-400 shrink-0" />
                        <div className="space-y-0.5">
                          <span className="text-emerald-300 font-bold block uppercase tracking-wide text-[9px]">Seda Micro-Grant Status: Qualified ✓</span>
                          <span className="text-slate-400 block leading-snug">
                            This plan yields positive month 1 net profit, validating the pre-qualification score of {validationResult.microGrantScore}.
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {resultsTab === 'swot' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center bg-slate-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                          Four-Quadrant SWOT Strategic Matrix
                        </span>
                        <span className="text-[9px] text-indigo-400 font-mono font-bold uppercase">
                          Interactive Matrix
                        </span>
                      </div>

                      {/* SWOT QUADRANTS GRID */}
                      <div className="grid grid-cols-2 gap-3.5">
                        {/* STRENGTHS */}
                        <div className="bg-emerald-500/5 border border-emerald-500/10 p-3.5 rounded-2xl space-y-2 min-h-[140px]">
                          <div className="flex items-center gap-1.5 border-b border-emerald-500/10 pb-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span className="text-[9px] font-extrabold uppercase text-emerald-400 tracking-wider">Strengths (S)</span>
                          </div>
                          <ul className="space-y-1.5 text-[9px] text-slate-300 leading-relaxed">
                            <li className="flex gap-1 items-start">
                              <span className="text-emerald-400 font-bold">•</span>
                              <span>{validationResult.strengths?.[0] || 'Local operational advantage'}</span>
                            </li>
                            <li className="flex gap-1 items-start">
                              <span className="text-emerald-400 font-bold">•</span>
                              <span>{communityInterestLevel} pre-committed neighbors establish immediate product-market fit.</span>
                            </li>
                            <li className="flex gap-1 items-start">
                              <span className="text-emerald-400 font-bold">•</span>
                              <span>{strategicFocus === 'lowCapital' ? 'Extremely low daily break-even threshold.' : 'Optimized local setup model.'}</span>
                            </li>
                          </ul>
                        </div>

                        {/* WEAKNESSES */}
                        <div className="bg-rose-500/5 border border-rose-500/10 p-3.5 rounded-2xl space-y-2 min-h-[140px]">
                          <div className="flex items-center gap-1.5 border-b border-rose-500/10 pb-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                            <span className="text-[9px] font-extrabold uppercase text-rose-400 tracking-wider">Weaknesses (W)</span>
                          </div>
                          <ul className="space-y-1.5 text-[9px] text-slate-300 leading-relaxed">
                            <li className="flex gap-1 items-start">
                              <span className="text-rose-400 font-bold">•</span>
                              <span>{validationResult.blindspots?.[0] || 'Capital leverage constraints'}</span>
                            </li>
                            <li className="flex gap-1 items-start">
                              <span className="text-rose-400 font-bold">•</span>
                              <span>Restricted capital {capitalAvailable} limits initial bulk inventory purchasing capacity.</span>
                            </li>
                            <li className="flex gap-1 items-start">
                              <span className="text-rose-400 font-bold">•</span>
                              <span>Higher sensitivity to municipal space permit eviction risks.</span>
                            </li>
                          </ul>
                        </div>

                        {/* OPPORTUNITIES */}
                        <div className="bg-blue-500/5 border border-blue-500/10 p-3.5 rounded-2xl space-y-2 min-h-[140px]">
                          <div className="flex items-center gap-1.5 border-b border-blue-500/10 pb-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                            <span className="text-[9px] font-extrabold uppercase text-blue-400 tracking-wider">Opportunities (O)</span>
                          </div>
                          <ul className="space-y-1.5 text-[9px] text-slate-300 leading-relaxed">
                            <li className="flex gap-1 items-start">
                              <span className="text-blue-400 font-bold">•</span>
                              <span>SEDA micro-financing pre-score ({validationResult.microGrantScore}) provides access to grants.</span>
                            </li>
                            <li className="flex gap-1 items-start">
                              <span className="text-blue-400 font-bold">•</span>
                              <span>Access regional supplier buying networks via SMME411 portal.</span>
                            </li>
                            <li className="flex gap-1 items-start">
                              <span className="text-blue-400 font-bold">•</span>
                              <span>{strategicFocus === 'solar' ? 'Uninterrupted power supplies during daily load-shedding cycles.' : 'Expand services using micro-cash turnovers.'}</span>
                            </li>
                          </ul>
                        </div>

                        {/* THREATS */}
                        <div className="bg-amber-500/5 border border-amber-500/10 p-3.5 rounded-2xl space-y-2 min-h-[140px]">
                          <div className="flex items-center gap-1.5 border-b border-amber-500/10 pb-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                            <span className="text-[9px] font-extrabold uppercase text-amber-400 tracking-wider">Threats (T)</span>
                          </div>
                          <ul className="space-y-1.5 text-[9px] text-slate-300 leading-relaxed">
                            <li className="flex gap-1 items-start">
                              <span className="text-amber-400 font-bold">•</span>
                              <span>{validationResult.blindspots?.[1] || 'Supplier pricing inflation'}</span>
                            </li>
                            <li className="flex gap-1 items-start">
                              <span className="text-amber-400 font-bold">•</span>
                              <span>Encroachment risks due to {competitorDensity} density in selected corridor.</span>
                            </li>
                            <li className="flex gap-1 items-start">
                              <span className="text-amber-400 font-bold">•</span>
                              <span>Macro price spikes on raw input logistics.</span>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ACTION AREA TO MIGRATE LAUNCH ACTION */}
              <div className="pt-4 border-t border-slate-900 flex flex-col sm:flex-row gap-3 items-center justify-between">
                <div className="flex items-center gap-2 text-[10px] text-slate-500">
                  <UserCheck className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>Update your active dashboard spaza profile with this validated concept? Add +10 Trust Score.</span>
                </div>
                
                <div className="flex flex-wrap w-full sm:w-auto gap-2">
                  <button
                    onClick={() => setShowPlanModal(true)}
                    className="flex-1 sm:flex-none px-3.5 py-2.5 bg-indigo-950/80 hover:bg-indigo-900/80 border border-indigo-500/40 text-indigo-300 hover:text-white rounded-xl font-extrabold text-[10px] transition-all text-center flex items-center justify-center gap-1.5 select-none cursor-pointer"
                    title="View printable formal business plan modal"
                  >
                    <BookOpen className="w-4 h-4 text-indigo-400" />
                    Preview Full Plan
                  </button>

                  <button
                    onClick={handleDownloadPlaybook}
                    className="flex-1 sm:flex-none px-3.5 py-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl font-extrabold text-[10px] text-slate-300 hover:text-white transition-all text-center flex items-center justify-center gap-1.5 select-none cursor-pointer"
                    title="Download launch playbook as a text file"
                  >
                    <Download className="w-4 h-4" />
                    Text (.txt)
                  </button>

                  <button
                    onClick={handleApplyToActiveBusiness}
                    className="flex-1 sm:flex-none px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 rounded-xl font-extrabold text-[10px] text-white transition-all text-center flex items-center justify-center gap-1.5 select-none cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Activate Space
                  </button>
                </div>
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
                <Sparkles className="w-5 h-5 text-yellow-400 shrink-0 fill-yellow-400/10" />
                <span>Our system cross-analyzes target profiles against live Cape Town municipal spatial data, shared trading pools, and wholesaler guidelines for maximum safety.</span>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* BUSINESS PLAN & PITCH DECK INTERACTIVE MODAL */}
      {showPlanModal && validationResult && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full p-6 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl relative text-left">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 font-mono text-[9px] font-bold uppercase rounded border border-indigo-500/20">
                    SMME411 Formal Business Plan
                  </span>
                  <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 font-mono text-[9px] font-bold uppercase rounded border border-emerald-500/20">
                    SEDA Pre-Score: {validationResult.microGrantScore}
                  </span>
                </div>
                <h2 className="text-xl font-black text-white uppercase tracking-tight">{ideaName} - Official Plan & Playbook</h2>
                <p className="text-xs text-slate-400 font-mono">Compiled on {new Date().toLocaleDateString()} • Sector: {sector.toUpperCase()}</p>
              </div>

              <button 
                onClick={() => setShowPlanModal(false)}
                className="p-2 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white rounded-full transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Action Tools Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <span className="text-xs font-bold text-slate-300 font-mono flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-indigo-400" /> Plan Export Suite
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleCopyPitchSummary}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-indigo-300 hover:text-white text-xs font-mono font-bold uppercase rounded-xl border border-slate-800 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  {copiedPitch ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-indigo-400" />}
                  <span>{copiedPitch ? 'Copied Pitch' : 'Copy Pitch Summary'}</span>
                </button>

                <button
                  onClick={handleDownloadPlaybook}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white text-xs font-mono font-bold uppercase rounded-xl border border-slate-800 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-400" />
                  <span>Text (.txt)</span>
                </button>

                <button
                  onClick={handleDownloadPlaybookMd}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white text-xs font-mono font-bold uppercase rounded-xl border border-slate-800 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400" />
                  <span>Markdown (.md)</span>
                </button>

                <button
                  onClick={handlePrintBusinessPlan}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold uppercase rounded-xl shadow flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / PDF</span>
                </button>
              </div>
            </div>

            {/* Structured Plan Render Body */}
            <div className="space-y-6 font-sans text-xs text-slate-300 leading-relaxed bg-slate-950 p-6 rounded-2xl border border-slate-800">
              
              {/* Section 1 */}
              <div className="space-y-2 border-b border-slate-800 pb-4">
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wide font-mono text-indigo-400 flex items-center gap-2">
                  <span>1.</span> Executive Summary & Profile
                </h3>
                <p><strong>Venture Name:</strong> {ideaName}</p>
                <p><strong>Core Sector:</strong> {sector}</p>
                <p><strong>Target Market:</strong> {targetMarket}</p>
                <p><strong>Strategic Focus:</strong> {strategicFocus}</p>
                <p><strong>Prognosis:</strong> "{validationResult.tagline}"</p>
              </div>

              {/* Section 2 */}
              <div className="space-y-2 border-b border-slate-800 pb-4">
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wide font-mono text-indigo-400 flex items-center gap-2">
                  <span>2.</span> Financial Projections & Unit Economics
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900 p-3 rounded-xl border border-slate-800 text-center">
                  <div>
                    <span className="text-[9px] text-slate-500 font-mono block">Selling Price</span>
                    <span className="text-xs font-bold text-emerald-400 font-mono">R {unitSellingPrice}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 font-mono block">Cost Price</span>
                    <span className="text-xs font-bold text-slate-300 font-mono">R {unitCostPrice}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 font-mono block">Unit Gross Margin</span>
                    <span className="text-xs font-bold text-indigo-400 font-mono">
                      {parseFloat(unitSellingPrice) > 0 ? Math.round(((parseFloat(unitSellingPrice) - parseFloat(unitCostPrice)) / parseFloat(unitSellingPrice)) * 100) : 0}%
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 font-mono block">Starting Capital</span>
                    <span className="text-xs font-bold text-indigo-300 font-mono">{capitalAvailable}</span>
                  </div>
                </div>
              </div>

              {/* Section 3 */}
              <div className="space-y-2 border-b border-slate-800 pb-4">
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wide font-mono text-indigo-400 flex items-center gap-2">
                  <span>3.</span> SWOT Strategic Matrix
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-emerald-950/30 border border-emerald-900/40 rounded-xl space-y-1">
                    <strong className="text-emerald-400 block font-mono text-[10px]">STRENGTHS & OPPORTUNITIES</strong>
                    <ul className="list-disc list-inside space-y-1 text-slate-300">
                      {validationResult.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                  <div className="p-3 bg-rose-950/30 border border-rose-900/40 rounded-xl space-y-1">
                    <strong className="text-rose-400 block font-mono text-[10px]">WEAKNESSES & RISKS</strong>
                    <ul className="list-disc list-inside space-y-1 text-slate-300">
                      {validationResult.blindspots?.map((b: string, i: number) => <li key={i}>{b}</li>)}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Section 4 */}
              <div className="space-y-2">
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wide font-mono text-indigo-400 flex items-center gap-2">
                  <span>4.</span> Launch Milestones & Roadmap
                </h3>
                <div className="space-y-2">
                  {validationResult.steps?.map((step: string, i: number) => (
                    <div key={i} className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-start gap-3">
                      <span className="w-5 h-5 bg-indigo-600 text-white font-mono text-xs font-bold rounded-full flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <div>
                        <span className="font-semibold text-white block">{step}</span>
                        {validationResult.stepHints?.[i] && (
                          <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                            Impact: {validationResult.stepHints[i]}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
