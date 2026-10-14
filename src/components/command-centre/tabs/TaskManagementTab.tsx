import React, { useState } from 'react';
import { TaskStats } from '@/components/command-centre/TaskStats';
import { TaskList, TaskItem } from '@/components/command-centre/TaskList';
import { TaskFilters } from '@/components/command-centre/TaskFilters';
import { CreateTaskModal } from '@/components/command-centre/CreateTaskModal';
import { Plus } from 'lucide-react';

interface TaskManagementTabProps {
  project: string;
  tasks: TaskItem[];
  setTasks: React.Dispatch<React.SetStateAction<TaskItem[]>>;
}

export function TaskManagementTab({ project, tasks, setTasks }: TaskManagementTabProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');

  const stats = {
    total: tasks.length,
    pending: tasks.filter(t => t.status === 'pending').length,
    inProgress: tasks.filter(t => t.status === 'in_progress').length,
    completed: tasks.filter(t => t.status === 'completed').length,
    highPriority: tasks.filter(t => t.priority === 'high').length
  };

  const filteredTasks = tasks.filter(task => {
    if (filterStatus !== 'all' && task.status !== filterStatus) return false;
    if (filterPriority !== 'all' && task.priority !== filterPriority) return false;
    return true;
  });

  const toggleTaskStatus = (id: number | string) => {
    setTasks(prev =>
      prev.map(t => (t.id === id ? { ...t, status: t.status === 'completed' ? 'pending' : 'completed' } : t))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Task & Operational Management</h2>
          <p className="text-xs text-slate-500">Track execution velocity, compliance deliverables, and team sprint tasks</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create Task
        </button>
      </div>

      {/* Task Stats */}
      <TaskStats stats={stats} />

      {/* Task Management Bar */}
      <div className="flex items-center justify-between">
        <TaskFilters
          filterStatus={filterStatus}
          setFilterStatus={setFilterStatus}
          filterPriority={filterPriority}
          setFilterPriority={setFilterPriority}
        />
        <span className="text-xs font-mono text-slate-400">Showing {filteredTasks.length} tasks</span>
      </div>

      {/* Task List */}
      <TaskList tasks={filteredTasks} onToggleStatus={toggleTaskStatus} />

      {/* Create Task Modal */}
      {showCreateModal && (
        <CreateTaskModal
          onClose={() => setShowCreateModal(false)}
          onCreate={(newTask) => {
            setTasks([...tasks, { ...newTask, id: `task-${Date.now()}` }]);
            window.dispatchEvent(new CustomEvent('toast_notification', {
              detail: { title: 'Task Created', desc: `Assigned to ${newTask.assignee}`, type: 'success' }
            }));
          }}
        />
      )}
    </div>
  );
}
