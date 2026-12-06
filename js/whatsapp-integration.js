/**
 * ==============================================
 * WHATSAPP INTEGRATION MODULE v2.4
 * Context-aware messaging · analytics · a11y
 * Registered with the unified AppInit system
 * ==============================================
 *
 * Changes from v2.3:
 *
 * Fixes
 * - Offline links were only dimmed (pointer-events: none), so keyboard users
 *   could still follow them. Clicks are now blocked in JS and emit
 *   'nyuzi:whatsapp:offline'. The original tooltip is restored on reconnect
 *   (the "offline" title used to stick)
 * - CONFIG.onOffline could never be assigned (CONFIG is frozen and private);
 *   replaced by setOfflineHandler(fn)
 * - Context lookups matched inherited properties, so ?page=constructor
 *   resolved to a function. Only own keys of CONFIG.messages match now
 * - A value-less data-custom-message attribute is now honoured
 * - Page context is re-detected on every refresh, so reinit() works after
 *   SPA route changes
 * - init(): concurrent calls share one run, waits for DOMContentLoaded,
 *   doesn't retry config errors, reports a failure once (not per attempt)
 *   and resolves true/false; destroy() cancels a pending retry
 * - Public methods no longer use `this` (safe to pass as callbacks);
 *   reinit() only force-reinitialises on a literal true
 * - openChat() reports to gtag/dataLayer like link clicks do, ignores
 *   non-string messages (e.g. a click Event) and always adds noopener
 * - Existing rel values are merged with noopener/noreferrer, not skipped
 * - Works without AppInit (warns, then initialises itself) and always sets
 *   window.NyuziWhatsApp
 *
 * Performance
 * - Phone number validated and normalised once at load
 * - Observer ignores DOM changes that add no WhatsApp links; attributes are
 *   written only when their value changes
 * - One selector, one click handler, one tracking path
 *
 * Accessibility
 * - Dropped role="button" on links and the no-op aria-live on the FAB
 * - Default aria-label no longer replaces visible link text (WCAG 2.5.3)
 * - Connectivity changes announced through a polite live region
 *
 * @version 2.4.0
 */

/* global AppInit, gtag, dataLayer, Sentry */

