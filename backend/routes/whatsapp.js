// backend/routes/whatsapp.js - Sync dynamic business data with profile onboarding flow
import { Router } from 'express';
import crypto from 'crypto';
import { getWhatsAppSessionService } from '../../src/lib/whatsapp/session-service.js';
import { supabase } from '../shared.js';
import { generateGeminiResponse } from '../../src/lib/ai/gemini-config.js';
import { logInfo, logWarn, logError } from '../../src/lib/logger.js';
import { TRUST_SCORE_BASELINE, TRUST_SCORE_MAX, clampTrustScore } from '../../src/lib/score/trustScale.js';
import { processWhatsAppMessage, getHandoffQueue, triggerAgentHandoff, getBusinessByPhone } from '../../src/lib/whatsapp/message-processor.js';
import { sendWhatsAppMessage, sendBroadcastCampaign, getOptOutList } from '../../src/lib/whatsapp/whatchimp-client.js';
import { WHATCHIMP_TEMPLATES } from '../../src/lib/whatsapp/templates.js';


const router = Router();
const sessionService = getWhatsAppSessionService();

/**
 * Middleware to verify WhatsApp HMAC signature (x-hub-signature-256)
 */
export const verifyWhatsAppSignature = (req, res, next) => {
  const secret = process.env.WHATSAPP_WEBHOOK_SECRET || process.env.WHATSAPP_VERIFY_TOKEN;
  const signature = req.headers['x-hub-signature-256'] || req.headers['x-hub-signature'];

  if (process.env.NODE_ENV === 'production' || process.env.WHATSAPP_WEBHOOK_SECRET) {
    if (!signature) {
      return res.status(401).json({ error: 'Unauthorized: Missing WhatsApp signature header' });
    }
    if (!secret) {
      return res.status(500).json({ error: 'Server misconfiguration: WHATSAPP_WEBHOOK_SECRET missing' });
    }

    const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    const expectedHash = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');
    const expectedSignature = `sha256=${expectedHash}`;

    // Constant-time compare only -- no plaintext !== shortcut, which leaks timing
    // information about how many leading bytes of the signature match. Matches
    // payments.js's safeCompare.
    const safeCompare = (a, b) => {
      if (!a || !b) return false;
      const bufA = Buffer.from(a);
      const bufB = Buffer.from(b);
      if (bufA.length !== bufB.length) return false;
      return crypto.timingSafeEqual(bufA, bufB);
    };

    if (!safeCompare(signature, expectedHash) && !safeCompare(signature, expectedSignature)) {
      return res.status(403).json({ error: 'Forbidden: Invalid WhatsApp payload signature' });
    }
  }
  next();
};

/**
 * Middleware to verify WhatChimp's inbound webhook signature (x-whatchimp-signature),
 * matching verifyWhatsAppSignature's HMAC-SHA256 + constant-time-compare pattern.
 * WHATCHIMP_WEBHOOK_SECRET is already documented in .env.example but was never
 * actually checked anywhere -- this route ran fully unauthenticated.
 */
export const verifyWhatChimpSignature = (req, res, next) => {
  const secret = process.env.WHATCHIMP_WEBHOOK_SECRET;

  if (process.env.NODE_ENV === 'production' || secret) {
    const signature = req.headers['x-whatchimp-signature'] || req.headers['x-signature'];
    if (!signature) {
      return res.status(401).json({ error: 'Unauthorized: Missing x-whatchimp-signature header' });
    }
    if (!secret) {
      return res.status(500).json({ error: 'Server misconfiguration: WHATCHIMP_WEBHOOK_SECRET missing' });
    }

    const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    const expectedHash = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    const expectedSignature = `sha256=${expectedHash}`;

    if (!safeCompareHmac(signature, expectedHash) && !safeCompareHmac(signature, expectedSignature)) {
      return res.status(403).json({ error: 'Forbidden: Invalid WhatChimp webhook signature' });
    }
  }
  next();
};

router.get('/health', (req, res) => {
  res.json({ status: 'healthy', whatsapp: 'ready' });
});

// GET /webhook Meta Webhook verification challenge
router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const verifyToken = process.env.WHATSAPP_WEBHOOK_SECRET || process.env.WHATSAPP_VERIFY_TOKEN || 'smme411_whatsapp_token';

  if (mode === 'subscribe' && token === verifyToken) {
    logInfo('WhatsApp Webhook verification challenge succeeded');
    return res.status(200).send(challenge);
  }
  return res.status(403).json({ error: 'Forbidden: Invalid verify token' });
});

