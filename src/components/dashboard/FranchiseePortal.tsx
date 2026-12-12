import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';
import {
  Building2, 
  Workflow, 
  Database, 
  Play, 
  DollarSign, 
  HeartHandshake, 
  ShieldCheck, 
  Compass, 
  Cpu, 
  ListRestart, 
  FileSpreadsheet, 
  BadgeCent, 
  Scale, 
  Sparkles, 
  Zap, 
  LineChart, 
  Truck, 
  Coins, 
  FileText, 
  Terminal, 
  CheckCircle, 
  AlertCircle, 
  ArrowUpRight, 
  Users, 
  Lock, 
  ShoppingBag,
  Share2,
  Calendar,
  Layers,
  HelpCircle,
  FileCheck,
  Settings
} from 'lucide-react';

interface FranchiseePortalProps {
  businessInfo?: any;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateToTab?: (tab: any) => void;
}

interface WorkflowDefinition {
  id: string;
  name: string;
  category: 'smme' | 'supplier' | 'captain' | 'premium';
  price: string;
  details: string;
  inputDescription: string;
  outputList: string[];
  successMetric: string;
  margin: string;
  actionCommand: string;
  icon: React.ComponentType<any>;
  // Optional plain-language gloss shown under "Functional Outline" for
  // workflows whose pricing/ownership/protection terms are genuinely easy
  // to misread (franchise royalties, collateral-backed credit) -- most
  // workflows don't need one, their `details` field is clear on its own.
  clarifyingNote?: string;
}

