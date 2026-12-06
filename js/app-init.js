/**
 * AppInit v1.2
 * Central application initialization controller.
 *
 * Changes from v1.1:
 * - IS_DEV evaluated once at load time (no repeated window.location reads)
 * - Dev detection uses explicit hostname/port allowlists — port !== '' was
 *   too broad and would flag any staging URL with a non-standard port
 * - Late registrations queue as microtasks (Promise.resolve().then()) so
 *   async module errors are caught and reported correctly
 * - Overall initialization guarded by INIT_TIMEOUT_MS to surface hung modules
 * - reset() added for testing and hot-reload (dev-only)
 * - _state debug accessor is gated behind IS_DEV to avoid production exposure
 * - createState() / makeReadyPromise() factored out to support reset()
 * - topologicalSort() uses for...of for readability; cycle warning is actionable
 */

const AppInit = (() => {
    'use strict';

    // ─── Configuration ────────────────────────────────────────────────────────

    const INIT_TIMEOUT_MS = 15_000;  // Halt and warn if total init exceeds this

    // ─── Dev detection (evaluated once at module load) ────────────────────────

    const DEV_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1']);
    const DEV_PORTS     = new Set(['1234', '3000', '4000', '5000', '5173', '8000', '8080', '9000']);

    const IS_DEV = (() => {
        const { hostname, port } = window.location;
        return (
            DEV_HOSTNAMES.has(hostname)   ||
            hostname.endsWith('.local')   ||
            hostname.startsWith('dev.')   ||
            hostname.includes('-dev.')    ||
            DEV_PORTS.has(port)
        );
    })();

    function log(...args) {
        if (IS_DEV) console.log('[AppInit]', ...args);
    }

    // ─── State factory ────────────────────────────────────────────────────────
    // Factored out so reset() can produce a clean slate without redefining state shape.

    function createState() {
        return {
            isInitialized:  false,
            isInitializing: false,
            modules:        new Map(),   // name → ModuleEntry
            startTime:      performance.now(),
            initOrder:      [],          // names in the order they completed
            errors:         [],          // { module, error }
        };
    }

    let state = createState();

    // ─── Ready promise factory ────────────────────────────────────────────────
    // Factored out for the same reason as createState().

    let resolveReady, rejectReady;

    function makeReadyPromise() {
        return new Promise((res, rej) => {
            resolveReady = res;
            rejectReady  = rej;
        });
    }

    let readyPromise = makeReadyPromise();

    // ─── Core: register ───────────────────────────────────────────────────────

    /**
     * Register a module with the initialization system.
     *
     * Late registrations (after init completes) run immediately as a microtask
     * so async errors in the module are correctly reported.
     *
     * @param {string}          name
     * @param {Object|Function} module       - Expose .init(), or be a bare async function
     * @param {string[]}        [dependencies=[]]
     */
    function register(name, module, dependencies = []) {
        if (state.isInitialized) {
            console.warn(`[AppInit] Late registration: "${name}" — running immediately.`);
            const fn = typeof module.init === 'function' ? () => module.init() : module;
            Promise.resolve()
                .then(fn)
                .catch(e => console.error(`[AppInit] Error in late-loaded "${name}":`, e));
            return;
        }

        if (state.modules.has(name)) {
            console.warn(`[AppInit] "${name}" already registered — skipping.`);
            return;
        }

        state.modules.set(name, {
            name, module, dependencies,
            initialized: false, duration: 0, error: null,
        });
        log(`✓ Registered: ${name}`, dependencies.length ? `[deps: ${dependencies.join(', ')}]` : '');
    }

    // ─── Core: initialize ────────────────────────────────────────────────────

    /**
     * Run all registered modules in topological (dependency) order.
     *
     * Individual module errors are caught and recorded; the remaining modules
     * continue to run. A timeout guard prevents hung modules from blocking forever.
     *
     * @returns {Promise<{ duration: number, moduleOrder: string[], errors: Array }>}
     */
    async function initialize() {
        if (state.isInitialized || state.isInitializing) {
            if (state.isInitialized) console.warn('[AppInit] Already initialized.');
            return readyPromise;
        }

        state.isInitializing = true;

        const timeoutHandle = setTimeout(() => {
            console.error(`[AppInit] Initialization timed out after ${INIT_TIMEOUT_MS}ms.`);
            rejectReady(new Error(`AppInit timed out after ${INIT_TIMEOUT_MS}ms`));
        }, INIT_TIMEOUT_MS);

        try {
            for (const name of topologicalSort()) {
                const entry = state.modules.get(name);
                const t0    = performance.now();
                try {
                    if      (typeof entry.module.init === 'function') await entry.module.init();
                    else if (typeof entry.module      === 'function') await entry.module();
                    entry.duration    = performance.now() - t0;
                    entry.initialized = true;
                    state.initOrder.push(name);
                    log(`⏱ ${name} — ${entry.duration.toFixed(1)}ms`);
                } catch (err) {
                    entry.error = err;
                    state.errors.push({ module: name, error: err });
                    console.error(`[AppInit] ✗ ${name}:`, err);
                }
            }

            state.isInitialized  = true;
            state.isInitializing = false;
            clearTimeout(timeoutHandle);

            const totalDuration = performance.now() - state.startTime;
            log(`✨ Ready — ${totalDuration.toFixed(1)}ms · ${state.initOrder.length} module(s) · ${state.errors.length} error(s)`);

            const detail = { duration: totalDuration, moduleOrder: state.initOrder, errors: state.errors };
            resolveReady(detail);
            document.dispatchEvent(new CustomEvent('nyuzi:app:ready', { detail }));

        } catch (err) {
            state.isInitializing = false;
            clearTimeout(timeoutHandle);
            state.errors.push({ module: 'AppInit', error: err });
            console.error('[AppInit] Fatal error during initialization:', err);
            rejectReady(err);
            document.dispatchEvent(new CustomEvent('nyuzi:app:error', {
                detail: { error: err, errors: state.errors },
            }));
        }

        return readyPromise;
    }

    // ─── Core: topological sort ───────────────────────────────────────────────

    /**
     * Sort registered modules so every dependency runs before its dependent.
     * Cycles produce a warning and are skipped to avoid infinite recursion.
     * Missing (unregistered) dependencies produce a warning and are skipped.
     *
     * @returns {string[]} Module names in safe initialization order
     */
    function topologicalSort() {
        const sorted   = [];
        const visited  = new Set();
        const visiting = new Set();  // tracks the current DFS path for cycle detection

        function visit(name) {
            if (visited.has(name))  return;
            if (visiting.has(name)) {
                console.warn(`[AppInit] Circular dependency at "${name}" — skipped to prevent infinite loop.`);
                return;
            }

            visiting.add(name);

            for (const dep of state.modules.get(name)?.dependencies ?? []) {
                if (state.modules.has(dep)) {
                    visit(dep);
                } else {
                    console.warn(`[AppInit] Missing dependency "${dep}" for "${name}" — not registered.`);
                }
            }

            visiting.delete(name);
            visited.add(name);
            sorted.push(name);
        }

        for (const name of state.modules.keys()) visit(name);
        return sorted;
    }

    // ─── Query methods ────────────────────────────────────────────────────────

    /**
     * Snapshot of current initialization state. Safe to call at any time.
     * @returns {Object}
     */
    function getStatus() {
        return {
            isInitialized:  state.isInitialized,
            isInitializing: state.isInitializing,
            initOrder:      [...state.initOrder],
            totalDuration:  state.isInitialized ? Math.round(performance.now() - state.startTime) : null,
            errors:         state.errors.map(e => ({ module: e.module, message: e.error.message })),
            modules:        Array.from(state.modules.values()).map(
                ({ name, initialized, duration, error, dependencies }) => ({
                    name, initialized, duration, dependencies,
                    error: error?.message ?? null,
                })
            ),
        };
    }

    /**
     * Check initialization status.
     * @param  {string} [moduleName] - Omit to check the whole app.
     * @returns {boolean}
     */
    function isReady(moduleName) {
        return moduleName
            ? (state.modules.get(moduleName)?.initialized ?? false)
            : state.isInitialized;
    }

    /** @returns {Promise} Resolves with result detail when fully initialized. */
    function waitForReady() { return readyPromise; }

    /**
     * Retrieve a registered module instance by name.
     * @param  {string} name
     * @returns {Object|Function|null}
     */
    function getModule(name) {
        return state.modules.get(name)?.module ?? null;
    }

    /**
     * Reset all state. Dev-only — intended for testing and hot-reload.
     * After reset, new modules may be registered and initialize() called again.
     */
    function reset() {
        if (!IS_DEV) {
            console.warn('[AppInit] reset() is only available in development.');
            return;
        }
        state        = createState();
        readyPromise = makeReadyPromise();
        log('State reset — ready for re-initialization.');
    }

    // ─── Auto-initialization ─────────────────────────────────────────────────

    if (document.readyState === 'loading') {
        // Normal case: scripts are deferred and DOM is not yet ready.
        document.addEventListener('DOMContentLoaded', initialize, { once: true });
    } else {
        // DOM already parsed (e.g. script injected dynamically).
        // Defer one tick so all synchronous AppInit.register() calls in sibling
        // <script defer> tags finish before we start running modules.
        setTimeout(initialize, 0);
    }

    // ─── Public API ───────────────────────────────────────────────────────────

    const publicAPI = {
        register,
        initialize,
        getStatus,
        isReady,
        waitForReady,
        getModule,
        get readyPromise() { return readyPromise; },
    };

    // Debug tools are only exposed in development builds.
    if (IS_DEV) {
        publicAPI.reset  = reset;
        publicAPI._state = () => state;
    }

    return publicAPI;
})();

// Expose globally so every module loaded in any order can call AppInit.register().
window.AppInit = AppInit;

/* ─── Usage reference ────────────────────────────────────────────────────────

   // Register a module with a dependency:
   AppInit.register('MyModule', { init: async () => { ... } }, ['DataService']);

   // Wait for full readiness:
   AppInit.waitForReady().then(({ duration, moduleOrder, errors }) => { ... });

   // React via event (useful in non-module scripts):
   document.addEventListener('nyuzi:app:ready', e => {
     console.log('App ready in', e.detail.duration.toFixed(0), 'ms');
   });

   // Inspect from the browser console (dev only):
   AppInit.getStatus();
   AppInit._state();
   AppInit.reset();

──────────────────────────────────────────────────────────────────────────── */