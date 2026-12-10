# Responsive rules: mobile-first is the default

1. **The base styles are the phone layout.** Write the smallest-screen version first, with no media query.
2. **Wider screens add rules with `min-width` only.** There are no `max-width` media queries anywhere in the site's CSS. Do not add any.
3. **Breakpoints in use:** 521px (header logo and gutter), 761px (tablet/desktop spacing, rows and columns), 861px, 901px and 961px (page-specific grid and navigation changes), 1100px (wide layouts). Reuse these before inventing new ones.
4. **Fluid type and space first.** Prefer `clamp()` and the `--step-*` tokens so sizes scale smoothly between breakpoints. Use a breakpoint only when the layout, not the size, must change.
5. **Touch first.** Tap targets are at least 44px, form fields are 16px on phones (iOS does not zoom), and hover effects are optional extras.
6. **Check at 320, 390, 768, 1024 and 1440px.** Nothing may scroll sideways; nothing should need a pinch.
7. **Images:** give every image `width` and `height`, lazy-load below the fold, and keep cutouts inside the safe areas in `CUTOUT_GUIDE.md`.
