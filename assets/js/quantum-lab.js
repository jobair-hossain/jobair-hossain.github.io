/* Quantum lifecycle on the Research page banner: a small, physically honest demonstration.
 *
 * Six stations in the order a quantum machine-learning circuit runs. All numbers shown are simulated live:
 *   1 Qubit         qubits are reset to |0>; the classical input is loaded into the circuit as a phase phi.
 *   2 Superposition a qubit on the Bloch sphere; H|0> = |+>, then precession.
 *                   P(0) = cos^2(theta/2) is shown live. Clicking applies H again (H.H = I).
 *   3 Entanglement  CNOT makes (|00> + e^(i phi)|11>)/sqrt2. Each qubit on its own is maximally
 *                   mixed, so it is drawn as a blur with no arrow. The arrow back to station 2 marks
 *                   the repeated layers of a real circuit (this demonstration runs one layer).
 *   4 Interference  CNOT then H recombines the two branches: P(0) = cos^2(phi/2).
 *   5 Measurement   Born rule: each run ("shot") gives one random bit. One pulse = 20 shots.
 *   6 Inference     classical post-processing: n0/N estimates P(0) and the majority is the predicted
 *                   label. It stays "?" while |n0/N - 1/2| is below 1/sqrt(N), about 95% confidence.
 * Qubits travel the fibre as wave packets; after measurement only classical bits (0 and 1) travel. Pauses off-screen; one still frame for
 * visitors who prefer reduced motion.
 */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;
  var GOLD = '240,201,107', VIO = '196,170,255', PALE = '255,246,226';

  var INFO = [
    { title: 'Qubit', eq: '|ψ⟩ = α|0⟩ + β|1⟩',
      text: 'The basic unit of quantum information: a blend of |0⟩ and |1⟩ with |α|² + |β|² = 1. Photons, ions, and superconducting circuits can all be qubits. Every run starts here: the qubits are reset to |0⟩, and the classical input is loaded into the circuit as a phase φ.',
      act: 'Click to send a qubit.' },
    { title: 'Superposition', eq: 'H|0⟩ = (|0⟩ + |1⟩)/√2',
      text: 'A Hadamard gate turns |0⟩ into an equal superposition of |0⟩ and |1⟩. Until it is measured, each outcome has probability ½, while the phase keeps precessing.',
      act: 'Click to apply H (applying it twice returns |0⟩).' },
    { title: 'Entanglement', eq: '|ψ⟩ = (|00⟩ + eⁱᵠ|11⟩)/√2',
      text: 'A CNOT gate links two qubits into a Bell state. Neither qubit has a state of its own, shown here as a blur, yet their results are perfectly correlated. Real quantum circuits repeat superposition and entanglement in many layers.',
      act: 'Click to send a new pair.' },
    { title: 'Interference', eq: 'P(0) = cos²(φ/2)',
      text: 'The circuit brings the two branches, |00⟩ and |11⟩, back together. Depending on the phase φ, their amplitudes add for one answer and cancel for the other. Quantum algorithms are designed so that the right answers add up.',
      act: 'Click to load a new input (a new φ).' },
    { title: 'Measurement', eq: 'P(x) = |⟨x|ψ⟩|²',
      text: 'Measurement collapses the quantum state to ordinary bits, 0 or 1, with probabilities given by the Born rule. One run gives one random result, so the circuit is repeated; each pulse here stands for 20 runs (“shots”).',
      act: 'Click to run 20 more shots.' },
    { title: 'Inference', eq: 'p₀ ≈ n₀/N,  ŷ = argmax(n₀, n₁)',
      text: 'A classical computer turns the counts into an answer. The share of 0s estimates P(0), and the more frequent result becomes the predicted label ŷ. More shots make the answer more certain; “?” means it is still too close to call.',
      act: 'Watch the prediction settle as shots add up.' }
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
    var SHOTS = 20, INPUTS = [0.8, 2.3, 1.15, 2.7, 0.5, 1.95];   // phases of the example inputs
    var hover = -1;
    var st = {
      src: 0,
      q: { th: 0, thT: 0, ph: 0 },
      ent: { s: 'idle', glow: 0 },
      int: { phi: INPUTS[0], glow: 0 },
      meas: { flash: 0, out: null, bits: '' },
      inf: { run: 0, n0: 0, n1: 0, flash: 0 }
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
        var tw = Math.min(520, W - 16);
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
      if (free >= 560) {
        mode = 'row';
        scale = Math.max(0.75, Math.min(1, free / 760));
        var gap = free / 5.6, cy = H * 0.5, amp = Math.min(30, H * 0.11);
        for (i = 0; i < 6; i++) S.push({ x: x0 + gap * (0.3 + i), y: cy + (i % 2 ? amp : -amp), up: !(i % 2) });
      } else {
        mode = 'band';                                  // narrow screens: a compact row along the bottom
        scale = Math.max(0.6, Math.min(0.8, W / 900));
        var m = 34, g = (W - 2 * m) / 5;
        // in the lower part of the space between the banner text and the bottom edge, never lower than before
        var by = Math.min(H - 52 * scale - 8, tb + (H - tb) * 0.66 + 4);
        for (i = 0; i < 6; i++) S.push({ x: m + g * i, y: by + (i % 2 ? 8 : -8) * scale, up: false });
      }
      for (i = 0; i < 5; i++) segs.push(measure(bezier(S[i], S[i + 1])));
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
      var run = st.inf.run;
      st.src = 1;
      send(0, 'single', function () {
        st.q.thT = Math.PI / 2; st.q.ph = 0;                 // H|0> = |+>
        later(0.35, function () {
          send(1, 'single', function () {
            st.ent.s = 'entangled'; st.ent.glow = 1;         // CNOT; phi is the input
            later(0.6, function () { st.q.thT = 0; });       // the qubits have moved on; the next run starts in |0>
            later(0.8, function () {
              send(2, 'pair', function () {
                st.ent.s = 'idle'; st.int.glow = 1;           // CNOT, then H: the branches interfere
                later(0.5, function () {
                  send(3, 'single', function () { shoot(run); });
                });
              });
            });
          });
        });
      });
    }
    function shoot(run) { // SHOTS runs of the circuit, each an independent Born-rule outcome
      if (run !== st.inf.run) return;                         // these qubits carried an earlier input
      var p0 = Math.pow(Math.cos(phase() / 2), 2), n = [0, 0], k, b;
      for (k = 0; k < SHOTS; k++) { b = Math.random() < p0 ? 0 : 1; n[b]++; st.meas.bits = (st.meas.bits + b).slice(-8); }
      st.meas.out = b; st.meas.flash = 1;
      later(0.35, function () {
        send(4, 'bits', function () {
          if (run !== st.inf.run) return;
          st.inf.n0 += n[0]; st.inf.n1 += n[1]; st.inf.flash = 1;
        });
      });
    }
    function phase() { return INPUTS[st.inf.run % INPUTS.length]; }
    function newInput() { st.inf.run++; st.inf.n0 = st.inf.n1 = 0; st.meas.out = null; st.meas.bits = ''; }
    function predicted() { // '0', '1', or '?' while the counts cannot separate them (about 95% confidence)
      var N = st.inf.n0 + st.inf.n1, d = N ? st.inf.n0 / N - 0.5 : 0;
      return N && Math.abs(d) > 1 / Math.sqrt(N) ? (d > 0 ? '0' : '1') : '?';
    }
    function act(i) {
      if (reduce) { // no motion: show the result at once
        if (i === 3) { newInput(); st.int.phi = phase(); }
        if (i === 1) { hadamard(); st.q.th = st.q.thT; }
        else if (i < 5) {
          var c = Math.pow(Math.cos(phase() / 2), 2);
          for (var k = 0; k < SHOTS; k++) { st.meas.out = Math.random() < c ? 0 : 1; st.meas.bits = (st.meas.bits + st.meas.out).slice(-8); st.meas.out ? st.inf.n1++ : st.inf.n0++; }
        }
        draw(); return;
      }
      if (i === 3) newInput();
      if (i === 0 || i >= 2 && i <= 4) fire();
      if (i === 1) hadamard();
    }

    function step(dt) {
      clock += dt;
      nextAuto -= dt;
      if (nextAuto <= 0) { nextAuto = 4.4; if (st.inf.n0 + st.inf.n1 >= 10 * SHOTS) newInput(); fire(); }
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
      st.int.glow *= Math.pow(0.25, dt);
      st.inf.flash *= Math.pow(0.15, dt);
      st.int.phi += (phase() - st.int.phi) * Math.min(1, dt * 3);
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

    function bits(seg, f) { // classical bits: digits, no wave
      ctx.font = '600 11px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = rgba(PALE, 0.9);
      for (var k = 0; k < 3; k++) { var c = at(seg, f - k * 11 / segs[seg].len); ctx.fillText(st.meas.bits.charAt(7 - k) || '', c.x, c.y + 4); }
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
      // back from entanglement to superposition: the repeated layers of a real circuit
      if (mode === 'row') {
        var a = S[2], b2 = S[1], ax = a.x + r * 0.35, ay = a.y + r + 5, bx = b2.x + r + 7, by = b2.y + r * 0.45, cxx = a.x + r * 0.2, cyy = by + 6;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(cxx, cyy, bx, by);
        ctx.strokeStyle = rgba(VIO, 0.75); ctx.lineWidth = 1.3; ctx.stroke();
        var an = Math.atan2(by - cyy, bx - cxx);
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 7 * Math.cos(an - 0.45), by - 7 * Math.sin(an - 0.45));
        ctx.moveTo(bx, by); ctx.lineTo(bx - 7 * Math.cos(an + 0.45), by - 7 * Math.sin(an + 0.45)); ctx.stroke();
        ctx.font = 'italic 600 13px "Times New Roman", serif'; ctx.textAlign = 'left'; ctx.fillStyle = rgba(VIO, 0.95);
        ctx.fillText('× L', ax + 1, by + 4);
      }
      // photons in flight
      for (i = 0; i < photons.length; i++) {
        var p = photons[i];
        if (p.kind === 'pair') { packet(p.seg, p.f, -4, 0.95); packet(p.seg, p.f, 4, 0.7); }
        else if (p.kind === 'bits') bits(p.seg, p.f);
        else packet(p.seg, p.f, 0, 0.95);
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
        bloch(s.x - dx, s.y, br, 0, 0, 0.9); bloch(s.x + dx, s.y, br, 0, 0, 0.9);
      }
      label(2, st.ent.s === 'entangled' ? '(|00⟩ + eⁱᵠ|11⟩)/√2' : '|+⟩|0⟩  →  CNOT');

      // 4 interference: fringe P(0) = cos^2(phi/2), with the current input's phase marked
      s = S[3];
      station(3, st.int.glow);
      var w = r * 1.3, hgt = r * 0.8, x0 = s.x - w / 2, y0 = s.y + hgt / 2;
      ctx.beginPath();
      for (i = 0; i <= 40; i++) {
        var ph = TAU * i / 40, yy = y0 - hgt * Math.pow(Math.cos(ph / 2), 2);
        i ? ctx.lineTo(x0 + w * i / 40, yy) : ctx.moveTo(x0, yy);
      }
      ctx.strokeStyle = rgba(PALE, 0.6); ctx.lineWidth = 1.2; ctx.stroke();
      var phi = st.int.phi, c0 = Math.pow(Math.cos(phi / 2), 2), mx = x0 + w * phi / TAU, my = y0 - hgt * c0;
      ctx.beginPath(); ctx.moveTo(mx, y0); ctx.lineTo(mx, my); ctx.strokeStyle = rgba(GOLD, 0.5); ctx.stroke();
      circle(mx, my, 3 * scale + 0.8 + 2 * st.int.glow); ctx.fillStyle = rgba(GOLD, 0.95); ctx.fill();
      label(3, 'φ = ' + phi.toFixed(2) + '   P(0) = ' + c0.toFixed(2));

      // 5 measurement: a meter whose needle falls to 0 or 1
      s = S[4];
      station(4, st.meas.flash);
      var mr = r * 0.62, my0 = s.y + r * 0.12, na = st.meas.out === null ? 0 : (st.meas.out ? 0.75 : -0.75);
      ctx.beginPath(); ctx.arc(s.x, my0, mr, Math.PI * 1.08, Math.PI * 1.92); ctx.strokeStyle = rgba(PALE, 0.7); ctx.lineWidth = 1.4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.x, my0); ctx.lineTo(s.x + mr * 0.9 * Math.sin(na), my0 - mr * 0.9 * Math.cos(na));
      ctx.strokeStyle = rgba(GOLD, 0.75 + 0.25 * st.meas.flash); ctx.lineWidth = 1.8; ctx.stroke();
      ctx.textAlign = 'center'; ctx.font = '600 ' + Math.round(11 * scale + 2) + 'px "Exo 2", system-ui, sans-serif';
      ctx.fillStyle = rgba(PALE, 0.6 + 0.4 * st.meas.flash);
      ctx.fillText(st.meas.out === null ? '?' : String(st.meas.out), s.x, s.y + r * 0.68);
      label(4, st.meas.bits ? '…' + st.meas.bits : '0 / 1');

      // 6 inference: share of 0s and 1s so far; the dashed line is one half
      s = S[5];
      station(5, st.inf.flash);
      var N = st.inf.n0 + st.inf.n1, y = predicted(), bh = r * 0.95, bw = r * 0.34, b0 = s.y + r * 0.42;
      [st.inf.n0, st.inf.n1].forEach(function (n, k) {
        var h = N ? bh * n / N : 1, cx = s.x + (k ? 1 : -1) * r * 0.32;
        ctx.fillStyle = y === String(k) ? rgba(GOLD, 0.95) : rgba(PALE, 0.4); ctx.fillRect(cx - bw / 2, b0 - h, bw, h);
        ctx.font = '500 ' + Math.round(6 * scale + 3) + 'px "Exo 2", system-ui, sans-serif'; ctx.fillStyle = rgba(PALE, 0.8); ctx.fillText(k, cx, b0 + r * 0.32);
      });
      ctx.beginPath(); ctx.moveTo(s.x - r * 0.62, b0 - bh / 2); ctx.lineTo(s.x + r * 0.62, b0 - bh / 2);
      ctx.setLineDash([2, 3]); ctx.strokeStyle = rgba(PALE, 0.6); ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
      label(5, (N ? 'n₀/N = ' + st.inf.n0 + '/' + N + '   ' : '') + 'ŷ = ' + y);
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
      st.meas.out = 0; st.meas.bits = '00100000'; st.inf.n0 = 85; st.inf.n1 = 15; draw();
    }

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
