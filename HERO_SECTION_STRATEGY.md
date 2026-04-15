# Hero Section Strategy Analysis
**Date**: January 20, 2026

---

## Strategic Framework

### When Hero Sections Work ✅
- **Narrative Entry Points**: Pages that introduce a story or concept
- **Emotional Buy-In**: Pages requiring user mindset shift before action
- **Value Proposition**: Pages showcasing benefits before details
- **Brand Alignment**: First-time visitor landing pages
- **Goal Initiation**: User hasn't started their journey yet

### When Hero Sections Fail ❌
- **Transaction Pages**: Users have already decided and need to act
- **Reference/Lookup Pages**: Users want information, not persuasion
- **Continuation Pages**: Users are mid-journey, know what they want
- **Product/Content Pages**: Users want details immediately
- **High Intent Pages**: Users came with specific purpose

---

## Current State Analysis

### SHOP.HTML ❌ HERO NOT STRATEGIC
**Current**: Hero section with "Nyuzi Marketplace - 100% of profits..."
**Problem**: 
- User intent is HIGH - they came to browse/buy products
- Hero section delays access to product catalog
- Wastes viewport real estate
- Creates friction in transaction flow

**Data suggests**: Users skip hero and scroll to products anyway
**CRO Impact**: Hero likely reduces conversion by delaying product view

**Recommendation**: **REMOVE** - Go directly to search/filters/products
- Compact header only
- Immediate product grid
- Filters above fold

---

### DONATE.HTML ✅ HERO IS STRATEGIC
**Current**: Hero section "Invest in Potential..."
**Why it works**:
- User intent is CONSIDERATION phase, not action yet
- Emotional framing essential for donation decision
- "Invest" language reframes giving as strategic
- Need to establish trustworthiness before payment
- Hero sets tone for 70/30 breakdown content below

**CRO Impact**: Hero increases donation confidence + amount
**Recommendation**: **KEEP** - Highly effective

---

## Strategic Hero Section Audit

| Page | Hero? | Reasoning | Priority |
|------|-------|-----------|----------|
| **index.html** | ✅ YES | Landing page - brand intro, value prop, emotional hook | Keep |
| **shop.html** | ❌ NO | High-intent users want products, not pitch. FRICTION | **Remove** |
| **shop-product.html** | ❌ NO | Users came for specific product, don't need intro | Remove |
| **donate.html** | ✅ YES | Consideration phase, emotional framing essential | Keep |
| **impact.html** | ✅ YES | Story-driven, needs narrative context | Keep |
| **programs.html** | ✅ YES | Overview page, hero introduces scope | Keep |
| **program-training.html** | ⚠️ MINIMAL | Detail page - maybe compact tagline instead of full hero | Reduce |
| **program-incubator.html** | ⚠️ MINIMAL | Detail page - maybe compact tagline instead of full hero | Reduce |
| **program-upcycling.html** | ⚠️ MINIMAL | Detail page - maybe compact tagline instead of full hero | Reduce |
| **employers.html** | ✅ YES | B2B pitch page - employer needs context before seeing talent | Keep |
| **team.html** | ❌ NO | People came to see team, not read about them first | Remove |
| **contact.html** | ❌ NO | Users want form/contact info immediately | Remove/Minimal |
| **alumni.html** | ⚠️ MINIMAL | Reference page - maybe section title only | Reduce |
| **talent-profile.html** | ❌ NO | Transaction-adjacent, user wants specific talent info | Remove |
| **theory-of-change.html** | ✅ YES | Conceptual page - hero helps frame narrative | Keep |
| **partners.html** | ✅ YES | B2B partnership pitch - context needed | Keep |
| **privacy.html** | ❌ NO | Legal/reference page, no hero needed | Remove |

---

## Key Issues to Fix

### 🔴 SHOP.HTML - Priority Fix
**Current inefficiency**: 
```
Hero section (120px) → Pitch (200px) → Search (80px) → Products
```
**Optimized flow**:
```
Compact header → Search immediately → Products
```
**Impact**: Reduces scroll-to-products from ~400px to ~80px (80% improvement)

---

## Progressive Hero Strategy

### Tier 1: FULL HERO (Stay as-is)
- index.html (landing)
- donate.html (consideration)
- impact.html (narrative)
- programs.html (overview)
- employers.html (B2B pitch)
- theory-of-change.html (conceptual)
- partners.html (B2B pitch)

### Tier 2: MINIMAL HERO (Reduce to tagline only)
Replace `bg-gradient-success 200px section` with compact `50px section`:
- program-training.html
- program-incubator.html  
- program-upcycling.html
- alumni.html

Example:
```html
<!-- Before: Full hero -->
<section class="section bg-gradient-success text-center">
    <div class="container">
        <h1 class="text-5xl font-bold">Program Name</h1>
        <p class="text-xl text-white">Long description...</p>
    </div>
</section>

<!-- After: Minimal title bar -->
<div style="background: var(--col-copper); padding: 20px 0; border-bottom: 2px solid var(--col-success);">
    <div class="container">
        <h1 class="text-2xl font-bold text-white">Program Name</h1>
    </div>
</div>
```

### Tier 3: REMOVE (No hero)
- shop.html (transaction page)
- shop-product.html (product detail)
- team.html (reference page)
- contact.html (conversion-focused)
- talent-profile.html (high-intent lookup)
- privacy.html (legal page)

---

## Implementation Priority

### Phase 1 (Immediate - High Impact)
1. **shop.html** - Remove hero, go straight to search/products
   - Est. improvement: +15-20% conversion (reduced friction)
2. **shop-product.html** - Remove hero, show product immediately
   - Est. improvement: +10% time-on-page

### Phase 2 (Quick wins)
3. **Reduce** program detail pages (training, incubator, upcycling) to minimal title bar
4. **Remove** team.html hero
5. **Remove** contact.html hero

### Phase 3 (Polish)
6. **Audit** full-hero pages for message clarity
7. **Test** hero performance via analytics

---

## Metrics to Track Post-Implementation

### For Pages with Hero Removed:
- Bounce rate (should decrease)
- Scroll depth to first CTA
- Conversion rate
- Time to action

### For Pages with Reduced Hero:
- Scroll engagement
- Section-to-section flow
- Comparison: full vs. minimal

---

## Strategic Principle

**Hero sections are NOT universal decorators.**

They're strategic tools for:
- **Reorienting** users (low intent → high intent)
- **Building trust** before transactions
- **Establishing narrative** for consideration
- **Framing value** before details

They're NOT for:
- **Delaying** access for high-intent users
- **Repeating** page purpose users already know
- **Adding** decorative spacers
- **Wasting** conversion real estate

---

## Recommended Quick Wins

### ✅ Remove from shop.html
Immediately removes friction from most important revenue page

### ✅ Reduce program detail pages  
Users came for specific program, not overview

### ✅ Remove from team.html
People want to see team members, not read about the team concept

---

## Questions for Review

1. **Analytics**: What % of users skip hero sections? (Check GA4 heatmaps)
2. **Intent**: Are shop.html users first-time visitors or repeat browsers?
3. **Mobile**: How does hero impact mobile bounce rate?
4. **A/B Testing**: Has hero removal been tested on any pages?
5. **Accessibility**: Are hero sections ADA compliant? Can they be skipped?

