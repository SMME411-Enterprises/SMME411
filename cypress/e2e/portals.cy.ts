// cypress/e2e/portals.cy.ts

describe('Township Trader OS Municipal & Agency Portals E2E tests', () => {
  beforeEach(() => {
    // Block the app's service worker: it serves cached HTML cache-first, which breaks
    // Cypress's proxied page loads on every visit after the first
    cy.visit('/', {
      onBeforeLoad(win) {
        delete (Object.getPrototypeOf(win.navigator) as { serviceWorker?: unknown }).serviceWorker;
      },
    });
  });

  it('navigates to Municipality OS and verifies main elements', () => {
    // Check main logo or header loading
    cy.contains('Township Trader OS', { timeout: 10000 }).should('be.visible');

    // Click the Municipality OS tab button (scroll the overflowing tab bar to it first)
    cy.get('#tab-btn-municipality-os').scrollIntoView().should('be.visible').click();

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
    // Click the Agency CRM tab button (scroll the overflowing tab bar to it first)
    cy.get('#tab-btn-agency-portal').scrollIntoView().should('be.visible').click();

    // Check white-label badge is listed
    cy.get('.agency-portal').should('be.visible');
    cy.contains('Powered by SMME411').should('be.visible');

    // Look up SME spaza traders in agency CRM search field
    cy.get('input[placeholder="Search SME..."]').type('Dube');
    cy.get('.client-table').within(() => {
      cy.contains('Dube Grocery Mart').should('be.visible');
    });

    // Clear search and find Sive fruits stall
    cy.get('input[placeholder="Search SME..."]').clear().type('Sive');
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
