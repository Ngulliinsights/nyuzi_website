/**
 * ==============================================
 * APP INITIALIZATION CONTROLLER v1.1
 * Central coordination for all application modules
 * ==============================================
 *
 * Purpose:
 * - Unified single-source-of-truth for app startup
 * - Prevents race conditions from multiple DOMContentLoaded handlers
 * - Controls initialization order (dependency-sorted)
 * - Provides readyPromise for async consumers
 * - Enables performance monitoring of startup
 *
 * @version 1.1.0
 */

const AppInit = (() => {
  'use strict';

  /* ==============================================
     STATE
     ============================================== */

  const state = {
    isInitialized: false,
    isInitializing: false,
    modules: new Map(),
    startTime: performance.now(),
    initOrder: [],
    errors: []
  };

  /* ==============================================
     READY PROMISE
     ============================================== */

  let resolveReady, rejectReady;

  const readyPromise = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });

  /* ==============================================
     UTILITIES
     ============================================== */

  function isDev() {
    const { hostname, port } = window.location;
    return hostname === 'localhost' || hostname === '127.0.0.1' ||
           hostname.includes('dev') || port !== '';
  }

  function logDev(...args) {
    if (isDev()) console.log('[AppInit]', ...args);
  }

  /* ==============================================
     CORE METHODS
     ============================================== */

  /**
   * Register a module with the initialization system.
   * Late registrations (after init) are run immediately.
   *
   * @param {string}          name         - Unique module name
   * @param {Object|Function} module       - Module with .init(), or a bare function
   * @param {string[]}        dependencies - Names of modules this depends on
   */
  function register(name, module, dependencies = []) {
    if (state.isInitialized) {
      console.warn(`[AppInit] Late registration: ${name}. Running immediately.`);
      try {
        typeof module.init === 'function' ? module.init() : module();
      } catch (e) {
        console.error(`[AppInit] Error lazy-loading ${name}:`, e);
      }
      return;
    }

    if (state.modules.has(name)) {
      console.warn(`[AppInit] Module "${name}" already registered — skipping.`);
      return;
    }

    state.modules.set(name, { name, module, dependencies, initialized: false, duration: 0, error: null });
    logDev(`✅ Registered: ${name}`, dependencies.length ? { dependencies } : '');
  }

  /**
   * Initialize all registered modules in topological order.
   * Errors in individual modules are caught and recorded; init continues.
   *
   * @returns {Promise<Object>} Resolves with { duration, moduleOrder, errors }
   */
  async function initialize() {
    if (state.isInitialized || state.isInitializing) {
      if (state.isInitialized) console.warn('[AppInit] Already initialized.');
      else console.warn('[AppInit] Initialization already in progress.');
      return readyPromise;
    }

    state.isInitializing = true;
    const t0 = performance.now();

    try {
      const sortedNames = topologicalSort();

      for (const name of sortedNames) {
        const entry = state.modules.get(name);
        try {
          const t1 = performance.now();
          if (typeof entry.module.init === 'function') {
            await entry.module.init();
          } else if (typeof entry.module === 'function') {
            await entry.module();
          }
          entry.duration = performance.now() - t1;
          entry.initialized = true;
          state.initOrder.push(name);
          logDev(`⏱️ ${name} → ${entry.duration.toFixed(1)}ms`);
        } catch (error) {
          entry.error = error;
          state.errors.push({ module: name, error });
          console.error(`[AppInit] ✗ ${name}:`, error);
        }
      }

      const totalDuration = performance.now() - t0;
      state.isInitialized = true;
      state.isInitializing = false;

      logDev(`✨ Ready in ${totalDuration.toFixed(1)}ms`, {
        modules: state.initOrder,
        errors: state.errors.length
      });

      const detail = { duration: totalDuration, moduleOrder: state.initOrder, errors: state.errors };
      resolveReady(detail);
      document.dispatchEvent(new CustomEvent('nyuzi:app:ready', { detail }));

    } catch (error) {
      state.isInitializing = false;
      console.error('[AppInit] Fatal initialization error:', error);
      state.errors.push({ module: 'AppInit', error });
      rejectReady(error);
      document.dispatchEvent(new CustomEvent('nyuzi:app:error', {
        detail: { error, errors: state.errors }
      }));
    }

    return readyPromise;
  }

  /**
   * Topological sort — ensures each module's dependencies run first.
   * Detects (and warns about) circular dependencies.
   *
   * @returns {string[]} Ordered list of module names
   */
  function topologicalSort() {
    const sorted = [];
    const visited = new Set();
    const visiting = new Set();

    function visit(name) {
      if (visited.has(name)) return;
      if (visiting.has(name)) {
        console.warn(`[AppInit] Circular dependency detected at: ${name}`);
        return;
      }
      visiting.add(name);
      const entry = state.modules.get(name);
      if (entry?.dependencies) {
        entry.dependencies.forEach(dep => {
          state.modules.has(dep)
            ? visit(dep)
            : console.warn(`[AppInit] Missing dependency "${dep}" for "${name}"`);
        });
      }
      visiting.delete(name);
      visited.add(name);
      sorted.push(name);
    }

    state.modules.forEach((_, name) => visit(name));
    return sorted;
  }

  /* ==============================================
     PUBLIC QUERY METHODS
     ============================================== */

  /**
   * Returns a snapshot of the current initialization state.
   * @returns {Object}
   */
  function getStatus() {
    return {
      isInitialized: state.isInitialized,
      isInitializing: state.isInitializing,
      modules: Array.from(state.modules.values()).map(({ name, initialized, duration, error, dependencies }) => ({
        name, initialized, duration, dependencies,
        error: error ? error.message : null
      })),
      initOrder: state.initOrder,
      errors: state.errors.map(e => ({ module: e.module, message: e.error.message })),
      totalDuration: state.isInitialized ? Math.round(performance.now() - state.startTime) : null
    };
  }

  /**
   * Check whether a specific module (or the whole app) is initialized.
   * @param {string} [moduleName]
   * @returns {boolean}
   */
  function isReady(moduleName) {
    if (!moduleName) return state.isInitialized;
    return state.modules.get(moduleName)?.initialized ?? false;
  }

  /** @returns {Promise} Resolves when the app is fully initialized. */
  function waitForReady() { return readyPromise; }

  /**
   * Retrieve a registered module by name.
   * @param {string} name
   * @returns {Object|null}
   */
  function getModule(name) {
    return state.modules.get(name)?.module ?? null;
  }

  /* ==============================================
     AUTO-INITIALIZATION
     ============================================== */

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    // DOM already parsed — defer one tick so all synchronous module
    // registrations (in other <script> tags) complete first.
    setTimeout(initialize, 0);
  }

  /* ==============================================
     PUBLIC API
     ============================================== */

  return {
    register,
    initialize,
    getStatus,
    isReady,
    waitForReady,
    getModule,
    readyPromise,
    _state: () => state   // for debugging only
  };
})();

// Expose globally so every module loaded in any order can call AppInit.register()
window.AppInit = AppInit;

/* ==============================================
   USAGE REFERENCE
   ==============================================

   // Register a module:
   AppInit.register('MyModule', { init: async () => { ... } }, ['dependency']);

   // Wait for full readiness:
   AppInit.waitForReady().then(({ duration, moduleOrder, errors }) => { ... });

   // React to the ready event:
   document.addEventListener('nyuzi:app:ready', e => {
     console.log('App ready in', e.detail.duration.toFixed(0), 'ms');
   });

   // Inspect status from the console:
   AppInit.getStatus();
*/