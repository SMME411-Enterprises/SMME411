/** @jest-environment node */
// tests/integration/api/investor-nda-api.test.ts
//
// backend/routes/investors.js's NDA gate: without real DocuSign
// credentials it must honestly simulate outside production and fail
// closed (503) in production -- never fabricate a signed-looking
// envelope. With real credentials, it must call the real
// backend/lib/docusign.js integration and propagate its real result/
// errors, never trusting a client-supplied "signed" status.
import request from 'supertest';

jest.mock('../../../backend/lib/docusign.js', () => ({
  isDocuSignConfigured: jest.fn(),
  createNdaEnvelope: jest.fn(),
  getEnvelopeStatus: jest.fn(),
}));

import { isDocuSignConfigured, createNdaEnvelope, getEnvelopeStatus } from '../../../backend/lib/docusign.js';
import { app } from '../../../backend/server.js';

const mockIsConfigured = isDocuSignConfigured as jest.Mock;
const mockCreateEnvelope = createNdaEnvelope as jest.Mock;
const mockGetStatus = getEnvelopeStatus as jest.Mock;

const ORIGINAL_NODE_ENV = process.env.NODE_ENV;

describe('Investor NDA gate (backend/routes/investors.js)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    process.env.NODE_ENV = ORIGINAL_NODE_ENV;
  });

  test('without real DocuSign credentials outside production, honestly simulates', async () => {
    mockIsConfigured.mockReturnValue(false);
    process.env.NODE_ENV = 'test';

    const res = await request(app)
      .post('/api/investor/nda')
      .send({ name: 'Liam Naidoo', email: 'liam@fund.co.za', company: 'Oasis Fund' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.simulated).toBe(true);
    expect(res.body.envelopeId).toMatch(/^SIMULATED-ENV-/);
    expect(mockCreateEnvelope).not.toHaveBeenCalled();
  });

  test('without real DocuSign credentials in production, fails closed (503) rather than simulating', async () => {
    mockIsConfigured.mockReturnValue(false);
    process.env.NODE_ENV = 'production';

    const res = await request(app)
      .post('/api/investor/nda')
      .send({ name: 'Liam Naidoo', email: 'liam@fund.co.za', company: 'Oasis Fund' })
      .expect(503);

    expect(res.body.success).toBe(false);
    expect(mockCreateEnvelope).not.toHaveBeenCalled();
  });

  test('with real credentials, creates a real envelope and reports simulated: false', async () => {
    mockIsConfigured.mockReturnValue(true);
    mockCreateEnvelope.mockResolvedValue({ envelopeId: 'env-real-1', status: 'sent' });

    const res = await request(app)
      .post('/api/investor/nda')
      .send({ name: 'Liam Naidoo', email: 'liam@fund.co.za', company: 'Oasis Fund' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.simulated).toBe(false);
    expect(res.body.envelopeId).toBe('env-real-1');
    expect(mockCreateEnvelope).toHaveBeenCalledWith({
      signerName: 'Liam Naidoo',
      signerEmail: 'liam@fund.co.za',
      company: 'Oasis Fund',
    });
  });

  test('a real DocuSign envelope-creation failure returns a real error, not a fabricated envelope', async () => {
    mockIsConfigured.mockReturnValue(true);
    mockCreateEnvelope.mockRejectedValue(new Error('DocuSign envelope creation failed: HTTP 400'));

    const res = await request(app)
      .post('/api/investor/nda')
      .send({ name: 'Liam Naidoo', email: 'liam@fund.co.za', company: 'Oasis Fund' })
      .expect(502);

    expect(res.body.success).toBe(false);
  });

  test('status check reflects the real DocuSign status, not a client-supplied flag', async () => {
    mockIsConfigured.mockReturnValue(true);
    mockGetStatus.mockResolvedValue({ status: 'delivered', completedAt: null });

    const res = await request(app).get('/api/investor/nda/env-real-1/status').expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('delivered');
    expect(mockGetStatus).toHaveBeenCalledWith('env-real-1');
  });

  test('status check is unavailable (503) when DocuSign is not configured, never fabricated as completed', async () => {
    mockIsConfigured.mockReturnValue(false);

    const res = await request(app).get('/api/investor/nda/env-1/status').expect(503);
    expect(res.body.success).toBe(false);
    expect(mockGetStatus).not.toHaveBeenCalled();
  });
});