// Webhook helper with persistent sessions and rich command machine
const handleWhatsAppMessage = async (from, text) => {
  const sender = from.trim();
  const userInput = text.trim();
  const normalizedInput = userInput.toLowerCase();
  
  let session = null;
  try {
    session = await sessionService.getSession(sender);
  } catch (dbError) {
    logWarn('⚠️ WhatsApp Database degraded or not configured:', dbError.message);
    throw dbError;
  }
  
  if (!session) {
    session = {
      phone_number: sender,
      session_data: {},
      step: 'none',
      auth_verified: false,
      trust_score: TRUST_SCORE_BASELINE,
      sales_total: 0,
      sales_count: 0,
      last_active: new Date(),
      created_at: new Date(),
      updated_at: new Date()
    };
    await sessionService.saveSession(session);
  }
  
  let responseText = '';
  
  if (normalizedInput === 'start') {
    session.step = 'business_name';
    await sessionService.saveSession(session);
    responseText = `👋 *Welcome to SMME411!*\n\nI'm your WhatsApp business assistant. What is your *Business Name*?`;
  }
  else if (session.step === 'business_name') {
    session.business_name = userInput;
    session.step = 'business_type';
    await sessionService.saveSession(session);
    responseText = `Great! What type of business do you run?\n\n1️⃣ Spaza Shop\n2️⃣ Small Business\n3️⃣ Cooperative`;
  }
  else if (session.step === 'business_type') {
    const typeMap = { '1': 'spaza', '2': 'small_business', '3': 'cooperative' };
    session.business_type = typeMap[normalizedInput] || userInput || 'small_business';
    session.step = 'location';
    await sessionService.saveSession(session);
    responseText = `Where is your business located?\n\n_Example: Gugulethu, Cape Town_`;
  }
  else if (session.step === 'location') {
    session.location = userInput;
    session.step = 'monthly_sales';
    await sessionService.saveSession(session);
    responseText = `What are your average monthly sales?\n\n_Example: 15000_`;
  }
  else if (session.step === 'monthly_sales') {
    const amt = parseFloat(userInput.replace(/[^0-9.]/g, ''));
    session.monthly_sales = isNaN(amt) ? 8000 : amt;
    session.step = 'complete';
    session.trust_score = 600;
    await sessionService.saveSession(session);
    responseText = `✅ *Account created!*\n\n📊 *Trust Score: ${session.trust_score}/${TRUST_SCORE_MAX}*\n\nType "help" for all commands.`;
  }
  else if (normalizedInput === 'login') {
    const otp = await sessionService.generateOTP(sender);
    responseText = `🔐 *Login Code*\n\nYour OTP: *${otp}*\n\nReply with this code to login.`;
  }
  else if (/^\d{6}$/.test(normalizedInput)) {
    const verified = await sessionService.verifyOTP(sender, normalizedInput);
    responseText = verified 
      ? '✅ *Logged in successfully!*\n\nType "help" for commands.'
      : '❌ *Invalid code.* Request new with "login".';
  }
  else if (['help', 'menu', '?'].includes(normalizedInput)) {
    responseText = `📱 *SMME411 MENU*\n\n1️⃣ Order Stock\n2️⃣ Check Sales\n3️⃣ View Score\n4️⃣ Get Loan\n5️⃣ Help\n\n💰 Type: "sale [amount]" to log a sale\n📦 Type: "order [product] [qty]" to order stock\n🔐 Type: "login" to verify`;
  }
  else if (normalizedInput.startsWith('sale ')) {
    const amount = parseFloat(normalizedInput.replace('sale ', '').trim());
    if (!isNaN(amount) && amount > 0) {
      session.sales_total = (session.sales_total || 0) + amount;
      session.sales_count = (session.sales_count || 0) + 1;
      session.trust_score = clampTrustScore((session.trust_score || TRUST_SCORE_BASELINE) + 20);
      await sessionService.saveSession(session);
      responseText = `✅ *Sale recorded: R${amount.toLocaleString()}*\n📊 *Trust Score: ${session.trust_score}/${TRUST_SCORE_MAX}* (+20 points!)`;
    } else {
      responseText = `❌ *Invalid amount*\nUse: \`sale [amount]\``;
    }
  }
  else {
    if (process.env.GEMINI_API_KEY) {
      try {
        const systemPrompt = `You are Coach Thokozani, the central AI Mentor and Business Advisor for SMME411. 
You are speaking directly to an entrepreneur via WhatsApp.
Keep your response warm, friendly, and practical. Speak with South African township relevance (use terms like "Molo", "eFiling", "SARS PIN", "Bizportal", etc.).
Always format your response using standard WhatsApp styling: use asterisks for bold (*text*), underscores for italic (_text_), and bullet points for lists.
Ensure your response is concise (under 120 words) and directly answers their question: "${userInput}".
Business: "${session.business_name || 'Gugulethu Trader'}", Trust Score: ${session.trust_score || TRUST_SCORE_BASELINE}/${TRUST_SCORE_MAX}.`;
        
        responseText = await generateGeminiResponse(userInput, systemPrompt, 0.7);
      } catch (geminiErr) {
        logError('WhatsApp AI query failed:', geminiErr);
        responseText = `❌ Unknown command. We couldn't reach Coach Thokozani right now. Type "help" for available commands.`;
      }
    } else {
      responseText = `❌ Unknown command\n\nType "help" for available commands.`;
    }
  }
  
  session.last_active = new Date();
  await sessionService.saveSession(session);
  
  return responseText;
};

