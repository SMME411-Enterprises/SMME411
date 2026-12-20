import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import BackButton from '../ui/BackButton';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';
import { 
  Activity,
  Settings,
  Zap,
  Database, 
  Shield, 
  Bell, 
  Terminal,
  Play, 
  Pause, 
  RefreshCw, 
  AlertTriangle,
  CheckCircle, 
  Clock, 
  Server, 
  Cpu,
  Lock,
  Unlock,
  Search,
  Sliders,
  DollarSign,
  Layers,
  ArrowRight,
  Info,
  Copy,
  Plus,
  ArrowLeft,
  X,
  Loader2
} from 'lucide-react';

import { CommandRole, CommandCentreAccess, CommandCentreUser } from '../../lib/auth/CommandCentreAuth';
import { deploymentEngine, DeploymentStepResult } from '../../lib/deployment/DeploymentEngine';
import { PaymentVerification } from '../../lib/payments/payment-verification';
import { WhatsAppVerification } from '../../lib/whatsapp/whatsapp-verification';
import { EmailVerification } from '../../lib/email/email-verification';
import { RevenueDashboard } from '../revenue/RevenueDashboard';
import { TrustStackDashboard } from './TrustStackDashboard';
import { EmailDashboard } from '../email/EmailDashboard';
import { EmailUsageWidget } from './EmailUsageWidget';
import { NfcAuditTable } from './NfcAuditTable';
import { MunicipalPermitReviewPanel } from './MunicipalPermitReviewPanel';
import { SponsorListingReviewPanel } from './SponsorListingReviewPanel';
// Was its own near-duplicate of verification/AuditLog.tsx (same
// /api/verification/logs fetch+poll+filter logic, a second independent
// implementation) -- consolidated onto the richer one (it already has a
// chart, signed-JSON export, and raw-payload inspection) instead of
// maintaining two copies of the same audit-log viewer.
import { AuditLog } from '../verification/AuditLog';
import { ActiveAgentsDashboard } from './ActiveAgentsDashboard';
import { ObsidianAdminHub } from './ObsidianAdminHub';
import { ReconciliationDashboard } from './ReconciliationDashboard';
import { FieldAgentTelemetryPanel } from './FieldAgentTelemetryPanel';
import { DeadLetterQueuePanel } from './DeadLetterQueuePanel';
import { OverviewTab } from './ops-console/OverviewTab';
import { AgentsTab } from './ops-console/AgentsTab';
import { DeployTab } from './ops-console/DeployTab';
import { MonitorTab } from './ops-console/MonitorTab';
import { TerminalTab } from './ops-console/TerminalTab';
import { SchedulerTab } from './ops-console/SchedulerTab';
import { SettingsTab } from './ops-console/SettingsTab';
import { supabase } from '../../lib/db/supabase';
import { api } from '../../lib/api/APIClient';
import { getInvestorEvidence, InvestorEvidence } from '../../lib/investor/InvestorCommitments';

interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'deploy';
  source: string;
  message: string;
  metadata?: Record<string, any>;
}

interface OpsConsoleProps {
  userId?: string;
  triggerNotification?: (title: string, msg: string, type?: 'success' | 'alert' | 'info') => void;
}

// The "one-click deploy" pipeline below has no real CI/build/hosting/Make.com
// integration behind it -- it always played out a scripted sequence of log
// lines and then claimed a real production release, even to internal admins
// who might act on that false confidence. Refusing in production and
// clearly labeling every log/toast as simulated in dev/demo closes that gap.
const isProductionEnv = (() => {
  try {
    return (new Function('return import.meta.env.PROD'))();
  } catch (e) {
    return false;
  }
})();

