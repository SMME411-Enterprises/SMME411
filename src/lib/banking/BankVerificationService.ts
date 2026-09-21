// src/lib/banking/BankVerificationService.ts

import { supabase } from '../db/supabase';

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
    const { data: raw } = await supabase.from('bank_accounts').select('*').eq('business_id', businessId).eq('account_number', accountDetails.accountNumber).single();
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
      micro_deposit_verified: false,
      verification_attempts: 0,
      is_primary: false,
      created_at: new Date().toISOString()
    };

    // Insert into client-side supabase sim without exposing amounts to client
    await supabase.from('bank_accounts').insert(newAccount);

    // Call server API which generates and stores secret deposit amounts server-side only
    try {
      await fetch('/api/banking/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId, ...accountDetails })
      });
    } catch (e) {
      console.warn('Network sync with server failed', e);
    }

    return newAccount;
  }

  // 2. Verify micro-deposit amounts
  async verifyMicroDeposits(businessId: string, accountId: string, amount1: number, amount2: number): Promise<boolean> {
    const { data: account } = await supabase.from('bank_accounts').select('*').eq('id', accountId).eq('business_id', businessId).single();
    if (!account) throw new Error('Bank account not found');

    const expected1 = account.micro_deposit_amounts?.[0] ?? account.micro_deposit_1;
    const expected2 = account.micro_deposit_amounts?.[1] ?? account.micro_deposit_2;

    if (expected1 === undefined || expected2 === undefined || expected1 === null || expected2 === null) {
      throw new Error('No micro-deposit verification record found on account.');
    }

    const isMatch = (Math.abs(amount1 - expected1) < 0.005 && Math.abs(amount2 - expected2) < 0.005) ||
                    (Math.abs(amount1 - expected2) < 0.005 && Math.abs(amount2 - expected1) < 0.005);

    if (isMatch) {
      // Mark as verified
      await supabase.from('bank_accounts').update({
        verification_status: 'verified',
        micro_deposit_verified: true,
        verified_at: new Date().toISOString()
      }).eq('id', accountId);

      // Verify business table status
      const { data: biz } = await supabase.from('businesses').select('*').eq('id', businessId).single();
      if (biz) {
        const currentTrustScore = biz.trustScore || 45;
        await supabase.from('businesses').update({
          bankAccountOpened: true,
          bankName: account.bank_name,
          bankAccountNumber: account.account_number,
          trustScore: Math.min(100, currentTrustScore + 15) // +15 Trust Score boost for linking bank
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
    const { data: list } = await supabase.from('bank_accounts').select('*').eq('business_id', businessId).eq('verification_status', 'verified');
    return (list as BankAccount[]) || [];
  }

  // 4. Set primary account
  async setPrimaryAccount(businessId: string, accountId: string): Promise<void> {
    const { data: list } = await supabase.from('bank_accounts').select('*').eq('business_id', businessId);
    if (list && Array.isArray(list)) {
      const updated = list.map((acc: any) => ({
        ...acc,
        is_primary: acc.id === accountId
      }));
      await supabase.from('bank_accounts').insert(updated); // Sim upsert/replace
    }
  }

  // 5. Submit bank statement document for secure verification. The
  // backend is the sole source of truth here -- this used to also write a
  // "verified" + "+15 trust score" client-side cache directly to Supabase
  // regardless of what the backend actually decided (it never confirms a
  // document's contents, so it only ever queues for manual review; see
  // backend/routes/banking.js's POST /verify-document). A database
  // trigger (supabase/migrations/404_protect_trust_score.sql) now blocks
  // any client-side trust_score write outright, but the misleading intent
  // doesn't belong here either.
  async submitDocumentVerification(
    businessId: string,
    accountDetails: {
      accountHolderName: string;
      bankName: string;
      accountNumber: string;
      branchCode?: string;
      accountType: string;
      documentName: string;
      documentData?: string;
    }
  ): Promise<any> {
    const response = await fetch('/api/banking/verify-document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ businessId, ...accountDetails })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({ message: 'Document upload verification failed' }));
      throw new Error(err.message || 'Document upload verification failed');
    }

    return response.json();
  }

  // 6. Get all verification requests for the caller's own business.
  async getVerificationRequests(businessId: string): Promise<any[]> {
    const response = await fetch(`/api/banking/accounts?businessId=${encodeURIComponent(businessId)}`);
    if (!response.ok) throw new Error('Failed to fetch bank accounts from server');
    const list = await response.json();
    return (Array.isArray(list) ? list : []).map((acc: any) => ({
      id: acc.id,
      bankName: acc.bank_name,
      accountNumber: acc.account_number,
      accountType: acc.account_type,
      accountHolderName: acc.account_holder_name,
      status: acc.verification_status,
      verificationMethod: acc.verification_method || 'micro_deposit',
      createdAt: acc.created_at,
      expiresAt: new Date(new Date(acc.created_at || Date.now()).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
    }));
  }

  // 7. Get bank/credit score for the caller's own business.
  async getBankTrustScore(businessId: string): Promise<any | null> {
    try {
      const response = await fetch(`/api/banking/score/${encodeURIComponent(businessId)}`);
      if (!response.ok) throw new Error('Failed to fetch bank score from server');
      const data = await response.json();
      return data.score || null;
    } catch (e) {
      console.warn('Bank trust score unavailable:', e);
      return null;
    }
  }

  // 8. Initiate verification with custom method support.
  async initiateVerification(businessId: string, data: {
    bankName: string;
    accountNumber: string;
    accountType: string;
    branchCode?: string;
    accountHolderName: string;
    verificationMethod?: string;
  }): Promise<any> {
    const response = await fetch('/api/banking/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessId,
        bankName: data.bankName,
        accountNumber: data.accountNumber,
        accountType: data.accountType,
        branchCode: data.branchCode || '',
        accountHolderName: data.accountHolderName,
        verificationMethod: data.verificationMethod || 'micro_deposit'
      })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({ message: 'Verification initiation failed' }));
      throw new Error(err.message || 'Verification initiation failed');
    }

    const resData = await response.json();
    return { id: resData.accountId, accountHolderName: data.accountHolderName, bankName: data.bankName, accountNumber: data.accountNumber, accountType: data.accountType, status: 'processing', verificationMethod: data.verificationMethod || 'micro_deposit', createdAt: new Date().toISOString() };
  }

  // 9. Verify micro deposits using accountId -- points at the real backend
  // endpoint (POST /verify-amounts), which was never actually reachable
  // before (this called a path, /api/banking/verify/micro-deposits, that
  // doesn't exist on the server, so this always 404'd).
  async verifyMicroDepositsWithRequestId(requestId: string, amount1: number, amount2: number, businessId: string): Promise<any> {
    const response = await fetch('/api/banking/verify-amounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        businessId,
        accountId: requestId,
        amount1,
        amount2
      })
    });

    const data = await response.json().catch(() => ({ success: false, message: 'Verification matching failed' }));
    if (!response.ok) {
      return { success: false, verified: false, message: data.message || 'Verification matching failed' };
    }
    return { success: data.success, verified: data.success, message: data.message };
  }
}

export const bankVerification = new BankVerificationService();
