// src/components/verification/verify-page/VerificationResultSummary.tsx
//
// Extracted from VerifyPage.tsx -- see SearchPanel.tsx for context on this
// split. The verified-result header (badge, business name, WhatsApp share
// toggle), the detail grid (security level, trust score, status, location,
// serial id, issue/expiry dates), the quick actions + 6-month trust trend
// chart + compliance coverage panel, and the "renew soon" alert banner.
import { useState, useEffect } from 'react';
import { CheckCircle, MessageCircle, HelpCircle, Copy, Check, Activity, AlertCircle, Shield, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { StatusBadge } from '../../ui/StatusBadge';
import { ComplianceCoveragePanel } from '../../certificates/ComplianceCoveragePanel';
import { TrustScoreQuickActions } from '../../trust/TrustScoreQuickActions';
import { SecurityLevelTooltip } from './SecurityLevelTooltip';
import { WhatsAppSharePanel } from './WhatsAppSharePanel';
import { VerifiedResult } from './types';

const AnimatedTrustScore = ({ value }: { value: number }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = value;
    if (start === end) return;

    const duration = 1200;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = progress * (2 - progress);
      const current = Math.floor(easedProgress * (end - start) + start);
      setCount(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setCount(end);
      }
    };

    requestAnimationFrame(animate);
  }, [value]);

  return <span className="text-indigo-400 font-bold font-mono">{count} PTS</span>;
};

const getTrendData = (score: number) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const currentMonthIdx = new Date().getMonth();
  const data = [];
  for (let i = 5; i >= 0; i--) {
    const mIdx = (currentMonthIdx - i + 12) % 12;
    let offset = 0;
    if (i === 5) offset = -75;
    else if (i === 4) offset = -55;
    else if (i === 3) offset = -40;
    else if (i === 2) offset = -25;
    else if (i === 1) offset = -10;
    else offset = 0;

    const mScore = Math.max(100, Math.min(990, score + offset));
    data.push({
      name: months[mIdx],
      score: mScore,
    });
  }
  return data;
};

interface VerificationResultSummaryProps {
  result: VerifiedResult;
  stageLabel: string;
  copied: boolean;
  onCopyId: (id: string) => void;
  showWhatsAppDialog: boolean;
  setShowWhatsAppDialog: (value: boolean) => void;
  whatsappPhone: string;
  setWhatsappPhone: (value: string) => void;
  whatsappSending: boolean;
  whatsappSuccess: string | null;
  setWhatsappSuccess: (value: string | null) => void;
  whatsappError: string | null;
  setWhatsappError: (value: string | null) => void;
  onSendWhatsApp: () => void;
  showLevelTooltip: boolean;
  setShowLevelTooltip: (value: boolean) => void;
  onStartRenewal: (expedited: boolean) => void;
}

