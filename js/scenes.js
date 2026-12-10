/* Sri Kamatchi Toolings - procedural 3D scenes (Three.js r128).
   SKT.hero(canvas)          scroll-driven plastic injection mould cycle: close, inject, cool, open, eject.
   SKT.banner(canvas, kind)  small looping scenes for inner page banners: 'block' | 'gears' | 'assembly' | 'part'. */
(function (global) {
  'use strict';
  var T = global.THREE;
  if (!T) return;
  var PI = Math.PI;
  var SKT = (global.SKT = {});

  var clamp = function (v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, v)); };
  var ss = function (a, b, v) { var t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  var COL = { steel: 0x8791a3, steel2: 0x9aa4b5, purple: 0x5e2170, orange: 0xf5930a, edge: 0x1f0b29, chrome: 0xb9bfcb, cool: 0xece6f2, hot: 0xff6a00 };

  /* ---------- geometry helpers ---------- */
  function drawRR(p, w, h, r) {
    var x = -w / 2, y = -h / 2;
    p.moveTo(x + r, y);
    p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r);
    p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r);
    p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y);
    return p;
  }
  function rrShape(w, h, r) { return drawRR(new T.Shape(), w, h, r); }
  function rrPath(w, h, r) { return drawRR(new T.Path(), w, h, r); }
  /* extrude a flat shape upwards (shape lies in X/Z, grows along +Y from 0 to depth) */
  function slab(shape, depth) {
    var g = new T.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: false, curveSegments: 10 });
    g.rotateX(-PI / 2);
    return g;
  }
  function std(color, metal, rough) {
    return new T.MeshStandardMaterial({ color: color, metalness: metal, roughness: rough, transparent: true, envMapIntensity: 1 });
  }
  function phong(color, shin) {
    shin = shin || 50;
    var m = (color === COL.purple || color === COL.orange) ? 0.35 : (shin >= 80 ? 1 : 0.55);
    return std(color, m, clamp(1.1 - shin / 100, 0.14, 0.66));
  }
  function solid(geo, mat, edgeMat, x, y, z) {
    var g = new T.Group();
    g.add(new T.Mesh(geo, mat));
    if (edgeMat) g.add(new T.LineSegments(new T.EdgesGeometry(geo, 28), edgeMat));
    g.position.set(x || 0, y || 0, z || 0);
    return g;
  }
  function glowTex() {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,170,60,1)'); g.addColorStop(0.35, 'rgba(255,120,0,.55)'); g.addColorStop(1, 'rgba(255,120,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }
  function shadowTex() {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, 'rgba(10,0,16,.55)'); g.addColorStop(1, 'rgba(10,0,16,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }

  /* runs cb once the loader curtain starts to open (class skt-ready / event skt-ready), with a safety timeout */
  function whenReady(cb) {
    var done = false, root = global.document.documentElement;
    var go = function () { if (done) return; done = true; cb(); };
    if (root.classList.contains('skt-ready')) { go(); return; }
    global.addEventListener('skt-ready', go);
    global.setTimeout(go, 6500);
  }
  var easeOut = function (t) { t = clamp(t); return 1 - Math.pow(1 - t, 3); };

  function baseRenderer(canvas) {
    var R = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    R.setPixelRatio(Math.min(global.devicePixelRatio || 1, 1.75));
    R.localClippingEnabled = true;
    R.setClearColor(0x000000, 0);
    return R;
  }
  /* small procedural studio (soft boxes) baked into an environment map so steel looks like steel */
  function envFor(R) {
    try {
      var s = new T.Scene();
      s.add(new T.Mesh(new T.BoxGeometry(30, 30, 30), new T.MeshBasicMaterial({ color: 0x2a1236, side: T.BackSide })));
      var panel = function (w, h, x, y, z, col, k) {
        var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide }));
        m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
      };
      panel(14, 8, 0, 13, 0, 0xffffff, 3.2);
      panel(3, 16, -13, 2, 4, 0xc58be0, 2.6);
      panel(3, 14, 13, 3, -4, 0xffa040, 2.8);
      panel(16, 3, 0, 2, -13, 0xffffff, 1.8);
      panel(10, 2, 0, -6, 12, 0x8a5aa0, 1.0);
      var pm = new T.PMREMGenerator(R), rt = pm.fromScene(s, 0.02);
      pm.dispose(); disposeScene(s);
      return rt.texture;
    } catch (e) { return null; }
  }
  function addLights(scene, R) {
    scene.environment = envFor(R);
    scene.add(new T.AmbientLight(0xffffff, 0.28));
    var key = new T.DirectionalLight(0xffffff, 0.6); key.position.set(4, 9, 6); scene.add(key);
    var rim = new T.DirectionalLight(0xc58be0, 0.55); rim.position.set(-6, 4, -5); scene.add(rim);
    var warm = new T.DirectionalLight(0xffb060, 0.3); warm.position.set(6, 2, -3); scene.add(warm);
  }
  function disposeScene(scene) {
    scene.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); }); }
    });
  }

  function nameTex() {
    var c = document.createElement('canvas'); c.width = 512; c.height = 160;
    var x = c.getContext('2d');
    x.fillStyle = '#1b0d24'; x.fillRect(0, 0, 512, 160);
    x.strokeStyle = '#f5930a'; x.lineWidth = 6; x.strokeRect(8, 8, 496, 144);
    x.fillStyle = '#f5930a'; x.font = '700 70px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('SKT', 256, 90);
    x.fillStyle = '#d9c2e6'; x.font = '600 26px Arial, sans-serif'; x.fillText('PLASTIC INJECTION MOULD', 256, 130);
    var t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
  }

  /* ---------- the injection mould ---------- */
  function buildMould() {
    var root = new T.Group();
    var lowM = phong(COL.steel, 45), upM = phong(COL.steel2, 45), footM = phong(COL.purple, 30), chromeM = phong(COL.chrome, 92);
    var accM = phong(COL.orange, 40), coolM = std(0xc58be0, 0.6, 0.35), boltM = std(0x2a2330, 0.9, 0.35);
    var tagM = new T.MeshBasicMaterial({ map: nameTex(), transparent: true });
    var edgeM = new T.LineBasicMaterial({ color: COL.edge, transparent: true, opacity: 0.55 });
    var plates = [lowM, upM, footM, chromeM, accM, coolM, boltM, tagM];
    var lower = new T.Group(); root.add(lower);

    /* lower half: foot plate, base block, cavity plate with a pocket */
    lower.add(solid(new T.BoxGeometry(5, 0.2, 3.6), footM, edgeM, 0, -0.1, 0));
    lower.add(solid(slab(rrShape(4.4, 3.2, 0.1), 0.8), lowM, edgeM, 0, 0, 0));
    var cav = rrShape(4.4, 3.2, 0.1); cav.holes.push(rrPath(2.6, 1.8, 0.2));
    lower.add(solid(slab(cav, 0.7), lowM, edgeM, 0, 0.8, 0));
    var rim = rrShape(4.44, 3.24, 0.1); rim.holes.push(rrPath(4.3, 3.1, 0.08));
    lower.add(solid(slab(rim, 0.04), accM, null, 0, 1.48, 0));
    var plate = new T.Mesh(new T.PlaneGeometry(1.8, 0.56), tagM); plate.position.set(0, 0.4, 1.605); lower.add(plate);

    function bolts(parent, y) {
      [-1.2, 0, 1.2].forEach(function (x) { [-1.38, 1.38].forEach(function (z) {
        var b = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.07, 6), boltM); b.position.set(x, y + 0.035, z); parent.add(b);
      }); });
    }
    function fittings(parent, y) {
      [-0.7, 0.7].forEach(function (z) {
        var a = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.36, 14), coolM); a.rotation.z = PI / 2; a.position.set(2.38, y, z); parent.add(a);
        var b = new T.Mesh(new T.CylinderGeometry(0.115, 0.115, 0.09, 14), chromeM); b.rotation.z = PI / 2; b.position.set(2.24, y, z); parent.add(b);
      });
    }
    bolts(lower, 1.5); fittings(lower, 0.4);

    /* guide pillars */
    [[-1.95, -1.3], [1.95, -1.3], [-1.95, 1.3], [1.95, 1.3]].forEach(function (p) {
      var m = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 3.7, 24), chromeM);
      m.position.set(p[0], 1.5 + 1.85, p[1]); root.add(m);
    });

    /* upper half: plate, core, locating ring, nozzle, sprue */
    var up = new T.Group(); root.add(up);
    up.add(solid(slab(rrShape(4.4, 3.2, 0.1), 0.7), upM, edgeM, 0, 0, 0));
    up.add(solid(slab(rrShape(2.4, 1.6, 0.12), 0.58), upM, edgeM, 0, -0.58, 0));
    up.add(solid(slab(rim, 0.04), accM, null, 0, -0.02, 0));
    bolts(up, 0.7); fittings(up, 0.35);
    [[-1.95, -1.3], [1.95, -1.3], [-1.95, 1.3], [1.95, 1.3]].forEach(function (p) {
      var c = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.12, 24), chromeM); c.position.set(p[0], 0.76, p[1]); up.add(c);
    });
    var eye = new T.Mesh(new T.TorusGeometry(0.17, 0.04, 10, 24), chromeM); eye.rotation.y = PI / 2; eye.position.set(1.5, 0.9, 0); up.add(eye);
    up.add(solid(new T.CylinderGeometry(0.42, 0.42, 0.2, 40), chromeM, edgeM, 0, 0.8, 0));
    var nozM = phong(COL.chrome, 92);
    up.add(solid(new T.CylinderGeometry(0.16, 0.1, 0.55, 28), nozM, null, 0, 1.175, 0));
    var tipM = new T.MeshBasicMaterial({ color: COL.steel });
    var tip = new T.Mesh(new T.SphereGeometry(0.13, 16, 12), tipM); tip.position.y = 1.47; up.add(tip);
    var sprM = new T.MeshBasicMaterial({ color: COL.hot, transparent: true, opacity: 0 });
    var spr = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 1.5, 16), sprM); spr.position.y = 0.12; up.add(spr);
    var glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    glow.scale.set(1.8, 1.8, 1); glow.position.y = 1.47; up.add(glow);

    /* the part (a tray), clipped from the bottom to show the fill */
    var plane = new T.Plane(new T.Vector3(0, -1, 0), 10);
    var plastic = new T.MeshPhongMaterial({ color: COL.cool, specular: 0x666666, shininess: 55, side: T.DoubleSide, clippingPlanes: [plane], emissive: 0x000000 });
    var part = new T.Group(); lower.add(part);
    var walls = rrShape(2.6, 1.8, 0.2); walls.holes.push(rrPath(2.4, 1.6, 0.12));
    var wm = new T.Mesh(slab(walls, 0.58), plastic); wm.position.y = 0.92; part.add(wm);
    var fm = new T.Mesh(slab(rrShape(2.6, 1.8, 0.2), 0.12), plastic); fm.position.y = 0.8; part.add(fm);
    [[-0.95, -0.55], [0.95, -0.55], [-0.95, 0.55], [0.95, 0.55]].forEach(function (p) {
      var b = new T.Mesh(new T.CylinderGeometry(0.12, 0.14, 0.4, 16), plastic); b.position.set(p[0], 1.12, p[1]); part.add(b);
    });

    /* ejector pins */
    var pins = [];
    [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]].forEach(function (p) {
      var m = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 1.0, 12), chromeM);
      m.position.set(p[0], 0, p[1]); lower.add(m); pins.push(m);
    });

    /* molten sparks streaming down the sprue */
    var SP = 48, spGeo = new T.BufferGeometry(), spPos = new Float32Array(SP * 3), spSeed = [];
    for (var i = 0; i < SP; i++) spSeed.push([Math.random(), Math.random() * PI * 2, 0.05 + Math.random() * 0.3]);
    spGeo.setAttribute('position', new T.BufferAttribute(spPos, 3));
    var spM = new T.PointsMaterial({ color: 0xffa030, size: 0.07, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
    var sparks = new T.Points(spGeo, spM); sparks.frustumCulled = false; root.add(sparks);

    var heatLight = new T.PointLight(0xff8a1f, 0, 7, 2); heatLight.position.set(0, 1.2, 0); root.add(heatLight);
    var hot = new T.Color(COL.hot), cool = new T.Color(COL.cool), tmp = new T.Color();
    var st = { inj: 0, lift: 0 };

    /* open 0..1 (halves move apart), ghost 0..1 (plates see-through), fill 0..1, heat 0..1, eject 0..1 */
    function set(s) {
      lower.position.y = -s.open * 1.3;
      up.position.y = 1.5 + s.open * 1.3;
      var op = lerp(1, 0.13, s.ghost);
      plates.forEach(function (m) { m.opacity = op; m.depthWrite = op > 0.6; });
      nozM.opacity = 1; nozM.depthWrite = true;
      edgeM.opacity = lerp(0.55, 0.22, s.ghost);
      plane.constant = s.fill >= 0.999 ? 10 : lerp(0.78, 1.52, s.fill);
      tmp.copy(cool).lerp(hot, s.heat); plastic.color.copy(tmp);
      plastic.emissive.setRGB(0.75 * s.heat, 0.2 * s.heat, 0.0);
      sprM.opacity = clamp(s.heat * 1.4) * s.ghost * 0.95;
      tipM.color.copy(new T.Color(COL.steel)).lerp(hot, s.inj);
      glow.material.opacity = s.inj * 0.95; var gs = 1.4 + s.inj * 0.6; glow.scale.set(gs, gs, 1);
      heatLight.intensity = s.heat * s.ghost * 2.4;
      var lift = s.eject * 1.15;
      part.position.y = lift;
      pins.forEach(function (m) { m.position.y = 0.3 + lift; m.visible = lift > 0.001 || s.ghost > 0.05; });
      st.inj = s.inj; st.lift = lift;
    }
    function update(t) {
      spM.opacity = st.inj * 0.9;
      if (st.inj < 0.01) return;
      var a = spGeo.attributes.position.array, top = up.position.y + 1.5;
      for (var i = 0; i < SP; i++) {
        var u = (t * 0.9 + spSeed[i][0]) % 1, r = 0.05 + Math.max(0, u - 0.72) * 3.2 * spSeed[i][2], an = spSeed[i][1] + t * 3;
        a[i * 3] = Math.cos(an) * r; a[i * 3 + 1] = top - u * (top - 1.0); a[i * 3 + 2] = Math.sin(an) * r;
      }
      spGeo.attributes.position.needsUpdate = true;
    }
    function anchor(name, out) {
      if (name === 'core') out.set(1.2, up.position.y - 0.3, 0.8);
      else if (name === 'cavity') out.set(1.3, 1.5 + lower.position.y, 0.9);
      else if (name === 'sprue') out.set(0.16, up.position.y + 1.2, 0);
      else out.set(0.8, 0.95 + st.lift + lower.position.y, 0.45);
      root.localToWorld(out);
      return out;
    }
    return { group: root, lower: lower, set: set, update: update, anchor: anchor };
  }

  /* progress 0..1 of the scroll sequence -> mould state */
  function cycleState(p) {
    var open = p < 0.12 ? 1 : p < 0.34 ? 1 - ss(0.12, 0.34, p) : p < 0.78 ? 0 : ss(0.78, 0.9, p);
    var ghost = ss(0.34, 0.42, p) - ss(0.72, 0.78, p);
    var fill = ss(0.42, 0.62, p);
    var inj = ss(0.42, 0.46, p) * (1 - ss(0.6, 0.66, p));
    var heat = ss(0.42, 0.46, p) * (1 - ss(0.62, 0.74, p));
    var eject = ss(0.9, 1.0, p);
    return { open: open, ghost: clamp(ghost), fill: fill, inj: inj, heat: heat, eject: eject };
  }
  /* camera path: keyframes of [p, azimuth, elevation, distance factor] */
  var KEYS = [[0, 0.95, 0.3, 1.04], [0.3, 0.55, 0.24, 1], [0.55, 0.16, 0.2, 0.92], [0.75, 0.4, 0.26, 1], [1, 0.9, 0.3, 0.96]];
  function camAt(p) {
    for (var i = 0; i < KEYS.length - 1; i++) {
      var a = KEYS[i], b = KEYS[i + 1];
      if (p <= b[0]) { var t = ss(a[0], b[0], p); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; }
    }
    var l = KEYS[KEYS.length - 1]; return [l[1], l[2], l[3]];
  }

  function dust(n) {
    var geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), seed = [];
    for (var i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 12; pos[i * 3 + 1] = Math.random() * 6; pos[i * 3 + 2] = (Math.random() - 0.5) * 8;
      seed.push(0.1 + Math.random() * 0.25);
    }
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    var pts = new T.Points(geo, new T.PointsMaterial({ color: COL.orange, size: 0.05, transparent: true, opacity: 0.55, depthWrite: false }));
    return {
      points: pts,
      update: function (dt) {
        var a = geo.attributes.position.array;
        for (var i = 0; i < n; i++) { a[i * 3 + 1] += seed[i] * dt; if (a[i * 3 + 1] > 6) a[i * 3 + 1] = 0; }
        geo.attributes.position.needsUpdate = true;
      }
    };
  }

  function floorDeco(scene, y) {
    var group = new T.Group(); scene.add(group);
    var sh = new T.Mesh(new T.PlaneGeometry(9, 6), new T.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
    sh.rotation.x = -PI / 2; sh.position.y = 0; group.add(sh);
    var ring = new T.Mesh(new T.RingGeometry(3.9, 3.96, 80), new T.MeshBasicMaterial({ color: COL.orange, transparent: true, opacity: 0.55, side: T.DoubleSide }));
    ring.rotation.x = -PI / 2; ring.position.y = 0.01; group.add(ring);
    var ring2 = new T.Mesh(new T.RingGeometry(4.5, 4.52, 80), new T.MeshBasicMaterial({ color: 0xc58be0, transparent: true, opacity: 0.3, side: T.DoubleSide }));
    ring2.rotation.x = -PI / 2; ring2.position.y = 0.01; group.add(ring2);
    group.position.y = y;
    return group;
  }

  /* ================= hero (scroll driven) ================= */
  SKT.hero = function (canvas) {
    var R = baseRenderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 80);
    addLights(scene, R);
    var mould = buildMould(); scene.add(mould.group);
    var stage = floorDeco(scene, -0.21);
    var dst = dust(90); scene.add(dst.points);
    /* intro: the upright mould (nozzle and sprue on top, SKT plate reading straight) drops in from above */
    var intro = 0, introGo = false, DROP = 9;
    whenReady(function () { introGo = true; });
    var tagBox = document.createElement('div'); tagBox.className = 'h3d-tags'; tagBox.setAttribute('aria-hidden', 'true');
    var TAGS = [{ k: 'core', t: 'Core half', s: 'Machined on our VMCs', a: 0, b: 0.3 }, { k: 'cavity', t: 'Cavity', s: 'Burned on EDM, ground', a: 0, b: 0.3 }, { k: 'sprue', t: 'Sprue', s: 'Molten plastic goes in', a: 0.42, b: 0.64 }, { k: 'pins', t: 'Ejector pins', s: 'Push the part out', a: 0.9, b: 1.02 }];
    TAGS.forEach(function (g) { g.el = document.createElement('div'); g.el.className = 'h3d-tag'; g.el.innerHTML = '<i></i><b>' + g.t + '</b><span>' + g.s + '</span>'; tagBox.appendChild(g.el); });
    canvas.parentNode.appendChild(tagBox);
    var av = new T.Vector3(), px = 0, py = 0, tpx = 0, tpy = 0;
    global.addEventListener('pointermove', function (e) { tpx = e.clientX / global.innerWidth - 0.5; tpy = e.clientY / global.innerHeight - 0.5; }, { passive: true });
    var W = 1, H = 1, shiftX = 0, shiftY = 0, tgt = 0, cur = 0, raf = 0, active = true, last = 0, lastP = -1;

    function size() {
      W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
      R.setSize(W, H, false);
      cam.aspect = W / H;
      cam.setViewOffset(W, H, -shiftX * W, shiftY * H, W, H);
      cam.updateProjectionMatrix();
    }
    function place(p, t) {
      var c = camAt(p), frac = 1 - Math.abs(shiftX) * 1.6;
      var dist = Math.max(16.5, 8.2 / (0.5359 * cam.aspect * Math.max(0.45, frac))) * c[2];
      var az = c[0] + t * 0.3 + px * 0.16, el = c[1] + py * 0.06;
      var targetY = 2.4 + mould.lower.position.y;
      cam.position.set(Math.sin(az) * Math.cos(el) * dist, targetY + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
      cam.lookAt(0, targetY, 0);
    }
    function tags(p) {
      TAGS.forEach(function (g) {
        var o = ss(g.a, g.a + 0.04, p) * (1 - ss(g.b - 0.05, g.b, p));
        if (g.a === 0) o = 1 - ss(g.b - 0.1, g.b, p);
        o *= ss(0.7, 1, intro);
        if (o < 0.01) { g.el.style.opacity = 0; return; }
        mould.anchor(g.k, av).project(cam);
        var x = (av.x * 0.5 + 0.5) * W, y = (-av.y * 0.5 + 0.5) * H;
        g.el.style.opacity = o.toFixed(2);
        g.el.classList.toggle('flip', x > W * 0.8);
        g.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      });
    }
    function apply(p, t) {
      mould.set(cycleState(p));
      mould.group.position.y = (1 - easeOut(intro)) * DROP;
      mould.group.updateMatrixWorld(true);
      stage.position.y = -0.21 + mould.lower.position.y;
      mould.update(t); place(p, t); cam.updateMatrixWorld(); tags(p);
    }
    function frame(now) {
      raf = global.requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      cur += (tgt - cur) * (1 - Math.pow(0.0008, dt));
      if (introGo && intro < 1) intro = Math.min(1, intro + dt / 1.7);
      px += (tpx - px) * 0.05; py += (tpy - py) * 0.05;
      apply(cur, now / 1000); dst.update(dt);
      R.render(scene, cam);
    }
    return {
      resize: function (sx, sy) { shiftX = sx || 0; shiftY = sy || 0; size(); },
      progress: function (p) { tgt = clamp(p); },
      renderAt: function (p) { tgt = cur = clamp(p); apply(cur, 0); R.render(scene, cam); },
      start: function () { if (!raf && active) { last = performance.now(); raf = global.requestAnimationFrame(frame); } },
      setActive: function (a) { active = a; if (!a && raf) { global.cancelAnimationFrame(raf); raf = 0; } else if (a && !raf) { last = performance.now(); raf = global.requestAnimationFrame(frame); } },
      dispose: function () { global.cancelAnimationFrame(raf); raf = 0; disposeScene(scene); R.dispose(); if (tagBox.parentNode) tagBox.parentNode.removeChild(tagBox); }
    };
  };

  /* ================= banner scenes ================= */
  function gearShape(n, ro, ri, hole) {
    var s = new T.Shape(), step = (PI * 2) / n, first = true;
    for (var i = 0; i < n; i++) {
      var a = i * step;
      [[ri, 0], [ro, 0.2], [ro, 0.45], [ri, 0.65]].forEach(function (q) {
        var ang = a + q[1] * step, x = Math.cos(ang) * q[0], y = Math.sin(ang) * q[0];
        if (first) { s.moveTo(x, y); first = false; } else s.lineTo(x, y);
      });
    }
    s.closePath();
    var h = new T.Path(); h.absarc(0, 0, hole, 0, PI * 2, true); s.holes.push(h);
    return s;
  }
  function makeGear(n, ro, color) {
    var g = new T.ExtrudeGeometry(gearShape(n, ro, ro * 0.82, ro * 0.28), { depth: 0.5, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 1, curveSegments: 8 });
    g.translate(0, 0, -0.25);
    var edge = new T.LineSegments(new T.EdgesGeometry(g, 35), new T.LineBasicMaterial({ color: COL.edge, transparent: true, opacity: 0.5 }));
    var m = new T.Mesh(g, phong(color, 70));
    var grp = new T.Group(); grp.add(m); grp.add(edge);
    return grp;
  }

  SKT.banner = function (canvas, kind) {
    var R = baseRenderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 80);
    addLights(scene, R);
    var tick, raf = 0, active = true, last = 0, t = 0, aspect = 1;
    var focus = [0, 0, 0], baseDist = 12;
    var rise = canvas.hasAttribute('data-rise'), rt = rise ? 0 : 1, riseGo = !rise, RISE = 8;
    if (rise) whenReady(function () { riseGo = true; });

    if (kind === 'gears') {
      var g1 = makeGear(14, 1.5, COL.steel2), g2 = makeGear(9, 0.96, COL.orange), g3 = makeGear(11, 1.18, COL.purple);
      var holder = new T.Group(); scene.add(holder);
      g1.position.set(-0.6, 0.2, 0); g2.position.set(1.62, 1.28, 0); g3.position.set(1.05, -1.7, 0);
      g2.rotation.z = PI / 9; g3.rotation.z = PI / 11;
      holder.add(g1); holder.add(g2); holder.add(g3);
      holder.rotation.set(-0.35, -0.5, 0);
      focus = [0.4, 0, 0]; baseDist = 11;
      tick = function (dt) {
        var w = dt * 0.6;
        g1.rotation.z += w; g2.rotation.z -= w * 14 / 9; g3.rotation.z -= w * 14 / 11;
        holder.rotation.y = -0.5 + Math.sin(t * 0.3) * 0.18;
      };
    } else if (kind === 'assembly') {
      /* Gear assembly: three separate gears drift in slowly, mesh, then spin together; they part and repeat. */
      var a1 = makeGear(14, 1.5, COL.steel2), a2 = makeGear(9, 0.96, COL.orange), a3 = makeGear(11, 1.18, COL.purple);
      var hold = new T.Group(); scene.add(hold);
      hold.add(a1); hold.add(a2); hold.add(a3);
      var fin = [[-0.6, 0.2, 0], [1.62, 1.28, 0], [1.05, -1.7, 0]];
      var beg = [[-3.3, 1.9, -2.2], [3.5, 2.5, 1.6], [3.1, -2.7, 1.3]];
      var tilt = [[0.9, -0.7], [-0.8, 0.8], [0.7, 1.0]];
      var gs = [a1, a2, a3], ang = 0, spin = 0, T_LOOP = 22;
      var ease = function (v) { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); };
      hold.rotation.set(-0.35, -0.5, 0);
      focus = [0.4, 0.55, 0]; baseDist = 11.5;
      tick = function (dt) {
        var c = t % T_LOOP, k;
        if (c < 1.5) k = 0;                       /* apart, floating */
        else if (c < 8) k = ease((c - 1.5) / 6.5);   /* slow approach */
        else if (c < 17) k = 1;                   /* connected */
        else k = 1 - ease((c - 17) / 4);          /* part again */
        var target = (c > 8.4 && c < 16.2) ? 0.6 : 0;
        spin += (target - spin) * Math.min(1, dt * 1.8);
        ang += dt * spin;
        var bob = 1 - k;
        for (var i = 0; i < 3; i++) {
          var g = gs[i];
          g.position.set(
            lerp(beg[i][0], fin[i][0], k) + Math.sin(t * 0.7 + i * 2) * 0.12 * bob,
            lerp(beg[i][1], fin[i][1], k) + Math.cos(t * 0.6 + i * 3) * 0.14 * bob,
            lerp(beg[i][2], fin[i][2], k));
          g.rotation.x = tilt[i][0] * (1 - k);
          g.rotation.y = tilt[i][1] * (1 - k);
        }
        a1.rotation.z = ang;
        a2.rotation.z = PI / 9 - ang * 14 / 9;
        a3.rotation.z = PI / 11 - ang * 14 / 11;
        hold.rotation.y = -0.5 + Math.sin(t * 0.3) * 0.14;
      };
    } else if (kind === 'part') {
      var mat = new T.MeshPhongMaterial({ color: COL.cool, specular: 0x777777, shininess: 60, side: T.DoubleSide });
      var grp = new T.Group(); scene.add(grp);
      var walls = rrShape(2.6, 1.8, 0.2); walls.holes.push(rrPath(2.4, 1.6, 0.12));
      var tray = new T.Group();
      var w1 = new T.Mesh(slab(walls, 0.58), mat); tray.add(w1);
      var f1 = new T.Mesh(slab(rrShape(2.6, 1.8, 0.2), 0.12), mat); tray.add(f1);
      [[-0.95, -0.55], [0.95, -0.55], [-0.95, 0.55], [0.95, 0.55]].forEach(function (p) {
        var b = new T.Mesh(new T.CylinderGeometry(0.12, 0.14, 0.4, 16), mat); b.position.set(p[0], 0.32, p[1]); tray.add(b);
      });
      tray.add(new T.LineSegments(new T.EdgesGeometry(slab(walls, 0.58), 28), new T.LineBasicMaterial({ color: COL.edge, transparent: true, opacity: 0.4 })));
      tray.position.set(-0.4, -0.2, 0); grp.add(tray);
      var pts = [];
      for (var i = 0; i <= 10; i++) { var u = i / 10; pts.push(new T.Vector2(0.15 + Math.sin(u * PI * 0.95) * 0.75 + (u > 0.9 ? 0.06 : 0), u * 1.5)); }
      var cup = new T.Mesh(new T.LatheGeometry(pts, 32), new T.MeshPhongMaterial({ color: COL.orange, specular: 0x886644, shininess: 50, side: T.DoubleSide }));
      cup.position.set(2.2, -0.2, 1.1); grp.add(cup);
      var gear = makeGear(12, 0.9, COL.steel2); gear.rotation.x = -PI / 2; gear.position.set(1.6, -0.1, -1.6); grp.add(gear);
      var disc = new T.Mesh(new T.CylinderGeometry(3.7, 3.7, 0.08, 64), new T.MeshPhongMaterial({ color: COL.purple, specular: 0x333333, shininess: 30 }));
      disc.position.y = -0.28; grp.add(disc);
      grp.rotation.x = 0.0; scene.rotation.x = 0.2;
      focus = [0, 0.3, 0]; baseDist = 12.5;
      tick = function (dt) { grp.rotation.y += dt * 0.35; gear.rotation.z += dt * 0.9; cup.rotation.y += dt * 0.5; };
    } else {
      var mould = buildMould(); scene.add(mould.group);
      var stage = floorDeco(scene, -0.21);
      focus = [0, 2.4, 0]; baseDist = 16.5;
      tick = function (dt) {
        var p = (t % 16) / 16;
        if (riseGo && rt < 1) rt = Math.min(1, rt + dt / 1.6);
        var off = -(1 - easeOut(rt)) * RISE;   /* the mould rises into place from below */
        mould.group.position.y = off;
        mould.set(cycleState(p)); stage.position.y = -0.21 + mould.lower.position.y + off;
        focus[1] = 2.4 + mould.lower.position.y;
        mould.update(t);
      };
    }

    function size() {
      var W = canvas.clientWidth || 1, H = canvas.clientHeight || 1;
      R.setSize(W, H, false); aspect = W / H; cam.aspect = aspect; cam.updateProjectionMatrix();
    }
    function place() {
      var dist = Math.max(baseDist, 7.6 / (0.5359 * aspect));
      var az = kind === 'block' ? 0.55 + t * 0.3 : 0, el = kind === 'block' ? 0.26 : 0.1;
      cam.position.set(focus[0] + Math.sin(az) * Math.cos(el) * dist, focus[1] + Math.sin(el) * dist, focus[2] + Math.cos(az) * Math.cos(el) * dist);
      cam.lookAt(focus[0], focus[1], focus[2]);
    }
    function frame(now) {
      raf = global.requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; t += dt;
      tick(dt); place(); R.render(scene, cam);
    }
    return {
      resize: size,
      start: function () { if (!raf && active) { last = performance.now(); raf = global.requestAnimationFrame(frame); } },
      setActive: function (a) { active = a; if (!a && raf) { global.cancelAnimationFrame(raf); raf = 0; } else if (a && !raf) { last = performance.now(); raf = global.requestAnimationFrame(frame); } },
      dispose: function () { global.cancelAnimationFrame(raf); raf = 0; disposeScene(scene); R.dispose(); }
    };
  };
})(window);
