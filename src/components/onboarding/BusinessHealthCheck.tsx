// src/components/onboarding/BusinessHealthCheck.tsx
import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import { 
  Activity, 
  Shield, 
  TrendingUp, 
  Award, 
  FileCheck, 
  Zap,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  Sparkles,
  ArrowRight,
  Download
} from 'lucide-react';
import { BeautifulReportGenerator } from '../../lib/reports/beautiful-reports';
import { useAuth } from '../../lib/AuthContext';

interface BusinessHealthCheckProps {
  businessId?: string;
}

export function BusinessHealthCheck({ businessId }: BusinessHealthCheckProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    // Trigger health check on load
    fetchHealthCheck();
  }, [businessId]);

  const fetchHealthCheck = async () => {
    if (!businessId) {
      setLoading(false);
      setHealth(null);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/business/health-check/${businessId}`);
      const data = await response.json();
      if (response.ok && data.success) {
        setHealth(data.health);
      } else {
        setHealth(null);
        setError(data.message || 'Could not load your business health check right now.');
      }
    } catch (err: any) {
      setHealth(null);
      setError(err.message || 'Could not reach the health check service.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card radius="3xl" padding="lg" className="flex flex-col items-center justify-center min-h-[400px] text-center" id="health-check-loader">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-500 mb-4" />
        <h3 className="text-sm font-bold text-slate-200">Analyzing Business Health</h3>
        <p className="text-xxs text-slate-500 mt-1 max-w-xs leading-relaxed">
          Retrieving public CIPC filings, counting verified staff rolls, and auditing financial ledgers...
        </p>
      </Card>
    );
  }

  if (!health) {
    return (
      <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-3xl p-8" id="health-check-empty">
        <p className="text-slate-400 text-sm">
          {error || 'Complete your profile to get your health check'}
        </p>
        {businessId && error && (
          <button
            onClick={fetchHealthCheck}
            className="mt-4 text-xxs font-mono font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer bg-transparent border-0"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl max-w-4xl mx-auto" id="business-health-check-container">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 mb-4">
          <Activity className="w-7 h-7 text-indigo-400" />
        </div>
        <h1 className="text-2xl font-black text-slate-100 tracking-tight sm:text-3xl">
          Your Business Health Check
        </h1>
        <p className="text-slate-400 mt-2 text-xs sm:text-sm max-w-md mx-auto">
          Here is your comprehensive trading status and verification health audit report.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Trust Score */}
        <div className="bg-slate-950 p-5 rounded-2xl border-l-4 border-indigo-500 border-slate-800 relative overflow-hidden">
          <div className="flex items-center gap-2.5 mb-2.5">
            <Shield className="w-5 h-5 text-indigo-400" />
            <h3 className="text-xxs font-mono font-bold text-slate-400 uppercase tracking-wider">Trust Score</h3>
          </div>
          <div className="text-3xl font-black text-slate-100">
            {health.trustScore}<span className="text-slate-600 text-xs font-normal">/1000</span>
          </div>
          <div className="mt-1 text-xxs font-mono text-indigo-400 font-bold">
            LEVEL: {health.trustLevel}
          </div>
          <div className="mt-4 w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-indigo-500 h-full rounded-full transition-all duration-1000"
              style={{ width: `${(health.trustScore / 1000) * 100}%` }}
            />
          </div>
        </div>

        {/* Funding Readiness */}
        <div className="bg-slate-950 p-5 rounded-2xl border-l-4 border-emerald-500 border-slate-800 relative overflow-hidden">
          <div className="flex items-center gap-2.5 mb-2.5">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <h3 className="text-xxs font-mono font-bold text-slate-400 uppercase tracking-wider">Funding Readiness</h3>
          </div>
          <div className="text-3xl font-black text-slate-100">
            {health.fundingScore}<span className="text-slate-600 text-xs font-normal">%</span>
          </div>
          <div className="mt-1 text-xxs text-slate-400 font-sans">
            {health.fundingStatus}
          </div>
          <div className="mt-4 w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-emerald-500 h-full rounded-full transition-all duration-1000"
              style={{ width: `${health.fundingScore}%` }}
            />
          </div>
        </div>

        {/* Compliance Score */}
        <div className="bg-slate-950 p-5 rounded-2xl border-l-4 border-purple-500 border-slate-800 relative overflow-hidden">
          <div className="flex items-center gap-2.5 mb-2.5">
            <FileCheck className="w-5 h-5 text-purple-400" />
            <h3 className="text-xxs font-mono font-bold text-slate-400 uppercase tracking-wider">Compliance Score</h3>
          </div>
          <div className="text-3xl font-black text-slate-100">
            {health.complianceScore}<span className="text-slate-600 text-xs font-normal">%</span>
          </div>
          <div className="mt-1 text-xxs text-slate-400 font-sans">
            Documents: {health.complianceItems}
          </div>
          <div className="mt-4 w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-purple-500 h-full rounded-full transition-all duration-1000"
              style={{ width: `${health.complianceScore}%` }}
            />
          </div>
        </div>

        {/* Growth Opportunities */}
        <div className="bg-slate-950 p-5 rounded-2xl border-l-4 border-amber-500 border-slate-800 relative overflow-hidden">
          <div className="flex items-center gap-2.5 mb-2.5">
            <Zap className="w-5 h-5 text-amber-400" />
            <h3 className="text-xxs font-mono font-bold text-slate-400 uppercase tracking-wider">Growth Triggers</h3>
          </div>
          <div className="text-3xl font-black text-slate-100">
            {health.opportunities}<span className="text-slate-600 text-xs font-normal"> active</span>
          </div>
          <div className="mt-1 text-xxs text-slate-400 font-sans">
            {health.actions}
          </div>
          <div className="mt-4 w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-amber-500 h-full rounded-full transition-all duration-1000"
              style={{ width: `${(health.opportunities / 5) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Missing Documents Checkbox List */}
      {health.missingDocuments && health.missingDocuments.length > 0 && (
        <div className="mt-5 bg-amber-500/10 rounded-2xl p-5 border border-amber-500/20">
          <h3 className="font-bold text-xs text-amber-400 uppercase font-mono tracking-wider mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" /> Outstanding Verification Checkpoints
          </h3>
          <ul className="space-y-2">
            {health.missingDocuments.map((doc: string, i: number) => (
              <li key={i} className="flex items-center gap-2.5 text-xs text-slate-300">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                <span>{doc}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Recommendations */}
      {health.recommendations && health.recommendations.length > 0 && (
        <div className="mt-4 bg-indigo-500/10 rounded-2xl p-5 border border-indigo-500/20">
          <h3 className="font-bold text-xs text-indigo-400 uppercase font-mono tracking-wider mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" /> Strategic Next Actions
          </h3>
          <ul className="space-y-2.5">
            {health.recommendations.map((rec: string, i: number) => (
              <li key={i} className="flex gap-2 text-xs text-slate-300 leading-relaxed items-start">
                <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 p-4.5 bg-slate-950/60 rounded-xl text-center sm:text-left border border-slate-800">
        <div className="space-y-1">
          <p className="text-[10px] font-mono text-slate-500">
            * Calculated in real-time from your business's own verification records.
          </p>
          <button
            onClick={async () => {
              setDownloading(true);
              setDownloadError(null);
              try {
                const blob = await BeautifulReportGenerator.generateTrustPassport({
                  id: businessId,
                  name: user?.businessName,
                  owner: user?.name,
                  trustScore: health.trustScore
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `smme411-trust-passport-${businessId}.pdf`;
                a.click();
                URL.revokeObjectURL(url);
              } catch (err: any) {
                setDownloadError(err.message || 'Could not generate the Trust Passport PDF.');
              } finally {
                setDownloading(false);
              }
            }}
            disabled={downloading}
            className="mt-2 text-xxs bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold uppercase tracking-wider px-4.5 py-2 rounded-xl flex items-center gap-1.5 transition active:scale-95 cursor-pointer shadow disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {downloading ? <Loader2 className="w-3.5 h-3.5 text-white animate-spin" /> : <Download className="w-3.5 h-3.5 text-white" />}
            <span>{downloading ? 'Generating...' : 'Download Business Passport (PDF)'}</span>
          </button>
          {downloadError && (
            <p className="text-[10px] text-rose-400 mt-1">{downloadError}</p>
          )}
        </div>
        
        <button 
          id="btn-health-check-refresh"
          onClick={fetchHealthCheck}
          className="text-xxs font-mono font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer bg-transparent border-0"
        >
          <span>Recalculate values</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
