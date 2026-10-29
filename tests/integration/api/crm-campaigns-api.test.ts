/** @jest-environment node */
// tests/integration/api/crm-campaigns-api.test.ts
//
// backend/routes/crm.js's POST /campaigns dispatch loop had two real
// accuracy bugs: (1) the SMS branch sent all numbers in one Africa's
// Talking call but then ignored that call's real per-recipient status,
// marking either all-delivered or all-failed regardless of what AT
// actually reported per number; (2) the WhatsApp/email loops awaited one
// recipient at a time with no concurrency, risking a timeout on a large
// recipient list. These tests cover the fixed SMS per-recipient
// accounting and that a multi-recipient send still correctly tallies
// delivered/failed counts under the new bounded-concurrency sender.
import request from 'supertest';

const BUSINESS = { id: 'biz-crm-1', user_id: 'crm-test-user-1' };
const CAMPAIGN_INSERT_CAPTURE: any[] = [];

// Chainable mock matching real @supabase-js builders: every filter
// method returns the same chain object regardless of call order, and the
// chain itself is a thenable, so a bare `await ...eq().is().eq()` (no
// terminal .single()/.maybeSingle()) resolves exactly like the real
// client -- crm.js's recipient query chains three filters before an
// implicit await.
function chainableResult(result: { data: any; error: any }) {
  const chain: any = {
    select: jest.fn(() => chain),
    eq: jest.fn(() => chain),
    is: jest.fn(() => chain),
    order: jest.fn(() => chain),
    maybeSingle: jest.fn(async () => result),
    single: jest.fn(async () => result),
    then: (resolve: any, reject: any) => Promise.resolve(result).then(resolve, reject),
  };
  return chain;
}

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_test_token') {
          return { data: { user: { id: 'crm-test-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((table: string) => {
      if (table === 'crm_contacts') {
        return {
          select: jest.fn(() => chainableResult({
            data: [
              { id: 'c1', name: 'Contact One', phone: '0821110001', whatsapp: null, email: 'c1@example.co.za', popia_consent: true, stage: 'client', type: 'client', total_purchases: 500, last_interaction_date: new Date().toISOString() },
              { id: 'c2', name: 'Contact Two', phone: '0821110002', whatsapp: null, email: 'c2@example.co.za', popia_consent: true, stage: 'client', type: 'client', total_purchases: 500, last_interaction_date: new Date().toISOString() },
              { id: 'c3', name: 'Contact Three', phone: '0821110003', whatsapp: null, email: 'c3@example.co.za', popia_consent: true, stage: 'client', type: 'client', total_purchases: 500, last_interaction_date: new Date().toISOString() },
            ],
            error: null
          }))
        };
      }
      if (table === 'crm_campaigns') {
        return {
          insert: jest.fn().mockImplementation((payload: any) => {
            CAMPAIGN_INSERT_CAPTURE.push(payload);
            return chainableResult({ data: { id: 'camp-1', ...payload }, error: null });
          })
        };
      }
      return chainableResult({ data: null, error: null });
    })
  }
}));

jest.mock('../../../backend/lib/business-ownership.js', () => ({
  getOrCreateOwnBusiness: jest.fn().mockResolvedValue(BUSINESS)
}));

jest.mock('../../../src/lib/whatsapp/whatchimp-client.js', () => ({
  sendWhatsAppMessage: jest.fn().mockResolvedValue({ success: true, status: 'sent' })
}));

const dispatchSmsMock = jest.fn();
jest.mock('../../../backend/routes/sms.js', () => ({
  ...jest.requireActual('../../../backend/routes/sms.js'),
  dispatchSms: (...args: any[]) => dispatchSmsMock(...args)
}));

import { app } from '../../../backend/server.js';

describe('CRM campaign dispatch (backend/routes/crm.js POST /campaigns)', () => {
  beforeEach(() => {
    CAMPAIGN_INSERT_CAPTURE.length = 0;
    dispatchSmsMock.mockReset();
  });

  test('SMS campaign tallies real per-recipient status instead of all-or-nothing', async () => {
    // Africa's Talking's real response shape: one number fails
    // (blacklisted) while the other two succeed in the SAME call -- the
    // old code would have marked either all 3 delivered or all 3 failed.
    dispatchSmsMock.mockResolvedValue({
      success: true,
      simulated: false,
      data: {
        SMSMessageData: {
          Recipients: [
            { number: '0821110001', status: 'Success' },
            { number: '0821110002', status: 'UserInBlacklist' },
            { number: '0821110003', status: 'Success' }
          ]
        }
      }
    });

    const res = await request(app)
      .post('/api/crm/campaigns')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ title: 'SMS Blast', channel: 'sms', content: 'Hello there', targetSegment: 'all' })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(CAMPAIGN_INSERT_CAPTURE[0].delivered_count).toBe(2);
    expect(CAMPAIGN_INSERT_CAPTURE[0].failed_count).toBe(1);
  });

  test('a multi-recipient WhatsApp campaign still reaches every recipient under bounded concurrency', async () => {
    const { sendWhatsAppMessage } = require('../../../src/lib/whatsapp/whatchimp-client.js');
    (sendWhatsAppMessage as jest.Mock).mockClear();
    (sendWhatsAppMessage as jest.Mock).mockResolvedValue({ success: true, status: 'sent' });

    const res = await request(app)
      .post('/api/crm/campaigns')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ title: 'WA Blast', channel: 'whatsapp', content: 'Hello there', targetSegment: 'all' })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(sendWhatsAppMessage).toHaveBeenCalledTimes(3);
    expect(CAMPAIGN_INSERT_CAPTURE[0].delivered_count).toBe(3);
    expect(CAMPAIGN_INSERT_CAPTURE[0].failed_count).toBe(0);
  });

  test('requires authentication', async () => {
    await request(app)
      .post('/api/crm/campaigns')
      .send({ title: 'WA Blast', channel: 'whatsapp', content: 'Hi' })
      .expect(401);
  });
});
