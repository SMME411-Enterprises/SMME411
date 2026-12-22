/** @jest-environment node */
// tests/unit/backend/csrf-middleware.test.ts
//
// backend/cron/activate-cron-jobs.sh calls every /api/scheduled-emails/*
// and /api/advisor/business/* route with only an `x-cron-secret` header
// (backend/middleware/cronAuth.js's requireCronSecret) -- never a CSRF
// cookie/token. backend/middleware/csrf.js's exemption list only covered
// Bearer-token requests and a short list of signed webhook receivers, so
// every cron POST would hit doubleCsrfProtection first and fail with
// EBADCSRFTOKEN before requireCronSecret ever ran -- silently breaking
// every scheduled job (certificate-expiry reminders, alert escalation,
// etc.) the moment CRON_SECRET/APP_BASE_URL were actually configured.
// This locks in the fix: requests carrying x-cron-secret are exempted
// from CSRF the same way Bearer-token requests already are (both are
// custom headers a browser never attaches with ambient credentials, so
// neither can be forged cross-site -- the secret's real validity is
// still checked downstream by requireCronSecret).
process.env.TEST_CSRF = 'true';

import { csrfMiddleware } from '../../../backend/middleware/csrf.js';

function makeReq(overrides: Partial<{ method: string; headers: Record<string, string>; cookies: Record<string, string> }> = {}) {
  return {
    method: overrides.method ?? 'POST',
    headers: overrides.headers ?? {},
    cookies: overrides.cookies ?? {},
  } as any;
}

function makeRes() {
  const res: any = { cookie: jest.fn() };
  res.res = res;
  return res;
}

describe('csrfMiddleware', () => {
  test('exempts a POST carrying x-cron-secret without needing a CSRF token', (done) => {
    const req = makeReq({ headers: { 'x-cron-secret': 'whatever-the-caller-sent' } });
    const res = makeRes();
    csrfMiddleware(req, res, (err?: unknown) => {
      expect(err).toBeUndefined();
      done();
    });
  });

  test('still exempts a POST carrying a Bearer Authorization header', (done) => {
    const req = makeReq({ headers: { authorization: 'Bearer a-real-looking-jwt-token' } });
    const res = makeRes();
    csrfMiddleware(req, res, (err?: unknown) => {
      expect(err).toBeUndefined();
      done();
    });
  });

  test('rejects a POST with neither header and no CSRF cookie/token', (done) => {
    const req = makeReq({ headers: {} });
    const res = makeRes();
    csrfMiddleware(req, res, (err?: unknown) => {
      expect(err).toBeDefined();
      done();
    });
  });
});
