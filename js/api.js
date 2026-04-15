/**
 * API / DataService Module v2.1
 * Unified initialization system — data fetching, caching, and rendering
 *
 * Changes from v2.0:
 * - initializeDynamicContent() is no longer a global function
 * - renderMetricCard() percent-detection is robust to pre-stringified values
 * - init() pre-fetches all common datasets in parallel for better perf
 */

const DataService = (() => {
    'use strict';

    const BASE_URL = 'data/';
    const cache = {};

    // ==============================================
    // DATA FETCHING
    // ==============================================

    /**
     * Generic fetch with caching and structured error handling.
     * @param {string} endpoint - JSON filename (e.g. 'metrics.json')
     * @returns {Promise<Object|null>}
     */
    async function get(endpoint) {
        if (cache[endpoint]) {
            console.log(`[API] ✓ Cached: ${endpoint}`);
            return cache[endpoint];
        }
        try {
            const response = await fetch(`${BASE_URL}${endpoint}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            const data = await response.json();
            cache[endpoint] = data;
            console.log(`[API] ✓ Fetched: ${endpoint}`);
            return data;
        } catch (error) {
            console.error(`[API] ✗ ${endpoint}:`, error.message);
            return null;
        }
    }

    /** Clear the in-memory cache (useful in development / testing). */
    function clearCache() {
        Object.keys(cache).forEach(k => delete cache[k]);
        console.log('[API] Cache cleared');
    }

    // --- Typed getters ---

    async function getMetrics()    { return get('metrics.json'); }
    async function getTalent()     { return (await get('talent.json'))?.talents ?? []; }
    async function getTestimonials() { return (await get('testimonials.json'))?.testimonials ?? []; }
    async function getPrograms()   { return (await get('programs.json'))?.programs ?? []; }

    async function getTalentById(id) {
        return (await getTalent()).find(t => t.id === id) ?? null;
    }

    async function getTestimonialsByContext(context) {
        return (await getTestimonials()).filter(t => t.context === context);
    }

    async function getProgramById(id) {
        return (await getPrograms()).find(p => p.id === id) ?? null;
    }

    // ==============================================
    // RENDER HELPERS
    // ==============================================

    function renderTalentCard(talent) {
        return `
            <div class="card card-interactive">
                <div style="height:150px;background:#eee;border-radius:4px;margin-bottom:15px;overflow:hidden;">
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
     * @param {string|number} value - Raw value (may already contain '%')
     * @param {string}        label
     */
    function renderMetricCard(value, label) {
        const strVal    = String(value);
        const isPercent = strVal.includes('%');
        const numValue  = parseInt(strVal.replace(/\D/g, ''), 10) || 0;

        return `
            <div class="card" style="text-align:center;">
                <div class="metric-val" data-target="${numValue}"
                     style="font-size:3rem;color:var(--col-copper);font-weight:700;">
                    0${isPercent ? '%' : ''}
                </div>
                <p style="margin:0;">${label}</p>
            </div>`;
    }

    function renderTestimonialQuote(testimonial) {
        return `
            <div class="card bg-sand">
                <blockquote style="font-style:italic;border-left:4px solid var(--col-copper);padding-left:20px;margin:0;">
                    "${testimonial.quote || ''}"
                </blockquote>
                <p style="margin-top:15px;margin-bottom:5px;font-weight:600;">${testimonial.name || 'Anonymous'}</p>
                <p style="margin:0;color:var(--col-grey);font-size:.9rem;">${testimonial.role || ''}</p>
                ${testimonial.income_before ? `
                    <p style="margin:10px 0 0;font-size:.85rem;color:var(--col-copper);">
                        Income: ${testimonial.income_before} → ${testimonial.income_after}
                    </p>` : ''}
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

    /** Render shimmer placeholder cards while real data loads. */
    function renderShimmer(count = 3) {
        return Array.from({ length: count }, () =>
            `<div class="card shimmer" style="height:200px;"></div>`
        ).join('');
    }

    // ==============================================
    // DYNAMIC CONTENT POPULATION
    // ==============================================

    /**
     * Populate all [data-dynamic] containers on the current page.
     * Runs after DataService.init() inside the AppInit hook — never global.
     */
    async function populateDynamicContent() {
        const tasks = [];

        // Metrics
        const metricsEl = document.querySelector('[data-dynamic="metrics"]');
        if (metricsEl) {
            metricsEl.innerHTML = renderShimmer(4);
            tasks.push(
                getMetrics().then(metrics => {
                    if (!metrics?.impact) return;
                    const { impact } = metrics;
                    metricsEl.innerHTML = [
                        renderMetricCard(impact.total_beneficiaries,            impact.total_beneficiaries_label   || 'Lives Impacted'),
                        renderMetricCard(impact.women_owned_businesses,          impact.women_owned_businesses_label || 'Businesses'),
                        renderMetricCard(impact.waste_diverted_tonnes,           impact.waste_diverted_label         || 'Tonnes Diverted'),
                        renderMetricCard(`${impact.gender_income_gap_reduction}%`, impact.gender_income_gap_label    || 'Income Gap Reduced')
                    ].join('');
                })
            );
        }

        // Talent
        const talentEl = document.querySelector('[data-dynamic="talent"]');
        if (talentEl) {
            talentEl.innerHTML = renderShimmer(3);
            tasks.push(
                getTalent().then(talents => {
                    talentEl.innerHTML = talents.length
                        ? talents.map(renderTalentCard).join('')
                        : '<p>No talent profiles available at this time.</p>';
                })
            );
        }

        // Programs
        const programsEl = document.querySelector('[data-dynamic="programs"]');
        if (programsEl) {
            programsEl.innerHTML = renderShimmer(3);
            tasks.push(
                getPrograms().then(programs => {
                    if (programs.length) programsEl.innerHTML = programs.map(renderProgramCard).join('');
                })
            );
        }

        // Testimonials
        const testimonialsEl = document.querySelector('[data-dynamic="testimonials"]');
        if (testimonialsEl) {
            tasks.push(
                getTestimonials().then(testimonials => {
                    if (testimonials.length) {
                        testimonialsEl.innerHTML = testimonials.map(renderTestimonialQuote).join('');
                    }
                })
            );
        }

        await Promise.allSettled(tasks);
    }

    // ==============================================
    // INITIALIZATION
    // ==============================================

    async function init() {
        console.log('[DataService] Initializing…');
        // Pre-fetch all common datasets in parallel
        await Promise.allSettled([getMetrics(), getTalent(), getTestimonials(), getPrograms()]);
        await populateDynamicContent();
        console.log('[DataService] Ready');
    }

    // ==============================================
    // PUBLIC API
    // ==============================================

    return {
        init,
        get,
        getMetrics,
        getTalent,
        getTalentById,
        getTestimonials,
        getTestimonialsByContext,
        getPrograms,
        getProgramById,
        clearCache,
        renderTalentCard,
        renderMetricCard,
        renderTestimonialQuote,
        renderProgramCard,
        renderShimmer
    };
})();

// Backward-compatibility aliases
const API = DataService;
const Render = {
    talentCard:        DataService.renderTalentCard,
    metricCard:        DataService.renderMetricCard,
    testimonialQuote:  DataService.renderTestimonialQuote,
    programCard:       DataService.renderProgramCard,
    shimmer:           DataService.renderShimmer
};

// Register with AppInit — DataService has no dependencies
AppInit.register('DataService', DataService);