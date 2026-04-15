# Nyuzi Design System - Quick Reference Guide
**Post-Audit Version** | Updated: January 19, 2026

---

## 🎨 Design Tokens (Unified System)

### Timing & Motion
All animations must use these tokens from `style.css:root`:

```css
/* Duration */
--duration-instant: 0.1s;    /* Snappy interactions */
--duration-fast: 0.2s;       /* Button feedback */
--duration-normal: 0.3s;     /* Standard animations */
--duration-slow: 0.6s;       /* Page transitions */
--duration-ambient: 8s;      /* Background effects */

/* Easing */
--ease-standard: cubic-bezier(0.4, 0, 0.2, 1);
--ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);
--ease-decelerate: cubic-bezier(0, 0, 0.2, 1);
--ease-accelerate: cubic-bezier(0.4, 0, 1, 1);
--ease-smooth: cubic-bezier(0.4, 0, 0.6, 1);
```

### Pattern Dimensions
```css
--pattern-xs: 10px;      /* Fine details */
--pattern-sm: 20px;      /* Primary patterns */
--pattern-md: 40px;      /* Secondary patterns */
--pattern-lg: 80px;      /* Large elements */
--pattern-xl: 160px;     /* Backgrounds */
```

### Opacity Levels
```css
--opacity-subtle: 0.02;
--opacity-light: 0.05;
--opacity-medium: 0.1;
--opacity-strong: 0.15;
--opacity-prominent: 0.2;
```

### Colors (All in style.css)
```css
/* Brand */
--col-indigo: #353476;
--col-copper: #D4772B;

/* Extended Palette */
--col-linen: #F5F3F0;
--col-sand: #FAF7F2;
--col-text: #2D3436;
--col-grey: #636E72;
--col-white: #FFFFFF;

/* Semantic */
--col-success: #27AE60;
--col-warning: #F2C94C;
--col-error: #C1255C;
```

---

## ✅ CSS Best Practices

### ✅ DO - Use CSS Variables
```css
/* Good */
transition: opacity var(--duration-normal) var(--ease-standard);
background-size: var(--pattern-sm) var(--pattern-sm);
```

### ❌ DON'T - Hardcode Values
```css
/* Bad */
transition: opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1);
background-size: 20px 20px;
```

### ✅ DO - Use Semantic Timing
```css
/* Good - Fast feedback */
.btn { transition: background var(--duration-fast); }

/* Good - Page transition */
.page-enter { transition: opacity var(--duration-slow); }
```

---

## ✅ JavaScript Best Practices

### ✅ DO - Reference CSS Variables
```javascript
// Good
el.style.transition = `opacity var(--duration-normal) var(--ease-standard)`;
```

### ❌ DON'T - Hardcode Values
```javascript
// Bad
el.style.transition = 'opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
```

### ✅ DO - Use Direct Property Assignment
```javascript
// Good
el.style.opacity = '0';
el.style.transform = 'translateY(30px)';
```

### ❌ DON'T - Use cssText Concatenation
```javascript
// Bad
el.style.cssText += 'opacity: 0;';
```

### ✅ DO - Use setProperty for Variables
```javascript
// Good - Disable animations for reduced-motion
document.documentElement.style.setProperty('--duration-normal', '0s');
```

### ❌ DON'T - Use cssText for Variables
```javascript
// Bad
document.documentElement.style.cssText = '--duration-normal: 0s;';
```

---

## 📦 CSS File Organization

### style.css (Main Design System)
Contains:
- Color palette
- Typography scale
- Spacing system
- Layout utilities
- All timing & easing tokens ⭐
- Component styles (buttons, cards, etc.)
- Responsive breakpoints

### patterns.css (Textile Patterns)
Contains:
- Decorative patterns
- Background effects
- Animated elements
- **Uses variables from style.css** ⭐

**Load Order:** `style.css` → `patterns.css`

---

## 🎯 Component Patterns

### Animated Button
```html
<button class="btn btn-primary">Click Me</button>

<style>
.btn {
    transition: all var(--duration-fast) var(--ease-standard);
}

.btn:hover {
    transform: translateY(-2px);
}
</style>
```

