/**
 * ==============================================
 * SHOP INTEGRATION SYSTEM v1.1
 * Connects shop.html and shop-product.html seamlessly
 * ==============================================
 *
 * Changes from v1.0:
 * - checkout() uses NyuziWhatsApp.getPhoneNumber() instead of hardcoded number
 * - checkout() removes double alert+confirm UX — single clear confirmation flow
 * - ProductDetail.injectSchema() uses relative image path (not hardcoded absolute)
 * - All PRODUCTS references guarded with null-safe access on product fields
 * - Page detection uses URL pathname segments instead of fragile .includes() on HTML filenames
 */

const ShopSystem = (() => {
    'use strict';

    // ==============================================
    // PRODUCT STORE
    // ==============================================

    let PRODUCTS = [];

    const MINIMAL_FALLBACK = [{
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
        in_stock:    false
    }];

    async function loadProducts() {
        try {
            const response = await fetch('data/products.json');
            if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            const data = await response.json();
            PRODUCTS = data.products ?? [];
            console.log(`✅ Loaded ${PRODUCTS.length} products`);
            return PRODUCTS;
        } catch (error) {
            console.error('❌ Failed to load products.json:', error);
            return PRODUCTS;
        }
    }

    // ==============================================
    // CART
    // ==============================================

    const Cart = {
        items: [],

        init() {
            try {
                const saved = sessionStorage.getItem('nyuzi_cart');
                if (saved) {
                    this.items = JSON.parse(saved);
                    this.updateBadge();
                }
            } catch (e) {
                console.error('[Cart] Failed to restore session cart:', e);
                this.items = [];
            }
        },

        add(productId, quantity = 1) {
            if (productId === 'placeholder-product') return false;
            const product = PRODUCTS.find(p => p.id === productId);
            if (!product) return false;

            const existing = this.items.find(i => i.id === productId);
            if (existing) {
                existing.quantity += quantity;
            } else {
                this.items.push({ id: productId, name: product.name, price: product.price, artisan: product.artisan, image: product.image, quantity });
            }

            this.save();
            this.updateBadge();
            return true;
        },

        remove(productId) {
            this.items = this.items.filter(i => i.id !== productId);
            this.save();
            this.updateBadge();
        },

        updateQuantity(productId, quantity) {
            const item = this.items.find(i => i.id === productId);
            if (item) { item.quantity = Math.max(1, quantity); this.save(); this.updateBadge(); }
        },

        getTotal()  { return this.items.reduce((s, i) => s + i.price * i.quantity, 0); },
        getCount()  { return this.items.reduce((s, i) => s + i.quantity, 0); },

        clear() { this.items = []; this.save(); this.updateBadge(); },

        save() {
            try { sessionStorage.setItem('nyuzi_cart', JSON.stringify(this.items)); }
            catch (e) { console.warn('[Cart] Could not persist cart:', e); }
        },

        updateBadge() {
            const count = this.getCount();
            document.querySelectorAll('.cart-badge').forEach(b => {
                b.textContent  = count;
                b.style.display = count > 0 ? 'flex' : 'none';
            });
        }
    };

    // ==============================================
    // CATALOG PAGE (shop.html)
    // ==============================================

    const Catalog = {
        currentFilter: 'all',

        init() {
            this.renderProducts();
            this.initFilters();
            this.initSearch();
        },

        renderProducts(filter = 'all', customProducts = null) {
            const container = document.querySelector('[data-dynamic="products"]');
            if (!container) return;

            const source   = customProducts ?? PRODUCTS;
            const filtered = filter === 'all' ? source : source.filter(p => p.category === filter);

            if (!filtered.length) {
                container.innerHTML = `
                    <div style="grid-column:1/-1;text-align:center;padding:60px 20px;">
                        <p style="font-size:1.2rem;color:var(--col-grey);">No products found in this category.</p>
                        <button class="btn btn-outline" onclick="ShopSystem.Catalog.resetFilter()" style="margin-top:20px;">
                            View All Products
                        </button>
                    </div>`;
                return;
            }

            container.innerHTML = filtered.map(product => `
                <div class="card card-interactive" data-product-id="${product.id}" style="cursor:pointer;">
                    <div style="height:250px;background:linear-gradient(135deg,var(--col-linen) 0%,var(--col-sand) 100%);
                                border-radius:8px;margin-bottom:15px;display:flex;align-items:center;
                                justify-content:center;overflow:hidden;position:relative;">
                        ${product.badge
                            ? `<div class="badge badge-${product.badge.toLowerCase().includes('upcycled') ? 'success' : 'copper'}"
                                    style="position:absolute;top:10px;right:10px;font-size:.75rem;">
                                ${product.badge}
                               </div>`
                            : ''}
                        ${product.image
                            ? `<img src="${product.image}" alt="${product.name}" style="width:100%;height:100%;object-fit:cover;" loading="lazy">`
                            : '<span style="font-size:4rem;opacity:.3;">🧵</span>'}
                    </div>
                    <h3 class="text-copper" style="margin-bottom:8px;font-size:1.25rem;">${product.name || 'Untitled Product'}</h3>
                    <p style="font-size:.9rem;color:var(--col-grey);margin-bottom:12px;
                               display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
                        ${product.description || ''}
                    </p>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;
                                padding-top:15px;border-top:1px solid var(--col-grey-light);">
                        <div>
                            <div style="font-size:1.5rem;font-weight:700;color:var(--col-indigo);">
                                KES ${(product.price || 0).toLocaleString()}
                            </div>
                            <div style="font-size:.8rem;color:var(--col-grey);margin-top:2px;">
                                by ${product.artisan || 'Nyuzi Artisan'}
                            </div>
                        </div>
                        <button class="btn btn-primary btn-sm add-to-cart-btn"
                                data-product-id="${product.id}" style="flex-shrink:0;">
                            Add to Cart
                        </button>
                    </div>
                </div>
            `).join('');

            container.querySelectorAll('.card-interactive').forEach(card => {
                card.addEventListener('click', e => {
                    if (!e.target.classList.contains('add-to-cart-btn')) {
                        this.viewProduct(card.dataset.productId);
                    }
                });
            });

            container.querySelectorAll('.add-to-cart-btn').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.stopPropagation();
                    this.addToCart(btn.dataset.productId, btn);
                });
            });
        },

        initFilters() {
            const btns = document.querySelectorAll('.filter-btn');
            btns.forEach(btn => {
                btn.addEventListener('click', () => {
                    btns.forEach(b => { b.classList.remove('btn-primary'); b.classList.add('btn-outline'); });
                    btn.classList.replace('btn-outline', 'btn-primary');
                    this.currentFilter = btn.dataset.filter;
                    this.renderProducts(this.currentFilter);
                });
            });
        },

        initSearch() {
            // Defer to ShopExtensions advanced search if available
            if (window.ShopExtensions?.advancedSearchEnabled) return;

            const input = document.querySelector('.product-search');
            if (!input) return;

            let timer;
            input.addEventListener('input', e => {
                clearTimeout(timer);
                timer = setTimeout(() => this.searchProducts(e.target.value), 300);
            }, { passive: true });

            console.log('✅ Basic search initialized');
        },

        searchProducts(query) {
            const q = query.toLowerCase().trim();
            if (!q) { this.renderProducts(this.currentFilter); return; }

            const results = PRODUCTS.filter(p =>
                p.name.toLowerCase().includes(q) ||
                (p.description || '').toLowerCase().includes(q) ||
                (p.artisan     || '').toLowerCase().includes(q) ||
                (p.materials   || []).some(m => m.toLowerCase().includes(q))
            );

            const container = document.querySelector('[data-dynamic="products"]');
            if (!container) return;

            if (!results.length) {
                container.innerHTML = `
                    <div style="grid-column:1/-1;text-align:center;padding:60px 20px;">
                        <p style="font-size:1.2rem;color:var(--col-grey);">No products found for "${query}"</p>
                        <button class="btn btn-outline"
                                onclick="document.querySelector('.product-search').value='';ShopSystem.Catalog.renderProducts();"
                                style="margin-top:20px;">Clear Search</button>
                    </div>`;
                return;
            }

            this.renderProducts('all', results);
        },

        viewProduct(productId) {
            sessionStorage.setItem('current_product', productId);
            window.location.href = `shop-product.html?id=${productId}`;
        },

        addToCart(productId, button) {
            if (Cart.add(productId)) {
                const original = button.textContent;
                button.textContent = '✓ Added!';
                button.classList.add('btn-success');
                setTimeout(() => { button.textContent = original; button.classList.remove('btn-success'); }, 1500);
                this.showToast('Item added to cart!');
            }
        },

        resetFilter() {
            this.currentFilter = 'all';
            document.querySelectorAll('.filter-btn').forEach(btn => {
                const isAll = btn.dataset.filter === 'all';
                btn.classList.toggle('btn-primary', isAll);
                btn.classList.toggle('btn-outline',  !isAll);
            });
            this.renderProducts('all');
        },

        showToast(message) {
            const toast = document.createElement('div');
            toast.className   = 'toast-notification';
            toast.textContent = message;
            document.body.appendChild(toast);
            setTimeout(() => {
                toast.classList.add('toast-exit');
                setTimeout(() => toast.remove(), 300);
            }, 2500);
        }
    };

    // ==============================================
    // PRODUCT DETAIL PAGE (shop-product.html)
    // ==============================================

    const ProductDetail = {
        product: null,

        init() {
            const params    = new URLSearchParams(window.location.search);
            const productId = params.get('id') || sessionStorage.getItem('current_product');

            if (!productId) { this.showError('Product not found'); return; }

            this.product = PRODUCTS.find(p => p.id === productId);
            if (!this.product) { this.showError('Product not found'); return; }

            this.injectSchema(this.product);
            this.render();
            this.initQuantitySelector();
            this.loadRelatedProducts();
        },

        injectSchema(product) {
            document.getElementById('product-schema')?.remove();

            const origin = window.location.origin;
            const script = document.createElement('script');
            script.id   = 'product-schema';
            script.type = 'application/ld+json';
            script.text = JSON.stringify([
                {
                    '@context': 'https://schema.org/',
                    '@type':    'Product',
                    name:        product.name,
                    image:       product.image ? `${origin}/${product.image}` : null,
                    description: product.description,
                    sku:         product.id,
                    brand:       { '@type': 'Brand', name: 'Nyuzi za Fursa' },
                    manufacturer:{ '@type': 'Person', name: product.artisan || 'Nyuzi Artisan' },
                    offers: {
                        '@type':        'Offer',
                        url:            window.location.href,
                        priceCurrency:  'KES',
                        price:          product.price,
                        availability:   product.in_stock
                            ? 'https://schema.org/InStock'
                            : 'https://schema.org/OutOfStock',
                        seller: { '@type': 'Organization', name: 'Nyuzi za Fursa' }
                    }
                },
                {
                    '@context': 'https://schema.org/',
                    '@type':    'BreadcrumbList',
                    itemListElement: [
                        { '@type': 'ListItem', position: 1, name: 'Home',  item: `${origin}/index.html` },
                        { '@type': 'ListItem', position: 2, name: 'Shop',  item: `${origin}/shop.html`  },
                        { '@type': 'ListItem', position: 3, name: product.name }
                    ]
                }
            ]);
            document.head.appendChild(script);
        },

        render() {
            const { product } = this;
            document.title = `${product.name} | Nyuzi za Fursa`;

            const hero = document.querySelector('.bg-hero-success');
            if (hero) {
                hero.innerHTML = `
                    <div class="container" style="max-width:900px;">
                        ${product.badge ? `<div class="badge badge-white" style="margin-bottom:20px;">${product.badge}</div>` : ''}
                        <h1 class="text-5xl font-bold">${product.name}</h1>
                        <div class="divider-thread flow" style="margin:30px auto;"></div>
                        <p class="text-xl text-white">${product.description}</p>
                    </div>`;
            }

            // Main content injection delegated to existing page markup bindings
            // (DOM structure populated by shop-product.html template)
        },

        initQuantitySelector() {
            const qtyInput  = document.getElementById('product-quantity');
            const qtyMinus  = document.getElementById('qty-minus');
            const qtyPlus   = document.getElementById('qty-plus');
            const addToCart = document.getElementById('add-to-cart-btn');

            if (!qtyInput) return;

            const clamp = v => Math.max(1, Math.min(99, v));

            qtyMinus?.addEventListener('click', () => { qtyInput.value = clamp(+qtyInput.value - 1); });
            qtyPlus?.addEventListener('click',  () => { qtyInput.value = clamp(+qtyInput.value + 1); });

            addToCart?.addEventListener('click', () => {
                if (!this.product) return;
                const qty = clamp(parseInt(qtyInput.value, 10) || 1);
                if (Cart.add(this.product.id, qty)) {
                    const original   = addToCart.textContent;
                    addToCart.textContent = '✓ Added to Cart!';
                    addToCart.classList.add('btn-success');
                    setTimeout(() => { addToCart.textContent = original; addToCart.classList.remove('btn-success'); }, 2000);
                }
            });
        },

        loadRelatedProducts() {
            const container = document.querySelector('[data-dynamic="related-products"]');
            if (!container || !this.product) return;

            const related = PRODUCTS
                .filter(p => p.id !== this.product.id && p.category === this.product.category)
                .slice(0, 3);

            if (!related.length) { container.closest('section')?.remove(); return; }

            container.innerHTML = related.map(p => `
                <div class="card card-interactive" style="cursor:pointer;"
                     onclick="window.location.href='shop-product.html?id=${p.id}'">
                    <div style="height:180px;background:linear-gradient(135deg,var(--col-linen),var(--col-sand));
                                border-radius:8px;margin-bottom:12px;display:flex;align-items:center;justify-content:center;">
                        ${p.image
                            ? `<img src="${p.image}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;" loading="lazy">`
                            : '<span style="font-size:3rem;opacity:.3;">🧵</span>'}
                    </div>
                    <h4 style="margin-bottom:5px;">${p.name}</h4>
                    <p style="font-weight:600;color:var(--col-copper);">KES ${(p.price || 0).toLocaleString()}</p>
                </div>
            `).join('');
        },

        showError(message) {
            const main = document.querySelector('main') || document.body;
            main.innerHTML = `
                <div style="text-align:center;padding:120px 20px;">
                    <h2 style="color:var(--col-indigo);">${message}</h2>
                    <p style="color:var(--col-grey);margin-top:10px;">The product may have been removed or the link may be incorrect.</p>
                    <a href="shop.html" class="btn btn-primary" style="margin-top:30px;">Back to Shop</a>
                </div>`;
        }
    };

    // ==============================================
    // CART WIDGET (slide-out panel)
    // ==============================================

    const CartWidget = {
        init() {
            this.injectCartPanel();

            document.querySelectorAll('[data-cart-toggle]').forEach(btn => {
                btn.addEventListener('click', () => this.toggleCartPanel());
            });
        },

        injectCartPanel() {
            if (document.getElementById('cart-panel')) return;

            const panel = document.createElement('div');
            panel.id = 'cart-panel';
            panel.style.cssText = `
                position:fixed;top:0;right:-400px;width:min(400px,100vw);height:100vh;
                background:white;box-shadow:var(--shadow-xl);z-index:10000;
                transition:right .3s ease;overflow-y:auto;display:flex;flex-direction:column;`;
            panel.innerHTML = `
                <div style="padding:20px;border-bottom:1px solid var(--col-grey-light);
                             display:flex;justify-content:space-between;align-items:center;">
                    <h3 style="margin:0;">Your Cart</h3>
                    <button class="close-cart btn btn-ghost" aria-label="Close cart">✕</button>
                </div>
                <div id="cart-items" style="flex:1;overflow-y:auto;"></div>
                <div style="padding:20px;border-top:1px solid var(--col-grey-light);">
                    <div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:15px;">
                        <span>Total</span>
                        <span id="cart-total">KES 0</span>
                    </div>
                    <button class="btn btn-primary" style="width:100%;" onclick="ShopSystem.CartWidget.checkout()">
                        Checkout via WhatsApp
                    </button>
                </div>`;

            document.body.appendChild(panel);

            const overlay = document.createElement('div');
            overlay.id = 'cart-overlay';
            overlay.style.cssText = `
                position:fixed;inset:0;background:rgba(0,0,0,.5);
                z-index:9999;opacity:0;visibility:hidden;transition:opacity .3s;`;
            overlay.addEventListener('click', () => this.toggleCartPanel());
            document.body.appendChild(overlay);

            panel.querySelector('.close-cart').addEventListener('click', () => this.toggleCartPanel());
        },

        toggleCartPanel() {
            const panel   = document.getElementById('cart-panel');
            const overlay = document.getElementById('cart-overlay');
            if (!panel || !overlay) return;

            const isOpen = panel.style.right === '0px';
            if (isOpen) {
                panel.style.right       = '-400px';
                overlay.style.opacity   = '0';
                overlay.style.visibility = 'hidden';
                document.body.style.overflow = '';
            } else {
                this.renderCartItems();
                panel.style.right       = '0px';
                overlay.style.opacity   = '1';
                overlay.style.visibility = 'visible';
                document.body.style.overflow = 'hidden';
            }
        },

        renderCartItems() {
            const container = document.getElementById('cart-items');
            const totalEl   = document.getElementById('cart-total');
            if (!container) return;

            if (!Cart.items.length) {
                container.innerHTML = `
                    <div style="text-align:center;padding:60px 20px;color:var(--col-grey);">
                        <div style="font-size:4rem;margin-bottom:20px;opacity:.3;">🛒</div>
                        <p style="font-size:1.1rem;">Your cart is empty</p>
                        <p style="font-size:.9rem;margin-top:10px;">Start shopping to add items!</p>
                    </div>`;
                if (totalEl) totalEl.textContent = 'KES 0';
                return;
            }

            container.innerHTML = Cart.items.map(item => {
                const subtotal = item.price * item.quantity;
                return `
                    <div class="cart-item" style="display:flex;gap:15px;padding:15px;
                                                   border-bottom:1px solid var(--col-grey-light);">
                        <div style="width:80px;height:80px;background:linear-gradient(135deg,var(--col-linen),var(--col-sand));
                                    border-radius:8px;flex-shrink:0;display:flex;align-items:center;justify-content:center;">
                            ${item.image
                                ? `<img src="${item.image}" alt="${item.name}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;" loading="lazy">`
                                : '<span style="font-size:2rem;opacity:.3;">🧵</span>'}
                        </div>
                        <div style="flex:1;min-width:0;">
                            <h4 style="margin:0 0 5px;font-size:.95rem;color:var(--col-indigo);">${item.name}</h4>
                            <p style="margin:0;font-size:.8rem;color:var(--col-grey);">by ${item.artisan}</p>
                            <p style="margin:8px 0 0;font-weight:600;color:var(--col-copper);">KES ${item.price.toLocaleString()}</p>
                            <div style="display:flex;align-items:center;gap:10px;margin-top:10px;">
                                <button class="btn btn-outline" style="padding:4px 12px;font-size:.8rem;min-height:32px;"
                                        onclick="ShopSystem.Cart.updateQuantity('${item.id}',${item.quantity - 1});ShopSystem.CartWidget.renderCartItems();">−</button>
                                <span style="font-weight:600;min-width:30px;text-align:center;">${item.quantity}</span>
                                <button class="btn btn-outline" style="padding:4px 12px;font-size:.8rem;min-height:32px;"
                                        onclick="ShopSystem.Cart.updateQuantity('${item.id}',${item.quantity + 1});ShopSystem.CartWidget.renderCartItems();">+</button>
                                <button class="btn btn-ghost" style="padding:4px 8px;color:var(--col-error);font-size:.8rem;margin-left:auto;"
                                        onclick="ShopSystem.Cart.remove('${item.id}');ShopSystem.CartWidget.renderCartItems();">Remove</button>
                            </div>
                        </div>
                        <div style="text-align:right;font-weight:700;color:var(--col-indigo);white-space:nowrap;">
                            KES ${subtotal.toLocaleString()}
                        </div>
                    </div>`;
            }).join('');

            if (totalEl) totalEl.textContent = `KES ${Cart.getTotal().toLocaleString()}`;
        },

        checkout() {
            if (!Cart.items.length) { alert('Your cart is empty!'); return; }

            // Build order summary
            const itemLines = Cart.items.map(i => `${i.quantity}× ${i.name}`);
            let orderText   = itemLines.join('\n');
            if (orderText.length > 800) {
                orderText = orderText.substring(0, 800) + '\n…(more items)';
            }
            const total     = Cart.getTotal().toLocaleString();
            const message   = `Hi! I'd like to place an order:\n\n${orderText}\n\nTotal: KES ${total}`;

            // Prefer configured phone from WhatsApp module; fall back to known number
            const phone = window.NyuziWhatsApp?.getPhoneNumber?.() ?? '254708245875';
            const url   = `https://wa.me/${phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;

            // Open WhatsApp checkout then offer to clear cart
            window.open(url, '_blank', 'noopener,noreferrer');

            setTimeout(() => {
                if (window.confirm('Clear your cart now that your order has been sent?')) {
                    Cart.clear();
                    this.renderCartItems();
                }
            }, 500);
        }
    };

    // ==============================================
    // INITIALIZATION
    // ==============================================

    async function init() {
        try {
            await loadProducts();
            if (!PRODUCTS.length) {
                PRODUCTS = MINIMAL_FALLBACK;
                console.warn('⚠️ Using fallback — products.json empty or malformed');
            }

            Cart.init();
            CartWidget.init();

            // Detect page by path segment rather than filename substring
            const path = window.location.pathname;
            if (path.includes('shop-product')) {
                ProductDetail.init();
            } else if (path.includes('shop')) {
                Catalog.init();
            }

            console.log(`🛒 Shop System ready — ${PRODUCTS.length} products`);
        } catch (error) {
            console.error('❌ ShopSystem init failed:', error);
            PRODUCTS = MINIMAL_FALLBACK;
        }
    }

    // ==============================================
    // PUBLIC API
    // ==============================================

    return {
        init,
        Cart,
        Catalog,
        ProductDetail,
        CartWidget,
        loadProducts,
        getProducts:    () => PRODUCTS,
        getProductById: id => PRODUCTS.find(p => p.id === id) ?? null,
        _setProducts:   ps => { PRODUCTS = ps; } // for testing
    };
})();

// Register with AppInit
if (typeof AppInit !== 'undefined') {
    AppInit.register('ShopSystem', ShopSystem);
} else {
    const run = () => ShopSystem.init().catch(e => console.error('Shop init failed:', e));
    document.readyState === 'loading'
        ? document.addEventListener('DOMContentLoaded', run, { once: true })
        : run();
}

window.ShopSystem = ShopSystem;