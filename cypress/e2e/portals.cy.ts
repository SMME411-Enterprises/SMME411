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

  it('navigates to White-Label Agency Portal and tests interactive features', () => {
    // Agency Portal is a routed portal (/agency), not an in-page tab
    visitApp('/agency');

    // Check white-label badge is listed
    cy.get('.agency-portal').should('be.visible');
    cy.contains('Powered by SMME411').should('be.visible');

    // Look up SMME spaza traders in agency CRM search field
    cy.get('input[placeholder="Search SMME..."]').type('Dube');
    cy.get('.client-table').within(() => {
      cy.contains('Dube Grocery Mart').should('be.visible');
    });

    // Clear search and find Sive fruits stall
    cy.get('input[placeholder="Search SMME..."]').clear().type('Sive');
    cy.get('.client-table').within(() => {
      cy.contains("Sive's Fruits Stall").should('be.visible');
    });

    // Verify lead funnel contains registered lead counts
    cy.get('.lead-funnel').within(() => {
      cy.contains('New Leads').should('be.visible');
      cy.contains('Contacted').should('be.visible');
      cy.contains('Converted').should('be.visible');
    });

    // Test copy referral link interaction
    cy.get('.referral-link-box').within(() => {
      cy.get('code').should('include.text', 'KHANYASME411');
      cy.get('button').click();
    });
  });
});
