import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/db/supabase';
import { Card } from '../ui/Card';

// Landing page for the link sent by AuthContext.resetPassword() /
// supabase.auth.resetPasswordForEmail(). Supabase's client detects the
// recovery token in the URL on load and fires a PASSWORD_RECOVERY auth
// event once it has established a temporary recovery session -- this page
// waits for that, then lets the user actually set a new password with
// supabase.auth.updateUser(). Without this page, "forgot password" only
// had a working request half: the email would send, but clicking its link
// had nothing to land on that could complete the reset.
export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<'waiting' | 'ready' | 'invalid' | 'success'>('waiting');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled) setStatus((prev) => (prev === 'waiting' ? 'invalid' : prev));
    }, 6000);

    if (typeof supabase?.auth?.onAuthStateChange !== 'function') {
      setStatus('invalid');
      return;
    }

    const { data: listener } = supabase.auth.onAuthStateChange((event: string) => {
      if (event === 'PASSWORD_RECOVERY' && !cancelled) {
        setStatus('ready');
      }
    });

    // If the recovery session was already established before this
    // listener attached, PASSWORD_RECOVERY won't fire again -- fall back
    // to checking for a live session directly.
    supabase.auth.getSession().then(({ data }: any) => {
      if (!cancelled && data?.session) {
        setStatus('ready');
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      listener?.subscription?.unsubscribe?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setFormError(error.message);
        return;
      }
      setStatus('success');
    } catch (err: any) {
      setFormError(err?.message || 'Could not update password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <Card radius="3xl" className="w-full max-w-md shadow-2xl space-y-5 font-sans">
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-blue-500" />
          <h1 className="text-base font-black text-slate-100">Reset Your Password</h1>
        </div>

        {status === 'waiting' && (
          <div className="flex items-center gap-2 text-slate-400 text-xs py-6 justify-center">
            <Loader2 className="w-4 h-4 animate-spin" />
            Verifying your reset link...
          </div>
        )}

        {status === 'invalid' && (
          <div className="space-y-4">
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>This reset link is invalid or has expired. Request a new one from the Log In screen.</span>
            </div>
            <button
              onClick={() => navigate('/')}
              className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-all"
            >
              Back to SMME411
            </button>
          </div>
        )}

        {status === 'ready' && (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {formError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300">
                {formError}
              </div>
            )}
            <div className="space-y-1">
              <label className="font-extrabold text-slate-300 block" htmlFor="new-password">New Password</label>
              <input
                id="new-password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 px-3.5 py-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700"
              />
            </div>
            <div className="space-y-1">
              <label className="font-extrabold text-slate-300 block" htmlFor="confirm-password">Confirm Password</label>
              <input
                id="confirm-password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 px-3.5 py-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700"
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs rounded-xl shadow-lg shadow-blue-500/20 transition-all uppercase tracking-widest disabled:opacity-50"
            >
              {isSubmitting ? 'Updating...' : 'Set New Password'}
            </button>
          </form>
        )}

        {status === 'success' && (
          <div className="space-y-4">
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Your password has been updated. You're signed in with your new password.</span>
            </div>
            <button
              onClick={() => navigate('/')}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs rounded-xl shadow-lg shadow-blue-500/20 transition-all uppercase tracking-widest"
            >
              Continue to SMME411
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}

export default ResetPasswordPage;
