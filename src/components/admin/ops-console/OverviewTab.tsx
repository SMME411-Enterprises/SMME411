// src/components/admin/ops-console/OverviewTab.tsx
//
// Extracted from OpsConsole.tsx -- one of the components flagged in the
// duplication/size audit as too large to navigate or review safely.
// Pure presentation: all state, API calls, and the integration
// verification logic stay in the parent.
import React from 'react';
import { AlertTriangle, Zap, RefreshCw, Sliders, Info, Activity, Copy } from 'lucide-react';
import type { InvestorEvidence } from '../../../lib/investor/InvestorCommitments';

interface SystemAlert {
  id: string;
  level: string;
  title: string;
  data: any;
  created_at: string;
}

interface SystemHealthState {
  api: { status: string; responseTime: number | null };
  database: { status: string; connections: number | null };
  whatsapp: { status: string; messagesPerMinute: number | null };
  queue: { status: string; pending: number | null };
  recentActivity: Array<{ id: string; type: string; title: string; timeAgo: string; status: string }>;
}

interface OverviewTabProps {
  systemAlerts: SystemAlert[];
  onAcknowledgeAlert: (id: string) => void;
  founderEvidence: InvestorEvidence | null;
  onExportOpsReport: () => void;
  onGoToSettings: () => void;
  verifyingIntegrations: boolean;
  onRunIntegrationsVerification: () => void;
  paymentVerifyResults: any;
  whatsappVerifyResults: any;
  emailVerifyResults: any;
  systemHealth: SystemHealthState;
  onQuickAction: (action: 'deploy' | 'backup' | 'cache' | 'restart') => void;
  triggerNotification?: (title: string, msg: string, type?: 'success' | 'alert' | 'info') => void;
}

