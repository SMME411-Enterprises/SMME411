import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from './db/supabase';
import { User } from '../types';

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
  register: (name: string, email: string, password: string, businessName?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function resolveUser(authUser: { id: string; email?: string | null }): Promise<User> {
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name, business_name')
    .eq('id', authUser.id)
    .maybeSingle();

  return {
    id: authUser.id,
    email: authUser.email || '',
    name: profile?.full_name || authUser.email || 'Trader',
    role: (profile?.role as User['role']) || 'trader',
    businessName: profile?.business_name || undefined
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
      const { data: listener } = supabase.auth.onAuthStateChange((_event: string, session: any) => {
        if (!session?.user) {
          setUser(null);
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
    businessName?: string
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
          data: { full_name: name, business_name: businessName }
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
    <AuthContext.Provider value={{ user, login, register, logout, isLoading, error }}>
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
