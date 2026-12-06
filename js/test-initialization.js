/**
 * JavaScript Initialization Test Suite v1.2
 * Run in the browser console to verify all modules are healthy.
 *
 * Usage:   Copy-paste the entire file into the browser DevTools console.
 * Expected: All checks show ✅ — warnings (⚠️) are non-fatal but worth investigating.
 *
 * Changes from v1.1:
 * - Removed console.clear() — was silently wiping unrelated DevTools output
 * - Replaced flat console.log() blocks with console.group() for collapsible sections
 * - checkAPI() alias param removed (was dead code); now accepts an optional
 *   `extra` array of non-function members (e.g. version strings) to verify
 * - NyuziWhatsApp check updated for v2.3 API: destroy(), getMessage(), getConfig()
 * - DonateModule added to section 3 API checks (was listed but never verified)
 * - WhatsApp URL check: redundant .startsWith('254') branch removed; getPhoneNumber()
 *   always returns '+254…' so only the '+254' branch was ever reached
 * - status.errors access guarded with nullish fallback (was throwing when absent)
 * - Ready-event listener uses AbortController for reliable cleanup
 * - Added pass/fail counter; final line shows overall result
 * - debugAppInit() no longer re-registers if already defined in the session
 * - version property verified on NyuziWhatsApp
 */