export function OpsConsole({ userId = 'admin1', triggerNotification: propTriggerNotification }: OpsConsoleProps) {
  const triggerNotification = propTriggerNotification || ((title: string, msg: string, type?: 'success' | 'alert' | 'info') => {
    window.dispatchEvent(new CustomEvent('toast_notification', {
      detail: { title, desc: msg, type: type || 'success' }
    }));
  });
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // Navigation
  const [activeTab, setActiveTab ] = useState<'overview' | 'agents' | 'deploy' | 'monitor' | 'logs' | 'settings' | 'terminal_os' | 'scheduler' | 'revenue' | 'reconciliation' | 'field_telemetry' | 'dlq_mesh' | 'trust_stack' | 'comms' | 'nfc_audit' | 'obsidian' | 'municipal_permits' | 'sponsor_listings'>('overview');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      const validTabs = ['overview', 'agents', 'deploy', 'monitor', 'logs', 'settings', 'terminal_os', 'scheduler', 'revenue', 'reconciliation', 'field_telemetry', 'dlq_mesh', 'trust_stack', 'comms', 'nfc_audit', 'obsidian', 'municipal_permits', 'sponsor_listings'];
      if (tabParam === 'agent_orchestrator' || tabParam === 'orchestrator' || tabParam === 'network') {
        setActiveTab('agents');
      } else if (tabParam === 'reconcile' || tabParam === 'escrow') {
        setActiveTab('reconciliation');
      } else if (tabParam === 'telemetry' || tabParam === 'geofence' || tabParam === 'field') {
        setActiveTab('field_telemetry');
      } else if (tabParam === 'dlq' || tabParam === 'circuit_breaker' || tabParam === 'mesh') {
        setActiveTab('dlq_mesh');
      } else if (validTabs.includes(tabParam)) {
        setActiveTab(tabParam as any);
      }
    }
  }, [searchParams]);
  
  // Auth state
  const [currentUser, setCurrentUser] = useState<CommandCentreUser | null>(null);
  const [loadingSession, setLoadingSession] = useState<boolean>(true);
  
  // State
  const [access, setAccess] = useState<CommandCentreAccess | null>(null);
  const [currentRoleName, setCurrentRoleName] = useState<string>('');

  // Platform-wide agent workforce ops (GET/POST /agents/*, admin-only on the
  // backend). This console has no single "current business" the way
  // HomePortal/AIAdvisorDashboard do, so it must use the admin-wide
  // daily-operations/weekly-operations/operations-log endpoints rather than
  // the business-scoped AgentOrchestratorPanel this tab used to mount with a
  // hardcoded fake businessId -- that panel calls business-scoped routes
  // (/agents/request, /agents/daily-summary/:businessId), which would 403
  // for any real admin since assertOwnsBusiness() can never match a
  // placeholder id against the admin's own (different, or nonexistent)
  // business row.
  const [agentOpsLog, setAgentOpsLog] = useState<Array<{ id: string; operation_type: string; status: string; summary?: string; created_at: string }>>([]);
  const [agentOpsLogLoading, setAgentOpsLogLoading] = useState(false);
  const [runningDailyOps, setRunningDailyOps] = useState(false);
  const [runningWeeklyOps, setRunningWeeklyOps] = useState(false);

  // GET /api/admin/system-alerts -- src/lib/alerts.ts's AlertSystem.sendAlert()
  // persists every critical/high/medium alert to system_alerts
  // (supabase/migrations/467_system_alerts.sql) whenever Slack/Twilio
  // aren't configured or fail, but that migration's own comment says this
  // was built "ahead of the designed-but-not-yet-built admin alert feed
  // this table exists for" -- no admin route or UI ever actually read it
  // back, so a failed-delivery alert was a durable DB row nobody queried.
  const [systemAlerts, setSystemAlerts] = useState<Array<{ id: string; level: string; title: string; data: any; created_at: string }>>([]);

  const loadSystemAlerts = useCallback(async () => {
    try {
      const data = await api.get<{ success: boolean; alerts: any[] }>('/admin/system-alerts');
      setSystemAlerts(data?.alerts || []);
    } catch (e) {
      console.warn('Failed to load system alerts:', e);
    }
  }, []);

  const acknowledgeSystemAlert = async (id: string) => {
    try {
      await api.post(`/admin/system-alerts/${id}/acknowledge`, {});
      setSystemAlerts(prev => prev.filter(a => a.id !== id));
    } catch (e) {
      console.warn('Failed to acknowledge system alert:', e);
    }
  };

  useEffect(() => {
    loadSystemAlerts();
  }, [loadSystemAlerts]);

  const loadAgentOpsLog = useCallback(async () => {
    setAgentOpsLogLoading(true);
    try {
      const data = await api.get<{ success: boolean; log: any[] }>('/agents/operations-log?limit=10');
      setAgentOpsLog(data?.log || []);
    } catch (e) {
      console.warn('Failed to load agent operations log:', e);
    } finally {
      setAgentOpsLogLoading(false);
    }
  }, []);

  const runAgentDailyOps = async () => {
    setRunningDailyOps(true);
    try {
      await api.post('/agents/daily-operations', {});
      if (triggerNotification) triggerNotification('Daily Operations Run', 'Platform-wide agent daily operations completed -- see the log below.', 'success');
      await loadAgentOpsLog();
    } catch (e: any) {
      if (triggerNotification) triggerNotification('Daily Operations Failed', e?.message || 'Could not run daily operations.', 'alert');
    } finally {
      setRunningDailyOps(false);
    }
  };

  const runAgentWeeklyOps = async () => {
    setRunningWeeklyOps(true);
    try {
      await api.post('/agents/weekly-operations', {});
      if (triggerNotification) triggerNotification('Weekly Operations Run', "Today's themed weekly agent report completed -- see the log below.", 'success');
      await loadAgentOpsLog();
    } catch (e: any) {
      if (triggerNotification) triggerNotification('Weekly Operations Failed', e?.message || 'Could not run weekly operations.', 'alert');
    } finally {
      setRunningWeeklyOps(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'agents') loadAgentOpsLog();
  }, [activeTab, loadAgentOpsLog]);

  // Real-world integration verification states
  const [verifyingIntegrations, setVerifyingIntegrations] = useState(false);
  const [paymentVerifyResults, setPaymentVerifyResults] = useState<any>(null);
  const [whatsappVerifyResults, setWhatsappVerifyResults] = useState<any>(null);
  const [emailVerifyResults, setEmailVerifyResults] = useState<any>(null);

  const runIntegrationsVerification = async () => {
    setVerifyingIntegrations(true);
    if (triggerNotification) {
      triggerNotification("Running Verifications 🔄", "Starting payment, WhatsApp Business API, and Email verification pipelines...", "info");
    }
    try {
      const pv = new PaymentVerification();
      const pResults = await pv.testPaymentFlow();
      setPaymentVerifyResults(pResults);

      const wv = new WhatsAppVerification();
      const wResults = await wv.verifyConnection();
      setWhatsappVerifyResults(wResults);

      const ev = new EmailVerification();
      const eResults = await ev.verifyConfiguration();
      setEmailVerifyResults(eResults);

      if (triggerNotification) {
        triggerNotification("Verification Complete ✓", "All serverless real-world integrations tested and compiled.", "success");
      }
    } catch (err: any) {
      console.error("Verification failed:", err);
      if (triggerNotification) {
        triggerNotification("Verification Error ⚠️", err.message || "An error occurred during verification.", "alert");
      }
    } finally {
      setVerifyingIntegrations(false);
    }
  };
  
  // System Health state (Part 2.1 specs) -- connections/messagesPerMinute/
  // pending start null (shown as "Not tracked" until a real metrics
  // pipeline backs them) rather than a plausible-looking placeholder
  // number, since the real /command-centre/health endpoint now reports
  // null for these too (no request/queue/WhatsApp-throughput counter is
  // wired into this backend).
  const [systemHealth, setSystemHealth] = useState<{
    api: { status: string; responseTime: number | null };
    database: { status: string; connections: number | null };
    whatsapp: { status: string; messagesPerMinute: number | null };
    queue: { status: string; pending: number | null };
    recentActivity: Array<{ id: string; type: string; title: string; timeAgo: string; status: string }>;
  }>({
    api: { status: 'unknown', responseTime: null },
    database: { status: 'unknown', connections: null },
    whatsapp: { status: 'unknown', messagesPerMinute: null },
    queue: { status: 'unknown', pending: null },
    recentActivity: [
      { id: 'act-1', type: 'deploy', title: 'Automated scenario deployment live on production', timeAgo: '3 mins ago', status: 'success' },
      { id: 'act-2', type: 'backup', title: 'Midnight database ledger snapshot complete', timeAgo: '7 hours ago', status: 'success' },
      { id: 'act-3', type: 'alert', title: 'CIPC automated worker rate-limit warning', timeAgo: '12 hours ago', status: 'warning' },
      { id: 'act-4', type: 'deploy', title: 'WhatsApp Template "welcome_opt_in" approved', timeAgo: '1 day ago', status: 'success' }
    ]
  });

  // cpu/memory are real host metrics reported by GET /command-centre/health
  // (os.loadavg()/os.freemem() on the server). The rest start null -- no
  // real request-counter, queue-depth, or DB-pool tracking is wired into
  // this backend, so they stay "Not tracked" rather than showing a
  // plausible-looking placeholder number before/without a real source.
  const [metrics, setMetrics] = useState<{
    cpu: number | null;
    memory: number | null;
    connections: number | null;
    queriesPerSec: number | null;
    requestsPerMinute: number | null;
    errorRate: number | null;
    queueLength: number | null;
  }>({
    cpu: null,
    memory: null,
    connections: null,
    queriesPerSec: null,
    requestsPerMinute: null,
    errorRate: null,
    queueLength: null
  });

  // Founder Command Centre Metrics (Part 5) -- this used to be a hardcoded
  // mrr/arr/municipalities/agencies/churn/revenuePerUser/trustScoreGrowth
  // object presented as "Real-time financial status", with no API call
  // behind any of it (GET /api/command-centre/metrics turned out to return
  // that exact same hardcoded object, so it wasn't a real source either).
  // The only genuinely real aggregate this platform has is the impact
  // warehouse's investor_impact_summary view, already exposed at
  // GET /api/impact/investor-evidence and consumed the same way by
  // InvestorDashboard.tsx. null means "not loaded yet / unavailable" --
  // metrics with no real backing source (MRR/ARR, municipalities, agencies,
  // churn, revenue-per-SMME, trust score growth, funding application
  // counts) are rendered as honestly unavailable below rather than
  // fabricated.
  const [founderEvidence, setFounderEvidence] = useState<InvestorEvidence | null>(null);

  useEffect(() => {
    getInvestorEvidence().then(setFounderEvidence).catch((e) => {
      console.warn('Investor evidence fetch notice:', e);
    });
  }, []);

  // One-click deployment pipelines simulation states
  const [activePipelineStep, setActivePipelineStep] = useState<number>(0);
  const [pipelineRunning, setPipelineRunning] = useState(false);
  const [pipelineLogs, setPipelineLogs] = useState<string[]>([]);
  const [deploymentEnvironment, setDeploymentEnvironment] = useState<'staging' | 'production'>('production');
  const [deploymentHistory, setDeploymentHistory] = useState([
    { id: 'dep-1', version: '1.2.4', date: '2026-06-04 14:24', status: 'success', deployedBy: 'Coach Thokozani' },
    { id: 'dep-2', version: '1.2.3', date: '2026-06-02 09:12', status: 'success', deployedBy: 'Sihle Ngcobo' },
    { id: 'dep-3', version: '1.2.2', date: '2026-05-30 18:05', status: 'failed', deployedBy: 'Mbali Nkosi' },
    { id: 'dep-4', version: '1.2.1', date: '2026-05-25 11:32', status: 'success', deployedBy: 'Sihle Ngcobo' }
  ]);

  const [allLogs, setAllLogs] = useState<LogEntry[]>([
    { id: 'log-1', timestamp: '2026-06-04T19:05:12Z', level: 'info', source: 'REVENUE', message: 'Payfast transaction cleared: ORD-49219', metadata: { amount: 199, customer: 'Thabo Sithole', gateway: 'payfast' } },
    { id: 'log-2', timestamp: '2026-06-04T19:03:44Z', level: 'warning', source: 'DUNNING', message: 'Ozow EFT settlement timed out. WhatsApp notification queued for Sipho Khumalo', metadata: { phone: '+27834921011', subId: 'SUB-9822' } },
    { id: 'log-3', timestamp: '2026-06-04T18:45:00Z', level: 'info', source: 'AGENT_COMP', message: 'CIPC Name pre-qualification check complete for Gauteng applicant', metadata: { nameProposed: 'Dube Spaza Emporium', score: 98 } },
    { id: 'log-4', timestamp: '2026-06-04T18:12:05Z', level: 'error', source: 'GATEWAY_API', message: 'Ozow webhook verification failed: Invalid secure site code signature key response', metadata: { error_code: '450_BAD_KEY', attempt: 1 } },
    { id: 'log-5', timestamp: '2026-06-04T17:30:10Z', level: 'deploy', source: 'MAKE_SYNC', message: 'Scenario WHATSAPP_INBOUND_ROUTER version synced', metadata: { activeNodes: 14, sizeInBytes: 12050 } },
    { id: 'log-6', timestamp: '2026-06-04T15:20:11Z', level: 'info', source: 'LEDGER_ENG', message: 'Recounting trust index scores for Ward 40 cooperative cluster', metadata: { clusterSize: 22 } },
    { id: 'log-7', timestamp: '2026-06-04T12:00:00Z', level: 'error', source: 'CIPC_WORKER', message: 'Database query read lock error on enterprise registration registry lookup table', metadata: { sqlStatus: '42P01', relations: 'enterprise_cache' } }
  ]);

  // Settings Simulation State
  const [envVars, setEnvVars] = useState<Record<string, string>>({
    SUPABASE_URL: 'https://township-trader-auth.supabase.co',
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSJ9...',
    WHATSAPP_API_KEY: 'wa_live_securities_za_89421_key',
    SENDGRID_API_KEY: 'SG.township_os_leads_sendgrid_908a2b5c',
    STRIPE_SECRET_KEY: 'sk_live_stripe_clearing_key_unexposed',
    OZOW_API_KEY: 'api_ozow_securities_key_fake'
  });

  // Safe Terminal CLI State
  const [terminalInput, setTerminalInput] = useState('');
  const [terminalHistory, setTerminalHistory] = useState<string[]>([
    "TraderOS v2.4.0-amd64 #1 SMP Soweto Core (compiled on Cape Town Cluster Node 3)",
    "Initializing central process group and micro-agent routing matrix...",
    "All daemon checks PASSED: SQLite memory engine running, Cache synchronized.",
    "Type 'help' to view available operating system diagnostics commands.",
    ""
  ]);

  // Daemon Scheduler State
  const [daemonTasks, setDaemonTasks] = useState([
    {
      id: 'dt-1',
      name: 'Daily Outreach Broker Daemon',
      description: 'Scores new prospective spazas and auto-dispatches welcoming PDF stakeholder manuals.',
      cron: '0 0 * * *',
      status: 'active',
      lastRun: '2026-06-07 00:00:14',
      nextRun: '2026-06-08 00:00:00',
      avgDuration: '4.2s',
      logs: [
        '[00:00:14] Started outreach evaluation scan.',
        '[00:00:15] Scored 4 new leads. Avg suitability matches: 82.5%',
        '[00:00:17] Sent 3 WhatsApp playbooks, queued 1 Email packet. Completed.'
      ]
    },
    {
      id: 'dt-2',
      name: 'Weekly Zone Captain Commission Settlement',
      description: 'Tabulates micro-agent sales volume across all active township wards and settles 3% B-BBEE commissions.',
      cron: '0 2 * * 0',
      status: 'active',
      lastRun: '2026-06-07 02:00:03',
      nextRun: '2026-06-14 02:00:00',
      avgDuration: '1.8s',
      logs: [
        '[02:00:03] Recounted commissions for 412 registered traders.',
        '[02:00:04] Transacted commission payouts of R45,200 to 14 active Zone Captains.',
        '[02:00:05] Synced statements with TymeBank settlement ledger. Ready.'
      ]
    },
    {
      id: 'dt-3',
      name: 'Ozow Micro-Ledger Payment Settlement Stream',
      description: 'Continuously verifies unpaid spaza invoice tokens and moves statuses to Active.',
      cron: '*/5 * * * *',
      status: 'active',
      lastRun: '2026-06-07 20:40:00',
      nextRun: '2026-06-07 20:45:00',
      avgDuration: '0.4s',
      logs: [
        '[20:40:00] Polling Ozow transaction gateway signatures...',
        '[20:40:01] 0 pending payments detected inside lock buffer. Sleeping.'
      ]
    },
    {
      id: 'dt-4',
      name: 'Soweto Angel Syndicate Investment Matchmaker',
      description: 'Funnels top 10% highest trust score informal traders directly into investor evaluation screens.',
      cron: '0 12 * * *',
      status: 'suspended',
      lastRun: '2026-06-06 12:00:05',
      nextRun: 'Manual Trigger Only',
      avgDuration: '2.5s',
      logs: ['[Task suspended] Enable task to restore automatic matchmaking sync logs.']
    }
  ]);

  // Operational Tuning Metrics
  const [tuningMetrics, setTuningMetrics] = useState({
    threadContention: '0.02%',
    bufferHitRate: '99.85%',
    gcCycleTime: '0.11 ms',
    ioQueueDepth: '0.01',
    isOptimized: false
  });

  // OS Tuning Simulation Task
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditProgress, setAuditProgress] = useState(0);
  const [auditStepText, setAuditStepText] = useState('');

  const handleTerminalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = terminalInput.trim();
    if (!cmd) return;

    let response: string[] = [];
    const lowerCmd = cmd.toLowerCase();

    // Command Parser
    if (lowerCmd === 'clear') {
      setTerminalHistory([]);
      setTerminalInput('');
      return;
    } else if (lowerCmd === 'help') {
      response = [
        "Available Operating System Commands:",
        "  help         - Display this informational help helper guide",
        "  uname -a     - Display central Kernel name, serial number and runtime host",
        "  ps -aux      - List all live running container process groups",
        "  top          - Show real-time process utilization, memory, and CPU limits",
        "  df -h        - Display active disk storage mappings of local and secure logs",
        "  meminfo      - Query RAM limits, swap, allocations and cache statistics",
        "  env          - Print secure, masked environmental credentials loaded in memory",
        "  netstat      - View active port allocations and reverse proxy gateways",
        "  sysctl       - Extract configurable system level kernel control tuning parameters",
        "  logs         - Query latest live event streams from Centralized Log trace buffers",
        "  reboot       - Perform a hot reload of processes, cache files, and API workers",
        "  clear        - Clear standard terminal screen output buffers"
      ];
    } else if (lowerCmd === 'uname' || lowerCmd === 'uname -a') {
      response = [
        "[reference output -- not this container's real host state]",
        "TraderOS 4.19.0-23-za #1 SMP Soweto Core x86_64 Local Runtime Gateway Node",
        "Device ID: c65365d1-8024-4439-aafa-d657ffb33884 (Cloud Run Container #1)"
      ];
    } else if (lowerCmd === 'ps' || lowerCmd === 'ps -aux') {
      response = [
        "[reference output -- not this container's real process list]",
        "USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND",
        "root         1  0.0  0.1  18400  3240 ?        Ss   Jun07   0:00 /usr/bin/trados_init",
        "trados      14  1.2  4.8 1904550 198224 ?      Sl   20:41   0:15 /usr/local/bin/node dist/server.cjs",
        "trados      28  0.4  1.8 120480 38241 ?        S    20:41   0:02 python3 scripts/stakeholder_outreach.py",
        "nginx      104  0.1  0.5  48102  9552 ?        S    20:41   0:01 nginx: worker process (Port 3000)",
        "postgres   201  0.2  2.1 324140 45210 ?        S    20:41   0:03 postgres: writer process"
      ];
    } else if (lowerCmd === 'top') {
      response = [
        "[reference output -- only the %Cpu(s) figure below is real, the rest is illustrative]",
        `top - ${new Date().toLocaleTimeString()} up 53 min, 1 user, load average: 0.15, 0.22, 0.18`,
        `Tasks:   5 total,   1 running,   4 sleeping,   0 stopped,   0 zombie`,
        `%Cpu(s):  ${metrics.cpu || 42}%us,  3.2%sy,  0.0%ni, 54.8%id,  0.0%wa,  0.0%hi,  0.0%si`,
        `MiB Mem :   4096.0 total,   1720.0 free,   1345.5 used,   1030.5 buff/cache`,
        `MiB Swap:   1024.0 total,    910.2 free,    113.8 used.`,
        "",
        "  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND",
        "   14 trados    20   0 1904550 198224  54120 S   1.5   4.8   0:15.22 node",
        "  201 postgres  20   0  324140  45210  38110 S   0.2   1.1   0:03.45 postgres",
        "   28 trados    20   0  120480  38241  12480 S   0.1   0.9   0:02.14 python3",
        "  104 nginx     20   0   48102   9552   4120 S   0.0   0.2   0:01.05 nginx"
      ];
    } else if (lowerCmd === 'df' || lowerCmd === 'df -h') {
      response = [
        "[reference output -- not this container's real disk usage]",
        "Filesystem      Size  Used Avail Use% Mounted on",
        "/dev/sda1        20G  6.2G   13.8G  31% /",
        "shm              64M    0G     64M   0% /dev/shm",
        "tmpfs           1.9G   42M    1.8G   2% /var/cache/nginx",
        "/dev/sdb2       5.0G  410M    4.59G  8% /app/data/ledger_backups"
      ];
    } else if (lowerCmd === 'meminfo') {
      response = [
        "[reference output -- not this container's real memory state]",
        "MemTotal:        4194304 kB",
        "MemFree:         1761280 kB",
        "MemAvailable:    2396160 kB",
        "Buffers:          210452 kB",
        "Cached:           819210 kB",
        "SwapCached:        11420 kB",
        "Active:          1450124 kB",
        "Inactive:        1250322 kB",
        "SwapTotal:       1048576 kB",
        "SwapFree:         932044 kB"
      ];
    } else if (lowerCmd === 'env') {
      response = [
        `SUPABASE_URL=${envVars.SUPABASE_URL}`,
        `SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3... [MASKED]`,
        `WHATSAPP_API_KEY=${envVars.WHATSAPP_API_KEY.substring(0, 12)}... [MASKED]`,
        `SENDGRID_API_KEY=SG.township_os_leads_sendgrid... [MASKED]`,
        `STRIPE_SECRET_KEY=sk_live_stripe_clearing_key... [MASKED]`,
        `OZOW_API_KEY=api_ozow_securities_key... [MASKED]`,
        "PORT=3000",
        "HOST=0.0.0.0",
        "DISABLE_HMR=true"
      ];
    } else if (lowerCmd === 'netstat') {
      response = [
        "[reference output -- not this container's real network state]",
        "Active Internet connections (only servers)",
        "Proto Recv-Q Send-Q Local Address           Foreign Address         State       PID/Program name",
        "tcp        0      0 0.0.0.0:3000            0.0.0.0:*               LISTEN      104/nginx",
        "tcp        0      0 0.0.0.0:5432            0.0.0.0:*               LISTEN      201/postgres",
        "tcp        0      0 127.0.0.1:3001          0.0.0.0:*               LISTEN      14/node",
        "tcp6       0      0 :::3000                 :::*                    LISTEN      104/nginx"
      ];
    } else if (lowerCmd === 'sysctl') {
      response = [
        "[reference output -- not this container's real kernel parameters]",
        "net.ipv4.ip_forward = 1",
        "fs.file-max = 2097152",
        "kernel.pid_max = 32768",
        "vm.swappiness = 10",
        "vm.vfs_cache_pressure = 50",
        "net.core.somaxconn = 1024",
        "net.ipv4.tcp_fin_timeout = 15"
      ];
    } else if (lowerCmd === 'logs') {
      response = [
        "Sample events stream (demo data, not this container's real logs):",
        ...allLogs.map(l => `  [${new Date(l.timestamp).toLocaleTimeString()}] [${l.level.toUpperCase()}] [${l.source}]: ${l.message}`)
      ];
    } else if (lowerCmd === 'reboot') {
      if (triggerNotification) {
        triggerNotification("OS Rebooting 🔄", "Hot-reloading PM2 servers, caching pages, and spawning process queues.", "success");
      }
      setTerminalHistory(prev => [...prev, `trados@township-os:~$ ${cmd}`, "Executing PM2 Hot Reload script...", "Stopping process 14...", "Stopping process 28...", "Spawning process 14: node server.cjs (PID 405)...", "Spawning process 28: python3 outreach.py (PID 406)...", "Flush cache... Complete.", "Kernel parameters reloaded successfully."]);
      setTerminalInput('');
      return;
    } else {
      response = [
        `Command not found: '${cmd}'.`,
        "Type 'help' to review safe diagnostic commands."
      ];
    }

    setTerminalHistory(prev => [
      ...prev,
      `trados@township-os:~$ ${cmd}`,
      ...response,
      ""
    ]);
    setTerminalInput('');
  };

  const handleRunOSAudit = () => {
    if (isAuditing) return;
    setIsAuditing(true);
    setAuditProgress(0);
    setAuditStepText('Analyzing active query plan indices...');

    const interval = setInterval(() => {
      setAuditProgress(prev => {
        const next = prev + 10;
        if (next === 10) setAuditStepText('Securing V8 trace locks and cleaning fragmented process frames...');
        if (next === 30) setAuditStepText('Compacting in-memory SQLite database storage engine schemas...');
        if (next === 50) setAuditStepText('Optimizing Drizzle indexing metrics and analyzing table statistics...');
        if (next === 70) setAuditStepText('Clearing expired cache entries from the Edge Content Delivery Network (CDN)...');
        if (next === 90) setAuditStepText('Verifying sandbox hot-standby environment parameters...');
        
        if (next >= 100) {
          clearInterval(interval);
          setIsAuditing(false);
          setTuningMetrics({
            threadContention: '0.00% (Absolute Zero)',
            bufferHitRate: '99.98% (Optimum Cached)',
            gcCycleTime: '0.02 ms (Optimal Tuning)',
            ioQueueDepth: '0.00 (Zero Waiting)',
            isOptimized: true
          });
          
          if (triggerNotification) {
            triggerNotification(
              "Operating System Tune-Up [SIMULATED] ✓",
              "No real OS-level tuning daemon is connected -- these metrics are a fixed demo result, not a real diagnostic. No memory/cache/index work was actually performed.",
              "info"
            );
          }
          return 100;
        }
        return next;
      });
    }, 300);
  };

  // NOTE: there is no real backend cron/daemon runner behind these tasks --
  // this dashboard only ever displayed static seed logs. "Running" one here
  // (especially dt-2/dt-3, which claim real commission payouts and bank
  // ledger syncs) previously always logged and toasted an unconditional
  // "completed successfully", which would mislead an admin into believing
  // real money moved or a real sync happened. Label it as what it actually
  // is: a manual log entry, not a real execution.
  const handleRunDaemon = (taskId: string) => {
    setDaemonTasks(prev => prev.map(t => {
      if (t.id === taskId) {
        const timestamp = new Date().toLocaleTimeString();
        return {
          ...t,
          lastRun: new Date().toISOString().replace('T', ' ').substring(0, 19),
          logs: [
            `[${timestamp}] [Manual Command Line Invoke] Administrator requested force-execution.`,
            `[${timestamp}] [SIMULATED] No real backend daemon/cron runner is connected -- no actual work was performed.`,
            ...t.logs
          ]
        };
      }
      return t;
    }));

    const task = daemonTasks.find(t => t.id === taskId);
    if (triggerNotification && task) {
      triggerNotification(
        "Daemon Run Simulated",
        `"${task.name}" has no real backend runner connected -- nothing was actually executed.`,
        "info"
      );
    }
  };

  const handleToggleDaemon = (taskId: string) => {
    if (!currentUser || currentUser.role !== CommandRole.DIRECTOR) {
      if (triggerNotification) {
        triggerNotification("Unauthorized Operation 🔒", "Only the Director has authority to suspend or activate daemon tasks.", "alert");
      }
      return;
    }
    setDaemonTasks(prev => prev.map(t => {
      if (t.id === taskId) {
        const timestamp = new Date().toLocaleTimeString();
        const nextStatus = t.status === 'active' ? 'suspended' : 'active';
        return {
          ...t,
          status: nextStatus,
          logs: [
            `[${timestamp}] [Daemon Control] Status changed to ${nextStatus.toUpperCase()}`,
            ...t.logs
          ]
        };
      }
      return t;
    }));

    const task = daemonTasks.find(t => t.id === taskId);
    if (triggerNotification && task) {
      triggerNotification(
        "Daemon Status Toggled",
        `Task "${task.name}" is now ${task.status === 'active' ? 'suspended' : 'active'}.`,
        "info"
      );
    }
  };

  const handleUpdateDaemonCron = (taskId: string, newCron: string) => {
    setDaemonTasks(prev => prev.map(t => {
      if (t.id === taskId) {
        const timestamp = new Date().toLocaleTimeString();
        return {
          ...t,
          cron: newCron,
          logs: [
            `[${timestamp}] [Daemon Config] Reconfigured cron interval schedule expression to: "${newCron}"`,
            ...t.logs
          ]
        };
      }
      return t;
    }));

    if (triggerNotification) {
      triggerNotification("Schedule Expression Saved", `Daemon cron configured successfully.`, "success");
    }
  };

  // Load session on mount. This component only ever renders behind
  // BackendAccessGuard, which already requires a real Supabase-authenticated
  // user whose profiles.role is 'admin' -- see src/lib/db/softDelete-adjacent
  // supabase/migrations/007_auth_profiles.sql. There is no real "director"
  // tier in that schema, so every verified admin resolves to CommandRole.ADMIN
  // here; the separate localStorage-backed ccAuth system previously granted
  // every visitor an auto-authorized Director session regardless of the outer
  // gate (a full auth bypass), so it is no longer used to establish identity.
  // Director-only actions (deploy, agent management, env editing, the admin
  // registry) stay disabled until this app has real backend-verified
  // authorization for that finer-grained tier.
  useEffect(() => {
    async function initSession() {
      setLoadingSession(true);
      try {
        const { data } = await supabase.auth.getSession();
        const authUser = data?.session?.user;
        const user: CommandCentreUser = {
          username: authUser?.email || 'admin',
          name: authUser?.email || 'Admin',
          role: CommandRole.ADMIN
        };
        setCurrentUser(user);
        setAccess({
          canDeploy: false,
          canManageAgents: false,
          canRunWorkflows: false,
          canViewLogs: true,
          canManageUsers: false
        });
        setCurrentRoleName(user.role.toUpperCase());
      } catch (err) {
        console.warn('Failed to resolve verified admin session:', err);
      }
      setLoadingSession(false);

      // Fetch telemetry from backend command centre (requires the same
      // Supabase bearer token the outer guard already established).
      try {
        const data = await api.get<{ metrics?: any; systemHealth?: any }>('/command-centre/health');
        if (data?.metrics) setMetrics(prev => ({ ...prev, ...data.metrics }));
        if (data?.systemHealth) setSystemHealth(prev => ({ ...prev, ...data.systemHealth }));
      } catch (e) {
        console.warn('Backend command centre telemetry sync notice:', e);
      }
    }
    initSession();
  }, []);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Sign-out failed', err);
    }
    setCurrentUser(null);
    setAccess(null);
    setCurrentRoleName('');
    setActiveTab('overview');
    if (triggerNotification) {
      triggerNotification("Logged Out 🔐", "Command Centre session terminated successfully.", "info");
    }
  };

  // CPU and other monitoring metrics refresh loop -- this used to overwrite
  // every value with Math.random() jitter every 4s, drowning the one real
  // sample fetched on mount (GET /command-centre/health, see initSession
  // above) in fake noise forever after while still being presented as live
  // ops monitoring. Re-polling the same real endpoint keeps this panel
  // showing actual backend-reported values instead.
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const data = await api.get<{ metrics?: any; systemHealth?: any }>('/command-centre/health');
        if (data?.metrics) setMetrics(prev => ({ ...prev, ...data.metrics }));
        if (data?.systemHealth) setSystemHealth(prev => ({ ...prev, ...data.systemHealth }));
      } catch (e) {
        console.warn('Backend command centre telemetry refresh notice:', e);
      }
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  // Quick Action triggers
  const handleQuickAction = (action: 'deploy' | 'backup' | 'cache' | 'restart') => {
    if (action !== 'deploy' && (!currentUser || currentUser.role !== CommandRole.DIRECTOR)) {
      if (triggerNotification) {
        triggerNotification("Unauthorized Operation 🔒", "Only the Director has authority to allow system changes.", "alert");
      }
      return;
    }
    if (action === 'deploy') {
      setActiveTab('deploy');
      if (triggerNotification) {
        triggerNotification("Pipeline Ready 🚀", "Redirected to One-click deployment pipelines console", "info");
      }
    } else if (action === 'backup') {
      if (triggerNotification) {
        triggerNotification("Database Snapshot [SIMULATED] 💾", "No real backup service is connected -- no snapshot was actually created.", "info");
      }
      setSystemHealth(prev => ({
        ...prev,
        recentActivity: [
          { id: `act-${Date.now()}`, type: 'backup', title: '[SIMULATED] Manual database ledger backup requested by administrator -- no real backup service connected', timeAgo: 'Just now', status: 'success' },
          ...prev.recentActivity
        ]
      }));
    } else if (action === 'cache') {
      if (triggerNotification) {
        triggerNotification("Cache Purge [SIMULATED] 🧹", "No real CDN/cache service is connected -- nothing was actually purged.", "info");
      }
    } else if (action === 'restart') {
      if (triggerNotification) {
        triggerNotification("Service Restart [SIMULATED] 🔄", "No real process manager is connected -- no services were actually restarted.", "info");
      }
    }
  };

  // One-Click Pipeline deployment execution -- NOTE: no real CI test
  // runner, build system, hosting platform, or Make.com API is connected
  // here. This has always been a scripted log sequence, never an actual
  // deploy, so it must never claim a real release happened.
  const runOneClickDeployment = async () => {
    if (!access?.canDeploy) {
      if (triggerNotification) {
        triggerNotification("Unauthorized Role 🔒", `Requires DIRECTOR or ADMIN permissions to execute build systems pipelines on Vercel/Render`, "alert");
      }
      return;
    }

    if (isProductionEnv) {
      if (triggerNotification) {
        triggerNotification("Deploy Pipeline Not Connected", "No real CI/build/hosting pipeline is wired up for this deployment yet -- nothing was deployed.", "alert");
      }
      return;
    }

    setPipelineRunning(true);
    setActivePipelineStep(1);
    setPipelineLogs([]);

    const steps = [
      { num: 1, text: "🔍 [SIMULATED] Would lint and execute 24 Mocha/Jest unit tests..." },
      { num: 2, text: "📦 [SIMULATED] Would translate system modules via npm run build..." },
      { num: 3, text: `🌐 [SIMULATED] Would route assets to the system repository cluster (${deploymentEnvironment})...` },
      { num: 4, text: "⚡ [SIMULATED] Would sync Make.com active webhook scenarios..." },
      { num: 5, text: `🔥 [SIMULATED] No real hosting platform is connected -- traffic was NOT actually rolled to edge servers.` }
    ];

    for (let i = 0; i < steps.length; i++) {
      setPipelineLogs(prev => [...prev, `[SIMULATED] ${steps[i].text}`]);
      await new Promise(resolve => setTimeout(resolve, 1400));
      setActivePipelineStep(i + 2);
    }

    // No real deployment happened -- this is recorded as a simulated dry run,
    // not a real production release.
    const newVersion = `1.2.${deploymentHistory.length + 1}`;
    setDeploymentHistory(prev => [
      {
        id: `dep-${Date.now()}`,
        version: newVersion,
        date: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'simulated',
        deployedBy: currentUser?.name || 'Coach Thokozani'
      },
      ...prev
    ]);

    setPipelineRunning(false);
    setActivePipelineStep(0);

    if (triggerNotification) {
      triggerNotification("Deploy Pipeline Simulated", `No real CI/build/hosting pipeline is connected -- version ${newVersion} was NOT actually deployed anywhere.`, "info");
    }
  };

  // Sync with Make scenarios trigger
  const runMakeScenariosUpdate = async () => {
    if (!access?.canDeploy) {
      if (triggerNotification) {
        triggerNotification("Permission Denied", "Requires deployment credentials to execute Make webhook migrations.", "alert");
      }
      return;
    }

    try {
      const logs = await deploymentEngine.oneClickDeployMakeScenarios();
      setPipelineLogs(prev => [...prev, ...logs]);
      if (triggerNotification) {
        triggerNotification("Make.com Sync Simulated", "This deploy-pipeline step is simulated and separate from the real Make.com event bridge (Automation dashboard) -- nothing was synced here.", "info");
      }
    } catch (err: any) {
      if (triggerNotification) {
        triggerNotification("Make.com Sync Unavailable", err.message || "This deploy-pipeline step is simulated -- see the Automation dashboard for the real Make.com integration.", "alert");
      }
    }
  };

  // Edit environment variable mock action
  const handleUpdateEnvVar = (key: string, val: string) => {
    if (!currentUser || currentUser.role !== CommandRole.DIRECTOR) {
      if (triggerNotification) {
        triggerNotification("Unauthorized Operation 🔒", "Only the Director has authority to allow changes to system configuration.", "alert");
      }
      return;
    }
    setEnvVars(prev => ({
      ...prev,
      [key]: val
    }));
    if (triggerNotification) {
      triggerNotification("Environment Variable Updated (Local Only)", `${key} updated in this browser session only -- not written to any real process.env or secret store. Use the real Environment Config admin page to change actual secrets.`, "info");
    }
  };

  const handleExportOpsReport = () => {
    try {
      const header = 'Deployment ID,Version,Date,Status,Deployed By\n';
      const rows = deploymentHistory.map(d => `${d.id},${d.version},${d.date},${d.status},${d.deployedBy}`).join('\n');
      const csv = `# Sample deployment history -- demo data, not a real export of production deploys\n${header}${rows}\n`;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ops-console-sample-report.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      if (triggerNotification) {
        triggerNotification("Sample Report Downloaded", "This CSV contains the demo deployment history shown in this console, not a real production ledger export.", "info");
      }
    } catch (err) {
      if (triggerNotification) {
        triggerNotification("Export Failed", "Could not download the report in this browser.", "alert");
      }
    }
  };

  const configImportInputRef = useRef<HTMLInputElement>(null);

  const handleExportConfig = () => {
    try {
      const blob = new Blob([JSON.stringify(envVars, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'env-backup.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      if (triggerNotification) {
        triggerNotification("Sandbox Config Downloaded", "env-backup.json downloaded -- this is this sandbox session's local values only, not your real secrets.", "info");
      }
    } catch (err) {
      if (triggerNotification) {
        triggerNotification("Export Failed", "Could not download the config file in this browser.", "alert");
      }
    }
  };

  const handleImportConfigFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && typeof parsed === 'object') {
          setEnvVars(prev => ({ ...prev, ...parsed }));
          if (triggerNotification) {
            triggerNotification("Sandbox Config Imported", "Values loaded into this session only -- not written to any real secret store.", "info");
          }
        }
      } catch {
        if (triggerNotification) {
          triggerNotification("Import Failed", "That file isn't valid JSON.", "alert");
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (loadingSession) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center space-y-4 text-slate-300 font-mono">
        <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
        <span className="text-[10px] text-slate-500 uppercase tracking-widest animate-pulse">
          Decrypting session authorization matrices...
        </span>
      </div>
    );
  }

  // Direct clearance auto-granted (No password barrier)
  const activeUser = currentUser || { username: 'admin', name: 'Admin', role: CommandRole.ADMIN };

  return (
    <div className="space-y-6 w-full font-sans text-slate-200 max-w-7xl mx-auto px-4 py-2" id="cmd-centre-outer-container">
      {/* Back and Close buttons */}
      <div className="flex justify-between items-center w-full mb-4 border-b border-slate-900 pb-4">
        <BackButton showClose showHome id="cmd-back-btn" />
      </div>

      {/* ADMINISTRATIVE SESSION STATUS */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xxs">
          <Shield className="w-4 h-4 text-emerald-400" />
          <span className="text-slate-400 uppercase tracking-widest font-extrabold">ADMINISTRATIVE CONSOLE SESSION:</span>
          <span className="text-emerald-400 font-extrabold bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
            {currentUser?.name} ({currentUser?.role === 'director' ? '👑 DIRECTOR' : '👁️ MONITOR ADMIN'})
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] text-slate-500">Active clearance token verified.</span>
          <button
            onClick={handleLogout}
            className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-xl px-4 py-1.5 text-xxs font-mono font-extrabold transition-all cursor-pointer"
          >
            🔒 TERMINATE SESSION (LOGOUT)
          </button>
        </div>
      </div>

      {/* CORE HEADER PANEL */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 relative overflow-hidden" id="cmd-centre-header">
        <div className="absolute inset-y-0 bottom-0 h-1 bg-gradient-to-r from-teal-500 via-indigo-500 to-purple-500"></div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <StatusBadge tone="info" size="xs" label="TOWNSHIP MONITOR OS" className="tracking-wider" />
              <StatusBadge tone="info" size="xs" label={`ACCESS ROLE: ${currentUser?.role.toUpperCase()}`} className="text-center" />
            </div>
            <h1 className="text-xl md:text-2xl font-black text-slate-100 uppercase tracking-tight font-mono flex items-center gap-2">
              <Terminal className="w-5 h-5 text-indigo-400" />
              SMME411 Integrated Command Centre
            </h1>
            <p className="text-xxs md:text-xs text-slate-400 max-w-2xl">
              Inspect live serverless micro-agent health, deploy code, check database logs, customize variables, and run cloud backups dynamically on the sandbox deployment environment.
            </p>
          </div>

          {/* Tab nav selectors */}
          <div className="flex flex-wrap gap-1 bg-slate-900 border border-slate-800 p-1 rounded-xl shrink-0 font-mono text-[10px]">
            <button 
              onClick={() => setActiveTab('overview')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'overview' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              Overview
            </button>
            <button 
              onClick={() => setActiveTab('agents')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'agents' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              Agents
            </button>
            <button 
              onClick={() => setActiveTab('deploy')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'deploy' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              Deploy Pipeline
            </button>
            <button 
              onClick={() => setActiveTab('monitor')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'monitor' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              Monitor
            </button>
            <button 
              onClick={() => setActiveTab('revenue')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'revenue' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              💵 Revenues & Billing
            </button>
            <button 
              onClick={() => setActiveTab('reconciliation')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'reconciliation' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30' : 'text-slate-400 hover:text-slate-100'}`}
            >
              ⚖️ EOD Reconcile & Escrow
            </button>
            <button 
              onClick={() => setActiveTab('field_telemetry')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'field_telemetry' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              📍 Field Telemetry & PTT
            </button>
            <button 
              onClick={() => setActiveTab('dlq_mesh')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'dlq_mesh' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              ⚡ DLQ & Circuit Mesh
            </button>
            <button 
              onClick={() => setActiveTab('logs')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'logs' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              Logs View
            </button>
            <button 
              onClick={() => setActiveTab('terminal_os')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'terminal_os' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              Kernel CLI
            </button>
            <button 
              onClick={() => setActiveTab('scheduler')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'scheduler' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              Daemon Tasks
            </button>
            <button 
              onClick={() => setActiveTab('trust_stack')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'trust_stack' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              🛡️ Trust System
            </button>
            <button
              onClick={() => setActiveTab('nfc_audit')}
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'nfc_audit' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              📶 NFC Audit
            </button>
            <button
              onClick={() => setActiveTab('municipal_permits')}
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'municipal_permits' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              🏛️ Municipal Permits
            </button>
            <button
              onClick={() => setActiveTab('sponsor_listings')}
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'sponsor_listings' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              📣 Sponsor Listings
            </button>
            <button 
              onClick={() => setActiveTab('comms')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'comms' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              📧 Comms Hub
            </button>
            <button 
              onClick={() => setActiveTab('obsidian')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'obsidian' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              💎 Obsidian & White-Label
            </button>
            <button
              onClick={() => setActiveTab('settings')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'settings' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'}`}
            >
              Settings
            </button>
          </div>
        </div>
      </div>

      {/* ACCESS RIGHTS WARNING TO AVOID SECRECY OVERHEAD */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 font-mono text-[9px] text-slate-400 bg-slate-950/60 p-4 border border-slate-800 rounded-2xl">
        <div className="flex items-center gap-1.5">
          {access?.canDeploy ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Lock className="w-3.5 h-3.5 text-rose-400" />}
          Can Deploy: {access?.canDeploy ? 'YES (DIRECTOR/ADMIN)' : 'NO'}
        </div>
        <div className="flex items-center gap-1.5">
          {access?.canManageAgents ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Lock className="w-3.5 h-3.5 text-rose-400" />}
          Manage Agents: {access?.canManageAgents ? 'YES' : 'NO'}
        </div>
        <div className="flex items-center gap-1.5">
          {access?.canRunWorkflows ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Lock className="w-3.5 h-3.5 text-rose-400" />}
          Run Workflows: {access?.canRunWorkflows ? 'YES' : 'NO'}
        </div>
        <div className="flex items-center gap-1.5">
          {access?.canViewLogs ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Lock className="w-3.5 h-3.5 text-rose-400" />}
          View logs: {access?.canViewLogs ? 'YES (ALL)' : 'NO'}
        </div>
        <div className="flex items-center gap-1.5">
          {access?.canManageUsers ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Lock className="w-3.5 h-3.5 text-rose-400" />}
          Manage users: {access?.canManageUsers ? 'YES (DIRECTOR)' : 'NO'}
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <OverviewTab
          systemAlerts={systemAlerts}
          onAcknowledgeAlert={acknowledgeSystemAlert}
          founderEvidence={founderEvidence}
          onExportOpsReport={handleExportOpsReport}
          onGoToSettings={() => setActiveTab('settings')}
          verifyingIntegrations={verifyingIntegrations}
          onRunIntegrationsVerification={runIntegrationsVerification}
          paymentVerifyResults={paymentVerifyResults}
          whatsappVerifyResults={whatsappVerifyResults}
          emailVerifyResults={emailVerifyResults}
          systemHealth={systemHealth}
          onQuickAction={handleQuickAction}
          triggerNotification={triggerNotification}
        />
      )}

      {/* AGENTS TAB -- platform-wide agent workforce ops (see state/handlers
          above for why this uses the admin-wide endpoints rather than the
          business-owner-scoped AgentOrchestratorPanel). */}
      {activeTab === 'agents' && (
        <AgentsTab
          runningDailyOps={runningDailyOps}
          runningWeeklyOps={runningWeeklyOps}
          onRunDailyOps={runAgentDailyOps}
          onRunWeeklyOps={runAgentWeeklyOps}
          agentOpsLog={agentOpsLog}
          agentOpsLogLoading={agentOpsLogLoading}
          onRefreshLog={loadAgentOpsLog}
        />
      )}

      {/* DEPLOY TAB */}
      {activeTab === 'deploy' && (
        <DeployTab
          deploymentEnvironment={deploymentEnvironment}
          setDeploymentEnvironment={setDeploymentEnvironment}
          activePipelineStep={activePipelineStep}
          pipelineRunning={pipelineRunning}
          pipelineLogs={pipelineLogs}
          onRunDeployment={runOneClickDeployment}
          onSyncMakeScenarios={runMakeScenariosUpdate}
          deploymentHistory={deploymentHistory}
        />
      )}

      {/* MONITOR TAB */}
      {activeTab === 'monitor' && (
        <MonitorTab metrics={metrics} />
      )}

      {/* LOG VIEWER TAB (Part 5.1 specs) */}
      {activeTab === 'logs' && (
        <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl space-y-4 animate-fade-in font-mono" id="cmd-logs-tab">
          <AuditLog triggerNotification={triggerNotification} />
        </div>
      )}

      {/* KERNEL CLI / TERMINAL TAB */}
      {activeTab === 'terminal_os' && (
        <TerminalTab
          terminalHistory={terminalHistory}
          terminalInput={terminalInput}
          setTerminalInput={setTerminalInput}
          onTerminalSubmit={handleTerminalSubmit}
          isAuditing={isAuditing}
          auditStepText={auditStepText}
          auditProgress={auditProgress}
          onRunOSAudit={handleRunOSAudit}
          tuningMetrics={tuningMetrics}
        />
      )}

      {/* DAEMON BACKGROUND SCHEDULER TAB */}
      {activeTab === 'scheduler' && (
        <SchedulerTab
          daemonTasks={daemonTasks}
          onToggleDaemon={handleToggleDaemon}
          onUpdateDaemonCron={handleUpdateDaemonCron}
          onRunDaemon={handleRunDaemon}
        />
      )}

      {/* REVENUE & BILLING TAB */}
      {activeTab === 'revenue' && (
        <div className="space-y-6 animate-fade-in" id="cmd-revenue-tab">
          <RevenueDashboard 
            ownerSession={{ owner: 'Coach Thokozani', email: 'director@smme411.biz', businessName: 'SMME411 Trust Network' }}
            triggerNotification={triggerNotification}
          />
        </div>
      )}

      {/* AUTONOMOUS RECONCILIATION & FUNDER ESCROW TAB */}
      {activeTab === 'reconciliation' && (
        <div className="space-y-6 animate-fade-in" id="cmd-reconciliation-tab">
          <ReconciliationDashboard triggerNotification={triggerNotification} />
        </div>
      )}

      {/* FIELD AGENT TELEMETRY & PTT TAB */}
      {activeTab === 'field_telemetry' && (
        <div className="space-y-6 animate-fade-in" id="cmd-field-telemetry-tab">
          <FieldAgentTelemetryPanel triggerNotification={triggerNotification} />
        </div>
      )}

      {/* CIRCUIT BREAKER & DEAD-LETTER QUEUE TAB */}
      {activeTab === 'dlq_mesh' && (
        <div className="space-y-6 animate-fade-in" id="cmd-dlq-mesh-tab">
          <DeadLetterQueuePanel triggerNotification={triggerNotification} />
        </div>
      )}

      {/* TRUST STACK TAB */}
      {activeTab === 'trust_stack' && (
        <div className="space-y-6 animate-fade-in" id="cmd-trust-stack-tab">
          <TrustStackDashboard />
        </div>
      )}

      {/* NFC AUDIT TAB */}
      {activeTab === 'nfc_audit' && (
        <div className="space-y-6 animate-fade-in" id="cmd-nfc-audit-tab">
          <NfcAuditTable />
        </div>
      )}

      {/* MUNICIPAL PERMITS TAB */}
      {activeTab === 'municipal_permits' && (
        <div className="space-y-6 animate-fade-in" id="cmd-municipal-permits-tab">
          <MunicipalPermitReviewPanel />
        </div>
      )}

      {/* SPONSOR LISTINGS TAB */}
      {activeTab === 'sponsor_listings' && (
        <div className="space-y-6 animate-fade-in" id="cmd-sponsor-listings-tab">
          <SponsorListingReviewPanel />
        </div>
      )}

      {/* COMMS HUB TAB */}
      {activeTab === 'comms' && (
        <div className="space-y-6 animate-fade-in" id="cmd-comms-hub-tab">
          <EmailUsageWidget />
          <EmailDashboard />
        </div>
      )}

      {/* OBSIDIAN & WHITE LABEL TAB */}
      {activeTab === 'obsidian' && (
        <div className="space-y-6 animate-fade-in" id="cmd-obsidian-tab">
          <ObsidianAdminHub />
        </div>
      )}

      {/* SETTINGS TAB (Part 6.1 specs) */}
      {activeTab === 'settings' && (
        <SettingsTab
          envVars={envVars}
          setEnvVars={setEnvVars}
          onUpdateEnvVar={handleUpdateEnvVar}
          onExportConfig={handleExportConfig}
          onImportConfigFile={handleImportConfigFile}
          configImportInputRef={configImportInputRef}
        />
      )}

    </div>
  );
}
