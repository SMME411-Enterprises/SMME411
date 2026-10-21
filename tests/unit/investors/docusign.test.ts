// tests/unit/investors/docusign.test.ts
//
// backend/lib/docusign.js is the real DocuSign eSignature integration
// behind the investor NDA gate (backend/routes/investors.js,
// src/components/investor/InvestorDashboard.tsx) -- previously
// DOCUSIGN_SECRET was checked for format but never used by any real HTTP
// call, so every NDA envelope was fabricated or (in production) a flat
// 503. These tests mock global.fetch across the real JWT Grant -> token
// -> userinfo -> envelope/status call chain and verify the request shapes
// and real error propagation, using a throwaway RSA keypair generated
// at test time (never a real DocuSign credential).
import crypto from 'crypto';
import { isDocuSignConfigured, createNdaEnvelope, getEnvelopeStatus } from '../../../backend/lib/docusign.js';

const ORIGINAL_ENV = { ...process.env };
const { privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
  publicKeyEncoding: { type: 'pkcs1', format: 'pem' },
});

function setRealCreds() {
  process.env.DOCUSIGN_INTEGRATION_KEY = 'test-integration-key';
  process.env.DOCUSIGN_USER_ID = 'test-user-id';
  process.env.DOCUSIGN_ACCOUNT_ID = 'test-account-id';
  process.env.DOCUSIGN_PRIVATE_KEY = Buffer.from(privateKey).toString('base64');
}

function mockAuthChain() {
  return jest
    .fn()
    // 1. /oauth/token
    .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'test-access-token' }) })
    // 2. /oauth/userinfo
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        accounts: [{ account_id: 'test-account-id', base_uri: 'https://demo.docusign.net', is_default: true }],
      }),
    });
}

describe('backend/lib/docusign.js', () => {
  beforeEach(() => {
    process.env = { ...ORIGINAL_ENV };
    delete process.env.DOCUSIGN_INTEGRATION_KEY;
    delete process.env.DOCUSIGN_USER_ID;
    delete process.env.DOCUSIGN_ACCOUNT_ID;
    delete process.env.DOCUSIGN_PRIVATE_KEY;
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  test('isDocuSignConfigured() is false unless all three required vars are set', () => {
    expect(isDocuSignConfigured()).toBe(false);
    process.env.DOCUSIGN_INTEGRATION_KEY = 'x';
    process.env.DOCUSIGN_USER_ID = 'x';
    expect(isDocuSignConfigured()).toBe(false); // still missing DOCUSIGN_PRIVATE_KEY
    setRealCreds();
    expect(isDocuSignConfigured()).toBe(true);
  });

  test('createNdaEnvelope() builds a real JWT, exchanges it, and creates a real envelope', async () => {
    setRealCreds();
    const fetchMock = mockAuthChain().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ envelopeId: 'env-123', status: 'sent' }),
    });
    (global as any).fetch = fetchMock;

    const result = await createNdaEnvelope({ signerName: 'Liam Naidoo', signerEmail: 'liam@fund.co.za', company: 'Oasis Fund' });

    expect(result).toEqual({ envelopeId: 'env-123', status: 'sent' });
    expect(fetchMock).toHaveBeenCalledTimes(3);

    // Call 1: OAuth token exchange with a real-shaped JWT assertion.
    const [tokenUrl, tokenOptions] = fetchMock.mock.calls[0];
    expect(tokenUrl).toBe('https://account-d.docusign.com/oauth/token');
    const assertion = new URLSearchParams(tokenOptions.body).get('assertion');
    expect(assertion!.split('.')).toHaveLength(3); // header.payload.signature
    const payload = JSON.parse(Buffer.from(assertion!.split('.')[1], 'base64').toString('utf8'));
    expect(payload.iss).toBe('test-integration-key');
    expect(payload.sub).toBe('test-user-id');
    expect(payload.scope).toBe('signature impersonation');

    // Call 3: real envelope creation against the discovered base_uri.
    const [envelopeUrl, envelopeOptions] = fetchMock.mock.calls[2];
    expect(envelopeUrl).toBe('https://demo.docusign.net/restapi/v2.1/accounts/test-account-id/envelopes');
    expect(envelopeOptions.headers.Authorization).toBe('Bearer test-access-token');
    const envelopeBody = JSON.parse(envelopeOptions.body);
    expect(envelopeBody.status).toBe('sent');
    expect(envelopeBody.recipients.signers[0].email).toBe('liam@fund.co.za');
    expect(envelopeBody.recipients.signers[0].name).toBe('Liam Naidoo');
  });

  test('a real DocuSign envelope-creation error propagates rather than fabricating an envelope', async () => {
    setRealCreds();
    const fetchMock = mockAuthChain().mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: async () => '{"errorCode":"INVALID_EMAIL_ADDRESS"}',
    });
    (global as any).fetch = fetchMock;

    await expect(
      createNdaEnvelope({ signerName: 'Liam Naidoo', signerEmail: 'not-an-email', company: 'Oasis Fund' })
    ).rejects.toThrow(/INVALID_EMAIL_ADDRESS/);
  });

  test('getEnvelopeStatus() returns the real status DocuSign reports', async () => {
    setRealCreds();
    const fetchMock = mockAuthChain().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: 'completed', completedDateTime: '2026-10-22T10:00:00Z' }),
    });
    (global as any).fetch = fetchMock;

    const result = await getEnvelopeStatus('env-123');
    expect(result).toEqual({ status: 'completed', completedAt: '2026-10-22T10:00:00Z' });

    const [statusUrl] = fetchMock.mock.calls[2];
    expect(statusUrl).toBe('https://demo.docusign.net/restapi/v2.1/accounts/test-account-id/envelopes/env-123');
  });
});
