// combustion.js
// La combustion (module Les Bases de la Chimie, 4e, Chap. A.4) : couleurs « braise », du jaune pâle (f1) au rouge braise (f4).
//   Scene      : une paillasse où l'on fait brûler un combustible (bougie, bois, papier, charbon, alcool, paille de fer,
//                gaz, casserole d'huile) ; allumette, cloche, dioxygène pur, eau, couverture, retrait du combustible,
//                balance. Le triangle du feu s'allume côté par côté, sous la scène.
//   Combustion.L1 / L3 / L4 / Lab : les écrans des leçons « Le triangle du feu », « Lutter contre le feu »,
//                « La masse et la combustion », et la paillasse « Combustion » du Laboratoire.
//   Combustion.Rx  : le « réacteur » de la leçon « L'équation d'une combustion » : des modèles moléculaires,
//                des coefficients à régler, puis les atomes des réactifs qui se réarrangent en produits.
//   Combustion.Tri : retrouver le combustible, le comburant et la source de chaleur d'une situation.
//   Combustion.Fight : éteindre un feu avec la bonne méthode (entraînement et Challenge).
// Chaque partie : start() remet à zéro, state() donne l'état lu par les consignes des leçons (js/lessons-data.js) ;
// drill() lance un entraînement, ask(h) une question du Challenge (h.onSolved, h.onFail), quit() l'arrête.
window.Combustion = (function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var TAU = Math.PI * 2;

  /* =====================================================================
     Outils communs
     ===================================================================== */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  // Tirages au hasard (Math.random : le Challenge le remplace par un tirage fixé pendant les duels)
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function sub(f) { return window.Molecules ? window.Molecules.formatSubscripts(f) : f; }
  function g1(x) { return (Math.round(x * 10) / 10).toFixed(1).replace('.', ','); }
  function confetti(el) {
    if (!window.Confetti || !$('confetti-canvas')) return;
    try { if (el) { var rc = el.getBoundingClientRect(); window.Confetti.burst($('confetti-canvas'), rc.left + rc.width / 2, rc.top + rc.height / 2); } else window.Confetti.burst($('confetti-canvas')); } catch (x) { /* décoratif */ }
  }
  function shake(el) { if (!el) return; el.classList.remove('mv-shake'); void el.offsetWidth; el.classList.add('mv-shake'); }

  function fit(cv) {
    var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c: c, w: w, h: h };
  }
  // Boucle d'animation : une animation n'avance que si son écran est affiché
  var anims = [], lastT = 0;
  function anim(screenId, fn) { anims.push({ s: screenId, fn: fn }); }
  function tick(now) {
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0;
    lastT = now;
    anims.forEach(function (a) {
      var el = $(a.s);
      if (el && el.classList.contains('active')) { try { a.fn(dt); } catch (e) { if (window.console) console.error(e); } }
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function cssW(c) { return c.canvas.width / Math.min(window.devicePixelRatio || 1, 2); }
  // Texte cerné de blanc
  function label(c, x, y, text, size, col) {
    c.font = '800 ' + size + 'px Nunito, sans-serif';
    var tw = c.measureText(text).width, w = cssW(c);
    x = clamp(x, tw / 2 + 3, w - tw / 2 - 3);
    c.textAlign = 'center'; c.lineJoin = 'round';
    c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.92)'; c.strokeText(text, x, y);
    c.fillStyle = col || '#2E3A46'; c.fillText(text, x, y);
  }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstChild; }

  /* =====================================================================
     Le triangle du feu (dessin SVG) : côtés allumés ou éteints
     ===================================================================== */
  var TRI_COL = { fuel: '#C8661B', oxy: '#2F86D0', heat: '#E0412C' };
  function triSVG(on, big) {
    on = on || { fuel: 1, oxy: 1, heat: 1, fire: 1 };
    function side(k, x1, y1, x2, y2) {
      return '<line class="cb-tri__side' + (on[k] ? ' is-on' : '') + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (on[k] ? TRI_COL[k] : '#C9CED3') + '"' +
        (on[k] ? '' : ' stroke-dasharray="7 7"') + '/>';
    }
    var fire = on.fire ? '<path d="M110 72c14 16 22 28 22 42a22 22 0 0 1-44 0c0-10 6-17 11-22 1 8 4 12 8 13-2-12 0-23 3-33z" fill="#FF9A2E"/>' +
      '<path d="M110 100c7 8 10 14 10 20a10 10 0 0 1-20 0c0-6 4-11 10-20z" fill="#FFE07A"/>' : '';
    return '<svg class="cb-tri__svg' + (big ? ' cb-tri__svg--big' : '') + '" viewBox="0 0 220 196" aria-hidden="true">' +
      '<polygon points="110,22 196,170 24,170" fill="' + (on.fire ? 'rgba(255,190,90,.18)' : 'rgba(0,0,0,.03)') + '"/>' +
      side('fuel', 24, 170, 110, 22) + side('oxy', 110, 22, 196, 170) + side('heat', 196, 170, 24, 170) + fire +
      '<text x="48" y="84" transform="rotate(-60 48 84)" text-anchor="middle" fill="' + (on.fuel ? TRI_COL.fuel : '#9AA3AB') + '">COMBUSTIBLE</text>' +
      '<text x="172" y="84" transform="rotate(60 172 84)" text-anchor="middle" fill="' + (on.oxy ? TRI_COL.oxy : '#9AA3AB') + '">COMBURANT</text>' +
      '<text x="110" y="190" text-anchor="middle" fill="' + (on.heat ? TRI_COL.heat : '#9AA3AB') + '">CHALEUR</text></svg>';
  }

  /* =====================================================================
     Les combustibles
     m0 : masse du combustible (g) ; cont : masse du support (coupelle, bougeoir, lampe) ; rate : g brûlés par seconde
     (le temps est accéléré) ; eqW : équation en mots [combustible, comburant, produits…] ; eqF : équation équilibrée.
     ===================================================================== */
  var FUELS = {
    bougie:  { nom: 'Bougie', la: 'la bougie', kind: 'candle', m0: 80, cont: 30, rate: 0.65, eqW: ['paraffine (cire)', 'dioxygène', 'dioxyde de carbone', 'eau'] },
    bois:    { nom: 'Bois', la: 'le bois', kind: 'flame', m0: 120, cont: 45, rate: 1.1, dish: 1, eqW: ['bois', 'dioxygène', 'dioxyde de carbone', 'eau'] },
    papier:  { nom: 'Papier', la: 'le papier', kind: 'flame', m0: 25, cont: 45, rate: 0.9, dish: 1, eqW: ['papier', 'dioxygène', 'dioxyde de carbone', 'eau'] },
    charbon: { nom: 'Charbon de bois', la: 'le charbon de bois', kind: 'glow', m0: 40, cont: 45, rate: 0.35, dish: 1, eqF: 'C + O2 → CO2', eqW: ['carbone', 'dioxygène', 'dioxyde de carbone'] },
    alcool:  { nom: 'Alcool à brûler', la: 'l\'alcool', kind: 'blue', m0: 60, cont: 140, rate: 0.5, eqF: 'C2H6O + 3 O2 → 2 CO2 + 3 H2O', eqW: ['éthanol', 'dioxygène', 'dioxyde de carbone', 'eau'] },
    fer:     { nom: 'Paille de fer', la: 'la paille de fer', kind: 'sparks', m0: 20, cont: 45, gain: 7.6, dish: 1, eqF: '3 Fe + 2 O2 → Fe3O4', eqW: ['fer', 'dioxygène', 'oxyde de fer'] },
    gaz:     { nom: 'Gaz de ville', la: 'le gaz', kind: 'gas', noScale: 1, endless: 1, eqF: 'CH4 + 2 O2 → CO2 + 2 H2O', eqW: ['méthane', 'dioxygène', 'dioxyde de carbone', 'eau'] },
    huile:   { nom: 'Casserole d\'huile', la: 'l\'huile', kind: 'flame', noScale: 1, endless: 1, pan: 1, eqW: ['huile', 'dioxygène', 'dioxyde de carbone', 'eau'] }
  };
  var DE = { bougie: 'de la bougie', bois: 'du bois', papier: 'du papier', charbon: 'du charbon de bois (carbone)', alcool: 'de l\'alcool à brûler (éthanol)',
    fer: 'du fer', gaz: 'du gaz de ville (méthane)', huile: 'de l\'huile' };
  var LAB_FUELS = ['bougie', 'bois', 'papier', 'charbon', 'alcool', 'fer', 'gaz'];
  var CLOCHE_G = 250, COVER_G = 180, WATER_G = 30, O2_MIN = 14.3;

  // Équation écrite « 3 Fe + 2 O2 → Fe3O4 » : indices dans les formules, pas dans les coefficients
  function fmtEq(t2) { return t2.split(' ').map(function (w) { return /^(\d+|\+|→)$/.test(w) ? w : sub(w); }).join(' '); }
  // Équation en mots (le combustible et le comburant repérés), puis en formules quand on la connaît
  function eqHTML(k) {
    var F = FUELS[k];
    if (!F) return '';
    var w = F.eqW, prods = w.slice(2).join(' + ');
    return '<p class="cb-eq__w"><span class="cb-eq__t cb-eq__t--fuel">' + w[0] + '<small>combustible</small></span> + ' +
      '<span class="cb-eq__t cb-eq__t--oxy">' + w[1] + '<small>comburant</small></span> → <span class="cb-eq__t">' + prods + '<small>produits</small></span></p>' +
      (F.eqF ? '<p class="cb-eq__f">' + fmtEq(F.eqF) + '</p>' : '');
  }

  /* =====================================================================
     Dessins des combustibles. Chaque fonction renvoie le point d'où partent les flammes : { x, y, w }
     st : { b (part brûlée, 0 à 1), p (paille de fer oxydée, 0 à 1), lit, f, wet, t, valve, cover }
     ===================================================================== */
  function dish(c, x, base, u) {
    c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(x, base + 1, 52 * u, 6 * u, 0, 0, TAU); c.fill();
    var gr = c.createLinearGradient(0, base - 14 * u, 0, base);
    gr.addColorStop(0, '#B9C2CA'); gr.addColorStop(1, '#69737C');
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(x - 48 * u, base - 14 * u); c.quadraticCurveTo(x - 44 * u, base, x - 30 * u, base);
    c.lineTo(x + 30 * u, base); c.quadraticCurveTo(x + 44 * u, base, x + 48 * u, base - 14 * u); c.closePath(); c.fill();
    c.strokeStyle = '#59636B'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#4C555D'; c.beginPath(); c.ellipse(x, base - 14 * u, 47 * u, 5.5 * u, 0, 0, TAU); c.fill();
    c.strokeStyle = '#D5DBE0'; c.lineWidth = 1.5; c.stroke();
    return base - 14 * u;
  }
  function log(c, x, y, len, rad, ang, ch) {
    c.save(); c.translate(x, y); c.rotate(ang);
    var gr = c.createLinearGradient(0, -rad, 0, rad);
    gr.addColorStop(0, '#9A6634'); gr.addColorStop(0.5, '#7A4C23'); gr.addColorStop(1, '#4F3014');
    rr(c, -len / 2, -rad, len, rad * 2, rad); c.fillStyle = gr; c.fill();
    c.strokeStyle = 'rgba(40,20,8,.5)'; c.lineWidth = 1; c.stroke();
    c.strokeStyle = 'rgba(60,32,12,.45)';
    for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-len * 0.4 + i * len * 0.25, -rad * 0.4); c.lineTo(-len * 0.25 + i * len * 0.25, -rad * 0.2); c.stroke(); }
    c.fillStyle = '#D8A66A'; c.beginPath(); c.ellipse(len / 2 - 1, 0, rad * 0.45, rad * 0.95, 0, 0, TAU); c.fill();
    c.strokeStyle = '#9A6634'; c.beginPath(); c.ellipse(len / 2 - 1, 0, rad * 0.22, rad * 0.5, 0, 0, TAU); c.stroke();
    if (ch > 0) { rr(c, -len / 2, -rad, len, rad * 2, rad); c.fillStyle = 'rgba(30,18,10,' + clamp(ch, 0, 0.9) + ')'; c.fill(); }
    c.restore();
  }
  function lumps(c, x, y, u, n, sz, col, seed) {
    for (var i = 0; i < n; i++) {
      var cx = x + (i - (n - 1) / 2) * sz * 1.3 * u + (hash(seed + i) - 0.5) * 4 * u, cy = y - (i % 2) * sz * 0.55 * u, r = sz * u * (0.8 + hash(seed + i * 3) * 0.35);
      c.beginPath();
      for (var k = 0; k < 7; k++) {
        var a = k / 7 * TAU, rr2 = r * (0.78 + hash(seed + i * 11 + k) * 0.35);
        if (k) c.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2 * 0.8); else c.moveTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2 * 0.8);
      }
      c.closePath(); c.fillStyle = typeof col === 'function' ? col(i, cx, cy, r) : col; c.fill();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.stroke();
    }
  }
  function drawFuel(c, k, x, base, u, st) {
    var F = FUELS[k], b = st.b || 0, y0;
    if (!F) return { x: x, y: base, w: 0 };
    if (k === 'bois') {
      y0 = dish(c, x, base, u);
      var s = 1 - 0.45 * b;
      log(c, x, y0 - 7 * u, 86 * u * s, 8 * u * s, 0, b * 1.1);
      log(c, x - 6 * u, y0 - 17 * u * s, 70 * u * s, 7 * u * s, -0.38, b * 1.2);
      log(c, x + 6 * u, y0 - 17 * u * s, 70 * u * s, 7 * u * s, 0.38, b * 1.2);
      if (st.lit) { c.fillStyle = 'rgba(255,120,30,' + (0.35 + 0.2 * Math.sin(st.t * 9)) * Math.min(1, st.f) + ')'; c.beginPath(); c.ellipse(x, y0 - 9 * u, 28 * u * s, 6 * u, 0, 0, TAU); c.fill(); }
      return { x: x, y: y0 - 22 * u * s, w: 54 * u * s };
    }
    if (k === 'papier') {
      y0 = dish(c, x, base, u);
      var sp = 1 - 0.7 * b;
      lumps(c, x, y0 - 10 * u * sp, u, 4, 13 * sp, function (i) { return b > 0.5 ? '#6E655C' : i % 2 ? '#F3F0E8' : '#E6E1D6'; }, 40);
      if (b > 0.05) lumps(c, x, y0 - 10 * u * sp, u, 4, 13 * sp, 'rgba(30,25,20,' + clamp(b * 1.3, 0, 0.85) + ')', 40);
      return { x: x, y: y0 - 20 * u * sp, w: 52 * u * sp };
    }
    if (k === 'charbon') {
      y0 = dish(c, x, base, u);
      var sc = 1 - 0.5 * b, glow = st.lit ? clamp(st.f, 0, 2) : 0;
      lumps(c, x, y0 - 8 * u * sc, u, 5, 10 * sc, function (i, cx, cy, r) {
        if (!glow) return '#2C2B2E';
        var gr = c.createRadialGradient(cx, cy, 1, cx, cy, r * 1.1), pul = 0.75 + 0.25 * Math.sin(st.t * 5 + i * 1.7);
        gr.addColorStop(0, glow > 1.3 ? '#FFF3C4' : '#FFB347'); gr.addColorStop(0.5 * pul, glow > 1.3 ? '#FFB347' : '#E5541C'); gr.addColorStop(1, '#3A1F14');
        return gr;
      }, 70);
      return { x: x, y: y0 - 16 * u * sc, w: 50 * u * sc };
    }
    if (k === 'fer') {
      y0 = dish(c, x, base, u);
      var N = 64, front = (st.p || 0) * N;
      c.lineCap = 'round';
      for (var i = 0; i < N; i++) {
        var hx = x + (i / (N - 1) - 0.5) * 70 * u + (hash(i * 5) - 0.5) * 10 * u, hy = y0 - 10 * u - (hash(i * 7) - 0.3) * 12 * u;
        var r = (5 + hash(i * 3) * 8) * u, a0 = hash(i * 13) * TAU, sw = 2 + hash(i * 17) * 2.5;
        var burnt = i < front - 5, hot = st.lit && i >= front - 5 && i < front + 1;
        c.strokeStyle = hot ? (hash(i + Math.floor(st.t * 12)) > 0.4 ? '#FFB347' : '#FF6A1E') : burnt ? '#2B2E36' : (i % 3 ? '#9AA1A8' : '#7E868D');
        c.lineWidth = hot ? 1.8 : 1.2;
        c.beginPath(); c.ellipse(hx, hy, r, r * 0.55, 0, a0, a0 + sw); c.stroke();
      }
      var fx = x + (clamp(front, 0, N) / N - 0.5) * 70 * u;
      return { x: fx, y: y0 - 14 * u, w: 16 * u };
    }
    if (k === 'bougie') {
      c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(x, base + 1, 30 * u, 4 * u, 0, 0, TAU); c.fill();
      var hg = c.createLinearGradient(0, base - 8 * u, 0, base);
      hg.addColorStop(0, '#E8C778'); hg.addColorStop(1, '#A9832E');
      c.fillStyle = hg; c.beginPath(); c.ellipse(x, base - 3 * u, 28 * u, 5 * u, 0, 0, TAU); c.fill();
      var H = (14 + 62 * (1 - b)) * u, top = base - 4 * u - H;
      var cg = c.createLinearGradient(x - 11 * u, 0, x + 11 * u, 0);
      cg.addColorStop(0, '#E9E2CE'); cg.addColorStop(0.35, '#FFFDF6'); cg.addColorStop(1, '#D9D0B8');
      c.fillStyle = cg; c.fillRect(x - 11 * u, top, 22 * u, H);
      c.fillStyle = st.lit ? '#FFF6DC' : '#F4EEDD'; c.beginPath(); c.ellipse(x, top, 11 * u, 3 * u, 0, 0, TAU); c.fill();
      c.strokeStyle = '#3A3030'; c.lineWidth = 1.6 * u; c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + 1.5 * u, top - 5 * u, x + 0.5 * u, top - 9 * u); c.stroke();
      return { x: x + 0.5 * u, y: top - 8 * u, w: 6 * u };
    }
    if (k === 'alcool') {
      c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(x, base + 1, 34 * u, 5 * u, 0, 0, TAU); c.fill();
      var cy = base - 24 * u;
      c.save(); c.beginPath(); c.ellipse(x, cy, 31 * u, 23 * u, 0, 0, TAU); c.clip();
      c.fillStyle = 'rgba(225,240,250,.6)'; c.fillRect(x - 32 * u, cy - 24 * u, 64 * u, 48 * u);
      var lv = cy + 22 * u - 34 * u * (1 - b * 0.9);
      c.fillStyle = 'rgba(150,200,235,.75)'; c.fillRect(x - 32 * u, lv, 64 * u, 50 * u);
      c.restore();
      c.strokeStyle = 'rgba(90,130,160,.9)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, cy, 31 * u, 23 * u, 0, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x - 6 * u, cy, 20 * u, 3.6, 4.3); c.stroke();
      c.fillStyle = '#C9A240'; rr(c, x - 9 * u, cy - 33 * u, 18 * u, 11 * u, 3 * u); c.fill(); c.strokeStyle = '#8C6D1F'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#F3EEE0'; c.fillRect(x - 2.5 * u, cy - 41 * u, 5 * u, 8 * u);
      c.fillStyle = '#4A4040'; c.fillRect(x - 2.5 * u, cy - 42 * u, 5 * u, 2 * u);
      return { x: x, y: cy - 42 * u, w: 8 * u };
    }
    if (k === 'gaz') {
      c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(x, base + 1, 30 * u, 4 * u, 0, 0, TAU); c.fill();
      // tuyau et robinet
      var rx = x + 110 * u;
      c.strokeStyle = '#C2622E'; c.lineWidth = 7 * u; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x + 12 * u, base - 14 * u); c.bezierCurveTo(x + 50 * u, base - 2 * u, rx - 40 * u, base - 2 * u, rx - 8 * u, base - 18 * u); c.stroke();
      c.fillStyle = '#C9A240'; rr(c, rx - 10 * u, base - 30 * u, 20 * u, 20 * u, 4 * u); c.fill(); c.strokeStyle = '#8C6D1F'; c.lineWidth = 1; c.stroke();
      c.save(); c.translate(rx, base - 20 * u); c.rotate(st.valve ? 0 : Math.PI / 2);
      c.fillStyle = '#D23B2B'; rr(c, -16 * u, -3.5 * u, 32 * u, 7 * u, 3 * u); c.fill(); c.restore();
      c.fillStyle = '#6E7A84'; c.fillRect(rx - 4 * u, base - 10 * u, 8 * u, 10 * u);
      // bec
      var bg = c.createLinearGradient(x - 26 * u, 0, x + 26 * u, 0);
      bg.addColorStop(0, '#5D6871'); bg.addColorStop(0.4, '#C2CBD2'); bg.addColorStop(1, '#55606A');
      c.fillStyle = bg; c.beginPath(); c.ellipse(x, base - 4 * u, 26 * u, 6 * u, 0, 0, TAU); c.fill();
      c.fillRect(x - 26 * u, base - 8 * u, 52 * u, 4 * u);
      var tg = c.createLinearGradient(x - 7 * u, 0, x + 7 * u, 0);
      tg.addColorStop(0, '#6F7A83'); tg.addColorStop(0.45, '#E4E9ED'); tg.addColorStop(1, '#5F6A73');
      c.fillStyle = tg; c.fillRect(x - 7 * u, base - 72 * u, 14 * u, 66 * u);
      c.fillStyle = '#8C969E'; c.fillRect(x - 9 * u, base - 30 * u, 18 * u, 8 * u);
      c.fillStyle = '#3B4248'; c.beginPath(); c.ellipse(x, base - 72 * u, 7 * u, 2 * u, 0, 0, TAU); c.fill();
      return { x: x, y: base - 72 * u, w: 10 * u };
    }
    if (k === 'huile') {
      // plaque électrique et casserole
      c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(x, base + 1, 70 * u, 6 * u, 0, 0, TAU); c.fill();
      c.fillStyle = '#F2F4F5'; rr(c, x - 62 * u, base - 22 * u, 124 * u, 22 * u, 5 * u); c.fill(); c.strokeStyle = '#9AA5AE'; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = '#2E3338'; c.beginPath(); c.ellipse(x, base - 22 * u, 46 * u, 6 * u, 0, 0, TAU); c.fill();
      c.fillStyle = '#E0573E'; c.beginPath(); c.arc(x + 48 * u, base - 11 * u, 3.2 * u, 0, TAU); c.fill();
      var py = base - 24 * u, ph = 38 * u;
      c.strokeStyle = '#2B2F33'; c.lineWidth = 6 * u; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x + 50 * u, py - ph + 8 * u); c.lineTo(x + 104 * u, py - ph - 2 * u); c.stroke();
      var pg = c.createLinearGradient(x - 50 * u, 0, x + 50 * u, 0);
      pg.addColorStop(0, '#2E3338'); pg.addColorStop(0.35, '#6C757D'); pg.addColorStop(1, '#2A2E32');
      c.fillStyle = pg; c.beginPath(); c.moveTo(x - 50 * u, py - ph); c.lineTo(x - 46 * u, py); c.lineTo(x + 46 * u, py); c.lineTo(x + 50 * u, py - ph); c.closePath(); c.fill();
      c.fillStyle = '#E3B93C'; c.beginPath(); c.ellipse(x, py - ph, 50 * u, 7 * u, 0, 0, TAU); c.fill();
      c.strokeStyle = '#1E2226'; c.lineWidth = 2; c.stroke();
      return { x: x, y: py - ph, w: 80 * u };
    }
    return { x: x, y: base, w: 0 };
  }
  // Petite image d'un combustible (cartes de la fenêtre de choix)
  var iconCache = {};
  function fuelIcon(k) {
    if (iconCache[k]) return iconCache[k];
    var cv = document.createElement('canvas'), s = 2; cv.width = 64 * s; cv.height = 64 * s;
    var c = cv.getContext('2d'); c.scale(s, s);
    var u = k === 'gaz' ? 0.42 : k === 'alcool' || k === 'bougie' ? 0.62 : 0.55;
    drawFuel(c, k, k === 'gaz' ? 24 : 32, 58, u, { b: 0, p: 0, lit: false, f: 0, t: 0, valve: true });
    return (iconCache[k] = cv.toDataURL('image/png'));
  }

  /* =====================================================================
     LA SCÈNE : une paillasse où l'on fait brûler un combustible
     opts : { lab (choix du combustible, réinitialiser), tri (triangle du feu sous la scène), eq (équation) }
     reset(cfg) : { fuel, lit, scale, tools: ['match','cloche','o2','eau','cover','remove'], endless }
     onOut(méthode) : appelé quand le feu s'éteint ('eau', 'cover', 'remove', 'o2', 'burnt') ; onEvent(nom) pour le reste
     ===================================================================== */
  var TOOLS = {
    match:  function (S) { return 'Allumette'; },
    cloche: function (S) { return S.cloche ? 'Retirer la cloche' : 'Poser la cloche'; },
    o2:     function (S) { return S.o2flow ? 'Fermer le dioxygène' : 'Ouvrir le dioxygène pur'; },
    eau:    function (S) { return 'Jeter de l\'eau'; },
    cover:  function (S) { return FUELS[S.fuel] && FUELS[S.fuel].pan ? (S.cover ? 'Retirer le couvercle' : 'Poser le couvercle') : (S.cover ? 'Retirer la couverture' : 'Couverture anti-feu'); },
    remove: function (S) { return S.fuel === 'gaz' ? (S.valve ? 'Fermer le gaz' : 'Ouvrir le gaz') : 'Retirer le combustible'; }
  };
  function Scene(hostId, screenId, opts) {
    opts = opts || {};
    var host = $(hostId), api = {};
    var S = {}, parts = [], smoke = [], drops = [], G = null, t = 0, uiKey = '', hintT = 0;
    host.innerHTML =
      (opts.lab ? '<div class="rl-top cb-top"><button type="button" class="st-btn rl-choose cb-choose" data-act="choose">Choisir un combustible</button>' +
        '<button type="button" class="st-btn rl-reset" data-act="reset">Réinitialiser</button></div>' : '') +
      '<div class="mv-stage cb-stage"><canvas class="mv-cv"></canvas></div>' +
      '<div class="cb-tools"></div>' +
      '<p class="mv-hint cb-hint" aria-live="polite"></p>' +
      '<div class="cb-info"><div class="cb-tri" hidden></div><div class="cb-eq" hidden></div></div>';
    var cv = host.querySelector('canvas'), toolsEl = host.querySelector('.cb-tools'), hintEl = host.querySelector('.cb-hint');
    var triEl = host.querySelector('.cb-tri'), eqEl = host.querySelector('.cb-eq');

    function fresh(cfg) {
      cfg = cfg || {};
      S = { fuel: cfg.fuel || null, lit: false, f: 0, o2: 21, o2flow: false, cloche: false, closed: false, mClose: 0, cover: false, wet: false,
        valve: true, removed: false, burned: 0, p: 0, flare: 0, anim: null, events: [], lastOut: null, scale: !!cfg.scale,
        tools: cfg.tools || ['match'], endless: !!cfg.endless, mStart: 0, litT: 0, litClosedT: 0, outClosed: false, dx: 0 };
      parts = []; smoke = []; drops = [];
      if (cfg.lit) { S.lit = true; S.f = 1; }
      S.mStart = mass();
      hint(cfg.hint || '');
      uiKey = '';
    }
    function F() { return FUELS[S.fuel]; }
    function scaleOn() { return S.scale && !(F() && F().noScale); }
    function mass() {
      if (!S.fuel) return 0;
      var Fu = F();
      if (!Fu || Fu.noScale) return 0;
      var m;
      if (S.removed) m = 0;
      else m = Fu.cont + Fu.m0 - S.burned + (Fu.gain ? Fu.gain * S.p : 0);
      if (S.wet && !S.removed) m += WATER_G;
      if (S.cover) m += COVER_G;
      if (S.closed) return S.mClose + CLOCHE_G;
      return m;
    }
    function hint(txt, kind) {
      hintEl.innerHTML = txt || '';
      hintEl.className = 'mv-hint cb-hint' + (kind ? ' cb-hint--' + kind : '');
      if (kind) shake(hintEl);
    }
    function ev(name) { S.events.push(name); if (opts.onEvent) opts.onEvent(name); if (api.onEvent) api.onEvent(name); }
    function out(method, html, kind) {
      if (!S.lit) return;
      S.lit = false; S.lastOut = method;
      if (html) hint(html, kind);
      if (S.closed) S.outClosed = true;
      for (var i = 0; i < 26; i++) puff(G ? G.ex : 0, G ? G.ey : 0, 1);
      ev('out:' + method);
      if (method === 'o2') hint('Il n\'y a plus assez de <b>dioxygène</b> sous la cloche : la combustion s\'arrête.', 'info');
      if (method === 'burnt') hint(S.fuel === 'fer' ? 'Toute la paille de fer a brûlé : elle est devenue de l\'<b>oxyde de fer</b>, noir.' : 'Tout le combustible a brûlé.', 'info');
      if (api.onOut) api.onOut(method);
    }
    function puff(x, y, k) {
      smoke.push({ x: x + (Math.random() - 0.5) * 30 * (G ? G.u : 1), y: y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 18, vy: -(25 + Math.random() * 35), age: 0, life: 1.4 + Math.random() * 1.2, r: 6 + Math.random() * 6, steam: k === 2 });
    }

    /* ---------- Actions ---------- */
    function busy() { return !!S.anim; }
    function act(a) {
      if (a === 'choose') return pickFuel();
      if (a === 'reset') { fresh({ fuel: S.fuel, scale: S.scale, tools: S.tools }); return; }
      if (busy()) return;
      var Fu = F();
      if (a === 'match') {
        if (!S.fuel || S.removed) { hint('Il n\'y a <b>rien à faire brûler</b> : il manque le combustible !', 'bad'); return; }
        if (S.lit) { hint('C\'est déjà allumé !'); return; }
        if (S.cloche) { hint('Retire d\'abord la cloche : l\'allumette ne passe pas à travers le verre.', 'bad'); return; }
        if (S.cover) { hint('Retire d\'abord ' + (Fu.pan ? 'le couvercle' : 'la couverture') + '.', 'bad'); return; }
        S.anim = { k: 'match', t: 0, done: false }; return;
      }
      if (a === 'cloche') {
        if (S.cover) { hint('Retire d\'abord la couverture.', 'bad'); return; }
        if (!S.cloche) {
          if (S.o2flow) { S.o2flow = false; }
          S.anim = { k: 'clocheDown', t: 0 }; S.cloche = true; S.o2 = 21;
          if (scaleOn()) { S.closed = true; S.mClose = mass(); S.outClosed = false; }
          ev('cloche');
        } else { S.anim = { k: 'clocheUp', t: 0 }; }
        return;
      }
      if (a === 'o2') {
        if (S.cloche) { hint('Le tuyau de dioxygène ne passe pas sous la cloche.', 'bad'); return; }
        S.o2flow = !S.o2flow; ev(S.o2flow ? 'o2on' : 'o2off');
        if (S.o2flow) hint('Le dioxygène pur arrive sur ' + (Fu ? Fu.la : 'la paillasse') + '.');
        return;
      }
      if (a === 'eau') { if (S.cover) { hint('Retire d\'abord ' + (Fu && Fu.pan ? 'le couvercle' : 'la couverture') + '.', 'bad'); return; } S.anim = { k: 'eau', t: 0, done: false }; return; }
      if (a === 'cover') {
        if (S.cloche) { hint('Retire d\'abord la cloche.', 'bad'); return; }
        if (!S.fuel || S.removed) return;
        S.anim = { k: S.cover ? 'coverUp' : 'coverDown', t: 0, done: false };
        if (!S.cover) { S.cover = true; ev('cover'); }
        return;
      }
      if (a === 'remove') {
        if (!S.fuel || S.removed) return;
        if (Fu.pan) { hint('Impossible : on ne peut pas retirer de l\'huile en feu sans se brûler !', 'bad'); ev('remove-no'); return; }
        if (S.fuel === 'gaz') {
          S.valve = !S.valve;
          if (!S.valve) { ev('valve'); if (S.lit) out('remove', 'Le robinet est fermé : le gaz (le combustible) n\'arrive plus, le feu s\'éteint.', 'ok'); else hint('Le robinet du gaz est fermé.'); }
          return;
        }
        if (S.cloche || S.cover) { hint('Retire d\'abord ' + (S.cloche ? 'la cloche' : 'la couverture') + '.', 'bad'); return; }
        S.anim = { k: 'remove', t: 0, done: false }; return;
      }
    }
    function ignite() {
      var Fu = F();
      if (S.wet) { hint(cap(Fu.la) + ' est mouillé' + (/^la /.test(Fu.la) ? 'e' : '') + ' : il ne s\'enflamme pas.', 'bad'); ev('fail-wet'); return; }
      if (S.fuel === 'gaz' && !S.valve) { hint('Le robinet du gaz est fermé : il n\'y a pas de combustible !', 'bad'); ev('fail-fuel'); return; }
      if ((Fu.gain && S.p >= 1) || (!Fu.gain && !Fu.endless && S.burned >= Fu.m0 * 0.92)) { hint('Il n\'y a plus rien à faire brûler.', 'bad'); return; }
      S.lit = true; S.f = 0.3; ev('lit');
      hint(cap(Fu.la) + ' brûle : <b>combustible</b>, <b>comburant</b> (le dioxygène de l\'air) et <b>chaleur</b> (l\'allumette) sont réunis.', 'ok');
    }
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function applyWater() {
      var Fu = F();
      if (!S.fuel || S.removed) { hint('L\'eau tombe sur la paillasse vide.'); return; }
      if (S.lit && Fu.pan) {
        S.flare = 1.6; ev('flare');
        for (var i = 0; i < 160; i++) flame(G.ex + (Math.random() - 0.5) * 60 * G.u, G.ey, 2.6, true);
        hint('<b>Danger !</b> L\'eau tombe au fond de l\'huile brûlante, se vaporise d\'un coup et projette l\'huile enflammée : une boule de feu ! <b>Jamais d\'eau sur un feu d\'huile.</b>', 'bad');
        return;
      }
      if (S.lit && S.fuel === 'gaz') { ev('eau-gaz'); hint('Le gaz continue d\'arriver : le feu ne s\'éteint pas !', 'bad'); return; }
      S.wet = true;
      for (var j = 0; j < 14; j++) puff(G.ex, G.ey, 2);
      if (S.lit) out('eau', 'L\'eau refroidit le combustible : le feu est privé de <b>chaleur</b>, il s\'éteint.', 'ok');
      else hint(cap(Fu.la) + ' est mouillé' + (/^la /.test(Fu.la) ? 'e' : '') + '.');
    }

    /* ---------- Particules ---------- */
    function flame(x, y, k, burst) {
      var u = G.u, Fu = F(), blue = Fu && (Fu.kind === 'blue');
      var sz = blue ? 6 + Math.random() * 4 : 9 + Math.random() * 8;
      parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * (burst ? 260 : 24) * u, vy: -(burst ? 120 + Math.random() * 260 : (blue ? 55 : 70) + Math.random() * 50) * u * (0.8 + 0.25 * k),
        age: 0, life: burst ? 0.6 + Math.random() * 0.6 : (blue ? 0.32 : 0.45) + Math.random() * 0.35, r: sz * u * (0.65 + 0.35 * Math.min(k, 2)), blue: blue, alc: Fu && S.fuel === 'alcool' });
    }
    function spark(x, y, k) {
      var u = G.u, a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = (60 + Math.random() * 120) * u * (0.7 + 0.3 * k);
      drops.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.3 + Math.random() * 0.45, spark: true });
    }
    function stepParts(dt) {
      var ex = G.ex;
      parts.forEach(function (p) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx += (ex - p.x) * 1.6 * dt; p.vy -= 20 * dt; });
      parts = parts.filter(function (p) { return p.age < p.life; });
      smoke.forEach(function (p) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += 14 * dt; });
      smoke = smoke.filter(function (p) { return p.age < p.life; });
      drops.forEach(function (p) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.spark ? 260 : 900) * G.u * dt; });
      drops = drops.filter(function (p) { return p.age < p.life && (p.spark || p.y < G.ey + 6 * G.u); });
      if (parts.length > 420) parts.splice(0, parts.length - 420);
    }
    var STOPS = [[255, 212, 90], [255, 176, 64], [236, 84, 30], [130, 32, 18]], BSTOPS = [[120, 175, 255], [70, 120, 245], [52, 82, 222], [40, 50, 160]];
    function colAt(st, t2) {
      var i = Math.min(2, Math.floor(t2 * 3)), f2 = t2 * 3 - i, a = st[i], b = st[i + 1];
      return [Math.round(lerp(a[0], b[0], f2)), Math.round(lerp(a[1], b[1], f2)), Math.round(lerp(a[2], b[2], f2))];
    }
    function drawParts(c) {
      c.save(); // mélange normal : sur un fond clair, « lighter » sature tout en blanc
      parts.forEach(function (p) {
        var tt = p.age / p.life, col = colAt(p.blue ? (p.alc && tt > 0.6 ? STOPS : BSTOPS) : STOPS, tt);
        c.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + ((p.blue ? 0.4 : 0.55) * Math.pow(1 - tt, 0.9)).toFixed(3) + ')';
        c.beginPath(); c.arc(p.x, p.y, Math.max(0.5, p.r * (1 - 0.55 * tt)), 0, TAU); c.fill();
      });
      drops.forEach(function (p) {
        if (!p.spark) return;
        var tt = p.age / p.life;
        c.strokeStyle = 'rgba(255,' + Math.round(200 - 90 * tt) + ',80,' + (1 - tt).toFixed(2) + ')'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); c.stroke();
      });
      c.restore();
      drops.forEach(function (p) {
        if (p.spark) return;
        c.fillStyle = 'rgba(80,150,230,.85)'; c.beginPath(); c.ellipse(p.x, p.y, 2.6 * G.u, 4 * G.u, 0, 0, TAU); c.fill();
      });
    }
    function drawSmoke(c) {
      smoke.forEach(function (p) {
        var tt = p.age / p.life;
        c.fillStyle = p.steam ? 'rgba(255,255,255,' + (0.6 * (1 - tt)).toFixed(3) + ')' : 'rgba(105,104,108,' + (0.32 * (1 - tt)).toFixed(3) + ')';
        c.beginPath(); c.arc(p.x, p.y, p.r * G.u, 0, TAU); c.fill();
      });
    }
    // Flamme de bougie (forme de goutte) et flamme du bec à gaz (cône bleu)
    function candleFlame(c, x, y, k) {
      var u = G.u, h = 30 * u * k * (1 + 0.06 * Math.sin(t * 13)), w = 8 * u * Math.sqrt(k), sway = Math.sin(t * 3.1) * 1.5 * u;
      c.save(); c.globalCompositeOperation = 'lighter';
      var gl = c.createRadialGradient(x, y - h * 0.4, 1, x, y - h * 0.4, h * 1.6);
      gl.addColorStop(0, 'rgba(255,200,90,.35)'); gl.addColorStop(1, 'rgba(255,160,60,0)');
      c.fillStyle = gl; c.beginPath(); c.arc(x, y - h * 0.4, h * 1.6, 0, TAU); c.fill();
      c.restore();
      function drop(sc, col) {
        c.fillStyle = col; c.beginPath(); c.moveTo(x + sway * sc, y - h * sc);
        c.bezierCurveTo(x + w * sc, y - h * 0.45 * sc, x + w * sc, y + 2 * u, x, y + 2 * u);
        c.bezierCurveTo(x - w * sc, y + 2 * u, x - w * sc, y - h * 0.45 * sc, x + sway * sc, y - h * sc); c.fill();
      }
      drop(1, 'rgba(255,150,40,.9)'); drop(0.72, 'rgba(255,214,90,.95)'); drop(0.42, 'rgba(255,250,225,.95)');
      c.fillStyle = 'rgba(80,120,255,.55)'; c.beginPath(); c.ellipse(x, y, w * 0.55, 3 * u, 0, 0, TAU); c.fill();
    }
    function gasFlame(c, x, y, k) {
      var u = G.u, h = 54 * u * k * (1 + 0.05 * Math.sin(t * 17)), w = 9 * u * Math.sqrt(k);
      c.save();
      c.fillStyle = 'rgba(70,110,255,.55)'; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.9, y - h * 0.6, x, y - h); c.quadraticCurveTo(x + w * 0.9, y - h * 0.6, x + w, y); c.closePath(); c.fill();
      c.fillStyle = 'rgba(150,215,255,.8)'; c.beginPath(); c.moveTo(x - w * 0.6, y); c.quadraticCurveTo(x, y - h * 0.62, x + w * 0.6, y); c.closePath(); c.fill();
      var gl = c.createRadialGradient(x, y - h * 0.4, 1, x, y - h * 0.4, h);
      gl.addColorStop(0, 'rgba(120,160,255,.25)'); gl.addColorStop(1, 'rgba(120,160,255,0)');
      c.fillStyle = gl; c.beginPath(); c.arc(x, y - h * 0.4, h, 0, TAU); c.fill();
      c.restore();
    }
    function glowAt(c, x, y, r, a, blue) {
      c.save(); a *= 0.6;
      var gl = c.createRadialGradient(x, y, 1, x, y, r);
      gl.addColorStop(0, blue ? 'rgba(120,160,255,' + a + ')' : 'rgba(255,150,50,' + a + ')'); gl.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = gl; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore();
    }

    /* ---------- Géométrie et décor ---------- */
    function geo(w, h) {
      var n = w < 520, u = Math.min(w / 600, h / 375) * (n ? 1.12 : 1), g = { w: w, h: h, n: n, u: u, floor: h * 0.9, fx: w * 0.5 };
      g.SW = 170 * u; g.bodyH = 30 * u; g.top = g.floor - g.bodyH - 5 * u;
      g.base = scaleOn() ? g.top : g.floor;
      g.bottleX = Math.max(30 * u, g.fx - (n ? 150 : 205) * u);
      return g;
    }
    function room(c, g) {
      var gr = c.createLinearGradient(0, 0, 0, g.floor);
      gr.addColorStop(0, '#FBF3EA'); gr.addColorStop(1, '#F0DDC8');
      c.fillStyle = gr; c.fillRect(0, 0, g.w, g.floor);
      c.strokeStyle = 'rgba(190,110,40,.07)'; c.lineWidth = 1;
      var s = Math.max(24, g.w / 18);
      for (var x = s / 2; x < g.w; x += s) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, g.floor); c.stroke(); }
      for (var y = g.floor - s; y > 0; y -= s) { c.beginPath(); c.moveTo(0, y); c.lineTo(g.w, y); c.stroke(); }
      c.fillStyle = '#4E5860'; c.fillRect(0, g.floor, g.w, g.h - g.floor);
      c.fillStyle = '#6C7780'; c.fillRect(0, g.floor, g.w, Math.max(3, g.h * 0.012));
    }
    function scale(c, g, grams) {
      var x = g.fx, W = g.SW, H = g.bodyH, y0 = g.floor - H, u = g.u;
      c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x, g.floor + 1, W * 0.55, 4, 0, 0, TAU); c.fill();
      var gr = c.createLinearGradient(0, y0, 0, g.floor);
      gr.addColorStop(0, '#F6F8FA'); gr.addColorStop(0.5, '#DCE2E7'); gr.addColorStop(1, '#A9B4BD');
      rr(c, x - W / 2, y0, W, H - 2, Math.min(10, H * 0.3)); c.fillStyle = gr; c.fill(); c.strokeStyle = '#6E7C88'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#7E8B96'; c.fillRect(x - W * 0.07, g.top + 4 * u, W * 0.14, y0 - g.top - 3 * u);
      var pg = c.createLinearGradient(x - W * 0.44, 0, x + W * 0.44, 0);
      pg.addColorStop(0, '#AEB9C2'); pg.addColorStop(0.3, '#F7F9FA'); pg.addColorStop(0.6, '#CDD5DC'); pg.addColorStop(1, '#9CA8B2');
      rr(c, x - W * 0.44, g.top, W * 0.88, 5 * u, 2.5 * u); c.fillStyle = pg; c.fill(); c.strokeStyle = '#6E7C88'; c.lineWidth = 1; c.stroke();
      var lw = W * 0.5, lh = H * 0.6, lx = x - W * 0.42, ly = y0 + (H - lh) / 2 - 1;
      c.fillStyle = '#2F3A42'; rr(c, lx - 3, ly - 3, lw + 6, lh + 6, 5); c.fill();
      var lg = c.createLinearGradient(0, ly, 0, ly + lh);
      lg.addColorStop(0, '#CFE0B8'); lg.addColorStop(1, '#AFC596');
      c.fillStyle = lg; rr(c, lx, ly, lw, lh, 3); c.fill();
      c.fillStyle = '#1D2A18'; c.textBaseline = 'middle';
      c.font = '800 ' + Math.round(lh * 0.78) + 'px Nunito, sans-serif'; c.textAlign = 'right';
      c.fillText(g1(grams), lx + lw - lh * 0.7, ly + lh / 2 + 1);
      c.font = '800 ' + Math.round(lh * 0.5) + 'px Nunito, sans-serif'; c.textAlign = 'left';
      c.fillText('g', lx + lw - lh * 0.6, ly + lh / 2 + 1);
      c.textBaseline = 'alphabetic';
      var bx = x + W * 0.3, by = y0 + H / 2 - 1, br = H * 0.17;
      c.fillStyle = '#E0573E'; c.beginPath(); c.arc(bx, by, br, 0, TAU); c.fill();
    }
    function bottle(c, g) {
      var x = g.bottleX, u = g.u, y1 = g.floor, y0 = g.floor - 140 * u;
      c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(x, y1 + 1, 24 * u, 4 * u, 0, 0, TAU); c.fill();
      var gr = c.createLinearGradient(x - 20 * u, 0, x + 20 * u, 0);
      gr.addColorStop(0, '#D3D9DE'); gr.addColorStop(0.4, '#FFFFFF'); gr.addColorStop(1, '#BFC7CE');
      c.fillStyle = gr; rr(c, x - 20 * u, y0, 40 * u, y1 - y0, 16 * u); c.fill(); c.strokeStyle = '#8F9AA3'; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = '#2E3A46'; c.font = '900 ' + Math.round(15 * u) + 'px Nunito, sans-serif'; c.textAlign = 'center';
      c.fillText('O', x - 3 * u, y0 + 62 * u); c.font = '900 ' + Math.round(9 * u) + 'px Nunito, sans-serif'; c.fillText('2', x + 6 * u, y0 + 66 * u);
      c.fillStyle = '#C9A240'; rr(c, x - 7 * u, y0 - 14 * u, 14 * u, 15 * u, 3 * u); c.fill();
      c.fillStyle = S.o2flow ? '#3FAE6B' : '#D23B2B'; rr(c, x - 13 * u, y0 - 20 * u, 26 * u, 6 * u, 3 * u); c.fill();
      // tuyau jusqu'au combustible
      var tx = G.ex - 26 * u, ty = Math.min(G.ey + 6 * u, g.base - 8 * u);
      c.strokeStyle = '#8FA1AE'; c.lineWidth = 4 * u; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x + 7 * u, y0 - 8 * u); c.bezierCurveTo(x + 60 * u, y0 - 50 * u, tx - 60 * u, ty - 30 * u, tx, ty); c.stroke();
      if (S.o2flow) {
        c.save(); c.setLineDash([5 * u, 9 * u]); c.lineDashOffset = -t * 60 * u; c.strokeStyle = '#7CC4FF'; c.lineWidth = 2 * u;
        c.beginPath(); c.moveTo(x + 7 * u, y0 - 8 * u); c.bezierCurveTo(x + 60 * u, y0 - 50 * u, tx - 60 * u, ty - 30 * u, tx, ty); c.stroke(); c.restore();
      }
    }
    function cloche(c, g, dy, alpha) {
      var u = g.u, x = g.fx, w = 150 * u, h = 170 * u, yb = g.base + dy, yt = yb - h;
      c.save(); c.globalAlpha = alpha;
      c.fillStyle = 'rgba(215,236,250,.22)'; c.strokeStyle = 'rgba(100,140,170,.9)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - w / 2, yb); c.lineTo(x - w / 2, yt + w / 2); c.arc(x, yt + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, yb); c.fill(); c.stroke();
      c.fillStyle = 'rgba(100,140,170,.9)'; rr(c, x - 9 * u, yt - 9 * u, 18 * u, 11 * u, 4 * u); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4 * u;
      c.beginPath(); c.moveTo(x - w * 0.36, yb - 12 * u); c.lineTo(x - w * 0.36, yt + w * 0.5); c.stroke();
      c.restore();
      return yt;
    }
    function blanket(c, g, k) {
      var u = g.u, x = g.fx, top = G.ey - 18 * u, base = g.base + 2 * u, y = lerp(-80 * u, 0, ease(k));
      if (F() && F().pan) {
        var py = G.ey - 3 * u + y;
        c.fillStyle = '#9AA5AE'; c.beginPath(); c.ellipse(x, py, 54 * u, 9 * u, 0, Math.PI, 0); c.fill();
        c.fillStyle = '#7B8790'; c.fillRect(x - 54 * u, py - 1, 108 * u, 3 * u);
        c.fillStyle = '#2E3338'; rr(c, x - 8 * u, py - 16 * u, 16 * u, 8 * u, 3 * u); c.fill();
        return;
      }
      var wb = 72 * u;
      c.fillStyle = '#D9D3C2'; c.strokeStyle = '#A79F88'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(x - wb, base + y); c.bezierCurveTo(x - wb * 0.7, top + y, x - 20 * u, top - 14 * u + y, x, top - 14 * u + y);
      c.bezierCurveTo(x + 20 * u, top - 14 * u + y, x + wb * 0.7, top + y, x + wb, base + y); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(140,130,105,.6)';
      [-0.5, -0.15, 0.2, 0.55].forEach(function (q) { c.beginPath(); c.moveTo(x + q * 30 * u, top + y); c.lineTo(x + q * wb, base + y - 3 * u); c.stroke(); });
    }
    function bucket(c, g, k) {
      var u = g.u, x = lerp(g.fx - 200 * u, g.fx - 70 * u, ease(Math.min(1, k * 2.2))), y = lerp(G.ey - 150 * u, G.ey - 95 * u, ease(Math.min(1, k * 2.2)));
      var a = lerp(0, 1.15, ease(clamp((k - 0.15) * 2.5, 0, 1)));
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = '#3C7FD1'; c.beginPath(); c.moveTo(-22 * u, -24 * u); c.lineTo(22 * u, -24 * u); c.lineTo(16 * u, 22 * u); c.lineTo(-16 * u, 22 * u); c.closePath(); c.fill();
      c.strokeStyle = '#25588F'; c.lineWidth = 2; c.stroke();
      c.strokeStyle = '#2B3238'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, -24 * u, 22 * u, Math.PI, 0); c.stroke();
      c.restore();
      if (k > 0.25 && k < 0.75) for (var i = 0; i < 3; i++) drops.push({ x: x + 22 * u, y: y - 6 * u, vx: (110 + Math.random() * 70) * u, vy: (-30 + Math.random() * 40) * u, age: 0, life: 2 });
    }
    function matchDraw(c, g, k) {
      var u = g.u, sx = g.w - 40 * u, sy = g.floor - 40 * u, ex = G.ex + 10 * u, ey = G.ey + 6 * u;
      var mv = k < 0.6 ? ease(k / 0.6) : k < 1.1 ? 1 : 1 - ease((k - 1.1) / 0.5);
      var x = lerp(sx, ex, mv), y = lerp(sy, ey, mv) - Math.sin(mv * Math.PI) * 40 * u, alpha = k > 1.4 ? clamp(1 - (k - 1.4) / 0.2, 0, 1) : 1;
      c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(-0.6);
      c.fillStyle = '#E8CFA0'; c.fillRect(0, -1.6 * u, 46 * u, 3.2 * u);
      c.fillStyle = '#B5332A'; c.beginPath(); c.ellipse(0, 0, 4 * u, 3 * u, 0, 0, TAU); c.fill();
      c.restore();
      c.save(); c.globalAlpha = alpha;
      var fx = x - 1 * u, fy = y - 2 * u, h = 13 * u;
      c.fillStyle = 'rgba(255,170,60,.9)'; c.beginPath(); c.moveTo(fx, fy - h); c.quadraticCurveTo(fx + 6 * u, fy - 3 * u, fx, fy + 3 * u); c.quadraticCurveTo(fx - 6 * u, fy - 3 * u, fx, fy - h); c.fill();
      c.fillStyle = 'rgba(255,240,190,.95)'; c.beginPath(); c.ellipse(fx, fy - 2 * u, 2.4 * u, 4 * u, 0, 0, TAU); c.fill();
      c.restore();
    }

    /* ---------- Boucle ---------- */
    function frame(dt) {
      t += dt;
      var Fx = fit(cv), c = Fx.c, g = geo(Fx.w, Fx.h), Fu = F();
      G = G || g; G.u = g.u;
      // animation en cours
      var A = S.anim;
      if (A) {
        A.t += dt;
        if (A.k === 'match' && !A.done && A.t >= 0.62) { A.done = true; ignite(); }
        if (A.k === 'match' && A.t >= 1.6) S.anim = null;
        if (A.k === 'clocheDown' && A.t >= 0.6) S.anim = null;
        if (A.k === 'clocheUp' && A.t >= 0.6) { S.anim = null; S.cloche = false; S.closed = false; }
        if (A.k === 'eau' && !A.done && A.t >= 0.55) { A.done = true; applyWater(); }
        if (A.k === 'eau' && A.t >= 1.1) S.anim = null;
        if (A.k === 'coverDown' && !A.done && A.t >= 0.6) { A.done = true; if (S.lit) out('cover', 'Étouffé : le feu est privé de <b>comburant</b> (l\'air), il s\'éteint.', 'ok'); }
        if (A.k === 'coverDown' && A.t >= 0.75) S.anim = null;
        if (A.k === 'coverUp' && A.t >= 0.5) { S.anim = null; S.cover = false; }
        if (A.k === 'remove' && !A.done && A.t >= 0.25) { A.done = true; if (S.lit) out('remove', 'Le feu est privé de <b>combustible</b> : il s\'éteint.', 'ok'); }
        if (A.k === 'remove') S.dx = ease(A.t / 0.8) * g.w * 0.7;
        if (A.k === 'remove' && A.t >= 0.8) { S.anim = null; S.removed = true; ev('removed'); }
      }
      // dioxygène sous la cloche
      var clocheReady = S.cloche && !(A && A.k === 'clocheDown' && A.t < 0.55);
      if (clocheReady) {
        if (S.lit) S.o2 = Math.max(0, S.o2 - dt * 2.1 * Math.max(0.55, S.f));
      } else S.o2 += (21 - S.o2) * Math.min(1, dt * 3);
      // intensité
      var T = 0;
      if (S.lit) {
        var oxy = clocheReady ? clamp((S.o2 - 13.5) / 7.5, 0, 1) : S.o2flow ? 1.85 : 1;
        T = oxy;
        if (Fu && !Fu.endless && !Fu.gain) { var left = 1 - S.burned / Fu.m0; if (left < 0.2) T *= clamp((left - 0.08) / 0.12, 0, 1); }
        if (Fu && Fu.gain && S.p > 0.9) T *= clamp((1 - S.p) / 0.1, 0, 1);
        if (S.flare > 0) T = Math.max(T, 1 + S.flare);
        if (S.fuel === 'gaz' && !S.valve) T = 0;
      }
      S.f += (T - S.f) * Math.min(1, dt * (S.lit ? 3 : 6));
      S.flare = Math.max(0, S.flare - dt * 0.9);
      if (S.lit) {
        S.litT += dt;
        if (S.closed) S.litClosedT += dt;
        if (Fu.gain) S.p = Math.min(1, S.p + dt * 0.11 * S.f);
        else if (!Fu.endless && !S.endless) S.burned = Math.min(Fu.m0 * 0.95, S.burned + dt * Fu.rate * S.f);
        if (clocheReady && S.o2 < O2_MIN) out('o2');
        else if ((Fu.gain && S.p >= 1) || (!Fu.gain && !Fu.endless && S.burned >= Fu.m0 * 0.92)) out('burnt');
      }
      // dessin
      G = g;
      room(c, g);
      var showO2 = S.tools.indexOf('o2') >= 0;
      if (scaleOn()) scale(c, g, mass());
      var fp = { x: g.fx, y: g.base, w: 0 };
      if (S.fuel) {
        c.save(); if (S.dx) { c.translate(S.dx, 0); c.globalAlpha = clamp(1 - S.dx / (g.w * 0.6), 0, 1); }
        if (!S.removed) fp = drawFuel(c, S.fuel, g.fx, g.base, g.u, { b: Fu.m0 ? S.burned / Fu.m0 : 0, p: S.p, lit: S.lit, f: S.f, t: t, valve: S.valve });
        c.restore();
        if (S.wet && !S.removed) { c.fillStyle = 'rgba(90,150,220,.25)'; c.beginPath(); c.ellipse(fp.x, fp.y + 12 * g.u, 40 * g.u, 10 * g.u, 0, 0, TAU); c.fill(); }
      } else {
        dish(c, g.fx, g.base, g.u);
        label(c, g.fx, g.base - 40 * g.u, 'Choisis un combustible', Math.max(12, Math.round(14 * g.u)));
      }
      G.ex = fp.x + (S.dx || 0); G.ey = fp.y;
      if (showO2) bottle(c, g);
      // flammes
      var k = S.f;
      if (k > 0.02 && S.fuel) {
        var kind = Fu.kind;
        if (kind === 'candle') { glowAt(c, G.ex, G.ey - 10 * g.u, 70 * g.u * k, 0.18, false); candleFlame(c, G.ex, G.ey, Math.max(0.15, k)); }
        else if (kind === 'gas') gasFlame(c, G.ex, G.ey, Math.max(0.1, k));
        else {
          var rate = kind === 'glow' ? 16 : kind === 'sparks' ? 0 : kind === 'blue' ? 55 : 110;
          var n = rate * k * dt + Math.random();
          for (var i = 0; i < Math.floor(n); i++) flame(G.ex + (Math.random() - 0.5) * fp.w, G.ey + 4 * g.u, k);
          if (kind === 'sparks') { var ns = 70 * k * dt + Math.random(); for (var j = 0; j < Math.floor(ns); j++) spark(G.ex + (Math.random() - 0.5) * 14 * g.u, G.ey, k); }
          glowAt(c, G.ex, G.ey - 14 * g.u, (kind === 'sparks' ? 50 : 90) * g.u * Math.min(k, 2.2), kind === 'blue' ? 0.18 : 0.26, kind === 'blue');
        }
      }
      stepParts(dt);
      drawSmoke(c);
      drawParts(c);
      if (S.lit === false && S.f < 0.05 && smoke.length < 30 && S.lastOut && S.litT > 0 && Math.random() < dt * 6) puff(G.ex, G.ey, 1);
      // couverture, cloche, seau, allumette
      if (S.cover || (A && A.k === 'coverUp')) blanket(c, g, A && A.k === 'coverDown' ? A.t / 0.6 : A && A.k === 'coverUp' ? 1 - A.t / 0.5 : 1);
      if (S.cloche) {
        var dy = A && A.k === 'clocheDown' ? -(1 - ease(A.t / 0.6)) * g.h * 0.6 : A && A.k === 'clocheUp' ? -ease(A.t / 0.6) * g.h * 0.6 : 0;
        var yt = cloche(c, g, dy, 1);
        if (!dy) label(c, g.fx, yt - 16 * g.u, 'Dioxygène : ' + Math.round(S.o2) + ' %', Math.max(12, Math.round(13 * g.u)), S.o2 > 17 ? '#2E7D4F' : S.o2 > O2_MIN ? '#B86A0C' : '#B3261E');
      }
      if (A && A.k === 'eau') bucket(c, g, A.t / 1.1);
      if (A && A.k === 'match') matchDraw(c, g, A.t);
      syncUI();
    }

    /* ---------- Boutons, triangle et équation sous la scène ---------- */
    function triState() {
      var Fu = F(), comb = !!(S.fuel && !S.removed && !(S.fuel === 'gaz' && !S.valve) && !(Fu && Fu.gain && S.p >= 1) && !(Fu && !Fu.gain && !Fu.endless && S.burned >= Fu.m0 * 0.92));
      var oxy = !S.cover && !(S.cloche && S.o2 < O2_MIN);
      var heat = S.lit || !!(S.anim && S.anim.k === 'match' && S.anim.t > 0.3 && S.anim.t < 1.1);
      return { fuel: comb ? 1 : 0, oxy: oxy ? 1 : 0, heat: heat ? 1 : 0, fire: S.lit && S.f > 0.15 ? 1 : 0 };
    }
    function syncUI() {
      var tr = triState(), key = S.tools.join(',') + '|' + S.fuel + S.cloche + S.o2flow + S.cover + S.valve + S.removed + busy() + '|' + tr.fuel + tr.oxy + tr.heat + tr.fire + '|' + opts.tri + opts.eq;
      if (key === uiKey) return;
      uiKey = key;
      toolsEl.innerHTML = S.tools.map(function (a) {
        return '<button type="button" class="cb-tool cb-tool--' + a + (a === 'cloche' && S.cloche || a === 'o2' && S.o2flow || a === 'cover' && S.cover ? ' is-on' : '') + '" data-act="' + a + '"' + (busy() ? ' disabled' : '') + '>' + TOOLS[a](S) + '</button>';
      }).join('');
      triEl.hidden = !opts.tri;
      if (opts.tri) triEl.innerHTML = triSVG(tr) + '<p class="cb-tri__cap">Le triangle du feu</p>';
      eqEl.hidden = !(opts.eq && S.fuel);
      if (opts.eq && S.fuel) eqEl.innerHTML = '<p class="cb-eq__h">La combustion ' + DE[S.fuel] + '</p>' + eqHTML(S.fuel);
    }
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (b && !b.disabled) act(b.getAttribute('data-act'));
    });

    /* ---------- Choix du combustible (labo) ---------- */
    function pickFuel() {
      window.Pop.open('<h2 class="eq-catalog-title">Choisis un combustible</h2><div class="rl-cards cb-cards">' + LAB_FUELS.map(function (k) {
        return '<button type="button" class="rl-card cb-card' + (k === S.fuel ? ' on' : '') + '" data-pop="fuel" data-k="' + k + '"><img class="rl-ico" src="' + fuelIcon(k) + '" alt="">' +
          '<span><b>' + FUELS[k].nom + '</b><small>' + (k === 'gaz' ? 'méthane' : FUELS[k].eqW[0]) + '</small></span></button>';
      }).join('') + '</div><div class="ex-actions"><button type="button" class="btn-secondary" data-pop="close">Fermer</button></div>', function (a, b) {
        if (a !== 'fuel') return;
        window.Pop.close();
        fresh({ fuel: b.getAttribute('data-k'), scale: true, tools: S.tools });
        hint('Approche une allumette pour l\'allumer, puis essaie la cloche, le dioxygène pur ou les moyens d\'éteindre le feu.');
      });
    }

    fresh({});
    anim(screenId, frame);
    api.reset = function (cfg) { fresh(cfg); };
    api.act = act;
    api.hint = hint;
    api.rekindle = function () { if (!S.fuel) return; S.removed = false; S.dx = 0; S.cover = false; S.wet = false; S.valve = true; S.cloche = false; S.closed = false; S.lit = true; S.f = 0.6; S.anim = null; };
    api.opts = opts;
    api.state = function () {
      return { fuel: S.fuel, lit: S.lit, f: S.f, o2: S.o2, o2flow: S.o2flow, cloche: S.cloche, closed: S.closed, cover: S.cover, wet: S.wet, removed: S.removed, valve: S.valve,
        events: S.events.slice(), lastOut: S.lastOut, m: mass(), dm: mass() - S.mStart, litT: S.litT, litClosedT: S.litClosedT, outClosed: S.outClosed, busy: busy(), tri: triState() };
    };
    return api;
  }

  /* =====================================================================
     LEÇON 1 : LE TRIANGLE DU FEU (écran screen-cb1)
     ===================================================================== */
  var S1 = null;
  function sc1() { if (!S1) S1 = Scene('cb1-scene', 'screen-cb1', { tri: true }); return S1; }
  function triMode(on) { var s = $('screen-cb1'); if (s) s.classList.toggle('cb-trimode', !!on); }
  var L1 = {
    start: function () { triMode(false); Tri.quit(); sc1().reset({ fuel: 'bougie', tools: ['match'] }); },
    candle: function () { sc1().reset({ fuel: 'bougie', tools: ['match'], hint: 'Clique sur « Allumette » pour approcher une allumette de la bougie.' }); },
    cloche: function () { sc1().reset({ fuel: 'bougie', lit: true, tools: ['cloche', 'match'], hint: 'Pose la cloche en verre sur la bougie allumée, et regarde le dioxygène.' }); },
    oxy: function () { sc1().reset({ fuel: 'charbon', tools: ['match', 'o2'], hint: 'Allume le charbon de bois, puis ouvre le robinet de dioxygène pur.' }); },
    state: function () { return sc1().state(); }
  };

  /* =====================================================================
     LEÇON 3 : LUTTER CONTRE LE FEU (écran screen-cb3), entraînement et Challenge « Éteindre un feu »
     ===================================================================== */
  var S3 = null;
  function sc3() { if (!S3) S3 = Scene('cb3-scene', 'screen-cb3', { tri: true }); return S3; }
  var WANT = { eau: 'de chaleur', cover: 'de comburant (l\'air)', remove: 'de combustible' };
  var WHAT = { eau: 'la chaleur', cover: 'le comburant (l\'air)', remove: 'le combustible' };
  var SCEN = {
    bois: { fuel: 'bois', name: 'un feu de bois', wants: ['eau', 'cover', 'remove'] },
    papier: { fuel: 'papier', name: 'une corbeille de papiers en feu', wants: ['eau', 'cover'] },
    charbon: { fuel: 'charbon', name: 'un barbecue au charbon de bois', wants: ['eau', 'cover'] },
    gaz: { fuel: 'gaz', name: 'une fuite de gaz enflammée sur un brûleur', wants: ['cover', 'remove'] },
    huile: { fuel: 'huile', name: 'un feu de casserole d\'huile', wants: ['cover'] }
  };
  var Fight = (function () {
    var cur = null;
    function setup(sk, want, mode, h) {
      var sc = SCEN[sk], S = sc3();
      cur = { sk: sk, want: want, mode: mode, h: h || {}, ok: false, fails: 0 };
      S.reset({ fuel: sc.fuel, lit: true, endless: true, tools: ['eau', 'cover', 'remove'],
        hint: sk === 'huile' ? 'Éteins ce feu <b>sans danger</b>.' : 'Éteins le feu en le privant <b>' + WANT[want] + '</b>.' });
      S.onOut = function (m) {
        if (!cur || cur.ok || m === 'o2' || m === 'burnt') return;
        if (sk === 'huile' ? m === 'cover' : m === want) {
          cur.ok = true;
          S.hint((sk === 'huile' ? 'Bravo : le couvercle étouffe le feu, privé de comburant. Il faut aussi couper la plaque.' : 'Bravo : tu as privé le feu ' + WANT[want] + '.'), 'ok');
          confetti(document.querySelector('#cb3-scene .cb-stage'));
          if (cur.h.onSolved) cur.h.onSolved();
          showNext();
        } else {
          fail('Le feu s\'est éteint, mais tu l\'as privé ' + WANT[m] + ', pas ' + WANT[want] + '. Il repart : recommence !');
          setTimeout(function () { if (cur && !cur.ok) S.rekindle(); }, 1500);
        }
      };
      S.onEvent = function (e) {
        if (!cur || cur.ok) return;
        if (e === 'flare' || e === 'eau-gaz' || e === 'remove-no') fail(null);
      };
      showNext(true);
      var q = $('cb3-q');
      if (q) { q.hidden = mode === 'lesson' || mode === 'chal'; q.innerHTML = 'Voici ' + SCEN[sk].name + '. ' + (sk === 'huile' ? 'Éteins-le <b>sans danger</b>.' : 'Éteins-le en le privant <b>' + WANT[want] + '</b>.') + (mode === 'drill' ? ' <small class="rh-score" id="cb3-score"></small>' : ''); }
      score();
    }
    function fail(msg) {
      cur.fails++;
      if (msg) sc3().hint(msg, 'bad');
      if (cur.h.onFail) cur.h.onFail();
    }
    var tot = { ok: 0, n: 0 };
    function score() { var s = $('cb3-score'); if (s) s.textContent = tot.n ? 'Feux éteints du premier coup : ' + tot.ok + ' / ' + tot.n : ''; }
    function showNext(hide) {
      var b = $('cb3-next');
      if (!b) return;
      if (hide || !cur || cur.mode !== 'drill') { b.hidden = true; return; }
      tot.n++; if (!cur.fails) tot.ok++;
      score();
      b.hidden = false;
    }
    function drill() {
      tot = { ok: 0, n: 0 };
      next();
    }
    function next() {
      var keys = Object.keys(SCEN), sk = pick(keys), want = pick(SCEN[sk].wants);
      if (cur && cur.sk === sk && keys.length > 1) sk = pick(keys.filter(function (k) { return k !== cur.sk; }));
      want = pick(SCEN[sk].wants);
      setup(sk, want, 'drill');
    }
    function ask(h) {
      var keys = Object.keys(SCEN), sk = pick(keys), want = pick(SCEN[sk].wants);
      setup(sk, want, 'chal', h);
      return sk === 'huile' ? 'Voici ' + SCEN[sk].name + ' : éteins-le <b>sans danger</b>.' : 'Voici ' + SCEN[sk].name + ' : éteins-le en le privant <b>' + WANT[want] + '</b>.';
    }
    function quit() { cur = null; if (S3) { S3.onOut = null; S3.onEvent = null; } var b = $('cb3-next'); if (b) b.hidden = true; var q = $('cb3-q'); if (q) q.hidden = true; }
    function lesson(sk, want) { setup(sk, want, 'lesson'); }
    return { setup: setup, drill: drill, next: next, ask: ask, quit: quit, lesson: lesson, state: function () { return { ok: !!(cur && cur.ok), sk: cur && cur.sk, want: cur && cur.want, fails: cur ? cur.fails : 0 }; } };
  })();
  var L3 = {
    start: function () { Fight.quit(); sc3().reset({ fuel: 'bois', lit: true, endless: true, tools: ['eau', 'cover', 'remove'] }); },
    fire: function (sk, want) { Fight.lesson(sk, want); },
    state: function () { var s = sc3().state(); s.ok = Fight.state().ok; s.fails = Fight.state().fails; return s; }
  };

  /* =====================================================================
     LEÇON 4 : LA MASSE ET LA COMBUSTION (écran screen-cb4)
     ===================================================================== */
  var S4 = null;
  function sc4() { if (!S4) S4 = Scene('cb4-scene', 'screen-cb4', {}); return S4; }
  var L4 = {
    start: function () { sc4().reset({ fuel: 'bougie', scale: true, tools: ['match'] }); },
    candle: function () { sc4().reset({ fuel: 'bougie', scale: true, tools: ['match'], hint: 'Le temps est accéléré : la bougie fond bien plus vite qu\'en vrai.' }); },
    iron: function () { sc4().reset({ fuel: 'fer', scale: true, tools: ['match'], hint: 'La paille de fer est faite de fils de fer très fins.' }); },
    closed: function () { sc4().reset({ fuel: 'fer', scale: true, tools: ['match', 'cloche'], hint: 'Allume la paille de fer, puis pose aussitôt la cloche : elle ferme le récipient, rien ne peut entrer ni sortir.' }); },
    state: function () { return sc4().state(); }
  };

  /* =====================================================================
     PAILLASSE « COMBUSTION » DU LABORATOIRE (écran screen-cblab)
     ===================================================================== */
  var SL = null;
  function scL() { if (!SL) SL = Scene('cbl-scene', 'screen-cblab', { lab: true, tri: true, eq: true }); return SL; }
  var Lab = {
    start: function () {
      scL().reset({ fuel: 'bougie', scale: true, tools: ['match', 'cloche', 'o2', 'eau', 'cover', 'remove'],
        hint: 'Choisis un combustible, allume-le, puis étouffe-le, éteins-le ou nourris-le de dioxygène. La balance pèse tout ce qui est posé dessus.' });
    },
    state: function () { return scL().state(); },
    act: function (a) { scL().act(a); },
    reset: function (cfg) { scL().reset(cfg); }
  };

  /* =====================================================================
     LE RÉACTEUR : modèles moléculaires et équation de combustion (écran screen-cb2)
     ===================================================================== */
  function D(atoms, bonds) { return { a: atoms.map(function (x) { return { e: x[0], x: x[1], y: x[2] }; }), b: bonds }; }
  // Chaîne carbonée (propane, butane, éthane, éthanol) : les H au-dessus, en dessous et aux bouts
  function chain(n, oh) {
    var heavy = [], i, a = [], b = [], len = n + (oh ? 1 : 0);
    for (i = 0; i < len; i++) { a.push([i < n ? 'C' : 'O', (i - (len - 1) / 2) * 1.05, 0]); if (i) b.push([i - 1, i]); heavy.push(i); }
    function H(p, dx, dy) { a.push(['H', a[p][1] + dx, a[p][2] + dy]); b.push([p, a.length - 1]); }
    for (i = 0; i < n; i++) { H(i, 0, -0.85); H(i, 0, 0.85); }
    H(0, -0.85, 0);
    if (oh) H(n, 0.8, -0.45); else H(n - 1, 0.85, 0);
    return D(a, b);
  }
  var MDEF = {
    O2: D([['O', -0.5, 0], ['O', 0.5, 0]], [[0, 1]]),
    H2: D([['H', -0.36, 0], ['H', 0.36, 0]], [[0, 1]]),
    H2O: D([['O', 0, -0.22], ['H', -0.74, 0.38], ['H', 0.74, 0.38]], [[0, 1], [0, 2]]),
    CO2: D([['O', -1, 0], ['C', 0, 0], ['O', 1, 0]], [[0, 1], [1, 2]]),
    CO: D([['C', -0.5, 0], ['O', 0.5, 0]], [[0, 1]]),
    C: D([['C', 0, 0]], []),
    CH4: D([['C', 0, 0], ['H', 0, -0.88], ['H', 0.88, 0], ['H', 0, 0.88], ['H', -0.88, 0]], [[0, 1], [0, 2], [0, 3], [0, 4]]),
    Mg: D([['Mg', 0, 0]], []),
    MgO: D([['Mg', -0.55, 0], ['O', 0.55, 0]], [[0, 1]]),
    Fe: D([['Fe', 0, 0]], []),
    Fe3O4: D([['Fe', -1.05, 0], ['Fe', 0, 0], ['Fe', 1.05, 0], ['O', -0.52, -0.78], ['O', 0.52, -0.78], ['O', -0.52, 0.78], ['O', 0.52, 0.78]],
      [[0, 3], [0, 5], [1, 3], [1, 4], [1, 5], [1, 6], [2, 4], [2, 6]]),
    C2H6: chain(2), C3H8: chain(3), C4H10: chain(4), C2H6O: chain(2, true)
  };
  var RAD = { H: 0.27, C: 0.36, O: 0.36, Mg: 0.42, Fe: 0.42 };
  var COLS = { Fe: '#B07A4E' };
  function atomCol(e) { if (COLS[e]) return COLS[e]; var u = window.Units && window.Units.getBySymbol(e); return u ? u.color : '#999'; }
  var NAMES = { CH4: 'méthane', O2: 'dioxygène', CO2: 'dioxyde de carbone', H2O: 'eau', H2: 'dihydrogène', CO: 'monoxyde de carbone', C: 'carbone',
    Mg: 'magnésium', MgO: 'oxyde de magnésium', Fe: 'fer', Fe3O4: 'oxyde de fer', C3H8: 'propane', C4H10: 'butane', C2H6O: 'éthanol', C2H6: 'éthane' };
  // Équations de combustion : r et p = [formule, coefficient attendu] ; lvl 1 (niveau 4e), 2 (carburants, niveau 3e)
  var EQS = [
    { k: 'ch4', lvl: 1, r: [['CH4', 1], ['O2', 2]], p: [['CO2', 1], ['H2O', 2]], txt: 'La combustion du <b>méthane</b> (le gaz de ville)' },
    { k: 'h2', lvl: 1, r: [['H2', 2], ['O2', 1]], p: [['H2O', 2]], txt: 'La combustion du <b>dihydrogène</b> : un moteur qui ne rejette que de l\'eau' },
    { k: 'c', lvl: 1, r: [['C', 1], ['O2', 1]], p: [['CO2', 1]], txt: 'La combustion du <b>carbone</b> (charbon de bois)', lesson: 1 },
    { k: 'cinc', lvl: 1, r: [['C', 2], ['O2', 1]], p: [['CO', 2]], txt: 'La combustion <b>incomplète</b> du carbone (pas assez de dioxygène) : elle produit du monoxyde de carbone, un gaz toxique' },
    { k: 'co', lvl: 1, r: [['CO', 2], ['O2', 1]], p: [['CO2', 2]], txt: 'La combustion du <b>monoxyde de carbone</b>' },
    { k: 'mg', lvl: 1, r: [['Mg', 2], ['O2', 1]], p: [['MgO', 2]], txt: 'La combustion du <b>magnésium</b> : une lumière blanche éblouissante' },
    { k: 'c3h8', lvl: 2, r: [['C3H8', 1], ['O2', 5]], p: [['CO2', 3], ['H2O', 4]], txt: 'La combustion du <b>propane</b> (bouteille de camping)' },
    { k: 'eth', lvl: 2, r: [['C2H6O', 1], ['O2', 3]], p: [['CO2', 2], ['H2O', 3]], txt: 'La combustion de l\'<b>éthanol</b> (alcool à brûler)' },
    { k: 'c2h6', lvl: 2, r: [['C2H6', 2], ['O2', 7]], p: [['CO2', 4], ['H2O', 6]], txt: 'La combustion de l\'<b>éthane</b>' },
    { k: 'c4h10', lvl: 2, r: [['C4H10', 2], ['O2', 13]], p: [['CO2', 8], ['H2O', 10]], txt: 'La combustion du <b>butane</b> (gaz des briquets)' },
    { k: 'fe', lvl: 2, r: [['Fe', 3], ['O2', 2]], p: [['Fe3O4', 1]], txt: 'La combustion du <b>fer</b> (paille de fer)' }
  ];
  function eqByKey(k) { return EQS.filter(function (e) { return e.k === k; })[0]; }
  function eqText(e, coefs) {
    var sp = e.r.concat(e.p), i = 0;
    function side(list) { return list.map(function (x) { var cf = coefs ? coefs[i++] : x[1]; return (cf > 1 ? cf + ' ' : '') + sub(x[0]); }).join(' + '); }
    return side(e.r) + ' → ' + side(e.p);
  }

  var Rx = (function () {
    var built = false, E = null, coefs = [], phase = 'edit', at = 0, mode = 'lesson', h = {}, flying = null, tot = { ok: 0, n: 0 }, fails = 0;
    function species() { return E.r.map(function (x, i) { return { f: x[0], c: coefs[i], r: true, i: i }; }).concat(E.p.map(function (x, j) { return { f: x[0], c: coefs[E.r.length + j], r: false, i: E.r.length + j }; })); }
    function counts() {
      var L = {}, R = {};
      species().forEach(function (s) {
        MDEF[s.f].a.forEach(function (a) { var T = s.r ? L : R; T[a.e] = (T[a.e] || 0) + s.c; });
      });
      return { L: L, R: R };
    }
    function balanced() { var c = counts(); return Object.keys(c.L).concat(Object.keys(c.R)).every(function (k) { return c.L[k] === c.R[k]; }); }
    function gcd(a, b) { while (b) { var t2 = a % b; a = b; b = t2; } return a; }
    function minimal() { return coefs.reduce(gcd, 0) === 1; }
    function build() {
      if (built) return;
      built = true;
      $('cb2-host').innerHTML =
        '<p class="rh-hint rh-q" id="rx-q" hidden></p>' +
        '<div class="mv-stage cb-rx-stage"><canvas class="mv-cv" id="rx-cv"></canvas></div>' +
        '<div class="rx-eq" id="rx-eq"></div><div class="rx-count" id="rx-count"></div>' +
        '<p class="ex-feedback" id="rx-msg"></p>' +
        '<div class="ex-actions"><button type="button" class="btn-primary" id="rx-go">Faire réagir</button>' +
        '<button type="button" class="btn-primary" id="rx-next" hidden>Équation suivante</button></div>';
      $('rx-eq').addEventListener('click', function (e) {
        var b = e.target.closest('[data-d]');
        if (!b || phase !== 'edit') return;
        var i = +b.getAttribute('data-i');
        coefs[i] = clamp(coefs[i] + +b.getAttribute('data-d'), 1, 15);
        msg('');
        render();
      });
      $('rx-go').addEventListener('click', react);
      $('rx-next').addEventListener('click', function () { drillNext(); });
      anim('screen-cb2', frame);
    }
    function msg(t2, kind) { var m = $('rx-msg'); m.innerHTML = t2 || ''; m.className = 'ex-feedback' + (kind ? ' ' + kind : ''); }
    function render() {
      var sp = species(), html = '', cnt = counts();
      sp.forEach(function (s, n) {
        if (n === E.r.length) html += '<span class="rx-op rx-op--arrow">→</span>';
        else if (n) html += '<span class="rx-op">+</span>';
        var tag = s.r ? (s.f === 'O2' ? '<span class="rx-tag rx-tag--oxy">comburant</span>' : '<span class="rx-tag rx-tag--fuel">combustible</span>') : '<span class="rx-tag">produit</span>';
        html += '<div class="rx-sp"><div class="rx-step"><button type="button" data-i="' + s.i + '" data-d="-1" aria-label="Diminuer"' + (phase !== 'edit' || s.c <= 1 ? ' disabled' : '') + '>−</button>' +
          '<span class="rx-coef' + (s.c === 1 ? ' rx-coef--one' : '') + '">' + s.c + '</span>' +
          '<button type="button" data-i="' + s.i + '" data-d="1" aria-label="Augmenter"' + (phase !== 'edit' || s.c >= 15 ? ' disabled' : '') + '>+</button></div>' +
          '<div class="rx-f">' + sub(s.f) + '</div><div class="rx-n">' + NAMES[s.f] + '</div>' + tag + '</div>';
      });
      $('rx-eq').innerHTML = html;
      var els = [];
      sp.forEach(function (s) { MDEF[s.f].a.forEach(function (a) { if (els.indexOf(a.e) < 0) els.push(a.e); }); });
      $('rx-count').innerHTML = '<span class="rx-count__h">Atomes :</span>' + els.map(function (e) {
        var l = cnt.L[e] || 0, r = cnt.R[e] || 0;
        return '<span class="rx-chip ' + (l === r ? 'is-ok' : 'is-bad') + '"><b style="--ac:' + atomCol(e) + '">' + e + '</b> ' + l + ' <i>|</i> ' + r + '</span>';
      }).join('') + '<span class="rx-count__legend">réactifs | produits</span>';
      $('rx-go').hidden = phase !== 'edit';
    }
    // Disposition des molécules : une colonne par substance, les molécules en grille ; la même échelle partout
    function layout(w, h2) {
      var n = w < 520, sp = species(), pad = 10, zones = [];
      var R = sp.filter(function (s) { return s.r; }), P = sp.filter(function (s) { return !s.r; });
      function zone(list, x0, y0, x1, y1) {
        var cw = (x1 - x0) / list.length;
        list.forEach(function (s, i) { zones.push({ s: s, x0: x0 + i * cw, x1: x0 + (i + 1) * cw, y0: y0, y1: y1 }); });
      }
      var top = 26;
      if (n) { zone(R, pad, top, w - pad, h2 / 2 - 14); zone(P, pad, h2 / 2 + top - 6, w - pad, h2 - pad); }
      else { zone(R, pad, top, w / 2 - 26, h2 - pad); zone(P, w / 2 + 26, top, w - pad, h2 - pad); }
      var best = 99;
      zones.forEach(function (z) {
        var d = MDEF[z.s.f], bb = bbox(d), mw = bb.w + 0.55, mh = bb.h + 0.55, c = z.s.c, s = 0;
        for (var cols = 1; cols <= c; cols++) {
          var rows = Math.ceil(c / cols), sc = Math.min((z.x1 - z.x0) / (cols * mw), (z.y1 - z.y0) / (rows * mh));
          if (sc > s) { s = sc; z.cols = cols; }
        }
        best = Math.min(best, s);
      });
      var S = Math.min(best, 30), mols = [];
      zones.forEach(function (z) {
        var d = MDEF[z.s.f], bb = bbox(d), mw = (bb.w + 0.55) * S, mh = (bb.h + 0.55) * S, c = z.s.c, cols = 1, s2 = 0;
        for (var cc = 1; cc <= c; cc++) { var rows2 = Math.ceil(c / cc), sc2 = Math.min((z.x1 - z.x0) / (cc * mw), (z.y1 - z.y0) / (rows2 * mh)); if (sc2 > s2) { s2 = sc2; cols = cc; } }
        var rows = Math.ceil(c / cols), gx = (z.x0 + z.x1) / 2 - cols * mw / 2, gy = (z.y0 + z.y1) / 2 - rows * mh / 2;
        for (var m = 0; m < c; m++) {
          var cx = gx + (m % cols + 0.5) * mw, cy = gy + (Math.floor(m / cols) + 0.5) * mh, ox = (bb.x0 + bb.x1) / 2, oy = (bb.y0 + bb.y1) / 2;
          mols.push({ r: z.s.r, f: z.s.f, b: d.b, a: d.a.map(function (a) { return { e: a.e, x: cx + (a.x - ox) * S, y: cy + (a.y - oy) * S }; }) });
        }
      });
      return { S: S, mols: mols, n: n };
    }
    function bbox(d) {
      var x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      d.a.forEach(function (a) { var r = RAD[a.e] || 0.4; x0 = Math.min(x0, a.x - r); x1 = Math.max(x1, a.x + r); y0 = Math.min(y0, a.y - r); y1 = Math.max(y1, a.y + r); });
      return { x0: x0, x1: x1, y0: y0, y1: y1, w: x1 - x0, h: y1 - y0 };
    }
    function atom(c, x, y, e, S, alpha) {
      var r = (RAD[e] || 0.4) * S, col = atomCol(e);
      c.globalAlpha = alpha;
      var gr = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.25, col); gr.addColorStop(1, shade(col));
      c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(40,40,40,.35)'; c.lineWidth = 1; c.stroke();
      c.globalAlpha = 1;
    }
    function shade(hex) {
      var n2 = parseInt(hex.slice(1), 16), r = (n2 >> 16) & 255, g = (n2 >> 8) & 255, b = n2 & 255;
      return 'rgb(' + Math.round(r * 0.6) + ',' + Math.round(g * 0.6) + ',' + Math.round(b * 0.6) + ')';
    }
    function bonds(c, m, S, alpha) {
      if (alpha <= 0) return;
      c.strokeStyle = 'rgba(110,116,122,' + alpha + ')'; c.lineWidth = Math.max(2, S * 0.16); c.lineCap = 'round';
      m.b.forEach(function (p) { c.beginPath(); c.moveTo(m.a[p[0]].x, m.a[p[0]].y); c.lineTo(m.a[p[1]].x, m.a[p[1]].y); c.stroke(); });
    }
    function frame(dt) {
      if (!E) return;
      var Fx = fit($('rx-cv')), c = Fx.c, w = Fx.w, h2 = Fx.h, L = layout(w, h2);
      var gr = c.createLinearGradient(0, 0, 0, h2);
      gr.addColorStop(0, '#FFFAF2'); gr.addColorStop(1, '#F6E7D3');
      c.fillStyle = gr; c.fillRect(0, 0, w, h2);
      var fs = Math.max(12, Math.round(w / 46));
      c.font = '800 ' + fs + 'px Nunito, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#8A5A2B';
      if (L.n) { c.fillText('Réactifs', w / 2, 18); c.fillText('Produits', w / 2, h2 / 2 + 12); c.fillText('↓', w - 18, h2 / 2 + 4); }
      else {
        c.fillText('Réactifs (état initial)', w / 4, 18); c.fillText('Produits (état final)', w * 0.75, 18);
        c.fillStyle = '#C8661B'; c.font = '900 ' + Math.round(fs * 2) + 'px Nunito, sans-serif'; c.fillText('→', w / 2, h2 / 2 + fs * 0.6);
      }
      var R = L.mols.filter(function (m) { return m.r; }), P = L.mols.filter(function (m) { return !m.r; });
      if (phase === 'anim' && flying) {
        at += dt;
        var k = clamp(at / 1.9, 0, 1), e = ease(clamp((k - 0.12) / 0.76, 0, 1));
        R.forEach(function (m) { bonds(c, m, L.S, clamp(1 - k * 5, 0, 1)); });
        P.forEach(function (m) { bonds(c, m, L.S, clamp((k - 0.85) / 0.15, 0, 1)); });
        flying.forEach(function (p) {
          var x = lerp(p.a.x, p.b.x, e), y = lerp(p.a.y, p.b.y, e) - Math.sin(e * Math.PI) * 26 * (L.n ? 0.6 : 1) * (0.6 + p.j);
          atom(c, x, y, p.e, L.S, 1);
        });
        if (k >= 1) { phase = 'done'; flying = null; done(); }
        return;
      }
      if (phase === 'done') { P.forEach(function (m) { bonds(c, m, L.S, 1); m.a.forEach(function (a) { atom(c, a.x, a.y, a.e, L.S, 1); }); }); return; }
      R.forEach(function (m) { bonds(c, m, L.S, 1); m.a.forEach(function (a) { atom(c, a.x, a.y, a.e, L.S, 1); }); });
      P.forEach(function (m) { bonds(c, m, L.S, 0.25); m.a.forEach(function (a) { atom(c, a.x, a.y, a.e, L.S, 0.28); }); });
    }
    function react() {
      if (phase !== 'edit') return;
      if (!balanced()) {
        var cnt = counts(), miss = [];
        Object.keys(cnt.L).forEach(function (e) {
          var l = cnt.L[e] || 0, r = cnt.R[e] || 0;
          if (l < r) miss.push('il manque ' + (r - l) + ' atome' + (r - l > 1 ? 's' : '') + ' ' + (e === 'O' || e === 'H' ? (e === 'O' ? 'd\'oxygène' : 'd\'hydrogène') : 'de ' + nameOf(e)) + ' dans les réactifs');
          if (l > r) miss.push('il manque ' + (l - r) + ' atome' + (l - r > 1 ? 's' : '') + ' ' + (e === 'O' || e === 'H' ? (e === 'O' ? 'd\'oxygène' : 'd\'hydrogène') : 'de ' + nameOf(e)) + ' dans les produits');
        });
        msg('Impossible : ' + miss.join(', ') + '. Les atomes doivent être les mêmes des deux côtés.', 'error');
        shake($('rx-count')); fails++;
        if (h.onFail) h.onFail();
        return;
      }
      if (!minimal()) { msg('Les atomes sont bien équilibrés, mais utilise les plus petits coefficients possibles.', 'error'); fails++; if (h.onFail) h.onFail(); return; }
      var Fx = $('rx-cv').getBoundingClientRect(), L = layout(Math.round(Fx.width), Math.round(Fx.height));
      var ra = [], pa = [];
      L.mols.forEach(function (m) { m.a.forEach(function (a) { (m.r ? ra : pa).push({ e: a.e, x: a.x, y: a.y }); }); });
      var byE = {};
      pa.forEach(function (a) { (byE[a.e] = byE[a.e] || []).push(a); });
      Object.keys(byE).forEach(function (e) { byE[e].sort(function (p, q) { return p.x - q.x || p.y - q.y; }); });
      var rs = ra.slice().sort(function (p, q) { return p.x - q.x || p.y - q.y; }), used = {};
      flying = rs.map(function (a, i) { used[a.e] = (used[a.e] || 0); return { e: a.e, a: a, b: byE[a.e][used[a.e]++], j: hash(i) }; });
      phase = 'anim'; at = 0;
      msg('');
      render();
    }
    function nameOf(e) { var u = window.Units && window.Units.getBySymbol(e); return u ? u.name.toLowerCase() : e; }
    function done() {
      render();
      msg(mode === 'lesson' ? 'Les atomes des réactifs se sont <b>réarrangés</b> : on retrouve exactement les mêmes atomes dans les produits.' : 'Bravo, l\'équation est équilibrée !', 'success');
      confetti($('rx-msg'));
      if (mode === 'drill') { tot.n++; if (!fails) tot.ok++; $('rx-next').hidden = false; score(); }
      if (h.onSolved) h.onSolved();
    }
    function score() { var s = $('rx-score'); if (s) s.textContent = tot.n ? 'Équilibrées du premier coup : ' + tot.ok + ' / ' + tot.n : ''; }
    function load(e, m, hooks) {
      build();
      E = e; mode = m; h = hooks || {}; fails = 0;
      coefs = e.r.concat(e.p).map(function () { return 1; });
      phase = 'edit'; flying = null;
      msg('');
      $('rx-next').hidden = true;
      var q = $('rx-q');
      q.hidden = m === 'chal';
      q.innerHTML = e.txt + '. Règle les coefficients pour équilibrer l\'équation, puis fais réagir.' + (m === 'drill' ? ' <small class="rh-score" id="rx-score"></small>' : '');
      score();
      render();
    }
    function drillNext() {
      var pool = EQS.filter(function (x) { return !x.lesson && (!E || x.k !== E.k); });
      load(pick(pool), 'drill');
    }
    return {
      lesson: function (k) { load(eqByKey(k), 'lesson'); },
      drill: function () { tot = { ok: 0, n: 0 }; E = null; drillNext(); },
      ask: function (lvl, hooks) {
        var e = pick(EQS.filter(function (x) { return x.lvl === lvl && !x.lesson; }));
        load(e, 'chal', hooks);
        return e.txt;
      },
      quit: function () { h = {}; },
      state: function () { return { key: E && E.k, coefs: coefs.slice(), balanced: E ? balanced() : false, reacted: phase === 'done', phase: phase }; },
      set: function (arr) { if (phase === 'edit') { coefs = arr.slice(); render(); } },
      react: react
    };
  })();
  var L2 = {
    start: function () { Rx.lesson('ch4'); },
    eq: function (k) { Rx.lesson(k); },
    state: function () { return Rx.state(); }
  };

  /* =====================================================================
     LE TRIANGLE D'UNE SITUATION : combustible, comburant, source de chaleur (écran screen-cb1)
     ===================================================================== */
  var SITU = [
    { t: 'Un <b>barbecue</b> : on allume le charbon de bois avec une allumette, à l\'air libre.', fuel: 'le charbon de bois', oxy: 'le dioxygène de l\'air', heat: 'la flamme de l\'allumette', x: 'la grille du barbecue' },
    { t: 'Une <b>gazinière</b> : le gaz de ville sort du brûleur et l\'allumeur fait une étincelle.', fuel: 'le gaz de ville (méthane)', oxy: 'le dioxygène de l\'air', heat: 'l\'étincelle de l\'allumeur', x: 'la casserole' },
    { t: 'Une <b>bougie d\'anniversaire</b> qu\'on allume avec un briquet.', fuel: 'la cire de la bougie', oxy: 'le dioxygène de l\'air', heat: 'la flamme du briquet', x: 'le gâteau' },
    { t: 'Un <b>moteur de voiture</b> : l\'essence brûle avec l\'air aspiré, grâce à l\'étincelle de la bougie d\'allumage.', fuel: 'l\'essence', oxy: 'le dioxygène de l\'air aspiré', heat: 'l\'étincelle de la bougie d\'allumage', x: 'le dioxyde de carbone' },
    { t: 'Le moteur d\'une <b>fusée</b> : du dihydrogène et du dioxygène liquide, enflammés par une étincelle.', fuel: 'le dihydrogène', oxy: 'le dioxygène liquide', heat: 'l\'étincelle', x: 'l\'eau' },
    { t: 'Un <b>feu de forêt</b> : la foudre tombe sur des arbres secs.', fuel: 'les arbres secs', oxy: 'le dioxygène de l\'air', heat: 'la foudre', x: 'la pluie' },
    { t: 'De la <b>paille de fer</b> qui brûle dans l\'air quand on la touche avec les bornes d\'une pile.', fuel: 'la paille de fer', oxy: 'le dioxygène de l\'air', heat: 'la pile qui chauffe les fils de fer', x: 'l\'eau' },
    { t: 'Un morceau de <b>charbon</b> chauffé au bec à gaz, puis plongé dans un flacon de dioxygène pur : il brille encore plus fort.', fuel: 'le charbon (carbone)', oxy: 'le dioxygène pur', heat: 'le bec à gaz qui l\'a chauffé', x: 'le flacon' },
    { t: 'Une <b>allumette</b> qu\'on frotte sur le grattoir de sa boîte.', fuel: 'le bois de l\'allumette', oxy: 'le dioxygène de l\'air', heat: 'le frottement sur le grattoir', x: 'la boîte d\'allumettes' },
    { t: 'Un <b>feu de cheminée</b> qu\'on démarre avec du papier enflammé.', fuel: 'les bûches de bois', oxy: 'le dioxygène de l\'air', heat: 'le papier enflammé', x: 'la fumée' }
  ];
  var ROLES = [['fuel', 'Combustible'], ['oxy', 'Comburant'], ['heat', 'Source de chaleur']];
  var Tri = (function () {
    var cur = null, mode = 'drill', h = {}, tot = { ok: 0, n: 0 }, last = -1;
    function load(m, hooks) {
      mode = m; h = hooks || {};
      triMode(true);
      var i; do { i = rnd(SITU.length); } while (i === last && SITU.length > 1);
      last = i;
      var s = SITU[i], items = shuffle([s.fuel, s.oxy, s.heat, s.x]);
      cur = { s: s, items: items, sel: {}, done: false, fails: 0 };
      var box = $('cb1-tri');
      box.innerHTML = '<p class="rh-hint rh-q cb-triq__q">' + s.t + (mode === 'drill' ? ' <small class="rh-score" id="cbt-score"></small>' : '') + '</p>' +
        '<div class="cb-triq__tri">' + triSVG({ fuel: 1, oxy: 1, heat: 1, fire: 1 }) + '</div>' +
        '<div class="cb-triq__rows">' + ROLES.map(function (r) {
          return '<div class="cb-triq__row" data-role="' + r[0] + '"><span class="cb-triq__lab cb-triq__lab--' + r[0] + '">' + r[1] + '</span><div class="cb-chips">' +
            items.map(function (it, j) { return '<button type="button" class="cb-chip" data-j="' + j + '">' + it + '</button>'; }).join('') + '</div></div>';
        }).join('') + '</div><p class="ex-feedback" id="cbt-msg"></p>' +
        '<div class="ex-actions"><button type="button" class="btn-primary" id="cbt-ok" disabled>Valider</button>' +
        '<button type="button" class="btn-primary" id="cbt-next" hidden>Situation suivante</button></div>';
      score();
    }
    function score() { var s = $('cbt-score'); if (s) s.textContent = tot.n ? 'Réussies du premier coup : ' + tot.ok + ' / ' + tot.n : ''; }
    function click(e) {
      if (!cur || cur.done) return;
      var b = e.target.closest('.cb-chip');
      if (b) {
        var row = b.closest('[data-role]'), role = row.getAttribute('data-role');
        cur.sel[role] = +b.getAttribute('data-j');
        row.querySelectorAll('.cb-chip').forEach(function (x) { x.classList.toggle('on', x === b); x.classList.remove('is-bad', 'is-ok'); });
        $('cbt-ok').disabled = ROLES.some(function (r) { return cur.sel[r[0]] === undefined; });
        $('cbt-msg').textContent = '';
        return;
      }
      if (e.target.id === 'cbt-ok') check();
      if (e.target.id === 'cbt-next') load('drill');
    }
    function check() {
      var all = true;
      ROLES.forEach(function (r) {
        var row = document.querySelector('#cb1-tri [data-role="' + r[0] + '"]'), j = cur.sel[r[0]], ok = cur.items[j] === cur.s[r[0]];
        var b = row.querySelector('[data-j="' + j + '"]');
        b.classList.toggle('is-ok', ok); b.classList.toggle('is-bad', !ok);
        if (!ok) all = false;
      });
      var m = $('cbt-msg');
      if (all) {
        cur.done = true;
        m.innerHTML = 'Bravo, le triangle du feu est complet !'; m.className = 'ex-feedback success';
        confetti($('cbt-ok'));
        $('cbt-ok').hidden = true;
        if (mode === 'drill') { tot.n++; if (!cur.fails) tot.ok++; score(); $('cbt-next').hidden = false; }
        if (h.onSolved) h.onSolved();
      } else {
        cur.fails++;
        m.innerHTML = 'Les réponses en rouge ne sont pas justes. Rappel : le <b>combustible</b> brûle, le <b>comburant</b> lui permet de brûler (souvent le dioxygène), la <b>source de chaleur</b> démarre la combustion.';
        m.className = 'ex-feedback error';
        if (h.onFail) h.onFail();
      }
    }
    document.addEventListener('DOMContentLoaded', function () {
      var b = $('cb1-tri'); if (b) b.addEventListener('click', click);
      var n = $('cb3-next'); if (n) n.addEventListener('click', function () { Fight.next(); });
    });
    return {
      drill: function () { tot = { ok: 0, n: 0 }; load('drill'); },
      ask: function (hooks) { load('chal', hooks); },
      quit: function () { h = {}; cur = null; triMode(false); },
      state: function () { return { done: !!(cur && cur.done) }; }
    };
  })();

  /* =====================================================================
     Images des fiches « À retenir »
     ===================================================================== */
  var memo = {
    tri: function () { return '<div class="cb-memo-tri">' + triSVG({ fuel: 1, oxy: 1, heat: 1, fire: 1 }, true) + '</div>'; },
    eq: function () {
      return '<p class="lesson-eq">CH₄ + 2 O₂ → CO₂ + 2 H₂O</p><p class="cb-memo-tags"><span class="rx-tag rx-tag--fuel">combustible</span> <span class="rx-tag rx-tag--oxy">comburant</span> → <span class="rx-tag">produits</span></p>';
    },
    fight: function () {
      return '<table class="cb-memo-table"><thead><tr><th>Technique</th><th>Élément supprimé</th></tr></thead><tbody>' +
        '<tr><td>Arroser avec de l\'eau</td><td style="color:' + TRI_COL.heat + '">la chaleur (l\'eau refroidit)</td></tr>' +
        '<tr><td>Couverture anti-feu, couvercle</td><td style="color:' + TRI_COL.oxy + '">le comburant (on étouffe le feu)</td></tr>' +
        '<tr><td>Fermer le gaz, pare-feu</td><td style="color:' + TRI_COL.fuel + '">le combustible (on retire ce qui peut brûler)</td></tr></tbody></table>';
    }
  };

  return {
    FUELS: FUELS, EQS: EQS, eqText: eqText, triSVG: triSVG, memo: memo,
    L1: L1, L2: L2, L3: L3, L4: L4, Lab: Lab, Rx: Rx, Tri: Tri, Fight: Fight
  };
})();
