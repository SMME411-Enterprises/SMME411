import React, { useState } from 'react';
import { Tabs, Tab } from '@/components/ui/Tabs';
import { ProjectSwitcher } from './ProjectSwitcher';
import { RoleBadge } from './RoleBadge';
import { NotificationBell } from './NotificationBell';
import { UserAvatar } from './UserAvatar';
import { DashboardTab } from './tabs/DashboardTab';
import { StrategyTab } from './tabs/StrategyTab';
import { AIPredictionsTab } from './tabs/AIPredictionsTab';
import { TaskManagementTab } from './tabs/TaskManagementTab';
import { TaskItem } from './TaskList';
import { TeamCollaborationTab } from './tabs/TeamCollaborationTab';
import { IndustryAnalyticsTab } from './tabs/IndustryAnalyticsTab';
import { DailyOperationsTab } from './tabs/DailyOperationsTab';
import { BusinessAdvisorTab } from './tabs/BusinessAdvisorTab';
import { IntegrationsTab } from './tabs/IntegrationsTab';
import { SyncDiagnosticsTab } from './tabs/SyncDiagnosticsTab';
import { OwnerGovernanceHub } from '../admin/OwnerGovernanceHub';
import { PartnershipsTab } from './tabs/PartnershipsTab';
import { VerificationReviewQueue } from '../admin/VerificationReviewQueue';
import { AICopilotDrawer } from './AICopilotDrawer';
import { Sparkles } from 'lucide-react';
import BackButton from '@/components/ui/BackButton';
import { triggerGlobalToast } from '../notifications/GlobalToast';

export interface CommandCentreProps {
  userId?: string;
  triggerNotification?: (title: string, msg: string, type?: 'success' | 'alert' | 'info') => void;
}

