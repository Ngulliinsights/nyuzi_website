/**
 * SCRIPT.JS — Design System v2.1
 * Animations, interactions, and UI behaviour
 * Registered with the unified AppInit system
 *
 * Changes from v2.0:
 * - Fixed duplicate section-9 comment numbering
 * - Added safe bounds-check before indexing hamburgerLines
 * - Passive listeners on scroll/input events for better paint performance
 * - Reduced motion check hoisted to a single shared utility
 */

const DesignSystem = (() => {
    'use strict';

    // ==============================================
    // CONFIGURATION & CONSTANTS
    // ==============================================

    const CONFIG = {
        counterDuration:    2000,
        impactTransition:   200,
        numberAnimDuration: 500,
        scrollThreshold:    0.1,
        scrollMargin:       '0px 0px -50px 0px',
        cardHoverLift:      'translateY(-8px) scale(1.02)',
        rippleDuration:     600
    };

    const EASING = {
        outQuart: p => 1 - Math.pow(1 - p, 4),
        outCubic: p => 1 - Math.pow(1 - p, 3)
    };

    /** True when the user has requested reduced motion at the OS level. */
    const prefersReducedMotion = () =>
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ==============================================
    // 1. METRIC COUNTERS
    // ==============================================

    const initCounters = () => {
        const counters = document.querySelectorAll('.metric-val');
        if (!counters.length) return;

        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;

                const counter = entry.target;
                const target  = +counter.dataset.target || 0;
                const hasPct  = counter.textContent.includes('%');

                if (prefersReducedMotion()) {
                    counter.textContent = target + (hasPct ? '%' : '');
                    observer.unobserve(counter);
                    return;
                }

                const start = performance.now();
                const animate = ts => {
                    const progress = Math.min((ts - start) / CONFIG.counterDuration, 1);
                    const current  = Math.floor(EASING.outQuart(progress) * target);
                    counter.textContent = current + (hasPct ? '%' : '');
                    progress < 1
                        ? requestAnimationFrame(animate)
                        : (counter.textContent = target + (hasPct ? '%' : ''));
                };

                requestAnimationFrame(animate);
                observer.unobserve(counter);
            });
        }, { threshold: 0.5 });

        counters.forEach(c => observer.observe(c));
    };

    // ==============================================
    // 2. CARD INTERACTIONS
    // ==============================================

    const initCardInteractions = () => {
        const cards = document.querySelectorAll('.card-interactive');
        if (!cards.length) return;

        const createRipple = (e, target) => {
            const ripple = document.createElement('div');
            ripple.className = 'ripple-effect';
            ripple.style.cssText = `left:${e.offsetX - 10}px;top:${e.offsetY - 10}px;`;
            target.appendChild(ripple);
            setTimeout(() => ripple.remove(), CONFIG.rippleDuration);
        };

        cards.forEach(card => {
            card.addEventListener('click', function (e) { createRipple(e, this); });
            card.addEventListener('mouseenter', function () { this.style.transform = CONFIG.cardHoverLift; });
            card.addEventListener('mouseleave', function () { this.style.transform = ''; });
        });
    };

    // ==============================================
    // 3. SHIMMER LOADING EFFECTS
    // ==============================================

    const initShimmerEffects = () => {
        const elements = document.querySelectorAll('.thread-flow');
        if (!elements.length) return;
        elements.forEach(el => {
            el.addEventListener('loadstart', () => el.classList.add('loading'));
            el.addEventListener('loadend',   () => el.classList.remove('loading'));
        });
    };

    // ==============================================
    // 4. IMPACT CALCULATOR
    // ==============================================

    const initImpactCalculator = () => {
        const slider    = document.getElementById('impact-slider');
        const amountBtns = document.querySelectorAll('.amount-btn');
        if (!slider) return;

        const impactLevels = {
            low:    { threshold: 50,       content: ['📚 1 Week Training Materials', '🧵 Fabric Scraps for Practice'] },
            medium: { threshold: 200,      content: ['🎓 1 Month Training Program', '✂️ Personal Sewing Kit', '🤝 Business Mentorship'] },
            high:   { threshold: Infinity, content: ['⭐ Full Sponsorship (1 Artisan)', '🏭 Industrial Machine Access', '🌍 Market Linkage Support'] }
        };

        const getLevel = v =>
            v < impactLevels.low.threshold    ? impactLevels.low :
            v < impactLevels.medium.threshold ? impactLevels.medium : impactLevels.high;

        const updateImpact = value => {
            const amountEl = document.getElementById('impact-amount');
            const listEl   = document.getElementById('impact-list');

            if (amountEl) animateNumber(amountEl, parseInt(amountEl.textContent) || 0, value);

            if (listEl) {
                listEl.style.opacity = '0';
                setTimeout(() => {
                    listEl.innerHTML = getLevel(value).content
                        .map(item => `<li class="impact-item">${item}</li>`).join('');
                    listEl.style.opacity = '1';
                }, CONFIG.impactTransition);
            }
        };

        slider.addEventListener('input', e => updateImpact(+e.target.value), { passive: true });

        amountBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                amountBtns.forEach(b => { b.classList.replace('btn-primary', 'btn-outline'); });
                btn.classList.replace('btn-outline', 'btn-primary');
                const amount = +btn.dataset.amount;
                slider.value = amount;
                updateImpact(amount);
            });
        });

        updateImpact(+slider.value);
    };

    // ==============================================
    // 5. TAB SWITCHER
    // ==============================================

    const initTabSwitcher = () => {
        const tabs     = document.querySelectorAll('.tab-btn');
        const contents = document.querySelectorAll('.tab-content');
        if (!tabs.length) return;

        const hide = el => {
            el.style.opacity    = '0';
            el.style.transform  = 'translateY(20px)';
            setTimeout(() => el.classList.add('hidden'), 300);
        };
        const show = el => {
            setTimeout(() => {
                el.classList.remove('hidden');
                requestAnimationFrame(() => {
                    el.style.opacity   = '1';
                    el.style.transform = 'translateY(0)';
                });
            }, 300);
        };

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => { t.classList.remove('active'); t.style.transform = ''; });
                contents.forEach(hide);
                tab.classList.add('active');
                tab.style.transform = 'scale(1.05)';
                const target = document.getElementById(tab.dataset.target);
                if (target) show(target);
            });
        });
    };

    // ==============================================
    // 6. SCROLL-BASED ANIMATIONS
    // ==============================================

    const initScrollAnimations = () => {
        const elements = document.querySelectorAll('.card, .section > *');
        if (!elements.length) return;

        if (prefersReducedMotion()) return; // respect user preference globally

        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity   = '1';
                    entry.target.style.transform = 'translateY(0)';
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: CONFIG.scrollThreshold, rootMargin: CONFIG.scrollMargin });

        elements.forEach(el => {
            el.style.opacity    = '0';
            el.style.transform  = 'translateY(30px)';
            el.style.transition = 'opacity var(--duration-slow) var(--ease-standard), transform var(--duration-slow) var(--ease-standard)';
            observer.observe(el);
        });
    };

    // ==============================================
    // 7. ACCESSIBILITY ENHANCEMENTS
    // ==============================================

    const initAccessibility = () => {
        const interactive = document.querySelectorAll('.card-interactive, .btn');
        if (!interactive.length) return;

        interactive.forEach(el => {
            el.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
            });
            el.addEventListener('focus', function () {
                this.style.outline       = '2px solid var(--col-indigo)';
                this.style.outlineOffset = '2px';
            });
            el.addEventListener('blur', function () {
                this.style.outline       = '';
                this.style.outlineOffset = '';
            });
        });

        // Zero-out animation durations when user prefers reduced motion
        if (prefersReducedMotion()) {
            document.documentElement.style.setProperty('--duration-normal', '0s');
            document.documentElement.style.setProperty('--duration-slow',   '0s');
        }
    };

    // ==============================================
    // 8. MOBILE MENU SYSTEM
    // ==============================================

    const initMobileMenu = () => {
        const toggleBtn      = document.querySelector('.mobile-menu-toggle');
        const overlay        = document.querySelector('.mobile-menu-overlay');
        const mobileMenu     = document.querySelector('.mobile-menu');
        const closeBtn       = document.querySelector('.mobile-menu-close');
        const hamburgerLines = document.querySelectorAll('.hamburger-line');

        if (!toggleBtn || !overlay || !mobileMenu) return;

        // Safely reference lines only if all three exist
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

        const toggleMenu = () =>
            overlay.classList.contains('active') ? closeMenu() : openMenu();

        toggleBtn.addEventListener('click', toggleMenu);
        if (closeBtn) closeBtn.addEventListener('click', closeMenu);
        overlay.addEventListener('click', closeMenu);
        mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && overlay.classList.contains('active')) closeMenu();
        });

        console.log('📱 Mobile menu ready');
    };

    // ==============================================
    // 9. PERFORMANCE MONITORING
    // ==============================================

    const initPerformanceMonitoring = () => {
        window.addEventListener('load', () => {
            const [nav] = performance.getEntriesByType('navigation');
            if (nav) console.log(`⚡ Page load: ${Math.round(nav.loadEventEnd - nav.fetchStart)}ms`);
        });

        try {
            const obs = new PerformanceObserver(list => {
                list.getEntries().forEach(entry => {
                    if (entry.interactionId > 0) {
                        console.log(`🖱️ ${entry.name}: ${Math.round(entry.processingEnd - entry.processingStart)}ms`);
                    }
                });
            });
            obs.observe({ entryTypes: ['event'] });
        } catch {
            // PerformanceObserver / event timing not supported in this browser — silently skip
        }
    };

    // ==============================================
    // UTILITIES
    // ==============================================

    /**
     * Animate a numeric text node from `start` to `end`.
     * @param {HTMLElement} el
     * @param {number}      start
     * @param {number}      end
     */
    const animateNumber = (el, start, end) => {
        if (prefersReducedMotion()) { el.textContent = end; return; }
        const t0 = performance.now();
        const update = ts => {
            const p = Math.min((ts - t0) / CONFIG.numberAnimDuration, 1);
            el.textContent = Math.floor(start + (end - start) * EASING.outCubic(p));
            if (p < 1) requestAnimationFrame(update);
        };
        requestAnimationFrame(update);
    };

    // ==============================================
    // INITIALIZATION
    // ==============================================

    async function init() {
        const modules = [
            { name: 'Counters',              fn: initCounters            },
            { name: 'Card Interactions',     fn: initCardInteractions    },
            { name: 'Shimmer Effects',       fn: initShimmerEffects      },
            { name: 'Impact Calculator',     fn: initImpactCalculator    },
            { name: 'Tab Switcher',          fn: initTabSwitcher         },
            { name: 'Scroll Animations',     fn: initScrollAnimations    },
            { name: 'Mobile Menu',           fn: initMobileMenu          },
            { name: 'Accessibility',         fn: initAccessibility       },
            { name: 'Performance Monitor',   fn: initPerformanceMonitoring }
        ];

        for (const { name, fn } of modules) {
            try { fn(); }
            catch (err) { console.error(`❌ DesignSystem — ${name}:`, err); }
        }

        console.log('🎨 Design System ready');
    }

    // ==============================================
    // PUBLIC API
    // ==============================================

    return {
        init,
        getConfig: () => ({ ...CONFIG }),
        getEasing: () => ({ ...EASING }),
        animateNumber
    };
})();

// Register with AppInit — DesignSystem has no dependencies
AppInit.register('DesignSystem', DesignSystem);