// backend/lib/exa-research.js
//
// Real Exa (exa.ai) neural search REST API integration, used by
// backend/routes/funders.js's due-diligence endpoint so a funder
// reviewing an application can see real public mentions of the business
// instead of relying only on in-platform data. No SDK dependency --
// matches this codebase's existing pattern of hand-rolled HTTP calls
// against a provider's documented REST API (backend/lib/docusign.js,
// backend/lib/sentry.js, the WhatChimp/Kazang clients) rather than
// adding one. Each real call is billed by Exa -- keep callers admin-gated
// and rate-limited (see server.js's sensitiveLimiter wiring for this
// route).
import { logWarn } from '../../src/lib/logger.js';

const EXA_SEARCH_URL = 'https://api.exa.ai/search';

export function isConfigured() {
  return !!process.env.EXA_API_KEY;
}

// Returns real search results, or throws -- never a fabricated "no
// mentions found" result when the call itself failed.
export async function searchBusinessMentions({ businessName, location }) {
  if (!isConfigured()) {
    throw new Error('External research is not configured (EXA_API_KEY not set)');
  }
  if (!businessName) {
    throw new Error('businessName is required');
  }

  const query = location ? `"${businessName}" ${location} South Africa` : `"${businessName}" South Africa`;

  let response;
  try {
    response = await fetch(EXA_SEARCH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.EXA_API_KEY
      },
      body: JSON.stringify({
        query,
        type: 'auto',
        numResults: 5,
        contents: { highlights: { numSentences: 2, highlightsPerUrl: 1 } }
      })
    });
  } catch (err) {
    logWarn('[Exa] Network error calling Exa search:', err.message);
    throw new Error('Could not reach the external research service');
  }

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    logWarn(`[Exa] Search failed with HTTP ${response.status}:`, bodyText.slice(0, 300));
    throw new Error(`External research request failed (HTTP ${response.status})`);
  }

  const data = await response.json();
  const results = Array.isArray(data.results) ? data.results : [];

  return {
    query,
    costDollars: typeof data.costDollars?.total === 'number' ? data.costDollars.total : null,
    results: results.map(r => ({
      title: r.title || r.url,
      url: r.url,
      publishedDate: r.publishedDate || null,
      author: r.author || null,
      highlight: Array.isArray(r.highlights) && r.highlights.length > 0 ? r.highlights[0] : null
    }))
  };
}
