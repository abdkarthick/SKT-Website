/* Services: click a book to open it, click another and the first one closes. */
(function () {
  'use strict';
  var books = Array.prototype.slice.call(document.querySelectorAll('[data-book]'));
  if (!books.length) return;
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cur = null;

  function setOpen(b, on) {
    b.classList.toggle('is-open', on);
    b.querySelector('.bk-front').setAttribute('aria-expanded', on ? 'true' : 'false');
    var pg = b.querySelector('.bk-right');
    pg.setAttribute('aria-hidden', on ? 'false' : 'true');
    Array.prototype.forEach.call(pg.querySelectorAll('button,a'), function (el) { el.tabIndex = on ? 0 : -1; });
  }
  function center(b) {
    var r = b.querySelector('.bk-stage').getBoundingClientRect();
    var y = r.top + window.pageYOffset - Math.max(110, (window.innerHeight - r.height) / 2 - (window.innerWidth < 860 ? 30 : 0));
    if (window.sktLenis) window.sktLenis.scrollTo(y, { duration: 1.1 });
    else window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
  }
  function open(b) {
    if (cur && cur !== b) setOpen(cur, false);
    setOpen(b, true); cur = b;
    setTimeout(function () { center(b); }, 220);
  }
  function close(b) { setOpen(b, false); if (cur === b) cur = null; }

  books.forEach(function (b) {
    var front = b.querySelector('.bk-front');
    front.addEventListener('click', function () { open(b); });
    b.querySelector('.bk-x').addEventListener('click', function () { close(b); front.focus({ preventScroll: true }); });
    b.querySelector('.bk-back').addEventListener('click', function () { close(b); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cur) close(cur); });

  function fromHash() {
    var m = /^#svc-(\d+)$/.exec(location.hash);
    if (!m) return;
    var b = document.getElementById('svc-' + m[1]);
    if (b) setTimeout(function () { open(b); }, 1100);
  }
  fromHash();
  window.addEventListener('hashchange', fromHash);

  /* books rise into place as you scroll down */
  if (window.gsap && window.ScrollTrigger && !RM) {
    books.forEach(function (b) {
      window.gsap.from(b.querySelector('.bk-stage'), { y: 90, opacity: 0, rotateX: -14, duration: 0.95, ease: 'power3.out', scrollTrigger: { trigger: b, start: 'top 86%', once: true } });
    });
  }
})();
