import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    specPattern: 'cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
    supportFile: false,
    viewportWidth: 1280,
    viewportHeight: 720,
    video: false,
    screenshotOnRunFailure: true,
    setupNodeEvents(on) {
      // e2e-cypress's CI runner has no real GPU: Chrome's logs show a
      // genuine Vulkan instance-creation failure (dawn/native/vulkan/
      // BackendVk.cpp) right as verify-business.cy.ts's AreaChart (recharts,
      // "AUDIT EVENT DISTRIBUTION OVER TIME") first mounts -- the one spec
      // among the five that renders a chart. Force software rendering so
      // Chrome never attempts the broken Vulkan/GPU path in headless CI.
      //
      // The crash came back (2026-11-03) with this fix still in place:
      // --use-gl=swiftshader alone no longer forces software rendering on
      // current Chrome, which routes GL through ANGLE by default -- ANGLE
      // still needs its own backend selected via --use-angle, and without
      // it ANGLE can still probe for a real GPU/Vulkan backend on this
      // GPU-less runner. --disable-vulkan isn't a real Chrome flag (it's
      // silently ignored), so it was never doing anything; --use-angle=
      // swiftshader is what actually pins ANGLE itself to software
      // rendering and is the piece that was missing.
      on('before:browser:launch', (browser, launchOptions) => {
        if (browser.family === 'chromium') {
          launchOptions.args.push('--disable-gpu', '--use-gl=swiftshader', '--use-angle=swiftshader');
        }
        return launchOptions;
      });
    },
  },
});
