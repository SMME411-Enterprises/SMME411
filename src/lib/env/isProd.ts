// src/lib/env/isProd.ts
//
// Whether this is a production build, read directly off import.meta.env.PROD
// (Vite statically replaces this at build time -- no runtime cost, no eval).
// Several call sites used to hide this exact expression inside
// `new Function('return import.meta.env.PROD')()` solely to dodge a ts-jest
// parse error (ts-jest's CommonJS module target can't parse literal
// `import.meta` syntax) -- but that trick requires the browser's CSP to
// allow 'unsafe-eval', a real XSS-hardening cost paid everywhere just to
// satisfy a test-tooling constraint. jest.config.cjs's moduleNameMapper
// redirects any import of this module to isProd.jest.ts instead, so
// ts-jest never has to parse this file's real import.meta syntax at all.
export const isProd: boolean = !!(import.meta as any)?.env?.PROD;
