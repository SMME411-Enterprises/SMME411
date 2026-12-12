// src/middleware/bot-protection.ts

export function detectBot(userAgent: string): boolean {
  const botPatterns = [
    /bot/i, /crawl/i, /spider/i, /scrape/i,
    /headless/i, /puppeteer/i, /selenium/i,
    /curl/i, /wget/i, /python/i, /go-http/i
  ];
  
  return botPatterns.some(pattern => pattern.test(userAgent));
}

function isSensitiveEndpoint(url: string): boolean {
  const sensitivePatterns = [
    '/api/directory/submit',
    '/api/verify',
    '/api/certificate/validate'
  ];
  return sensitivePatterns.some(pattern => url.includes(pattern));
}

export function requireHuman(requestUrl: string, userAgent: string, recaptchaToken?: string | null): Response | null {
  if (detectBot(userAgent)) {
    return new Response(
      JSON.stringify({ error: 'Bot detection triggered. Please verify you are human.' }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  // Check for reCAPTCHA token if on a sensitive endpoint
  if (isSensitiveEndpoint(requestUrl) && !recaptchaToken) {
    return new Response(
      JSON.stringify({ error: 'reCAPTCHA verification token required.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  return null;
}
