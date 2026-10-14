// cypress/e2e/verify-business.cy.ts
//
// Public, unauthenticated "Verify Business" certificate lookup
// (src/components/verification/VerifyPage.tsx, backend POST /api/verify).
// Previously untested, and for good reason: the lookup POSTed with no
// CSRF token at all, so the backend's CSRF middleware rejected every
// single request and the page always showed "Invalid or missing CSRF
// token..." as if it were a real result. Separately, the backend had a
// hardcoded bypass that returned a fully fabricated "Gugulethu Spaza
// Traders" SILVER certificate (trust score 785) for any lookup value that
// merely contained "gugulethu", "thokozani", or "smme-ver-2026-001" --
// forgeable by anyone, for any business. Both are fixed; these tests lock
// the honest behavior in.
//
// Every lookup here settles into one of two DOM states: a `.verify-error`
// panel or a `.verify-result` certificate. Asserting on the *settled*
// state (rather than just "body doesn't contain X" from the first render,
// which would trivially pass before the async lookup even resolves) is
// what actually catches a regression.
//
// Generous timeouts throughout: this page's lookup, like HomePortal's,
// makes real Supabase calls that have to genuinely time out over the
// network before falling back to the in-memory mock (backend/shared.js)
// when no Supabase project is configured (e.g. CI's e2e-cypress job --
// see .github/workflows/ci.yml), which is slower there than on a fast
// local connection.
Cypress.on('uncaught:exception', (err) => {
  if (err.message.includes('WebSocket closed without opened')) return false;
});

function visitVerify(id: string) {
  cy.visit(`http://localhost:3000/verify/${id}`, {
    onBeforeLoad(win) {
      win.localStorage.setItem(
        'seen_celebrations_biz_demo_101',
        JSON.stringify(['onboarding_complete', 'trust_500'])
      );
    },
  });
}

// Asserting on a snapshot of the actual rendered text (rather than
// cy.contains(...), whose own timeout message never shows what WAS on
// screen) so a CI-only failure here is diagnosable from the test output
// alone, without needing a screenshot artifact. innerText (not jQuery's
// .text(), which also pulls in invisible <script>/<style> text --
// react-helmet-async's SEO JSON-LD block on this page is several KB of
// exactly that) reflects only what a visitor actually sees rendered.
function expectPageToSettle() {
  cy.get('body', { timeout: 30000 }).should(($body) => {
    const text = ($body[0] as HTMLElement).innerText;
    expect(text, `Page text after 30s was:\n${text.slice(0, 3000)}`).to.include('VERIFY BUSINESS CERTIFICATE');
  });
}

describe('Verify Business certificate lookup', () => {
  it('looks up a nonexistent ID and settles into a real result, never a CSRF or auth error', () => {
    visitVerify(`nonexistent-id-${Date.now()}`);
    expectPageToSettle();

    // Wait for the auto-triggered lookup to actually settle (either
    // outcome is fine -- a nonexistent ID should land on .verify-error).
    cy.get('.verify-error, .verify-result', { timeout: 30000 }).should('be.visible');

    cy.get('body').invoke('text').then((text) => {
      expect(text).to.not.include('CSRF');
      expect(text).to.not.include('Unauthorized: missing bearer token');
    });
  });

  it('never returns the old fabricated "Gugulethu Spaza Traders" result for a magic-word lookup', () => {
    // These substrings used to unconditionally short-circuit the backend
    // lookup with a fake SILVER certificate, regardless of whether a
    // matching business existed. A real database lookup for a random
    // string containing them must come back the same as any other
    // not-found value.
    for (const magicWord of ['gugulethu', 'thokozani', 'smme-ver-2026-001']) {
      visitVerify(`${magicWord}-${Date.now()}`);
      expectPageToSettle();
      cy.get('.verify-error, .verify-result', { timeout: 30000 }).should('be.visible');

      // (The footer's unrelated static "Trust Score: 785" stat means the
      // literal number 785 isn't a reliable signal here -- checking for
      // the fabricated certificate's own name and ID is unambiguous.)
      cy.get('body').invoke('text').then((text) => {
        expect(text).to.not.include('Gugulethu Spaza Traders');
        expect(text).to.not.include('SMME-VER-2026-001');
      });
    }
  });

  it('lets a visitor run a manual lookup by business name', () => {
    cy.visit('http://localhost:3000/verify', {
      onBeforeLoad(win) {
        win.localStorage.setItem(
          'seen_celebrations_biz_demo_101',
          JSON.stringify(['onboarding_complete', 'trust_500'])
        );
      },
    });
    expectPageToSettle();
    cy.get('#tab-btn-biz-name').click();
    cy.get('#certificate-search-text-input').type('A Business That Definitely Does Not Exist Anywhere Ltd');
    cy.get('#btn-trigger-manual-verify').click();

    cy.get('.verify-error, .verify-result', { timeout: 30000 }).should('be.visible');
    cy.get('body').invoke('text').then((text) => {
      expect(text).to.not.include('CSRF');
      expect(text).to.not.include('Unauthorized: missing bearer token');
    });
  });
});
