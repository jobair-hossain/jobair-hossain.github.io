/* Live quantum banner.
 * The banner's hexagon lattice is the qubit register: a qubit sits on every hexagon corner,
 * each hexagon side is a coupling, and some couplings are entangled pairs (travelling
 * gold waves). Each qubit shows its Bloch vector precessing. A few hexagons carry a state
 * symbol (|0>, |1>, |+>, |psi>). The pointer "measures" nearby qubits (they collapse to |0> or |1>
 * and glow, with the outcome |0> or |1> written beside them, and the lattice bends around
 * the probe); a click sends an interference wave that shifts the phase of every qubit
 * it passes. Pauses off-screen; draws one still frame for reduced-motion users.
 */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;
  var GOLD = '240,201,107', VIOLET = '196,170,255', PALE = '255,244,214';

  function mix(c) { // c in [-1,1]: +1 -> |0> gold, -1 -> |1> violet
    var t = (c + 1) / 2;
    return [Math.round(196 + (240 - 196) * t), Math.round(170 + (201 - 170) * t), Math.round(255 + (107 - 255) * t)].join(',');
  }

  function Field(host) {
    var cv = host.querySelector('canvas.qfield');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var hint = host.querySelector('.qhint');
    var W = 0, H = 0, nodes = [], links = [], waves = [], cells = [];
    var TW = 84, TH = 97, HEX = [[42, 0], [84, 24.25], [84, 72.75], [42, 97], [0, 72.75], [0, 24.25]];
    var SYM = ['|0⟩', '|1⟩', '|+⟩', '|ψ⟩'];
    var P = { x: -9999, y: -9999, sx: -9999, sy: -9999, on: false };
    var running = false, inView = true, last = 0, nextAuto = 2.5, clock = 0;
    var photo = host.querySelector('[data-tilt]');

    function build() {
      var r = host.getBoundingClientRect();
      W = r.width; H = r.height;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      nodes = []; links = []; cells = [];
      var vk = {}, ek = {}, tx, ty, k;
      function vtx(x, y) {
        var key = Math.round(x * 4) + ',' + Math.round(y * 4);
        if (vk[key] === undefined) {
          var th = Math.acos(2 * Math.random() - 1);
          vk[key] = nodes.length;
          nodes.push({ x0: x, y0: y, x: x, y: y, th: th, th0: th, ph: Math.random() * TAU,
                       w: (0.35 + Math.random() * 0.9) * (Math.random() < .5 ? -1 : 1), m: 0, flash: 0, r: 1.1 + Math.random() * 1.1 });
        }
        return vk[key];
      }
      for (ty = 0; ty * TH < H + 1; ty++) for (tx = 0; tx * TW < W + 1; tx++) {
        var ids = HEX.map(function (p) { return vtx(tx * TW + p[0], ty * TH + p[1]); });
        for (k = 0; k < 6; k++) {
          var a = ids[k], b = ids[(k + 1) % 6], key = Math.min(a, b) + '-' + Math.max(a, b);
          if (ek[key]) continue;
          ek[key] = 1;
          links.push({ a: nodes[a], b: nodes[b], ent: Math.random() < 0.16, ph: Math.random() * TAU });
        }
        if (Math.random() < 0.14) cells.push({ x: tx * TW + 42, y: ty * TH + 48.5, sym: SYM[Math.floor(Math.random() * SYM.length)], lit: 0 });
      }
    }

    function wave(x, y, strength) {
      waves.push({ x: x, y: y, r: 0, a: strength, max: Math.hypot(W, H) * 0.75 });
      if (waves.length > 6) waves.shift();
    }

    function step(dt) {
      clock += dt;
      nextAuto -= dt;
      if (nextAuto <= 0) { nextAuto = 5 + Math.random() * 4; wave(W * (0.4 + Math.random() * 0.55), H * Math.random(), 0.55); }
      P.sx += (P.x - P.sx) * Math.min(1, dt * 10);
      P.sy += (P.y - P.sy) * Math.min(1, dt * 10);
      for (var k = waves.length - 1; k >= 0; k--) {
        waves[k].r += 240 * dt;
        if (waves[k].r > waves[k].max) waves.splice(k, 1);
      }
      var R = W < 640 ? 110 : 150;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.ph += n.w * dt;
        var dx = n.x0 - P.sx, dy = n.y0 - P.sy, d = Math.hypot(dx, dy) || 1;
        var target = P.on ? Math.max(0, 1 - d / R) : 0;
        n.m += (target - n.m) * Math.min(1, dt * 5);
        var collapse = n.th0 < Math.PI / 2 ? 0.12 : Math.PI - 0.12;
        var goal = n.th0 + (collapse - n.th0) * Math.min(1, n.m * 1.6);
        n.th += (goal - n.th) * Math.min(1, dt * 4);
        var push = n.m * n.m * 16;
        n.x = n.x0 + dx / d * push; n.y = n.y0 + dy / d * push;
        for (var q = 0; q < waves.length; q++) {
          var w = waves[q], off = Math.abs(Math.hypot(n.x0 - w.x, n.y0 - w.y) - w.r);
          if (off < 28) { var kk = (1 - off / 28) * w.a; n.flash = Math.max(n.flash, kk); n.ph += kk * dt * 9; }
        }
        n.flash *= Math.pow(0.12, dt);
      }
      for (i = 0; i < cells.length; i++) {
        var cl = cells[i], want = P.on ? Math.max(0, 1 - Math.hypot(cl.x - P.sx, cl.y - P.sy) / R) : 0;
        for (q = 0; q < waves.length; q++) {
          var off2 = Math.abs(Math.hypot(cl.x - waves[q].x, cl.y - waves[q].y) - waves[q].r);
          if (off2 < 30) want = Math.max(want, (1 - off2 / 30) * waves[q].a);
        }
        cl.lit += (want - cl.lit) * Math.min(1, dt * (want > cl.lit ? 8 : 1.5));
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      var i, n, l;
      // links: plain couplings and entangled (wavy, gold) pairs
      for (i = 0; i < links.length; i++) {
        l = links[i];
        var glow = Math.max(l.a.flash, l.b.flash, l.a.m, l.b.m);
        if (l.ent) {
          var ax = l.a.x, ay = l.a.y, bx = l.b.x, by = l.b.y, len = Math.hypot(bx - ax, by - ay) || 1;
          var nx = -(by - ay) / len, ny = (bx - ax) / len, amp = 2.6 + glow * 3;
          ctx.beginPath();
          for (var s = 0; s <= 16; s++) {
            var t = s / 16, env = Math.sin(t * Math.PI), o = Math.sin(t * TAU * 1.5 - clock * 3 + l.ph) * amp * env;
            var px = ax + (bx - ax) * t + nx * o, py = ay + (by - ay) * t + ny * o;
            s ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
          }
          ctx.strokeStyle = 'rgba(' + GOLD + ',' + (0.22 + glow * 0.5) + ')';
          ctx.lineWidth = 1 + glow;
          ctx.stroke();
        } else {
          ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y); ctx.lineTo(l.b.x, l.b.y);
          ctx.strokeStyle = 'rgba(' + VIOLET + ',' + (0.13 + glow * 0.35) + ')';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      // waves
      for (i = 0; i < waves.length; i++) {
        var w = waves[i], fade = w.a * (1 - w.r / w.max);
        ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, TAU);
        ctx.strokeStyle = 'rgba(' + GOLD + ',' + (0.35 * fade) + ')'; ctx.lineWidth = 1.5; ctx.stroke();
        if (w.r > 14) { ctx.beginPath(); ctx.arc(w.x, w.y, w.r - 14, 0, TAU); ctx.strokeStyle = 'rgba(' + VIOLET + ',' + (0.18 * fade) + ')'; ctx.lineWidth = 1; ctx.stroke(); }
      }
      // state symbols inside a few hexagons
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '500 13px "Cambria Math", "STIX Two Math", "Times New Roman", serif';
      for (i = 0; i < cells.length; i++) {
        var cl = cells[i];
        ctx.fillStyle = 'rgba(' + PALE + ',' + (0.16 + cl.lit * 0.6) + ')';
        ctx.fillText(cl.sym, cl.x, cl.y);
      }
      // qubits: centre, projected Bloch vector, and a sphere outline when measured
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        var c = Math.cos(n.th), sn = Math.sin(n.th), col = mix(c);
        var L = 8 + n.m * 6, lit = Math.min(1, n.flash + n.m);
        var tx = n.x + L * sn * Math.cos(n.ph), ty = n.y - L * (c * 0.9) + L * sn * Math.sin(n.ph) * 0.3;
        if (n.m > 0.08) {
          ctx.beginPath(); ctx.arc(n.x, n.y, L, 0, TAU);
          ctx.strokeStyle = 'rgba(' + PALE + ',' + (n.m * 0.4) + ')'; ctx.lineWidth = 1; ctx.stroke();
          ctx.beginPath(); ctx.ellipse(n.x, n.y, L, L * 0.32, 0, 0, TAU);
          ctx.strokeStyle = 'rgba(' + PALE + ',' + (n.m * 0.22) + ')'; ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(tx, ty);
        ctx.strokeStyle = 'rgba(' + col + ',' + (0.5 + lit * 0.5) + ')'; ctx.lineWidth = 1.2 + lit * 0.8; ctx.stroke();
        ctx.beginPath(); ctx.arc(tx, ty, 1.5 + lit * 1.6, 0, TAU);
        ctx.fillStyle = 'rgba(' + col + ',' + (0.7 + lit * 0.3) + ')'; ctx.fill();
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, TAU);
        ctx.fillStyle = 'rgba(' + PALE + ',' + (0.5 + lit * 0.5) + ')'; ctx.fill();
        if (n.m > 0.45) {
          ctx.font = '600 11px "Cambria Math", "STIX Two Math", "Times New Roman", serif';
          ctx.fillStyle = 'rgba(' + (n.th0 < Math.PI / 2 ? GOLD : VIOLET) + ',' + Math.min(1, (n.m - 0.45) * 2.2) + ')';
          ctx.fillText(n.th0 < Math.PI / 2 ? '|0⟩' : '|1⟩', n.x + 13, n.y - 11);
        }
        if (lit > 0.25) {
          var g = ctx.createRadialGradient(tx, ty, 0, tx, ty, 14);
          g.addColorStop(0, 'rgba(' + col + ',' + (0.35 * lit) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tx, ty, 14, 0, TAU); ctx.fill();
        }
      }
      // the measurement probe
      if (P.on) {
        var R = W < 640 ? 110 : 150;
        var g2 = ctx.createRadialGradient(P.sx, P.sy, 0, P.sx, P.sy, R);
        g2.addColorStop(0, 'rgba(' + GOLD + ',.16)'); g2.addColorStop(1, 'rgba(' + GOLD + ',0)');
        ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(P.sx, P.sy, R, 0, TAU); ctx.fill();
        ctx.save(); ctx.translate(P.sx, P.sy); ctx.rotate(clock * 0.8);
        ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU);
        ctx.strokeStyle = 'rgba(' + GOLD + ',.65)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
        ctx.beginPath(); ctx.arc(P.sx, P.sy, 2.6, 0, TAU); ctx.fillStyle = 'rgba(' + GOLD + ',.95)'; ctx.fill();
      }
    }

    function loop(now) {
      if (!running) return;
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      step(dt); draw();
      requestAnimationFrame(loop);
    }
    function start() { if (running || reduce || !inView || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
    function stop() { running = false; }

    function local(e) { var r = host.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    host.addEventListener('pointermove', function (e) {
      var p = local(e); P.x = p.x; P.y = p.y;
      if (!P.on) { P.sx = p.x; P.sy = p.y; }
      P.on = true;
      if (hint) hint.classList.add('gone');
      if (photo && e.pointerType === 'mouse') {
        var r = photo.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var rx = Math.max(-1, Math.min(1, (e.clientY - cy) / 400)), ry = Math.max(-1, Math.min(1, (e.clientX - cx) / 400));
        photo.style.transform = 'perspective(900px) rotateX(' + (-rx * 7) + 'deg) rotateY(' + (ry * 7) + 'deg)';
      }
    });
    host.addEventListener('pointerleave', function () { P.on = false; if (photo) photo.style.transform = ''; });
    host.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a,button')) return;
      var p = local(e); wave(p.x, p.y, 1);
      if (e.pointerType !== 'mouse') { P.x = P.sx = p.x; P.y = P.sy = p.y; P.on = true; setTimeout(function () { P.on = false; }, 900); }
      if (reduce) { step(0.016); draw(); }
    });

    build(); step(0.016); draw();
    var rt;
    if ('ResizeObserver' in window) new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(function () { build(); step(0.016); draw(); }, 120); }).observe(host);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; inView ? start() : stop(); }).observe(host);
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    start();
  }

  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-qfield]'), Field); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