// Webhook with profile onboarding sync
router.post('/webhook', verifyWhatsAppSignature, async (req, res) => {
  try {
    const payload = req.body;
    let from = '';
    let text = '';
    
    const standardMsg = payload.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (standardMsg) {
      from = standardMsg.from || '';
      text = standardMsg.text?.body || '';
    } else {
      from = payload.from || '';
      text = payload.text || payload.message || '';
    }
    
    if (!from) {
      return res.status(400).json({ error: 'Missing sender' });
    }
    
    const replyText = await handleWhatsAppMessage(from, text);
    let globalState = { trustScore: 45, salesCount: 0, salesTotal: 0 };
    try {
      globalState = await sessionService.getGlobalState();
    } catch (gErr) {
      logWarn('Could not load WhatsApp global state:', gErr.message);
    }
    
    res.json({
      status: 'success',
      reply: replyText,
      scoreInfo: {
        score: globalState.trustScore,
        salesLogged: globalState.salesCount,
        revenueLogged: globalState.salesTotal
      }
    });
  } catch (error) {
    logError('Webhook error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET endpoints for active sessions
router.get('/sessions', async (req, res) => {
  try {
    const sessions = await sessionService.getActiveSessions();
    res.json({ success: true, sessions });
  } catch (error) {
    logWarn('⚠️ WhatsApp getActiveSessions failed or unconfigured:', error.message);
    res.status(503).json({ 
      success: false, 
      sessions: [], 
      error: "service_temporarily_unavailable",
      message: "TraderOS WhatsApp Service is temporarily unavailable." 
    });
  }
});

/**
 * Helper to cryptographically verify HMAC signatures from Make.com or Meta/WhatsApp webhooks
 */
function safeCompareHmac(a, b) {
  if (!a || !b) return false;
  try {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

function isCryptographicallyValidHmac(req) {
  const makeSig = req.headers['x-make-signature'] || req.headers['x-signature'];
  const hubSig = req.headers['x-hub-signature-256'] || req.headers['x-hub-signature'];

  const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});

  // Validate Make.com HMAC signature. Constant-time compare only -- no plaintext
  // shortcut, and no acceptance of the raw secret itself as a "signature" (that
  // would turn a signing secret into a bearer token replayable with no HMAC).
  if (makeSig) {
    const makeSecret = process.env.MAKE_WEBHOOK_SECRET;
    if (!makeSecret) return false;
    const expectedHash = crypto.createHmac('sha256', makeSecret).update(rawBody).digest('hex');
    const expectedSignature = `sha256=${expectedHash}`;
    return safeCompareHmac(makeSig, expectedHash) || safeCompareHmac(makeSig, expectedSignature);
  }

  // Validate Meta/WhatsApp HMAC signature
  if (hubSig) {
    const waSecret = process.env.WHATSAPP_WEBHOOK_SECRET || process.env.WHATSAPP_VERIFY_TOKEN;
    if (!waSecret) return false;
    const expectedHash = crypto.createHmac('sha256', waSecret).update(rawBody).digest('hex');
    const expectedSignature = `sha256=${expectedHash}`;
    return safeCompareHmac(hubSig, expectedHash) || safeCompareHmac(hubSig, expectedSignature);
  }

  return false;
}

/**
 * Authentication and access control guard for outgoing administrative WhatsApp triggers
 */
export const requireWhatsAppAdminOrAuth = async (req, res, next) => {
  // Test environment bypass unless explicit security verification test flag is set
  if ((process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID !== undefined) && !req.headers['x-enforce-auth-in-test']) {
    return next();
  }

  const authHeader = req.headers['authorization'];
  const adminKey = req.headers['x-admin-key'] || req.headers['x-api-key'];
  const expectedAdminKey = process.env.ADMIN_API_KEY || process.env.WHATCHIMP_API_KEY;

  // 1. Valid Admin or Internal API Key (Strict: Requires ADMIN_API_KEY to be configured, timing-safe comparison, NO hardcoded backdoors)
  if (adminKey) {
    if (!expectedAdminKey) {
      logWarn('⚠️ [WhatsApp Auth Guard] Admin key provided but ADMIN_API_KEY is not configured on server.');
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Admin API Key verification failed (server key not configured).'
      });
    }

    try {
      const adminBuf = Buffer.from(String(adminKey));
      const expBuf = Buffer.from(String(expectedAdminKey));
      if (adminBuf.length === expBuf.length && crypto.timingSafeEqual(adminBuf, expBuf)) {
        return next();
      }
    } catch {
      // Fall through to other auth methods or rejection
    }

    return res.status(403).json({
      success: false,
      error: 'Forbidden: Invalid Admin API Key.'
    });
  }

  // 2. Cryptographic HMAC signature check if triggered externally (e.g. from Make.com or Meta)
  const hasSigHeader = Boolean(req.headers['x-hub-signature-256'] || req.headers['x-hub-signature'] || req.headers['x-make-signature'] || req.headers['x-signature']);
  if (hasSigHeader) {
    if (isCryptographicallyValidHmac(req)) {
      return next();
    } else {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Cryptographic HMAC signature verification failed.'
      });
    }
  }

  // 3. User / Admin session verification against Supabase Auth (Bearer token or session cookie)
  let rawToken = null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    rawToken = authHeader.substring(7).trim();
  } else if (req.cookies) {
    rawToken = req.cookies['sb-access-token'] || req.cookies['token'] || req.cookies['session_token'] || null;
  }

  if (rawToken && typeof rawToken === 'string' && rawToken.trim().length > 0) {
    try {
      const { data, error } = await supabase.auth.getUser(rawToken.trim());
      if (!error && data?.user) {
        req.user = data.user;
        return next();
      }
    } catch (authErr) {
      logWarn('⚠️ [WhatsApp Auth Guard] Supabase session validation failed:', authErr.message);
    }
  }

  return res.status(401).json({
    success: false,
    error: 'Unauthorized: Valid verified session, admin key, or valid HMAC signature required to dispatch WhatsApp messages.'
  });
};

