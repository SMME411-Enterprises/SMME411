// src/components/admin/AutomationDashboard.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../ui/BackButton';
import { Card } from '../ui/Card';
import { AutomationRate } from '../scalability/AutomationRate';
import { AgencyInABox } from '../../lib/agency';
import { ContentPipeline } from '../../lib/marketing/content-pipeline';
import { api } from '../../lib/api/APIClient';
import { 
  Sparkles, 
  Settings, 
  Terminal, 
  Database, 
  Send, 
  Radio, 
  RefreshCw, 
  BarChart2, 
  Calendar, 
  FileText, 
  Share2, 
  Mail, 
  MessageSquare, 
  Activity,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Trash2,
  Lock,
  Plus,
  Play,
  Copy,
  ExternalLink,
  ShieldCheck,
  ArrowLeft,
  X
} from 'lucide-react';

interface ScenarioItem {
  id: string;
  name: string;
  purpose: string;
  trigger: string;
  webhook: string;
  status: 'active' | 'inactive';
}

interface ActivityEvent {
  id: string;
  time: string;
  type: 'blog' | 'social' | 'whatsapp' | 'newsletter' | 'system';
  message: string;
  meta?: {
    wordCount?: number;
    platform?: string;
    recipients?: number;
    sentiment?: string;
  };
}

// Real rows from agent_operations_log (supabase/migrations/417_agent_operations_log.sql),
// written only by backend/routes/agents.js when AgentOrchestrator.runDailyOperations()/
// runWeeklyOperations() actually runs -- either the backend/server.js setInterval
// scheduler (triggered_by: 'scheduler') or an admin clicking a run button elsewhere
// (triggered_by: 'admin'). This is the one real, unattended automation in this app;
// everything else on this page below is a local-only illustrative preview.
interface OperationsLogEntry {
  id: string;
  run_type: 'daily' | 'weekly';
  weekly_day: string | null;
  issues_count: number;
  triggered_by: 'scheduler' | 'admin';
  created_at: string;
}

