// src/components/onboarding/PathSelection.tsx
import React, { useState } from 'react';
import { GoogleOAuthButton } from '@components/auth/GoogleOAuthButton';
import { 
  ShieldCheck, 
  HelpCircle, 
  ArrowRight, 
  Sparkles, 
  Users, 
  Coins, 
  Briefcase, 
  Shield, 
  CheckCircle,
  Building2,
  Mail,
  Lock,
  Building
} from 'lucide-react';
import { useAuth } from '../../lib/AuthContext';
import { useNavigate } from 'react-router-dom';

interface PathSelectionProps {
  onSelectPath: (path: 'spaza' | 'small_business') => void;
  currentPath?: 'spaza' | 'small_business' | null;
  onGoogleSignUp?: () => void;
}

type OnboardingRole = 'user' | 'stakeholder' | 'admin';

export function PathSelection({ onSelectPath, currentPath, onGoogleSignUp }: PathSelectionProps) {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<OnboardingRole>('user');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Stakeholder form states
  const [stakeholderType, setStakeholderType] = useState<'investor' | 'agent' | 'supplier'>('investor');
  const [shName, setShName] = useState('');
  const [shEmail, setShEmail] = useState('');
  const [shOrg, setShOrg] = useState('');

  // Admin form states
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPasskey, setAdminPasskey] = useState('');

  const handleStakeholderSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shName || !shEmail || !shOrg) {
      setErrorMsg('Please fill in all the required fields.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      // Register with AuthContext (role depends on choice, map to 'investor' or 'municipal')
      const finalRole = stakeholderType === 'investor' ? 'investor' : 'municipal';
      const success = await register(shName, shEmail, finalRole, shOrg);
      
      if (success) {
        setSuccessMsg(`Account created for ${shName} (${shOrg})! Redirecting to your stakeholder panel...`);
        setTimeout(() => {
          if (stakeholderType === 'investor') {
            navigate('/funder');
          } else if (stakeholderType === 'agent') {
            navigate('/agent');
          } else {
            // Supplier
            navigate('/?tab=partners');
          }
          // Refresh page or trigger callback
          window.location.reload();
        }, 1500);
      } else {
        setErrorMsg('Sign up failed. Please try again.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during registration.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminName || !adminEmail || !adminPasskey) {
      setErrorMsg('Please fill in all the required fields.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      // Register with admin role
      const success = await register(adminName, adminEmail, 'admin', 'SMME411 Command Node');
      if (success) {
        setSuccessMsg(`Welcome, Commander ${adminName}! Initializing administrative console clearance...`);
        setTimeout(() => {
          navigate('/admin');
          window.location.reload();
        }, 1500);
      } else {
        setErrorMsg('Admin registration failed.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during registration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-850 rounded-3xl p-6 lg:p-8 space-y-8" id="path-selection-wizard">
      
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950 border border-slate-800 text-[10px] font-mono font-bold text-sky-400">
          <Sparkles className="w-3.5 h-3.5" />
          ECOSYSTEM ONBOARDING v2.0
        </div>
        <h1 className="text-2xl font-black text-white tracking-tight">Access SMME411 Township Network</h1>
        <p className="text-xxs text-slate-400 max-w-lg mx-auto leading-relaxed">
          Select your relationship with the township business ecosystem. Get tailored workflows, financial tracking, compliance vaults, or global administrative clearance.
        </p>
      </div>

      {/* Role Selection Tabs */}
      <div className="grid grid-cols-3 gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-850" id="onboarding-role-selector-tabs">
        <button
          type="button"
          onClick={() => { setActiveTab('user'); setErrorMsg(''); setSuccessMsg(''); }}
          className={`py-2.5 px-2 rounded-xl text-xxs font-mono font-black uppercase transition-all flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'user'
              ? 'bg-indigo-600 text-white shadow shadow-indigo-650/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          <span className="text-xs">🏪</span>
          <span>SMME / Spaza</span>
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('stakeholder'); setErrorMsg(''); setSuccessMsg(''); }}
          className={`py-2.5 px-2 rounded-xl text-xxs font-mono font-black uppercase transition-all flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'stakeholder'
              ? 'bg-indigo-600 text-white shadow shadow-indigo-650/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          <span className="text-xs">🤝</span>
          <span>Stakeholder</span>
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('admin'); setErrorMsg(''); setSuccessMsg(''); }}
          className={`py-2.5 px-2 rounded-xl text-xxs font-mono font-black uppercase transition-all flex flex-col sm:flex-row items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'admin'
              ? 'bg-indigo-600 text-white shadow shadow-indigo-650/30'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          <span className="text-xs">🛡️</span>
          <span>System Admin</span>
        </button>
      </div>

      {/* Alerts */}
      {errorMsg && (
        <div className="p-3.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xxs font-mono rounded-xl animate-shake">
          ⚠️ {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xxs font-mono rounded-xl animate-pulse">
          ✓ {successMsg}
        </div>
      )}

      {/* TAB 1: USER SIGN UP */}
      {activeTab === 'user' && (
        <div className="space-y-6" id="user-onboarding-grid">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* SPAZA PATH OPTION */}
            <div className={`bg-slate-950 border rounded-2xl p-6 relative flex flex-col justify-between space-y-5 transition-all duration-300 ${
              currentPath === 'spaza' 
                ? 'border-emerald-500 shadow-xl shadow-emerald-500/5 ring-1 ring-emerald-500' 
                : 'border-slate-850 hover:border-slate-750'
            }`}>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-2xl" role="img" aria-label="Spaza Shop">🏪</span>
                  <span className="text-[8px] bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-sky-400 font-mono font-black uppercase">
                    Informal / Retail
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-sm font-black text-white">Spaza Shop Owner</h2>
                  <p className="text-xxs text-slate-400 leading-normal">
                    I run a local spaza shop, informal street vending stall, or micro food distribution business.
                  </p>
                </div>

                <ul className="space-y-2 text-[10px] text-slate-350 font-mono">
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-400 font-bold shrink-0">✓</span>
                    <span>Formalize your business securely</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-400 font-bold shrink-0">✓</span>
                    <span>Access local group wholesale pricing</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-400 font-bold shrink-0">✓</span>
                    <span>Get revolving stock-up loans & grants</span>
                  </li>
                </ul>
              </div>

              <button 
                type="button"
                onClick={() => onSelectPath('spaza')}
                className={`w-full py-2.5 px-4 font-black text-xxs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  currentPath === 'spaza'
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white'
                }`}
              >
                Start Journey →
              </button>
            </div>

            {/* SMALL BUSINESS PATH OPTION */}
            <div className={`bg-slate-950 border rounded-2xl p-6 relative flex flex-col justify-between space-y-5 transition-all duration-300 ${
              currentPath === 'small_business' 
                ? 'border-blue-500 shadow-xl shadow-blue-500/5 ring-1 ring-blue-500' 
                : 'border-slate-850 hover:border-slate-755'
            }`}>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-2xl" role="img" aria-label="Small Business">🏢</span>
                  <span className="text-[8px] bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-indigo-400 font-mono font-black uppercase">
                    Registered Pty SRL
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-sm font-black text-white">Small Business Owner</h2>
                  <p className="text-xxs text-slate-400 leading-normal">
                    I run a registered PTY, cooperative, local service agency, or logistics company in South Africa.
                  </p>
                </div>

                <ul className="space-y-2 text-[10px] text-slate-350 font-mono">
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-400 font-bold shrink-0">✓</span>
                    <span>Access intelligent growth planners</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-400 font-bold shrink-0">✓</span>
                    <span>AI-powered cashflow insights</span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="text-emerald-400 font-bold shrink-0">✓</span>
                    <span>Scale commercial operations & SLAs</span>
                  </li>
                </ul>
              </div>

              <button 
                type="button"
                onClick={() => onSelectPath('small_business')}
                className={`w-full py-2.5 px-4 font-black text-xxs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  currentPath === 'small_business'
                    ? 'bg-blue-600 hover:bg-blue-500 text-white'
                    : 'bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white'
                }`}
              >
                Start Journey →
              </button>
            </div>
          </div>

          {onGoogleSignUp && (
            <div className="flex flex-col items-center justify-center pt-2 border-t border-slate-850/50 w-full max-w-sm mx-auto">
              <span className="text-[9px] uppercase font-mono tracking-widest font-bold text-slate-500 mb-3 text-center">Or Fast-Track Workspace Registration</span>
              <GoogleOAuthButton
                onSuccess={(user) => {
                  if (onGoogleSignUp) onGoogleSignUp();
                }}
                onError={(err) => {
                  console.error('Google OAuth error:', err);
                }}
                redirectTo="/?tab=compliance"
                label="Sign up instantly with Google"
                className="bg-white hover:bg-slate-50 text-slate-900 border border-slate-200"
              />
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STAKEHOLDER SIGN UP */}
      {activeTab === 'stakeholder' && (
        <form onSubmit={handleStakeholderSignUp} className="space-y-5 animate-fadeIn max-w-xl mx-auto" id="stakeholder-signup-form">
          <div className="space-y-1">
            <h3 className="text-sm font-black text-white uppercase font-mono text-center">Join as Ecosystem Stakeholder</h3>
            <p className="text-xxs text-slate-400 text-center">
              Invest in promising SMMEs, manage territorial spaza networks, or offer supply chain logistics.
            </p>
          </div>

          {/* Sub-role selector */}
          <div className="grid grid-cols-3 gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-850">
            <button
              type="button"
              onClick={() => setStakeholderType('investor')}
              className={`py-2 text-[9px] font-mono font-black uppercase rounded-lg transition-all ${
                stakeholderType === 'investor'
                  ? 'bg-indigo-650 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              💰 Funder / VC
            </button>
            <button
              type="button"
              onClick={() => setStakeholderType('agent')}
              className={`py-2 text-[9px] font-mono font-black uppercase rounded-lg transition-all ${
                stakeholderType === 'agent'
                  ? 'bg-indigo-650 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              🚩 Territory Agent
            </button>
            <button
              type="button"
              onClick={() => setStakeholderType('supplier')}
              className={`py-2 text-[9px] font-mono font-black uppercase rounded-lg transition-all ${
                stakeholderType === 'supplier'
                  ? 'bg-indigo-650 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              🚚 Bulk Supplier
            </button>
          </div>

          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase font-mono text-slate-400 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-indigo-400" /> Full Name
              </label>
              <input
                type="text"
                value={shName}
                onChange={e => setShName(e.target.value)}
                placeholder="e.g. Sarah Mendelson"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 outline-none transition-colors"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase font-mono text-slate-400 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-indigo-400" /> Email Address
              </label>
              <input
                type="email"
                value={shEmail}
                onChange={e => setShEmail(e.target.value)}
                placeholder="e.g. sarah.mendelson@ubuntu.org"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 outline-none transition-colors"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase font-mono text-slate-400 flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-indigo-400" /> Organization Name
              </label>
              <input
                type="text"
                value={shOrg}
                onChange={e => setShOrg(e.target.value)}
                placeholder="e.g. Ubuntu Venture Capital"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 outline-none transition-colors"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-5 mt-3 bg-gradient-to-r from-blue-600 to-indigo-650 hover:from-blue-500 hover:to-indigo-600 text-white font-mono font-black text-xxs uppercase tracking-wider rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Processing Registration...' : 'Complete Stakeholder Sign Up →'}
          </button>
        </form>
      )}

      {/* TAB 3: ADMIN SIGN UP */}
      {activeTab === 'admin' && (
        <form onSubmit={handleAdminSignUp} className="space-y-5 animate-fadeIn max-w-xl mx-auto" id="admin-signup-form">
          <div className="space-y-1">
            <h3 className="text-sm font-black text-white uppercase font-mono text-center">Register Administrative Command Node</h3>
            <p className="text-xxs text-slate-400 text-center">
              Request sysadmin credentials to monitor micro-transaction ledgers, manage live API integrations, and review compliance audits.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase font-mono text-slate-400 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-indigo-400" /> Operator Call Sign
              </label>
              <input
                type="text"
                value={adminName}
                onChange={e => setAdminName(e.target.value)}
                placeholder="e.g. Coach Thokozani (Director)"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 outline-none transition-colors"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase font-mono text-slate-400 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-indigo-400" /> Administrative Email
              </label>
              <input
                type="email"
                value={adminEmail}
                onChange={e => setAdminEmail(e.target.value)}
                placeholder="e.g. admin@smme411.biz"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 outline-none transition-colors"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase font-mono text-slate-400 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-indigo-400" /> Security Clearance Passkey
              </label>
              <input
                type="password"
                value={adminPasskey}
                onChange={e => setAdminPasskey(e.target.value)}
                placeholder="••••••••••••••••"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-600 outline-none transition-colors"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-5 mt-3 bg-gradient-to-r from-red-650 to-indigo-700 hover:from-red-600 hover:to-indigo-650 text-white font-mono font-black text-xxs uppercase tracking-wider rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Authorizing Operator...' : 'Authorize Admin Credentials →'}
          </button>
        </form>
      )}

      {/* FOOTER TIPS */}
      <div className="p-4 bg-slate-950/60 border border-slate-850 rounded-2xl space-y-2 text-xxs font-medium leading-relaxed">
        <p className="flex items-center gap-1.5 text-slate-200">
          <span className="text-sky-400">💡</span>
          <strong>Same platform. Same powerful tools. Dynamic routing.</strong>
        </p>
        <p className="text-slate-450 pl-5">
          Whichever pathway you select, you will retain absolute access to our Trust Score metrics, micro-funding tools, wholesale buying pools, and legal POPIA/corporate compliance services.
        </p>
      </div>

    </div>
  );
}
export default PathSelection;
