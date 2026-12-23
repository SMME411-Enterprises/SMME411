// src/lib/env/viteImportMetaEnv.jest.ts
//
// Jest-only stand-in for viteImportMetaEnv.ts -- see jest.config.cjs's
// moduleNameMapper. Tests run under Node via ts-jest, never under Vite,
// so there is no real import.meta.env to return; every call site's old
// try/catch already treated a missing import.meta the same way, by
// falling back to null.
export function getViteImportMetaEnv(): Record<string, any> | null {
  return null;
}
