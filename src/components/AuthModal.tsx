import React, { useState, useEffect } from 'react';
import {
  X,
  Lock,
  User,
  Building2,
  Mail,
  Info
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { GoogleOAuthButton } from './auth/GoogleOAuthButton';
import { Card } from './ui/Card';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  authMode: 'login' | 'signup';
  setAuthMode: (mode: 'login' | 'signup') => void;
  onAuthenticated?: () => void;
  triggerNotification: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
}

const INDUSTRIES = [
  { value: "Retail & FMCG", label: "🏪 Retail & FMCG" },
  { value: "Food & Hospitality", label: "🍔 Food & Hospitality" },
  { value: "Logistics & Delivery", label: "🚚 Logistics & Delivery" },
  { value: "Agro-processing & Farming", label: "🐓 Agriculture & Farming" },
  { value: "Manufacturing & Fashion", label: "🧵 Light Manufacturing & Textiles" },
  { value: "Personal Care & Services", label: "✂️ Personal Care & Services" },
  { value: "Tech & Digital Hub", label: "💻 Tech & Digital Services" },
  { value: "Construction & Engineering", label: "⚒️ Automotive & Construction" },
  { value: "Creative & Entertainment", label: "🎭 Creative & Entertainment" },
  { value: "Education & Childcare", label: "📚 Education & Childcare" },
  { value: "Waste & Recycling Hub", label: "♻️ Waste & Green Recycling" },
  { value: "Professional Security & Cleaning", label: "🛡️ Security, Safety & Cleaning" }
];

