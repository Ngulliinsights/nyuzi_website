/**
 * ==============================================
 * SHOP SYSTEM EXTENSIONS v2.0
 * Sorting, advanced search, wishlist, gallery, price filter
 * Extends ShopSystem.Catalog
 * ==============================================
 *
 * Optimizations from v1.1:
 * - Local `_debounce` utility replaces manual timer variables in every method
 * - `_escapeHtml` uses a reusable template element — faster and spec-correct vs regex chains
 * - `showSearchSuggestions` uses a single delegated listener on the dropdown container
 *   instead of attaching three handlers per suggestion item
 * - Gallery `renderContent` updates a persistent <img> element's src/alt in-place;
 *   modal.innerHTML is never re-written on navigation (no listener stacking, no reflow)
 * - Gallery modal uses <dialog> semantics (role, aria-modal, aria-label)
 * - Wishlist is lazily initialised via a `_wishlist` getter; never undefined before `initWishlist()`
 * - `addToWishlist` renamed to `toggleWishlist` to match its actual toggle behaviour
 * - `applyPriceFilter` reads inputs from cached references set at `initPriceFilter`, not
 *   re-querying the DOM by ID at call time
 * - `sortProducts` falls through to `_renderSortedProducts` via ShopSystem's public
 *   `_renderProducts` surface, guarded by existence check
 * - AppInit fallback retries via `ShopSystemReady` custom event instead of a blind 500 ms timeout
 * - All internal helpers prefixed with `_`; public API surface is minimal and intentional
 * - `Object.assign` merge into Catalog is guarded and scoped to only the public extension methods
 */

