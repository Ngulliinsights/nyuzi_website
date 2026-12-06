/* Nyuzi za Fursa: shared behaviour (header, drawer, active link). No dependencies. */
(function () {
  var doc = document, header = doc.getElementById('nzHeader');
  if (!header) return;

  // Mark the current section in both desktop and mobile navigation.
  var page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
  var map = { programs: 'programmes', 'program-training': 'programmes', 'program-upcycling': 'programmes', 'program-incubator': 'programmes',
    employers: 'employers', impact: 'impact', 'theory-of-change': 'impact',
    shop: 'shop', 'shop-product': 'shop', about: 'about', team: 'about', contact: 'contact' };
  var key = map[page];
  if (key) header.querySelectorAll('[data-nav="' + key + '"]').forEach(function (a) { a.setAttribute('aria-current', 'page'); });


  // Shop pages: the cart toggle the shop scripts look for ([data-cart-toggle] and .cart-badge).
  if (doc.body.hasAttribute('data-cart')) {
    var bar = header.querySelector('.nz-bar'), burger0 = doc.getElementById('nzBurger');
    var cart = doc.createElement('button');
    cart.type = 'button'; cart.className = 'nz-cart'; cart.setAttribute('data-cart-toggle', ''); cart.setAttribute('aria-label', 'Open shopping cart');
    cart.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><span class="cart-badge" aria-live="polite"></span>';
    bar.insertBefore(cart, burger0);
  }

  // Header turns from a running stitch to a solid rule once the page scrolls.
  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 8); }
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile drawer.
  var burger = doc.getElementById('nzBurger'), drawer = doc.getElementById('nzDrawer');
  function setOpen(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    drawer.classList.toggle('is-open', open);
    doc.body.classList.toggle('nz-locked', open);
  }
  burger.addEventListener('click', function () { setOpen(burger.getAttribute('aria-expanded') !== 'true'); });
  drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('is-open')) { setOpen(false); burger.focus(); } });
  window.matchMedia('(min-width: 961px)').addEventListener('change', function (m) { if (m.matches) setOpen(false); });
})();
