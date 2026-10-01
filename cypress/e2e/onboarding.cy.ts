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
  it('renders the 15-minute onboarding checklist without requiring login', () => {
    visitApp('/onboarding');

    cy.contains('ONBOARDING HUB', { timeout: 10000 }).should('be.visible');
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
