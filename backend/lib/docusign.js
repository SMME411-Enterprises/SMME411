// backend/lib/docusign.js
//
// Real DocuSign eSignature REST API integration, used by
// backend/routes/investors.js's NDA gate. No @docusign/esign SDK
// dependency -- matches this codebase's existing pattern of hand-rolled
// HTTP calls against a provider's documented REST API (backend/lib/
// sentry.js, the WhatChimp/Kazang clients, SendGrid in backend/config/
// email.js) rather than adding an SDK.
//
// Auth: JWT Grant (the standard unattended/server-side flow -- no human
// logs into DocuSign in the request path). Requires an Integration Key
// (OAuth Client ID) with a generated RSA keypair; the PUBLIC half is
// uploaded to the DocuSign Admin console, the PRIVATE half is
// DOCUSIGN_PRIVATE_KEY here. See .env.example for the full credential
// list and how to obtain each one.
//
// Signing model: real "remote" signing, not embedded -- DocuSign emails
// the signer a real signing link directly; this app never needs a
// returnUrl/redirect handler, which matters because this is a
// single-page, tab-switching app with no per-feature URL route to
// redirect back to. getEnvelopeStatus() lets the frontend check real
// completion once the signer says they're done, rather than ever trusting
// a client-supplied "signed" flag.
import crypto from 'crypto';
import { logWarn } from '../../src/lib/logger.js';

export function isDocuSignConfigured() {
  return !!(
    process.env.DOCUSIGN_INTEGRATION_KEY &&
    process.env.DOCUSIGN_USER_ID &&
    process.env.DOCUSIGN_PRIVATE_KEY
  );
}

function base64url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function authServerHost() {
  return process.env.DOCUSIGN_AUTH_SERVER || (process.env.NODE_ENV === 'production' ? 'account.docusign.com' : 'account-d.docusign.com');
}

// Builds and signs the RS256 JWT assertion DocuSign's JWT Grant flow
// requires -- hand-rolled rather than adding a jsonwebtoken dependency,
// since it's one signature over two base64url JSON blobs.
function buildJwtAssertion(authServer) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: process.env.DOCUSIGN_INTEGRATION_KEY,
    sub: process.env.DOCUSIGN_USER_ID,
    aud: authServer,
    iat: now,
    exp: now + 3600,
    scope: 'signature impersonation'
  };
  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;

  const privateKeyPem = Buffer.from(process.env.DOCUSIGN_PRIVATE_KEY, 'base64').toString('utf8');
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64url(signer.sign(privateKeyPem));

  return `${signingInput}.${signature}`;
}

// Exchanges the JWT assertion for an access token, then calls DocuSign's
// own /oauth/userinfo to discover the real account id + REST base_uri for
// this user -- DocuSign's base path varies by data center (na1/na2/na3/
// eu1/...) and account, so this is the documented way to find it rather
// than hardcoding one.
async function getAuthContext() {
  const authServer = authServerHost();
  const assertion = buildJwtAssertion(authServer);

  const tokenRes = await fetch(`https://${authServer}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion
    }),
    signal: AbortSignal.timeout(15000)
  });
  if (!tokenRes.ok) {
    throw new Error(`DocuSign OAuth token request failed: HTTP ${tokenRes.status} ${await tokenRes.text()}`);
  }
  const { access_token: accessToken } = await tokenRes.json();

  const userInfoRes = await fetch(`https://${authServer}/oauth/userinfo`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(15000)
  });
  if (!userInfoRes.ok) {
    throw new Error(`DocuSign userinfo request failed: HTTP ${userInfoRes.status}`);
  }
  const userInfo = await userInfoRes.json();

  const configuredAccountId = process.env.DOCUSIGN_ACCOUNT_ID;
  const account = configuredAccountId
    ? userInfo.accounts?.find((a) => a.account_id === configuredAccountId)
    : userInfo.accounts?.find((a) => a.is_default) || userInfo.accounts?.[0];

  if (!account) {
    throw new Error('DocuSign userinfo returned no account matching DOCUSIGN_ACCOUNT_ID (or none at all)');
  }

  return { accessToken, accountId: account.account_id, basePath: `${account.base_uri}/restapi` };
}

