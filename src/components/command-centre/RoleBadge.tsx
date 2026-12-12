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
      bg: 'bg-amber-950/40 light:bg-amber-50',
      text: 'text-amber-300 light:text-amber-700',
      border: 'border-amber-800/60 light:border-amber-200'
    },
    director: {
      label: 'Director',
      icon: <Crown className="w-3.5 h-3.5 text-purple-500" />,
      bg: 'bg-purple-950/40 light:bg-purple-50',
      text: 'text-purple-300 light:text-purple-700',
      border: 'border-purple-800/60 light:border-purple-200'
    },
    manager: {
      label: 'Ops Manager',
      icon: <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />,
      bg: 'bg-blue-950/40 light:bg-blue-50',
      text: 'text-blue-300 light:text-blue-700',
      border: 'border-blue-800/60 light:border-blue-200'
    },
    team_member: {
      label: 'Team Specialist',
      icon: <UserCheck className="w-3.5 h-3.5 text-emerald-500" />,
      bg: 'bg-emerald-950/40 light:bg-emerald-50',
      text: 'text-emerald-300 light:text-emerald-700',
      border: 'border-emerald-800/60 light:border-emerald-200'
    },
    client_view: {
      label: 'Client Observer',
      icon: <Eye className="w-3.5 h-3.5 text-slate-500" />,
      bg: 'bg-slate-800',
      text: 'text-slate-300',
      border: 'border-slate-700'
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
