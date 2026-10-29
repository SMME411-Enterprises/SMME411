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
      on('before:browser:launch', (browser, launchOptions) => {
        if (browser.family === 'chromium') {
          launchOptions.args.push('--disable-gpu', '--use-gl=swiftshader', '--disable-vulkan');
        }
        return launchOptions;
      });
    },
  },
});
