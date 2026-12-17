import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../ui/BackButton';
import { useAuth } from '../../lib/AuthContext';
import { 
  Shield, 
  Eye, 
  EyeOff, 
  Save, 
  CheckCircle, 
  AlertTriangle, 
  Info, 
  RefreshCw, 
  Layers, 
  Lock, 
  Unlock, 
  Database, 
  Cpu, 
  MessageSquare, 
  Sparkles, 
  Check, 
  AlertCircle,
  ArrowLeft,
  X
} from 'lucide-react';

interface EnvVar {
  key: string;
  value: string;
  isSecret: boolean;
  required: boolean;
  description: string;
  example: string;
  category: string;
  validated: boolean;
  isValid: boolean;
  validationMessage: string;
}

export default function EnvironmentConfig() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [variables, setVariables] = useState<EnvVar[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [validating, setValidating] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | null; message: string | null }>({ type: null, message: null });
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [writesDisabled, setWritesDisabled] = useState(false);
  const [writesDisabledReason, setWritesDisabledReason] = useState<string | null>(null);

  // Fetch variables from server
  const fetchVariables = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/env');
      const data = await res.json();
      if (data.success) {
        setVariables(data.variables);
        setWritesDisabled(!!data.writesDisabled);
        setWritesDisabledReason(data.writesDisabledReason || null);
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to fetch environment variables' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Error communicating with server' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchVariables();
    }
  }, [user]);

  // Handle local change of variable value
  const handleValueChange = (key: string, newValue: string) => {
    setVariables(prev => prev.map(v => {
      if (v.key === key) {
        return { ...v, value: newValue, validated: false };
      }
      return v;
    }));
  };

  // Toggle secret visibility
  const toggleSecretVisibility = (key: string) => {
    setVisibleSecrets(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Trigger server-side validation
  const validateConfiguration = async () => {
    setValidating(true);
    setFeedback({ type: null, message: null });
    try {
      const res = await fetch('/api/admin/env/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variables })
      });
      const data = await res.json();
      if (data.success) {
        const { results, errors, warnings } = data.result;
        
        // Update local variables with validation results
        setVariables(prev => prev.map(v => {
          const match = results.find((r: any) => r.key === v.key);
          if (match) {
            return {
              ...v,
              validated: true,
              isValid: match.isValid,
              validationMessage: match.message
            };
          }
          return v;
        }));

        if (errors.length > 0) {
          setFeedback({ 
            type: 'error', 
            message: `Validation failed with ${errors.length} fatal errors. Please check the required fields.` 
          });
        } else if (warnings.length > 0) {
          setFeedback({ 
            type: 'success', 
            message: `Validation passed with ${warnings.length} format warnings.` 
          });
        } else {
          setFeedback({ type: 'success', message: 'All environment variables validated successfully!' });
        }
      } else {
        setFeedback({ type: 'error', message: data.error || 'Validation request failed' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Validation request failed' });
    } finally {
      setValidating(false);
    }
  };

  // Save config back to the .env.local file
  const saveConfiguration = async () => {
    setSaving(true);
    setFeedback({ type: null, message: null });
    try {
      const res = await fetch('/api/admin/env', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variables })
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', message: 'Configuration written to .env.local and applied to this running process.' });
        // Refresh to pull back fresh process state
        await fetchVariables();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to save configuration' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to save configuration' });
    } finally {
      setSaving(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto my-12 bg-white rounded-3xl border border-rose-100 p-8 shadow-xl text-center space-y-5 animate-fade-in">
        <div className="w-14 h-14 bg-rose-50 rounded-2xl flex items-center justify-center mx-auto text-rose-500">
          <Shield className="w-7 h-7 animate-pulse" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-black text-slate-800">Administrative Vault Locked</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Administrative environment controls are strictly protected. You must log in using an account with <strong>admin</strong> privileges to access or modify backend parameters.
          </p>
        </div>
        <div className="bg-slate-50 p-4 rounded-2xl text-left border border-slate-100">
          <span className="text-[11px] font-mono text-slate-500 block">Current User State:</span>
          <span className="text-xs font-semibold text-slate-700 block mt-1">Identity: {user?.email || 'Guest / Unlogged'}</span>
          <span className="text-xs font-semibold text-slate-700 block">System Role: {user?.role || 'None'}</span>
        </div>
      </div>
    );
  }

  // Categories parsing
  const categories = ['all', ...Array.from(new Set(variables.map(v => v.category)))];

  // Filters variables
  const filteredVariables = variables.filter(v => {
    const matchesCategory = selectedCategory === 'all' || v.category === selectedCategory;
    const matchesSearch = v.key.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          v.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'database': return <Database className="w-4 h-4" />;
      case 'ai': return <Cpu className="w-4 h-4" />;
      case 'whatsapp': return <MessageSquare className="w-4 h-4" />;
      default: return <Layers className="w-4 h-4" />;
    }
  };

  const requiredCount = variables.filter(v => v.required).length;
  const configuredRequiredCount = variables.filter(v => v.required && v.value).length;
  const invalidCount = variables.filter(v => v.validated && !v.isValid).length;

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6 text-slate-800 animate-fade-in" id="env-config-portal">
      {/* Back and Close buttons */}
      <div className="flex justify-between items-center w-full mb-4 border-b border-slate-900 pb-4">
        <BackButton showClose showHome id="env-back-btn" />
      </div>

      {/* Top Banner Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-slate-900 to-indigo-950 p-6 rounded-3xl text-white shadow-lg border border-indigo-950">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/10 text-emerald-400 text-xxs font-mono uppercase px-2 py-0.5 rounded-full border border-emerald-500/20">
              ● Secure Vault Mode
            </span>
            <span className="text-xxs text-slate-400 font-mono">Workspace: SMME411 Live Config</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
            <Shield className="w-6 h-6 text-indigo-400" /> Environment Configurations
          </h2>
          <p className="text-xs text-slate-300 max-w-xl">
            Inspect, modify, and validate key integration variables bound to `.env.local` securely. All modifications synchronize process variables immediately on save.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 sm:gap-3 w-full md:w-auto">
          <button
            onClick={validateConfiguration}
            disabled={loading || validating}
            className="flex-1 sm:flex-initial bg-slate-800 hover:bg-slate-700 active:scale-95 disabled:opacity-50 text-slate-100 font-bold text-xs px-4 py-3 rounded-xl transition-all border border-slate-700 flex items-center justify-center gap-2"
          >
            {validating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-400" />}
            Validate Keys
          </button>
          
          <button
            onClick={saveConfiguration}
            disabled={loading || saving || writesDisabled}
            title={writesDisabled ? writesDisabledReason || 'Writes are disabled in this environment' : undefined}
            className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-500 active:scale-95 disabled:opacity-50 text-white font-black text-xs px-5 py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {writesDisabled ? 'Saving Disabled' : 'Save Configurations'}
          </button>
        </div>
      </div>

      {/* Read-only lock banner -- shown proactively on load, not only
          after a failed save attempt, so an admin knows up front this is
          a status page in this environment rather than discovering it on
          click. Every write attempt is still refused and audit-logged
          server-side regardless of this banner. */}
      {writesDisabled && (
        <div className="p-4 rounded-2xl border bg-amber-50 border-amber-200 text-amber-900 flex items-start gap-3">
          <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="text-xs font-bold block">Read-only in this environment</span>
            <p className="text-xs leading-relaxed">{writesDisabledReason}</p>
          </div>
        </div>
      )}

      {/* Alert Feedbacks */}
      {feedback.message && (
        <div className={`p-4 rounded-2xl border flex items-start gap-3 animate-fade-in ${
          feedback.type === 'error' 
            ? 'bg-rose-50 border-rose-200 text-rose-800' 
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          {feedback.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <span className="text-xs font-bold block">{feedback.type === 'error' ? 'Operational Alert' : 'System Notice'}</span>
            <p className="text-xs leading-relaxed">{feedback.message}</p>
          </div>
        </div>
      )}

      {/* Overview Analytics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-100 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
          <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-mono block uppercase">Total Registered</span>
            <strong className="text-lg font-mono text-slate-800">{variables.length} Variables</strong>
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            configuredRequiredCount === requiredCount ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
          }`}>
            {configuredRequiredCount === requiredCount ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-mono block uppercase">Required Parameters</span>
            <strong className="text-lg font-mono text-slate-800">{configuredRequiredCount} / {requiredCount} Active</strong>
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            invalidCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
          }`}>
            {invalidCount > 0 ? <AlertCircle className="w-5 h-5" /> : <Check className="w-5 h-5" />}
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-mono block uppercase">Validation Errors</span>
            <strong className="text-lg font-mono text-slate-800">{invalidCount} Failed Formats</strong>
          </div>
        </div>
      </div>

      {/* Main Configurations Console */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Column Navigation */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4">
            <span className="text-xs font-black uppercase tracking-wider text-slate-400 block font-mono">Filter Category</span>
            <nav className="flex flex-col gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wide transition-all flex items-center gap-2.5 ${
                    selectedCategory === cat 
                      ? 'bg-indigo-600 text-white shadow-sm' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {getCategoryIcon(cat)}
                  {cat === 'all' ? 'All Integrations' : cat}
                </button>
              ))}
            </nav>
          </div>

          <div className="bg-indigo-50/50 border border-indigo-100/50 rounded-2xl p-4 space-y-2 text-left">
            <h4 className="text-xs font-black text-indigo-950 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-indigo-500" /> Administrative Security
            </h4>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Updating variable values here writes physical parameters into <code className="bg-white px-1 py-0.5 rounded font-mono text-slate-800">.env.local</code>.
              Your secrets are never exposed on client-side routes without explicitly clicking the visibility icon.
            </p>
          </div>
        </div>

        {/* Right Column Core Fields Panel */}
        <div className="lg:col-span-3 space-y-4">
          {/* Filters Bar */}
          <div className="flex bg-white border border-slate-100 p-3 rounded-2xl shadow-sm gap-3">
            <input
              type="text"
              placeholder="Search variables by name or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-slate-50 border border-slate-100 px-4 py-2.5 rounded-xl text-xs outline-none focus:border-indigo-400 transition-all font-mono"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="text-xs text-slate-400 hover:text-slate-600 font-bold px-2"
              >
                Clear
              </button>
            )}
          </div>

          {/* Loader State */}
          {loading ? (
            <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-3">
              <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
              <span className="text-xs text-slate-500 font-mono">Opening Administrative Environment Vault...</span>
            </div>
          ) : filteredVariables.length === 0 ? (
            <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center text-slate-500 space-y-2">
              <AlertCircle className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-xs font-bold uppercase font-mono tracking-wide">No variables match filter criteria</p>
              <p className="text-xxs text-slate-400">Try choosing a different category or clearing the search query.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredVariables.map((v) => (
                <div 
                  key={v.key}
                  className={`bg-white border rounded-3xl p-5 shadow-sm transition-all flex flex-col gap-4 ${
                    v.required && !v.value 
                      ? 'border-amber-100 bg-amber-50/10' 
                      : v.validated && !v.isValid 
                        ? 'border-rose-100 bg-rose-50/5' 
                        : 'border-slate-100'
                  }`}
                >
                  {/* Title and metadata */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-50 pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center flex-wrap gap-2">
                        <strong className="text-xs sm:text-sm font-mono tracking-tight text-slate-800 break-all">{v.key}</strong>
                        {v.required ? (
                          <span className="bg-rose-50 border border-rose-100 text-rose-600 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full font-mono">
                            Required
                          </span>
                        ) : (
                          <span className="bg-slate-50 border border-slate-100 text-slate-500 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full font-mono">
                            Optional
                          </span>
                        )}
                        <span className="bg-indigo-50 text-indigo-600 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full font-mono">
                          {v.category}
                        </span>
                      </div>
                      <p className="text-xxs text-slate-500 leading-relaxed">{v.description}</p>
                    </div>

                    {/* Status badges */}
                    <div className="flex items-center gap-1.5">
                      {v.value ? (
                        v.validated ? (
                          v.isValid ? (
                            <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-1 rounded-xl flex items-center gap-1">
                              <Check className="w-3 h-3" /> Valid format
                            </span>
                          ) : (
                            <span className="bg-rose-50 border border-rose-100 text-rose-700 text-[10px] font-bold px-2 py-1 rounded-xl flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 animate-bounce" /> Invalid format
                            </span>
                          )
                        ) : (
                          <span className="bg-slate-50 text-slate-500 text-[10px] font-medium px-2 py-1 rounded-xl">
                            Unvalidated value
                          </span>
                        )
                      ) : (
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-xl ${
                          v.required ? 'bg-amber-50 text-amber-700 border border-amber-100' : 'bg-slate-100 text-slate-400'
                        }`}>
                          {v.required ? 'Missing Required Key' : 'Unconfigured'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Input and control handles */}
                  <div className="flex flex-col gap-2">
                    <div className="flex bg-slate-50 border border-slate-100 rounded-xl overflow-hidden shadow-inner relative">
                      <div className="absolute left-3 top-3.5 text-slate-400">
                        {v.isSecret ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                      </div>
                      <input
                        type={v.isSecret && !visibleSecrets[v.key] ? 'password' : 'text'}
                        value={v.value}
                        onChange={(e) => handleValueChange(v.key, e.target.value)}
                        placeholder={`Example: ${v.example}`}
                        className="w-full bg-transparent pl-9 pr-12 py-3 text-xs outline-none font-mono text-slate-800 focus:bg-white transition-all"
                      />
                      {v.isSecret && (
                        <button
                          type="button"
                          onClick={() => toggleSecretVisibility(v.key)}
                          className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-600 transition-all"
                          title={visibleSecrets[v.key] ? 'Hide Secret Key' : 'View Secret Key'}
                        >
                          {visibleSecrets[v.key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      )}
                    </div>

                    {/* Format constraints feedback message */}
                    {v.validationMessage && (
                      <span className={`text-[10px] flex items-center gap-1 font-mono ${
                        v.isValid ? 'text-emerald-600' : 'text-rose-600'
                      }`}>
                        <Info className="w-3.5 h-3.5 shrink-0" /> {v.validationMessage}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