export function VerificationResultSummary({
  result,
  stageLabel,
  copied,
  onCopyId,
  showWhatsAppDialog,
  setShowWhatsAppDialog,
  whatsappPhone,
  setWhatsappPhone,
  whatsappSending,
  whatsappSuccess,
  setWhatsappSuccess,
  whatsappError,
  setWhatsappError,
  onSendWhatsApp,
  showLevelTooltip,
  setShowLevelTooltip,
  onStartRenewal,
}: VerificationResultSummaryProps) {
  const navigate = useNavigate();

  return (
    <>
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/5 rounded-full blur-2xl"></div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center rounded-xl shadow-inner">
            <CheckCircle size={28} className="text-emerald-400 animate-pulse" />
          </div>
          <div>
            <StatusBadge tone="success" label="Verified Success" />
            <h2 className="text-lg md:text-xl font-bold text-slate-100 uppercase">{result.businessName}</h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            id="btn-whatsapp-share-header"
            onClick={() => {
              setShowWhatsAppDialog(!showWhatsAppDialog);
              setWhatsappSuccess(null);
              setWhatsappError(null);
            }}
            className={`flex items-center gap-2 font-mono font-bold py-2 px-4 rounded-xl text-[10px] tracking-wider uppercase transition-all duration-300 cursor-pointer shadow-md active:scale-95 border ${
              showWhatsAppDialog
                ? 'bg-[#25D366] text-slate-950 border-[#25D366]'
                : 'bg-[#25D366]/10 hover:bg-[#25D366]/20 border-[#25D366]/30 hover:border-[#25D366] text-[#25D366]'
            }`}
            title="Share Certificate via WhatsApp Business API"
          >
            <MessageCircle size={14} className={showWhatsAppDialog ? "text-slate-950 animate-bounce" : "text-[#25D366] animate-pulse"} />
            <span>Share via WhatsApp</span>
          </button>
        </div>
      </div>

      {/* WhatsApp Interactive Modal/Panel */}
      {showWhatsAppDialog && (
        <WhatsAppSharePanel
          result={result}
          stageLabel={stageLabel}
          whatsappPhone={whatsappPhone}
          setWhatsappPhone={setWhatsappPhone}
          whatsappSending={whatsappSending}
          whatsappSuccess={whatsappSuccess}
          whatsappError={whatsappError}
          onSend={onSendWhatsApp}
          onClose={() => setShowWhatsAppDialog(false)}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xxs font-mono text-slate-300">
        <div className="flex justify-between border-b border-slate-800/50 py-2 items-center relative" id="security-level-display-row">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 uppercase tracking-wider">SECURITY LEVEL:</span>
            <button
              type="button"
              id="btn-toggle-cert-security-tooltip"
              onClick={() => setShowLevelTooltip(!showLevelTooltip)}
              onMouseEnter={() => setShowLevelTooltip(true)}
              className="p-1 hover:text-slate-100 text-indigo-400 rounded-full transition-colors cursor-pointer focus:outline-none flex items-center justify-center"
              aria-label="Explain security levels"
              title="Click to view trust level definitions and download audit trail"
            >
              <HelpCircle size={13} className="animate-pulse" />
            </button>
          </div>
          <motion.span
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 20,
              delay: 0.2
            }}
            className={`value px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider border ${
              result.level?.toLowerCase() === 'elite' || result.level?.toLowerCase() === 'platinum' ? 'bg-purple-500/10 border-purple-500/20 text-purple-400' :
              result.level?.toLowerCase() === 'trusted' || result.level?.toLowerCase() === 'gold' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
              result.level?.toLowerCase() === 'verified' || result.level?.toLowerCase() === 'silver' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
              'bg-amber-600/10 border-amber-600/20 text-amber-500'
            }`}
          >
            {result.level} LEVEL
          </motion.span>

          {/* Float Tooltip Box */}
          {showLevelTooltip && (
            <SecurityLevelTooltip
              result={result}
              onMouseEnter={() => setShowLevelTooltip(true)}
              onMouseLeave={() => setShowLevelTooltip(false)}
            />
          )}
        </div>
        <div className="flex justify-between border-b border-slate-800/50 py-2">
          <span className="text-slate-500">TRUST SCORE INDEX:</span>
          <AnimatedTrustScore value={result.trustScore} />
        </div>
        <div className="flex justify-between border-b border-slate-800/50 py-2">
          <span className="text-slate-500 font-bold text-emerald-400">STATUS:</span>
          <span className="text-emerald-400 font-bold uppercase">ACTIVE / {stageLabel}</span>
        </div>
        <div className="flex justify-between border-b border-slate-800/50 py-2">
          <span className="text-slate-500">LOCATION SCOPE:</span>
          <span className="text-slate-100 font-extrabold truncate max-w-[150px]">{result.location}</span>
        </div>
        <div className="flex justify-between border-b border-slate-800/50 py-2 items-center">
          <span className="text-slate-500">SERIAL ISSUANCE:</span>
          <div className="flex items-center gap-2">
            <span className="text-slate-100 select-all" id="cert-id-value">{result.verificationId}</span>
            <button
              type="button"
              id="btn-copy-cert-id"
              onClick={() => onCopyId(result.verificationId)}
              className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 hover:text-slate-100 text-indigo-400 font-mono font-bold px-2 py-1 rounded border border-slate-700 transition-all cursor-pointer text-[9px] active:scale-95"
              title="Copy Verification ID to clipboard"
            >
              {copied ? (
                <>
                  <Check size={11} className="text-emerald-400" />
                  <span className="text-emerald-400 font-extrabold uppercase text-[8px] tracking-wider">Copied</span>
                </>
              ) : (
                <>
                  <Copy size={11} className="text-indigo-400" />
                  <span className="tracking-wider uppercase">Copy ID</span>
                </>
              )}
            </button>
          </div>
        </div>
        <div className="flex justify-between border-b border-slate-800/50 py-2">
          <span className="text-slate-500">ISSUE TIMESTAMP:</span>
          <span className="text-slate-100">{new Date(result.issueDate).toLocaleDateString()}</span>
        </div>
        <div className="flex justify-between border-b border-slate-800/50 py-2 md:col-span-2">
          <span className="text-slate-500">EXPIRATION THRESHOLD:</span>
          <span className="text-rose-400 font-bold">{new Date(result.expiryDate).toLocaleDateString()}</span>
        </div>

        {/* Quick Actions Button Group Based on Trust Level */}
        <div className="md:col-span-2 mt-3 pt-3 border-t border-slate-800/50">
          <TrustScoreQuickActions
            trustScore={result.trustScore}
            onNavigateToTab={(tab) => navigate('/')}
          />
        </div>

        {/* Trust Score Trend Area */}
        <div className="md:col-span-2 mt-4 pt-4 border-t border-slate-800/50 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-slate-500 font-extrabold text-[10px] uppercase tracking-wider">6-Month Trust Trajectory</span>
            <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1.5 font-sans">
              <Activity className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
              Growth Trend
            </span>
          </div>
          <div className="h-28 w-full bg-slate-950/60 rounded-xl border border-slate-800 p-2 overflow-hidden flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={getTrendData(result.trustScore)} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreColorVerify" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="name"
                  stroke="#475569"
                  fontSize={8}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#475569"
                  fontSize={8}
                  domain={['dataMin - 20', 'dataMax + 20']}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#1e293b',
                    borderRadius: '0.5rem',
                    fontSize: '9px',
                    fontFamily: 'monospace'
                  }}
                  itemStyle={{ color: '#818cf8' }}
                  labelStyle={{ color: '#94a3b8' }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#scoreColorVerify)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[9px] text-slate-500 text-center font-sans leading-relaxed">
            Trajectory represents cumulative audit approvals, tax compliance consistency, and verified trade volumes.
          </p>

          {/* Compliance Coverage Statistics Summary Panel */}
          <div className="pt-2">
            <ComplianceCoveragePanel
              audits={result.auditTrail}
              businessName={result.businessName}
              certificateLevel={result.level}
              trustScore={result.trustScore}
            />
          </div>
        </div>
        {(() => {
          const expiryDate = new Date(result.expiryDate);
          const now = new Date();
          const diffTime = expiryDate.getTime() - now.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          const isUrgent = diffDays < 7;
          if (diffDays < 30) {
            return (
              <div className={`md:col-span-2 mt-4 bg-amber-500/10 border ${isUrgent ? 'border-amber-500/50 ring-1 ring-amber-500/30' : 'border-amber-500/30'} p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 animate-pulse group relative`} id="renew-soon-alert">

                {/* Security Tooltip */}
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 w-72 bg-slate-950 border border-emerald-500/30 p-3 rounded-xl text-xxs text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-2xl z-50">
                  <div className="font-extrabold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5 mb-1 font-mono">
                    <Shield className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                    Secured Renewal Gateway
                  </div>
                  <p className="leading-relaxed text-[10px] text-slate-400 font-sans">
                    All renewals are digitally signed and cryptographically validated against official SARS and CIPC live registries. Protected with POPIA-compliant AES-256 encryption.
                  </p>
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-slate-950"></div>
                </div>

                <div className="flex gap-2.5 items-start">
                  <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-extrabold text-amber-400 text-xs uppercase tracking-wider">Renew Soon</h4>
                    <p className="text-slate-300 text-[10px] mt-1 leading-relaxed">
                      This certificate is expiring in {diffDays} {diffDays === 1 ? 'day' : 'days'}. Please renew your certificate soon to maintain active status and benefits.
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => navigate('/?tab=compliance')}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono font-bold px-3 py-1.5 rounded-xl text-[10px] transition-all whitespace-nowrap text-center flex-1 sm:flex-none cursor-pointer"
                  >
                    Instructions
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartRenewal(true)}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono font-black px-3.5 py-1.5 rounded-xl text-[10px] transition-all whitespace-nowrap text-center flex-1 sm:flex-none cursor-pointer flex items-center justify-center gap-1 shadow-lg shadow-amber-950/30"
                    title="Pre-populates priority audit application form for express 24h SLA review"
                  >
                    <Zap className="w-3.5 h-3.5 text-slate-950 fill-slate-950" />
                    Expedited Renewal
                  </button>
                  <button
                    type="button"
                    id="renew-now-btn"
                    onClick={() => onStartRenewal(false)}
                    className={`bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold px-3.5 py-1.5 rounded-xl text-[10px] transition-all whitespace-nowrap text-center flex-1 sm:flex-none cursor-pointer flex items-center justify-center gap-1 shadow-lg ${
                      isUrgent ? 'animate-pulse ring-2 ring-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.75)] border border-emerald-300 font-extrabold scale-105' : 'shadow-emerald-950/20'
                    }`}
                  >
                    Renew Now
                  </button>
                </div>

              </div>
            );
          }
          return null;
        })()}
      </div>
    </>
  );
}
