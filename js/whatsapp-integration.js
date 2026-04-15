/**
 * ==============================================
 * WHATSAPP INTEGRATION MODULE v2.2
 * Context-aware messaging · analytics · a11y
 * Registered with the unified AppInit system
 * ==============================================
 *
 * Changes from v2.1:
 * - Removed duplicate inner window.NyuziWhatsApp assignment; single
 *   public API is the module's return value (exposed at end of file)
 * - Fixed generateWhatsAppURL: country-code + stripped leading zero
 *   (e.g. +254 + 0708245875 → wa.me/254708245875)
 * - domCache.whatsappLinks is cleared on MutationObserver fire so
 *   dynamically injected elements are always picked up
 * - Merged retry logic into the returned init() — no duplicated flow
 * - openChat() checks offline state (was missing in returned API)
 *
 * @version 2.2.0
 */

const WhatsAppIntegration = (() => {
  'use strict';

  /* ==============================================
     CONFIGURATION
     ============================================== */

  const CONFIG = {
    phoneNumber:      '0708245875',   // Local format; leading 0 is stripped at URL build
    countryCode:      '+254',
    organizationName: 'Nyuzi za Fursa',
    responseTime:     'within minutes',
    businessHours:    '8:00 AM – 6:00 PM EAT',

    enableAnalytics:        true,
    enableOfflineDetection: true,
    enableAccessibility:    true,
    enableVisualFeedback:   true,

    analyticsDebounceMs: 500,
    retryAttempts:       3,
    retryDelayMs:        1000,

    messages: {
      home:              "Hi Nyuzi za Fursa! I'd like to learn more about your programs and how to get started.",
      programs:          "I'm interested in your training programs. Can you tell me about the next cohort and application process?",
      'program-training':  "I'd like to join the training program. What are the requirements and start dates?",
      'program-incubator': "Tell me more about the incubator program. How can my business qualify?",
      'program-upcycling': "I'm interested in learning about your upcycling program and sustainable practices.",
      employers:         "We're looking to hire skilled textile artisans. How does your talent pool work?",
      partners:          "I'm interested in partnering with Nyuzi za Fursa. Can we discuss collaboration opportunities?",
      shop:              "I have a question about your products. Can you help?",
      'product-detail':  "I'm interested in this product. Is it available?",
      donate:            "I want to support Nyuzi za Fursa. What's the best way to contribute?",
      volunteer:         "I'd like to volunteer. What opportunities are available?",
      impact:            "Can you share more about your impact and success stories?",
      about:             "Tell me more about Nyuzi za Fursa's mission and vision.",
      team:              "I'd like to learn more about your team and expertise.",
      contact:           "I have a question. Can we chat?",
      alumni:            "I'm an alumni member. I'd like to connect for continued support.",
      blog:              "I have a question about one of your blog posts.",
      events:            "Tell me more about your upcoming events.",
      default:           "Hi Nyuzi za Fursa! I have a question and would love to chat."
    },

    a11yLabels: {
      fab:    'Open WhatsApp chat with Nyuzi za Fursa',
      button: 'Contact us on WhatsApp',
      status: 'WhatsApp available'
    }
  };

  /* ==============================================
     STATE
     ============================================== */

  const state = {
    initialized:       false,
    isOnline:          navigator.onLine,
    pageContext:       null,
    lastAnalyticsEvent: 0,
    domCache:          {},
    retryCount:        0
  };

  /* ==============================================
     UTILITIES
     ============================================== */

  function isDevelopment() {
    const { hostname, port } = window.location;
    return hostname === 'localhost' || hostname === '127.0.0.1' ||
           hostname.includes('dev') || port !== '';
  }

  function logDev(...args)   { if (isDevelopment()) console.log('[WhatsApp]', ...args); }
  function logError(...args) { console.error('[WhatsApp Error]', ...args); }

  function emit(eventName, detail) {
    document.dispatchEvent(new CustomEvent(eventName, { detail, bubbles: true, cancelable: true }));
  }

  /* ==============================================
     CONFIGURATION VALIDATION
     ============================================== */

  function validateConfig() {
    const missing = ['phoneNumber', 'countryCode', 'organizationName'].filter(k => !CONFIG[k]);
    if (missing.length) { logError('Missing config keys:', missing); return false; }
    if (!/^\d{9,15}$/.test(CONFIG.phoneNumber)) {
      logError('Invalid phone number format:', CONFIG.phoneNumber);
      return false;
    }
    return true;
  }

  /* ==============================================
     CONTEXT DETECTION
     ============================================== */

  function getPageContext() {
    const explicit = document.documentElement.dataset.pageContext;
    if (explicit && CONFIG.messages[explicit]) return explicit;

    const clean = window.location.pathname
      .toLowerCase()
      .replace(/^\/|\/$/g, '')
      .replace(/\.(html|php)$/, '');

    if (!clean || clean === 'index') return 'home';
    if (CONFIG.messages[clean]) return clean;

    const segments = clean.split('/');
    if (segments.length > 1) {
      const combined = segments.join('-');
      if (CONFIG.messages[combined]) return combined;
    }
    if (CONFIG.messages[segments[0]]) return segments[0];

    const param = new URLSearchParams(window.location.search).get('page') ||
                  new URLSearchParams(window.location.search).get('context');
    if (param && CONFIG.messages[param]) return param;

    return 'default';
  }

  function getMessageForContext(ctx) {
    return CONFIG.messages[ctx] || CONFIG.messages.default;
  }

  /* ==============================================
     URL GENERATION
     ============================================== */

  /**
   * Build a wa.me URL.
   * Strips the leading zero from a local number and prepends the country code.
   * Example: +254 + 0708245875 → wa.me/254708245875
   */
  function generateWhatsAppURL(message) {
    const digits = CONFIG.countryCode.replace('+', '') +
                   CONFIG.phoneNumber.replace(/^0/, '');
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  }

  /* ==============================================
     LINK UPDATES
     ============================================== */

  /**
   * Update all WhatsApp links on the page.
   * Clears the domCache so dynamically injected elements are always found.
   */
  function updateWhatsAppLinks(message) {
    // Invalidate link cache on every call (handles dynamic DOM changes)
    state.domCache.whatsappLinks = null;

    const url = generateWhatsAppURL(message);

    if (!state.domCache.fab) {
      state.domCache.fab = document.querySelector('.fab-whatsapp');
    }

    const fab = state.domCache.fab;
    if (fab) {
      fab.href = url;
      fab.setAttribute('title',
        `Chat with ${CONFIG.organizationName} on WhatsApp. ` +
        `We respond ${CONFIG.responseTime} during business hours (${CONFIG.businessHours}).`
      );
      fab.dataset.context = state.pageContext;
    }

    // Re-query links on every call (not cached)
    document.querySelectorAll('[href*="wa.me"], [data-whatsapp]').forEach(el => {
      if (!el.dataset.customMessage) {
        el.href = url;
        el.dataset.context = state.pageContext;
      }
    });
  }

  /* ==============================================
     ANALYTICS
     ============================================== */

  function setupAnalytics() {
    document.addEventListener('click', handleWhatsAppClick, true);
  }

  function handleWhatsAppClick(event) {
    const element = event.target.closest('[href*="wa.me"], [data-whatsapp]');
    if (!element) return;

    const now = Date.now();
    if (now - state.lastAnalyticsEvent < CONFIG.analyticsDebounceMs) return;
    state.lastAnalyticsEvent = now;

    const data = {
      page_context:   state.pageContext,
      element_type:   element.dataset.whatsapp || element.className || 'link',
      element_position: getElementPosition(element),
      timestamp:      new Date().toISOString(),
      is_fab:         element.classList.contains('fab-whatsapp'),
      custom_message: !!element.dataset.customMessage
    };

    if (typeof gtag !== 'undefined')      gtag('event', 'whatsapp_click', data);
    if (typeof dataLayer !== 'undefined') dataLayer.push({ event: 'whatsapp_interaction', ...data });

    emit('nyuzi:whatsapp:click', data);
    logDev('📱 Click tracked:', data);
  }

  function getElementPosition(el) {
    const r   = el.getBoundingClientRect();
    const vH  = window.innerHeight;
    const vW  = window.innerWidth;
    const v   = r.top < vH / 3 ? 'top' : r.top < vH * 2 / 3 ? 'middle' : 'bottom';
    const h   = r.left < vW / 3 ? 'left' : r.left < vW * 2 / 3 ? 'center' : 'right';
    return `${v}-${h}`;
  }

  /* ==============================================
     OFFLINE DETECTION
     ============================================== */

  function setupOfflineDetection() {
    window.addEventListener('online',  () => { state.isOnline = true;  updateOnlineStatus(true);  logDev('🌐 Online'); });
    window.addEventListener('offline', () => { state.isOnline = false; updateOnlineStatus(false); logDev('📡 Offline'); });
    updateOnlineStatus(navigator.onLine);
  }

  function updateOnlineStatus(isOnline) {
    document.querySelectorAll('[href*="wa.me"], [data-whatsapp]').forEach(el => {
      if (isOnline) {
        el.removeAttribute('disabled');
        el.classList.remove('whatsapp-offline');
        el.setAttribute('aria-disabled', 'false');
      } else {
        el.setAttribute('disabled', '');
        el.classList.add('whatsapp-offline');
        el.setAttribute('aria-disabled', 'true');
        el.setAttribute('title', 'WhatsApp unavailable — you are currently offline');
      }
    });
    emit('nyuzi:whatsapp:status', { isOnline });
  }

  /* ==============================================
     ACCESSIBILITY
     ============================================== */

  function enhanceAccessibility() {
    document.querySelectorAll('[href*="wa.me"], [data-whatsapp]').forEach(el => {
      if (!el.getAttribute('aria-label')) {
        el.setAttribute('aria-label',
          el.classList.contains('fab-whatsapp')
            ? CONFIG.a11yLabels.fab : CONFIG.a11yLabels.button
        );
      }
      if (el.classList.contains('btn') || el.classList.contains('button')) {
        el.setAttribute('role', 'button');
      }
      if (!el.getAttribute('rel'))    el.setAttribute('rel', 'noopener noreferrer');
      if (!el.getAttribute('target')) el.setAttribute('target', '_blank');
      if (el.classList.contains('fab-whatsapp')) el.setAttribute('aria-live', 'polite');
    });
  }

  /* ==============================================
     VISUAL FEEDBACK (injected CSS)
     ============================================== */

  function setupVisualFeedback() {
    if (document.getElementById('nyuzi-wa-styles')) return; // already injected
    const style = document.createElement('style');
    style.id = 'nyuzi-wa-styles';
    style.textContent = `
      [href*="wa.me"]:active,[data-whatsapp]:active{transform:scale(.95);transition:transform .1s ease}
      .whatsapp-offline{opacity:.5;cursor:not-allowed!important;pointer-events:none}
      .whatsapp-loading::after{content:'';display:inline-block;width:12px;height:12px;
        margin-left:8px;border:2px solid currentColor;border-right-color:transparent;
        border-radius:50%;animation:wa-spin .6s linear infinite}
      @keyframes wa-spin{to{transform:rotate(360deg)}}
      [href*="wa.me"]:focus-visible,[data-whatsapp]:focus-visible{outline:3px solid #25D366;outline-offset:2px}
      @media(prefers-reduced-motion:reduce){
        [href*="wa.me"]:active,[data-whatsapp]:active{transform:none}
        .whatsapp-loading::after{animation:none;border-right-color:currentColor}
      }
    `;
    document.head.appendChild(style);
  }

  /* ==============================================
     ERROR HANDLING
     ============================================== */

  function handleError(message, error) {
    logError(message, error);
    emit('nyuzi:whatsapp:error', { message, error: error.message, stack: error.stack });
    if (typeof Sentry !== 'undefined') {
      Sentry.captureException(error, { tags: { module: 'whatsapp-integration' }, extra: { message } });
    }
  }

  /* ==============================================
     CORE SETUP (shared by init and reinit)
     ============================================== */

  function setup() {
    if (!validateConfig()) throw new Error('Invalid WhatsApp configuration');

    state.pageContext = getPageContext();
    logDev('🎯 Context:', state.pageContext);

    updateWhatsAppLinks(getMessageForContext(state.pageContext));

    if (CONFIG.enableAnalytics)        setupAnalytics();
    if (CONFIG.enableOfflineDetection) setupOfflineDetection();
    if (CONFIG.enableAccessibility)    enhanceAccessibility();
    if (CONFIG.enableVisualFeedback)   setupVisualFeedback();

    setupObserver();
    state.initialized = true;
    logDev('✅ Initialized');
    emit('nyuzi:whatsapp:ready', { context: state.pageContext });
  }

  /* ==============================================
     MUTATION OBSERVER (dynamic content)
     ============================================== */

  let reinitTimeout;

  function setupObserver() {
    const observer = new MutationObserver(() => {
      clearTimeout(reinitTimeout);
      reinitTimeout = setTimeout(() => {
        if (state.initialized) {
          updateWhatsAppLinks(getMessageForContext(state.pageContext));
        }
      }, 250);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  /* ==============================================
     PUBLIC API  (returned as WhatsAppIntegration)
     ============================================== */

  return {
    /**
     * Initialize the module (called by AppInit).
     * Retries up to CONFIG.retryAttempts times on failure.
     */
    async init() {
      if (state.initialized) { logDev('Already initialized'); return; }

      const attempt = () => {
        try {
          setup();
        } catch (error) {
          handleError('Initialization failed', error);
          if (state.retryCount < CONFIG.retryAttempts) {
            state.retryCount++;
            const delay = CONFIG.retryDelayMs * Math.pow(2, state.retryCount - 1);
            logDev(`🔄 Retry ${state.retryCount}/${CONFIG.retryAttempts} in ${delay}ms`);
            setTimeout(attempt, delay);
          }
        }
      };

      attempt();
    },

    /**
     * Generate a WhatsApp URL.
     * @param {string} [message] - Falls back to current page context message.
     * @returns {string}
     */
    getLink(message) {
      if (message !== undefined && typeof message !== 'string') {
        throw new TypeError('message must be a string');
      }
      return generateWhatsAppURL(message || getMessageForContext(state.pageContext));
    },

    /**
     * Generate a WhatsApp URL for a specific context.
     * @param {string} context
     * @returns {string}
     */
    getLinkForContext(context) {
      return generateWhatsAppURL(getMessageForContext(context));
    },

    /**
     * Open WhatsApp in a new tab.
     * @param {string} [message]
     * @param {Object} [options]
     */
    openChat(message, options = {}) {
      if (!state.isOnline && CONFIG.enableOfflineDetection) {
        alert('You are currently offline. Please check your connection and try again.');
        return;
      }
      const url = generateWhatsAppURL(message || getMessageForContext(state.pageContext));
      if (CONFIG.enableAnalytics) {
        emit('nyuzi:whatsapp:click', {
          page_context:   state.pageContext,
          element_type:   'programmatic',
          custom_message: !!message,
          timestamp:      new Date().toISOString()
        });
      }
      window.open(url, '_blank', options.windowFeatures || 'noopener,noreferrer');
    },

    /** @returns {string} Full international phone number */
    getPhoneNumber() {
      return `${CONFIG.countryCode}${CONFIG.phoneNumber.replace(/^0/, '')}`;
    },

    /** @returns {string} Current page context identifier */
    getContext() { return state.pageContext || getPageContext(); },

    /**
     * Get the message template for a context.
     * @param {string} [context] - Defaults to current page.
     * @returns {string}
     */
    getMessage(context) { return getMessageForContext(context || state.pageContext); },

    /**
     * Re-run link updates (useful after dynamic content loads).
     * @param {boolean} [force=false] - Also reset initialized flag.
     */
    reinit(force = false) {
      if (force) { state.initialized = false; state.retryCount = 0; this.init(); return; }
      updateWhatsAppLinks(getMessageForContext(state.pageContext));
      logDev('🔄 Links refreshed');
    },

    /** @returns {boolean} */
    isReady()    { return state.initialized; },

    /** @returns {Object} Shallow copy of CONFIG */
    getConfig()  { return { ...CONFIG }; },

    version: '2.2.0'
  };
})();

// Register with AppInit (depends on DesignSystem for visual feedback timing)
AppInit.register('WhatsAppIntegration', WhatsAppIntegration, ['DesignSystem']);

// Single global alias — consumed by checkout, contact forms, etc.
window.NyuziWhatsApp = WhatsAppIntegration;