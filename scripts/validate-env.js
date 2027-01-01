// scripts/validate-env.js
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
const envPath = resolve(process.cwd(), '.env.local');
const envExamplePath = resolve(process.cwd(), '.env.example');

// Colors for terminal output
const colors = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    white: '\x1b[37m',
    bold: '\x1b[1m'
};

// Configuration schema
const ENV_SCHEMA = {
    // Database & Auth
    SUPABASE_URL: {
        required: true,
        type: 'url',
        description: 'Supabase project URL',
        example: 'https://your-project-id.supabase.co',
        validate: (value) => /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(value)
    },
    SUPABASE_ANON_KEY: {
        required: true,
        type: 'jwt',
        description: 'Supabase public anon key',
        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        validate: (value) => value.startsWith('eyJ') && value.length > 50
    },
    SUPABASE_SERVICE_ROLE_KEY: {
        required: true,
        type: 'jwt',
        description: 'Supabase service role key (keep secret!)',
        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        validate: (value) => value.startsWith('eyJ') && value.length > 50
    },

    // WhatsApp Business API
    WHATSAPP_TOKEN: {
        required: true,
        type: 'string',
        description: 'WhatsApp Business API access token',
        example: 'EAA...',
        validate: (value) => value.startsWith('EAA') || value.startsWith('EAAG')
    },
    WHATSAPP_PHONE_ID: {
        required: true,
        type: 'string',
        description: 'WhatsApp Business phone number ID',
        example: '123456789012345',
        validate: (value) => /^\d{15,16}$/.test(value)
    },

    // AI Services
    GEMINI_API_KEY: {
        required: true,
        type: 'string',
        description: 'Google Gemini API key',
        // Google AI Studio switched to issuing "auth keys" (AQ. prefix) by
        // default as of a 2026 policy change -- unrestricted legacy
        // "standard keys" (AIza prefix) are being phased out, though
        // restricted ones still work. Accept both.
        example: 'AQ... (or legacy AIzaSy...)',
        validate: (value) => value.startsWith('AQ.') || value.startsWith('AIza')
    },

    // Payments
    PAYFAST_MERCHANT_ID: {
        required: true,
        type: 'string',
        description: 'PayFast Merchant ID (use 10000100 for sandbox)',
        example: '10000100',
        validate: (value) => /^\d{7,10}$/.test(value)
    },
    PAYFAST_MERCHANT_KEY: {
        required: true,
        type: 'string',
        description: 'PayFast Merchant Key',
        example: '46f0ee2a074f0',
        validate: (value) => /^[a-zA-Z0-9]{13}$/.test(value)
    },
    PAYFAST_PASSPHRASE: {
        required: false,
        type: 'string',
        description: 'PayFast secure passphrase if configured',
        example: 'your_payfast_passphrase',
        validate: (value) => value.length >= 0
    },
    PAYFAST_SANDBOX: {
        required: false,
        type: 'string',
        description: 'Enable PayFast Sandbox environment',
        example: 'true',
        validate: (value) => ['true', 'false'].includes(value),
        default: 'true'
    },

    // OZOW_API_KEY/OZOW_SECRET/OZOW_SITE_CODE only gate the sandbox/demo
    // "Simulate Callback" Ozow branch in src/lib/revenue/PaymentGateways.ts
    // -- no real production payment flow uses it (both real callers,
    // certificates.js and pos-gateway.js, always pass paymentMethod:
    // 'payfast'). OZOW_PRIVATE_KEY below is the separate, real one: it
    // verifies real inbound Ozow webhook signatures.
    OZOW_API_KEY: {
        required: false,
        type: 'string',
        description: 'Ozow merchant API key (sandbox/demo payment-initiation branch only)',
        example: 'ozow_live_...',
        validate: (value) => value.startsWith('ozow_')
    },
    OZOW_SECRET: {
        required: false,
        type: 'string',
        description: 'Ozow merchant secret key (sandbox/demo payment-initiation branch only)',
        example: 'ozow_sec_...',
        validate: (value) => value.startsWith('ozow_')
    },
    OZOW_SITE_CODE: {
        required: false,
        type: 'string',
        description: 'Ozow site code (sandbox/demo payment-initiation branch only)',
        example: 'SMM-411-EFT',
        validate: (value) => value.length > 0
    },
    OZOW_PRIVATE_KEY: {
        required: false,
        type: 'string',
        description: 'Real Ozow webhook signature-verification key (backend/routes/trust/payments.js) -- without it, real Ozow webhooks are rejected',
        example: 'your_ozow_webhook_private_key',
        validate: (value) => value.length > 0
    },

    // Identity verification providers (backend/routes/trust/verification.js).
    // In production, missing both keys fails the request closed (503); in
    // dev it falls back to an honestly labeled simulation.
    SMILE_ID_API_KEY: {
        required: false,
        type: 'string',
        description: 'Smile Identity API key for real biometric/DHA ID verification',
        example: 'your_smile_id_api_key',
        validate: (value) => value.length > 0
    },
    SMILE_ID_PARTNER_ID: {
        required: false,
        type: 'string',
        description: 'Smile Identity partner ID',
        example: 'your_smile_id_partner_id',
        validate: (value) => value.length > 0
    },
    IIDENTIFII_API_KEY: {
        required: false,
        type: 'string',
        description: 'iiDENTIFii API key for real biometric/DHA ID verification',
        example: 'your_iidentifii_api_key',
        validate: (value) => value.length > 0
    },

    // Email
    // backend/config/email.js's sendEmail() routes every send (both
    // transactional and marketing/bulk) through whichever of these two
    // real providers ACTIVE_EMAIL_PROVIDER names -- Titan SMTP via
    // nodemailer, or SendGrid's real v3 Mail Send API. Without a matching
    // real credential for whichever provider is selected, sends are
    // honestly simulated rather than silently dropped or faked as sent.
    ACTIVE_EMAIL_PROVIDER: {
        required: false,
        type: 'string',
        description: "Which real email provider backend/config/email.js sends through: 'titan' (default) or 'sendgrid'",
        example: 'titan',
        validate: (value) => ['titan', 'sendgrid'].includes(value.toLowerCase())
    },
    SMTP_USERNAME: {
        required: false,
        type: 'string',
        description: 'Titan Mail username (e.g. admin@smme411.biz) -- required when ACTIVE_EMAIL_PROVIDER=titan, otherwise email runs in simulated mode',
        example: 'admin@smme411.biz',
        validate: (value) => value.includes('@')
    },
    SMTP_PASSWORD: {
        required: false,
        type: 'string',
        description: 'Titan Mail SMTP password',
        example: 'your-strong-password',
        validate: (value) => value.length > 0
    },
    SENDGRID_API_KEY: {
        required: false,
        type: 'string',
        description: 'SendGrid API key -- required when ACTIVE_EMAIL_PROVIDER=sendgrid, otherwise email runs in simulated mode',
        example: 'SG...',
        validate: (value) => value.startsWith('SG.')
    },

    // Critical-alert routing (src/lib/alerts.ts's AlertSystem.sendAlert).
    // None of these halt startup -- without them, a critical alert still
    // persists to system_alerts (467_system_alerts.sql, visible in
    // OpsConsole's System Alerts Feed), it just never reaches Slack/SMS/
    // email in real time. ALERT_ESCALATION_EMAIL is the one that matters
    // most if the others aren't set: without it, backend/lib/
    // alert-escalation.js's scheduled check has no real recipient and
    // skips honestly rather than emailing nobody.
    SLACK_WEBHOOK_URL: {
        required: false,
        type: 'string',
        description: 'Slack incoming webhook URL -- critical alerts post to this channel in real time',
        example: 'https://hooks.slack.com/services/...',
        validate: (value) => value.startsWith('https://hooks.slack.com/')
    },
    ON_CALL_PHONE: {
        required: false,
        type: 'string',
        description: 'On-call phone number (E.164) that receives SMS for critical/high alerts via Twilio',
        example: '+27821234567',
        validate: (value) => /^\+[1-9]\d{6,14}$/.test(value)
    },
    TWILIO_PHONE: {
        required: false,
        type: 'string',
        description: 'Twilio sending phone number (E.164) for on-call SMS alerts',
        example: '+15005550006',
        validate: (value) => /^\+[1-9]\d{6,14}$/.test(value)
    },
    TWILIO_ACCOUNT_SID: {
        required: false,
        type: 'string',
        description: 'Twilio Account SID -- needed alongside TWILIO_AUTH_TOKEN/TWILIO_PHONE/ON_CALL_PHONE for SMS alert dispatch',
        example: 'AC...',
        validate: (value) => value.startsWith('AC')
    },
    TWILIO_AUTH_TOKEN: {
        required: false,
        type: 'string',
        description: 'Twilio Auth Token -- needed alongside TWILIO_ACCOUNT_SID for SMS alert dispatch',
        example: 'your-twilio-auth-token',
        validate: (value) => value.length > 0
    },
    ALERT_ESCALATION_EMAIL: {
        required: false,
        type: 'string',
        description: 'Real recipient for backend/lib/alert-escalation.js\'s scheduled check -- emails this address when a critical alert has gone unacknowledged for 15+ minutes',
        example: 'ops@smme411.biz',
        validate: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    },

    // Document Signing -- real DocuSign JWT Grant integration
    // (backend/lib/docusign.js), used by the investor NDA gate. All four
    // are needed together; without them backend/routes/investors.js's
    // POST /nda honestly simulates outside production.
    DOCUSIGN_INTEGRATION_KEY: {
        required: false,
        type: 'string',
        description: 'DocuSign Integration Key (OAuth Client ID) from the DocuSign Admin console',
        example: 'your_docusign_integration_key',
        validate: (value) => value.length > 0
    },
    DOCUSIGN_USER_ID: {
        required: false,
        type: 'string',
        description: 'DocuSign API Username (GUID) of the account user being impersonated for JWT Grant',
        example: 'your_docusign_api_user_id',
        validate: (value) => value.length > 0
    },
    DOCUSIGN_ACCOUNT_ID: {
        required: false,
        type: 'string',
        description: 'DocuSign API Account ID (GUID)',
        example: 'your_docusign_api_account_id',
        validate: (value) => value.length > 0
    },
    DOCUSIGN_PRIVATE_KEY: {
        required: false,
        type: 'string',
        description: 'Base64-encoded PEM RSA private key whose public half is uploaded to the DocuSign Integration Key',
        example: 'base64_encoded_pkcs1_or_pkcs8_pem_private_key',
        validate: (value) => value.length > 20
    },

    // Internal Security
    INTERNAL_SIGNING_KEY: {
        required: false,
        type: 'string',
        description: 'Internal CSRF double-submit-cookie signing secret (NOT the certificate signing key below)',
        example: 'your-secret-key-here',
        validate: (value) => value.length >= 32
    },

    // Certificate Signing
    // Without these, certificates are still issued but signed with an
    // ephemeral per-process key (CertificateEngine.ts) that doesn't survive
    // a restart -- backend/routes/certificates.js refuses to issue in
    // production without a real key, the same fail-closed pattern as
    // PAYFAST_PASSPHRASE above, so this stays optional here rather than
    // CI-gated.
    CERT_SIGNING_PRIVATE_KEY: {
        required: false,
        type: 'string',
        description: 'Base64-encoded PKCS8 PEM private key for real certificate signing (scripts/generate-cert-signing-key.js)',
        example: 'base64_encoded_pkcs8_pem_private_key',
        validate: (value) => {
            try {
                return Buffer.from(value, 'base64').toString('utf8').includes('-----BEGIN PRIVATE KEY-----');
            } catch {
                return false;
            }
        }
    },
    CERT_SIGNING_PUBLIC_KEY: {
        required: false,
        type: 'string',
        description: 'Base64-encoded SPKI PEM public key matching CERT_SIGNING_PRIVATE_KEY',
        example: 'base64_encoded_spki_pem_public_key',
        validate: (value) => {
            try {
                return Buffer.from(value, 'base64').toString('utf8').includes('-----BEGIN PUBLIC KEY-----');
            } catch {
                return false;
            }
        }
    },
    CERT_SIGNING_KEY_VERSION: {
        required: false,
        type: 'string',
        description: 'Identifier for the current certificate signing key, stored on each signed certificate',
        example: '1',
        default: '1'
    },

    // SMS Gateway
    AFRICASTALKING_API_KEY: {
        required: false,
        type: 'string',
        description: "Africa's Talking API key",
        example: 'atsk_...',
        validate: (value) => value.startsWith('atsk_')
    },
    AFRICASTALKING_USERNAME: {
        required: false,
        type: 'string',
        description: "Africa's Talking username",
        example: 'Sandbox or your_username',
        validate: (value) => value.length > 0
    },

    // Automation
    MAKE_WEBHOOK_SECRET: {
        required: false,
        type: 'string',
        // Dual role since the Make.com event bridge (backend/lib/
        // make-dispatcher.js, docs/api.md section 6): verifies the
        // x-make-signature header on the real inbound webhook AND signs
        // the X-SMME411-Signature header this app sends on every real
        // outbound dispatch (trust tier changes, CIPC verification,
        // funding decisions).
        description: 'Make.com webhook signing/verification secret (used both directions -- inbound verification and outbound signing)',
        example: 'your_make_secret_here',
        validate: (value) => value.length > 10
    },

    // Kazang VAS -- KAZANG_API_KEY/KAZANG_BASE_URL were already real env
    // vars this app reads (backend/routes/kazang.js) but were never
    // tracked in this schema at all. KAZANG_WEBHOOK_SECRET is separate
    // from KAZANG_API_KEY: it verifies inbound Kazang webhook signatures,
    // and that route fails closed (503) without it.
    KAZANG_API_KEY: {
        required: false,
        type: 'string',
        description: 'Kazang VAS merchant API key',
        example: 'your_kazang_api_key',
        validate: (value) => value.length > 0
    },
    KAZANG_BASE_URL: {
        required: false,
        type: 'url',
        description: 'Kazang VAS gateway base URL',
        example: 'https://realtime.abc.co.zm:8443/KazangPaymentGateway/api/GateWay',
        validate: (value) => value.startsWith('https://')
    },
    KAZANG_WEBHOOK_SECRET: {
        required: false,
        type: 'string',
        description: 'Kazang webhook signature-verification secret (backend/routes/kazang.js) -- without it, the webhook is rejected (503), not trusted unsigned',
        example: 'your_kazang_webhook_secret',
        validate: (value) => value.length > 0
    },

    // Database (Optional - fallback)
    DATABASE_URL: {
        required: false,
        type: 'string',
        description: 'PostgreSQL connection string (optional)',
        example: 'postgresql://user:pass@localhost:5432/db',
        validate: (value) => /^postgresql:\/\/[^:]+:[^@]+@[^:]+:\d+\/.+$/.test(value)
    },
    BACKUP_STORAGE_BUCKET: {
        required: false,
        type: 'string',
        description: 'Supabase Storage bucket for nightly pg_dump backups (scripts/backup-database.js)',
        example: 'db-backups',
        validate: (value) => value.length > 0
    },
    TIGRIS_ACCESS_KEY_ID: {
        required: false,
        type: 'string',
        description: 'Tigris object storage access key (backend/lib/tigris-storage.js) -- without this + TIGRIS_SECRET_ACCESS_KEY + TIGRIS_BUCKET_NAME, bank statement uploads are honestly refused rather than fake-saved',
        example: 'your_tigris_access_key_id',
        validate: (value) => value.length > 0
    },
    TIGRIS_SECRET_ACCESS_KEY: {
        required: false,
        type: 'string',
        description: 'Tigris object storage secret key',
        example: 'your_tigris_secret_access_key',
        validate: (value) => value.length > 0
    },
    TIGRIS_BUCKET_NAME: {
        required: false,
        type: 'string',
        description: 'Tigris bucket that stores compliance document uploads',
        example: 'smme411-documents',
        validate: (value) => value.length > 0
    },
    EXA_API_KEY: {
        required: false,
        type: 'string',
        description: 'Exa search API key (backend/lib/exa-research.js) -- without this, GET /api/funders/business-research/:businessId honestly returns 503 rather than fabricating search results',
        example: 'your_exa_api_key',
        validate: (value) => value.length > 0
    },

    // Deployment
    NODE_ENV: {
        required: true,
        type: 'enum',
        description: 'Node.js environment',
        example: 'development, production, test',
        validate: (value) => ['development', 'production', 'test'].includes(value),
        default: 'development'
    },
    PORT: {
        required: false,
        type: 'number',
        description: 'Server port',
        example: '3000',
        validate: (value) => parseInt(value) > 0 && parseInt(value) < 65536,
        default: '3000'
    }
};

