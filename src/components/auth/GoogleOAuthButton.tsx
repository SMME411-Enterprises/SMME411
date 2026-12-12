// src/components/auth/GoogleOAuthButton.tsx - Complete working implementation
import React, { useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase/client';
import { Loader2 } from 'lucide-react';
import { Button } from '../ui/Button';

interface GoogleOAuthButtonProps {
  onSuccess?: (user: any) => void;
  onError?: (error: string) => void;
  redirectTo?: string;
  className?: string;
  label?: string;
}

export function GoogleOAuthButton({ 
  onSuccess, 
  onError, 
  redirectTo = '/dashboard',
  className = '',
  label = 'Sign in with Google'
}: GoogleOAuthButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setLoading(true);

    try {
      if (!isSupabaseConfigured) {
        // This used to fabricate a fake "Demo Founder" user and report
        // success, which handed the rest of the app a session that didn't
        // exist. Report the real problem instead.
        const msg = 'Google sign-in requires a configured Supabase project.';
        console.warn(msg);
        if (onError) onError(msg);
        return;
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${redirectTo}`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent'
          }
        }
      });

      if (error) {
        throw error;
      }

      // signInWithOAuth navigates the browser away to Google's consent
      // screen immediately; no session exists yet at this point, so there
      // is nothing real to report success with here. The actual sign-in
      // completes after the redirect back to `redirectTo`, which
      // AuthContext's onAuthStateChange listener picks up once Supabase
      // establishes the session -- calling onSuccess() here used to fire
      // it prematurely with a null user, right before the page unloaded.
    } catch (error) {
      console.error('Google OAuth error:', error);
      const message = error instanceof Error ? error.message : 'Google sign-in failed. Please try again.';
      if (onError) {
        onError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handleGoogleSignIn}
      disabled={loading}
      variant="outline"
      className={`w-full flex items-center justify-center gap-2 ${className}`}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <svg className="w-5 h-5" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
      )}
      <span>{loading ? 'Signing in...' : label}</span>
    </Button>
  );
}
