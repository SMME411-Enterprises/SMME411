import { TextEncoder, TextDecoder } from 'util';
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

import express from 'express';
import request from 'supertest';
import commandCentreRouter from '../../../backend/routes/command-centre.js';
import automationRouter from '../../../backend/routes/automation.js';

describe('Backend System Director & Admin Authentication & Routes', () => {
  let app: express.Express;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use('/api/command-centre', commandCentreRouter);
    app.use('/api/automation', automationRouter);
  });

  test('Director authentication succeeds with pre-designed password', async () => {
    const res = await request(app)
      .post('/api/command-centre/auth/login')
      .send({
        username: 'director',
        password: 'Director2026!'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.role).toBe('DIRECTOR');
    expect(res.body.user.username).toBe('director');
    expect(res.body.token).toBeDefined();
  });

  test('Gauteng Regional Admin authentication succeeds', async () => {
    const res = await request(app)
      .post('/api/command-centre/auth/login')
      .send({
        username: 'admin.gauteng',
        password: 'AdminGP#2026'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.role).toBe('ADMIN');
    expect(res.body.user.region).toBe('Gauteng');
  });

  test('Invalid password returns 401 Unauthorized', async () => {
    const res = await request(app)
      .post('/api/command-centre/auth/login')
      .send({
        username: 'director',
        password: 'WrongPassword'
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('Invalid');
  });

  test('Fetches pre-configured credentials list', async () => {
    const res = await request(app).get('/api/command-centre/auth/credentials');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.accounts)).toBe(true);
    expect(res.body.accounts.length).toBeGreaterThanOrEqual(5);
  });

  test('Backend Command Centre telemetry endpoint responds', async () => {
    const res = await request(app).get('/api/command-centre/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.systemHealth.api.status).toBe('healthy');
  });

  test('Backend Automation Engine list endpoint responds', async () => {
    const res = await request(app).get('/api/automation/list');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.automations)).toBe(true);
  });
});
