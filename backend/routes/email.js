// backend/routes/email.js
import { Router } from 'express';
import { EmailService, emailQueue } from '../config/email.js';
import { emailTemplates } from '../config/email-templates.js';
import { requireAdminRole } from '../middleware/adminAuth.js';

const router = Router();
const emailService = new EmailService();

// This admin-only test/debug route builds HTML email bodies from an
// admin-supplied `subject` with no escaping, so a crafted subject could
// inject markup into a real, actually-sent email. Lower severity than a
// public-facing injection (requireAdminRole already gates every route in
// this file), but still worth closing cheaply. Same convention already
// used in backend/routes/crm.js/kazang.js.
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// GET /api/email/stats: Retrieve GoDaddy SMTP counts, hourly limits, and logs.
// The logs array carries real recipient addresses and subject lines for
// every email this server process has sent -- this used to be reachable
// with no authentication at all, letting anyone see who the platform has
// been emailing and about what. Admin-only, same as the mutating routes
// below.
router.get('/stats', requireAdminRole, (req, res) => {
  try {
    const stats = emailService.getStats();
    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve email metrics',
      error: error.message
    });
  }
});

// clear-logs, send-test, and enqueue can trigger a real SMTP send (or wipe
// service logs) -- previously reachable with no authentication at all, so
// anyone could relay email to arbitrary recipients through the platform's
// real domain, or clear its logs. This is admin/dev tooling for testing
// templates and delivery, not a trader-facing feature, so it's gated to
// admins rather than any authenticated user.
router.post('/clear-logs', requireAdminRole, (req, res) => {
  try {
    emailService.clearLogs();
    res.json({
      success: true,
      message: 'Logs cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to clear logs',
      error: error.message
    });
  }
});

// GET /api/email/preview-template/:templateName: Returns HTML representation of template
router.get('/preview-template/:templateName', (req, res) => {
  const { templateName } = req.params;
  
  try {
    let html = '';
    
    switch (templateName) {
      case 'otpVerification':
        html = emailTemplates.otpVerification('128495');
        break;
      case 'welcomeBusiness':
        html = emailTemplates.welcomeBusiness('Khayelitsha Spaza Co-op');
        break;
      case 'trustScoreUpdate':
        html = emailTemplates.trustScoreUpdate('Gugulethu Salon & Spa', 680, 742, 'SILVER');
        break;
      case 'certificateIssued':
        html = emailTemplates.certificateIssued('Soweto Builders Ltd', '3 - Compliant');
        break;
      case 'fundingReceived':
        html = emailTemplates.fundingReceived('Mitchells Plain logistics', 120000);
        break;
      case 'complianceAlert':
        html = emailTemplates.complianceAlert('Langa Cafe Group', 'SARS tax clearance document pin');
        break;
      case 'monthlyPerformance':
        html = emailTemplates.monthlyPerformance('Alex Fruit & Veg Co.', {
          period: 'July 2026',
          trustScore: { current: 742, level: 'SILVER' },
          growth: { employees: 3, customers: 55, suppliers: 3 }
        });
        break;
      default:
        return res.status(404).send('Template not found');
    }
    
    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (error) {
    res.status(500).send(`Failed to render template preview: ${error.message}`);
  }
});

// POST /api/email/send-test: Trigger real SMTP or simulated delivery
router.post('/send-test', requireAdminRole, async (req, res) => {
  const { to, subject, templateName, isMarketing } = req.body;
  
  if (!to || !subject || !templateName) {
    return res.status(400).json({
      success: false,
      message: 'Missing required parameters: to, subject, or templateName'
    });
  }
  
  try {
    let html = '';
    
    switch (templateName) {
      case 'otpVerification':
        html = emailTemplates.otpVerification('483920');
        break;
      case 'welcomeBusiness':
        html = emailTemplates.welcomeBusiness('My Test SMME Business');
        break;
      case 'trustScoreUpdate':
        html = emailTemplates.trustScoreUpdate('My Test SMME Business', 710, 742, 'SILVER');
        break;
      case 'certificateIssued':
        html = emailTemplates.certificateIssued('My Test SMME Business', '3 - Compliant');
        break;
      case 'fundingReceived':
        html = emailTemplates.fundingReceived('My Test SMME Business', 85000);
        break;
      case 'complianceAlert':
        html = emailTemplates.complianceAlert('My Test SMME Business', 'SARS active status check pin');
        break;
      case 'monthlyPerformance':
        html = emailTemplates.monthlyPerformance('My Test SMME Business', {
          period: 'July 2026',
          trustScore: { current: 742, level: 'SILVER' },
          growth: { employees: 4, customers: 48, suppliers: 2 }
        });
        break;
      default:
        html = `<p>Test email payload: ${escapeHtml(subject)}</p>`;
    }
    
    const result = await emailService.sendEmail(
      to,
      subject,
      html,
      isMarketing ? 'SMME411 Campaigns <campaigns@smme411.biz>' : 'SMME411 <noreply@smme411.biz>',
      !!isMarketing
    );
    
    // This used to hardcode "marketing campaigns always simulate" and
    // "transactional always means real" regardless of what actually
    // happened -- now that ACTIVE_EMAIL_PROVIDER routes both kinds of
    // send through whichever real provider (SendGrid or GoDaddy SMTP) is
    // configured, the real signal is result.simulated/result.service.
    let message;
    if (!result.simulated) {
      message = `${isMarketing ? 'Marketing' : 'Transactional'} email sent successfully via ${result.service}`;
    } else {
      message = `${result.service} -- nothing was actually sent`;
    }

    res.json({
      success: true,
      simulated: !!result.simulated,
      message,
      result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to send email',
      error: error.message
    });
  }
});

// POST /api/email/enqueue: Enqueue an email to test rate limits & retry queue
router.post('/enqueue', requireAdminRole, async (req, res) => {
  const { to, subject, templateName, isMarketing } = req.body;
  
  if (!to || !subject || !templateName) {
    return res.status(400).json({
      success: false,
      message: 'Missing required parameters: to, subject, or templateName'
    });
  }
  
  try {
    let html = '';
    if (templateName === 'otpVerification') {
      html = emailTemplates.otpVerification('992381');
    } else {
      html = `<h3>Test Enqueue Item: ${escapeHtml(subject)}</h3><p>Processed in queue sequence.</p>`;
    }
    
    const queueItem = await emailQueue.enqueue({
      to,
      subject,
      html,
      isMarketing: !!isMarketing
    });
    
    res.json({
      success: true,
      message: 'Email successfully added to background queue',
      queueItem
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to enqueue email',
      error: error.message
    });
  }
});

export { router as emailRoutes };
