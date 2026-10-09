// src/lib/banking/BankVerificationService.ts

import { supabase } from '../db/supabase';
import { TRUST_SCORE_BASELINE, clampTrustScore } from '../score/trustScale';

export interface BankAccount {
  id: string;
  businessId: string;
  accountHolderName: string;
  bankName: string;
  accountNumber: string;
  branchCode?: string;
  accountType: 'cheque' | 'savings' | 'business';
  verificationStatus: 'pending' | 'processing' | 'verified' | 'failed';
  isPrimary: boolean;
  micro_deposit_amounts?: number[];
  micro_deposit_verified?: boolean;
  verification_attempts?: number;
  verified_at?: string;
  created_at?: string;
}

class BankVerificationService {
  // 1. Submit bank account for verification (micro-deposit method)
  async submitForVerification(
    businessId: string,
    accountDetails: {
      accountHolderName: string;
      bankName: string;
      accountNumber: string;
      branchCode?: string;
      accountType: string;
    }
  ): Promise<any> {
    const { data: raw } = await supabase.from('bank_accounts').eq('business_id', businessId).eq('account_number', accountDetails.accountNumber).single();
    if (raw) {
      throw new Error('Bank account already registered');
    }

    // Generate random micro-deposit amounts (R 0.10 - R 0.99)
    const amount1 = Math.floor(Math.random() * 90 + 10) / 100;
    const amount2 = Math.floor(Math.random() * 90 + 10) / 100;

    const newAccount: any = {
      id: `acc-${Date.now()}`,
      business_id: businessId,
      account_holder_name: accountDetails.accountHolderName,
      bank_name: accountDetails.bankName,
      account_number: accountDetails.accountNumber,
      branch_code: accountDetails.branchCode || '',
      account_type: accountDetails.accountType as any,
      verification_status: 'processing',
      verification_method: 'micro_deposit',
      micro_deposit_amounts: [amount1, amount2],
      micro_deposit_verified: false,
      verification_attempts: 0,
      is_primary: false,
      created_at: new Date().toISOString()
    };

    // Insert into client-side supabase sim
    await supabase.from('bank_accounts').insert(newAccount);

    // Also call server API to keep server-side in sync
    try {
      await fetch('/api/banking/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId, ...accountDetails, mock_amounts: [amount1, amount2] })
      });
    } catch (e) {
      console.warn('Network sync with server failed', e);
    }

    return newAccount;
  }

  // 2. Verify micro-deposit amounts
  async verifyMicroDeposits(businessId: string, accountId: string, amount1: number, amount2: number): Promise<boolean> {
    const { data: account } = await supabase.from('bank_accounts').eq('id', accountId).eq('business_id', businessId).single();
    if (!account) throw new Error('Bank account not found');

    const [expected1, expected2] = account.micro_deposit_amounts || [0.15, 0.32];

    const isMatch = Math.abs(amount1 - expected1) < 0.01 && Math.abs(amount2 - expected2) < 0.01;

    if (isMatch) {
      // Mark as verified
      await supabase.from('bank_accounts').update({
        verification_status: 'verified',
        micro_deposit_verified: true,
        verified_at: new Date().toISOString()
      }).eq('id', accountId);

      // Verify business table status
      const { data: biz } = await supabase.from('businesses').eq('id', businessId).single();
      if (biz) {
        const currentTrustScore = biz.trustScore || TRUST_SCORE_BASELINE;
        await supabase.from('businesses').update({
          bankAccountOpened: true,
          bankName: account.bank_name,
          bankAccountNumber: account.account_number,
          trustScore: clampTrustScore(currentTrustScore + 150) // +150 Trust Score boost for linking bank
        }).eq('id', businessId);
      }

      return true;
    }

    const attempts = (account.verification_attempts || 0) + 1;
    await supabase.from('bank_accounts').update({
      verification_attempts: attempts,
      verification_status: attempts >= 3 ? 'failed' : 'processing'
    }).eq('id', accountId);

    return false;
  }

  // 3. Get verified bank accounts
  async getVerifiedAccounts(businessId: string): Promise<BankAccount[]> {
    const { data: list } = await supabase.from('bank_accounts').eq('business_id', businessId).eq('verification_status', 'verified');
    return (list as BankAccount[]) || [];
  }

  // 4. Set primary account
  async setPrimaryAccount(businessId: string, accountId: string): Promise<void> {
    const { data: list } = await supabase.from('bank_accounts').eq('business_id', businessId);
    if (list && Array.isArray(list)) {
      const updated = list.map((acc: any) => ({
        ...acc,
        is_primary: acc.id === accountId
      }));
      await supabase.from('bank_accounts').insert(updated); // Sim upsert/replace
    }
  }
}

export const bankVerification = new BankVerificationService();
