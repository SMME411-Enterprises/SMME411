<!-- docs/deployment.md -->
# SMME411 Production Deployment Guide

## Prerequisites
- Node.js 18+ LTS Runtime
- Container Environment (Cloud Run / Docker)
- Environment Variables Configured (`.env`)

## Required Environment Variables
- `GEMINI_API_KEY`: Server-side Gemini API secret key
- `SMILE_ID_API_KEY`: Smile Identity live production API key
- `SMILE_ID_PARTNER_ID`: Smile Identity partner ID
- `IIDENTIFII_API_KEY`: iiDENTIFii live production API key

## Step-by-Step Deployment Flow
1. **Repository & Dependencies**:
   ```bash
   npm install
   ```
2. **Lint & Type Validation**:
   ```bash
   npm run lint
   ```
3. **Production Bundling**:
   ```bash
   npm run build
   ```
4. **Launch Server**:
   ```bash
   npm run start
   ```
5. **Verification Health Check**:
   Query `GET /api/health` to confirm HTTP 200 status.
