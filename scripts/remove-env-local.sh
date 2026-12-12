#!/bin/bash
# scripts/remove-env-local.sh

echo "🔒 Removing sensitive environment files..."

# Remove from git
git rm --cached .env.local 2>/dev/null || echo "No .env.local in git"
git rm --cached .env.production 2>/dev/null || echo "No .env.production in git"

# Delete physical files
rm -f .env.local
rm -f .env.production

# Update .gitignore
cat >> .gitignore << 'EOF'

# Environment variables - NEVER commit these
.env
.env.local
.env.production
.env.*.local
!.env.example
EOF

# Ensure .env.example exists
if [ ! -f ".env.example" ]; then
  cat > .env.example << 'EOF'
# SMME411 Environment Variables
# Copy this file to .env.local for local development
# NEVER commit .env.local or .env.production

# Supabase
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# WhatsApp Business
WHATSAPP_TOKEN=your_whatsapp_token
WHATSAPP_PHONE_ID=your_phone_id

# Gemini AI
GEMINI_API_KEY=your_gemini_api_key

# Ozow Payments
OZOW_API_KEY=your_ozow_api_key
OZOW_SECRET=your_ozow_secret

# SendGrid Email
SENDGRID_API_KEY=your_sendgrid_api_key

# DocuSign
DOCUSIGN_SECRET=your_docusign_secret

# Internal signing key for certificates
INTERNAL_SIGNING_KEY=your_signing_key

# Make.com Webhooks
MAKE_WEBHOOK_SECRET=your_webhook_secret
EOF
fi

echo "✅ Environment files secured"
echo "⚠️  IMPORTANT: If you have already pushed .env.local to a public repo,"
echo "   immediately rotate ALL secrets (Supabase, WhatsApp, Gemini, etc.)"
