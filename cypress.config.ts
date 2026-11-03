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
      // The crash came back (2026-11-03) with this fix still in place, and
      // persisted after also adding --use-angle=swiftshader (that attempt's
      // theory was wrong: the next CI run's stack trace pinned the crash to
      // dawn/native/vulkan/BackendVk.cpp -- Chrome's WebGPU (Dawn) backend,
      // a separate subsystem from the WebGL/ANGLE path --use-gl and
      // --use-angle control. Dawn can be invoked by Chrome's own GPU-
      // accelerated compositor/Skia Graphite path on a sufficiently complex
      // page, not just by explicit WebGPU API usage. --disable-vulkan
      // isn't a real Chrome flag (silently ignored). --disable-features=
      // Vulkan is the feature-flag level switch that actually stops Dawn
      // (and anything else) from attempting a Vulkan backend at all.
      on('before:browser:launch', (browser, launchOptions) => {
        if (browser.family === 'chromium') {
          launchOptions.args.push(
            '--disable-gpu',
            '--use-gl=swiftshader',
            '--use-angle=swiftshader',
            '--disable-features=Vulkan'
          );
        }
        return launchOptions;
      });
    },
  },
});