const WhatsAppIntegration = (() => {
  'use strict';

  const VERSION = '2.4.0';
  const ORG     = 'Nyuzi za Fursa';

  /* ============================================
     CONFIGURATION
     ============================================ */

  const CONFIG = Object.freeze({
    phoneNumber:      '0708245875',   // Local format; leading 0 stripped at URL build
    countryCode:      '+254',
    organizationName: ORG,
    responseTime:     'within minutes',
    businessHours:    '8:00 AM – 6:00 PM EAT',

    enableAnalytics:        true,
    enableOfflineDetection: true,
    enableAccessibility:    true,
    enableVisualFeedback:   true,

    analyticsDebounceMs: 500,   // Repeat clicks inside this window are ignored
    observerDebounceMs:  250,   // Batches DOM changes before links are re-applied
    retryAttempts:       3,
    retryDelayMs:        1000,

    messages: Object.freeze({
      home:                `Hi ${ORG}! I'd like to learn more about your programs and how to get started.`,
      programs:            "I'm interested in your training programs. Can you tell me about the next cohort and application process?",
      'program-training':  "I'd like to join the training program. What are the requirements and start dates?",
      'program-incubator': "Tell me more about the incubator program. How can my business qualify?",
      'program-upcycling': "I'm interested in learning about your upcycling program and sustainable practices.",
      employers:           "We're looking to hire skilled textile artisans. How does your talent pool work?",
      partners:            `I'm interested in partnering with ${ORG}. Can we discuss collaboration opportunities?`,
      shop:                "I have a question about your products. Can you help?",
      'product-detail':    "I'm interested in this product. Is it available?",
      donate:              `I want to support ${ORG}. What's the best way to contribute?`,
      volunteer:           "I'd like to volunteer. What opportunities are available?",
      impact:              "Can you share more about your impact and success stories?",
      about:               `Tell me more about ${ORG}'s mission and vision.`,
      team:                "I'd like to learn more about your team and expertise.",
      contact:             "I have a question. Can we chat?",
      alumni:              "I'm an alumni member. I'd like to connect for continued support.",
      blog:                "I have a question about one of your blog posts.",
      events:              "Tell me more about your upcoming events.",
      default:             `Hi ${ORG}! I have a question and would love to chat.`
    }),

    a11yLabels: Object.freeze({
      fab:           `Open WhatsApp chat with ${ORG}`,
      button:        'Contact us on WhatsApp',
      status:        'WhatsApp available',
      statusOffline: 'WhatsApp unavailable — you are currently offline'
    })
  });

  /* ============================================
     VALIDATION & PHONE NORMALISATION
     (computed once at load — CONFIG is frozen)
     ============================================ */

  // International digits for wa.me, e.g. '+254' + '0708245875' → '254708245875'
  const WA_DIGITS = String(CONFIG.countryCode).replace(/\D/g, '') +
                    String(CONFIG.phoneNumber).replace(/^0/, '');

  /** @returns {string|null} A description of the problem, or null when CONFIG is usable. */
  function validateConfig() {
    const missing = ['phoneNumber', 'countryCode', 'organizationName'].filter(k => !CONFIG[k]);

    if (missing.length)                           return `Missing required config keys: ${missing.join(', ')}`;
    if (!/^\d{8,12}$/.test(CONFIG.phoneNumber))   return `Invalid phone number (expected 8–12 digits): ${CONFIG.phoneNumber}`;
    if (!/^\+?\d{1,3}$/.test(CONFIG.countryCode)) return `Invalid country code: ${CONFIG.countryCode}`;
    if (!/^\d{8,15}$/.test(WA_DIGITS))            return `Not a valid international number: ${WA_DIGITS}`;
    return null;
  }

  const CONFIG_ERROR = validateConfig();

  /* ============================================
     CONSTANTS
     ============================================ */

  // Elements this module manages. Anchored on "//wa.me/" so look-alikes such as
  // "…/swa.meeting" don't match.
  const LINK_SELECTORS   = ['[href*="//wa.me/"]', '[data-whatsapp]'];
  const LINK_SELECTOR    = LINK_SELECTORS.join(', ');
  const FAB_CLASS        = 'fab-whatsapp';
  const OFFLINE_CLASS    = 'whatsapp-offline';
  const STYLE_ID         = 'nyuzi-wa-styles';
  const STATUS_ID        = 'nyuzi-wa-status';
  const ONLINE_FAB_TITLE = `Chat with ${CONFIG.organizationName} on WhatsApp. ` +
                           `We respond ${CONFIG.responseTime} during ` +
                           `business hours (${CONFIG.businessHours}).`;

  /* ============================================
     STATE
     ============================================ */

  const state = {
    initialized:  false,
    isOnline:     navigator.onLine,
    pageContext:  null,
    lastClickAt:  0,
    observer:     null,            // Stored so teardown() can disconnect it
    refreshTimer: null,
    generation:   0,               // Bumped by teardown(); lets a pending init() bail out
    initPromise:  null,            // In-flight init(), shared by concurrent callers
    onOffline:    null,            // See setOfflineHandler()
    isDev:        null,            // Cached result of isDevelopment()
    authorTitles: new WeakMap()    // A link's own title, kept while the offline tooltip is shown
  };

  /* ============================================
     UTILITIES
     ============================================ */

  const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

  // A DNS label that marks a non-production host: dev.example.org, shop-dev.example.org, …
  const NON_PROD_LABEL = /^(dev|stage|staging|test)$|^dev-|-dev$/;

  function isDevelopment() {
    if (state.isDev === null) {
      const { hostname, port } = window.location;
      const host   = hostname.toLowerCase();
      const labels = host.split('.').slice(0, -1);   // Skip the TLD so real *.dev sites aren't flagged

      state.isDev = port !== ''                              ||
                    host === 'localhost'                     ||
                    host === '127.0.0.1'                     ||
                    host === '[::1]'                         ||
                    /\.(local|localhost|test)$/.test(host)   ||
                    labels.some(label => NON_PROD_LABEL.test(label));
    }
    return state.isDev;
  }

  function logDev(...args)   { if (isDevelopment()) console.log('[WhatsApp]', ...args); }
  function logError(...args) { console.error('[WhatsApp Error]', ...args); }

  function emit(eventName, detail) {
    document.dispatchEvent(
      new CustomEvent(eventName, { detail, bubbles: true, cancelable: true })
    );
  }

  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

  function domReady() {
    return new Promise(resolve => {
      document.addEventListener('DOMContentLoaded', resolve, { once: true });
    });
  }

  /** Writes an attribute only when its value changes; null/undefined removes it. */
  function setAttr(el, name, value) {
    if (value === null || value === undefined) {
      if (el.hasAttribute(name)) el.removeAttribute(name);
    } else if (el.getAttribute(name) !== value) {
      el.setAttribute(name, value);
    }
  }

  const isUsableMessage = message => typeof message === 'string' && message.trim() !== '';
  const isOffline       = () => CONFIG.enableOfflineDetection && !state.isOnline;
  const currentContext  = () => state.pageContext || getPageContext();

  /* ============================================
     CONTEXT DETECTION
     ============================================ */

  /** Own-key check, so inherited names such as "constructor" never count as contexts. */
  const hasContext = key => typeof key === 'string' && hasOwn(CONFIG.messages, key);

  function getPageContext() {
    const explicit = document.documentElement.dataset.pageContext;
    if (hasContext(explicit)) return explicit;

    const path = window.location.pathname
      .toLowerCase()
      .replace(/\.(html?|php)$/, '')   // strip file extension
      .replace(/(^|\/)index$/, '')     // strip a trailing "index"
      .replace(/^\/+|\/+$/g, '');      // trim slashes

    if (!path) return 'home';
    if (hasContext(path)) return path;

    const segments = path.split('/');
    const combined = segments.join('-');
    if (segments.length > 1 && hasContext(combined)) return combined;
    if (hasContext(segments[0])) return segments[0];

    const params = new URLSearchParams(window.location.search);
    const param  = params.get('page') || params.get('context');
    return hasContext(param) ? param : 'default';
  }

  function getMessageForContext(context) {
    return hasContext(context) ? CONFIG.messages[context] : CONFIG.messages.default;
  }

  /* ============================================
     URL GENERATION
     ============================================ */

  /**
   * Build a wa.me deep link for the configured number.
   * Example: '+254' + '0708245875' → https://wa.me/254708245875?text=…
   *
   * @param   {string} message
   * @returns {string}
   */
  function generateWhatsAppURL(message) {
    return `https://wa.me/${WA_DIGITS}?text=${encodeURIComponent(message)}`;
  }

  /* ============================================
     LINK STATE (single DOM pass)
     ============================================ */

  /**
   * Keeps one link's offline presentation in sync with state.isOnline.
   * Only acts on a transition, so a link's own title and disabled attribute
   * are never touched while online.
   */
  function syncLinkState(el) {
    const offline = isOffline();
    if (offline === el.classList.contains(OFFLINE_CLASS)) return;

    if (offline) {
      state.authorTitles.set(el, el.getAttribute('title'));
      el.classList.add(OFFLINE_CLASS);
      setAttr(el, 'disabled',      '');
      setAttr(el, 'aria-disabled', 'true');
      setAttr(el, 'title',         CONFIG.a11yLabels.statusOffline);
    } else {
      el.classList.remove(OFFLINE_CLASS);
      setAttr(el, 'disabled',      null);
      setAttr(el, 'aria-disabled', null);
      setAttr(el, 'title', el.classList.contains(FAB_CLASS)
        ? ONLINE_FAB_TITLE
        : state.authorTitles.get(el));
    }
  }

  function enhanceAccessibility(el, isFab) {
    // Name icon-only controls (and the FAB), but never replace visible text:
    // the accessible name has to contain the visible label (WCAG 2.5.3).
    if (!el.getAttribute('aria-label') && (isFab || !el.textContent.trim())) {
      el.setAttribute('aria-label', isFab ? CONFIG.a11yLabels.fab : CONFIG.a11yLabels.button);
    }

    // Keep existing rel tokens (e.g. nofollow) and make sure the new-tab pair is present
    const rel = (el.getAttribute('rel') || '').split(/\s+/).filter(Boolean);
    ['noopener', 'noreferrer'].forEach(token => {
      if (rel.indexOf(token) === -1) rel.push(token);
    });
    setAttr(el, 'rel', rel.join(' '));

    if (!el.getAttribute('target')) el.setAttribute('target', '_blank');
  }

  /**
   * One querySelectorAll pass over every WhatsApp-linked element: href, context,
   * accessibility attributes and online/offline state.
   *
   * @param {string} message - Pre-built message for the current context.
   */
  function applyToLinks(message) {
    const url = generateWhatsAppURL(message);

    document.querySelectorAll(LINK_SELECTOR).forEach(el => {
      const isFab = el.classList.contains(FAB_CLASS);

      // data-custom-message (any value, or none) opts a link out of href rewriting
      if (!el.hasAttribute('data-custom-message')) {
        setAttr(el, 'href', url);
        setAttr(el, 'data-context', state.pageContext);
      }

      // While offline, the offline tooltip set by syncLinkState() wins
      if (isFab && !el.classList.contains(OFFLINE_CLASS)) setAttr(el, 'title', ONLINE_FAB_TITLE);

      if (CONFIG.enableAccessibility)    enhanceAccessibility(el, isFab);
      if (CONFIG.enableOfflineDetection) syncLinkState(el);
    });
  }

  /** Re-detects the page context and re-applies every link. Throws on failure. */
  function applyContext() {
    state.pageContext = getPageContext();
    applyToLinks(getMessageForContext(state.pageContext));
  }

  /** Same as applyContext(), but never throws. @returns {boolean} */
  function refresh() {
    try {
      applyContext();
      return true;
    } catch (error) {
      handleError('Link refresh failed', error);
      return false;
    }
  }

  /* ============================================
     ONLINE / OFFLINE
     ============================================ */

  function notifyOffline() {
    emit('nyuzi:whatsapp:offline', { page_context: state.pageContext });

    if (typeof state.onOffline === 'function') {
      try {
        state.onOffline();
      } catch (error) {
        logError('Offline handler threw:', error);
      }
    }
    logDev('⚠️  Action blocked — device is offline');
  }

  function announce(text) {
    const region = document.getElementById(STATUS_ID);
    if (region) region.textContent = text;
  }

  /** Visually hidden live region; created up front so screen readers register it before it changes. */
  function ensureStatusRegion() {
    if (document.getElementById(STATUS_ID)) return;

    const region = document.createElement('div');
    region.id = STATUS_ID;
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    region.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;' +
                           'overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';
    document.body.appendChild(region);
  }

  function handleConnectivityChange() {
    const online = navigator.onLine;
    if (online === state.isOnline) return;   // Duplicate event — nothing changed
    state.isOnline = online;

    const links = document.querySelectorAll(LINK_SELECTOR);
    links.forEach(syncLinkState);

    if (links.length && CONFIG.enableAccessibility) {
      announce(online ? CONFIG.a11yLabels.status : CONFIG.a11yLabels.statusOffline);
    }
    emit('nyuzi:whatsapp:status', { isOnline: online });
    logDev(online ? '🌐 Online' : '📡 Offline');
  }

  /* ============================================
     CLICK HANDLING & ANALYTICS
     ============================================ */

  function getElementPosition(el) {
    const r  = el.getBoundingClientRect();
    const vH = window.innerHeight;
    const vW = window.innerWidth;
    const v  = r.top  < vH / 3 ? 'top'  : r.top  < vH * 2 / 3 ? 'middle' : 'bottom';
    const h  = r.left < vW / 3 ? 'left' : r.left < vW * 2 / 3 ? 'center' : 'right';
    return `${v}-${h}`;
  }

  /** Single reporting path for link clicks and programmatic openChat(). */
  function trackClick(data) {
    if (typeof gtag === 'function') gtag('event', 'whatsapp_click', data);
    if (typeof dataLayer !== 'undefined' && typeof dataLayer.push === 'function') {
      dataLayer.push(Object.assign({ event: 'whatsapp_interaction' }, data));
    }
    emit('nyuzi:whatsapp:click', data);
    logDev('📱 Click tracked:', data);
  }

  /** Capture-phase listener: blocks offline clicks, otherwise reports them. */
  function handleClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const el = target.closest(LINK_SELECTOR);
    if (!el) return;

    if (isOffline()) {
      event.preventDefault();   // Also stops keyboard activation from following the link
      notifyOffline();
      return;
    }

    if (!CONFIG.enableAnalytics) return;

    const now = Date.now();
    if (now - state.lastClickAt < CONFIG.analyticsDebounceMs) return;
    state.lastClickAt = now;

    trackClick({
      page_context:     state.pageContext,
      element_type:     el.dataset.whatsapp || (el.getAttribute('class') || '').trim() || 'link',
      element_position: getElementPosition(el),
      timestamp:        new Date().toISOString(),
      is_fab:           el.classList.contains(FAB_CLASS),
      custom_message:   el.hasAttribute('data-custom-message')
    });
  }

  /* ============================================
     VISUAL FEEDBACK (injected CSS)
     ============================================ */

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;

    // Appends a pseudo-class to every managed selector (`:is()` is too new for older Android browsers)
    const forLinks = pseudo => LINK_SELECTORS.map(s => s + pseudo).join(', ');

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      ${forLinks(':active')}        { transform: scale(.95); transition: transform .1s ease }
      ${forLinks(':focus-visible')} { outline: 3px solid #25D366; outline-offset: 2px }
      .${OFFLINE_CLASS}             { opacity: .5; cursor: not-allowed !important }
      .${OFFLINE_CLASS}:active      { transform: none }
      .whatsapp-loading::after      { content: ''; display: inline-block; width: 12px; height: 12px;
                                      margin-left: 8px; border: 2px solid currentColor;
                                      border-right-color: transparent; border-radius: 50%;
                                      animation: wa-spin .6s linear infinite }
      @keyframes wa-spin            { to { transform: rotate(360deg) } }
      @media (prefers-reduced-motion: reduce) {
        ${forLinks(':active')}      { transform: none }
        .whatsapp-loading::after    { animation: none; border-right-color: currentColor }
      }
    `;
    document.head.appendChild(style);
  }

  /* ============================================
     MUTATION OBSERVER (dynamic content)
     ============================================ */

  /** True when a mutation added a WhatsApp link, or a subtree containing one. */
  function addedWhatsAppLinks(mutations) {
    for (let i = 0; i < mutations.length; i++) {
      const added = mutations[i].addedNodes;
      for (let j = 0; j < added.length; j++) {
        const node = added[j];
        if (node.nodeType === 1 &&
            (node.matches(LINK_SELECTOR) || node.querySelector(LINK_SELECTOR))) {
          return true;
        }
      }
    }
    return false;
  }

  function setupObserver() {
    if (typeof MutationObserver === 'undefined') return;
    if (state.observer) state.observer.disconnect();

    state.observer = new MutationObserver(mutations => {
      if (!addedWhatsAppLinks(mutations)) return;   // Unrelated DOM churn — skip the pass

      clearTimeout(state.refreshTimer);
      state.refreshTimer = setTimeout(() => {
        if (state.initialized) refresh();
      }, CONFIG.observerDebounceMs);
    });

    state.observer.observe(document.body, { childList: true, subtree: true });
  }

  /* ============================================
     ERROR HANDLING
     ============================================ */

  function handleError(message, error) {
    const err = error instanceof Error ? error : new Error(String(error));

    logError(message, err);
    emit('nyuzi:whatsapp:error', { message, error: err.message, stack: err.stack });

    try {
      if (typeof Sentry !== 'undefined' && typeof Sentry.captureException === 'function') {
        Sentry.captureException(err, {
          tags:  { module: 'whatsapp-integration' },
          extra: { message }
        });
      }
    } catch (reportingError) {
      logError('Error reporter failed:', reportingError);   // Never let reporting break the module
    }
  }

  /* ============================================
     LIFECYCLE
     ============================================ */

  /**
   * One initialisation attempt. Safe to repeat after a partial failure:
   * listeners are registered with stable references (the browser ignores
   * duplicates), the style and live region are guarded by id, and the
   * observer is replaced.
   */
  function setup() {
    state.isOnline = navigator.onLine;
    applyContext();
    logDev('🎯 Context:', state.pageContext);

    if (CONFIG.enableAnalytics || CONFIG.enableOfflineDetection) {
      document.addEventListener('click', handleClick, true);
    }
    if (CONFIG.enableOfflineDetection) {
      window.addEventListener('online',  handleConnectivityChange);
      window.addEventListener('offline', handleConnectivityChange);
    }
    if (CONFIG.enableVisualFeedback) injectStyles();
    if (CONFIG.enableAccessibility)  ensureStatusRegion();

    setupObserver();
    state.initialized = true;

    logDev(`✅ Initialized (v${VERSION})`);
    emit('nyuzi:whatsapp:ready', { context: state.pageContext });
  }

  /** @returns {Promise<boolean>} Never rejects. */
  async function runInit() {
    if (CONFIG_ERROR) {   // Deterministic — retrying can't help
      handleError('Invalid WhatsApp configuration', new Error(CONFIG_ERROR));
      return false;
    }

    const generation = state.generation;

    if (document.readyState === 'loading') {
      await domReady();
      if (generation !== state.generation) return false;   // destroy() ran meanwhile
    }

    const maxAttempts = CONFIG.retryAttempts + 1;
    let lastError;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        setup();
        return true;
      } catch (error) {
        lastError = error;

        if (attempt + 1 < maxAttempts) {
          const ms = CONFIG.retryDelayMs * Math.pow(2, attempt);
          logDev(`🔄 Retry ${attempt + 1}/${CONFIG.retryAttempts} in ${ms}ms`, error);
          await delay(ms);
          if (generation !== state.generation) return false;
        }
      }
    }

    handleError(`Initialization failed after ${maxAttempts} attempts`, lastError);
    return false;
  }

  function init() {
    if (state.initialized) {
      logDev('Already initialized');
      return Promise.resolve(true);
    }
    if (state.initPromise) return state.initPromise;

    const run = runInit().then(ok => {
      if (state.initPromise === run) state.initPromise = null;
      return ok;
    });
    state.initPromise = run;
    return run;
  }

  /** Silent teardown shared by destroy() and reinit(true). */
  function teardown() {
    state.generation++;          // Cancels any init() that is waiting on a retry
    state.initPromise = null;

    if (state.observer) {
      state.observer.disconnect();
      state.observer = null;
    }
    clearTimeout(state.refreshTimer);

    document.removeEventListener('click', handleClick, true);
    window.removeEventListener('online',  handleConnectivityChange);
    window.removeEventListener('offline', handleConnectivityChange);

    [STYLE_ID, STATUS_ID].forEach(id => {
      const node = document.getElementById(id);
      if (node) node.remove();
    });

    state.initialized = false;
    state.pageContext = null;
  }

  /* ============================================
     PUBLIC API
     ============================================

     Events (dispatched on document, all bubble):
       nyuzi:whatsapp:ready      { context }
       nyuzi:whatsapp:click      tracking payload
       nyuzi:whatsapp:status     { isOnline }
       nyuzi:whatsapp:offline    { page_context }  — an action was blocked while offline
       nyuzi:whatsapp:error      { message, error, stack }
       nyuzi:whatsapp:destroyed  {}
     ============================================ */

  return {
    /**
     * Initialize the module (called by AppInit). Waits for DOMContentLoaded, then
     * retries up to CONFIG.retryAttempts times with exponential back-off.
     * Concurrent calls share one run. Never rejects, so a failing widget can't
     * break the boot sequence — check the resolved value instead.
     *
     * @returns {Promise<boolean>} true when the module is ready.
     */
    init,

    /**
     * Generate a WhatsApp URL.
     *
     * @param   {string} [message] - Defaults to the current page context message.
     * @returns {string}
     * @throws  {TypeError} If message is neither undefined nor a string.
     */
    getLink(message) {
      if (message !== undefined && typeof message !== 'string') {
        throw new TypeError('message must be a string');
      }
      return generateWhatsAppURL(
        isUsableMessage(message) ? message : getMessageForContext(currentContext())
      );
    },

    /**
     * Generate a WhatsApp URL for a named context.
     *
     * @param   {string} context
     * @returns {string}
     */
    getLinkForContext(context) {
      return generateWhatsAppURL(getMessageForContext(context));
    },

    /**
     * Open WhatsApp in a new tab. Safe to use directly as an event handler:
     * non-string arguments (such as the click Event) are ignored.
     * When offline, emits 'nyuzi:whatsapp:offline' and calls the handler set via
     * setOfflineHandler() — no alert(), no thread blocking.
     *
     * @param {string}  [message]
     * @param {Object}  [options]
     * @param {string}  [options.windowFeatures] - Extra window.open features;
     *                                             noopener,noreferrer are always added.
     */
    openChat(message, options) {
      if (isOffline()) {
        notifyOffline();
        return;
      }

      const context = currentContext();
      const custom  = isUsableMessage(message);
      const url     = generateWhatsAppURL(custom ? message : getMessageForContext(context));

      if (CONFIG.enableAnalytics) {
        trackClick({
          page_context:   context,
          element_type:   'programmatic',
          custom_message: custom,
          timestamp:      new Date().toISOString()
        });
      }

      const extra = options && typeof options.windowFeatures === 'string' ? options.windowFeatures : '';
      window.open(url, '_blank', [extra, 'noopener', 'noreferrer'].filter(Boolean).join(','));
    },

    /**
     * Re-detect the page context and re-apply links — call after dynamic content
     * loads or an SPA route change. Initializes the module if it isn't ready yet.
     *
     * @param {boolean} [force=false] - Only a literal true tears down and fully
     *                                  reinitialises the module.
     * @returns {Promise<boolean>} true when the module is ready afterwards.
     */
    async reinit(force) {
      if (force === true) teardown();
      if (!state.initialized) return init();

      const ok = refresh();
      if (ok) logDev('🔄 Links refreshed');
      return ok;
    },

    /**
     * Tear down the module: cancel a pending init, disconnect the observer,
     * remove listeners, the injected style and the live region, reset state.
     * Useful for SPA route unmount where the module should fully reset.
     */
    destroy() {
      teardown();
      logDev('🗑️  Destroyed');
      emit('nyuzi:whatsapp:destroyed', {});
    },

    /**
     * Set (or clear with null) the callback invoked when an action is blocked
     * because the device is offline. Replaces the old CONFIG.onOffline, which
     * could never be assigned because CONFIG is frozen.
     *
     * @param {Function|null} handler
     * @throws {TypeError} If handler is neither a function nor null.
     */
    setOfflineHandler(handler) {
      if (handler !== null && typeof handler !== 'function') {
        throw new TypeError('handler must be a function or null');
      }
      state.onOffline = handler;
    },

    /** @returns {string} Full international phone number, e.g. '+254708245875' */
    getPhoneNumber() {
      return `+${WA_DIGITS}`;
    },

    /** @returns {string} Current page context identifier */
    getContext() {
      return currentContext();
    },

    /**
     * Get the pre-built message template for a context.
     *
     * @param   {string} [context] - Defaults to current page context.
     * @returns {string}
     */
    getMessage(context) {
      return getMessageForContext(context || currentContext());
    },

    /** @returns {boolean} */
    isReady() {
      return state.initialized;
    },

    /** @returns {Object} Deep clone of CONFIG */
    getConfig() {
      return JSON.parse(JSON.stringify(CONFIG));
    },

    version: VERSION
  };
})();

/* ============================================
   REGISTRATION
   ============================================ */

// Single global alias — consumed by checkout, contact forms, etc.
// Assigned first so it exists even if AppInit is unavailable.
window.NyuziWhatsApp = WhatsAppIntegration;

if (typeof AppInit !== 'undefined' && typeof AppInit.register === 'function') {
  // Depends on DesignSystem for visual feedback timing
  AppInit.register('WhatsAppIntegration', WhatsAppIntegration, ['DesignSystem']);
} else {
  console.warn('[WhatsApp] AppInit not found — initializing standalone.');
  WhatsAppIntegration.init();
}