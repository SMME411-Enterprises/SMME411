// cypress/e2e/auth.cy.ts
//
// There was previously zero e2e coverage for authentication at all. These
// tests exercise the real AuthModal + AuthContext code paths (login,
// signup, forgot password) rather than mocking them, but deliberately
// avoid asserting on one exact backend outcome: whether Supabase is
// configured varies between CI (no secrets injected into the e2e-cypress
// job -- see .github/workflows/ci.yml) and a real deployment, and
// AuthContext.ts returns a different, equally real error message for each
// ("Sign-in requires a configured Supabase project." vs "Invalid email or
// password."). What must hold in every environment is: the form validates
// input, an unsuccessful attempt surfaces a real error and never silently
// "succeeds" into an authenticated session, and switching modes/flows
// works.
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

describe('Authentication', () => {
  beforeEach(() => {
    visitApp('/');
  });

  it('opens the login modal and rejects an empty submission via required fields', () => {
    cy.contains('Log In', { timeout: 10000 }).click();
    cy.get('#auth-modal-screen').should('be.visible');
    cy.contains('#auth-modal-card', 'Log In').should('be.visible');

    // Browser-native required-field validation should block submission --
    // the modal must still be open and no request should have fired.
    cy.get('#auth-submit-trigger').click();
    cy.get('#auth-input-email:invalid').should('exist');
    cy.get('#auth-modal-screen').should('be.visible');
  });

  it('shows a real error and stays logged out on an invalid login attempt', () => {
    cy.contains('Log In').click();
    cy.get('#auth-input-email').type(`nonexistent-${Date.now()}@smme411-e2e-test.co.za`);
    cy.get('#auth-input-password').type('clearly-wrong-password-123');
    cy.get('#auth-submit-trigger').click();

    // Whatever the exact backend message, a failed attempt must render
    // some visible error text and must NOT close the modal (which only
    // happens on a successful or pending-confirmation result).
    cy.get('#auth-modal-card', { timeout: 10000 }).within(() => {
      cy.get('.text-rose-300, [class*="rose"]').should('be.visible').and('not.be.empty');
    });
    cy.get('#auth-modal-screen').should('be.visible');

    // The header must still show logged-out state -- a real session was
    // never established.
    cy.get('#close-auth-modal').click();
    cy.contains('Log In').should('be.visible');
  });

  it('switches to signup mode and shows the extra business fields', () => {
    cy.contains('Log In').click();
    // Scoped to the modal card: the header's own "Sign Up" / "Log In"
    // buttons share near-identical, case-insensitively-matching text and
    // sit underneath the modal overlay in the DOM.
    cy.get('#auth-modal-card').contains('button', 'Sign up').click();
    cy.contains('#auth-modal-card', 'Create Your Account').should('be.visible');
    cy.get('#auth-input-owner').should('be.visible');
    cy.get('#auth-input-biz').should('be.visible');
    cy.get('#auth-input-industry').should('be.visible');

    // New accounts always start as a standard trader -- no role picker.
    cy.contains('Investor, municipal, and admin access are granted separately').should('be.visible');

    cy.get('#auth-modal-card').contains('button', 'Log in').click();
    cy.contains('#auth-modal-card', 'Log In').should('be.visible');
  });

  it('runs the forgot-password flow and reports a real outcome', () => {
    cy.contains('Log In').click();
    cy.get('#auth-modal-card').contains('button', 'Forgot password?').click();
    cy.contains('#auth-modal-card', 'Reset Password').should('be.visible');

    cy.get('#auth-input-reset-email').type(`reset-test-${Date.now()}@smme411-e2e-test.co.za`);
    cy.get('#auth-modal-card').contains('button', 'Send Reset Link').click();

    // Either a generic "if an account exists" confirmation (real Supabase
    // configured) or an honest "requires a configured Supabase project"
    // error (no backend configured, e.g. in CI) -- never a silent no-op.
    cy.get('#auth-modal-card', { timeout: 10000 }).invoke('text').should((text) => {
      expect(
        text.includes('password reset link has been sent') ||
        text.includes('configured Supabase project') ||
        text.includes('Could not send reset email')
      ).to.eq(true);
    });
  });
});