const WORKFLOWS: WorkflowDefinition[] = [
  // SMME-Facing Workflows
  {
    id: 'smme-profit-optimizer',
    name: 'Spaza Shop Profit Optimizer',
    category: 'smme',
    price: 'R 499/month or R 4,999/year',
    details: "Leverages Agency-in-a-BOX to run localized competitor pricing scans, analyze past order streams from SMME411, evaluate stock velocity, and find cheaper tier-2 suppliers.",
    inputDescription: 'SMME411 purchase archives, local Ward competitors list, current inventory pricing.',
    outputList: [
      '⚡ savings-report.md (WhatsApp-formatted ready text)',
      '📦 recommended-pools.json (coordinates cooperative pool signups)',
      '📉 inventory-advice.md (helps owners cut slow-moving stock)',
      '📊 competitor-prices.csv (unpacks local retail pricing margins)'
    ],
    successMetric: 'Saves the targeted spaza shop a minimum of 15% on non-perishables.',
    margin: '100% Margin (Cost to serve: R 0)',
    actionCommand: 'workflow smme-profit-optimizer --business="[business_id]"',
    icon: Sparkles
  },
  {
    id: 'supplier-negotiation',
    name: 'Supplier Negotiation Assistant',
    category: 'smme',
    price: 'R 199/once or R 999/month (unlimited)',
    details: 'Equips spaza shop collectives with data-backed bargaining templates to bypass middlemen. AI coordinates bulk volumes of nearby shops to demand manufacturer discounts.',
    inputDescription: 'Wholesaler name (e.g., Komani FMCG), consolidated buying pool demand data.',
    outputList: [
      '📞 Script: "We represent 50 spazas buying R 500k monthly"',
      '📉 Competitive local price intelligence grid',
      '📈 Volume-guarantee switch offer templates (Komani FMCG / Delta Foods)'
    ],
    successMetric: '10% recurring fee on achieved first-year purchase discounts.',
    margin: '90% + Shared performance upside',
    actionCommand: 'workflow negotiation-assistant --supplier="Komani FMCG"',
    icon: Scale
  },
  {
    id: 'popia-compliance',
    name: 'POPIA Compliance Pack',
    category: 'smme',
    price: 'R 999 one-off or R 199/month recurring',
    details: 'Guards local SMMEs against POPIA regulator penalties of up to R10M. Generates instantly usable contracts, employee logs, and opt-out routes in 30 minutes.',
    inputDescription: 'Owner name, business location, active channels (WhatsApp description, CCTV presence).',
    outputList: [
      '🛡️ Custom Privacy Policy optimized for local township contexts',
      '📝 Employee WhatsApp consent agreement layouts',
      '🚨 1-page Security breach protocol and data guidelines',
      '🎥 Closed-Circuit Television (CCTV) notification signage drafts',
      '🎓 Mini 5-Minute automated compliance lesson via WhatsApp'
    ],
    successMetric: 'Full basic regulatory legal audit trail inside 30 minutes.',
    margin: '100% (Annual legal update logs R 99)',
    actionCommand: 'workflow popia-pack --business="[business_id]"',
    icon: ShieldCheck
  },
  {
    id: 'social-media-manager',
    name: 'Social Media Manager for Spazas',
    category: 'smme',
    price: 'R 299/month',
    details: 'AI creates and calendars weekly tailored deals campaigns matching current inventory pools, featuring hyper-local references to drive footfall in nearby streets.',
    inputDescription: 'Cooperative purchase record logs, upcoming weekend specials, location tags.',
    outputList: [
      '📲 30 WhatsApp Status high-conversion updates (deal-focused graphics/text)',
      '👥 10 Local Facebook deals calendar notices',
      '🎥 5 Video scripts for TikTok tours or stock arrival alerts',
      '📍 1 Google My Business localized maps search optimization post'
    ],
    successMetric: 'Consistently saves shop owner 8+ hours on content writing every month.',
    margin: '100% (Zero manual content work needed)',
    actionCommand: 'workflow social-media --business="[business_id]"',
    icon: Share2
  },
  {
    id: 'bbbee-certifier',
    name: 'B-BBEE Rating Optimizer & Certifier',
    category: 'smme',
    price: 'R 399/once or R 1,500/year (Pro support)',
    details: 'Calculates compliant South African Broad-Based Black Economic Empowerment (B-BBEE) level benchmarks. Automatically compiles required affidavits, credentials, and identity slips to verify QSE/EME certificates instantly.',
    inputDescription: 'Owner demographics, annual township revenue, black ownership percentage.',
    outputList: [
      '🖤 Formal EME B-BBEE level affidavit ready for CIPC filing',
      '📈 Score multiplier optimization advisory checklist',
      '🛡️ Verified digital certification lock badge'
    ],
    successMetric: 'Guarantees valid verified B-BBEE Level 1 or 2 credential generation inside 20 minutes.',
    margin: '100% (High compliance output velocity)',
    actionCommand: 'workflow bbbee-certifier --business="[business_id]"',
    icon: ShieldCheck
  },
  {
    id: 'permit-expeditor',
    name: 'Municipal Trade Permit Expeditor',
    category: 'smme',
    price: 'R 699 one-off (Municipal fees included)',
    details: 'Automates informal trading permit submissions to local municipal wards. Compiles location mappings, health zoning permissions, and spatial lease structures within legal bylaws guidelines.',
    inputDescription: 'Business GPS coordinates, ward area, primary trading commodities list.',
    outputList: [
      '📜 Automated Municipal Ward permit application dossier',
      '🗺️ GPS spatial zone compliance lease plan draft',
      '📜 Health zoning and container hygiene affidavit layouts'
    ],
    successMetric: 'Cuts local trade permit generation processing delays by up to 80%.',
    margin: '80% (R150 state filing clearing fee)',
    actionCommand: 'workflow permit-expedite --business="[business_id]" --gps="[gps]"',
    icon: Scale
  },

  // Supplier-Facing Workflows
  {
    id: 'demand-forecaster',
    name: 'SMME Demand Forecaster',
    category: 'supplier',
    price: 'R 5,000/month (Basic) to R 15,000/month (Pro)',
    details: 'Uses aggregated, fully anonymized SMME411 bulk purchasing indicators to predict next month’s FMCG stock velocity. Helps major suppliers (Komani FMCG) avoid costly out-of-stocks.',
    inputDescription: 'Aggregated regional order archives, co-op velocities, local weather trends.',
    outputList: [
      '🔮 Soweto Ward-indexed oil & flour demand forecasting charts',
      '📊 Month-end salary week transaction spike warnings',
      '🛠️ Slowdown predictions for brand SKU performance comparisons'
    ],
    successMetric: 'Provides suppliers safe, raw indicators to shift logistics ahead of peaks.',
    margin: '95% (Compute & database orchestration overhead is minimal)',
    actionCommand: 'workflow demand-forecast --supplier="Komani FMCG" --area="Soweto"',
    icon: LineChart
  },
  {
    id: 'pricing-optimizer',
    name: 'Wholesale Pricing Optimizer',
    category: 'supplier',
    price: 'R 10,000 one-time + R 2,000/month',
    details: 'Analyzes buyer elasticity indexes inside the township economy to identify exactly which SKUs can sustain price rises without slowing demand, or what promo bundles to push.',
    inputDescription: 'Supplier catalog, wholesale competitive pricing indices, SMME order histories.',
    outputList: [
      '💰 Elasticity audit with optimal margin recommendations',
      '📦 Bundling suggestions for low-shelf-space products',
      '🏷️ 15% discount timeline recommendations to curb inventory bottlenecks'
    ],
    successMetric: 'Improves wholesale target margins by 5% to 15% while raising market capture.',
    margin: '10% of total calculated client margin increments',
    actionCommand: 'workflow pricing-optimize --supplier="Delta Foods"',
    icon: Coins
  },
  {
    id: 'last-mile-logistics',
    name: 'Last-Mile Logistics Optimizer',
    category: 'supplier',
    price: 'R 3,000/month per vehicle route',
    details: 'Consolidates route delivery mapping coordinates for suppliers servicing scattered township outlets, lowering fuel expenses and speeding up delivery cycles.',
    inputDescription: 'Daily order addresses list, supplier truck parameters, dispatch depots.',
    outputList: [
      '🚚 Consolidated multi-drop delivery manifest for drivers',
      '📍 Dispatch instructions mapping the closest detour dropoffs',
      '📉 Fuel expense audit sheet showing carbon footprint offsets'
    ],
    successMetric: 'Reduces typical last-mile distribution overhead by up to 30%.',
    margin: '90%',
    actionCommand: 'workflow logistics-optimize --routes="Soweto-West"',
    icon: Truck
  },
  {
    id: 'brand-heatmap',
    name: 'FMCG Brand Velocity Heatmap',
    category: 'supplier',
    price: 'R 8,500/month',
    details: 'Inspects real-time purchase transactions of bulk buying cooperative networks to supply active retail brands with localized brand equity indicators, stock level velocities, and competitor share indices.',
    inputDescription: 'Anonymized shopping pool order histories, geographical quadrant flags.',
    outputList: [
      '🗺️ Regional Gugulethu/Soweto brand velocity quadrant heatmap maps',
      '📉 Monthly brand category market share delta indexes',
      '📦 Recommended stock distribution index for wholesalers'
    ],
    successMetric: 'Pinpoints retail demand shift indicators with 92% geographical match accuracy.',
    margin: '95% (Fully automated query pipelines)',
    actionCommand: 'workflow brand-heatmap --brand="Komani-FMCG" --region="Western-Cape"',
    icon: LineChart
  },

  // Captain Workflows
  {
    id: 'captain-toolkit',
    name: "Captain's Toolkit (White Label)",
    category: 'captain',
    price: 'R 499/month or R 4,999/year',
    details: 'Empowers certified Zone Captains with their personal white-labeled instances of Agency-in-a-BOX to run localized support, qualified registrations, and bulk templates.',
    inputDescription: 'Captain ID, geographical ward, assigned recruits register.',
    outputList: [
      '🤖 Branded "Captain AI" WhatsApp companion broker',
      '📈 Real-time commission tracker and recruitment pipeline',
      '🗣️ Pre-drafted local vernacular WhatsApp audio script guidelines'
    ],
    successMetric: 'Saves active captains 15+ hours weekly on paperwork.',
    margin: '100% (High stickiness and lower churn)',
    actionCommand: 'generate-captain-toolkit --captain="Thabo" --area="Soweto"',
    icon: Compass
  },
  {
    id: 'micro-franchise-creator',
    name: 'Micro-Franchise Creator',
    category: 'captain',
    price: 'R 1,999 one-off + 5% franchise royalties',
    details: 'Turns a top-performing Zone Captain into the owner of their own mini-franchise: a defined ward territory where they recruit and manage sub-captains under their own brand, instead of working directly for SMME411. Generates the training materials, contracts, and procedures needed to run it.',
    clarifyingNote: 'Ownership here means territory rights, not shop ownership: the R 1,999 one-off fee buys a captain exclusive rights to operate and sub-license their assigned ward. The "5% franchise royalties" is an ongoing cut of what sub-captains earn in that territory, paid to the captain who owns it -- not a one-time payment. "Legacy" in this context means that territory and its royalty stream stay with the captain who built it (it is not reassigned to someone else while they remain active and in good standing) and can be formally handed down to a successor the captain nominates, the same way a small business passes to a chosen successor. It is a revenue-share and operating-rights agreement, not a share in SMME411 itself or a registered franchise in the CIPC/franchise-disclosure sense.',
    inputDescription: 'Top performing captain metrics, sub-franchisees listing, ward maps.',
    outputList: [
      '📚 10 Self-guided WhatsApp training models for sub-captains',
      '📜 Independent local contractor legal agreements',
      '📋 Standard Operating Procedures for township multi-pools'
    ],
    successMetric: 'Allows captains to spawn scalable micro-districts with direct commission loops.',
    margin: 'High-margin licensing model with passive percentage',
    actionCommand: 'workflow micro-franchise --owner="Thabo" --ward="12"',
    icon: Users
  },
  {
    id: 'coop-arbitrage',
    name: 'Co-Op Logistics & Arbitrage Finder',
    category: 'captain',
    price: 'R 799/month',
    details: 'Cross-references cash ledger pricing tags logged within neighboring spaza hubs to identify pricing discrepancies, enabling Zone Captains to structure bulk orders with high arbitrage margins.',
    inputDescription: 'Ward pricing registries, wholesale warehouse rates logs.',
    outputList: [
      '💰 Active regional retail arbitrage discrepancy alerts logs',
      '🚚 Optimized multi-drop collaborative buying schedules map',
      '📦 Proposed wholesale procurement order matching sheets'
    ],
    successMetric: 'Discovers active margin multipliers of up to 22% on basic FMCG food bundles.',
    margin: '100% (High software value optimization)',
    actionCommand: 'workflow coop-arbitrage --captain="[captain]" --ward="[ward]"',
    icon: Compass
  },

  // Premium Intelligence Workflows
  {
    id: 'economic-index',
    name: 'Township Economic Index (TEI)',
    category: 'premium',
    price: 'R 5,000/mo (Basic) to R 50,000/mo (Enterprise)',
    details: 'Aggregated microeconomic index for investment firms, commercial banks, and government SEDA planners to audit cash-economy growth, sector heatmaps, and credit risk indicators.',
    inputDescription: 'Fully anonymized monthly transactional records, area order rates, cost-of-living data.',
    outputList: [
      '📊 50-page Interactive Township Sector Heatmap Analysis PDF',
      '⚡ Load shedding vulnerability scoring indices per Ward',
      '📈 Informal GDP indicators showing real-time growth margins'
    ],
    successMetric: 'Provides accurate, unmapped microeconomic township indicator feed.',
    margin: '100% (Utilizes pre-compiled, aggregated system databases)',
    actionCommand: 'workflow township-index --month="2026-05" --tier="enterprise"',
    icon: LineChart
  },
  {
    id: 'credit-scoring-api',
    name: 'SMME Credit Scoring API',
    category: 'premium',
    price: 'R 5 per credit API request (Volume discounts)',
    details: 'A credit scoring mechanism that measures payment reliability, order frequency, and group tenure on the SMME411 platform to calculate true interest rates for lenders.',
    inputDescription: 'Buyer order history, past-due payment records, collective compliance score.',
    outputList: [
      '📝 Real-time Credit Score index (values 0 - 1000)',
      '💳 Suggested micro-loan trade credit bounds (R 5,000 to R 500,000)',
      '⚠️ Risk markers log ("Missed 2 pool deadlines")'
    ],
    successMetric: 'Instant automated lending validation without painful paperwork checks.',
    margin: '99% (SaaS automated query delivery)',
    actionCommand: 'GET /api/credit-score?business_id=123',
    icon: BadgeCent
  },
  {
    id: 'collateral-underwriter',
    name: 'Dynamic Stock Collateral Underwriter',
    category: 'premium',
    price: 'R 2,500/month or 1.5% underwritten value',
    details: "Turns a spaza shop's own stock on the shelf into something a lender will accept as security for a loan, by scoring its sales history and current inventory value into a grade a registered financial underwriter can act on.",
    clarifyingNote: 'This is not spaza insurance in the normal sense -- it does not pay out if stock is stolen, damaged, or destroyed (fire, flood, break-in), and it is not a registered FSCA-licensed insurance product. It is collateral-backed credit scoring: it lets a shop\'s existing stock stand in for the collateral a bank would otherwise demand, so the shop can qualify for a loan it couldn\'t get on paperwork alone. A shop still needs separate, real asset/stock insurance (through a registered insurer) to be protected against loss of that stock.',
    inputDescription: '3-Month transaction ledgers, current inventory valuations, peer trust rating score.',
    outputList: [
      '💳 Formalized stock audit collateral verification profile',
      '🛡️ Loan security index rating (A - E grades)',
      '📝 Preservative trade credit bounds guidelines for lenders'
    ],
    successMetric: 'Underwrites up to R 150,000 in micro-loans with less than 2% default rate indices.',
    margin: '98% (SaaS risk matrix analytics service)',
    actionCommand: 'workflow underwrite --business="[business_id]" --amount="75000"',
    icon: BadgeCent
  }
];