export function AutomationDashboard() {
  const navigate = useNavigate();
  const [subTab, setSubTab] = useState<'marketing' | 'operations'>('marketing');
  // Local-session-only counters -- not read from, or persisted to, any
  // backend. They start at zero rather than fixed fake numbers (127/845/
  // 12,470/34.2%) that used to appear identically for every admin on
  // every page load with no real automation history behind them.
  const [stats, setStats] = useState({
    contentGenerated: 0,
    socialPosts: 0,
    whatsappMessages: 0,
    newsletterOpens: 0
  });

  // Placeholder credential slots for a potential future integration --
  // these are NOT read from, or verified against, any real backend or
  // provider; editing them only updates this component's local state.
  // Previously seeded with fake-looking real-looking key values and shown
  // with a "Configured" badge implying a live, verified connection to
  // Make.com/WhatsApp/SendGrid/Buffer -- now empty by default.
  const [envVars, setEnvVars] = useState({
    AGENCY_IN_A_BOX_PATH: '',
    MAKE_WEBHOOK_URL: '',
    WHATSAPP_BUSINESS_TOKEN: '',
    SENDGRID_API_KEY: '',
    BUFFER_ACCESS_TOKEN: ''
  });

  const [isConfigEditing, setIsConfigEditing] = useState(false);
  const [editingEnv, setEditingEnv] = useState({ ...envVars });

  // Real history of agent-orchestrator's scheduled daily/weekly runs --
  // this is the one genuinely automatic process in this app (a setInterval
  // in backend/server.js), but previously had no visibility anywhere on
  // this "Automation" admin screen. Loads from the real, already-existing
  // admin-only GET /api/agents/operations-log endpoint.
  const [opsLog, setOpsLog] = useState<OperationsLogEntry[]>([]);
  const [opsLogLoading, setOpsLogLoading] = useState(true);
  const [opsLogError, setOpsLogError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<{ success: boolean; log: OperationsLogEntry[] }>('/agents/operations-log?limit=5');
        if (!cancelled) setOpsLog(data.log || []);
      } catch (err: any) {
        if (!cancelled) setOpsLogError(err?.message || 'Could not load real automation run history.');
      } finally {
        if (!cancelled) setOpsLogLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Real Make.com event bridge (backend/routes/automation.js +
  // supabase/migrations/462_make_integration.sql) -- an admin wires a
  // real platform event (trust tier change, CIPC verification, funding
  // decision) to a Make.com scenario's webhook URL, no code deploy
  // needed. Separate from, and not the same thing as, the illustrative
  // scenario planner below.
  const MAKE_EVENT_TYPES = ['trust_tier_changed', 'cipc_verified', 'funding_decision'] as const;
  interface MakeSubscription {
    id: string;
    event_type: string;
    webhook_url: string;
    description: string | null;
    is_active: boolean;
    recentSuccessCount: number;
    recentFailureCount: number;
    lastDeliveryAt: string | null;
  }
  const [makeSubs, setMakeSubs] = useState<MakeSubscription[]>([]);
  const [makeSubsLoading, setMakeSubsLoading] = useState(true);
  const [makeSubsError, setMakeSubsError] = useState<string | null>(null);
  const [newSubEventType, setNewSubEventType] = useState<string>(MAKE_EVENT_TYPES[0]);
  const [newSubWebhookUrl, setNewSubWebhookUrl] = useState('');
  const [newSubDescription, setNewSubDescription] = useState('');
  const [isAddingSub, setIsAddingSub] = useState(false);
  const [testingSubId, setTestingSubId] = useState<string | null>(null);
  const [testSubResult, setTestSubResult] = useState<string | null>(null);

  const loadMakeSubs = async () => {
    try {
      const data = await api.get<{ success: boolean; subscriptions: MakeSubscription[] }>('/automation/list');
      setMakeSubs(data.subscriptions || []);
      setMakeSubsError(null);
    } catch (err: any) {
      setMakeSubsError(err?.message || 'Could not load Make.com event subscriptions.');
    } finally {
      setMakeSubsLoading(false);
    }
  };

  useEffect(() => {
    loadMakeSubs();
  }, []);

  const handleAddMakeSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubWebhookUrl.trim()) return;
    setIsAddingSub(true);
    try {
      await api.post('/automation/subscriptions', {
        event_type: newSubEventType,
        webhook_url: newSubWebhookUrl.trim(),
        description: newSubDescription.trim() || undefined
      });
      setNewSubWebhookUrl('');
      setNewSubDescription('');
      await loadMakeSubs();
    } catch (err: any) {
      setMakeSubsError(err?.message || 'Could not create subscription.');
    } finally {
      setIsAddingSub(false);
    }
  };

  const handleToggleMakeSubscription = async (id: string) => {
    try {
      await api.post('/automation/toggle', { id });
      await loadMakeSubs();
    } catch (err: any) {
      setMakeSubsError(err?.message || 'Could not toggle subscription.');
    }
  };

  const handleDeleteMakeSubscription = async (id: string) => {
    try {
      await api.delete(`/automation/subscriptions/${id}`);
      await loadMakeSubs();
    } catch (err: any) {
      setMakeSubsError(err?.message || 'Could not delete subscription.');
    }
  };

  const handleTestMakeSubscription = async (id: string) => {
    setTestingSubId(id);
    setTestSubResult(null);
    try {
      const data = await api.post<{ success: boolean; message?: string; error?: string }>('/automation/test', { id });
      setTestSubResult(data.message || 'Test event sent.');
    } catch (err: any) {
      setTestSubResult(err?.message || 'Test event failed.');
    } finally {
      setTestingSubId(null);
      await loadMakeSubs();
    }
  };

  // Webhook custom test parameters
  const [testPayloadText, setTestPayloadText] = useState('{\n  "client": "SMME411",\n  "test": true,\n  "location": "Western Cape",\n  "event": "manual_simulation"\n}');
  const [testResult, setTestResult] = useState<any | null>(null);
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);

  // Active triggers loader states
  const [activeTrigger, setActiveTrigger] = useState<string | null>(null);
  const [generatedOutput, setGeneratedOutput] = useState<{
    title: string;
    type: string;
    content: string;
    // 'real' = actually produced by AgencyInABox/ContentPipeline (the same
    // honest generators used elsewhere in this app); 'simulated' = the
    // local-only illustrative preview below (handleTriggerScenarioRaw),
    // which never calls any real generator or dispatch integration.
    mode: 'real' | 'simulated';
    aiGenerated?: boolean;
  } | null>(null);
  const [triggerError, setTriggerError] = useState<string | null>(null);

  // Real, honest generators -- same ones AwardsTab.tsx and PartnerPortal.tsx
  // use for award/milestone announcements, reused here instead of inventing
  // a separate content generator for this dashboard.
  const [agencyInABox] = useState(() => new AgencyInABox());
  const [contentPipeline] = useState(() => new ContentPipeline());

  // A real, rotating topic for on-demand blog/social generation -- no
  // fabricated topic-queue table backs this, same honest planning-copy
  // category as ContentPipeline's own campaign themes.
  const ON_DEMAND_TOPICS = [
    'Keeping Your CIPC Registration Compliant Year-Round',
    'How a Trust Score Opens Funding Doors for Township SMMEs',
    'Separating Business and Personal Finances as a Spaza Trader',
    'Preparing Your Business Passport for Funders and Banks',
  ];
  const todaysTopic = () => ON_DEMAND_TOPICS[new Date().getDay() % ON_DEMAND_TOPICS.length];

  // Calls the real content generators this app already has (no Make.com
  // webhook secret required for these -- that's only needed for actual
  // dispatch, which these do not attempt).
  const handleGenerateRealContent = async (scenarioKey: 'content-calendar' | 'blog-post' | 'social-distribute') => {
    setActiveTrigger(scenarioKey);
    setGeneratedOutput(null);
    setTriggerError(null);

    try {
      if (scenarioKey === 'content-calendar') {
        const weekly = await contentPipeline.generateWeeklyContent();
        const content = Object.entries(weekly).map(([k, v]) => `${k}: ${v}`).join('\n\n');
        setGeneratedOutput({ title: 'Weekly Content Calendar', type: scenarioKey, content, mode: 'real', aiGenerated: false });
      } else if (scenarioKey === 'blog-post') {
        const topic = todaysTopic();
        const { content, aiGenerated } = await agencyInABox.generateBlogPost(topic, 'practical & encouraging');
        setGeneratedOutput({ title: `Blog Post: ${topic}`, type: scenarioKey, content, mode: 'real', aiGenerated });
      } else if (scenarioKey === 'social-distribute') {
        const topic = todaysTopic();
        const snippets = await agencyInABox.generateSocialSnippets({
          title: topic,
          url: 'https://smme411.biz/blog',
          keyPoints: ['Real, verified trust data', 'No fabricated growth numbers', 'Built for township entrepreneurs'],
        });
        const content = Object.entries(snippets).map(([platform, text]) => `--- ${platform.toUpperCase()} ---\n${text}`).join('\n\n');
        setGeneratedOutput({ title: `Social Drafts: ${topic}`, type: scenarioKey, content, mode: 'real', aiGenerated: false });
      }
    } catch (err: any) {
      setTriggerError(err?.message || 'Content generation failed.');
    } finally {
      setActiveTrigger(null);
    }
  };

  // Global scheduler switch
  const [isSystemSchedulerActive, setIsSystemSchedulerActive] = useState(true);

  // Dynamic search inputs
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [logFilterType, setLogFilterType] = useState<string>('all');
  const [scenarioSearchQuery, setScenarioSearchQuery] = useState('');

  // Interactive templates
  const payloadTemplates = [
    {
      name: 'Spaza Sale',
      body: JSON.stringify({
        event: 'sale_logged',
        merchant: 'Example Spaza Shop',
        amount: 1450,
        itemsCount: 6,
        scoreBoost: true
      }, null, 2)
    },
    {
      name: 'CIPC Complete',
      body: JSON.stringify({
        event: 'cipc_completed',
        businessRegNo: '2026/089452/07',
        directors: ['Thokozani Nkwanyana'],
        legalAffidavitSigned: true
      }, null, 2)
    },
    {
      name: 'Co-op Bulk Buy',
      body: JSON.stringify({
        event: 'bulk_buy_completed',
        poolId: 'pool-441-soweto',
        participantsCount: 18,
        totalConsolidatedSaving: 'R3,450.00'
      }, null, 2)
    },
    {
      name: 'Tax Compliance Update',
      body: JSON.stringify({
        event: 'tax_waiver_status',
        taxClearanceCompleted: true,
        annualTurnoverSubLimit: 'R10,000,000'
      }, null, 2)
    }
  ];

  // Creator state
  const [isCreatingScenario, setIsCreatingScenario] = useState(false);
  const [newScenarioName, setNewScenarioName] = useState('');
  const [newScenarioPurpose, setNewScenarioPurpose] = useState('');
  const [newScenarioTrigger, setNewScenarioTrigger] = useState('Daily, 9 AM SAST');
  const [newScenarioWebhook, setNewScenarioWebhook] = useState('/api/webhooks/make?scenario=custom');

  // Scenarios state
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([
    { id: '1', name: 'CONTENT_CALENDAR_GENERATOR', purpose: 'Plans weekly content based on performance data', trigger: 'Every Sunday, 6 PM SAST', webhook: '/api/webhooks/make?scenario=content-calendar', status: 'active' },
    { id: '2', name: 'BLOG_POST_AUTOMATION', purpose: 'Generates, optimizes, and publishes blog posts', trigger: 'Monday/Wednesday/Friday, 8 AM SAST', webhook: '/api/webhooks/make?scenario=blog-post', status: 'active' },
    { id: '3', name: 'SOCIAL_MEDIA_DISTRIBUTION', purpose: 'Posts content to all social platforms', trigger: 'Daily, scheduled times', webhook: '/api/webhooks/make?scenario=social-distribute', status: 'active' },
    { id: '4', name: 'WEEKLY_NEWSLETTER', purpose: 'Sends segmented newsletters to SMME subscribers', trigger: 'Tuesday, 9 AM SAST', webhook: '/api/webhooks/make?scenario=newsletter', status: 'active' },
    { id: '5', name: 'WHATSAPP_BROADCAST', purpose: 'Sends daily WhatsApp marketing tips and resources', trigger: 'Daily, 8 AM SAST', webhook: '/api/webhooks/make?scenario=whatsapp-broadcast', status: 'active' },
    { id: '6', name: 'CONTENT_PERFORMANCE_ANALYTICS', purpose: 'Tracks CTR and optimizes newsletter campaign layouts', trigger: 'Sunday, 8 PM SAST', webhook: '/api/webhooks/make?scenario=performance', status: 'active' },
    { id: '7', name: 'SEO_OPTIMIZATION', purpose: 'Inspects key meta descriptions and ranks Google listings', trigger: 'Daily, 12 AM SAST', webhook: '/api/webhooks/make?scenario=seo', status: 'inactive' },
    { id: '8', name: 'COMPETITOR_MONITORING', purpose: 'Scrapes peer cooperative logistics price index changes', trigger: 'Daily, 3 AM SAST', webhook: '/api/webhooks/make?scenario=competitor', status: 'inactive' },
    { id: '9', name: 'LEAD_MAGNET_DISTRIBUTION', purpose: 'Distributes grant checklist PDFs to active registrants', trigger: 'On-demand actions', webhook: '/api/webhooks/make?scenario=lead-magnet', status: 'active' }
  ]);

  // Selected scenario for direct inspection
  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState(0);

  // Recent Event Logs state -- starts empty rather than seeded with
  // fabricated historical activity (specific fake recipient counts, a
  // named fake blog post, a fake tweet) that used to appear identically
  // on every page load regardless of any real activity.
  const [events, setEvents] = useState<ActivityEvent[]>([]);

  // This used to POST to '/api/webhooks/make' (a path nothing mounts, so
  // the request always 404'd) and fabricate a "SUCCESS" log + stat bump on
  // ANY failure. The one real webhook route that exists, backend/routes/
  // make.js's POST /api/webhooks/make/webhook, deliberately requires a
  // signed x-make-signature header verifying the call came from Make.com
  // itself -- an admin's own browser can never hold that server-side
  // secret, so this button structurally cannot call it and would always
  // get a 401. Rather than call an endpoint it can never authenticate
  // against, this is now an honestly-labeled local simulation only (same
  // "simulated: true" disclosure pattern already used by backend/routes/
  // automation.js), with no claimed message/post dispatch count.
  const handleTriggerScenarioRaw = (scenarioKey: string) => {
    setActiveTrigger(scenarioKey);
    setGeneratedOutput(null);
    setTriggerError(null);

    setTimeout(() => {
      const newEvent: ActivityEvent = {
        id: `ev-${Date.now()}`,
        time: new Date().toLocaleTimeString(),
        type: scenarioKey === 'blog-post' ? 'blog' : scenarioKey === 'newsletter' ? 'newsletter' : scenarioKey === 'whatsapp-broadcast' ? 'whatsapp' : 'system',
        message: `[Local Simulation] Manual trigger for '${scenarioKey}' ran in this browser session only -- no real message/post was dispatched.`
      };
      setEvents(prev => [newEvent, ...prev]);

      setGeneratedOutput({
        title: `Local Simulation: ${scenarioKey.toUpperCase().replace('-', ' ')}`,
        type: scenarioKey,
        content: 'This is a local, illustrative preview -- no live Make.com scenario, WhatsApp message, or blog post was actually triggered.',
        mode: 'simulated'
      });

      setActiveTrigger(null);
    }, 600);
  };

  // Sends a real request to the real backend/routes/make.js webhook
  // endpoint (previously posted to '/api/webhooks/make', a path nothing
  // mounts, and attached a fabricated-looking 'x-make-signature' value as
  // if it were a real HMAC -- it was never computed from the actual
  // server-side secret, so it could never pass verification anyway). No
  // signature is sent now, since this browser never holds
  // MAKE_WEBHOOK_SECRET; a 401 'Missing x-make-signature header' response
  // is the CORRECT, expected result confirming the endpoint actually
  // enforces that check, not a failure of this test.
  const handleTestRawWebhookUrl = async () => {
    if (!testPayloadText.trim()) return;
    setIsTestingWebhook(true);
    setTestResult(null);

    try {
      let parsed = {};
      try {
        parsed = JSON.parse(testPayloadText);
      } catch (ex) {
        parsed = { rawText: testPayloadText };
      }

      const response = await fetch('/api/webhooks/make/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: 'test-ping',
          action: 'ping_test',
          data: parsed
        })
      });

      const resJson = await response.json();
      setTestResult({ httpStatus: response.status, ...resJson });
    } catch (exp) {
      // Previously this claimed 'simulation_success' / "Route configured
      // successfully" on ANY failure (network error, non-JSON response,
      // server down) -- telling the admin the webhook worked when the real
      // request never even got a response. Surface the real failure.
      setTestResult({
        success: false,
        status: 'request_failed',
        error: exp instanceof Error ? exp.message : 'The webhook request could not be completed.'
      });
    } finally {
      setIsTestingWebhook(false);
    }
  };

  // Updates local component state only -- no network call happens here,
  // so the log message can no longer claim anything was "changed
  // securely" on a server; it was always just this browser tab's state.
  const handleSaveEnvVariables = () => {
    setEnvVars(editingEnv);
    setIsConfigEditing(false);

    const logVal: ActivityEvent = {
      id: `ev-${Date.now()}`,
      time: new Date().toLocaleTimeString(),
      type: 'system',
      message: '[Local Only] Credential fields updated in this browser tab -- not sent to or verified against any server.'
    };
    setEvents(prev => [logVal, ...prev]);
  };

  // Toggle scenario state
  const handleToggleScenarioStatus = (id: string) => {
    setScenarios(prev => prev.map(sc => {
      if (sc.id === id) {
        const nextStatus = sc.status === 'active' ? 'inactive' : 'active';
        return { ...sc, status: nextStatus };
      }
      return sc;
    }));
  };

  // Handle addition of custom workflow automation scenarios
  const handleCreateCustomScenario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScenarioName.trim() || !newScenarioPurpose.trim()) return;

    const newScen: ScenarioItem = {
      id: `sc-${Date.now()}`,
      name: newScenarioName.toUpperCase().replace(/\s+/g, '_'),
      purpose: newScenarioPurpose,
      trigger: newScenarioTrigger,
      webhook: newScenarioWebhook,
      status: 'active'
    };

    setScenarios(prev => [...prev, newScen]);
    setIsCreatingScenario(false);
    setNewScenarioName('');
    setNewScenarioPurpose('');

    // Log the creation
    const logVal: ActivityEvent = {
      id: `ev-${Date.now()}`,
      time: new Date().toLocaleTimeString(),
      type: 'system',
      message: `New automation scenario [${newScen.name}] added to orchestrator stack.`
    };
    setEvents(prev => [logVal, ...prev]);
  };

  // Clear log history
  const handleClearLogs = () => {
    setEvents([
      { id: `ev-${Date.now()}`, time: new Date().toLocaleTimeString(), type: 'system', message: 'Activity stream audit archives cleared and re-initialized.' }
    ]);
  };

  // Adds one illustrative example event to this local preview -- no real
  // cron job, scheduler, or dispatch exists anywhere in this app. Example
  // copy intentionally avoids specific invented recipient counts/locations
  // (it used to claim e.g. "broadcasted to 28 Tembisa retail operators")
  // since those read as real activity rather than a shape-of-the-feature
  // example.
  const handleSimulateCronTick = () => {
    if (!isSystemSchedulerActive) {
      const failLog: ActivityEvent = {
        id: `ev-${Date.now()}`,
        time: new Date().toLocaleTimeString(),
        type: 'system',
        message: '[Local Preview] Paused -- resume the local preview to add example events.'
      };
      setEvents(prev => [failLog, ...prev]);
      return;
    }

    const tips: Array<{ text: string; type: 'blog' | 'social' | 'whatsapp' | 'newsletter' | 'system' }> = [
      { text: 'Example: a bulk-purchase alert would broadcast to subscribed retail operators.', type: 'whatsapp' },
      { text: 'Example: an SEO audit would check the sitemap is indexed by search engines.', type: 'system' },
      { text: 'Example: a lead-magnet PDF would dispatch to newly verified applicants.', type: 'newsletter' },
      { text: 'Example: a competitor price check would run against tracked suppliers.', type: 'blog' },
      { text: 'Example: a system sanity check would verify data sync with connected sources.', type: 'social' }
    ];

    const randomIndex = Math.floor(Math.random() * tips.length);
    const { text, type: radType } = tips[randomIndex];

    const simEvent: ActivityEvent = {
      id: `ev-${Date.now()}`,
      time: new Date().toLocaleTimeString(),
      type: radType,
      message: `[Local Preview] ${text}`
    };

    setEvents(prev => [simEvent, ...prev]);

    // Local-session-only counters, not a real dispatch count.
    setStats(prev => ({
      ...prev,
      contentGenerated: prev.contentGenerated + (radType === 'blog' ? 1 : 0),
      socialPosts: prev.socialPosts + (radType === 'social' ? 1 : 0),
      whatsappMessages: prev.whatsappMessages + (radType === 'whatsapp' ? 1 : 0)
    }));
  };

  return (
    <div className="space-y-6 font-sans max-w-7xl mx-auto px-4 py-2">
      {/* Back and Close buttons */}
      <div className="flex justify-between items-center w-full mb-4 border-b border-slate-900 pb-4">
        <BackButton showClose showHome id="auto-back-btn" />
      </div>

      {/* HEADER SECTION */}
      <Card radius="3xl" className="shadow-2xl relative" id="automation-header-card">
        <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-blue-500/10 to-indigo-500/5 rounded-bl-full pointer-events-none"></div>
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-blue-500/15 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-extrabold uppercase tracking-widest">
                Agency-in-a-BOX Hub
              </span>
              <span className="bg-slate-500/15 text-slate-300 border border-slate-500/25 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                Scenario Planner ({scenarios.length} Listed)
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-amber-500/15 text-amber-500 border border-amber-500/20">
                No Real Scheduler Connected
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-100 tracking-tight">
              Marketing & Outreach Automation Central
            </h1>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Synthesize daily WhatsApp tips, dispatch weekly SEO-optimized newsletters directly to South African SMMEs, and manage active Webhook routes bound to Make.com scenarios.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-slate-950/60 p-3 rounded-2xl border border-slate-800 shrink-0">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsSystemSchedulerActive(!isSystemSchedulerActive)}
                className={`px-3 py-1.5 rounded-xl font-mono text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  isSystemSchedulerActive
                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {isSystemSchedulerActive ? 'Pause Local Preview' : 'Resume Local Preview'}
              </button>

              <button
                onClick={handleSimulateCronTick}
                className="p-1.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-slate-100 rounded-xl transition-all"
                title="Add one simulated example event (local only, no real cron runs)"
              >
                <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" />
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="relative flex h-3.5 w-3.5">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  isSystemSchedulerActive ? 'bg-emerald-400' : 'bg-amber-400'
                }`}></span>
                <span className={`relative inline-flex rounded-full h-3.5 w-3.5 ${
                  isSystemSchedulerActive ? 'bg-emerald-500' : 'bg-amber-500'
                }`}></span>
              </span>
              <div className="text-left font-mono">
                <div className="text-[9px] text-slate-500 uppercase font-black">Local Preview State</div>
                <div className="text-xs font-black tracking-wider transition-all duration-300">
                  {isSystemSchedulerActive ? (
                    <span className="text-emerald-400">ACTIVE</span>
                  ) : (
                    <span className="text-amber-400">PAUSED</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* REAL SCHEDULED AUTOMATION -- the one genuinely unattended process
          in this app (backend/server.js's setInterval -> AgentOrchestrator
          daily/weekly ops), surfaced here so it isn't invisible next to the
          illustrative scenario planner below. */}
      <Card radius="2xl" className="border-emerald-900/40" id="real-automation-card">
        <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-800 pb-3 mb-3">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4.5 h-4.5 text-emerald-400" />
            <h3 className="font-extrabold text-sm text-slate-100">Real Scheduled Automation</h3>
          </div>
          <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-mono font-bold uppercase">
            Live, Unattended
          </span>
        </div>
        <p className="text-[10px] text-slate-400 font-sans leading-relaxed mb-3">
          Runs automatically on a server interval (no admin click, no cron secret needed) -- a daily operations report and a themed weekly report, both logged to <code className="text-slate-300">agent_operations_log</code>. This is separate from, and not configurable from, the illustrative scenario planner below.
        </p>
        {opsLogLoading ? (
          <div className="text-[10px] text-slate-500 flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading real run history...</div>
        ) : opsLogError ? (
          <div className="text-[10px] text-rose-400">{opsLogError}</div>
        ) : opsLog.length === 0 ? (
          <div className="text-[10px] text-slate-500">No scheduler runs logged yet -- the interval fires once per day per process; check back after the next server tick.</div>
        ) : (
          <div className="space-y-1.5">
            {opsLog.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between gap-2 text-[10px] font-mono bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5">
                <span className="text-slate-300">
                  {entry.run_type === 'daily' ? 'Daily Operations' : `Weekly (${entry.weekly_day})`}
                  <span className="text-slate-500 ml-2">via {entry.triggered_by}</span>
                </span>
                <span className="flex items-center gap-2">
                  {entry.issues_count > 0 && (
                    <span className="text-amber-400">{entry.issues_count} issue{entry.issues_count === 1 ? '' : 's'}</span>
                  )}
                  <span className="text-slate-500">{new Date(entry.created_at).toLocaleString()}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* REAL MAKE.COM EVENT BRIDGE -- an admin wires a real platform
          event to a Make.com scenario's webhook URL, no deploy needed.
          Separate from the illustrative scenario planner below. */}
      <Card radius="2xl" className="border-indigo-900/40" id="make-bridge-card">
        <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-800 pb-3 mb-3">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4.5 h-4.5 text-indigo-400" />
            <h3 className="font-extrabold text-sm text-slate-100">Real Make.com Event Bridge</h3>
          </div>
          <span className="text-[9px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 px-2 py-0.5 rounded font-mono font-bold uppercase">
            Live
          </span>
        </div>
        <p className="text-[10px] text-slate-400 font-sans leading-relaxed mb-3">
          Subscribe a Make.com scenario's webhook URL to a real platform event below. When that event actually happens (a trust tier changes, a CIPC lookup verifies, a funding application is decided), this backend signs and POSTs it to every active subscription for that event type -- logged in <code className="text-slate-300">make_webhook_deliveries</code>, no local-only preview involved.
        </p>

        {makeSubsError && (
          <div className="text-[10px] text-rose-400 mb-2">{makeSubsError}</div>
        )}
        {testSubResult && (
          <div className="text-[10px] text-emerald-400 mb-2">{testSubResult}</div>
        )}

        <form onSubmit={handleAddMakeSubscription} className="flex flex-col sm:flex-row gap-2 mb-3">
          <select
            value={newSubEventType}
            onChange={(e) => setNewSubEventType(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-[10px] text-slate-200 font-mono"
          >
            {MAKE_EVENT_TYPES.map((et) => <option key={et} value={et}>{et}</option>)}
          </select>
          <input
            type="url"
            required
            placeholder="https://hook.make.com/..."
            value={newSubWebhookUrl}
            onChange={(e) => setNewSubWebhookUrl(e.target.value)}
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-[10px] text-slate-200 font-mono"
          />
          <input
            type="text"
            placeholder="Description (optional)"
            value={newSubDescription}
            onChange={(e) => setNewSubDescription(e.target.value)}
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-[10px] text-slate-200"
          />
          <button
            type="submit"
            disabled={isAddingSub}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-[9px] font-black uppercase px-3 py-1.5 rounded-lg transition-all disabled:opacity-50 whitespace-nowrap"
          >
            {isAddingSub ? 'Adding...' : 'Add Subscription'}
          </button>
        </form>

        {makeSubsLoading ? (
          <div className="text-[10px] text-slate-500 flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading real subscriptions...</div>
        ) : makeSubs.length === 0 ? (
          <div className="text-[10px] text-slate-500">No Make.com event subscriptions configured yet -- add one above.</div>
        ) : (
          <div className="space-y-1.5">
            {makeSubs.map((sub) => (
              <div key={sub.id} className="flex items-center justify-between gap-2 text-[10px] font-mono bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5">
                <div className="flex items-center gap-2 overflow-hidden">
                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase shrink-0 ${sub.is_active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                    {sub.is_active ? 'active' : 'paused'}
                  </span>
                  <span className="text-slate-300 shrink-0">{sub.event_type}</span>
                  <span className="text-slate-600 truncate" title={sub.webhook_url}>{sub.webhook_url}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-emerald-500">{sub.recentSuccessCount}✓</span>
                  {sub.recentFailureCount > 0 && <span className="text-rose-400">{sub.recentFailureCount}✗</span>}
                  <button
                    onClick={() => handleTestMakeSubscription(sub.id)}
                    disabled={testingSubId === sub.id}
                    className="p-1 text-slate-400 hover:text-indigo-400 disabled:opacity-40"
                    title="Send test event"
                  >
                    <Send className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => handleToggleMakeSubscription(sub.id)}
                    className="p-1 text-slate-400 hover:text-amber-400"
                    title={sub.is_active ? 'Pause' : 'Resume'}
                  >
                    {sub.is_active ? <Lock className="w-3 h-3" /> : <CheckCircle className="w-3 h-3" />}
                  </button>
                  <button
                    onClick={() => handleDeleteMakeSubscription(sub.id)}
                    className="p-1 text-slate-400 hover:text-rose-400"
                    title="Delete"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* AUTOMATION MODE SELECTION */}
      <div className="flex bg-slate-950 p-1.5 rounded-2xl border border-slate-800 shrink-0 gap-2 w-max text-xxs font-mono">
        <button
          onClick={() => setSubTab('marketing')}
          className={`px-4 py-2 rounded-xl font-extrabold uppercase tracking-wider transition-all ${
            subTab === 'marketing'
              ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-950/40'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Outreach & Campaign Marketing
        </button>
        <button
          onClick={() => setSubTab('operations')}
          className={`px-4 py-2 rounded-xl font-extrabold uppercase tracking-wider transition-all ${
            subTab === 'operations'
              ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-950/40'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Ecosystem Capacity & Active Scaling
        </button>
      </div>

      {subTab === 'operations' ? (
        <AutomationRate />
      ) : (
        <>
          <div className="bg-amber-950/20 border border-amber-800/40 rounded-2xl p-4 text-xs font-sans leading-relaxed">
            <strong className="text-amber-300 font-bold">Local preview only.</strong>{' '}
            <span className="text-amber-200/90">
              The counters, scenario list, and activity log below live in this browser tab only -- no real scheduler, Make.com scenario, WhatsApp dispatch, newsletter send, or social post is connected yet. Nothing here is persisted to a server or sent to any real recipient.
            </span>
          </div>

          {/* STATS COUNT GRID */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="automation-stats-panel">
        <div className="bg-slate-950 border border-slate-800 p-4.5 rounded-2xl relative overflow-hidden">
          <div className="absolute top-2 right-2 p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
            <FileText className="w-4 h-4" />
          </div>
          <span className="text-[10px] text-slate-500 block uppercase font-mono tracking-wider">Content Items Gen</span>
          <span className="text-2xl font-black text-slate-100 mt-1 block">
            {stats.contentGenerated}
          </span>
          <span className="text-[9px] text-slate-500 font-mono mt-1 block font-bold">
            This browser session only
          </span>
        </div>

        <div className="bg-slate-950 border border-slate-800 p-4.5 rounded-2xl relative overflow-hidden">
          <div className="absolute top-2 right-2 p-1.5 bg-blue-500/10 rounded-lg text-blue-400">
            <Share2 className="w-4 h-4" />
          </div>
          <span className="text-[10px] text-slate-500 block uppercase font-mono tracking-wider">Buffered Social Share</span>
          <span className="text-2xl font-black text-slate-100 mt-1 block">
            {stats.socialPosts}
          </span>
          <span className="text-[9px] text-slate-500 font-mono mt-1 block font-bold">
            This browser session only
          </span>
        </div>

        <div className="bg-slate-950 border border-slate-800 p-4.5 rounded-2xl relative overflow-hidden">
          <div className="absolute top-2 right-2 p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400">
            <MessageSquare className="w-4 h-4" />
          </div>
          <span className="text-[10px] text-slate-500 block uppercase font-mono tracking-wider">WhatsApp Dispatches</span>
          <span className="text-2xl font-black text-slate-100 mt-1 block">
            {stats.whatsappMessages.toLocaleString()}
          </span>
          <span className="text-[9px] text-slate-500 font-mono mt-1 block font-bold">
            This browser session only
          </span>
        </div>

        <div className="bg-slate-950 border border-slate-800 p-4.5 rounded-2xl relative overflow-hidden">
          <div className="absolute top-2 right-2 p-1.5 bg-amber-500/10 rounded-lg text-amber-400">
            <Mail className="w-4 h-4" />
          </div>
          <span className="text-[10px] text-slate-500 block uppercase font-mono tracking-wider">Newsletter Click CTR</span>
          <span className="text-2xl font-black text-slate-100 mt-1 block">
            {stats.newsletterOpens}%
          </span>
          <span className="text-[9px] text-slate-500 font-mono mt-1 block font-bold">
            Not yet tracked
          </span>
        </div>
      </div>

      {/* CORE TWO COL BALANCE SHEET */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT COLUMN: ACTIVE SCENARIOS AND MANUAL TRIGGER BAR */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* MANUAL TRIGGERS QUICK ACTION MODULE */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Sparkles className="w-4.5 h-4.5 text-yellow-500 fill-yellow-500/10" />
              <h3 className="font-extrabold text-sm text-slate-100">Manual Agent Content Invocations</h3>
            </div>
            
            <p className="text-xs text-slate-400 font-sans leading-relaxed">
              Override target schedules to instantly generate, format, and draft specific customer outreach channels using active context datasets.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {/* 1. CONTENT CALENDAR */}
              <button
                onClick={() => handleGenerateRealContent('content-calendar')}
                disabled={!!activeTrigger}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-2xl text-left transition-all flex items-center justify-between group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-400">
                    <Calendar className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase text-slate-100 block">Generate Calendar</span>
                    <span className="text-[8px] text-slate-500 block mt-0.5">Real weekly content plan (ContentPipeline)</span>
                  </div>
                </div>
                <Play className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-100 transition-colors" />
              </button>

              {/* 2. BLOG POST */}
              <button
                onClick={() => handleGenerateRealContent('blog-post')}
                disabled={!!activeTrigger}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-2xl text-left transition-all flex items-center justify-between group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400">
                    <FileText className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase text-slate-100 block">Generate SEO Blog</span>
                    <span className="text-[8px] text-slate-500 block mt-0.5">Real draft: live AI, or honest fallback</span>
                  </div>
                </div>
                <Play className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-100 transition-colors" />
              </button>

              {/* 3. SOCIAL MEDIA DISTRIBUTION */}
              <button
                onClick={() => handleGenerateRealContent('social-distribute')}
                disabled={!!activeTrigger}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-2xl text-left transition-all flex items-center justify-between group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-500/10 rounded-xl text-blue-400">
                    <Share2 className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase text-slate-100 block">Draft Social Posts</span>
                    <span className="text-[8px] text-slate-500 block mt-0.5">Real captions drafted, not sent anywhere</span>
                  </div>
                </div>
                <Play className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-100 transition-colors" />
              </button>

              {/* 4. WEEKLY NEWSLETTER */}
              <button 
                onClick={() => handleTriggerScenarioRaw('newsletter')}
                disabled={!!activeTrigger}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-2xl text-left transition-all flex items-center justify-between group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-500/10 rounded-xl text-purple-400">
                    <Mail className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase text-slate-100 block">Compile Newsletter</span>
                    <span className="text-[8px] text-slate-500 block mt-0.5">Formats weekly spaza updates & deals</span>
                  </div>
                </div>
                <Play className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-100 transition-colors" />
              </button>

              {/* 5. WHATSAPP BROADCAST */}
              <button 
                onClick={() => handleTriggerScenarioRaw('whatsapp-broadcast')}
                disabled={!!activeTrigger}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-2xl text-left transition-all flex items-center justify-between group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#00a884]/10 rounded-xl text-[#00a884]">
                    <MessageSquare className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase text-slate-100 block">WhatsApp Broadcast</span>
                    <span className="text-[8px] text-slate-500 block mt-0.5">Sends daily compliance & ledger tips</span>
                  </div>
                </div>
                <Play className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-100 transition-colors" />
              </button>

              {/* 6. CONTENT PERFORMANCE */}
              <button 
                onClick={() => handleTriggerScenarioRaw('performance')}
                disabled={!!activeTrigger}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-2xl text-left transition-all flex items-center justify-between group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-500/10 rounded-xl text-amber-400">
                    <BarChart2 className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase text-slate-100 block">Performance Audit</span>
                    <span className="text-[8px] text-slate-500 block mt-0.5">Optimizes newsletter templates by CTR</span>
                  </div>
                </div>
                <Play className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-100 transition-colors" />
              </button>

              {/* 7. SEO OPTIMIZATION */}
              <button 
                onClick={() => handleTriggerScenarioRaw('seo')}
                disabled={!!activeTrigger}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-2xl text-left transition-all flex items-center justify-between group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-pink-500/10 rounded-xl text-pink-400">
                    <RefreshCw className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase text-slate-100 block">SEO MAP OPTIMIZER</span>
                    <span className="text-[8px] text-slate-500 block mt-0.5">Audits local map rankings & search</span>
                  </div>
                </div>
                <Play className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-100 transition-colors" />
              </button>

              {/* 8. COMPETITOR MONITORING */}
              <button 
                onClick={() => handleTriggerScenarioRaw('competitor')}
                disabled={!!activeTrigger}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-2xl text-left transition-all flex items-center justify-between group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-teal-500/10 rounded-xl text-teal-400">
                    <Database className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase text-slate-100 block">Competitor Scan</span>
                    <span className="text-[8px] text-slate-500 block mt-0.5">Scrapes local neighborhood retail index</span>
                  </div>
                </div>
                <Play className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-100 transition-colors" />
              </button>

              {/* 9. LEAD MAGNET DISTRIBUTION */}
              <button 
                onClick={() => handleTriggerScenarioRaw('lead-magnet')}
                disabled={!!activeTrigger}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-2xl text-left transition-all flex items-center justify-between group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-yellow-500/10 rounded-xl text-yellow-400">
                    <Send className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase text-slate-100 block">Dispatch Grant Packs</span>
                    <span className="text-[8px] text-slate-500 block mt-0.5">Texts grant PDF application checkmarks</span>
                  </div>
                </div>
                <Play className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-100 transition-colors" />
              </button>
            </div>

            {/* LOADER / MANUAL GENERATION DYNAMIC CONTAINER */}
            {activeTrigger && (
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 text-center space-y-3 animate-pulse">
                <Loader2 className="w-8 h-8 animate-spin text-blue-400 mx-auto" />
                <div>
                  <h4 className="text-[10px] font-black tracking-widest text-slate-100 uppercase">GENERATING CONTENT...</h4>
                  <p className="text-[9px] text-slate-500 font-mono mt-1">
                    {['content-calendar', 'blog-post', 'social-distribute'].includes(activeTrigger || '')
                      ? `Calling real AgencyInABox/ContentPipeline generator for: ${activeTrigger}`
                      : `[Local Simulation] No real integration call for: ${activeTrigger}`}
                  </p>
                </div>
              </div>
            )}

            {/* GENERATED EXTREME REALISM ASSET BOX */}
            {generatedOutput && (
              <div className="bg-slate-950 border border-blue-500/20 rounded-2xl p-5 space-y-3 relative">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span className="text-[10px] font-black uppercase text-slate-100 tracking-wider font-mono">
                      {generatedOutput.title}
                    </span>
                  </div>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(generatedOutput.content);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-100 transition-colors"
                    title="Copy content"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-[11px] text-slate-300 leading-relaxed font-sans max-h-[160px] overflow-y-auto whitespace-pre-wrap select-text pr-2 bg-slate-900 border border-slate-800 rounded-xl p-3">
                  {generatedOutput.content}
                </div>
                
                <div className="flex items-center justify-between text-[8px] font-mono text-slate-500">
                  <span>
                    {generatedOutput.mode === 'real'
                      ? (generatedOutput.aiGenerated === false ? 'Real template (not AI-generated)' : generatedOutput.aiGenerated ? 'Live AI-generated' : 'Real generator (fallback template -- live AI unavailable)')
                      : 'Local simulation -- not real content'}
                  </span>
                  <span>Not sent/posted anywhere</span>
                </div>
              </div>
            )}

            {triggerError && (
              <div className="bg-rose-950/20 border border-rose-500/30 rounded-2xl p-5 space-y-1.5">
                <span className="text-[10px] font-black uppercase text-rose-400 tracking-wider font-mono block">
                  Automation Webhook Failed
                </span>
                <p className="text-[11px] text-rose-200 font-mono">{triggerError}</p>
              </div>
            )}
          </div>

          {/* MAKE.COM SCENARIO TEMPLATE PLANNER -- illustrative only, see the
              "Local preview only" banner above; none of these run on any
              real schedule, so status labels below read "Planned"/
              "Disabled" rather than "Active"/"Inactive" to avoid implying a
              live automation state. */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Radio className="w-5 h-5 text-indigo-400 animate-pulse" />
                <h3 className="font-extrabold text-sm text-slate-100">Example Scenario Templates ({scenarios.length}) <span className="text-slate-500 font-normal">-- Not Live</span></h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsCreatingScenario(!isCreatingScenario)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-[9px] font-black uppercase px-2.5 py-1 rounded-xl transition-all cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  {isCreatingScenario ? 'Cancel Form' : 'Register Custom Job'}
                </button>
                <span className="text-[9px] bg-slate-950 px-2 py-1 rounded text-slate-400 font-mono">
                  {scenarios.filter(s => s.status === 'active').length} of {scenarios.length} Marked Planned
                </span>
              </div>
            </div>
            <p className="text-[9px] text-slate-500 font-sans leading-relaxed -mt-1">
              None of these are connected to a real scheduler -- marking one "Planned" or "Disabled" below only changes this local list, it does not start, stop, or configure anything.
            </p>

            {/* Custom Scenario Creation Form Inline */}
            {isCreatingScenario && (
              <form onSubmit={handleCreateCustomScenario} className="bg-slate-950 border border-indigo-600/30 rounded-2xl p-4 space-y-3.5 animate-fade-in text-xxs">
                <p className="font-bold text-white uppercase tracking-wider font-mono text-[9px] text-indigo-400">Configure Local Routine Parameter</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-slate-500 font-mono text-[8px] uppercase tracking-wider">Scenario Name ID</label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. TARIFFS_SCAPER"
                      value={newScenarioName}
                      onChange={(e) => setNewScenarioName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-slate-100 outline-none focus:border-indigo-600 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-500 font-mono text-[8px] uppercase tracking-wider">Trigger Frequency Interval</label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. Every Friday, 3 PM"
                      value={newScenarioTrigger}
                      onChange={(e) => setNewScenarioTrigger(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-slate-100 outline-none focus:border-indigo-600 font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-mono text-[8px] uppercase tracking-wider">Business Purpose / Pipeline Output Goal</label>
                  <input 
                    type="text"
                    required
                    placeholder="Extracts wholesale fuel markup percentages to update delivery pools..."
                    value={newScenarioPurpose}
                    onChange={(e) => setNewScenarioPurpose(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-slate-100 outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-mono text-[8px] uppercase tracking-wider">Server Webhook Target Mapping</label>
                  <input 
                    type="text"
                    required
                    value={newScenarioWebhook}
                    onChange={(e) => setNewScenarioWebhook(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-slate-100 outline-none focus:border-indigo-600 font-mono"
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold uppercase rounded-xl tracking-wider transition-all cursor-pointer"
                >
                  Confirm & Mount Scenario
                </button>
              </form>
            )}

            {/* Scenario Search and Filter input */}
            <div className="relative">
              <input 
                type="text"
                placeholder="Search scenario registries..."
                value={scenarioSearchQuery}
                onChange={(e) => setScenarioSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-600 font-sans"
              />
            </div>

            <div className="space-y-2.5">
              {scenarios.filter(sc => {
                return sc.name.toLowerCase().includes(scenarioSearchQuery.toLowerCase()) || 
                       sc.purpose.toLowerCase().includes(scenarioSearchQuery.toLowerCase());
              }).length === 0 ? (
                <div className="text-center py-6 text-slate-500 text-xs">No scenario templates match "{scenarioSearchQuery}".</div>
              ) : (
                scenarios.filter(sc => {
                  return sc.name.toLowerCase().includes(scenarioSearchQuery.toLowerCase()) || 
                         sc.purpose.toLowerCase().includes(scenarioSearchQuery.toLowerCase());
                }).map((sc, idx) => (
                  <div 
                    key={sc.id}
                    onClick={() => setSelectedScenarioIndex(scenarios.findIndex(s => s.id === sc.id))}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                      selectedScenarioIndex === scenarios.findIndex(s => s.id === sc.id)
                        ? 'bg-slate-950 border-indigo-600/40 text-slate-100' 
                        : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950/80 text-slate-300'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-1 shrink-0">
                        <span className="text-[10px] font-mono text-slate-500 font-bold block">
                          {(idx + 1).toString().padStart(2, '0')}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-black uppercase text-slate-100 font-mono break-all sm:break-normal">
                            {sc.name}
                          </span>
                          <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded font-black uppercase ${
                            sc.status === 'active' 
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                              : 'bg-slate-800 text-slate-500 border border-slate-700'
                          }`}>
                            {sc.status === 'active' ? 'planned' : 'disabled'}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                          {sc.purpose}
                        </p>
                        
                        <div className="flex items-center justify-between text-[8.5px] font-mono text-slate-500 mt-1">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {sc.trigger}
                          </span>
                          <span className="text-indigo-400 text-[8px] truncate max-w-[200px]" title={sc.webhook}>
                            {sc.webhook}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleScenarioStatus(sc.id);
                        }}
                        className={`text-[9px] font-black uppercase px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                          sc.status === 'active'
                            ? 'border-amber-500/20 text-amber-500 hover:bg-amber-500/10'
                            : 'border-emerald-500/20 text-emerald-400 hover:bg-emerald-400/10'
                        }`}
                      >
                        {sc.status === 'active' ? 'Mark Disabled' : 'Mark Planned'}
                      </button>
                      
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          const key = sc.webhook.split('scenario=')[1] || 'blog-post';
                          handleTriggerScenarioRaw(key);
                        }}
                        disabled={sc.status !== 'active' || !!activeTrigger}
                        className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 transition-colors disabled:opacity-40 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: PRE-REQS CONFIGS & LIVE WEBHOOK SIMULATORS */}
        <div className="space-y-6">
          
          {/* PREREQUISITES VERIFIABILTY MODULE */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-slate-100">
                <Settings className="w-4.5 h-4.5 text-blue-400" />
                <h3 className="font-extrabold text-sm">Outreach Variable Assets</h3>
              </div>
              
              <button 
                onClick={() => {
                  if (isConfigEditing) {
                    handleSaveEnvVariables();
                  } else {
                    setEditingEnv({ ...envVars });
                    setIsConfigEditing(true);
                  }
                }}
                className="text-[9px] font-black uppercase px-2.5 py-1 rounded bg-slate-950 text-slate-300 hover:text-slate-100 border border-slate-800 transition-all"
              >
                {isConfigEditing ? 'Save Keys' : 'Edit Configuration'}
              </button>
            </div>

            <p className="text-xxs text-slate-400 font-sans leading-relaxed">
              Environment credentials bind your local file architecture directly to Make automation triggers. Configure webhook addresses and messaging credentials safely.
            </p>

            <div className="space-y-3 font-mono text-[9px]">
              {Object.entries(envVars).map(([key, value]) => (
                <div key={key} className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1">
                  <div className="flex items-center justify-between text-[8px]">
                    <span className="text-slate-400 font-black tracking-wider uppercase">{key}</span>
                    {value ? (
                      <span className="text-amber-400 font-black uppercase flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> Saved Locally (Unverified)
                      </span>
                    ) : (
                      <span className="text-slate-600 font-black uppercase">Not Set</span>
                    )}
                  </div>
                  
                  {isConfigEditing ? (
                    <input 
                      type="text"
                      value={editingEnv[key as keyof typeof envVars]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditingEnv(prev => ({ ...prev, [key]: val }));
                      }}
                      className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-600 p-1.5 rounded text-[10px] text-slate-100 outline-none"
                    />
                  ) : (
                    <span className="text-slate-300 font-bold block truncate max-w-full select-all">
                      {value}
                    </span>
                  )}
                </div>
              ))}
            </div>
            
            <div className="p-3 bg-amber-950/20 border border-amber-900/30 rounded-2xl flex items-start gap-2 text-xxs leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
              <span className="text-amber-300 font-sans">
                These values are stored in this browser tab only -- they are never sent to, or verified against, any server. Do not paste real API keys or secrets here.
              </span>
            </div>
          </div>

          {/* WEBHOOK SANDBOX PING GENERATOR */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-slate-100">
                <Terminal className="w-4.5 h-4.5 text-pink-400" />
                <h3 className="font-extrabold text-sm">Webhook Route Sandbox</h3>
              </div>
              <span className="text-[8px] uppercase bg-slate-950 px-2 py-0.5 rounded text-pink-400 font-mono">POST METHOD</span>
            </div>

            <p className="text-xxs text-slate-400 font-sans leading-relaxed">
              Simulate outer Make.com payloads targeting our `/api/webhooks/make` router. Choose a preset below to pre-load simulation events instantly.
            </p>

            {/* PRESETS BUTTON ARRAY */}
            <div className="space-y-1">
              <span className="text-[8px] text-slate-500 font-extrabold block uppercase tracking-wider font-mono">Payload Templates</span>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {payloadTemplates.map((tpl) => (
                  <button
                    key={tpl.name}
                    onClick={() => setTestPayloadText(tpl.body)}
                    className="px-2 py-1 bg-slate-950 text-slate-400 hover:text-slate-100 border border-slate-800 hover:border-pink-500/40 rounded-lg text-[9px] font-mono transition-colors cursor-pointer"
                  >
                    + {tpl.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[8px] text-slate-400 font-extrabold block uppercase tracking-wider font-mono">Payload JSON Body</label>
              <textarea 
                value={testPayloadText}
                onChange={(e) => setTestPayloadText(e.target.value)}
                rows={5}
                className="w-full bg-slate-950 border border-slate-800 p-3 text-xs font-mono text-pink-300 shrink-0 select-text outline-none rounded-xl focus:border-pink-500/40"
              />
            </div>

            <button 
              onClick={handleTestRawWebhookUrl}
              disabled={isTestingWebhook || !testPayloadText.trim()}
              className="w-full py-2 bg-gradient-to-r from-pink-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isTestingWebhook ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Sending payload to route...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Test custom ping on localhost
                </>
              )}
            </button>

            {testResult && (
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-2">
                <span className="text-[8px] text-slate-500 uppercase font-extrabold block border-b border-slate-900 pb-1 font-mono">
                  Receiver Answer Output
                </span>
                <pre className="text-[9px] text-[#00a884] font-mono leading-relaxed overflow-x-auto select-all max-h-[140px]">
                  {JSON.stringify(testResult, null, 2)}
                </pre>
              </div>
            )}
          </div>

          {/* ACTIVE RECENT LOG EVENTS FEED */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4">
            <div className="flex flex-col gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-4.5 h-4.5 text-emerald-400 animate-pulse" />
                  <h3 className="font-extrabold text-sm text-slate-100">Webhook Activity Stream</h3>
                </div>
                <button
                  onClick={handleClearLogs}
                  className="text-[8px] text-slate-500 hover:text-rose-400 font-mono font-bold uppercase transition-colors"
                >
                  Clear Logs
                </button>
              </div>

              {/* Log Search Filter */}
              <input 
                type="text"
                placeholder="Search activity logs..."
                value={logSearchQuery}
                onChange={(e) => setLogSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-[10px] text-slate-100 focus:outline-none focus:border-indigo-600 font-mono"
              />

              {/* Log Level Quick Filter Toggles */}
              <div className="flex flex-wrap gap-1 text-[8px] font-mono">
                {['all', 'system', 'newsletter', 'whatsapp', 'content'].map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setLogFilterType(lvl)}
                    className={`px-1.5 py-0.5 rounded transition-colors uppercase font-bold cursor-pointer ${
                      logFilterType === lvl 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' 
                        : 'bg-slate-950 text-slate-500 border border-slate-900 hover:text-slate-300'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 font-mono max-h-[280px] overflow-y-auto pr-1">
              {events.filter(ev => {
                const matchesText = ev.message.toLowerCase().includes(logSearchQuery.toLowerCase()) || 
                                    ev.type.toLowerCase().includes(logSearchQuery.toLowerCase());
                if (logFilterType === 'all') return matchesText;
                if (logFilterType === 'system') return matchesText && ev.type === 'system';
                if (logFilterType === 'newsletter') return matchesText && ev.type === 'newsletter';
                if (logFilterType === 'whatsapp') return matchesText && ev.type === 'whatsapp';
                if (logFilterType === 'content') return matchesText && (ev.type === 'blog' || ev.type === 'social');
                return matchesText;
              }).length === 0 ? (
                <div className="text-center py-6 text-slate-600 text-[10px] font-sans">
                  No activity logs match active filter rules.
                </div>
              ) : (
                events.filter(ev => {
                  const matchesText = ev.message.toLowerCase().includes(logSearchQuery.toLowerCase()) || 
                                      ev.type.toLowerCase().includes(logSearchQuery.toLowerCase());
                  if (logFilterType === 'all') return matchesText;
                  if (logFilterType === 'system') return matchesText && ev.type === 'system';
                  if (logFilterType === 'newsletter') return matchesText && ev.type === 'newsletter';
                  if (logFilterType === 'whatsapp') return matchesText && ev.type === 'whatsapp';
                  if (logFilterType === 'content') return matchesText && (ev.type === 'blog' || ev.type === 'social');
                  return matchesText;
                }).map((ev) => (
                  <div key={ev.id} className="text-xxs flex items-start gap-2 border-b border-slate-950 pb-2.5 last:border-0 last:pb-0">
                    <span className="text-slate-500 shrink-0">{ev.time}</span>
                    <div className="space-y-0.5">
                      <p className="text-slate-300 leading-relaxed font-sans">{ev.message}</p>
                      
                      {ev.meta && (
                        <div className="flex flex-wrap gap-1.5 text-[8px] text-slate-500 mt-1">
                          {ev.meta.wordCount && <span>📂 {ev.meta.wordCount} words generated</span>}
                          {ev.meta.platform && <span>🔗 platform: {ev.meta.platform}</span>}
                          {ev.meta.recipients && <span>📲 recipients: {ev.meta.recipients} users</span>}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>
      </>
    )}

    </div>
  );
}
