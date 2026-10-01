// src/lib/kazang/kazang.service.ts
import { supabase } from '../db/supabase';
import { api } from '../api/APIClient';
import { logInfo, logError } from '../logger';

const KAZANG_BASE_URL = process.env.KAZANG_BASE_URL || 'https://realtime.abc.co.zm:8443/KazangPaymentGateway/api/GateWay';

export interface KazangTransactionRequest {
  amount: number;              // Required - transaction amount
  service_description: string; // Required - description of service
  client_reference: string;    // Required - your reference ID
  cancel_url: string;          // Required - redirect on cancellation
  success_url: string;         // Required - redirect on success
}

export interface KazangTransactionResponse {
  ID: string;                  // Unique transaction identifier
  url: string;                 // Payment URL to redirect user
}

export interface KazangSuccessResponse {
  id: string;           // Your transaction ID
  cell: string;         // Customer's mobile number
  network: string;      // Mobile network provider
  kazang_ref: string;   // Kazang reference for reconciliation
}

/**
 * Initiates a new Kazang transaction (Online Payment API)
 */
export async function createKazangTransaction(
  businessId: string,
  request: KazangTransactionRequest
): Promise<KazangTransactionResponse> {
  // Input parameter validation
  if (!businessId) {
    throw new Error('Business ID is required to create a Kazang transaction');
  }
  if (!request.amount || request.amount <= 0) {
    throw new Error('Transaction amount must be a positive number greater than zero');
  }
  if (!request.client_reference) {
    throw new Error('Client reference is required for audit reconciliation');
  }

  const apiKey = process.env.KAZANG_API_KEY;

  // Real API invocation if API key is present
  if (apiKey) {
    try {
      logInfo('Initiating real Kazang payment gateway transaction', { businessId, amount: request.amount });
      const response = await fetch(`${KAZANG_BASE_URL}/CreateTransaction`, {
        method: 'POST',
        headers: {
          'API_KEY': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          API_KEY: apiKey,
          amount: request.amount,
          service_description: request.service_description,
          client_reference: request.client_reference,
          cancel_url: request.cancel_url,
          success_url: request.success_url,
        }),
      });

      if (!response.ok) {
        throw new Error(`Kazang API error: ${response.statusText} (${response.status})`);
      }
      return await response.json();
    } catch (error) {
      // A configured API key means this business expects a real payment.
      // Silently falling back to a simulated transaction here would return
      // a payload indistinguishable from a real one while no money or VAS
      // service actually moves — surface the failure instead of hiding it.
      logError(error, { context: 'real_kazang_api_failure', businessId, request });
      throw error instanceof Error
        ? error
        : new Error('Kazang payment gateway request failed');
    }
  }

  // Fallback / Simulation Mode (only reached when no KAZANG_API_KEY is configured at all)
  const simulatedId = `kt-${Math.random().toString(36).substring(2, 9)}`;
  const paymentUrl = `${window.location.origin}/api/kazang/pay?id=${simulatedId}&amount=${request.amount}&desc=${encodeURIComponent(request.service_description)}&success=${encodeURIComponent(request.success_url)}&cancel=${encodeURIComponent(request.cancel_url)}`;

  logInfo('Generating simulated Kazang payment payload', { simulatedId, businessId, amount: request.amount });

  // Create pending transaction in simulated database
  const newTx = {
    id: simulatedId,
    business_id: businessId,
    transaction_type: getTxTypeFromDesc(request.service_description),
    amount: request.amount,
    fee: 0,
    commission: Number((request.amount * 0.05).toFixed(2)), // 5% commission
    kazang_ref: null,
    local_id: request.client_reference,
    client_reference: request.client_reference,
    status: 'pending',
    metadata: { service_description: request.service_description },
    created_at: new Date().toISOString(),
    completed_at: null,
    updated_at: new Date().toISOString()
  };

  const { error } = await supabase.from('kazang_transactions').insert(newTx);
  if (error) {
    logError(error, { context: 'persist_pending_kazang_transaction_error', businessId, transactionId: simulatedId });
  }

  return {
    ID: simulatedId,
    url: paymentUrl
  };
}

/**
 * Handle success callback from Kazang transaction completion
 */
