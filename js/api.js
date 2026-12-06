/**
 * DataService v2.2
 * Unified data-fetching, caching, and rendering module.
 *
 * Changes from v2.1:
 * - Declarative METRIC_CONFIG replaces hardcoded 4-key rendering block
 * - Handler-registry pattern in populateDynamicContent — trivially extensible
 * - Fetch timeout via AbortController (FETCH_TIMEOUT_MS)
 * - Cache entries expire after CACHE_TTL_MS (previously never expired)
 * - prefetch() exposed as a standalone public method
 * - renderError() provides visible in-UI feedback on data failures
 * - renderShimmer() accepts optional height parameter
 * - Numeric parsing in renderMetricCard preserves decimal values
 * - populateDynamicContent() is exported so pages can re-run it post-navigation
 */

const DataService = (() => {
    'use strict';

    // ─── Configuration ────────────────────────────────────────────────────────

    const BASE_URL         = 'data/';
    const CACHE_TTL_MS     = 5 * 60 * 1_000;  // 5 minutes
    const FETCH_TIMEOUT_MS = 8_000;            // 8 seconds

    /**
     * Declarative metric layout. Each entry maps JSON keys → display config.
     * To add, remove, or reorder metrics: edit only this array.
     *
     * @type {Array<{
     *   valueKey:  string,
     *   labelKey:  string,
     *   fallback:  string,
     *   isPercent?: boolean
     * }>}
     */
    const METRIC_CONFIG = [
        { valueKey: 'total_beneficiaries',        labelKey: 'total_beneficiaries_label',    fallback: 'Lives Impacted'      },
        { valueKey: 'women_owned_businesses',      labelKey: 'women_owned_businesses_label', fallback: 'Businesses Started'  },
        { valueKey: 'waste_diverted_tonnes',       labelKey: 'waste_diverted_label',         fallback: 'Tonnes Diverted'     },
        { valueKey: 'gender_income_gap_reduction', labelKey: 'gender_income_gap_label',      fallback: 'Income Gap Reduced', isPercent: true },
    ];

    // ─── Cache ────────────────────────────────────────────────────────────────

    /** @type {Record<string, { data: any, ts: number }>} */
    const cache = {};

    // ─── Data Fetching ────────────────────────────────────────────────────────

    /**
     * Fetch JSON with TTL caching and AbortController timeout.
     * Returns null on any failure — callers decide how to handle absence.
     *
     * @param  {string} endpoint - Filename relative to BASE_URL (e.g. 'metrics.json')
     * @returns {Promise<any|null>}
     */
    async function get(endpoint) {
        const cached = cache[endpoint];
        if (cached && Date.now() - cached.ts < CACHE_TTL_MS) return cached.data;

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

        try {
            const res = await fetch(`${BASE_URL}${endpoint}`, { signal: controller.signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            cache[endpoint] = { data, ts: Date.now() };
            return data;
        } catch (err) {
            const reason = err.name === 'AbortError' ? `timeout (>${FETCH_TIMEOUT_MS}ms)` : err.message;
            console.error(`[DataService] ✗ ${endpoint}: ${reason}`);
            return null;
        } finally {
            clearTimeout(timer);
        }
    }

    /** Evict all cache entries (forces fresh fetches on next access). */
    function clearCache() {
        Object.keys(cache).forEach(k => delete cache[k]);
    }

    // ─── Typed getters ────────────────────────────────────────────────────────

    const getMetrics      = ()      => get('metrics.json');
    const getTalent       = async () => (await get('talent.json'))?.talents           ?? [];
    const getTestimonials = async () => (await get('testimonials.json'))?.testimonials ?? [];
    const getPrograms     = async () => (await get('programs.json'))?.programs        ?? [];

    const getTalentById   = async id => (await getTalent()).find(t => t.id === id)    ?? null;
    const getProgramById  = async id => (await getPrograms()).find(p => p.id === id)  ?? null;

    async function getTestimonialsByContext(context) {
        return (await getTestimonials()).filter(t => t.context === context);
    }

    // ─── Render Helpers ───────────────────────────────────────────────────────

    function renderTalentCard(talent) {
        return `
            <div class="card card-interactive">
                <div style="height:150px;background:var(--col-grey-light);border-radius:4px;margin-bottom:15px;overflow:hidden;">
                    ${talent.image
                        ? `<img src="${talent.image}" alt="${talent.name}" style="width:100%;height:100%;object-fit:cover;" loading="lazy">`
                        : ''}
                </div>
                <h4>${talent.name || 'Unknown'}</h4>
                <p class="text-copper font-semibold">${talent.specialty || 'Artisan'}</p>
                <p style="font-size:.9rem;color:var(--col-grey);">${talent.experience || ''}</p>
                <a href="talent-profile.html?id=${talent.id}" class="btn btn-outline" style="width:100%;margin-top:10px;">View Profile</a>
            </div>`;
    }

    /**
     * Render a metric counter card.
     *
     * @param {string|number} value     - Raw value; may already include '%'
     * @param {string}        label
     * @param {boolean}       [isPercent=false] - Append '%' when not already present
     */
    function renderMetricCard(value, label, isPercent = false) {
        const str         = String(value).trim();
        const hasSuffix   = str.includes('%');
        const showPercent = isPercent || hasSuffix;
        // parseFloat preserves decimals; strip everything except digits and dot first
        const numValue    = parseFloat(str.replace(/[^\d.]/g, '')) || 0;

        return `
            <div class="card" style="text-align:center;">
                <div class="metric-val" data-target="${numValue}"
                     style="font-size:3rem;color:var(--col-copper);font-weight:700;">
                    0${showPercent ? '%' : ''}
                </div>
                <p style="margin:0;">${label}</p>
            </div>`;
    }

    function renderTestimonialQuote(testimonial) {
        const incomeRow = testimonial.income_before
            ? `<p style="margin:10px 0 0;font-size:.85rem;color:var(--col-copper);">
                   Income: ${testimonial.income_before} → ${testimonial.income_after}
               </p>`
            : '';
        return `
            <div class="card bg-sand">
                <blockquote style="font-style:italic;border-left:4px solid var(--col-copper);padding-left:20px;margin:0;">
                    "${testimonial.quote || ''}"
                </blockquote>
                <p style="margin-top:15px;margin-bottom:5px;font-weight:600;">${testimonial.name || 'Anonymous'}</p>
                <p style="margin:0;color:var(--col-grey);font-size:.9rem;">${testimonial.role || ''}</p>
                ${incomeRow}
            </div>`;
    }

    function renderProgramCard(program) {
        const outcomes = (program.outcomes || []).slice(0, 3).map(o => `<li>${o}</li>`).join('');
        return `
            <div class="card">
                <span class="text-copper" style="font-size:.85rem;font-weight:600;">${program.duration || ''}</span>
                <h3>${program.title || 'Program'}</h3>
                <p style="margin-bottom:15px;">${program.tagline || ''}</p>
                <ul style="margin:15px 0;padding-left:20px;list-style:disc;">${outcomes}</ul>
                <p style="color:var(--col-grey);font-size:.9rem;margin-top:15px;">
                    <strong>Cost:</strong> ${program.cost || 'Contact us'}
                </p>
                <a href="#apply" class="btn btn-primary" style="margin-top:15px;width:100%;">Learn More</a>
            </div>`;
    }

    /**
     * @param {number} [count=3]
     * @param {string} [height='200px']
     */
    function renderShimmer(count = 3, height = '200px') {
        return Array.from({ length: count }, () =>
            `<div class="card shimmer" style="min-height:${height};"></div>`
        ).join('');
    }

    /** Inline error message for use inside [data-dynamic] containers. */
    function renderError(message = 'Content unavailable. Please try again later.') {
        return `<p class="text-grey" style="padding:16px;text-align:center;font-size:.9rem;">${message}</p>`;
    }

    // ─── Dynamic Content — Handler Registry ──────────────────────────────────

    /**
     * Registry of [data-dynamic] handlers.
     * To support a new type, add one entry here. populateDynamicContent is untouched.
     *
     * @type {Record<string, (el: HTMLElement) => Promise<void>>}
     */
    const DYNAMIC_HANDLERS = {

        async metrics(el) {
            el.innerHTML = renderShimmer(METRIC_CONFIG.length, '120px');
            const metrics = await getMetrics();
            if (!metrics?.impact) { el.innerHTML = renderError(); return; }
            const { impact } = metrics;
            el.innerHTML = METRIC_CONFIG
                .map(({ valueKey, labelKey, fallback, isPercent }) => {
                    const raw   = impact[valueKey];
                    const label = impact[labelKey] || fallback;
                    return raw != null ? renderMetricCard(raw, label, isPercent) : '';
                })
                .join('');
        },

        async talent(el) {
            el.innerHTML = renderShimmer(3);
            const talents = await getTalent();
            el.innerHTML = talents.length
                ? talents.map(renderTalentCard).join('')
                : renderError('No talent profiles available at this time.');
        },

        async programs(el) {
            el.innerHTML = renderShimmer(3);
            const programs = await getPrograms();
            el.innerHTML = programs.length
                ? programs.map(renderProgramCard).join('')
                : renderError();
        },

        async testimonials(el) {
            const testimonials = await getTestimonials();
            if (testimonials.length) el.innerHTML = testimonials.map(renderTestimonialQuote).join('');
        },

    };

    /**
     * Scan the page for [data-dynamic] elements and populate each one.
     * Containers with an unrecognised type are silently skipped.
     * Individual failures are caught and shown inline — the rest continue.
     *
     * @returns {Promise<void>}
     */
    async function populateDynamicContent() {
        const elements = document.querySelectorAll('[data-dynamic]');
        if (!elements.length) return;

        const tasks = Array.from(elements).map(el => {
            const type    = el.dataset.dynamic;
            const handler = DYNAMIC_HANDLERS[type];
            if (!handler) return Promise.resolve();
            return handler(el).catch(err => {
                console.error(`[DataService] Handler failed for [data-dynamic="${type}"]`, err);
                el.innerHTML = renderError();
            });
        });

        await Promise.allSettled(tasks);
    }

    // ─── Initialization ───────────────────────────────────────────────────────

    /** Pre-warm the cache without touching the DOM. Safe to call early. */
    async function prefetch() {
        await Promise.allSettled([getMetrics(), getTalent(), getTestimonials(), getPrograms()]);
    }

    /** Full lifecycle: pre-fetch all data, then populate every [data-dynamic] on the page. */
    async function init() {
        await prefetch();
        await populateDynamicContent();
    }

    // ─── Public API ───────────────────────────────────────────────────────────

    return {
        // Lifecycle
        init,
        prefetch,
        populateDynamicContent,
        // Fetchers
        get,
        clearCache,
        getMetrics,
        getTalent,
        getTalentById,
        getTestimonials,
        getTestimonialsByContext,
        getPrograms,
        getProgramById,
        // Renderers
        renderTalentCard,
        renderMetricCard,
        renderTestimonialQuote,
        renderProgramCard,
        renderShimmer,
        renderError,
    };
})();

// ─── Backward-compatibility aliases ──────────────────────────────────────────

const API = DataService;

const Render = {
    talentCard:       DataService.renderTalentCard,
    metricCard:       DataService.renderMetricCard,
    testimonialQuote: DataService.renderTestimonialQuote,
    programCard:      DataService.renderProgramCard,
    shimmer:          DataService.renderShimmer,
};

AppInit.register('DataService', DataService);