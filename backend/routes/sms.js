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
  try { fs.writeFileSync(scheduledSmsFile, JSON.stringify(data, null, 2)); } catch {}
}

// POST /api/sms
router.post('/', async (req, res) => {
  const { recipients, message } = req.body;
  if (!recipients || !message) {
    res.status(400).json({ success: false, error: 'Missing recipients or message' });
    return;
  }

  const apiKey = process.env.AFRICASTALKING_API_KEY;
  const username = process.env.AFRICASTALKING_USERNAME || 'Sandbox';

  logInfo(`SMS Dispatch requested`, { recipientsCount: recipients.length, username });

  if (!apiKey || apiKey === 'atsk_example' || username === 'Sandbox') {
    res.json({ 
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
    });
    return;
  }

  try {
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
      body: params.toString()
    });

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      throw new Error(`Africa's Talking API returned ${apiResponse.status}: ${errorText}`);
    }

    const data = await apiResponse.json();
    res.json({ success: true, simulated: false, data });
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
  writeScheduledSms(list);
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
  writeScheduledSms(list);
  res.json({ success: true, message: 'Cancelled successfully' });
});

export { router as smsRoutes };
