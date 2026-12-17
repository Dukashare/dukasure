# DUKASURE Interaction System

## Current implementation

The application has a small CSS interaction foundation in `src/styles/index.css`:

- Tactile button hover/press states.
- A frosted floating utility bar with an opaque fallback.
- Skeleton shimmer with a reduced-motion fallback.
- Focus-visible outlines and global reduced-motion handling.
- Short fade/slide/scale animations used by existing UI.

These are source-confirmed; performance and behavior have not been tested in a browser. There is no shared `TiltCard`, `StretchHighlight`, image-mask preview, shared-element transition, or rubber-band carousel component at this time.

## Motion tokens and rules

| Token | Intended use |
|---|---|
| Fast: 150ms | Pressed states, icon cross-fades |
| Standard: 200ms | Tabs, filters, simple surfaces |
| Deliberate: 280ms | Drawers, accordions, contextual expansion |

- Prefer opacity and transform; do not animate layout dimensions when transform can preserve geometry.
- Respect `prefers-reduced-motion`; remove non-essential movement rather than only shortening it.
- Do not apply tilt or blur to payment details, forms, or status-critical content.
- A pulse may only follow a confirmed state transition, never optimistic assumptions about payment or fulfillment.
- Use opaque fallbacks where backdrop filters are unsupported; preserve text contrast.
- Preserve native touch scrolling and provide keyboard alternatives to gesture interactions.

## Planned reusable components

| Component | State | Acceptance condition |
|---|---|---|
| `FrostedSurface` | Not extracted | Shared tokens, contrast checked, opaque fallback |
| `FrostedBottomBar` | Existing CSS only | Reuse existing utility bar without obscuring page content |
| `TactileButton` | Existing class; not a component | Focus, disabled, pressed, and reduced-motion states verified |
| `StretchHighlight` | Not implemented | Moves without layout shift and supports keyboard selection |
| `TiltCard` | Not implemented | Small pointer-only motion; disabled on touch/reduced motion |
| `ImageMaskReveal` | Not implemented | Stable aspect ratio, fallback, no fabricated alternate image |
| `ProductHoverPreview` | Not implemented | Only real secondary media; touch action is explicit |
| `OrganicShimmer` | Basic skeleton CSS exists | Fixed geometry and reduced-motion behavior |
| `JellyReveal` | Not implemented | One-shot reveal; no continuous parallax or scroll hijacking |
| `PulseFeedback` | Not implemented as shared component | Triggered only by confirmed state change |
| `SharedElementTransition` | Not implemented | Preserves routing, focus, back behavior, and reduced-motion fallback |
| `BlurCrossfadeIcon` | Not implemented | Stable icon bounds and readable status |
| `RubberBandCarousel` | Not implemented | Native scroll preserved; keyboard controls available |
| `AnimatedAccordion` | Not implemented as shared component | Correct expanded semantics and focus behavior |
| `ErrorRecoveryPanel` | Existing retry/banner patterns | Preserve form state and state whether a transaction changed |
| `PaymentProgress` | Existing checkout progress UI | Only reflects backend-confirmed state |
| `OrderStatusTransition` | Not implemented | State changes are server-derived |

## Implementation order

1. Standardize existing surfaces, button feedback, skeletons, and reduced-motion behavior.
2. Add focus-managed overlay primitives before shared-element transitions.
3. Add a selected-state highlight for simple tabs/filters.
4. Add pointer tilt and real-image preview only after browser and touch validation.
5. Add shared-element expansion last, with route/back/focus tests.

Advanced motion is intentionally not a launch blocker. Payment integrity, trusted operations, accessibility, and recovery take precedence.
