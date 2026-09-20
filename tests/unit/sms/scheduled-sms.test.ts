// tests/unit/sms/scheduled-sms.test.ts
import { TextEncoder, TextDecoder } from 'util';
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

import fs from 'fs';
import path from 'path';
import { processScheduledSms } from '../../../backend/routes/sms.js';

const scheduledSmsFile = path.join(process.cwd(), 'scheduled-sms.json');

function readFile() {
  return JSON.parse(fs.readFileSync(scheduledSmsFile, 'utf8'));
}

describe('processScheduledSms', () => {
  const oldEnv = process.env;

  beforeEach(() => {
    process.env = { ...oldEnv };
    delete process.env.AFRICASTALKING_API_KEY;
  });

  afterEach(() => {
    process.env = oldEnv;
    try { fs.unlinkSync(scheduledSmsFile); } catch {}
  });

  it('sends a pending campaign whose scheduledAt has passed, and marks it sent', async () => {
    fs.writeFileSync(scheduledSmsFile, JSON.stringify([
      { id: '1', recipients: ['+27821234567'], message: 'Due now', scheduledAt: new Date(Date.now() - 60000).toISOString(), status: 'pending' }
    ]));

    await processScheduledSms();

    const [item] = readFile();
    expect(item.status).toBe('sent');
    expect(item.sentAt).toBeDefined();
    expect(item.result.success).toBe(true);
  });

  it('leaves a pending campaign scheduled for the future untouched', async () => {
    fs.writeFileSync(scheduledSmsFile, JSON.stringify([
      { id: '2', recipients: ['+27821234567'], message: 'Not yet', scheduledAt: new Date(Date.now() + 60 * 60000).toISOString(), status: 'pending' }
    ]));

    await processScheduledSms();

    const [item] = readFile();
    expect(item.status).toBe('pending');
    expect(item.sentAt).toBeUndefined();
  });

  it('does not re-send a campaign that is already sent or cancelled', async () => {
    const past = new Date(Date.now() - 60000).toISOString();
    fs.writeFileSync(scheduledSmsFile, JSON.stringify([
      { id: '3', recipients: ['+27821234567'], message: 'Already sent', scheduledAt: past, status: 'sent', sentAt: past },
      { id: '4', recipients: ['+27821234567'], message: 'Cancelled', scheduledAt: past, status: 'cancelled' }
    ]));

    await processScheduledSms();

    const [sent, cancelled] = readFile();
    expect(sent.status).toBe('sent');
    expect(cancelled.status).toBe('cancelled');
  });
});
