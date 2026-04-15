/**
 * ==============================================
 * SHOP SYSTEM EXTENSIONS v1.1
 * Sorting, advanced search, wishlist, gallery, price filter
 * Extends ShopSystem.Catalog
 * ==============================================
 *
 * Changes from v1.0:
 * - sortProducts 'featured' case: null-guards product.badge before calling .toLowerCase()
 * - highlightQuery: escapes regex special characters before constructing RegExp (XSS/crash fix)
 * - initWishlist / addToWishlist / removeFromWishlist: localStorage wrapped in try-catch
 *   (fails silently in private browsing / restricted environments)
 * - initAdvancedSearch: checks advancedSearchEnabled flag before setting up duplicate listeners
 * - openGalleryViewer: manages a single reusable keydown handler instead of stacking listeners
 */

const ShopExtensions = {
    advancedSearchEnabled: false,

    // ------------------------------------------------------------------
    // SORTING
    // ------------------------------------------------------------------

    sortProducts(sortBy, products = null) {
        const catalog = window.ShopSystem?.Catalog;
        if (!catalog) return;

        const source = products ?? window.ShopSystem.getProducts();

        const sorted = (() => {
            switch (sortBy) {
                case 'price-low':
                    return [...source].sort((a, b) => a.price - b.price);

                case 'price-high':
                    return [...source].sort((a, b) => b.price - a.price);

                case 'name':
                    return [...source].sort((a, b) => a.name.localeCompare(b.name));

                case 'featured':
                default:
                    // Prioritise upcycled products; badge may be null/undefined
                    return [...source].sort((a, b) => {
                        const aU = (a.badge ?? '').toLowerCase().includes('upcycled') ? 1 : 0;
                        const bU = (b.badge ?? '').toLowerCase().includes('upcycled') ? 1 : 0;
                        return bU - aU;
                    });
            }
        })();

        this.renderSortedProducts(sorted);
    },

    renderSortedProducts(products) {
        const catalog = window.ShopSystem?.Catalog;
        if (!catalog) return;
        catalog.renderProducts(catalog.currentFilter, products);
    },

    // ------------------------------------------------------------------
    // ADVANCED SEARCH WITH AUTOCOMPLETE
    // ------------------------------------------------------------------

    initAdvancedSearch() {
        if (this.advancedSearchEnabled) return;

        const searchInput = document.querySelector('.product-search');
        if (!searchInput) return;

        this.advancedSearchEnabled = true;

        // Create autocomplete dropdown
        const dropdown = document.createElement('div');
        dropdown.className = 'search-autocomplete';
        dropdown.style.cssText = `
            position:absolute;top:100%;left:0;right:0;
            background:var(--col-white);
            border:2px solid var(--col-grey-light);border-top:none;
            border-radius:0 0 8px 8px;box-shadow:var(--shadow-lg);
            max-height:400px;overflow-y:auto;display:none;z-index:1000;`;
        searchInput.parentElement.style.position = 'relative';
        searchInput.parentElement.appendChild(dropdown);

        let timer;
        searchInput.addEventListener('input', e => {
            clearTimeout(timer);
            const q = e.target.value.trim();
            if (q.length < 2) { dropdown.style.display = 'none'; return; }
            timer = setTimeout(() => this.showSearchSuggestions(q, dropdown), 200);
        }, { passive: true });

        document.addEventListener('click', e => {
            if (!searchInput.parentElement.contains(e.target)) {
                dropdown.style.display = 'none';
            }
        });

        console.log('✅ Advanced search enabled');
    },

    showSearchSuggestions(query, dropdown) {
        const q       = query.toLowerCase();
        const matches = (window.ShopSystem?.getProducts() ?? [])
            .filter(p =>
                p.name.toLowerCase().includes(q) ||
                (p.description ?? '').toLowerCase().includes(q) ||
                (p.artisan     ?? '').toLowerCase().includes(q) ||
                (p.materials   ?? []).some(m => m.toLowerCase().includes(q))
            )
            .slice(0, 5);

        if (!matches.length) {
            dropdown.innerHTML = `
                <div style="padding:20px;text-align:center;color:var(--col-grey);">
                    No results for "${this._escapeHtml(query)}"
                </div>`;
            dropdown.style.display = 'block';
            return;
        }

        dropdown.innerHTML = matches.map(p => `
            <div class="search-suggestion" data-product-id="${p.id}"
                 style="padding:15px;border-bottom:1px solid var(--col-grey-light);cursor:pointer;
                        display:flex;align-items:center;gap:15px;transition:background .2s;">
                <div style="width:60px;height:60px;background:linear-gradient(135deg,var(--col-linen),var(--col-sand));
                            border-radius:6px;flex-shrink:0;display:flex;align-items:center;justify-content:center;">
                    ${p.image
                        ? `<img src="${p.image}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:6px;" loading="lazy">`
                        : '<span style="font-size:1.5rem;opacity:.3;">🧵</span>'}
                </div>
                <div style="flex:1;min-width:0;">
                    <div style="font-weight:600;color:var(--col-indigo);margin-bottom:4px;">
                        ${this.highlightQuery(this._escapeHtml(p.name), query)}
                    </div>
                    <div style="font-size:.85rem;color:var(--col-grey);">
                        by ${this._escapeHtml(p.artisan ?? '')} • KES ${(p.price ?? 0).toLocaleString()}
                    </div>
                </div>
            </div>
        `).join('');

        dropdown.style.display = 'block';

        dropdown.querySelectorAll('.search-suggestion').forEach(item => {
            item.addEventListener('mouseenter', function () { this.style.background = 'var(--col-linen)'; });
            item.addEventListener('mouseleave', function () { this.style.background = ''; });
            item.addEventListener('click', () => {
                window.location.href = `shop-product.html?id=${item.dataset.productId}`;
            });
        });
    },

    /**
     * Wrap matching text in a <mark> tag.
     * IMPORTANT: call _escapeHtml on `text` before passing here.
     */
    highlightQuery(escapedText, query) {
        if (!query) return escapedText;
        // Escape regex special characters to prevent ReDoS / broken regex
        const safe  = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(${safe})`, 'gi');
        return escapedText.replace(regex,
            '<mark style="background:#fff3cd;padding:2px 4px;border-radius:2px;">$1</mark>'
        );
    },

    /** Safely escape HTML to prevent XSS in rendered strings. */
    _escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },

    // ------------------------------------------------------------------
    // IMAGE GALLERY VIEWER
    // ------------------------------------------------------------------

    initImageGallery() {
        const images = document.querySelectorAll('[data-gallery-image]');
        if (!images.length) return;
        images.forEach((img, i) => {
            img.style.cursor = 'zoom-in';
            img.addEventListener('click', () => this.openGalleryViewer(images, i));
        });
    },

    openGalleryViewer(images, startIndex = 0) {
        let current = startIndex;

        const modal = document.createElement('div');
        modal.style.cssText = `
            position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:20000;
            display:flex;align-items:center;justify-content:center;`;

        const close = () => {
            modal.remove();
            document.body.style.overflow = '';
            document.removeEventListener('keydown', onKey);
        };

        const navigate = delta => {
            current = Math.max(0, Math.min(images.length - 1, current + delta));
            renderContent();
        };

        const renderContent = () => {
            const img = images[current];
            modal.innerHTML = `
                <button class="gallery-close" aria-label="Close gallery"
                        style="position:absolute;top:20px;right:20px;background:none;border:none;
                               color:white;font-size:2rem;cursor:pointer;line-height:1;">✕</button>
                ${current > 0 ? `
                    <button class="gallery-prev" aria-label="Previous"
                            style="position:absolute;left:20px;background:rgba(255,255,255,.1);border:none;
                                   color:white;font-size:2rem;cursor:pointer;padding:10px 16px;border-radius:4px;">‹</button>` : ''}
                ${current < images.length - 1 ? `
                    <button class="gallery-next" aria-label="Next"
                            style="position:absolute;right:20px;background:rgba(255,255,255,.1);border:none;
                                   color:white;font-size:2rem;cursor:pointer;padding:10px 16px;border-radius:4px;">›</button>` : ''}
                <div style="text-align:center;max-width:90vw;max-height:90vh;">
                    <div style="font-size:10rem;opacity:.3;">🧵</div>
                    <p style="color:white;margin-top:16px;">${current + 1} / ${images.length}</p>
                </div>`;

            modal.querySelector('.gallery-close').addEventListener('click', close);
            modal.querySelector('.gallery-prev')?.addEventListener('click', () => navigate(-1));
            modal.querySelector('.gallery-next')?.addEventListener('click', () => navigate(+1));
        };

        const onKey = e => {
            if (e.key === 'Escape')     close();
            if (e.key === 'ArrowLeft')  navigate(-1);
            if (e.key === 'ArrowRight') navigate(+1);
        };

        modal.addEventListener('click', e => { if (e.target === modal) close(); });
        document.addEventListener('keydown', onKey);
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';

        renderContent();
    },

    // ------------------------------------------------------------------
    // WISHLIST
    // ------------------------------------------------------------------

    _readWishlist() {
        try { return JSON.parse(localStorage.getItem('nyuzi_wishlist') ?? '[]'); }
        catch { return []; }
    },

    _writeWishlist(list) {
        try { localStorage.setItem('nyuzi_wishlist', JSON.stringify(list)); }
        catch (e) { console.warn('[ShopExtensions] Wishlist could not be persisted:', e); }
    },

    initWishlist() {
        this.wishlist = this._readWishlist();
        this.updateWishlistBadge();
    },

    /** Toggle wishlist state. Returns true if added, false if removed. */
    addToWishlist(productId) {
        if (this.wishlist.includes(productId)) {
            this.removeFromWishlist(productId);
            return false;
        }
        this.wishlist.push(productId);
        this._writeWishlist(this.wishlist);
        this.updateWishlistBadge();
        return true;
    },

    removeFromWishlist(productId) {
        this.wishlist = this.wishlist.filter(id => id !== productId);
        this._writeWishlist(this.wishlist);
        this.updateWishlistBadge();
    },

    isInWishlist(productId) { return this.wishlist.includes(productId); },

    updateWishlistBadge() {
        const badge = document.querySelector('.wishlist-badge');
        if (!badge) return;
        badge.textContent   = this.wishlist.length;
        badge.style.display = this.wishlist.length > 0 ? 'flex' : 'none';
    },

    // ------------------------------------------------------------------
    // RECENTLY VIEWED
    // ------------------------------------------------------------------

    trackRecentlyViewed(productId) {
        try {
            let recent = JSON.parse(sessionStorage.getItem('nyuzi_recent') ?? '[]');
            recent = [productId, ...recent.filter(id => id !== productId)].slice(0, 5);
            sessionStorage.setItem('nyuzi_recent', JSON.stringify(recent));
        } catch { /* silently ignore in restricted contexts */ }
    },

    getRecentlyViewed() {
        try {
            const ids = JSON.parse(sessionStorage.getItem('nyuzi_recent') ?? '[]');
            return ids.map(id => window.ShopSystem?.getProductById(id)).filter(Boolean);
        } catch { return []; }
    },

    // ------------------------------------------------------------------
    // PRICE FILTER
    // ------------------------------------------------------------------

    initPriceFilter() {
        const container = document.querySelector('.price-filter-container');
        if (!container) return;

        const products = window.ShopSystem?.getProducts() ?? [];
        if (!products.length) return;

        const prices   = products.map(p => p.price);
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);

        container.innerHTML = `
            <div style="padding:20px;background:var(--col-white);border-radius:8px;box-shadow:var(--shadow-sm);">
                <h4 style="margin-bottom:15px;font-weight:600;">Price Range</h4>
                <div style="display:flex;gap:15px;margin-bottom:15px;">
                    <div style="flex:1;">
                        <label for="price-min" style="font-size:.85rem;color:var(--col-grey);">Min (KES)</label>
                        <input type="number" id="price-min" value="${minPrice}" min="${minPrice}" max="${maxPrice}"
                               style="width:100%;padding:8px;border:1px solid var(--col-grey-light);border-radius:4px;">
                    </div>
                    <div style="flex:1;">
                        <label for="price-max" style="font-size:.85rem;color:var(--col-grey);">Max (KES)</label>
                        <input type="number" id="price-max" value="${maxPrice}" min="${minPrice}" max="${maxPrice}"
                               style="width:100%;padding:8px;border:1px solid var(--col-grey-light);border-radius:4px;">
                    </div>
                </div>
                <button class="btn btn-primary btn-sm" id="apply-price-filter" style="width:100%;">
                    Apply Filter
                </button>
            </div>`;

        container.querySelector('#apply-price-filter').addEventListener('click', () => this.applyPriceFilter());
    },

    applyPriceFilter() {
        const min = parseInt(document.getElementById('price-min')?.value, 10);
        const max = parseInt(document.getElementById('price-max')?.value, 10);
        if (isNaN(min) || isNaN(max)) return;

        const filtered = (window.ShopSystem?.getProducts() ?? []).filter(p => p.price >= min && p.price <= max);
        this.renderSortedProducts(filtered);
    },

    // ------------------------------------------------------------------
    // INIT ALL EXTENSIONS
    // ------------------------------------------------------------------

    init() {
        console.log('🔧 Shop Extensions initializing…');

        this.initAdvancedSearch();
        this.initImageGallery();
        this.initWishlist();
        this.initPriceFilter();

        const sortSelect = document.getElementById('product-sort');
        sortSelect?.addEventListener('change', e => this.sortProducts(e.target.value));

        console.log('✅ Shop Extensions ready');
    }
};

// Merge into ShopSystem.Catalog if available
if (window.ShopSystem?.Catalog) {
    Object.assign(window.ShopSystem.Catalog, ShopExtensions);
}

// Register with AppInit (depends on ShopSystem being initialized first)
if (typeof AppInit !== 'undefined') {
    AppInit.register('ShopExtensions', { init: () => ShopExtensions.init() }, ['ShopSystem']);
} else {
    const run = () => {
        if (window.ShopSystem?.getProducts().length > 0) {
            ShopExtensions.init();
        } else {
            console.warn('⚠️ ShopSystem not ready — retrying in 500ms');
            setTimeout(() => ShopExtensions.init(), 500);
        }
    };
    document.readyState === 'loading'
        ? document.addEventListener('DOMContentLoaded', () => setTimeout(run, 100), { once: true })
        : setTimeout(run, 100);
}

window.ShopExtensions = ShopExtensions;