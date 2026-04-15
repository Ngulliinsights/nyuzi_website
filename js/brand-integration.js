/**
 * ==============================================
 * BRAND INTEGRATION UTILITIES v1.1
 * Logo and icon management helpers
 * Registered with the unified AppInit system
 * ==============================================
 *
 * Changes from v1.0:
 * - Removed standalone DOMContentLoaded listener (AppInit handles timing)
 * - Removed CommonJS module.exports (browser-only module)
 * - Registered with AppInit so init order is coordinated
 */

const BrandIntegration = {

    init() {
        this.setupLogoVariants();
        this.setupFavicon();
        this.setupMetaTags();
        this.animateBrandElements();
    },

    // ------------------------------------------------------------------
    // FAVICON & META
    // ------------------------------------------------------------------

    setupFavicon() {
        const head = document.head;

        this._ensureLink(head, 'icon',            { type: 'image/svg+xml', href: 'images/icons/favicon.svg' });
        this._ensureLink(head, 'apple-touch-icon', { href: 'images/icons/favicon.png' });
        this._ensureLink(head, 'manifest',         { href: 'manifest.json' });
    },

    setupMetaTags() {
        const head = document.head;

        this._ensureMeta(head, 'name', 'theme-color',              { content: '#3A4E7A' });
        this._ensureMeta(head, 'name', 'msapplication-config',     { content: 'browserconfig.xml' });
        this._ensureMeta(head, 'name', 'msapplication-TileColor',  { content: '#3A4E7A' });
        this._ensureMeta(head, 'property', 'og:image',             { content: 'images/brand/logo.svg' });
    },

    /** Insert a <link> only if one with the given rel doesn't already exist. */
    _ensureLink(head, rel, attrs) {
        if (document.querySelector(`link[rel="${rel}"]`)) return;
        const el = document.createElement('link');
        el.rel = rel;
        Object.assign(el, attrs);
        head.appendChild(el);
    },

    /** Insert a <meta> only if one with the given name/property doesn't already exist. */
    _ensureMeta(head, attrType, attrValue, attrs) {
        if (document.querySelector(`meta[${attrType}="${attrValue}"]`)) return;
        const el = document.createElement('meta');
        el.setAttribute(attrType, attrValue);
        Object.assign(el, attrs);
        head.appendChild(el);
    },

    // ------------------------------------------------------------------
    // LOGO
    // ------------------------------------------------------------------

    getLogoVariant(context = 'header') {
        const variants = {
            'header':      'images/brand/logo.svg',
            'footer':      'images/icons/mobile_logo.svg',
            'footer-icon': 'images/icons/mobile_logo.svg',
            'mobile':      'images/icons/mobile_2.svg',
            'mobile-nav':  'images/icons/mobile_logo.svg',
            'favicon':     'images/icons/favicon.svg',
            'white':       'images/brand/all_white.svg',
            'social':      'images/brand/UI_OPTIMIZED.png'
        };
        return variants[context] ?? variants['header'];
    },

    setupLogoVariants() {
        document.querySelectorAll('.logo img').forEach(logo => {
            if (!logo.src) logo.src = this.getLogoVariant('header');
            logo.loading  = 'lazy';
            logo.decoding = 'async';
        });

        // Replace data-logo-placeholder elements
        document.querySelectorAll('[data-logo-placeholder]').forEach(el => {
            const ctx = el.getAttribute('data-logo-placeholder');
            el.innerHTML = `<img src="${this.getLogoVariant(ctx)}" alt="Nyuzi za Fursa Logo" class="logo-placeholder" loading="lazy">`;
        });
    },

    createResponsiveLogoContainer({ href = '/', variant = 'header', tracking = false } = {}) {
        const a    = document.createElement('a');
        a.href      = href;
        a.className = 'logo logo-responsive';
        if (tracking) a.dataset.trackingLocation = tracking;

        const img     = document.createElement('img');
        img.src        = this.getLogoVariant(variant);
        img.alt        = 'Nyuzi za Fursa Logo';
        img.loading    = 'lazy';
        img.decoding   = 'async';

        a.appendChild(img);
        return a;
    },

    setupLogoTracking() {
        document.querySelectorAll('.logo').forEach(logo => {
            logo.addEventListener('click', () => {
                if (typeof gtag === 'function') {
                    gtag('event', 'logo_click', {
                        location: logo.dataset.trackingLocation || 'header'
                    });
                }
            });
        });
    },

    // ------------------------------------------------------------------
    // ANIMATIONS
    // ------------------------------------------------------------------

    animateBrandElements() {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(({ isIntersecting, target }) => {
                if (!isIntersecting) return;
                if (target.classList.contains('divider-thread')) target.classList.add('animate');
                if (target.classList.contains('logo'))           target.classList.add('animate-in');
            });
        }, { threshold: 0.1 });

        document.querySelectorAll('.logo, .divider-thread').forEach(el => observer.observe(el));
    },

    injectBrandAccents(container) {
        container.querySelectorAll('[data-accent]').forEach(point => {
            const type = point.getAttribute('data-accent');
            if (type === 'divider-thread') {
                const d = document.createElement('div');
                d.className = 'divider-thread flow';
                point.appendChild(d);
            } else if (type === 'accent-line') {
                const l = document.createElement('div');
                l.className = 'accent-line full';
                point.appendChild(l);
            }
        });
    },

    // ------------------------------------------------------------------
    // COLOR UTILITIES
    // ------------------------------------------------------------------

    initColorSystem() {
        const root = document.documentElement;
        const colors = {
            '--col-indigo':        '#3A4E7A',
            '--col-copper':        '#D4772B',
            '--col-copper-light':  '#E88C45',
            '--col-natural-wood':  '#C8A882',
            '--col-textile-teal':  '#2D9CDB'
        };
        Object.entries(colors).forEach(([k, v]) => {
            if (!root.style.getPropertyValue(k)) root.style.setProperty(k, v);
        });
    },

    updateLogoColor(element) {
        const bgColor = window.getComputedStyle(element).backgroundColor;
        const isDark  = this.isColorDark(bgColor);
        element.classList.toggle('logo-light', isDark);
        element.classList.toggle('logo-dark',  !isDark);
    },

    isColorDark(color) {
        const rgb = color.match(/\d+/g);
        if (!rgb || rgb.length < 3) return false;
        const [r, g, b] = rgb.map(Number);
        return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
    },

    // ------------------------------------------------------------------
    // SVG LOADER
    // ------------------------------------------------------------------

    async getSVGAsset(path, { color, width, height } = {}) {
        try {
            const response = await fetch(path);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const svgText = await response.text();
            const doc     = new DOMParser().parseFromString(svgText, 'image/svg+xml');
            if (color)  doc.querySelectorAll('[fill]').forEach(el => el.setAttribute('fill', color));
            if (width)  doc.documentElement.setAttribute('width',  width);
            if (height) doc.documentElement.setAttribute('height', height);
            return doc.documentElement.outerHTML;
        } catch (error) {
            console.error('[BrandIntegration] SVG load error:', error);
            return null;
        }
    },

    // ------------------------------------------------------------------
    // ICON FACTORY
    // ------------------------------------------------------------------

    createIcon({ type = 'spool', size = 'md', color = 'indigo', animate = false, classes = '' } = {}) {
        const icon = document.createElement('span');
        icon.className = `icon icon-${type} icon-${size} icon-${color} ${classes}`.trim();
        if (animate) icon.classList.add('pulse');
        return icon;
    }
};

// Register with AppInit — no dependencies
AppInit.register('BrandIntegration', BrandIntegration);