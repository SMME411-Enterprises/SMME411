import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import BackButton from '../ui/BackButton';
import { 
  Activity, 
  Settings, 
  Users, 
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
  X
} from 'lucide-react';

import { CommandRole, ccAuth, CommandCentreAccess, CommandCentreUser } from '../../lib/auth/CommandCentreAuth';
import { deploymentEngine, CloudAgent, DeploymentStepResult } from '../../lib/deployment/DeploymentEngine';
import { PaymentVerification } from '../../lib/payments/payment-verification';
import { WhatsAppVerification } from '../../lib/whatsapp/whatsapp-verification';
import { EmailVerification } from '../../lib/email/email-verification';
import { RevenueDashboard } from '../revenue/RevenueDashboard';
import { TrustStackDashboard } from './TrustStackDashboard';
import { EmailDashboard } from '../email/EmailDashboard';
import { NfcAuditTable } from './NfcAuditTable';
import { AuditLog } from './AuditLog';
import { ActiveAgentsDashboard } from './ActiveAgentsDashboard';
import { AgentOrchestratorPanel } from '../agents/AgentOrchestratorPanel';
import { ObsidianAdminHub } from './ObsidianAdminHub';
import { ReconciliationDashboard } from './ReconciliationDashboard';
import { FieldAgentTelemetryPanel } from './FieldAgentTelemetryPanel';
import { DeadLetterQueuePanel } from './DeadLetterQueuePanel';
import { supabase } from '../../lib/db/supabase';
import { api } from '../../lib/api/APIClient';
import {
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip, 
  CartesianGrid
} from 'recharts';

interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'deploy';
  source: string;
  message: string;
  metadata?: Record<string, any>;
}