export async function handleKazangSuccess(params: KazangSuccessResponse, businessId: string): Promise<void> {
  if (!params.id) {
    throw new Error('Transaction ID is required to process success callback');
  }
  if (!businessId) {
    throw new Error('Business ID is required to credit the merchant wallet');
  }

  logInfo('Processing successful Kazang callback confirmation', { transactionId: params.id, businessId });

  // Try to find the existing transaction and retrieve its type and amount
  const { data: existingTx, error: fetchTxError } = await supabase
    .from('kazang_transactions')
    .select('*')
    .eq('id', params.id)
    .single();

  if (fetchTxError) {
    logError(fetchTxError, { context: 'fetch_existing_transaction_failed', transactionId: params.id });
  }

  const txType = existingTx?.transaction_type || 'airtime';
  const txAmount = existingTx?.amount || 50.0;
  const calcCommission = Number((txAmount * 0.05).toFixed(2));

  const updatedTx = {
    status: 'completed',
    customer_cell: params.cell,
    customer_network: params.network,
    kazang_ref: params.kazang_ref,
    commission: calcCommission,
    completed_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const { error: updateTxError } = await supabase
    .from('kazang_transactions')
    .update(updatedTx)
    .eq('id', params.id);

  if (updateTxError) {
    logError(updateTxError, { context: 'update_transaction_status_failed', transactionId: params.id });
  }

  // Update wallet balances (cached)
  const { data: wallet, error: fetchWalletError } = await supabase
    .from('kazang_wallets')
    .select('*')
    .eq('business_id', businessId)
    .single();

  if (fetchWalletError) {
    logError(fetchWalletError, { context: 'fetch_wallet_failed', businessId });
  }

  if (wallet) {
    // commission is earned, so balance goes up by commission
    const currentBalance = Number(wallet.balance || 0);
    const newBalance = Number((currentBalance + calcCommission).toFixed(2));
    
    const { error: updateWalletError } = await supabase
      .from('kazang_wallets')
      .update({
        balance: newBalance,
        last_sync_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('business_id', businessId);

    if (updateWalletError) {
      logError(updateWalletError, { context: 'update_wallet_balance_failed', businessId });
    }
  }

  // Award Trust Points for transaction volume (using core platformActivity component)
  // TrustScoreEngine constructs a privileged (service-role) Supabase client and
  // can only run server-side, so this goes through the backend's trust-scoring
  // route instead of instantiating it here.
  try {
    await api.post('/trust/points/' + encodeURIComponent(businessId), {
      component: 'platformActivity',
      points: 5,
      reason: `Kazang ${txType.toUpperCase()} sales volume R${txAmount} validated`,
      metadata: { transactionId: params.id, amount: txAmount }
    });
  } catch (error) {
    logError(error, { context: 'award_trust_points_error', businessId, transactionId: params.id });
  }

  // Update daily summaries
  try {
    await updateDailySummary(businessId, new Date().toISOString().split('T')[0]);
  } catch (err) {
    logError(err, { context: 'update_daily_summary_error', businessId });
  }
}

/**
 * Links a physical or virtual Kazang merchant terminal to SMME411.
 *
 * No real Kazang merchant-verification API is called here -- this is
 * self-service registration, the same "known gap" posture used elsewhere
 * in this codebase (e.g. funder_profiles/agency_partners) where no real
 * identity/relationship verification exists yet. It previously fabricated
 * a fake-looking `api_key_hash` (implying a real credential was verified
 * and hashed) and silently credited a starting demo balance of R1000 --
 * both removed: a merchant record with no real hash on file, and a wallet
 * that starts at zero like any other new account.
 */
export async function linkMerchantTerminal(
  businessId: string,
  merchantCode: string,
  terminalId: string,
  terminalType: 'vas' | 'card' | 'both'
): Promise<any> {
  if (!businessId || !merchantCode || !terminalId) {
    throw new Error('Validation failed: businessId, merchantCode, and terminalId are required to link a terminal');
  }

  logInfo('Registering Kazang merchant terminal (self-service, unverified against Kazang)', { businessId, merchantCode, terminalId });

  const existingMerchant = {
    business_id: businessId,
    merchant_code: merchantCode,
    api_key_hash: null,
    terminal_id: terminalId,
    terminal_type: terminalType,
    is_active: true,
    metadata: { registered_by: 'SMME411 OS Web', verified_with_kazang: false },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from('kazang_merchants')
    .upsert(existingMerchant)
    .select('*');

  if (error) {
    logError(error, { context: 'link_merchant_terminal_database_error', businessId });
    throw new Error(`Failed to link Kazang merchant: ${error.message}`);
  }

  // Initialize wallet for business if not exists -- starts at zero, like
  // any new account; no money exists until a real sale earns commission.
  const { data: wallet } = await supabase
    .from('kazang_wallets')
    .select('*')
    .eq('business_id', businessId)
    .single();

  if (!wallet) {
    const { error: insertWalletError } = await supabase.from('kazang_wallets').insert({
      business_id: businessId,
      balance: 0.00,
      pending_balance: 0.00,
      last_sync_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
    if (insertWalletError) {
      logError(insertWalletError, { context: 'initialize_wallet_error', businessId });
    }
  }

  return data;
}

/**
 * Looks up the real merchant terminal link record for a business, if any
 * -- used so the UI shows "Terminal Connected" only when a real
 * kazang_merchants row actually exists, never as an assumed default.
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
    // fabricated non-zero balance a merchant never actually earned.
    const defaultWallet = {
      business_id: businessId,
      balance: 0.00,
      pending_balance: 0.00,
      last_sync_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    const { error: insertError } = await supabase.from('kazang_wallets').insert(defaultWallet);
    if (insertError) {
      logError(insertError, { context: 'insert_default_wallet_error', businessId });
    }
    return defaultWallet;
  }
  return data;
}

/**
 * Sells Value-Added Services (VAS) like airtime, electricity, dstv, bill payments
 */
export async function sellVAS(
  businessId: string,
  serviceType: 'airtime' | 'electricity' | 'dstv' | 'bill_payment',
  amount: number,
  customerCell: string,
  details?: Record<string, any>
): Promise<any> {
  if (!businessId) {
    throw new Error('Business ID is required to sell Value-Added Services');
  }
  if (!amount || amount <= 0) {
    throw new Error('VAS transaction amount must be greater than zero');
  }
  if (!customerCell || customerCell.trim() === '') {
    throw new Error('Recipient details (cell phone or account ID) must be provided');
  }

  const localId = `TXN-${Date.now().toString().slice(-6)}`;
  const clientRef = `REF-${localId}`;

  logInfo('Processing VAS request', { businessId, serviceType, amount, customerCell });

  // 1. Check wallet balance
  const wallet = await getMerchantWallet(businessId);
  if (wallet.balance < amount) {
    throw new Error(`Insufficient wallet balance. Available: R${wallet.balance}, Required: R${amount}`);
  }

  // 2. Create Kazang Transaction
  const request: KazangTransactionRequest = {
    amount,
    service_description: `${serviceType.toUpperCase()} Sale for ${customerCell}`,
    client_reference: clientRef,
    cancel_url: `${window.location.origin}/api/kazang/cancel`,
    success_url: `${window.location.origin}/api/kazang/success`
  };

  const response = await createKazangTransaction(businessId, request);

  // 3. Subtract amount from wallet balance (simulating real-time debit)
  const newBalance = Number((Number(wallet.balance) - amount).toFixed(2));
  const { error: walletUpdateError } = await supabase
    .from('kazang_wallets')
    .update({
      balance: newBalance,
      last_sync_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .eq('business_id', businessId);

  if (walletUpdateError) {
    logError(walletUpdateError, { context: 'deduct_wallet_balance_failed', businessId });
    throw new Error(`Failed to update wallet ledger balance during sales debit`);
  }

  // 4. Only auto-complete in simulation mode (no KAZANG_API_KEY configured),
  // where there is no real gateway to wait on and this function itself is
  // the entire "transaction". When a real API key is configured,
  // createKazangTransaction above actually contacted Kazang's live gateway
  // -- completion must wait for its real, signed webhook callback
  // (backend/routes/kazang.js POST /webhook), never assumed here.
  const hasRealApiKey = typeof process !== 'undefined' && !!process.env.KAZANG_API_KEY;
  if (!hasRealApiKey) {
    const kazangRef = `KZG-${Math.floor(100000 + Math.random() * 900000)}`;
    const mtnNetworks = ['MTN', 'Vodacom', 'Cell C', 'Telkom', 'Eskom', 'Multichoice'];
    const network = details?.network || mtnNetworks[Math.floor(Math.random() * mtnNetworks.length)];

    await handleKazangSuccess({
      id: response.ID,
      cell: customerCell,
      network: network,
      kazang_ref: kazangRef
    }, businessId);

    return {
      success: true,
      simulated: true,
      transactionId: response.ID,
      kazangRef,
      clientReference: clientRef,
      commissionEarned: Number((amount * 0.05).toFixed(2)),
      newBalance
    };
  }

  return {
    success: true,
    simulated: false,
    pending: true,
    transactionId: response.ID,
    paymentUrl: response.url,
    clientReference: clientRef,
    newBalance
  };
}

/**
 * Help helper to compute transaction type
 */
function getTxTypeFromDesc(desc: string): any {
  const low = desc.toLowerCase();
  if (low.includes('airtime')) return 'airtime';
  if (low.includes('electricity')) return 'electricity';
  if (low.includes('dstv')) return 'dstv';
  if (low.includes('bill')) return 'bill_payment';
  if (low.includes('card')) return 'card_payment';
  if (low.includes('withdrawal')) return 'cash_withdrawal';
  return 'supplier_payment';
}

/**
 * Helper to update daily summary inside DB
 */
async function updateDailySummary(businessId: string, dateStr: string): Promise<void> {
  const { data: txs } = await supabase
    .from('kazang_transactions')
    .select('*')
    .eq('business_id', businessId)
    .eq('status', 'completed');

  if (!txs) return;

  const todayTxs = txs.filter((t: any) => t.created_at && t.created_at.startsWith(dateStr));
  const totalAmount = todayTxs.reduce((sum: number, t: any) => sum + Number(t.amount || 0), 0);
  const totalCommission = todayTxs.reduce((sum: number, t: any) => sum + Number(t.commission || 0), 0);
  
  const byType: Record<string, number> = {};
  for (const t of todayTxs) {
    byType[t.transaction_type] = (byType[t.transaction_type] || 0) + 1;
  }

  const existingSummary = {
    business_id: businessId,
    date: dateStr,
    total_transactions: todayTxs.length,
    total_amount: Number(totalAmount.toFixed(2)),
    total_commission: Number(totalCommission.toFixed(2)),
    by_type: byType
  };

  const { error } = await supabase
    .from('kazang_daily_summary')
    .upsert(existingSummary);

  if (error) {
    logError(error, { context: 'upsert_daily_summary_database_error', businessId });
  }
}
