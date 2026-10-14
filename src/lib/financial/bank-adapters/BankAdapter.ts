// src/lib/financial/bank-adapters/BankAdapter.ts

export interface BankTransaction {
  id: string;
  amount: number;
  type: 'credit' | 'debit' | 'transfer' | 'payment' | 'deposit' | 'withdrawal';
  description: string;
  reference: string;
  category: string;
  transactionDate: Date;
  postedDate: Date;
  balance?: number;
}

export interface BankAccount {
  id: string;
  name: string;
  accountNumber: string;
  accountType: 'cheque' | 'savings' | 'business' | 'trust';
  bankName: string;
  branchCode: string;
  balance: number;
  currency: string;
  status: 'active' | 'inactive' | 'suspended';
  openedDate: Date;
}

export interface BankAdapter {
  name: string;
  code: string;
  
  // Account verification
  verifyAccount(
    accountNumber: string,
    accountHolderName: string,
    branchCode?: string
  ): Promise<{ verified: boolean; account?: BankAccount; error?: string }>;
  
  // Transaction fetching
  getTransactions(
    accountId: string,
    fromDate: Date,
    toDate: Date
  ): Promise<BankTransaction[]>;
  
  // Account health
  getAccountHealth(
    accountId: string
  ): Promise<{
    accountAgeMonths: number;
    avgBalance: number;
    monthlyTurnover: number;
    transactionCount: number;
  }>;
}

export class BankAdapterFactory {
  static getAdapter(bankName: string): BankAdapter | null {
    const adapters: Record<string, () => BankAdapter> = {
      'Standard Bank': () => new StandardBankAdapter(),
      'ABSA': () => new ABSAAdapter(),
      'FNB': () => new FNBAdapter(),
      'Nedbank': () => new NedbankAdapter(),
      'Capitec': () => new CapitecAdapter(),
      'TymeBank': () => new TymeBankAdapter(),
      'African Bank': () => new AfricanBankAdapter(),
      'Discovery Bank': () => new DiscoveryBankAdapter()
    };

    const factory = adapters[bankName];
    return factory ? factory() : null;
  }
}

// Example adapter implementations
class StandardBankAdapter implements BankAdapter {
  name = 'Standard Bank';
  code = 'SBK';

  async verifyAccount(
    accountNumber: string,
    accountHolderName: string,
    branchCode?: string
  ): Promise<{ verified: boolean; account?: BankAccount; error?: string }> {
    if (!accountNumber || accountNumber.length < 9) {
      return { verified: false, error: 'Invalid account number' };
    }
    return {
      verified: true,
      account: {
        id: `std-${Date.now()}`,
        name: accountHolderName,
        accountNumber: accountNumber,
        accountType: 'business',
        bankName: 'Standard Bank',
        branchCode: branchCode || '000000',
        balance: 24500,
        currency: 'ZAR',
        status: 'active',
        openedDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
      }
    };
  }

  async getTransactions(accountId: string, fromDate: Date, toDate: Date): Promise<BankTransaction[]> {
    return [];
  }

  async getAccountHealth(accountId: string) {
    return { accountAgeMonths: 12, avgBalance: 15000, monthlyTurnover: 45000, transactionCount: 45 };
  }
}

class ABSAAdapter implements BankAdapter {
  name = 'ABSA';
  code = 'ABSA';
  async verifyAccount(accountNumber: string, accountHolderName: string, branchCode?: string) {
    return { verified: true, account: { id: `absa-${Date.now()}`, name: accountHolderName, accountNumber, accountType: 'business' as const, bankName: 'ABSA', branchCode: branchCode || '632005', balance: 18900, currency: 'ZAR', status: 'active' as const, openedDate: new Date() } };
  }
  async getTransactions(accountId: string, fromDate: Date, toDate: Date) { return []; }
  async getAccountHealth(accountId: string) { return { accountAgeMonths: 8, avgBalance: 12000, monthlyTurnover: 32000, transactionCount: 29 }; }
}

