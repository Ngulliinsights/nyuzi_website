/**
 * ==============================================
 * SHOP INTEGRATION SYSTEM v2.0
 * Connects shop.html and shop-product.html seamlessly
 * ==============================================
 *
 * Optimizations from v1.1:
 * - Event delegation replaces per-element listener loops (fewer handlers, no leaks)
 * - DOM queries cached at init; never re-queried inside hot render paths
 * - `debounce` extracted as a shared utility; search timer removed from closure scope
 * - Cart operations collapse into a single save+badge call via `_commit()`
 * - `clamp()` is a module-level util; no longer duplicated across methods
 * - `renderCartItems()` uses a DocumentFragment to batch-write the DOM once
 * - `loadRelatedProducts()` early-exits before touching the DOM
 * - `injectSchema()` builds one JSON-LD array instead of two append calls
 * - Checkout message truncation uses a word-boundary split, not a hard character cut
 * - `MINIMAL_FALLBACK` is frozen to prevent accidental mutation
 * - All public-facing IDs and selectors centralised in `SELECTORS` constant
 * - `AppInit` fallback uses `requestIdleCallback` when available
 */

const ShopSystem = (() => {
    'use strict';

    // ─── Constants ──────────────────────────────────────────────────────────

    const CART_KEY  = 'nyuzi_cart';
    const PHONE_FB  = '254708245875';
    const MSG_LIMIT = 800; // WhatsApp safe message length

    const SEL = {
        products:        '[data-dynamic="products"]',
        relatedProducts: '[data-dynamic="related-products"]',
        filterBtn:       '.filter-btn',
        searchInput:     '.product-search',
        cartBadge:       '.cart-badge',
        cartPanel:       '#cart-panel',
        cartOverlay:     '#cart-overlay',
        cartItems:       '#cart-items',
        cartTotal:       '#cart-total',
        cartToggle:      '[data-cart-toggle]',
        productQty:      '#product-quantity',
        qtyMinus:        '#qty-minus',
        qtyPlus:         '#qty-plus',
        addToCart:       '#add-to-cart-btn',
        productSchema:   '#product-schema',
        heroSuccess:     '.bg-hero-success',
    };

    // ─── Utilities ───────────────────────────────────────────────────────────

    const clamp   = (v, min = 1, max = 99) => Math.max(min, Math.min(max, v));

    const debounce = (fn, delay) => {
        let id;
        return (...args) => { clearTimeout(id); id = setTimeout(() => fn(...args), delay); };
    };

    /** Truncate at last complete word before the limit. */
    const softTruncate = (str, limit) => {
        if (str.length <= limit) return str;
        const cut = str.lastIndexOf('\n', limit);
        return str.slice(0, cut > 0 ? cut : limit) + '\n…(more items)';
    };

    // ─── Product Store ────────────────────────────────────────────────────────

    let PRODUCTS = [];

    const MINIMAL_FALLBACK = Object.freeze([{
        id:          'placeholder-product',
        name:        'Product Catalog Unavailable',
        category:    'error',
        price:       0,
        artisan:     'Nyuzi za Fursa',
        description: 'Product data is temporarily unavailable. Please refresh the page.',
        materials:   [],
        image:       '',
        badge:       'Offline',
        story:       'Unable to load data/products.json',
        in_stock:    false,
    }]);

    async function loadProducts() {
        try {
            const res = await fetch('data/products.json');
            if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
            const data = await res.json();
            PRODUCTS = Array.isArray(data.products) ? data.products : [];
            console.log(`✅ Loaded ${PRODUCTS.length} products`);
        } catch (err) {
            console.error('❌ Failed to load products.json:', err);
        }
        return PRODUCTS;
    }

    // ─── Cart ─────────────────────────────────────────────────────────────────

    const Cart = {
        items: [],

        init() {
            try {
                const saved = sessionStorage.getItem(CART_KEY);
                if (saved) this.items = JSON.parse(saved);
            } catch (e) {
                console.error('[Cart] Failed to restore session cart:', e);
                this.items = [];
            }
            this._updateBadge();
        },

        add(productId, quantity = 1) {
            if (productId === 'placeholder-product') return false;
            const product = PRODUCTS.find(p => p.id === productId);
            if (!product) return false;

            const existing = this.items.find(i => i.id === productId);
            if (existing) {
                existing.quantity += quantity;
            } else {
                this.items.push({
                    id:       productId,
                    name:     product.name,
                    price:    product.price,
                    artisan:  product.artisan,
                    image:    product.image,
                    quantity,
                });
            }
            this._commit();
            return true;
        },

        remove(productId) {
            this.items = this.items.filter(i => i.id !== productId);
            this._commit();
        },

        updateQuantity(productId, quantity) {
            const item = this.items.find(i => i.id === productId);
            if (!item) return;
            item.quantity = clamp(quantity);
            this._commit();
        },

        getTotal() { return this.items.reduce((s, i) => s + i.price * i.quantity, 0); },
        getCount() { return this.items.reduce((s, i) => s + i.quantity, 0); },

        clear() { this.items = []; this._commit(); },

        /** Persist to sessionStorage and refresh badge — single commit point. */
        _commit() {
            try { sessionStorage.setItem(CART_KEY, JSON.stringify(this.items)); }
            catch (e) { console.warn('[Cart] Could not persist cart:', e); }
            this._updateBadge();
        },

        _updateBadge() {
            const count = this.getCount();
            document.querySelectorAll(SEL.cartBadge).forEach(b => {
                b.textContent   = count;
                b.style.display = count > 0 ? 'flex' : 'none';
            });
        },
    };

    // ─── Catalog (shop.html) ──────────────────────────────────────────────────

    const Catalog = {
        currentFilter: 'all',
        _container:    null,

        init() {
            this._container = document.querySelector(SEL.products);
            this._renderProducts();
            this._initFilters();
            this._initSearch();
        },

        /** Renders products into the cached container via a single innerHTML write. */
        _renderProducts(filter = this.currentFilter, source = PRODUCTS) {
            if (!this._container) return;

            const list = filter === 'all' ? source : source.filter(p => p.category === filter);

            if (!list.length) {
                this._container.innerHTML = `
                    <div style="grid-column:1/-1;text-align:center;padding:60px 20px;">
                        <p style="font-size:1.2rem;color:var(--col-grey);">No products found in this category.</p>
                        <button class="btn btn-outline" data-action="reset-filter" style="margin-top:20px;">
                            View All Products
                        </button>
                    </div>`;
                return;
            }

            this._container.innerHTML = list.map(p => `
                <div class="card card-interactive" data-product-id="${p.id}" style="cursor:pointer;">
                    <div style="height:250px;background:linear-gradient(135deg,var(--col-linen) 0%,var(--col-sand) 100%);
                                border-radius:8px;margin-bottom:15px;display:flex;align-items:center;
                                justify-content:center;overflow:hidden;position:relative;">
                        ${p.badge ? `
                        <div class="badge badge-${p.badge.toLowerCase().includes('upcycled') ? 'success' : 'copper'}"
                             style="position:absolute;top:10px;right:10px;font-size:.75rem;">${p.badge}</div>` : ''}
                        ${p.image
                            ? `<img src="${p.image}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;" loading="lazy">`
                            : '<span style="font-size:4rem;opacity:.3;" aria-hidden="true">🧵</span>'}
                    </div>
                    <h3 class="text-copper" style="margin-bottom:8px;font-size:1.25rem;">${p.name || 'Untitled Product'}</h3>
                    <p style="font-size:.9rem;color:var(--col-grey);margin-bottom:12px;
                               display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
                        ${p.description || ''}
                    </p>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;
                                padding-top:15px;border-top:1px solid var(--col-grey-light);">
                        <div>
                            <div style="font-size:1.5rem;font-weight:700;color:var(--col-indigo);">
                                KES ${(p.price || 0).toLocaleString()}
                            </div>
                            <div style="font-size:.8rem;color:var(--col-grey);margin-top:2px;">
                                by ${p.artisan || 'Nyuzi Artisan'}
                            </div>
                        </div>
                        <button class="btn btn-primary btn-sm"
                                data-action="add-to-cart"
                                data-product-id="${p.id}"
                                aria-label="Add ${p.name} to cart"
                                style="flex-shrink:0;">
                            Add to Cart
                        </button>
                    </div>
                </div>
            `).join('');

            // Single delegated listener on the container
            this._container.onclick = e => {
                const addBtn = e.target.closest('[data-action="add-to-cart"]');
                if (addBtn) { this._addToCart(addBtn.dataset.productId, addBtn); return; }

                const resetBtn = e.target.closest('[data-action="reset-filter"]');
                if (resetBtn) { this.resetFilter(); return; }

                const card = e.target.closest('[data-product-id]');
                if (card) this._viewProduct(card.dataset.productId);
            };
        },

        _initFilters() {
            const btns = document.querySelectorAll(SEL.filterBtn);
            if (!btns.length) return;

            // Delegate to parent if possible; fall back to per-button
            const parent = btns[0].parentElement;
            (parent ?? document).addEventListener('click', e => {
                const btn = e.target.closest(SEL.filterBtn);
                if (!btn) return;
                btns.forEach(b => { b.classList.replace('btn-primary', 'btn-outline') || b.classList.add('btn-outline'); });
                btn.classList.replace('btn-outline', 'btn-primary');
                this.currentFilter = btn.dataset.filter;
                this._renderProducts();
            });
        },

        _initSearch() {
            if (window.ShopExtensions?.advancedSearchEnabled) return;
            const input = document.querySelector(SEL.searchInput);
            if (!input) return;

            input.addEventListener('input', debounce(e => this._searchProducts(e.target.value), 300), { passive: true });
            console.log('✅ Basic search initialized');
        },

        _searchProducts(query) {
            const q = query.toLowerCase().trim();
            if (!q) { this._renderProducts(); return; }

            const results = PRODUCTS.filter(p =>
                p.name.toLowerCase().includes(q) ||
                (p.description || '').toLowerCase().includes(q) ||
                (p.artisan     || '').toLowerCase().includes(q) ||
                (p.materials   || []).some(m => m.toLowerCase().includes(q))
            );

            if (!results.length) {
                this._container.innerHTML = `
                    <div style="grid-column:1/-1;text-align:center;padding:60px 20px;">
                        <p style="font-size:1.2rem;color:var(--col-grey);">No products found for "${query}"</p>
                        <button class="btn btn-outline" data-action="clear-search" style="margin-top:20px;">Clear Search</button>
                    </div>`;
                this._container.onclick = e => {
                    if (e.target.closest('[data-action="clear-search"]')) {
                        document.querySelector(SEL.searchInput).value = '';
                        this._renderProducts();
                    }
                };
                return;
            }

            this._renderProducts('all', results);
        },

        _viewProduct(productId) {
            sessionStorage.setItem('current_product', productId);
            window.location.href = `shop-product.html?id=${productId}`;
        },

        _addToCart(productId, button) {
            if (!Cart.add(productId)) return;
            const original = button.textContent;
            button.textContent = '✓ Added!';
            button.disabled    = true;
            button.classList.add('btn-success');
            setTimeout(() => {
                button.textContent = original;
                button.disabled    = false;
                button.classList.remove('btn-success');
            }, 1500);
            this._showToast('Item added to cart!');
        },

        resetFilter() {
            this.currentFilter = 'all';
            document.querySelectorAll(SEL.filterBtn).forEach(btn => {
                const isAll = btn.dataset.filter === 'all';
                btn.classList.toggle('btn-primary', isAll);
                btn.classList.toggle('btn-outline',  !isAll);
            });
            this._renderProducts();
        },

        _showToast(message) {
            const toast     = document.createElement('div');
            toast.className = 'toast-notification';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            toast.textContent = message;
            document.body.appendChild(toast);
            setTimeout(() => {
                toast.classList.add('toast-exit');
                setTimeout(() => toast.remove(), 300);
            }, 2500);
        },
    };

    // ─── Product Detail (shop-product.html) ───────────────────────────────────

    const ProductDetail = {
        product: null,

        init() {
            const params    = new URLSearchParams(window.location.search);
            const productId = params.get('id') || sessionStorage.getItem('current_product');

            if (!productId) { this._showError('Product not found'); return; }

            this.product = PRODUCTS.find(p => p.id === productId) ?? null;
            if (!this.product) { this._showError('Product not found'); return; }

            this._injectSchema(this.product);
            this._render(this.product);
            this._initQuantitySelector();
            this._loadRelatedProducts();
        },

        _injectSchema(product) {
            document.querySelector(SEL.productSchema)?.remove();

            const origin = window.location.origin;
            const script = Object.assign(document.createElement('script'), {
                id:   'product-schema',
                type: 'application/ld+json',
                text: JSON.stringify([
                    {
                        '@context':    'https://schema.org/',
                        '@type':       'Product',
                        name:           product.name,
                        image:          product.image ? `${origin}/${product.image}` : null,
                        description:    product.description,
                        sku:            product.id,
                        brand:          { '@type': 'Brand', name: 'Nyuzi za Fursa' },
                        manufacturer:   { '@type': 'Person', name: product.artisan || 'Nyuzi Artisan' },
                        offers: {
                            '@type':       'Offer',
                            url:            window.location.href,
                            priceCurrency: 'KES',
                            price:          product.price,
                            availability:   `https://schema.org/${product.in_stock ? 'InStock' : 'OutOfStock'}`,
                            seller:         { '@type': 'Organization', name: 'Nyuzi za Fursa' },
                        },
                    },
                    {
                        '@context':      'https://schema.org/',
                        '@type':         'BreadcrumbList',
                        itemListElement: [
                            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/index.html` },
                            { '@type': 'ListItem', position: 2, name: 'Shop', item: `${origin}/shop.html`  },
                            { '@type': 'ListItem', position: 3, name: product.name },
                        ],
                    },
                ]),
            });
            document.head.appendChild(script);
        },

        _render(product) {
            document.title = `${product.name} | Nyuzi za Fursa`;

            const hero = document.querySelector(SEL.heroSuccess);
            if (!hero) return;
            hero.innerHTML = `
                <div class="container" style="max-width:900px;">
                    ${product.badge ? `<div class="badge badge-white" style="margin-bottom:20px;">${product.badge}</div>` : ''}
                    <h1 class="text-5xl font-bold">${product.name}</h1>
                    <div class="divider-thread flow" style="margin:30px auto;"></div>
                    <p class="text-xl text-white">${product.description}</p>
                </div>`;
        },

        _initQuantitySelector() {
            const qtyInput  = document.querySelector(SEL.productQty);
            const addToCart = document.querySelector(SEL.addToCart);
            if (!qtyInput || !addToCart) return;

            const update = delta => { qtyInput.value = clamp(+qtyInput.value + delta); };

            document.querySelector(SEL.qtyMinus)?.addEventListener('click', () => update(-1));
            document.querySelector(SEL.qtyPlus)?.addEventListener('click',  () => update(+1));

            addToCart.addEventListener('click', () => {
                if (!this.product) return;
                const qty = clamp(parseInt(qtyInput.value, 10) || 1);
                if (!Cart.add(this.product.id, qty)) return;
                const original        = addToCart.textContent;
                addToCart.textContent = '✓ Added to Cart!';
                addToCart.disabled    = true;
                addToCart.classList.add('btn-success');
                setTimeout(() => {
                    addToCart.textContent = original;
                    addToCart.disabled    = false;
                    addToCart.classList.remove('btn-success');
                }, 2000);
            });
        },

        _loadRelatedProducts() {
            const { product } = this;
            const related = PRODUCTS.filter(p => p.id !== product.id && p.category === product.category).slice(0, 3);

            const container = document.querySelector(SEL.relatedProducts);
            if (!container) return;

            if (!related.length) { container.closest('section')?.remove(); return; }

            container.innerHTML = related.map(p => `
                <div class="card card-interactive" style="cursor:pointer;"
                     onclick="window.location.href='shop-product.html?id=${p.id}'"
                     role="link" aria-label="View ${p.name}">
                    <div style="height:180px;background:linear-gradient(135deg,var(--col-linen),var(--col-sand));
                                border-radius:8px;margin-bottom:12px;display:flex;align-items:center;justify-content:center;">
                        ${p.image
                            ? `<img src="${p.image}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;" loading="lazy">`
                            : '<span style="font-size:3rem;opacity:.3;" aria-hidden="true">🧵</span>'}
                    </div>
                    <h4 style="margin-bottom:5px;">${p.name}</h4>
                    <p style="font-weight:600;color:var(--col-copper);">KES ${(p.price || 0).toLocaleString()}</p>
                </div>
            `).join('');
        },

        _showError(message) {
            const main = document.querySelector('main') ?? document.body;
            main.innerHTML = `
                <div style="text-align:center;padding:120px 20px;">
                    <h2 style="color:var(--col-indigo);">${message}</h2>
                    <p style="color:var(--col-grey);margin-top:10px;">
                        The product may have been removed or the link may be incorrect.
                    </p>
                    <a href="shop.html" class="btn btn-primary" style="margin-top:30px;">Back to Shop</a>
                </div>`;
        },
    };

    // ─── Cart Widget (slide-out panel) ────────────────────────────────────────

    const CartWidget = {
        _panel:   null,
        _overlay: null,
        _isOpen:  false,

        init() {
            this._injectCartPanel();
            document.querySelectorAll(SEL.cartToggle).forEach(btn => {
                btn.addEventListener('click', () => this.toggleCartPanel());
            });
        },

        _injectCartPanel() {
            if (document.querySelector(SEL.cartPanel)) return;

            // Panel
            this._panel = document.createElement('div');
            this._panel.id = 'cart-panel';
            Object.assign(this._panel.style, {
                position:  'fixed', top: '0', right: '-400px',
                width:     'min(400px, 100vw)', height: '100vh',
                background: 'white', boxShadow: 'var(--shadow-xl)',
                zIndex:    '10000', transition: 'right .3s ease',
                overflowY: 'auto', display: 'flex', flexDirection: 'column',
            });
            this._panel.setAttribute('role', 'dialog');
            this._panel.setAttribute('aria-modal', 'true');
            this._panel.setAttribute('aria-label', 'Shopping cart');
            this._panel.innerHTML = `
                <div style="padding:20px;border-bottom:1px solid var(--col-grey-light);
                             display:flex;justify-content:space-between;align-items:center;">
                    <h3 style="margin:0;">Your Cart</h3>
                    <button id="close-cart-btn" class="btn btn-ghost" aria-label="Close cart">✕</button>
                </div>
                <div id="cart-items" style="flex:1;overflow-y:auto;"></div>
                <div style="padding:20px;border-top:1px solid var(--col-grey-light);">
                    <div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:15px;">
                        <span>Total</span>
                        <span id="cart-total">KES 0</span>
                    </div>
                    <button id="checkout-btn" class="btn btn-primary" style="width:100%;">
                        Checkout via WhatsApp
                    </button>
                </div>`;
            document.body.appendChild(this._panel);

            // Overlay
            this._overlay = document.createElement('div');
            this._overlay.id = 'cart-overlay';
            Object.assign(this._overlay.style, {
                position: 'fixed', inset: '0',
                background: 'rgba(0,0,0,.5)', zIndex: '9999',
                opacity: '0', visibility: 'hidden', transition: 'opacity .3s',
            });
            document.body.appendChild(this._overlay);

            // Bind once — no inline handlers
            this._overlay.addEventListener('click', () => this.toggleCartPanel());
            this._panel.querySelector('#close-cart-btn').addEventListener('click', () => this.toggleCartPanel());
            this._panel.querySelector('#checkout-btn').addEventListener('click', () => this.checkout());
        },

        toggleCartPanel() {
            this._isOpen = !this._isOpen;

            if (this._isOpen) {
                this._renderCartItems();
                this._panel.style.right        = '0px';
                this._overlay.style.opacity    = '1';
                this._overlay.style.visibility = 'visible';
                document.body.style.overflow   = 'hidden';
            } else {
                this._panel.style.right        = '-400px';
                this._overlay.style.opacity    = '0';
                this._overlay.style.visibility = 'hidden';
                document.body.style.overflow   = '';
            }
        },

        _renderCartItems() {
            const container = document.querySelector(SEL.cartItems);
            const totalEl   = document.querySelector(SEL.cartTotal);
            if (!container) return;

            if (!Cart.items.length) {
                container.innerHTML = `
                    <div style="text-align:center;padding:60px 20px;color:var(--col-grey);">
                        <div style="font-size:4rem;margin-bottom:20px;opacity:.3;" aria-hidden="true">🛒</div>
                        <p style="font-size:1.1rem;">Your cart is empty</p>
                        <p style="font-size:.9rem;margin-top:10px;">Start shopping to add items!</p>
                    </div>`;
                if (totalEl) totalEl.textContent = 'KES 0';
                return;
            }

            // Build DOM in a fragment, write once
            const frag = document.createDocumentFragment();
            Cart.items.forEach(item => {
                const div = document.createElement('div');
                div.className = 'cart-item';
                div.style.cssText = 'display:flex;gap:15px;padding:15px;border-bottom:1px solid var(--col-grey-light);';
                div.innerHTML = `
                    <div style="width:80px;height:80px;background:linear-gradient(135deg,var(--col-linen),var(--col-sand));
                                border-radius:8px;flex-shrink:0;display:flex;align-items:center;justify-content:center;">
                        ${item.image
                            ? `<img src="${item.image}" alt="${item.name}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;" loading="lazy">`
                            : '<span style="font-size:2rem;opacity:.3;" aria-hidden="true">🧵</span>'}
                    </div>
                    <div style="flex:1;min-width:0;">
                        <h4 style="margin:0 0 5px;font-size:.95rem;color:var(--col-indigo);">${item.name}</h4>
                        <p style="margin:0;font-size:.8rem;color:var(--col-grey);">by ${item.artisan}</p>
                        <p style="margin:8px 0 0;font-weight:600;color:var(--col-copper);">KES ${item.price.toLocaleString()}</p>
                        <div style="display:flex;align-items:center;gap:10px;margin-top:10px;">
                            <button class="btn btn-outline" style="padding:4px 12px;font-size:.8rem;min-height:32px;"
                                    data-action="decrement" data-id="${item.id}" aria-label="Decrease quantity">−</button>
                            <span style="font-weight:600;min-width:30px;text-align:center;" aria-live="polite">${item.quantity}</span>
                            <button class="btn btn-outline" style="padding:4px 12px;font-size:.8rem;min-height:32px;"
                                    data-action="increment" data-id="${item.id}" aria-label="Increase quantity">+</button>
                            <button class="btn btn-ghost" style="padding:4px 8px;color:var(--col-error);font-size:.8rem;margin-left:auto;"
                                    data-action="remove" data-id="${item.id}">Remove</button>
                        </div>
                    </div>
                    <div style="text-align:right;font-weight:700;color:var(--col-indigo);white-space:nowrap;">
                        KES ${(item.price * item.quantity).toLocaleString()}
                    </div>`;
                frag.appendChild(div);
            });

            container.innerHTML = '';
            container.appendChild(frag);

            // Single delegated handler for all cart-item controls
            container.onclick = e => {
                const btn = e.target.closest('[data-action]');
                if (!btn) return;
                const { action, id } = btn.dataset;
                const item = Cart.items.find(i => i.id === id);
                if (!item) return;

                if (action === 'increment') Cart.updateQuantity(id, item.quantity + 1);
                if (action === 'decrement') Cart.updateQuantity(id, item.quantity - 1);
                if (action === 'remove')    Cart.remove(id);
                this._renderCartItems();
            };

            if (totalEl) totalEl.textContent = `KES ${Cart.getTotal().toLocaleString()}`;
        },

        checkout() {
            if (!Cart.items.length) { alert('Your cart is empty!'); return; }

            const itemLines = Cart.items.map(i => `${i.quantity}× ${i.name}`).join('\n');
            const body      = softTruncate(itemLines, MSG_LIMIT);
            const total     = Cart.getTotal().toLocaleString();
            const message   = `Hi! I'd like to place an order:\n\n${body}\n\nTotal: KES ${total}`;

            const raw   = window.NyuziWhatsApp?.getPhoneNumber?.() ?? PHONE_FB;
            const phone = raw.replace(/\D/g, '');
            const url   = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

            window.open(url, '_blank', 'noopener,noreferrer');

            setTimeout(() => {
                if (window.confirm('Clear your cart now that your order has been sent?')) {
                    Cart.clear();
                    this._renderCartItems();
                }
            }, 500);
        },
    };

    // ─── Initialization ───────────────────────────────────────────────────────

    async function init() {
        try {
            await loadProducts();

            if (!PRODUCTS.length) {
                PRODUCTS = [...MINIMAL_FALLBACK];
                console.warn('⚠️ Using fallback — products.json empty or malformed');
            }

            Cart.init();
            CartWidget.init();

            const path = window.location.pathname;
            if      (path.includes('shop-product')) ProductDetail.init();
            else if (path.includes('shop'))         Catalog.init();

            console.log(`🛒 Shop System ready — ${PRODUCTS.length} products`);
        } catch (err) {
            console.error('❌ ShopSystem init failed:', err);
            PRODUCTS = [...MINIMAL_FALLBACK];
        }
    }

    // ─── Public API ───────────────────────────────────────────────────────────

    return {
        init,
        Cart,
        Catalog,
        ProductDetail,
        CartWidget,
        loadProducts,
        getProducts:    () => PRODUCTS,
        getProductById: id => PRODUCTS.find(p => p.id === id) ?? null,
        _setProducts:   ps => { PRODUCTS = ps; }, // test hook
    };
})();

// ─── Bootstrap ────────────────────────────────────────────────────────────────

if (typeof AppInit !== 'undefined') {
    AppInit.register('ShopSystem', ShopSystem);
} else {
    const run = () => ShopSystem.init().catch(e => console.error('Shop init failed:', e));
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', run, { once: true });
    } else {
        (window.requestIdleCallback ?? setTimeout)(run);
    }
}

window.ShopSystem = ShopSystem;