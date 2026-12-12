// src/lib/compliance/gdpr-popia.ts
//
// POPIA/GDPR data-subject-rights helpers (access + erasure), scoped to a
// business (the real unit of account in this app -- callers always pass a
// business id, see src/components/legal/DataSubjectRights.tsx).
//
// Previously both functions here targeted tables that have never existed
// in any migration (`transactions`, `orders`, `messages`, `scores`,
// `deletion_logs`), so an "export my data" request silently returned an
// incomplete bundle and a "delete my data" request silently failed to
// write its own compliance log -- both while reporting success. Rewritten
// to use the real tables that actually hold a business's financial,
// sales, conversation and scoring data, and to surface (rather than
// swallow) any query that actually failed.
import { supabase } from '../db/supabase';

export interface UserDataExport {
  user: any;
  financialTransactions: any[];
  sales: any[];
  conversations: any[];
  trustScores: any[];
  exportDate: string;
  // Present only when one or more sections below could not be fetched --
  // an honest signal that this bundle is not necessarily complete, rather
  // than a silent gap.
  incompleteSections?: string[];
}

export async function exportUserData(businessId: string): Promise<UserDataExport> {
  // Real tables keyed by business_id that together make up a business's
  // POPIA/GDPR "right of access" bundle:
  //  - financial_transactions: the real transaction ledger (financial-trust-centre.ts)
  //  - sales: the real sales ledger
  //  - business_conversations: real stored advisor/chat message history
  //  - business_trust_scores: the real per-component trust score record
  const [profile, financialTransactions, sales, conversations, trustScores] = await Promise.all([
    supabase.from('businesses').select('*').eq('id', businessId).single(),
    supabase.from('financial_transactions').select('*').eq('business_id', businessId),
    supabase.from('sales').select('*').eq('business_id', businessId),
    supabase.from('business_conversations').select('*').eq('business_id', businessId),
    supabase.from('business_trust_scores').select('*').eq('business_id', businessId),
  ]);

  if (profile.error || !profile.data) {
    // Without the core business profile this isn't a real export at all --
    // fail honestly instead of returning a mostly-empty bundle as if it
    // were a complete POPIA "access" response.
    const message = profile.error?.message || 'Business profile not found';
    console.error('[GDPR/POPIA] Could not load business profile for export:', message);
    throw new Error(`Could not load business profile for export: ${message}`);
  }

  // Non-fatal: a secondary section failing to fetch shouldn't block the
  // whole export, but it must be disclosed, not silently presented as "no
  // data" (which looks identical to "legitimately empty").
  const incompleteSections: string[] = [];
  if (financialTransactions.error) {
    console.warn('[GDPR/POPIA] Could not fetch financial_transactions for export:', financialTransactions.error.message);
    incompleteSections.push('financialTransactions');
  }
  if (sales.error) {
    console.warn('[GDPR/POPIA] Could not fetch sales for export:', sales.error.message);
    incompleteSections.push('sales');
  }
  if (conversations.error) {
    console.warn('[GDPR/POPIA] Could not fetch business_conversations for export:', conversations.error.message);
    incompleteSections.push('conversations');
  }
  if (trustScores.error) {
    console.warn('[GDPR/POPIA] Could not fetch business_trust_scores for export:', trustScores.error.message);
    incompleteSections.push('trustScores');
  }

  return {
    user: profile.data,
    financialTransactions: financialTransactions.data || [],
    sales: sales.data || [],
    conversations: conversations.data || [],
    trustScores: trustScores.data || [],
    exportDate: new Date().toISOString(),
    incompleteSections: incompleteSections.length > 0 ? incompleteSections : undefined,
  };
}

export async function deleteUserData(
  businessId: string,
  confirmation: string
): Promise<{ success: boolean; error?: string }> {
  // Require confirmation (GDPR/POPIA)
  if (confirmation !== 'DELETE MY DATA') {
    throw new Error('Type "DELETE MY DATA" to confirm');
  }

  // Resolve the business first -- businesses.user_id is the real Supabase
  // Auth user id (see 402_fix_business_ownership.sql), which is what
  // `sessions.user_id` actually needs. The caller only has the business
  // id, and using that directly against sessions.user_id (the previous
  // behaviour) could never match a real row.
  const { data: business, error: businessLookupError } = await supabase
    .from('businesses')
    .select('id, user_id')
    .eq('id', businessId)
    .single();

  if (businessLookupError || !business) {
    const message = businessLookupError?.message || 'Business not found';
    console.error('[GDPR/POPIA] Could not load business for deletion:', message);
    return { success: false, error: `Could not load business for deletion: ${message}` };
  }

  const authUserId = business.user_id || null;
  const impactedTables: string[] = [];
  const errors: string[] = [];

  // Anonymize instead of hard delete (retain analytics). Only real
  // `businesses` columns -- it never had `name`/`phone`/`email`/`address`/
  // `anonymized` columns (PostgREST rejects an update containing ANY
  // unknown column for the whole request), so this update has always
  // silently failed outright. `business_name`, `registration_number`,
  // `tax_number`, `vat_number`, `status` and `deleted_at` are the real
  // columns (001_initial_schema.sql).
  const { error: anonymizeError } = await supabase
    .from('businesses')
    .update({
      business_name: 'DELETED_USER',
      registration_number: null,
      tax_number: null,
      vat_number: null,
      status: 'deleted',
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', businessId);

  if (anonymizeError) {
    console.error('[GDPR/POPIA] Failed to anonymize business record:', anonymizeError.message);
    errors.push(`businesses: ${anonymizeError.message}`);
  } else {
    impactedTables.push('businesses');
  }

  // Delete PII from related tables. `messages` never existed -- the real
  // table holding stored conversation/message content for a business is
  // `business_conversations` (036_business_conversations.sql).
  const { error: conversationsError } = await supabase
    .from('business_conversations')
    .delete()
    .eq('business_id', businessId);

  if (conversationsError) {
    console.error('[GDPR/POPIA] Failed to delete business_conversations:', conversationsError.message);
    errors.push(`business_conversations: ${conversationsError.message}`);
  } else {
    impactedTables.push('business_conversations');
  }

  // sessions.user_id references the real auth user id, not a business id
  // -- only attempt this when one was actually resolved above.
  if (authUserId) {
    const { error: sessionsError } = await supabase
      .from('sessions')
      .delete()
      .eq('user_id', authUserId);

    if (sessionsError) {
      console.error('[GDPR/POPIA] Failed to delete sessions:', sessionsError.message);
      errors.push(`sessions: ${sessionsError.message}`);
    } else {
      impactedTables.push('sessions');
    }
  } else {
    errors.push('sessions: no linked auth user id on this business record, skipped');
  }

  // Log deletion for compliance. `deletion_logs` never existed -- the real
  // table for this is `popia_audit_trail` (012_popia_compliance.sql),
  // which already models exactly this: an actor, an action, and the
  // tables it touched.
  const { error: auditError } = await supabase.from('popia_audit_trail').insert({
    business_id: businessId,
    actor_id: authUserId,
    action: 'record_deleted',
    impacted_tables: impactedTables,
    created_at: new Date().toISOString(),
  });

  if (auditError) {
    console.error('[GDPR/POPIA] Failed to write popia_audit_trail deletion record:', auditError.message);
    errors.push(`popia_audit_trail: ${auditError.message}`);
  }

  // Never report success when a real step actually failed -- the previous
  // version always returned { success: true } regardless of any of the
  // above errors.
  if (errors.length > 0) {
    return { success: false, error: errors.join('; ') };
  }

  return { success: true };
}
