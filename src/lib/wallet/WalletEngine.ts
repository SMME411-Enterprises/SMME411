import { safeStorage as localStorage } from '../safeStorage';

/**
 * Wallet Engine - Handles electronic ZAR balances, simulated Ozow / Payfast instant EFT gateways,
 * B2B trading payouts, transaction audits, and cash drawer reconciliation discrepancies.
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
  private WALLET_KEY = 'smme411_wallet_v1';
  private TRANSACTIONS_KEY = 'smme411_wallet_transactions_v1';
  private DRAWER_KEY = 'smme411_cash_drawer_v1';

  private defaultWallet: Wallet = {
    id: 'W-982-SND',
    balance: 7850.00, // Starts with comfortable balance so trader can pay suppliers
    currency: 'ZAR',
    status: 'active',
    createdAt: '2026-05-15T09:00:00Z',
    lastTransactionAt: '2026-06-04T12:00:00Z'
  };

  private defaultTransactions: WalletTransaction[] = [
    {
      id: 'WTX-901',
      walletId: 'W-982-SND',
      type: 'deposit',
      amount: 5000.00,
      status: 'completed',
      description: 'Capital Topup via Ozow Instant EFT',
      reference: 'OZOW-INST-7832',
      paymentMethod: 'ozow',
      createdAt: '2026-06-03T14:15:00Z',
      completedAt: '2026-06-03T14:15:20Z'
    },
    {
      id: 'WTX-902',
      walletId: 'W-982-SND',
      type: 'payment',
      amount: -1250.00,
      status: 'completed',
      description: 'Wholesale Purchase Code Metro Stock order',
      reference: 'METRO009-PO',
      paymentMethod: 'payfast',
      createdAt: '2026-06-04T09:12:00Z',
      completedAt: '2026-06-04T09:12:35Z'
    },
    {
      id: 'WTX-903',
      walletId: 'W-982-SND',
      type: 'deposit',
      amount: 4100.00,
      status: 'completed',
      description: 'Card clearing settlements transfer',
      reference: 'YOCO-CLEAR-49219',
      paymentMethod: 'eft',
      createdAt: '2026-06-04T12:00:00Z',
      completedAt: '2026-06-04T12:00:15Z'
    }
  ];

  constructor() {
    if (!localStorage.getItem(this.WALLET_KEY)) {
      localStorage.setItem(this.WALLET_KEY, JSON.stringify(this.defaultWallet));
    }
    if (!localStorage.getItem(this.TRANSACTIONS_KEY)) {
      localStorage.setItem(this.TRANSACTIONS_KEY, JSON.stringify(this.defaultTransactions));
    }
    if (!localStorage.getItem(this.DRAWER_KEY)) {
      localStorage.setItem(this.DRAWER_KEY, '1480.00'); // Cash register hard currency starting amount
    }

    // Sync helper global
    this.refreshPerspectives();
  }

  private refreshPerspectives() {
    const w = this.getWalletSync();
    localStorage.setItem('smme411_wallet_balance_v1', w.balance.toString());
  }

  public getWalletSync(): Wallet {
    const data = localStorage.getItem(this.WALLET_KEY);
    return data ? JSON.parse(data) : this.defaultWallet;
  }

  public async getWallet(): Promise<Wallet> {
    return this.getWalletSync();
  }

  public async getTransactions(): Promise<WalletTransaction[]> {
    const data = localStorage.getItem(this.TRANSACTIONS_KEY);
    return data ? JSON.parse(data) : [];
  }

  public async getCashDrawerBalance(): Promise<number> {
    const val = localStorage.getItem(this.DRAWER_KEY) || '1480.00';
    return parseFloat(val);
  }

  public async setCashDrawerBalance(amount: number): Promise<void> {
    localStorage.setItem(this.DRAWER_KEY, amount.toFixed(2));
  }

  /**
   * Refuels the wallet with simulated external payment verification redirection URLs
   */
  public async deposit(amount: number, method: 'eft' | 'payfast' | 'ozow' | 'cash'): Promise<{ transaction: WalletTransaction; paymentUrl?: string }> {
    const wallet = await this.getWallet();
    const newBalance = wallet.balance + amount;

    // Update wallet balance
    const updatedWallet: Wallet = {
      ...wallet,
      balance: newBalance,
      lastTransactionAt: new Date().toISOString()
    };
    localStorage.setItem(this.WALLET_KEY, JSON.stringify(updatedWallet));

    // Construct the audit block
    const transaction: WalletTransaction = {
      id: `WTX-${Math.floor(100 + Math.random() * 900)}-DEP`,
      walletId: wallet.id,
      type: 'deposit',
      amount,
      status: 'completed',
      description: `Refuel Deposit via ${method.toUpperCase()}`,
      reference: `${method.toUpperCase()}-REF-${Math.floor(1000 + Math.random() * 9000)}`,
      paymentMethod: method,
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString()
    };

    const list = await this.getTransactions();
    list.unshift(transaction);
    localStorage.setItem(this.TRANSACTIONS_KEY, JSON.stringify(list));

    this.refreshPerspectives();

    // Standard redirect simulation links
    let paymentUrl: string | undefined;
    if (method === 'ozow') {
      paymentUrl = `https://pay.ozow.com/pay/instant-eft-simulation?amount=${amount}&ref=${transaction.reference}`;
    } else if (method === 'payfast') {
      try {
        const { PaymentGatewayService } = await import('../revenue/PaymentGateways');
        const gateway = new PaymentGatewayService();
        const response = await gateway.initializePayment({
          id: transaction.reference,
          amount,
          itemName: 'SMME411_Deposit',
          itemDescription: `Refuel Deposit via PAYFAST`,
          customerName: 'SMME Trader',
          customerEmail: 'trader@smme411.biz',
          paymentMethod: 'payfast'
        });
        paymentUrl = response.paymentUrl;
      } catch (err) {
        // Fallback to standard sandbox if any error
        paymentUrl = `https://sandbox.payfast.co.za/eng/process?merchant_id=10000100&amount=${amount}&item_name=SMME411_Deposit`;
      }
    }

    return { transaction, paymentUrl };
  }

  /**
   * Debits money from the digital wallet (e.g. for wholesale purchase orders)
   */
  public async debit(amount: number, description: string): Promise<WalletTransaction> {
    const wallet = await this.getWallet();

    if (wallet.balance < amount) {
      throw new Error(`Insufficient funds inside your SMME411 wallet. Available: R${wallet.balance.toFixed(2)}`);
    }

    const newBalance = wallet.balance - amount;
    const updatedWallet: Wallet = {
      ...wallet,
      balance: newBalance,
      lastTransactionAt: new Date().toISOString()
    };
    localStorage.setItem(this.WALLET_KEY, JSON.stringify(updatedWallet));

    const transaction: WalletTransaction = {
      id: `WTX-${Math.floor(100 + Math.random() * 900)}-DEB`,
      walletId: wallet.id,
      type: 'withdrawal',
      amount: -amount,
      status: 'completed',
      description,
      reference: `DEB-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString()
    };

    const list = await this.getTransactions();
    list.unshift(transaction);
    localStorage.setItem(this.TRANSACTIONS_KEY, JSON.stringify(list));

    this.refreshPerspectives();

    return transaction;
  }

  /**
   * Reconciles raw cash drawer with expected POS reports
   */
  public async reconcileCash(expectedAmount: number, actualAmount: number): Promise<ReconciliationResult> {
    const difference = actualAmount - expectedAmount;
    const tolerance = 15; // R15 standard retail grace range for coins change leeway

    if (Math.abs(difference) <= tolerance) {
      // Perfect match, save current drawer count
      await this.setCashDrawerBalance(actualAmount);
      return {
        status: 'matched',
        difference: 0,
        message: 'Physical drawer and digital sales logs matched perfectly within the tolerance limit.'
      };
    }

    if (difference > 0) {
      // There is surplus hard currency (Overage) - adjust log
      await this.setCashDrawerBalance(actualAmount);
      
      // Update wallet or record as positive adjustment
      const wallet = await this.getWallet();
      const transaction: WalletTransaction = {
        id: `WTX-${Math.floor(100 + Math.random() * 900)}-REC`,
        walletId: wallet.id,
        type: 'deposit',
        amount: difference,
        status: 'completed',
        description: `Cash Reconciliation Overage adjustment`,
        reference: `RECON-OVER-${Date.now().toString().slice(-5)}`,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString()
      };
      
      const list = await this.getTransactions();
      list.unshift(transaction);
      localStorage.setItem(this.TRANSACTIONS_KEY, JSON.stringify(list));

      return {
        status: 'adjusted',
        difference,
        message: `Surplus of R${difference.toFixed(2)} identified. Recorded automatically as cashover adjustment.`
      };
    } else {
      // Discrepancy deficit (Shortage) - triggers alerts and logs
      await this.setCashDrawerBalance(actualAmount);

      // Save a warning log inside the wallet feed with negative factor
      const wallet = await this.getWallet();
      const transaction: WalletTransaction = {
        id: `WTX-${Math.floor(100 + Math.random() * 900)}-REC`,
        walletId: wallet.id,
        type: 'withdrawal',
        amount: difference,
        status: 'completed',
        description: `Cash discrepancy deficit (Shortage identified during count)`,
        reference: `RECON-SHORT-${Date.now().toString().slice(-5)}`,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString()
      };

      const list = await this.getTransactions();
      list.unshift(transaction);
      localStorage.setItem(this.TRANSACTIONS_KEY, JSON.stringify(list));

      return {
        status: 'alert',
        difference,
        message: `WARNING: A shortage of R${Math.abs(difference).toFixed(2)} detected in the physical register. Under investigation.`
      };
    }
  }
}

export const walletEngine = new WalletEngine();
