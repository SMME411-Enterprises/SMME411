import React, { useState } from 'react';
import { StrategyCard } from '@/components/command-centre/StrategyCard';

interface StrategyData {
  goals: string[];
  challenges: string[];
  opportunities: string[];
  notes: string;
}

export function StrategyTab({ project }: { project: string }) {
  const [strategy, setStrategy] = useState<StrategyData>({
    goals: ['Launch SMME411 v78', 'Reach 500 businesses', 'Secure R500k funding'],
    challenges: ['Limited marketing budget', 'Competitor activity', 'Regulatory changes'],
    opportunities: ['Kazang partnership', 'Municipality contracts', 'Academy expansion'],
    notes: 'Strategic objective: Consolidate verified township directory listings and accelerate digital payments via WhatsApp POS gateway in Soweto and Umlazi regions.'
  });

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  // Snapshot taken when edit mode opens, so Cancel can discard in-progress
  // edits instead of leaving them applied (StrategyCard/textarea write
  // directly into `strategy`, so without this Cancel only hid the editor).
  const [preEditSnapshot, setPreEditSnapshot] = useState<StrategyData | null>(null);

  const handleStartEditing = () => {
    setPreEditSnapshot(strategy);
    setEditing(true);
  };

  const handleCancel = () => {
    if (preEditSnapshot) setStrategy(preEditSnapshot);
    setPreEditSnapshot(null);
    setEditing(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Simulate saving strategy to database/Supabase
      await new Promise(resolve => setTimeout(resolve, 500));
      window.dispatchEvent(new CustomEvent('toast_notification', {
        detail: { title: 'Strategy Updated', desc: 'New goals & opportunities saved for ' + project, type: 'success' }
      }));
      setPreEditSnapshot(null);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Strategic Planning & Objectives</h2>
          <p className="text-xs text-slate-500">Executive roadmap, market positioning and operational priorities</p>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-xs"
              >
                {saving ? 'Saving...' : 'Save Strategy'}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleStartEditing}
              className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shadow-xs"
            >
              Edit Strategy
            </button>
          )}
        </div>
      </div>

      {/* Strategy Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StrategyCard
          title="🎯 Goals"
          items={strategy.goals}
          editing={editing}
          onUpdate={(items) => setStrategy({ ...strategy, goals: items })}
        />
        <StrategyCard
          title="⚠️ Challenges"
          items={strategy.challenges}
          editing={editing}
          onUpdate={(items) => setStrategy({ ...strategy, challenges: items })}
        />
        <StrategyCard
          title="💡 Opportunities"
          items={strategy.opportunities}
          editing={editing}
          onUpdate={(items) => setStrategy({ ...strategy, opportunities: items })}
        />
      </div>

      {/* Notes */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200/80 dark:border-slate-800 p-6">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-3">Strategic Executive Notes</h3>
        {editing ? (
          <textarea
            value={strategy.notes}
            onChange={(e) => setStrategy({ ...strategy, notes: e.target.value })}
            className="w-full h-32 px-4 py-3 border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
            placeholder="Add your strategic notes here..."
          />
        ) : (
          <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
            {strategy.notes || 'No notes yet. Click Edit to add strategic notes.'}
          </p>
        )}
      </div>
    </div>
  );
}
