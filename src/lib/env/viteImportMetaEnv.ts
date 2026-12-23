// src/lib/env/viteImportMetaEnv.ts
//
// Real import.meta.env access for the browser/Vite build -- see
// isProd.ts's header comment for why this exists as its own module
// (several call sites used to reach it via `new Function(...)`, which
// requires the browser's CSP to allow 'unsafe-eval'). jest.config.cjs's
// moduleNameMapper redirects any import of this module to
// viteImportMetaEnv.jest.ts, so ts-jest never has to parse this file's
// real import.meta syntax.
export function getViteImportMetaEnv(): Record<string, any> | null {
  return (import.meta as any)?.env ?? null;
}
