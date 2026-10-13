// cypress/e2e/portals.cy.ts

// App.tsx mounts <CelebrationEngine businessId="biz_demo_101" />, which shows
// a full-screen "Trust Score 500" / "Onboarding Complete" modal on any
// session that hasn't seen it yet (tracked in localStorage). Cypress 13 runs
// with test isolation on by default, clearing storage before every `it()`,
// so without this every visit would hit a fresh, screen-blocking modal that
// intercepts all subsequent clicks. Real returning users only see it once;
// this seeds the same "already seen" state their browser would have.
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

describe('SMME411 Portals E2E tests', () => {
  beforeEach(() => {
    visitApp('/');
  });

  it('displays correct brand name', () => {
    // Check for SMME411 brand (rendered by the header logo, LogoSMME411 withText)
    cy.contains('SMME411', { timeout: 10000 }).should('be.visible');
    cy.contains('Township Trader OS').should('not.exist');
  });

  it('navigates to Municipality OS and shows a sign-in gate for anonymous visitors', () => {
    // Municipality OS is a routed portal (/municipality), not an in-page tab.
    // /municipality/* is now wrapped in RequireSignedIn (municipal/admin
    // role only), so an anonymous visit no longer reaches .municipality-os
    // at all -- it used to render the dashboard (with fabricated heatmap/
    // license-fee/GVA figures) to anyone, signed in or not.
    visitApp('/municipality');

    cy.contains('Municipal Sign-In Required').should('be.visible');
    cy.contains('Go to Sign In').should('be.visible');
  });

  it('navigates to the Agency Portal and shows a sign-in gate for anonymous visitors', () => {
    // AgencyPortal.tsx used to default to a fully fabricated agency
    // ("Khanya Development Agency") and seed fake clients/leads (Dube
    // Grocery Mart, Sive's Fruits Stall, referral code "KHANYASME411")
    // regardless of who visited /agency with no ID at all, and the route
    // itself was completely unauthenticated -- any signed-in user could
    // read another partner's data via /agency/:agencyId. /agency* is now
    // wrapped in RequireSignedIn (agency/admin role only, the same
    // pattern as /municipality above), so an anonymous visit no longer
    // reaches .agency-portal at all -- a real agency partner's own
    // dashboard lives behind GET /partners/me once an admin links their
    // account (435_agency_partner_accounts.sql).
    visitApp('/agency');

    cy.contains('Agency Sign-In Required').should('be.visible');
    cy.contains('Go to Sign In').should('be.visible');
  });
});
