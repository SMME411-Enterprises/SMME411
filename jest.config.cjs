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
  // Floor, not a target: measured actual coverage at the time this was
  // added was statements 51.49%, branches 36.25%, functions 43.48%,
  // lines 53.66% (`npx jest --coverage`, 712/712 tests passing) -- these
  // thresholds sit a few points below that so normal fluctuation doesn't
  // flake CI, while still catching a real regression. Raise them as
  // coverage genuinely improves; don't lower them to make a failing run
  // pass.
  coverageThreshold: {
    global: {
      statements: 45,
      branches: 30,
      functions: 38,
      lines: 48,
    },
  },
};
