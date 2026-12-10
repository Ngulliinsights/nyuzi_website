# Data Architecture Implementation

**Date**: January 19, 2026  
**Status**: ✅ Complete  

## Overview

The website now uses a **data-driven architecture** with a single source of truth for dynamic content. This enables:
- **Easy content updates** without touching HTML
- **Reusable data** across multiple pages
- **Scalability** for adding personas, programs, and talent
- **Separation of concerns** (content vs. markup vs. functionality)

---

## Directory Structure

```
nyuzi_website/
├── data/                          # Single source of truth
│   ├── metrics.json              # Impact dashboard metrics
│   ├── talent.json               # Talent profiles & certifications
│   ├── testimonials.json         # Success stories & quotes
│   ├── personas.json             # User personas & psychology
│   └── programs.json             # Program details & outcomes
├── js/
│   ├── api.js                    # NEW: Data loading & rendering
│   └── script.js                 # Existing functionality
└── [other files]
```

---

## JSON Files Reference

### 1. **metrics.json**
Contains all dashboard metrics and financial data.

**Usage**: `api.getMetrics()`

```json
{
  "impact": {
    "total_beneficiaries": 300,
    "women_owned_businesses": 150,
    "waste_diverted_tonnes": 120,
    "gender_income_gap_reduction": 25
  },
  "financials": {
    "program_delivery": { "percentage": 68 },
    "market_linkage": { "percentage": 20 },
    "admin_overhead": { "percentage": 12 }
  },
  "homepage_metrics": {
    "trained": 145,
    "employed": 87,
    "income_increase": 60,
    "businesses": 50
  }
}
```

### 2. **talent.json**
Contains all talent profiles with verification and contact details.

**Usage**: 
- `api.getTalent()` - All talent
- `api.getTalentById('grace-wanjiru')` - Single profile

**Structure per talent**:
```json
{
  "id": "grace-wanjiru",
  "name": "Grace Wanjiru",
  "specialty": "Women's Wear",
  "title": "NITA Level 3 Certified Tailor",
  "skills": ["Pattern drafting", "Women's garment construction"],
  "verification": {
    "nita_certified": true,
    "completed_training": "November 2024"
  }
}
```

### 3. **testimonials.json**
Success stories, impact quotes, and employer feedback.

**Usage**:
- `api.getTestimonials()` - All testimonials
- `api.getTestimonialsByContext('beneficiary')` - Filtered by type

**Types**: `beneficiary`, `employer`, `donor`, `alumni`

### 4. **personas.json**
User personas with psychology, pain points, and messaging.

**Usage**: `api.getPersona('donor')`

**Available personas**:
- `donor` - Impact investors (Patricia profile)
- `beneficiary` - Aspiring tailors (Amina profile)
- `employer` - Talent scouts (Alex profile)
- `alumni` - Nyuzi graduates (David profile)

**Per persona data**:
```json
{
  "name": "Patricia (Impact Investor)",
  "age_range": "35-65",
  "device": "70% desktop, 30% mobile",
  "pain_points": ["Skeptical of NGOs", "Wants transparency"],
  "conversion_triggers": ["ROI metrics", "Success stories"],
  "key_messaging": "Your investment creates measurable impact"
}
```

### 5. **programs.json**
All program details: NITA Training, Upcycling, Incubator.

**Usage**: `api.getPrograms()`

**Per program**: Title, duration, outcomes, curriculum, cost

---

## API Module (`js/api.js`)

### Core Functions

```javascript
// Fetch functions
API.getMetrics()                          // Get all metrics
API.getTalent()                           // Get all talent
API.getTalentById('id')                   // Get single talent
API.getTestimonials()                     // Get all testimonials
API.getTestimonialsByContext('donor')     // Filter testimonials
API.getPersona('beneficiary')             // Get one persona
API.getPersonas()                         // Get all personas
API.getPrograms()                         // Get all programs
```

### Render Functions

```javascript
// HTML rendering templates
Render.talentCard(talent)                 // Talent card HTML
Render.metricCard(value, label)           // Metric card HTML
Render.testimonialQuote(testimonial)      // Quote card HTML
Render.programCard(program)               // Program card HTML
```

---

## How to Use on Pages

### Method 1: Automatic Rendering (Recommended)

Add `data-dynamic` attributes to containers, api.js handles the rest:

```html
<!-- On impact.html -->
<div class="grid-4" data-dynamic="metrics"></div>

<!-- On employers.html -->
<div class="container grid-4" data-dynamic="talent"></div>

<!-- On programs.html -->
<div class="container grid-3" data-dynamic="programs"></div>

<!-- On any testimonial section -->
<div class="container" data-dynamic="testimonials"></div>
```

**That's it!** The `initializeDynamicContent()` function in api.js automatically fills these containers.

### Method 2: Custom JavaScript

For more control, use the API directly:

