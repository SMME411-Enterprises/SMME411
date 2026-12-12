// backend/lib/webhookAuth.js
//
// Shared by every webhook/signature-verification route (make.js,
// whatsapp.js, kazang.js, trust/payments.js) -- this constant-time HMAC
// comparison used to be copy-pasted into each of those files
// independently (5 near-identical copies, several cross-referencing each
// other in a comment rather than importing a shared implementation).
// One real implementation now, so a future webhook route gets this for
// free instead of risking a naive `===` compare reintroduced by
// copy-paste drift.
import crypto from 'crypto';
import dns from 'dns';

export function safeCompareHmac(a, b) {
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

// Returns the exact bytes Express received for this request body, as a
// UTF-8 string -- captured by server.js's express.json({ verify }) hook
// before JSON.parse ran, so this is provably the same payload the
// sender signed. Falls back to re-serializing req.body (the old,
// imprecise behavior) only when rawBody isn't available (e.g. a unit
// test that constructs a bare req object without going through the real
// middleware chain).
export function getRawBody(req) {
  if (req.rawBody) {
    return Buffer.isBuffer(req.rawBody) ? req.rawBody.toString('utf8') : String(req.rawBody);
  }
  return typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
}

// Payfast's own documented ITN signature scheme -- sort params, URL-encode,
// append the optional passphrase, MD5. Was previously copy-pasted verbatim
// into certificates.js, sponsors.js, and pos-gateway.js, each with its own
// copy of the "passphrase required in production" comment/logic (and, in
// pos-gateway.js/certificates.js, a plain `===` for the final compare
// instead of the constant-time safeCompareHmac above).
export function verifyPayfastSignature(params) {
  const keys = Object.keys(params).sort();
  let paramString = '';
  keys.forEach((key) => {
    if (key !== 'signature') {
      const val = params[key];
      if (val !== undefined && val !== null && val !== '') {
        paramString += `${key}=${encodeURIComponent(val.toString().trim()).replace(/%20/g, '+')}&`;
      }
    }
  });
  paramString = paramString.slice(0, -1);

  const passphrase = process.env.PAYFAST_PASSPHRASE || '';
  // Without a passphrase, this "signature" is just an MD5 hash of the
  // request's own params, which the sender (anyone POSTing to this public
  // webhook) already controls -- no actual secret is involved, so anyone
  // can compute a matching signature themselves. Payfast treats the
  // passphrase as optional, but that only makes sense for sandbox testing;
  // require one in production so this check actually proves the request
  // came from Payfast.
  if (process.env.NODE_ENV === 'production' && !passphrase) {
    return false;
  }
  if (passphrase) {
    paramString += `&passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, '+')}`;
  }

  const calculatedSignature = crypto.createHash('md5').update(paramString).digest('hex');
  return !!params.signature && safeCompareHmac(calculatedSignature, params.signature);
}

// Shared SSRF guard for every feature that fetches an admin/partner-
// supplied URL server-side (originally partners.js's own webhook-test
// copy; also used by backend/lib/make-dispatcher.js and
// backend/routes/automation.js for the Make.com event bridge's
// admin-configured webhook_url, which fetches with no other target
// restriction). Not exhaustive -- DNS can still change between this
// check and the actual fetch, which is why callers should call this
// again immediately before each fetch, not only at creation time -- but
// it stops the obvious cases of pinging internal infra (cloud metadata
// endpoints, localhost, RFC1918 ranges) from an admin-supplied URL.
const PRIVATE_HOST_PATTERN = /^(localhost|127\.|0\.|10\.|169\.254\.|192\.168\.|::1$|\[::1\])/i;
export function isPrivateIp(ip) {
  if (!ip) return true;
  if (PRIVATE_HOST_PATTERN.test(ip)) return true;
  const m172 = ip.match(/^172\.(\d+)\./);
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return true;
  return false;
}

export async function isUnsafeWebhookUrl(urlString) {
  let parsed;
  try {
    parsed = new URL(urlString);
  } catch {
    return true;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return true;
  if (PRIVATE_HOST_PATTERN.test(parsed.hostname)) return true;
  try {
    const { address } = await dns.promises.lookup(parsed.hostname);
    if (isPrivateIp(address)) return true;
  } catch {
    return true;
  }
  return false;
}
