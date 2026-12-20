// src/lib/env/isProd.jest.ts
//
// Jest-only stand-in for isProd.ts -- see jest.config.cjs's
// moduleNameMapper and isProd.ts's own header comment. Tests run under
// Node via ts-jest, never under Vite, so there is no real import.meta.env;
// NODE_ENV is 'test' here, never 'production', matching the `false`
// every call site's old try/catch fallback already returned in Jest.
export const isProd: boolean = (process.env.NODE_ENV as string) === 'production';
