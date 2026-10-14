// cypress/e2e/payments-banking.cy.ts
//
// Real payment capture (Core Commerce POS -> PayFast) and bank account
// linking (backend/routes/banking.js's micro-deposit flow) both require a
// signed-in session tied to a real, owned business row -- there is no
// seeded test account in this repo, and CI's e2e-cypress job gets no
// Supabase credentials at all (see .github/workflows/ci.yml), so a real
// end-to-end run of either flow can't happen there. Rather than leaving
// this gap silently uncovered or faking a login, the smoke test below
// covers what's actually true with zero configuration, and the full flow
// is written out and gated behind E2E_TEST_EMAIL/E2E_TEST_PASSWORD so it
// runs for real wherever those are provided (a staging run, or locally
// against a seeded Supabase project): `CYPRESS_E2E_TEST_EMAIL=... CYPRESS_E2E_TEST_PASSWORD=... npm run test:e2e`.
Cypress.on('uncaught:exception', (err) => {
  if (err.message.includes('WebSocket closed without opened')) return false;
});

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

function loginAsTestTrader(email: string, password: string) {
  visitApp('/');
  cy.contains('Log In', { timeout: 10000 }).click();
  cy.get('#auth-input-email').type(email);
  cy.get('#auth-input-password').type(password);
  cy.get('#auth-submit-trigger').click();
  cy.get('#auth-modal-screen', { timeout: 15000 }).should('not.exist');
}

describe('POS / payments', () => {
  it('renders the POS workspace without requiring login', () => {
    visitApp('/pos');
    // Not 'POS' alone: the page also lists "Commerce & Stock POS" as a
    // hidden <option> in a jump-to-module <select>, which cy.contains
    // matches (as a substring) before the real heading and fails on
    // visibility rather than finding the intended element.
    cy.contains('Platform Modules Ecosystem', { timeout: 30000 }).should('be.visible');
  });

  const email = Cypress.env('E2E_TEST_EMAIL');
  const password = Cypress.env('E2E_TEST_PASSWORD');
  const runGated = Boolean(email && password);

  (runGated ? describe : describe.skip)('authenticated POS sale (requires E2E_TEST_EMAIL/E2E_TEST_PASSWORD)', () => {
    it('captures a sale and reflects it in the ledger', () => {
      loginAsTestTrader(email, password);
      visitApp('/pos');

      cy.contains('Commerce & Stock POS').click();
      cy.get('[data-testid="pos-amount-input"], input[type="number"]').first().type('150');
      cy.contains('button', /charge|complete sale|checkout/i).click();

      // A real sale must show a real, non-fabricated confirmation tied to
      // an actual ledger entry -- never an unconditional "success" state.
      cy.contains(/sale recorded|payment (received|successful)/i, { timeout: 15000 }).should('be.visible');
    });
  });
});

describe('Bank account linking', () => {
  const email = Cypress.env('E2E_TEST_EMAIL');
  const password = Cypress.env('E2E_TEST_PASSWORD');
  const runGated = Boolean(email && password);

  (runGated ? describe : describe.skip)('micro-deposit linking flow (requires E2E_TEST_EMAIL/E2E_TEST_PASSWORD)', () => {
    it('submits bank details and shows a real pending-verification state', () => {
      loginAsTestTrader(email, password);
      visitApp('/trust');

      cy.contains(/link.*bank account/i).click();
      cy.get('input[name="accountNumber"], input[placeholder*="account number" i]').type('1234567890');
      cy.get('input[name="bankName"], select[name="bankName"]').first().type('Capitec', { force: true });
      cy.contains('button', /submit|link account/i).click();

      // Real micro-deposit verification takes 1-2 real business days
      // (supabase/migrations/421_bank_accounts.sql's micro_deposit_1/2
      // columns) -- a legitimate submission must show a real "pending"
      // state, never an instant fabricated "verified" badge.
      cy.contains(/pending verification|micro-deposit/i, { timeout: 15000 }).should('be.visible');
    });
  });
});
