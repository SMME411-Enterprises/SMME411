#!/usr/bin/env node
// scripts/generate-cert-signing-key.js
//
// Generates a real RSA-2048 keypair for certificate signing
// (src/lib/certificates/CertificateEngine.ts, backend/lib/
// certificate-signing.js) and prints ready-to-paste .env.local lines.
//
// Without this, certificate issuance falls back to an ephemeral
// per-process key that stops verifying after a restart (fine for quick
// local testing, never for anything you want to keep working). Run this
// once per environment (local dev, staging, production) and treat the
// private key like any other production secret -- never commit it.
//
// Usage: node scripts/generate-cert-signing-key.js

import crypto from 'crypto';

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
});

const privateKeyB64 = Buffer.from(privateKey).toString('base64');
const publicKeyB64 = Buffer.from(publicKey).toString('base64');

console.log('Generated a new RSA-2048 certificate signing keypair.\n');
console.log('Add these to .env.local (or your deployment platform\'s secret store):\n');
console.log(`CERT_SIGNING_PRIVATE_KEY=${privateKeyB64}`);
console.log(`CERT_SIGNING_PUBLIC_KEY=${publicKeyB64}`);
console.log('CERT_SIGNING_KEY_VERSION=1\n');
console.log('The private key above grants the ability to issue certificates that verify as');
console.log('authentic SMME411 certificates -- keep it secret, never commit it to git, and');
console.log('rotate CERT_SIGNING_KEY_VERSION if you ever need to replace it.');