class FNBAdapter implements BankAdapter {
  name = 'FNB';
  code = 'FNB';
  async verifyAccount(accountNumber: string, accountHolderName: string, branchCode?: string) {
    return { verified: true, account: { id: `fnb-${Date.now()}`, name: accountHolderName, accountNumber, accountType: 'business' as const, bankName: 'FNB', branchCode: branchCode || '250655', balance: 35000, currency: 'ZAR', status: 'active' as const, openedDate: new Date() } };
  }
  async getTransactions(accountId: string, fromDate: Date, toDate: Date) { return []; }
  async getAccountHealth(accountId: string) { return { accountAgeMonths: 18, avgBalance: 25000, monthlyTurnover: 65000, transactionCount: 80 }; }
}

class NedbankAdapter implements BankAdapter {
  name = 'Nedbank';
  code = 'NED';
  async verifyAccount(accountNumber: string, accountHolderName: string, branchCode?: string) {
    return { verified: true, account: { id: `ned-${Date.now()}`, name: accountHolderName, accountNumber, accountType: 'business' as const, bankName: 'Nedbank', branchCode: branchCode || '198765', balance: 15000, currency: 'ZAR', status: 'active' as const, openedDate: new Date() } };
  }
  async getTransactions(accountId: string, fromDate: Date, toDate: Date) { return []; }
  async getAccountHealth(accountId: string) { return { accountAgeMonths: 6, avgBalance: 8000, monthlyTurnover: 20000, transactionCount: 15 }; }
}

class CapitecAdapter implements BankAdapter {
  name = 'Capitec';
  code = 'CAP';
  async verifyAccount(accountNumber: string, accountHolderName: string, branchCode?: string) {
    return { verified: true, account: { id: `cap-${Date.now()}`, name: accountHolderName, accountNumber, accountType: 'business' as const, bankName: 'Capitec', branchCode: branchCode || '470010', balance: 11000, currency: 'ZAR', status: 'active' as const, openedDate: new Date() } };
  }
  async getTransactions(accountId: string, fromDate: Date, toDate: Date) { return []; }
  async getAccountHealth(accountId: string) { return { accountAgeMonths: 4, avgBalance: 6000, monthlyTurnover: 14000, transactionCount: 22 }; }
}

class TymeBankAdapter implements BankAdapter {
  name = 'TymeBank';
  code = 'TYM';
  async verifyAccount(accountNumber: string, accountHolderName: string, branchCode?: string) {
    return { verified: true, account: { id: `tym-${Date.now()}`, name: accountHolderName, accountNumber, accountType: 'business' as const, bankName: 'TymeBank', branchCode: branchCode || '678910', balance: 9000, currency: 'ZAR', status: 'active' as const, openedDate: new Date() } };
  }
  async getTransactions(accountId: string, fromDate: Date, toDate: Date) { return []; }
  async getAccountHealth(accountId: string) { return { accountAgeMonths: 3, avgBalance: 4000, monthlyTurnover: 9500, transactionCount: 12 }; }
}

class AfricanBankAdapter implements BankAdapter {
  name = 'African Bank';
  code = 'AFR';
  async verifyAccount(accountNumber: string, accountHolderName: string, branchCode?: string) {
    return { verified: true, account: { id: `afr-${Date.now()}`, name: accountHolderName, accountNumber, accountType: 'business' as const, bankName: 'African Bank', branchCode: branchCode || '430005', balance: 5000, currency: 'ZAR', status: 'active' as const, openedDate: new Date() } };
  }
  async getTransactions(accountId: string, fromDate: Date, toDate: Date) { return []; }
  async getAccountHealth(accountId: string) { return { accountAgeMonths: 2, avgBalance: 2500, monthlyTurnover: 5000, transactionCount: 8 }; }
}

class DiscoveryBankAdapter implements BankAdapter {
  name = 'Discovery Bank';
  code = 'DIS';
  async verifyAccount(accountNumber: string, accountHolderName: string, branchCode?: string) {
    return { verified: true, account: { id: `dis-${Date.now()}`, name: accountHolderName, accountNumber, accountType: 'business' as const, bankName: 'Discovery Bank', branchCode: branchCode || '679000', balance: 45000, currency: 'ZAR', status: 'active' as const, openedDate: new Date() } };
  }
  async getTransactions(accountId: string, fromDate: Date, toDate: Date) { return []; }
  async getAccountHealth(accountId: string) { return { accountAgeMonths: 14, avgBalance: 35000, monthlyTurnover: 85000, transactionCount: 95 }; }
}
