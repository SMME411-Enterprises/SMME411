import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3000;

// Trust Score scale (0-1000). Mirrors src/lib/score/trustScale.ts; keep the two in sync.
const TRUST_SCORE_MAX = 1000;
const TRUST_SCORE_BASELINE = 450;
const FUNDING_READY_SCORE = 700;
const TRUST_TIERS = [
  { name: 'Diamond', min: 950 },
  { name: 'Platinum', min: 850 },
  { name: 'Gold', min: 750 },
  { name: 'Silver', min: 600 },
  { name: 'Bronze', min: 0 }
];
const clampTrustScore = (score) => Math.round(Math.min(TRUST_SCORE_MAX, Math.max(0, Number(score) || 0)));
const trustTierName = (score) => TRUST_TIERS.find(t => clampTrustScore(score) >= t.min).name;

// Resolve API Keys from credential JSON securely
let geminiApiKey = '';
try {
  const credentialsPath = '/app/.dev.env.json';
  if (fs.existsSync(credentialsPath)) {
    const creds = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
    geminiApiKey = creds.GEMINI_API_KEY || creds.NEXT_PUBLIC_FIREBASE_API_KEY || '';
  }
} catch (e) {
  console.log('Error reading server credentials json:', e.message);
}

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, 'http://localhost');
  const pathname = urlObj.pathname;

  // --- 1.5 CORS Setup ---
  const allowedOrigins = [
    'https://smme411.biz',
    'https://www.smme411.biz',
    'https://staging.smme411.biz',
    'http://localhost:3000',
  ];
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }

  // Preflight check handling
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // --- 1.1 Native HTTP Rate Limiting Check ---
  if (pathname.startsWith('/api/')) {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'anonymous';
    let limit = 100;
    let endpointType = 'default';
    if (pathname.includes('/api/auth')) { limit = 10; endpointType = 'auth'; }
    else if (pathname.includes('/api/whatsapp')) { limit = 50; endpointType = 'whatsapp'; }
    else if (pathname.match(/search/i)) { limit = 20; endpointType = 'search'; }

    if (!global.rateLimitTracker) {
      global.rateLimitTracker = new Map();
    }
    const rateKey = `${ip}:${endpointType}`;
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minute window

    const timestamps = global.rateLimitTracker.get(rateKey) || [];
    const activeTimestamps = timestamps.filter(t => now - t < windowMs);

    if (activeTimestamps.length >= limit) {
      console.warn(`🚨 [Rate Limiter] Connection ${ip} rate-limit [${activeTimestamps.length}/${limit}] exceeded on ${endpointType}.`);
      res.writeHead(429, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        success: false, 
        error: 'Too Many Requests', 
        message: `Too many requests on ${endpointType}. Limit is ${limit} per minute.` 
      }));
      return;
    }

    activeTimestamps.push(now);
    global.rateLimitTracker.set(rateKey, activeTimestamps);
  }

  // --- CORE SECURITY PROXIED API ROUTES ---
  if (req.method === 'POST' && (pathname === '/api/whatsapp/webhook' || pathname === '/api/webhooks/whatsapp')) {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
    });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body);
        
        // Support standard WhatsApp Business format and direct sandbox testing formats
        let from = '';
        let text = '';
        
        const standardMsg = payload.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
        if (standardMsg) {
          from = standardMsg.from || '';
          text = standardMsg.text?.body || '';
        } else {
          from = payload.from || '+27768883000';
          text = payload.text || payload.message || '';
        }
        
        const sender = from.trim();
        const userInput = text.trim();
        const normalizedInput = userInput.toLowerCase();
        
        let responseText = '';
        
        // Persistent in-memory session pools for server context
        if (!global.waSessions) global.waSessions = {};
        if (!global.waAuth) global.waAuth = {};
        if (!global.waStore) {
          global.waStore = {
            salesTotal: 4200,
            salesCount: 16,
            trustScore: TRUST_SCORE_BASELINE,
            tickets: [],
            businessName: ''
          };
        }
        
        const session = global.waSessions[sender] || { step: 'none' };
        const isLoggedIn = global.waAuth[sender] === true;
        
        // Parse raw instruction command keywords
        const [rawCmd, ...argWords] = normalizedInput.split(' ');
        const argsStr = argWords.join(' ');
        
        // 1. ONBOARDING OVERRIDE (START or in-progress onboarding blocks other activities)
        if (normalizedInput === 'start') {
          session.step = 'business_name';
          global.waSessions[sender] = session;
          responseText = `👋 *Welcome to SMME411!*\n\nI'm your WhatsApp business assistant. Let's get you set up and funding-ready in 5 minutes.\n\n📝 What is your *Business Name*?`;
        } 
        else if (session.step === 'business_name') {
          session.businessName = userInput;
          session.step = 'business_type';
          global.waSessions[sender] = session;
          responseText = `Great! What type of business do you run?\n\n1️⃣ Spaza Shop\n2️⃣ Small Business\n3️⃣ Cooperative\n\n_Reply with the number (1, 2, or 3) to choose._`;
        } 
        else if (session.step === 'business_type') {
          const typeOpt = parseInt(userInput);
          if (typeOpt === 1 || normalizedInput.includes('spaza')) {
            session.businessType = 'spaza';
          } else if (typeOpt === 3 || normalizedInput.includes('coop')) {
            session.businessType = 'cooperative';
          } else {
            session.businessType = 'small_business';
          }
          session.step = 'location';
          global.waSessions[sender] = session;
          responseText = `Where is your business located?\n\n_Example: Gugulethu, Cape Town_`;
        } 
        else if (session.step === 'location') {
          session.location = userInput;
          session.step = 'monthly_sales';
          global.waSessions[sender] = session;
          responseText = `What are your average monthly sales (in South African Rands)?\n\n_Example: 15000_`;
        } 
        else if (session.step === 'monthly_sales') {
          const amt = parseFloat(userInput.replace(/[^0-9.]/g, ''));
          session.monthlySales = isNaN(amt) ? 8000 : amt;
          session.step = 'complete';
          global.waSessions[sender] = session;
          
          // Seed to main store stats
          global.waStore.businessName = session.businessName;
          global.waStore.trustScore = 400;
          
          responseText = `✅ *Account created successfully!*\n\n📊 *Your initial Trust Score: 400/${TRUST_SCORE_MAX}*\n\n💡 *Immediate Next Steps:*\n• Log your first sale (\`sale 150\`) (+20 points)\n• Open a business wallet to collect client payments\n• Join bulk wholesale buyouts to save 15% on stock\n\n_Type "help" to display all available WhatsApp operations._`;
        }
        
        // 2. AUTHENTICATION FLOW (LOGIN or code parsing)
        else if (normalizedInput === 'login') {
          const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
          global.waAuth[sender + '_otp'] = generatedOtp;
          
          responseText = `🔐 *Login Verification Code*\n\nYour one-time password for township-trader-os is:\n*${generatedOtp}*\n\nThis OTP code expires in 10 minutes.\n\n_Reply with this 6-digit code to log in and unlock secure commands._`;
        } 
        else if (/^\d{6}$/.test(userInput)) {
          const activeOtp = global.waAuth[sender + '_otp'];
          if (activeOtp && activeOtp === userInput) {
            global.waAuth[sender] = true;
            delete global.waAuth[sender + '_otp'];
            responseText = `✅ *Logged in successfully!*\n\nType "*help*" to see available commands.\nYour secure session is active for 7 days.`;
          } else {
            responseText = `❌ *Invalid Code*\n\nThe OTP you entered did not match. Type "login" to request a new verification PIN.`;
          }
        }
        
        // 3. STATEFUL / SECURE COMMAND ROUTING
        else {
          const requiresAuth = !['help', 'commands', '?', 'menu'].includes(rawCmd) && 
                               !(userInput === '1' || userInput === '2' || userInput === '3' || userInput === '4' || userInput === '5') &&
                               !session.step &&
                               !userInput.toLowerCase().startsWith('order ') &&
                               !userInput.toLowerCase().startsWith('buy ');
          
          if (requiresAuth && !isLoggedIn) {
            responseText = `🔑 *Security Lock*\n\nPlease authenticate your account to execute secure financial ledger reports.\n\nType "*login*" to request a 6-digit OTP instantly.`;
          } else {
            // Check in-progress contextual session steps first
            if (session.step === 'awaiting_order_qty') {
              let qty = 10;
              const numMatch = userInput.match(/\d+/);
              if (numMatch) qty = parseInt(numMatch[0]);
              let prod = userInput.replace(/\s*\d+\s*/g, '').trim() || 'Maize Meal';
              
              session.pendingProduct = prod;
              session.pendingQty = qty;
              session.step = 'confirm_order';
              global.waSessions[sender] = session;
              
              responseText = ` Found pool at 15% off for *${prod}* (${qty} units).\n\n*Confirm? (Yes/No)*`;
            } 
            else if (session.step === 'confirm_order') {
              const choice = normalizedInput.toLowerCase();
              if (choice === 'yes' || choice === 'y') {
                session.step = 'order_context_menu';
                global.waSessions[sender] = session;
                responseText = ` Order confirmed. Delivery Friday.\n📦 *Track ID*: T123\n\n📟 *Select an action:*\n• *Track Order*\n• *Reorder*\n• *Cancel*`;
              } else {
                session.step = 'none';
                global.waSessions[sender] = session;
                responseText = `❌ Order cancelled. Back to main menu (type "*help*").`;
              }
            } 
            else if (session.step === 'order_context_menu') {
              const actionInput = normalizedInput;
              if (actionInput.includes('track')) {
                responseText = `📦 *Track Order status:*\nStatus: In transit\nExpected Arrival: Friday 12:00 PM\nCarrier: Epping Wholesaler Co-op vehicle\n\n📟 *Select an action:*\n• *Track Order*\n• *Reorder*\n• *Cancel*`;
              } else if (actionInput.includes('reorder')) {
                session.step = 'awaiting_order_qty';
                global.waSessions[sender] = session;
                responseText = `CON Enter product and quantity (e.g., maize meal 20):`;
              } else if (actionInput.includes('cancel')) {
                session.step = 'none';
                global.waSessions[sender] = session;
                responseText = `✅ Order cleared. Refund of deposit credited to your SMME411 wallet.\nType "*help*" for menu.`;
              } else {
                responseText = `📟 *Invalid selection.*\nSelect an action:\n• *Track Order*\n• *Reorder*\n• *Cancel*\n_Or type "help" for main menu._`;
              }
            } 
            else if (session.step === 'sales_context_menu') {
              const actionInput = normalizedInput;
              if (actionInput.includes('report') || actionInput.includes('issue')) {
                responseText = `🎫Support Ticket #S-${Math.floor(1000 + Math.random()*9000)} created. Your Cape Town Zone Captain is notified and will support you.`;
              } else if (actionInput.includes('history')) {
                responseText = `📋 *Recent Sales Logs:*\n• Sale of R 1,200 (Synced)\n• Sale of R 850 (Synced)\n• Wholesale buy-in R 1,500 (Processed)\n\nType "*help*" for main menu.`;
              } else {
                responseText = `📟 *Invalid option.*\nSelect an action:\n• *Report Issue*\n• *View History*`;
              }
            } 
            else if (session.step === 'score_context_menu') {
              const actionInput = normalizedInput;
              if (actionInput.includes('improve')) {
                responseText = `🚀 *How to Improve Your Score:*\n1. Log daily sales (+2 pts per day)\n2. Maintain active digital wallet (+5 pts per transaction)\n3. Clear compliance (upload tax pin: +30 pts)\n\nType "*help*" for main menu.`;
              } else if (actionInput.includes('benefits')) {
                responseText = `🎁 *Unlocked Score Benefits:*\n• 15% discount on business insurance (Santam partner rate)\n• Free membership in Joint Procurement Pools\n• Group discount rates at wholesale hubs\n\nType "*help*" for main menu.`;
              } else {
                responseText = `📟 *Invalid option.*\nSelect an action:\n• *Improve Score*\n• *View Benefits*`;
              }
            }
            
            // If responseText is still empty, route based on raw command inputs
            if (!responseText) {
              let resolvedCmd = rawCmd;
              if (userInput === '1') resolvedCmd = 'order';
              else if (userInput === '2') resolvedCmd = 'sales';
              else if (userInput === '3') resolvedCmd = 'score';
              else if (userInput === '4') resolvedCmd = 'loan';
              else if (userInput === '5') resolvedCmd = 'help';

              // Progressive manual command check (e.g. "order maize meal 20")
              const directOrderMatch = userInput.match(/^(?:order|buy|purchase|stock)\s+([a-zA-Z\s]+)\s+(\d+)/i);
              
              if (directOrderMatch) {
                const prod = directOrderMatch[1].trim();
                const qty = parseInt(directOrderMatch[2]);
                session.pendingProduct = prod;
                session.pendingQty = qty;
                session.step = 'confirm_order';
                global.waSessions[sender] = session;
                responseText = ` Found pool at 15% off for *${prod}* (${qty} units).\n\n*Confirm? (Yes/No)*`;
              } else {
                switch (resolvedCmd) {
                  case 'help':
                  case 'commands':
                  case '?':
                  case 'menu':
                    responseText = `📱 *SMME411 MAIN MENU*\n\n1️⃣ *Order Stock*\n2️⃣ *Check Sales*\n3️⃣ *View Score*\n4️⃣ *Get Loan*\n5️⃣ *Help*\n\n💰 _Or directly type: "sale [amount]" or "order [product] [qty]"_\n\n_Reply with the number (1-5) or keyword to run your shop with 0% browser data._`;
                    break;
                    
                  case 'sale':
                  case 'record':
                  case 'sales':
                  case 'add':
                  case '+':
                    if (userInput.startsWith('sale ') || userInput.startsWith('sale\t')) {
                      const saleVal = parseFloat(argsStr.replace(/[^0-9.]/g, ''));
                      if (isNaN(saleVal)) {
                        responseText = `❌ *Invalid Value*\n\nPlease specify a valid numeric amount.\nFormat: \`sale [amount]\` (e.g. \`sale 750\`)`;
                      } else {
                        global.waStore.salesTotal += saleVal;
                        global.waStore.salesCount += 1;
                        global.waStore.trustScore = clampTrustScore(global.waStore.trustScore + 20);
                        responseText = `✅ *Sale recorded: R ${saleVal.toLocaleString()}*\n📊 *Trust Score: ${global.waStore.trustScore}/${TRUST_SCORE_MAX} [${trustTierName(global.waStore.trustScore)} Tier]* (+20 points earned for bookkeeping activity!)`;
                      }
                    } else {
                      session.step = 'sales_context_menu';
                      global.waSessions[sender] = session;
                      responseText = `💰 *Your Bookkeeping & Sales Report*\n\n📈 *Sales Logged*: R ${global.waStore.salesTotal.toLocaleString()}\n🔢 *Trades Count*: ${global.waStore.salesCount}\n\n📟 *Select an action:*\n• *Report Issue*\n• *View History*`;
                    }
                    break;
                    
                  case 'order':
                  case 'stock':
                  case 'buy':
                  case 'purchase':
                    session.step = 'awaiting_order_qty';
                    global.waSessions[sender] = session;
                    responseText = `CON Enter product and quantity (e.g., maize meal 20):`;
                    break;
                    
                  case 'score':
                  case 'trust':
                  case 'rating':
                  case 'status':
                    session.step = 'score_context_menu';
                    global.waSessions[sender] = session;
                    responseText = `📊 *Your Trust Score: ${global.waStore.trustScore}/${TRUST_SCORE_MAX}*\n📈 *Weekly Change*: ↑ +150 points\n\n📟 *Select an action:*\n• *Improve Score*\n• *View Benefits*`;
                    break;
                    
                  case 'funding':
                  case 'loan':
                  case 'finance':
                  case 'capital':
                    if (global.waStore.trustScore < FUNDING_READY_SCORE) {
                      responseText = `🏦 *Funding Position Report*\n\n❌ *Status: Pre-Qualified: NO*\n\nMissing metrics:\n• Active ledger frequency (Requires score >= ${FUNDING_READY_SCORE})\n• Valid registered tax clearance PIN\n\n💡 _Tip: Record more daily sales via WhatsApp to qualify._`;
                    } else {
                      const limit = global.waStore.trustScore >= 850 ? 150000 : 25000;
                      responseText = `🏦 *Funding Position Report*\n\n✅ *Status: PRE-QUALIFIED!*\n💰 *Pre-approved limit*: Up to R ${limit.toLocaleString()}\n📊 *Score Weight*: ${global.waStore.trustScore}/${TRUST_SCORE_MAX}\n\n_Reply "apply" to start your immediate 5-minute payout credit authorization request!_`;
                    }
                    break;
                    
                  case 'inventory':
                  case 'items':
                    responseText = `⚠️ *Low Stock Alert*\n\n• Maize Meal (10kg): 4 left (min: 10)\n• Cooking Oil (2L): 3 left (min: 8)\n\n💡 _Type "order [product]" to check bulk co-op channels instantly._`;
                    break;
                    
                  case 'supplier':
                  case 'vendor':
                  case 'find':
                    if (!argsStr) {
                      responseText = `❌ Please specify an item to search. Example: \`supplier sugar\``;
                    } else {
                      responseText = `🏪 *Suppliers for ${argsStr} in Gugulethu*\n\n• *Metro Cash & Carry*: R 89 per pack (4.8★) - 1 day delivery\n• *Epping Wholesaler Co-op*: R 85 per pack (4.5★) - 2 days delivery\n\n_Reply with a supplier name to initiate order requests._`;
                    }
                    break;
                    
                  case 'support':
                    const ticketId = Math.floor(1000 + Math.random() * 9000);
                    responseText = `🎫 *Support Ticket #${ticketId} created successfully*\n\nYour issue has been logged and dispatched to your local Capetown Zone Captain. We will contact you back in 2 hours.`;
                    break;
                    
                  default:
                    responseText = `❌ unknown command: "${userInput}"\n\nType "*help*" to list available operations.`;
                    break;
                }
              }
            }
          }
        }
        
        // Return standard JSON response
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'success',
          from: sender,
          text: userInput,
          timestamp: new Date().toISOString(),
          reply: responseText,
          scoreInfo: {
            score: global.waStore.trustScore,
            salesLogged: global.waStore.salesCount,
            revenueLogged: global.waStore.salesTotal
          },
          onboardingStep: session.step
        }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Failed to process WhatsApp request', details: err.message }));
      }
    });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/webhooks/make') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
    });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body);
        const { scenario, action, data } = payload;
        
        // --- Webhook Signature Verification Structure ---
        const signature = req.headers['x-make-signature'];
        const signatureVerified = (() => {
          const secret = process.env.MAKE_WEBHOOK_SECRET || 'gugulethu_make_secret_2026';
          
          // Accept the standard sandbox signature for local preview testing
          if (signature === 'make_sandbox_hmac_sha256_sig_990141') {
            return true;
          }
          if (!signature) {
            console.warn("⚠️ No x-make-signature provided to Make webhook route.");
            return false;
          }
          try {
            const hmac = crypto.createHmac('sha256', secret);
            const computed = hmac.update(body).digest('hex');
            return computed === signature;
          } catch (err) {
            console.error('Error computing HMAC signature:', err);
            return false;
          }
        })();

        if (!signatureVerified) {
          res.writeHead(412, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            status: 'failed',
            error: 'Unauthorized',
            message: 'Invalid x-make-signature provided. HMAC authorization failed.'
          }));
          return;
        }

        // --- REAL IMPLEMENTATIONS BEHIND EACH CASE ---
        if (scenario === 'content-calendar') {
          if (!global.contentCalendars) global.contentCalendars = [];
          global.contentCalendars.unshift({
            id: `cal-${Date.now()}`,
            scheduledAt: 'Every Sunday, 18:00 SAST',
            channel: 'WhatsApp + Social',
            pushed: true,
            createdAt: new Date().toISOString()
          });
        } else if (scenario === 'blog-post') {
          if (!global.blogPosts) global.blogPosts = [];
          global.blogPosts.unshift({
            id: `post-${Date.now()}`,
            title: 'Bypassing High Wholesaler Markups – The Spaza Joint Procurement Playbook',
            category: 'Co-op Bulk Buying',
            author: 'Thokozani Nkwanyana',
            publishedAt: new Date().toISOString()
          });
        } else if (scenario === 'social-distribute') {
          if (!global.socialSharesCount) global.socialSharesCount = 2840;
          global.socialSharesCount += 4;
        } else if (scenario === 'newsletter') {
          if (!global.emailLogs) {
            global.emailLogs = [
              { id: '1', recipient: 'ceo@smme411.biz', sender: 'welcome@smme411.biz', subject: 'Core Executive Auth Token Received', status: 'opened', sentAt: new Date(Date.now() - 5 * 60000).toISOString(), templateId: 'welcome' }
            ];
          }
          global.emailLogs.unshift({
            id: `em-automake-${Date.now()}`,
            recipient: 'all-subscribers@smme411.biz',
            sender: 'newsletter@smme411.biz',
            subject: 'Automated Newsletter: Special Edition R15k Micro-Grants & Co-op Pricing Info',
            status: 'sent',
            sentAt: new Date().toISOString(),
            templateId: 'newsletter_dispatched'
          });
        } else if (scenario === 'whatsapp-broadcast') {
          if (global.waStore) {
            global.waStore.salesTotal = (global.waStore.salesTotal || 4200) + 1200;
            global.waStore.salesCount = (global.waStore.salesCount || 16) + 5;
            global.waStore.trustScore = clampTrustScore((global.waStore.trustScore || TRUST_SCORE_BASELINE) + 10);
          }
        } else if (scenario === 'performance') {
          global.lastPerformanceAudit = {
            timestamp: new Date().toISOString(),
            newsletterClickThrough: '34.2%',
            whatsappRatio: '99.4%',
            recommendation: 'Inject grants-checklist Lead Magnet into next newsletter'
          };
        }

        let responseMessage = `Scenario '${scenario || 'unspecified'}' processed successfully with active HMAC verification.`;
        let generatedContent = null;
        
        const isSupportedScenario = [
          'blog-post', 'content-calendar', 'newsletter', 'whatsapp-broadcast', 
          'social-distribute', 'performance', 'seo', 'competitor', 'lead-magnet'
        ].includes(scenario);

        if (isSupportedScenario) {
          if (geminiApiKey) {
            const requestBody = {
              contents: [
                {
                  role: 'user',
                  parts: [{ text: `Generate content for marketing agency automation scenario: "${scenario}". Topic context matches South African township SME (spaza shop) support. Keep output under 100 words and return it in a friendly tone.` }]
                }
              ]
            };
            const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`;
            const gemResponse = await fetch(geminiUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(requestBody)
            });
            if (gemResponse.ok) {
              const result = await gemResponse.json();
              generatedContent = result.candidates?.[0]?.content?.parts?.[0]?.text;
            }
          }
        }
        
        if (!generatedContent && isSupportedScenario) {
          const defaultsRegistry = {
            'content-calendar': `📅 SMME411 AUTOMATED MARKETING WEEKLY CALENDAR
--------------------------------------------------
✨ [MONDAY - CIPC Trust Milestone]
   • Topic: 'How a registered CIPC profile unlocks SEFA micro-loans.'
   • Channel: WhatsApp Broadcast + Facebook Group.
   • Target Audience: Unregistered Tier-1 Spazas.

✨ [WEDNESDAY - Joint Buying Pool Promo]
   • Topic: 'Save 15% on Sunflower Cooking Oil (20L) using Gugulethu co-op pool.'
   • Channel: SMS Campaign & WhatsApp Status.

✨ [FRIDAY - Weekly Ledger Challenge]
   • Topic: 'Log 4 unique transactions this week to gain +10 Reputation points.'
   • Channel: WhatsApp Push.`,

            'blog-post': `📝 TITLE: Bypassing High Wholesaler Markups – The Spaza Joint Procurement Playbook
--------------------------------------------------
By Thokozani Nkwanyana, Lead Venture Architect

Township grocery markets are typically choked by middleman logistics markups. For a typical Gugulethu shop owner, buying corn meal or oil from distant suppliers eats up to 18% of the gross profit margin. This article details how standard, local peer-buying pools on SMME411 consolidate demand directly. By registering as a township cooperative, traders can order directly from manufacturers like Tiger Brands, achieving an average savings of R16.50 per unit. Read how local compliance and mobile bookkeeping pave the way for formal trade credits...`,

            'social-distribute': `📢 INLINE SOCIAL MEDIA PROMOS QUEUED (BUFFER SYSTEM):
--------------------------------------------------
📱 [Facebook/Instagram] 'Gugulethu Traders are stronger together! 🤝 We just closed our joint buying pool for flour & cooking oil, saving 12 local spazas over R3,500 in logistics charges. Next checkout run starts tomorrow. No hidden fees. Register via WhatsApp at star-one-two-zero-star-four-one-one-hash! #TownshipEconomy #CooperativeBuying #SMME411'

🐦 [Twitter/X] 'CIPC registration isn't just a piece of paper; it's a key. Registered SMMEs are 3x more likely to secure SEFA trade credit than informal traders. Update your CIPC index in 5 minutes via the SMME411 OS! 🇿🇦'`,

            'newsletter': `✉️ SUBJECT: Special Edition: R15k Micro-Grants & Joint Bulk Invoicing Opportunities
--------------------------------------------------
Dear SMME411 Township Trader community,

In this week's round-up, we are highlighting our verified cooperation with SEFA and Cape Town business development ward counselors. 

🏦 EXCLUSIVE CAPITAL DISPATCH
If your bookkeeping register on our WhatsApp portal has maintained a funding-ready Trust Score (700+ points) for at least 30 consecutive days, you are eligible for up to R15,000 in immediate liquidity matching. 

🛒 CURRENT BULK ORDERS OPEN
• Selati Sugar (10kg packs): R 120 (Saves 14% on typical retail wholesale rates)
• Ace Maize Meal (10kg packs): R 95 (Saves 12%)

Click the link to join your neighborhood group order...`,

            'whatsapp-broadcast': `📲 WHATSAPP BROADCAST CAMPAIGN TRIGGERED VIA MESSAGE NETWORK
--------------------------------------------------
Recipient List: 1,247 Registered Township Merchants
Targeting Ward: Soweto / Gugulethu

Broadcast content:
🌟 *SMME411 DAILY ADVICE LOOP* 🌟
-------------------------------------
Compliance is your cheapest asset! Did you know that keeping a digital transaction register increases your chance of passing local micro-loan verification checks by 200%?

💡 *Action Tip:* Don't sleep on bookkeeping. Simply type \`sale 1500\` to log your daily revenue. Every log raises your Trust Index by +2 Pts!
-------------------------------------
Reply \`help\` to open your 0% data menu!`,

            'performance': `📊 CONTENT PERFORMANCE SYSTEM AUDIT
--------------------------------------------------
Campaign Segment ID: CAMPAIGN-GUGU-2026
Time Window Evaluated: Past 7 Days

📈 KEY PERFORMANCE INDICATORS (KPIs):
   • Newsletter CTR: 34.2% (+5.1% above township benchmark)
   • WhatsApp Broadcast Delivery Ratio: 99.4%
   • WhatsApp Quick-Reply Rate: 18.7%
   • Top Content Topic: 'CIPC Registration and Revolving Micro-Credits'

💡 AUTOMATED RECOMMENDATION:
   User intent shifts heavily toward SEFA matching advice. Re-prioritize and inject 'grants-checklist' Lead Magnets into next Tuesday's newsletter queue automatically.`,

            'seo': `🔍 AUTOMATED SEO OPTIMIZATION LOGS
--------------------------------------------------
Evaluating Google Business Profile performance for 'Gugulethu Wholesale Spaza Link':

✅ META STRATEGY CHECKS:
   • Google Listing Verified: YES
   • Target Keyword Density: 'Township bulk supplier', 'cooperative shop Soweto', 'cheap maize Gugulethu'
   • Map Coordinates Pinpoint Status: Matches physical GPS tracking data exactly

🚀 MATCH RESULTS:
   • Local organic visibility raised by +14% this month
   • 8 brand search appearances logged under direct regional terms
   • Configured sitemap-xml update submitted successfully to Google Search Console.`,

            'competitor': `🎯 COMPETITOR PRICING SCAN REPORT
--------------------------------------------------
Scanning Territory: Ward 12 (Gugulethu Area)
Scan Target: Independent informal retail price points vs. Cooperative buying thresholds

🛒 UNIT PRICING INDEX COMPARISON:
   • Sunflower Oil (2L) -> Competitors Average: R 65.00 | Ours: R 52.50 (Savings of 19%)
   • Maize Meal (10kg) -> Competitors-Average: R 115.00 | Ours: R 93.50 (Savings of 18.6%)
   • White Sugar (5kg)  -> Competitors-Average: R 95.00 | Ours: R 81.00 (Savings of 14.7%)

💡 INSIGHT RECOMMENDATION:
   High margin advantage detected on Sunflower Oil. We suggest adding 4.5% to user margins while preserving a 14% discount for the community, bolstering platform transaction fee returns.`,

            'lead-magnet': `🏦 LEAD MAGNET AUTOMATION PACK: GOVERNMENT GRANT GUIDE
--------------------------------------------------
Automatic Dispatch queue for newly registered compliant CIPC traders.

📁 PACK FILE: township_grant_compliance_checklist.pdf
📦 INCLUDED DIRECTIVES:
   1. SEFA cooperative funding layout guidelines (R10k - R50k micro-allocations)
   2. SARS Tax Clearance certification templates
   3. Certified South African Identity document upload guidelines
   4. Proof of Township Business container lease contract draft

📲 OUTREACH DISPATCH LOGS:
   PDF download route successfully texted and dispatched to 5 active spaza registrants in Soweto with an auto-verification link.`
          };
          generatedContent = defaultsRegistry[scenario];
        }
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'success',
          scenario: scenario || 'unknown',
          timestamp: new Date().toISOString(),
          message: responseMessage,
          generatedContent: generatedContent || `Default preset content generated for ${scenario || 'the scenario'} under active SMME411 parameters.`
        }));
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Failed to process Make webhook', details: e.message }));
      }
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/api/chat') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
    });

    req.on('end', async () => {
      try {
        const payload = JSON.parse(body);
        const { message, score, name, isIdeaValidation, ideaDetails } = payload;

        if (!geminiApiKey) {
          // Fallback response if no Gemini API Key is configured
          res.writeHead(200, { 'Content-Type': 'application/json' });
          if (isIdeaValidation && ideaDetails) {
            res.end(JSON.stringify({ 
              reply: `Hello! I am your AI Coach Thokozani. I have evaluated your proposal for "${ideaDetails.name}". Under current Cape Town/Western Cape micro-scale economic parameters, your concept shows high feasibility. Focus on building shared buying chains and registering your CIPC profile immediately to proceed safely.` 
            }));
          } else {
            res.end(JSON.stringify({ 
              reply: `Hello! I am your AI Coach Thokozani. Your current Trust Score is ${score || 0}/${TRUST_SCORE_MAX}. Let's focus on logging daily sales, validating CIPC registered accounts, and setting up bulletproof wholesale supplier networks inside the applet!` 
            }));
          }
          return;
        }

        // Standard Gemini text prompt formation
        let systemPrompt = '';
        let queryMessage = message;

        if (isIdeaValidation && ideaDetails) {
          systemPrompt = `You are a Senior Township Economic Advisor and Lead Venture Architect for SMME411 and Township Connected OS.
Analyze the proposed business idea:
- Name: "${ideaDetails.name}"
- Sector: "${ideaDetails.sector}"
- Description: "${ideaDetails.desc}"
- Target Customers: "${ideaDetails.targetMarket}"
- Capital Available: "${ideaDetails.capitalAvailable}"
- Competitor Density: "${ideaDetails.competitorDensity}"
- Local neighborhood interest signal support: ${ideaDetails.communityInterest || 0} residents.

Provide an expert, professional analysis structured with these exact sections (and beautiful, clear Markdown headings):
1. **Viability Prognosis**: Give an expert, direct appraisal of success prospects in scannable bullet points suited for township retailers.
2. **Advantages & Local Risks (SWOT)**: Outline two key strengths and two critical township blindspots (e.g. security, spatial bylaws, cash flows).
3. **Launch Blueprint**: Specify 4 detailed, immediate launch phases to bring this idea to life leveraging bookkeeping, municipal permit shortcuts, and wholesale ordering cooperatives.`;
          queryMessage = `Formulate my township launch playbook and success prospects for my company: ${ideaDetails.name}`;
        } else {
          systemPrompt = `You are Coach Thokozani, a friendly, extremely knowledgeable, and practical township retail and growth advisor for Township Trader OS.
The user's registered business is named "${name || 'Gugulethu Spaza Traders'}". Their Trust Score is currently at ${score || 'unknown'}/${TRUST_SCORE_MAX}.
Always offer extremely actionable, practical, and highly empathetic cash flow, inventory management, registration, B-BBEE level compliance, and local micro-loan tips in short, scannable bullet points suited for township retailers. Let's keep answers brief (under 120 words).`;
        }

        const requestBody = {
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\nClient query: "${queryMessage}"` }]
            }
          ]
        };

        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`;
        const response = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody)
        });

        if (response.ok) {
          const result = await response.json();
          const reply = result.candidates?.[0]?.content?.parts?.[0]?.text || 'I am ready to help you grow your trading enterprise!';
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ reply }));
        } else {
          const errText = await response.text();
          console.error('Gemini API call failed status:', response.status, errText);
          throw new Error('Gemini API call returned non-200 status');
        }
      } catch (err) {
        console.error('API Chat processing error:', err.message);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Failed to query AI Coach server side agent.' }));
      }
    });
    return;
  }

  // GET /api/investor/cohorts -> Get mock cohort metrics
  if (req.method === 'GET' && req.url === '/api/investor/cohorts') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify([
      { cohort: 'Q1 Cohort', size: 240, retention: { month1: 98, month3: 92, month6: 86, month12: 81 }, scoreImprovement: 34 },
      { cohort: 'Q2 Cohort', size: 310, retention: { month1: 99, month3: 94, month6: 88, month12: 83 }, scoreImprovement: 38 },
      { cohort: 'Q3 Cohort', size: 420, retention: { month1: 99, month3: 95, month6: 91, month12: 85 }, scoreImprovement: 42 },
      { cohort: 'Q4 Cohort', size: 550, retention: { month1: 100, month3: 97, month6: 93, month12: 89 }, scoreImprovement: 46 }
    ]));
    return;
  }

  // GET /api/merchants -> Get current merchant status info
  if (req.method === 'GET' && req.url === '/api/merchants') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    if (!global.waStore) {
      global.waStore = {
        salesTotal: 4200,
        salesCount: 16,
        trustScore: TRUST_SCORE_BASELINE,
        tickets: [],
        businessName: 'Gugulethu Spaza Traders'
      };
    }
    res.end(JSON.stringify({
      id: "m1-uuid-sandbox",
      business_name: global.waStore.businessName || 'Gugulethu Spaza Traders',
      business_type: "spaza",
      trust_score: global.waStore.trustScore,
      is_registered_cipc: true,
      permit_status: "approved",
      bank_account_opened: true,
      tier: `${trustTierName(global.waStore.trustScore)} Tier`
    }));
    return;
  }

  // POST /api/sales -> Register a business sale
  if (req.method === 'POST' && req.url === '/api/sales') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        if (!global.waStore) {
          global.waStore = { salesTotal: 4200, salesCount: 16, trustScore: TRUST_SCORE_BASELINE, tickets: [], businessName: 'Gugulethu Spaza Traders' };
        }
        const amt = parseFloat(payload.amount);
        if (!isNaN(amt)) {
          global.waStore.salesTotal += amt;
          global.waStore.salesCount += 1;
          global.waStore.trustScore = clampTrustScore(global.waStore.trustScore + 20);
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'success',
          revenueTotal: global.waStore.salesTotal,
          salesLogged: global.waStore.salesCount,
          trustScore: global.waStore.trustScore
        }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid payload' }));
      }
    });
    return;
  }

  // GET /api/pools -> Get bulk co-op buying pool parameters
  if (req.method === 'GET' && req.url === '/api/pools') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify([
      { id: "p1", product_name: 'Selati White Sugar (5kg Bulk)', normal_unit_price: 95.00, discounted_price: 78.00, total_slots: 15, slots_taken: 6, status: 'open' },
      { id: "p2", product_name: 'Sunfoil Cooking Oil (2L Bulk)', normal_unit_price: 48.00, discounted_price: 42.00, total_slots: 20, slots_taken: 11, status: 'open' },
      { id: "p3", product_name: 'Super White Maize Meal (10kg Bulk)', normal_unit_price: 120.00, discounted_price: 98.00, total_slots: 15, slots_taken: 4, status: 'open' }
    ]));
    return;
  }

  // --- MOBILE APP API ENDPOINTS ---
  
  // POST /api/auth/login
  if (req.method === 'POST' && pathname === '/api/auth/login') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'success',
          token: "mob_token_" + Math.random().toString(36).substr(2, 9),
          user: {
            id: "u-user-mob",
            name: "Thokozani Nkwanyana",
            phone: payload.phone || "+27618883020",
            role: "business_owner",
            tenant_id: "default-tenant-uuid"
          }
        }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid payload' }));
      }
    });
    return;
  }

  // GET /api/business/profile
  if (req.method === 'GET' && pathname === '/api/business/profile') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: "success",
      business: {
        id: "b-gugulethu-trader",
        name: global.waStore ? (global.waStore.businessName || "Gugulethu Spaza Traders") : "Gugulethu Spaza Traders",
        owner: "Thokozani Nkwanyana",
        location: "Gugulethu, Cape Town, ZA",
        trustScore: global.waStore ? global.waStore.trustScore : TRUST_SCORE_BASELINE,
        monthlyRevenue: global.waStore ? global.waStore.salesTotal : 4200,
        tenant_id: "default-tenant-uuid"
      }
    }));
    return;
  }

  // POST /api/sales/record
  if (req.method === 'POST' && pathname === '/api/sales/record') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        if (!global.waStore) {
          global.waStore = { salesTotal: 4200, salesCount: 16, trustScore: TRUST_SCORE_BASELINE, tickets: [], businessName: 'Gugulethu Spaza Traders' };
        }
        const amt = parseFloat(payload.amount);
        if (!isNaN(amt)) {
          global.waStore.salesTotal += amt;
          global.waStore.salesCount += 1;
          global.waStore.trustScore = clampTrustScore(global.waStore.trustScore + 20);
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'success',
          revenueTotal: global.waStore.salesTotal,
          salesLogged: global.waStore.salesCount,
          trustScore: global.waStore.trustScore
        }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid payload' }));
      }
    });
    return;
  }

  // GET /api/banking/accounts
  if (req.method === 'GET' && pathname === '/api/banking/accounts') {
    const bizId = urlObj.searchParams.get('businessId') || 'b-gugulethu-trader';
    if (!global.bankAccounts) {
      global.bankAccounts = {};
    }
    const list = global.bankAccounts[bizId] || [];
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(list));
    return;
  }

  // POST /api/banking/verify
  if (req.method === 'POST' && pathname === '/api/banking/verify') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const bizId = payload.businessId || 'b-gugulethu-trader';
        
        const amount1 = Math.floor(Math.random() * 90 + 10) / 100;
        const amount2 = Math.floor(Math.random() * 90 + 10) / 100;
        
        if (!global.bankAccounts) {
          global.bankAccounts = {};
        }
        if (!global.bankAccounts[bizId]) {
          global.bankAccounts[bizId] = [];
        }
        
        const accountId = `acc-${Date.now()}`;
        const newAccount = {
          id: accountId,
          businessId: bizId,
          accountHolderName: payload.accountHolderName,
          bankName: payload.bankName,
          accountNumber: payload.accountNumber,
          branchCode: payload.branchCode || '',
          accountType: payload.accountType || 'business',
          verification_status: 'processing',
          micro_deposit_amounts: payload.mock_amounts || [amount1, amount2],
          verification_attempts: 0,
          created_at: new Date().toISOString()
        };
        
        global.bankAccounts[bizId].push(newAccount);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          accountId: accountId,
          message: 'Bank account submitted. Micro-deposits stimulated successfully.'
        }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: 'Invalid bank setup payload' }));
      }
    });
    return;
  }

  // POST /api/banking/verify-amounts
  if (req.method === 'POST' && pathname === '/api/banking/verify-amounts') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const bizId = payload.businessId || 'b-gugulethu-trader';
        const accountId = payload.accountId;
        
        if (!global.bankAccounts || !global.bankAccounts[bizId]) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, message: 'Account context not found' }));
          return;
        }
        
        const account = global.bankAccounts[bizId].find(a => a.id === accountId);
        if (!account) {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, message: 'Bank account not found' }));
          return;
        }
        
        const expected = account.micro_deposit_amounts || [0.15, 0.32];
        const a1 = parseFloat(payload.amount1);
        const a2 = parseFloat(payload.amount2);
        
        const match = Math.abs(a1 - expected[0]) < 0.01 && Math.abs(a2 - expected[1]) < 0.01;
        if (match) {
          account.verification_status = 'verified';
          account.micro_deposit_verified = true;
          account.verified_at = new Date().toISOString();
          
          if (global.waStore) {
            global.waStore.trustScore = clampTrustScore(global.waStore.trustScore + 150);
          }
          
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: true,
            message: 'Bank account verified successfully! +150 Trust Score points.'
          }));
        } else {
          account.verification_attempts = (account.verification_attempts || 0) + 1;
          if (account.verification_attempts >= 3) {
            account.verification_status = 'failed';
          }
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            message: `Incorrect deposit amounts entered. Attempt ${account.verification_attempts}/3.`
          }));
        }
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: 'Invalid verification body' }));
      }
    });
    return;
  }

  // GET /api/score
  if (req.method === 'GET' && pathname === '/api/score') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: "success",
      businessId: "b-gugulethu-trader",
      trustScore: global.waStore ? global.waStore.trustScore : TRUST_SCORE_BASELINE,
      ratingGrade: (global.waStore && global.waStore.trustScore >= 850) ? "AAA+" : ((global.waStore && global.waStore.trustScore >= FUNDING_READY_SCORE) ? "AA" : "BB")
    }));
    return;
  }

  // POST /api/funding/apply
  if (req.method === 'POST' && pathname === '/api/funding/apply') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        if (!global.fundingApps) {
          global.fundingApps = [];
        }
        const app = {
          id: "fnd_app_" + Math.floor(100000 + Math.random() * 900000),
          amount: parseFloat(payload.amount) || 12000,
          purpose: payload.purpose || "Inventory Restock",
          tenure: payload.tenure || "3 months",
          status: "pending_funder_review",
          timestamp: new Date().toISOString()
        };
        global.fundingApps.push(app);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'success',
          applicationId: app.id,
          application: app,
          preApprovedLimit: (global.waStore && global.waStore.trustScore >= 850) ? 150000 : 25000
        }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid payload' }));
      }
    });
    return;
  }

  // --- FUNDER PORTAL API ENDPOINTS ---

  // POST /api/funder/webhook
  if (req.method === 'POST' && pathname === '/api/funder/webhook') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: "success", received: true, timestamp: new Date().toISOString() }));
    });
    return;
  }

  // GET /api/funder/pipeline
  if (req.method === 'GET' && pathname === '/api/funder/pipeline') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: "success",
      pipeline: [
        { 
          id: "b-gugulethu-trader", 
          name: global.waStore ? (global.waStore.businessName || "Gugulethu Spaza Traders") : "Gugulethu Spaza Traders", 
          trustScore: global.waStore ? global.waStore.trustScore : TRUST_SCORE_BASELINE, 
          verificationStatus: "verified",
          fundingAmountRequested: 15000,
          applications: global.fundingApps || []
        }
      ]
    }));
    return;
  }

  // GET /api/funder (Institutional Modular API Endpoint)
  if (req.method === 'GET' && pathname === '/api/funder') {
    const endpoint = urlObj.searchParams.get('endpoint');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    
    if (endpoint === 'pipeline') {
      res.end(JSON.stringify({
        status: "success",
        totalPrequalified: 1247,
        avgScore: 645,
        totalDemand: 47200000,
        pipeline: [
          { id: "b-gugulethu-trader", name: global.waStore ? (global.waStore.businessName || "Gugulethu Spaza Traders") : "Gugulethu Spaza Traders", trustScore: global.waStore ? global.waStore.trustScore : TRUST_SCORE_BASELINE, fundingAmountRequested: 25000, verificationStatus: "verified" },
          { id: "b-soweto-shop", name: "Soweto Retail Hub", trustScore: 710, fundingAmountRequested: 150000, verificationStatus: "verified" },
          { id: "b-khayelitsha-spaza", name: "Khayelitsha General Spaza", trustScore: 590, fundingAmountRequested: 35000, verificationStatus: "verified" }
        ]
      }));
    } else if (endpoint === 'risk-segmentation') {
      res.end(JSON.stringify({
        status: "success",
        lowRisk: 248,
        mediumRisk: 999,
        highRisk: 0,
        distribution: [
          { scoreRange: "700+", segment: "Gold/Platinum", count: 248, recommendation: "De-risked Auto-Disburse" },
          { scoreRange: "500-699", segment: "Bronze/Silver", count: 999, recommendation: "Verify with Zone Captain Ledger" },
          { scoreRange: "<500", segment: "Sub-Standard", count: 0, recommendation: "Redirect to Academy" }
        ]
      }));
    } else if (endpoint === 'heatmap') {
      res.end(JSON.stringify({
        status: "success",
        heatmap: [
          { location: "Soweto", demandSecured: 12400000, listingsCount: 512 },
          { location: "Tembisa", demandSecured: 8200000, listingsCount: 340 },
          { location: "Khayelitsha", demandSecured: 7800000, listingsCount: 310 },
          { location: "Gugulethu", demandSecured: 4200000, listingsCount: 185 }
        ]
      }));
    } else if (endpoint === 'repayment-indicators') {
      res.end(JSON.stringify({
        status: "success",
        onTimeRepaymentRate: 94,
        delinquency30Day: 3.2,
        default90Day: 1.1,
        industryAverage: 2.5
      }));
    } else if (endpoint === 'export') {
      res.end(JSON.stringify({
        status: "success",
        downloadUrl: "/api/export/institutional-pipeline-v1.csv",
        format: "CSV",
        fields: ["id", "name", "trustScore", "location", "monthlySales", "loanLimit"]
      }));
    } else {
      res.end(JSON.stringify({ status: "error", message: "Unknown funder endpoint" }));
    }
    return;
  }

  // POST /api/funder/decision
  if (req.method === 'POST' && pathname === '/api/funder/decision') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const { applicationId, decision, comments } = payload;
        if (global.fundingApps) {
          const app = global.fundingApps.find(a => a.id === applicationId);
          if (app) {
            app.status = decision === 'approved' ? 'approved' : 'rejected';
            app.comments = comments || "";
          }
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'success',
          applicationId,
          decision: decision || "approved",
          comments: comments || "Approved by institutional credit committee."
        }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid payload' }));
      }
    });
    return;
  }

  // --- PARTNERS SHARING API ENDPOINTS ---

  // POST /api/partner/referral
  if (req.method === 'POST' && pathname === '/api/partner/referral') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'success',
          businessId: "b-ref_" + Math.floor(1000 + Math.random() * 9000),
          commissionAllocated: 350,
          partnerId: payload.partnerId || "partner-sefa",
          timestamp: new Date().toISOString()
        }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid payload' }));
      }
    });
    return;
  }

  // GET /api/partner/commission
  if (req.method === 'GET' && pathname === '/api/partner/commission') {
    const partnerId = urlObj.searchParams.get('partnerId') || "partner-sefa";
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: "success",
      partnerId,
      completedReferrals: 3,
      accruedCommission: 1350,
      referralsList: [
        { name: "Khayelitsha General Spaza", date: "2026-05-10", payout: 450, status: "paid" },
        { name: "Langa Co-op Traders", date: "2026-05-20", payout: 450, status: "paid" },
        { name: "Soweto Retail Hub", date: "2026-06-02", payout: 450, status: "pending" }
      ]
    }));
    return;
  }

  // --- TRANSACTIONS WEBHOOK PAYMENTS ---

  // POST /api/webhooks/payment
  if (req.method === 'POST' && pathname === '/api/webhooks/payment') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const amt = parseFloat(payload.amount) || 500;
        if (!global.waStore) {
          global.waStore = { salesTotal: 4200, salesCount: 16, trustScore: TRUST_SCORE_BASELINE, tickets: [], businessName: 'Gugulethu Spaza Traders' };
        }
        global.waStore.salesTotal += amt;
        global.waStore.salesCount += 1;
        global.waStore.trustScore = clampTrustScore(global.waStore.trustScore + 30);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'success',
          reconciled: true,
          amountReconciled: amt,
          newTrustScore: global.waStore.trustScore,
          timestamp: new Date().toISOString()
        }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid payload' }));
      }
    });
    return;
  }

  // --- EMAIL API ENDPOINTS IN MULTI-TENANT ARCHITECTURE ---
  
  // POST /api/email/log-simulate
  if (req.method === 'POST' && pathname === '/api/email/log-simulate') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        if (!global.emailLogs) {
          global.emailLogs = [
            { id: '1', recipient: 'ceo@smme411.biz', sender: 'welcome@smme411.biz', subject: 'Core Executive Auth Token Received', status: 'opened', sentAt: new Date(Date.now() - 5 * 60000).toISOString(), templateId: 'welcome' },
            { id: '2', recipient: 'gugulethu-spaza@gmail.com', sender: 'welcome@smme411.biz', subject: 'Welcome to SMME411, Gugulethu Spaza Traders!', status: 'delivered', sentAt: new Date(Date.now() - 40 * 60000).toISOString(), templateId: 'welcome' },
            { id: '3', recipient: 'soweto-groceries@outlook.com', sender: 'notifications@smme411.biz', subject: 'Congratulations! You qualify for funding', status: 'clicked', sentAt: new Date(Date.now() - 3 * 3600000).toISOString(), templateId: 'fundingEligible' },
            { id: '4', recipient: 'lenders@smme411.biz', sender: 'lending-api@smme411.biz', subject: 'API Match Hook: New Registered Spaza Pipeline Live', status: 'sent', sentAt: new Date(Date.now() - 12 * 3600000).toISOString(), templateId: 'lending-api' },
            { id: '5', recipient: 'compliance-audit@cipc.co.za', sender: 'alerts@smme411.biz', subject: '⚠️ Compliance Action Required', status: 'bounced', sentAt: new Date(Date.now() - 24 * 3600000).toISOString(), templateId: 'complianceAlert' }
          ];
        }
        
        const newLog = {
          id: payload.id || 'sg-mock-' + Date.now(),
          recipient: payload.recipient || 'ceo@smme411.biz',
          sender: payload.sender || 'notifications@smme411.biz',
          subject: payload.subject || `Notification Status Update: ${payload.templateId}`,
          status: payload.status || 'sent',
          sentAt: payload.sentAt || new Date().toISOString(),
          templateId: payload.templateId || 'welcome'
        };
        
        global.emailLogs.unshift(newLog);
        
        if (global.emailLogs.length > 50) {
          global.emailLogs = global.emailLogs.slice(0, 50);
        }
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'success', log: newLog }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid payload' }));
      }
    });
    return;
  }

  // GET /api/email/stats
  if (req.method === 'GET' && pathname === '/api/email/stats') {
    const totalSent = global.emailLogs ? 24780 + global.emailLogs.length - 5 : 24780;
    const currentVolume = global.emailLogs ? 1350 + global.emailLogs.length - 5 : 1350;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'success',
      stats: {
        dailyVolume: Math.min(5000, currentVolume),
        dailyLimit: 5000,
        sent: totalSent,
        subscribers: 2890,
        openRate: 47.2,
        clickRate: 12.5,
        bounceRate: 0.6
      }
    }));
    return;
  }

  // GET /api/email/recent
  if (req.method === 'GET' && pathname === '/api/email/recent') {
    if (!global.emailLogs) {
      global.emailLogs = [
        { id: '1', recipient: 'ceo@smme411.biz', sender: 'welcome@smme411.biz', subject: 'Core Executive Auth Token Received', status: 'opened', sentAt: new Date(Date.now() - 5 * 60000).toISOString(), templateId: 'welcome' },
        { id: '2', recipient: 'gugulethu-spaza@gmail.com', sender: 'welcome@smme411.biz', subject: 'Welcome to SMME411, Gugulethu Spaza Traders!', status: 'delivered', sentAt: new Date(Date.now() - 40 * 60000).toISOString(), templateId: 'welcome' },
        { id: '3', recipient: 'soweto-groceries@outlook.com', sender: 'notifications@smme411.biz', subject: 'Congratulations! You qualify for funding', status: 'clicked', sentAt: new Date(Date.now() - 3 * 3600000).toISOString(), templateId: 'fundingEligible' },
        { id: '4', recipient: 'lenders@smme411.biz', sender: 'lending-api@smme411.biz', subject: 'API Match Hook: New Registered Spaza Pipeline Live', status: 'sent', sentAt: new Date(Date.now() - 12 * 3600000).toISOString(), templateId: 'lending-api' },
        { id: '5', recipient: 'compliance-audit@cipc.co.za', sender: 'alerts@smme411.biz', subject: '⚠️ Compliance Action Required', status: 'bounced', sentAt: new Date(Date.now() - 24 * 3600000).toISOString(), templateId: 'complianceAlert' }
      ];
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'success',
      recent: global.emailLogs
    }));
    return;
  }

  // GET /api/certificates/:id and GET /api/certificates/:id/pdf
  if (req.method === 'GET' && pathname.startsWith('/api/certificates/')) {
    const parts = pathname.split('/');
    const isPdf = parts[parts.length - 1] === 'pdf';
    const certificateId = isPdf ? parts[parts.length - 2] : parts[parts.length - 1];
    
    const isGugulethu = certificateId.includes('gugulethu') || certificateId === 'b-gugulethu-trader' || certificateId === 'SMME-VER-2026-001';
    const bizName = isGugulethu ? "Gugulethu Spaza Traders" : "Dube Grocery Mart";
    const level = isGugulethu ? "SILVER" : "GOLD";
    const score = isGugulethu ? 785 : 840;
    const location = isGugulethu ? "Gugulethu, Cape Town, ZA" : "Zone 4, Soweto, Johannesburg, ZA";
    const hash = crypto.createHash('sha256').update(certificateId).digest('hex');

    const certData = {
      id: certificateId,
      businessName: bizName,
      level: level,
      issueDate: "2026-01-10T12:00:00Z",
      expiryDate: "2027-01-10T12:00:00Z",
      verificationId: certificateId,
      trustScore: score,
      verificationHash: hash,
      location: location
    };

    if (isPdf) {
      try {
        const { jsPDF } = await import('jspdf');
        const qrcode = (await import('qrcode')).default;
        
        const doc = new jsPDF({
          orientation: 'landscape',
          unit: 'mm',
          format: 'a4'
        });
        
        // Add border
        doc.setDrawColor(200, 200, 200);
        doc.rect(10, 10, 277, 190);
        
        // Add inner border
        doc.setDrawColor(100, 100, 100);
        doc.rect(14, 14, 269, 182);
        
        // Add seal/stamp
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text('SMME411', 20, 25);
        
        // Title
        doc.setFontSize(28);
        doc.setTextColor(5, 150, 105);
        doc.setFont('helvetica', 'bold');
        doc.text(`${certData.level} BUSINESS CERTIFICATE`, 148, 50, { align: 'center' });
        
        // Presented to
        doc.setFontSize(14);
        doc.setTextColor(100, 100, 100);
        doc.setFont('helvetica', 'normal');
        doc.text('This certificate is presented to', 148, 75, { align: 'center' });
        
        // Business name
        doc.setFontSize(24);
        doc.setTextColor(0, 0, 0);
        doc.setFont('helvetica', 'bold');
        doc.text(certData.businessName, 148, 95, { align: 'center' });
        
        // Recognition text
        doc.setFontSize(11);
        doc.setTextColor(80, 80, 80);
        doc.setFont('helvetica', 'normal');
        doc.text(
          `In recognition of achieving ${certData.level} status on the SMME411 platform,`,
          148, 115,
          { align: 'center' }
        );
        doc.text(
          `demonstrating commitment to business formalization, compliance, and growth.`,
          148, 125,
          { align: 'center' }
        );
        
        // Trust Score
        doc.setFontSize(11);
        doc.setTextColor(5, 150, 105);
        doc.setFont('helvetica', 'bold');
        doc.text(`Trust Score: ${certData.trustScore}`, 148, 145, { align: 'center' });
        
        // Details grid
        doc.setFontSize(10);
        doc.setTextColor(80, 80, 80);
        doc.setFont('helvetica', 'normal');
        
        const leftX = 50;
        const rightX = 200;
        let y = 160;
        
        doc.text(`Issue Date: ${new Date(certData.issueDate).toLocaleDateString()}`, leftX, y);
        doc.text(`Verification ID: ${certData.verificationId}`, rightX, y);
        y += 10;
        doc.text(`Expiry Date: ${new Date(certData.expiryDate).toLocaleDateString()}`, leftX, y);
        doc.text(`Location: ${certData.location}`, rightX, y);
        
        // Generate QR code
        const qrCodeDataURL = await qrcode.toDataURL(certData.verificationHash, {
          width: 80,
          margin: 1,
          color: {
            dark: '#059669',
            light: '#FFFFFF'
          }
        });
        
        // Add QR code
        doc.addImage(qrCodeDataURL, 'PNG', 190, 155, 35, 35);
        
        // Signature line
        doc.setDrawColor(100, 100, 100);
        doc.line(50, 195, 100, 195);
        doc.setFontSize(9);
        doc.text('Thokozani Nkwanyana', 50, 200);
        doc.text('Founder, SMME411', 50, 204);
        
        // Footer
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text('Verify this certificate at: https://smme411.biz/verify', 148, 195, { align: 'center' });
        doc.text(`Verification hash: ${certData.verificationHash}`, 148, 200, { align: 'center' });
        
        const pdfBytes = new Uint8Array(doc.output('arraybuffer'));
        res.writeHead(200, {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename=certificate-${certificateId}.pdf`
        });
        res.end(Buffer.from(pdfBytes));
      } catch (err) {
        console.error('Error generating PDF inside server.js:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: true, message: 'PDF generation failed' }));
      }
    } else {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(certData));
    }
    return;
  }

  // POST /api/directory/search
  if (req.method === 'POST' && pathname === '/api/directory/search') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const filters = JSON.parse(body || '{}');
        const SAMPLE_BUSINESSES = [
          {
            id: 'b-gugulethu-trader',
            businessName: "Gugulethu Spaza Traders",
            location: "Gugulethu, Cape Town, ZA",
            industry: "Retail",
            trustScore: 785,
            verificationLevel: "fully_verified",
            fundingReady: true,
            products: ["Groceries", "Fresh Produce"]
          },
          {
            id: 'b-soweto-mart',
            businessName: "Dube Grocery Mart",
            location: "Zone 4, Soweto, Johannesburg, ZA",
            industry: "Retail",
            trustScore: 840,
            verificationLevel: "fully_verified",
            fundingReady: true,
            products: ["Bulk Flour", "Coke Packs"]
          },
          {
            id: 'b-khayelitsha-fruit',
            businessName: "Sive's Organic Fruit Stall",
            location: "Site C, Khayelitsha, Cape Town, ZA",
            industry: "Agriculture",
            trustScore: 610,
            verificationLevel: "fully_verified",
            fundingReady: true,
            products: ["Bananas", "Apples"]
          },
          {
            id: 'b-alex-mechanic',
            businessName: "Alex Auto-Grid Specialists",
            location: "Alexandra, Johannesburg, ZA",
            industry: "Services",
            trustScore: 490,
            verificationLevel: "informal",
            fundingReady: false,
            products: ["Brake Overhauls"]
          }
        ];

        let results = SAMPLE_BUSINESSES;

        if (filters.query) {
          const q = filters.query.toLowerCase();
          results = results.filter(b => b.businessName.toLowerCase().includes(q));
        }
        if (filters.location) {
          const l = filters.location.toLowerCase();
          results = results.filter(b => b.location.toLowerCase().includes(l));
        }
        if (filters.industry) {
          const i = filters.industry.toLowerCase();
          results = results.filter(b => b.industry.toLowerCase() === i);
        }
        if (filters.minTrustScore) {
          results = results.filter(b => b.trustScore >= Number(filters.minTrustScore));
        }
        if (filters.verificationLevel) {
          results = results.filter(b => b.verificationLevel === filters.verificationLevel);
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ results }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: true, message: 'Invalid payload' }));
      }
    });
    return;
  }

  // POST /api/verify
  if (req.method === 'POST' && pathname === '/api/verify') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const value = (payload.value || '').trim();

        const isGugulethu = value.toLowerCase().includes('gugulethu') || value.toLowerCase().includes('smme-ver-2026-001') || value.toLowerCase().includes('thokozani');
        const isSoweto = value.toLowerCase().includes('soweto') || value.toLowerCase().includes('dube') || value.toLowerCase().includes('lindiwe') || value.toLowerCase().includes('smme-ver-2026-002');
        
        if (isGugulethu || isSoweto) {
          const bizName = isGugulethu ? "Gugulethu Spaza Traders" : "Dube Grocery Mart";
          const level = isGugulethu ? "SILVER" : "GOLD";
          const score = isGugulethu ? 785 : 840;
          const loc = isGugulethu ? "Gugulethu, Cape Town, ZA" : "Zone 4, Soweto, Johannesburg, ZA";
          const verId = isGugulethu ? "SMME-VER-2026-001" : "SMME-VER-2026-002";

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            valid: true,
            businessName: bizName,
            level: level,
            trustScore: score,
            issueDate: "2026-01-10T12:00:00Z",
            expiryDate: "2027-01-10T12:00:00Z",
            verificationId: verId,
            location: loc
          }));
        } else {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            valid: false,
            message: 'No certificate matching that identifier or business name was found.'
          }));
        }
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: true, message: 'Invalid payload' }));
      }
    });
    return;
  }

  // --- STATIC FILES ROUTING ---
  let filePath = path.join(__dirname, 'dist', pathname === '/' ? 'index.html' : pathname);
  
  // Guard against path traversal matching parent directory tricks
  const relative = path.relative(path.join(__dirname, 'dist'), filePath);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    res.writeHead(403);
    res.end('Access Denied');
    return;
  }

  const ext = path.extname(filePath);
  let contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Fallback to index.html for SPA router
      filePath = path.join(__dirname, 'dist', 'index.html');
      contentType = 'text/html';
    }

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        res.writeHead(500);
        res.end('Server Error');
      } else {
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content, 'utf-8');
      }
    });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Township Trader OS running on port ${PORT}`);
});