```javascript
// Load talent and render custom HTML
const talents = await API.getTalent();
talents.forEach(talent => {
  console.log(`${talent.name}: ${talent.specialty}`);
  // Build custom UI
});

// Get persona for personalized messaging
const donor = await API.getPersona('donor');
document.querySelector('.cta-text').innerText = donor.key_messaging;
```

### Method 3: Data for Analytics/Reporting

```javascript
// Get all metrics for dashboard
const metrics = await API.getMetrics();
console.log(`Total beneficiaries: ${metrics.impact.total_beneficiaries}`);

// Filter testimonials by context
const employerFeedback = await API.getTestimonialsByContext('employer');
// Use for case studies page
```

---

## Adding New Data

### To Add a New Talent Profile:

Edit `data/talent.json`, add to the `talents` array:

```json
{
  "id": "your-id-slug",
  "name": "Full Name",
  "specialty": "Specialty Area",
  "title": "Certification/Title",
  "skills": ["Skill 1", "Skill 2"],
  "verification": {
    "nita_certified": true,
    "completed_training": "Month Year"
  },
  "contact": { "phone": "+254...", "email": "..." },
  "availability": "Full-time / Part-time / Bulk orders"
}
```

**Result**: Automatically appears everywhere using the `api.getTalent()` function.

### To Add a New Testimonial:

Edit `data/testimonials.json`:

```json
{
  "id": "unique-id",
  "name": "Person Name",
  "role": "Their role",
  "quote": "Their quote here",
  "context": "beneficiary|employer|donor|alumni",
  "income_before": "KES X",
  "income_after": "KES Y"
}
```

### To Add a New Program:

Edit `data/programs.json`:

```json
{
  "id": "program-slug",
  "title": "Program Name",
  "duration": "X weeks",
  "outcomes": ["Outcome 1", "Outcome 2"],
  "curriculum_highlights": ["Topic 1", "Topic 2"]
}
```

---

## Benefits Gained

### Before (Hardcoded HTML)
- ❌ Update talent → Edit 5 different files
- ❌ Add persona → Scattered across docs
- ❌ Change metrics → Search & replace
- ❌ Duplicate data across pages

### After (JSON + API)
- ✅ Update talent → Edit one JSON file, updates everywhere
- ✅ All personas in one file → Easy to reference for copy
- ✅ Change metrics → One source of truth
- ✅ No duplication → Single reference

---

## Next Steps (Medium Priority)

### 1. Create Page Structure
Organize HTML into persona-based folders:

```
nyuzi_website/pages/
├── for-donors/
│   ├── why-invest.html
│   ├── financials.html
│   └── donate.html
├── for-beneficiaries/
│   ├── apply.html
│   └── success-stories.html
├── for-employers/
│   ├── talent.html
│   └── hiring-models.html
└── for-alumni/
    ├── community.html
    └── marketplace.html
```

### 2. Create Markdown Documentation
Add `docs/` folder with:
- `DATA_MODEL.md` - This file
- `API_REFERENCE.md` - Detailed API docs
- `PERSONA_GUIDE.md` - How to use personas for messaging

### 3. Set Up Admin Dashboard
Create a simple `admin/` folder with:
- `admin/edit-talent.html` - Form to edit talent.json
- `admin/edit-metrics.html` - Form to update metrics
- (Use `localStorage` or POST endpoint for data persistence)

---

## Troubleshooting

### Data not appearing on page?

1. **Check script inclusion**: Verify `<script src="js/api.js" defer></script>` is in page head
2. **Check data-dynamic attribute**: Ensure element has correct attribute
3. **Check browser console**: Look for fetch errors (Right-click → Inspect → Console)
4. **Verify JSON syntax**: Paste JSON files into [jsonlint.com](https://jsonlint.com) to validate

### Performance notes:

- JSON files load once per page (cached by browser)
- ~30KB total data (negligible impact)
- Async loading with `defer` ensures no blocking
- For production: Consider minifying JSON or combining into single file

---

## File Manifest

| File | Size | Purpose | Last Updated |
|------|------|---------|---|
| `data/metrics.json` | ~500B | Impact metrics | Jan 19, 2026 |
| `data/talent.json` | ~2.5KB | Talent profiles | Jan 19, 2026 |
| `data/testimonials.json` | ~2KB | Success stories | Jan 19, 2026 |
| `data/personas.json` | ~3.5KB | User personas | Jan 19, 2026 |
| `data/programs.json` | ~3KB | Program details | Jan 19, 2026 |
| `js/api.js` | ~8KB | API + Render functions | Jan 19, 2026 |

**Total data payload**: ~19KB (minimal impact)

---

## Questions?

Refer to:
- API functions in `js/api.js` (well-commented)
- Example usage in each HTML file with `data-dynamic` attributes
- Individual JSON files for data structure reference
