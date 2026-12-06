/* Homepage thread: the solid copper line draws down the page as you read. */
(function () {
  var main = document.querySelector('.hm'), spine = document.querySelector('.hm-spine');
  if (!main || !spine) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function update() {
    var r = main.getBoundingClientRect(), h = r.height;
    var p = (window.innerHeight * 0.6 - r.top) / h;
    spine.style.setProperty('--p', Math.max(0, Math.min(1, still ? 1 : p)).toFixed(4));
  }
  update(); window.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update);
})();