// Helper functions
function log(message, color = 'white', bold = false) {
    const prefix = bold ? colors.bold : '';
    console.log(`${prefix}${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
    console.log('\n' + '='.repeat(60));
    log(` ${title}`, 'cyan', true);
    console.log('='.repeat(60));
}

function logSuccess(message) {
    log(`✅ ${message}`, 'green');
}

function logError(message) {
    log(`❌ ${message}`, 'red');
}

function logWarning(message) {
    log(`⚠️ ${message}`, 'yellow');
}

function logInfo(message) {
    log(`📌 ${message}`, 'blue');
}

function logDetail(message) {
    log(`  ${message}`, 'white');
}

// Main validation function
function validateEnvironment() {
    logSection('SMME411 Environment Validation');
    
    let hasErrors = false;
    let hasWarnings = false;
    const missingVars = [];
    const invalidVars = [];
    const warnings = [];
    const validVars = [];

    logInfo('Loading environment variables...');

    // Try to load .env.local
    let env = {};
    try {
        const envContent = readFileSync(envPath, 'utf8');
        env = dotenv.parse(envContent);
        logSuccess('Found .env.local file');
    } catch (error) {
        try {
            const envContent = readFileSync(envExamplePath, 'utf8');
            env = dotenv.parse(envContent);
            logWarning('Using .env.example - create .env.local for real values');
            warnings.push('Using example environment file');
        } catch (e) {
            logError('No .env.local or .env.example found');
            logInfo('Create .env.local with your environment variables');
            process.exit(1);
        }
    }

    // Merge process.env for any deployment-level keys
    const mergedEnv = { ...env, ...process.env };

    // Check each variable
    logSection('Validating Variables');
    
    for (const [key, schema] of Object.entries(ENV_SCHEMA)) {
        const value = mergedEnv[key];
        const display = key.replace(/_KEY$/, '_***').replace(/_SECRET$/, '_***');
        
        process.stdout.write(`${display}... `);
        
        // Check if required and present
        if (schema.required && !value) {
            logError('MISSING');
            missingVars.push(key);
            hasErrors = true;
            continue;
        }
        
        if (!value) {
            if (schema.default) {
                logWarning(`Using default: ${schema.default}`);
                warnings.push(`${key} using default value`);
                continue;
            }
            logWarning('OPTIONAL - Not set');
            warnings.push(`${key} is optional but not set`);
            continue;
        }
        
        // Validate type
        if (schema.type === 'enum') {
            if (!schema.validate(value)) {
                logError(`INVALID (must be: ${schema.example})`);
                invalidVars.push(key);
                hasErrors = true;
                continue;
            }
        } else if (schema.validate && !schema.validate(value)) {
            logError('INVALID FORMAT');
            logDetail(`  Expected: ${schema.example}`);
            invalidVars.push(key);
            hasErrors = true;
            continue;
        }
        
        logSuccess('✅ OK');
        validVars.push(key);
    }

    // Summary
    logSection('Validation Summary');
    
    console.log(`\n📊 ${colors.bold}${validVars.length}/${Object.keys(ENV_SCHEMA).length}${colors.reset} variables configured`);
    
    if (validVars.length > 0) {
        console.log(`\n${colors.green}✅ Valid variables (${validVars.length}):${colors.reset}`);
        validVars.forEach(v => {
            const schema = ENV_SCHEMA[v];
            console.log(`  ${colors.green}✓${colors.reset} ${v} (${schema.description})`);
        });
    }
    
    if (missingVars.length > 0) {
        console.log(`\n${colors.red}❌ Missing required variables (${missingVars.length}):${colors.reset}`);
        missingVars.forEach(v => {
            const schema = ENV_SCHEMA[v];
            console.log(`  ${colors.red}✗${colors.reset} ${v}`);
            console.log(`    ${colors.white}Description:${colors.reset} ${schema.description}`);
            console.log(`    ${colors.white}Example:${colors.reset} ${schema.example}`);
        });
        hasErrors = true;
    }
    
    if (invalidVars.length > 0) {
        console.log(`\n${colors.red}❌ Invalid variables (${invalidVars.length}):${colors.reset}`);
        invalidVars.forEach(v => {
            const schema = ENV_SCHEMA[v];
            console.log(`  ${colors.red}✗${colors.reset} ${v}`);
            console.log(`    ${colors.white}Expected format:${colors.reset} ${schema.example}`);
        });
        hasErrors = true;
    }
    
    if (warnings.length > 0) {
        console.log(`\n${colors.yellow}⚠️ Warnings (${warnings.length}):${colors.reset}`);
        warnings.forEach(w => console.log(`  ${colors.yellow}⚠${colors.reset} ${w}`));
        hasWarnings = true;
    }

    // Final status
    logSection('Final Status');
    
    if (hasErrors) {
        logError('❌ Validation FAILED');
        console.log(`\n${colors.red}Required environment variables are missing or invalid. Fix the items listed above before deploying.${colors.reset}`);
        console.log(`\n${colors.cyan}To configure them:${colors.reset}`);
        console.log(`  cp .env.example .env.local`);
        console.log(`  # Edit .env.local with your real API and database credentials`);
        return false;
    }
    
    if (hasWarnings) {
        logWarning('⚠️ Validation PASSED with warnings');
        console.log(`\n${colors.yellow}The app will work but some features may be limited.${colors.reset}`);
        console.log(`\n${colors.cyan}Recommendations:${colors.reset}`);
        
        // Specific recommendations based on missing optional vars
        if (!mergedEnv.OZOW_API_KEY) {
            console.log(`  💳 Set OZOW_API_KEY for payment processing`);
        }
        if (!mergedEnv.SMTP_USERNAME) {
            console.log(`  📧 Set SMTP_USERNAME + SMTP_PASSWORD for real Titan transactional email (currently simulated)`);
        }
        if (!mergedEnv.SENDGRID_API_KEY) {
            console.log(`  📧 Set SENDGRID_API_KEY for email delivery`);
        }
        if (!mergedEnv.AFRICASTALKING_API_KEY) {
            console.log(`  📱 Set AFRICASTALKING_API_KEY for SMS functionality`);
        }
        if (!mergedEnv.DOCUSIGN_INTEGRATION_KEY || !mergedEnv.DOCUSIGN_USER_ID || !mergedEnv.DOCUSIGN_ACCOUNT_ID || !mergedEnv.DOCUSIGN_PRIVATE_KEY) {
            console.log(`  📄 Set DOCUSIGN_INTEGRATION_KEY + DOCUSIGN_USER_ID + DOCUSIGN_ACCOUNT_ID + DOCUSIGN_PRIVATE_KEY for real DocuSign NDA e-signature`);
        }
        if (!mergedEnv.CERT_SIGNING_PRIVATE_KEY || !mergedEnv.CERT_SIGNING_PUBLIC_KEY) {
            console.log(`  🔏 Set CERT_SIGNING_PRIVATE_KEY + CERT_SIGNING_PUBLIC_KEY for real certificate signing (currently falls back to an ephemeral per-process key)`);
        }
        return true;
    }
    
    logSuccess('✅ All environment variables are valid!');
    console.log(`\n${colors.green}Your SMME411 environment is ready to run.${colors.reset}`);
    console.log(`\n${colors.cyan}Next steps:${colors.reset}`);
    console.log(`  npm run dev  # Start development server`);
    console.log(`  npm run build  # Build for production`);
    console.log(`  npm start  # Run production server`);
    return true;
}

// Run validation
const isValid = validateEnvironment();

if (isValid) {
    process.exit(0);
} else {
    process.exit(1);
}
