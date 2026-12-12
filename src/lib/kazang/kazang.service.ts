// src/lib/kazang/kazang.service.ts
import { supabase } from '../db/supabase';
import { api, APIError } from '../api/APIClient';
import { logInfo, logError } from '../logger';

export interface KazangSellResult {
  success: boolean;
  simulated: boolean;
  pending?: boolean;
  transactionId: string;
  kazangRef?: string;
  clientReference: string;
  commissionEarned?: number;
  paymentUrl?: string;
  newBalance: number;
}

// api.post()/api.get() throw APIError with the raw response body as the
// message on any non-2xx status (see APIClient.request) -- for our JSON
// error bodies ({ success: false, error: "..." }) that reads as an ugly
// raw JSON string if shown to a trader as-is, so unwrap the real message
// before it reaches a notification toast.
function extractApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof APIError) {
    try {
      const parsed = JSON.parse(err.message);
      if (parsed?.error) return parsed.error;
    } catch {
      // Not JSON -- fall through to the raw message below.
    }
    return err.message || fallback;
  }
  return err instanceof Error ? err.message : fallback;
}

/**
 * Links a physical or virtual Kazang merchant terminal to the caller's OWN
 * business.
 *
 * This used to upsert kazang_merchants directly from the browser -- but
 * that table only grants authenticated users a SELECT policy (writes are
 * service-role only, see 405_fix_rls_gaps.sql), and api_key_hash was NOT
 * NULL while this honestly inserts null (no real Kazang verification
 * exists), so every real call was rejected twice over: first by RLS, then
 * by the DB constraint even if RLS had allowed it. Now a thin client over
 * backend/routes/kazang.js's POST /terminal/link, which performs the write
 * with the service-role client and resolves "own business" from the
 * caller's auth token rather than trusting a client-supplied businessId.
 *
 * No real Kazang merchant-verification API is called anywhere -- this is
 * self-service registration, the same "known gap" posture used elsewhere
 * in this codebase. A newly linked business's wallet starts at zero, like
 * any other new account.
 */
export async function linkMerchantTerminal(
  _businessId: string,
  merchantCode: string,
  terminalId: string,
  terminalType: 'vas' | 'card' | 'both'
): Promise<any> {
  if (!merchantCode || !terminalId) {
    throw new Error('Validation failed: merchantCode and terminalId are required to link a terminal');
  }

  logInfo('Registering Kazang merchant terminal (self-service, unverified against Kazang)', { merchantCode, terminalId });

  try {
    const res = await api.post<{ success: boolean; merchant?: any; error?: string }>('/kazang/terminal/link', {
      merchantCode,
      terminalId,
      terminalType
    });
    if (!res.success || !res.merchant) {
      throw new Error(res.error || 'Failed to link Kazang merchant');
    }
    return res.merchant;
  } catch (err) {
    const message = extractApiErrorMessage(err, 'Failed to link Kazang merchant');
    logError(err, { context: 'link_merchant_terminal_error' });
    throw new Error(message);
  }
}

/**
 * Looks up the real merchant terminal link record for a business, if any
 * -- used so the UI shows "Terminal Connected" only when a real
 * kazang_merchants row actually exists, never as an assumed default.
 *
 * Reads kazang_merchants/kazang_wallets directly via the authenticated
 * Supabase client; the SELECT RLS policy already scopes this to the
 * caller's own business (business_id IN (SELECT id FROM businesses WHERE
 * user_id = auth.uid())), so passing a wrong/foreign businessId here just
 * returns nothing rather than leaking another business's data.
 */
export async function getMerchantLink(businessId: string): Promise<any | null> {
  if (!businessId) return null;
  const { data } = await supabase
    .from('kazang_merchants')
    .select('*')
    .eq('business_id', businessId)
    .eq('is_active', true)
    .maybeSingle();
  return data || null;
}

/**
 * Fetch Cached Kazang Wallet balance
 */
export async function getMerchantWallet(businessId: string): Promise<any> {
  if (!businessId) {
    throw new Error('Business ID is required to fetch merchant wallet balance');
  }

  const { data, error } = await supabase
    .from('kazang_wallets')
    .select('*')
    .eq('business_id', businessId)
    .single();

  if (error || !data) {
    // A wallet that has never sold anything starts at zero -- not a
    // fabricated non-zero balance a merchant never actually earned. This
    // is a read-only in-memory default: kazang_wallets INSERT is
    // service-role only, so the real row gets created server-side (by
    // POST /terminal/link or the first POST /vas/sell), not by this call.
    return {
      business_id: businessId,
      balance: 0.00,
      pending_balance: 0.00,
      last_sync_at: new Date().toISOString()
    };
  }
  return data;
}

/**
 * Sells Value-Added Services (airtime, electricity, DStv, bill payments,
 * card swipes, cash withdrawals, supplier payments) against the caller's
 * OWN business wallet.
 *
 * This used to debit/credit kazang_wallets and insert kazang_transactions
 * directly from the browser -- but, like linkMerchantTerminal above, those
 * tables grant authenticated users SELECT only, so a real signed-in
 * trader's wallet balance could never actually move. It also used to
 * check `typeof process !== 'undefined' && process.env.KAZANG_API_KEY` to
 * decide between a "real" and "simulated" sale -- a backend secret that a
 * browser bundle can never see, so that branch could never fire from here
 * regardless of what's actually configured. Both problems share the same
 * fix: the whole wallet debit / gateway call / commission credit / trust
 * score award sequence now runs server-side (backend/routes/kazang.js
 * POST /vas/sell), where KAZANG_API_KEY actually lives and the
 * service-role client can actually write. `businessId` is accepted for
 * backward compatibility with existing callers but is no longer
 * forwarded -- ownership is resolved from the caller's own auth token,
 * never from a client-supplied id.
 */
export async function sellVAS(
  _businessId: string,
  serviceType: 'airtime' | 'electricity' | 'dstv' | 'bill_payment' | 'card_payment' | 'cash_withdrawal' | 'supplier_payment',
  amount: number,
  customerCell: string,
  details?: Record<string, any>
): Promise<KazangSellResult> {
  if (!amount || amount <= 0) {
    throw new Error('VAS transaction amount must be greater than zero');
  }
  if (!customerCell || customerCell.trim() === '') {
    throw new Error('Recipient details (cell phone or account ID) must be provided');
  }

  logInfo('Processing VAS request', { serviceType, amount, customerCell });

  try {
    const res = await api.post<KazangSellResult & { success: boolean; error?: string }>('/kazang/vas/sell', {
      serviceType,
      amount,
      customerCell,
      details
    });
    if (!res.success) {
      throw new Error(res.error || 'Failed to process sale');
    }
    return res;
  } catch (err) {
    const message = extractApiErrorMessage(err, 'Failed to process sale');
    logError(err, { context: 'sell_vas_error', serviceType, amount });
    throw new Error(message);
  }
}
