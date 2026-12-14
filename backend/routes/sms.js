// backend/routes/sms.js
import { Router } from 'express';
import { logInfo, logWarn, logError } from '../../src/lib/logger.js';
import { requireAdminRole } from '../middleware/adminAuth.js';
import { supabase } from '../shared.js';

const router = Router();

// Every route here either sends a real SMS through Africa's Talking (real
// money once configured) or manages a scheduled campaign -- neither should
// be reachable by an unauthenticated caller.
router.use(requireAdminRole);

// Scheduled campaigns used to live in a local file (scheduled-sms.json) on
// process disk. fly.toml runs min_machines_running = 2 with no shared disk
// between Machines, so GET /scheduled could show an empty list for a
// campaign that is genuinely still pending on the other Machine,
// POST /scheduled/:id/cancel would 404 for a campaign that is live and
// will still fire from wherever it actually lives, and no Machine other
// than the one that handled the original POST /scheduled could ever see
// or process a given campaign. Moved to the real, shared scheduled_sms
// table (supabase/migrations/496_scheduled_sms.sql), same fix as
// 466_email_queue_persistence.sql.
async function fetchScheduledSms() {
  const { data, error } = await supabase
    .from('scheduled_sms')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    logError(error, { context: 'Scheduled SMS fetch' });
    return [];
  }
  return data || [];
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

// Fetches due campaigns and actually sends them -- previously POST
// /scheduled only wrote a { status: 'pending' } record that nothing ever
// read again, so a "scheduled" SMS campaign silently never went out.
// Exported so backend/server.js can run it on an interval.
//
// Atomically claims each row (UPDATE ... WHERE status = 'pending' ...
// RETURNING id, same pattern as backend/config/email.js's
// claimQueueItem()) before sending -- fly.toml's min_machines_running = 2
// means more than one Machine runs this same 60s interval independently;
// without an atomic claim, two Machines' ticks could both read the same
// due row and send the same SMS twice (real duplicate cost, not just a
// local in-process race).
export async function processScheduledSms() {
  const { data: dueRows, error } = await supabase
    .from('scheduled_sms')
    .select('id, recipients, message')
    .eq('status', 'pending')
    .lte('scheduled_at', new Date().toISOString());

  if (error) {
    logError(error, { context: 'Scheduled SMS due-row fetch' });
    return;
  }

  for (const row of dueRows || []) {
    const { data: claimedRows, error: claimError } = await supabase
      .from('scheduled_sms')
      .update({ status: 'processing', updated_at: new Date().toISOString() })
      .eq('id', row.id)
      .eq('status', 'pending')
      .select('id');

    if (claimError) {
      logError(claimError, { context: 'Scheduled SMS claim', id: row.id });
      continue;
    }
    if (!claimedRows || claimedRows.length === 0) {
      // Another Machine's tick already claimed this row.
      continue;
    }

    try {
      const result = await dispatchSms(row.recipients, row.message);
      await supabase
        .from('scheduled_sms')
        .update({ status: 'sent', sent_at: new Date().toISOString(), result, updated_at: new Date().toISOString() })
        .eq('id', row.id);
      logInfo('Scheduled SMS campaign sent', { id: row.id, simulated: result.simulated });
    } catch (err) {
      await supabase
        .from('scheduled_sms')
        .update({ status: 'failed', error: err.message, updated_at: new Date().toISOString() })
        .eq('id', row.id);
      logError(err, { context: 'Scheduled SMS dispatch', id: row.id });
    }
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
router.get('/scheduled', async (_req, res) => {
  res.json({ success: true, scheduled: await fetchScheduledSms() });
});

// POST /api/sms/scheduled
router.post('/scheduled', async (req, res) => {
  const { recipients, message, scheduledAt } = req.body;
  if (!recipients || !message || !scheduledAt) {
    res.status(400).json({ success: false, error: 'Missing scheduled SMS details' });
    return;
  }

  const newSchedule = {
    id: `sms_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    recipients,
    message,
    scheduled_at: new Date(scheduledAt).toISOString(),
    status: 'pending'
  };

  const { error } = await supabase.from('scheduled_sms').insert(newSchedule);
  if (error) {
    logError(error, { context: 'Scheduled SMS persistence write' });
    res.status(500).json({ success: false, error: 'Failed to persist scheduled SMS campaign' });
    return;
  }

  logInfo('Scheduled SMS campaign created', { id: newSchedule.id, scheduledAt });
  res.json({ success: true, scheduled: newSchedule });
});

// POST /api/sms/scheduled/:id/cancel
router.post('/scheduled/:id/cancel', async (req, res) => {
  const { id } = req.params;

  const { data, error } = await supabase
    .from('scheduled_sms')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'pending')
    .select('id');

  if (error) {
    logError(error, { context: 'Scheduled SMS cancellation' });
    res.status(500).json({ success: false, error: 'Failed to persist cancellation' });
    return;
  }
  if (!data || data.length === 0) {
    res.status(404).json({ success: false, error: 'Scheduled SMS campaign not found, or already sent/cancelled' });
    return;
  }

  res.json({ success: true, message: 'Cancelled successfully' });
});

export { router as smsRoutes };
