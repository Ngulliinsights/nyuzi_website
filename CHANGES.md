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

## Forms: real, one setting
`js/config.js` holds `formEndpoint`. Paste the URL from a form service (Formspree, Web3Forms, Getform) and the apply and contact forms POST JSON to it, with a visible error if it fails. While it is empty they open a prepared email instead. Tested with a mock endpoint.

## Imagery
All hero and track images are labelled as illustrations (captions, alt text and a footer line). Swap in real photographs when you have them, then remove the labels.

## Type and tone
Heavy page titles, light large section heads, sturdy sub-heads, small sans h4; italics are lightest. Section bands use a tonal indigo ramp (`--nz-indigo-50` to `-700`) instead of flat white and grey.

## Still to confirm before launch
1. The first cohort and the NITA Level 3 arrangement are stated as planned. A "planned arrangement" note sits on the programme pages. Replace it with the real arrangement and dates once confirmed.
2. Whether "KES 0 / free for every artisan" and the 12-week / 6-month structure are the final design.
3. The Gikomba observations in About (e.g. tailors earning KSh 300 a day) and any statement about waste volumes: source them or soften.
4. Real contact details and WhatsApp number (added later), a form-service URL in `js/config.js`, privacy policy review (Kenya Data Protection Act).
5. Photography: labelled as illustration for now; replace with real photographs later.
6. Team profiles, to be added later once people have agreed to be named.

## Colour and cutouts (latest)
- Palette is a six-step tonal ramp in the logo's indigo, structured like the reference you supplied (near-black to pale tint, plus a slate): ink `#0F0F2A`, `#17173F`, deep `#26255A`, logo `#353476`, mid `#8E8DC4`, tint `#C7C6E4` / `#E2E2F1` / `#EFEFF8`. Copper `#B8653E` stays the single contrast. Tokens are at the top of `css/nyuzi.css`.
- Homepage images use garment-derived cutouts (armhole curve, pinking-shear edge, folded corner) via CSS masks in `css/home.css`.
- Indigo-dye (shibori ring) texture on dark bands, at low opacity. Cutouts are applied only to floating images (homepage); full-bleed panels on inner pages keep their edges.
- Employers page: every placement, assessment, background-check and support statement is worded as a plan ("planned", "we plan to").
- Cutouts are now tailoring symbols with meanings: bodice pattern piece (hero, with grainline arrow), thread spool (training), four-hole button (incubator), pinked patch (upcycling). Also built and unused: tape-measure banner and needle portrait. Rules and photographer brief in `docs/CUTOUT_GUIDE.md`.
- Header logo: `images/brand/logo-header.svg` changes colour only (deeper ink, slightly deeper copper spool), with the original stroke weight, shown at 152px on a near-opaque header. The header keeps its copper stitch rule and copper nav indicators. The original `logo.svg` is untouched.

## Mobile-first pass
- Phones (under 520px) get a compact logo: the spool mark cropped from your logo on its own (`images/brand/spool-mark.svg`), with the name kept in the link's accessible label. The full script logo returns above 520px.
- Tested at 360px and 320px: no sideways scrolling or script errors on any page; tap targets raised to about 44px (buttons, nav, footer links, social icons); form fields at 16px so iPhones do not zoom; hero buttons stack full width; section spacing tightened; long pages skip off-screen rendering work.
- Fixed a real bug: the mobile menu was clipped to the header's height because the header's blur effect trapped it. The blur is removed.

## Mobile-first, for real
- The CSS is now mobile-first throughout: base styles are the phone layout and larger screens add `min-width` rules. There are zero `max-width` media queries left (`docs/RESPONSIVE_RULES.md` records the rule).
- Method: the shared files (`nyuzi.css`, `home.css`, `pages.css`) were rewritten by hand in mobile-first order. The older per-page stylesheets and inline styles were inverted by a script that worked out each selector's value at every width, then checked against screenshots of all 17 pages at 320, 390, 768, 1024 and 1440px.
- Result: desktop and tablet widths match the previous version within text rounding. On phones, the plain pages are now 70 to 170px shorter because the intended smaller phone headings now apply (a later stylesheet was overriding them before).
- Removed the over-broad tap-target rules and the `content-visibility` setting, which made some phone pages report the wrong height. Tap targets remain 44px or more on every page tested at 320px.
- Fixed a 24px sideways overflow on the homepage at 320px (the tape figures now wrap on phones).
- Unused stylesheets from the old pages were deleted.

## Nav thread
- Nav highlights are stitching: on hover or keyboard focus, running stitches sew in left to right with a needle-eye ring leading. The current page keeps a solid copper thread ending in the ring (the same ring that leads the homepage scroll thread). In the mobile menu the current item's divider becomes a solid thread with the ring. Touch devices skip the hover animation; reduced-motion users get it without the movement.

- Phone header: the spool stands alone (no wordmark), slightly larger, leaving the bar uncrowded.
