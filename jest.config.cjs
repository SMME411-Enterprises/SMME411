// Jest configuration for Township Trader OS (SMME411)
module.exports = {
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      tsconfig: {
        module: 'CommonJS',
        moduleResolution: 'node',
        allowJs: true,
        rootDir: '.',
      },
    }],
    '^.+\\.(js|jsx)$': ['ts-jest', {
      tsconfig: {
        module: 'CommonJS',
        moduleResolution: 'node',
        allowJs: true,
        rootDir: '.',
      },
    }],
  },
  transformIgnorePatterns: [
    'node_modules/(?!raw-body/)',
  ],
  moduleNameMapper: {
    '\\.(css|less|sass|scss)$': 'identity-obj-proxy',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^(\\.\\.?/.*)\\.js$': '$1',
  },
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  // CI has run `npm test -- --coverage` for a while, but with no
  // collectCoverageFrom set, Jest only instruments files a test
  // actually imports -- not the whole codebase. That made the reported
  // number (53.94% last checked) almost meaningless: most of this
  // codebase (the bulk of src/components/*.tsx especially) is never
  // imported by any test at all, so it was silently excluded from the
  // denominator entirely rather than counted as 0% covered. Scoping
  // this to the real source tree gives the true number (18.62% last
  // checked) instead.
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    'backend/**/*.js',
    '!src/**/*.d.ts',
    '!src/**/*.test.{ts,tsx}',
    '!src/setupTests.ts',
    '!src/main.tsx',
    '!src/vite-env.d.ts',
    '!backend/**/*.test.js',
  ],
  coverageDirectory: '<rootDir>/coverage',
  // A floor, not a target: locks in the real baseline above (with a
  // small margin for run-to-run variance) so coverage can't quietly
  // regress, the same way scripts/design-system-baseline.json locks in
  // a count rather than demanding it be fixed in one pass. Raise these
  // as real tests get added; a PR that lowers them to pass CI instead
  // of writing tests is the failure mode this exists to catch.
  coverageThreshold: {
    global: {
      statements: 18,
      branches: 12,
      functions: 10,
      lines: 19,
    },
  },
};
