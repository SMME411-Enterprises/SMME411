import React, { useState, useEffect } from 'react';
import { ShieldCheck, Lock, Mail, Key, Eye, EyeOff, AlertCircle, LogOut, Radio } from 'lucide-react';
import { supabase } from '../../lib/db/supabase';

export interface FieldAgentSession {
  id: string;
  email: string;
  role: 'agent' | 'admin';
  fullName: string;
}

// Mirrors BackendAccessGuard.tsx's pattern for admin routes: the client-side
// gate only decides what to *show*, since backend/routes/business.js's
// POST /register independently re-checks profiles.role via
// requireFieldAgentRole -- but before this, /agent/* had no gate at all,
// and every write it made was attributed to a hardcoded "Officer Gugulethu"
// placeholder rather than a real signed-in person.
async function resolveAgentSession(userId: string, email: string | undefined): Promise<FieldAgentSession | null> {
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', userId)
    .maybeSingle();

  if (!profile || (profile.role !== 'agent' && profile.role !== 'admin')) {
    return null;
  }

  return {
    id: userId,
    email: email || '',
    role: profile.role,
    fullName: profile.full_name || email || 'Field Agent'
  };
}

interface FieldAgentAccessGuardProps {
  children: (session: FieldAgentSession, onLogout: () => void) => React.ReactNode;
}

export const FieldAgentAccessGuard: React.FC<FieldAgentAccessGuardProps> = ({ children }) => {
  const [session, setSession] = useState<FieldAgentSession | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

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
          const resolved = await resolveAgentSession(user.id, user.email);
          if (!cancelled) setSession(resolved);
        }
      } catch (err) {
        console.warn('Failed to resolve existing field agent session', err);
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
      setErrorMsg('Please enter your field agent email and password.');
      return;
    }

    if (typeof supabase?.auth?.signInWithPassword !== 'function') {
      setErrorMsg('Field agent access requires a configured Supabase project.');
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

      const resolved = await resolveAgentSession(data.user.id, data.user.email);
      if (!resolved) {
        setErrorMsg('This account does not have field agent access. Contact your SMME411 coordinator to be added.');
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
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center py-12 px-4 sm:px-6 font-sans selection:bg-emerald-500 selection:text-slate-950">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 via-emerald-400 to-indigo-600 p-0.5 shadow-xl shadow-emerald-500/10">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <Radio className="w-7 h-7 text-emerald-400" />
              </div>
            </div>
            <div className="text-left">
              <h1 className="text-xl font-black tracking-tight text-slate-100 font-mono uppercase">
                SMME411 <span className="text-emerald-400 font-sans">Field Agent App</span>
              </h1>
              <p className="text-xs text-slate-400 font-mono">Officer Sign-In Required</p>
            </div>
          </div>

          <div className="mt-6 bg-slate-900/90 border border-slate-800/80 backdrop-blur-xl rounded-2xl shadow-2xl p-6 text-left space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
                  Field Ops Identity Required
                </span>
              </div>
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

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Agent Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="agent@smme411.co.za"
                    autoComplete="username"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono transition-all"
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
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-10 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono transition-all"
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
                className="w-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-500 hover:from-emerald-400 hover:to-emerald-300 text-slate-950 font-bold text-sm rounded-xl py-3 px-4 shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer font-mono uppercase tracking-wider disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-slate-950" />
                    <span>Sign In To Field App</span>
                  </>
                )}
              </button>
            </form>

            <p className="text-[10px] font-mono text-slate-500 text-center leading-relaxed">
              Field agent access is granted by an SMME411 coordinator, not chosen at sign-up. If you don't have an account yet, contact your coordinator.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children(session, handleLogout)}</>;
};

export default FieldAgentAccessGuard;
