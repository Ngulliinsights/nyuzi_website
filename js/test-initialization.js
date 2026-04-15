/**
 * JavaScript Initialization Test Suite v1.1
 * Run in the browser console to verify all modules are healthy.
 *
 * Usage:   Copy-paste the entire file into the browser DevTools console.
 * Expected: All checks show ✅ — warnings (⚠️) are non-fatal but worth investigating.
 *
 * Changes from v1.0:
 * - Added BrandIntegration and ShopSystem to expected module list
 * - Added DonateModule to expected list
 * - Graceful handling when tests run before AppInit is ready
 * - Helper debugAppInit() now shows all registered globals
 */

(function runTestSuite() {
    'use strict';

    console.clear();
    console.log('%c🧪 JS INITIALIZATION TEST SUITE', 'font-size:16px;font-weight:bold;color:#3A4E7A;');
    console.log('%c══════════════════════════════════════════', 'color:#3A4E7A;');

    /* --------------------------------------------------------
       1. AppInit System
       -------------------------------------------------------- */
    console.log('\n%c1. AppInit System', 'font-weight:bold;');
    try {
        if (typeof window.AppInit === 'undefined') {
            console.error('❌ AppInit not found on window — is app-init.js loaded?');
        } else {
            console.log('✅ AppInit found');
            const status = AppInit.getStatus();
            console.log(`   Initialized : ${status.isInitialized}`);
            console.log(`   Total time  : ${status.totalDuration ?? '(pending)'}ms`);
        }
    } catch (e) { console.error('❌ AppInit check threw:', e.message); }

    /* --------------------------------------------------------
       2. Module Registration
       -------------------------------------------------------- */
    console.log('\n%c2. Module Registration', 'font-weight:bold;');
    try {
        const expected = [
            'DataService',
            'DesignSystem',
            'WhatsAppIntegration',
            'BrandIntegration',
            'ShopSystem',       // only on shop pages; ⚠️ if absent elsewhere is OK
            'ShopExtensions',   // only on shop pages
            'DonateModule'      // only on donate page
        ];

        const status     = AppInit.getStatus();
        const registered = new Set(status.modules.map(m => m.name));

        expected.forEach(name => {
            if (registered.has(name)) {
                const entry = status.modules.find(m => m.name === name);
                const icon  = entry.initialized ? '✅' : '⏳';
                const err   = entry.error ? ` ⚠️ Error: ${entry.error}` : '';
                console.log(`${icon} ${name}  (${entry.duration?.toFixed(1) ?? 0}ms)${err}`);
            } else {
                // Not every module is registered on every page — warn only
                console.warn(`⚠️  ${name} not registered (expected only on relevant pages)`);
            }
        });
    } catch (e) { console.error('❌ Module registration check threw:', e.message); }

    /* --------------------------------------------------------
       3. Module Public APIs
       -------------------------------------------------------- */
    console.log('\n%c3. Module Public APIs', 'font-weight:bold;');

    function checkAPI(globalName, methods, alias) {
        const obj = window[globalName] ?? (alias ? window[alias] : undefined);
        if (!obj) { console.warn(`⚠️  ${globalName} not on window`); return; }
        console.log(`✅ ${globalName}`);
        methods.forEach(m => {
            const ok = typeof obj[m] === 'function';
            console.log(`   ${ok ? '✅' : '❌'} .${m}()`);
        });
    }

    checkAPI('DataService',  ['get', 'getMetrics', 'getTalent', 'getPrograms', 'getTestimonials']);
    checkAPI('DesignSystem', ['init', 'getConfig', 'animateNumber']);
    checkAPI('NyuziWhatsApp', ['getLink', 'getLinkForContext', 'openChat', 'getPhoneNumber', 'getContext', 'isReady', 'reinit']);
    checkAPI('BrandIntegration', ['init', 'getLogoVariant', 'setupFavicon']);
    checkAPI('ShopSystem',   ['getProducts', 'getProductById', 'loadProducts']);
    checkAPI('ShopExtensions', ['sortProducts', 'addToWishlist', 'highlightQuery']);

    // Backward-compat aliases
    console.log('\n%c3b. Backward-compat aliases', 'font-weight:bold;');
    ['API', 'Render'].forEach(name => {
        const ok = typeof window[name] !== 'undefined';
        console.log(`${ok ? '✅' : '⚠️ '} window.${name}`);
    });

    /* --------------------------------------------------------
       4. WhatsApp URL correctness
       -------------------------------------------------------- */
    console.log('\n%c4. WhatsApp URL Correctness', 'font-weight:bold;');
    try {
        const wa = window.NyuziWhatsApp;
        if (wa) {
            const link   = wa.getLink('Test message');
            const phone  = wa.getPhoneNumber();
            const hasCC  = phone.startsWith('254') || phone.startsWith('+254');
            const noZero = !link.includes('wa.me/0');   // leading zero bug check
            console.log(`${hasCC  ? '✅' : '❌'} Phone has country code: ${phone}`);
            console.log(`${noZero ? '✅' : '❌'} URL has no leading zero: ${link}`);
            console.log(`   Full link: ${link}`);
        } else {
            console.warn('⚠️  NyuziWhatsApp not available — skipping URL check');
        }
    } catch (e) { console.error('❌ WhatsApp URL check threw:', e.message); }

    /* --------------------------------------------------------
       5. Ready Event
       -------------------------------------------------------- */
    console.log('\n%c5. App Ready Event', 'font-weight:bold;');
    try {
        if (AppInit?.isReady()) {
            console.log('✅ App already initialized');
        } else {
            console.log('⏳ Waiting for nyuzi:app:ready (max 5s)…');
            let fired = false;
            const handler = () => {
                fired = true;
                console.log('✅ nyuzi:app:ready fired');
                document.removeEventListener('nyuzi:app:ready', handler);
            };
            document.addEventListener('nyuzi:app:ready', handler);
            setTimeout(() => {
                if (!fired) console.warn('⚠️  nyuzi:app:ready did not fire within 5 seconds');
            }, 5000);
        }
    } catch (e) { console.error('❌ Ready-event check threw:', e.message); }

    /* --------------------------------------------------------
       6. Performance Metrics
       -------------------------------------------------------- */
    console.log('\n%c6. Performance Snapshot', 'font-weight:bold;');
    try {
        const status = AppInit.getStatus();
        console.log(`   App total : ${status.totalDuration ?? 'pending'}ms`);
        console.table(status.modules.map(({ name, initialized, duration, error }) => ({
            name, initialized, 'ms': duration?.toFixed(1) ?? '—', error: error ?? '—'
        })));

        if (status.errors.length) {
            console.error(`❌ ${status.errors.length} initialization error(s):`);
            status.errors.forEach(e => console.error(`   ${e.module}: ${e.message}`));
        } else {
            console.log('✅ No initialization errors');
        }
    } catch (e) { console.error('❌ Performance snapshot threw:', e.message); }

    /* --------------------------------------------------------
       Summary
       -------------------------------------------------------- */
    console.log('\n%c══════════════════════════════════════════', 'color:#3A4E7A;');
    console.log('%c✨ Test Suite Complete', 'font-size:14px;font-weight:bold;color:#3A4E7A;');
    console.log('%c══════════════════════════════════════════', 'color:#3A4E7A;');
    console.log('\n%c📋 Next Steps:', 'font-weight:bold;color:#D4772B;');
    console.log('  1. All modules should show initialized: true');
    console.log('  2. WhatsApp URL must NOT contain "wa.me/0..."');
    console.log('  3. Test on iOS Safari and Android Chrome');
    console.log('  4. Verify cart persists across same-session navigation');
    console.log('  5. Check console for any ❌ errors above');

    /* --------------------------------------------------------
       Debug helper
       -------------------------------------------------------- */
    window.debugAppInit = function () {
        console.clear();
        console.log('%cAPP DEBUG', 'font-size:16px;font-weight:bold;');
        const status = AppInit.getStatus();
        console.log('Status:',         status);
        console.log('DataService:',    window.DataService ?? window.API);
        console.log('DesignSystem:',   window.DesignSystem);
        console.log('WhatsApp:',       window.NyuziWhatsApp);
        console.log('BrandIntegration:', window.BrandIntegration);
        console.log('ShopSystem:',     window.ShopSystem);
        console.log('ShopExtensions:', window.ShopExtensions);
    };

    console.log('\n💡 Tip: call debugAppInit() anytime for a full globals snapshot');
})();