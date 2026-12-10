# Shop Page Components - Visual Layout Guide

## shop.html - Component Layout

```
┌─────────────────────────────────────────┐
│            HEADER                        │
│  Logo    [Nav Links]  [Donate Button]   │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│    HERO SECTION - Nyuzi Marketplace      │
│  100% of profits return to artisans     │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│         SHOP WITH PURPOSE SECTION        │
│  ┌────────────┐  ┌──────────────────┐   │
│  │   Features │  │  Impact Metrics  │   │
│  │ • Handcraft│  │  70% → Artisan   │   │
│  │ • Sustainab│  │  30% → Training  │   │
│  └────────────┘  └──────────────────┘   │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│        SEARCH & FILTERS SECTION          │
│  ┌──────────────────────────────────┐   │
│  │ 🔍 Search products, artisans...  │   │
│  └──────────────────────────────────┘   │
│                                           │
│  ┌─────────┐ ┌─────────┐ ... [Sort ▼]   │
│  │  All    │ │  Bags   │                 │
│  │ Products│ │ & Totes │                 │
│  └─────────┘ └─────────┘                 │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│       PRODUCTS GRID (3 COLUMNS)          │
│  ┌────────┐  ┌────────┐  ┌────────┐    │
│  │Product │  │Product │  │Product │    │
│  │  Card  │  │  Card  │  │  Card  │    │
│  │[Details│  │[Details│  │[Details│    │
│  │        │  │        │  │        │    │
│  │[  👀   │  │[  👀   │  │[  👀   │    │
│  │ View ] │  │ View ] │  │ View ] │    │
│  └────────┘  └────────┘  └────────┘    │
│  ┌────────┐  ┌────────┐  ┌────────┐    │
│  │Product │  │Product │  │Product │    │
│  │  Card  │  │  Card  │  │  Card  │    │
│  └────────┘  └────────┘  └────────┘    │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│     FEATURED COLLECTIONS SECTION         │
│  ┌─────────────────┐ ┌────────────────┐ │
│  │  Gikomba        │ │ Bespoke        │ │
│  │  Upcycled       │ │ Corporate      │ │
│  │  Collections    │ │ Collections    │ │
│  └─────────────────┘ └────────────────┘ │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│    CUSTOM ORDERS SECTION                 │
│  ┌─────────────────────────────────────┐ │
│  │  Custom Orders Welcome              │ │
│  │  • Corporate uniforms               │ │
│  │  • Event merchandise                │ │
│  │  • Custom sizing                    │ │
│  │  [Request Custom Quote Button]      │ │
│  └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│            FOOTER                        │
│  [Links]  [Contact]  [Legal]            │
│         © 2026 Nyuzi za Fursa           │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│    FIXED BOTTOM COMPONENTS               │
│  ┌───────────────────────────┐          │
│  │ 💬 WhatsApp FAB           │          │
│  │ (bottom right)            │          │
│  └───────────────────────────┘          │
│                                          │
│  ┌───────────────────────────┐          │
│  │ ↑  Back to Top Button     │          │
│  │ (appears on scroll > 300px│          │
│  │  bottom right)            │          │
│  └───────────────────────────┘          │
│                                          │
│  ┌───────────────────────────────────┐  │
│  │ Compare Products:                 │  │
│  │ [Product 1] [Product 2] ...      │  │
│  │ [Compare Now] [Clear]            │  │
│  │ (slides up from bottom when      │  │
│  │  products are selected)           │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘

MODALS (Hidden, appear on demand):
┌─────────────────────────────────────────┐
│           QUICK VIEW MODAL               │
│  ┌────────────────────────────────────┐ │
│  │  ✕ [close button]                 │ │
│  │  ┌─────────┐  ┌────────────────┐  │ │
│  │  │  Image  │  │ Badge          │  │ │
│  │  │ Area    │  │ Product Name   │  │ │
│  │  │  🧵     │  │ by Artisan     │  │ │
│  │  │         │  │ Description    │  │ │
│  │  └─────────┘  │                │  │ │
│  │               │ KES Price      │  │ │
│  │               │ [View Details] │  │ │
│  │               │ [Add to Cart]  │  │ │
│  │               └────────────────┘  │ │
│  └────────────────────────────────────┘ │
│ (Dark overlay background)                │
└─────────────────────────────────────────┘
```

---

## shop-product.html - Component Layout

