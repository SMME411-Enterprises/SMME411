// tests/unit/kazang/kazang-service.test.ts
import {
  linkMerchantTerminal,
  getMerchantWallet,
  sellVAS
} from '../../../src/lib/kazang/kazang.service';
import { api, APIError } from '../../../src/lib/api/APIClient';

const mockSingle = jest.fn();

const mockChain: any = {
  single: mockSingle,
  maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
  order: jest.fn().mockImplementation(() => mockChain)
};
mockChain.eq = jest.fn().mockImplementation(() => mockChain);

const mockSelect = jest.fn(() => mockChain);
const mockInsert = jest.fn().mockResolvedValue({ error: null });

// Mock the local supabase file -- only getMerchantWallet/getMerchantLink
// still read it directly (SELECT is RLS-permitted for the caller's own
// business). sellVAS/linkMerchantTerminal are now backend-mediated (see
// below), since kazang_wallets/kazang_transactions/kazang_merchants only
// grant authenticated users SELECT -- writes are service-role only.
jest.mock('../../../src/lib/db/supabase', () => ({
  supabase: {
    from: jest.fn().mockImplementation(() => ({
      select: mockSelect,
      insert: mockInsert,
      eq: jest.fn().mockReturnThis(),
      single: mockSingle,
      order: jest.fn().mockReturnThis()
    }))
  }
}));

// Mock the backend API client used by sellVAS/linkMerchantTerminal.
jest.mock('../../../src/lib/api/APIClient', () => {
  class APIError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
      this.name = 'APIError';
    }
  }
  return {
    APIError,
    api: { post: jest.fn(), get: jest.fn() }
  };
});

describe('Kazang Service Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockInsert.mockResolvedValue({ error: null });
  });

  describe('getMerchantWallet', () => {
    test('should fetch wallet when it exists', async () => {
      const mockWallet = {
        business_id: 'b-test',
        balance: 2450.00,
        pending_balance: 100.00,
        last_sync_at: new Date().toISOString()
      };

      mockSingle.mockResolvedValueOnce({ data: mockWallet, error: null });

      const wallet = await getMerchantWallet('b-test');
      expect(wallet.balance).toBe(2450.00);
      expect(wallet.business_id).toBe('b-test');
    });

    test('should return a zero-balance default wallet when none exists (no client-side write)', async () => {
      mockSingle.mockResolvedValueOnce({ data: null, error: { message: 'No row found' } });

      const wallet = await getMerchantWallet('b-test');
      expect(wallet.balance).toBe(0);
      expect(wallet.pending_balance).toBe(0);
      // kazang_wallets INSERT is service-role only -- this must stay a
      // read-only in-memory default, never a client-side insert attempt.
      expect(mockInsert).not.toHaveBeenCalled();
    });

    test('should throw when businessId is missing', async () => {
      await expect(getMerchantWallet('')).rejects.toThrow('Business ID is required to fetch merchant wallet balance');
    });
  });

  describe('linkMerchantTerminal', () => {
    test('should validate merchantCode and terminalId', async () => {
      await expect(linkMerchantTerminal('b-test', '', 'TML-1', 'vas')).rejects.toThrow(
        'Validation failed: merchantCode and terminalId are required to link a terminal'
      );
    });

    test('should call the backend terminal/link endpoint and return the merchant row', async () => {
      const merchantRow = { business_id: 'b-test', merchant_code: 'KZG-1', terminal_id: 'TML-1', terminal_type: 'vas' };
      (api.post as jest.Mock).mockResolvedValueOnce({ success: true, merchant: merchantRow });

      const result = await linkMerchantTerminal('b-test', 'KZG-1', 'TML-1', 'vas');

      expect(api.post).toHaveBeenCalledWith('/kazang/terminal/link', {
        merchantCode: 'KZG-1',
        terminalId: 'TML-1',
        terminalType: 'vas'
      });
      expect(result).toEqual(merchantRow);
    });

    test('should surface the backend error message on failure', async () => {
      (api.post as jest.Mock).mockRejectedValueOnce(new APIError(500, JSON.stringify({ success: false, error: 'Database error' })));

      await expect(linkMerchantTerminal('b-test', 'KZG-1', 'TML-1', 'vas')).rejects.toThrow('Database error');
    });
  });

  describe('sellVAS', () => {
    test('should validate a positive amount', async () => {
      await expect(sellVAS('b-test', 'airtime', 0, '0821234567')).rejects.toThrow(
        'VAS transaction amount must be greater than zero'
      );
    });

    test('should validate recipient details are provided', async () => {
      await expect(sellVAS('b-test', 'airtime', 50, '')).rejects.toThrow(
        'Recipient details (cell phone or account ID) must be provided'
      );
    });

    test('should surface a backend-reported insufficient balance error', async () => {
      (api.post as jest.Mock).mockRejectedValueOnce(
        new APIError(400, JSON.stringify({ success: false, error: 'Insufficient wallet balance. Available: R20.00, Required: R100.00' }))
      );

      await expect(sellVAS('b-test', 'airtime', 100, '0821234567')).rejects.toThrow(
        'Insufficient wallet balance. Available: R20.00, Required: R100.00'
      );
    });

    test('should call the backend vas/sell endpoint and return the simulated sale result', async () => {
      (api.post as jest.Mock).mockResolvedValueOnce({
        success: true,
        simulated: true,
        transactionId: 'tx-1',
        kazangRef: 'KZG-123456',
        clientReference: 'REF-TXN-1',
        commissionEarned: 2.50,
        newBalance: 450.00
      });

      const result = await sellVAS('b-test', 'airtime', 50.00, '0825551234');

      expect(api.post).toHaveBeenCalledWith('/kazang/vas/sell', {
        serviceType: 'airtime',
        amount: 50.00,
        customerCell: '0825551234',
        details: undefined
      });
      expect(result.success).toBe(true);
      expect(result.newBalance).toBe(450.00);
      expect(result.commissionEarned).toBe(2.50);
    });
  });
});
