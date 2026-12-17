// src/lib/comms/content-approval-queue.ts
//
// Backs the admin-approved dispatch flow confirmed with the user: the
// agent layer drafts/queues real content here (content_approval_queue,
// migration 504), but nothing reaches a real phone number or inbox until
// an admin explicitly approves and sends it via
// backend/routes/agents.js's /agents/content/send-* endpoints.
import { createServerSupabaseClient } from '../supabase/serverClient';

export interface QueuedContent {
  id: string;
  channel: 'whatsapp' | 'newsletter';
  title: string;
  body: string;
  variables: string[];
  status: 'pending' | 'sent' | 'rejected';
  sent_count: number | null;
  failed_count: number | null;
  opted_out_count: number | null;
  created_at: string;
}

export async function queueContentForApproval(
  channel: 'whatsapp' | 'newsletter',
  title: string,
  body: string,
  variables: string[] = []
): Promise<QueuedContent | null> {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('content_approval_queue')
    .insert({ channel, title, body, variables })
    .select()
    .single();
  if (error) {
    console.warn('[ContentApprovalQueue] Failed to queue content:', error.message);
    return null;
  }
  return data as QueuedContent;
}

export async function getPendingContent(channel?: 'whatsapp' | 'newsletter'): Promise<QueuedContent[]> {
  const supabase = createServerSupabaseClient();
  let query = supabase.from('content_approval_queue').select('*').eq('status', 'pending').order('created_at', { ascending: false });
  if (channel) query = query.eq('channel', channel);
  const { data, error } = await query;
  if (error) {
    console.warn('[ContentApprovalQueue] Failed to list pending content:', error.message);
    return [];
  }
  return (data || []) as QueuedContent[];
}

export async function markReviewed(
  id: string,
  reviewedBy: string,
  outcome: 'sent' | 'rejected',
  counts?: { sentCount?: number; failedCount?: number; optedOutCount?: number }
): Promise<void> {
  const supabase = createServerSupabaseClient();
  await supabase
    .from('content_approval_queue')
    .update({
      status: outcome,
      reviewed_at: new Date().toISOString(),
      reviewed_by: reviewedBy,
      sent_count: counts?.sentCount ?? null,
      failed_count: counts?.failedCount ?? null,
      opted_out_count: counts?.optedOutCount ?? null,
    })
    .eq('id', id);
}
