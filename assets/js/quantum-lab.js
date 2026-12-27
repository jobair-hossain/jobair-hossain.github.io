/* Quantum lifecycle on the Research page banner: a small, physically honest demonstration.
 *
 * Five stations joined by an optical fibre, in the order a real experiment runs:
 *   1 Qubit         qubit source: each qubit is prepared in |0> and sent as a photon ("flying qubit").
 *   2 Superposition a qubit on the Bloch sphere; H|0> = |+>, then Larmor precession.
 *                   P(0) = cos^2(theta/2) is shown live. Clicking applies H again (H.H = I).
 *   3 Entanglement  CNOT makes the Bell state |Phi+> = (|00> + |11>)/sqrt2. Each qubit on
 *                   its own is maximally mixed, so it is drawn as a blur with no arrow.
 *   4 Measurement   Born rule: a random bit, identical on both sides of the pair, so the two
 *                   ends build the same random key (entanglement-based QKD, E91).
 *   5 Sensing       Ramsey / Mach-Zehnder interferometer: a field B gives phase phi and the
 *                   detector fires with P0 = cos^2(phi/2). The visitor's pointer is the field.
 * Photons travel the fibre as wave packets. Pauses off-screen; one still frame for
 * visitors who prefer reduced motion.
 */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;
  var GOLD = '240,201,107', VIO = '196,170,255', PALE = '255,246,226';

  var INFO = [
    { title: 'Qubit', eq: '|ψ⟩ = α|0⟩ + β|1⟩',
      text: 'The basic unit of quantum information: a blend of |0⟩ and |1⟩ with |α|² + |β|² = 1. Photons, ions, and superconducting circuits can all be qubits; here each starts in |0⟩ and travels as a photon (a “flying qubit”).',
      act: 'Click to send a qubit.' },
    { title: 'Superposition', eq: 'H|0⟩ = (|0⟩ + |1⟩)/√2',
      text: 'A Hadamard gate turns |0⟩ into an equal superposition of |0⟩ and |1⟩. Until it is measured, each outcome has probability ½, while the phase keeps precessing.',
      act: 'Click to apply H (applying it twice returns |0⟩).' },
    { title: 'Entanglement', eq: '|Φ⁺⟩ = (|00⟩ + |11⟩)/√2',
      text: 'A CNOT gate links two qubits into a Bell state. Neither qubit has a state of its own, shown here as a blur, yet their results are perfectly correlated.',
      act: 'Click to send a new pair.' },
    { title: 'Measurement', eq: 'P(x) = |⟨x|ψ⟩|²',
      text: 'Measurement collapses the pair to a random bit (the Born rule), and both sides always agree. That shared randomness is a secret key, the idea behind entanglement-based QKD.',
      act: 'Watch the two keys grow identically.' },
    { title: 'Sensing', eq: 'P₀ = cos²(φ/2),  φ = γBt',
      text: 'A quantum sensor turns a tiny field into a phase shift φ, which changes the interference signal. Measuring many photons estimates the field.',
      act: 'Move your pointer near it: your pointer is the magnetic field.' }
  ];

  // Translated pages supply their own wording (src/i18n); the equations stay the same.
  if (window.SITE_I18N && SITE_I18N.lab) INFO.forEach(function (inf, i) {
    var t = SITE_I18N.lab[i]; inf.title = t[0]; inf.text = t[1]; inf.act = t[2];
  });
  var PLAIN = /^(bn|hi|ar|zh)/.test(document.documentElement.lang);

  function Lab(host) {
    var cv = host.querySelector('canvas.qlab');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var hint = null;
    var W = 0, H = 0, mode = 'row', S = [], segs = [], scale = 1, R0 = 28;
    var photons = [], events = [], clock = 0, nextAuto = 0.6, running = false, inView = true, last = 0;
    var P = { x: 0, y: 0, on: false };
    var hover = -1;
    var st = {
      src: 0,
      q: { th: 0, thT: 0, ph: 0 },
      ent: { s: 'idle', glow: 0, out: 0 },
      meas: { flash: 0, out: null, key: '', n: 0 },
      sen: { phi: 0.5, flash: 0, out: null, n0: 0, n1: 0 }
    };

    // ------------------------------------------------------------ DOM: buttons + tooltip
    var tip = document.createElement('div');
    tip.className = 'qtip'; tip.setAttribute('role', 'tooltip'); tip.id = 'qtip-' + Math.random().toString(36).slice(2, 7);
    host.appendChild(tip);
    var btns = INFO.map(function (inf, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'qs';
      b.setAttribute('aria-label', inf.title + ': ' + inf.text + ' ' + inf.act);
      b.setAttribute('aria-describedby', tip.id);
      b.addEventListener('mouseenter', function () { show(i); });
      b.addEventListener('mouseleave', function () { show(-1); });
      b.addEventListener('focus', function () { show(i); });
      b.addEventListener('blur', function () { show(-1); });
      b.addEventListener('click', function (e) { e.stopPropagation(); act(i); show(i); });
      host.appendChild(b);
      return b;
    });
    function show(i) {
      hover = i;
      if (i < 0) { tip.classList.remove('show'); return; }
      var inf = INFO[i], s = S[i];
      tip.innerHTML = '<b>' + inf.title + '</b><code>' + inf.eq + '</code><span>' + inf.text + '</span><em>' + inf.act + '</em>';
      var r = R0 * scale, x, y, th;
      if (mode === 'band') {
        // phones and tablets: a wide card above the row of stations, centred on screen
        var tw = Math.min(380, W - 24);
        tip.style.width = tw + 'px'; th = tip.offsetHeight || 150;
        x = (W - tw) / 2;
        y = Math.min(...S.map(function (p) { return p.y; })) - r - 10 - th;
      } else {
        var tw = Math.min(270, W - 24);
        tip.style.width = tw + 'px'; th = tip.offsetHeight || 150;
        x = Math.max(12, Math.min(W - tw - 12, s.x - tw / 2));
        y = s.y + r + 14;
        if (y + th > H - 8) y = s.y - r - 14 - th;
        if (y < 8) { y = Math.max(8, s.y - th / 2); x = s.x - r - 14 - tw; if (x < 12) x = s.x + r + 14; }
      }
      x = Math.max(8, Math.min(W - tw - 8, x));             // always on screen
      y = Math.max(8, Math.min(H - th - 8, y));             // always inside the banner
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
      tip.classList.add('show');
      if (hint) hint.classList.add('gone');
    }

    // ------------------------------------------------------------ layout
    function bezier(a, b) {
      var pts = [], dx = (b.x - a.x) * 0.5;
      for (var k = 0; k <= 40; k++) {
        var t = k / 40, u = 1 - t;
        pts.push({
          x: u * u * u * a.x + 3 * u * u * t * (a.x + dx) + 3 * u * t * t * (b.x - dx) + t * t * t * b.x,
          y: u * u * u * a.y + 3 * u * u * t * a.y + 3 * u * t * t * b.y + t * t * t * b.y
        });
      }
      return pts;
    }
    function measure(pts) {
      var L = [0];
      for (var k = 1; k < pts.length; k++) L.push(L[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
      return { pts: pts, L: L, len: L[L.length - 1] };
    }
    function layout() {
      var r = host.getBoundingClientRect();
      W = r.width; H = r.height;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      S = []; segs = [];
      var i;
      // the banner text ends here; the stations use the space to its right
      var wrap = host.querySelector('.wrap'), tr = 0, tb = 0;
      if (wrap) Array.prototype.forEach.call(wrap.children, function (el) {
        var rg = document.createRange(); rg.selectNodeContents(el);
        var box = rg.getBoundingClientRect();
        tr = Math.max(tr, box.right - r.left);
        tb = Math.max(tb, box.bottom - r.top);
      });
      var x0 = Math.max(tr + 80, W * 0.3), x1 = W - 40, free = x1 - x0;
      if (free >= 460) {
        mode = 'row';
        scale = Math.max(0.75, Math.min(1, free / 640));
        var gap = free / 4.6, cy = H * 0.5, amp = Math.min(30, H * 0.11);
        for (i = 0; i < 5; i++) S.push({ x: x0 + gap * (0.3 + i), y: cy + (i % 2 ? amp : -amp), up: !(i % 2) });
      } else {
        mode = 'band';                                  // narrow screens: a compact row along the bottom
        scale = Math.max(0.6, Math.min(0.8, W / 900));
        var m = 34, g = (W - 2 * m) / 4;
        // centred in the space between the banner text and the bottom edge, never lower than before
        var by = Math.min(H - 52 * scale - 8, tb + (H - tb) * 0.5 + 4);
        for (i = 0; i < 5; i++) S.push({ x: m + g * i, y: by + (i % 2 ? 8 : -8) * scale, up: false });
      }
      for (i = 0; i < 4; i++) segs.push(measure(bezier(S[i], S[i + 1])));
      host.dataset.qmode = mode;
      var d = R0 * scale * 2 + 10;
      btns.forEach(function (b, k) { b.style.left = S[k].x + 'px'; b.style.top = S[k].y + 'px'; b.style.width = b.style.height = d + 'px'; });
    }
    function at(seg, f) { // point and tangent at fraction f of segment
      var g = segs[seg], target = Math.max(0, Math.min(1, f)) * g.len, k = 1;
      while (k < g.L.length - 1 && g.L[k] < target) k++;
      var a = g.pts[k - 1], b = g.pts[k], t = (target - g.L[k - 1]) / ((g.L[k] - g.L[k - 1]) || 1);
      var tx = b.x - a.x, ty = b.y - a.y, tl = Math.hypot(tx, ty) || 1;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, tx: tx / tl, ty: ty / tl };
    }

    // ------------------------------------------------------------ physics and the pipeline
    function later(delay, fn) { events.push({ t: clock + delay, fn: fn }); }
    function send(seg, kind, done) { photons.push({ seg: seg, f: 0, dur: Math.max(0.7, segs[seg].len / 150), kind: kind, done: done }); }
    function hadamard() { // H on the Bloch sphere: |0> -> |+>, |+> -> |0> (ignoring the precessing phase)
      st.q.thT = st.q.thT < 0.1 ? Math.PI / 2 : 0;
      if (st.q.thT > 0) st.q.ph = 0;
    }
    function fire() {
      st.src = 1;
      send(0, 'single', function () {
        st.q.thT = Math.PI / 2; st.q.ph = 0;                 // H|0> = |+>
        later(0.35, function () {
          send(1, 'single', function () {
            st.ent.s = 'entangled'; st.ent.glow = 1;         // CNOT -> |Phi+>
            later(0.6, function () { st.q.thT = 0; });       // the qubit has moved on; next photon starts in |0>
            later(0.4, function () {
              send(2, 'pair', function () {
                var b = Math.random() < 0.5 ? 0 : 1;          // Born rule, p = 1/2 each
                st.ent.s = 'measured'; st.ent.out = b;
                st.meas.out = b; st.meas.flash = 1; st.meas.n++;
                st.meas.key = (st.meas.key + b).slice(-8);
                later(0.35, function () {
                  send(3, 'single', function () {
                    var p0 = Math.pow(Math.cos(st.sen.phi / 2), 2);
                    var o = Math.random() < p0 ? 0 : 1;
                    st.sen.out = o; st.sen.flash = 1; o ? st.sen.n1++ : st.sen.n0++;
                    later(0.8, function () { if (st.ent.s === 'measured') st.ent.s = 'idle'; });
                  });
                });
              });
            });
          });
        });
      });
    }
    function act(i) {
      if (i === 0 || i === 2) fire();
      if (i === 1) hadamard();
      if (reduce) { step(0.016); draw(); }
    }

    function step(dt) {
      clock += dt;
      nextAuto -= dt;
      if (nextAuto <= 0) { nextAuto = 4.4; fire(); }
      for (var k = events.length - 1; k >= 0; k--) if (events[k].t <= clock) { var e = events.splice(k, 1)[0]; e.fn(); }
      for (k = photons.length - 1; k >= 0; k--) {
        var p = photons[k]; p.f += dt / p.dur;
        if (p.f >= 1) { photons.splice(k, 1); p.done && p.done(); }
      }
      var q = st.q;
      q.th += (q.thT - q.th) * Math.min(1, dt * 5);
      q.ph += dt * 2.2 * Math.sin(q.th);                    // precession about z
      st.src *= Math.pow(0.05, dt);
      st.ent.glow *= Math.pow(0.4, dt);
      st.meas.flash *= Math.pow(0.15, dt);
      st.sen.flash *= Math.pow(0.15, dt);
      // the field: ambient drift, plus the visitor's pointer near the sensor
      var s5 = S[4], field = 0;
      if (P.on && s5) field = Math.exp(-Math.hypot(P.x - s5.x, P.y - s5.y) / 230);
      var target = 0.45 + 0.2 * Math.sin(clock * 0.35) + field * 2.4;
      st.sen.phi += (target - st.sen.phi) * Math.min(1, dt * 3);
    }
    // ------------------------------------------------------------ drawing
    function rgba(c, a) { return 'rgba(' + c + ',' + a.toFixed(3) + ')'; }
    function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
    function station(i, glow) {
      var s = S[i], r = R0 * scale, hot = hover === i ? 1 : 0;
      var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 2.2);
      g.addColorStop(0, rgba(GOLD, 0.10 + 0.25 * Math.max(glow, hot))); g.addColorStop(1, rgba(GOLD, 0));
      ctx.fillStyle = g; circle(s.x, s.y, r * 2.2); ctx.fill();
      circle(s.x, s.y, r); ctx.fillStyle = 'rgba(24,12,44,.72)'; ctx.fill();
      ctx.lineWidth = 1.4; ctx.strokeStyle = rgba(GOLD, 0.55 + 0.45 * Math.max(glow, hot)); ctx.stroke();
    }
    function bloch(x, y, R, th, ph, alpha) {
      ctx.lineWidth = 1;
      circle(x, y, R); ctx.strokeStyle = rgba(PALE, 0.35 * alpha); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.3, 0, 0, TAU); ctx.strokeStyle = rgba(PALE, 0.22 * alpha); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - R); ctx.lineTo(x, y + R); ctx.stroke();
      if (th === null) return;
      var tx = x + R * Math.sin(th) * Math.cos(ph), ty = y - R * Math.cos(th) + R * 0.3 * Math.sin(th) * Math.sin(ph);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.strokeStyle = rgba(GOLD, alpha); ctx.lineWidth = 1.8; ctx.stroke();
      circle(tx, ty, 2.4 * scale + 0.6); ctx.fillStyle = rgba(GOLD, alpha); ctx.fill();
    }
    function label(i, line2) {
      if (mode === 'band') return;
      var s = S[i], r = R0 * scale, below;
      below = !s.up;
      var y = below ? s.y + r + 16 : s.y - r - 20;
      ctx.textAlign = 'center';
      ctx.font = '600 ' + Math.round(10.5 * Math.max(scale, 0.9)) + 'px "Exo 2", system-ui, sans-serif';
      if ('letterSpacing' in ctx) ctx.letterSpacing = PLAIN ? '0px' : '1.5px';
      ctx.fillStyle = rgba(GOLD, 0.92); ctx.fillText(INFO[i].title.toUpperCase(), s.x, y);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.font = '500 ' + Math.round(11.5 * Math.max(scale, 0.9)) + 'px "Cambria Math", "STIX Two Math", "Times New Roman", serif';
      ctx.fillStyle = rgba(PALE, 0.72); ctx.fillText(line2, s.x, y + 15);
    }
    function packet(seg, f, off, alpha) {
      var c = at(seg, f), nx = -c.ty, ny = c.tx;
      ctx.beginPath();
      for (var k = -16; k <= 16; k++) {
        var cc = at(seg, f + k / segs[seg].len), env = Math.exp(-(k * k) / 70), o = Math.sin(k * 0.9 - clock * 18) * 5 * env;
        var px = cc.x + nx * (o + off), py = cc.y + ny * (o + off);
        k === -16 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.strokeStyle = rgba(GOLD, alpha); ctx.lineWidth = 1.6; ctx.stroke();
      var gg = ctx.createRadialGradient(c.x + nx * off, c.y + ny * off, 0, c.x + nx * off, c.y + ny * off, 12);
      gg.addColorStop(0, rgba(GOLD, 0.55 * alpha)); gg.addColorStop(1, rgba(GOLD, 0));
      ctx.fillStyle = gg; circle(c.x + nx * off, c.y + ny * off, 12); ctx.fill();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      var i, r = R0 * scale;
      // fibre
      for (i = 0; i < segs.length; i++) {
        var pts = segs[i].pts;
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
        for (var k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.strokeStyle = rgba(PALE, 0.2); ctx.lineWidth = 1.2; ctx.setLineDash([2, 5]); ctx.stroke(); ctx.setLineDash([]);
      }
      // the visitor's field around the pointer (for the sensor)
      if (P.on && S[4] && Math.hypot(P.x - S[4].x, P.y - S[4].y) < 320) {
        for (i = 1; i <= 3; i++) {
          var rr = 18 * i + (clock * 14 % 18);
          circle(P.x, P.y, rr); ctx.strokeStyle = rgba(VIO, 0.22 * (1 - rr / 72)); ctx.lineWidth = 1; ctx.stroke();
        }
        ctx.font = 'italic 600 11px "Times New Roman", serif'; ctx.textAlign = 'center'; ctx.fillStyle = rgba(VIO, 0.75); ctx.fillText('B', P.x + 12, P.y - 10);
      }
      // photons in flight
      for (i = 0; i < photons.length; i++) {
        var p = photons[i];
        if (p.kind === 'pair') { packet(p.seg, p.f, -4, 0.95); packet(p.seg, p.f, 4, 0.7); } else packet(p.seg, p.f, 0, 0.95);
      }

      // 1 qubit source
      var s = S[0];
      station(0, st.src);
      circle(s.x, s.y, 3.5 * scale + 1); ctx.fillStyle = rgba(GOLD, 0.7 + 0.3 * st.src); ctx.fill();
      for (i = 1; i <= 3; i++) {
        var pr = (r * 0.25 * i + (clock * 10) % (r * 0.25));
        circle(s.x, s.y, pr); ctx.strokeStyle = rgba(GOLD, 0.35 * (1 - pr / (r * 0.95))); ctx.lineWidth = 1; ctx.stroke();
      }
      label(0, INFO[0].eq);

      // 2 superposition (Bloch sphere)
      s = S[1];
      station(1, 0);
      bloch(s.x, s.y, r * 0.72, st.q.th, st.q.ph, 1);
      var p0 = Math.round(100 * Math.pow(Math.cos(st.q.th / 2), 2));
      label(1, (st.q.thT > 0 ? '|+⟩  ' : '|0⟩  ') + 'P(0) ' + p0 + '%  P(1) ' + (100 - p0) + '%');

      // 3 entanglement: two qubits; mixed (blurred) while entangled
      s = S[2];
      station(2, st.ent.glow);
      var dx = r * 0.45, br = r * 0.36;
      if (st.ent.s === 'entangled') {
        ctx.beginPath();
        for (i = 0; i <= 20; i++) {
          var t = i / 20, lx = s.x - dx + 2 * dx * t, ly = s.y + Math.sin(t * TAU * 1.5 - clock * 6) * 3 * Math.sin(t * Math.PI);
          i ? ctx.lineTo(lx, ly) : ctx.moveTo(lx, ly);
        }
        ctx.strokeStyle = rgba(GOLD, 0.8); ctx.lineWidth = 1.3; ctx.stroke();
        [-1, 1].forEach(function (sg) {
          var cx = s.x + sg * dx, gr = ctx.createRadialGradient(cx, s.y, 0, cx, s.y, br * 1.2);
          gr.addColorStop(0, rgba(VIO, 0.85)); gr.addColorStop(0.6, rgba(VIO, 0.3)); gr.addColorStop(1, rgba(VIO, 0));
          ctx.fillStyle = gr; circle(cx, s.y, br * 1.2); ctx.fill();
          bloch(cx, s.y, br, null, 0, 0.8);
        });
      } else {
        var th = st.ent.s === 'measured' && st.ent.out ? Math.PI : 0;
        bloch(s.x - dx, s.y, br, th, 0, 0.9); bloch(s.x + dx, s.y, br, th, 0, 0.9);
      }
      label(2, st.ent.s === 'entangled' ? '|Φ⁺⟩ = (|00⟩+|11⟩)/√2' : (st.ent.s === 'measured' ? '|' + st.ent.out + st.ent.out + '⟩' : '|00⟩  →  CNOT'));

      // 4 measurement: detectors A and B always agree
      s = S[3];
      station(3, st.meas.flash);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '600 ' + Math.round(14 * scale + 2) + 'px "Exo 2", system-ui, sans-serif';
      [-1, 1].forEach(function (sg) {
        var cx = s.x + sg * r * 0.42;
        ctx.beginPath(); ctx.arc(cx, s.y, r * 0.3, 0, TAU);
        ctx.fillStyle = rgba(GOLD, 0.12 + 0.5 * st.meas.flash); ctx.fill();
        ctx.fillStyle = rgba(PALE, 0.55 + 0.45 * st.meas.flash);
        ctx.fillText(st.meas.out === null ? '?' : String(st.meas.out), cx, s.y + 1);
      });
      ctx.font = '500 9px "Exo 2", system-ui, sans-serif'; ctx.fillStyle = rgba(GOLD, 0.7);
      ctx.fillText('A', s.x - r * 0.42, s.y - r * 0.55); ctx.fillText('B', s.x + r * 0.42, s.y - r * 0.55);
      ctx.textBaseline = 'alphabetic';
      label(3, st.meas.key ? 'key A = B: ' + st.meas.key : 'P(0) = P(1) = ½');

      // 5 sensing: interference fringe P0 = cos^2(phi/2) with the current phase
      s = S[4];
      station(4, st.sen.flash);
      var w = r * 1.3, hgt = r * 0.8, x0 = s.x - w / 2, y0 = s.y + hgt / 2;
      ctx.beginPath();
      for (i = 0; i <= 40; i++) {
        var ph = TAU * i / 40, yy = y0 - hgt * Math.pow(Math.cos(ph / 2), 2);
        i ? ctx.lineTo(x0 + w * i / 40, yy) : ctx.moveTo(x0, yy);
      }
      ctx.strokeStyle = rgba(PALE, 0.6); ctx.lineWidth = 1.2; ctx.stroke();
      var phi = ((st.sen.phi % TAU) + TAU) % TAU, mx = x0 + w * phi / TAU, my = y0 - hgt * Math.pow(Math.cos(phi / 2), 2);
      ctx.beginPath(); ctx.moveTo(mx, y0); ctx.lineTo(mx, my); ctx.strokeStyle = rgba(GOLD, 0.5); ctx.stroke();
      circle(mx, my, 3 * scale + 0.8 + 2 * st.sen.flash); ctx.fillStyle = rgba(GOLD, 0.85 + 0.15 * st.sen.flash); ctx.fill();
      var n = st.sen.n0 + st.sen.n1;
      label(4, 'φ = ' + phi.toFixed(2) + '   P₀ = ' + Math.pow(Math.cos(phi / 2), 2).toFixed(2) + (n ? '   (' + st.sen.n0 + '/' + n + ')' : ''));
    }

    // ------------------------------------------------------------ loop and input
    function loop(now) {
      if (!running) return;
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      step(dt); draw();
      requestAnimationFrame(loop);
    }
    function start() { if (running || reduce || !inView || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
    function stop() { running = false; }
    function still() { // a representative frame for reduced motion
      st.q.th = st.q.thT = Math.PI / 2; st.q.ph = 0.6; st.ent.s = 'entangled';
      st.meas.out = 1; st.meas.key = '10110'; st.sen.phi = 1.1; draw();
    }

    host.addEventListener('pointermove', function (e) {
      var r = host.getBoundingClientRect(); P.x = e.clientX - r.left; P.y = e.clientY - r.top; P.on = true;
    });
    host.addEventListener('pointerleave', function () { P.on = false; });
    host.addEventListener('click', function (e) {
      if (e.target.closest('a,button,input')) return;
      fire(); if (hint) hint.classList.add('gone');
    });

    function relayout() { layout(); reduce ? still() : draw(); if (hover >= 0) show(hover); }
    relayout();
    var rt;
    if ('ResizeObserver' in window) new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(relayout, 120); }).observe(host);
    window.addEventListener('fontchange', function () { setTimeout(relayout, 300); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; inView ? start() : stop(); }).observe(host);
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    start();
  }

  function init() { Array.prototype.forEach.call(document.querySelectorAll('[data-qlab]'), Lab); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
