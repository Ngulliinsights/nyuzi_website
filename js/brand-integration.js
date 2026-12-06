/**
 * ==============================================
 * BRAND INTEGRATION UTILITIES v1.2
 * Logo and icon management helpers
 * Registered with the unified AppInit system
 * ==============================================
 *
 * Changelog:
 * v1.2 — Lazy observer teardown; memoised logo variants; consolidated
 *         _ensureHeadEl helper; defensive AppInit check; JSDoc throughout.
 * v1.1 — Removed standalone DOMContentLoaded listener (AppInit handles timing)
 *        Removed CommonJS module.exports (browser-only module)
 *        Registered with AppInit so init order is coordinated
 */

/** @type {Record<string, string>} Immutable map of logo context → asset path */
const LOGO_VARIANTS = Object.freeze({
    'header':      'images/brand/logo.svg',
    'footer':      'images/icons/mobile_logo.svg',
    'footer-icon': 'images/icons/mobile_logo.svg',
    'mobile':      'images/icons/mobile_2.svg',
    'mobile-nav':  'images/icons/mobile_logo.svg',
    'favicon':     'images/icons/favicon.svg',
    'white':       'images/brand/all_white.svg',
    'social':      'images/brand/UI_OPTIMIZED.png',
});

/** @type {Record<string, string>} Brand colour tokens */
const BRAND_COLORS = Object.freeze({
    '--col-indigo':       '#3A4E7A',
    '--col-copper':       '#D4772B',
    '--col-copper-light': '#E88C45',
    '--col-natural-wood': '#C8A882',
    '--col-textile-teal': '#2D9CDB',
});

