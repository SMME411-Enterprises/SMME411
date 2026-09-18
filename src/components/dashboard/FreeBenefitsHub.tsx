import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Gift, 
  CheckCircle, 
  TrendingUp, 
  Zap, 
  ShieldCheck, 
  Percent, 
  ArrowRight, 
  Search, 
  Briefcase, 
  MessageSquare, 
  FileText, 
  Users, 
  FileCheck, 
  Award, 
  Building2, 
  Download, 
  ExternalLink, 
  DollarSign, 
  Clock, 
  Lock, 
  Play, 
  FileSpreadsheet, 
  BarChart4, 
  Send,
  HelpCircle,
  AlertTriangle
} from 'lucide-react';
import { BusinessInfo } from '../../types';

interface FreeBenefitsHubProps {
  businessInfo: BusinessInfo;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateToTab?: (tab: any) => void;
  isOnboarded?: boolean;
  onStartOnboarding?: () => void;
  onSimulateOnboard?: () => void;
}

export type StakeholderType = 'smme' | 'supplier' | 'captain' | 'investor' | 'partner';
export type BenefitTiming = 'immediate' | 'day1' | 'week1' | 'month1';

interface FreeBenefitItem {
  id: string;
  name: string;
  description: string;
  what: string;
  how: string;
  delivery: string;
  timing: BenefitTiming;
  valueEst: number;
  agentName: string;
  upgradePath: {
    title: string;
    cost: string;
    description: string;
  };
}

