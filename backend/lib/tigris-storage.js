// backend/lib/tigris-storage.js
//
// Real document storage for compliance uploads (bank statements, etc.) via
// Tigris (https://www.tigrisdata.com), an S3-compatible object store.
// Before this module existed, backend/routes/trust/verification.js's
// POST /bank-statement/upload accepted a `documentUrl` string field from
// the client and stored it as-is -- it never received or persisted the
// actual file bytes the frontend already sent (BankStatementUpload.tsx
// reads the file as a base64 data URL and POSTs it as `file`, which the
// route silently ignored). There was no document for a reviewer to ever
// actually open.
//
// Honest-degradation convention matching the rest of this codebase (see
// backend/config/email.js, backend/lib/certificate-expiry-reminders.js):
// when TIGRIS_ACCESS_KEY_ID/TIGRIS_SECRET_ACCESS_KEY/TIGRIS_BUCKET_NAME
// aren't set, isConfigured() returns false and callers must refuse the
// upload with a clear message rather than pretending a document was saved.
//
// @aws-sdk/client-s3 is imported lazily (inside getClient(), not at
// module load) because one of its own sub-dependencies
// (@aws-sdk/checksums) ships an ESM-only file under its CJS build path --
// a plain top-level `import` here broke Jest for every test that merely
// imports backend/server.js (which imports this module via
// verification.js), even tests that never call anything Tigris-related.
// Lazy-loading means that parse only happens if uploadDocument/
// getPresignedDownloadUrl are actually invoked.
const TIGRIS_ENDPOINT = process.env.TIGRIS_ENDPOINT_URL || 'https://fly.storage.tigris.dev';
const BUCKET = process.env.TIGRIS_BUCKET_NAME;

let clientPromise = null;
let sdkPromise = null;
function loadSdk() {
  if (!sdkPromise) {
    sdkPromise = Promise.all([import('@aws-sdk/client-s3'), import('@aws-sdk/s3-request-presigner')]);
  }
  return sdkPromise;
}
async function getClient() {
  if (!clientPromise) {
    clientPromise = loadSdk().then(([{ S3Client }]) => new S3Client({
      region: 'auto',
      endpoint: TIGRIS_ENDPOINT,
      credentials: {
        accessKeyId: process.env.TIGRIS_ACCESS_KEY_ID,
        secretAccessKey: process.env.TIGRIS_SECRET_ACCESS_KEY
      }
    }));
  }
  return clientPromise;
}

export function isConfigured() {
  return !!(process.env.TIGRIS_ACCESS_KEY_ID && process.env.TIGRIS_SECRET_ACCESS_KEY && BUCKET);
}

// Uploads a document and returns the object's storage key (not a URL --
// bank statements are sensitive, so nothing here is made permanently
// public; see getPresignedDownloadUrl for time-limited read access).
export async function uploadDocument({ key, buffer, contentType }) {
  if (!isConfigured()) {
    throw new Error('Tigris object storage is not configured on this deployment (TIGRIS_ACCESS_KEY_ID/TIGRIS_SECRET_ACCESS_KEY/TIGRIS_BUCKET_NAME).');
  }
  const [{ PutObjectCommand }] = await loadSdk();
  const client = await getClient();
  await client.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: buffer,
    ContentType: contentType
  }));
  return key;
}

// Short-lived signed URL for an admin reviewer to open a stored document.
// Generated on demand at read time -- never stored in the database -- so a
// verification_requests/verified_documents row stays valid to look up
// forever even though any individual presigned link expires.
export async function getPresignedDownloadUrl(key, expiresInSeconds = 3600) {
  if (!isConfigured() || !key) return null;
  const [{ GetObjectCommand }, { getSignedUrl }] = await loadSdk();
  const client = await getClient();
  return getSignedUrl(client, new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn: expiresInSeconds });
}
