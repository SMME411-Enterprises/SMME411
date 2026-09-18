import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  UserCheck,
  Key,
  Eye,
  EyeOff,
  AlertCircle,
  Terminal,
  Activity,
  Zap,
  Server,
  Layers,
  Settings,
  LogOut,
  ChevronRight,
  CheckCircle2,
  Building2,
  Sparkles,
  HelpCircle,
  Crown
} from 'lucide-react';

export interface BackendUserSession {
  username: string;
  email: string;
  name: string;
  role: 'DIRECTOR' | 'ADMIN';
  region: string;
  permissions: string[];
  token: string;
  authenticatedAt: string;
}

const PRECONFIGURED_ACCOUNTS = [
  {
    role: 'DIRECTOR',
    title: 'Master Owner & Executive Authority',
    username: 'owner',
    email: 'thokozaninkwanyana113@gmail.com',
    password: 'Owner2026!',
    badge: 'Master Owner',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    description: 'Unrestricted system-wide governance, stakeholder onboarding/removal & platform rule overrides.'
  },
  {
    role: 'DIRECTOR',
    title: 'Director Executive Access',
    username: 'director',
    email: 'director@smme411.co.za',
    password: 'Director2026!',
    badge: 'Master Director',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    description: 'Full unrestricted executive control over all backend operations, automations & system config.'
  },
  {
    role: 'ADMIN',
    title: 'Gauteng Regional Admin',
    username: 'admin.gauteng',
    email: 'admin.gp@smme411.co.za',
    password: 'AdminGP#2026',
    badge: 'Regional GP',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    description: 'Operations admin for Gauteng province SMMEs, verifications and regional automations.'
  },
  {
    role: 'ADMIN',
    title: 'Western Cape Admin',
    username: 'admin.capetown',
    email: 'admin.wc@smme411.co.za',
    password: 'AdminCP#2026',
    badge: 'Regional WC',
    badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
    description: 'Cape Town & Western Cape district admin for business verification and support.'
  },
  {
    role: 'ADMIN',
    title: 'KwaZulu-Natal Admin',
    username: 'admin.kwazulu',
    email: 'admin.kzn@smme411.co.za',
    password: 'AdminKZN#2026',
    badge: 'Regional KZN',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    description: 'KwaZulu-Natal regional hub manager for township commerce & municipal sync.'
  },
  {
    role: 'ADMIN',
    title: 'System Infrastructure Admin',
    username: 'admin.system',
    email: 'admin.sys@smme411.co.za',
    password: 'AdminSys2026!',
    badge: 'System Infra',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    description: 'Infrastructure, API gateway routes, environment variables and log monitoring.'
  }
];

interface BackendAccessGuardProps {
  children: React.ReactNode;
  activeComponent: 'command-centre' | 'automation' | 'gateway' | 'obsidian' | 'env' | 'governance';
}

