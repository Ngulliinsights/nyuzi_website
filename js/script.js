/**
 * DesignSystem v2.2
 * Animations, interactions, and UI behaviour.
 * Registered with AppInit — no dependencies.
 *
 * Changes from v2.1:
 * - prefersReducedMotion is now a live-cached boolean (MediaQueryList subscription)
 *   rather than a function — one matchMedia read per OS preference change, not per call
 * - IS_DEV is derived from AppInit._state availability, keeping dev detection
 *   in sync with AppInit without duplicating the detection logic
 * - initScrollAnimations injects CSS-class–based animation, skips above-fold elements
 *   to eliminate flash-of-invisible-content, and respects mid-session preference changes
 * - initCardInteractions uses a CSS class for hover lift rather than inline style.transform,
 *   eliminating the transform conflict with the scroll-reveal system
 * - initShimmerEffects rewritten with MutationObserver on [data-dynamic] containers;
 *   loadstart/loadend only fire on resource elements, never on divs
 * - initAccessibility removes inline focus/blur handlers (which incorrectly fire on
 *   mouse-click focus, not just keyboard focus); :focus-visible CSS is injected instead
 * - initTabSwitcher tracks and cancels in-flight show/hide timers on rapid tab switching
 * - initPerformanceMonitoring and all diagnostic console output gated behind IS_DEV
 * - animateNumber reads a stable data-current attribute instead of parsing innerHTML,
 *   which breaks with formatted values like "$50" or "50 KES"
 */