(function runTestSuite() {
  'use strict';

  /* ============================================================
     COUNTERS & HELPERS
     ============================================================ */

  let passed = 0;
  let warned = 0;
  let failed = 0;

  function pass(msg)  { console.log(`✅ ${msg}`);   passed++; }
  function warn(msg)  { console.warn(`⚠️  ${msg}`); warned++; }
  function fail(msg)  { console.error(`❌ ${msg}`); failed++; }

  function guard(label, fn) {
    try {
      fn();
    } catch (e) {
      fail(`${label} threw: ${e.message}`);
    }
  }

  /* ============================================================
     HEADER
     ============================================================ */

  console.log(
    '%c🧪 JS INITIALIZATION TEST SUITE v1.2',
    'font-size:16px;font-weight:bold;color:#3A4E7A;'
  );
  console.log('%c══════════════════════════════════════════', 'color:#3A4E7A;');

  /* ============================================================
     1. AppInit System
     ============================================================ */

  console.group('1. AppInit System');
  guard('AppInit check', () => {
    if (typeof window.AppInit === 'undefined') {
      fail('AppInit not found on window — is app-init.js loaded?');
    } else {
      pass('AppInit found');
      const status = AppInit.getStatus();
      console.log(`   Initialized : ${status.isInitialized}`);
      console.log(`   Total time  : ${status.totalDuration ?? '(pending)'}ms`);
    }
  });
  console.groupEnd();

  /* ============================================================
     2. Module Registration
     ============================================================ */

  console.group('2. Module Registration');
  guard('Module registration check', () => {
    // Modules marked page-specific will warn (not fail) if absent
    const modules = [
      { name: 'DataService'        },
      { name: 'DesignSystem'       },
      { name: 'WhatsAppIntegration'},
      { name: 'BrandIntegration'   },
      { name: 'ShopSystem',     pageSpecific: true },
      { name: 'ShopExtensions', pageSpecific: true },
      { name: 'DonateModule',   pageSpecific: true }
    ];

    const status     = AppInit.getStatus();
    const registered = new Map(status.modules.map(m => [m.name, m]));

    modules.forEach(({ name, pageSpecific }) => {
      const entry = registered.get(name);
      if (!entry) {
        pageSpecific
          ? warn(`${name} not registered (expected only on relevant pages)`)
          : fail(`${name} not registered`);
        return;
      }

      const duration = entry.duration?.toFixed(1) ?? '0';
      const errNote  = entry.error ? `  ⚠️ Error: ${entry.error}` : '';

      if (entry.initialized) {
        pass(`${name}  (${duration}ms)${errNote}`);
      } else {
        warn(`${name} registered but not yet initialized  (${duration}ms)${errNote}`);
      }
    });
  });
  console.groupEnd();

  /* ============================================================
     3. Module Public APIs
     ============================================================ */

  /**
   * Verify a module's public surface.
   *
   * @param {string}   globalName - window[globalName] is the object under test.
   * @param {string[]} methods    - Method names that must be typeof 'function'.
   * @param {string[]} [props]    - Non-function members that must be present (e.g. version).
   */
  function checkAPI(globalName, methods, props = []) {
    console.group(globalName);
    const obj = window[globalName];
    if (!obj) {
      warn(`${globalName} not found on window`);
      console.groupEnd();
      return;
    }
    pass(globalName);

    methods.forEach(m => {
      typeof obj[m] === 'function'
        ? pass(`.${m}()`)
        : fail(`.${m}() missing or not a function`);
    });

    props.forEach(p => {
      obj[p] !== undefined
        ? pass(`.${p} = ${JSON.stringify(obj[p])}`)
        : fail(`.${p} missing`);
    });

    console.groupEnd();
  }

  console.group('3. Module Public APIs');

  checkAPI('DataService', [
    'get', 'getMetrics', 'getTalent', 'getPrograms', 'getTestimonials'
  ]);

  checkAPI('DesignSystem', [
    'init', 'getConfig', 'animateNumber'
  ]);

  // NyuziWhatsApp is the global alias for WhatsAppIntegration (v2.3)
  checkAPI('NyuziWhatsApp', [
    'getLink', 'getLinkForContext', 'openChat',
    'getPhoneNumber', 'getContext', 'getMessage',
    'getConfig', 'isReady', 'reinit', 'destroy'
  ], ['version']);

  checkAPI('BrandIntegration', [
    'init', 'getLogoVariant', 'setupFavicon'
  ]);

  checkAPI('ShopSystem', [
    'getProducts', 'getProductById', 'loadProducts'
  ]);

  checkAPI('ShopExtensions', [
    'sortProducts', 'addToWishlist', 'highlightQuery'
  ]);

  // Page-specific — warn only if absent, don't fail
  guard('DonateModule presence', () => {
    if (window.DonateModule) {
      checkAPI('DonateModule', ['init', 'openDonationFlow', 'getConfig']);
    } else {
      warn('DonateModule not on window (expected only on the donate page)');
    }
  });

  console.groupEnd(); // 3. Module Public APIs

  /* ============================================================
     3b. Backward-compat aliases
     ============================================================ */

  console.group('3b. Backward-compat aliases');
  guard('Alias check', () => {
    ['API', 'Render'].forEach(name => {
      typeof window[name] !== 'undefined'
        ? pass(`window.${name}`)
        : warn(`window.${name} not defined`);
    });
  });
  console.groupEnd();

  /* ============================================================
     4. WhatsApp URL Correctness
     ============================================================ */

  console.group('4. WhatsApp URL Correctness');
  guard('WhatsApp URL check', () => {
    const wa = window.NyuziWhatsApp;
    if (!wa) {
      warn('NyuziWhatsApp not available — skipping URL check');
      return;
    }

    const link  = wa.getLink('Test message');
    const phone = wa.getPhoneNumber();                  // always '+254...'

    phone.startsWith('+254')
      ? pass(`Phone has country code: ${phone}`)
      : fail(`Phone missing country code: ${phone}`);

    !link.includes('wa.me/0')
      ? pass(`URL has no leading zero: ${link}`)
      : fail(`URL has leading zero (bug): ${link}`);

    link.startsWith('https://wa.me/')
      ? pass('URL uses correct wa.me domain')
      : fail(`Unexpected URL format: ${link}`);

    link.includes('?text=')
      ? pass('URL includes pre-filled text parameter')
      : fail('URL missing text parameter');

    wa.version
      ? pass(`Module version: ${wa.version}`)
      : warn('version property not exposed');

    console.log(`   Full link: ${link}`);
  });
  console.groupEnd();

  /* ============================================================
     5. Ready Event
     ============================================================ */

  console.group('5. App Ready Event');
  guard('Ready event check', () => {
    if (typeof AppInit === 'undefined') {
      warn('AppInit unavailable — skipping ready-event check');
      return;
    }

    if (AppInit.isReady()) {
      pass('App already initialized');
      return;
    }

    console.log('⏳ Waiting for nyuzi:app:ready (max 5 s)…');

    // AbortController gives us clean, one-shot listener removal
    const ac      = new AbortController();
    let   fired   = false;
    const timeout = setTimeout(() => {
      if (!fired) {
        warn('nyuzi:app:ready did not fire within 5 seconds');
        ac.abort();
      }
    }, 5000);

    document.addEventListener('nyuzi:app:ready', () => {
      fired = true;
      clearTimeout(timeout);
      ac.abort();
      pass('nyuzi:app:ready fired');
    }, { signal: ac.signal });
  });
  console.groupEnd();

  /* ============================================================
     6. Performance Snapshot
     ============================================================ */

  console.group('6. Performance Snapshot');
  guard('Performance snapshot', () => {
    const status = AppInit.getStatus();
    console.log(`   App total : ${status.totalDuration ?? 'pending'}ms`);

    console.table(
      status.modules.map(({ name, initialized, duration, error }) => ({
        name,
        initialized,
        'ms': duration?.toFixed(1) ?? '—',
        error: error ?? '—'
      }))
    );

    const errors = status.errors ?? [];
    if (errors.length) {
      fail(`${errors.length} initialization error(s):`);
      errors.forEach(e => console.error(`   ${e.module}: ${e.message}`));
    } else {
      pass('No initialization errors');
    }
  });
  console.groupEnd();

  /* ============================================================
     SUMMARY
     ============================================================ */

  const total   = passed + warned + failed;
  const overall = failed === 0 ? '✅ PASS' : '❌ FAIL';

  console.log('\n%c══════════════════════════════════════════', 'color:#3A4E7A;');
  console.log(
    `%c${overall} — ${passed}/${total} passed  •  ${warned} warning(s)  •  ${failed} failure(s)`,
    `font-size:14px;font-weight:bold;color:${failed === 0 ? '#2e7d32' : '#c62828'};`
  );
  console.log('%c══════════════════════════════════════════', 'color:#3A4E7A;');

  console.log('\n%c📋 Next Steps:', 'font-weight:bold;color:#D4772B;');
  console.log('  1. All core modules should show initialized: true');
  console.log('  2. WhatsApp URL must NOT contain "wa.me/0…"');
  console.log('  3. Test on iOS Safari and Android Chrome');
  console.log('  4. Verify cart persists across same-session navigation');
  console.log('  5. Investigate any ❌ failures above before deploying');

  /* ============================================================
     DEBUG HELPER
     ============================================================ */

  if (!window.debugAppInit) {
    window.debugAppInit = function () {
      console.group('%cAPP DEBUG SNAPSHOT', 'font-size:14px;font-weight:bold;');
      console.log('AppInit status:',   AppInit?.getStatus());
      console.log('DataService:',      window.DataService   ?? window.API);
      console.log('DesignSystem:',     window.DesignSystem);
      console.log('NyuziWhatsApp:',    window.NyuziWhatsApp);
      console.log('BrandIntegration:', window.BrandIntegration);
      console.log('ShopSystem:',       window.ShopSystem);
      console.log('ShopExtensions:',   window.ShopExtensions);
      console.log('DonateModule:',     window.DonateModule);
      console.groupEnd();
    };
    console.log('\n💡 Tip: call debugAppInit() for a full globals snapshot');
  } else {
    console.log('\n💡 debugAppInit() already registered — call it anytime');
  }
})();