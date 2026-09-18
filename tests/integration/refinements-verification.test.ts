import { TextEncoder, TextDecoder } from 'util';
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

import request from 'supertest';
import crypto from 'crypto';

const vi = jest;

vi.mock('../../backend/shared.js', () => ({
  supabase: {
    from: vi.fn().mockImplementation(() => {
      const chain: any = {
        select: vi.fn(() => chain),
        eq: vi.fn(() => chain),
        order: vi.fn(() => chain),
        limit: vi.fn(() => chain),
        update: vi.fn(() => chain),
        insert: vi.fn(() => chain),
        delete: vi.fn(() => chain),
        single: vi.fn().mockResolvedValue({ data: null, error: new Error('Supabase mock offline') }),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: new Error('Supabase mock offline') }),
        then: (resolve: any) => resolve({ data: [], error: new Error('Supabase offline') })
      };
      return chain;
    })
  }
}));

vi.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: { generateContent: jest.fn() }
  }))
}));

import { app } from '../../backend/server.js';

describe('Refinements & Hardening Test Suite', () => {
  beforeEach(() => {
    delete process.env.SMILE_ID_API_KEY;
    delete process.env.IIDENTIFII_API_KEY;
  });

  describe('1. Ozow Signature Verification Hardening', () => {
    test('Ozow webhook accepts valid SHA512 signature using private key', async () => {
      const privateKey = process.env.OZOW_PRIVATE_KEY || 'gugulethu_ozow_private_key_2026';
      const payload = {
        SiteCode: 'TEST-SITE-001',
        TransactionId: 'OZ-TXN-998',
        TransactionReference: 'OZOW-VERIFY-acc-smoke-1700',
        Amount: '10.00',
        Status: 'Complete',
        SubStatus: 'None',
        NetAmount: '10.00',
        BankName: 'FNB',
        AccountName: 'SMME Trader',
        AccountNumber: '6283920192'
      };

      const rawString = (
        payload.TransactionId +
        payload.SiteCode +
        payload.TransactionReference +
        payload.Amount +
        payload.Status +
        payload.SubStatus +
        payload.NetAmount +
        payload.BankName +
        payload.AccountName +
        payload.AccountNumber +
        privateKey
      ).toLowerCase();

      const computedHash = crypto.createHash('sha512').update(rawString).digest('hex');

      const res = await request(app)
        .post('/api/payments/ozow/notify')
        .send({ ...payload, Hash: computedHash });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test('Ozow webhook rejects invalid or tampered SHA512 signature', async () => {
      const res = await request(app)
        .post('/api/payments/ozow/notify')
        .send({
          SiteCode: 'TEST-SITE-001',
          TransactionId: 'OZ-TXN-998',
          TransactionReference: 'OZOW-VERIFY-acc-smoke-1700',
          Amount: '10.00',
          Status: 'Complete',
          Hash: 'invalid_sha512_hash_tampered_12345'
        });

      expect(res.status).toBe(400);
    });
  });

  describe('2. Smile Identity Fail-Closed Security Enforcement', () => {
    test('Smile Identity endpoint fails closed with 503 when API keys are unconfigured', async () => {
      const res = await request(app)
        .post('/api/trust/verify/smile-identity')
        .send({
          businessId: 'b-test-smme',
          idNumber: '8001015009087',
          selfie: 'data:image/jpeg;base64,mockselfie'
        });

      expect(res.status).toBe(503);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('missing or unconfigured provider credentials');
    });
  });

  describe('3. SQLite-alongside-Supabase Dual Persistence Pattern', () => {
    test('Registering an investor persists to SQLite and returns successfully even when Supabase is offline', async () => {
      const newInvestor = {
        name: 'Gauteng Enterprise Development Fund',
        email: 'esd@gautengfund.co.za',
        fundType: 'Enterprise Development',
        ticketSize: 'R250,000 - R1,000,000'
      };

      const res = await request(app)
        .post('/api/investors')
        .send(newInvestor);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.investor.name).toBe(newInvestor.name);

      // Verify immediate retrieval from local SQLite store
      const listRes = await request(app).get('/api/investors');
      expect(listRes.status).toBe(200);
      expect(listRes.body.success).toBe(true);
      const found = listRes.body.investors.find((i: any) => i.name === newInvestor.name);
      expect(found).toBeDefined();
    });

    test('Creating and fetching SMMEs persists to SQLite store seamlessly', async () => {
      const newSMME = {
        businessName: 'Tembisa Artisans (Pty) Ltd',
        ownerName: 'Nomvula Zulu',
        email: 'nomvula@tembisaartisans.co.za',
        sector: 'Manufacturing',
        province: 'Gauteng',
        employees: 8,
        sarsActive: true,
        beeAffidavit: true
      };

      const res = await request(app)
        .post('/api/smmes')
        .send(newSMME);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.smme.businessName).toBe(newSMME.businessName);

      const fetchRes = await request(app).get('/api/smmes');
      expect(fetchRes.status).toBe(200);
      expect(fetchRes.body.success).toBe(true);
      const smmeFound = fetchRes.body.smmes.find((s: any) => s.businessName === newSMME.businessName);
      expect(smmeFound).toBeDefined();
    });
  });
});
