// src/components/command-centre/tabs/PartnershipsTab.tsx
//
// Admin UI for the real partnership/prospect pipeline (migration 503,
// backend/routes/partnerships.js) and the admin-approved content dispatch
// queue (migration 504, backend/routes/agents.js's /agents/content/*
// endpoints). This is the only place real partnership_prospects/
// partnership_activities rows get created -- a human logs real research
// and real outreach here; PartnershipPipeline/MorningOperations/
// WeeklyOperations only ever report on what's logged. Likewise, nothing
// queued by the agent workforce (a WhatsApp tip, a newsletter) reaches a
// real phone number or inbox until an admin clicks Send here.
import React, { useCallback, useEffect, useState } from 'react';
import { api, parseApiErrorMessage } from '@/lib/api/APIClient';
import { Card } from '@/components/ui/Card';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import { Building2, Plus, RefreshCw, Send, X, Sparkles, AlertTriangle } from 'lucide-react';

interface Prospect {
  id: string;
  name: string;
  category: string;
  stage: string;
  priority: number;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  contact_role: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface FollowUpProspect extends Prospect {
  reason: 'overdue_follow_up' | 'no_recent_activity';
}

interface QueuedContent {
  id: string;
  channel: 'whatsapp' | 'newsletter';
  title: string;
  body: string;
  status: 'pending' | 'sent' | 'rejected';
  created_at: string;
}

const CATEGORIES = ['municipality', 'seda', 'nef', 'nyda', 'sefa', 'idc', 'bank', 'corporate', 'incubator', 'university', 'tvet_college', 'retail_chain', 'other'];
const STAGES = ['researching', 'contacted', 'meeting_scheduled', 'negotiating', 'partnership_signed', 'lost'];
const ACTIVITY_TYPES = ['research_note', 'outreach_email_drafted', 'outreach_sent', 'call', 'meeting', 'follow_up'];

const STAGE_TONE: Record<string, StatusTone> = {
  researching: 'neutral',
  contacted: 'info',
  meeting_scheduled: 'info',
  negotiating: 'warning',
  partnership_signed: 'success',
  lost: 'error',
};

function formatLabel(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function PartnershipsTab() {
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpProspect[]>([]);
  const [pendingContent, setPendingContent] = useState<QueuedContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [draftByProspect, setDraftByProspect] = useState<Record<string, { draft: string; aiGenerated: boolean }>>({});
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());

  const [newProspect, setNewProspect] = useState({ name: '', category: CATEGORIES[0], contactName: '', contactEmail: '', contactPhone: '', notes: '' });

  const withBusy = useCallback(async (id: string, fn: () => Promise<void>) => {
    setBusyIds((prev) => new Set(prev).add(id));
    try {
      await fn();
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prospectsRes, followUpRes, contentRes] = await Promise.all([
        api.get<{ success: boolean; prospects: Prospect[] }>('/partnerships/prospects'),
        api.get<{ success: boolean; prospects: FollowUpProspect[] }>('/partnerships/needs-follow-up'),
        api.get<{ success: boolean; content: QueuedContent[] }>('/agents/content/pending'),
      ]);
      setProspects(prospectsRes.prospects || []);
      setFollowUps(followUpRes.prospects || []);
      setPendingContent(contentRes.content || []);
    } catch (e) {
      setError(parseApiErrorMessage(e, 'Could not load partnerships data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const addProspect = async () => {
    if (!newProspect.name.trim()) return;
    await withBusy('new-prospect', async () => {
      try {
        await api.post('/partnerships/prospects', newProspect);
        setNewProspect({ name: '', category: CATEGORIES[0], contactName: '', contactEmail: '', contactPhone: '', notes: '' });
        setShowAddForm(false);
        await loadAll();
      } catch (e) {
        setError(parseApiErrorMessage(e, 'Could not create prospect.'));
      }
    });
  };

  const updateStage = async (prospect: Prospect, stage: string) => {
    await withBusy(prospect.id, async () => {
      try {
        await api.put(`/partnerships/prospects/${prospect.id}`, { stage });
        await loadAll();
      } catch (e) {
        setError(parseApiErrorMessage(e, 'Could not update stage.'));
      }
    });
  };

  const deleteProspect = async (id: string) => {
    if (!window.confirm('Delete this prospect and all its logged activity? This cannot be undone.')) return;
    await withBusy(id, async () => {
      try {
        await api.delete(`/partnerships/prospects/${id}`);
        await loadAll();
      } catch (e) {
        setError(parseApiErrorMessage(e, 'Could not delete prospect.'));
      }
    });
  };

  const logActivity = async (prospectId: string) => {
    const summary = window.prompt('Summary of this activity (e.g. "Called municipal SMME office, discussed pilot")');
    if (!summary) return;
    await withBusy(prospectId, async () => {
      try {
        await api.post(`/partnerships/prospects/${prospectId}/activities`, { type: 'call', summary });
        await loadAll();
      } catch (e) {
        setError(parseApiErrorMessage(e, 'Could not log activity.'));
      }
    });
  };

  const draftFollowUp = async (prospectId: string) => {
    await withBusy(prospectId, async () => {
      try {
        const res = await api.post<{ success: boolean; draft: string; aiGenerated: boolean }>(`/partnerships/prospects/${prospectId}/draft-follow-up`, {});
        setDraftByProspect((prev) => ({ ...prev, [prospectId]: { draft: res.draft, aiGenerated: res.aiGenerated } }));
      } catch (e) {
        setError(parseApiErrorMessage(e, 'Could not draft follow-up.'));
      }
    });
  };

  const sendContent = async (item: QueuedContent) => {
    const label = item.channel === 'whatsapp' ? 'WhatsApp broadcast' : 'newsletter';
    if (!window.confirm(`Send this ${label} to real recipients now? This cannot be undone.`)) return;
    await withBusy(item.id, async () => {
      try {
        await api.post(`/agents/content/send-${item.channel}/${item.id}`, {});
        await loadAll();
      } catch (e) {
        setError(parseApiErrorMessage(e, `Could not send ${label}.`));
      }
    });
  };

  const rejectContent = async (item: QueuedContent) => {
    await withBusy(item.id, async () => {
      try {
        await api.post(`/agents/content/reject/${item.id}`, {});
        await loadAll();
      } catch (e) {
        setError(parseApiErrorMessage(e, 'Could not reject content.'));
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Building2 className="w-5 h-5" /> Partnerships & Content Approval
          </h2>
          <p className="text-xs text-slate-500">Real institutional outreach pipeline and admin-approved WhatsApp/newsletter dispatch</p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-900/40 text-rose-200 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {/* Content approval queue */}
      <Card padding="md">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-200">Pending content approval ({pendingContent.length})</h3>
        </div>
        {pendingContent.length === 0 ? (
          <p className="text-xs text-slate-500">Nothing queued right now -- MorningOperations/AfternoonOperations will queue a WhatsApp tip or newsletter here when they run.</p>
        ) : (
          <div className="space-y-3">
            {pendingContent.map((item) => (
              <div key={item.id} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge label={item.channel} tone={item.channel === 'whatsapp' ? 'success' : 'info'} size="xs" />
                    <span className="text-sm font-semibold text-slate-100">{item.title}</span>
                  </div>
                  <span className="text-[10px] text-slate-500">{new Date(item.created_at).toLocaleString('en-ZA')}</span>
                </div>
                <p className="text-xs text-slate-400 whitespace-pre-wrap">{item.body}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busyIds.has(item.id)}
                    onClick={() => sendContent(item)}
                    className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> Send now
                  </button>
                  <button
                    type="button"
                    disabled={busyIds.has(item.id)}
                    onClick={() => rejectContent(item)}
                    className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-50"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Needs follow-up */}
      <Card padding="md">
        <h3 className="text-sm font-bold text-slate-200 mb-3">Needs follow-up ({followUps.length})</h3>
        {followUps.length === 0 ? (
          <p className="text-xs text-slate-500">No prospect is overdue or stale right now.</p>
        ) : (
          <div className="space-y-3">
            {followUps.map((p) => (
              <div key={p.id} className="rounded-lg border border-amber-900/40 bg-amber-950/10 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-semibold text-slate-100">{p.name}</span>
                    <span className="ml-2 text-[10px] text-amber-400 font-mono uppercase">{p.reason === 'overdue_follow_up' ? 'Overdue follow-up' : 'No recent activity'}</span>
                  </div>
                  <button
                    type="button"
                    disabled={busyIds.has(p.id)}
                    onClick={() => draftFollowUp(p.id)}
                    className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Draft follow-up
                  </button>
                </div>
                {draftByProspect[p.id] && (
                  <div className="rounded-md bg-slate-900 border border-slate-800 p-2.5 text-xs text-slate-300 whitespace-pre-wrap">
                    {!draftByProspect[p.id].aiGenerated && (
                      <div className="text-[10px] text-amber-400 font-mono mb-1">Template fallback -- live AI generation unavailable</div>
                    )}
                    {draftByProspect[p.id].draft}
                    <div className="text-[10px] text-slate-500 mt-1">Logged as an activity. Review and send this yourself -- nothing here emails the contact automatically.</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Prospect pipeline */}
      <Card padding="md">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-slate-200">Pipeline ({prospects.length})</h3>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Add prospect
          </button>
        </div>

        {showAddForm && (
          <div className="mb-4 rounded-lg border border-slate-800 bg-slate-900/60 p-3 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100"
                placeholder="Name (e.g. City of Cape Town SMME Unit)"
                value={newProspect.name}
                onChange={(e) => setNewProspect({ ...newProspect, name: e.target.value })}
              />
              <select
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100"
                value={newProspect.category}
                onChange={(e) => setNewProspect({ ...newProspect, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{formatLabel(c)}</option>
                ))}
              </select>
              <input
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100"
                placeholder="Contact name"
                value={newProspect.contactName}
                onChange={(e) => setNewProspect({ ...newProspect, contactName: e.target.value })}
              />
              <input
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100"
                placeholder="Contact email"
                value={newProspect.contactEmail}
                onChange={(e) => setNewProspect({ ...newProspect, contactEmail: e.target.value })}
              />
              <input
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100"
                placeholder="Contact phone"
                value={newProspect.contactPhone}
                onChange={(e) => setNewProspect({ ...newProspect, contactPhone: e.target.value })}
              />
              <input
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100"
                placeholder="Notes"
                value={newProspect.notes}
                onChange={(e) => setNewProspect({ ...newProspect, notes: e.target.value })}
              />
            </div>
            <button
              type="button"
              disabled={busyIds.has('new-prospect') || !newProspect.name.trim()}
              onClick={addProspect}
              className="text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50"
            >
              Save prospect
            </button>
          </div>
        )}

        {loading ? (
          <p className="text-xs text-slate-500">Loading...</p>
        ) : prospects.length === 0 ? (
          <p className="text-xs text-slate-500">No prospects logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-800">
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Stage</th>
                  <th className="py-2 pr-3">Contact</th>
                  <th className="py-2 pr-3">Updated</th>
                  <th className="py-2 pr-3"></th>
                </tr>
              </thead>
              <tbody>
                {prospects.map((p) => (
                  <tr key={p.id} className="border-b border-slate-900">
                    <td className="py-2 pr-3 font-semibold text-slate-200">{p.name}</td>
                    <td className="py-2 pr-3 text-slate-400">{formatLabel(p.category)}</td>
                    <td className="py-2 pr-3">
                      <select
                        value={p.stage}
                        disabled={busyIds.has(p.id)}
                        onChange={(e) => updateStage(p, e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded px-1.5 py-1 text-[10px] text-slate-200"
                      >
                        {STAGES.map((s) => (
                          <option key={s} value={s}>{formatLabel(s)}</option>
                        ))}
                      </select>
                      <StatusBadge label={formatLabel(p.stage)} tone={STAGE_TONE[p.stage] || 'neutral'} size="xs" className="ml-2 hidden sm:inline-flex" />
                    </td>
                    <td className="py-2 pr-3 text-slate-400">{p.contact_name || p.contact_email || p.contact_phone || '—'}</td>
                    <td className="py-2 pr-3 text-slate-500">{new Date(p.updated_at).toLocaleDateString('en-ZA')}</td>
                    <td className="py-2 pr-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyIds.has(p.id)}
                          onClick={() => logActivity(p.id)}
                          className="text-[10px] font-semibold px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-50"
                        >
                          Log activity
                        </button>
                        <button
                          type="button"
                          disabled={busyIds.has(p.id)}
                          onClick={() => deleteProspect(p.id)}
                          className="text-[10px] font-semibold px-2 py-1 rounded bg-rose-950/40 hover:bg-rose-900/40 text-rose-300 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
