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

  it('navigates to Municipality OS and verifies main elements', () => {
    // Municipality OS is a routed portal (/municipality), not an in-page tab
    visitApp('/municipality');

    // Verify header and badge presence
    cy.get('.municipality-os').should('be.visible');
    cy.contains('Municipality OS').should('be.visible');
    cy.contains('Active License: R 75,000/year').should('be.visible');

    // Verify stats grid cards are mounted
    cy.get('.stats-grid').within(() => {
      cy.contains('Businesses in Ward').should('be.visible');
      cy.contains('Compliance Rate').should('be.visible');
      cy.contains('Funding Unlocked').should('be.visible');
      cy.contains('Jobs Supported').should('be.visible');
    });

    // Interact with informal business density heatmap zone selector
    cy.get('.business-heatmap').within(() => {
      cy.contains('Informal Business Density Map').should('be.visible');
      cy.get('button').first().click();
    });

    // Check report preview section lists GVA
    cy.get('.report-preview').within(() => {
      cy.contains('Est. Monthly GVA Loop').should('be.visible');
    });

    // Trigger full quarterly report compilation
    cy.contains('Generate Full Economic Report').click();
  });

  it('navigates to White-Label Agency Portal and shows an honest empty state with no partner ID', () => {
    // AgencyPortal.tsx used to default to a fully fabricated agency
    // ("Khanya Development Agency") and seed fake clients/leads (Dube
    // Grocery Mart, Sive's Fruits Stall, referral code "KHANYASME411")
    // regardless of who visited /agency with no ID at all -- this test
    // used to assert on that fabricated data. It now reads the real
    // agency_partners table for whatever ID is in the URL and, with none
    // given, honestly says so instead of a fabricated brand and roster.
    visitApp('/agency');

    cy.get('.agency-portal').should('be.visible');
    cy.contains('No agency partner ID provided').should('be.visible');
  });
});
