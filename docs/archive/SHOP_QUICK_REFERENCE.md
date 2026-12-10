# Nyuzi Shop Components - Quick Reference Guide

## Files Modified

| File | Changes | Status |
|------|---------|--------|
| `shop.html` | Added search, sort, modals, comparison, back-to-top | ✅ Updated |
| `shop-product.html` | Added breadcrumbs, back-to-top, proper structure | ✅ Reformatted |
| `css/shop.css` | New animations, responsive styles | ✅ Created |

---

## Component Quick Links

### Search Bar
- **File:** `shop.html` line ~110
- **Class:** `.product-search`
- **Triggers:** `ShopExtensions.showSearchSuggestions()`

### Sort Dropdown
- **File:** `shop.html` line ~135
- **ID:** `product-sort`
- **Event:** `change` listener
- **Handler:** `ShopSystem.Catalog.sortProducts()`

### Quick View Modal
- **File:** `shop.html` line ~220
- **ID:** `quick-view-modal`
- **Function:** `showQuickView(productId)`
- **Content ID:** `quick-view-content`

### Comparison Bar
- **File:** `shop.html` line ~260
- **ID:** `comparison-bar`
- **Items Container:** `comparison-items`
- **Functions:** `addToComparison()`, `removeFromComparison()`, `compareProducts()`

### Back to Top Button
- **File:** Both files
- **ID:** `back-to-top`
- **Visibility:** Toggles on scroll > 300px
- **Action:** `window.scrollTo({top: 0, behavior: 'smooth'})`

### Breadcrumb
- **File:** `shop-product.html` line ~50
- **Current Name:** `.current-product-name`
- **Updated by:** JavaScript at bottom

---

## CSS Classes

```css
.product-search          /* Search input styling */
.sort-dropdown          /* Dropdown styling */
.search-autocomplete    /* Autocomplete menu */
.search-suggestion      /* Individual suggestions */
.filter-btn            /* Filter button styling */
.skeleton-image        /* Loading shimmer effect */
.skeleton-text         /* Text skeleton effect */
.product-card          /* Card hover effects */
```

---

## JavaScript Functions

### Public Functions (Can be called globally)

```javascript
showQuickView(productId)           // Opens quick view modal
addToComparison(productId)         // Adds product to comparison
removeFromComparison(productId)    // Removes from comparison
updateComparisonBar()              // Updates comparison display
compareProducts()                  // Shows comparison
clearComparison()                  // Clears all comparisons
addToCart(productId, name, price)  // Cart functionality
```

### Events Handled

```javascript
.product-search          // input - triggers search
.sort-dropdown          // change - triggers sort
.filter-btn             // click - filters products
#back-to-top            // click - scroll to top
#back-to-top            // mouseenter/mouseleave - hover effects
document                // scroll - show/hide back-to-top
```

---

## Data Flow

```
User Input (Search/Sort/Filter)
    ↓
ShopSystem/ShopExtensions
    ↓
Product Data
    ↓
DOM Update (renderProducts)
    ↓
CSS Animations
    ↓
Visual Display
```

---

## Key Interactions

### Search
1. User types in search box
2. Debounce timer starts (300ms default)
3. ShopExtensions finds matches
4. Suggestions appear
5. Click suggestion → navigate to product

### Sort
1. User selects sort option
2. Change event fires
3. ShopSystem.Catalog.sortProducts() called
4. Products reordered
5. Grid updates with animation

### Filter
1. User clicks filter button
2. Active state updates
3. ShopSystem.Catalog.renderProducts(filter) called
4. Filtered products display
5. Grid animates

### Quick View
1. Click quick view on product
2. showQuickView() retrieves product data
3. Modal content populates
4. Modal displays with animation
5. Can add to cart or view details

### Comparison
1. Click add to comparison
2. addToComparison() adds product ID
3. updateComparisonBar() shows bar
4. Bar slides in from bottom
5. Can compare or clear

---

## Color Variables Used

```css
--col-copper           /* Primary brand color */
--col-indigo           /* Secondary brand color */
--col-linen            /* Light background */
--col-sand             /* Neutral accent */
--col-grey             /* Text color */
--col-grey-light       /* Light text/borders */
--col-success          /* Success badge color */
```

---

## Responsive Breakpoints

```css
768px   /* Tablet/Mobile */
1200px  /* Desktop/Tablet */
640px   /* Small mobile */
```

---

## Animation Timings

```css
0.2s  /* Quick interactions (hovers, button presses) */
0.3s  /* Smooth transitions (modals, bars) */
1.5s  /* Shimmer loading effect */
```

---

## Common Tasks

### How to add a new sort option:
1. Add `<option>` to `#product-sort` select
2. Add case in `ShopSystem.Catalog.sortProducts()` switch
3. Test with products

### How to modify search suggestions:
1. Edit `.showSearchSuggestions()` in `shop_system_extensions.js`
2. Change limit: `.slice(0, 5)` default
3. Modify highlight styling

### How to change comparison limit:
1. Find `comparisonList.length >= 3`
2. Change number as needed
3. Update alert message

### How to modify back-to-top trigger:
1. Find `window.scrollY > 300`
2. Change 300 to desired pixels
3. Test scroll behavior

---

## Known Limitations & Notes

⚠️ Quick view requires `ShopSystem` to be loaded
⚠️ Comparison is session-only (resets on page reload)
⚠️ Search is case-insensitive (intentional)
⚠️ Sort dropdown uses custom styling (not native select)
⚠️ Modals use position: fixed (can be affected by transforms)

---

## Performance Tips

✓ Search uses debounce to reduce calculations
✓ CSS animations use GPU acceleration
✓ Event listeners use optional chaining (?.)
✓ Modals only populate on demand
✓ No unnecessary DOM queries

---

## Accessibility Notes

✓ All buttons have aria-label attributes
✓ Semantic HTML structure maintained
✓ Focus states visible
✓ Keyboard navigation supported
✓ Color not the only differentiator
✓ Images have alt text alternatives

---

## Debugging Tips

### Search not working?
- Check ShopExtensions is loaded
- Verify ShopSystem.getProductById() works
- Check console for errors

### Sort not updating?
- Ensure ShopSystem.Catalog.sortProducts() is defined
- Check dropdown value is being captured
- Verify product data exists

### Modal not displaying?
- Check element ID: `quick-view-modal`
- Verify ShopSystem product exists
- Check z-index conflicts

### Back to top button not showing?
- Verify scroll event listener is active
- Check scroll position > 300px
- Verify button ID matches

---

**Last Updated:** 2026-01-20
**For Support:** Check SHOP_ENHANCEMENTS_SUMMARY.md for full documentation
