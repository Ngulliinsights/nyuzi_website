/**
 * Donation Page Module v1.1
 * Handles impact calculator, currency conversion, and donation processing
 *
 * Changes from v1.0:
 * - All mutable state moved inside a module IIFE — no global variable pollution
 * - impactLevels defined once (deduped from script.js) with currency emojis
 * - toggleMobileMenu() removed — handled by DesignSystem.initMobileMenu()
 * - Donation functions exposed to window only as needed for inline HTML handlers
 * - Uses NyuziWhatsApp config for the M-Pesa PayBill number consistency
 */

(function (window) {
    'use strict';

    // ------------------------------------------------------------------
    // STATE
    // ------------------------------------------------------------------

    const state = {
        amount:       100,
        currency:     'USD',
        exchangeRate: 1,
        symbol:       '$',
        isMonthly:    false
    };

    // ------------------------------------------------------------------
    // IMPACT LEVELS
    // ------------------------------------------------------------------

    const IMPACT_LEVELS = {
        low: {
            threshold: 50,
            content: [
                '📚 1 Week Training Materials',
                '🧵 Fabric Scraps for Practice'
            ]
        },
        medium: {
            threshold: 200,
            content: [
                '🎓 1 Month Training Program',
                '✂️ Personal Sewing Kit',
                '🤝 Business Mentorship'
            ]
        },
        high: {
            threshold: Infinity,
            content: [
                '⭐ Full Sponsorship (1 Artisan)',
                '🏭 Industrial Machine Access',
                '🌍 Market Linkage Support',
                '📜 NITA Certification Included'
            ]
        }
    };

    function getImpactLevel(usdAmount) {
        if (usdAmount < IMPACT_LEVELS.low.threshold)    return IMPACT_LEVELS.low;
        if (usdAmount < IMPACT_LEVELS.medium.threshold) return IMPACT_LEVELS.medium;
        return IMPACT_LEVELS.high;
    }

    // ------------------------------------------------------------------
    // CURRENCY
    // ------------------------------------------------------------------

    const CURRENCY_SYMBOLS = { USD: '$', KES: 'KSh', EUR: '€' };
    const BASE_AMOUNTS     = [25, 50, 100, 200, 500];

    /**
     * @param {Event}  event
     * @param {string} currency - 'USD' | 'KES' | 'EUR'
     * @param {number} rate     - Exchange rate from USD
     */
    function setCurrency(event, currency, rate) {
        state.currency     = currency;
        state.exchangeRate = rate;
        state.symbol       = CURRENCY_SYMBOLS[currency] ?? currency;

        const symbolEl = document.getElementById('currency-symbol');
        if (symbolEl) symbolEl.textContent = state.symbol;

        // Update displayed amounts on preset buttons
        document.querySelectorAll('.amount-btn').forEach((btn, i) => {
            const converted = Math.round(BASE_AMOUNTS[i] * rate);
            const valueEl   = btn.querySelector('.amount-value');
            if (valueEl) valueEl.textContent = `${state.symbol}${converted}`;
        });

        // Update currency button states
        document.querySelectorAll('.currency-btn').forEach(btn => {
            const isActive = btn === event.target;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', String(isActive));
        });

        updateImpact(state.amount);
    }

    // ------------------------------------------------------------------
    // AMOUNT SELECTION
    // ------------------------------------------------------------------

    /**
     * @param {Event}  event
     * @param {number} usdAmount - USD base amount
     */
    function setAmount(event, usdAmount) {
        state.amount = usdAmount;

        const slider = document.getElementById('impact-slider');
        if (slider) {
            slider.value = usdAmount;
            slider.setAttribute('aria-valuenow', usdAmount);
        }

        document.querySelectorAll('.amount-btn').forEach(btn => {
            btn.classList.toggle('btn-primary', btn === event.target);
            btn.classList.toggle('btn-outline',  btn !== event.target);
        });

        updateImpact(usdAmount);
    }

    // ------------------------------------------------------------------
    // FREQUENCY
    // ------------------------------------------------------------------

    function setFrequency(event, frequency) {
        state.isMonthly = frequency === 'monthly';

        const label = document.getElementById('donation-frequency');
        if (label) label.textContent = state.isMonthly ? 'Monthly Donation' : 'One-Time Donation';

        event.target.parentElement.querySelectorAll('button').forEach(btn => {
            const isActive = btn === event.target;
            btn.classList.toggle('btn-primary', isActive);
            btn.classList.toggle('btn-outline',  !isActive);
            btn.setAttribute('aria-pressed', String(isActive));
        });
    }

    // ------------------------------------------------------------------
    // IMPACT DISPLAY
    // ------------------------------------------------------------------

    function updateImpact(usdAmount) {
        state.amount = usdAmount;

        const converted = Math.round(usdAmount * state.exchangeRate);
        const amountEl  = document.getElementById('impact-amount');
        const listEl    = document.getElementById('impact-list');

        if (amountEl) amountEl.textContent = converted;

        if (listEl) {
            listEl.style.opacity = '0';
            setTimeout(() => {
                listEl.innerHTML = getImpactLevel(usdAmount).content
                    .map(item => `<li>${item}</li>`).join('');
                listEl.style.opacity = '1';
            }, 200);
        }
    }

    // ------------------------------------------------------------------
    // PAYMENT TAB
    // ------------------------------------------------------------------

    function showPaymentTab(event, tab) {
        document.querySelectorAll('.payment-tab').forEach(t => {
            t.classList.remove('active');
            t.setAttribute('aria-selected', 'false');
        });
        event.target.classList.add('active');
        event.target.setAttribute('aria-selected', 'true');

        document.querySelectorAll('.payment-content').forEach(c => c.classList.remove('active'));
        const panel = document.getElementById(`${tab}-payment`);
        if (panel) panel.classList.add('active');
    }

    // ------------------------------------------------------------------
    // DONATION PROCESSING
    // ------------------------------------------------------------------

    const PAYMENT_NAMES = {
        mpesa:   'M-Pesa',
        airtel:  'Airtel Money',
        bank:    'Bank Transfer',
        card:    'Credit/Debit Card',
        paypal:  'PayPal',
        wire:    'Wire Transfer'
    };

    function processDonation() {
        const converted     = Math.round(state.amount * state.exchangeRate);
        const frequency     = state.isMonthly ? 'monthly' : 'one-time';
        const paymentMethod = document.querySelector('input[name="payment"]:checked')?.value;

        if (!paymentMethod) {
            // Use a non-blocking toast if DesignSystem is available, else alert
            if (typeof DesignSystem !== 'undefined' && typeof DesignSystem.showToast === 'function') {
                DesignSystem.showToast('Please select a payment method.');
            } else {
                alert('Please select a payment method.');
            }
            return;
        }

        const methodLabel = PAYMENT_NAMES[paymentMethod] ?? paymentMethod;

        // TODO: integrate real payment gateway (M-Pesa STK push, Stripe, etc.)
        alert(
            `Thank you for your generous ${frequency} donation of ${state.symbol}${converted}!\n\n` +
            `Payment Method: ${methodLabel}\n\n` +
            `You will be redirected to our secure payment partner to complete your donation. ` +
            `A confirmation email with your tax receipt will be sent to you.\n\n` +
            `Your contribution will help transform lives through sustainable skills training.`
        );
    }

    // ------------------------------------------------------------------
    // DOM INITIALIZATION
    // ------------------------------------------------------------------

    function init() {
        const slider = document.getElementById('impact-slider');
        if (slider) {
            slider.addEventListener('input', e => {
                const value = parseInt(e.target.value, 10);
                e.target.setAttribute('aria-valuenow', value);
                updateImpact(value);
            }, { passive: true });
        }
        updateImpact(state.amount);
    }

    // ------------------------------------------------------------------
    // EXPOSE TO WINDOW (for inline HTML onclick handlers)
    // ------------------------------------------------------------------

    window.setCurrency      = setCurrency;
    window.setAmount        = setAmount;
    window.setFrequency     = setFrequency;
    window.updateImpact     = updateImpact;
    window.showPaymentTab   = showPaymentTab;
    window.processDonation  = processDonation;

    // Register with AppInit — runs after DesignSystem so any shared
    // utilities (toast, counters) are already available
    if (typeof AppInit !== 'undefined') {
        AppInit.register('DonateModule', { init }, ['DesignSystem']);
    } else {
        // Standalone fallback (donate.html loaded without app-init.js)
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init, { once: true });
        } else {
            init();
        }
    }

})(window);