const DesignSystem = (() => {
    'use strict';

    // ─── Configuration ────────────────────────────────────────────────────────

    const CONFIG = {
        counterDuration:    2000,
        impactTransition:   200,
        numberAnimDuration: 500,
        scrollThreshold:    0.1,
        scrollMargin:       '0px 0px -50px 0px',
        cardHoverClass:     'card-hovered',
        rippleDuration:     600,
    };

    const EASING = {
        outQuart: p => 1 - Math.pow(1 - p, 4),
        outCubic: p => 1 - Math.pow(1 - p, 3),
    };

    // ─── Dev mode ─────────────────────────────────────────────────────────────
    // AppInit._state is only exposed when AppInit itself is running in dev mode.
    // This lets us inherit the same detection logic without duplicating it.

    const IS_DEV = typeof AppInit !== 'undefined' && typeof AppInit._state === 'function';

    function log(...args) {
        if (IS_DEV) console.log('[DesignSystem]', ...args);
    }

    // ─── Reduced-motion preference ────────────────────────────────────────────
    // Cached once, updated live if the user changes their OS setting mid-session.
    // Use as a plain boolean — not a function — throughout this module.

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = motionQuery.matches;
    motionQuery.addEventListener('change', e => { prefersReducedMotion = e.matches; });

    // ─── CSS injection utility ────────────────────────────────────────────────
    // Inserts a <style> tag exactly once (idempotent). Lets JS-driven behaviour
    // own its styles without touching external stylesheets.

    function injectStyles(id, css) {
        if (document.getElementById(id)) return;
        const el = document.createElement('style');
        el.id = id;
        el.textContent = css;
        document.head.appendChild(el);
    }

    // ─── 1. Metric Counters ───────────────────────────────────────────────────

    const initCounters = () => {
        const counters = document.querySelectorAll('.metric-val');
        if (!counters.length) return;

        const observer = new IntersectionObserver(entries => {
            entries.forEach(({ isIntersecting, target: counter }) => {
                if (!isIntersecting) return;

                const target  = +counter.dataset.target || 0;
                const hasPct  = counter.textContent.includes('%');

                observer.unobserve(counter);

                if (prefersReducedMotion) {
                    counter.textContent = target + (hasPct ? '%' : '');
                    return;
                }

                const t0  = performance.now();
                const tick = ts => {
                    const progress = Math.min((ts - t0) / CONFIG.counterDuration, 1);
                    counter.textContent = Math.floor(EASING.outQuart(progress) * target) + (hasPct ? '%' : '');
                    if (progress < 1) requestAnimationFrame(tick);
                    else counter.textContent = target + (hasPct ? '%' : '');
                };
                requestAnimationFrame(tick);
            });
        }, { threshold: 0.5 });

        counters.forEach(c => observer.observe(c));
    };

    // ─── 2. Card Interactions ─────────────────────────────────────────────────
    // Hover lift uses a CSS class rather than style.transform directly.
    // This prevents conflicts with the scroll-reveal system, which also writes
    // style.transform on the same elements — inline styles from two sources
    // on the same property will always clobber each other.

    const initCardInteractions = () => {
        const cards = document.querySelectorAll('.card-interactive');
        if (!cards.length) return;

        // Two-class selector (.card-interactive.card-hovered) gives specificity
        // (0,2,0) — intentionally equal to .will-animate.is-visible so source
        // order determines precedence. ds-card-hover is injected after
        // ds-scroll-anim, so hover wins on any revealed card. No !important needed.
        injectStyles('ds-card-hover',
            `.card-interactive.${CONFIG.cardHoverClass}{transform:translateY(-8px) scale(1.02);}`
        );

        const createRipple = (e, target) => {
            const ripple = document.createElement('div');
            ripple.className = 'ripple-effect';
            ripple.style.cssText = `left:${e.offsetX - 10}px;top:${e.offsetY - 10}px;`;
            target.appendChild(ripple);
            setTimeout(() => ripple.remove(), CONFIG.rippleDuration);
        };

        cards.forEach(card => {
            card.addEventListener('click',      function (e) { createRipple(e, this); });
            card.addEventListener('mouseenter', function ()  { this.classList.add(CONFIG.cardHoverClass); });
            card.addEventListener('mouseleave', function ()  { this.classList.remove(CONFIG.cardHoverClass); });
        });
    };

    // ─── 3. Shimmer Effects ───────────────────────────────────────────────────
    // Watches [data-dynamic] containers for shimmer card children via
    // MutationObserver and toggles .loading on the nearest .thread-flow ancestor.
    // The previous loadstart/loadend approach was incorrect: those events
    // are dispatched only on resource elements (img, script, link), not divs.

    const initShimmerEffects = () => {
        const containers = document.querySelectorAll('[data-dynamic]');
        if (!containers.length) return;

        const observer = new MutationObserver(mutations => {
            mutations.forEach(({ target }) => {
                const threadFlow = target.closest('.thread-flow');
                if (!threadFlow) return;
                threadFlow.classList.toggle('loading', target.querySelector('.shimmer') !== null);
            });
        });

        containers.forEach(el => observer.observe(el, { childList: true }));
    };

    // ─── 4. Impact Calculator ────────────────────────────────────────────────

    const initImpactCalculator = () => {
        const slider      = document.getElementById('impact-slider');
        const amountBtns  = document.querySelectorAll('.amount-btn');
        if (!slider) return;

        const impactLevels = {
            low:    { threshold: 50,       content: ['📚 1 Week Training Materials', '🧵 Fabric Scraps for Practice'] },
            medium: { threshold: 200,      content: ['🎓 1 Month Training Program', '✂️ Personal Sewing Kit', '🤝 Business Mentorship'] },
            high:   { threshold: Infinity, content: ['⭐ Full Sponsorship (1 Artisan)', '🏭 Industrial Machine Access', '🌍 Market Linkage Support'] },
        };

        const getLevel = v =>
            v < impactLevels.low.threshold    ? impactLevels.low :
            v < impactLevels.medium.threshold ? impactLevels.medium :
            impactLevels.high;

        const updateImpact = value => {
            const amountEl = document.getElementById('impact-amount');
            const listEl   = document.getElementById('impact-list');

            if (amountEl) {
                // Read the stable data-current attribute rather than parsing innerHTML.
                // innerHTML breaks with formatted strings like "$50" or "50 KES".
                const from = +(amountEl.dataset.current ?? 0);
                animateNumber(amountEl, from, value);
                amountEl.dataset.current = value;
            }

            if (listEl) {
                listEl.style.opacity = '0';
                setTimeout(() => {
                    listEl.innerHTML = getLevel(value).content
                        .map(item => `<li class="impact-item">${item}</li>`)
                        .join('');
                    listEl.style.opacity = '1';
                }, CONFIG.impactTransition);
            }
        };

        slider.addEventListener('input', e => updateImpact(+e.target.value), { passive: true });

        amountBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                amountBtns.forEach(b => b.classList.replace('btn-primary', 'btn-outline'));
                btn.classList.replace('btn-outline', 'btn-primary');
                const amount = +btn.dataset.amount;
                slider.value = amount;
                updateImpact(amount);
            });
        });

        updateImpact(+slider.value);
    };

    // ─── 5. Tab Switcher ─────────────────────────────────────────────────────
    // Pending timers are tracked and cancelled on each click.
    // Without this, rapid switching stacks unresolved setTimeout callbacks that
    // re-show previously-hidden content, causing visible thrashing.

    const initTabSwitcher = () => {
        const tabs     = document.querySelectorAll('.tab-btn');
        const contents = document.querySelectorAll('.tab-content');
        if (!tabs.length) return;

        const pending = [];
        const clearPending = () => { pending.splice(0).forEach(clearTimeout); };

        const hide = el => {
            el.style.opacity   = '0';
            el.style.transform = 'translateY(20px)';
            pending.push(setTimeout(() => el.classList.add('hidden'), 300));
        };

        const show = el => {
            pending.push(setTimeout(() => {
                el.classList.remove('hidden');
                requestAnimationFrame(() => {
                    el.style.opacity   = '1';
                    el.style.transform = 'translateY(0)';
                });
            }, 300));
        };

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                clearPending();
                tabs.forEach(t => { t.classList.remove('active'); t.style.transform = ''; });
                contents.forEach(hide);
                tab.classList.add('active');
                tab.style.transform = 'scale(1.05)';
                const target = document.getElementById(tab.dataset.target);
                if (target) show(target);
            });
        });
    };

    // ─── 6. Scroll Animations ────────────────────────────────────────────────

    const initScrollAnimations = () => {
        const elements = document.querySelectorAll('.card, .section > *');
        if (!elements.length || prefersReducedMotion) return;

        // Inject CSS-class–based animation states.
        // Using classes rather than inline styles avoids property conflicts with
        // other systems (hover, card interactions) that also write style.transform.
        injectStyles('ds-scroll-anim', [
            '.will-animate{',
                'opacity:0;',
                'transform:translateY(30px);',
                'transition:',
                    'opacity var(--duration-slow,600ms) var(--ease-standard,ease),',
                    'transform var(--duration-slow,600ms) var(--ease-standard,ease);',
            '}',
            '.will-animate.is-visible{',
                'opacity:1;',
                'transform:translateY(0);',
            '}',
        ].join(''));

        const viewportH = window.innerHeight;

        const observer = new IntersectionObserver(entries => {
            entries.forEach(({ isIntersecting, target }) => {
                if (!isIntersecting) return;
                observer.unobserve(target);

                // Respect a reduced-motion preference change that arrived after
                // this observer was set up (e.g. user enabled it mid-session).
                if (prefersReducedMotion) {
                    target.classList.remove('will-animate');
                    return;
                }

                target.classList.add('is-visible');
            });
        }, { threshold: CONFIG.scrollThreshold, rootMargin: CONFIG.scrollMargin });

        elements.forEach(el => {
            const { top, bottom } = el.getBoundingClientRect();
            // Elements already in the viewport at page load are skipped entirely.
            // Hiding them first causes flash-of-invisible-content when JS is slow.
            if (top < viewportH && bottom > 0) return;
            el.classList.add('will-animate');
            observer.observe(el);
        });
    };

    // ─── 7. Accessibility ────────────────────────────────────────────────────

    const initAccessibility = () => {
        const interactive = document.querySelectorAll('.card-interactive, .btn');
        if (!interactive.length) return;

        // Focus ring: :focus-visible is the correct primitive here.
        // It shows a ring only for keyboard navigation, never for mouse clicks.
        // The previous inline focus/blur handlers applied a ring on every focus
        // event — including pointer clicks — which is incorrect UX.
        // Injecting via JS is a safety net in case the stylesheet omits it.
        injectStyles('ds-focus', [
            '.card-interactive:focus-visible,',
            '.btn:focus-visible{',
                'outline:2px solid var(--col-indigo);',
                'outline-offset:2px;',
            '}',
        ].join(''));

        // Enter / Space activation: a valid enhancement for non-native-interactive
        // elements. Skipped for <button> and <a> which handle this natively.
        interactive.forEach(el => {
            if (el.tagName === 'BUTTON' || el.tagName === 'A') return;
            el.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
            });
        });

        // Zero animation durations for users who prefer reduced motion.
        // initScrollAnimations guards against prefersReducedMotion at setup time,
        // but this CSS variable update covers any duration-based transitions
        // defined in external stylesheets that aren't managed by this module.
        if (prefersReducedMotion) {
            document.documentElement.style.setProperty('--duration-normal', '0s');
            document.documentElement.style.setProperty('--duration-slow',   '0s');
        }
    };

    // ─── 8. Mobile Menu ──────────────────────────────────────────────────────

    const initMobileMenu = () => {
        const toggleBtn      = document.querySelector('.mobile-menu-toggle');
        const overlay        = document.querySelector('.mobile-menu-overlay');
        const mobileMenu     = document.querySelector('.mobile-menu');
        const closeBtn       = document.querySelector('.mobile-menu-close');
        const hamburgerLines = document.querySelectorAll('.hamburger-line');

        if (!toggleBtn || !overlay || !mobileMenu) return;

        const hasHamburger = hamburgerLines.length >= 3;

        const setHamburgerOpen = () => {
            if (!hasHamburger) return;
            hamburgerLines[0].style.transform = 'rotate(45deg) translate(6px, 6px)';
            hamburgerLines[1].style.opacity   = '0';
            hamburgerLines[2].style.transform = 'rotate(-45deg) translate(6px, -6px)';
        };

        const resetHamburger = () => {
            if (!hasHamburger) return;
            hamburgerLines[0].style.transform = '';
            hamburgerLines[1].style.opacity   = '';
            hamburgerLines[2].style.transform = '';
        };

        const openMenu = () => {
            overlay.classList.add('active');
            mobileMenu.classList.add('active');
            document.body.style.overflow = 'hidden';
            toggleBtn.setAttribute('aria-expanded', 'true');
            setHamburgerOpen();
        };

        const closeMenu = () => {
            overlay.classList.remove('active');
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
            toggleBtn.setAttribute('aria-expanded', 'false');
            resetHamburger();
        };

        toggleBtn.addEventListener('click', () =>
            overlay.classList.contains('active') ? closeMenu() : openMenu()
        );

        if (closeBtn) closeBtn.addEventListener('click', closeMenu);
        overlay.addEventListener('click', closeMenu);
        mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && overlay.classList.contains('active')) closeMenu();
        });
    };

    // ─── 9. Performance Monitoring ───────────────────────────────────────────
    // Development-only. Logging interaction timing in production is noisy,
    // unnecessary, and leaks implementation details to the browser console.

    const initPerformanceMonitoring = () => {
        if (!IS_DEV) return;

        window.addEventListener('load', () => {
            const [nav] = performance.getEntriesByType('navigation');
            if (nav) log(`Page load: ${Math.round(nav.loadEventEnd - nav.fetchStart)}ms`);
        });

        try {
            const obs = new PerformanceObserver(list => {
                list.getEntries().forEach(entry => {
                    if (entry.interactionId > 0) {
                        log(`Interaction "${entry.name}": ${Math.round(entry.processingEnd - entry.processingStart)}ms`);
                    }
                });
            });
            obs.observe({ entryTypes: ['event'] });
        } catch {
            // event timing not supported in this browser — silently skip
        }
    };

    // ─── Utilities ────────────────────────────────────────────────────────────

    /**
     * Animate a numeric text node from `start` to `end`.
     * Jumps immediately if the user prefers reduced motion.
     *
     * @param {HTMLElement} el
     * @param {number}      start
     * @param {number}      end
     */
    const animateNumber = (el, start, end) => {
        if (prefersReducedMotion) { el.textContent = end; return; }
        const t0  = performance.now();
        const tick = ts => {
            const p = Math.min((ts - t0) / CONFIG.numberAnimDuration, 1);
            el.textContent = Math.floor(start + (end - start) * EASING.outCubic(p));
            if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    };

    // ─── Initialization ───────────────────────────────────────────────────────

    async function init() {
        const modules = [
            ['Counters',            initCounters            ],
            ['Card Interactions',   initCardInteractions    ],
            ['Shimmer Effects',     initShimmerEffects      ],
            ['Impact Calculator',   initImpactCalculator    ],
            ['Tab Switcher',        initTabSwitcher         ],
            ['Scroll Animations',   initScrollAnimations    ],
            ['Mobile Menu',         initMobileMenu          ],
            ['Accessibility',       initAccessibility       ],
            ['Perf Monitor',        initPerformanceMonitoring],
        ];

        for (const [name, fn] of modules) {
            try { fn(); }
            catch (err) { console.error(`[DesignSystem] ✗ ${name}:`, err); }
        }

        log('Ready');
    }

    // ─── Public API ───────────────────────────────────────────────────────────

    return {
        init,
        animateNumber,
        getConfig: () => ({ ...CONFIG }),
        getEasing: () => ({ ...EASING }),
    };
})();

AppInit.register('DesignSystem', DesignSystem);