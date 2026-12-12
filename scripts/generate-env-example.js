// scripts/generate-env-example.js
import { writeFileSync } from 'fs';
import { resolve } from 'path';

const EXAMPLE_ENV = `# ==========================================
# SMME411 Environment Configuration
# ==========================================
# Copy this file to .env.local and fill in your values
# Never commit .env.local to version control!

# ==========================================
# DATABASE & AUTHENTICATION (Required)
# ==========================================
# Get these from: https://app.supabase.com/project/_/settings/api
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# ==========================================
# WHATSAPP BUSINESS API (Required)
# ==========================================
# Get from Meta Developer Platform
WHATSAPP_TOKEN=EAA...
WHATSAPP_PHONE_ID=123456789012345

# ==========================================
# AI SERVICES (Required)
# ==========================================
# Get from: https://aistudio.google.com/
GEMINI_API_KEY=AQ... (or legacy AIzaSy...)

# ==========================================
# PAYMENT PROCESSING (Optional)
# ==========================================
# Get from Ozow merchant dashboard
OZOW_API_KEY=ozow_live_...
OZOW_SECRET=ozow_sec_...

# ==========================================
# EMAIL DELIVERY (Optional)
# ==========================================
# Get from: https://app.sendgrid.com/settings/api_keys
SENDGRID_API_KEY=SG...

# ==========================================
# DOCUMENT SIGNING (Optional) -- JWT Grant, see .env.example for full setup
# ==========================================
DOCUSIGN_INTEGRATION_KEY=your_docusign_integration_key
DOCUSIGN_USER_ID=your_docusign_api_user_id
DOCUSIGN_ACCOUNT_ID=your_docusign_api_account_id
DOCUSIGN_PRIVATE_KEY=base64_encoded_pkcs1_or_pkcs8_pem_private_key

# ==========================================
# INTERNAL SECURITY (Optional - Highly Recommended)
# ==========================================
# Generate with: openssl rand -base64 32
INTERNAL_SIGNING_KEY=your-secret-key-here

# ==========================================
# SMS GATEWAY (Optional)
# ==========================================
# Get from: https://account.africastalking.com/
AFRICASTALKING_API_KEY=atsk_...
AFRICASTALKING_USERNAME=Sandbox

# ==========================================
# AUTOMATION (Optional)
# ==========================================
# Get from Make.com webhook settings
MAKE_WEBHOOK_SECRET=your_make_secret_here

# ==========================================
# DATABASE - POSTGRES (Optional - Fallback)
# ==========================================
DATABASE_URL=postgresql://user:password@localhost:5432/smme411

# ==========================================
# DEPLOYMENT
# ==========================================
NODE_ENV=development
PORT=3000

# ==========================================
# FEATURE FLAGS (Optional)
# ==========================================
# Enable/disable specific features
ENABLE_WHATSAPP=true
ENABLE_PAYMENTS=false
ENABLE_EMAIL=true
ENABLE_DOCUSIGN=false
ENABLE_SMS=false

# ==========================================
# LOGGING (Optional)
# ==========================================
LOG_LEVEL=info  # debug, info, warn, error
LOG_TO_FILE=false
LOG_FILE_PATH=./logs/app.log
`;

const envExamplePath = resolve(process.cwd(), '.env.example');

try {
    writeFileSync(envExamplePath, EXAMPLE_ENV, 'utf8');
    console.log('✅ Generated .env.example file');
    console.log(`📁 Location: ${envExamplePath}`);
    console.log('\n📝 Next steps:');
    console.log('  1. cp .env.example .env.local');
    console.log('  2. Edit .env.local with your values');
    console.log('  3. Run: npm run validate-env');
} catch (error) {
    console.error('❌ Failed to generate .env.example:', error.message);
    process.exit(1);
}