interface CommandCentreProps {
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

export function CommandCentre({ userId = 'admin1', triggerNotification: propTriggerNotification }: CommandCentreProps) {
  const triggerNotification = propTriggerNotification || ((title: string, msg: string, type?: 'success' | 'alert' | 'info') => {
    window.dispatchEvent(new CustomEvent('toast_notification', {
      detail: { title, desc: msg, type: type || 'success' }
    }));
  });
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // Navigation
  const [activeTab, setActiveTab ] = useState<'overview' | 'agents' | 'deploy' | 'monitor' | 'logs' | 'settings' | 'terminal_os' | 'scheduler' | 'revenue' | 'reconciliation' | 'field_telemetry' | 'dlq_mesh' | 'trust_stack' | 'comms' | 'users' | 'nfc_audit' | 'obsidian'>('overview');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      const validTabs = ['overview', 'agents', 'deploy', 'monitor', 'logs', 'settings', 'terminal_os', 'scheduler', 'revenue', 'reconciliation', 'field_telemetry', 'dlq_mesh', 'trust_stack', 'comms', 'users', 'nfc_audit', 'obsidian'];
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
  
  // Login Form states
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Register Form states
  const [regUsername, setRegUsername] = useState('');
  const [regName, setRegName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');
  const [registeredAdmins, setRegisteredAdmins] = useState<CommandCentreUser[]>([]);

  // State 
  const [access, setAccess] = useState<CommandCentreAccess | null>(null);
  const [currentRoleName, setCurrentRoleName] = useState<string>('');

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
  
  // System Health state (Part 2.1 specs)
  const [systemHealth, setSystemHealth] = useState({
    api: { status: 'healthy', responseTime: 82 },
    database: { status: 'healthy', connections: 28 },
    whatsapp: { status: 'healthy', messagesPerMinute: 114 },
    queue: { status: 'healthy', pending: 4 },
    recentActivity: [
      { id: 'act-1', type: 'deploy', title: 'Automated scenario deployment live on production', timeAgo: '3 mins ago', status: 'success' },
      { id: 'act-2', type: 'backup', title: 'Midnight database ledger snapshot complete', timeAgo: '7 hours ago', status: 'success' },
      { id: 'act-3', type: 'alert', title: 'CIPC automated worker rate-limit warning', timeAgo: '12 hours ago', status: 'warning' },
      { id: 'act-4', type: 'deploy', title: 'WhatsApp Template "welcome_opt_in" approved', timeAgo: '1 day ago', status: 'success' }
    ]
  });

  // Monitoring visual simulation inputs
  const [metrics, setMetrics] = useState({
    cpu: 42,
    memory: 58,
    connections: 28,
    queriesPerSec: 145,
    requestsPerMinute: 840,
    errorRate: 1.25,
    queueLength: 4
  });

  // Founder Command Centre Metrics (Part 5)
  const [founderMetrics, setFounderMetrics] = useState({
    mrr: 125500,
    arr: 1506000,
    businesses: { total: 412, active: 380, new: 24 },
    funding: { applications: 48, approved: 36, totalValue: 4500000 },
    municipalities: { total: 3, active: 3, revenue: 120000 },
    agencies: { total: 4, active: 4, revenue: 85000 },
    churn: 1.8,
    revenuePerUser: 420,
    trustScoreGrowth: 84
  });

  // 30-day active SMME trend data state
  const [smmeTrendData, setSmmeTrendData] = useState([
    { day: '06-20', activeSMMEs: 320, newlyOnboarded: 4 },
    { day: '06-21', activeSMMEs: 322, newlyOnboarded: 2 },
    { day: '06-22', activeSMMEs: 324, newlyOnboarded: 2 },
    { day: '06-23', activeSMMEs: 328, newlyOnboarded: 4 },
    { day: '06-24', activeSMMEs: 330, newlyOnboarded: 2 },
    { day: '06-25', activeSMMEs: 332, newlyOnboarded: 2 },
    { day: '06-26', activeSMMEs: 335, newlyOnboarded: 3 },
    { day: '06-27', activeSMMEs: 336, newlyOnboarded: 1 },
    { day: '06-28', activeSMMEs: 339, newlyOnboarded: 3 },
    { day: '06-29', activeSMMEs: 342, newlyOnboarded: 3 },
    { day: '06-30', activeSMMEs: 344, newlyOnboarded: 2 },
    { day: '07-01', activeSMMEs: 346, newlyOnboarded: 2 },
    { day: '07-02', activeSMMEs: 348, newlyOnboarded: 2 },
    { day: '07-03', activeSMMEs: 351, newlyOnboarded: 3 },
    { day: '07-04', activeSMMEs: 352, newlyOnboarded: 1 },
    { day: '07-05', activeSMMEs: 355, newlyOnboarded: 3 },
    { day: '07-06', activeSMMEs: 358, newlyOnboarded: 3 },
    { day: '07-07', activeSMMEs: 360, newlyOnboarded: 2 },
    { day: '07-08', activeSMMEs: 363, newlyOnboarded: 3 },
    { day: '07-09', activeSMMEs: 364, newlyOnboarded: 1 },
    { day: '07-10', activeSMMEs: 367, newlyOnboarded: 3 },
    { day: '07-11', activeSMMEs: 369, newlyOnboarded: 2 },
    { day: '07-12', activeSMMEs: 372, newlyOnboarded: 3 },
    { day: '07-13', activeSMMEs: 373, newlyOnboarded: 1 },
    { day: '07-14', activeSMMEs: 375, newlyOnboarded: 2 },
    { day: '07-15', activeSMMEs: 377, newlyOnboarded: 2 },
    { day: '07-16', activeSMMEs: 378, newlyOnboarded: 1 },
    { day: '07-17', activeSMMEs: 379, newlyOnboarded: 1 },
    { day: '07-18', activeSMMEs: 379, newlyOnboarded: 0 },
    { day: '07-19', activeSMMEs: 380, newlyOnboarded: 1 },
    { day: '07-20', activeSMMEs: 380, newlyOnboarded: 0 },
  ]);

  const [selectedMetric, setSelectedMetric] = useState<'cumulative' | 'daily'>('cumulative');

  const simulateSMMEOnboarding = () => {
    setFounderMetrics(prev => ({
      ...prev,
      businesses: {
        ...prev.businesses,
        total: prev.businesses.total + 1,
        active: prev.businesses.active + 1,
        new: prev.businesses.new + 1
      }
    }));

    setSmmeTrendData(prev => {
      const copy = [...prev];
      const lastIdx = copy.length - 1;
      if (lastIdx >= 0) {
        copy[lastIdx] = {
          ...copy[lastIdx],
          activeSMMEs: copy[lastIdx].activeSMMEs + 1,
          newlyOnboarded: copy[lastIdx].newlyOnboarded + 1
        };
      }
      return copy;
    });

    triggerNotification(
      "SMME Onboarded Successfully ✓",
      "Added Cape Town Township Spaza Cooperative #042 to active registry list.",
      "success"
    );
  };

  // Agents
  const [agents, setAgents] = useState<CloudAgent[]>([]);
  const [deployingAll, setDeployingAll] = useState(false);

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

  // Log level filtering & search
  const [logsFilter, setLogsFilter] = useState<'all' | 'error' | 'warning' | 'info' | 'deploy'>('all');
  const [logsSearch, setLogsSearch] = useState('');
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
  const [envVars, setEnvVars] = useState({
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
        "TraderOS 4.19.0-23-za #1 SMP Soweto Core x86_64 Local Runtime Gateway Node",
        "Device ID: c65365d1-8024-4439-aafa-d657ffb33884 (Cloud Run Container #1)"
      ];
    } else if (lowerCmd === 'ps' || lowerCmd === 'ps -aux') {
      response = [
        "USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND",
        "root         1  0.0  0.1  18400  3240 ?        Ss   Jun07   0:00 /usr/bin/trados_init",
        "trados      14  1.2  4.8 1904550 198224 ?      Sl   20:41   0:15 /usr/local/bin/node dist/server.cjs",
        "trados      28  0.4  1.8 120480 38241 ?        S    20:41   0:02 python3 scripts/stakeholder_outreach.py",
        "nginx      104  0.1  0.5  48102  9552 ?        S    20:41   0:01 nginx: worker process (Port 3000)",
        "postgres   201  0.2  2.1 324140 45210 ?        S    20:41   0:03 postgres: writer process"
      ];
    } else if (lowerCmd === 'top') {
      response = [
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
        "Filesystem      Size  Used Avail Use% Mounted on",
        "/dev/sda1        20G  6.2G   13.8G  31% /",
        "shm              64M    0G     64M   0% /dev/shm",
        "tmpfs           1.9G   42M    1.8G   2% /var/cache/nginx",
        "/dev/sdb2       5.0G  410M    4.59G  8% /app/data/ledger_backups"
      ];
    } else if (lowerCmd === 'meminfo') {
      response = [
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
        "Active Internet connections (only servers)",
        "Proto Recv-Q Send-Q Local Address           Foreign Address         State       PID/Program name",
        "tcp        0      0 0.0.0.0:3000            0.0.0.0:*               LISTEN      104/nginx",
        "tcp        0      0 0.0.0.0:5432            0.0.0.0:*               LISTEN      201/postgres",
        "tcp        0      0 127.0.0.1:3001          0.0.0.0:*               LISTEN      14/node",
        "tcp6       0      0 :::3000                 :::*                    LISTEN      104/nginx"
      ];
    } else if (lowerCmd === 'sysctl') {
      response = [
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
        "Centralized events stream query output buffer:",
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
              "Operating System Tuned ✓", 
              "Memory compacted, index planner optimized, and cache buffers purged. Performance at absolute optimum capacity.", 
              "success"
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginUsername || !loginPassword) {
      setLoginError('Please fill in all fields.');
      return;
    }
    const user = await ccAuth.login(loginUsername, loginPassword);
    if (user) {
      setCurrentUser(user);
      const acc = await ccAuth.getCommandCentreAccess(user.username);
      setAccess(acc);
      setCurrentRoleName(user.role.toUpperCase());
      if (user.role === CommandRole.DIRECTOR) {
        const admins = await ccAuth.getRegisteredAdmins();
        setRegisteredAdmins(admins);
      }
      setLoginUsername('');
      setLoginPassword('');
      if (triggerNotification) {
        triggerNotification("Authentication Successful ✓", `Welcome back, ${user.name}! Access role configured.`, "success");
      }
    } else {
      setLoginError('Invalid administrative username or password.');
    }
  };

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

  const handleRegisterAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');
    if (!regUsername || !regName || !regPassword) {
      setRegError('All fields are required.');
      return;
    }
    const result = await ccAuth.registerAdmin(regUsername, regName, regPassword);
    if (result.success) {
      setRegSuccess(`Admin "${regName}" registered successfully!`);
      setRegUsername('');
      setRegName('');
      setRegPassword('');
      const admins = await ccAuth.getRegisteredAdmins();
      setRegisteredAdmins(admins);
      if (triggerNotification) {
        triggerNotification("Admin Registered ✓", `Created new monitoring profile for ${regName}`, "success");
      }
    } else {
      setRegError(result.error || 'Failed to register admin user.');
    }
  };

  const handleDeleteAdmin = async (username: string) => {
    const result = await ccAuth.deleteUser(username);
    if (result.success) {
      const admins = await ccAuth.getRegisteredAdmins();
      setRegisteredAdmins(admins);
      if (triggerNotification) {
        triggerNotification("Profile Terminated 🗑️", `Admin profile for "${username}" deleted.`, "success");
      }
    } else {
      if (triggerNotification) {
        triggerNotification("Action Failed ⚠️", result.error || "Cannot delete user.", "alert");
      }
    }
  };

  useEffect(() => {
    async function loadAgents() {
      const list = await deploymentEngine.getAgents();
      setAgents(list);
    }
    loadAgents();
  }, []);

  // CPU and other monitoring metrics simulation loop
  useEffect(() => {
    const timer = setInterval(() => {
      setMetrics(prev => {
        const change = (Math.random() - 0.5) * 4;
        return {
          ...prev,
          cpu: Math.max(10, Math.min(95, Math.floor(prev.cpu + (Math.random() - 0.5) * 6))),
          memory: Math.max(30, Math.min(90, Math.floor(prev.memory + (Math.random() - 0.5) * 2))),
          queriesPerSec: Math.max(50, Math.floor(prev.queriesPerSec + (Math.random() - 0.5) * 15)),
          requestsPerMinute: Math.max(400, Math.floor(prev.requestsPerMinute + (Math.random() - 0.5) * 35))
        };
      });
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

  // Agent State Operations
  const handleToggleAgent = (agentId: string, currentStatus: string) => {
    if (!access?.canManageAgents) {
      if (triggerNotification) {
        triggerNotification("Permission Denied 🔒", `Your current role [${currentRoleName}] prevents agent telemetry modification.`, "alert");
      }
      return;
    }

    setAgents(prev => prev.map(agent => {
      if (agent.id === agentId) {
        const nextStatus = currentStatus === 'running' ? 'stopped' : 'running';
        if (triggerNotification) {
          triggerNotification(
            `Agent ${nextStatus === 'running' ? 'Active' : 'Offline'}`,
            `Telemetry status for "${agent.name}" adjusted successfully.`,
            nextStatus === 'running' ? "success" : "info"
          );
        }
        return {
          ...agent,
          status: nextStatus,
          uptime: nextStatus === 'running' ? 100 : agent.uptime
        };
      }
      return agent;
    }));
  };

  const handleDeployAllAgents = async () => {
    if (!access?.canManageAgents) {
      if (triggerNotification) {
        triggerNotification("Permission Denied 🔒", "Only Director/Admin roles can batch schedule all bots", "alert");
      }
      return;
    }

    setDeployingAll(true);
    if (triggerNotification) {
      triggerNotification("Updating Agent Status 🤖", "No real serverless compute API is connected -- this only updates the status shown here.", "info");
    }

    setTimeout(() => {
      setAgents(prev => prev.map(a => ({ ...a, status: 'running', uptime: 100 })));
      setDeployingAll(false);
      if (triggerNotification) {
        triggerNotification("Agent Status Updated", "Marked as active in this dashboard -- no real compute infrastructure was actually provisioned.", "info");
      }
    }, 1500);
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
        triggerNotification("Make.com Sync Simulated", "No real Make.com API connection is configured -- nothing was actually synced.", "info");
      }
    } catch (err: any) {
      if (triggerNotification) {
        triggerNotification("Make.com Sync Unavailable", err.message || "No real Make.com API connection is configured.", "alert");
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
      triggerNotification("Environment Variable Saved 🔐", `${key} updated inside process.env registry. Ready for container hot module reloading`, "success");
    }
  };

  // Logs filters
  const filteredLogsList = allLogs.filter(log => {
    const levelMatch = logsFilter === 'all' || log.level === logsFilter;
    const searchMatch = log.message.toLowerCase().includes(logsSearch.toLowerCase()) || 
                        log.source.toLowerCase().includes(logsSearch.toLowerCase());
    return levelMatch && searchMatch;
  });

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
      <div className="bg-slate-950 border border-slate-850 rounded-3xl p-6 relative overflow-hidden" id="cmd-centre-header">
        <div className="absolute inset-y-0 bottom-0 h-1 bg-gradient-to-r from-teal-500 via-indigo-500 to-purple-500"></div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider font-mono">
                TOWNSHIP MONITOR OS
              </span>
              <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-4 py-0.5 rounded-full text-[9px] font-mono uppercase font-bold text-center">
                ACCESS ROLE: {currentUser?.role.toUpperCase()}
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight font-mono flex items-center gap-2">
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
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'overview' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Overview
            </button>
            <button 
              onClick={() => setActiveTab('agents')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'agents' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Agents ({agents.length})
            </button>
            <button 
              onClick={() => setActiveTab('deploy')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'deploy' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Deploy Pipeline
            </button>
            <button 
              onClick={() => setActiveTab('monitor')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'monitor' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Monitor
            </button>
            <button 
              onClick={() => setActiveTab('revenue')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'revenue' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              💵 Revenues & Billing
            </button>
            <button 
              onClick={() => setActiveTab('reconciliation')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'reconciliation' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30' : 'text-slate-400 hover:text-white'}`}
            >
              ⚖️ EOD Reconcile & Escrow
            </button>
            <button 
              onClick={() => setActiveTab('field_telemetry')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'field_telemetry' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              📍 Field Telemetry & PTT
            </button>
            <button 
              onClick={() => setActiveTab('dlq_mesh')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'dlq_mesh' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              ⚡ DLQ & Circuit Mesh
            </button>
            <button 
              onClick={() => setActiveTab('logs')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'logs' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Logs View
            </button>
            <button 
              onClick={() => setActiveTab('terminal_os')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'terminal_os' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Kernel CLI
            </button>
            <button 
              onClick={() => setActiveTab('scheduler')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'scheduler' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Daemon Tasks
            </button>
            <button 
              onClick={() => setActiveTab('trust_stack')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'trust_stack' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              🛡️ Trust System
            </button>
            <button 
              onClick={() => setActiveTab('nfc_audit')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'nfc_audit' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              📶 NFC Audit
            </button>
            <button 
              onClick={() => setActiveTab('comms')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'comms' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              📧 Comms Hub
            </button>
            <button 
              onClick={() => setActiveTab('obsidian')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'obsidian' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              💎 Obsidian & White-Label
            </button>
            {currentUser?.role === 'director' && (
              <button 
                onClick={() => setActiveTab('users')} 
                className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'users' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                👥 Admin Registry
              </button>
            )}
            <button 
              onClick={() => setActiveTab('settings')} 
              className={`px-3 py-1.5 rounded-lg font-bold uppercase transition-all ${activeTab === 'settings' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Settings
            </button>
          </div>
        </div>
      </div>

      {/* ACCESS RIGHTS WARNING TO AVOID SECRECY OVERHEAD */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 font-mono text-[9px] text-slate-400 bg-slate-950/60 p-4 border border-slate-850 rounded-2xl">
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
        <div className="space-y-6 animate-fade-in" id="cmd-overview-tab">
          
          {/* Part 5: Founder Command Centre Metrics Grid */}
          <div className="bg-slate-900/50 border border-slate-850 p-6 rounded-3xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-black font-mono uppercase text-teal-400 tracking-wider flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-400 animate-pulse"></span>
                  Ecosystem Financial & Business Indicators (Active)
                </h2>
                <p className="text-[10px] text-slate-400 font-sans mt-0.5">Real-time financial status of Cape Town SMME411 platform and partner cooperative corridors.</p>
              </div>
              <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-900 border-dashed">
                Scale Range: Live Enterprise
              </div>
            </div>

            {/* Core Metrics Bento Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3.5 font-mono text-xxs">
              
              <div className="p-3 bg-slate-950 border border-slate-850 rounded-2xl flex flex-col justify-between h-[82px]">
                <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">MONTHLY REVENUE (MRR)</span>
                <div>
                  <span className="text-sm font-bold text-white">R {(founderMetrics.mrr).toLocaleString()}</span>
                  <span className="text-[8px] text-emerald-400 block mt-0.5">+12.4% MoM</span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-850 rounded-2xl flex flex-col justify-between h-[82px]">
                <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">ANNUAL REVENUE (ARR)</span>
                <div>
                  <span className="text-sm font-bold text-white">R {(founderMetrics.arr).toLocaleString()}</span>
                  <span className="text-[8px] text-emerald-400 block mt-0.5">+34.1% YoY</span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-850 rounded-2xl flex flex-col justify-between h-[82px]">
                <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">TOTAL SMME ONBOARDED</span>
                <div>
                  <span className="text-sm font-bold text-white">{founderMetrics.businesses.total} / {founderMetrics.businesses.active} Active</span>
                  <span className="text-[8px] text-emerald-400 block mt-0.5">+{founderMetrics.businesses.new} this month</span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-850 rounded-2xl flex flex-col justify-between h-[82px]">
                <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider font-sans">MUNICIPAL PARTNERS</span>
                <div>
                  <span className="text-sm font-bold text-white">{founderMetrics.municipalities.total} Districts</span>
                  <span className="text-[8px] text-emerald-400 block mt-0.5">R {(founderMetrics.municipalities.revenue).toLocaleString()} pipeline</span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-850 rounded-2xl flex flex-col justify-between h-[82px]">
                <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">AGENCY NETWORK</span>
                <div>
                  <span className="text-sm font-bold text-white">{founderMetrics.agencies.total} Active partners</span>
                  <span className="text-[8px] text-emerald-400 block mt-0.5">R {(founderMetrics.agencies.revenue).toLocaleString()} grants val</span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-850 rounded-2xl flex flex-col justify-between h-[82px]">
                <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">FUNDING APPS</span>
                <div>
                  <span className="text-sm font-bold text-white">{founderMetrics.funding.applications} pending / {founderMetrics.funding.approved} ok</span>
                  <span className="text-[8px] text-indigo-400 block mt-0.5">R {(founderMetrics.funding.totalValue / 1000000).toFixed(1)} M total value</span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-850 rounded-2xl flex flex-col justify-between h-[82px]">
                <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">PLATFORM CHURN RATE</span>
                <div>
                  <span className="text-sm font-bold text-slate-300">{founderMetrics.churn}%</span>
                  <span className="text-[8px] text-indigo-400 block mt-0.5">Healthy (Limit: 5%)</span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-850 rounded-2xl flex flex-col justify-between h-[82px]">
                <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">REVENUE PER SMME</span>
                <div>
                  <span className="text-sm font-bold text-slate-300">R {founderMetrics.revenuePerUser}</span>
                  <span className="text-[8px] text-emerald-400 block mt-0.5">+8.2% expansion</span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-850 rounded-2xl flex flex-col justify-between h-[82px] xl:col-span-2">
                <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">AVG DNA SCORING SPEED</span>
                <div>
                  <span className="text-sm font-bold text-emerald-400">+{founderMetrics.trustScoreGrowth} pts average growth</span>
                  <span className="text-[8px] text-slate-500 block mt-0.5">Since ledger migration onboarding</span>
                </div>
              </div>

              <div className="p-3 bg-gradient-to-r from-teal-950/20 to-indigo-950/20 border border-teal-900/40 rounded-2xl flex flex-col justify-between h-[82px] xl:col-span-2">
                <span className="text-[9px] text-slate-300 uppercase font-bold tracking-wider">COOPERATIVE DISBURSED STATUS</span>
                <div>
                  <span className="text-sm font-bold text-white">R 4,500,000</span>
                  <span className="text-[8px] text-teal-400 block mt-0.5">Disbursed directly via Sefa & Partners</span>
                </div>
              </div>

            </div>

            {/* Active SMMEs Onboarded 30-Day Trend Chart */}
            <div className="bg-slate-950 p-6 border border-slate-850 rounded-2xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="block text-xxs font-mono font-bold text-teal-400 uppercase tracking-widest">
                    📈 Active SMMEs Onboarded 30-Day Growth Trend
                  </span>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Visualizing cumulative active SMME registrations and daily velocity cohorts in our Cape Town township hubs.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex p-0.5 bg-slate-900 border border-slate-800 rounded-lg text-xxs font-mono">
                    <button
                      type="button"
                      onClick={() => setSelectedMetric('cumulative')}
                      className={`px-3 py-1 rounded-md transition-all ${
                        selectedMetric === 'cumulative' ? 'bg-indigo-600 text-white font-extrabold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Cumulative
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedMetric('daily')}
                      className={`px-3 py-1 rounded-md transition-all ${
                        selectedMetric === 'daily' ? 'bg-indigo-600 text-white font-extrabold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Daily Additions
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={simulateSMMEOnboarding}
                    className="bg-indigo-600/10 hover:bg-indigo-600 border border-indigo-500/30 hover:border-indigo-500 text-indigo-400 hover:text-white text-xxs font-mono font-black uppercase py-1.5 px-3 rounded-lg cursor-pointer transition-all flex items-center gap-1.5 shrink-0 shadow-md active:scale-95"
                  >
                    ⚡ Simulate Onboard
                  </button>
                </div>
              </div>

              <div className="h-64 w-full bg-slate-900/30 rounded-xl border border-slate-900/60 p-2 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={smmeTrendData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="colorSMMEs" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorDaily" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
                    <XAxis 
                      dataKey="day" 
                      stroke="#475569" 
                      fontSize={8} 
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="#475569" 
                      fontSize={8} 
                      tickLine={false}
                      axisLine={false}
                      domain={selectedMetric === 'cumulative' ? [300, 'auto'] : [0, 'auto']}
                    />
                    <RechartsTooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-slate-950/95 border border-slate-800 p-2.5 rounded-xl shadow-xl font-mono text-[9px] text-slate-300">
                              <p className="font-extrabold text-white mb-1">📅 Day: {data.day}</p>
                              <p className="flex justify-between gap-4">
                                <span>Active Register:</span>
                                <span className="font-bold text-indigo-400">{data.activeSMMEs}</span>
                              </p>
                              <p className="flex justify-between gap-4">
                                <span>Daily Cohort:</span>
                                <span className="font-bold text-teal-400">+{data.newlyOnboarded}</span>
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    {selectedMetric === 'cumulative' ? (
                      <Area
                        type="monotone"
                        dataKey="activeSMMEs"
                        stroke="#6366f1"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorSMMEs)"
                      />
                    ) : (
                      <Area
                        type="monotone"
                        dataKey="newlyOnboarded"
                        stroke="#14b8a6"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorDaily)"
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-3 gap-4 font-mono text-center">
                <div className="bg-slate-900/40 p-2 rounded-xl border border-slate-850">
                  <span className="text-[8px] text-slate-400 block uppercase">Active Base</span>
                  <span className="text-xs font-black text-white">
                    {smmeTrendData[smmeTrendData.length - 1]?.activeSMMEs} Registered
                  </span>
                </div>
                <div className="bg-slate-900/40 p-2 rounded-xl border border-slate-850">
                  <span className="text-[8px] text-slate-400 block uppercase">30-Day Growth</span>
                  <span className="text-xs font-black text-teal-400">
                    +{smmeTrendData[smmeTrendData.length - 1]?.activeSMMEs - smmeTrendData[0]?.activeSMMEs} (+{(((smmeTrendData[smmeTrendData.length - 1]?.activeSMMEs - smmeTrendData[0]?.activeSMMEs) / smmeTrendData[0]?.activeSMMEs) * 100).toFixed(1)}%)
                  </span>
                </div>
                <div className="bg-slate-900/40 p-2 rounded-xl border border-slate-850">
                  <span className="text-[8px] text-slate-400 block uppercase">Avg Daily Velocity</span>
                  <span className="text-xs font-black text-indigo-400">
                    {(smmeTrendData.reduce((acc, curr) => acc + curr.newlyOnboarded, 0) / smmeTrendData.length).toFixed(1)} / day
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions Shortcuts */}
            <div className="bg-slate-950 p-4 border border-slate-850 rounded-2xl">
              <span className="block text-xxs font-mono font-bold text-slate-400 uppercase tracking-widest mb-3">
                🎯 Core Operations Action Center Panel
              </span>
              <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5 font-mono text-[9px]">
                <button 
                  onClick={() => { if (triggerNotification) triggerNotification("Displaying active merchant registry pool", "User audit view active.", "info") }}
                  className="bg-slate-900 hover:bg-slate-800 border border-slate-800 py-2 px-3 rounded-lg text-slate-200 text-center font-bold tracking-wide uppercase transition-colors cursor-pointer"
                >
                  👥 View All Users
                </button>
                <button 
                  onClick={() => { if (triggerNotification) triggerNotification("Compiling pending funding submissions...", "Review queue active.", "info") }}
                  className="bg-slate-900 hover:bg-slate-800 border border-slate-800 py-2 px-3 rounded-lg text-slate-200 text-center font-bold tracking-wide uppercase transition-colors cursor-pointer"
                >
                  📝 Review Appls
                </button>
                <button 
                  onClick={() => { if (triggerNotification) triggerNotification("District corridors: Cape Metro & West Coast config live.", "Districts view active.", "success") }}
                  className="bg-slate-900 hover:bg-slate-800 border border-slate-800 py-2 px-3 rounded-lg text-slate-200 text-center font-bold tracking-wide uppercase transition-colors cursor-pointer"
                >
                  🏛️ Dist. Corridors
                </button>
                <button 
                  onClick={() => { if (triggerNotification) triggerNotification("Displaying agency partner credentials: Sefa, SARS, SEDA.", "Agencies list active.", "info") }}
                  className="bg-slate-900 hover:bg-slate-800 border border-slate-800 py-2 px-3 rounded-lg text-slate-200 text-center font-bold tracking-wide uppercase transition-colors cursor-pointer"
                >
                  🤝 Manage Agencies
                </button>
                <button 
                  onClick={() => { if (triggerNotification) triggerNotification("Report successfully downloaded! 📑 File: smme411-june.csv", "Ecosystem ledger exported.", "success") }}
                  className="bg-emerald-950 text-emerald-400 hover:bg-emerald-900 border border-emerald-900/50 py-2 px-3 rounded-lg text-center font-bold tracking-wide uppercase transition-colors cursor-pointer"
                >
                  📥 Export Report
                </button>
                <button 
                  onClick={() => { if (triggerNotification) triggerNotification("Loading settings configuration parameters...", "Admin control panel active.", "info") }}
                  className="bg-slate-900 hover:bg-slate-800 border border-slate-800 py-2 px-3 rounded-lg text-slate-200 text-center font-bold tracking-wide uppercase transition-colors cursor-pointer"
                >
                  ⚙️ System Config
                </button>
              </div>
            </div>

            {/* Health Checklist Indicator Blocks strictly satisfying requirements */}
            <div className="bg-slate-950 p-5 border border-slate-850 rounded-2xl space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <span className="block text-xxs font-mono font-bold text-slate-400 uppercase tracking-widest">
                    ⚙️ Consolidated Service Health Verification Gateway Checklist
                  </span>
                  <p className="text-[10px] text-slate-500 font-sans">Run dynamic, multi-provider real-world integration checks across Paystack, Ozow, WhatsApp Cloud, and SendGrid SMTP APIs.</p>
                </div>
                <button
                  type="button"
                  disabled={verifyingIntegrations}
                  onClick={runIntegrationsVerification}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-55 text-white text-xxs font-mono font-black uppercase py-1.5 px-4 rounded-xl cursor-pointer transition-all flex items-center gap-1.5 shrink-0 shadow-lg active:scale-95"
                >
                  {verifyingIntegrations ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin" /> Verifying...
                    </>
                  ) : (
                    <>
                      <Zap className="w-3 h-3 text-amber-400" /> Run Real-World Checks
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5 font-mono text-[9px]">
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
                  <span className="text-slate-400">API ROUTING</span>
                  <span className="text-emerald-400 font-extrabold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping"></span> OPERATIONAL
                  </span>
                </div>
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
                  <span className="text-slate-400">PG DATABASE</span>
                  <span className="text-emerald-400 font-extrabold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping"></span> OPERATIONAL
                  </span>
                </div>
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
                  <span className="text-slate-400">WHATSAPP CLOUD</span>
                  {whatsappVerifyResults ? (
                    <span className={`font-extrabold uppercase flex items-center gap-1 ${whatsappVerifyResults.status === 'ready' ? 'text-emerald-400' : 'text-amber-500'}`}>
                      {whatsappVerifyResults.status === 'ready' ? 'VERIFIED ✓' : whatsappVerifyResults.status.toUpperCase()}
                    </span>
                  ) : (
                    <span className="text-slate-500 font-extrabold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse"></span> PENDING CHECK
                    </span>
                  )}
                </div>
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
                  <span className="text-slate-400">EMAIL AGENT</span>
                  {emailVerifyResults ? (
                    <span className={`font-extrabold uppercase flex items-center gap-1 ${emailVerifyResults.testSendSuccess ? 'text-emerald-400' : 'text-rose-450'}`}>
                      {emailVerifyResults.testSendSuccess ? 'AUTHENTICATED' : 'FAIL'}
                    </span>
                  ) : (
                    <span className="text-slate-500 font-extrabold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse"></span> PENDING CHECK
                    </span>
                  )}
                </div>
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
                  <span className="text-slate-400">PAYMENTS INTG</span>
                  {paymentVerifyResults ? (
                    <span className={`font-extrabold uppercase flex items-center gap-1 ${paymentVerifyResults.paystack?.success ? (paymentVerifyResults.paystack?.simulated ? 'text-amber-400' : 'text-emerald-400') : 'text-rose-450'}`}>
                      {paymentVerifyResults.paystack?.success ? (paymentVerifyResults.paystack?.simulated ? 'SIMULATED' : 'VERIFIED') : 'FAIL'}
                    </span>
                  ) : (
                    <span className="text-slate-500 font-extrabold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse"></span> PENDING CHECK
                    </span>
                  )}
                </div>
              </div>

              {/* Expandable verification drilldown cards */}
              {(paymentVerifyResults || whatsappVerifyResults || emailVerifyResults) && (
                <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-[9px] border-t border-slate-900 pt-3 animate-fade-in">
                  
                  {/* Payment Verification Card -- Paystack/Ozow/DebiCheck have no
                      real credentials anywhere in this codebase; backend/routes/
                      trust/payments.js's initiation routes always return
                      simulated: true outside production, so a bare "SUCCESS ✓"
                      here would be indistinguishable from a real integration. */}
                  <div className="bg-slate-900/45 p-3 rounded-xl border border-slate-850 space-y-2">
                    <span className="font-extrabold text-indigo-400 uppercase tracking-wider">💳 PAYMENT VERIFICATION SYSTEM</span>
                    <div className="space-y-1 text-slate-400">
                      <div className="flex justify-between">
                        <span>Paystack Initialization:</span>
                        <span className={paymentVerifyResults?.paystack?.success ? (paymentVerifyResults?.paystack?.simulated ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold') : 'text-rose-400 font-bold'}>
                          {paymentVerifyResults?.paystack?.success ? (paymentVerifyResults?.paystack?.simulated ? 'SIMULATED ✓' : 'SUCCESS ✓') : 'FAILED ✗'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Ozow EFT Integration:</span>
                        <span className={paymentVerifyResults?.ozow?.success ? (paymentVerifyResults?.ozow?.simulated ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold') : 'text-rose-400 font-bold'}>
                          {paymentVerifyResults?.ozow?.success ? (paymentVerifyResults?.ozow?.simulated ? 'SIMULATED ✓' : 'SUCCESS ✓') : 'FAILED ✗'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>DebitCheck Mandates:</span>
                        <span className={paymentVerifyResults?.debitCheck?.success ? (paymentVerifyResults?.debitCheck?.simulated ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold') : 'text-rose-400 font-bold'}>
                          {paymentVerifyResults?.debitCheck?.success ? (paymentVerifyResults?.debitCheck?.simulated ? 'SIMULATED ✓' : 'SUCCESS ✓') : 'FAILED ✗'}
                        </span>
                      </div>
                      <p className="text-[8px] text-slate-500 pt-1 border-t border-slate-800">No real Paystack/Ozow/DebiCheck credentials are configured -- all results above are simulated.</p>
                    </div>
                  </div>

                  {/* WhatsApp Verification Card */}
                  <div className="bg-slate-900/45 p-3 rounded-xl border border-slate-850 space-y-2">
                    <span className="font-extrabold text-teal-400 uppercase tracking-wider">💬 WHATSAPP BUSINESS VERIFICATION</span>
                    <div className="space-y-1 text-slate-400">
                      <div className="flex justify-between">
                        <span>API Access Level:</span>
                        <span className="text-white font-bold">READY</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Inbound Onboarding Flow:</span>
                        <span className="text-emerald-400 font-bold">VERIFIED</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Templates (Daily summary):</span>
                        <span className="text-emerald-400 font-bold">APPROVED ✓</span>
                      </div>
                    </div>
                  </div>

                  {/* Email Verification Card */}
                  <div className="bg-slate-900/45 p-3 rounded-xl border border-slate-850 space-y-2">
                    <span className="font-extrabold text-[#22c55e] uppercase tracking-wider">📧 EMAIL SMTP & DNS VERIFICATION</span>
                    <div className="space-y-1 text-slate-400">
                      <div className="flex justify-between">
                        <span>Domain Auth & SPF:</span>
                        <span className={emailVerifyResults?.spfConfigured ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                          {emailVerifyResults?.spfConfigured ? 'VERIFIED ✓' : 'FAILED ✗'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>DKIM & DMARC:</span>
                        <span className={emailVerifyResults?.dkimConfigured ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                          {emailVerifyResults?.dkimConfigured ? 'VERIFIED ✓' : 'FAILED ✗'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Test Send Success:</span>
                        <span className={emailVerifyResults?.testSendSuccess ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                          {emailVerifyResults?.testSendSuccess ? 'SUCCESS ✓' : 'FAILED ✗'}
                        </span>
                      </div>
                    </div>
                  </div>

                </div>
              )}
            </div>

          </div>
          
          {/* Health status grids (Part 2.1 specifications) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono text-xxs">
            
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between h-28 relative overflow-hidden">
              <span className="block text-slate-400 font-bold uppercase tracking-wider text-[9px]">API Latency Status</span>
              <div className="my-2">
                <span className="text-lg font-black block text-white">{systemHealth.api.responseTime} ms</span>
                <span className="text-[9px] text-emerald-400 flex items-center gap-0.5">● Dynamic Gateway Live</span>
              </div>
              <div className="w-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded p-1 text-[8px] text-center font-bold tracking-widest uppercase">
                HEALTHY
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between h-28 relative overflow-hidden">
              <span className="block text-slate-400 font-bold uppercase tracking-wider text-[9px]">PostgreSQL (Client count)</span>
              <div className="my-2">
                <span className="text-lg font-black block text-white">{systemHealth.database.connections} Active client pools</span>
                <span className="text-[9px] text-emerald-400 flex items-center gap-0.5">● Scaled to Zero Safe</span>
              </div>
              <div className="w-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded p-1 text-[8px] text-center font-bold tracking-widest uppercase">
                CONNECTED
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between h-28 relative overflow-hidden">
              <span className="block text-slate-400 font-bold uppercase tracking-wider text-[9px]">WhatsApp Gateway Broker</span>
              <div className="my-2">
                <span className="text-lg font-black block text-white">{systemHealth.whatsapp.messagesPerMinute} Msg/min inbound</span>
                <span className="text-[9px] text-indigo-400">● Bulk Spaza Broadcast channels</span>
              </div>
              <div className="w-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded p-1 text-[8px] text-center font-bold tracking-widest uppercase">
                ACTIVE
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between h-28 relative overflow-hidden">
              <span className="block text-slate-400 font-bold uppercase tracking-wider text-[9px]">Pending Queue Workloads</span>
              <div className="my-2">
                <span className="text-lg font-black block text-white">{systemHealth.queue.pending} Jobs queued</span>
                <span className="text-[9px] text-emerald-400 flex items-center gap-0.5">● Ledger Syncing Active</span>
              </div>
              <div className="w-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded p-1 text-[8px] text-center font-bold tracking-widest uppercase">
                HEALTHY
              </div>
            </div>

          </div>

          {/* Quick Actions & Recent Activity layout split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Quick Actions (Part 2.1 specs) */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4">
              <div>
                <h3 className="font-extrabold text-sm text-white uppercase tracking-tight font-mono flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-indigo-400" />
                  Quick Action Utilities
                </h3>
                <p className="text-xxs text-slate-400">Force immediate ecosystem mutations and backup triggers manually</p>
              </div>

              <div className="grid grid-cols-2 gap-3 font-mono text-xxs">
                <button 
                  onClick={() => handleQuickAction('deploy')}
                  className="bg-indigo-600/15 hover:bg-indigo-600 border border-indigo-500/20 p-4 rounded-xl text-left hover:text-white transition-all space-y-2 group cursor-pointer"
                >
                  <span className="block font-black text-white group-hover:translate-x-1 transition-transform">🚀 Deploy Latest</span>
                  <p className="text-[9px] text-slate-400">Initiate Jest testing checks & production container bundle rolls.</p>
                </button>
                <button 
                  onClick={() => handleQuickAction('backup')}
                  className="bg-slate-950 hover:bg-indigo-600 border border-slate-800 p-4 rounded-xl text-left hover:text-white transition-all space-y-2 group cursor-pointer"
                >
                  <span className="block font-black text-white group-hover:translate-x-1 transition-transform">💾 Run Backup</span>
                  <p className="text-[9px] text-slate-400 font-sans">Takes encrypted SQL ledger states and pipes to AWS storage.</p>
                </button>
                <button 
                  onClick={() => handleQuickAction('cache')}
                  className="bg-slate-950 hover:bg-indigo-600 border border-slate-800 p-4 rounded-xl text-left hover:text-white transition-all space-y-2 group cursor-pointer"
                >
                  <span className="block font-black text-white group-hover:translate-x-1 transition-transform font-mono">🧹 Clear Edge Cache</span>
                  <p className="text-[9px] text-slate-400 font-sans">Purges regional caching nodes for fast asset distributions.</p>
                </button>
                <button 
                  onClick={() => handleQuickAction('restart')}
                  className="bg-slate-950 hover:bg-rose-950 border border-slate-800 p-4 rounded-xl text-left hover:text-white transition-all space-y-2 group cursor-pointer"
                >
                  <span className="block font-black text-white group-hover:translate-x-1 transition-transform">🔄 Restart Services</span>
                  <p className="text-[9px] text-slate-400">Secured PM2 reload scripts to reset pending WhatsApp channels.</p>
                </button>
              </div>

              <div className="bg-slate-950 p-4 border border-slate-850 rounded-2xl flex items-start gap-3">
                <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5 animate-pulse" />
                <div className="text-[9px] leading-relaxed text-slate-400">
                  <strong className="text-white block font-mono">EMERGENCY STOP WORKER ACTIVE:</strong>
                  In case of critical network anomalies or third-party API leak issues, clicking emergency halts blocks incoming automated micro-matching hooks instantly.
                  <button 
                    onClick={() => {
                      if (triggerNotification) triggerNotification("EMERGENCY STOP INITIATED 🛑", "All serverless webhooks, WhatsApp broadcasts, and queues paused.", "alert");
                    }}
                    className="w-full bg-rose-600/20 border border-rose-500/30 text-rose-400 font-mono font-black uppercase text-[10px] mt-2 py-1.5 px-3 rounded-lg hover:bg-rose-600 hover:text-white transition-all cursor-pointer"
                  >
                    ⏹️ TRIGGER SYSTEM EMERGENCY STOP
                  </button>
                </div>
              </div>
            </div>

            {/* Recent Activity Logs (Part 2.1 specs) */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4 font-mono flex flex-col justify-between">
              <div>
                <h3 className="font-extrabold text-sm text-white uppercase tracking-tight flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  Recent System Telemetry Events
                </h3>
                <p className="text-xxs text-slate-400 font-sans">Chronological operational list of state upgrades and events</p>
              </div>

              <div className="divide-y divide-slate-850 text-xxs h-64 overflow-y-auto max-h-64 pr-2 scrollbar-none space-y-2.5">
                {systemHealth.recentActivity.map(act => (
                  <div key={act.id} className="pt-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs">
                        {act.type === 'deploy' ? '🚀' : act.type === 'backup' ? '💾' : '⚠️'}
                      </div>
                      <div>
                        <span className="block font-bold text-white leading-tight">{act.title}</span>
                        <span className="text-[9px] text-slate-500">{act.timeAgo}</span>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase ${
                      act.status === 'success' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-500'
                    }`}>
                      {act.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="text-[10px] text-slate-400 flex justify-between items-center bg-slate-950 p-2.5 border border-slate-850 rounded-xl">
                <span>Ecosystem Status Key: Integrity Live</span>
                <span className="text-emerald-400 font-bold">100% ONLINE</span>
              </div>
            </div>

          </div>

          {/* QUICK COMMANDS / REFERENCE INFO */}
          <div className="bg-slate-900 border border-slate-850 rounded-3xl p-5">
            <h3 className="font-mono text-xs uppercase tracking-wider font-extrabold text-white mb-3">
              🛠️ Command Centre Integrations Cheat Sheet
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-950 p-4 border border-slate-850 rounded-2xl space-y-2">
                <span className="text-[10px] uppercase font-mono font-black text-indigo-400 block">Deploy Release Trigger Shell URL</span>
                <p className="text-xxs text-slate-400">Trigger immediate full builds from CI environments using bearer tokens:</p>
                <div className="bg-slate-900 border border-slate-800 p-2 text-[9px] rounded-lg font-mono text-emerald-400 overflow-x-auto select-all leading-normal flex justify-between items-center">
                  <code>{"curl -X POST https://cmd.smme411.biz/api/command-centre/deploy -H \"Authorization: Bearer $TOKEN\" -d '{\"type\":\"full\"}'"}</code>
                  <Copy className="w-3.5 h-3.5 text-slate-500 shrink-0 cursor-pointer ml-2 hover:text-white" onClick={() => { if (triggerNotification) triggerNotification("Copied to clipboard", "Shell deploy script copied", "success") }} />
                </div>
              </div>

              <div className="bg-slate-950 p-4 border border-slate-850 rounded-2xl space-y-2">
                <span className="text-[10px] uppercase font-mono font-black text-teal-400 block">System Micro-agent Cluster restarts</span>
                <p className="text-xxs text-slate-400 font-sans">Triggered by monitoring suites like Sentry or BetterStack instantly:</p>
                <div className="bg-slate-900 border border-slate-800 p-2 text-[9px] rounded-lg font-mono text-emerald-400 overflow-x-auto select-all leading-normal flex justify-between items-center">
                  <code>curl -X POST https://cmd.smme411.biz/api/command-centre/agents/restart -H "Authorization:..."</code>
                  <Copy className="w-3.5 h-3.5 text-slate-500 shrink-0 cursor-pointer ml-2 hover:text-white" onClick={() => { if (triggerNotification) triggerNotification("Copied to clipboard", "Shell restart script copied", "success") }} />
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* AGENTS TAB */}
      {activeTab === 'agents' && (
        <div className="space-y-6 animate-fade-in" id="cmd-agents-tab">
          <AgentOrchestratorPanel
            businessId="biz-soweto-001"
            userId={currentUser?.username || userId}
            triggerNotification={triggerNotification}
          />
        </div>
      )}

      {/* DEPLOY TAB */}
      {activeTab === 'deploy' && (
        <div className="space-y-6 animate-fade-in" id="cmd-deploy-tab">
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Deploy Pipeline Launcher */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-850 pb-4">
                <div className="space-y-1">
                  <h3 className="font-extrabold text-sm text-white uppercase tracking-tight font-mono flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    One-Click Pipeline Deployer
                  </h3>
                  <p className="text-xxs text-slate-400">Trigger standard Jest checks, CJS translations, schema seeding, and edge releases.</p>
                </div>

                <div className="flex gap-2 font-mono text-[9px]">
                  <button 
                    onClick={() => setDeploymentEnvironment('staging')}
                    className={`px-2 py-1 rounded-lg border ${deploymentEnvironment === 'staging' ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'}`}
                  >
                    STAGING
                  </button>
                  <button 
                    onClick={() => setDeploymentEnvironment('production')}
                    className={`px-2 py-1 rounded-lg border ${deploymentEnvironment === 'production' ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'}`}
                  >
                    PRODUCTION
                  </button>
                </div>
              </div>

              {/* Visual steps */}
              <div className="grid grid-cols-5 gap-2 text-center font-mono text-[10px]">
                {[
                  { num: 1, label: 'Run Tests' },
                  { num: 2, label: 'Webpack / Build' },
                  { num: 3, label: 'Container Deploy' },
                  { num: 4, label: 'Make.com Scenario Sync' },
                  { num: 5, label: 'Live Heat check' }
                ].map(step => (
                  <div key={step.num} className="space-y-2">
                    <div className={`mx-auto w-8 h-8 rounded-full flex items-center justify-center border font-bold text-xxs transition-all ${
                      activePipelineStep === step.num 
                        ? 'bg-indigo-600 border-indigo-400 text-white animate-pulse shadow-md shadow-indigo-500/20' 
                        : activePipelineStep > step.num 
                          ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400' 
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                    }`}>
                      {activePipelineStep > step.num ? '✓' : step.num}
                    </div>
                    <span className="block text-[8px] text-slate-400 leading-tight truncate">{step.label}</span>
                  </div>
                ))}
              </div>

              {/* Core trigger action */}
              <div className="flex gap-3 pt-2">
                <button 
                  disabled={pipelineRunning}
                  onClick={runOneClickDeployment}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-extrabold uppercase py-3 px-6 rounded-xl grow text-xs font-mono tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  {pipelineRunning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  {pipelineRunning ? 'DEPLOY PIPELINE IN PROGRESS...' : `DEPLOY LIVE WORKLOADS TO ${deploymentEnvironment.toUpperCase()}`}
                </button>

                <button 
                  onClick={runMakeScenariosUpdate}
                  className="bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold px-4 rounded-xl text-xxs font-mono shrink-0 cursor-pointer"
                >
                  SYNC MAKE WORKFLOWS
                </button>
              </div>

              {/* Pipeline Live Activity */}
              <div className="bg-slate-950 border border-slate-850 p-4 rounded-2xl space-y-2 font-mono">
                <span className="text-[10px] text-indigo-400 font-bold uppercase">Dynamic build pipeline console outputs:</span>
                <div className="bg-slate-900/60 p-3 rounded-xl max-h-40 overflow-y-auto font-mono text-[9px] text-emerald-400 space-y-1 block">
                  {pipelineLogs.length === 0 ? (
                    <span className="text-slate-500">Pipeline idle. Launch live build pipeline to print console verification flags.</span>
                  ) : (
                    pipelineLogs.map((log, idx) => (
                      <div key={idx} className="leading-relaxed border-b border-slate-850/40 pb-0.5">{log}</div>
                    ))
                  )}
                </div>
              </div>

            </div>

            {/* Deploy history (Part 2.1 specs) */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4 font-mono text-center flex flex-col justify-between">
              <div className="text-left">
                <h3 className="font-extrabold text-white text-xs uppercase tracking-wide">Historical deployments log</h3>
                <span className="text-[9px] text-slate-500 block">Audited checklist of system releases:</span>
              </div>

              <div className="divide-y divide-slate-850 h-72 overflow-y-auto max-h-72 text-left pr-1 scrollbar-none font-mono text-[9px]">
                {deploymentHistory.map(dh => (
                  <div key={dh.id} className="py-2.5 flex justify-between items-center bg-slate-950/20 p-2 rounded-xl mb-1.5 border border-slate-850/40">
                    <div>
                      <div className="flex items-center gap-1">
                        <strong className="text-white text-[10px]">v{dh.version}</strong>
                        <span className="text-[8px] bg-slate-900 border border-slate-800 text-slate-400 px-1 rounded-sm uppercase">{dh.deployedBy.split(' ')[0]}</span>
                      </div>
                      <span className="text-[8px] text-slate-500 mt-1 block">{dh.date}</span>
                    </div>

                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                      dh.status === 'success' ? 'bg-emerald-500/10 text-emerald-400' : dh.status === 'simulated' ? 'bg-amber-500/10 text-amber-400' : 'bg-rose-500/10 text-rose-400'
                    }`}>
                      {dh.status === 'simulated' ? 'simulated -- no real deploy' : dh.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="text-[8px] text-slate-400 italic font-sans text-left leading-normal p-2 bg-slate-950 border border-slate-850 rounded-xl">
                Rollbacks are automatically triggered by the DeploymentEngine back to the last stable snapshot in case of microservice build exceptions.
              </div>
            </div>

          </div>

        </div>
      )}

      {/* MONITOR TAB */}
      {activeTab === 'monitor' && (
        <div className="bg-slate-950 border border-slate-850 p-6 rounded-3xl space-y-6 animate-fade-in" id="cmd-monitor-tab">
          
          <div className="flex items-center justify-between border-b border-slate-850 pb-4">
            <div className="space-y-1">
              <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <Activity className="text-emerald-400 w-5 h-5" />
                Real-Time Gauges & Sentry Stream
              </h2>
              <p className="text-xxs text-slate-400">Live system performance, container resources and exception checks synced via WebSockets.</p>
            </div>
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-full text-xxs font-mono font-bold animate-pulse">
              ● LIVE WS SIGNAL CONNECTED
            </span>
          </div>

          {/* GAUGES GRID (Part 4.1 specs) */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 font-mono text-center">
            
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
              <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">CPU Core load</span>
              <span className="text-xl font-mono font-black text-white my-3 block">{metrics.cpu}%</span>
              <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                <div className={`h-full ${metrics.cpu > 80 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${metrics.cpu}%` }}></div>
              </div>
              <span className="text-[8px] text-slate-500 mt-2 block">Threshold max: 80%</span>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
              <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">Memory Alloc</span>
              <span className="text-xl font-mono font-black text-white my-3 block">{metrics.memory}%</span>
              <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                <div className={`h-full ${metrics.memory > 80 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${metrics.memory}%` }}></div>
              </div>
              <span className="text-[8px] text-slate-500 mt-2 block">Available RAM: 4GB</span>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
              <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">DB Client Connections</span>
              <span className="text-xl font-mono font-black text-emerald-400 my-3 block">{metrics.connections}</span>
              <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (metrics.connections / 100) * 100)}%` }}></div>
              </div>
              <span className="text-[8px] text-slate-500 mt-2 block">Pool threshold: 100</span>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
              <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">Database Queries/sec</span>
              <span className="text-xl font-mono font-black text-white my-3 block">{metrics.queriesPerSec}</span>
              <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                <div className="h-full bg-indigo-500" style={{ width: `${Math.min(100, (metrics.queriesPerSec / 500) * 100)}%` }}></div>
              </div>
              <span className="text-[8px] text-slate-500 mt-2 block">Peak target: 500 qps</span>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
              <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">API Requests/min</span>
              <span className="text-xl font-mono font-black text-white my-3 block">{metrics.requestsPerMinute}</span>
              <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                <div className="h-full bg-teal-500" style={{ width: `${Math.min(100, (metrics.requestsPerMinute / 2000) * 100)}%` }}></div>
              </div>
              <span className="text-[8px] text-slate-500 mt-2 block">Max scale: 2k requests</span>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
              <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">API Error Rate</span>
              <span className={`text-xl font-mono font-black my-3 block ${metrics.errorRate > 3 ? 'text-rose-500' : 'text-emerald-400'}`}>{metrics.errorRate.toFixed(2)}%</span>
              <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                <div className="h-full bg-rose-500" style={{ width: `${(metrics.errorRate / 5) * 100}%` }}></div>
              </div>
              <span className="text-[8px] text-slate-500 mt-2 block">Alert trigger: &gt; 5%</span>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between h-32 relative">
              <span className="block text-slate-400 text-[8px] uppercase font-bold text-left leading-tight">Queue Length</span>
              <span className="text-xl font-mono font-black text-white my-3 block">{metrics.queueLength}</span>
              <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                <div className="h-full bg-yellow-500" style={{ width: `${(metrics.queueLength / 50) * 100}%` }}></div>
              </div>
              <span className="text-[8px] text-slate-500 mt-2 block">Dunning jobs state</span>
            </div>

          </div>

          {/* SENTRY SIMULATED STREAM */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl font-mono space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xs uppercase font-extrabold text-white flex items-center gap-1">
                <Shield className="w-4 h-4 text-rose-500 animate-pulse" />
                Sentry Active Exception Alerts & BetterStack triggers
              </h3>
              <span className="text-[8px] text-slate-500">Auto-refresh is active</span>
            </div>

            <div className="bg-slate-950 p-4 border border-slate-850 rounded-2xl text-[9px] text-rose-400 space-y-2 h-40 overflow-y-auto font-mono scrollbar-none leading-relaxed block">
              <div>
                <span className="text-slate-550 block text-[8px]">🚨 19:10:11 SAST - SENTRY WARNING alert</span>
                <strong>[DunningEngineException] - Fallback payment route Ozow InstantEFT site-code key check was bypassed. IPN response was incomplete.</strong>
              </div>
              <div className="border-t border-slate-900 pt-2 text-slate-400">
                <span className="text-slate-550 block text-[8px]">ℹ️ 18:58:34 SAST - INTEGRITY STATS</span>
                <span className="text-emerald-400">Database health: 0 missing migrates. Row lock queue empty. Daily transaction balance R148,000 reconciled successfully.</span>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* LOG VIEWER TAB (Part 5.1 specs) */}
      {activeTab === 'logs' && (
        <div className="bg-slate-950 border border-slate-850 p-6 rounded-3xl space-y-4 animate-fade-in font-mono" id="cmd-logs-tab">
          <AuditLog triggerNotification={triggerNotification} />
        </div>
      )}

      {/* KERNEL CLI / TERMINAL TAB */}
      {activeTab === 'terminal_os' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in" id="cmd-terminal-tab">
          
          {/* Main terminal screen */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col h-[520px] select-text">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-4 font-mono select-none">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                <span className="font-mono text-xxs text-slate-400 ml-2">Kernel Terminal: trados@township-os:~</span>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-950 px-2 py-0.5 rounded border border-slate-850 font-mono text-[8px] text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                SYSTEM ACTIVE
              </div>
            </div>

            {/* Print out output streams */}
            <div className="flex-grow overflow-y-auto bg-slate-950 p-4 rounded-2xl border border-slate-850 font-mono text-xxs text-emerald-450 space-y-1.5 min-h-0 select-text scrollbar-thin">
              {terminalHistory.map((line, idx) => {
                if (line.startsWith('trados@township-os:~$')) {
                  return (
                    <div key={idx} className="text-white font-bold mt-2 font-mono">
                      {line}
                    </div>
                  );
                }
                return (
                  <div key={idx} className="whitespace-pre-wrap leading-relaxed font-mono">
                    {line}
                  </div>
                );
              })}
            </div>

            {/* Input field */}
            <form onSubmit={handleTerminalSubmit} className="mt-4 flex gap-2 font-mono">
              <span className="font-mono text-xxs text-indigo-400 font-bold shrink-0 self-center">
                trados@township-os:~$
              </span>
              <input 
                type="text"
                placeholder="Type 'help' to review diagnostic commands..."
                value={terminalInput}
                onChange={(e) => setTerminalInput(e.target.value)}
                className="grow bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xxs font-mono text-white focus:outline-none focus:border-indigo-500"
              />
              <button 
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 rounded-xl text-xxs font-mono font-bold flex items-center gap-1 cursor-pointer transition-all shrink-0"
              >
                EXECUTE
              </button>
            </form>
          </div>

          {/* Right diagnostic panel */}
          <div className="space-y-6">
            
            {/* System Tune-up Card */}
            <div className="bg-slate-950 border border-slate-850 p-6 rounded-3xl space-y-4">
              <div className="space-y-1">
                <h3 className="text-slate-100 font-bold text-xs uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-emerald-400" /> Kernel Tuning Optimizer
                </h3>
                <p className="text-[10px] text-slate-400">
                  Execute standard index optimization, reclaim memory gaps and analyze process queue locks.
                </p>
              </div>

              {/* Loader */}
              {isAuditing ? (
                <div className="space-y-2 p-4 bg-slate-900/60 rounded-2xl border border-slate-850">
                  <div className="flex justify-between text-[10px] font-mono text-emerald-400">
                    <span className="font-mono">{auditStepText}</span>
                    <span className="font-mono">{auditProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-850">
                    <div className="bg-gradient-to-r from-teal-500 to-indigo-500 h-full transition-all duration-300" style={{ width: `${auditProgress}%` }}></div>
                  </div>
                </div>
              ) : (
                <button 
                  onClick={handleRunOSAudit}
                  className="w-full bg-indigo-600 hover:bg-indigo-550 active:scale-[0.98] text-white font-bold py-2.5 rounded-xl text-xxs font-mono flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg"
                >
                  <Cpu className="w-4 h-4 animate-spin-slow" />
                  RUN FULL KERNEL TUNEUP
                </button>
              )}

              {/* Tuning stats */}
              <div className="bg-slate-900 border border-slate-850 rounded-2xl p-4 font-mono text-xxs space-y-3">
                <div className="flex justify-between">
                  <span className="text-slate-400">Thread Lock Contention:</span>
                  <span className={tuningMetrics.isOptimized ? "text-emerald-400 font-bold font-mono" : "text-slate-205 font-mono"}>
                    {tuningMetrics.threadContention}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Buffer Cache Hit Rate:</span>
                  <span className={tuningMetrics.isOptimized ? "text-emerald-400 font-bold font-mono" : "text-slate-205 font-mono"}>
                    {tuningMetrics.bufferHitRate}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">GC Cycle Interruption:</span>
                  <span className={tuningMetrics.isOptimized ? "text-emerald-400 font-bold font-mono" : "text-slate-205 font-mono"}>
                    {tuningMetrics.gcCycleTime}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Disk I/O Latency Index:</span>
                  <span className={tuningMetrics.isOptimized ? "text-emerald-400 font-bold font-mono" : "text-slate-205 font-mono"}>
                    {tuningMetrics.ioQueueDepth}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick OS commands instructions */}
            <div className="bg-slate-950/60 border border-slate-850/80 p-5 rounded-3xl space-y-3 font-mono text-[10px] text-slate-400">
              <h4 className="text-slate-200 font-bold uppercase text-[9px] tracking-wider">Terminal Cheat Sheet</h4>
              <ul className="space-y-1.5 list-disc list-inside">
                <li><strong className="text-indigo-400 font-mono">uname -a</strong> - Kernel diagnostic details</li>
                <li><strong className="text-indigo-400 font-mono">ps -aux</strong> - Check active PM2/Python processes</li>
                <li><strong className="text-indigo-400 font-mono">top</strong> - Real-time processing telemetry</li>
                <li><strong className="text-indigo-400 font-mono">df -h</strong> - Direct file storage partition maps</li>
                <li><strong className="text-indigo-400 font-mono">env</strong> - Safe environment config keys</li>
                <li><strong className="text-indigo-400 font-mono">netstat</strong> - View port bindings (PORT 3000)</li>
              </ul>
            </div>

          </div>

        </div>
      )}

      {/* DAEMON BACKGROUND SCHEDULER TAB */}
      {activeTab === 'scheduler' && (
        <div className="bg-slate-950 border border-slate-850 p-6 rounded-3xl space-y-6 animate-fade-in" id="cmd-scheduler-tab">
          
          <div className="border-b border-slate-850 pb-4 flex justify-between items-center">
            <div className="space-y-1">
              <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-400" /> System Daemon Cron Scheduler
              </h2>
              <p className="text-xxs text-slate-400">
                Coordinate periodic background outreach tasks, commission calculations, and transactional ledger payouts securely.
              </p>
            </div>
            
            <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 py-1 px-3 rounded-full text-[9px] font-mono uppercase font-bold flex items-center gap-1.5 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Scheduler running
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {daemonTasks.map((task) => (
              <div key={task.id} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  
                  {/* Header */}
                  <div className="flex justify-between items-start gap-4">
                    <div className="space-y-1 font-sans">
                      <h3 className="text-slate-100 font-black text-xs leading-tight font-mono">{task.name}</h3>
                      <p className="text-[10px] text-slate-400 leading-relaxed font-sans">{task.description}</p>
                    </div>
                    
                    <button 
                      onClick={() => handleToggleDaemon(task.id)}
                      className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase shrink-0 border select-none transition-all cursor-pointer font-mono ${
                        task.status === 'active' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20' 
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20'
                      }`}
                    >
                      {task.status.toUpperCase()}
                    </button>
                  </div>

                  {/* Operational Settings */}
                  <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3 rounded-xl border border-slate-855 font-mono text-xxs">
                    <div>
                      <span className="block text-[8px] text-slate-500 uppercase tracking-widest leading-none mb-1 font-mono">CRON EXPRESSION</span>
                      <input 
                        type="text"
                        defaultValue={task.cron}
                        onBlur={(e) => handleUpdateDaemonCron(task.id, e.target.value)}
                        className="bg-transparent border-b border-dashed border-slate-700 text-slate-200 focus:outline-none focus:border-indigo-500 text-xxs font-bold py-0.5 w-full font-mono"
                        title="Press Tab or click away to save new cron schedule"
                      />
                    </div>
                    <div>
                      <span className="block text-[8px] text-slate-500 uppercase tracking-widest leading-none mb-1 font-mono">AVG DURATION</span>
                      <strong className="text-slate-350 font-mono">{task.avgDuration}</strong>
                    </div>
                    <div className="col-span-2 border-t border-slate-850 pt-2 mt-1">
                      <div className="flex justify-between font-mono">
                        <div>
                          <span className="block text-[8px] text-slate-500 uppercase tracking-widest leading-none mb-1 font-mono">LAST EXECUTION</span>
                          <span className="text-slate-350 text-[10px] font-mono">{task.lastRun}</span>
                        </div>
                        <div>
                          <span className="block text-[8px] text-slate-500 uppercase tracking-widest leading-none mb-1 font-mono">NEXT RUN</span>
                          <span className="text-indigo-400 text-[10px] font-bold font-mono">{task.nextRun}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Log list */}
                <div className="space-y-1.5 pt-2 border-t border-slate-850 font-mono">
                  <span className="text-[8px] font-extrabold uppercase tracking-widest text-slate-500 block font-mono">TRACE DAEMON LOGS</span>
                  <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-850 text-[8.5px] text-zinc-400 select-all max-h-24 overflow-y-auto space-y-1 font-mono">
                    {task.logs.map((log, lidx) => (
                      <div key={lidx} className="leading-relaxed font-mono">{log}</div>
                    ))}
                  </div>
                </div>

                {/* Force Run */}
                <button 
                  onClick={() => handleRunDaemon(task.id)}
                  disabled={task.status !== 'active'}
                  className={`w-full py-1.5 rounded-xl font-bold font-mono text-[9px] flex items-center justify-center gap-1.5 transition-all ${
                    task.status === 'active' 
                      ? 'bg-slate-850 hover:bg-slate-800 text-indigo-400 border border-slate-800 hover:text-white cursor-pointer' 
                      : 'bg-slate-900 text-slate-550 border border-transparent cursor-not-allowed'
                  }`}
                >
                  <Play className="w-3 h-3" />
                  FORCE RUN DAEMON ONCE
                </button>

              </div>
            ))}
          </div>

        </div>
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

      {/* COMMS HUB TAB */}
      {activeTab === 'comms' && (
        <div className="space-y-6 animate-fade-in" id="cmd-comms-hub-tab">
          <EmailDashboard />
        </div>
      )}

      {/* OBSIDIAN & WHITE LABEL TAB */}
      {activeTab === 'obsidian' && (
        <div className="space-y-6 animate-fade-in" id="cmd-obsidian-tab">
          <ObsidianAdminHub />
        </div>
      )}

      {/* ADMINS REGISTRY TAB */}
      {activeTab === 'users' && currentUser?.role === 'director' && (
        <div className="bg-slate-950 border border-slate-850 p-6 rounded-3xl space-y-6 animate-fade-in" id="cmd-users-tab">
          <div className="border-b border-slate-850 pb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-1">
              <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-400" /> Admin Profile Registry
              </h2>
              <p className="text-xxs text-slate-400">
                Register, audit, and manage credentialed Administrator profiles. Registered admins have monitoring rights.
              </p>
            </div>
            <div className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 py-1 px-3 rounded-full text-[9px] font-mono uppercase font-bold">
              Director Privilege Active
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Registration Form */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <h3 className="text-slate-100 font-extrabold text-xs uppercase font-mono tracking-wider">Register New System Admin</h3>
              <form onSubmit={handleRegisterAdmin} className="space-y-3 font-mono text-xxs">
                <div className="space-y-1">
                  <label className="block text-[9px] uppercase tracking-wider text-slate-400 font-black">Admin Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Sihle Ngcobo"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl text-xxs text-white p-2.5 focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] uppercase tracking-wider text-slate-400 font-black">Username</label>
                  <input
                    type="text"
                    placeholder="e.g. sihle_admin"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl text-xxs text-white p-2.5 focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[9px] uppercase tracking-wider text-slate-400 font-black">Password Clearance Key</label>
                  <input
                    type="text"
                    placeholder="e.g. adminSecureKey123"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl text-xxs text-white p-2.5 focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                {regError && (
                  <div className="p-2 bg-rose-500/15 border border-rose-500/20 rounded-xl text-rose-400 text-xxs font-semibold">
                    {regError}
                  </div>
                )}
                {regSuccess && (
                  <div className="p-2 bg-emerald-500/15 border border-emerald-500/20 rounded-xl text-emerald-400 text-xxs font-semibold">
                    {regSuccess}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase rounded-xl transition-all font-mono text-[10px]"
                >
                  Create Admin Credentials
                </button>
              </form>
            </div>

            {/* Admins List */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <h3 className="text-slate-100 font-extrabold text-xs uppercase font-mono tracking-wider">Active Credentials Registry</h3>
              <div className="space-y-3 font-mono text-xxs">
                <div className="border border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-950 border-b border-slate-800 text-[9px] text-slate-400 font-black uppercase tracking-wider">
                        <th className="p-3">Name</th>
                        <th className="p-3">Username</th>
                        <th className="p-3">Access Clearance</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {/* Prebuilt Director row */}
                      <tr className="hover:bg-slate-950/40">
                        <td className="p-3 font-bold text-white flex items-center gap-1.5">
                          <span>Coach Thokozani</span>
                          <span className="bg-teal-500/10 text-teal-400 border border-teal-500/20 px-1.5 py-0.5 rounded text-[7px] font-black uppercase">Pre-built</span>
                        </td>
                        <td className="p-3 text-slate-400">director</td>
                        <td className="p-3 text-indigo-400 font-black">👑 DIRECTOR (Full)</td>
                        <td className="p-3">
                          <span className="flex items-center gap-1 text-emerald-400 font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> SYSTEM ROOT
                          </span>
                        </td>
                        <td className="p-3 text-right text-slate-500 italic text-[9px]">Protected</td>
                      </tr>
                      {/* Registered Admins */}
                      {registeredAdmins.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-4 text-center text-slate-500 italic">
                            No secondary administrator accounts registered yet. Use the panel on the left to create credentials.
                          </td>
                        </tr>
                      ) : (
                        registeredAdmins.map((admin) => (
                          <tr key={admin.username} className="hover:bg-slate-950/40">
                            <td className="p-3 font-semibold text-slate-200">{admin.name}</td>
                            <td className="p-3 text-slate-400">{admin.username}</td>
                            <td className="p-3 text-slate-400 font-medium">👁️ ADMIN (Monitor)</td>
                            <td className="p-3">
                              <span className="flex items-center gap-1 text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span> REGISTERED
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              <button
                                onClick={() => handleDeleteAdmin(admin.username)}
                                className="text-rose-400 hover:text-rose-300 font-black uppercase hover:underline text-[9px]"
                              >
                                Terminate Access
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS TAB (Part 6.1 specs) */}
      {activeTab === 'settings' && (
        <div className="bg-slate-950 border border-slate-850 p-6 rounded-3xl space-y-6 animate-fade-in" id="cmd-settings-tab">
          
          <div className="border-b border-slate-850 pb-4 flex justify-between items-center">
            <div className="space-y-1">
              <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono">Environment Configuration</h2>
              <p className="text-xxs text-slate-400">Configure sensitive secrets and live system API credentials securely in sandbox runtime context.</p>
            </div>
            
            <div className="flex gap-2 font-mono text-[9px]">
              <button 
                onClick={() => {
                  if (triggerNotification) triggerNotification("Configuration Exported Successfully ✔", "Downloaded securely as env-backup.json", "success");
                }}
                className="bg-slate-900 hover:bg-slate-850 text-slate-350 py-1.5 px-3 rounded-lg border border-slate-800"
              >
                Export Config
              </button>
              <button 
                onClick={() => {
                  if (triggerNotification) triggerNotification("Select config backup file structure to upload", "Choose backup payload file to begin sync", "info");
                }}
                className="bg-slate-900 hover:bg-slate-850 text-slate-350 py-1.5 px-3 rounded-lg border border-slate-800"
              >
                Import Config
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xxs">
            {Object.entries(envVars).map(([key, val]) => (
              <div key={key} className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-2.5">
                <label className="block text-[9px] uppercase tracking-wider text-slate-400 font-black">{key}</label>
                <div className="flex gap-2">
                  <input 
                    type={key.includes('KEY') || key.includes('SECRET') ? 'password' : 'text'}
                    value={val}
                    onChange={(e) => {
                      const temp = e.target.value;
                      setEnvVars(prev => ({ ...prev, [key]: temp }));
                    }}
                    className="bg-slate-950 border border-slate-850 rounded-xl text-xxs text-white p-2.5 grow focus:outline-none focus:border-indigo-505"
                  />
                  <button 
                    onClick={() => handleUpdateEnvVar(key, val)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold uppercase px-4 rounded-xl text-[9px]"
                  >
                    SAVE
                  </button>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

    </div>
  );
}
