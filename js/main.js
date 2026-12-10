/* Sri Kamatchi Toolings - site behaviour.
   Three.js (mould scenes), GSAP ScrollTrigger (pinned sequence, reveals), Lenis (smooth scroll).
   Everything falls back to a normal static page if WebGL is missing or reduced motion is requested. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, v)); };
  var hasGL = (function () { try { var c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; } })();
  var has3D = hasGL && !!(window.THREE && window.SKT);
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (!has3D || RM) root.classList.add('no-gl');
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  var header = null, pt = $('.curt'), loader = $('.loader'), bar = $('.progress');

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if (window.Lenis && hasGsap && !RM) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    window.sktLenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  function scrollToEl(el) {
    var off = -90;
    if (lenis) lenis.scrollTo(el, { offset: off }); else el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---------- scroll progress ---------- */
  function onScroll() {
    var max = root.scrollHeight - window.innerHeight;
    if (bar) bar.style.setProperty('--sp', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  function setMenu() {}

  /* ---------- page curtain ---------- */
  function internal(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
    var h = a.getAttribute('href') || '';
    if (/^(mailto:|tel:|https?:|javascript:)/i.test(h)) return false;
    return h.charAt(0) === '#' || /\.html?(#.*)?$/i.test(h);
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var a = e.target.closest('a');
    if (!internal(a)) return;
    var url = a.getAttribute('href'), parts = url.split('#'), file = parts[0], hash = parts[1];
    var cur = location.pathname.split('/').pop() || 'index.html';
    if (!file || file === cur) {
      if (hash) { var t = document.getElementById(hash); if (t) { e.preventDefault(); setMenu(false); scrollToEl(t); } }
      return;
    }
    e.preventDefault(); setMenu(false);
    if (RM || !pt) { location.href = url; return; }
    try { sessionStorage.setItem('skt-go', '1'); } catch (x) {}
    pt.classList.add('go');
    setTimeout(function () { location.href = url; }, 470);
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted && pt) pt.classList.remove('go'); });
  if (root.classList.contains('arrive') && pt) {
    requestAnimationFrame(function () {
      setTimeout(function () {
        pt.classList.add('out');
        setTimeout(function () { root.classList.remove('arrive'); pt.classList.remove('out'); }, 650);
      }, 60);
    });
  }

  /* ---------- loader (first visit of a session): the mould halves open ---------- */
  function markReady() {
    if (root.classList.contains('skt-ready')) return;
    root.classList.add('skt-ready');
    try { window.dispatchEvent(new Event('skt-ready')); } catch (e) {}
  }
  function runLoader() {
    /* returning visit or page-to-page navigation: no loader, so the 3D scenes can start their intro at once */
    if (!loader || root.classList.contains('quick')) { setTimeout(markReady, root.classList.contains('arrive') ? 650 : 120); if (!loader) return; }
    var t0 = performance.now(), done = false, p = 0;
    var step = setInterval(function () { p = Math.min(0.9, p + 0.06); loader.style.setProperty('--lp', p); }, 90);
    function finish() {
      if (done) return; done = true; clearInterval(step);
      var wait = Math.max(0, 1300 - (performance.now() - t0));
      setTimeout(function () {
        loader.style.setProperty('--lp', 1);
        setTimeout(function () { loader.classList.add('is-open'); markReady(); }, 350);
        setTimeout(function () { loader.classList.add('is-done'); try { sessionStorage.setItem('skt-seen', '1'); } catch (x) {} }, 1350);
      }, wait);
    }
    if (document.readyState === 'complete') finish(); else window.addEventListener('load', finish);
    setTimeout(finish, 5000);
  }

  /* ---------- cursor: hex nut + orange dot ---------- */
  function cursorInit() {
    var cur = $('.cur');
    if (!cur || RM || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    root.classList.add('has-cur');
    var nut = $('svg', cur), dot = $('i', cur);
    var mx = innerWidth / 2, my = innerHeight / 2, nx = mx, ny = my, rot = 0, seen = false;
    window.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; if (!seen) { seen = true; nx = mx; ny = my; cur.classList.add('is-on'); } }, { passive: true });
    document.addEventListener('mouseleave', function () { cur.classList.remove('is-on'); });
    document.addEventListener('mouseenter', function () { if (seen) cur.classList.add('is-on'); });
    document.addEventListener('mousedown', function () { cur.classList.add('is-down'); });
    document.addEventListener('mouseup', function () { cur.classList.remove('is-down'); });
    document.addEventListener('mouseover', function (e) {
      var t = e.target;
      cur.classList.toggle('is-text', !!t.closest('input, textarea, select, iframe'));
      cur.classList.toggle('is-hover', !!t.closest('a, button, summary, [data-zoom]'));
    });
    (function tick() {
      requestAnimationFrame(tick);
      nx += (mx - nx) * 0.2; ny += (my - ny) * 0.2;
      rot += cur.classList.contains('is-hover') ? 3 : 0.35;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0) translate(-50%,-50%)';
      nut.style.transform = 'translate3d(' + nx + 'px,' + ny + 'px,0) translate(-50%,-50%) rotate(' + rot + 'deg)';
    })();
  }

  /* ---------- lightbox, filter chips, enquiry form ---------- */
  var lb = $('#lb');
  if (lb) {
    var lbImg = $('img', lb);
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-zoom]');
      if (t) { lbImg.src = t.getAttribute('data-zoom'); lb.classList.add('on'); if (lenis) lenis.stop(); return; }
      if (e.target.closest('#lb')) { lb.classList.remove('on'); if (lenis) lenis.start(); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { lb.classList.remove('on'); if (lenis) lenis.start(); } });
  }
  $$('.chips').forEach(function (set) {
    var chips = $$('button', set), grid = set.nextElementSibling;
    if (!grid) return;
    var items = $$('figure', grid);
    chips.forEach(function (b) {
      b.addEventListener('click', function () {
        chips.forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        var c = b.getAttribute('data-c');
        items.forEach(function (f) { f.hidden = !(c === 'all' || f.getAttribute('data-c') === c); });
        if (hasGsap) setTimeout(function () { ScrollTrigger.refresh(); }, 50);
      });
    });
  });
  var form = $('#eq');
  if (form) {
    try { var need = new URLSearchParams(location.search).get('need'), sel = $('#t'); if (need && sel) { Array.prototype.forEach.call(sel.options, function (o) { if (o.text === need) sel.value = o.value; }); } } catch (x) {}
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (id) { return document.getElementById(id).value.trim(); };
      var msg = 'Hello Sri Kamatchi Toolings,\nName: ' + v('n') + '\nPhone: ' + v('p') + '\nRequirement: ' + v('t') + '\nDetails: ' + v('m');
      window.open('https://wa.me/917200903861?text=' + encodeURIComponent(msg), '_blank', 'noopener');
    });
  }

  /* ---------- scroll reveals, counters, tilt ---------- */
  function motionInit() {
    if (!hasGsap || RM) return;
    $$('.sec h2, .h2, .ctr h2').forEach(function (el) {
      gsap.from(el, { yPercent: 35, opacity: 0, clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    ['.it', '.mc', '.parts .pt', '.card', '.steps li', '.tl li', '.qk a', '.ct', '.lg div', '.certs figure', '.acc details', '.fgrid > div', '.gal figure', '.circ > div', '.nums > div'].forEach(function (sel) {
      var els = $$(sel).filter(function (el) { return !el.closest('[data-hscroll]'); });
      if (!els.length) return;
      ScrollTrigger.batch(els, { start: 'top 92%', once: true, onEnter: function (b) { gsap.from(b, { y: 44, opacity: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out', clearProps: 'all' }); } });
      gsap.set(els, { willChange: 'transform, opacity' });
    });
    $$('.sheet').forEach(function (s, i) {
      var img = $('.ph', s), txt = s.children[1];
      var dir = s.classList.contains('flip') ? 1 : -1;
      gsap.from(img, { x: 70 * dir, opacity: 0, duration: 1, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: s, start: 'top 82%', once: true } });
      gsap.from(txt, { x: -70 * dir, opacity: 0, duration: 1, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: s, start: 'top 82%', once: true } });
    });
    $$('[data-count]').forEach(function (el) {
      var to = +el.dataset.count, from = +(el.dataset.from || 0), suf = el.dataset.suffix || '', o = { v: from }, fmt = el.dataset.fmt;
      ScrollTrigger.create({
        trigger: el, start: 'top 92%', once: true,
        onEnter: function () {
          gsap.to(o, { v: to, duration: 1.8, ease: 'power2.out', onUpdate: function () { var n = Math.round(o.v); el.textContent = (fmt ? n.toLocaleString('en-IN') : n) + suf; } });
        }
      });
    });
    $$('.hero-fig, .ph img, .panel img').forEach(function (img) {
      gsap.fromTo(img, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }
  function tiltInit() {
    if (RM || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    $$('.mc, .parts .pt, .card, .qk a').forEach(function (el) {
      el.classList.add('tilt');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(800px) rotateX(' + (-y * 7).toFixed(2) + 'deg) rotateY(' + (x * 9).toFixed(2) + 'deg) translateY(-3px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------- pinned horizontal services row ---------- */
  function hsInit() {
    var sec = $('[data-hscroll]');
    if (!sec) return;
    var track = $('.hs-track', sec), pin = $('.hs-pin', sec), prog = $('.hs-prog i', sec);
    if (!hasGsap || RM || window.innerWidth < 900) { sec.classList.add('is-native'); return; }
    var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth + 40); };
    gsap.to(track, {
      x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: {
        trigger: sec, start: 'top top', end: function () { return '+=' + Math.round(dist() * 1.05); },
        pin: pin, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 5,
        onUpdate: function (s) { if (prog) prog.style.transform = 'scaleX(' + s.progress.toFixed(3) + ')'; }
      }
    });
  }

  /* ---------- hero: pinned 3D mould sequence ---------- */
  function heroInit() {
    var hero = $('[data-hero]');
    if (!hero) return;
    if (!has3D || RM || !hasGsap) { hero.classList.add('is-static'); return; }
    var cv = $('[data-hero-cv]', hero), api;
    try { api = SKT.hero(cv); } catch (e) { hero.classList.add('is-static'); return; }
    var mobile = function () { return window.innerWidth < 800; };
    var layout = function () { api.resize(mobile() ? 0 : 0.2, mobile() ? 0.1 : 0); };
    layout(); api.renderAt(0); api.start();
    cv.style.opacity = mobile() ? 0.18 : 1;
    var copy = $('[data-copy-main]', hero), beats = $$('.beat', hero), pbar = $('.h3d-prog i', hero), pin = $('.h3d-pin', hero);
    var ranges = [[0.1, 0.36], [0.38, 0.7], [0.72, 0.9], [0.92, 1.01]];
    ScrollTrigger.create({
      trigger: hero, start: 'top top',
      end: function () { return '+=' + Math.round(window.innerHeight * (mobile() ? 2.6 : 3.2)); },
      pin: pin, scrub: true, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 10,
      onUpdate: function (self) {
        var p = self.progress; api.progress(p);
        var o = 1 - clamp((p - 0.015) / 0.06);
        copy.style.opacity = o.toFixed(3); copy.style.transform = 'translateY(' + ((1 - o) * -24).toFixed(1) + 'px)';
        copy.style.pointerEvents = o < 0.2 ? 'none' : 'auto';
        cv.style.opacity = mobile() ? (0.18 + 0.82 * (1 - o)).toFixed(3) : 1;
        beats.forEach(function (b, i) { b.classList.toggle('is-on', p >= ranges[i][0] && p < ranges[i][1]); });
        if (pbar) pbar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      }
    });
    new IntersectionObserver(function (es) { api.setActive(es[0].isIntersecting); }, { rootMargin: '100px' }).observe(hero);
    window.addEventListener('resize', layout);
  }

  /* ---------- banner scenes ---------- */
  function bannerInit() {
    if (!has3D || RM || window.innerWidth < 760) return;
    $$('canvas[data-ban]').forEach(function (cv) {
      var api;
      try { api = SKT.banner(cv, cv.getAttribute('data-ban')); } catch (e) { return; }
      api.resize(); api.start();
      new IntersectionObserver(function (es) { api.setActive(es[0].isIntersecting); }, { rootMargin: '80px' }).observe(cv);
      window.addEventListener('resize', function () { api.resize(); });
    });
  }

  runLoader();
  cursorInit();
  motionInit();
  tiltInit();
  hsInit();
  heroInit();
  bannerInit();
  onScroll();
  if (hasGsap) { ScrollTrigger.refresh(); window.addEventListener('load', function () { ScrollTrigger.refresh(); }); }
  var h = location.hash.slice(1);
  if (h) setTimeout(function () { var el = document.getElementById(h); if (el) scrollToEl(el); }, 500);
})();
