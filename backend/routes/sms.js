// backend/routes/sms.js
import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { logInfo, logError } from '../../src/lib/logger.js';
import { requireAdminRole } from '../middleware/adminAuth.js';

const router = Router();
const scheduledSmsFile = path.join(process.cwd(), 'scheduled-sms.json');

// Every route here either sends a real SMS through Africa's Talking (real
// money once configured) or manages a scheduled campaign -- neither should
// be reachable by an unauthenticated caller.
router.use(requireAdminRole);

function readScheduledSms() {
  try {
    if (!fs.existsSync(scheduledSmsFile)) return [];
    return JSON.parse(fs.readFileSync(scheduledSmsFile, 'utf8'));
  } catch { return []; }
}

function writeScheduledSms(data) {
  try {
    fs.writeFileSync(scheduledSmsFile, JSON.stringify(data, null, 2));
    return true;
  } catch (err) {
    logError(err, { context: 'Scheduled SMS persistence write' });
    return false;
  }
}

// Shared by POST /api/sms and the scheduled-SMS processor below, so a
// campaign created via POST /scheduled is sent through the exact same
// path as an immediate send, instead of the two ever drifting apart.
export async function dispatchSms(recipients, message) {
  const apiKey = process.env.AFRICASTALKING_API_KEY;
  const username = process.env.AFRICASTALKING_USERNAME || 'Sandbox';

  logInfo(`SMS Dispatch requested`, { recipientsCount: Array.isArray(recipients) ? recipients.length : 1, username });

  if (!apiKey || apiKey === 'atsk_example' || username === 'Sandbox') {
    return {
      success: true,
      simulated: true,
      info: 'Simulated SMS sent via Sandbox mode.',
      data: {
        SMSMessageData: {
          Message: `Sent to ${Array.isArray(recipients) ? recipients.length : 1} numbers`,
          Recipients: (Array.isArray(recipients) ? recipients : [recipients]).map((r) => ({
            number: r,
            status: 'Success',
            cost: 'ZAR 0.15',
            messageId: `AT-MSG-${Math.floor(Math.random() * 1000000)}`
          }))
        }
      }
    };
  }

  const params = new URLSearchParams();
  params.append('username', username);
  params.append('to', Array.isArray(recipients) ? recipients.join(',') : recipients);
  params.append('message', message);

  const apiResponse = await fetch('https://api.africastalking.com/version1/messaging', {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      'apiKey': apiKey
    },
    body: params.toString(),
    signal: AbortSignal.timeout(15000)
  });

  if (!apiResponse.ok) {
    const errorText = await apiResponse.text();
    throw new Error(`Africa's Talking API returned ${apiResponse.status}: ${errorText}`);
  }

  const data = await apiResponse.json();
  return { success: true, simulated: false, data };
}

// Checks scheduled-sms.json for pending campaigns whose scheduledAt has
// passed and actually sends them -- previously POST /scheduled only wrote
// a { status: 'pending' } record that nothing ever read again, so a
// "scheduled" SMS campaign silently never went out. Exported so
// backend/server.js can run it on an interval.
// Guards against the 60s setInterval tick in backend/server.js firing a
// second overlapping run while a prior run's dispatch (up to the 15s
// per-item fetch timeout) is still in flight -- without this, a second
// tick could read the pending item from disk before the first tick's
// write lands and send it again (a real duplicate SMS).
let isProcessingScheduledSms = false;

export async function processScheduledSms() {
  if (isProcessingScheduledSms) return;
  isProcessingScheduledSms = true;

  try {
    const list = readScheduledSms();
    const now = Date.now();

    for (const item of list) {
      if (item.status !== 'pending') continue;
      if (new Date(item.scheduledAt).getTime() > now) continue;

      try {
        const result = await dispatchSms(item.recipients, item.message);
        item.status = 'sent';
        item.sentAt = new Date().toISOString();
        item.result = result;
        logInfo('Scheduled SMS campaign sent', { id: item.id, simulated: result.simulated });
      } catch (err) {
        item.status = 'failed';
        item.error = err.message;
        logError(err, { context: 'Scheduled SMS dispatch', id: item.id });
      }

      // Persisted right after this one item's real SMS dispatch, not batched
      // until the whole loop finishes -- a crash/restart partway through a
      // large batch used to leave already-dispatched items still marked
      // 'pending' on disk, so they got re-sent (real duplicate SMS) on the
      // next 60s tick after restart.
      writeScheduledSms(list);
    }
  } finally {
    isProcessingScheduledSms = false;
  }
}

// POST /api/sms
router.post('/', async (req, res) => {
  const { recipients, message } = req.body;
  if (!recipients || !message) {
    res.status(400).json({ success: false, error: 'Missing recipients or message' });
    return;
  }

  try {
    const result = await dispatchSms(recipients, message);
    res.json(result);
  } catch (err) {
    logError(err, { context: 'Africa Talking SMS Dispatch' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/sms/scheduled
router.get('/scheduled', (_req, res) => {
  res.json({ success: true, scheduled: readScheduledSms() });
});

// POST /api/sms/scheduled
router.post('/scheduled', (req, res) => {
  const { recipients, message, scheduledAt } = req.body;
  if (!recipients || !message || !scheduledAt) {
    res.status(400).json({ success: false, error: 'Missing scheduled SMS details' });
    return;
  }
  const list = readScheduledSms();
  const newSchedule = {
    id: String(Date.now()),
    recipients, message, scheduledAt,
    status: 'pending', createdAt: new Date().toISOString()
  };
  list.unshift(newSchedule);
  if (!writeScheduledSms(list)) {
    res.status(500).json({ success: false, error: 'Failed to persist scheduled SMS campaign' });
    return;
  }
  logInfo('Scheduled SMS campaign created', { id: newSchedule.id, scheduledAt });
  res.json({ success: true, scheduled: newSchedule });
});

// POST /api/sms/scheduled/:id/cancel
router.post('/scheduled/:id/cancel', (req, res) => {
  const { id } = req.params;
  const list = readScheduledSms();
  const item = list.find((s) => s.id === id);
  if (!item) {
    res.status(404).json({ success: false, error: 'Scheduled SMS campaign not found' });
    return;
  }
  item.status = 'cancelled';
  if (!writeScheduledSms(list)) {
    res.status(500).json({ success: false, error: 'Failed to persist cancellation' });
    return;
  }
  res.json({ success: true, message: 'Cancelled successfully' });
});

export { router as smsRoutes };
