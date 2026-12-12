import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

// Next.js 16 removed the built-in `next lint` CLI command, so this project
// now runs plain `eslint .` (see package.json's "lint" script). As of this
// eslint-config-next version the package already ships a native ESLint 9
// flat-config array (dist/core-web-vitals.js), not the old "extends"-string
// shareable config -- importing it directly here and spreading it is enough;
// wrapping it in @eslint/eslintrc's FlatCompat (the usual bridge for legacy
// configs) double-wraps an already-flat config and throws a circular-JSON
// error during schema validation.
const eslintConfig = [...nextCoreWebVitals];

export default eslintConfig;
