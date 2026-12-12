# SMME411 Contribution & Coding Guidelines

Thank you for contributing to **SMME411**. To ensure stability, high visual quality, and reliable execution across the South African spaza and SMME ecosystem, please strictly adhere to the following development conventions.

---

## 1. Code Quality & Standards

### 1.1 TypeScript Type-Safety
- **Named Imports Only:** Avoid object destructuring on imports. Always use named imports at the very top of your files.
- **Enums:** Standard `enum` blocks must be declared explicitly. Do not use `const enum`.
- **Avoid TypeScript Overrides:** Do not use `as any` or `@ts-ignore` comments unless there are third-party library conflicts that are completely unresolvable.

### 1.2 React Hooks & Re-renders
- **Avoid State Overload:** Keep static configurations outside of React component definitions.
- **Strict Dependency Arrays:** Ensure `useEffect` dependency arrays only contain stable variables, avoiding functions, arrays, or objects unless they are heavily memoized using `useCallback` or `useMemo`.
- **Unique HTML IDs:** Every clickable or interactive element (cards, buttons, inputs) should possess a unique `id` attribute to simplify analytical tracking and automated Cypress testing.

---

## 2. Styling & Visual Integrity

- **Tailwind Utility Classes:** All styles must be built using tailwind utilities. Do not write inline `style={{ ... }}` attributes or create custom CSS files outside of `src/index.css`.
- **Contrast & Visibility:** Use high-contrast color choices. Default to the elegant Dark/Slate themes for core dashboard interfaces, keeping backgrounds clean and spacious.
- **No Mock "Tech Slop":** Avoid rendering mock terminal logging, active coordinate telemetry, or unrequested container port indicators. Keep names humble, literal, and useful for business owners.
- **Never fabricate data:** see [`docs/real-vs-demo.md`](./real-vs-demo.md) for the house rule on real vs. demo/simulated features, and the known inventory of each so you don't have to re-derive it.

---

## 3. Pull Request Check List

Before opening a pull request or merging code:

1. **Verify Formatting and Lints:**
   ```bash
   npm run lint
   ```
2. **Execute Full Production Build:**
   ```bash
   npm run build
   ```
3. **Check Route Alignments:** If adding a route in `src/`, verify it is mounted correctly in `/backend/routes/` and complies with rate limiting standards in `server.js`.
