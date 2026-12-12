// src/lib/banking/BankVerificationService.ts

import { api } from '../api/APIClient';

// backend/routes/banking.js gates every route behind requireAuthenticatedUser
// with no CSRF-exempt bearer-only path, so a raw fetch() here (no Bearer
// token, no CSRF token) always 401s/403s. Pulling the server's message out
// of APIError.message (sometimes raw JSON, sometimes plain text) so callers
// get a readable error instead of a parse failure.
function extractErrorMessage(err: any, fallback: string): string {
  const raw = err?.message;
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed?.message || parsed?.error || fallback;
  } catch {
    return raw || fallback;
  }
}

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
    try {
      return await api.post('/banking/verify-document', { businessId, ...accountDetails });
    } catch (err: any) {
      throw new Error(extractErrorMessage(err, 'Document upload verification failed'));
    }
  }

  // 6. Get all verification requests for the caller's own business.
  async getVerificationRequests(businessId: string): Promise<any[]> {
    let list: any;
    try {
      list = await api.get('/banking/accounts');
    } catch (err: any) {
      throw new Error(extractErrorMessage(err, 'Failed to fetch bank accounts from server'));
    }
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
      const data: any = await api.get(`/banking/score/${encodeURIComponent(businessId)}`);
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
    let resData: any;
    try {
      resData = await api.post('/banking/verify', {
        businessId,
        bankName: data.bankName,
        accountNumber: data.accountNumber,
        accountType: data.accountType,
        branchCode: data.branchCode || '',
        accountHolderName: data.accountHolderName,
        verificationMethod: data.verificationMethod || 'micro_deposit'
      });
    } catch (err: any) {
      throw new Error(extractErrorMessage(err, 'Verification initiation failed'));
    }

    return { id: resData.accountId, accountHolderName: data.accountHolderName, bankName: data.bankName, accountNumber: data.accountNumber, accountType: data.accountType, status: 'processing', verificationMethod: data.verificationMethod || 'micro_deposit', createdAt: new Date().toISOString() };
  }

  // 9. Verify micro deposits using accountId -- points at the real backend
  // endpoint (POST /verify-amounts), which was never actually reachable
  // before (this called a path, /api/banking/verify/micro-deposits, that
  // doesn't exist on the server, so this always 404'd).
  async verifyMicroDepositsWithRequestId(requestId: string, amount1: number, amount2: number, businessId: string): Promise<any> {
    try {
      const data: any = await api.post('/banking/verify-amounts', {
        businessId,
        accountId: requestId,
        amount1,
        amount2
      });
      return { success: data.success, verified: data.success, message: data.message };
    } catch (err: any) {
      // A real "wrong amounts" rejection from the server and a network/auth
      // failure must never be conflated into the same outcome -- doing so
      // would mean an unreachable server (or a missing auth token) reports
      // as "verified: false, please try again" at best, and silently
      // treating ANY error here as a successful verification (as this used
      // to, via BankConnectWorkspace.tsx's now-removed catch-all fallback)
      // would let anyone "verify" a bank account by entering wrong amounts
      // whenever the request simply failed to reach the server.
      return { success: false, verified: false, message: extractErrorMessage(err, 'Verification matching failed') };
    }
  }
}

export const bankVerification = new BankVerificationService();