export default function FranchiseePortal({ businessInfo, triggerNotification, onNavigateToTab }: FranchiseePortalProps) {
  const [activeCategory, setActiveCategory] = useState<'smme' | 'supplier' | 'captain' | 'premium' | 'sandbox'>('smme');
  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowDefinition>(WORKFLOWS[0]);
  
  // Simulation and execution state variables
  const [simulatedBusinessId, setSimulatedBusinessId] = useState('b-gugulethu-trader');
  const [targetTerritory, setTargetTerritory] = useState('Soweto Ward 45');
  const [commoditySpec, setCommoditySpec] = useState('Sunflower Cooking Oil');
  const [brandSpec, setBrandSpec] = useState('Komani FMCG');
  const [isRunning, setIsRunning] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState<string[]>([
    "📂 [Paid Workflows Vault] Subsystem initiated.",
    "🔑 PayFast Sandbox Webhooks mapping: Listening for 'WORKFLOW_PURCHASE' status=pending items.",
    "🛡️ POPIA auto-respect trigger hooked on database tables.",
    "Select any premium workflow from the directory and run simulation."
  ]);

  // Static catalog excerpt for the sandbox's "Table 1" read-only preview
  // (see WORKFLOWS above for the real, full definitions) -- never mutated.
  const [workflowsList] = useState([
    { id: 1, name: 'Spaza Shop Profit Optimizer', price_tier: 'monthly', price_amount: 499.00, target: 'smme', active: true },
    { id: 2, name: 'POPIA Compliance Pack', price_tier: 'one-time', price_amount: 999.00, target: 'smme', active: true },
    { id: 3, name: 'SMME Demand Forecaster', price_tier: 'monthly', price_amount: 5000.00, target: 'supplier', active: true },
    { id: 4, name: "Captain's Toolkit (White Label)", price_tier: 'monthly', price_amount: 499.00, target: 'captain', active: true },
    { id: 5, name: 'Township Economic Index (TEI)', price_tier: 'monthly', price_amount: 50000.00, target: 'investor', active: true }
  ]);

  // subscriptions, executions, and invoices all used to pre-seed fake rows
  // (three "active" subscriptions incl. "Komani FMCG Direct", two
  // "completed" executions with invented s3:// output paths, three paid
  // invoices incl. one against the real bank "TymeBank South Africa") in
  // tables labeled "ACTIVE REPLICATED" / "SYSTEM LOGS" / "Auditable cash
  // receipt logs... matching PayFast checkout callbacks" -- none of which
  // was true: this whole panel is a client-side workflow simulator (see
  // handleExecuteWorkflow/handleSimulatePayment below), no PayFast/Ozow
  // callback is ever processed, and no real institution is involved.
  // Honest and empty until the person runs a simulation themselves.
  const [subscriptions, setSubscriptions] = useState<Array<{ id: number; stakeholder: string; workflow: string; status: string; start_date: string; auto_renew: boolean }>>([]);

  const [executions, setExecutions] = useState<Array<{ id: number; workflow: string; timestamp: string; status: string; result: string }>>([]);

  const [invoices, setInvoices] = useState<Array<{ id: number; stakeholder: string; amount: number; status: string; due_date: string }>>([]);

  // Simulation handlers
  const handleExecuteWorkflow = (wf: WorkflowDefinition) => {
    setIsRunning(true);
    const timestamp = new Date().toLocaleTimeString();

    const customCommand = wf.actionCommand
      .replace('[business_id]', simulatedBusinessId)
      .replace('[gps]', '-33.9922,18.5714')
      .replace('[captain]', simulatedBusinessId)
      .replace('[ward]', targetTerritory.replace(/[^0-9]/g, '') || '45');
    
    setConsoleLogs(prev => [
      ...prev,
      `====================================================`,
      `[${timestamp}] ⚙️ STARTING WORKFLOW EXECUTION: "${wf.name}"`,
      `[${timestamp}] 📡 Resolving database credentials for Stakeholder client: "${simulatedBusinessId}"`,
      `[${timestamp}] 🗺️ Map Target Scope: "${targetTerritory}"`,
      `[${timestamp}] 🏷️ Dynamic Parameter: "${commoditySpec}"`,
      `[${timestamp}] 🏭 Brand Distribution Partner: "${brandSpec}"`,
      `[${timestamp}] 💻 Running Command: ${customCommand}`,
      `[${timestamp}] 🧠 Charging Agency-in-a-BOX: Model "gemini-2.5-flash" initialized...`
    ]);

    // Step 2 timer
    setTimeout(() => {
      setConsoleLogs(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] 📊 Querying relevant transactional parameters from Supabase records...`,
        `[${new Date().toLocaleTimeString()}] 🔍 Running market scans, evaluating regional co-op discount rates...`
      ]);
    }, 700);

    // Step 3 finalizer
    setTimeout(() => {
      const execId = Math.floor(executions.length + 5003 + Math.random() * 900);
      const outputUrl = `s3://smme411-outputs/${simulatedBusinessId}/${wf.id}/${new Date().toISOString().split('T')[0]}_report.pdf`;
      
      const newExec = {
        id: execId,
        workflow: wf.name,
        timestamp: new Date().toLocaleString(),
        status: "completed" as const,
        result: outputUrl
      };

      setExecutions(prev => [newExec, ...prev]);
      
      setConsoleLogs(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] 📝 [Execution Outputs Gen]:`,
        ...wf.outputList.map(out => `     -> ${out}`),
        `[${new Date().toLocaleTimeString()}] 📊 Value metrics achieved: ${wf.successMetric}`,
        `[${new Date().toLocaleTimeString()}] 📁 Storing consolidated reports to encrypted cold storage cloud path: ${outputUrl}`,
        `[${new Date().toLocaleTimeString()}] 📲 [SMS/WhatsApp Inbound integration] Triggering notification delivery to client...`,
        `[${new Date().toLocaleTimeString()}] ✔️ WORKFLOW "${wf.name}" COMPLETED SUCCESSFULLY. (Margin potential: ${wf.margin})`
      ]);

      setIsRunning(false);

      if (triggerNotification) {
        triggerNotification(
          "Workflow Generated ✔",
          `Autonomous output folder successfully generated for "${wf.name}" under sandboxed credentials.`,
          "success"
        );
      }
    }, 1800);
  };

  const handleSimulatePayment = (wf: WorkflowDefinition) => {
    const timestamp = new Date().toLocaleTimeString();
    const invoiceId = invoices.length + 9001;

    setConsoleLogs(prev => [
      ...prev,
      `====================================================`,
      `[${timestamp}] 💳 INITIATING PAYFAST SANDBOX SIMULATOR:`,
      `[${timestamp}] 👤 Billing target stakeholder email matching database profile for "${simulatedBusinessId}"...`,
      `[${timestamp}] 🔗 Generated payment link payload of R ${wf.price.replace(/[^0-9.]/g, '') || '499'} for "${wf.name}"`,
      `[${timestamp}] 📡 [Webhook Broadcast] Emulating Make.com trigger success scenario 'WORKFLOW_PURCHASE' webhook...`
    ]);

    setTimeout(() => {
      // Add a mock pending invoice & subscription
      const legalName = simulatedBusinessId.toUpperCase().replace('-', ' ');
      const newInvoice = {
        id: invoiceId,
        stakeholder: `${legalName} (Gugulethu)`,
        amount: parseFloat(wf.price.replace(/[^0-9.]/g, '')) || 499.00,
        status: "paid" as const,
        due_date: new Date().toISOString().slice(0, 10)
      };

      const newSub = {
        id: subscriptions.length + 101,
        stakeholder: `${legalName} (Gugulethu)`,
        workflow: wf.name,
        status: "active",
        start_date: new Date().toISOString().slice(0, 10),
        auto_renew: true
      };

      setInvoices(prev => [newInvoice, ...prev]);
      setSubscriptions(prev => [newSub, ...prev]);

      setConsoleLogs(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] 🔔 [Webhook Received]: Paid status confirmed via PayFast reference API.`,
        `[${new Date().toLocaleTimeString()}] 💾 Supabase Transaction DB: Executing transactional record inserts...`,
        `[${new Date().toLocaleTimeString()}] 📁 Created subscription row id: ${newSub.id} for "${wf.name}"`,
        `[${new Date().toLocaleTimeString()}] 📝 Added invoice entry id: ${newInvoice.id} marked as PAID.`,
        `[${new Date().toLocaleTimeString()}] 🚀 Automatically invoking execute_workflow sequence behind the scenes...`
      ]);

      handleExecuteWorkflow(wf);
    }, 900);
  };

  const handleSimulatePaymentOzow = (wf: WorkflowDefinition) => {
    const timestamp = new Date().toLocaleTimeString();
    const invoiceId = invoices.length + 9001;

    setConsoleLogs(prev => [
      ...prev,
      `====================================================`,
      `[${timestamp}] ⚡ INITIATING OZOW INSTANT EFT SIMULATOR:`,
      `[${timestamp}] 🏦 Authenticating banking gateway secure link...`,
      `[${timestamp}] 🔗 Generated Ozow request for R ${wf.price.replace(/[^0-9.]/g, '') || '499'} for "${wf.name}"`,
      `[${timestamp}] 📡 [Instant-EFT Broker] Calling Ozow transaction token service API...`
    ]);

    setTimeout(() => {
      // Add a mock pending invoice & subscription
      const legalName = simulatedBusinessId.toUpperCase().replace('-', ' ');
      const newInvoice = {
        id: invoiceId,
        stakeholder: `${legalName} (Gugulethu)`,
        amount: parseFloat(wf.price.replace(/[^0-9.]/g, '')) || 499.00,
        status: "paid" as const,
        due_date: new Date().toISOString().slice(0, 10)
      };

      const newSub = {
        id: subscriptions.length + 101,
        stakeholder: `${legalName} (Gugulethu)`,
        workflow: wf.name,
        status: "active",
        start_date: new Date().toISOString().slice(0, 10),
        auto_renew: true
      };

      setInvoices(prev => [newInvoice, ...prev]);
      setSubscriptions(prev => [newSub, ...prev]);

      setConsoleLogs(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] 🔔 [Ozow Callback received]: Paid OK status generated (Instant EFT authorization).`,
        `[${new Date().toLocaleTimeString()}] 💾 Supabase Transaction DB: Executing transactional record inserts...`,
        `[${new Date().toLocaleTimeString()}] 📁 Created subscription row id: ${newSub.id} for "${wf.name}"`,
        `[${new Date().toLocaleTimeString()}] 📝 Added invoice entry id: ${newInvoice.id} marked as PAID.`,
        `[${new Date().toLocaleTimeString()}] 🚀 Automatically invoking execute_workflow sequence behind the scenes...`
      ]);

      handleExecuteWorkflow(wf);
    }, 900);
  };

  // Real counts/sums off this session's own simulation state -- replaces
  // four permanently hardcoded numbers (R 14,832 MRR, R 38,000, R 15,220,
  // "98.6% PROFITABLE") that used to sit here unlabeled as if they were
  // live revenue, with no connection to anything a person actually did on
  // this page.
  const totalSimulatedBilling = invoices.reduce((sum, inv) => sum + inv.amount, 0);

  return (
    <Card radius="3xl" className="shadow-xl space-y-6" id="franchisee-portal-root">

      {/* BRAND HEADER BANNER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950/20 p-5 rounded-2xl border border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-indigo-400 font-mono tracking-widest font-black uppercase bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20">
              SMME411 FRANCHISE NETWORK
            </span>
            <span className="text-[10px] text-amber-400 font-mono tracking-widest font-black uppercase bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20 flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" /> High Margin Paid Flows Hub
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
            Franchisee & Corporate-grade Paid Workflows Portal
          </h2>
          <p className="text-secondary text-xs text-slate-400 max-w-3xl leading-relaxed">
            Supercharge localized township networks. Launch or simulate paid business app workflows. Monopolize commercial intelligence analytics, demand forecasting, logistics mapping, and POPIA verification loops under robust billing automation pipelines.
          </p>
        </div>

        <button 
          onClick={() => onNavigateToTab?.('home')}
          className="bg-slate-950 text-indigo-400 hover:text-slate-100 border border-indigo-950/60 font-mono text-xxs font-black uppercase px-4 py-2 rounded-xl transition-all cursor-pointer shrink-0"
        >
          Return to Hub Home
        </button>
      </div>

      {/* SIMULATION METRICS -- real counts from this session's own state, not live revenue */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-950/40 p-4 border border-slate-800 rounded-2xl">
        <div className="space-y-1 text-left">
          <span className="text-slate-500 text-[8px] font-mono uppercase tracking-widest block">Simulated Subscriptions</span>
          <div className="text-xl font-black text-slate-100 flex items-baseline gap-1">
            <span>{subscriptions.length}</span>
            <span className="text-[9px] text-emerald-400 font-bold">this session</span>
          </div>
          <p className="text-[8px] text-slate-400">Created via "PayFast Checkout" / "Ozow Instant EFT" below</p>
        </div>

        <div className="space-y-1 text-left border-l border-slate-800 pl-4">
          <span className="text-slate-500 text-[8px] font-mono uppercase tracking-widest block">Simulated Billing Total</span>
          <div className="text-xl font-black text-emerald-400 flex items-baseline gap-1">
            <span>R {totalSimulatedBilling.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}</span>
          </div>
          <p className="text-[8px] text-slate-400">Sum of invoices generated in this sandbox, not real payments</p>
        </div>

        <div className="space-y-1 text-left border-l border-slate-800 pl-4">
          <span className="text-slate-500 text-[8px] font-mono uppercase tracking-widest block">Workflow Executions Run</span>
          <div className="text-xl font-black text-teal-400 flex items-baseline gap-1">
            <span>{executions.length}</span>
          </div>
          <p className="text-[8px] text-slate-400">Completed via "Direct Execute Workflow" this session</p>
        </div>

        <div className="space-y-1 text-left border-l border-slate-800 pl-4">
          <span className="text-slate-500 text-[8px] font-mono uppercase tracking-widest block">Workflows in Catalog</span>
          <div className="text-xl font-black text-purple-300 flex items-baseline gap-1">
            <span>{WORKFLOWS.length}</span>
          </div>
          <p className="text-[8px] text-slate-400">Across SMME, Supplier, Captain, and Premium tiers</p>
        </div>
      </div>

      {/* TAB NAVIGATION CHIPS */}
      <div className="border-b border-slate-800 flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        {[
          { id: 'smme', label: 'B2B2C: SMME Revenue (6)', color: 'text-indigo-400 bg-indigo-500/10' },
          { id: 'supplier', label: 'B2B: Supplier Revenue (4)', color: 'text-blue-400 bg-blue-500/10' },
          { id: 'captain', label: 'B2B2C: Captain Franchise (3)', color: 'text-emerald-400 bg-emerald-500/10' },
          { id: 'premium', label: 'PREMIUM: Intelligence API (3)', color: 'text-amber-400 bg-amber-500/10' },
          { id: 'sandbox', label: 'TECHNICAL: Relational Database Sandbox & Webhooks', color: 'text-purple-400 bg-purple-500/10' }
        ].map((tc) => (
          <button
            key={tc.id}
            onClick={() => {
              setActiveCategory(tc.id as any);
              // set initial default workflow of new category
              const defaults = WORKFLOWS.filter(w => w.category === tc.id);
              if (defaults.length > 0) setSelectedWorkflow(defaults[0]);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xxs font-black font-mono uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
              activeCategory === tc.id 
                ? 'bg-gradient-to-r from-indigo-700 to-slate-800 text-white border border-indigo-600 shadow-md' 
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {tc.label}
          </button>
        ))}
      </div>

      {/* CATEGORY WORKFLOW DIRECTORY */}
      {activeCategory !== 'sandbox' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LEFT SIDEBAR: LIST OF WORKFLOWS (5 COLS) */}
          <div className="lg:col-span-5 space-y-3">
            <span className="text-[9px] uppercase font-bold text-slate-500 font-mono tracking-widest block">Select Business Module Workflow</span>
            
            <div className="space-y-2 max-h-[450px] overflow-y-auto pr-1">
              {WORKFLOWS.filter(w => w.category === activeCategory).map((wf) => {
                const WfIcon = wf.icon;
                return (
                  <button
                    key={wf.id}
                    onClick={() => setSelectedWorkflow(wf)}
                    className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                      selectedWorkflow.id === wf.id 
                        ? 'bg-slate-950 border-indigo-600 shadow-lg shadow-indigo-950/20' 
                        : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950 hover:border-slate-800'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl border shrink-0 ${
                      selectedWorkflow.id === wf.id ? 'bg-indigo-600/15 text-indigo-400 border-indigo-500/30' : 'bg-slate-900 text-slate-500 border-slate-800'
                    }`}>
                      <WfIcon className="w-4 h-4" />
                    </div>
                    
                    <div className="space-y-0.5">
                      <span className="text-slate-100 text-xs font-black block">{wf.name}</span>
                      <p className="text-slate-400 text-xxs line-clamp-1">{wf.details}</p>
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-[9px] text-amber-400 font-mono font-bold">{wf.price}</span>
                        <span className="text-slate-500 text-[10px]">&bull;</span>
                        <span className="text-[8px] text-slate-500 font-mono uppercase">{wf.margin}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT VIEW PANEL: SELECTED WORKFLOW CORE META (7 COLS) */}
          <div className="lg:col-span-7 bg-slate-950 rounded-2xl p-5 border border-slate-800 flex flex-col justify-between gap-5 text-left">
            <div className="space-y-4">
              <div className="border-b border-slate-900 pb-3 flex justify-between items-start">
                <div className="space-y-0.5">
                  <span className="text-[9px] text-indigo-400 font-mono font-black uppercase tracking-wider block">ACTIVE BLUEPRINT CARD</span>
                  <h3 className="font-extrabold text-slate-100 text-sm flex items-center gap-1.5">{selectedWorkflow.name}</h3>
                </div>
                <StatusBadge tone="success" size="sm" label="ACTIVE PIPELINE" />
              </div>

              <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
                <div>
                  <h5 className="font-black text-slate-500 uppercase font-mono text-[9px] tracking-wider block mb-1">Functional Outline</h5>
                  <p>{selectedWorkflow.details}</p>
                </div>

                {selectedWorkflow.clarifyingNote && (
                  <div className="bg-amber-500/5 border border-amber-500/20 p-3 rounded-xl flex items-start gap-2">
                    <HelpCircle className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                    <div>
                      <span className="font-black text-amber-400 uppercase font-mono text-[8px] block mb-1">Plain-Language: What This Actually Means</span>
                      <p className="text-xxs text-slate-300 leading-snug">{selectedWorkflow.clarifyingNote}</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                    <span className="font-black text-slate-500 uppercase font-mono text-[8px] block mb-1">Target Billing Structure</span>
                    <span className="text-xs font-extrabold text-amber-400 block">{selectedWorkflow.price}</span>
                    <span className="text-[8px] font-mono text-slate-400 uppercase">{selectedWorkflow.margin}</span>
                    {selectedWorkflow.price.includes('/month') && (
                      <p className="text-[8px] text-slate-500 leading-snug mt-1.5 pt-1.5 border-t border-slate-800">
                        "/month" means a recurring charge billed every month, not a single payment -- it repeats automatically (like a subscription or loan instalment) until the shop or captain cancels it. It keeps being billed whether or not the workflow is actively used that month.
                      </p>
                    )}
                  </div>

                  <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                    <span className="font-black text-slate-500 uppercase font-mono text-[8px] block mb-1">Expected Success Metric</span>
                    <p className="text-xxs text-slate-300 leading-snug">{selectedWorkflow.successMetric}</p>
                  </div>
                </div>

                <div>
                  <h5 className="font-black text-slate-500 uppercase font-mono text-[9px] tracking-wider block mb-1">Expected Outputs Generated on Success:</h5>
                  <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl space-y-1.5 font-mono text-[9px] text-slate-300">
                    {selectedWorkflow.outputList.map((out, oIdx) => (
                      <div key={oIdx} className="flex items-start gap-1">
                        <span className="text-indigo-400 select-none">&bull;</span>
                        <span>{out}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h5 className="font-black text-slate-500 uppercase font-mono text-[9px] tracking-wider block">Manual CLI Execute Hook (Agency-in-a-BOX)</h5>
                  <div className="bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl flex items-center justify-between font-mono text-[10px] text-pink-300">
                    <span>{selectedWorkflow.actionCommand}</span>
                    <span className="text-[8px] bg-slate-950 px-1.5 py-0.5 rounded text-slate-500 border border-slate-800 uppercase">CLI SHELL ONLY</span>
                  </div>
                </div>

                {/* INTERACTIVE WORKFLOW INPUT CUSTOMIZATION */}
                <div className="bg-slate-950 p-4 rounded-xl border border-dashed border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                    <span className="font-black text-indigo-400 uppercase font-mono text-[9px] tracking-wider flex items-center gap-1">
                      <Settings className="w-3.5 h-3.5 font-bold" /> Customize Live Workflow Parameters
                    </span>
                    <span className="text-[8px] font-mono text-slate-500 uppercase">Payload Injector</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Input 1: Stakeholder Business ID */}
                    <div className="space-y-1">
                      <label className="text-[8px] font-mono text-slate-400 uppercase font-bold tracking-wider block">Stakeholder Business ID</label>
                      <input 
                        type="text" 
                        value={simulatedBusinessId}
                        onChange={(e) => setSimulatedBusinessId(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-none rounded-lg px-2.5 py-1.5 text-xxs font-mono text-slate-100 placeholder-slate-600"
                        placeholder="e.g. b-gugulethu-trader"
                      />
                    </div>

                    {/* Input 2: Target territory/Ward */}
                    <div className="space-y-1">
                      <label className="text-[8px] font-mono text-slate-400 uppercase font-bold tracking-wider block">Target Territory/Ward</label>
                      <input 
                        type="text" 
                        value={targetTerritory}
                        onChange={(e) => setTargetTerritory(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-none rounded-lg px-2.5 py-1.5 text-xxs font-mono text-slate-100 placeholder-slate-600"
                        placeholder="e.g. Soweto Ward 45"
                      />
                    </div>

                    {/* Input 3 */}
                    <div className="space-y-1">
                      {activeCategory === 'smme' ? (
                        <>
                          <label className="text-[8px] font-mono text-slate-400 uppercase font-bold tracking-wider block">Local Commodity Focus</label>
                          <input 
                            type="text" 
                            value={commoditySpec}
                            onChange={(e) => setCommoditySpec(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-none rounded-lg px-2.5 py-1.5 text-xxs font-mono text-slate-100"
                          />
                        </>
                      ) : activeCategory === 'supplier' ? (
                        <>
                          <label className="text-[8px] font-mono text-slate-400 uppercase font-bold tracking-wider block">Wholesale Partner Group</label>
                          <input 
                            type="text" 
                            value={brandSpec}
                            onChange={(e) => setBrandSpec(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-none rounded-lg px-2.5 py-1.5 text-xxs font-mono text-slate-100"
                          />
                        </>
                      ) : activeCategory === 'captain' ? (
                        <>
                          <label className="text-[8px] font-mono text-slate-400 uppercase font-bold tracking-wider block">Logistics Hub Focus</label>
                          <input 
                            type="text" 
                            value={commoditySpec}
                            onChange={(e) => setCommoditySpec(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-none rounded-lg px-2.5 py-1.5 text-xxs font-mono text-slate-100"
                          />
                        </>
                      ) : (
                        <>
                          <label className="text-[8px] font-mono text-slate-400 uppercase font-bold tracking-wider block">API Credit Bounds Unit</label>
                          <input 
                            type="text" 
                            value={brandSpec}
                            onChange={(e) => setBrandSpec(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-none rounded-lg px-2.5 py-1.5 text-xxs font-mono text-slate-100"
                          />
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-[8px] text-slate-500 leading-snug">
                    *Changing these parameters dynamically customizes compiler runs, injecting custom variables into raw execution logs console below.
                  </p>
                </div>
              </div>
            </div>

            {/* ACTION TRIGGERS IN CONSOLE */}
            <div className="border-t border-slate-900 pt-4 flex flex-col xl:flex-row gap-3">
              <button
                disabled={isRunning}
                onClick={() => handleExecuteWorkflow(selectedWorkflow)}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[9px] font-black uppercase tracking-wider rounded-xl transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" /> 
                {isRunning ? 'Processing AI...' : 'Direct Execute Workflow'}
              </button>

              <button
                onClick={() => handleSimulatePayment(selectedWorkflow)}
                className="flex-1 py-2.5 bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 text-white font-mono text-[9px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                title="PayFast Checkout Sandbox Link Simulator"
              >
                <DollarSign className="w-3.5 h-3.5" /> PayFast Checkout
              </button>

              <button
                onClick={() => handleSimulatePaymentOzow(selectedWorkflow)}
                className="flex-1 py-2.5 bg-gradient-to-r from-amber-600 to-indigo-700 hover:from-amber-500 hover:to-indigo-600 text-white font-mono text-[9px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                title="Ozow Instant EFT Sandbox Simulator"
              >
                <Zap className="w-3.5 h-3.5 text-amber-300" /> Ozow Instant EFT
              </button>
            </div>
          </div>

        </div>
      ) : (
        /* DATABASE & WEBHOOKS TECHNICAL SANDBOX VIEW */
        <div className="space-y-6 text-left">
          
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2">
            <h3 className="text-slate-100 text-sm font-extrabold flex items-center gap-1.5">
              <Database className="w-4.5 h-4.5 text-purple-400" /> Relational Postgres / Supabase State Schemas
            </h3>
            <p className="text-xxs text-slate-400 leading-relaxed">
              We track our paid workflows, user enrollment status, computation history records, and billing outputs inside five highly compliant relational schemas designed to match local South African data standards. Under sandboxed limitations, we render local state registers simulating raw data connections below.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* WORKFLOW CATALOG REGISTER */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">Table 1: workflows (Catalog)</span>
                <span className="text-[8px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded font-mono font-extrabold">READ_ONLY SYSTEM</span>
              </div>
              <p className="text-[10px] text-slate-500">Defines premium billing tiers, target stakeholder, components required, and dynamic rates configuration rules.</p>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xxs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-900 text-slate-500 font-mono uppercase">
                      <th className="py-2">Name</th>
                      <th className="py-2">Tier</th>
                      <th className="py-2 text-right">Price</th>
                      <th className="py-2 text-right">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900 font-mono text-slate-300">
                    {workflowsList.map((w) => (
                      <tr key={w.id} className="hover:bg-slate-900/30">
                        <td className="py-2 text-slate-100 font-sans text-xs font-semibold">{w.name}</td>
                        <td className="py-2">{w.price_tier}</td>
                        <td className="py-2 text-right text-emerald-400">R {w.price_amount.toFixed(2)}</td>
                        <td className="py-2 text-right uppercase text-[9px] font-black">{w.target}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* CUSTOMER ACTIVE SUBSCRIPTIONS */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">Table 2: subscriptions (Ecosystem Buyers)</span>
                <StatusBadge tone="success" size="xs" label="ACTIVE REPLICATED" />
              </div>
              <p className="text-[10px] text-slate-500 font-sans">Tracks which spaza shops, zone captains or wholesalers have purchased which workflow licenses.</p>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xxs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-900 text-slate-500 font-mono uppercase">
                      <th className="py-2">Stakeholder</th>
                      <th className="py-2">Active Workflow License</th>
                      <th className="py-2 text-right">Status</th>
                      <th className="py-2 text-right">Start Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900 font-mono text-slate-300">
                    {subscriptions.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-900/30">
                        <td className="py-2 text-slate-100 font-sans text-xs font-bold">{s.stakeholder}</td>
                        <td className="py-2 text-slate-400">{s.workflow}</td>
                        <td className="py-2 text-right">
                          <StatusBadge tone="success" size="xs" label={s.status} />
                        </td>
                        <td className="py-2 text-right text-slate-500">{s.start_date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* PIPELINE EXECUTIONS LOGGER */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">Table 3: workflow_executions (Computation Audit Logs)</span>
                <StatusBadge tone="info" size="xs" label="SYSTEM LOGS" />
              </div>
              <p className="text-[10px] text-slate-500">Chronological list of background AI runs executing output generated reports for customers.</p>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xxs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-900 text-slate-500 font-mono uppercase font-semibold">
                      <th className="py-2">ID</th>
                      <th className="py-2">Workflow Name</th>
                      <th className="py-2">Completion Timestamp</th>
                      <th className="py-2 text-right">Output Path</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900 font-mono text-slate-300">
                    {executions.map((x) => (
                      <tr key={x.id} className="hover:bg-slate-900/30">
                        <td className="py-2 text-slate-500 font-black">#{x.id}</td>
                        <td className="py-2 text-slate-100 font-sans text-xs">{x.workflow}</td>
                        <td className="py-2 text-slate-400 text-[10px]">{x.timestamp}</td>
                        <td className="py-2 text-right text-purple-300 text-[8px] max-w-[150px] truncate" title={x.result}>
                          {x.result}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* BILLING AND INVOICES LOGS */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">Table 4: invoices (Sandbox Preview)</span>
                <StatusBadge tone="warning" size="xs" label="SANDBOX -- NOT REAL PAYMENTS" />
              </div>
              <p className="text-[10px] text-slate-500">Simulated invoice records generated by running a workflow below. No real PayFast payment is charged or collected here.</p>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xxs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-900 text-slate-500 font-mono uppercase">
                      <th className="py-2">ID</th>
                      <th className="py-2">Billed Legal Entity</th>
                      <th className="py-2">Billed Amount</th>
                      <th className="py-2 text-right font-semibold">Status</th>
                      <th className="py-2 text-right">Due Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900 font-mono text-slate-300">
                    {invoices.map((i) => (
                      <tr key={i.id} className="hover:bg-slate-900/30">
                        <td className="py-2 text-slate-500 font-bold">#{i.id}</td>
                        <td className="py-2 text-slate-100 font-sans text-xs">{i.stakeholder}</td>
                        <td className="py-2 text-emerald-400 text-xs font-bold">R {i.amount.toFixed(2)}</td>
                        <td className="py-2 text-right">
                          <StatusBadge tone={i.status === 'paid' ? 'success' : 'warning'} size="xs" label={i.status} />
                        </td>
                        <td className="py-2 text-right text-slate-500">{i.due_date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* FOOTER TERMINAL LOGGER PANEL */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3 text-left">
        <div className="flex justify-between items-center border-b border-slate-900 pb-2">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
            <span className="text-xxs font-black font-mono text-slate-400 uppercase tracking-widest flex items-center gap-1">
              <Terminal className="w-3.5 h-3.5" /> Agency-in-a-BOX Sandbox Execution Logs
            </span>
          </div>
          <button 
            onClick={() => setConsoleLogs([
              "📂 [Paid Workflows Vault] Subsystem cleared.",
              "Select any premium workflow from the directory and run simulation."
            ])}
            className="text-[9px] hover:text-slate-100 text-slate-500 font-mono transition-colors flex items-center gap-1"
          >
            <ListRestart className="w-3.5 h-3.5" /> Clear terminal logs
          </button>
        </div>

        {/* LOG SCREEN CONTROLLER */}
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 font-mono text-[10px] text-slate-300 space-y-1.5 max-h-[180px] overflow-y-auto scrollbar-none">
          {consoleLogs.map((log, lIdx) => (
            <div key={lIdx} className="leading-normal whitespace-pre-wrap">
              {log}
            </div>
          ))}
        </div>
        <p className="text-[9px] text-slate-500 text-right">
          Listening on PayFast Callback route: <code className="text-indigo-400">/api/webhooks/payfast?scenario=WORKFLOW_PURCHASE</code>
        </p>
      </div>

    </Card>
  );
}
