# Theme testing report

**Validation date:** 2026-12-19

## Automated checks

- `npm test`: **10 passed, 0 failed** (existing order-state tests plus theme persistence, fallback, and system-resolution tests).
- `npm run build`: **passed**; TypeScript check and Vite production build completed.
- `git diff --check`: passed.
- Token contrast spot checks: all tested primary, secondary, status-text, and filled-action pairs exceeded 4.5:1; interactive border pairs exceeded 3:1. Values are listed in [theme-design-tokens.md](./theme-design-tokens.md).

The Vite build still reports the pre-existing `INEFFECTIVE_DYNAMIC_IMPORT` warning for `src/lib/api.ts`; it does not fail the build.

## Browser checks

Using the local Vite application:

- The appearance control exposes System, Light, and Dark through an accessible native select.
- Selecting Dark sets the root theme, updates `color-scheme` and browser theme metadata, and persists across reload.
- System selection follows simulated dark and light OS preferences.
- Dark colors were checked on the homepage, sign-in form, cart drawer, and AI assistant. The cart and assistant panels, inputs, and brand actions use their dark tokens.
- Layout was checked at 375, 390, 412, 768, and 1280 CSS pixels. The browser harness applies a 1.25 scale to its viewport input, so inputs were adjusted to achieve those effective CSS widths. At each size, document `scrollWidth` equaled `clientWidth` (no horizontal page overflow); the header and theme control remained visible at mobile widths.

The local API returned 502 for catalogue data during browser checks, so live products, grade details, and order records were not available for visual inspection. Authenticated vendor/operations pages and populated product/order states were not exercised in a browser; they use the same global semantic tokens but still need role-fixture visual QA. A full WCAG 2.2 AA audit, screen-reader test, and exact physical-device checks remain outstanding.

No hydration errors were observed; this application uses React `createRoot` rather than server-side hydration.