function ndaDocumentHtml(signerName, signerEmail, company) {
  // Matches the "Legal Agreement Preview" text already shown in
  // src/components/investor/InvestorDashboard.tsx's NDA gate verbatim, so
  // what the investor previews on-screen is what they actually sign.
  return `<!DOCTYPE html>
<html><body style="font-family:'Courier New',monospace;font-size:12px;line-height:1.6;padding:24px;">
<h2>SMME411 Institutional Investor Mutual Non-Disclosure Agreement</h2>
<p>1. The Signee acknowledges intent to inspect highly confidential weekly ledger summaries for informal township traders underwritten by the SMME411 platform.</p>
<p>2. Complete isolation of merchant registration variables, VAT profiles, phone metrics, and payment gateway settlement configurations are secured strictly for due-diligence appraisal purposes.</p>
<p>Signee: ${signerName}<br/>Email: ${signerEmail}<br/>Firm: ${company}</p>
<p style="margin-top:48px;">Signature: /sig1/</p>
</body></html>`;
}

// Creates a real envelope and sends it for remote signing -- DocuSign
// emails signerEmail a real signing link directly; nothing further is
// needed from this app until the signer says they're done (see
// getEnvelopeStatus below).
export async function createNdaEnvelope({ signerName, signerEmail, company }) {
  const { accessToken, accountId, basePath } = await getAuthContext();

  const html = ndaDocumentHtml(signerName, signerEmail, company);
  const envelopeDefinition = {
    emailSubject: 'SMME411 Institutional Investor NDA -- Please Sign',
    status: 'sent',
    documents: [{
      documentBase64: Buffer.from(html).toString('base64'),
      name: 'SMME411 Investor NDA',
      fileExtension: 'html',
      documentId: '1'
    }],
    recipients: {
      signers: [{
        email: signerEmail,
        name: signerName,
        recipientId: '1',
        routingOrder: '1',
        tabs: {
          signHereTabs: [{ anchorString: '/sig1/', anchorUnits: 'pixels', anchorXOffset: '0', anchorYOffset: '-10' }]
        }
      }]
    }
  };

  const res = await fetch(`${basePath}/v2.1/accounts/${accountId}/envelopes`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(envelopeDefinition),
    signal: AbortSignal.timeout(15000)
  });
  if (!res.ok) {
    throw new Error(`DocuSign envelope creation failed: HTTP ${res.status} ${await res.text()}`);
  }
  const envelope = await res.json();
  return { envelopeId: envelope.envelopeId, status: envelope.status };
}

// Real status check against DocuSign -- 'sent' | 'delivered' |
// 'completed' | 'declined' | 'voided'. The frontend must only unlock the
// signed-gated dashboard when this reports 'completed', never from a
// client-supplied flag.
export async function getEnvelopeStatus(envelopeId) {
  const { accessToken, accountId, basePath } = await getAuthContext();

  const res = await fetch(`${basePath}/v2.1/accounts/${accountId}/envelopes/${envelopeId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(15000)
  });
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error(`DocuSign envelope ${envelopeId} not found`);
    }
    throw new Error(`DocuSign envelope status check failed: HTTP ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return { status: data.status, completedAt: data.completedDateTime || null };
}

export function warnIfMisconfigured() {
  if (process.env.DOCUSIGN_INTEGRATION_KEY && !isDocuSignConfigured()) {
    logWarn('[DocuSign] DOCUSIGN_INTEGRATION_KEY is set but DOCUSIGN_USER_ID/DOCUSIGN_PRIVATE_KEY are missing -- NDA e-signature will stay in simulated mode.');
  }
}