export default function AuthModal({
  isOpen,
  onClose,
  authMode,
  setAuthMode,
  onAuthenticated,
  triggerNotification
}: AuthModalProps) {
  const { login, register, resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [spazaName, setSpazaName] = useState('');
  const [industry, setIndustry] = useState('Retail & FMCG');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // There was previously no way to recover a forgotten password at all.
  // Kept local to this component rather than added to the `authMode` prop
  // so every existing caller of AuthModal keeps working unchanged.
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShowForgotPassword(false);
      setResetSent(false);
      setFormError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email) {
      setFormError('Please enter your email address.');
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await resetPassword(email);
      if (!result.success) {
        setFormError(result.error || 'Could not send reset email.');
        return;
      }
      setResetSent(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!email || !password) {
      setFormError('Please enter your email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = authMode === 'login'
        ? await login(email, password)
        : await register(ownerName || email, email, password, spazaName || undefined, industry);

      if (!result.success) {
        setFormError(result.error || (authMode === 'login' ? 'Login failed.' : 'Registration failed.'));
        return;
      }

      if (result.error) {
        // register() with an unconfirmed session returns success:true and a
        // human-readable note (e.g. "check your email to confirm").
        triggerNotification('Almost there', result.error, 'info');
      } else {
        triggerNotification(
          'Session Authenticated ✓',
          authMode === 'login' ? 'Welcome back!' : 'Account created successfully.',
          'success'
        );
      }

      onAuthenticated?.();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 sm:p-6 pt-20 pb-10 bg-slate-950/85 backdrop-blur-md animate-fade-in overflow-y-auto" id="auth-modal-screen">
      <Card
        radius="3xl"
        padding="md"
        className="relative w-full max-w-md shadow-2xl flex flex-col gap-5 font-sans overflow-y-auto my-auto max-h-[85vh]"
        id="auth-modal-card"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl -z-10"></div>

        {/* Header bar of modal */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-black text-slate-100 flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-blue-500" />
              {showForgotPassword ? 'Reset Password' : authMode === 'login' ? 'Log In' : 'Create Your Account'}
            </h3>
            <p className="text-[10px] text-slate-400 font-medium">SMME411 Trader OS</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-100 hover:bg-slate-800 rounded-xl transition-all"
            id="close-auth-modal"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {formError && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs">
            {formError}
          </div>
        )}

        {showForgotPassword ? (
          resetSent ? (
            <div className="space-y-4 text-xs font-sans">
              <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300">
                If an account exists for <strong>{email}</strong>, a password reset link has been sent. Check your inbox.
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowForgotPassword(false);
                  setResetSent(false);
                  setFormError(null);
                }}
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-all"
              >
                Back to Log In
              </button>
            </div>
          ) : (
            <form onSubmit={handleForgotPasswordSubmit} className="space-y-4 text-xs font-sans">
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Enter the email address on your account and we'll send you a link to reset your password.
              </p>
              <div className="space-y-1">
                <label className="font-extrabold text-slate-300 block" htmlFor="auth-input-reset-email">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="eg. trader@spaza411.co.za"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="username"
                    className="w-full bg-slate-950 border border-slate-800 px-9 py-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700"
                    id="auth-input-reset-email"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs rounded-xl shadow-lg shadow-blue-500/20 transition-all uppercase tracking-widest disabled:opacity-50"
              >
                {isSubmitting ? 'Sending...' : 'Send Reset Link'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForgotPassword(false);
                  setFormError(null);
                }}
                className="w-full text-center text-slate-400 hover:text-slate-100 text-[10px] font-bold"
              >
                Back to Log In
              </button>
            </form>
          )
        ) : (
        <>
        {/* Auth form input fields */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">

          {/* Email input */}
          <div className="space-y-1">
            <label className="font-extrabold text-slate-300 block" htmlFor="auth-input-email">Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="email"
                required
                placeholder="eg. trader@spaza411.co.za"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                className="w-full bg-slate-950 border border-slate-800 px-9 py-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700"
                id="auth-input-email"
              />
            </div>
          </div>

          {/* Password input */}
          <div className="space-y-1">
            <label className="font-extrabold text-slate-300 block" htmlFor="auth-input-password">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                className="w-full bg-slate-950 border border-slate-800 px-9 py-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700"
                id="auth-input-password"
              />
            </div>
            {authMode === 'login' && (
              <button
                type="button"
                onClick={() => {
                  setShowForgotPassword(true);
                  setFormError(null);
                }}
                className="text-blue-400 hover:underline text-[10px] font-bold"
              >
                Forgot password?
              </button>
            )}
          </div>

          {authMode === 'signup' && (
            <>
              {/* Spaza Owner Name */}
              <div className="space-y-1">
                <label className="font-extrabold text-slate-300 block" htmlFor="auth-input-owner">Your Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="eg. Thokozani Nkwanyana"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 px-9 py-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700 font-sans"
                    id="auth-input-owner"
                  />
                </div>
              </div>

              {/* Spaza Business Name */}
              <div className="space-y-1">
                <label className="font-extrabold text-slate-300 block" htmlFor="auth-input-biz">Business Name</label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="eg. Gugulethu Spaza Traders"
                    value={spazaName}
                    onChange={(e) => setSpazaName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 px-9 py-2.5 rounded-xl text-slate-100 outline-none focus:border-slate-700 font-sans"
                    id="auth-input-biz"
                  />
                </div>
              </div>

              {/* Choose Sector / Industry Selection */}
              <div className="space-y-1">
                <label className="font-extrabold text-slate-300 block" htmlFor="auth-input-industry">Industrial Sector</label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 px-3 py-2.5 rounded-xl text-slate-200 outline-none focus:border-slate-700 font-semibold cursor-pointer"
                  id="auth-input-industry"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind.value} value={ind.value} className="bg-slate-950 text-slate-100">
                      {ind.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {authMode === 'signup' && (
            <div className="flex gap-2 p-3 bg-slate-950 border border-slate-800 rounded-xl text-[9px] text-slate-400 leading-relaxed font-sans">
              <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <p>
                New accounts start with standard Trader access. Investor, municipal, and admin access are granted separately by SMME411, not chosen at sign-up.
              </p>
            </div>
          )}

          {/* Submit button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs rounded-xl shadow-lg shadow-blue-500/20 transition-all uppercase tracking-widest disabled:opacity-50"
            id="auth-submit-trigger"
          >
            {isSubmitting ? 'Please wait...' : authMode === 'login' ? 'Log In' : 'Create Account'}
          </button>

          {/* OR DIVIDER */}
          <div className="flex items-center justify-between gap-3 text-slate-700 text-[9px] font-mono py-1">
            <div className="flex-grow border-t border-slate-800"></div>
            <span>OR</span>
            <div className="flex-grow border-t border-slate-800"></div>
          </div>

          <GoogleOAuthButton
            onSuccess={() => {
              triggerNotification('Session Authenticated ✓', 'Signed in with Google.', 'success');
              onAuthenticated?.();
              onClose();
            }}
            onError={(err) => setFormError(err)}
            redirectTo="/auth/callback"
            label="Continue with Google"
          />
        </form>

        {/* Swap Modes info */}
        <div className="text-[10px] text-center text-slate-400 border-t border-slate-800 pt-3">
          {authMode === 'login' ? (
            <span>Don't have an account yet? <button onClick={() => setAuthMode('signup')} className="text-blue-400 font-extrabold hover:underline">Sign up</button></span>
          ) : (
            <span>Already have an account? <button onClick={() => setAuthMode('login')} className="text-blue-400 font-extrabold hover:underline font-bold">Log in</button></span>
          )}
        </div>
        </>
        )}
      </Card>
    </div>
  );
}