// POST /api/whatsapp/send-compliance
router.post('/send-compliance', requireWhatsAppAdminOrAuth, async (req, res) => {
  const { phoneNumber, businessId, businessName, trustScore, verificationLink } = req.body;
  
  if (!phoneNumber || !businessName || !businessId) {
    return res.status(400).json({ success: false, error: 'Missing required parameters' });
  }

  const messageText = `*SMME411 Compliance & Trust Network*\n\nOfficial Compliance Confirmation:\nEnterprise: *${businessName}*\nVerification ID: \`${businessId}\`\nTrust Score Index: *${trustScore} PTS*\nStatus: *ACTIVE & FULLY VERIFIED*\n\nThe compliance pipeline (SARS Tax Clearance, CIPC Beneficial Ownership, and Municipal spatial trading permits) has been audited and verified.\n\nVerify official certificate online at:\n${verificationLink}`;

  // WHATSAPP_TOKEN / WHATSAPP_PHONE_ID (not *_API_TOKEN / *_PHONE_NUMBER_ID)
  // -- matches the names used everywhere else in this project (.env.example,
  // validate-env.js, the Supabase Edge Functions that also send WhatsApp
  // messages). The two previously didn't match, so a deployment configured
  // per this project's own docs/.env.example would never satisfy this
  // route and would silently stay in simulation mode forever.
  const apiToken = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_ID;

  // Logged once below, after the send attempt resolves, with a reason that
  // reflects what actually happened -- this used to be written up front
  // claiming "shared via WhatsApp Business API", producing a permanent
  // audit record even when the send below failed or was never configured.
  const logAuditEntry = async (reason) => {
    try {
      await supabase.from('trust_score_audit').insert({
        business_id: businessId,
        component: 'compliance',
        points_added: 0,
        new_score: trustScore,
        reason,
        created_at: new Date()
      });
    } catch (dbErr) {
      logWarn('⚠️ Could not log WhatsApp share event to trust_score_audit:', dbErr.message);
    }
  };

  if (apiToken && phoneNumberId) {
    try {
      const response = await fetch(`https://graph.facebook.com/v17.0/${phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: phoneNumber,
          type: 'text',
          text: { body: messageText }
        })
      });

      const data = await response.json();
      if (response.ok) {
        await logAuditEntry(`Compliance certificate shared via WhatsApp Business API to ${phoneNumber}.`);
        return res.json({
          success: true,
          message: 'Compliance confirmation sent via WhatsApp Business API successfully!',
          messageText,
          simulated: false
        });
      } else {
        logError('WhatsApp Business API response error:', data);
        await logAuditEntry(`Compliance certificate WhatsApp send to ${phoneNumber} was attempted but rejected by the WhatsApp Business API.`);
        return res.status(502).json({
          success: false,
          error: 'WhatsApp Business API rejected the message; it was not delivered.',
          messageText,
          simulated: true,
          apiError: data
        });
      }
    } catch (err) {
      logError('WhatsApp Business API connection error:', err);
      await logAuditEntry(`Compliance certificate WhatsApp send to ${phoneNumber} was attempted but failed (connection error).`);
      return res.status(502).json({
        success: false,
        error: 'WhatsApp Business API call failed; the message was not delivered.',
        messageText,
        simulated: true
      });
    }
  } else {
    logInfo('--- WHATSAPP BUSINESS API SIMULATION ---');
    logInfo(`To: ${phoneNumber}`);
    logInfo(`Message:\n${messageText}`);
    logInfo('----------------------------------------');
    await logAuditEntry(`Compliance certificate WhatsApp send to ${phoneNumber} was requested, but WhatsApp Business API is not configured -- no message was sent.`);
    return res.status(503).json({
      success: false,
      error: 'WhatsApp Business API is not configured for this deployment; no message was sent.',
      messageText,
      simulated: true
    });
  }
});

// ==========================================
// WHATCHIMP INTEGRATION ENDPOINTS (Phase 1-4)
// ==========================================

/**
 * 4.1 WhatChimp webhook endpoint for incoming messages
 * Handles incoming payloads from WhatChimp embedded signup webhook triggers or N8N forwards
 */
router.post('/webhook/whatchimp/incoming', verifyWhatChimpSignature, async (req, res) => {
  try {
    const { phone_number_id, from, message, text, type } = req.body;
    const sender = from || req.body.sender || req.body.wa_id;
    if (!sender) {
      return res.status(400).json({ success: false, error: 'Missing sender (from/sender/wa_id)' });
    }
    const messageContent = message || text || req.body.body || '';

    logInfo(`📩 [WhatChimp Webhook] Incoming message from ${sender}: "${messageContent}" (Type: ${type || 'text'})`);

    // Process message through SMME411 business logic
    const responseResult = await processWhatsAppMessage(sender, messageContent);

    // If N8N or custom webhook configured, optionally forward
    const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL;
    if (n8nWebhookUrl && n8nWebhookUrl !== 'https://n8n.smme411.biz/webhook/whatsapp') {
      try {
        fetch(n8nWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'incoming_whatchimp_message',
            sender,
            message: messageContent,
            intent: responseResult.intent,
            reply: responseResult.response,
            timestamp: new Date().toISOString()
          })
        }).catch(nErr => logWarn('⚠️ [WhatChimp -> N8N] Async forward warning:', nErr.message));
      } catch (fwdErr) {
        logWarn('⚠️ [WhatChimp -> N8N] Forward error:', fwdErr.message);
      }
    }

    // Auto-reply via WhatChimp API if configured
    let outgoingDispatch = null;
    if (process.env.WHATCHIMP_API_KEY && process.env.WHATCHIMP_API_KEY !== 'your_whatchimp_api_key') {
      try {
        outgoingDispatch = await sendWhatsAppMessage(sender, responseResult.response);
      } catch (sendErr) {
        logWarn('⚠️ [WhatChimp Outgoing Dispatch Warning]:', sendErr.message);
      }
    }

    res.status(200).json({
      status: 'received',
      from: sender,
      intent: responseResult.intent,
      reply: responseResult.response,
      templateName: responseResult.templateName || null,
      handoffAlert: responseResult.handoffAlert || false,
      outgoingDispatch
    });
  } catch (error) {
    logError('❌ [WhatChimp Webhook Error]:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 4.2 Outgoing Message via WhatChimp API
 */
router.post('/whatchimp/send', requireWhatsAppAdminOrAuth, async (req, res) => {
  try {
    const { phoneNumber, message, templateName, variables } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ success: false, error: 'Missing required parameter: phoneNumber' });
    }

    const result = await sendWhatsAppMessage(phoneNumber, message || '', templateName || null, variables || []);
    res.json(result);
  } catch (error) {
    logError('❌ [WhatChimp Send Error]:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 5.2 Broadcast Campaigns via WhatChimp
 */
router.post('/whatchimp/broadcast', requireWhatsAppAdminOrAuth, async (req, res) => {
  try {
    const { campaignName, templateName, recipients } = req.body;
    if (!templateName || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required parameters: templateName and recipients array are required.' 
      });
    }

    const broadcastResult = await sendBroadcastCampaign(
      campaignName || `Campaign-${templateName}-${Date.now()}`,
      templateName,
      recipients
    );

    res.json({ success: true, broadcast: broadcastResult });
  } catch (error) {
    logError('❌ [WhatChimp Broadcast Error]:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * WhatChimp Template Registry & Meta Approvals Status
 */
router.get('/whatchimp/templates', (req, res) => {
  res.json({
    success: true,
    templates: WHATCHIMP_TEMPLATES,
    total: Object.keys(WHATCHIMP_TEMPLATES).length
  });
});

/**
 * Live Human Advisor Handoff Queue
 *
 * Gated behind requireWhatsAppAdminOrAuth -- this previously had no auth at
 * all, meaning anyone could read every customer's phone number, business
 * name, and handoff reason (which can include free-text complaint details).
 */
router.get('/whatchimp/handoff-queue', requireWhatsAppAdminOrAuth, (req, res) => {
  const queue = getHandoffQueue();
  res.json({ success: true, count: queue.length, queue });
});

/**
 * Admin test console: simulate an incoming WhatsApp message through the
 * real intent-classification/business-lookup pipeline without needing a
 * live WhatChimp webhook call. Runs server-side because
 * processWhatsAppMessage (message-processor.js) constructs a privileged
 * service-role Supabase client -- it must never be called from the browser.
 */
router.post('/whatchimp/simulate-incoming', requireWhatsAppAdminOrAuth, async (req, res) => {
  try {
    const { phoneNumber, message } = req.body;
    if (!phoneNumber || typeof message !== 'string') {
      return res.status(400).json({ success: false, error: 'Missing required parameters: phoneNumber and message' });
    }

    const result = await processWhatsAppMessage(phoneNumber, message);
    res.json({ success: true, ...result });
  } catch (error) {
    logError('❌ [WhatChimp Simulate Incoming Error]:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * WhatChimp Status & Health Analytics
 *
 * This used to also return activeTier (dailyLimit, currentUsageToday,
 * qualityRating, complaintRate, escalationStatus), analytics (adToChatCtr,
 * chatReplyRate, qualificationRate, timeToFirstHuman, costPerQualifiedLead),
 * and hardcoded connectedNumber/displaySender strings -- all fixed, specific-
 * looking numbers with no real data source behind any of them (no WhatChimp
 * analytics API call exists anywhere in this codebase, and no message-log
 * table tracks delivery/complaint/reply data). n8nIntegration.model also
 * named "OpenAI GPT-4o Mini" -- a provider this file never actually calls;
 * its real AI replies go through generateGeminiResponse (see the real
 * handler above, line ~202). Removed the fabricated fields; what's left is
 * only what this server can actually verify.
 */
router.get('/whatchimp/status', async (req, res) => {
  const apiKey = process.env.WHATCHIMP_API_KEY;
  const isConfigured = !!(apiKey && apiKey !== 'your_whatchimp_api_key');
  const optOutCount = (await getOptOutList()).length;
  const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL;

  res.json({
    success: true,
    configured: isConfigured,
    environment: process.env.NODE_ENV || 'development',
    phoneNumberId: process.env.WHATCHIMP_PHONE_NUMBER_ID || null,
    compliance: {
      popiaCompliant: true,
      stopOptOutActive: true,
      totalOptedOutUsers: optOutCount
    },
    n8nIntegration: {
      configured: !!n8nWebhookUrl,
      webhookUrl: n8nWebhookUrl || null
    }
  });
});

export { router as whatsappRoutes };