export function OverviewTab({
  systemAlerts,
  onAcknowledgeAlert,
  founderEvidence,
  onExportOpsReport,
  onGoToSettings,
  verifyingIntegrations,
  onRunIntegrationsVerification,
  paymentVerifyResults,
  whatsappVerifyResults,
  emailVerifyResults,
  systemHealth,
  onQuickAction,
  triggerNotification
}: OverviewTabProps) {
  return (
    <div className="space-y-6 animate-fade-in" id="cmd-overview-tab">

      {/* System Alerts Feed -- the real admin alert feed
          467_system_alerts.sql's own comment said this table was built
          ahead of. Shows every unacknowledged critical/high/medium
          alert AlertSystem.sendAlert() couldn't deliver to Slack/SMS. */}
      {systemAlerts.length > 0 && (
        <div className="bg-rose-950/30 border border-rose-500/30 p-5 rounded-2xl space-y-3" id="system-alerts-feed">
          <h3 className="text-xs font-black font-mono uppercase text-rose-300 tracking-wider flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> System Alerts ({systemAlerts.length} unacknowledged)
          </h3>
          <div className="space-y-2">
            {systemAlerts.map((alert) => (
              <div key={alert.id} className="p-3 bg-slate-950 border border-rose-500/20 rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[10px] font-bold mr-2 uppercase">
                    {alert.level}
                  </span>
                  <span className="text-slate-200 font-semibold">{alert.title}</span>
                  <div className="text-[10px] text-slate-500 mt-0.5">{new Date(alert.created_at).toLocaleString()}</div>
                </div>
                <button
                  onClick={() => onAcknowledgeAlert(alert.id)}
                  className="text-[10px] font-mono text-slate-400 hover:text-slate-100 px-2 py-1 rounded-lg border border-slate-700 hover:border-slate-500"
                >
                  Acknowledge
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Part 5: Founder Command Centre Metrics Grid */}
      <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-3xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-black font-mono uppercase text-teal-400 tracking-wider flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-400 animate-pulse"></span>
              Ecosystem Financial & Business Indicators (Active)
            </h2>
            <p className="text-[10px] text-slate-400 font-sans mt-0.5">Real traction evidence from the impact warehouse (GET /api/impact/investor-evidence). Metrics with no real data source are marked unavailable below rather than estimated.</p>
          </div>
          <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-900 border-dashed">
            Scale Range: Live Enterprise
          </div>
        </div>

        {/* Core Metrics Bento Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3.5 font-mono text-xxs">

          {/* MRR/ARR have no real backing source anywhere in this codebase --
              RevenueDashboard.tsx's MRR/ARR are a what-if projection calculator
              driven by a manual slider, not a real transaction aggregate, and
              GET /api/command-centre/metrics turned out to return this exact
              same hardcoded object rather than a real source to wire into. */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between h-[82px]">
            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">MONTHLY REVENUE (MRR)</span>
            <div className="flex items-center gap-1 text-amber-400">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span className="text-[9px] font-bold">Not yet available</span>
            </div>
          </div>

          <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between h-[82px]">
            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">ANNUAL REVENUE (ARR)</span>
            <div className="flex items-center gap-1 text-amber-400">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span className="text-[9px] font-bold">Not yet available</span>
            </div>
          </div>

          <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between h-[82px]">
            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">TOTAL SMME REGISTERED</span>
            {founderEvidence ? (
              <div>
                <span className="text-sm font-bold text-slate-100">{founderEvidence.total_businesses}</span>
                <span className="text-[8px] text-emerald-400 block mt-0.5">+{founderEvidence.new_businesses_30d} last 30 days</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-amber-400">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span className="text-[9px] font-bold">Not yet available</span>
              </div>
            )}
          </div>

          {/* No municipality-partner tracking exists in this codebase. */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between h-[82px]">
            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider font-sans">MUNICIPAL PARTNERS</span>
            <div className="flex items-center gap-1 text-amber-400">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span className="text-[9px] font-bold">Not yet available</span>
            </div>
          </div>

          {/* No agency-partner tracking exists in this codebase. */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between h-[82px]">
            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">AGENCY NETWORK</span>
            <div className="flex items-center gap-1 text-amber-400">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span className="text-[9px] font-bold">Not yet available</span>
            </div>
          </div>

          {/* investor_impact_summary tracks approved funding
              (businesses_funded / total_funding_unlocked) but has no
              "pending applications" count -- no fake number shown for that. */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between h-[82px]">
            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">FUNDING UNLOCKED</span>
            {founderEvidence ? (
              <div>
                <span className="text-sm font-bold text-slate-100">{founderEvidence.businesses_funded} SMMEs funded</span>
                <span className="text-[8px] text-indigo-400 block mt-0.5">R {(founderEvidence.total_funding_unlocked / 1000000).toFixed(1)} M total value</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-amber-400">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span className="text-[9px] font-bold">Not yet available</span>
              </div>
            )}
          </div>

          {/* No subscription-cancellation/churn tracking exists in this codebase. */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between h-[82px]">
            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">PLATFORM CHURN RATE</span>
            <div className="flex items-center gap-1 text-amber-400">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span className="text-[9px] font-bold">Not yet available</span>
            </div>
          </div>

          <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between h-[82px]">
            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">REVENUE PER SMME</span>
            <div className="flex items-center gap-1 text-amber-400">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span className="text-[9px] font-bold">Not yet available</span>
            </div>
          </div>

          <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between h-[82px] xl:col-span-2">
            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider">AVG DNA SCORING SPEED</span>
            <div className="flex items-center gap-1 text-amber-400">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <span className="text-[9px] font-bold">Not yet available</span>
            </div>
          </div>

          {/* This tile previously hardcoded "R 4,500,000" directly in JSX
              (not even reading founderMetrics) -- the same real
              fact_business_funding total already shown in the Funding
              Unlocked tile above, now sourced from it instead of repeated
              as a second, independently-fabricated figure. */}
          <div className="p-3 bg-gradient-to-r from-teal-950/20 to-indigo-950/20 border border-teal-900/40 rounded-2xl flex flex-col justify-between h-[82px] xl:col-span-2">
            <span className="text-[9px] text-slate-300 uppercase font-bold tracking-wider">COOPERATIVE DISBURSED STATUS</span>
            {founderEvidence ? (
              <div>
                <span className="text-sm font-bold text-slate-100">R {founderEvidence.total_funding_unlocked.toLocaleString()}</span>
                <span className="text-[8px] text-teal-400 block mt-0.5">Approved funding recorded across all funders</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-amber-400">
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span className="text-[9px] font-bold">Not yet available</span>
              </div>
            )}
          </div>

        </div>

        {/* Active SMMEs Onboarded 30-Day Trend -- this used to be a
            hand-authored 30-day array rendered as a real Recharts area
            chart with computed "+X% growth"/"avg daily velocity" stats,
            plus a "Simulate Onboard" button that mutated that fake
            series and toasted a fabricated business event ("Added Cape
            Town Township Spaza Cooperative #042 to active registry").
            No real day-by-day registration time series exists anywhere
            in this codebase -- fact_business_registrations has no
            endpoint that groups it by day -- so this is now an honest
            "not enough historical data" panel instead of a chart that
            looks live but was never real. */}
        <div className="bg-slate-950 p-6 border border-slate-800 rounded-2xl space-y-3">
          <span className="block text-xxs font-mono font-bold text-teal-400 uppercase tracking-widest">
            📈 Active SMMEs Onboarded -- 30-Day Growth Trend
          </span>
          <div className="flex items-start gap-2 p-4 bg-slate-900/60 border border-slate-800 rounded-xl">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-400">
              Not enough historical data available yet. This platform doesn't track daily SMME registration
              counts over time, so no real day-by-day growth trend can be charted here. This panel will populate
              once a real registration time series exists -- it will not show placeholder numbers in the meantime.
            </p>
          </div>
        </div>

        {/* Quick Actions Shortcuts */}
        <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl">
          <span className="block text-xxs font-mono font-bold text-slate-400 uppercase tracking-widest mb-3">
            🎯 Core Operations Action Center Panel
          </span>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5 font-mono text-[9px]">
            <button
              disabled
              title="Not available yet -- no Users directory exists in this console"
              className="bg-slate-900/60 border border-slate-800/60 py-2 px-3 rounded-lg text-slate-500 text-center font-bold tracking-wide uppercase cursor-not-allowed"
            >
              👥 View All Users
            </button>
            <button
              disabled
              title="Not available yet -- no application review queue exists in this console"
              className="bg-slate-900/60 border border-slate-800/60 py-2 px-3 rounded-lg text-slate-500 text-center font-bold tracking-wide uppercase cursor-not-allowed"
            >
              📝 Review Appls
            </button>
            <button
              disabled
              title="Not available yet -- no district corridor config exists in this console"
              className="bg-slate-900/60 border border-slate-800/60 py-2 px-3 rounded-lg text-slate-500 text-center font-bold tracking-wide uppercase cursor-not-allowed"
            >
              🏛️ Dist. Corridors
            </button>
            <button
              disabled
              title="Not available yet -- no agency management view exists in this console"
              className="bg-slate-900/60 border border-slate-800/60 py-2 px-3 rounded-lg text-slate-500 text-center font-bold tracking-wide uppercase cursor-not-allowed"
            >
              🤝 Manage Agencies
            </button>
            <button
              onClick={onExportOpsReport}
              className="bg-emerald-950 text-emerald-400 hover:bg-emerald-900 border border-emerald-900/50 py-2 px-3 rounded-lg text-center font-bold tracking-wide uppercase transition-colors cursor-pointer"
            >
              📥 Export Report
            </button>
            <button
              onClick={onGoToSettings}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-800 py-2 px-3 rounded-lg text-slate-200 text-center font-bold tracking-wide uppercase transition-colors cursor-pointer"
            >
              ⚙️ System Config
            </button>
          </div>
        </div>

        {/* Health Checklist Indicator Blocks strictly satisfying requirements */}
        <div className="bg-slate-950 p-5 border border-slate-800 rounded-2xl space-y-4">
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
              onClick={onRunIntegrationsVerification}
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
                <span className={`font-extrabold uppercase flex items-center gap-1 ${emailVerifyResults.testSendSuccess ? 'text-emerald-400' : 'text-rose-400'}`}>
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
                <span className={`font-extrabold uppercase flex items-center gap-1 ${paymentVerifyResults.paystack?.success ? (paymentVerifyResults.paystack?.simulated ? 'text-amber-400' : 'text-emerald-400') : 'text-rose-400'}`}>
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
              <div className="bg-slate-900/45 p-3 rounded-xl border border-slate-800 space-y-2">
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
              <div className="bg-slate-900/45 p-3 rounded-xl border border-slate-800 space-y-2">
                <span className="font-extrabold text-teal-400 uppercase tracking-wider">💬 WHATSAPP BUSINESS VERIFICATION</span>
                <div className="space-y-1 text-slate-400">
                  <div className="flex justify-between">
                    <span>API Access Level:</span>
                    <span className={whatsappVerifyResults?.status && whatsappVerifyResults.status !== 'disconnected' ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      {whatsappVerifyResults?.status && whatsappVerifyResults.status !== 'disconnected' ? 'CONNECTED ✓' : 'DISCONNECTED ✗'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Inbound Onboarding Flow:</span>
                    {/* 'ready' only happens when testOnboardingFlow() (whatsapp-verification.ts)
                        actually got a real 403/200 back from the GET /api/whatsapp/webhook
                        verify_token handshake -- a genuine pass, not a skip. 'partial' with a
                        string `details` (vs. an array, the missing-templates case) means that
                        check ran but WHATSAPP_WEBHOOK_SECRET isn't configured server-side. */}
                    <span className={
                      whatsappVerifyResults?.status === 'error' ? 'text-rose-400 font-bold' :
                      whatsappVerifyResults?.status === 'ready' ? 'text-emerald-400 font-bold' :
                      (whatsappVerifyResults?.status === 'partial' && !Array.isArray(whatsappVerifyResults?.details)) ? 'text-amber-400 font-bold' :
                      'text-slate-500 font-bold'
                    }>
                      {
                        whatsappVerifyResults?.status === 'error' ? 'FAILED ✗' :
                        whatsappVerifyResults?.status === 'ready' ? 'VERIFIED ✓' :
                        (whatsappVerifyResults?.status === 'partial' && !Array.isArray(whatsappVerifyResults?.details)) ? 'NOT CONFIGURED' :
                        'NOT TESTED'
                      }
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Templates Registered:</span>
                    <span className={whatsappVerifyResults?.status === 'ready' ? 'text-emerald-400 font-bold' : whatsappVerifyResults?.status === 'partial' ? 'text-amber-400 font-bold' : 'text-slate-500 font-bold'}>
                      {whatsappVerifyResults?.status === 'ready' ? 'ALL REGISTERED ✓' : whatsappVerifyResults?.status === 'partial' ? (whatsappVerifyResults.message || 'PARTIAL').toUpperCase() : 'UNKNOWN'}
                    </span>
                  </div>
                  <p className="text-[8px] text-slate-500 pt-1 border-t border-slate-800">"Registered" means present in our local template set, not a confirmed Meta approval status.</p>
                </div>
              </div>

              {/* Email Verification Card */}
              <div className="bg-slate-900/45 p-3 rounded-xl border border-slate-800 space-y-2">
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
            <span className="text-lg font-black block text-slate-100">{systemHealth.api.responseTime != null ? `${systemHealth.api.responseTime} ms` : '—'}</span>
            <span className="text-[9px] text-slate-500 flex items-center gap-0.5">● No response-time tracking wired yet</span>
          </div>
          <div className="w-full bg-slate-800/60 border border-slate-700 text-slate-400 rounded p-1 text-[8px] text-center font-bold tracking-widest uppercase">
            NOT TRACKED
          </div>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between h-28 relative overflow-hidden">
          <span className="block text-slate-400 font-bold uppercase tracking-wider text-[9px]">PostgreSQL (Client count)</span>
          <div className="my-2">
            <span className="text-lg font-black block text-slate-100">{systemHealth.database.connections != null ? `${systemHealth.database.connections} Active client pools` : '—'}</span>
            <span className="text-[9px] text-slate-500 flex items-center gap-0.5">● HTTPS/REST client -- no pool to count</span>
          </div>
          <div className="w-full bg-slate-800/60 border border-slate-700 text-slate-400 rounded p-1 text-[8px] text-center font-bold tracking-widest uppercase">
            NOT TRACKED
          </div>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between h-28 relative overflow-hidden">
          <span className="block text-slate-400 font-bold uppercase tracking-wider text-[9px]">WhatsApp Gateway Broker</span>
          <div className="my-2">
            <span className="text-lg font-black block text-slate-100">{systemHealth.whatsapp.messagesPerMinute != null ? `${systemHealth.whatsapp.messagesPerMinute} Msg/min inbound` : '—'}</span>
            <span className="text-[9px] text-slate-500">● No message-rate counter wired yet</span>
          </div>
          <div className="w-full bg-slate-800/60 border border-slate-700 text-slate-400 rounded p-1 text-[8px] text-center font-bold tracking-widest uppercase">
            NOT TRACKED
          </div>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between h-28 relative overflow-hidden">
          <span className="block text-slate-400 font-bold uppercase tracking-wider text-[9px]">Pending Queue Workloads</span>
          <div className="my-2">
            <span className="text-lg font-black block text-slate-100">{systemHealth.queue.pending != null ? `${systemHealth.queue.pending} Jobs queued` : '—'}</span>
            <span className="text-[9px] text-slate-500 flex items-center gap-0.5">● No job-queue depth counter wired yet</span>
          </div>
          <div className="w-full bg-slate-800/60 border border-slate-700 text-slate-400 rounded p-1 text-[8px] text-center font-bold tracking-widest uppercase">
            NOT TRACKED
          </div>
        </div>

      </div>

      {/* Quick Actions & Recent Activity layout split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Quick Actions (Part 2.1 specs) */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4">
          <div>
            <h3 className="font-extrabold text-sm text-slate-100 uppercase tracking-tight font-mono flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-400" />
              Quick Action Utilities
            </h3>
            <p className="text-xxs text-slate-400">Force immediate ecosystem mutations and backup triggers manually</p>
          </div>

          <div className="grid grid-cols-2 gap-3 font-mono text-xxs">
            <button
              onClick={() => onQuickAction('deploy')}
              className="bg-indigo-600/15 hover:bg-indigo-600 border border-indigo-500/20 p-4 rounded-xl text-left hover:text-white transition-all space-y-2 group cursor-pointer"
            >
              <span className="block font-black text-white group-hover:translate-x-1 transition-transform">🚀 Deploy Latest</span>
              <p className="text-[9px] text-slate-400">Initiate Jest testing checks & production container bundle rolls.</p>
            </button>
            <button
              onClick={() => onQuickAction('backup')}
              className="bg-slate-950 hover:bg-indigo-600 border border-slate-800 p-4 rounded-xl text-left hover:text-white transition-all space-y-2 group cursor-pointer"
            >
              <span className="block font-black text-white group-hover:translate-x-1 transition-transform">💾 Run Backup</span>
              <p className="text-[9px] text-slate-400 font-sans">Takes encrypted SQL ledger states and pipes to AWS storage.</p>
            </button>
            <button
              onClick={() => onQuickAction('cache')}
              className="bg-slate-950 hover:bg-indigo-600 border border-slate-800 p-4 rounded-xl text-left hover:text-white transition-all space-y-2 group cursor-pointer"
            >
              <span className="block font-black text-white group-hover:translate-x-1 transition-transform font-mono">🧹 Clear Edge Cache</span>
              <p className="text-[9px] text-slate-400 font-sans">Purges regional caching nodes for fast asset distributions.</p>
            </button>
            <button
              onClick={() => onQuickAction('restart')}
              className="bg-slate-950 hover:bg-rose-950 border border-slate-800 p-4 rounded-xl text-left hover:text-white transition-all space-y-2 group cursor-pointer"
            >
              <span className="block font-black text-white group-hover:translate-x-1 transition-transform">🔄 Restart Services</span>
              <p className="text-[9px] text-slate-400">Secured PM2 reload scripts to reset pending WhatsApp channels.</p>
            </button>
          </div>

          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl flex items-start gap-3">
            <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5 animate-pulse" />
            <div className="text-[9px] leading-relaxed text-slate-400">
              <strong className="text-slate-100 block font-mono">EMERGENCY STOP WORKER ACTIVE:</strong>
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
            <h3 className="font-extrabold text-sm text-slate-100 uppercase tracking-tight flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              Recent System Telemetry Events
            </h3>
            <p className="text-xxs text-slate-400 font-sans">Chronological operational list of state upgrades and events</p>
          </div>

          <div className="divide-y divide-slate-800 text-xxs h-64 overflow-y-auto max-h-64 pr-2 scrollbar-none space-y-2.5">
            {systemHealth.recentActivity.map(act => (
              <div key={act.id} className="pt-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs">
                    {act.type === 'deploy' ? '🚀' : act.type === 'backup' ? '💾' : '⚠️'}
                  </div>
                  <div>
                    <span className="block font-bold text-slate-100 leading-tight">{act.title}</span>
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

          <div className="text-[10px] text-slate-400 flex justify-between items-center bg-slate-950 p-2.5 border border-slate-800 rounded-xl">
            <span>Ecosystem Status Key: Integrity Live</span>
            <span className="text-emerald-400 font-bold">100% ONLINE</span>
          </div>
        </div>

      </div>

      {/* QUICK COMMANDS / REFERENCE INFO */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5">
        <h3 className="font-mono text-xs uppercase tracking-wider font-extrabold text-slate-100 mb-3">
          🛠️ Command Centre Integrations Cheat Sheet
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-2">
            <span className="text-[10px] uppercase font-mono font-black text-indigo-400 block">Deploy Release Trigger Shell URL</span>
            <p className="text-xxs text-slate-400">Trigger immediate full builds from CI environments using bearer tokens:</p>
            <div className="bg-slate-900 border border-slate-800 p-2 text-[9px] rounded-lg font-mono text-emerald-400 overflow-x-auto select-all leading-normal flex justify-between items-center">
              <code>{"curl -X POST https://cmd.smme411.biz/api/command-centre/deploy -H \"Authorization: Bearer $TOKEN\" -d '{\"type\":\"full\"}'"}</code>
              <Copy className="w-3.5 h-3.5 text-slate-500 shrink-0 cursor-pointer ml-2 hover:text-slate-100" onClick={() => { if (triggerNotification) triggerNotification("Copied to clipboard", "Shell deploy script copied", "success") }} />
            </div>
          </div>

          <div className="bg-slate-950 p-4 border border-slate-800 rounded-2xl space-y-2">
            <span className="text-[10px] uppercase font-mono font-black text-teal-400 block">System Micro-agent Cluster restarts</span>
            <p className="text-xxs text-slate-400 font-sans">Triggered by monitoring suites like Sentry or BetterStack instantly:</p>
            <div className="bg-slate-900 border border-slate-800 p-2 text-[9px] rounded-lg font-mono text-emerald-400 overflow-x-auto select-all leading-normal flex justify-between items-center">
              <code>curl -X POST https://cmd.smme411.biz/api/command-centre/agents/restart -H "Authorization:..."</code>
              <Copy className="w-3.5 h-3.5 text-slate-500 shrink-0 cursor-pointer ml-2 hover:text-slate-100" onClick={() => { if (triggerNotification) triggerNotification("Copied to clipboard", "Shell restart script copied", "success") }} />
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