const BENEFIT_CATALOG: Record<StakeholderType, FreeBenefitItem[]> = {
  smme: [
    {
      id: "smme-b1",
      name: "Instant Savings Estimate",
      description: "AI predicts monthly savings based on location and business category, matched with public wholesaler databases.",
      what: "AI analyzes business profile & location → predicts monthly general saving pools",
      how: "Agency research team scans dynamic market lists vs SMME411 pool benchmarks",
      delivery: "Welcome, Thabo's Spaza! Based on 50 similar shops in Soweto: 📊 You could save R 847 this month. Top products: Maize meal (-18%), Cooking oil (-22%), Sugar (-15%). Join active pools: [links]",
      timing: "immediate",
      valueEst: 500,
      agentName: "savings_estimator",
      upgradePath: {
        title: "Full Custom Prophet Profit Report",
        cost: "R 499",
        description: "10 pages of intensive spatial profit predictions, all regional catalog prices with dynamic distributor routes."
      }
    },
    {
      id: "smme-b2",
      name: "First Pool Auto-Join Enrolment",
      description: "A zero-click reservation on dynamic stock buys, securing baseline bulk logistics values right on signup.",
      what: "Autoadds trader into the highest relevance bulk procurement pool active in a 5km radius",
      how: "Compares current inventory constraints to closing supply rounds",
      delivery: "🎯 Swiftest Onboarding! Added into Tiger Brands Collaborative Pool. Estimated initial savings: R 1,200.",
      timing: "immediate",
      valueEst: 200,
      agentName: "pool_matcher",
      upgradePath: {
        title: "Auto-Pilot Fleet Replenish",
        cost: "R 299/mo",
        description: "Permanent autopilot pool locking. Restocks arrive systematically when stock drops below reserve."
      }
    },
    {
      id: "smme-b3",
      name: "Local Competitor Price Radar Alert",
      description: "Tactical transparency across micro-territories to empower local price setting and negotiations.",
      what: "Identifies local competitor averages on 5 primary fast-moving items",
      how: "Digital scraping plus crowdsourced neighborhood spaza transactions log",
      delivery: "⚠️ Alert: Corner Spaza on Mofolo sells maize meal at R 185 (your primary distributor asks R 210). Re-align supply lines inside the Procurement tab.",
      timing: "immediate",
      valueEst: 300,
      agentName: "price_radar",
      upgradePath: {
        title: "Dynamic Smart-Pricing Engine",
        cost: "R 149/mo",
        description: "Real-time client retail price optimization engine. Triggers sms consumer specials based on competitors."
      }
    },
    {
      id: "smme-b4",
      name: "Strategic Performance Teaser (Page 1)",
      description: "Diagnostic business overview identifying margin leaks and immediate optimizations.",
      what: "First-page analysis report highlighting general profit potential vs similar-sized traders",
      how: "Strategy team models baseline operating efficiency from trader onboarding logs",
      delivery: "📈 Strategy Teaser: Identified 3 core inventory streams where bulk leakages reduce margins. Full audit contains SLA reviews.",
      timing: "immediate",
      valueEst: 1000,
      agentName: "strategy_analyst",
      upgradePath: {
        title: "1-on-1 Certified Specialist Session",
        cost: "R 799",
        description: "Full audited 5-page diagnostic, municipal permit assistance, and live SEFA financial compliance preparation."
      }
    },
    {
      id: "smme-b5",
      name: "5-Day Gamified Savings Challenge",
      description: "Structured daily tasks built into WhatsApp to onboard, educate, and unlock tangible seed credits.",
      what: "Micro-learning modules delivering operational bonuses on task completions",
      how: "Weekly marketing copy outlines: Day 1 - join pool; Day 2 - refer friend; Day 3 - review wholesale partner.",
      delivery: "Day 3 Challenge active: Evaluate your last Metro wholesales delivery to earn 100 Trust point badges!",
      timing: "day1",
      valueEst: 1000,
      agentName: "gamification_team",
      upgradePath: {
        title: "Growth Acceleration Cohort",
        cost: "R 350",
        description: "Gain access to monthly masterminds with high-scale Soweto enterprise owners and legal mentors."
      }
    },
    {
      id: "smme-b6",
      name: "Regional Voice of the Customer",
      description: "Aggregated, localized consumer search logs informing traders about neighborhood supply demand trends.",
      what: "Extracts consumer search traffic indexes around your address radius",
      how: "Audits search log maps and regional WhatsApp Bot query counts in Soweto",
      delivery: "📊 Customer Voice: Over 50 residents within 1.5km of your location queried 'organic cooking oil' and specialized flour this weekend.",
      timing: "day1",
      valueEst: 500,
      agentName: "intelligence_bot",
      upgradePath: {
        title: "Direct Digital Storefront Sync",
        cost: "R 199/mo",
        description: "Receive orders from neighboring customers directly via WhatsApp Business Store Catalog syncs."
      }
    },
    {
      id: "smme-b7",
      name: "Load Shedding Vulnerability Audit",
      description: "Cross-references ESKOM regional coordinates with warehouse stocks to mitigate perishable waste risks.",
      what: "Provides outage schedules combined with asset cooling life guidelines",
      how: "Integrates real-time municipal zone loads with backup generator cooperative pools",
      delivery: "🕒 Zone Alert (Soweto Block 4): Stage 4 scheduled 2:00 PM - 6:00 PM tomorrow. Backup power cooperatives closing matches now.",
      timing: "day1",
      valueEst: 2000,
      agentName: "readiness_squad",
      upgradePath: {
        title: "Solar Cooperatives Group Insurance",
        cost: "R 450/mo",
        description: "Low-cost community micro-solar financing subscription including ontrace backup hardware."
      }
    },
    {
      id: "smme-b8",
      name: "Wholesale Supplier Terms Transparency",
      description: "Highlights payment terms variation from high-tier suppliers allowing renegotiation leverage.",
      what: "B2B payment terms indices for active regional traders",
      how: "Aggregated surveys across larger networks and registered distributors",
      delivery: "📊 Supplier Terms: Tiger Brands allows 30-day billing cycles for compliant registered SMMES, compared to cash-on-delivery.",
      timing: "day1",
      valueEst: 5000,
      agentName: "terms_auditor",
      upgradePath: {
        title: "SMME Credit Line Underwriting",
        cost: "R 189/mo",
        description: "We automatically prepare and pitch your supplier rating directly to lenders to support 30D trade terms."
      }
    },
    {
      id: "smme-b9",
      name: "Weekly Savings Account Digest",
      description: "Summary of accumulated cooperative purchases, credits earned, and comparative scores on Monday mornings.",
      what: "Unified report combining all transaction logs and discount savings tracker",
      how: "Financial database triggers automated WhatsApp layout generation",
      delivery: "📈 Weekly Digest: You saved R 347 last week with 2 pool actions. Total Trust index improved to top 15% of locality.",
      timing: "week1",
      valueEst: 200,
      agentName: "accountant_agent",
      upgradePath: {
        title: "Automated Bookkeeper Sync",
        cost: "R 99/mo",
        description: "Generates real-time, interactive performance metrics charts instead of waiting for weekly digests."
      }
    },
    {
      id: "smme-b10",
      name: "Peer Benchmarking Dashboard",
      description: "Anonymized diagnostic matching your gross volume and ledger activity alongside top local traders.",
      what: "Comparative score metrics vs local sub-category cohort average",
      how: "Presents normalized performance histograms by sector mapping",
      delivery: "🏆 Peer benchmarks: Shops of similar size logged average R 12,400 monthly revenue - your records show R 11,500. Margin gap: 4%.",
      timing: "week1",
      valueEst: 300,
      agentName: "strategy_analyst",
      upgradePath: {
        title: "Premium Operational Dashboards",
        cost: "R 150/mo",
        description: "Interactive real-time peer graphs, granular stock turnover trends, and product margin insights."
      }
    },
    {
      id: "smme-b11",
      name: "Unlockable Merit Badges",
      description: "Frictionless path to prestige levels built directly into the local lender-facing trust passport.",
      what: "Milestone status awards translating to tangible fee-waivers or pool priority status",
      how: "Tracks actions like profile verification to trigger system level-ups",
      delivery: "🏅 Badge Unlocked: 'Community Supporter' - 3 referrals authenticated. Yields R 50 portal balance credit instantly.",
      timing: "week1",
      valueEst: 500,
      agentName: "direction_agent",
      upgradePath: {
        title: "Certified Business DNA Profile",
        cost: "R 399",
        description: "Hardcopy plaque, window sticker badge with QR code, and public government verification entry."
      }
    },
    {
      id: "smme-b12",
      name: "WhatsApp Community Communication Kit",
      description: "Beautifully pre-written copy-paste engagement text templates for customer groups.",
      what: "Marketing scripts for neighborhood announcements (load shedding, price drops, specials)",
      how: "Marketing copywriters deploy regional, relatable micro-text structures",
      delivery: "📢 Customer Bulletin: 'Mofolo Spaza remains powered! We have cold drinks and warm bread during Stage 4 today. Come through!'",
      timing: "week1",
      valueEst: 1000,
      agentName: "copywriting_agent",
      upgradePath: {
        title: "Automatic AI Customer Responder",
        cost: "R 249/mo",
        description: "Fully active digital AI bot that answers community customer questions on your behalf on WhatsApp 24/7."
      }
    },
    {
      id: "smme-b13",
      name: "One-Click Automated Smart Reorder",
      description: "Inventory prediction using typical checkout histories to formulate auto-draft supply pools.",
      what: "AI models stock depletion speeds and pre-fills buying carts before critical stockouts",
      how: "Integrates point-of-sale logs with localized group wholesale targets",
      delivery: "🛒 Smart Prediction: Based on sales speed, your maize meal stock will terminate in 3 days. Autocreated draft pool checkout link.",
      timing: "month1",
      valueEst: 500,
      agentName: "inventory_tracker",
      upgradePath: {
        title: "Continuous Automated Inventory AutoSync",
        cost: "R 190/mo",
        description: "Integrates directly with handheld POS systems, eliminating manual stock log processes forever."
      }
    },
    {
      id: "smme-b14",
      name: "Customer Review Sentiment Summarizer",
      description: "Summarizes queries, ratings and negative complaints into core operational tasks.",
      what: "Summarized text dashboard points highlighting product issues or client requests",
      how: "Scrapes anonymized client logs and SMS/WhatsApp comments with developer security",
      delivery: "📢 Sentiment Insight: 8 customers requested delivery dispatch services, and 3 mentioned bread freshness needs improvement.",
      timing: "month1",
      valueEst: 2000,
      agentName: "sentiment_analyst",
      upgradePath: {
        title: "Direct Loyalty Program Suite",
        cost: "R 199",
        description: "Enables point systems for local shoppers, automatically sending cash-back credits on mobile SMS."
      }
    },
    {
      id: "smme-b15",
      name: "Township Business Health Score (0-1000)",
      description: "The core metric summarizing reliability, consistency, and compliance for public and banking partners.",
      what: "A comprehensive operational creditworthiness score used to bypass legacy audit delays",
      how: "Daily index calculating consistent inventory logging, pool logins, and SLA completions",
      delivery: "🌟 Your SMME411 Trust Status: 720/1000 (Strong Silver). Eligible for interest-free supply cycles up to R15,000.",
      timing: "month1",
      valueEst: 5000,
      agentName: "score_auditor",
      upgradePath: {
        title: "Live Credit API Bank Relay",
        cost: "R 250",
        description: "Connect your trust score directly to commercial credit lines with real-time state banking API link."
      }
    },
    {
      id: "smme-b16",
      name: "Annual Tax SARS Category Digest (Draft)",
      description: "Saves high bookkeeping costs by pre-mapping dynamic expenses to standard SARS codes.",
      what: "Interactive CSV export outlining tax deductions ready to be audited by professionals",
      how: "Extracts transaction ledgers dynamically throughout the month",
      delivery: "📂 SARS Tax Teaser: 30% mapped based on digital receipts. Unlocked a preliminary Excel sheet.",
      timing: "month1",
      valueEst: 3000,
      agentName: "tax_analyst",
      upgradePath: {
        title: "Full Verified SARS Tax Filing Service",
        cost: "R 999/yr",
        description: "A professional accounting partner files your SMME business taxes directly, securing active SARS clearance."
      }
    }
  ],
  supplier: [
    {
      id: "sup-b1",
      name: "Instant Market Size Report (TAM)",
      description: "Predictive size of addressable local consumer volume within the active township footprint.",
      what: "Spatial market sizing modeling target sector purchasing behaviors",
      how: "Aggregates public economic data with anonymized township wholesale purchases",
      delivery: "📈 TAM Summary: Target consumer size for selected goods in Soweto East reaches R 4.2M monthly.",
      timing: "immediate",
      valueEst: 50000,
      agentName: "market_analyst",
      upgradePath: {
        title: "Custom Localized Competitor Intel",
        cost: "R 3,500/mo",
        description: "Deep research detailing distributor strategies, physical depots, and high-frequency spaza volumes."
      }
    },
    {
      id: "sup-b2",
      name: "Competitor Price Index Mapping",
      description: "Compare baseline brand and generic costs at similar distributor points to re-optimize margin pools.",
      what: "A comparative pricing view across 20 essential consumer items",
      how: "Intelligence team lists regular updates across township distribution points",
      delivery: "📊 Price Match: Your general wholesale margin on sugar is 5% above Tiger Brands, but 3% below local mid-tiers.",
      timing: "immediate",
      valueEst: 100000,
      agentName: "intelligence_bot",
      upgradePath: {
        title: "Real-time Pricing Adjustment Suite",
        cost: "R 5,000/mo",
        description: "Auto-reprice your wholesaler offers inside user pools dynamically to win major order volumes."
      }
    },
    {
      id: "sup-b3",
      name: "First Bulk Order Matching Matrix",
      description: "Matches available stock bulk inventory deals directly with compiled trader buying cooperatives.",
      what: "Analyzes incoming demand signals to propose active procurement batches",
      how: "B2B catalog parsing aligns item inventory with localized spaza user carts",
      delivery: "🤝 Demand Identified: 3 combined pools of 50 local traders are actively requisitioning bulk maize. Total value R500,000.",
      timing: "immediate",
      valueEst: 200000,
      agentName: "pool_matcher",
      upgradePath: {
        title: "Direct Supplier Integration Channel",
        cost: "R 1,999/mo",
        description: "Automate delivery of bulk products with real-time custom API synchronization from your warehouses."
      }
    },
    {
      id: "sup-b4",
      name: "Supplier Performance Scorecard Preview",
      description: "Tracks active ratings given by actual spaza operators across delivery speed and packaging standards.",
      what: "Calculates general satisfaction tiers on B2B cooperative deliveries",
      how: "Processes client feedback score indices from weekly digests",
      delivery: "⭐ Supplier Score: Silver Tier Status (84%). Key recommendation: decrease delivery delays to access Gold Tier.",
      timing: "immediate",
      valueEst: 25000,
      agentName: "score_auditor",
      upgradePath: {
        title: "Premium Supplier Dashboard & Analytics",
        cost: "R 2,499/mo",
        description: "Complete localized feedback telemetry, high-resolution complaints logs, and instant logistics tracker."
      }
    }
  ],
  captain: [
    {
      id: "cap-b1",
      name: "Territory Profit Potential Report",
      description: "Calculates anticipated monthly commissions based on regional business volume and target traders density.",
      what: "An analytics spreadsheet forecasting commissions based on active compliance and orders",
      how: "Combates registered SMMEs numbers within the local ward parameters",
      delivery: "💵 Earning Potential: Soweto East houses over 450 unregistered/informal spazas. Top captains average R 24k commissions.",
      timing: "immediate",
      valueEst: 50000,
      agentName: "profit_calculator",
      upgradePath: {
        title: "Exclusive Ward Franchise Monopoly",
        cost: "R 2,999",
        description: "Lock down absolute local neighborhood rights. Every single cooperative order in your territory pays a commission."
      }
    },
    {
      id: "cap-b2",
      name: "First 50 Seed Leads",
      description: "A pre-vetted list of local informal businesses ready for digitizing, onboarding, and trust building.",
      what: "High-accuracy lead sheets containing business names, locations, and approximate inventory sizing",
      how: "Scrapes registered geographic maps and aggregates local surveyor entries",
      delivery: "📋 Warm Lead Sheet: 50 active traders (Soweto Ward 39) with physical location points mapped. Total target: R 120k.",
      timing: "immediate",
      valueEst: 25000,
      agentName: "market_analyst",
      upgradePath: {
        title: "Super-User Leads Pipeline CRM",
        cost: "R 499/mo",
        description: "Receive 20 freshly updated regional business leads monthly directly inside your mobile application."
      }
    },
    {
      id: "cap-b3",
      name: "High-Yield Recruitment Scripter",
      description: "Onsite pitch guides and WhatsApp message templates built with terms that resonate across diverse backgrounds.",
      what: "Set of 10 localized engagement and value-pitch chat scripts",
      how: "Copywriting team creates persuasive, direct value templates",
      delivery: "💬 Master Template: 'Sanibona Mama, did you know joining the Soweto Maize Pool cuts order prices by R 40 a bag? Sign up free! Let's get you set up!'",
      timing: "immediate",
      valueEst: 5000,
      agentName: "copywriting_agent",
      upgradePath: {
        title: "Custom Interactive Video Toolkit",
        cost: "R 350",
        description: "Premium voiceovers in local languages and customized landing pages representing you as the principal agent."
      }
    }
  ],
  investor: [
    {
      id: "inv-b1",
      name: "2-Page Investment Summary Executive Pitch",
      description: "Concise overview of township consumer market metrics, performance traction, and digital ecosystem growth.",
      what: "A premium automated PDF highlighting total platform gross merchandise value (GMV)",
      how: "Compiles operational trader logs, cohort counts, and default metrics",
      delivery: "📊 Executive Summary: Trailing GMV up 34% MoM. Total active network: 1,500 traders, R 2.4M transacted.",
      timing: "immediate",
      valueEst: 500000,
      agentName: "investor_relations",
      upgradePath: {
        title: "Full Secure Data Room Access",
        cost: "R 5,000/mo",
        description: "Enables continuous query access to the active Postgres live reporting tools under heavy developer security layers."
      }
    },
    {
      id: "inv-b2",
      name: "Anonymized Cohort Segment Analytics",
      description: "Retention curves and transaction frequency tables by neighborhood groupings for strict validation.",
      what: "Granular database performance tracking showing repeat transaction loops",
      how: "Compiles chronological cohort activity patterns from local databases",
      delivery: "📈 Cohort retention: Q1-26 spazas in Soweto show a strong 78% active transacting status in month 3, with average item size up 15%.",
      timing: "immediate",
      valueEst: 250000,
      agentName: "cohort_bot",
      upgradePath: {
        title: "Daily Granular Telemetry Stream",
        cost: "R 7,500/mo",
        description: "Provides encrypted hourly transactional summaries, regional pricing fluctuation graphs, and loan compliance risk vectors."
      }
    }
  ],
  partner: [
    {
      id: "part-b1",
      name: "Strategic Integration Opportunities",
      description: "Outlines programmatic pathways to plug B2B retail structures or financial micro-services into our core system.",
      what: "Strategic options paper proposing API mappings for banking and logistics software integrations",
      how: "Strategy team drafts specific value integrations using active developer APIs",
      delivery: "📂 Integration Options: Embed 'Instant Banking Onboarding' loops within our spaza portal to drive direct retail account registrations.",
      timing: "immediate",
      valueEst: 500000,
      agentName: "strategy_analyst",
      upgradePath: {
        title: "Co-Branded Portal Interface Deployment",
        cost: "R 25,000/mo",
        description: "Deploy a custom-branded instance of South African SMME Hub representing your company inside localized regions."
      }
    },
    {
      id: "part-b2",
      name: "State of Township SMMEs White Paper",
      description: "A comprehensive, high-quality industry report detailing consumer habits and informal supply networks.",
      what: "20-page strategic booklet ready to share with executives or use in trade presentations",
      how: "Research associates track structural supply constraints and micro-finance gaps across informal economies",
      delivery: "📄 White Paper: Deciphering the Soweto Informal Economy. PDF is compiled and formatted with your organization logo placeholders.",
      timing: "immediate",
      valueEst: 200000,
      agentName: "market_analyst",
      upgradePath: {
        title: "Exclusive Sector Research Directives",
        cost: "R 15,000/mo",
        description: "Direct our surveyor networks to ask precise customized questions to 2,000 active spaza operators weekly."
      }
    }
  ]
};

