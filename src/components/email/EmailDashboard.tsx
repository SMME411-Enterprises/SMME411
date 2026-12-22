import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Send, 
  Server, 
  ShieldCheck, 
  Layers, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  RefreshCw, 
  FileCode, 
  ExternalLink, 
  Copy, 
  Clock, 
  HelpCircle, 
  AlertTriangle,
  ChevronRight,
  Eye
} from 'lucide-react';
import { api, parseApiErrorMessage } from '../../lib/api/APIClient';

interface EmailLog {
  id: string;
  timestamp: string;
  to: string;
  from: string;
  subject: string;
  status: 'delivered' | 'simulated' | 'failed';
  service: string;
  isMarketing: boolean;
  error?: string;
  messageId?: string;
}

interface EmailStats {
  dailyCount: number;
  hourlyCount: number;
  maxPerDay: number;
  maxPerHour: number;
  lastReset: string;
  lastHourlyReset: string;
  activeProvider: string;
  isSMTPConfigured: boolean;
  isSendGridConfigured: boolean;
  logs: EmailLog[];
  queueLength: number;
}

export function EmailDashboard() {
  const [stats, setStats] = useState<EmailStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // SMTP Test State
  const [testTo, setTestTo] = useState('recipient@example.co.za');
  const [testSubject, setTestSubject] = useState('Your SMME411 Verification Code');
  const [testTemplate, setTestTemplate] = useState('otpVerification');
  const [testIsMarketing, setTestIsMarketing] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; simulated?: boolean; message: string; details?: any } | null>(null);

  // Queue Test State
  const [enqueuing, setEnqueuing] = useState(false);

  // Template Previewer State
  const [selectedPreviewTemplate, setSelectedPreviewTemplate] = useState('otpVerification');
  
  // DNS Records Copy Help state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchStats = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      // Admin-only endpoint -- goes through api.request() directly (not
      // api.get()) so this 15s poll always hits the server for fresh
      // counts/logs instead of serving a stale Eco-Mode cached response,
      // and so the Supabase session bearer token is attached (this route
      // requires requireAdminRole).
      const data = await api.request<{ success: boolean; stats: EmailStats }>('/email/stats', { method: 'GET' });
      if (data.success) {
        setStats(data.stats);
      }
    } catch (e) {
      console.error('Error fetching email stats:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(() => fetchStats(true), 15000); // Polling every 15s
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchStats(true);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingTest(true);
    setTestResult(null);

    try {
      const data = await api.post<{ success: boolean; simulated?: boolean; message: string; result?: any }>('/email/send-test', {
        to: testTo,
        subject: testSubject,
        templateName: testTemplate,
        isMarketing: testIsMarketing
      });

      setTestResult({
        success: true,
        simulated: !!data.simulated,
        message: data.message,
        details: data.result
      });
      // Auto-refresh stats to show new log entries
      fetchStats(true);
    } catch (error: any) {
      setTestResult({
        success: false,
        message: parseApiErrorMessage(error, 'Verification error occurring during email dispatch'),
        details: error?.message
      });
    } finally {
      setSendingTest(false);
    }
  };

  const handleEnqueueTest = async () => {
    setEnqueuing(true);
    try {
      const data = await api.post<{ success: boolean }>('/email/enqueue', {
        to: testTo,
        subject: `[Queue Batch] ${testSubject}`,
        templateName: testTemplate,
        isMarketing: testIsMarketing
      });
      if (data.success) {
        fetchStats(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setEnqueuing(false);
    }
  };

  const handleClearLogs = async () => {
    if (!confirm('Are you sure you want to clear the email log history?')) return;
    try {
      await api.post('/email/clear-logs', {});
      fetchStats(true);
    } catch (e) {
      console.error(e);
    }
  };

  // 6 of these 7 are now wired to a real trigger -- see docs/email_plan.md
  // Phase 5.1 for exactly which backend route/cron job calls each one.
  // Only `otpVerification` remains deliberately unwired (no real gap for
  // it to fill: phone OTP already goes via SMS/WhatsApp, account email
  // verification already goes via Supabase Auth's own magic link) -- the
  // "P0/P1 Immediate/Urgent" labels this used to carry on all 7 read as
  // if they were already live, automated sends, which was never true for
  // any of them at the time.
  const templatesList = [
    { id: 'otpVerification', name: 'OTP Verification', priority: 'Not yet automated', route: 'Titan SMTP' },
    { id: 'welcomeBusiness', name: 'Welcome Registration', priority: 'Live -- fires on registration (field-agent or self-service)', route: 'Titan SMTP' },
    { id: 'trustScoreUpdate', name: 'Trust Score Update', priority: 'Live -- fires on a real trust-level upgrade', route: 'Titan SMTP' },
    { id: 'certificateIssued', name: 'Certificate Issued', priority: 'Live -- fires on real certificate issuance', route: 'Titan SMTP' },
    { id: 'fundingReceived', name: 'Funding Received', priority: 'Live -- fires on funding application submission', route: 'Titan SMTP' },
    { id: 'complianceAlert', name: 'Compliance Alert', priority: 'Live -- daily cron, certificate expiry', route: 'Titan SMTP' },
    { id: 'monthlyPerformance', name: 'Monthly Performance', priority: 'Live -- monthly cron', route: 'Hybrid External (SendGrid/SES)' }
  ];

  const handleTemplateSelect = (id: string, name: string) => {
    setTestTemplate(id);
    setTestSubject(name.split('(')[0].trim());
    setTestIsMarketing(id === 'monthlyPerformance');
  };

  return (
    <div className="space-y-8 animate-fade-in text-slate-100" id="email-dashboard-container">
      
      {/* Title block with stats status indicator */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1 rounded-full uppercase tracking-widest font-black">
            System Administration
          </span>
          <h1 className="text-2xl md:text-3xl font-black font-sans tracking-tight text-slate-100 uppercase mt-1">
            📧 Hybrid Email & SMTP Command
          </h1>
          <p className="text-slate-400 text-xs md:text-sm mt-1 max-w-2xl">
            Operational dashboard balancing reliable low-volume Titan SMTP transactional emails with high-volume external relays for township SMME intelligence reports.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-slate-300 font-mono text-xs uppercase px-4 py-2.5 rounded-xl border border-slate-800 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Engine
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-slate-900/40 border border-slate-800 rounded-2xl">
          <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
          <p className="mt-4 font-mono text-xs text-slate-400 uppercase tracking-widest">Querying SMTP Transporters...</p>
        </div>
      ) : (
        <>
          {/* TOP CARDS: Titan Counters + Active Provider Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Titan Hourly Status Card */}
            <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl relative overflow-hidden group shadow-xl">
              <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-600/5 rounded-full filter blur-xl transform translate-x-4 -translate-y-4"></div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-black">Titan Hourly Relay</span>
                <Clock className="w-4 h-4 text-slate-500" />
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-black font-sans text-slate-100">{stats?.hourlyCount}</span>
                <span className="text-slate-500 text-xs font-mono">/ {stats?.maxPerHour} HR Limit</span>
              </div>
              {/* Progress bar */}
              <div className="mt-4 h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-indigo-500 transition-all duration-500 rounded-full" 
                  style={{ width: `${Math.min(100, ((stats?.hourlyCount || 0) / (stats?.maxPerHour || 50)) * 100)}%` }}
                ></div>
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>Reset every hour</span>
                <span>Max {stats?.maxPerHour ?? 50} SMTP / hr (EMAIL_MAX_PER_HOUR)</span>
              </div>
            </div>

            {/* Titan Daily Limit Card */}
            <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl relative overflow-hidden group shadow-xl">
              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-600/5 rounded-full filter blur-xl transform translate-x-4 -translate-y-4"></div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest font-black">Titan Daily Limit</span>
                <Activity className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-black font-sans text-slate-100">{stats?.dailyCount}</span>
                <span className="text-slate-500 text-xs font-mono">/ {stats?.maxPerDay} Safety Cap</span>
              </div>
              {/* Progress bar */}
              <div className="mt-4 h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 transition-all duration-500 rounded-full" 
                  style={{ width: `${Math.min(100, ((stats?.dailyCount || 0) / (stats?.maxPerDay || 300)) * 100)}%` }}
                ></div>
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>Set via EMAIL_MAX_PER_DAY</span>
                <span>Not a verified Titan plan limit</span>
              </div>
              {stats?.activeProvider === 'sendgrid' && (
                <div className="mt-2 text-[10px] font-mono text-amber-500">
                  ACTIVE_EMAIL_PROVIDER is SendGrid -- this counter only tracks Titan SMTP sends and won't move while SendGrid is active.
                </div>
              )}
            </div>

            {/* Provider Routing Status -- ACTIVE_EMAIL_PROVIDER picks ONE
                real provider for both transactional and marketing/bulk
                sends (backend/config/email.js); this used to show a fixed
                "Transactional: Titan / Marketing: SendGrid" split that
                never matched reality, since no SendGrid call existed at
                all and marketing always silently simulated regardless of
                this panel's claim. */}
            <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl relative overflow-hidden group shadow-xl">
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-600/5 rounded-full filter blur-xl transform translate-x-4 -translate-y-4"></div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-blue-400 uppercase tracking-widest font-black">Email Provider Routing</span>
                <Layers className="w-4 h-4 text-blue-400" />
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Active Provider (ACTIVE_EMAIL_PROVIDER):</span>
                  <span className="text-xs font-mono text-slate-100 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded uppercase">
                    {stats?.activeProvider || 'titan'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Titan SMTP:</span>
                  <span className={`text-xs font-mono font-bold ${stats?.isSMTPConfigured ? 'text-emerald-400' : 'text-amber-500'}`}>
                    {stats?.isSMTPConfigured ? '🔑 CONFIGURED' : '🧪 NOT CONFIGURED'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">SendGrid:</span>
                  <span className={`text-xs font-mono font-bold ${stats?.isSendGridConfigured ? 'text-emerald-400' : 'text-amber-500'}`}>
                    {stats?.isSendGridConfigured ? '🔑 CONFIGURED' : '🧪 NOT CONFIGURED'}
                  </span>
                </div>
              </div>
            </div>

          </div>

          {/* DNS AUTHENTICATION WIZARD SECTION */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 shadow-xl" id="dns-verification-box">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-4 mb-6">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-100 tracking-tight">DNS & Sender Authentication Wizard (Titan Mail)</h2>
                <p className="text-xs text-slate-400 mt-0.5">Configure these mandatory DNS records wherever your domain's DNS is managed (your registrar's or hosting provider's DNS panel) to prevent email spoofing and quarantine triggers.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Record 1: SPF */}
              <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">SPF Record</span>
                    <span className="text-[10px] font-mono text-slate-500 uppercase">Type: TXT</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-100 mt-3">Sender Policy Framework</h3>
                  <p className="text-xs text-slate-400 mt-1">Authorizes Titan's servers to send transactional messages on behalf of your domain.</p>
                  
                  <div className="mt-4 bg-slate-900 border border-slate-800 p-3 rounded-xl space-y-2">
                    <div>
                      <span className="text-[9px] font-mono text-slate-500 block uppercase">Name / Host</span>
                      <span className="text-xs font-mono text-slate-100">@</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-mono text-slate-500 block uppercase">Value</span>
                      <span className="text-xs font-mono text-emerald-400 break-all select-all">v=spf1 include:spf.titan.email ~all</span>
                    </div>
                  </div>
                </div>
                
                <button
                  onClick={() => copyToClipboard('v=spf1 include:spf.titan.email ~all', 'spf')}
                  className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-xs font-mono text-slate-300 py-2 rounded-xl border border-slate-800 transition-all cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedKey === 'spf' ? 'Copied!' : 'Copy SPF Value'}
                </button>
              </div>

              {/* Record 2: DKIM */}
              <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">DKIM Record</span>
                    <span className="text-[10px] font-mono text-slate-500 uppercase">Type: TXT</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-100 mt-3">DomainKeys Identified Mail</h3>
                  <p className="text-xs text-slate-400 mt-1">Generated per-domain in the Titan control panel's DKIM/Email Authentication settings. Signs outgoing headers to prevent spam flaggings.</p>
                  
                  <div className="mt-4 bg-slate-900 border border-slate-800 p-3 rounded-xl space-y-2">
                    <div>
                      <span className="text-[9px] font-mono text-slate-500 block uppercase">Name / Selector</span>
                      <span className="text-xs font-mono text-slate-100">default._domainkey</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-mono text-slate-500 block uppercase">Value</span>
                      <span className="text-xs font-mono text-emerald-400 break-all select-all">v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQE...</span>
                    </div>
                  </div>
                </div>
                
                <button
                  onClick={() => copyToClipboard('default._domainkey', 'dkim')}
                  className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-xs font-mono text-slate-300 py-2 rounded-xl border border-slate-800 transition-all cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedKey === 'dkim' ? 'Copied!' : 'Copy Selector'}
                </button>
              </div>

              {/* Record 3: DMARC */}
              <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">DMARC Record</span>
                    <span className="text-[10px] font-mono text-slate-500 uppercase">Type: TXT</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-100 mt-3">Domain-based Reporting</h3>
                  <p className="text-xs text-slate-400 mt-1">Recommended protocol to quarantine spoofed emails and route daily bounce reports.</p>
                  
                  <div className="mt-4 bg-slate-900 border border-slate-800 p-3 rounded-xl space-y-2">
                    <div>
                      <span className="text-[9px] font-mono text-slate-500 block uppercase">Name / Host</span>
                      <span className="text-xs font-mono text-slate-100">_dmarc</span>
                    </div>
                    <div>
                      <span className="text-[9px] font-mono text-slate-500 block uppercase">Value</span>
                      <span className="text-xs font-mono text-emerald-400 break-all select-all">v=DMARC1; p=quarantine; pct=100; rua=mailto:admin@smme411.biz</span>
                    </div>
                  </div>
                </div>
                
                <button
                  onClick={() => copyToClipboard('v=DMARC1; p=quarantine; pct=100; rua=mailto:admin@smme411.biz', 'dmarc')}
                  className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-xs font-mono text-slate-300 py-2 rounded-xl border border-slate-800 transition-all cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedKey === 'dmarc' ? 'Copied!' : 'Copy DMARC Value'}
                </button>
              </div>

            </div>
          </div>

          {/* TWO COLUMN GRID: LEFT: SMTP/HYBRID TESTER + TEMPLATE LIST | RIGHT: TEMPLATE PREVIEW */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* LEFT 5 COLUMNS: SMTP Tester */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Template selection list */}
              <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl space-y-4 shadow-lg">
                <h3 className="text-sm font-black font-mono uppercase tracking-wider text-slate-100 border-b border-slate-900 pb-3 flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-indigo-400" />
                  Template Portfolio
                </h3>
                
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {templatesList.map((tmpl) => (
                    <button
                      key={tmpl.id}
                      onClick={() => handleTemplateSelect(tmpl.id, tmpl.name)}
                      className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                        testTemplate === tmpl.id 
                          ? 'bg-indigo-600/10 border-indigo-500 text-slate-100'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-slate-100'
                      }`}
                    >
                      <div className="space-y-1">
                        <span className="text-xs font-semibold block">{tmpl.name}</span>
                        <span className="text-[10px] font-mono text-slate-400 block">{tmpl.route}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded font-black block w-fit ml-auto bg-slate-800 text-slate-400 border border-slate-700">
                          {tmpl.priority}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* SMTP Tester Form */}
              <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl space-y-4 shadow-lg">
                <h3 className="text-sm font-black font-mono uppercase tracking-wider text-slate-100 border-b border-slate-900 pb-3 flex items-center gap-2">
                  <Send className="w-4 h-4 text-emerald-400" />
                  Live SMTP & Hybrid Tester
                </h3>

                <form onSubmit={handleSendTest} className="space-y-4">
                  <div>
                    <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Recipient Address</label>
                    <input
                      type="email"
                      required
                      value={testTo}
                      onChange={(e) => setTestTo(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Email Subject Line</label>
                    <input
                      type="text"
                      required
                      value={testSubject}
                      onChange={(e) => setTestSubject(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 p-3 rounded-xl">
                    <input
                      type="checkbox"
                      id="isMarketingCheckbox"
                      checked={testIsMarketing}
                      onChange={(e) => setTestIsMarketing(e.target.checked)}
                      className="rounded border-slate-800 text-indigo-600 focus:ring-indigo-500 h-4 w-4 bg-slate-950"
                    />
                    <label htmlFor="isMarketingCheckbox" className="text-xs text-slate-300 font-sans cursor-pointer">
                      <strong>Hybrid Marketing Relay</strong>
                      <span className="block text-[10px] text-slate-500">Route via SendGrid instead of Titan SMTP limits</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={sendingTest}
                      className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 text-white font-mono text-xs uppercase px-4 py-3 rounded-xl font-black transition-all cursor-pointer"
                    >
                      {sendingTest ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      Send Now
                    </button>

                    <button
                      type="button"
                      onClick={handleEnqueueTest}
                      disabled={enqueuing}
                      className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-900/50 text-slate-300 font-mono text-xs uppercase px-4 py-3 rounded-xl border border-slate-800 transition-all cursor-pointer"
                    >
                      {enqueuing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Clock className="w-3.5 h-3.5" />}
                      Queue Email
                    </button>
                  </div>
                </form>

                {/* Test Send Feedback Result */}
                {testResult && (
                  <div className={`p-4 rounded-xl border text-xs ${
                    !testResult.success
                      ? 'bg-red-500/10 border-red-500/20 text-red-300'
                      : testResult.simulated
                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                      : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                  }`}>
                    <div className="flex items-start gap-2">
                      {!testResult.success ? <XCircle className="w-4 h-4 text-red-400 mt-0.5" /> : <CheckCircle2 className={`w-4 h-4 mt-0.5 ${testResult.simulated ? 'text-amber-400' : 'text-emerald-400'}`} />}
                      <div className="flex-1 space-y-1">
                        <p className="font-bold">{testResult.message}</p>
                        {testResult.details && (
                          <pre className="text-[10px] font-mono bg-slate-950/80 p-2 rounded-lg mt-2 overflow-x-auto text-slate-400 max-h-[120px]">
                            {JSON.stringify(testResult.details, null, 2)}
                          </pre>
                        )}
                      </div>
                    </div>
                  </div>
                )}

              </div>

            </div>

            {/* RIGHT 7 COLUMNS: Template Preview Render viewport */}
            <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-lg flex flex-col justify-between min-h-[500px]">
              <div>
                <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-4">
                  <h3 className="text-sm font-black font-mono uppercase tracking-wider text-slate-100 flex items-center gap-2">
                    <Eye className="w-4 h-4 text-indigo-400" />
                    Responsive Render Viewport
                  </h3>
                  <div className="flex items-center gap-1.5 bg-slate-900 px-3 py-1 rounded-full border border-slate-800">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Live Render</span>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-2 rounded-2xl relative">
                  {/* Address header simulation */}
                  <div className="bg-slate-950 border border-slate-800 px-4 py-3 rounded-xl mb-2 text-[11px] font-mono text-slate-400 space-y-1">
                    <div><span className="text-slate-600 font-bold uppercase">From:</span> SMME411 &lt;noreply@smme411.biz&gt;</div>
                    <div><span className="text-slate-600 font-bold uppercase">To:</span> {testTo}</div>
                    <div><span className="text-slate-600 font-bold uppercase">Subject:</span> {testSubject}</div>
                  </div>

                  {/* HTML Iframe preview wrapper */}
                  <div className="w-full h-[360px] bg-slate-950 rounded-xl overflow-hidden relative border border-slate-800">
                    <iframe
                      src={`/api/email/preview-template/${testTemplate}`}
                      className="w-full h-full border-0 bg-transparent"
                      title="Email Layout Preview"
                      referrerPolicy="no-referrer"
                    ></iframe>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400 bg-slate-900/50 p-3 rounded-xl border border-slate-800/60">
                <span className="font-mono text-indigo-400">Section 3: Standard Email Templates</span>
                <span className="flex items-center gap-1">
                  Mobile optimized layout <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                </span>
              </div>
            </div>

          </div>

          {/* BACKGROUND QUEUE ENGINE & RECENT LOG HISTORY ACTIVITY */}
          <div className="grid grid-cols-1 gap-6">
            
            {/* Real-time Email Logs */}
            <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                <h3 className="text-sm font-black font-mono uppercase tracking-wider text-slate-100 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-400" />
                  Outbound Logs History & Relay Status
                </h3>
                
                <div className="flex items-center gap-3">
                  {stats?.queueLength && stats.queueLength > 0 ? (
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-500/15 border border-amber-500/25 px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Queue Processing: {stats.queueLength} pending
                    </span>
                  ) : null}
                  <button
                    onClick={handleClearLogs}
                    className="text-[10px] font-mono text-slate-400 hover:text-slate-100 uppercase transition-all"
                  >
                    Clear History
                  </button>
                </div>
              </div>

              {/* Table Container */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-900 text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Recipient</th>
                      <th className="py-3 px-4">Subject</th>
                      <th className="py-3 px-4">Delivery Route</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Identifier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/40 text-xs font-sans">
                    {!stats?.logs || stats.logs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center font-mono text-xs text-slate-500 uppercase tracking-wider">
                          No recent outbound transactions
                        </td>
                      </tr>
                    ) : (
                      stats.logs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-900/30 transition-colors">
                          <td className="py-3.5 px-4 font-mono text-[10px] text-slate-400">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-semibold text-slate-300">
                            {log.to}
                          </td>
                          <td className="py-3.5 px-4 text-slate-100 font-medium">
                            {log.subject}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-black border ${
                              log.isMarketing 
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                            }`}>
                              {log.service}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {log.status === 'delivered' ? (
                              <span className="flex items-center gap-1.5 text-emerald-400 font-semibold font-mono text-[10px] uppercase">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                                RELAY_OK
                              </span>
                            ) : log.status === 'simulated' ? (
                              <span className="flex items-center gap-1.5 text-amber-400 font-semibold font-mono text-[10px] uppercase" title="No provider configured -- nothing was actually sent">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                                SIMULATED
                              </span>
                            ) : (
                              <span className="flex items-center gap-1.5 text-red-400 font-semibold font-mono text-[10px] uppercase" title={log.error}>
                                <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span>
                                FAILURE
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-[10px] text-slate-500 select-all">
                            {log.messageId?.substring(0, 15) || 'simulated'}...
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

            </div>

          </div>
        </>
      )}

    </div>
  );
}