```
┌─────────────────────────────────────────┐
│            HEADER                        │
│  Logo    [Nav Links]  [Donate Button]   │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│    BREADCRUMB NAVIGATION                 │
│  Home › Shop › Upcycled Denim Tote      │
│  (dynamic product name)                 │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│   HERO SECTION - Product Title           │
│     Upcycled Denim Tote                 │
│   Handcrafted by Gikomba Cohort         │
│       [Badge: Sustainable Craft]        │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│       PRODUCT DETAILS SECTION            │
│  ┌─────────────┐  ┌────────────────────┐│
│  │   Image     │  │ KES 1,500          ││
│  │   Placeholder│  │ Description        ││
│  │     🧵      │  │ text                ││
│  │             │  │ Artisan: Name      ││
│  │             │  │ [Badge: Upcycled]  ││
│  │             │  │ [Add to Cart Btn]  ││
│  │             │  │ [Back to Shop Btn] ││
│  └─────────────┘  └────────────────────┘│
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│            FOOTER                        │
│  [Links]  [Contact]  [Legal]            │
│         © 2026 Nyuzi za Fursa           │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│    FIXED BOTTOM COMPONENTS               │
│  ┌───────────────────────────┐          │
│  │ 💬 WhatsApp FAB           │          │
│  │ (bottom right)            │          │
│  └───────────────────────────┘          │
│                                          │
│  ┌───────────────────────────┐          │
│  │ ↑  Back to Top Button     │          │
│  │ (appears on scroll > 300px│          │
│  │  bottom right)            │          │
│  └───────────────────────────┘          │
└─────────────────────────────────────────┘
```

---

## Component Details

### 1. Search Bar
```
Position: Above filter buttons
Width: Max 500px (responsive)
Content: Text input with placeholder
Icon: 🔍 magnifying glass
Interaction: Focuses on click, shows suggestions
```

### 2. Filter Buttons
```
Position: Horizontal row above products
Items: All, Bags, Accessories, Home, Upcycled
Active State: Blue (btn-primary)
Inactive State: Light (btn-outline)
```

### 3. Sort Dropdown
```
Position: Right side, aligned with filters
Options: Featured, Price↓, Price↑, Name
Icon: Down arrow (custom)
Responsive: Full width on mobile
```

### 4. Product Grid
```
Desktop: 3 columns
Tablet: 2 columns
Mobile: 1 column
Cards: Image, badge, name, artisan, price, CTA
```

### 5. Quick View Button
```
Located: On each product card
Action: Opens modal overlay
Content: Product preview with details
```

### 6. Quick View Modal
```
Position: Center screen overlay
Size: Max 900px width, 90vh height
Content: Two column layout (image + details)
Close: X button, click outside (optional)
```

### 7. Comparison Bar
```
Position: Fixed bottom (slides up)
Visibility: Only when items added
Content: Product chips with remove buttons
Actions: Compare Now, Clear All
```

### 8. Back to Top Button
```
Position: Fixed bottom right
Visibility: Shows at scroll > 300px
Icon: ↑ up arrow
Size: 50x50px (45x45px mobile)
Interaction: Smooth scroll to top
```

### 9. Breadcrumb (Product Page)
```
Position: Below header, above hero
Format: Home › Shop › Product Name
Styling: Light background, copper accent
Interaction: Links to parent pages
```

---

## Responsive Breakpoints

### Desktop (1200px+)
- 3 column product grid
- Side-by-side search and sort
- Full width modals centered
- Navigation visible

### Tablet (768px - 1199px)
- 2 column product grid
- Stacked filter/sort layout
- Full width modals
- Optimized touch targets

### Mobile (< 768px)
- 1 column product grid
- Full width sort dropdown
- Simplified layouts
- Large touch targets
- Bottom bar stacking

---

## Z-Index Hierarchy

```
998  - Back to top button
999  - Comparison bar
9999 - Comparison bar (higher state)
10000 - Quick view modal
100000 - Gallery viewer (when applicable)
```

---

## Color Usage

| Component | Color | Hex |
|-----------|-------|-----|
| Primary Buttons | Copper | #d47729 |
| Secondary | Indigo | #3a4e7a |
| Success Badge | Green | #4caf50 |
| Background | Linen | #f5f3f0 |
| Text | Grey | #4a5568 |
| Light Text | Grey Light | #cbd5e0 |
| Borders | Grey Light | #cbd5e0 |

---

## Animation Flow

```
User Action → Event Listener → Function Call → DOM Update → CSS Animation → Visual Effect

Search Input → debounce → showSearchSuggestions → dropdown.innerHTML → slideDown animation
Sort Change → change event → sortProducts → renderProducts → grid animation
Quick View Click → showQuickView → modal.innerHTML → slideInUp animation
Comparison Add → addToComparison → updateComparisonBar → slideUp animation
Scroll → scroll event → toggle visibility → smooth opacity change
```

---

## Accessibility Features

✓ **Keyboard Navigation:** All interactive elements accessible
✓ **Screen Readers:** Proper ARIA labels and semantic HTML
✓ **Focus Management:** Visible focus states
✓ **Color Contrast:** WCAG AA compliant
✓ **Touch Targets:** 44px minimum size on mobile
✓ **Skip Links:** Skip to main content available
✓ **Semantic HTML:** Proper heading hierarchy

---

**Last Updated:** January 20, 2026
**Version:** 1.0 Complete