export function CommandCentre({ userId = 'admin1', triggerNotification: propTriggerNotification }: CommandCentreProps) {
  // App.tsx mounts CommandCentre directly on /admin, /admin/command-centre,
  // /admin/agents and /admin/login with no triggerNotification prop -- every
  // onTriggerNotification call this component passes down to OwnerGovernanceHub,
  // AIPredictionsTab, SyncDiagnosticsTab and AICopilotDrawer was silently
  // no-op'ing on all those routes, with no feedback for 15+ admin actions
  // (deploys, agent runs, sync retries, copilot replies). Defaulting to the
  // same GlobalToastContainer dispatch OpsConsole.tsx already uses for this
  // exact situation.
  const triggerNotification = propTriggerNotification || triggerGlobalToast;
  const [activeTab, setActiveTab] = useState('dashboard');
  const [currentProject, setCurrentProject] = useState('smme411');
  const [userRole, setUserRole] = useState('owner');
  const [isAICopilotOpen, setIsAICopilotOpen] = useState(false);
  const [permissions, setPermissions] = useState<Record<string, boolean>>({
    canEditStrategy: true,
    canCreateTasks: true,
    canExportData: true
  });
  // Lifted out of TaskManagementTab so the Tasks nav badge below can
  // reflect the real pending count instead of a hardcoded number that
  // never matched what toggling/creating tasks in that tab actually did.
  const [tasks, setTasks] = useState<TaskItem[]>([
    { id: 1, title: 'Complete CIPC verification pipeline', status: 'pending', priority: 'high', assignee: 'Thabo', dueDate: '2026-08-30', category: 'Compliance' },
    { id: 2, title: 'Prepare SEFA & NYDA funding submission', status: 'in_progress', priority: 'high', assignee: 'Nomusa', dueDate: '2026-09-05', category: 'Funding' },
    { id: 3, title: 'Design WhatsApp merchant promotion collateral', status: 'pending', priority: 'medium', assignee: 'Sipho', dueDate: '2026-09-12', category: 'Marketing' },
    { id: 4, title: 'Audit Trust Score weighting & algorithm', status: 'completed', priority: 'low', assignee: 'Lindiwe', dueDate: '2026-08-20', category: 'Product' },
    { id: 5, title: 'Schedule eThekwini Municipality integration briefing', status: 'pending', priority: 'high', assignee: 'Thabo', dueDate: '2026-08-28', category: 'Partnerships' }
  ]);
  const pendingTaskCount = tasks.filter(t => t.status === 'pending' || t.status === 'in_progress').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-4 sm:px-6 py-3.5 sticky top-0 z-30 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 max-w-7xl mx-auto w-full">
          <div className="flex items-center gap-3">
            <BackButton to="/" />
            <div className="h-6 w-px bg-slate-800 hidden sm:block" />
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-100 tracking-tight flex items-center gap-2">
                <span>⚡</span> Command Centre
              </h1>
              <p className="text-[11px] text-slate-400 font-medium">Executive operations & multi-project orchestration</p>
            </div>
            <div className="ml-2">
              <ProjectSwitcher
                currentProject={currentProject}
                onProjectChange={setCurrentProject}
              />
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsAICopilotOpen(true)}
              className="px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 cursor-pointer transition-all hover:scale-102 active:scale-98"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>AI Copilot</span>
            </button>
            <RoleBadge role={userRole} />
            <NotificationBell />
            <UserAvatar />
          </div>
        </div>
      </header>

      {/* Navigation Tabs Bar */}
      <nav className="bg-slate-900/90 border-b border-slate-800 px-4 sm:px-6 backdrop-blur-md sticky top-[61px] z-20 overflow-x-auto">
        <div className="max-w-7xl mx-auto w-full">
          <Tabs value={activeTab} onChange={setActiveTab}>
            <Tab value="dashboard" icon="📊">Dashboard</Tab>
            <Tab value="advisor" icon="🧭">Business Advisor</Tab>
            <Tab value="strategy" icon="🎯">Strategy</Tab>
            <Tab value="predictions" icon="🔮">AI Predictions</Tab>
            <Tab value="sync" icon="📡">Sync Diagnostics</Tab>
            <Tab value="tasks" icon="✅" badge={pendingTaskCount || undefined}>Tasks</Tab>
            <Tab value="team" icon="👥">Team</Tab>
            <Tab value="industry" icon="🏭">Industry Analytics</Tab>
            <Tab value="daily" icon="🌅">Daily Ops</Tab>
            <Tab value="integrations" icon="🔗">Integrations</Tab>
            <Tab value="verification_queue" icon="📄">Verification Queue</Tab>
            <Tab value="governance" icon="👑">Owner Governance</Tab>
            <Tab value="partnerships" icon="🤝">Partnerships</Tab>
          </Tabs>
        </div>
      </nav>

      {/* Main Tab Content View */}
      <main className="p-4 sm:p-6 flex-1 max-w-7xl mx-auto w-full animate-in fade-in duration-200">
        {activeTab === 'dashboard' && <DashboardTab project={currentProject} />}
        {activeTab === 'advisor' && <BusinessAdvisorTab project={currentProject} />}
        {activeTab === 'governance' && <OwnerGovernanceHub onTriggerNotification={triggerNotification} />}
        {activeTab === 'strategy' && <StrategyTab project={currentProject} />}
        {activeTab === 'predictions' && <AIPredictionsTab project={currentProject} onTriggerNotification={triggerNotification} setTasks={setTasks} />}
        {activeTab === 'sync' && <SyncDiagnosticsTab project={currentProject} onTriggerNotification={triggerNotification} />}
        {activeTab === 'tasks' && <TaskManagementTab project={currentProject} tasks={tasks} setTasks={setTasks} />}
        {activeTab === 'team' && <TeamCollaborationTab project={currentProject} />}
        {activeTab === 'industry' && <IndustryAnalyticsTab project={currentProject} />}
        {activeTab === 'daily' && <DailyOperationsTab project={currentProject} />}
        {activeTab === 'integrations' && <IntegrationsTab project={currentProject} />}
        {activeTab === 'verification_queue' && <VerificationReviewQueue />}
        {activeTab === 'partnerships' && <PartnershipsTab />}
      </main>

      {/* AI Executive Copilot Drawer */}
      <AICopilotDrawer
        isOpen={isAICopilotOpen}
        onClose={() => setIsAICopilotOpen(false)}
        currentProject={currentProject}
        onTriggerNotification={triggerNotification}
      />
    </div>
  );
}

export default CommandCentre;

