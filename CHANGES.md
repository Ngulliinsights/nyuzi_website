# Nyuzi za Fursa: pre-launch refinement

The site is now written for what is true before launch: no graduates, no results, no partners, no testimonials.

## Removed because it was invented or unverifiable
- All outcome numbers (graduates, income change, businesses, waste diverted, completion and placement rates).
- Every testimonial, named graduate, employer quote and donor quote; the fictional "talent profile" page.
- Named partners, funders and the "Cohort 1–7" history; the graduate login portal; live-looking donation progress and named beneficiaries.
- Payment details (the Paybill and bank details were placeholders), placeholder phone and WhatsApp numbers and opening hours.
- The shop's products and prices (nothing exists to sell yet).
- Team biographies (they referenced the invented results). Originals are in `docs/archive/original-pages/`.
- Corrected "Nairobi Industrial Training Authority" to **National** Industrial Training Authority.

## Rewritten honestly
- **Impact**: now "How we will measure impact", the method published in advance, no results.
- **Theory of change**: hypotheses and the open questions that could prove us wrong.
- **Partners, Team, Alumni, Donate, Shop**: short pages that say what is planned and invite contact.
- **Forms** (apply, contact) no longer pretend to send; they open a prepared email to hello@nyuzizafursa.org. Connect a real form service before launch.

## Design
- One design system (`css/nyuzi.css`, `css/pages.css`), logo-derived palette, Fraunces + Outfit self-hosted.
- Shared header/footer: edit `partials/`, run `python3 build.py`.
- Homepage built around the thread motif, dashed until read through.
- A "plain layer" removes template habits: tracked all-caps labels, pill badges, hover lifts, entrance fades, emoji icons, scattered dots and em dashes. Structure and hierarchy are kept.

## Still to confirm before launch
1. The first cohort and the NITA Level 3 arrangement are stated as planned. A "planned arrangement" note sits on the programme pages. Replace it with the real arrangement and dates once confirmed.
2. Whether "KES 0 / free for every artisan" and the 12-week / 6-month structure are the final design.
3. The Gikomba observations in About (e.g. tailors earning KSh 300 a day) and any statement about waste volumes: source them or soften.
4. Real contact details, a real WhatsApp number if wanted, a form backend, privacy policy review (Kenya Data Protection Act).
5. Photography: the hero images look AI-generated (the Gikomba file has a Gemini mark). Replace with real photos or label them as illustrations.
6. Team profiles, once people have agreed to be named.