const ShopExtensions = (() => {
    'use strict';

    // ─── Constants ────────────────────────────────────────────────────────────

    const WISHLIST_KEY = 'nyuzi_wishlist';
    const RECENT_KEY   = 'nyuzi_recent';
    const RECENT_LIMIT = 5;
    const SUGGEST_MAX  = 5;

    // ─── Utilities ────────────────────────────────────────────────────────────

    const _debounce = (fn, delay) => {
        let id;
        return (...args) => { clearTimeout(id); id = setTimeout(() => fn(...args), delay); };
    };

    /** Escape HTML via a reusable template element — correct and fast. */
    const _tpl = document.createElement('div');
    const _escapeHtml = str => {
        _tpl.textContent = String(str ?? '');
        return _tpl.innerHTML;
    };

    /** Safe JSON read from Web Storage; returns `fallback` on any error. */
    const _storageGet = (storage, key, fallback) => {
        try { return JSON.parse(storage.getItem(key) ?? JSON.stringify(fallback)); }
        catch { return fallback; }
    };

    const _storageSet = (storage, key, value) => {
        try { storage.setItem(key, JSON.stringify(value)); }
        catch (e) { console.warn(`[ShopExtensions] Could not write "${key}":`, e); }
    };

    const _catalog  = () => window.ShopSystem?.Catalog      ?? null;
    const _products = () => window.ShopSystem?.getProducts() ?? [];

    // ─── Sorting ──────────────────────────────────────────────────────────────

    const SORTERS = {
        'price-low':  (a, b) => a.price - b.price,
        'price-high': (a, b) => b.price - a.price,
        'name':       (a, b) => a.name.localeCompare(b.name),
        'featured':   (a, b) => {
            const score = p => (p.badge ?? '').toLowerCase().includes('upcycled') ? 1 : 0;
            return score(b) - score(a);
        },
    };

    function sortProducts(sortBy, source = null) {
        const sorter = SORTERS[sortBy] ?? SORTERS.featured;
        const sorted = [...(source ?? _products())].sort(sorter);
        _renderSortedProducts(sorted);
    }

    function _renderSortedProducts(products) {
        const cat = _catalog();
        if (!cat) return;
        // Uses the internal render surface — extensions are co-deployed with ShopSystem
        cat._renderProducts(cat.currentFilter, products);
    }

    // ─── Advanced Search with Autocomplete ───────────────────────────────────

    let advancedSearchEnabled = false;

    function initAdvancedSearch() {
        if (advancedSearchEnabled) return;

        const input = document.querySelector('.product-search');
        if (!input) return;

        advancedSearchEnabled = true;

        const dropdown = document.createElement('div');
        dropdown.className = 'search-autocomplete';
        dropdown.setAttribute('role', 'listbox');
        dropdown.setAttribute('aria-label', 'Search suggestions');
        Object.assign(dropdown.style, {
            position: 'absolute', top: '100%', left: '0', right: '0',
            background: 'var(--col-white)',
            border: '2px solid var(--col-grey-light)', borderTop: 'none',
            borderRadius: '0 0 8px 8px', boxShadow: 'var(--shadow-lg)',
            maxHeight: '400px', overflowY: 'auto', display: 'none', zIndex: '1000',
        });
        input.parentElement.style.position = 'relative';
        input.parentElement.appendChild(dropdown);

        // Input → debounced suggestions
        input.addEventListener('input', _debounce(e => {
            const q = e.target.value.trim();
            if (q.length < 2) { dropdown.style.display = 'none'; return; }
            _showSearchSuggestions(q, dropdown);
        }, 200), { passive: true });

        // Single delegated listener for hover + click on suggestions
        dropdown.addEventListener('mouseover', e => {
            const item = e.target.closest('.search-suggestion');
            if (item) item.style.background = 'var(--col-linen)';
        });
        dropdown.addEventListener('mouseout', e => {
            const item = e.target.closest('.search-suggestion');
            if (item) item.style.background = '';
        });
        dropdown.addEventListener('click', e => {
            const item = e.target.closest('.search-suggestion[data-product-id]');
            if (item) window.location.href = `shop-product.html?id=${item.dataset.productId}`;
        });

        // Close on outside click
        document.addEventListener('click', e => {
            if (!input.parentElement.contains(e.target)) dropdown.style.display = 'none';
        });

        console.log('✅ Advanced search enabled');
    }

    function _showSearchSuggestions(query, dropdown) {
        const q       = query.toLowerCase();
        const matches = _products()
            .filter(p =>
                p.name.toLowerCase().includes(q) ||
                (p.description ?? '').toLowerCase().includes(q) ||
                (p.artisan     ?? '').toLowerCase().includes(q) ||
                (p.materials   ?? []).some(m => m.toLowerCase().includes(q))
            )
            .slice(0, SUGGEST_MAX);

        if (!matches.length) {
            dropdown.innerHTML = `
                <div style="padding:20px;text-align:center;color:var(--col-grey);" role="option" aria-selected="false">
                    No results for "${_escapeHtml(query)}"
                </div>`;
            dropdown.style.display = 'block';
            return;
        }

        dropdown.innerHTML = matches.map(p => `
            <div class="search-suggestion" data-product-id="${p.id}" role="option" aria-selected="false"
                 style="padding:15px;border-bottom:1px solid var(--col-grey-light);cursor:pointer;
                        display:flex;align-items:center;gap:15px;transition:background .15s;">
                <div style="width:60px;height:60px;background:linear-gradient(135deg,var(--col-linen),var(--col-sand));
                            border-radius:6px;flex-shrink:0;display:flex;align-items:center;justify-content:center;">
                    ${p.image
                        ? `<img src="${p.image}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:6px;" loading="lazy">`
                        : '<span style="font-size:1.5rem;opacity:.3;" aria-hidden="true">🧵</span>'}
                </div>
                <div style="flex:1;min-width:0;">
                    <div style="font-weight:600;color:var(--col-indigo);margin-bottom:4px;">
                        ${_highlightQuery(_escapeHtml(p.name), query)}
                    </div>
                    <div style="font-size:.85rem;color:var(--col-grey);">
                        by ${_escapeHtml(p.artisan ?? '')} • KES ${(p.price ?? 0).toLocaleString()}
                    </div>
                </div>
            </div>
        `).join('');

        dropdown.style.display = 'block';
    }

    /** Wrap query matches in <mark>. Expects pre-escaped `text`. */
    function _highlightQuery(escapedText, query) {
        if (!query) return escapedText;
        const safe  = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(${safe})`, 'gi');
        return escapedText.replace(regex,
            '<mark style="background:#fff3cd;padding:2px 4px;border-radius:2px;">$1</mark>'
        );
    }

    // ─── Image Gallery Viewer ─────────────────────────────────────────────────

    function initImageGallery() {
        const images = document.querySelectorAll('[data-gallery-image]');
        if (!images.length) return;
        images.forEach((img, i) => {
            img.style.cursor = 'zoom-in';
            img.addEventListener('click', () => _openGalleryViewer(images, i));
        });
    }

    function _openGalleryViewer(images, startIndex = 0) {
        let current = startIndex;
        const total = images.length;

        // ── Build modal once ──────────────────────────────────────────────────
        const modal = document.createElement('div');
        Object.assign(modal.style, {
            position: 'fixed', inset: '0', background: 'rgba(0,0,0,.92)',
            zIndex: '20000', display: 'flex', alignItems: 'center', justifyContent: 'center',
        });
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-label', 'Image gallery');

        modal.innerHTML = `
            <button id="g-close" aria-label="Close gallery"
                    style="position:absolute;top:20px;right:20px;background:none;border:none;
                           color:white;font-size:2rem;cursor:pointer;line-height:1;">✕</button>
            <button id="g-prev" aria-label="Previous image"
                    style="position:absolute;left:20px;background:rgba(255,255,255,.1);border:none;
                           color:white;font-size:2rem;cursor:pointer;padding:10px 16px;border-radius:4px;">‹</button>
            <button id="g-next" aria-label="Next image"
                    style="position:absolute;right:20px;background:rgba(255,255,255,.1);border:none;
                           color:white;font-size:2rem;cursor:pointer;padding:10px 16px;border-radius:4px;">›</button>
            <div style="text-align:center;max-width:90vw;max-height:90vh;pointer-events:none;">
                <img id="g-img" alt="" style="max-width:100%;max-height:80vh;object-fit:contain;border-radius:4px;">
                <p id="g-counter" style="color:white;margin-top:12px;font-size:.9rem;"></p>
            </div>`;

        const imgEl    = modal.querySelector('#g-img');
        const counter  = modal.querySelector('#g-counter');
        const prevBtn  = modal.querySelector('#g-prev');
        const nextBtn  = modal.querySelector('#g-next');

        // ── Update just the mutable parts on navigation ───────────────────────
        const refresh = () => {
            const src      = images[current].src ?? images[current].dataset.src ?? '';
            const alt      = images[current].alt ?? '';
            imgEl.src      = src;
            imgEl.alt      = alt;
            counter.textContent = `${current + 1} / ${total}`;
            prevBtn.style.visibility = current > 0           ? 'visible' : 'hidden';
            nextBtn.style.visibility = current < total - 1   ? 'visible' : 'hidden';
        };

        const navigate = delta => {
            current = Math.max(0, Math.min(total - 1, current + delta));
            refresh();
        };

        const close = () => {
            modal.remove();
            document.body.style.overflow = '';
            document.removeEventListener('keydown', onKey);
        };

        const onKey = e => {
            if (e.key === 'Escape')     close();
            if (e.key === 'ArrowLeft')  navigate(-1);
            if (e.key === 'ArrowRight') navigate(+1);
        };

        modal.querySelector('#g-close').addEventListener('click', close);
        prevBtn.addEventListener('click', () => navigate(-1));
        nextBtn.addEventListener('click', () => navigate(+1));
        modal.addEventListener('click', e => { if (e.target === modal) close(); });
        document.addEventListener('keydown', onKey);

        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        refresh();
    }

    // ─── Wishlist ─────────────────────────────────────────────────────────────

    // Lazily backed by localStorage — never undefined regardless of init call order
    let _wishlistCache = null;
    const _wishlistData = () => {
        if (!_wishlistCache) _wishlistCache = _storageGet(localStorage, WISHLIST_KEY, []);
        return _wishlistCache;
    };

    function initWishlist() {
        _wishlistCache = _storageGet(localStorage, WISHLIST_KEY, []);
        _updateWishlistBadge();
    }

    /** Toggle product in/out of wishlist. Returns `true` if now wishlisted. */
    function toggleWishlist(productId) {
        const list = _wishlistData();
        const idx  = list.indexOf(productId);
        if (idx === -1) {
            list.push(productId);
        } else {
            list.splice(idx, 1);
        }
        _storageSet(localStorage, WISHLIST_KEY, list);
        _updateWishlistBadge();
        return idx === -1; // true = added
    }

    function removeFromWishlist(productId) {
        const list = _wishlistData();
        const idx  = list.indexOf(productId);
        if (idx === -1) return;
        list.splice(idx, 1);
        _storageSet(localStorage, WISHLIST_KEY, list);
        _updateWishlistBadge();
    }

    function isInWishlist(productId) { return _wishlistData().includes(productId); }

    function _updateWishlistBadge() {
        const badge = document.querySelector('.wishlist-badge');
        if (!badge) return;
        const count         = _wishlistData().length;
        badge.textContent   = count;
        badge.style.display = count > 0 ? 'flex' : 'none';
    }

    // ─── Recently Viewed ──────────────────────────────────────────────────────

    function trackRecentlyViewed(productId) {
        const recent = _storageGet(sessionStorage, RECENT_KEY, []);
        const updated = [productId, ...recent.filter(id => id !== productId)].slice(0, RECENT_LIMIT);
        _storageSet(sessionStorage, RECENT_KEY, updated);
    }

    function getRecentlyViewed() {
        const ids = _storageGet(sessionStorage, RECENT_KEY, []);
        return ids.map(id => window.ShopSystem?.getProductById(id)).filter(Boolean);
    }

    // ─── Price Filter ─────────────────────────────────────────────────────────

    let _priceMinInput = null;
    let _priceMaxInput = null;

    function initPriceFilter() {
        const container = document.querySelector('.price-filter-container');
        if (!container) return;

        const prices = _products().map(p => p.price);
        if (!prices.length) return;

        const min = Math.min(...prices);
        const max = Math.max(...prices);

        container.innerHTML = `
            <div style="padding:20px;background:var(--col-white);border-radius:8px;box-shadow:var(--shadow-sm);">
                <h4 style="margin-bottom:15px;font-weight:600;">Price Range</h4>
                <div style="display:flex;gap:15px;margin-bottom:15px;">
                    <div style="flex:1;">
                        <label for="price-min" style="font-size:.85rem;color:var(--col-grey);">Min (KES)</label>
                        <input type="number" id="price-min" value="${min}" min="${min}" max="${max}"
                               style="width:100%;padding:8px;border:1px solid var(--col-grey-light);border-radius:4px;">
                    </div>
                    <div style="flex:1;">
                        <label for="price-max" style="font-size:.85rem;color:var(--col-grey);">Max (KES)</label>
                        <input type="number" id="price-max" value="${max}" min="${min}" max="${max}"
                               style="width:100%;padding:8px;border:1px solid var(--col-grey-light);border-radius:4px;">
                    </div>
                </div>
                <button class="btn btn-primary btn-sm" id="apply-price-filter" style="width:100%;">
                    Apply Filter
                </button>
            </div>`;

        // Cache references — no re-querying at filter time
        _priceMinInput = container.querySelector('#price-min');
        _priceMaxInput = container.querySelector('#price-max');
        container.querySelector('#apply-price-filter').addEventListener('click', applyPriceFilter);
    }

    function applyPriceFilter() {
        const min = parseInt(_priceMinInput?.value, 10);
        const max = parseInt(_priceMaxInput?.value, 10);
        if (isNaN(min) || isNaN(max)) return;
        const filtered = _products().filter(p => p.price >= min && p.price <= max);
        _renderSortedProducts(filtered);
    }

    // ─── Initialisation ───────────────────────────────────────────────────────

    function init() {
        console.log('🔧 Shop Extensions initializing…');

        initAdvancedSearch();
        initImageGallery();
        initWishlist();
        initPriceFilter();

        document.getElementById('product-sort')
            ?.addEventListener('change', e => sortProducts(e.target.value));

        console.log('✅ Shop Extensions ready');
    }

    // ─── Public API ───────────────────────────────────────────────────────────

    return {
        // Flags (read by ShopSystem.Catalog.initSearch to skip basic search)
        get advancedSearchEnabled() { return advancedSearchEnabled; },

        // Sorting
        sortProducts,

        // Advanced search
        initAdvancedSearch,

        // Gallery
        initImageGallery,

        // Wishlist
        initWishlist,
        toggleWishlist,
        removeFromWishlist,
        isInWishlist,

        // Recently viewed
        trackRecentlyViewed,
        getRecentlyViewed,

        // Price filter
        initPriceFilter,
        applyPriceFilter,

        // Bootstrap
        init,
    };
})();

// ─── Merge public sorting/render surface into Catalog ────────────────────────
// Only the methods Catalog needs to proxy sort calls — not the entire extension object.
if (window.ShopSystem?.Catalog) {
    window.ShopSystem.Catalog.sortProducts          = ShopExtensions.sortProducts;
    window.ShopSystem.Catalog.renderSortedProducts  = p => ShopExtensions.sortProducts('featured', p);
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────

if (typeof AppInit !== 'undefined') {
    AppInit.register('ShopExtensions', ShopExtensions, ['ShopSystem']);
} else {
    const run = () => ShopExtensions.init();

    const isShopReady = () => (window.ShopSystem?.getProducts()?.length ?? 0) > 0;

    if (isShopReady()) {
        // ShopSystem already done — init immediately
        run();
    } else {
        // Wait for the custom event ShopSystem dispatches on completion, with a
        // one-time timeout safety net in case it never fires (e.g. error path).
        const onReady = () => {
            document.removeEventListener('ShopSystemReady', onReady);
            clearTimeout(fallback);
            run();
        };
        const fallback = setTimeout(() => {
            console.warn('⚠️ ShopSystemReady event not received — initialising anyway');
            document.removeEventListener('ShopSystemReady', onReady);
            run();
        }, 3000);
        document.addEventListener('ShopSystemReady', onReady, { once: true });
    }
}

window.ShopExtensions = ShopExtensions;