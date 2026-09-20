// src/components/admin/EmailUsageWidget.tsx
import React, { useState, useEffect } from 'react';
import { Mail, RefreshCw, ShieldCheck, Send, Sparkles } from 'lucide-react';
import { emailQueueManager } from '../../lib/email/email-queue';
import { TitanAI } from '../../lib/email/titan-ai';

export function EmailUsageWidget() {
  const [stats, setStats] = useState({ daily: 0, remaining: 500, limit: 500, hourly: 0, mode: 'simulated' });
  const [loading, setLoading] = useState(false);
  const [testStatus, setTestStatus] = useState<string | null>(null);

  const fetchEmailStats = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/health/email');
      if (res.ok) {
        const data = await res.json();
        setStats({
          daily: data.dailyUsed ?? 0,
          remaining: data.remaining ?? 500,
          limit: data.dailyLimit ?? 500,
          hourly: data.hourlyUsed ?? 0,
          mode: data.mode ?? 'simulated'
        });
      }
    } catch (err) {
      console.warn('Failed to fetch email health stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmailStats();
  }, []);

  const handleSendTest = async () => {
    setTestStatus('Sending test email via GoDaddy Pro Plus SMTP...');
    try {
      const res = await fetch('/api/email/send-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: 'admin@smme411.biz',
          subject: 'GoDaddy Pro Plus Email Test',
          templateName: 'otpVerification'
        })
      });
      const data = await res.json();
      if (data.success && !data.simulated) {
        setTestStatus('✅ Test email successfully dispatched!');
        fetchEmailStats();
      } else if (data.success && data.simulated) {
        setTestStatus(`⚠️ Simulated only -- not actually delivered: ${data.message}`);
        fetchEmailStats();
      } else {
        setTestStatus(`❌ Dispatch failed: ${data.error || data.message}`);
      }
    } catch (e: any) {
      setTestStatus(`❌ Network error: ${e.message}`);
    }
    setTimeout(() => setTestStatus(null), 5000);
  };

  const percentage = Math.min(100, Math.round((stats.daily / stats.limit) * 100));

  return (
    <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-mono text-sm font-bold text-white flex items-center gap-2">
              📧 Email Usage (GoDaddy Pro Plus)
            </h3>
            <p className="text-xxs text-slate-400 font-mono">
              smtpout.secureserver.net:587 • {stats.mode === 'live' ? 'Live SMTP' : 'Sandbox Mode'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchEmailStats}
          disabled={loading}
          className="p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
          title="Refresh statistics"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-mono">
          <span className="text-slate-400">Used today</span>
          <span className="font-bold text-emerald-400">{stats.daily} / {stats.limit}</span>
        </div>
        <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
          <div 
            className="bg-emerald-500 h-full rounded-full transition-all duration-500"
            style={{ width: `${percentage}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] font-mono text-slate-500 pt-0.5">
          <span>Remaining: {stats.remaining}</span>
          <span>Resets daily at midnight GMT</span>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xxs font-mono text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>SPF & DMARC Authenticated</span>
        </div>

        <button
          type="button"
          onClick={handleSendTest}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold px-3 py-1.5 rounded-xl text-xxs transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
        >
          <Send className="w-3 h-3" />
          Send Test Email
        </button>
      </div>

      {testStatus && (
        <div className="text-xxs font-mono p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 animate-fade-in">
          {testStatus}
        </div>
      )}
    </div>
  );
}
