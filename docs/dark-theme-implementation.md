# Global theme implementation

## Architecture

Theme preference is managed by `ThemeProvider` in `src/store/ThemeState.tsx` and exposed through `useTheme()`. It wraps the application once in `src/main.tsx`, so route changes and the AI assistant share the same state.

The supported preferences are `system`, `light`, and `dark`. `src/lib/theme.ts` contains the preference validation, persistence, and system-resolution helpers. The selection is stored under `dukasure-theme-preference`; unavailable or invalid browser storage falls back to the system preference without blocking the interface.

`public/theme-init.js` reads the saved preference synchronously in the document head, before the React bundle renders. It sets `data-theme` and `data-theme-preference` on the root element and updates the browser theme-color metadata. The provider keeps those attributes synchronized and listens for operating-system color-scheme changes while `system` is selected. The script is included in the service-worker app shell.

## Tokens and page coverage

`src/styles/index.css` defines the existing light values and dark equivalents for page, surface, text, border, input, brand, and semantic-status tokens. Tailwind utilities such as `bg-canvas`, `bg-surface`, `text-ink`, and `border-line` continue to be the shared styling API; no page-specific theme system was added.

The root theme therefore covers the public storefront and homepage, catalogue and grade selection, cart and checkout, sign-in, buyer orders, vendor and operations pages, dialogs/drawers, and DUKASURE AI. Product images and illustrations are unchanged. AI uses the application theme and has no separate preference.

The header's 44px appearance control is a native, keyboard-operable select with localized accessible labels for System, Light, and Dark. Its icon reflects the active setting, and the existing header/navigation layout is preserved.

## Interaction and accessibility

- Theme changes use a short color transition that respects `prefers-reduced-motion`.
- Browser-native controls use the matching `color-scheme`; fields, placeholders, checkboxes, and radios use theme-aware colors.
- Interactive outlines use a separate control-border token; focus-visible outlines use the primary text token.
- Success, warning, information, and error states use paired surface/text tokens rather than color alone.
- Light and dark preference values contain no user identity or other personal information.

See [theme-design-tokens.md](./theme-design-tokens.md) for the token values and measured contrast pairs, and [theme-testing-report.md](./theme-testing-report.md) for validation and limitations.
