import React, { useState } from 'react';
import { TeamActivityFeed } from '@/components/command-centre/TeamActivityFeed';
import { TeamDirectory } from '@/components/command-centre/TeamDirectory';
import { FileManager } from '@/components/command-centre/FileManager';
import { Announcements } from '@/components/command-centre/Announcements';
import { OnlineStatus } from '@/components/command-centre/OnlineStatus';
import { QuickActions } from '@/components/command-centre/QuickActions';
import { RecentFiles } from '@/components/command-centre/RecentFiles';
import { TabButton } from '@/components/command-centre/UserAvatar';
import { Megaphone, FileText, Users, Activity, Share2 } from 'lucide-react';

export function TeamCollaborationTab({ project }: { project: string }) {
  const [activeSection, setActiveSection] = useState('activity');

  // No real team/activity/file-sharing backend exists for this tab yet --
  // these are illustrative placeholder rows, not live data from any
  // signed-in colleague's real actions. Previously shown under a
  // "real-time activity feeds" subtitle with no disclosure, which a fresh
  // audit flagged as presenting fabricated names/tasks/timestamps as real
  // to admins using this page for actual decisions.
  const teamMembers = [
    { id: 1, name: 'Thabo Mokoena', role: 'Owner', department: 'Leadership', tasks: { total: 12, completed: 8 }, status: 'online' },
    { id: 2, name: 'Nomusa Khumalo', role: 'Manager', department: 'Operations', tasks: { total: 15, completed: 10 }, status: 'online' },
    { id: 3, name: 'Sipho Ndlovu', role: 'Team Member', department: 'Development', tasks: { total: 20, completed: 15 }, status: 'busy' },
    { id: 4, name: 'Lindiwe Zulu', role: 'Team Member', department: 'Marketing', tasks: { total: 18, completed: 14 }, status: 'offline' }
  ];

  const activities = [
    { id: 1, user: 'Thabo', message: 'Posted new funding opportunity for Township Spazas', timestamp: '2026-08-25 09:30' },
    { id: 2, user: 'Nomusa', message: 'Completed verification & document audit for 3 businesses', timestamp: '2026-08-25 09:15' },
    { id: 3, user: 'Sipho', message: 'Updated Trust Score and Kazang payment webhooks', timestamp: '2026-08-25 08:45' }
  ];

  const [files, setFiles] = useState([
    { id: 1, name: 'Q3 Budget Plan.xlsx', size: '1.2 MB', uploadedBy: 'Thabo', uploadedAt: '2026-08-24' },
    { id: 2, name: 'Funding Program List.pdf', size: '850 KB', uploadedBy: 'Nomusa', uploadedAt: '2026-08-23' },
    { id: 3, name: 'SMME411 Roadmap.pdf', size: '2.1 MB', uploadedBy: 'Sipho', uploadedAt: '2026-08-22' }
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Team Collaboration & Workspace</h2>
          <p className="text-xs text-slate-500">Cross-department coordination, activity feeds, and shared project assets</p>
          <p className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold mt-0.5">
            Illustrative preview -- team roster, activity, and files below are placeholder data, not live records from real colleagues yet.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('announcements')}
            className="px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Megaphone className="w-3.5 h-3.5 text-amber-500" />
            Announcement
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('files')}
            className="px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Share2 className="w-3.5 h-3.5 text-blue-500" />
            Share File
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        <TabButton
          label="Activity Feed"
          active={activeSection === 'activity'}
          onClick={() => setActiveSection('activity')}
          icon={<Activity className="w-3.5 h-3.5" />}
        />
        <TabButton
          label="Team Directory"
          active={activeSection === 'directory'}
          onClick={() => setActiveSection('directory')}
          icon={<Users className="w-3.5 h-3.5" />}
        />
        <TabButton
          label="File Manager"
          active={activeSection === 'files'}
          onClick={() => setActiveSection('files')}
          icon={<FileText className="w-3.5 h-3.5" />}
        />
        <TabButton
          label="Announcements"
          active={activeSection === 'announcements'}
          onClick={() => setActiveSection('announcements')}
          icon={<Megaphone className="w-3.5 h-3.5" />}
        />
      </div>

      {/* Section Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {activeSection === 'activity' && <TeamActivityFeed activities={activities} />}
          {activeSection === 'directory' && <TeamDirectory members={teamMembers} />}
          {activeSection === 'files' && (
            <FileManager
              files={files}
              onUpload={() => {
                // A real file picker (rather than a blocking prompt() asking
                // the user to type a filename) -- there is still no storage
                // backend to persist the bytes to, so the record it creates
                // has no `url` and FileManager's download will say so rather
                // than fabricate content, but the name/size are real.
                const input = document.createElement('input');
                input.type = 'file';
                input.onchange = () => {
                  const selected = input.files?.[0];
                  if (!selected) return;
                  setFiles([
                    {
                      id: Date.now(),
                      name: selected.name,
                      size: `${(selected.size / (1024 * 1024)).toFixed(2)} MB`,
                      uploadedBy: 'You',
                      uploadedAt: new Date().toISOString().split('T')[0]
                    },
                    ...files
                  ]);
                };
                input.click();
              }}
            />
          )}
          {activeSection === 'announcements' && <Announcements />}
        </div>
        <div className="lg:col-span-1 space-y-6">
          <OnlineStatus members={teamMembers} />
          <QuickActions />
          <RecentFiles files={files.slice(0, 3)} />
        </div>
      </div>
    </div>
  );
}
