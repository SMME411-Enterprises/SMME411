// tests/unit/kazang/kazang-service.test.ts
import { 
  createKazangTransaction, 
  handleKazangSuccess, 
  getMerchantWallet, 
  sellVAS 
} from '../../../src/lib/kazang/kazang.service';

const mockInsert = jest.fn().mockResolvedValue({ error: null });
const mockUpdate = jest.fn().mockImplementation(() => ({
  eq: jest.fn().mockResolvedValue({ error: null })
}));
const mockUpsert = jest.fn().mockResolvedValue({ error: null });
const mockSingle = jest.fn();

const mockChain: any = {
  single: mockSingle,
  maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
  order: jest.fn().mockImplementation(() => mockChain)
};
mockChain.eq = jest.fn().mockImplementation(() => mockChain);

const mockSelect = jest.fn(() => mockChain);

// Mock the local supabase file which is used by the service
jest.mock('../../../src/lib/db/supabase', () => ({
  supabase: {
    from: jest.fn().mockImplementation(() => ({
      select: mockSelect,
      insert: mockInsert,
      update: mockUpdate,
      upsert: mockUpsert,
      eq: jest.fn().mockReturnThis(),
      single: mockSingle,
      order: jest.fn().mockReturnThis()
    }))
  }
}));

// Mock TrustScoreEngine to avoid actual database/logic dependencies in unit tests
jest.mock('../../../src/lib/trust/TrustScoreEngine', () => {
  return {
    TrustScoreEngine: jest.fn().mockImplementation(() => ({
      addPoints: jest.fn().mockResolvedValue({ success: true, new_score: 425 })
    }))
  };
});

describe('Kazang Service Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockInsert.mockResolvedValue({ error: null });
    mockUpdate.mockImplementation(() => ({
      eq: jest.fn().mockResolvedValue({ error: null })
    }));
    mockUpsert.mockResolvedValue({ error: null });
  });

  describe('createKazangTransaction', () => {
    test('should validate businessId input', async () => {
      await expect(createKazangTransaction('', {
        amount: 50,
        service_description: 'Airtime',
        client_reference: 'REF-001',
        cancel_url: 'http://cancel',
        success_url: 'http://success'
      })).rejects.toThrow('Business ID is required to create a Kazang transaction');
    });

    test('should validate positive transaction amount', async () => {
      await expect(createKazangTransaction('b-test', {
        amount: -10,
        service_description: 'Airtime',
        client_reference: 'REF-001',
        cancel_url: 'http://cancel',
        success_url: 'http://success'
      })).rejects.toThrow('Transaction amount must be a positive number greater than zero');
    });

    test('should validate presence of client reference', async () => {
      await expect(createKazangTransaction('b-test', {
        amount: 50,
        service_description: 'Airtime',
        client_reference: '',
        cancel_url: 'http://cancel',
        success_url: 'http://success'
      })).rejects.toThrow('Client reference is required for audit reconciliation');
    });

    test('should return simulated URL & ID and insert transaction record in simulation mode', async () => {
      const request = {
        amount: 150,
        service_description: 'AIRTIME purchase',
        client_reference: 'REF-1234',
        cancel_url: 'http://cancel',
        success_url: 'http://success'
      };

      const response = await createKazangTransaction('b-test-business', request);

      expect(response.ID).toMatch(/^kt-/);
      expect(response.url).toContain('/api/kazang/pay');
      expect(response.url).toContain('amount=150');
      expect(response.url).toContain('desc=AIRTIME%20purchase');

      // Verify DB persistence of pending transaction
      expect(mockInsert).toHaveBeenCalled();
    });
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

    test('should create and return a zero-balance default wallet when none exists', async () => {
      mockSingle.mockResolvedValueOnce({ data: null, error: { message: 'No row found' } });

      const wallet = await getMerchantWallet('b-test');
      expect(wallet.balance).toBe(0);
      expect(wallet.pending_balance).toBe(0);
      expect(mockInsert).toHaveBeenCalled();
    });
  });

  describe('sellVAS', () => {
    test('should throw error if wallet has insufficient balance', async () => {
      const mockWallet = {
        business_id: 'b-test',
        balance: 20.00,
        pending_balance: 0.00
      };
      mockSingle.mockResolvedValueOnce({ data: mockWallet, error: null });

      await expect(sellVAS('b-test', 'airtime', 100, '0821234567')).rejects.toThrow(
        'Insufficient wallet balance. Available: R20, Required: R100'
      );
    });

    test('should successfully record VAS sale and debit wallet balance', async () => {
      const mockWallet = {
        business_id: 'b-test',
        balance: 500.00,
        pending_balance: 0.00
      };
      // Mock getMerchantWallet fetch
      mockSingle.mockResolvedValueOnce({ data: mockWallet, error: null });
      // Mock existingTx lookup inside handleKazangSuccess
      mockSingle.mockResolvedValueOnce({ data: { transaction_type: 'airtime', amount: 50.0 }, error: null });
      // Mock wallet sync lookup inside handleKazangSuccess
      mockSingle.mockResolvedValueOnce({ data: mockWallet, error: null });

      const result = await sellVAS('b-test', 'airtime', 50.00, '0825551234');

      expect(result.success).toBe(true);
      expect(result.newBalance).toBe(450.00);
      expect(result.commissionEarned).toBe(2.50);
      expect(mockUpdate).toHaveBeenCalled();
    });
  });
});