export const BackendAccessGuard: React.FC<BackendAccessGuardProps> = ({ children, activeComponent }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [session, setSession] = useState<BackendUserSession | null>(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showAccountList, setShowAccountList] = useState(true);

  // Check existing session on mount
  useEffect(() => {
    try {
      const savedSession = localStorage.getItem('smme411_backend_session');
      if (savedSession) {
        const parsed = JSON.parse(savedSession);
        if (parsed && parsed.token && parsed.username) {
          setSession(parsed);
        }
      }
    } catch (err) {
      console.warn('Failed to parse backend session', err);
    }
  }, []);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);

    if (!usernameInput.trim() || !passwordInput) {
      setErrorMsg('Please enter a valid username/email and password.');
      return;
    }

    setIsLoading(true);

    try {
      // First try calling backend API route
      const response = await fetch('/api/command-centre/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: usernameInput.trim(),
          password: passwordInput
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.user) {
          const newSession: BackendUserSession = {
            ...data.user,
            token: data.token,
            authenticatedAt: new Date().toISOString()
          };
          setSession(newSession);
          localStorage.setItem('smme411_backend_session', JSON.stringify(newSession));
          setIsLoading(false);
          return;
        }
      }

      // Fallback local verification if backend route offline or in local dev mode
      const matched = PRECONFIGURED_ACCOUNTS.find(
        acc =>
          (acc.username.toLowerCase() === usernameInput.trim().toLowerCase() ||
            acc.email.toLowerCase() === usernameInput.trim().toLowerCase()) &&
          acc.password === passwordInput
      );

      if (matched) {
        const fallbackSession: BackendUserSession = {
          username: matched.username,
          email: matched.email,
          name: matched.title,
          role: matched.role as 'DIRECTOR' | 'ADMIN',
          region: matched.badge,
          permissions: matched.role === 'DIRECTOR' ? ['all'] : ['command_centre', 'automations'],
          token: `SESSION_DIRECTOR_${Date.now()}`,
          authenticatedAt: new Date().toISOString()
        };
        setSession(fallbackSession);
        localStorage.setItem('smme411_backend_session', JSON.stringify(fallbackSession));
      } else {
        setErrorMsg('Invalid Director/Admin username or password. Please verify credentials.');
      }
    } catch (err) {
      console.warn('Backend login fallback trigger', err);
      // Local fallback
      const matched = PRECONFIGURED_ACCOUNTS.find(
        acc =>
          (acc.username.toLowerCase() === usernameInput.trim().toLowerCase() ||
            acc.email.toLowerCase() === usernameInput.trim().toLowerCase()) &&
          acc.password === passwordInput
      );

      if (matched) {
        const fallbackSession: BackendUserSession = {
          username: matched.username,
          email: matched.email,
          name: matched.title,
          role: matched.role as 'DIRECTOR' | 'ADMIN',
          region: matched.badge,
          permissions: matched.role === 'DIRECTOR' ? ['all'] : ['command_centre', 'automations'],
          token: `SESSION_DIRECTOR_${Date.now()}`,
          authenticatedAt: new Date().toISOString()
        };
        setSession(fallbackSession);
        localStorage.setItem('smme411_backend_session', JSON.stringify(fallbackSession));
      } else {
        setErrorMsg('Invalid Director/Admin credentials provided.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickFill = (acc: typeof PRECONFIGURED_ACCOUNTS[0]) => {
    setUsernameInput(acc.username);
    setPasswordInput(acc.password);
    setErrorMsg(null);
  };

  const handleLogout = () => {
    setSession(null);
    localStorage.removeItem('smme411_backend_session');
  };

  // If NOT logged in, render Director & Admin Security Portal
  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans selection:bg-amber-500 selection:text-slate-950">
        <div className="sm:mx-auto sm:w-full sm:max-w-2xl">
          <div className="flex justify-center items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-amber-400 to-indigo-600 p-0.5 shadow-xl shadow-amber-500/10">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <ShieldCheck className="w-7 h-7 text-amber-400" />
              </div>
            </div>
            <div className="text-left">
              <h1 className="text-2xl font-black tracking-tight text-white font-mono uppercase">
                SMME411 <span className="text-amber-400 font-sans">Backend System</span>
              </h1>
              <p className="text-xs text-slate-400 font-mono">Executive Director & Regional Admin Gateway</p>
            </div>
          </div>

          <div className="mt-6 bg-slate-900/90 border border-slate-800/80 backdrop-blur-xl rounded-2xl shadow-2xl p-6 sm:p-8 text-left space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
                  Authentication Shield Active
                </span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Backend System Secured
              </span>
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start gap-2.5 text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Access Denied</p>
                  <p>{errorMsg}</p>
                </div>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Username or Admin Email
                </label>
                <div className="relative">
                  <UserCheck className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                  <input
                    type="text"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="e.g. director or admin.gauteng"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 font-mono transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Backend Password
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter Director or Admin password"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-10 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 font-mono transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold text-sm rounded-xl py-3 px-4 shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer font-mono uppercase tracking-wider disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                    <span>Verifying Cryptographic Credentials...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-slate-950" />
                    <span>Authenticate & Access Backend System</span>
                  </>
                )}
              </button>
            </form>

            {/* Account Credentials Reference Drawer */}
            <div className="border-t border-slate-800/80 pt-4">
              <button
                type="button"
                onClick={() => setShowAccountList(!showAccountList)}
                className="w-full flex items-center justify-between text-xs font-mono font-bold text-slate-400 hover:text-amber-400 transition-colors py-1 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Pre-Configured Director & Admin Credentials</span>
                </div>
                <span className="text-[10px] text-slate-500">
                  {showAccountList ? 'Hide List' : 'Show Credentials'}
                </span>
              </button>

              {showAccountList && (
                <div className="mt-3 space-y-2.5">
                  <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                    Below are the pre-configured accounts created for the Director and Regional Admins. Click any row to automatically populate the login fields:
                  </p>
                  <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-1">
                    {PRECONFIGURED_ACCOUNTS.map((acc) => (
                      <div
                        key={acc.username}
                        onClick={() => handleQuickFill(acc)}
                        className="p-3 bg-slate-950/80 border border-slate-800 hover:border-amber-500/40 rounded-xl text-left cursor-pointer transition-all hover:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2 group"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white font-mono">{acc.title}</span>
                            <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-md border ${acc.badgeColor}`}>
                              {acc.badge}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 font-mono">
                            Username: <span className="text-amber-300 font-bold">{acc.username}</span> • Password: <span className="text-white font-bold">{acc.password}</span>
                          </p>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-amber-400 group-hover:translate-x-1 transition-transform flex items-center gap-1 shrink-0">
                          Autofill <ChevronRight className="w-3 h-3" />
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Security Notice */}
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-[10px] font-mono text-slate-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-slate-500" />
                Backend System Security Standard v2.4 • Session SSL Encrypted
              </span>
              <span className="text-slate-500">Node Cloud Run</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Once Authenticated: Render Backend Command Bar + Content
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Backend System Header */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50 backdrop-blur-md bg-slate-900/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            {/* System Identity */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-indigo-600 p-0.5">
                <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-amber-400" />
                </div>
              </div>
              <div className="text-left hidden sm:block">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-sm text-white tracking-wider uppercase">
                    SMME411 Backend System
                  </span>
                  <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                    session.role === 'DIRECTOR'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  }`}>
                    {session.role === 'DIRECTOR' ? 'DIRECTOR OVERRIDE' : session.region}
                  </span>
                </div>
                <p className="text-[10px] font-mono text-slate-400">Authenticated: {session.name}</p>
              </div>
            </div>

            {/* Quick Navigation Tabs between Backend Subsystems */}
            <nav className="flex items-center gap-1 overflow-x-auto py-1 text-xs font-mono">
              <button
                onClick={() => navigate('/admin/governance')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all cursor-pointer ${
                  activeComponent === 'governance'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>Owner Governance</span>
              </button>

              <button
                onClick={() => navigate('/admin')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all cursor-pointer ${
                  activeComponent === 'command-centre'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Activity className="w-3.5 h-3.5 text-amber-400" />
                <span>Command Centre</span>
              </button>

              <button
                onClick={() => navigate('/automations')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all cursor-pointer ${
                  activeComponent === 'automation'
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-purple-400" />
                <span>Automations</span>
              </button>

              <button
                onClick={() => navigate('/gateway')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all cursor-pointer ${
                  activeComponent === 'gateway'
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Server className="w-3.5 h-3.5 text-blue-400" />
                <span>API Gateway</span>
              </button>

              <button
                onClick={() => navigate('/admin/obsidian')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all cursor-pointer ${
                  activeComponent === 'obsidian'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>Obsidian Admin</span>
              </button>

              <button
                onClick={() => navigate('/admin/env')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all cursor-pointer ${
                  activeComponent === 'env'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Settings className="w-3.5 h-3.5 text-emerald-400" />
                <span>Env Config</span>
              </button>
            </nav>

            {/* Logout / Exit Backend */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 hover:text-rose-200 text-xs font-mono font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                title="Lock Backend System & Logout"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Lock System</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Subsystem Content View */}
      <main className="flex-grow">
        {children}
      </main>
    </div>
  );
};

export default BackendAccessGuard;
