// src/components/auth/RequireSignedIn.tsx
//
// A lightweight "must be signed in" route gate for pages that are neither
// fully public nor admin-only (e.g. /funder/*, /municipality/*) -- unlike
// BackendAccessGuard (which requires profiles.role === 'admin' and wraps
// its children in the backend-system nav chrome), this only checks that
// someone is actually signed in, optionally to one of a specific set of
// roles, and renders nothing but a plain access-denied message otherwise.
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../lib/AuthContext';
import type { UserRole } from '../../types';
import { Card } from '../ui/Card';

interface RequireSignedInProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  title?: string;
  description?: string;
}

export function RequireSignedIn({ children, allowedRoles, title, description }: RequireSignedInProps) {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const authorized = !!user && (!allowedRoles || allowedRoles.includes(user.role) || user.role === 'admin');

  if (!authorized) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <Card radius="3xl" padding="none" className="max-w-md w-full p-8 text-center space-y-5 animate-fade-in">
          <div className="w-14 h-14 bg-rose-500/10 rounded-2xl flex items-center justify-center mx-auto text-rose-400">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-black text-slate-100">{title || 'Sign In Required'}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {!user
                ? (description || 'You need to be signed in to view this page.')
                : "Your account doesn't have access to this page yet."}
            </p>
          </div>
          <button
            onClick={() => navigate('/')}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase rounded-xl transition-all cursor-pointer"
          >
            {!user ? 'Go to Sign In' : 'Back to Home'}
          </button>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}

export default RequireSignedIn;
