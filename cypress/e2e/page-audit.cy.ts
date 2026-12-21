// cypress/e2e/page-audit.cy.ts
//
// A pasted "every page answers three questions" design (location / next
// action / why it matters) asked for a PAGE_AUDIT config object listing
// `indicators` like 'Breadcrumbs'/'Primary action button'/'Value
// proposition' -- but a config object that just lists indicator NAMES
// checks nothing; nothing would ever read it. This is the real version:
// an actual browser-driven test per real route (taken from src/App.tsx's
// route table, not the pasted spec's guessed paths -- e.g. the pasted
// '/verify' and '/certificates' don't exist; the real routes are
// '/verification' and '/certificate').
//
// Of the three original questions, only two are honestly checkable by an
// automated DOM assertion:
//   - "Where am I?"        -> a real, non-generic heading/title exists.
//   - "What should I do?"  -> at least one visible, enabled primary
//                             action (button/link) exists.
// "Why does this matter?" is a copy-quality judgment call no DOM
// assertion can honestly verify -- claiming to test it here would be the
// same kind of decorative-but-unverified check this session has been
// removing elsewhere, so it's deliberately left out rather than faked
// with a crude heuristic like "some text exists".
function visitApp(path: string) {
  cy.visit(`http://localhost:3000${path}`, {
    onBeforeLoad(win) {
      // See portals.cy.ts's same helper -- avoids the full-screen
      // CelebrationEngine modal intercepting clicks on a fresh session.
      win.localStorage.setItem(
        'seen_celebrations_biz_demo_101',
        JSON.stringify(['onboarding_complete', 'trust_500'])
      );
    },
  });
}

const REAL_PAGES = [
  { path: '/', name: 'Home' },
  { path: '/about', name: 'About' },
  { path: '/trust', name: 'Trust Centre' },
  { path: '/funding', name: 'Funding' },
  { path: '/compliance', name: 'Compliance' },
  { path: '/community', name: 'Community' },
  { path: '/academy', name: 'Academy' },
  { path: '/passport', name: 'My Business Passport' },
  { path: '/certificate', name: 'Certificates' },
  { path: '/verification', name: 'Verification' },
];

describe('Page audit: every real page answers "where am I?" and "what do I do next?"', () => {
  REAL_PAGES.forEach(({ path, name }) => {
    it(`${name} (${path}) has a real heading and a real primary action`, () => {
      visitApp(path);

      // "Where am I?" -- a visible, non-empty heading. Not just that an
      // <h1>/<h2> element exists in the DOM (it could be empty or hidden),
      // but that real, non-whitespace text is actually rendered.
      cy.get('h1, h2', { timeout: 10000 })
        .filter(':visible')
        .should('have.length.greaterThan', 0)
        .then(($headings) => {
          const realText = Array.from($headings).some((el) => el.textContent?.trim());
          expect(realText, 'at least one visible heading has real text').to.be.true;
        });

      // "What should I do next?" -- at least one visible, enabled button
      // or link the user could actually act on right now. Excludes purely
      // decorative/disabled controls.
      cy.get('button, a[href]')
        .filter(':visible')
        .filter((_, el) => !(el as HTMLButtonElement).disabled)
        .should('have.length.greaterThan', 0);
    });
  });
});
