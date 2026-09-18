import React from 'react';
import { ShieldCheck, UserCheck, Crown, Eye } from 'lucide-react';

export interface RoleBadgeProps {
  role: string;
}

export function RoleBadge({ role }: RoleBadgeProps) {
  const roleConfig: Record<string, { label: string; icon: React.ReactNode; bg: string; text: string; border: string }> = {
    owner: {
      label: 'Executive Owner',
      icon: <Crown className="w-3.5 h-3.5 text-amber-500" />,
      bg: 'bg-amber-50 dark:bg-amber-950/40',
      text: 'text-amber-700 dark:text-amber-300',
      border: 'border-amber-200 dark:border-amber-800/60'
    },
    director: {
      label: 'Director',
      icon: <Crown className="w-3.5 h-3.5 text-purple-500" />,
      bg: 'bg-purple-50 dark:bg-purple-950/40',
      text: 'text-purple-700 dark:text-purple-300',
      border: 'border-purple-200 dark:border-purple-800/60'
    },
    manager: {
      label: 'Ops Manager',
      icon: <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />,
      bg: 'bg-blue-50 dark:bg-blue-950/40',
      text: 'text-blue-700 dark:text-blue-300',
      border: 'border-blue-200 dark:border-blue-800/60'
    },
    team_member: {
      label: 'Team Specialist',
      icon: <UserCheck className="w-3.5 h-3.5 text-emerald-500" />,
      bg: 'bg-emerald-50 dark:bg-emerald-950/40',
      text: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-200 dark:border-emerald-800/60'
    },
    client_view: {
      label: 'Client Observer',
      icon: <Eye className="w-3.5 h-3.5 text-slate-500" />,
      bg: 'bg-slate-50 dark:bg-slate-800',
      text: 'text-slate-700 dark:text-slate-300',
      border: 'border-slate-200 dark:border-slate-700'
    }
  };

  const conf = roleConfig[role.toLowerCase()] || roleConfig.owner;

  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${conf.bg} ${conf.text} ${conf.border}`}>
      {conf.icon}
      <span>{conf.label}</span>
    </div>
  );
}
