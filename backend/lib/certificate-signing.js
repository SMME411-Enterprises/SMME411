// backend/lib/certificate-signing.js
//
// Loads the real RSA certificate-signing keypair from
// CERT_SIGNING_PRIVATE_KEY / CERT_SIGNING_PUBLIC_KEY (base64-encoded PEM,
// see .env.example and scripts/generate-cert-signing-key.js) and exposes a
// CertificateSigner-shaped object (sign/verify) for backend/routes/
// certificates.js and public.js to inject into CertificateEngine.
//
// When no real key is configured, getCertificateSigner() returns null and
// the caller decides what that means for its environment:
//   - In production, backend/routes/certificates.js checks
//     hasRealSigningKey() before issuing and refuses with a clear error --
//     the same "fail closed, never install a fallback secret" pattern
//     already used for PAYFAST_PASSPHRASE in that same file.
//   - Outside production, passing `null` through to `new CertificateEngine(
//     db, null)` is equivalent to passing no signer at all, so the engine
//     falls back to its own ephemeral per-process signing key (dev/test
//     convenience only -- see CertificateEngine.ts).
//
// Uses the global Web Crypto API (crypto.subtle), not Node's `crypto`
// module, so the signing primitives are identical to the ones
// CertificateEngine.ts's ephemeral fallback uses -- one less thing to keep
// in sync between the "real" and "dev" signing paths.

import { logWarn } from '../../src/lib/logger.js';

function decodeBase64Pem(base64Value) {
  return Buffer.from(base64Value, 'base64').toString('utf8').trim();
}

function pemToArrayBuffer(pem) {
  const base64 = pem
    .replace(/-----BEGIN [^-]+-----/, '')
    .replace(/-----END [^-]+-----/, '')
    .replace(/\s+/g, '');
  const buf = Buffer.from(base64, 'base64');
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

function arrayBufferToBase64(buf) {
  return Buffer.from(buf).toString('base64');
}

function base64ToArrayBuffer(b64) {
  const buf = Buffer.from(b64, 'base64');
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

// Computed once per process -- `undefined` means "not checked yet", `null`
// means "checked, no real key configured".
let cachedKeyMaterial;

function loadKeyMaterial() {
  if (cachedKeyMaterial !== undefined) return cachedKeyMaterial;

  const privateKeyB64 = process.env.CERT_SIGNING_PRIVATE_KEY;
  const publicKeyB64 = process.env.CERT_SIGNING_PUBLIC_KEY;
  const keyVersion = process.env.CERT_SIGNING_KEY_VERSION || '1';

  if (!privateKeyB64 || !publicKeyB64) {
    cachedKeyMaterial = null;
    return null;
  }

  try {
    cachedKeyMaterial = {
      privateKeyPem: decodeBase64Pem(privateKeyB64),
      publicKeyPem: decodeBase64Pem(publicKeyB64),
      keyVersion
    };
  } catch (err) {
    logWarn('[CertificateSigning] Failed to decode CERT_SIGNING_PRIVATE_KEY/CERT_SIGNING_PUBLIC_KEY (must be base64-encoded PEM):', err.message);
    cachedKeyMaterial = null;
  }
  return cachedKeyMaterial;
}

let cryptoKeyPairPromise = null;
function importKeys(material) {
  if (!cryptoKeyPairPromise) {
    cryptoKeyPairPromise = (async () => {
      const privateKey = await crypto.subtle.importKey(
        'pkcs8',
        pemToArrayBuffer(material.privateKeyPem),
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const publicKey = await crypto.subtle.importKey(
        'spki',
        pemToArrayBuffer(material.publicKeyPem),
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['verify']
      );
      return { privateKey, publicKey };
    })();
  }
  return cryptoKeyPairPromise;
}

// True only when a real (non-ephemeral) signing key is configured.
export function hasRealSigningKey() {
  return loadKeyMaterial() !== null;
}

// Returns a CertificateSigner-shaped object ({sign, verify}), or null if no
// real key is configured -- see module docblock for what null means in
// each environment.
export function getCertificateSigner() {
  const material = loadKeyMaterial();
  if (!material) return null;

  return {
    async sign(payload) {
      const { privateKey } = await importKeys(material);
      const sig = await crypto.subtle.sign({ name: 'RSASSA-PKCS1-v1_5' }, privateKey, new TextEncoder().encode(payload));
      return { signature: arrayBufferToBase64(sig), algorithm: 'RSA-SHA256', keyVersion: material.keyVersion };
    },
    async verify(payload, signature, algorithm, keyVersion) {
      if (algorithm !== 'RSA-SHA256') return false;
      if (keyVersion !== material.keyVersion) {
        // A real key-rotation scheme would look up the historical public
        // key for this version instead of just the current one -- only the
        // current key is supported for now.
        logWarn(`[CertificateSigning] Signature key version mismatch: certificate was signed with "${keyVersion}", current key is "${material.keyVersion}".`);
        return false;
      }
      try {
        const { publicKey } = await importKeys(material);
        return await crypto.subtle.verify({ name: 'RSASSA-PKCS1-v1_5' }, publicKey, base64ToArrayBuffer(signature), new TextEncoder().encode(payload));
      } catch (err) {
        logWarn('[CertificateSigning] Signature verification error:', err.message);
        return false;
      }
    }
  };
}
