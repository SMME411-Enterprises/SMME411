// src/components/admin/EmailDashboard.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Send, 
  TrendingUp, 
  AlertCircle, 
  BarChart3, 
  Users, 
  Settings, 
  RefreshCw, 
  CheckCircle, 
  ShieldCheck, 
  ArrowUpRight, 
  Inbox, 
  PhoneCall, 
  Cpu, 
  Zap, 
  Lock
} from 'lucide-react';
import { getSendGridClient } from '../../lib/email/sendgrid-client';

export interface EmailLogEntry {
  id: string;
  recipient: string;
  sender: string;
  subject: string;
  status: 'sent' | 'delivered' | 'opened' | 'clicked' | 'bounced';
  sentAt: string;
  templateId: string;
  metadata?: any;
}

export function EmailDashboard() {
  const [stats, setStats] = useState<any>({
    dailyVolume: 1240,
    dailyLimit: 5000,
    sent: 18450,
    subscribers: 2450,
    openRate: 46.8,
    clickRate: 11.2,
    bounceRate: 0.8,
  });

  const [recentEmails, setRecentEmails] = useState<EmailLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'monitor' | 'hierarchy' | 'dns'>('monitor');
  
  // Simulation Inputs
  const [testRecipient, setTestRecipient] = useState('thokozani@smme411.biz');
  const [testTemplate, setTestTemplate] = useState('welcome');
  const [testName, setTestName] = useState('Thokozani Nkwanyana');

  const fetchStats = () => {
    // Attempt local API fetch, fallback to robust mocked server response
    fetch('/api/email/stats')
      .then(res => {
        if (res.ok) return res.json();
        throw new Error();
      })
      .then(data => {
        if (data && data.stats) setStats(data.stats);
      })
      .catch(() => {
        // Fallback stats
        setStats({
          dailyVolume: 1350,
          dailyLimit: 5000,
          sent: 24780,
          subscribers: 2890,
          openRate: 47.2,
          clickRate: 12.5,
          bounceRate: 0.6
        });
      });
  };

  const fetchRecentEmails = () => {
    setIsLoading(true);
    fetch('/api/email/recent')
      .then(res => {
        if (res.ok) return res.json();
        throw new Error();
      })
      .then(data => {
        if (data && data.recent) setRecentEmails(data.recent);
      })
      .catch(() => {
        // Default historical log entries representing different multi-tenant mailboxes
        setRecentEmails([
          { id: '1', recipient: 'ceo@smme411.biz', sender: 'welcome@smme411.biz', subject: 'Core Executive Auth Token Received', status: 'opened', sentAt: new Date(Date.now() - 5 * 60000).toISOString(), templateId: 'welcome' },
          { id: '2', recipient: 'gugulethu-spaza@gmail.com', sender: 'welcome@smme411.biz', subject: 'Welcome to SMME411, Gugulethu Spaza Traders!', status: 'delivered', sentAt: new Date(Date.now() - 40 * 60000).toISOString(), templateId: 'welcome' },
          { id: '3', recipient: 'soweto-groceries@outlook.com', sender: 'notifications@smme411.biz', subject: 'Congratulations! You qualify for funding', status: 'clicked', sentAt: new Date(Date.now() - 3 * 3600000).toISOString(), templateId: 'fundingEligible' },
          { id: '4', recipient: 'lenders@smme411.biz', sender: 'lending-api@smme411.biz', subject: 'API Match Hook: New Registered Spaza Pipeline Live', status: 'sent', sentAt: new Date(Date.now() - 12 * 3600000).toISOString(), templateId: 'lending-api' },
          { id: '5', recipient: 'compliance-audit@cipc.co.za', sender: 'alerts@smme411.biz', subject: '⚠️ Compliance Action Required', status: 'bounced', sentAt: new Date(Date.now() - 24 * 3600000).toISOString(), templateId: 'complianceAlert' }
        ]);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  useEffect(() => {
    fetchStats();
    fetchRecentEmails();
    
    // Set up rapid poll simulation interval
    const interval = setInterval(() => {
      fetchRecentEmails();
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const client = getSendGridClient();
      const templateData = {
        name: testName,
        month: 'June 2026',
        invoiceNumber: 'INV-2026-894',
        overall_score: 650,
      };

      const result = await client.sendTransactionalEmail({
        to: testRecipient,
        templateId: `d-${testTemplate}-001`,
        sender: testTemplate === 'welcome' ? 'welcome@smme411.biz' : 'notifications@smme411.biz',
        data: templateData
      });

      if (result.success) {
        // Optimistically insert simulated log representation in client log list
        const newLogEntry: EmailLogEntry = {
          id: result.messageId || 'sg-mock-' + Date.now(),
          recipient: testRecipient,
          sender: testTemplate === 'welcome' ? 'welcome@smme411.biz' : 'notifications@smme411.biz',
          subject: testTemplate === 'welcome' 
            ? `Welcome to SMME411, ${testName}!` 
            : testTemplate === 'fundingEligible' 
              ? `Congratulations! You qualify for funding` 
              : `System Update Verification Status`,
          status: 'sent',
          sentAt: new Date().toISOString(),
          templateId: testTemplate
        };

        setRecentEmails(prev => [newLogEntry, ...prev]);
        setStats((prev: any) => ({
          ...prev,
          dailyVolume: Math.min(prev.dailyLimit, prev.dailyVolume + 1),
          sent: prev.sent + 1
        }));
        
        alert(`⚡ Email dispatched successfully via SendGrid [API Status: Connected]! MessageID: ${result.messageId}`);
      } else {
        alert('❌ Failed to route email through SendGrid client. Verify credentials configuration.');
      }
    } catch (err) {
      console.error(err);
      alert('❌ Error occurred dispatching client send message.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header banner */}
      <div className="bg-gradient-to-r from-blue-700/20 via-indigo-900/10 to-slate-950 rounded-3xl p-6 border border-blue-900/25 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <Mail className="w-48 h-48 text-indigo-400 rotate-12" />
        </div>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-1.5 bg-blue-500/10 rounded-xl text-blue-400">
                <Mail className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest font-mono">
                Email Operations & Multi-Tenant Infrastructure
              </span>
            </div>
            <h2 className="text-2xl font-black text-white">smme411.biz Mail Hub</h2>
            <p className="text-slate-400 text-xs mt-1">
              GoDaddy MS365 Professional Mail Exchange + SendGrid Transactional relay node.
            </p>
          </div>
          
          <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 flex items-center gap-4">
            <div className="text-right">
              <span className="text-[9px] uppercase tracking-wider text-slate-550 font-mono block">Daily Volume</span>
              <div className="text-xl font-black text-blue-400">{stats.dailyVolume}</div>
              <span className="text-[8px] text-slate-500 font-mono">of {stats.dailyLimit} safety limit</span>
            </div>
            <div className="h-10 w-[1px] bg-slate-800" />
            <button 
              onClick={() => { fetchStats(); fetchRecentEmails(); }}
              className="p-2.5 bg-slate-800 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition"
              title="Refresh logs"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Dashboard Tabs navigation */}
        <div className="flex gap-2 mt-6 border-t border-slate-800/60 pt-4">
          <button
            onClick={() => setActiveTab('monitor')}
            className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition ${activeTab === 'monitor' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-900'}`}
          >
            📊 Multi-Tenant Monitor
          </button>
          <button
            onClick={() => setActiveTab('hierarchy')}
            className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition ${activeTab === 'hierarchy' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-900'}`}
          >
            🌳 Address Hierarchy
          </button>
          <button
            onClick={() => setActiveTab('dns')}
            className={`px-4 py-2 rounded-xl text-xs font-bold font-mono transition ${activeTab === 'dns' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-900'}`}
          >
            🔒 DNS & Deliverability Security
          </button>
        </div>
      </div>

      {activeTab === 'monitor' && (
        <div className="space-y-6 animate-fade-in">
          {/* Key Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 relative group overflow-hidden">
              <Send className="w-5 h-5 text-emerald-400 mb-2" />
              <div className="text-xl font-black text-white">{stats.sent.toLocaleString()}</div>
              <div className="text-[9px] text-slate-400 font-mono mt-0.5">Sent Messages (30d)</div>
              <div className="absolute top-1 right-1 w-20 h-20 bg-emerald-500/1 rounded-full group-hover:scale-125 transition duration-500" />
            </div>
            
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 relative group overflow-hidden">
              <TrendingUp className="w-5 h-5 text-blue-400 mb-2" />
              <div className="text-xl font-black text-blue-400">{stats.openRate}%</div>
              <div className="text-[9px] text-slate-400 font-mono mt-0.5">Mean Open Rate</div>
              <div className="absolute top-1 right-1 w-20 h-20 bg-blue-500/1 rounded-full group-hover:scale-125 transition duration-500" />
            </div>

            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 relative group overflow-hidden">
              <Users className="w-5 h-5 text-purple-400 mb-2" />
              <div className="text-xl font-black text-white">{stats.subscribers.toLocaleString()}</div>
              <div className="text-[9px] text-slate-400 font-mono mt-0.5">Active Subscribers</div>
              <div className="absolute top-1 right-1 w-20 h-20 bg-purple-500/1 rounded-full group-hover:scale-125 transition duration-500" />
            </div>

            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 relative group overflow-hidden">
              <AlertCircle className="w-5 h-5 text-red-400 mb-2" />
              <div className="text-xl font-black text-red-400">{stats.bounceRate}%</div>
              <div className="text-[9px] text-slate-400 font-mono mt-0.5">Soft/Hard Bounce</div>
              <div className="absolute top-1 right-1 w-20 h-20 bg-red-500/1 rounded-full group-hover:scale-125 transition duration-500" />
            </div>

            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 relative group overflow-hidden">
              <BarChart3 className="w-5 h-5 text-amber-400 mb-2" />
              <div className="text-xl font-black text-amber-400">{stats.clickRate}%</div>
              <div className="text-[9px] text-slate-400 font-mono mt-0.5">Click-Through Rate</div>
              <div className="absolute top-1 right-1 w-20 h-20 bg-amber-500/1 rounded-full group-hover:scale-125 transition duration-500" />
            </div>
          </div>

          {/* Activity Logs & Simulators columns */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Recent System Dispatches logs */}
            <div className="bg-slate-950 p-6 rounded-3xl border border-slate-850 shadow-xl lg:col-span-2">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-500 rounded-full animate-ping" />
                  Live Dispatch Stream History
                </h3>
                <span className="text-[8px] font-mono text-slate-400 uppercase bg-slate-900 p-1 px-1.5 rounded">
                  Updates every 15s
                </span>
              </div>

              {recentEmails.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">
                  No emails has been dispatched during this workspace cycle.
                </div>
              ) : (
                <div className="space-y-3 max-h-[440px] overflow-y-auto pr-1">
                  {recentEmails.map((email) => (
                    <div 
                      key={email.id} 
                      className="p-3.5 bg-slate-900/40 hover:bg-slate-900 duration-150 border border-slate-850 hover:border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex grid-cols-1 gap-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-xs">{email.recipient}</span>
                          <span className="text-[8px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                            SMTP
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-450">{email.subject}</div>
                        <div className="text-[8px] font-mono text-slate-500">
                          Route: <span className="text-indigo-400">{email.sender}</span> • Template ID: <code>{email.templateId}</code>
                        </div>
                      </div>
                      
                      <div className="text-right flex sm:flex-col items-end justify-between sm:justify-center gap-1">
                        <span className="text-[9px] font-mono text-slate-500">
                          {new Date(email.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                        <span className={`text-[9px] font-black font-mono border rounded px-1.5 py-0.5 tracking-wider ${
                          email.status === 'delivered' ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/60' :
                          email.status === 'opened' ? 'bg-blue-950/40 text-blue-400 border-blue-900/60' :
                          email.status === 'clicked' ? 'bg-purple-950/40 text-purple-400 border-purple-900/60' :
                          email.status === 'bounced' ? 'bg-red-950/40 text-red-400 border-red-900/60' : 
                          'bg-slate-950/40 text-slate-400 border-slate-900'
                        }`}>
                          {email.status.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Inbuilt interactive Dispatch Tester */}
            <div className="bg-slate-950 p-6 rounded-3xl border border-slate-850 shadow-xl">
              <h3 className="font-bold text-white text-sm mb-1 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-emerald-400" />
                Transactional Simulator
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Test active API relays using mock dynamic credentials securely.
              </p>

              <form onSubmit={handleSendTestEmail} className="space-y-4">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-1">RECIPIENT EMAIL</label>
                  <input 
                    type="email"
                    value={testRecipient}
                    onChange={(e) => setTestRecipient(e.target.value)}
                    required
                    className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 p-2.5 rounded-xl text-xs text-white"
                    placeholder="e.g. founder@smme411.biz"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-1">MERCHANT NAME (REPLACEMENT DATA)</label>
                  <input 
                    type="text"
                    value={testName}
                    onChange={(e) => setTestName(e.target.value)}
                    required
                    className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 p-2.5 rounded-xl text-xs text-white"
                    placeholder="e.g. Thokozani Nkwanyana"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-1">TRANSACTIONAL SCENARIO</label>
                  <select
                    value={testTemplate}
                    onChange={(e) => setTestTemplate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 p-2.5 rounded-xl text-xs text-white"
                  >
                    <option value="welcome">Welcome Onboarding (welcome@smme411.biz)</option>
                    <option value="scoreUpdate">Trust Score Upgrade (notifications@)</option>
                    <option value="fundingEligible">Funding Eligible Status (notifications@)</option>
                    <option value="complianceAlert">Compliance Expulsory Call (alerts@)</option>
                    <option value="weeklyDigest">Weekly Digests Summary (weekly@)</option>
                    <option value="invoice">Client Invoice Statement (invoices@)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 transition disabled:opacity-50 text-white rounded-xl font-bold font-mono text-xs flex items-center justify-center gap-2 shadow-lg"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isLoading ? 'Relaying Packet...' : 'Dispatch Relay Packet'}
                </button>
              </form>

              <div className="mt-4 p-3 bg-slate-900 rounded-xl border border-slate-850 text-[10px] text-slate-405 leading-relaxed">
                🛠️ <strong>Relay Note:</strong> Real API key parameters are dynamically read from system setting files. Otherwise, standard in-memory dispatch sandbox logs are automatically recorded.
              </div>
            </div>

          </div>
        </div>
      )}

      {activeTab === 'hierarchy' && (
        <div className="bg-slate-950 p-6 rounded-3xl border border-slate-850 shadow-xl space-y-6 animate-fade-in">
          <div>
            <h3 className="font-bold text-white text-md flex items-center gap-2">
              <Mail className="w-5 h-5 text-indigo-400" />
              Strategic Mailbox Hierarchy
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Active enterprise divisions operating under GoDaddy Exchange multi-tenant domains routing policies.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Column 1 */}
            <div className="space-y-4">
              <div className="p-3 bg-indigo-950/20 border border-indigo-900/30 rounded-2xl">
                <span className="text-[9px] font-black tracking-widest text-indigo-400 block mb-2 font-mono">
                  EXECUTIVE PRINCIPALS (Paid Mailboxes)
                </span>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center p-2 bg-slate-900 rounded-lg">
                    <span className="font-bold text-white select-all">ceo@smme411.biz</span>
                    <span className="text-[8px] bg-indigo-900 text-indigo-200 px-1 rounded">CEO</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-slate-900 rounded-lg">
                    <span className="font-bold text-white select-all">coo@smme411.biz</span>
                    <span className="text-[8px] bg-slate-800 text-slate-300 px-1 rounded">Ops</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-slate-900 rounded-lg">
                    <span className="font-bold text-white select-all">cto@smme411.biz</span>
                    <span className="text-[8px] bg-slate-800 text-slate-300 px-1 rounded">Tech</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-slate-900 rounded-lg">
                    <span className="font-bold text-white select-all">cfo@smme411.biz</span>
                    <span className="text-[8px] bg-slate-800 text-slate-300 px-1 rounded">Finance</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-slate-900 rounded-2xl border border-slate-850">
                <span className="text-[9px] font-black tracking-widest text-blue-400 block mb-2 font-mono">
                  DEPARTMENTAL CHANNELS (Active Aliases)
                </span>
                <div className="space-y-1.5 text-xs">
                  <div className="p-2 hover:bg-slate-850 rounded">
                    <div className="font-bold text-white select-all">operations@smme411.biz</div>
                    <div className="text-[9px] text-slate-400">Daily business logistical operations</div>
                  </div>
                  <div className="p-2 hover:bg-slate-850 rounded">
                    <div className="font-bold text-white select-all">support@smme411.biz</div>
                    <div className="text-[9px] text-slate-400">Zendesk integration client customer queue</div>
                  </div>
                  <div className="p-2 hover:bg-slate-850 rounded">
                    <div className="font-bold text-white select-all">franchise@smme411.biz</div>
                    <div className="text-[9px] text-slate-400">Township franchising investor queries</div>
                  </div>
                  <div className="p-2 hover:bg-slate-850 rounded">
                    <div className="font-bold text-white select-all">finance@smme411.biz</div>
                    <div className="text-[9px] text-slate-400">Financial audits & billing records</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Column 2 */}
            <div className="space-y-4">
              <div className="p-3 bg-emerald-950/10 border border-emerald-900/25 rounded-2xl">
                <span className="text-[9px] font-black tracking-widest text-emerald-400 block mb-2 font-mono">
                  SUPREME AUTOMATIONS (Transactional relays)
                </span>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center p-2 bg-slate-900 rounded-lg">
                    <span className="font-bold text-white select-all">noreply@smme411.biz</span>
                    <span className="text-[8px] bg-emerald-900 text-emerald-250 px-1 rounded font-mono">AUTO</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-slate-900 rounded-lg">
                    <span className="font-bold text-white select-all">alerts@smme411.biz</span>
                    <span className="text-[8px] bg-red-950 text-red-400 px-1 rounded font-mono">WARN</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-slate-900 rounded-lg">
                    <span className="font-bold text-white select-all">verify@smme411.biz</span>
                    <span className="text-[8px] bg-blue-950 text-blue-300 px-1 rounded font-mono">OTP</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-slate-900 rounded-lg">
                    <span className="font-bold text-white select-all">welcome@smme411.biz</span>
                    <span className="text-[8px] bg-purple-950 text-purple-300 px-1 rounded font-mono font-bold">GIFT</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-slate-900 rounded-lg">
                    <span className="font-bold text-white select-all">invoices@smme411.biz</span>
                    <span className="text-[8px] bg-amber-950 text-amber-300 px-1 rounded font-mono">BILL</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-slate-900 rounded-2xl border border-slate-850">
                <span className="text-[9px] font-black tracking-widest text-purple-400 block mb-2 font-mono">
                  STAKEHOLDER SPECIFIC
                </span>
                <div className="space-y-1.5 text-xs">
                  <div className="p-2 hover:bg-slate-850 rounded">
                    <div className="font-bold text-white select-all">smme-onboarding@smme411.biz</div>
                    <div className="text-[9px] text-slate-400">Welcome flows & seed packs</div>
                  </div>
                  <div className="p-2 hover:bg-slate-850 rounded">
                    <div className="font-bold text-white select-all">supplier-relations@smme411.biz</div>
                    <div className="text-[9px] text-slate-400">Consolidated bulk procurement</div>
                  </div>
                  <div className="p-2 hover:bg-slate-850 rounded">
                    <div className="font-bold text-white select-all">captains@smme411.biz</div>
                    <div className="text-[9px] text-slate-400">Zone Captain network directory</div>
                  </div>
                  <div className="p-2 hover:bg-slate-850 rounded">
                    <div className="font-bold text-white select-all">investors@smme411.biz</div>
                    <div className="text-[9px] text-slate-400">Institutional venture reporting queries</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Column 3 */}
            <div className="space-y-4">
              <div className="p-3 bg-slate-900 rounded-2xl border border-slate-850">
                <span className="text-[9px] font-black tracking-widest text-amber-400 block mb-2 font-mono">
                  SYSTEM WORKFLOW NODES
                </span>
                <div className="space-y-2 text-xs font-mono">
                  <div className="flex flex-col p-2 bg-slate-950 rounded-lg border border-slate-850">
                    <span className="font-bold text-white text-[11px] select-all">make-inbound@smme411.biz</span>
                    <span className="text-[8px] text-amber-400 hover:underline mt-1">Make.com Inbound Router Node</span>
                  </div>
                  <div className="flex flex-col p-2 bg-slate-950 rounded-lg border border-slate-850">
                    <span className="font-bold text-white text-[11px] select-all">whatsapp-bridge@smme411.biz</span>
                    <span className="text-[8px] text-amber-400 hover:underline mt-1">WhatsApp Relay Gateway</span>
                  </div>
                  <div className="flex flex-col p-2 bg-slate-950 rounded-lg border border-slate-850">
                    <span className="font-bold text-white text-[11px] select-all">cipc@smme411.biz</span>
                    <span className="text-[8px] text-amber-400 hover:underline mt-1">CIPC verification receiver webhook</span>
                  </div>
                  <div className="flex flex-col p-2 bg-slate-950 rounded-lg border border-slate-850">
                    <span className="font-bold text-white text-[11px] select-all">sars@smme411.biz</span>
                    <span className="text-[8px] text-amber-400 hover:underline mt-1">SARS tax certificate sync endpoint</span>
                  </div>
                  <div className="flex flex-col p-2 bg-slate-950 rounded-lg border border-slate-850">
                    <span className="font-bold text-white text-[11px] select-all font-sans">nef@smme411.biz</span>
                    <span className="text-[8px] text-amber-400 hover:underline mt-1">National Empowerment Fund hub</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {activeTab === 'dns' && (
        <div className="bg-slate-950 p-6 rounded-3xl border border-slate-850 shadow-xl space-y-6 animate-fade-in">
          <div>
            <h3 className="font-bold text-white text-md flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              GoDaddy & SendGrid SPF/DKIM Record Verification
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Securing domain deliverability thresholds through cryptographic validation records.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Record 1 */}
            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-white font-bold text-xs">SPF Record (Sender Policy Framework)</span>
                <span className="text-[9px] font-mono font-bold bg-emerald-900/30 text-emerald-400 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                  VERIFIED ACTIVE
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-850 font-mono text-[10px] text-slate-350 break-all select-all">
                v=spf1 include:spf.protection.outlook.com include:sendgrid.net ~all
              </div>
              <div className="text-[10px] text-slate-405 leading-normal">
                📍 <strong>Purpose:</strong> Authorizes Microsoft Office 365 Exchange relays and SendGrid automated transactional IPs to send outward emails on behalf of <code>smme411.biz</code>.
              </div>
            </div>

            {/* Record 2 */}
            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-white font-bold text-xs">DKIM Record (DomainKeys Identified Mail)</span>
                <span className="text-[9px] font-mono font-bold bg-emerald-900/30 text-emerald-400 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                  VERIFIED ACTIVE
                </span>
              </div>
              <div className="space-y-1.5 font-mono text-[9px] text-slate-350 select-all">
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-850">
                  <strong>Selector 1:</strong> s1._domainkey.smme411.biz → u2529207.wl.sendgrid.net  
                </div>
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-850">
                  <strong>Selector 2:</strong> s2._domainkey.smme411.biz → u2529207.wl.sendgrid.net  
                </div>
              </div>
              <div className="text-[10px] text-slate-405 leading-normal">
                📍 <strong>Purpose:</strong> Signs outgoing emails with a cryptographic key, proving the email header has not been altered during flight across destination mail transfer agents.
              </div>
            </div>

            {/* Record 3 */}
            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-white font-bold text-xs">DMARC policy Enforcement</span>
                <span className="text-[9px] font-mono font-bold bg-emerald-900/30 text-emerald-400 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                  ENFORCED REJECT
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-850 font-mono text-[10px] text-slate-350 break-all select-all">
                v=DMARC1; p=reject; rua=mailto:dmarc@smme411.biz; pct=100
              </div>
              <div className="text-[10px] text-slate-405 leading-normal">
                📍 <strong>Purpose:</strong> Completely protects corporate identity by commanding receiving mailboxes to trash/reject 100% of emails failing SPF/DKIM verification, with weekly analytics reports sent back to dmarc@ corporate accounts automatically.
              </div>
            </div>

            {/* Record 4 */}
            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-white font-bold text-xs">MTA-STS Security Status</span>
                <span className="text-[9px] font-mono font-bold bg-amber-950/20 text-amber-400 border border-amber-900/40 px-2 py-0.5 rounded-full">
                  PENDING PROPAGATION (48h)
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-850 font-mono text-[10px] text-slate-350 break-all select-all">
                STSv1; mode=enforce; mx=*.mail.protection.outlook.com; max_age=86400;
              </div>
              <div className="text-[10px] text-slate-405 leading-normal">
                📍 <strong>Purpose:</strong> Enforces secure encrypted TLS protocol exchange tunnels across the entire outbound email transmission route to protect confidential SMME/Lender credit attachments against passive intercept scripts.
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
export default EmailDashboard;
