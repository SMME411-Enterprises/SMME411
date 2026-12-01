import { api } from '../api/APIClient';

/**
 * Wallet Engine - Handles electronic ZAR balances, simulated Ozow / Payfast instant EFT gateways,
 * B2B trading payouts, transaction audits, and cash drawer reconciliation discrepancies.
 *
 * This used to run entirely on browser localStorage, with no backend
 * table backing wallet balance or transaction history at all -- a trader
 * using two devices got two separate, never-reconciled balances, and
 * clearing site data permanently wiped it with no server-side recovery
 * path. Every method below now calls the real backend/routes/wallet.js
 * endpoints (wallets/wallet_transactions, 468_wallet_and_pos_sync.sql),
 * which apply balance changes atomically server-side -- no local caching
 * or offline queueing here, since a stale local balance is exactly the
 * two-devices-disagree problem this fix closes.
 */

export interface Wallet {
  id: string;
  balance: number;
  currency: 'ZAR';
  status: 'active' | 'frozen' | 'closed';
  createdAt: string;
  lastTransactionAt: string;
}

export interface WalletTransaction {
  id: string;
  walletId: string;
  type: 'deposit' | 'withdrawal' | 'payment' | 'refund' | 'fee';
  amount: number;
  status: 'pending' | 'completed' | 'failed' | 'reversed';
  description: string;
  reference: string;
  paymentMethod?: 'eft' | 'payfast' | 'ozow' | 'cash';
  createdAt: string;
  completedAt?: string;
}

export interface ReconciliationResult {
  status: 'matched' | 'adjusted' | 'alert';
  difference: number;
  message: string;
}

export class WalletEngine {
  public async getWallet(): Promise<Wallet> {
    const res = await api.get<{ success: boolean; wallet: Wallet }>('/wallet');
    return res.wallet;
  }

  public async getTransactions(): Promise<WalletTransaction[]> {
    const res = await api.get<{ success: boolean; transactions: WalletTransaction[] }>('/wallet/transactions');
    return res.transactions;
  }

  public async getCashDrawerBalance(): Promise<number> {
    const res = await api.get<{ success: boolean; cashDrawerBalance: number }>('/wallet');
    return res.cashDrawerBalance;
  }

  public async setCashDrawerBalance(amount: number): Promise<void> {
    await api.post('/wallet/cash-drawer', { amount });
  }

  /**
   * Refuels the wallet. This balance gates real fulfillment elsewhere (POS
   * checkout, wholesale purchase order settlement to real suppliers -- see
   * CoreCommerceDashboard's walletEngine.debit() calls), so an "online
   * gateway" deposit must not credit the balance before a real payment is
   * actually confirmed -- the backend refuses payfast/ozow the same way
   * this did before. cash/eft credit immediately via the real, atomic
   * backend balance update.
   */
  public async deposit(amount: number, method: 'eft' | 'payfast' | 'ozow' | 'cash'): Promise<{ transaction: WalletTransaction; paymentUrl?: string; pending?: boolean; message?: string }> {
    const res = await api.post<{ success: boolean; transaction: WalletTransaction; pending?: boolean; message?: string }>(
      '/wallet/deposit',
      { amount, method }
    );
    return { transaction: res.transaction, pending: res.pending, message: res.message };
  }

  /**
   * Debits money from the digital wallet (e.g. for wholesale purchase orders).
   * The backend applies this atomically (SELECT ... FOR UPDATE) so two
   * concurrent debits from two devices can't both succeed against a
   * balance that only covers one of them -- throws the same
   * "Insufficient funds" message callers already handle.
   */
  public async debit(amount: number, description: string): Promise<WalletTransaction> {
    const res = await api.post<{ success: boolean; transaction: WalletTransaction }>('/wallet/debit', { amount, description });
    return res.transaction;
  }

  /**
   * Reconciles raw cash drawer with expected POS reports
   */
  public async reconcileCash(expectedAmount: number, actualAmount: number): Promise<ReconciliationResult> {
    const res = await api.post<{ success: boolean; status: ReconciliationResult['status']; difference: number; message: string }>(
      '/wallet/reconcile',
      { expectedAmount, actualAmount }
    );
    return { status: res.status, difference: res.difference, message: res.message };
  }
}

export const walletEngine = new WalletEngine();
