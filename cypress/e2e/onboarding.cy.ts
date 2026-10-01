// cypress/e2e/onboarding.cy.ts
//
// /onboarding (HomePortal's "Quick Onboarding" tab) renders without
// requiring a signed-in session -- there was previously no e2e coverage
// confirming that, or that its milestone checklist actually renders.
// Completing the full wizard (CIPC/SARS submission, trust score, funding
// readiness) requires a real authenticated business and is covered
// separately in payments-banking.cy.ts's gated suite, since those steps
// award real trust points server-side and need a seeded test account.
function visitApp(path: string) {
  cy.visit(`http://localhost:3000${path}`, {
    onBeforeLoad(win) {
      win.localStorage.setItem(
        'seen_celebrations_biz_demo_101',
        JSON.stringify(['onboarding_complete', 'trust_500'])
      );
    },
  });
}

describe('Onboarding hub', () => {
  // HomePortal makes several real Supabase calls before it finishes
  // rendering; with no Supabase project configured (e.g. CI's
  // e2e-cypress job -- see .github/workflows/ci.yml), each one has to
  // genuinely time out over the network before falling back to the
  // in-memory mock (backend/shared.js), which can take significantly
  // longer in CI than on a fast local connection. A generous timeout
  // here reflects that real fallback behavior rather than racing it.
  Cypress.on('uncaught:exception', (err) => {
    if (err.message.includes('WebSocket closed without opened')) return false;
  });

  it('renders the 15-minute onboarding checklist without requiring login', () => {
    visitApp('/onboarding');

    // Asserting on a snapshot of the actual rendered text (rather than
    // cy.contains(...), whose own timeout message never shows what WAS on
    // screen) so a CI-only failure here is diagnosable from the test
    // output alone, without needing a screenshot artifact. innerText (not
    // jQuery's .text(), which also pulls in invisible <script>/<style>
    // text -- react-helmet-async's SEO JSON-LD block on this page is
    // several KB of exactly that) reflects only what a visitor actually
    // sees rendered.
    cy.get('body', { timeout: 30000 }).should(($body) => {
      const text = ($body[0] as HTMLElement).innerText;
      expect(text, `Page text after 30s was:\n${text.slice(0, 3000)}`).to.include('ONBOARDING HUB');
    });
    cy.contains('Get Started in 15 Minutes').should('be.visible');

    // The real milestone ladder -- verifying identity, business details,
    // the Business Passport, Trust Score, and funding readiness check --
    // must all be listed as steps, not a fabricated subset.
    cy.contains('Verify Identity').should('be.visible');
    cy.contains('Get Business Passport').should('be.visible');
    cy.contains('Get Trust Score').should('be.visible');
    cy.contains('Check Funding Readiness').should('be.visible');

    // No session is authenticated -- the header must still show the
    // logged-out Log In / Sign Up controls, not a fabricated signed-in user.
    cy.contains('Log In').should('be.visible');
    cy.contains('Sign Up').should('be.visible');
  });
});