const BrandIntegration = {

    /** @type {IntersectionObserver|null} Reused observer; torn down after all targets animate in. */
    _brandObserver: null,

    // ------------------------------------------------------------------
    // ENTRY POINT
    // ------------------------------------------------------------------

    init() {
        this.initColorSystem();     // tokens first — other steps may depend on them
        this.setupFavicon();
        this.setupMetaTags();
        this.setupLogoVariants();
        this.animateBrandElements();
    },

    // ------------------------------------------------------------------
    // FAVICON & META
    // ------------------------------------------------------------------

    /** Inject favicon and PWA manifest links idempotently. */
    setupFavicon() {
        const { head } = document;
        this._ensureHeadEl(head, 'link', 'rel', 'icon',             { type: 'image/svg+xml', href: 'images/icons/favicon.svg' });
        this._ensureHeadEl(head, 'link', 'rel', 'apple-touch-icon', { href: 'images/icons/favicon.png' });
        this._ensureHeadEl(head, 'link', 'rel', 'manifest',         { href: 'manifest.json' });
    },

    /** Inject theme/OG meta tags idempotently. */
    setupMetaTags() {
        const { head } = document;
        this._ensureHeadEl(head, 'meta', 'name',     'theme-color',             { content: BRAND_COLORS['--col-indigo'] });
        this._ensureHeadEl(head, 'meta', 'name',     'msapplication-config',    { content: 'browserconfig.xml' });
        this._ensureHeadEl(head, 'meta', 'name',     'msapplication-TileColor', { content: BRAND_COLORS['--col-indigo'] });
        this._ensureHeadEl(head, 'meta', 'property', 'og:image',                { content: LOGO_VARIANTS['header'] });
    },

    /**
     * Unified head-element guard.  Creates a <link> or <meta> only when an
     * element with the given attribute/value pair is absent.
     *
     * @param {HTMLHeadElement} head
     * @param {'link'|'meta'}   tag
     * @param {string}          attrName   e.g. 'rel' | 'name' | 'property'
     * @param {string}          attrValue  e.g. 'icon' | 'theme-color'
     * @param {Record<string,string>} props  Additional properties to assign
     */
    _ensureHeadEl(head, tag, attrName, attrValue, props) {
        if (head.querySelector(`${tag}[${attrName}="${attrValue}"]`)) return;
        const el = document.createElement(tag);
        el.setAttribute(attrName, attrValue);
        Object.assign(el, props);
        head.appendChild(el);
    },

    // ------------------------------------------------------------------
    // LOGO
    // ------------------------------------------------------------------

    /**
     * Returns the asset path for the requested logo context.
     * Falls back to 'header' for unknown contexts.
     *
     * @param {string} [context='header']
     * @returns {string}
     */
    getLogoVariant(context = 'header') {
        return LOGO_VARIANTS[context] ?? LOGO_VARIANTS['header'];
    },

    /** Populate existing .logo img elements and [data-logo-placeholder] nodes. */
    setupLogoVariants() {
        document.querySelectorAll('.logo img').forEach(logo => {
            if (!logo.getAttribute('src')) logo.src = this.getLogoVariant('header');
            logo.loading  = 'lazy';
            logo.decoding = 'async';
        });

        document.querySelectorAll('[data-logo-placeholder]').forEach(el => {
            const src = this.getLogoVariant(el.dataset.logoPlaceholder);
            el.innerHTML = `<img src="${src}" alt="Nyuzi za Fursa Logo" class="logo-placeholder" loading="lazy" decoding="async">`;
        });
    },

    /**
     * Builds a fully-formed, accessible responsive logo anchor element.
     *
     * @param {object}  [opts]
     * @param {string}  [opts.href='/']
     * @param {string}  [opts.variant='header']
     * @param {string}  [opts.label='Nyuzi za Fursa — home']
     * @param {string|false} [opts.tracking=false]
     * @returns {HTMLAnchorElement}
     */
    createResponsiveLogoContainer({ href = '/', variant = 'header', label = 'Nyuzi za Fursa — home', tracking = false } = {}) {
        const a = document.createElement('a');
        a.href      = href;
        a.className = 'logo logo-responsive';
        a.setAttribute('aria-label', label);
        if (tracking) a.dataset.trackingLocation = tracking;

        const img    = document.createElement('img');
        img.src      = this.getLogoVariant(variant);
        img.alt      = 'Nyuzi za Fursa Logo';
        img.loading  = 'lazy';
        img.decoding = 'async';

        a.appendChild(img);
        return a;
    },

    /**
     * Attaches a GA4 logo_click event to every .logo element that has a
     * data-tracking-location attribute.
     */
    setupLogoTracking() {
        if (typeof gtag !== 'function') return;

        document.querySelectorAll('.logo[data-tracking-location]').forEach(logo => {
            logo.addEventListener('click', () => {
                gtag('event', 'logo_click', { location: logo.dataset.trackingLocation });
            }, { passive: true });
        });
    },

    // ------------------------------------------------------------------
    // ANIMATIONS
    // ------------------------------------------------------------------

    /**
     * Uses a single IntersectionObserver to trigger CSS animations on
     * .logo and .divider-thread elements.  The observer disconnects itself
     * once every tracked element has animated in.
     */
    animateBrandElements() {
        const targets = [...document.querySelectorAll('.logo, .divider-thread')];
        if (!targets.length) return;

        let remaining = targets.length;

        this._brandObserver = new IntersectionObserver((entries, obs) => {
            entries.forEach(({ isIntersecting, target }) => {
                if (!isIntersecting) return;

                if (target.classList.contains('divider-thread')) target.classList.add('animate');
                if (target.classList.contains('logo'))           target.classList.add('animate-in');

                obs.unobserve(target);
                if (--remaining === 0) {
                    obs.disconnect();
                    this._brandObserver = null;
                }
            });
        }, { threshold: 0.1 });

        targets.forEach(el => this._brandObserver.observe(el));
    },

    /**
     * Inserts decorative brand accent elements at [data-accent] mount points.
     *
     * @param {Element} container  Root element to search within
     */
    injectBrandAccents(container) {
        const ACCENT_MAP = {
            'divider-thread': () => Object.assign(document.createElement('div'), { className: 'divider-thread flow' }),
            'accent-line':    () => Object.assign(document.createElement('div'), { className: 'accent-line full' }),
        };

        container.querySelectorAll('[data-accent]').forEach(point => {
            const factory = ACCENT_MAP[point.dataset.accent];
            if (factory) point.appendChild(factory());
        });
    },

    // ------------------------------------------------------------------
    // COLOR UTILITIES
    // ------------------------------------------------------------------

    /**
     * Writes brand colour tokens to :root only when not already set,
     * preserving any overrides defined in external stylesheets.
     */
    initColorSystem() {
        const { style } = document.documentElement;
        Object.entries(BRAND_COLORS).forEach(([token, value]) => {
            if (!style.getPropertyValue(token)) style.setProperty(token, value);
        });
    },

    /**
     * Toggles .logo-light / .logo-dark on an element based on its
     * computed background luminance.
     *
     * @param {HTMLElement} element
     */
    updateLogoColor(element) {
        const isDark = this._isColorDark(window.getComputedStyle(element).backgroundColor);
        element.classList.toggle('logo-light', isDark);
        element.classList.toggle('logo-dark',  !isDark);
    },

    /**
     * Returns true when the given CSS rgb/rgba colour string is perceptually dark
     * (relative luminance < 0.5 using the BT.601 coefficients).
     *
     * @param {string} color  e.g. 'rgb(58, 78, 122)'
     * @returns {boolean}
     */
    _isColorDark(color) {
        const channels = color.match(/\d+/g);
        if (!channels || channels.length < 3) return false;
        const [r, g, b] = channels.map(Number);
        return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
    },

    // ------------------------------------------------------------------
    // SVG LOADER
    // ------------------------------------------------------------------

    /**
     * Fetches an SVG asset from the given path and optionally patches it.
     *
     * @param {string} path               Asset URL
     * @param {object} [opts]
     * @param {string} [opts.color]       Overrides all [fill] attributes
     * @param {string} [opts.width]       Sets the root <svg> width attribute
     * @param {string} [opts.height]      Sets the root <svg> height attribute
     * @returns {Promise<string|null>}    Serialised SVG markup, or null on error
     */
    async getSVGAsset(path, { color, width, height } = {}) {
        try {
            const res = await fetch(path);
            if (!res.ok) throw new Error(`HTTP ${res.status} for "${path}"`);

            const doc = new DOMParser().parseFromString(await res.text(), 'image/svg+xml');
            const svg = doc.documentElement;

            if (color)  doc.querySelectorAll('[fill]').forEach(el => el.setAttribute('fill', color));
            if (width)  svg.setAttribute('width',  width);
            if (height) svg.setAttribute('height', height);

            return svg.outerHTML;
        } catch (err) {
            console.error('[BrandIntegration] SVG load error:', err);
            return null;
        }
    },

    // ------------------------------------------------------------------
    // ICON FACTORY
    // ------------------------------------------------------------------

    /**
     * Creates a lightweight icon <span> from BEM-style class tokens.
     *
     * @param {object} [opts]
     * @param {string} [opts.type='spool']
     * @param {string} [opts.size='md']       'sm' | 'md' | 'lg'
     * @param {string} [opts.color='indigo']
     * @param {boolean}[opts.animate=false]   Adds .pulse
     * @param {string} [opts.classes='']      Extra classes
     * @returns {HTMLSpanElement}
     */
    createIcon({ type = 'spool', size = 'md', color = 'indigo', animate = false, classes = '' } = {}) {
        const icon = document.createElement('span');
        const base = `icon icon-${type} icon-${size} icon-${color}`;
        icon.className = classes ? `${base} ${classes}` : base;
        if (animate) icon.classList.add('pulse');
        return icon;
    },
};

// ------------------------------------------------------------------
// REGISTRATION
// ------------------------------------------------------------------

if (typeof AppInit !== 'undefined') {
    AppInit.register('BrandIntegration', BrandIntegration);
} else {
    console.warn('[BrandIntegration] AppInit not found — auto-initialising.');
    document.addEventListener('DOMContentLoaded', () => BrandIntegration.init(), { once: true });
}