export function FreeBenefitsHub({ 
  businessInfo, 
  triggerNotification, 
  onNavigateToTab,
  isOnboarded = false,
  onStartOnboarding,
  onSimulateOnboard
}: FreeBenefitsHubProps) {
  const [selectedType, setSelectedType] = useState<StakeholderType>('smme');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTiming, setSelectedTiming] = useState<'all' | BenefitTiming>('all');

  // If not onboarded, display a beautiful, locked dashboard gate with action triggers
  if (!isOnboarded) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl max-w-4xl mx-auto space-y-8 animate-fade-in" id="free-benefits-hub-locked">
        {/* HEADER */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 bg-rose-500/10 text-rose-400 font-mono text-[10px] font-bold tracking-widest uppercase px-3 py-1 rounded-full border border-rose-500/20">
            <Lock className="w-3.5 h-3.5" /> SECURE GATEWAY COHORT
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">
            Ecosystem Benefits Hub
          </h2>
          <p className="text-slate-400 text-sm max-w-lg mx-auto leading-relaxed">
            Gain immediate access to 40+ personalized strategic micro-advisory outputs compiled by Agency-in-a-BOX.
          </p>
        </div>

        {/* REPUTATION & STAKEHOLDER MATRIX */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-2">
            <div className="bg-emerald-500/10 p-2.5 rounded-xl text-emerald-400 border border-emerald-500/20 w-fit">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <h4 className="font-bold text-slate-200 text-xs">40+ Free Automations</h4>
            <p className="text-xxs text-slate-400 leading-normal">
              Instant Maize/Sugar Savings Estimates, Competitor Price Radars, Voice of Customer logs, and due diligence assets.
            </p>
          </div>

          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-2">
            <div className="bg-indigo-500/10 p-2.5 rounded-xl text-indigo-400 border border-indigo-500/20 w-fit">
              <Gift className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-slate-200 text-xs font-mono">R 10,000+ Est. Value</h4>
            <p className="text-xxs text-slate-400 leading-normal">
              Completely free, 100% automated micro-agents customized to your specific township trading location and category.
            </p>
          </div>

          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-2">
            <div className="bg-purple-500/10 p-2.5 rounded-xl text-purple-400 border border-purple-500/20 w-fit">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-slate-200 text-xs">Partner Pipeline Links</h4>
            <p className="text-xxs text-slate-400 leading-normal">
              Integrated directly with SEDA compliance benchmarks, NYDA youth grants, and public-private finance referrals.
            </p>
          </div>
        </div>

        {/* STATUS CHECKLIST */}
        <div className="bg-slate-950/60 p-5 rounded-2xl border border-slate-850 max-w-xl mx-auto space-y-3.5">
          <h4 className="text-[10px] font-mono font-black uppercase text-slate-500 tracking-wider">
            Required Activation Milestones
          </h4>
          <div className="space-y-2.5 text-xs font-mono text-left">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-850">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 text-[10px] font-bold">✕</div>
                <span className="text-slate-300">Complete 15-Minute Voice Onboarding</span>
              </div>
              <span className="text-xxs text-slate-500">Required</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-850">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 text-[10px] font-bold">✕</div>
                <span className="text-slate-300">Set Up Basic Trader Profile</span>
              </div>
              <span className="text-xxs text-slate-500">Required</span>
            </div>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="flex flex-col sm:flex-row justify-center items-center gap-3.5">
          <button
            onClick={onStartOnboarding}
            className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-extrabold uppercase tracking-wider text-xs font-mono rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Complete 15-Min Onboarding
          </button>
          
          <button
            onClick={onSimulateOnboard}
            className="w-full sm:w-auto px-6 py-3 bg-slate-950 border border-slate-800 hover:bg-slate-850 text-emerald-400 font-extrabold uppercase tracking-wider text-xs font-mono rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Gift className="w-4 h-4" />
            Quick-Onboard (Demo)
          </button>
        </div>
      </div>
    );
  }
  
  // Simulation terminal states
  const [workflowLogs, setWorkflowLogs] = useState<string[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationStep, setSimulationStep] = useState(0);
  const [simulatedDeliveries, setSimulatedDeliveries] = useState<Record<string, { delivered: boolean; opened: boolean; upgraded: boolean }>>({
    "smme-b1": { delivered: true, opened: true, upgraded: false },
    "smme-b2": { delivered: true, opened: false, upgraded: false },
    "smme-b3": { delivered: true, opened: false, upgraded: false },
    "smme-b4": { delivered: true, opened: true, upgraded: false },
    "sup-b1": { delivered: true, opened: true, upgraded: false },
    "cap-b1": { delivered: true, opened: true, upgraded: false },
    "inv-b1": { delivered: true, opened: true, upgraded: false },
    "part-b1": { delivered: true, opened: true, upgraded: false }
  });

  // Selected benefit details modal state
  const [activePreviewBenefit, setActivePreviewBenefit] = useState<FreeBenefitItem | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState<boolean>(false);
  const [upgradeTarget, setUpgradeTarget] = useState<FreeBenefitItem | null>(null);

  // Initialize simulated items for the current stakeholder, or load them from local state
  useEffect(() => {
    // Add default workflow log on load
    setWorkflowLogs([
      "🟢 Agency-in-a-BOX: Sandbox Delivery Broker initialized.",
      "📋 Listening for NEW_STAKEHOLDER_REGISTERED events.",
      `👤 Current simulated entity: ${businessInfo.owner} (${businessInfo.name})`,
      "⚡ Ready to simulate AI benefit deployments."
    ]);
  }, [selectedType, businessInfo]);

  const runWorkflowSimulation = (type: StakeholderType) => {
    if (isSimulating) return;
    setIsSimulating(true);
    setSimulationStep(1);
    
    const logs = [
      `🚀 Triggering Agency-in-a-BOX workflow: welcome-${type}...`,
      `🔍 Database Trigger: detected INSERT event on stakeholders table for ${businessInfo.name}`,
      `⚙️ Stage 1: Initializing LLM micro-agents [ savings_estimator, pool_matcher, market_analyst ]`,
    ];
    setWorkflowLogs(logs);

    let step = 1;
    const interval = setInterval(() => {
      step++;
      setSimulationStep(step);
      
      if (step === 2) {
        setWorkflowLogs(prev => [
          ...prev,
          "📝 Preparing Vault storage directories: /vault/01-Clients/[simulated_id]/welcome/",
          "🤖 savings_estimator agent is synthesizing local spatial estimates...",
          "📦 Mapping available cooperative wholesale contracts matching distance: < 5km..."
        ]);
      } else if (step === 3) {
        setWorkflowLogs(prev => [
          ...prev,
          "🔥 Generation Succeeded!",
          "📁 Output files written: savings-estimate.md, competitor-prices.csv, recommended-pools.json",
          `📲 Dispatch Broker: Sending immediate WhatsApp Notification packet to ${businessInfo.owner}...`
        ]);
        
        // Mark all immediate benefits for this stakeholder as delivered
        const updated = { ...simulatedDeliveries };
        BENEFIT_CATALOG[type]
          .filter(b => b.timing === 'immediate')
          .forEach(b => {
            updated[b.id] = { delivered: true, opened: false, upgraded: false };
          });
        setSimulatedDeliveries(updated);
        
        if (triggerNotification) {
          triggerNotification(
            "Benefits Dispatch Simulated!",
            `Agency-in-a-BOX successfully deployed immediate free insights for ${type.toUpperCase()}!`,
            "success"
          );
        }
      } else if (step === 4) {
        setWorkflowLogs(prev => [
          ...prev,
          "⏰ Step 3: Scheduling cron triggers in queue...",
          "📅 Day 1 Benefits Queue Scheduled (deliver_benefits with timing='day1')",
          "📅 Week 1 Benefits Queue Scheduled (deliver_benefits with status='week1')",
          "📅 Month 1 Audits Queue Scheduled (deliver_benefits with status='month1')",
          "✨ Auto-delivery pipelines active for 100% of this stakeholder cohort! Ready."
        ]);
        clearInterval(interval);
        setIsSimulating(false);
      }
    }, 1500);
  };

  const handleClaimBenefit = (benefit: FreeBenefitItem) => {
    // Mark as opened
    setSimulatedDeliveries(prev => ({
      ...prev,
      [benefit.id]: {
        ...prev[benefit.id],
        delivered: true,
        opened: true
      }
    }));
    setActivePreviewBenefit(benefit);
  };

  const executeUpgrade = (benefit: FreeBenefitItem) => {
    setSimulatedDeliveries(prev => ({
      ...prev,
      [benefit.id]: {
        ...prev[benefit.id],
        upgraded: true
      }
    }));
    setShowUpgradeModal(false);
    
    if (triggerNotification) {
      triggerNotification(
        "Upgrade Activated! 💎",
        `Successfully subscribed to ${benefit.upgradePath.title} (${benefit.upgradePath.cost}). Premium workflows enabled.`,
        "success"
      );
    }
  };

  // Filter benefits based on selections
  const activeList = BENEFIT_CATALOG[selectedType] || [];
  const filteredList = activeList.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.agentName.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTiming = selectedTiming === 'all' || item.timing === selectedTiming;
    
    return matchesSearch && matchesTiming;
  });

  const totalTypeCount = activeList.length;
  const unlockedTypeCount = activeList.filter(b => simulatedDeliveries[b.id]?.delivered).length;
  const totalValueSum = activeList.reduce((acc, curr) => acc + curr.valueEst, 0);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6" id="free-benefits-hub-root">
      
      {/* ECOSYSTEM HEADER PANEL */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-indigo-950/40 via-slate-900 to-emerald-950/20 p-5 rounded-2xl border border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-emerald-400 font-mono tracking-widest font-black uppercase bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              STAKEHOLDER BENEFITS ECOSYSTEM
            </span>
            <span className="text-[10px] text-purple-450 font-mono tracking-widest font-black uppercase bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-purple-400" /> Agency-in-a-BOX Power
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            SMME411 Stakeholder Value Engine
          </h2>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Give away high-fidelity strategic advisory outputs to build rapid township network trust. Discover 40+ free micro-adviser automations that systematically convert users to paid operational workflows.
          </p>
        </div>

        <div className="text-left md:text-right font-mono self-stretch md:self-auto flex items-center justify-between md:flex-col shrink-0 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 md:border-none md:p-0">
          <div>
            <span className="text-slate-500 text-[9px] uppercase font-black block">TOTAL COHORT ESTIMATED VALUE</span>
            <span className="text-lg font-extrabold text-emerald-400 leading-none">R {totalValueSum.toLocaleString()}</span>
          </div>
          <div className="text-slate-400 text-xxs mt-1 font-sans">
            R 0 Platform Cost • 100% Automation
          </div>
        </div>
      </div>

      {/* METRICS & CONVERSION PROGRESS PANEL */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        {/* KPI 1 */}
        <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-850 flex items-center gap-3">
          <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-emerald-400">
            <Gift className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-500 text-[9px] uppercase font-black font-mono block">Ecosystem Reach</span>
            <span className="text-sm font-extrabold text-white">12 of 12 Unlocked</span>
            <span className="text-[10px] text-slate-400 block font-sans">For Active {selectedType.toUpperCase()}s</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-850 flex items-center gap-3">
          <div className="p-3 rounded-lg bg-indigo-500/15 border border-indigo-500/25 text-indigo-400">
            <Percent className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-500 text-[9px] uppercase font-black font-mono block">Premium Upgrade Yield</span>
            <span className="text-sm font-extrabold text-indigo-300">35.4% Target Ratio</span>
            <span className="text-[10px] text-emerald-400 block font-sans">Within 30 Days of Onboard</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-850 flex items-center gap-3">
          <div className="p-3 rounded-lg bg-purple-500/15 border border-purple-500/25 text-purple-400">
            <Zap className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-500 text-[9px] uppercase font-black font-mono block">Workflows Active</span>
            <span className="text-sm font-extrabold text-purple-300">No Human Labor</span>
            <span className="text-[10px] text-slate-400 block font-sans">Powered by Agency-in-a-BOX</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-850 flex items-center gap-3">
          <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/25 text-amber-400">
            <Award className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-500 text-[9px] uppercase font-black font-mono block">Trust score impact</span>
            <span className="text-sm font-extrabold text-amber-300">+ {Math.round(unlockedTypeCount * 3.5)} Badge Points</span>
            <span className="text-[10px] text-slate-400 block font-sans">Active in local repository</span>
          </div>
        </div>

      </div>

      {/* STAKEHOLDER TYPE SELECTOR NAVIGATION TAB */}
      <div className="border-b border-slate-800 pb-2">
        <span className="text-[9px] uppercase font-black text-slate-500 tracking-widest block font-mono mb-2">Select Stakeholder View Persona</span>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          
          <button
            onClick={() => { setSelectedType('smme'); setSelectedTiming('all'); }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold font-mono transition-all uppercase whitespace-nowrap border cursor-pointer ${
              selectedType === 'smme'
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500/30'
                : 'bg-slate-950 hover:bg-slate-850 text-slate-400 border-slate-850'
            }`}
          >
            <Building2 className="w-4 h-4" />
            SMME Traders ({BENEFIT_CATALOG.smme.length})
          </button>

          <button
            onClick={() => { setSelectedType('supplier'); setSelectedTiming('all'); }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold font-mono transition-all uppercase whitespace-nowrap border cursor-pointer ${
              selectedType === 'supplier'
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-500/30'
                : 'bg-slate-950 hover:bg-slate-850 text-slate-400 border-slate-850'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Wholesale Suppliers ({BENEFIT_CATALOG.supplier.length})
          </button>

          <button
            onClick={() => { setSelectedType('captain'); setSelectedTiming('all'); }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold font-mono transition-all uppercase whitespace-nowrap border cursor-pointer ${
              selectedType === 'captain'
                ? 'bg-purple-600 hover:bg-purple-500 text-white border-purple-500/30'
                : 'bg-slate-950 hover:bg-slate-850 text-slate-400 border-slate-850'
            }`}
          >
            <Users className="w-4 h-4" />
            Zone Captains ({BENEFIT_CATALOG.captain.length})
          </button>

          <button
            onClick={() => { setSelectedType('investor'); setSelectedTiming('all'); }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold font-mono transition-all uppercase whitespace-nowrap border cursor-pointer ${
              selectedType === 'investor'
                ? 'bg-blue-600 hover:bg-blue-500 text-white border-blue-500/30'
                : 'bg-slate-950 hover:bg-slate-850 text-slate-400 border-slate-850'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Lenders & Investors ({BENEFIT_CATALOG.investor.length})
          </button>

          <button
            onClick={() => { setSelectedType('partner'); setSelectedTiming('all'); }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold font-mono transition-all uppercase whitespace-nowrap border cursor-pointer ${
              selectedType === 'partner'
                ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-500/30'
                : 'bg-slate-950 hover:bg-slate-850 text-slate-400 border-slate-850'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Strategic Partners ({BENEFIT_CATALOG.partner.length})
          </button>

        </div>
      </div>

      {/* THREE COLUMN GRID - SEARCH/FILTERS, LIST, TERMINAL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: FILTERS & CARD FEED (lg:col-span-7) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* SEARCH AND FILTERS TOOLBAR */}
          <div className="flex flex-col sm:flex-row gap-2.5 bg-slate-950 p-3 rounded-2xl border border-slate-850">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search across benefit deliverables..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-slate-700"
              />
            </div>

            <div className="flex gap-1.5 shrink-0 overflow-x-auto scrollbar-none">
              {(['all', 'immediate', 'day1', 'week1', 'month1'] as const).map((timeFilter) => (
                <button
                  key={timeFilter}
                  onClick={() => setSelectedTiming(timeFilter)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] uppercase font-bold tracking-wider font-mono border whitespace-nowrap cursor-pointer ${
                    selectedTiming === timeFilter
                      ? 'bg-slate-800 text-white border-slate-700'
                      : 'bg-slate-900 text-slate-500 border-slate-850 hover:text-slate-400'
                  }`}
                >
                  {timeFilter === 'all' ? 'All Milestones' : 
                   timeFilter === 'immediate' ? 'Immediate' :
                   timeFilter === 'day1' ? 'Day 1' :
                   timeFilter === 'week1' ? 'Week 1' : 'Month 1'}
                </button>
              ))}
            </div>
          </div>

          {/* BENEFIT CARDS FEED LIST */}
          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {filteredList.length === 0 ? (
              <div className="bg-slate-950/40 border border-slate-850/50 rounded-2xl p-8 text-center space-y-2">
                <HelpCircle className="w-8 h-8 text-slate-600 mx-auto" />
                <h4 className="font-extrabold text-slate-400 text-sm">No benefits match search filter</h4>
                <p className="text-xxs text-slate-500">Try switching the milestone category or selecting another stakeholder type above.</p>
              </div>
            ) : (
              filteredList.map((benefit) => {
                const status = simulatedDeliveries[benefit.id] || { delivered: false, opened: false, upgraded: false };
                
                return (
                  <div 
                    key={benefit.id} 
                    className={`border rounded-2xl p-4 transition-all hover:border-slate-700 relative overflow-hidden group ${
                      status.upgraded 
                        ? 'bg-gradient-to-r from-emerald-950/20 to-slate-950 border-emerald-500/30' 
                        : status.delivered 
                          ? 'bg-slate-950/80 border-slate-850' 
                          : 'bg-slate-950/30 border-slate-850/40 opacity-70'
                    }`}
                  >
                    {/* TIMING PIN BADGE */}
                    <div className="absolute top-4 right-4 flex items-center gap-1.5">
                      <span className={`text-[8px] font-mono uppercase font-black px-2 py-0.5 rounded-full border ${
                        benefit.timing === 'immediate' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                          : benefit.timing === 'day1' 
                            ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' 
                            : benefit.timing === 'week1'
                              ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}>
                        {benefit.timing === 'immediate' ? '⚡ Immediate' :
                         benefit.timing === 'day1' ? '📅 Day 1' :
                         benefit.timing === 'week1' ? '📅 Week 1' : '🕒 Month 1'}
                      </span>
                    </div>

                    <div className="flex items-start gap-3">
                      
                      {/* ACCENT CIRCLE */}
                      <div className={`mt-0.5 shrink-0 w-8 h-8 rounded-xl flex items-center justify-center border font-mono text-xs font-black ${
                        status.upgraded 
                          ? 'bg-emerald-500/15 text-emerald-405 border-emerald-500/25' 
                          : status.delivered 
                            ? 'bg-indigo-500/15 text-indigo-405 border-indigo-500/25' 
                            : 'bg-slate-900 text-slate-500 border-slate-800'
                      }`}>
                        {benefit.timing === 'immediate' ? '1' : 
                         benefit.timing === 'day1' ? '2' : 
                         benefit.timing === 'week1' ? '3' : '4'}
                      </div>

                      <div className="space-y-1 flex-1 min-w-0 pr-16 text-left">
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-white text-xs truncate">{benefit.name}</h4>
                          {status.upgraded && (
                            <span className="text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.2 rounded font-black uppercase tracking-wider">
                              💎 Premium Enabled
                            </span>
                          )}
                        </div>
                        <p className="text-xxs text-slate-400 leading-normal line-clamp-2">
                          {benefit.description}
                        </p>
                        
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2 text-[10px] font-mono">
                          <span className="text-slate-500">
                            Micro-agent: <code className="text-slate-300 font-bold">@{benefit.agentName}</code>
                          </span>
                          <span className="text-slate-600">•</span>
                          <span className="text-emerald-400 font-bold">
                            Est. Value: R {benefit.valueEst}
                          </span>
                        </div>
                      </div>

                    </div>

                    {/* CARD FOOTER WITH CONVERT CTAS */}
                    <div className="mt-4 pt-3 border-t border-slate-900 flex flex-wrap justify-between items-center gap-2">
                      <div className="xs:text-left">
                        <span className="text-[9px] text-slate-500 font-mono block">UPGRADE CONVERSION ROUTE</span>
                        <span className="text-[10px] text-indigo-305 font-black truncate max-w-[200px] block">
                          👉 {benefit.upgradePath.title}
                        </span>
                      </div>

                      <div className="flex gap-2">
                        {status.delivered ? (
                          <button
                            onClick={() => handleClaimBenefit(benefit)}
                            className="bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-850 px-3 py-1.5 rounded-lg text-xxs font-extrabold uppercase font-mono tracking-wider text-slate-200 cursor-pointer flex items-center gap-1.5"
                          >
                            <FileText className="w-3 h-3 text-indigo-400" />
                            <span>View Report</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              // Simulate deliver this specific one
                              setSimulatedDeliveries(prev => ({
                                ...prev,
                                [benefit.id]: { delivered: true, opened: false, upgraded: false }
                              }));
                              if (triggerNotification) {
                                triggerNotification("Benefit Deployed ✔", `Triggered ${benefit.name} through sandbox server.`, "success");
                              }
                            }}
                            className="bg-indigo-950/40 border border-indigo-900/30 text-indigo-405 hover:bg-indigo-900 hover:text-white px-3 py-1.5 rounded-lg text-xxs font-extrabold uppercase font-mono tracking-wider cursor-pointer"
                          >
                            Force Run Agent
                          </button>
                        )}

                        {!status.upgraded && (
                          <button
                            onClick={() => {
                              setUpgradeTarget(benefit);
                              setShowUpgradeModal(true);
                            }}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xxs font-extrabold uppercase font-mono tracking-widest cursor-pointer"
                          >
                            Upgrade
                          </button>
                        )}
                      </div>
                    </div>

                  </div>
                );
              })
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: AGENCY-IN-A-BOX SIMULATION WORKFLOW TERMINAL (lg:col-span-5) */}
        <div className="lg:col-span-12 xl:col-span-5 space-y-4">
          
          <div className="bg-slate-950 rounded-2xl border border-slate-850 overflow-hidden shadow-2xl">
            
            {/* TERMINAL HEADER */}
            <div className="bg-slate-900 px-4 py-3 border-b border-slate-850 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                </div>
                <span className="text-[10px] text-indigo-400 font-mono tracking-widest uppercase font-black">
                  Agency-In-A-BOX Sandbox
                </span>
              </div>
              
              <div className="flex items-center gap-1 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                <span className="text-[8px] text-emerald-400 font-mono">BROKER CAPABLE</span>
              </div>
            </div>

            {/* TERMINAL BODY */}
            <div className="p-4 space-y-4 font-mono text-xxs text-left text-slate-400 leading-normal">
              
              {/* TRIGGER COMPONENT */}
              <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-850 space-y-3">
                <div className="space-y-1">
                  <span className="text-[9px] uppercase font-black text-slate-500 tracking-wider block">TRIGGER ECOSYSTEM CRONS</span>
                  <p className="text-[11px] text-slate-300">Simulate incoming signup webhook trigger which invokes the continuous benefit crons instantly without dev delay.</p>
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => runWorkflowSimulation(selectedType)}
                    disabled={isSimulating}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-850 disabled:text-slate-600 text-white font-black text-[10px] tracking-widest uppercase py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer border border-emerald-500/20 shadow-md"
                  >
                    <Play className="w-3.5 h-3.5 fill-current shrink-0 text-emerald-300" />
                    <span>Run workflow welcome-{selectedType}</span>
                  </button>

                  <button
                    onClick={() => {
                      setSimulatedDeliveries({
                        "smme-b1": { delivered: true, opened: true, upgraded: false },
                        "smme-b2": { delivered: true, opened: false, upgraded: false },
                        "smme-b3": { delivered: true, opened: false, upgraded: false },
                        "smme-b4": { delivered: true, opened: true, upgraded: false },
                        "sup-b1": { delivered: true, opened: true, upgraded: false },
                        "cap-b1": { delivered: true, opened: true, upgraded: false },
                        "inv-b1": { delivered: true, opened: true, upgraded: false },
                        "part-b1": { delivered: true, opened: true, upgraded: false }
                      });
                      setWorkflowLogs([
                        "🟢 Reset sandbox database cache.",
                        "📋 Immediate baseline active features loaded successfully."
                      ]);
                      if (triggerNotification) {
                        triggerNotification("Broker Rolled Back", "Reset standard benefit deliveries config.", "info");
                      }
                    }}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[9px] tracking-wider uppercase px-3 rounded-lg transition-colors cursor-pointer border border-slate-700"
                  >
                    Reset Sandbox
                  </button>
                </div>
              </div>

              {/* LOGS DISPLAY SCREEN */}
              <div className="space-y-1.5 bg-slate-900 border border-slate-850 p-3 rounded-xl max-h-[180px] overflow-y-auto scrollbar-none">
                <div className="flex items-center justify-between border-b border-slate-850 pb-1.5 mb-1.5">
                  <span className="text-[9px] text-slate-500 font-bold uppercase">Broker Telemetry Feed Logs</span>
                  <span className="text-[9px] text-slate-400">Step: {simulationStep}/4</span>
                </div>
                {workflowLogs.map((log, idx) => (
                  <div key={idx} className={`leading-relaxed ${log.includes('Succeeded') || log.includes('Sovereign') ? 'text-emerald-400' : log.includes('⚠️') || log.includes('Trigger') ? 'text-amber-400' : 'text-slate-300'}`}>
                    {log}
                  </div>
                ))}
                {isSimulating && (
                  <div className="text-indigo-400 animate-pulse flex items-center gap-1.5 mt-1">
                    <span className="w-1.5 h-1.5 bg-indigo-405 rounded-full animate-ping" />
                    <span>Executing strategic pipeline logic...</span>
                  </div>
                )}
              </div>

              {/* AUTOMATION WARNING NOTE */}
              <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-850/50 flex gap-3 text-slate-450 leading-relaxed text-xxs">
                <Sparkles className="w-5 h-5 text-indigo-400 mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <span className="font-bold text-slate-300 block">Behind the Curtain (Make.com Router config):</span>
                  <p>
                    Every time a dynamic stakeholder logs onto the system, an active webhook sends their parameters to the Claude intelligence mapper. The system compiles the customized PDF or spreadsheet instantly, saves to client vaults, and dispatches via standard bulk WhatsApp or raw transactional email.
                  </p>
                </div>
              </div>

            </div>

          </div>

        </div>

      </div>

      {/* MODAL 1: VIEW BENEFIT REPORT GENERATION DETAILS */}
      {activePreviewBenefit && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-scale-in">
            
            <div className="bg-gradient-to-r from-slate-950 to-indigo-950/50 p-5 border-b border-slate-850 flex justify-between items-center text-left">
              <div className="space-y-1">
                <span className="text-[9px] uppercase font-bold text-indigo-400 tracking-widest block font-mono">
                  VERIFIABLE DOCUMENT VAULT
                </span>
                <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-emerald-400" />
                  {activePreviewBenefit.name}
                </h3>
              </div>
              <button 
                onClick={() => setActivePreviewBenefit(null)}
                className="text-slate-400 hover:text-white text-lg font-bold font-mono bg-slate-900 px-2 py-1 rounded-lg border border-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-left font-sans">
              
              <div className="space-y-1 bg-slate-950 p-4 rounded-xl border border-slate-850/80 font-mono text-xxs">
                <span className="text-[9px] text-slate-500 font-bold block uppercase">VERIFICATION OUTPUT LINK</span>
                <span className="text-slate-300 font-bold break-all block">
                  s3://smme411-benefits/tenant-{businessInfo.name.toLowerCase().replace(/\s+/g, '-')}/{activePreviewBenefit.id}.md
                </span>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-black text-slate-300 uppercase font-mono">Simulated Automated Outcome</h4>
                
                {/* Personalize Output Representation */}
                <div className="bg-slate-950 text-slate-300 border border-slate-800 p-4 rounded-xl text-xs space-y-2 font-mono whitespace-pre-line leading-relaxed border-t-2 border-t-indigo-500 shadow-inner">
                  {/* Custom logic to format values for higher realism */}
                  {activePreviewBenefit.delivery
                    .replace("Thabo's Spaza", businessInfo.name)
                    .replace("Soweto", businessInfo.location)
                  }
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xxs font-mono">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                  <span className="text-slate-500 block uppercase font-bold">DEPLOYMENT ACTION</span>
                  <span className="text-slate-350">AI Workflow {activePreviewBenefit.agentName} executed successfully.</span>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                  <span className="text-slate-500 block uppercase font-bold">COHORT VALUE POOL</span>
                  <span className="text-emerald-400 font-extrabold">R {activePreviewBenefit.valueEst} Free Benefit</span>
                </div>
              </div>

              {/* CTA Row */}
              <div className="flex gap-2.5 pt-2">
                <button
                  onClick={() => {
                    const trackingData = `BEGIN:BENEFIT-CREDENTIAL\nID:${activePreviewBenefit.id}\nNAME:${activePreviewBenefit.name}\nISSUER:SMME411 Agency-in-a-BOX\nVALUE:R${activePreviewBenefit.valueEst}\nOWNER:${businessInfo.owner}\nORG:${businessInfo.name}\nEND:BENEFIT-CREDENTIAL`;
                    const blob = new Blob([trackingData], { type: 'text/plain' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `benefit_${activePreviewBenefit.id}_receipt.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                    if (triggerNotification) {
                      triggerNotification("Credential Receipt Downloaded", "Saved verification file locally.", "success");
                    }
                  }}
                  className="flex-1 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-300 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xxs font-extrabold uppercase font-mono tracking-wider"
                >
                  <Download className="w-3.5 h-3.5" />
                  Save Verification receipt
                </button>

                <button
                  onClick={() => {
                    setUpgradeTarget(activePreviewBenefit);
                    setActivePreviewBenefit(null);
                    setShowUpgradeModal(true);
                  }}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xxs font-extrabold uppercase font-mono tracking-widest shadow shadow-emerald-600/20"
                >
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                  Unlock Full Report
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* MODAL 2: UPGRADE PREMIUM OPTION */}
      {showUpgradeModal && upgradeTarget && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-scale-in">
            
            <div className="bg-gradient-to-r from-slate-950 to-emerald-950/40 p-5 border-b border-slate-850 flex justify-between items-center text-left">
              <div className="space-y-1">
                <span className="text-[9px] uppercase font-bold text-emerald-400 tracking-widest block font-mono">
                  PREMIUM UPGRADE PATHWAY
                </span>
                <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
                  Upgrade Free Advantage
                </h3>
              </div>
              <button 
                onClick={() => setShowUpgradeModal(false)}
                className="text-slate-400 hover:text-white text-lg font-bold font-mono bg-slate-900 px-2 py-1 rounded-lg border border-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-left font-sans">
              
              <div className="space-y-2">
                <span className="text-slate-500 text-xxs font-bold block uppercase font-mono">Selected Free Benefit</span>
                <h4 className="font-extrabold text-white text-sm shrink-0">{upgradeTarget.name}</h4>
                <p className="text-xxs text-slate-400">{upgradeTarget.description}</p>
              </div>

              {/* CONVERTING INFO BOX */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-3">
                <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                  <span className="text-[10px] text-emerald-400 font-mono tracking-wider font-extrabold uppercase">
                    PROPOSED HIGH-VALUE WORKFLOW
                  </span>
                  <span className="text-xs text-white uppercase font-black font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-right">
                    {upgradeTarget.upgradePath.cost}
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="text-slate-205 text-xs font-black">
                    🏆 {upgradeTarget.upgradePath.title}
                  </p>
                  <p className="text-xxs text-slate-400 leading-normal">
                    {upgradeTarget.upgradePath.description}
                  </p>
                </div>
              </div>

              {/* REASONS LIST */}
              <div className="space-y-2 font-mono text-[10px] text-slate-400 bg-slate-950/50 p-3 rounded-xl border border-slate-850/50">
                <div className="flex items-center gap-1.5 text-slate-300 font-bold uppercase text-[9px] mb-1">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Why upgrade via Agency-in-a-BOX:</span>
                </div>
                <div>• Auto-calculates precise dynamic invoice schedules</div>
                <div>• Enables 24/7 dedicated local compliance agents</div>
                <div>• Unlocks direct routing to SEFA and major private funders</div>
              </div>

              {/* ACTIONS ROW */}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setShowUpgradeModal(false)}
                  className="flex-1 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white font-black text-xxs tracking-wider uppercase py-2.5 rounded-xl transition-all"
                >
                  Keep Free Tier
                </button>

                <button
                  onClick={() => executeUpgrade(upgradeTarget)}
                  className="flex-1 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-mono text-xxs font-black tracking-widest uppercase py-2.5 rounded-xl shadow shadow-emerald-500/20 active:scale-95 transition-all text-center"
                >
                  Pay & Unlock Now
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
export default FreeBenefitsHub;
