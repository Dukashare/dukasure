# Theme design tokens

The light values retain DUKASURE's existing navy/orange identity and typography. Dark values use charcoal/slate surfaces and softened equivalents of the existing navy accent; no pure-black page surface, gradient, glow, or product-image overlay is introduced.

| Token | Light | Dark | Intended use |
|---|---|---|---|
| `canvas` | `#f5f6fa` | `#1b1d26` | Page background and subdued panels |
| `surface` | `#ffffff` | `#252832` | Cards, drawers, and dialogs |
| `elevated` | `#ffffff` | `#2b2f3b` | Elevated surfaces |
| `input` | `#ffffff` | `#20232d` | Native form-control backgrounds |
| `ink` | `#25283a` | `#e7e8ee` | Primary text |
| `muted` | `#686c7b` | `#b1b5c3` | Secondary text and placeholders |
| `line` | `#e3e5ed` | `#454a58` | Subtle panel separators |
| `control-line` | `#888c99` | `#747a8a` | Interactive outlines |
| `primary` | `#080b31` | `#b7c0ff` | Brand-colored text, focus, and links |
| `brand` | `#080b31` | `#b7c0ff` | Filled primary actions and selected steps |
| `on-brand` | `#ffffff` | `#181a32` | Text/icons on the brand fill |
| `accent` | `#f39740` | `#f39740` | Existing DUKASURE orange accent |
| `trust` | `#e8eaf5` | `#30364a` | Trust and neutral information surfaces |
| `success` / `success-surface` | `#17613a` / `#e6f4ea` | `#9bddb0` / `#263d33` | Success status |
| `warning` / `warning-surface` | `#805300` / `#fff3da` | `#ffd28b` / `#453922` | Warning and low-stock status |
| `info` / `info-surface` | `#1f4b8e` / `#e7f0ff` | `#a9caff` / `#293a52` | Informational status |
| `alert` / `alert-ink` | `#fce8e5` / `#8f3a32` | `#422b32` / `#f3aaa2` | Error surfaces and text |
| `overlay` | `#080b31` | `#090b18` | Modal and drawer backdrops |

The token names map to Tailwind utilities in `src/styles/index.css`, for example `bg-brand`, `text-on-brand`, and `border-control-line`. `brand` and `on-brand` are paired so filled actions retain readable text in either theme. Product images remain unfiltered.

## Contrast spot checks

Ratios below are calculated from the listed sRGB token pairs using the WCAG relative-luminance formula. Text pairs exceed 4.5:1; control-border pairs exceed 3:1.

| Pair | Light | Dark |
|---|---:|---:|
| Primary text on surface | 14.55:1 | 12.03:1 |
| Secondary text on page background | 4.84:1 | 8.21:1 |
| Primary/brand text on surface | 19.05:1 | 8.40:1 |
| Text on filled brand action | 19.05:1 | 9.73:1 |
| Control border on its adjacent surface | 3.11:1 | 3.65:1 |
| Warning text on warning surface | 6.05:1 | 7.97:1 |
| Success text on success surface | 6.59:1 | 7.43:1 |
| Info text on info surface | 7.46:1 | 6.91:1 |
| Error text on error surface | 6.32:1 | 6.83:1 |

These are token-pair checks, not a substitute for checking every composited state, image, or user-generated string in a browser accessibility audit.
