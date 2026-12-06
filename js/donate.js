/**
 * ==============================================
 * DONATE PAGE MODULE v1.2
 * Impact calculator, currency conversion, seat
 * visualisation, scroll animations, and payment
 * processing for donate.html
 *
 * Registered with AppInit (depends on DesignSystem).
 * Falls back to DOMContentLoaded when AppInit is absent.
 *
 * Changes from v1.1:
 * - Merged inline <script> into this module — single source of truth
 * - All DOM refs resolved once in cacheElements() — no repeated getElementById calls
 * - WHAT_FUNDS lookup replaced with a sorted threshold array (one find() call)
 * - renderSeats() uses DocumentFragment — one DOM write instead of 20
 * - animateHeroFill() uses double-rAF instead of setTimeout for reliable paint
 * - IntersectionObserver disconnects after all .fade-up targets are visible
 * - initPayMethodHighlight() uses event delegation — one listener per section
 * - updateDonateButton() centralised; called from setAmount() and setFrequency()
 * - window exposure uses Object.assign — explicit, auditable surface
 * - All magic numbers promoted to named constants
 * ==============================================
 */

(function (window) {
    'use strict';

    // ------------------------------------------------------------------
    // CONSTANTS
    // ------------------------------------------------------------------

    const TOTAL_SEATS  = 20;
    const FUNDED_SEATS = 12;
    const AMOUNT_MIN   = 10;
    const AMOUNT_MAX   = 500;
    const DEFAULT_USD  = 100;

    /** @type {Readonly<Record<string, string>>} */
    const CURRENCY_SYMBOLS = Object.freeze({ USD: '$', KES: 'KSh', EUR: '€' });

    /** @type {Readonly<Record<string, string>>} */
    const PAYMENT_NAMES = Object.freeze({
        'mpesa':    'M-Pesa',
        'airtel':   'Airtel Money',
        'bank-kes': 'Bank Transfer (KES)',
        'card':     'Card',
        'paypal':   'PayPal',
        'wire':     'Wire Transfer',
    });

    /**
     * Threshold-based copy for the "what your gift funds" panel.
     * Entries are checked in order; first match (amt <= max) wins.
     *
     * @type {ReadonlyArray<{max: number, text: string}>}
     */
    const WHAT_FUNDS = Object.freeze([
        { max: 29,       text: "Fatuma's personal sewing kit — tools she'll own forever." },
        { max: 74,       text: "One full week of expert instruction for a Cohort #7 artisan." },
        { max: 149,      text: "A full month of training — including the NITA certification exam fee." },
        { max: 349,      text: "Half a complete training placement, covered start to finish." },
        { max: Infinity, text: "One complete journey — day one to job placement. One life, transformed." },
    ]);

    // ------------------------------------------------------------------
    // STATE
    // ------------------------------------------------------------------

    const state = {
        baseAmount: DEFAULT_USD,
        currency:   'USD',
        rate:       1,
        symbol:     '$',
        frequency:  'once',
    };

    // ------------------------------------------------------------------
    // DOM CACHE  (populated once in cacheElements)
    // ------------------------------------------------------------------

    /** @type {Record<string, HTMLElement|null>} */
    let els = {};

    function cacheElements() {
        const $ = id => document.getElementById(id);
        els = {
            amt:           $('amt'),
            sym:           $('sym'),
            slider:        $('slider'),
            freqLabel:     $('freq-label'),
            whatFundsText: $('what-funds-text'),
            donateBtn:     $('donate-btn'),
            payLocal:      $('pay-local'),
            payIntl:       $('pay-intl'),
            seatDots:      $('seat-dots'),
            heroFill:      $('hero-fill'),
            freqOnce:      $('freq-once'),
            freqMonthly:   $('freq-monthly'),
        };
    }

    // ------------------------------------------------------------------
    // HELPERS
    // ------------------------------------------------------------------

    /**
     * Returns the "what this funds" copy for a given USD amount.
     *
     * @param {number} usdAmt
     * @returns {string}
     */
    function getWhatFunds(usdAmt) {
        return (WHAT_FUNDS.find(t => usdAmt <= t.max) ?? WHAT_FUNDS.at(-1)).text;
    }

    /**
     * Shows a toast via DesignSystem when available; falls back to alert.
     *
     * @param {string} message
     */
    function notify(message) {
        if (typeof DesignSystem !== 'undefined' && typeof DesignSystem.showToast === 'function') {
            DesignSystem.showToast(message);
        } else {
            alert(message);
        }
    }

    // ------------------------------------------------------------------
    // AMOUNT
    // ------------------------------------------------------------------

    /**
     * Updates all amount-dependent UI: display, slider, preset buttons,
     * "what funds" copy, donate button, and moment list highlight.
     *
     * @param {number} usdAmt  Raw USD input (clamped internally)
     */
    function setAmount(usdAmt) {
        state.baseAmount = Math.max(AMOUNT_MIN, Math.min(AMOUNT_MAX, usdAmt));
        const display = Math.round(state.baseAmount * state.rate);

        if (els.amt)    els.amt.textContent = display.toLocaleString();

        if (els.slider) {
            els.slider.value = state.baseAmount;
            els.slider.setAttribute('aria-valuenow', state.baseAmount);
        }

        if (els.whatFundsText) {
            els.whatFundsText.textContent = getWhatFunds(state.baseAmount);
        }

        // Sync preset amount buttons
        document.querySelectorAll('.amt-btn').forEach(btn => {
            const active = parseInt(btn.dataset.val, 10) === state.baseAmount;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
        });

        _updateDonateButton(display);
        _updateMomentHighlight(state.baseAmount);
    }

    // ------------------------------------------------------------------
    // CURRENCY
    // ------------------------------------------------------------------

    /**
     * Switches active currency, updates symbol, and re-renders all
     * amount-dependent UI at the new rate.
     *
     * @param {MouseEvent} event
     * @param {string}     code    'USD' | 'KES' | 'EUR'
     * @param {number}     rate    Multiplier from USD
     */
    function setCurrency(event, code, rate) {
        state.currency = code;
        state.rate     = rate;
        state.symbol   = CURRENCY_SYMBOLS[code] ?? code;

        if (els.sym) els.sym.textContent = state.symbol;

        document.querySelectorAll('.curr-btn').forEach(btn => {
            const active = btn === event.currentTarget;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
        });

        setAmount(state.baseAmount); // re-render with new rate
    }

    // ------------------------------------------------------------------
    // FREQUENCY
    // ------------------------------------------------------------------

    /**
     * Toggles one-time / monthly frequency and updates related UI.
     *
     * @param {'once'|'monthly'} type
     */
    function setFrequency(type) {
        state.frequency = type;
        const isMonthly = type === 'monthly';

        if (els.freqOnce) {
            els.freqOnce.classList.toggle('active', !isMonthly);
            els.freqOnce.setAttribute('aria-pressed', String(!isMonthly));
        }
        if (els.freqMonthly) {
            els.freqMonthly.classList.toggle('active', isMonthly);
            els.freqMonthly.setAttribute('aria-pressed', String(isMonthly));
        }
        if (els.freqLabel) {
            els.freqLabel.textContent = isMonthly ? 'Monthly donation' : 'One-time donation';
        }

        _updateDonateButton(Math.round(state.baseAmount * state.rate));
    }

    // ------------------------------------------------------------------
    // DONATE BUTTON  (private — always derived, never set directly)
    // ------------------------------------------------------------------

    /**
     * @param {number} displayAmt  Pre-converted, pre-rounded display amount
     */
    function _updateDonateButton(displayAmt) {
        if (!els.donateBtn) return;
        const verb = state.frequency === 'monthly' ? 'Give Monthly —' : 'Fund This —';
        els.donateBtn.textContent = `${verb} ${state.symbol}${displayAmt.toLocaleString()}`;
    }

    // ------------------------------------------------------------------
    // MOMENT HIGHLIGHT  (private)
    // ------------------------------------------------------------------

    /** @param {number} usdAmt */
    function _updateMomentHighlight(usdAmt) {
        document.querySelectorAll('.moment-item').forEach(item => {
            const min    = parseInt(item.dataset.min, 10);
            const max    = parseInt(item.dataset.max, 10);
            const active = usdAmt >= min && usdAmt <= max;
            item.classList.toggle('active', active);
            item.setAttribute('aria-current', String(active));
        });
    }

    // ------------------------------------------------------------------
    // PAYMENT TABS
    // ------------------------------------------------------------------

    /**
     * Switches between local-KE and international payment method panels.
     *
     * @param {'local'|'intl'} tab
     */
    function showPayTab(tab) {
        const isLocal = tab === 'local';
        if (els.payLocal) els.payLocal.classList.toggle('hidden', !isLocal);
        if (els.payIntl)  els.payIntl.classList.toggle('hidden', isLocal);

        document.querySelectorAll('.pay-tab').forEach((btn, i) => {
            const active = isLocal ? i === 0 : i === 1;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-selected', String(active));
        });
    }

    // ------------------------------------------------------------------
    // DONATION PROCESSING
    // ------------------------------------------------------------------

    function processDonation() {
        const method = document.querySelector('input[name="pm"]:checked')?.value;
        if (!method) {
            notify('Please select a payment method.');
            return;
        }

        const amt   = Math.round(state.baseAmount * state.rate);
        const freq  = state.frequency === 'monthly' ? 'Monthly' : 'One-time';
        const label = PAYMENT_NAMES[method] ?? method;

        // TODO: Integrate real payment gateway (M-Pesa STK push, Stripe, etc.)
        alert(
            `Redirecting to secure payment:\n` +
            `${state.symbol}${amt.toLocaleString()} · ${freq} · ${label}\n\n` +
            `(Payment gateway integration point)`
        );
    }

    // ------------------------------------------------------------------
    // SEAT VISUALISATION
    // ------------------------------------------------------------------

    /** Renders the cohort seat-dot grid using a single DocumentFragment write. */
    function renderSeats() {
        if (!els.seatDots) return;

        const fragment = document.createDocumentFragment();

        for (let i = 0; i < TOTAL_SEATS; i++) {
            const dot = document.createElement('div');

            if (i < FUNDED_SEATS) {
                dot.className = 'seat filled';
                dot.setAttribute('aria-label', 'Funded place');
            } else if (i === FUNDED_SEATS) {
                dot.className   = 'seat yours';
                dot.textContent = '?';
                dot.setAttribute('aria-label', 'Your potential place');
            } else {
                dot.className = 'seat';
                dot.setAttribute('aria-label', 'Unfunded place');
            }

            fragment.appendChild(dot);
        }

        els.seatDots.appendChild(fragment);
    }

    // ------------------------------------------------------------------
    // SCROLL ANIMATIONS
    // ------------------------------------------------------------------

    /** Attaches a self-cleaning IntersectionObserver to all .fade-up elements. */
    function initScrollAnimations() {
        const targets = [...document.querySelectorAll('.fade-up')];
        if (!targets.length) return;

        let remaining = targets.length;

        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(({ isIntersecting, target }) => {
                if (!isIntersecting) return;
                target.classList.add('visible');
                obs.unobserve(target);
                if (--remaining === 0) obs.disconnect();
            });
        }, { threshold: 0.12 });

        targets.forEach(el => observer.observe(el));
    }

    // ------------------------------------------------------------------
    // HERO PROGRESS FILL
    // ------------------------------------------------------------------

    /**
     * Animates the hero thread-fill bar.
     * Double-rAF guarantees the browser has painted the initial 0-width
     * state before the transition fires — more reliable than setTimeout(0).
     */
    function animateHeroFill() {
        if (!els.heroFill) return;
        requestAnimationFrame(() => {
            requestAnimationFrame(() => { els.heroFill.style.width = '60%'; });
        });
    }

    // ------------------------------------------------------------------
    // PAY METHOD HIGHLIGHT
    // ------------------------------------------------------------------

    /**
     * Uses event delegation so one listener covers all .pay-method labels
     * within each .pay-methods section, including dynamically added ones.
     */
    function initPayMethodHighlight() {
        document.querySelectorAll('.pay-methods').forEach(section => {
            section.addEventListener('click', ({ target }) => {
                const label = target.closest('.pay-method');
                if (!label) return;
                section.querySelectorAll('.pay-method').forEach(l => {
                    l.classList.toggle('active', l === label);
                });
            });
        });
    }

    // ------------------------------------------------------------------
    // SLIDER
    // ------------------------------------------------------------------

    function initSlider() {
        if (!els.slider) return;
        els.slider.addEventListener('input', e => {
            setAmount(parseInt(e.target.value, 10));
        }, { passive: true });
    }

    // ------------------------------------------------------------------
    // PUBLIC API  (exposed to window for inline HTML onclick handlers)
    // ------------------------------------------------------------------

    Object.assign(window, {
        /** Called by preset amount buttons: onclick="setCalcAmount(25)" */
        setCalcAmount: amt  => setAmount(amt),
        /** Called by currency buttons:   onclick="setCurr(event,'KES',130)" */
        setCurr:       (e, code, rate) => setCurrency(e, code, rate),
        /** Called by frequency buttons:  onclick="setFreq('monthly')" */
        setFreq:       type => setFrequency(type),
        /** Called by payment tab buttons: onclick="showTab('intl')" */
        showTab:       tab  => showPayTab(tab),
        /** Called by the donate button:  onclick="handleDonate()" */
        handleDonate:  ()   => processDonation(),
    });

    // ------------------------------------------------------------------
    // INIT
    // ------------------------------------------------------------------

    function init() {
        cacheElements();
        renderSeats();
        initScrollAnimations();
        initPayMethodHighlight();
        initSlider();
        animateHeroFill();
        setAmount(DEFAULT_USD);          // sets amount, buttons, moment highlight
        setFrequency(state.frequency);   // sets frequency toggle to default state
    }

    // Register with AppInit (after DesignSystem so notify() can use toast)
    if (typeof AppInit !== 'undefined') {
        AppInit.register('DonateModule', { init }, ['DesignSystem']);
    } else {
        // Standalone fallback for donate.html loaded without app-init.js
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init, { once: true });
        } else {
            init();
        }
    }

})(window);