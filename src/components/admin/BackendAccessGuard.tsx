import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Mail,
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
  Crown,
  Wrench
} from 'lucide-react';
import { supabase } from '../../lib/db/supabase';

export interface BackendUserSession {
  id: string;
  email: string;
  role: 'admin';
  authenticatedAt: string;
}

interface BackendAccessGuardProps {
  children: React.ReactNode;
  activeComponent: 'command-centre' | 'automation' | 'gateway' | 'obsidian' | 'env' | 'governance' | 'ops-console';
}

// Looks up the signed-in Supabase user's profiles.role and, if it's
// 'admin', builds the backend session; otherwise signs them out (a valid
// Supabase login does not by itself grant backend access -- see
// supabase/migrations/007_auth_profiles.sql, where role can only be
// elevated out-of-band with the service role).
async function resolveAdminSession(userId: string, email: string | undefined): Promise<BackendUserSession | null> {
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();

  if (!profile || profile.role !== 'admin') {
    return null;
  }

  return {
    id: userId,
    email: email || '',
    role: 'admin',
    authenticatedAt: new Date().toISOString()
  };
}

export const BackendAccessGuard: React.FC<BackendAccessGuardProps> = ({ children, activeComponent }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [session, setSession] = useState<BackendUserSession | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check for an existing Supabase session on mount, and keep in sync with
  // sign-outs/sign-ins that happen elsewhere in the app.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        if (typeof supabase?.auth?.getSession !== 'function') {
          if (!cancelled) setCheckingSession(false);
          return;
        }
        const { data } = await supabase.auth.getSession();
        const user = data?.session?.user;
        if (user) {
          const resolved = await resolveAdminSession(user.id, user.email);
          if (!cancelled) setSession(resolved);
        }
      } catch (err) {
        console.warn('Failed to resolve existing backend session', err);
      } finally {
        if (!cancelled) setCheckingSession(false);
      }
    })();

    if (typeof supabase?.auth?.onAuthStateChange === 'function') {
      const { data: listener } = supabase.auth.onAuthStateChange((_event: string, authSession: any) => {
        if (!authSession?.user) {
          setSession(null);
        }
      });
      return () => {
        cancelled = true;
        listener?.subscription?.unsubscribe?.();
      };
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);

    if (!emailInput.trim() || !passwordInput) {
      setErrorMsg('Please enter your admin email and password.');
      return;
    }

    if (typeof supabase?.auth?.signInWithPassword !== 'function') {
      setErrorMsg('Backend access requires a configured Supabase project.');
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailInput.trim(),
        password: passwordInput
      });

      if (error || !data?.user) {
        setErrorMsg('Invalid email or password.');
        return;
      }

      const resolved = await resolveAdminSession(data.user.id, data.user.email);
      if (!resolved) {
        setErrorMsg('This account does not have admin access to the backend system.');
        await supabase.auth.signOut();
        return;
      }

      setSession(resolved);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Sign-in failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (typeof supabase?.auth?.signOut === 'function') {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.warn('Sign-out failed', err);
    }
    setSession(null);
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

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
              <h1 className="text-2xl font-black tracking-tight text-slate-100 font-mono uppercase">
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
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="you@smme411.co.za"
                    autoComplete="username"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 font-mono transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter your Supabase account password"
                    autoComplete="current-password"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-10 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 font-mono transition-all"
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
                  <span className="font-mono font-black text-sm text-slate-100 tracking-wider uppercase">
                    SMME411 Backend System
                  </span>
                  <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border bg-emerald-500/20 text-emerald-300 border-emerald-500/40">
                    ADMIN
                  </span>
                </div>
                <p className="text-[10px] font-mono text-slate-400">Authenticated: {session.email}</p>
              </div>
            </div>

            {/* Quick Navigation Tabs between Backend Subsystems */}
            <nav className="flex items-center gap-1 overflow-x-auto py-1 text-xs font-mono">
              <button
                onClick={() => navigate('/admin/governance')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all cursor-pointer ${
                  activeComponent === 'governance'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`}
              >
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>Owner Governance</span>
              </button>

              <button
                onClick={() => navigate('/admin/ops-console')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all cursor-pointer ${
                  activeComponent === 'ops-console'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`}
              >
                <Wrench className="w-3.5 h-3.5 text-rose-400" />
                <span>Ops Console</span>
              </button>

              <button
                onClick={() => navigate('/admin')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition-all cursor-pointer ${
                  activeComponent === 'command-centre'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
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
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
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
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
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
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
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
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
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