### Card with Hover
```html
<div class="card card-interactive">Content</div>

<style>
.card-interactive {
    transition: all var(--duration-normal) var(--ease-standard);
}

.card-interactive:hover {
    transform: translateY(-8px);
    box-shadow: var(--shadow-lg);
}
</style>
```

### Animated Background
```html
<div class="bg-hero-indigo animated">Hero</div>

<style>
.bg-hero-indigo.animated::before {
    animation: subtleGlow var(--duration-ambient) ease-in-out infinite;
}
</style>
```

---

## ♿ Accessibility Checklist

- [ ] All animations respect `prefers-reduced-motion`
- [ ] Focus states visible on interactive elements
- [ ] Color not used as only indicator
- [ ] Contrast ratios meet WCAG AA
- [ ] Keyboard navigation works
- [ ] Screen reader friendly

### Reduced Motion Support
```javascript
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.style.setProperty('--duration-normal', '0s');
    document.documentElement.style.setProperty('--duration-slow', '0s');
}
```

---

## 🔍 Debugging Tips

### Check if Variables are Available
```javascript
const computed = getComputedStyle(document.documentElement);
console.log(computed.getPropertyValue('--duration-normal')); // Should print " 0.3s"
```

### Monitor Animation Performance
```javascript
// In DevTools Console
document.querySelector('.card-interactive').style.outline = '2px solid red';
// Hover and watch DevTools Performance tab
```

### Verify CSS Variable Usage
```bash
# In terminal, search for hardcoded values
grep -r "0.3s\|300ms" --include="*.css" .
grep -r "cubic-bezier" --include="*.css" . | grep -v "var("
```

---

## 📋 File Checklist for New Features

When adding animations:
- [ ] Use `--duration-*` variables (not hardcoded ms/s)
- [ ] Use `--ease-*` variables (not hardcoded cubic-bezier)
- [ ] Test with `prefers-reduced-motion: reduce`
- [ ] Verify animation in Chrome, Firefox, Safari
- [ ] Check for jank in DevTools Performance

When modifying JavaScript:
- [ ] Replace `style.cssText +=` with direct property assignment
- [ ] Replace hardcoded timing with CSS variables
- [ ] Use `setProperty()` for CSS variable updates
- [ ] Verify focus states work

---

## 🚀 Performance Notes

### GPU Acceleration
Patterns.css includes `will-change` and `transform: translateZ(0)` hints on:
- `.bg-hero-indigo.animated::before`
- `.thread-flow::before`

### No Image Downloads
All patterns use:
- Pure CSS gradients
- SVG data URIs (embedded, not fetched)
- No PNG/JPEG pattern backgrounds

### Browser Caching
CSS variables are:
- Calculated once by browser
- Reused throughout stylesheet
- Faster than repeating values

---

## 📚 Related Files

- **Style Guide:** Not yet created (would be helpful!)
- **Component Library:** Components embedded in HTML/CSS
- **Design Tokens:** All in `style.css:root`
- **Audit Report:** `AUDIT_AND_CONSISTENCY_REPORT.md`

---

## 🤔 FAQ

**Q: Can I use hardcoded animation values?**  
A: No. Always use CSS variables for consistency and easier updates.

**Q: What if I need a custom timing?**  
A: Add it to `style.css:root` and request team review. Don't create local variables.

**Q: How do I support dark mode?**  
A: Add `@media (prefers-color-scheme: dark)` block to update color variables.

**Q: Why are patterns.css variables consolidated?**  
A: Single source of truth prevents conflicts and makes updates easier globally.

**Q: What's the difference between duration values?**  
- `instant` (0.1s): Quick feedback - button clicks, micro-interactions
- `fast` (0.2s): Snappy - button hover, small transitions  
- `normal` (0.3s): Standard - most animations, cards
- `slow` (0.6s): Relaxed - page transitions, hero effects
- `ambient` (8s): Very slow - background loops, subtle effects

---

## 🎓 Learning Resources

- [CSS Custom Properties (MDN)](https://developer.mozilla.org/en-US/docs/Web/CSS/--*)
- [Web Animations Best Practices](https://web.dev/animations/)
- [Easing Functions Visualizer](https://easings.net/)
- [Accessibility - Reduced Motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)

---

**Questions?** Check the `AUDIT_AND_CONSISTENCY_REPORT.md` for detailed technical information.

