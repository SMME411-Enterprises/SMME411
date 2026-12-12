import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from './db/supabase';
import { api } from './api/APIClient';
import { User } from '../types';

// Fire-and-forget: the backend endpoint is idempotent (profiles.
// welcome_email_sent_at, see supabase/migrations/449_profile_welcome_email_
// tracking.sql) and no-ops for a non-trader role or an already-sent
// account, so calling it on every SIGNED_IN event (not just the very first
// one) is the simplest way to also cover sign-up with email confirmation
// enabled -- the first real session for that account only appears once the
// confirmation link is clicked, which surfaces here, not in register().
function triggerWelcomeEmail() {
  api.post('/business/welcome-email', {}).catch((err) => {
    console.warn('Welcome email trigger failed', err);
  });
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  // Role is deliberately not a parameter: every new account starts as
  // 'trader' (supabase/migrations/007_auth_profiles.sql's handle_new_user
  // trigger enforces this server-side regardless of what a client sends).
  // Elevating to investor/municipal/admin is an out-of-band action, the
  // same as it is for backend/admin access -- see
  // src/components/admin/BackendAccessGuard.tsx. This used to accept a
  // client-chosen role and self-assign it locally with no server check at
  // all, including 'admin'.
  register: (name: string, email: string, password: string, businessName?: string, industry?: string) => Promise<{ success: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function resolveUser(authUser: { id: string; email?: string | null }): Promise<User> {
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name, business_name, phone')
    .eq('id', authUser.id)
    .maybeSingle();

  return {
    id: authUser.id,
    email: authUser.email || '',
    name: profile?.full_name || authUser.email || 'Trader',
    role: (profile?.role as User['role']) || 'trader',
    businessName: profile?.business_name || undefined,
    phone: profile?.phone || undefined
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        if (typeof supabase?.auth?.getSession !== 'function') {
          if (!cancelled) setIsLoading(false);
          return;
        }
        const { data } = await supabase.auth.getSession();
        const authUser = data?.session?.user;
        if (authUser) {
          const resolved = await resolveUser(authUser);
          if (!cancelled) setUser(resolved);
        }
      } catch (err) {
        console.warn('Failed to restore session', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    if (typeof supabase?.auth?.onAuthStateChange === 'function') {
      // This used to only ever clear `user` (the sign-out case). A session
      // *appearing* here -- completing the Google OAuth redirect, clicking a
      // magic-link/email-confirmation link, or another tab signing in --
      // was silently ignored, so the app's own `user` state never reflected
      // those real, successful sign-ins.
      const { data: listener } = supabase.auth.onAuthStateChange((event: string, session: any) => {
        const authUser = session?.user;
        if (!authUser) {
          setUser(null);
          return;
        }
        resolveUser(authUser)
          .then((resolved) => {
            if (!cancelled) setUser(resolved);
            // Only a real sign-in action (password/OAuth login, a fresh
            // signUp() with confirmations off, or clicking the email
            // confirmation link) -- not 'INITIAL_SESSION' (fires on every
            // page load/refresh for an already-signed-in user) or
            // 'TOKEN_REFRESHED', which would otherwise hit this endpoint
            // far more often than needed even though it's a no-op either way.
            if (event === 'SIGNED_IN') {
              triggerWelcomeEmail();
            }
          })
          .catch((err) => {
            console.warn('Failed to resolve user after auth state change', err);
          });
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

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    setError(null);
    try {
      if (typeof supabase?.auth?.signInWithPassword !== 'function') {
        const msg = 'Sign-in requires a configured Supabase project.';
        setError(msg);
        return { success: false, error: msg };
      }

      const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError || !data?.user) {
        const msg = authError?.message || 'Invalid email or password.';
        setError(msg);
        return { success: false, error: msg };
      }

      const resolved = await resolveUser(data.user);
      setUser(resolved);
      return { success: true };
    } catch (err: any) {
      const msg = err?.message || 'Login failed';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    businessName?: string,
    industry?: string
  ): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    setError(null);
    try {
      if (typeof supabase?.auth?.signUp !== 'function') {
        const msg = 'Sign-up requires a configured Supabase project.';
        setError(msg);
        return { success: false, error: msg };
      }

      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name, business_name: businessName, industry }
        }
      });

      if (authError) {
        setError(authError.message);
        return { success: false, error: authError.message };
      }

      if (!data?.session) {
        // Email confirmation is required before a session exists -- there
        // is no account to populate `user` with yet.
        const msg = 'Account created. Check your email to confirm before signing in.';
        return { success: true, error: msg };
      }

      const resolved = await resolveUser(data.user!);
      setUser(resolved);
      return { success: true };
    } catch (err: any) {
      const msg = err?.message || 'Registration failed';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (email: string): Promise<{ success: boolean; error?: string }> => {
    try {
      if (typeof supabase?.auth?.resetPasswordForEmail !== 'function') {
        const msg = 'Password reset requires a configured Supabase project.';
        return { success: false, error: msg };
      }
      const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (resetError) {
        return { success: false, error: resetError.message };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Password reset failed' };
    }
  };

  const logout = async () => {
    try {
      if (typeof supabase?.auth?.signOut === 'function') {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.warn('Sign-out failed', err);
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, resetPassword, logout, isLoading, error }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
