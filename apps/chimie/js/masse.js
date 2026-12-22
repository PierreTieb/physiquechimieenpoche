// masse.js
// La masse volumique (module Les Bases de la Physique, 4e) : écrans des leçons, en bleu canard.
//   Masse.L1 : leçon « Plumes ou plomb ? » (la devinette sur la balance, puis équilibrer sable et eau)
//   Masse.L2 : leçon « Un litre de matière » (verser 1L, peser, comparer ; entraînement avec des couples tirés au hasard)
//   Masse.memo : images des fiches « À retenir »
// Chaque partie : start() remet à zéro, state() donne l'état lu par les consignes des leçons (js/lessons-data.js).
// La balance : une balance de Roberval en cuivre (plateaux posés sur deux tiges) ; son fléau penche du côté
// le plus lourd (angle > 0 : plateau de droite en bas), butée à ±MAXA.
window.Masse = (function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var TAU = Math.PI * 2, MAXA = 0.16;

  /* =====================================================================
     Outils communs
     ===================================================================== */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function shake(el) { if (!el) return; el.classList.remove('mv-shake'); void el.offsetWidth; el.classList.add('mv-shake'); }
  // 0.92 → « 0,92 » ; 2 → « 2 » ; 13.5 → « 13,5 »
  function nb(x) { return String(Math.round(x * 100) / 100).replace('.', ','); }
  // Tirages au hasard (Math.random : le Challenge le remplace par un tirage fixé pendant les duels)
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function confetti(el) {
    if (!window.Confetti || !$('confetti-canvas')) return;
    try { if (el) { var rc = el.getBoundingClientRect(); window.Confetti.burst($('confetti-canvas'), rc.left + rc.width / 2, rc.top + rc.height / 2); } else window.Confetti.burst($('confetti-canvas')); } catch (x) { /* décoratif */ }
  }
  // Les trois formules (fenêtre « Formules » des entraînements et du Challenge)
  function fracT(n, d) { return '<span class="rh-frac rh-frac--txt"><span class="rh-frac__n">' + n + '</span><span class="rh-frac__d">' + d + '</span></span>'; }
  function formulas() {
    window.Pop.open('<h2 class="eq-catalog-title">Les formules de la masse volumique</h2>' +
      '<p class="rh-rule">ρ = ' + fracT('m', 'V') + '</p><p class="rh-cap">pour calculer une masse volumique (en kg/L)</p>' +
      '<p class="rh-rule">m = ρ × V</p><p class="rh-cap">pour calculer une masse (en kg)</p>' +
      '<p class="rh-rule">V = ' + fracT('m', 'ρ') + '</p><p class="rh-cap">pour calculer un volume (en L)</p>' +
      '<div class="ex-actions"><button type="button" class="btn-primary" data-pop="close">Fermer</button></div>');
  }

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

  // Bouton « reste appuyé » : on() à l'appui, off() au relâchement (souris, doigt ou clavier) ; renvoie la fonction qui le relâche
  function holdBtn(el, on, off) {
    function up() { if (!el.classList.contains('is-on')) return; el.classList.remove('is-on'); off(); }
    el.addEventListener('pointerdown', function (e) {
      if (el.disabled) return;
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* ancien navigateur */ }
      el.classList.add('is-on'); on();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(function (t) { el.addEventListener(t, up); });
    el.addEventListener('keydown', function (e) {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); if (!el.disabled) { el.classList.add('is-on'); on(); } }
    });
    el.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') up(); });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.addEventListener('click', function (e) { e.preventDefault(); });
    return up;
  }

  /* =====================================================================
     Les matières (masse d'1L, en kg)
     Valeurs de la matière elle-même, sans l'air entre les grains : comme dans un vrai mélange, le sucre est plus
     dense que l'eau. Le sable est compté à 2 kg pour 1L, comme dans la leçon 1 (sable mouillé).
     ===================================================================== */
  var MATS = {
    eau:       { nom: 'Eau', de: 'd\'eau', du: 'de l\'eau', rho: 1, col: '#9FD3F2' },
    huile:     { nom: 'Huile', de: 'd\'huile', du: 'de l\'huile', rho: 0.92, col: '#F2D35E' },
    lait:      { nom: 'Lait', de: 'de lait', du: 'du lait', rho: 1.03, col: '#FBFAF4' },
    coca:      { nom: 'Coca', de: 'de coca', du: 'du coca', rho: 1.04, col: '#4A2416', bub: true },
    cocazero:  { nom: 'Coca zéro', de: 'de coca zéro', du: 'du coca zéro', rho: 1, col: '#3B1D12', bub: true },
    miel:      { nom: 'Miel', de: 'de miel', du: 'du miel', rho: 1.4, col: '#E5A01E' },
    sirop:     { nom: 'Sirop', de: 'de sirop', du: 'du sirop', rho: 1.3, col: '#D63A52' },
    eausalee:  { nom: 'Eau très salée', de: 'd\'eau très salée', du: 'de l\'eau très salée', rho: 1.2, col: '#C4E6F7' },
    alcool:    { nom: 'Alcool', de: 'd\'alcool', du: 'de l\'alcool', rho: 0.79, col: '#D6ECF6' },
    essence:   { nom: 'Essence', de: 'd\'essence', du: 'de l\'essence', rho: 0.75, col: '#F4E3A0' },
    glycerine: { nom: 'Glycérine', de: 'de glycérine', du: 'de la glycérine', rho: 1.26, col: '#CFC3EC' },
    acetone:   { nom: 'Acétone', de: 'd\'acétone', du: 'de l\'acétone', rho: 0.79, col: '#CFE9F6' },
    mercure:   { nom: 'Mercure', de: 'de mercure', du: 'du mercure', rho: 13.5, col: '#AEB7C0', metal: true },
    sable:     { nom: 'Sable', de: 'de sable', du: 'du sable', rho: 2, col: '#E2C285', dk: '#B9935A', lt: '#F4DFB0', grain: 1 },
    gravier:   { nom: 'Gravier', de: 'de gravier', du: 'du gravier', rho: 2.6, col: '#A39E97', dk: '#6F6A64', lt: '#CFCAC3', grain: 3 },
    sel:       { nom: 'Sel', de: 'de sel', du: 'du sel', rho: 2.17, col: '#F7F8FA', dk: '#C9D0D8', lt: '#FFFFFF', grain: 1 },
    terre:     { nom: 'Terre', de: 'de terre', du: 'de la terre', rho: 2.6, col: '#7A5236', dk: '#563621', lt: '#9A6E4E', grain: 1.5 },
    sucre:     { nom: 'Sucre', de: 'de sucre', du: 'du sucre', rho: 1.6, col: '#FAFAFA', dk: '#D8DDE3', lt: '#FFFFFF', grain: 1.3 },
    riz:       { nom: 'Riz', de: 'de riz', du: 'du riz', rho: 1.45, col: '#F5F0E0', dk: '#D6CDB2', lt: '#FFFFFF', grain: 2 },
    lentilles: { nom: 'Lentilles', de: 'de lentilles', du: 'des lentilles', rho: 1.35, col: '#B9773A', dk: '#8A5223', lt: '#D69A5C', grain: 2.6 },
    semoule:   { nom: 'Semoule', de: 'de semoule', du: 'de la semoule', rho: 1.44, col: '#F1D998', dk: '#D2B46A', lt: '#FBEBC0', grain: 1.2 },
    farine:    { nom: 'Farine', de: 'de farine', du: 'de la farine', rho: 1.5, col: '#FFFDF6', dk: '#E9E2D0', lt: '#FFFFFF', grain: 0.8 },
    cacao:     { nom: 'Cacao', de: 'de cacao', du: 'du cacao', rho: 1.45, col: '#6E3B23', dk: '#4E2613', lt: '#8C5436', grain: 0.8 },
    cafe:      { nom: 'Café moulu', de: 'de café moulu', du: 'du café moulu', rho: 1.2, col: '#4B2E1E', dk: '#2F1B10', lt: '#6B4430', grain: 1 }
  };
  var KEYS = Object.keys(MATS);

  /* =====================================================================
     Dessins
     ===================================================================== */
  // Géométrie ; wide : béchers posés sur la paillasse de part et d'autre de la balance (leçon 2)
  // (sur un écran étroit, la scène de la leçon 2 est plus haute et ses béchers plus gros, pour les attraper facilement)
  function geo(w, h, wide) {
    var big = wide && w < 520, g = { w: w, h: h, cx: w / 2, floor: h * 0.9 };
    g.B = w * (wide ? 0.215 : 0.25);                    // demi-longueur du fléau
    g.pw = w * (big ? 0.24 : wide ? 0.2 : 0.235);        // diamètre des plateaux
    g.baseTop = g.floor - h * 0.11;                     // dessus du socle
    g.py = g.baseTop - h * 0.065;                       // pivot du fléau (le fléau ne touche pas le socle en butée)
    g.stem = h * 0.11;                                  // tiges qui portent les plateaux
    g.bw = w * (big ? 0.13 : wide ? 0.1 : 0.11);
    g.bh = w * (big ? 0.17 : wide ? 0.13 : 0.14);
    if (!wide && w < 520) { g.pw = w * 0.28; g.bw = w * 0.145; g.bh = w * 0.19; }   // écran étroit : objets plus gros
    return g;
  }
  // Plateau (side -1 gauche, +1 droite) : bout du fléau (ex, ey) et dessus du plateau (x, y)
  function pan(g, side, a) {
    var ex = g.cx + side * g.B * Math.cos(a), ey = g.py + side * g.B * Math.sin(a);
    return { ex: ex, ey: ey, x: ex, y: ey - g.stem };
  }
  function table(g, side) { return { x: side < 0 ? g.w * 0.085 : g.w * 0.915, y: g.floor }; }

  function room(c, g) {
    var gr = c.createLinearGradient(0, 0, 0, g.floor);
    gr.addColorStop(0, '#E2EEED'); gr.addColorStop(1, '#C7DEDA');
    c.fillStyle = gr; c.fillRect(0, 0, g.w, g.floor);
    c.strokeStyle = 'rgba(19,135,124,.07)'; c.lineWidth = 1;
    var s = Math.max(24, g.w / 18);
    for (var x = s / 2; x < g.w; x += s) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, g.floor); c.stroke(); }
    for (var y = g.floor - s; y > 0; y -= s) { c.beginPath(); c.moveTo(0, y); c.lineTo(g.w, y); c.stroke(); }
    c.fillStyle = '#C3D2DA'; c.fillRect(0, g.floor, g.w, g.h - g.floor);
    c.fillStyle = '#E4ECF0'; c.fillRect(0, g.floor, g.w, Math.max(3, g.h * 0.012));
  }

  function cssW(c) { return c.canvas.width / Math.min(window.devicePixelRatio || 1, 2); }
  // Étiquette arrondie (masse) centrée en x, posée au-dessus de y
  function tag(c, x, y, text) {
    c.font = '800 ' + Math.max(12, Math.round(cssW(c) / 40)) + 'px Nunito, sans-serif';
    var tw = c.measureText(text).width + 14, th = 22, w = c.canvas.width ? cssW(c) : 9999;
    x = clamp(x, tw / 2 + 3, w - tw / 2 - 3);
    c.fillStyle = '#13877C'; rr(c, x - tw / 2, y - th, tw, th, 9); c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y - th / 2 + 1);
    c.textBaseline = 'alphabetic';
  }
  // Texte cerné de blanc (lisible par-dessus la balance)
  function label(c, x, y, text, size) {
    c.font = '800 ' + size + 'px Nunito, sans-serif';
    var tw = c.measureText(text).width, w = cssW(c);
    x = clamp(x, tw / 2 + 3, w - tw / 2 - 3);
    c.textAlign = 'center'; c.lineJoin = 'round';
    c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.92)'; c.strokeText(text, x, y);
    c.fillStyle = '#2E3A46'; c.fillText(text, x, y);
  }
  // Nom écrit sous un plateau
  function under(c, g, x, y, text) { label(c, x, y + g.pw * 0.09 + Math.max(13, Math.round(g.w / 40)), text, Math.max(11, Math.round(g.w / 42))); }

  // Cuivre : dégradé vertical d'une pièce allant de y0 à y1
  function copper(c, y0, y1, k) {
    var gr = c.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, k ? '#F2B98A' : '#E9A46C'); gr.addColorStop(0.45, k ? '#D98A50' : '#C97A42'); gr.addColorStop(1, '#8E4C22');
    return gr;
  }

  // Balance de Roberval : content(side, x, y) dessine ce qui est posé sur chaque plateau,
  // after(side, x, y) ce qui passe devant (noms, masses) ; ok : aiguille verte
  function balance(c, g, a, content, ok, after) {
    var cx = g.cx, py = g.py, bw = g.B * 1.12, bh = g.floor - g.baseTop;
    // socle
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(cx, g.floor + 1, bw * 1.02, bh * 0.16, 0, 0, TAU); c.fill();
    c.fillStyle = '#5B3216';
    [-1, 1].forEach(function (s) { rr(c, cx + s * bw * 0.86 - bh * 0.18, g.floor - bh * 0.12, bh * 0.36, bh * 0.14, 3); c.fill(); });
    c.fillStyle = copper(c, g.baseTop, g.floor - bh * 0.1); rr(c, cx - bw, g.baseTop, bw * 2, bh * 0.9, bh * 0.22); c.fill();
    c.strokeStyle = '#7A3F1A'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = 'rgba(255,240,220,.35)'; rr(c, cx - bw * 0.96, g.baseTop + 2, bw * 1.92, bh * 0.14, bh * 0.07); c.fill();
    c.strokeStyle = 'rgba(122,63,26,.55)'; c.lineWidth = 1;
    rr(c, cx - bw * 0.82, g.baseTop + bh * 0.3, bw * 1.64, bh * 0.38, bh * 0.12); c.stroke();
    // tiges et plateaux posés dessus
    [-1, 1].forEach(function (s) {
      var p = pan(g, s, a), sw = Math.max(4, g.w * 0.012);
      c.fillStyle = copper(c, p.y, p.ey, 0); c.fillRect(p.x - sw / 2, p.y, sw, p.ey - p.y);
      c.fillStyle = '#7A3F1A'; rr(c, p.x - sw * 1.3, p.y + g.pw * 0.04, sw * 2.6, sw * 1.2, 2); c.fill();
      var rx = g.pw / 2, ry = g.pw * 0.085, th = Math.max(3, g.pw * 0.04);
      c.fillStyle = '#8E4C22'; c.beginPath(); c.ellipse(p.x, p.y + th, rx, ry, 0, 0, Math.PI); c.lineTo(p.x - rx, p.y); c.ellipse(p.x, p.y, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill();
      var gr = c.createLinearGradient(p.x - rx, 0, p.x + rx, 0);
      gr.addColorStop(0, '#C77C45'); gr.addColorStop(0.35, '#F4C194'); gr.addColorStop(0.7, '#DC965E'); gr.addColorStop(1, '#B26633');
      c.fillStyle = gr; c.beginPath(); c.ellipse(p.x, p.y, rx, ry, 0, 0, TAU); c.fill();
      c.strokeStyle = '#8E4C22'; c.lineWidth = 1.4; c.stroke();
      c.strokeStyle = 'rgba(142,76,34,.35)'; c.beginPath(); c.ellipse(p.x, p.y, rx * 0.72, ry * 0.68, 0, 0, TAU); c.stroke();
    });
    // aiguille (solidaire du fléau, vers le haut) et sa graduation
    var ln = g.stem * 1.05;
    c.strokeStyle = '#7A3F1A'; c.lineWidth = 1.4;
    for (var k = -2; k <= 2; k++) {
      var ta = k / 2 * MAXA, r1 = ln + 2, r2 = ln + (k === 0 ? 10 : 6);
      c.beginPath(); c.moveTo(cx + Math.sin(ta) * r1, py - Math.cos(ta) * r1); c.lineTo(cx + Math.sin(ta) * r2, py - Math.cos(ta) * r2); c.stroke();
    }
    c.strokeStyle = ok ? '#1FA35A' : '#2E2A28'; c.lineWidth = 2.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx, py); c.lineTo(cx + Math.sin(a) * ln, py - Math.cos(a) * ln); c.stroke();
    // fléau et couteau central
    c.save(); c.translate(cx, py); c.rotate(a);
    c.fillStyle = copper(c, -5, 5, 1); rr(c, -g.B - 5, -5, g.B * 2 + 10, 10, 5); c.fill();
    c.strokeStyle = '#7A3F1A'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = '#7A3F1A'; c.beginPath(); c.arc(-g.B, 0, 3.4, 0, TAU); c.arc(g.B, 0, 3.4, 0, TAU); c.fill();
    c.restore();
    c.fillStyle = copper(c, py - 4, g.baseTop, 0);
    c.beginPath(); c.moveTo(cx - 9, g.baseTop); c.lineTo(cx, py - 2); c.lineTo(cx + 9, g.baseTop); c.closePath(); c.fill();
    c.fillStyle = ok ? '#1FA35A' : '#5B3216'; c.beginPath(); c.arc(cx, py, 4.5, 0, TAU); c.fill();
    // ce qui est posé, puis ce qui passe devant
    [-1, 1].forEach(function (s) { var p = pan(g, s, a); if (content) content(s, p.x, p.y); });
    if (after) [-1, 1].forEach(function (s) { var p = pan(g, s, a); after(s, p.x, p.y); });
  }

  // Bécher posé en (x, base) ; frac : remplissage de 0 à 1 ; o.cap : graduations (en L), o.okLine : trait 1L en vert
  function beaker(c, x, base, bw, bh, mat, frac, o) {
    o = o || {};
    var x0 = x - bw / 2, x1 = x + bw / 2, top = base - bh, r = bw * 0.14;
    function shape() {
      c.beginPath(); c.moveTo(x0 - bw * 0.07, top); c.lineTo(x0, top + bh * 0.07); c.lineTo(x0, base - r);
      c.quadraticCurveTo(x0, base, x0 + r, base); c.lineTo(x1 - r, base); c.quadraticCurveTo(x1, base, x1, base - r); c.lineTo(x1, top);
    }
    if (o.lift) { c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.ellipse(x, base + 10, bw * 0.55, 4, 0, 0, TAU); c.fill(); }
    shape(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
    if (mat && frac > 0.002) {
      var ih = bh - 10, sy = base - 3 - Math.min(1, frac) * ih, ix0 = x0 + 2.5, ix1 = x1 - 2.5, bb = base - 2.5;
      c.save();
      c.beginPath(); c.moveTo(ix0, top); c.lineTo(ix0, bb - r); c.quadraticCurveTo(ix0, bb, ix0 + r, bb);
      c.lineTo(ix1 - r, bb); c.quadraticCurveTo(ix1, bb, ix1, bb - r); c.lineTo(ix1, top); c.closePath(); c.clip();
      if (mat.grain) {
        var mound = Math.min(bh * 0.06, (base - sy) * 0.6);
        c.fillStyle = mat.col;
        c.beginPath(); c.moveTo(ix0, sy + mound * 0.4); c.quadraticCurveTo(x, sy - mound, ix1, sy + mound * 0.4); c.lineTo(ix1, base); c.lineTo(ix0, base); c.closePath(); c.fill();
        c.save(); c.clip();
        var n = Math.round((ix1 - ix0) * (base - sy) / (14 * mat.grain)), gs = Math.max(1.4, bw * 0.03 * mat.grain);
        for (var i = 0; i < n; i++) {
          c.fillStyle = i % 3 ? mat.dk : mat.lt;
          var px = ix0 + hash(i) * (ix1 - ix0), pyy = sy - mound + hash(i + 77) * (base - sy + mound);
          if (mat.grain >= 2) { c.beginPath(); c.ellipse(px, pyy, gs * 0.7, gs * 0.45, hash(i + 5) * 3, 0, TAU); c.fill(); }
          else c.fillRect(px, pyy, gs, gs);
        }
        c.restore();
      } else {
        if (mat.metal) {
          var mg = c.createLinearGradient(ix0, 0, ix1, 0);
          mg.addColorStop(0, '#8E98A2'); mg.addColorStop(0.45, '#E6EBEF'); mg.addColorStop(1, '#7D8791');
          c.fillStyle = mg;
        } else c.fillStyle = mat.col;
        c.fillRect(ix0, sy, ix1 - ix0, base - sy);
        c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(ix0, sy, ix1 - ix0, 2.5);
        c.strokeStyle = 'rgba(46,58,70,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ix0, sy); c.lineTo(ix1, sy); c.stroke();
        if (mat.bub) {
          c.fillStyle = 'rgba(255,255,255,.35)';
          for (var j = 0; j < 9; j++) { c.beginPath(); c.arc(ix0 + hash(j + 3) * (ix1 - ix0), sy + hash(j + 31) * (base - sy), 1.3, 0, TAU); c.fill(); }
        }
      }
      c.restore();
    }
    if (o.cap) {
      var fs = Math.max(9, Math.round(bw * 0.17));
      for (var v = 0.25; v <= o.cap + 1e-6; v += 0.25) {
        var gy = base - 3 - v / o.cap * (bh - 10), one = Math.abs(v - 1) < 1e-6, major = Math.abs(v * 2 - Math.round(v * 2)) < 1e-6;
        c.strokeStyle = one && o.okLine ? '#1FA35A' : '#4E6375'; c.lineWidth = one ? 2.2 : 1.2;
        c.beginPath(); c.moveTo(x0 + 1, gy); c.lineTo(x0 + (one ? bw * 0.42 : major ? bw * 0.28 : bw * 0.16), gy); c.stroke();
        if (major) {
          var t = one ? '1L' : String(v).replace('.', ',');
          c.font = (one ? '900 ' : '800 ') + fs + 'px Nunito, sans-serif'; c.textAlign = 'left';
          c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(t, x0 + bw * (one ? 0.46 : 0.32), gy + fs * 0.35);
          c.fillStyle = one && o.okLine ? '#1FA35A' : '#2E3A46'; c.fillText(t, x0 + bw * (one ? 0.46 : 0.32), gy + fs * 0.35);
        }
      }
    }
    shape(); c.strokeStyle = '#6F8597'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x1 - bw * 0.15, top + bh * 0.14); c.lineTo(x1 - bw * 0.15, base - bh * 0.22); c.stroke();
    if (o.label) label(c, x, base + Math.max(14, bw * 0.28), o.label, Math.max(10, Math.round(bw * 0.2)));
    if (o.badge) tag(c, x, top - 6, o.badge);
  }

  // Récipient qui verse, bec en (x, y) ; side : côté où part le corps (+1 droite, -1 gauche) ; s : taille
  // Liquide : bouteille en verre (reflets, liquide qui reste au fond du goulot) ; grains : sachet en papier kraft
  function vessel(c, x, y, mat, side, s, alpha, t, surface, full) {
    if (alpha <= 0.01) return;
    c.save(); c.globalAlpha = alpha;
    // le filet de matière, du bec jusqu'à la surface
    if (surface > y) {
      if (mat.grain) {
        for (var i = 0; i < 18; i++) {
          var f = ((t * 2.4 + i / 18) % 1), gy = y + f * (surface - y), gz = Math.max(1.6, s * 0.032);
          c.fillStyle = i % 3 ? mat.dk : mat.lt;
          c.fillRect(x - s * 0.045 + hash(i) * s * 0.09, gy, gz, gz);
        }
      } else {
        var lw = s * 0.07;
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(46,58,70,.2)'; c.lineWidth = lw + 2;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, surface); c.stroke();
        c.strokeStyle = mat.metal ? '#C3CAD1' : mat.col; c.lineWidth = lw;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x, surface); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(1, lw * 0.25);
        c.beginPath(); c.moveTo(x - lw * 0.22, y + 3); c.lineTo(x - lw * 0.22, surface - 2); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.5)';
        for (var d = 0; d < 3; d++) { var dy = surface - 3 - ((t * 40 + d * 7) % 10); c.beginPath(); c.arc(x + (d - 1) * lw * 0.9, dy, 1.3, 0, TAU); c.fill(); }
      }
    }
    c.translate(x, y); c.scale(side, 1); c.rotate(-0.95);
    var k = s;
    if (mat.grain) {
      // sachet en papier kraft, ouvert vers le bas : il s'évase vers l'ouverture, le fond est roulé et plié
      function bag() {
        c.beginPath(); c.moveTo(k * 0.02, -k * 0.21);
        c.quadraticCurveTo(k * 0.4, -k * 0.2, k * 0.8, -k * 0.17); c.lineTo(k * 0.8, k * 0.17);
        c.quadraticCurveTo(k * 0.4, k * 0.2, k * 0.02, k * 0.21); c.closePath();
      }
      c.fillStyle = 'rgba(0,0,0,.12)'; c.save(); c.translate(3, 4); bag(); c.fill(); c.restore();
      var kg = c.createLinearGradient(0, -k * 0.21, 0, k * 0.21);
      kg.addColorStop(0, '#A98450'); kg.addColorStop(0.22, '#EAD3A6'); kg.addColorStop(0.5, '#D7B783'); kg.addColorStop(1, '#9C7743');
      bag(); c.fillStyle = kg; c.fill();
      c.save(); bag(); c.clip();
      // plis du papier
      c.strokeStyle = 'rgba(120,88,44,.3)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(k * 0.06, -k * 0.1); c.lineTo(k * 0.8, -k * 0.08); c.moveTo(k * 0.06, k * 0.11); c.lineTo(k * 0.8, k * 0.09);
      c.moveTo(k * 0.3, -k * 0.2); c.lineTo(k * 0.36, -k * 0.1); c.moveTo(k * 0.55, k * 0.19); c.lineTo(k * 0.5, k * 0.1); c.stroke();
      // étiquette
      c.fillStyle = 'rgba(255,255,255,.88)'; rr(c, k * 0.3, -k * 0.075, k * 0.32, k * 0.15, 3); c.fill();
      c.fillStyle = mat.col; rr(c, k * 0.34, -k * 0.045, k * 0.09, k * 0.09, 2); c.fill();
      c.strokeStyle = mat.dk; c.lineWidth = 1; c.stroke();
      c.fillStyle = 'rgba(46,58,70,.45)'; c.fillRect(k * 0.47, -k * 0.035, k * 0.11, Math.max(1.5, k * 0.02)); c.fillRect(k * 0.47, k * 0.01, k * 0.08, Math.max(1.5, k * 0.02));
      // reflet
      c.strokeStyle = 'rgba(255,250,235,.7)'; c.lineWidth = Math.max(1.5, k * 0.025); c.lineCap = 'round';
      c.beginPath(); c.moveTo(k * 0.08, -k * 0.16); c.quadraticCurveTo(k * 0.4, -k * 0.15, k * 0.75, -k * 0.13); c.stroke();
      c.restore();
      bag(); c.strokeStyle = '#7E5F2E'; c.lineWidth = 1.5; c.stroke();
      // fond roulé et plié
      var fg = c.createLinearGradient(0, -k * 0.19, 0, k * 0.19);
      fg.addColorStop(0, '#9C7743'); fg.addColorStop(0.3, '#E3C995'); fg.addColorStop(1, '#8E6A3A');
      c.fillStyle = fg; rr(c, k * 0.78, -k * 0.19, k * 0.13, k * 0.38, k * 0.04); c.fill();
      c.strokeStyle = '#7E5F2E'; c.lineWidth = 1.3; c.stroke();
      c.strokeStyle = 'rgba(110,80,40,.45)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(k * 0.845, -k * 0.18); c.lineTo(k * 0.845, k * 0.18); c.stroke();
      // ouverture, avec la matière qui s'en échappe
      c.fillStyle = '#5E4422'; c.beginPath(); c.ellipse(k * 0.02, 0, k * 0.05, k * 0.21, 0, 0, TAU); c.fill();
      c.strokeStyle = '#7E5F2E'; c.lineWidth = 1.3; c.stroke();
      c.fillStyle = mat.col; c.beginPath(); c.ellipse(k * 0.035, k * 0.06, k * 0.04, k * 0.13, 0, 0, TAU); c.fill();
      c.fillStyle = mat.dk;
      for (var g = 0; g < 8; g++) c.fillRect(k * (0.015 + hash(g + 40) * 0.04), k * (-0.05 + hash(g + 50) * 0.2), 1.6, 1.6);
    } else {
      // bouteille en verre, goulot vers le bas
      function bottle() {
        c.beginPath(); c.moveTo(k * 0.03, -k * 0.065); c.lineTo(k * 0.22, -k * 0.06);
        c.bezierCurveTo(k * 0.31, -k * 0.06, k * 0.3, -k * 0.2, k * 0.4, -k * 0.2);
        c.lineTo(k * 0.89, -k * 0.2); c.quadraticCurveTo(k * 0.97, -k * 0.2, k * 0.97, -k * 0.12);
        c.lineTo(k * 0.97, k * 0.12); c.quadraticCurveTo(k * 0.97, k * 0.2, k * 0.89, k * 0.2);
        c.lineTo(k * 0.4, k * 0.2); c.bezierCurveTo(k * 0.3, k * 0.2, k * 0.31, k * 0.06, k * 0.22, k * 0.06);
        c.lineTo(k * 0.03, k * 0.065); c.closePath();
      }
      c.fillStyle = 'rgba(0,0,0,.1)'; c.save(); c.translate(3, 4); bottle(); c.fill(); c.restore();
      var gg = c.createLinearGradient(0, -k * 0.2, 0, k * 0.2);
      gg.addColorStop(0, 'rgba(190,215,232,.75)'); gg.addColorStop(0.25, 'rgba(255,255,255,.9)'); gg.addColorStop(0.7, 'rgba(225,238,246,.8)'); gg.addColorStop(1, 'rgba(160,190,210,.85)');
      bottle(); c.fillStyle = gg; c.fill();
      // le liquide reste du côté du goulot (vers le bas) : demi-plan perpendiculaire à la verticale
      c.save(); bottle(); c.clip();
      var gx = -Math.sin(0.95), gyv = Math.cos(0.95), kk = (0.05 - (full === undefined ? 0.55 : full)) * k, L = 3 * k;   // full : remplissage de la bouteille (0 → 1)
      var col = mat.metal ? '#B9C1C9' : mat.col;
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(gx * kk + gyv * L, gyv * kk - gx * L); c.lineTo(gx * kk - gyv * L, gyv * kk + gx * L);
      c.lineTo(gx * (kk + L) - gyv * L, gyv * (kk + L) + gx * L); c.lineTo(gx * (kk + L) + gyv * L, gyv * (kk + L) - gx * L); c.closePath();
      c.fill();
      c.fillStyle = 'rgba(30,40,50,.18)'; c.fillRect(0, k * 0.1, k, k * 0.12);
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(gx * kk + gyv * L, gyv * kk - gx * L); c.lineTo(gx * kk - gyv * L, gyv * kk + gx * L); c.stroke();
      c.restore();
      // reflets et relief du verre
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = Math.max(2, k * 0.04);
      c.beginPath(); c.moveTo(k * 0.44, -k * 0.13); c.lineTo(k * 0.88, -k * 0.13); c.stroke();
      c.lineWidth = Math.max(1, k * 0.018);
      c.beginPath(); c.moveTo(k * 0.08, -k * 0.035); c.lineTo(k * 0.2, -k * 0.035); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.5)';
      c.beginPath(); c.moveTo(k * 0.5, k * 0.15); c.lineTo(k * 0.8, k * 0.15); c.stroke();
      c.strokeStyle = 'rgba(70,95,115,.35)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(k * 0.93, -k * 0.15); c.lineTo(k * 0.93, k * 0.15); c.stroke();
      bottle(); c.strokeStyle = '#5F7688'; c.lineWidth = 1.6; c.stroke();
      // bague du goulot
      c.fillStyle = '#C9D6E0'; c.strokeStyle = '#5F7688'; c.lineWidth = 1.2;
      rr(c, -k * 0.005, -k * 0.08, k * 0.05, k * 0.16, 2); c.fill(); c.stroke();
    }
    c.restore();
  }

  // ---------- Objets de la devinette et des fiches ----------
  // Plume : tige vers le haut à partir de (x, y), longueur len, inclinaison ang
  function feather(c, x, y, len, ang) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.fillStyle = '#FFFFFF'; c.strokeStyle = '#AFBAC4'; c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(0, -len * 0.12);
    c.bezierCurveTo(-len * 0.3, -len * 0.4, -len * 0.2, -len * 0.85, len * 0.02, -len);
    c.bezierCurveTo(len * 0.22, -len * 0.8, len * 0.26, -len * 0.38, 0, -len * 0.12);
    c.fill(); c.stroke();
    c.strokeStyle = 'rgba(160,172,184,.7)'; c.lineWidth = 0.7;
    for (var i = 1; i < 6; i++) {
      var yy = -len * (0.2 + i * 0.13);
      c.beginPath(); c.moveTo(0, yy); c.lineTo(-len * 0.14, yy + len * 0.08); c.moveTo(0, yy); c.lineTo(len * 0.13, yy + len * 0.08); c.stroke();
    }
    c.strokeStyle = '#B79F74'; c.lineWidth = 1.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, len * 0.04); c.quadraticCurveTo(len * 0.04, -len * 0.5, len * 0.02, -len); c.stroke();
    c.restore();
  }
  // Sac de jute rempli de plumes, posé en (x, base), hauteur s
  function sack(c, x, base, s) {
    c.save(); c.translate(x, base);
    feather(c, -s * 0.08, -s * 0.78, s * 0.42, -0.45);
    feather(c, s * 0.1, -s * 0.8, s * 0.38, 0.5);
    feather(c, s * 0.01, -s * 0.82, s * 0.46, 0.05);
    function body() {
      c.beginPath(); c.moveTo(-s * 0.4, 0);
      c.bezierCurveTo(-s * 0.56, -s * 0.12, -s * 0.52, -s * 0.5, -s * 0.2, -s * 0.66);
      c.lineTo(-s * 0.15, -s * 0.72); c.lineTo(-s * 0.26, -s * 0.84); c.lineTo(-s * 0.13, -s * 0.8); c.lineTo(-s * 0.04, -s * 0.87);
      c.lineTo(s * 0.06, -s * 0.8); c.lineTo(s * 0.18, -s * 0.86); c.lineTo(s * 0.24, -s * 0.8); c.lineTo(s * 0.15, -s * 0.72);
      c.lineTo(s * 0.2, -s * 0.66);
      c.bezierCurveTo(s * 0.52, -s * 0.5, s * 0.56, -s * 0.12, s * 0.4, 0);
      c.quadraticCurveTo(0, s * 0.04, -s * 0.4, 0); c.closePath();
    }
    var gr = c.createLinearGradient(-s * 0.5, 0, s * 0.5, 0);
    gr.addColorStop(0, '#B8955A'); gr.addColorStop(0.4, '#DEC28E'); gr.addColorStop(1, '#A9864D');
    body(); c.fillStyle = gr; c.fill();
    c.save(); body(); c.clip();
    c.strokeStyle = 'rgba(110,80,40,.2)'; c.lineWidth = 1;
    for (var k = -s; k < s; k += Math.max(3, s * 0.035)) {
      c.beginPath(); c.moveTo(k, 0); c.lineTo(k + s * 0.2, -s); c.stroke();
      c.beginPath(); c.moveTo(k, -s); c.lineTo(k + s * 0.2, 0); c.stroke();
    }
    c.fillStyle = 'rgba(60,40,20,.18)'; c.beginPath(); c.ellipse(s * 0.1, -s * 0.05, s * 0.45, s * 0.12, 0, 0, TAU); c.fill();
    c.restore();
    body(); c.strokeStyle = '#7E5F2E'; c.lineWidth = 1.6; c.stroke();
    // la corde
    c.strokeStyle = '#6B4A22'; c.lineWidth = Math.max(2.5, s * 0.04); c.lineCap = 'round';
    c.beginPath(); c.moveTo(-s * 0.19, -s * 0.69); c.quadraticCurveTo(0, -s * 0.64, s * 0.19, -s * 0.69); c.stroke();
    c.beginPath(); c.moveTo(s * 0.02, -s * 0.67); c.quadraticCurveTo(s * 0.12, -s * 0.58, s * 0.08, -s * 0.5); c.moveTo(s * 0.02, -s * 0.67); c.quadraticCurveTo(-s * 0.06, -s * 0.57, -s * 0.02, -s * 0.5); c.stroke();
    c.restore();
  }
  // Poids en plomb : prisme hexagonal avec un petit anneau au sommet, posé en (x, base), hauteur totale s
  function weight(c, x, base, s) {
    var R = s * 0.36, ry = R * 0.34, hb = s * 0.48, yb = base - ry, yt = yb - hb;
    function P(k, y) { var th = k * Math.PI / 3; return [x + R * Math.cos(th), y + ry * Math.sin(th)]; }
    c.lineJoin = 'round'; c.lineWidth = 1.2; c.strokeStyle = '#3B434B';
    // anneau
    c.fillStyle = '#59626B'; rr(c, x - R * 0.13, yt - s * 0.1, R * 0.26, s * 0.12, 2); c.fill();
    c.strokeStyle = '#4D565F'; c.lineWidth = Math.max(2.4, s * 0.045);
    c.beginPath(); c.ellipse(x, yt - s * 0.19, s * 0.085, s * 0.08, 0, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(220,228,235,.7)'; c.lineWidth = 1;
    c.beginPath(); c.ellipse(x, yt - s * 0.19, s * 0.085, s * 0.08, 0, Math.PI * 1.1, Math.PI * 1.7); c.stroke();
    // faces visibles
    var cols = ['#66717B', '#8D98A3', '#545D66'];
    c.strokeStyle = '#3B434B'; c.lineWidth = 1.2;
    for (var k = 0; k < 3; k++) {
      var a1 = P(k, yt), a2 = P(k + 1, yt), b2 = P(k + 1, yb), b1 = P(k, yb);
      c.fillStyle = cols[k];
      c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); c.lineTo(b2[0], b2[1]); c.lineTo(b1[0], b1[1]); c.closePath(); c.fill(); c.stroke();
    }
    c.fillStyle = '#A8B2BB'; c.beginPath();
    for (var j = 0; j < 6; j++) { var q = P(j, yt); if (j) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }
    c.closePath(); c.fill(); c.stroke();
    // reflet et inscription
    var f1 = P(1, yt), f2 = P(2, yt);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(f2[0] + 4, f2[1] + 4); c.lineTo(f2[0] + 4, f2[1] + hb - 4); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '900 ' + Math.max(9, Math.round(s * 0.15)) + 'px Nunito, sans-serif'; c.textAlign = 'center';
    c.fillText('Pb', (f1[0] + f2[0]) / 2, f1[1] + hb * 0.62);
  }
  // Caillou posé en (x, base), taille s
  function stone(c, x, base, s) {
    c.save(); c.translate(x, base);
    function shape() {
      c.beginPath(); c.moveTo(-s * 0.3, -s * 0.02);
      c.bezierCurveTo(-s * 0.38, -s * 0.16, -s * 0.24, -s * 0.33, -s * 0.04, -s * 0.34);
      c.bezierCurveTo(s * 0.16, -s * 0.36, s * 0.34, -s * 0.24, s * 0.33, -s * 0.09);
      c.bezierCurveTo(s * 0.32, s * 0.01, s * 0.12, s * 0.01, -s * 0.02, 0);
      c.bezierCurveTo(-s * 0.14, 0, -s * 0.26, s * 0.01, -s * 0.3, -s * 0.02); c.closePath();
    }
    var gr = c.createRadialGradient(-s * 0.08, -s * 0.24, s * 0.03, 0, -s * 0.14, s * 0.4);
    gr.addColorStop(0, '#B9B4AC'); gr.addColorStop(0.6, '#86807A'); gr.addColorStop(1, '#5F5A55');
    shape(); c.fillStyle = gr; c.fill();
    c.save(); shape(); c.clip();
    for (var i = 0; i < 16; i++) { c.fillStyle = i % 2 ? 'rgba(60,55,50,.35)' : 'rgba(230,225,218,.45)'; c.fillRect(-s * 0.3 + hash(i) * s * 0.6, -s * 0.33 + hash(i + 9) * s * 0.32, 1.6, 1.6); }
    c.restore();
    shape(); c.strokeStyle = '#4E4A45'; c.lineWidth = 1.4; c.stroke();
    c.restore();
  }

  // Mouvement du fléau : ressort amorti vers la cible T ; maxV limite la vitesse (balance lente pour les couples proches)
  function stepBal(b, dt) {
    var acc = 46 * (b.T - b.a) - 11 * b.v;
    b.v += acc * dt;
    if (b.maxV) b.v = clamp(b.v, -b.maxV, b.maxV);
    b.a += b.v * dt;
    if (b.a > MAXA) { b.a = MAXA; if (b.v > 0) b.v = 0; }
    if (b.a < -MAXA) { b.a = -MAXA; if (b.v < 0) b.v = 0; }
  }
  function still(b) { return Math.abs(b.a - b.T) < 0.004 && Math.abs(b.v) < 0.02; }

  // Boutons dans la zone de travail : « Verser » (rester appuyé) et « Vider » (sa place est réservée avant qu'il apparaisse)
  function ctrlHTML(id, side, txt) {
    return '<div class="rh-ctrl rh-ctrl--' + side + '" id="' + id + '-ctrl">' +
      '<button type="button" class="btn-primary rh-hold" id="' + id + '-hold">' + txt + '</button>' +
      '<button type="button" class="btn-secondary rh-empty" id="' + id + '-empty">Vider</button></div>';
  }

  /* =====================================================================
     LEÇON 1 : PLUMES OU PLOMB ?
     ===================================================================== */
  var L1 = (function () {
    var built = false, mode = 'plume', t = 0, bal = { a: 0, v: 0, T: 0 };
    var fall = 0, landed = false, osc = 0, answered = false, waitT = 0, plumeDone = false;
    var water = 0, pouring = false, sableOk = false, pourVis = 0, stopHold = null;
    var SAND = 1 / 3, AIM = 2 / 3, TOL = 0.05, RATE = 1 / 4.5;   // bécher de 1,5L : 1L en 3 s

    function build() {
      if (built) return;
      built = true;
      $('rh1-host').innerHTML =
        '<div class="mv-stage mv-stage--wide rh-stage"><canvas class="mv-cv" id="rh1-cv"></canvas>' + ctrlHTML('rh1', 'r', 'Verser de l\'eau') + '</div>' +
        '<div id="rh1-quiz"><p class="mv-q">Qu\'est-ce qui pèse le plus lourd ?</p>' +
        '<div class="mv-choices rh-choices" id="rh1-choices"></div></div>' +
        '<p class="mv-msg" id="rh1-msg"></p>';
      $('rh1-choices').addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (b && !b.disabled) choose(b);
      });
      stopHold = holdBtn($('rh1-hold'), function () { if (!sableOk) pouring = true; }, release);
      $('rh1-empty').addEventListener('click', function () {
        if (sableOk) return;
        water = 0; msg('', '');
      });
      anim('screen-rho1', frame);
    }
    function msg(html, kind) { var m = $('rh1-msg'); m.innerHTML = html; m.className = 'mv-msg' + (kind ? ' mv-msg--' + kind : ''); }

    function plume() {
      build();
      if (stopHold) stopHold();
      mode = 'plume'; t = 0; fall = 0; landed = false; osc = 0; answered = false; waitT = 0; plumeDone = false;
      bal.a = 0; bal.v = 0; bal.T = 0; bal.maxV = 0;
      $('rh1-quiz').hidden = false; $('rh1-ctrl').classList.add('rh-off');
      $('rh1-choices').innerHTML = '<button type="button" class="mv-choice" data-a="plumes">Le kilo de plumes</button>' +
        '<button type="button" class="mv-choice" data-a="plomb">Le kilo de plomb</button>';
      msg('', '');
    }
    function choose(b) {
      if (answered || mode !== 'plume') return;
      answered = true;
      $('rh1-choices').querySelectorAll('button').forEach(function (x) { x.classList.add('mv-choice--bad'); x.disabled = true; });
      shake(b);
      msg('Raté… mais l\'autre réponse aussi ! Il n\'y a pas de bonne réponse : un kilo de plumes et un kilo de plomb pèsent tous les deux <b>1 kg</b>.', 'bad');
    }

    function sable() {
      build();
      if (stopHold) stopHold();
      mode = 'sable'; t = 0; water = 0; pouring = false; sableOk = false; pourVis = 0;
      bal.a = -MAXA; bal.v = 0; bal.T = -MAXA; bal.maxV = 0;
      $('rh1-quiz').hidden = true; $('rh1-ctrl').classList.remove('rh-off');
      $('rh1-hold').disabled = false;
      $('rh1-empty').classList.remove('is-shown');
      msg('', '');
    }
    function release() {
      if (!pouring) return;
      pouring = false;
      if (mode !== 'sable' || sableOk) return;
      $('rh1-empty').classList.add('is-shown');
      if (Math.abs(water - AIM) <= TOL) {
        sableOk = true;
        $('rh1-hold').disabled = true;
        $('rh1-empty').classList.remove('is-shown');
        msg('Équilibre ! Il a fallu <b>beaucoup plus d\'eau que de sable</b> pour avoir la même masse.', 'ok');
      } else if (water > AIM) {
        msg('Trop d\'eau : la balance penche du côté de l\'eau. Vide le bécher et recommence.', 'bad');
      } else msg('', '');
    }

    function frame(dt) {
      t += dt;
      var F = fit($('rh1-cv')), c = F.c, g = geo(F.w, F.h, false);
      if (mode === 'plume') {
        fall = Math.min(1, fall + dt / 0.7);
        if (fall >= 1 && !landed) { landed = true; bal.v += 1.1; }
        if (landed && !answered) { osc += dt; bal.T = MAXA * 0.85 * Math.sin(osc * 2.1 + 0.6); }
        if (answered) {
          bal.T = 0;
          waitT += dt;
          if (waitT > 2.2) plumeDone = true;
        }
      } else {
        if (pouring && !sableOk) water = Math.min(1, water + RATE * dt);
        bal.T = sableOk ? 0 : clamp((water - AIM) / 0.22, -1, 1) * MAXA;
        pourVis = clamp(pourVis + (pouring ? dt : -dt) * 6, 0, 1);
      }
      stepBal(bal, dt);
      room(c, g);
      var drop = mode === 'plume' ? -(1 - fall * fall) * g.h * 0.75 : 0;
      balance(c, g, bal.a, function (s, x, y) {
        if (mode === 'plume') {
          if (s < 0) sack(c, x, y + drop, g.bh * 1.45); else weight(c, x, y + drop, g.bh * 0.85);
        } else {
          if (s < 0) beaker(c, x, y, g.bw, g.bh, MATS.sable, SAND);
          else {
            beaker(c, x, y, g.bw, g.bh, MATS.eau, water);
            vessel(c, x - g.bw * 0.28, Math.max(g.w < 520 ? 48 + g.bw * 0.7 : g.bw * 0.8, y - g.bh - g.bh * 0.2), MATS.eau, -1, g.bw * (g.w < 520 ? 0.85 : 1.1), pourVis, t, y - 3 - water * (g.bh - 10));
          }
        }
      }, mode === 'sable' && sableOk, function (s, x, y) {
        if (mode === 'plume') {
          under(c, g, x, y, s < 0 ? 'Plumes' : 'Plomb');
          if (answered) tag(c, x, y - (s < 0 ? g.bh * 1.4 : g.bh * 0.92), '1 kg');
        } else under(c, g, x, y, s < 0 ? 'Sable' : 'Eau');
      });
    }

    function start() { build(); plume(); }
    function state() { return { mode: mode, plumeDone: plumeDone, sableOk: sableOk }; }
    return { start: start, plume: plume, sable: sable, state: state };
  })();

  /* =====================================================================
     LEÇON 2 : UN LITRE DE MATIÈRE (et l'entraînement)
     Deux béchers gradués (1,5L) sur la paillasse, de part et d'autre de la balance ; on les glisse sur les plateaux.
     Modes : 'pour' (verser 1L), 'place' (peser), 'quiz' (huile ou eau ?), 'train' (couples au hasard)
     ===================================================================== */
  var L2 = (function () {
    var built = false, mode = 'pour', t = 0, bal = { a: 0, v: 0, T: 0 }, bk = [], geoC = null, drag = null;
    var stillT = 0, weighed = false, quizOk = false, answered = false, ready = false, lastPair = '', score = { ok: 0, n: 0 }, first = true;
    var CAP = 1.5, TOL = 0.05, RATE = 1 / 3, SLOW = 0.3;     // versement : 1L en 3 s
    var stops = [];

    function build() {
      if (built) return;
      built = true;
      $('rh2-host').innerHTML =
        '<div class="mv-stage mv-stage--wide rh-stage2"><canvas class="mv-cv" id="rh2-cv"></canvas>' +
          ctrlHTML('rh2-0', 'l', '') + ctrlHTML('rh2-1', 'r', '') +
          '<button type="button" class="btn-primary rh-next" id="rh2-next">Paire suivante</button></div>' +
        '<p class="mv-hint rh-hint" id="rh2-hint"></p>' +
        '<div id="rh2-quiz"><p class="mv-q" id="rh2-q"></p>' +
        '<div class="mv-choices rh-choices" id="rh2-choices"></div></div>' +
        '<p class="mv-msg" id="rh2-msg"></p>';
      [0, 1].forEach(function (i) {
        stops[i] = holdBtn($('rh2-' + i + '-hold'), function () { if (canPour(i)) bk[i].pouring = true; }, function () { release(i); });
        $('rh2-' + i + '-empty').addEventListener('click', function () {
          var b = bk[i];
          if (!b || b.pan !== null || answered || mode === 'place') return;
          b.vol = 0; b.released = false; msg('', ''); sync();
        });
      });
      $('rh2-choices').addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (b && !b.disabled) choose(b);
      });
      $('rh2-next').addEventListener('click', function () { if (mode === 'train' && answered) newPair(); });
      var cv = $('rh2-cv');
      cv.addEventListener('pointerdown', down);
      cv.addEventListener('pointermove', move);
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      anim('screen-rho2', frame);
    }
    function msg(html, kind) { var m = $('rh2-msg'); m.innerHTML = html; m.className = 'mv-msg' + (kind ? ' mv-msg--' + kind : ''); }
    function okVol(b) { return Math.abs(b.vol - 1) <= TOL; }
    function canPour(i) { var b = bk[i]; return b && b.pan === null && !b.drag && !answered && mode !== 'place' && b.vol < CAP; }
    function release(i) {
      var b = bk[i];
      if (!b || !b.pouring) return;
      b.pouring = false; b.released = true;
      if (b.vol > 1 + TOL) msg('Trop ' + b.mat.de + ' : tu as dépassé le trait 1L. Vide le bécher et recommence.', 'bad');
      else if (okVol(b)) msg('', '');
      sync();
    }
    // État des boutons de la zone de travail
    function sync() {
      bk.forEach(function (b, i) {
        var off = mode === 'place' || answered;
        $('rh2-' + i + '-ctrl').classList.toggle('rh-off', off || b.pan !== null);   // bécher sur la balance : plus de bouton
        $('rh2-' + i + '-hold').disabled = off || b.pan !== null || !!b.drag;
        $('rh2-' + i + '-empty').classList.toggle('is-shown', !off && b.released && b.pan === null && !b.drag);
      });
      $('rh2-next').classList.toggle('is-shown', mode === 'train' && answered);
    }

    // Béchers : [gauche, droite] ; home : côté de la paillasse ; pan : plateau où il est posé (-1, 1 ou null)
    // mv : avancement du déplacement (0 → 1) depuis from ; landed : posé et immobile sur son plateau
    function setPair(a, b) {
      stops.forEach(function (s) { if (s) s(); });
      drag = null;
      bk = [a, b].map(function (k, i) {
        return { mat: MATS[k], key: k, home: i ? 1 : -1, vol: 0, pouring: false, released: false, pan: null, mv: 1, from: null, landed: false, vis: 0 };
      });
      bal.a = 0; bal.v = 0; bal.T = 0; bal.maxV = 0;
      stillT = 0; weighed = false; quizOk = false; answered = false; ready = false; first = true;
      [0, 1].forEach(function (i) { $('rh2-' + i + '-hold').textContent = 'Verser ' + bk[i].mat.du; });
      $('rh2-choices').innerHTML = bk.map(function (x, i) {
        return '<button type="button" class="mv-choice" data-i="' + i + '" disabled>1L ' + x.mat.de + '</button>';
      }).join('');
      $('rh2-q').innerHTML = 'Qu\'est-ce qui pèse le plus lourd : 1L ' + bk[0].mat.de + ' ou 1L ' + bk[1].mat.de + ' ?';
      msg('', '');
      sync();
    }
    function hint() {
      $('rh2-hint').textContent = mode === 'pour' ? 'Reste appuyé sur un bouton pour verser, relâche au trait 1L.'
        : mode === 'place' ? 'Glisse les deux béchers sur les plateaux de la balance.'
        : mode === 'train' && score.n ? 'Réussies du premier coup : ' + score.ok + ' / ' + score.n
        : 'Verse 1L dans chaque bécher, puis glisse-les sur la balance.';
    }
    function setMode(m) {
      mode = m;
      $('rh2-quiz').hidden = m === 'pour' || m === 'place';
      hint(); sync();
    }

    function pour() { build(); setPair('eau', 'sable'); setMode('pour'); }
    function place() {
      build();
      var keep = bk.length && bk[0].key === 'eau' && okVol(bk[0]) && okVol(bk[1]);
      if (!keep) { setPair('eau', 'sable'); bk.forEach(function (b) { b.vol = 1; b.released = true; }); }
      stops.forEach(function (s) { if (s) s(); });
      bk.forEach(function (b) { b.pan = null; b.mv = 1; b.landed = false; b.pouring = false; });
      drag = null; stillT = 0; weighed = false;
      setMode('place');
    }
    function quiz() { build(); setPair('huile', 'eau'); setMode('quiz'); }
    function train() { build(); score = { ok: 0, n: 0 }; mode = 'train'; newPair(); setMode('train'); }
    function newPair() {
      var a, b, key, n = 0;
      do {
        a = KEYS[Math.floor(Math.random() * KEYS.length)]; b = KEYS[Math.floor(Math.random() * KEYS.length)];
        key = [a, b].sort().join('/'); n++;
      } while ((a === b || Math.abs(MATS[a].rho - MATS[b].rho) < 0.01 || key === lastPair) && n < 200);
      lastPair = key;
      setPair(a, b);
      hint();
    }

    /* ---------- Glisser-déposer des béchers ---------- */
    function where(b, g) {                                // position actuelle (pied du bécher)
      if (b.drag) return { x: drag.x - drag.ox, y: drag.y - drag.oy };
      var to = b.pan !== null ? pan(g, b.pan, bal.a) : table(g, b.home);
      if (b.mv >= 1 || !b.from) return to;
      var k = ease(b.mv);
      return { x: lerp(b.from.x, to.x, k), y: lerp(b.from.y, to.y, k) - Math.sin(Math.PI * k) * (b.pan === null ? g.h * 0.05 : 0) };
    }
    function local(e) { var r = $('rh2-cv').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function down(e) {
      var g = geoC;
      if (!g || drag || answered || mode === 'pour') return;
      var p = local(e);
      for (var i = bk.length - 1; i >= 0; i--) {
        var b = bk[i];
        if (b.mv < 1 || b.pouring) continue;
        var q = where(b, g);
        if (Math.abs(p.x - q.x) > g.bw * 0.7 || p.y < q.y - g.bh - 10 || p.y > q.y + 10) continue;
        e.preventDefault();
        try { $('rh2-cv').setPointerCapture(e.pointerId); } catch (x) { /* ancien navigateur */ }
        drag = { i: i, x: p.x, y: p.y, ox: p.x - q.x, oy: p.y - q.y, id: e.pointerId };
        if (b.pan !== null) { b.pan = null; b.landed = false; }
        b.drag = true;
        $('rh2-cv').style.cursor = 'grabbing';
        msg('', '');
        sync();
        return;
      }
    }
    function move(e) {
      if (!drag) {
        var g = geoC, p = local(e), over = false;
        if (g && mode !== 'pour' && !answered) bk.forEach(function (b) {
          var q = where(b, g);
          if (Math.abs(p.x - q.x) <= g.bw * 0.7 && p.y >= q.y - g.bh - 10 && p.y <= q.y + 10) over = true;
        });
        $('rh2-cv').style.cursor = over ? 'grab' : '';
        return;
      }
      var l = local(e); drag.x = l.x; drag.y = l.y;
    }
    function up() {
      if (!drag) return;
      var g = geoC, b = bk[drag.i], q = where(b, g), cy = q.y - g.bh / 2, target = null;
      [-1, 1].forEach(function (s) {
        var p = pan(g, s, bal.a);
        if (Math.abs(q.x - p.x) < g.pw * 0.62 && cy > p.y - g.bh * 1.5 && cy < p.y + g.bh * 0.5) target = s;
      });
      if (target !== null && bk.some(function (o) { return o !== b && o.pan === target; })) target = null;
      if (target !== null && !okVol(b)) {
        msg(b.vol > 1 ? 'Ce bécher contient plus d\'1L : vide-le et recommence.' : 'Remplis d\'abord ce bécher jusqu\'au trait 1L.', 'bad');
        target = null;
      }
      b.drag = false; b.from = q; b.mv = 0; b.pan = target; b.landed = false;
      drag = null;
      $('rh2-cv').style.cursor = '';
      sync();
    }

    function choose(btn) {
      if (answered || !ready) return;
      var i = +btn.getAttribute('data-i'), good = bk[1].mat.rho > bk[0].mat.rho ? 1 : 0, wasStill = still(bal);
      if (i === good) {
        answered = true;
        btn.classList.add('mv-choice--ok');
        $('rh2-choices').querySelectorAll('button').forEach(function (x) { x.disabled = true; });
        var hv = bk[good], lt = bk[1 - good];
        msg('Bravo ! 1L ' + hv.mat.de + ' pèse <b>' + nb(hv.mat.rho) + ' kg</b>, alors que 1L ' + lt.mat.de + ' pèse <b>' + nb(lt.mat.rho) + ' kg</b>.', 'ok');
        if (mode === 'quiz') quizOk = true;
        if (mode === 'train') { score.n++; if (first) score.ok++; hint(); }
        sync();
        if (window.Confetti && $('confetti-canvas')) {
          try { var rc = btn.getBoundingClientRect(); window.Confetti.burst($('confetti-canvas'), rc.left + rc.width / 2, rc.top + rc.height / 2); } catch (x) { /* décoratif */ }
        }
      } else {
        first = false;
        btn.classList.add('mv-choice--bad'); btn.disabled = true; shake(btn);
        msg(wasStill ? 'Raté ! Regarde bien la balance : elle penche du côté le plus lourd.'
          : 'Trop rapide ! La balance n\'avait pas fini de pencher : regarde-la bien.', 'bad');
      }
    }

    function frame(dt) {
      t += dt;
      var F = fit($('rh2-cv')), c = F.c, g = geo(F.w, F.h, true);
      geoC = g;
      if (!bk.length) return;
      bk.forEach(function (b) {
        if (b.pouring) b.vol = Math.min(CAP, b.vol + RATE * dt);
        b.vis = clamp(b.vis + (b.pouring ? dt : -dt) * 6, 0, 1);
        if (b.mv < 1 && !b.drag) {
          b.mv = Math.min(1, b.mv + dt / 0.3);
          if (b.mv >= 1 && b.pan !== null) { b.landed = true; bal.v += b.pan * 0.9; }
        }
      });
      // la balance penche franchement du côté le plus lourd ; lentement quand les deux matières sont proches
      var m = { '-1': 0, '1': 0 };
      bk.forEach(function (b) { if (b.landed) m[b.pan] = b.mat.rho; });
      var both = bk[0].landed && bk[1].landed;
      bal.T = m[1] > m[-1] ? MAXA : m[1] < m[-1] ? -MAXA : 0;
      bal.maxV = both && Math.abs(m[1] - m[-1]) <= SLOW ? 0.055 : 0;
      stepBal(bal, dt);
      if (both !== ready) {
        ready = both;
        if (!answered) $('rh2-choices').querySelectorAll('button').forEach(function (x) { if (!x.classList.contains('mv-choice--bad')) x.disabled = !ready; });
      }
      if (mode === 'place') {
        stillT = both && still(bal) ? stillT + dt : 0;
        if (stillT > 0.4 && !weighed) { weighed = true; msg('1L de sable pèse <b>2 kg</b> : deux fois plus que 1L d\'eau, qui pèse <b>1 kg</b>.', 'ok'); }
        if (!both && weighed) { weighed = false; msg('', ''); }
      }
      var showMass = (mode === 'place' && weighed) || answered;

      room(c, g);
      function draw(b, x, y, o) {
        o = o || {};
        beaker(c, x, y, g.bw, g.bh, b.mat, b.vol / CAP, { cap: CAP, okLine: b.released && okVol(b) && !b.pouring,
          label: o.noLabel ? '' : b.mat.nom, badge: showMass && b.landed ? nb(b.mat.rho) + ' kg' : '', lift: o.lift });
      }
      balance(c, g, bal.a, function (s) {
        bk.forEach(function (b) { if (b.pan === s && b.mv >= 1 && !b.drag) { var p = where(b, g); draw(b, p.x, p.y, { noLabel: true }); } });
      }, false, function (s, x, y) {
        bk.forEach(function (b) { if (b.pan === s && b.mv >= 1 && !b.drag) under(c, g, x, y, b.mat.nom); });
      });
      bk.forEach(function (b) {
        if (b.pan === null && b.mv >= 1 && !b.drag) {
          var tp = table(g, b.home);
          draw(b, tp.x, tp.y);
          vessel(c, tp.x - b.home * g.bw * 0.05, tp.y - g.bh - g.bh * 0.45, b.mat, -b.home, g.bw * 1.1, b.vis, t, tp.y - 3 - b.vol / CAP * (g.bh - 10));
        }
      });
      // en mouvement ou tenu en main : par-dessus tout le reste
      bk.forEach(function (b) {
        if (b.drag || b.mv < 1) { var p = where(b, g); draw(b, p.x, p.y, { noLabel: true, lift: b.drag }); }
      });
    }

    function start() { build(); pour(); }
    function state() {
      var poured = bk.length === 2 && bk.every(function (b) { return okVol(b) && b.released && !b.pouring; });
      return { mode: mode, poured: poured, weighed: weighed, quizOk: quizOk };
    }
    return { start: start, pour: pour, place: place, quiz: quiz, train: train, state: state };
  })();

  /* =====================================================================
     LEÇON 3 : CALCULER UNE MASSE VOLUMIQUE (balance numérique)
     Modes : 'oil' (1L d'huile dans le bécher posé sur la balance), 'miel' (la bouteille se bloque : 2L),
             'div' (2L de miel : diviser par 2), 'sable' (bidon de 5L), 'sirop' (la bouteille se vide à 0,5L),
             'acet' (éprouvette, volume libre, calcul en fraction), 'train' (même chose avec une matière au hasard)
     ===================================================================== */
  // 2 décimales, virgule : 2.8 → « 2,80 »
  function fix2(x) { return (Math.round(x * 100) / 100).toFixed(2).replace('.', ','); }
  // Nombre tapé par l'élève (virgule ou point) ; NaN si ce n'est pas un nombre
  function parseNum(v) {
    v = String(v || '').replace(/\s/g, '').replace(',', '.');
    return /^(\d+\.?\d*|\.\d+)$/.test(v) ? parseFloat(v) : NaN;
  }
  // Géométrie de la leçon 3 : balance numérique au centre-gauche, paillasse à droite
  function g3(w, h) {
    var n = w < 520, g = { w: w, h: h, n: n, floor: h * 0.9, bx: w * 0.5 };
    g.SW = w * (n ? 0.46 : 0.32); g.bodyH = Math.max(24, h * 0.11);
    g.top = g.floor - g.bodyH - 6;                      // dessus du plateau de la balance
    g.bw = w * (n ? 0.2 : 0.14); g.bh = w * (n ? 0.27 : 0.19);
    g.jw = w * (n ? 0.36 : 0.24); g.jh = h * (n ? 0.66 : 0.66);
    g.ew = Math.max(28, w * (n ? 0.1 : 0.07)); g.eh = h * (n ? 0.58 : 0.55);
    return g;
  }
  // Remplissage d'un récipient (zone de découpe déjà posée) : grains ou liquide, de sy jusqu'à base
  function fillMat(c, ix0, ix1, sy, base, mat, size) {
    if (base - sy < 0.5) return;
    if (mat.grain) {
      var mound = Math.min(size * 0.05, (base - sy) * 0.6), xm = (ix0 + ix1) / 2;
      c.fillStyle = mat.col;
      c.beginPath(); c.moveTo(ix0, sy + mound * 0.4); c.quadraticCurveTo(xm, sy - mound, ix1, sy + mound * 0.4); c.lineTo(ix1, base); c.lineTo(ix0, base); c.closePath(); c.fill();
      c.save(); c.clip();
      var n = Math.min(2200, Math.round((ix1 - ix0) * (base - sy) / (14 * mat.grain))), gs = Math.max(1.4, size * 0.03 * mat.grain);
      for (var i = 0; i < n; i++) {
        c.fillStyle = i % 3 ? mat.dk : mat.lt;
        var px = ix0 + hash(i) * (ix1 - ix0), py = sy - mound + hash(i + 77) * (base - sy + mound);
        if (mat.grain >= 2) { c.beginPath(); c.ellipse(px, py, gs * 0.7, gs * 0.45, hash(i + 5) * 3, 0, TAU); c.fill(); }
        else c.fillRect(px, py, gs, gs);
      }
      c.restore();
    } else {
      if (mat.metal) {
        var mg = c.createLinearGradient(ix0, 0, ix1, 0);
        mg.addColorStop(0, '#8E98A2'); mg.addColorStop(0.45, '#E6EBEF'); mg.addColorStop(1, '#7D8791');
        c.fillStyle = mg;
      } else c.fillStyle = mat.col;
      c.fillRect(ix0, sy, ix1 - ix0, base - sy);
      c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(ix0, sy, ix1 - ix0, 2.5);
      c.strokeStyle = 'rgba(46,58,70,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ix0, sy); c.lineTo(ix1, sy); c.stroke();
    }
  }
  // Trait en tirets (repère « 1L ») de x0 à x1
  function dashLine(c, x0, x1, y) {
    c.save(); c.setLineDash([7, 5]); c.strokeStyle = '#2E3A46'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.restore();
  }
  // Balance numérique : plateau en inox, écran à cristaux liquides (2 décimales, en kg)
  function digiScale(c, g, kg) {
    var x = g.bx, W = g.SW, H = g.bodyH, y0 = g.floor - H;
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(x, g.floor + 1, W * 0.55, 5, 0, 0, TAU); c.fill();
    c.fillStyle = '#4A545C'; rr(c, x - W * 0.44, g.floor - 4, W * 0.12, 6, 2); c.fill(); rr(c, x + W * 0.32, g.floor - 4, W * 0.12, 6, 2); c.fill();
    var gr = c.createLinearGradient(0, y0, 0, g.floor);
    gr.addColorStop(0, '#F6F8FA'); gr.addColorStop(0.5, '#DCE2E7'); gr.addColorStop(1, '#A9B4BD');
    rr(c, x - W / 2, y0, W, H - 2, Math.min(10, H * 0.3)); c.fillStyle = gr; c.fill();
    c.strokeStyle = '#6E7C88'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; rr(c, x - W * 0.47, y0 + 2, W * 0.94, 3, 1.5); c.fill();
    // colonne et plateau
    c.fillStyle = '#7E8B96'; c.fillRect(x - W * 0.07, g.top + 4, W * 0.14, y0 - g.top - 3);
    var pg = c.createLinearGradient(x - W * 0.44, 0, x + W * 0.44, 0);
    pg.addColorStop(0, '#AEB9C2'); pg.addColorStop(0.3, '#F7F9FA'); pg.addColorStop(0.6, '#CDD5DC'); pg.addColorStop(1, '#9CA8B2');
    rr(c, x - W * 0.44, g.top, W * 0.88, 6, 3); c.fillStyle = pg; c.fill(); c.strokeStyle = '#6E7C88'; c.lineWidth = 1; c.stroke();
    // écran
    var lw = W * 0.5, lh = H * 0.58, lx = x - W * 0.42, ly = y0 + (H - lh) / 2 - 1;
    c.fillStyle = '#2F3A42'; rr(c, lx - 3, ly - 3, lw + 6, lh + 6, 5); c.fill();
    var lg = c.createLinearGradient(0, ly, 0, ly + lh);
    lg.addColorStop(0, '#CFE0B8'); lg.addColorStop(1, '#AFC596');
    c.fillStyle = lg; rr(c, lx, ly, lw, lh, 3); c.fill();
    c.fillStyle = '#1D2A18'; c.textBaseline = 'middle';
    c.font = '800 ' + Math.round(lh * 0.78) + 'px Nunito, sans-serif'; c.textAlign = 'right';
    c.fillText(fix2(kg), lx + lw - lh * 0.95, ly + lh / 2 + 1);
    c.font = '800 ' + Math.round(lh * 0.45) + 'px Nunito, sans-serif'; c.textAlign = 'left';
    c.fillText('kg', lx + lw - lh * 0.85, ly + lh / 2 + 1);
    c.textBaseline = 'alphabetic';
    // bouton
    var bxx = x + W * 0.3, byy = y0 + H / 2 - 1, br = H * 0.17;
    c.fillStyle = '#3E4A54'; c.beginPath(); c.arc(bxx, byy + 1.5, br, 0, TAU); c.fill();
    c.fillStyle = '#E0573E'; c.beginPath(); c.arc(bxx, byy, br, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(bxx - br * 0.3, byy - br * 0.3, br * 0.35, 0, TAU); c.fill();
  }
  // Bidon transparent gradué de litre en litre (cap : hauteur utile en L)
  function jerrican(c, x, base, jw, jh, mat, vol, cap, blinkA, pale) {
    var x0 = x - jw / 2, top = base - jh, r = Math.min(14, jw * 0.12);
    c.lineCap = 'round'; c.strokeStyle = '#7E95A6'; c.lineWidth = Math.max(5, jw * 0.07);
    c.beginPath(); c.moveTo(x + jw * 0.04, top + 3); c.lineTo(x + jw * 0.08, top - jh * 0.08); c.lineTo(x + jw * 0.36, top - jh * 0.08); c.lineTo(x + jw * 0.42, top + 3); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x + jw * 0.09, top - jh * 0.085); c.lineTo(x + jw * 0.35, top - jh * 0.085); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.strokeStyle = '#7E95A6'; c.lineWidth = 1.5;
    rr(c, x - jw * 0.36, top - jh * 0.035, jw * 0.16, jh * 0.045, 2); c.fill(); c.stroke();
    c.fillStyle = '#E0573E'; rr(c, x - jw * 0.38, top - jh * 0.085, jw * 0.2, jh * 0.055, 3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - jw * 0.36, top - jh * 0.08, jw * 0.05, jh * 0.04);
    rr(c, x0, top, jw, jh, r); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill();
    var ib = base - 4, k = (jh - 8) / cap;
    c.save(); rr(c, x0 + 3, top + 3, jw - 6, jh - 6, r * 0.8); c.clip();
    fillMat(c, x0, x0 + jw, ib - vol * k, base, mat, jw * 0.55);
    if (blinkA > 0) { c.globalAlpha = blinkA; c.fillStyle = pale; c.fillRect(x0, ib - k, jw, k + 6); c.globalAlpha = 1; }
    c.restore();
    var fs = Math.max(10, Math.round(jw * 0.11));
    for (var v = 1; v <= Math.floor(cap); v++) {
      var y = ib - v * k;
      c.strokeStyle = '#4E6375'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x0 - 4, y); c.lineTo(x0 + jw * 0.14, y); c.stroke();
      c.font = '800 ' + fs + 'px Nunito, sans-serif'; c.textAlign = 'right';
      c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(v + 'L', x0 - 7, y + fs * 0.35);
      c.fillStyle = '#2E3A46'; c.fillText(v + 'L', x0 - 7, y + fs * 0.35);
    }
    rr(c, x0, top, jw, jh, r); c.strokeStyle = '#7E95A6'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x0 + jw * 0.88, top + jh * 0.1); c.lineTo(x0 + jw * 0.88, base - jh * 0.12); c.stroke();
    if (blinkA >= 0) dashLine(c, x0 - 6, x0 + jw + 6, ib - k);
  }
  // Éprouvette graduée tous les 0,1L jusqu'à 2L
  function tube(c, x, base, ew, eh, mat, vol) {
    var fb = base - 7, top = base - eh, x0 = x - ew / 2, x1 = x + ew / 2, ib = fb - 3, k = (ib - top - 10) / 2.1;
    c.fillStyle = 'rgba(255,255,255,.75)'; c.strokeStyle = '#6F8597'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x - ew * 1.15, base); c.lineTo(x - ew * 0.9, fb); c.lineTo(x + ew * 0.9, fb); c.lineTo(x + ew * 1.15, base); c.closePath(); c.fill(); c.stroke();
    function shape() {
      c.beginPath(); c.moveTo(x0 - 5, top); c.lineTo(x0, top + 6); c.lineTo(x0, fb - 3); c.quadraticCurveTo(x0, fb, x0 + 3, fb);
      c.lineTo(x1 - 3, fb); c.quadraticCurveTo(x1, fb, x1, fb - 3); c.lineTo(x1, top);
    }
    shape(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
    c.save(); c.beginPath(); c.rect(x0 + 2, top, ew - 4, ib - top + 1.5); c.clip();
    fillMat(c, x0 + 2, x1 - 2, ib - vol * k, ib + 1.5, mat, ew);
    c.restore();
    var fs = Math.max(10, Math.round(ew * 0.32));
    for (var i = 1; i <= 20; i++) {
      var v = i / 10, y = ib - v * k, maj = i % 5 === 0;
      c.strokeStyle = '#4E6375'; c.lineWidth = maj ? 1.8 : 1;
      c.beginPath(); c.moveTo(x1 - (maj ? ew * 0.6 : ew * 0.32), y); c.lineTo(x1, y); c.stroke();
      if (maj) {
        var t = String(v).replace('.', ',') + 'L';
        c.font = '800 ' + fs + 'px Nunito, sans-serif'; c.textAlign = 'left';
        c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(t, x1 + 5, y + fs * 0.35);
        c.fillStyle = '#2E3A46'; c.fillText(t, x1 + 5, y + fs * 0.35);
      }
    }
    shape(); c.strokeStyle = '#6F8597'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x0 + ew * 0.22, top + 12); c.lineTo(x0 + ew * 0.22, fb - 10); c.stroke();
  }

  var L3 = (function () {
    var built = false, mode = '', t = 0, G = null, o = {};
    var mat = MATS.huile, vol = 0, stock = Infinity, pouring = false, released = false, stuck = false, vis = 0, pourTo = null;
    var phrases = [], nextPhr = 0, phrN = 0, emptied = false;
    var done = false, okT = 0, solved = false, score = 0, lastKey = '', stopHold = null, hooks = null;
    var TOL = 0.05;
    var PHR = ['Hé, arrête !', 'Stop !', 'Ça va déborder !', 'Lâche ce bouton !', 'Ça ne s\'arrête plus !', 'Mais qu\'est-ce qui se passe ?!'];
    var TRAIN = KEYS.filter(function (k) { return !MATS[k].grain; });

    function build() {
      if (built) return;
      built = true;
      $('rh3-host').innerHTML =
        '<div class="mv-stage mv-stage--wide rh-stage3"><canvas class="mv-cv" id="rh3-cv"></canvas>' + ctrlHTML('rh3', 'l', '') +
          '<button type="button" class="btn-primary rh-next" id="rh3-next">Matière suivante</button></div>' +
        '<p class="mv-hint rh-hint" id="rh3-hint"></p>' +
        '<div class="rh-calcbox" id="rh3-calc"></div>' +
        '<div class="ex-actions rh-acts" id="rh3-acts" hidden><button type="button" class="btn-primary" id="rh3-ok">Valider</button></div>' +
        '<p class="mv-msg" id="rh3-msg"></p>';
      stopHold = holdBtn($('rh3-hold'), press, release);
      $('rh3-ok').addEventListener('click', validate);
      $('rh3-empty').addEventListener('click', function () {
        if (solved || pouring) return;
        vol = 0; released = false; msg('', ''); sync(); update();
      });
      $('rh3-next').addEventListener('click', function () { if (mode === 'train' && solved) train(true); });
      $('rh3-calc').addEventListener('input', update);
      anim('screen-rho3', frame);
    }
    function msg(html, kind) { var m = $('rh3-msg'); m.innerHTML = html; m.className = 'mv-msg' + (kind ? ' mv-msg--' + kind : ''); }
    function shown() { return Math.round(mat.rho * vol * 100) / 100; }  // masse affichée par la balance (kg)

    /* ---------- Calcul sous l'animation (divisions écrites en fraction) ---------- */
    function inp(id) { return '<input type="text" inputmode="decimal" class="rh-in" id="' + id + '" autocomplete="off" spellcheck="false" aria-label="Nombre">'; }
    function frac(n, d) { return '<span class="rh-frac"><span class="rh-frac__n">' + n + '</span><span class="rh-frac__d">' + d + '</span></span>'; }
    function res(u) { return '<span>=</span><b class="rh-calc__r" id="rh3-r">…</b><span>' + u + '</span>'; }
    function calcHTML(kind) {
      var m = '<span class="rh-calc__m">' + fix2(shown()) + ' kg</span>';
      if (kind === 'div') return '<div class="rh-calc">' + frac(m, inp('rh3-a')) + res('kg') + '</div>';
      if (kind === 'vol') return '<div class="rh-calc rh-calc--rule"><span>masse volumique =</span>' + frac('<span>masse</span>', '<span>volume</span>') + '</div>' +
        '<div class="rh-calc"><span>masse volumique =</span>' + frac(m, inp('rh3-a')) + res('kg/L') + '</div>';
      if (kind === 'frac') return '<div class="rh-calc"><span>masse volumique =</span>' +
        frac(inp('rh3-a'), inp('rh3-b')) + res('kg/L') + '</div>';
      return '';
    }
    function update() {
      if (!o.calc || !$('rh3-a')) return;
      var a = parseNum($('rh3-a').value), b = o.calc === 'frac' ? parseNum($('rh3-b').value) : NaN, r = NaN, good = false;
      if (o.calc === 'frac') {
        if (a >= 0 && b > 0) r = a / b;
        good = !pouring && vol >= 0.1 - 1e-6 && Math.abs(a - shown()) < 0.001 && Math.abs(b - vol) < 0.001;
        if (mode === 'chal') {                            // Challenge : le calcul se fait tout seul, mais il faut valider
          $('rh3-calc').querySelectorAll('.rh-in').forEach(function (x) { x.classList.remove('is-bad'); });
          $('rh3-r').textContent = isFinite(r) ? nb(r) : '…';
          return;
        }
      } else {
        if (a > 0) r = shown() / a;
        good = Math.abs(a - o.target) < 1e-9;
      }
      $('rh3-r').textContent = isFinite(r) ? nb(r) : '…';
      if (good && !solved) solve(r);
    }
    function solve(r) {
      solved = true; done = true;
      $('rh3-calc').querySelectorAll('.rh-in').forEach(function (x) { x.classList.add('is-ok'); x.readOnly = true; });
      msg(mode === 'chal' ? 'Bravo ! La masse volumique ' + mat.du + ' est d\'environ <b>' + nb(r) + ' kg/L</b>.'
        : mode === 'div' ? 'Bravo ! ' + frac('2,80', '2') + ' = 1,40 : 1L de miel pèse <b>1,4 kg</b>. La masse volumique du miel est de <b>1,4 kg/L</b>.'
        : mode === 'sable' ? 'Bravo ! ' + frac('10,00', '5') + ' = 2,00 : 1L de sable pèse <b>2 kg</b>. La masse volumique du sable est de <b>2 kg/L</b>.'
        : mode === 'sirop' ? 'Bravo ! ' + frac('0,65', '0,5') + ' = 1,30 : si 0,5L de sirop pèse 0,65 kg, alors 1L pèse deux fois plus. La masse volumique du sirop est de <b>1,3 kg/L</b>.'
        : 'Bravo ! D\'après tes mesures, la masse volumique ' + mat.du + ' est d\'environ <b>' + nb(r) + ' kg/L</b>.', 'ok');
      if (mode === 'train') { score++; hint(); }
      sync();
      var el = $('rh3-r');
      if (window.Confetti && $('confetti-canvas') && el) {
        try { var rc = el.getBoundingClientRect(); window.Confetti.burst($('confetti-canvas'), rc.left + rc.width / 2, rc.top + rc.height / 2); } catch (x) { /* décoratif */ }
      }
    }

    /* ---------- Verser ---------- */
    function canPour() { return !solved && !done && stock > 1e-6 && vol < o.cap - 1e-6 && pourTo === null; }
    function press() {
      if (!canPour()) return;
      pouring = true;
      if (mode === 'miel') stuck = true;
      msg('', '');
    }
    function release() {
      released = true;
      if (stuck) { sync(); return; }                      // la bouteille de miel est bloquée : elle continue de couler
      if (!pouring) return;
      if (o.grad) {                                       // éprouvette : on finit de verser jusqu'à la graduation suivante
        pourTo = Math.min(o.cap, Math.ceil(vol * 10 - 1e-6) / 10);
        if (vol >= pourTo - 1e-9) stopAt(pourTo);
        return;
      }
      pouring = false;
      if (mode === 'oil') {
        if (Math.abs(vol - 1) <= TOL) vol = 1;            // au trait : exactement 1L
        else if (vol > 1) msg('Trop d\'huile : tu as dépassé le trait 1L. Vide le bécher et recommence.', 'bad');
      }
      sync(); update();
    }
    function stopAt(v) { vol = v; pouring = false; pourTo = null; sync(); update(); }
    // Challenge : la masse affichée et le volume lu doivent être dans les cases
    function validate() {
      if (mode !== 'chal' || solved) return;
      if (pouring || pourTo !== null) return;
      var ea = $('rh3-a'), eb = $('rh3-b'), a = parseNum(ea.value), b = parseNum(eb.value);
      var oka = vol >= 0.1 - 1e-6 && Math.abs(a - shown()) < 0.001, okb = vol >= 0.1 - 1e-6 && Math.abs(b - vol) < 0.001;
      if (oka && okb) {
        solve(a / b);
        if (hooks) hooks.onSolved();
        return;
      }
      ea.classList.toggle('is-ok', oka); ea.classList.toggle('is-bad', !oka);
      eb.classList.toggle('is-ok', okb); eb.classList.toggle('is-bad', !okb);
      msg(vol < 0.1 - 1e-6 ? 'Verse d\'abord un peu ' + mat.de + ' dans l\'éprouvette.'
        : 'Ce n\'est pas ça : écris la masse affichée par la balance et le volume lu sur l\'éprouvette.', 'bad');
      shake($('rh3-ok'));
      if (hooks) hooks.onFail();
    }
    function sync() {
      var off = !o.pour || solved || done || (o.stock && emptied);
      $('rh3-ctrl').classList.toggle('rh-off', !!off);
      $('rh3-hold').disabled = stuck || pourTo !== null || stock <= 1e-6;
      $('rh3-empty').style.display = o.empty ? '' : 'none';
      $('rh3-empty').classList.toggle('is-shown', !!o.empty && released && !pouring && vol > 0);
      $('rh3-next').classList.toggle('is-shown', mode === 'train' && solved);
      $('rh3-acts').hidden = mode !== 'chal' || solved;
    }
    function hint() {
      $('rh3-hint').textContent = mode === 'train' ? (score ? 'Calculs réussis : ' + score : 'Verse, lis la masse et le volume, puis calcule.') : (o.hint || '');
    }

    /* ---------- Les étapes ---------- */
    function setup(m, opt) {
      build();
      if (stopHold) stopHold();
      mode = m; o = opt; mat = MATS[opt.mat]; hooks = null;
      vol = opt.vol || 0; stock = opt.stock || Infinity; pouring = false; released = false; stuck = false; vis = 0; pourTo = null;
      phrases = []; phrN = 0; emptied = false; nextPhr = 0;
      done = false; okT = 0; solved = false;
      $('rh3-hold').textContent = 'Verser ' + mat.du;
      $('rh3-calc').innerHTML = opt.calcLater ? '' : calcHTML(opt.calc);
      msg('', '');
      hint(); sync();
    }
    // bécher gradué jusqu'à 1L (cap 1,1) ou jusqu'à 2,5L pour le miel
    function oil() { setup('oil', { mat: 'huile', box: 'beaker', cap: 1.1, pour: true, empty: true, hint: 'Verse 1L d\'huile dans le bécher posé sur la balance.' }); }
    function miel() { setup('miel', { mat: 'miel', box: 'beaker', cap: 2.5, pour: true, stock: 2, rate: 1 / 4, hint: 'Verse 1L de miel dans le bécher posé sur la balance.' }); }
    function div() { setup('div', { mat: 'miel', box: 'beaker', cap: 2.5, vol: 2, calc: 'div', target: 2, blink: true, pale: '#FBD9A0', hint: 'Par combien faut-il diviser la masse pour connaître celle d\'1L ?' }); }
    function sable() { setup('sable', { mat: 'sable', box: 'jar', cap: 5.45, vol: 5, calc: 'div', target: 5, blink: true, pale: '#FFF4DA', hint: 'Par combien faut-il diviser la masse pour connaître celle d\'1L ?' }); }
    function sirop() { setup('sirop', { mat: 'sirop', box: 'beaker', cap: 1.1, pour: true, stock: 0.5, rate: 1 / 6, calc: 'vol', calcLater: true, target: 0.5, hint: 'Verse le sirop dans le bécher posé sur la balance.' }); }
    function acet() { setup('acet', { mat: 'acetone', box: 'tube', cap: 2, pour: true, empty: true, grad: true, calc: 'frac', hint: 'Verse le volume que tu veux, puis remplis le calcul.' }); }
    function train(nextOne) {
      var k, n = 0;
      do { k = TRAIN[Math.floor(Math.random() * TRAIN.length)]; n++; } while (k === lastKey && n < 50);
      lastKey = k;
      if (!nextOne) score = 0;
      setup('train', { mat: k, box: 'tube', cap: 2, pour: true, empty: true, grad: true, calc: 'frac' });
    }
    // Challenge (3 points) : un liquide au hasard, verser ce qu'on veut, remplir le calcul, puis valider
    function chal(h) {
      setup('chal', { mat: pick(TRAIN), box: 'tube', cap: 2, pour: true, empty: true, grad: true, calc: 'frac' });
      hooks = h || null;
      $('rh3-hint').textContent = 'Verse le volume que tu veux, puis remplis le calcul de la masse volumique ' + mat.du + '.';
      sync();
    }

    /* ---------- Animation ---------- */
    function frame(dt) {
      t += dt;
      var F = fit($('rh3-cv')), c = F.c, g = g3(F.w, F.h);
      G = g;
      if (!mode) return;
      if (pouring) {
        var dv = Math.min((o.rate || 1 / 3) * dt, stock, o.cap - vol);
        if (pourTo !== null) dv = Math.min(dv, pourTo - vol);
        vol += dv; stock -= dv;
        if (pourTo !== null && vol >= pourTo - 1e-9) stopAt(pourTo);
        else if (vol >= o.cap - 1e-6) { pouring = false; sync(); update(); }
        if (stock <= 1e-6) {
          pouring = false; stuck = false; emptied = true; stock = 0;
          vol = Math.round(vol * 1000) / 1000;
          if (mode === 'miel') msg('Oups… On a plus d\'1L, mais ce n\'est pas grave : on va se débrouiller !', 'ok');
          if (mode === 'sirop') {
            msg('La bouteille est vide : il n\'y avait que <b>0,5L</b> de sirop. Calcule quand même sa masse volumique.', '');
            $('rh3-calc').innerHTML = calcHTML('vol');
          }
          $('rh3-hold').classList.remove('is-on');
          sync();
        }
      }
      var panic = stuck && stock > 0 && vol > 1;            // miel : les petits mots et le tremblement, une fois 1L dépassé
      if (panic) {
        nextPhr -= dt;
        if (nextPhr <= 0) { phrases.push({ s: PHR[phrN % PHR.length], t0: t, i: phrN }); phrN++; nextPhr = 0.75; }
      }
      vis = clamp(vis + (pouring ? dt : -dt) * 6, 0, 1);
      if (mode === 'oil' && !done) {
        okT = !pouring && vol === 1 ? okT + dt : 0;
        if (okT > 0.5) { done = true; msg('La balance indique <b>0,92 kg</b> : 1L d\'huile pèse 0,92 kg. La masse volumique de l\'huile est donc de <b>0,92 kg/L</b>.', 'ok'); sync(); }
      }
      if (mode === 'miel' && emptied && !done) { okT += dt; if (okT > 1) done = true; }

      room(c, g);
      digiScale(c, g, shown());
      var x = g.bx, y = g.top, blinkA = o.blink ? 0.85 * (0.5 - 0.5 * Math.cos(t * Math.PI * 0.9)) : -1, topY, level;
      if (o.box === 'jar') {
        jerrican(c, x, y, g.jw, g.jh, mat, vol, o.cap, blinkA, o.pale);
        topY = y - g.jh;
      } else if (o.box === 'tube') {
        tube(c, x, y, g.ew, g.eh, mat, vol);
        topY = y - g.eh;
        level = y - 10 - vol * ((g.eh - 20) / 2.1);
      } else {
        beaker(c, x, y, g.bw, g.bh, mat, vol / o.cap, { cap: o.cap, okLine: mode === 'oil' && vol === 1 });
        topY = y - g.bh;
        level = y - 3 - vol / o.cap * (g.bh - 10);
        if (o.blink) {
          var x0 = x - g.bw / 2 + 2.5, x1 = x + g.bw / 2 - 2.5, y1 = y - 3 - 1 / o.cap * (g.bh - 10), r = g.bw * 0.14, bb = y - 2.5;
          c.save();
          c.beginPath(); c.moveTo(x0, y1); c.lineTo(x0, bb - r); c.quadraticCurveTo(x0, bb, x0 + r, bb); c.lineTo(x1 - r, bb); c.quadraticCurveTo(x1, bb, x1, bb - r); c.lineTo(x1, y1); c.closePath();
          c.globalAlpha = blinkA; c.fillStyle = o.pale; c.fill(); c.restore();
          dashLine(c, x0 - 8, x1 + 8, y1);
        }
      }
      // la bouteille qui verse, bec au-dessus du récipient, corps vers la droite ; elle se vide si elle contient peu
      if (o.pour && level !== undefined) {
        var tipX = x + (o.box === 'tube' ? 0 : g.bw * 0.2), tipY = topY - (o.box === 'tube' ? 6 : g.bh * 0.2);
        if (panic) tipX += Math.sin(t * 40) * 1.6;
        var full = o.stock ? 0.05 + 0.6 * stock / o.stock : 0.55;
        vessel(c, tipX, tipY, mat, 1, g.bw * (o.box === 'tube' ? (g.n ? 0.8 : 0.75) : g.n ? 0.95 : 0.9), vis, t, level, full);
      }
      // les petits mots (apparaissent et disparaissent en fondu)
      phrases = phrases.filter(function (ph) { return t - ph.t0 < 1.4; });
      phrases.forEach(function (ph) {
        var age = t - ph.t0, a = Math.min(1, age / 0.15) * (age > 0.9 ? Math.max(0, 1 - (age - 0.9) / 0.5) : 1);
        var side = ph.i % 2 ? 1 : -1, px = g.bx + side * g.w * (g.n ? 0.26 : 0.27), py = g.h * (0.3 + 0.13 * (ph.i % 3)) - age * 8;
        c.save(); c.globalAlpha = a;
        var fs = Math.max(15, Math.round(g.w / 32));
        c.font = '900 ' + fs + 'px Nunito, sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round';
        var tw = c.measureText(ph.s).width; px = clamp(px, tw / 2 + 6, g.w - tw / 2 - 6);
        c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeText(ph.s, px, py);
        c.fillStyle = '#D2402F'; c.fillText(ph.s, px, py);
        c.restore();
      });
    }

    function start() { build(); oil(); }
    function state() { return { mode: mode, done: done, vol: vol, kg: shown(), pouring: pouring }; }
    return { start: start, oil: oil, miel: miel, div: div, sable: sable, sirop: sirop, acet: acet, train: function () { train(false); }, chal: chal,
      quit: function () { hooks = null; }, state: state };
  })();

  /* =====================================================================
     LEÇON 4 DU GROUPE : LES FORMULES (ρ = m / V, m = ρ × V, V = m / ρ)
     Modes : 'rho' (eau salée dans l'éprouvette : calculer ρ), 'mass' (éthanol : calculer m puis verser dans une carafe
             sur la balance), 'vol' (sucre : calculer V puis remplir un verre doseur, sans balance)
     ===================================================================== */
  var ETH = { nom: 'Éthanol', de: 'd\'éthanol', du: 'de l\'éthanol', rho: 0.8, col: '#B5DDF0' };   // 0,789 arrondi : 0,8 × 1,2 = 0,96 tombe juste
  // Carafe décorative (non graduée) : demi-largeur relative selon la hauteur u (0 fond, 1 bord) ; contenance 1,8L jusqu'au bord
  var CAR = (function () {
    var N = 120, hw = [], cum = [0], CAPV = 1.8, i;
    function prof(u) { return u < 0.8 ? 0.6 + 0.4 * Math.sin(Math.PI * u / 0.8) : 0.6 + (u - 0.8) * 1.2; }
    for (i = 0; i <= N; i++) hw.push(prof(i / N));
    for (i = 1; i <= N; i++) { var m = (hw[i - 1] + hw[i]) / 2; cum.push(cum[i - 1] + m * m); }
    var tot = cum[N];
    cum = cum.map(function (v) { return v / tot * CAPV; });
    return {
      prof: prof, cap: CAPV,
      u: function (v) {                                   // hauteur relative du liquide pour un volume v (L)
        v = clamp(v, 0, CAPV);
        for (var k = 1; k <= N; k++) if (cum[k] >= v) return (k - 1 + (v - cum[k - 1]) / (cum[k] - cum[k - 1] || 1)) / N;
        return 1;
      }
    };
  })();
  function carafe(c, x, base, cw, ch, mat, vol, mark) {
    var bot = base - 7, top = bot - ch;
    function side(d, s) {                                // bord (d : épaisseur en plus) ; s = -1 gauche, 1 droite
      var pts = [];
      for (var i = 0; i <= 40; i++) { var u = i / 40; pts.push([x + s * (CAR.prof(u) * cw / 2 + d), bot - u * ch]); }
      return pts;
    }
    function path(d) {
      var l = side(d, -1), r = side(d, 1).reverse();
      c.beginPath(); c.moveTo(l[0][0], l[0][1]);
      l.concat(r).forEach(function (p) { c.lineTo(p[0], p[1]); });
      c.closePath();
    }
    // pied en verre épais
    var fg = c.createLinearGradient(x - cw * 0.35, 0, x + cw * 0.35, 0);
    fg.addColorStop(0, 'rgba(160,200,220,.6)'); fg.addColorStop(0.4, 'rgba(255,255,255,.9)'); fg.addColorStop(1, 'rgba(140,180,200,.6)');
    rr(c, x - cw * 0.34, bot - 1, cw * 0.68, 8, 3); c.fillStyle = fg; c.fill(); c.strokeStyle = '#7E95A6'; c.lineWidth = 1.2; c.stroke();
    path(3); c.fillStyle = 'rgba(225,242,250,.55)'; c.fill();
    // liquide
    if (vol > 0.001) {
      var yl = bot - CAR.u(vol) * ch;
      c.save(); path(0); c.clip();
      fillMat(c, x - cw, x + cw, yl, bot + 1, mat, cw * 0.5);
      c.restore();
    }
    // décor gravé : une frise de losanges et des côtes verticales
    c.save(); path(0); c.clip();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2;
    var yb = bot - 0.62 * ch, hb = ch * 0.06, wd = CAR.prof(0.62) * cw;
    for (var k = -6; k <= 6; k++) {
      var cx = x + k * hb * 1.4;
      if (Math.abs(cx - x) > wd / 2 - 4) continue;
      c.beginPath(); c.moveTo(cx, yb - hb); c.lineTo(cx + hb * 0.7, yb); c.lineTo(cx, yb + hb); c.lineTo(cx - hb * 0.7, yb); c.closePath(); c.stroke();
    }
    c.strokeStyle = 'rgba(126,149,166,.25)';
    [-0.5, -0.2, 0.2, 0.5].forEach(function (f) { c.beginPath(); c.moveTo(x + f * cw * 0.6, bot - 4); c.quadraticCurveTo(x + f * cw * 1.0, bot - ch * 0.4, x + f * cw * 0.6, bot - ch * 0.78); c.stroke(); });
    c.restore();
    // reflets, bord et contour
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); var l1 = side(-6, -1);
    for (var j = 8; j <= 26; j++) { if (j === 8) c.moveTo(l1[j][0], l1[j][1]); else c.lineTo(l1[j][0], l1[j][1]); }
    c.stroke();
    path(3); c.strokeStyle = '#7E95A6'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    var rw = CAR.prof(1) * cw / 2 + 3;
    c.strokeStyle = '#9DB2C1'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, top, rw, 4, 0, 0, TAU); c.stroke();
    if (mark) {                                          // trait au volume voulu, une fois réussi
      var ym = bot - CAR.u(mark.v) * ch, wm = CAR.prof(CAR.u(mark.v)) * cw / 2 + 8;
      c.strokeStyle = '#1FA35A'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - wm, ym); c.lineTo(x + wm, ym); c.stroke();
      label(c, x + wm + 26, ym + 5, mark.t, Math.max(12, Math.round(cw * 0.12)));
    }
  }
  // Verre doseur de cuisine : gradué tous les 0,05L jusqu'à 0,5L (traits longs et nombres tous les 0,1L), anse à droite
  function jug(c, x, base, jw, jh, mat, vol, mark) {
    var x0 = x - jw / 2, x1 = x + jw / 2, top = base - jh, cap = 0.5, ib = base - 4, k = (jh * 0.86 - 4) / cap;
    c.strokeStyle = 'rgba(126,149,166,.9)'; c.lineWidth = Math.max(6, jw * 0.1); c.lineCap = 'round';
    c.beginPath(); c.moveTo(x1 - 2, top + jh * 0.15); c.quadraticCurveTo(x1 + jw * 0.38, top + jh * 0.2, x1 + jw * 0.3, top + jh * 0.5); c.quadraticCurveTo(x1 + jw * 0.24, top + jh * 0.75, x1 - 2, top + jh * 0.78); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x1 + jw * 0.08, top + jh * 0.2); c.quadraticCurveTo(x1 + jw * 0.3, top + jh * 0.26, x1 + jw * 0.26, top + jh * 0.48); c.stroke();
    function shape() {
      c.beginPath(); c.moveTo(x0 - jw * 0.12, top - 4); c.lineTo(x0, top + jh * 0.08); c.lineTo(x0, base - 8); c.quadraticCurveTo(x0, base, x0 + 8, base);
      c.lineTo(x1 - 8, base); c.quadraticCurveTo(x1, base, x1, base - 8); c.lineTo(x1, top); c.closePath();
    }
    shape(); c.fillStyle = 'rgba(232,246,252,.6)'; c.fill();
    c.save(); shape(); c.clip(); fillMat(c, x0, x1, ib - vol * k, base, mat, jw * 0.7); c.restore();
    var fs = clamp(Math.round(jw * 0.11), 10, 15);
    for (var i = 1; i <= 10; i++) {
      var v = i * 0.05, y = ib - v * k, maj = i % 2 === 0;
      c.strokeStyle = '#4E6375'; c.lineWidth = maj ? 1.8 : 1.2;
      c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + (maj ? jw * 0.3 : jw * 0.17), y); c.stroke();
      if (maj) {
        var t = String(Math.round(v * 10) / 10).replace('.', ',') + 'L';
        c.font = '800 ' + fs + 'px Nunito, sans-serif'; c.textAlign = 'left';
        c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(t, x0 + jw * 0.34, y + fs * 0.35);
        c.fillStyle = '#2E3A46'; c.fillText(t, x0 + jw * 0.34, y + fs * 0.35);
      }
    }
    shape(); c.strokeStyle = '#7E95A6'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x1 - jw * 0.12, top + jh * 0.12); c.lineTo(x1 - jw * 0.12, base - jh * 0.12); c.stroke();
    if (mark) tag(c, x, top - 8, mark);
  }

  var L4 = (function () {
    var built = false, mode = '', t = 0, o = {}, mat = MATS.eausalee, vol = 0, pouring = false, released = false, vis = 0;
    var calcOk = false, done = false, stopHold = null;
    // entraînement et Challenge
    var dr = null, drScore = { ok: 0, n: 0 }, firstTry = true, hooks = null, holdT = 0, pourTo = null, lastK = '';
    var LIQS = KEYS.filter(function (k) { return !MATS[k].grain && k !== 'mercure'; }), GRAINS = KEYS.filter(function (k) { return MATS[k].grain; });
    function fr(n, d) { return '<span class="rh-frac"><span class="rh-frac__n">' + n + '</span><span class="rh-frac__d">' + d + '</span></span>'; }
    function inp(id) { return '<input type="text" inputmode="decimal" class="rh-in" id="' + id + '" autocomplete="off" spellcheck="false" aria-label="Nombre">'; }
    function L(s) { return '<span class="rh-calc__l">' + s + '</span>'; }
    function G(s) { return '<span class="rh-grp">' + s + '</span>'; }   // groupe insécable : la formule, puis les valeurs

    function build() {
      if (built) return;
      built = true;
      $('rh4-host').innerHTML =
        '<div class="mv-stage mv-stage--wide rh-stage3"><canvas class="mv-cv" id="rh4-cv"></canvas>' + ctrlHTML('rh4', 'l', '') + '</div>' +
        '<p class="mv-hint rh-hint" id="rh4-hint"></p>' +
        '<div class="rh-calcbox" id="rh4-calc"></div>' +
        '<div class="ex-actions rh-acts" id="rh4-acts" hidden>' +
          '<button type="button" class="btn-secondary" data-a="f">Formules</button>' +
          '<button type="button" class="btn-primary" data-a="ok">Valider</button>' +
          '<button type="button" class="btn-primary" data-a="next" hidden>Question suivante</button></div>' +
        '<p class="mv-msg" id="rh4-msg"></p>';
      stopHold = holdBtn($('rh4-hold'), function () { if (calcOk && !done && vol < o.cap && pourTo === null) { pouring = true; holdT = 0; msg('', ''); } }, release);
      $('rh4-empty').addEventListener('click', function () { if (!done && !pouring && pourTo === null) { vol = 0; released = false; msg('', ''); sync(); } });
      $('rh4-acts').addEventListener('click', function (e) {
        var b = e.target.closest('button'), a = b && b.getAttribute('data-a');
        if (a === 'f') formulas();
        else if (a === 'ok') validate();
        else if (a === 'next' && dr && done && !hooks) ask(null);
      });
      $('rh4-calc').addEventListener('input', check);
      anim('screen-rho4', frame);
    }
    function msg(html, kind) { var m = $('rh4-msg'); m.innerHTML = html; m.className = 'mv-msg' + (kind ? ' mv-msg--' + kind : ''); }
    function sync() {
      $('rh4-ctrl').classList.toggle('rh-off', !o.pour || !calcOk || done);
      $('rh4-empty').classList.toggle('is-shown', released && !pouring && vol > 0);
    }
    // Les trois cases : chacune devient verte quand elle est juste ; les trois justes → calcul réussi
    function check() {
      if (calcOk) return;
      var all = true;
      o.want.forEach(function (w, i) {
        var el = $('rh4-' + i), ok = Math.abs(parseNum(el.value) - w[0]) <= w[1];
        el.classList.toggle('is-ok', ok);
        if (!ok) all = false;
      });
      if (!all) return;
      calcOk = true;
      $('rh4-calc').querySelectorAll('.rh-in').forEach(function (x) { x.readOnly = true; });
      if (mode === 'rho') { done = true; msg('Bravo ! ρ = ' + fr('0,84', '0,7') + ' = 1,2 : la masse volumique de l\'eau salée est de <b>1,2 kg/L</b>.', 'ok'); }
      else if (mode === 'mass') msg('C\'est ça : il faut <b>0,96 kg</b> d\'éthanol. Verse maintenant l\'éthanol jusqu\'à ce que la balance indique cette masse.', 'ok');
      else msg('C\'est ça : il faut <b>0,25L</b> de sucre. Verse maintenant le sucre jusqu\'au bon trait du verre doseur.', 'ok');
      $('rh4-hint').textContent = o.hint2 || o.hint;
      sync();
    }
    function release() {
      if (!pouring) return;
      if (mode === 'drill') {                             // éprouvette, verre doseur : on finit de verser jusqu'à la graduation suivante
        released = true;
        if (dr.step) {
          pourTo = Math.min(o.cap, Math.round(Math.ceil(vol / dr.step - 1e-6) * dr.step * 1000) / 1000);
          if (vol >= pourTo - 1e-9) { vol = pourTo; pourTo = null; pouring = false; }
        } else pouring = false;
        sync();
        return;
      }
      pouring = false; released = true;
      if (Math.abs(vol - o.aim) <= o.tol) {
        vol = o.aim; done = true;
        msg(mode === 'mass' ? 'Bravo ! La balance indique 0,96 kg : il y a bien <b>1,2L</b> d\'éthanol dans la carafe.'
          : 'Bravo ! Il y a 0,25L de sucre dans le verre doseur, c\'est-à-dire <b>0,4 kg</b> : la bonne masse pour le gâteau.', 'ok');
      } else if (vol > o.aim) msg(mode === 'mass' ? 'Trop d\'éthanol : la balance dépasse la masse calculée. Vide la carafe et recommence.'
          : 'Trop de sucre : tu as dépassé le trait. Vide le verre doseur et recommence.', 'bad');
      else msg('', '');
      sync();
    }
    function setup(m, opt) {
      build();
      if (stopHold) stopHold();
      mode = m; o = opt; mat = opt.mat; vol = opt.vol || 0; pouring = false; released = false; vis = 0; calcOk = false; done = false;
      dr = null; hooks = null; pourTo = null;
      $('rh4-acts').hidden = true; $('rh4-hint').classList.remove('rh-q');
      $('rh4-hold').textContent = 'Verser ' + mat.du;
      $('rh4-calc').innerHTML = opt.calc;
      $('rh4-hint').textContent = opt.hint;
      msg('', ''); sync();
    }
    function rho() {
      setup('rho', { mat: MATS.eausalee, box: 'tube', vol: 0.7, want: [[0.84, 0.001], [0.7, 0.001], [1.2, 0.005]],
        hint: 'Lis la masse et le volume, puis calcule la masse volumique.',
        calc: '<div class="rh-calc">' + G(L('ρ =') + fr(L('m'), L('V'))) + G('<span>=</span>' + fr(inp('rh4-0'), inp('rh4-1')) +
          '<span>=</span>' + inp('rh4-2') + '<span>kg/L</span>') + '</div>' });
    }
    function mass() {
      setup('mass', { mat: ETH, box: 'carafe', pour: true, cap: 1.75, aim: 1.2, tol: 0.05, rate: 1 / 3, want: [[0.8, 0.001], [1.2, 0.001], [0.96, 0.001]],
        hint: 'L\'éthanol a une masse volumique de 0,8 kg/L : calcule la masse d\'1,2L d\'éthanol.', hint2: 'Verse l\'éthanol jusqu\'à ce que la balance indique la masse calculée.',
        calc: '<div class="rh-calc">' + G(L('m = ρ × V')) + G('<span>=</span>' + inp('rh4-0') + '<span>×</span>' + inp('rh4-1') +
          '<span>=</span>' + inp('rh4-2') + '<span>kg</span>') + '</div>' });
    }
    function volume() {
      setup('vol', { mat: MATS.sucre, box: 'jug', pour: true, cap: 0.5, aim: 0.25, tol: 0.012, rate: 0.1, want: [[0.4, 0.001], [1.6, 0.001], [0.25, 0.003]],
        hint: 'Calcule le volume de 0,4 kg de sucre.', hint2: 'Verse le sucre jusqu\'au trait du volume calculé.',
        calc: '<div class="rh-calc">' + G(L('V =') + fr(L('m'), L('ρ'))) + G('<span>=</span>' + fr(inp('rh4-0'), inp('rh4-1')) +
          '<span>=</span>' + inp('rh4-2') + '<span>L</span>') + '</div>' });
    }

    function frame(dt) {
      t += dt;
      var F = fit($('rh4-cv')), c = F.c, g = g3(F.w, F.h);
      if (!mode) return;
      if (mode === 'drill') {
        if (pouring) {                                    // on verse doucement au début : de petits appuis pour ajuster
          holdT += dt;
          var dv = o.rate * dt * (pourTo !== null ? 1 : Math.min(1, 0.12 + holdT * 0.9));
          vol = Math.min(o.cap, vol + dv);
          if (pourTo !== null && vol >= pourTo - 1e-9) { vol = pourTo; pourTo = null; pouring = false; sync(); }
          else if (vol >= o.cap) { vol = o.cap; pouring = false; pourTo = null; released = true; sync(); }
        }
      } else if (pouring) { vol = Math.min(o.cap, vol + o.rate * dt); if (vol >= o.cap) release(); }
      vis = clamp(vis + (pouring ? dt : -dt) * 6, 0, 1);
      room(c, g);
      var x = g.bx, y = g.top, topY, level;
      if (mode === 'drill' && o.box !== 'carafe') {       // pas de balance : le récipient gradué est posé sur le plan de travail
        y = g.floor;
        if (o.box === 'jug') {
          var jw2 = g.bw * 1.6, jh2 = g.h * 0.62;
          jug(c, x, y, jw2, jh2, mat, vol, done ? nb(dr.m) + ' kg' : '');
          topY = y - jh2; level = y - 4 - vol * ((jh2 * 0.86 - 4) / 0.5);
        } else {
          tube(c, x, y, g.ew, g.eh, mat, vol);
          topY = y - g.eh; level = y - 10 - vol * ((g.eh - 20) / 2.1);
          if (done) tag(c, x, topY - 10, nb(dr.m) + ' kg');
        }
        vessel(c, x + (o.box === 'tube' ? 0 : g.bw * 0.15), topY - (o.box === 'tube' ? 6 : g.bh * 0.12), mat, 1,
          g.bw * (o.box === 'tube' ? (g.n ? 0.8 : 0.75) : g.n ? 0.95 : 0.9), vis, t, level);
        return;
      }
      if (o.box === 'jug') {                              // pas de balance : le verre doseur est posé sur le plan de travail
        var jw = g.bw * 1.6, jh = g.h * 0.62;
        y = g.floor;
        jug(c, x, y, jw, jh, mat, vol, done ? '0,4 kg' : '');
        topY = y - jh; level = y - 4 - vol * ((jh * 0.86 - 4) / 0.5);
      } else {
        digiScale(c, g, Math.round(mat.rho * vol * 100) / 100);
        if (o.box === 'tube') { tube(c, x, y, g.ew, g.eh, mat, vol); topY = y - g.eh; }
        else {
          var cw = g.bw * 1.45, ch = g.bh * 1.15;
          carafe(c, x, y, cw, ch, mat, vol, done ? (dr ? { v: dr.V, t: nb(dr.V) + 'L' } : { v: 1.2, t: '1,2L' }) : null);
          topY = y - 7 - ch; level = y - 7 - CAR.u(vol) * ch;
        }
      }
      if (o.pour && level !== undefined)
        vessel(c, x + g.bw * 0.15, topY - g.bh * 0.12, mat, 1, g.bw * (g.n ? 0.95 : 0.9), vis, t, level);
    }

    /* ---------- Entraînement et Challenge : préparer une masse ou un volume, sans case de calcul ---------- */
    // Une question : une masse à obtenir sur la balance (liquide, carafe non graduée), ou un volume à verser sans balance
    // (liquide dans l'éprouvette graduée tous les 0,1L, grains dans le verre doseur gradué tous les 0,05L).
    // Les nombres tombent juste : la masse a au plus 2 décimales.
    function question() {
      var type = rnd(2) ? 'mass' : 'vol', k, V, box, n = 0;
      do {
        if (type === 'mass') { box = 'carafe'; k = pick(LIQS); V = (2 + rnd(14)) / 10; }          // 0,2 à 1,5L
        else if (rnd(2)) { box = 'tube'; k = pick(LIQS); V = (2 + rnd(17)) / 10; }               // 0,2 à 1,8L
        else { box = 'jug'; k = pick(GRAINS); V = (2 + rnd(9)) * 5 / 100; }                        // 0,1 à 0,5L
        V = Math.round(V * 100) / 100;
        var x = MATS[k].rho * V * 100;
        n++;
        if (k !== lastK && Math.abs(x - Math.round(x)) < 1e-6) break;
      } while (n < 300);
      lastK = k;
      return { type: type, box: box, k: k, V: V, m: Math.round(MATS[k].rho * V * 100) / 100, step: box === 'tube' ? 0.1 : box === 'jug' ? 0.05 : 0 };
    }
    function ask(h) {
      var q = question(), m = MATS[q.k], cap = { carafe: 1.75, tube: 2, jug: 0.5 }[q.box];
      setup('drill', { mat: m, box: q.box, pour: true, cap: cap, rate: q.box === 'jug' ? 0.1 : 1 / 3, calc: '', hint: '' });
      dr = q; hooks = h || null; calcOk = true; firstTry = true;
      $('rh4-hint').classList.add('rh-q');
      var rho = ' <span class="rh-nw">(masse volumique : ' + nb(m.rho) + ' kg/L)</span>';
      $('rh4-hint').innerHTML = q.type === 'mass'
        ? 'On a besoin de <b>' + nb(q.V) + 'L ' + m.de + '</b>' + rho + ', mais la carafe n\'est pas graduée. Verse ' + m.du + ' jusqu\'à ce que la balance indique la bonne masse, puis valide.'
        : 'Il faut <b>' + nb(q.m) + ' kg ' + m.de + '</b>' + rho + ', mais il n\'y a pas de balance. Verse ' + m.du + ' jusqu\'à la bonne graduation ' + (q.box === 'jug' ? 'du verre doseur' : 'de l\'éprouvette') + ', puis valide.';
      if (!hooks) $('rh4-hint').insertAdjacentHTML('beforeend', '<small class="rh-score">' + (drScore.n ? 'Réussies du premier coup : ' + drScore.ok + ' / ' + drScore.n : 'Calculatrice autorisée !') + '</small>');
      $('rh4-acts').hidden = false;
      $('rh4-acts').querySelector('[data-a="ok"]').hidden = false;
      $('rh4-acts').querySelector('[data-a="next"]').hidden = true;
      sync();
    }
    function drill() { drScore = { ok: 0, n: 0 }; ask(null); }
    function shownKg() { return Math.round(mat.rho * vol * 100) / 100; }
    function validate() {
      if (!dr || done || pouring || pourTo !== null) return;
      var q = dr, ok, txt;
      if (vol <= 1e-6) { msg('Verse d\'abord ' + mat.du + '.', 'bad'); return; }
      if (q.type === 'mass') {
        var d = shownKg() - q.m;
        ok = Math.abs(d) <= 0.02 + 1e-9;
        txt = ok ? 'Bravo ! m = ρ × V = ' + nb(mat.rho) + ' × ' + nb(q.V) + ' = <b>' + nb(q.m) + ' kg</b> : la balance indique ' + fix2(shownKg()) + ' kg, il y a bien ' + (Math.abs(shownKg() - q.m) > 1e-6 ? 'environ ' : '') + nb(q.V) + 'L ' + mat.de + ' dans la carafe.'
          : d > 0 ? 'Trop ' + mat.de + ' : la balance indique ' + fix2(shownKg()) + ' kg, c\'est plus que la masse de ' + nb(q.V) + 'L. Vide la carafe et recommence.'
          : 'Pas assez ' + mat.de + ' : la balance indique ' + fix2(shownKg()) + ' kg, c\'est moins que la masse de ' + nb(q.V) + 'L.';
      } else {
        ok = Math.abs(vol - q.V) < 1e-6;
        txt = ok ? 'Bravo ! V = ' + fr(nb(q.m), nb(mat.rho)) + ' = <b>' + nb(q.V) + 'L</b> : c\'est bien le volume de ' + nb(q.m) + ' kg ' + mat.de + '.'
          : vol > q.V ? 'Trop ' + mat.de + ' : ' + nb(vol) + 'L, c\'est plus que le volume de ' + nb(q.m) + ' kg. Vide et recommence.'
          : 'Pas assez ' + mat.de + ' : ' + nb(vol) + 'L, c\'est moins que le volume de ' + nb(q.m) + ' kg.';
      }
      if (ok) {
        done = true;
        msg(txt, 'ok');
        confetti($('rh4-msg'));
        $('rh4-acts').querySelector('[data-a="ok"]').hidden = true;
        if (hooks) hooks.onSolved();
        else {
          drScore.n++; if (firstTry) drScore.ok++;
          var sc = $('rh4-hint').querySelector('.rh-score'); if (sc) sc.textContent = 'Réussies du premier coup : ' + drScore.ok + ' / ' + drScore.n;
          $('rh4-acts').querySelector('[data-a="next"]').hidden = false;
        }
      } else {
        msg(txt, 'bad');
        shake($('rh4-acts').querySelector('[data-a="ok"]'));
        firstTry = false;
        if (hooks) hooks.onFail();
      }
      sync();
    }

    function start() { build(); rho(); }
    function state() { return { mode: mode, calcOk: calcOk, done: done, vol: vol, kg: Math.round(mat.rho * vol * 100) / 100, q: dr, pouring: pouring || pourTo !== null }; }
    return { start: start, rho: rho, mass: mass, volume: volume, drill: drill, ask: ask, quit: function () { hooks = null; }, state: state };
  })();

  /* =====================================================================
     LEÇON 5 DU GROUPE : FLOTTER OU COULER ?
     Modes : 'poids' (peser un caillou et un bécher d'eau, puis prévoir : le caillou flotte-t-il ?),
             'sciure' (sciure de bois et glycérine dans deux éprouvettes : calculer les masses volumiques, puis prévoir),
             'cocktail' (verser miel, eau et huile dans l'ordre choisi, puis placer trois objets là où ils vont s'arrêter)
     ===================================================================== */
  // Sciure de bois : une poudre légère, gardée hors de MATS (elle n'est pas tirée au hasard dans les entraînements)
  var SCIURE = { nom: 'Sciure de bois', de: 'de sciure de bois', du: 'de la sciure', rho: 0.4, col: '#E9CB97', dk: '#B88A4E', lt: '#F8E6C4', grain: 1.4 };
  // Objets du cocktail ; h : hauteur rapportée à la largeur ; dx : petit décalage dans l'éprouvette
  var OBJ = [
    { k: 'metal', nom: 'Écrou en métal', le: 'L\'écrou en métal', rho: 7.8, h: 0.87, dx: 0,
      why: 'L\'écrou en métal (7,8 kg/L) est plus dense que les trois liquides : il coule au fond.' },
    { k: 'plast', nom: 'Brique en plastique', le: 'La brique en plastique', rho: 1.2, h: 0.66, dx: 0,
      why: 'La brique en plastique (1,2 kg/L) est plus dense que l\'eau et l\'huile, mais moins dense que le miel : elle s\'arrête sur le miel.' },
    { k: 'bois', nom: 'Cube de bois', le: 'Le cube de bois', rho: 0.6, h: 0.82, dx: 0,
      why: 'Le cube de bois (0,6 kg/L) est moins dense que les trois liquides : il flotte à la surface.' }
  ];
  var LIQ = { miel: ['le miel', 'il'], eau: ['l\'eau', 'elle'], huile: ['l\'huile', 'elle'], sirop: ['le sirop', 'il'], glycerine: ['la glycérine', 'elle'], alcool: ['l\'alcool', 'il'] };
  // Objets des questions d'entraînement et du Challenge (un seul objet dans un cocktail déjà prêt) ; il : pronom
  var QOBJ = [
    { k: 'liege', nom: 'Bouchon de liège', le: 'Le bouchon de liège', il: 'il', rho: 0.24, h: 0.8, dx: 0 },
    { k: 'bois', nom: 'Cube de bois', le: 'Le cube de bois', il: 'il', rho: 0.6, h: 0.82, dx: 0 },
    { k: 'bougie', nom: 'Bougie', le: 'La bougie', il: 'elle', rho: 0.9, h: 1.05, dx: 0 },
    { k: 'balle', nom: 'Balle en caoutchouc', le: 'La balle en caoutchouc', il: 'elle', rho: 1.1, h: 0.78, dx: 0 },
    { k: 'plast', nom: 'Brique en plastique', le: 'La brique en plastique', il: 'elle', rho: 1.2, h: 0.66, dx: 0 },
    { k: 'bille', nom: 'Bille de verre', le: 'La bille de verre', il: 'elle', rho: 2.5, h: 0.56, dx: 0 },
    { k: 'metal', nom: 'Écrou en métal', le: 'L\'écrou en métal', il: 'il', rho: 7.8, h: 0.87, dx: 0 }
  ];
  // Liquides possibles (du plus dense au moins dense) : sirop et glycérine sont trop proches pour être superposés,
  // et l'alcool se mélangerait à l'eau : il ne peut être versé que sur l'huile.
  var QLIQ = ['miel', 'sirop', 'glycerine', 'eau', 'huile', 'alcool'];
  function qOkSet(ks) {
    if (ks.indexOf('sirop') >= 0 && ks.indexOf('glycerine') >= 0) return false;
    var i = ks.indexOf('alcool');
    return i < 0 || ks[i - 1] === 'huile';
  }
  function cap1(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // Écrou vu de face : hexagone percé, centré en (x, y), largeur s
  function nut(c, x, y, s) {
    var R = s / 2;
    c.beginPath();
    for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; if (i) c.lineTo(x + R * Math.cos(a), y + R * Math.sin(a)); else c.moveTo(x + R, y); }
    c.closePath();
    c.moveTo(x + R * 0.46, y); c.arc(x, y, R * 0.46, 0, TAU, true);
    var gr = c.createLinearGradient(x - R, y - R, x + R, y + R);
    gr.addColorStop(0, '#E4E9EE'); gr.addColorStop(0.45, '#9AA5AF'); gr.addColorStop(1, '#5E6873');
    c.fillStyle = gr; c.fill('evenodd');
    c.strokeStyle = '#3F4851'; c.lineWidth = 1.4; c.lineJoin = 'round'; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(x, y, R * 0.62, Math.PI * 1.05, Math.PI * 1.6); c.stroke();
    c.strokeStyle = 'rgba(63,72,81,.6)'; c.beginPath(); c.arc(x, y, R * 0.52, 0, TAU); c.stroke();
  }
  // Brique de construction en plastique rouge, centrée en (x, y), largeur s
  function brick(c, x, y, s) {
    var H = s * 0.66, top = y - H / 2, sh = H * 0.24, bw = s, x0 = x - bw / 2;
    for (var i = 0; i < 3; i++) {
      var sx = x0 + bw * (0.18 + i * 0.32), sw = bw * 0.2;
      c.fillStyle = '#C93A2E'; rr(c, sx - sw / 2, top, sw, sh + 3, 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(sx - sw / 2 + 2, top + 2, sw * 0.25, sh - 2);
    }
    var gr = c.createLinearGradient(0, top + sh, 0, y + H / 2);
    gr.addColorStop(0, '#F0614F'); gr.addColorStop(1, '#B92F24');
    c.fillStyle = gr; rr(c, x0, top + sh, bw, H - sh, 3); c.fill();
    c.strokeStyle = '#7E1E16'; c.lineWidth = 1.3; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x0 + 3, top + sh + 3, bw - 6, 3);
  }
  // Cube de bois vu de face (veines du bois), centré en (x, y), largeur s
  function woodCube(c, x, y, s) {
    var a = s * 0.82, x0 = x - a / 2, y0 = y - a / 2;
    var gr = c.createLinearGradient(x0, 0, x0 + a, 0);
    gr.addColorStop(0, '#D9A764'); gr.addColorStop(0.5, '#E8C084'); gr.addColorStop(1, '#C48D4C');
    c.fillStyle = gr; rr(c, x0, y0, a, a, 3); c.fill();
    c.save(); rr(c, x0, y0, a, a, 3); c.clip();
    c.strokeStyle = 'rgba(120,72,28,.45)'; c.lineWidth = 1.2;
    for (var i = 0; i < 4; i++) {
      var yy = y0 + a * (0.18 + i * 0.22);
      c.beginPath(); c.moveTo(x0, yy); c.bezierCurveTo(x0 + a * 0.3, yy - a * 0.06, x0 + a * 0.6, yy + a * 0.07, x0 + a, yy - a * 0.02); c.stroke();
    }
    c.fillStyle = 'rgba(120,72,28,.5)'; c.beginPath(); c.ellipse(x0 + a * 0.68, y0 + a * 0.4, a * 0.06, a * 0.04, 0, 0, TAU); c.fill();
    c.restore();
    rr(c, x0, y0, a, a, 3); c.strokeStyle = '#7E5326'; c.lineWidth = 1.3; c.stroke();
  }
  // Bouchon de liège vu de côté (légèrement conique, piqué de petits trous), centré en (x, y), largeur s
  function cork(c, x, y, s) {
    var H = s * 0.8, wt = s * 0.62, wb = s * 0.5, top = y - H / 2, bot = y + H / 2;
    function shape() { c.beginPath(); c.moveTo(x - wt / 2, top + 3); c.quadraticCurveTo(x - wt / 2, top, x - wt / 2 + 3, top); c.lineTo(x + wt / 2 - 3, top); c.quadraticCurveTo(x + wt / 2, top, x + wt / 2, top + 3); c.lineTo(x + wb / 2, bot - 3); c.quadraticCurveTo(x + wb / 2, bot, x + wb / 2 - 3, bot); c.lineTo(x - wb / 2 + 3, bot); c.quadraticCurveTo(x - wb / 2, bot, x - wb / 2, bot - 3); c.closePath(); }
    var gr = c.createLinearGradient(x - wt / 2, 0, x + wt / 2, 0);
    gr.addColorStop(0, '#C8955A'); gr.addColorStop(0.45, '#E2B67C'); gr.addColorStop(1, '#B07C45');
    shape(); c.fillStyle = gr; c.fill();
    c.save(); shape(); c.clip(); c.fillStyle = 'rgba(110,66,28,.55)';
    for (var i = 0; i < 14; i++) { c.beginPath(); c.ellipse(x + (hash(i + 2) - 0.5) * wt * 0.85, top + hash(i + 9) * H, 0.9 + hash(i) * 1.3, 0.7 + hash(i + 5), 0, 0, TAU); c.fill(); }
    c.restore();
    shape(); c.strokeStyle = '#7A4E24'; c.lineWidth = 1.3; c.lineJoin = 'round'; c.stroke();
  }
  // Bougie (cire blanche, mèche et petite flamme éteinte), centrée en (x, y), largeur s
  function candle(c, x, y, s) {
    var H = s * 1.05, w = s * 0.46, top = y - H / 2 + s * 0.16, bot = y + H / 2;
    var gr = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    gr.addColorStop(0, '#E9E4D6'); gr.addColorStop(0.4, '#FFFDF6'); gr.addColorStop(1, '#D7D0BE');
    rr(c, x - w / 2, top, w, bot - top, 3); c.fillStyle = gr; c.fill(); c.strokeStyle = '#9C9378'; c.lineWidth = 1.3; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(x - w * 0.12, top + 3, w * 0.22, 2.4, 0, 0, TAU); c.fill();
    c.strokeStyle = '#3A3530'; c.lineWidth = 1.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + 2, top - s * 0.08, x + 1, top - s * 0.15); c.stroke();
  }
  // Balle en caoutchouc (bleue, une bande jaune), centrée en (x, y), largeur s
  function ball(c, x, y, s) {
    var R = s * 0.39;
    var gr = c.createRadialGradient(x - R * 0.35, y - R * 0.35, R * 0.1, x, y, R);
    gr.addColorStop(0, '#8FC1FF'); gr.addColorStop(1, '#2F6FD0');
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip();
    c.strokeStyle = '#FFD23F'; c.lineWidth = R * 0.32; c.beginPath(); c.ellipse(x, y, R * 1.05, R * 0.35, -0.5, 0, TAU); c.stroke();
    c.restore();
    c.strokeStyle = '#1D4E9A'; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
  }
  // Bille de verre (une spirale colorée à l'intérieur), centrée en (x, y), largeur s
  function marble(c, x, y, s) {
    var R = s * 0.28;
    var gr = c.createRadialGradient(x - R * 0.3, y - R * 0.3, R * 0.1, x, y, R);
    gr.addColorStop(0, 'rgba(240,252,255,.95)'); gr.addColorStop(1, 'rgba(120,200,190,.9)');
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
    c.strokeStyle = '#E2453A'; c.lineWidth = R * 0.28; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - R * 0.55, y + R * 0.3); c.bezierCurveTo(x - R * 0.2, y - R * 0.6, x + R * 0.2, y + R * 0.6, x + R * 0.55, y - R * 0.3); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x - R * 0.38, y - R * 0.42, R * 0.22, R * 0.13, -0.6, 0, TAU); c.fill();
    c.strokeStyle = '#3F8C83'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
  }
  function drawObj(c, k, x, y, s) {
    if (k === 'metal') nut(c, x, y, s); else if (k === 'plast') brick(c, x, y, s); else if (k === 'liege') cork(c, x, y, s);
    else if (k === 'bougie') candle(c, x, y, s); else if (k === 'balle') ball(c, x, y, s); else if (k === 'bille') marble(c, x, y, s);
    else woodCube(c, x, y, s);
  }
  // Texte cerné de blanc, aligné à gauche
  function labL(c, x, y, text, size, col) {
    c.font = '800 ' + size + 'px Nunito, sans-serif'; c.textAlign = 'left'; c.lineJoin = 'round';
    c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.92)'; c.strokeText(text, x, y);
    c.fillStyle = col || '#2E3A46'; c.fillText(text, x, y);
  }
  // Géométrie du cocktail : grande éprouvette au centre, objets à placer à gauche
  function gc(w, h) {
    var n = w < 520, g = { w: w, h: h, n: n, floor: h * 0.93 };
    g.tx = w * (n ? 0.5 : 0.48); g.cw = w * (n ? 0.22 : 0.15); g.ch = h * 0.72;
    g.top = g.floor - g.ch; g.ib = g.floor - 10; g.Lh = (g.ib - g.top - 8) * 0.27;
    g.os = g.cw * (n ? 0.42 : 0.46); g.px = w * (n ? 0.14 : 0.16);
    g.fs = Math.max(10, Math.round(w / (n ? 38 : 48)));
    return g;
  }
  // Grande éprouvette : le fond et les liquides (empilés du bas vers le haut) ; renvoie les surfaces (du fond au-dessus)
  function cocktailBack(c, g, lays) {
    var x0 = g.tx - g.cw / 2, x1 = g.tx + g.cw / 2, fb = g.floor - 7;
    c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.ellipse(g.tx, g.floor + 1, g.cw * 0.95, 4, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.strokeStyle = '#6F8597'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(g.tx - g.cw * 0.85, g.floor); c.lineTo(g.tx - g.cw * 0.68, fb); c.lineTo(g.tx + g.cw * 0.68, fb); c.lineTo(g.tx + g.cw * 0.85, g.floor); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x0 - 6, g.top); c.lineTo(x0, g.top + 7); c.lineTo(x0, fb - 5); c.quadraticCurveTo(x0, fb, x0 + 5, fb);
    c.lineTo(x1 - 5, fb); c.quadraticCurveTo(x1, fb, x1, fb - 5); c.lineTo(x1, g.top);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
    var y = g.ib, sy = [y];
    c.save(); c.beginPath(); c.rect(x0 + 2, g.top, g.cw - 4, g.ib - g.top + 1); c.clip();
    lays.forEach(function (l) {
      if (l.h > 0.3) {
        c.fillStyle = l.mat.col; c.fillRect(x0, y - l.h, g.cw, l.h + (y === g.ib ? 2 : 0.6));
        c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x0, y - l.h, g.cw, 2);
        c.strokeStyle = 'rgba(46,58,70,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y - l.h); c.lineTo(x1, y - l.h); c.stroke();
      }
      y -= l.h; sy.push(y);
    });
    c.restore();
    return sy;
  }
  function cocktailFront(c, g) {
    var x0 = g.tx - g.cw / 2, x1 = g.tx + g.cw / 2, fb = g.floor - 7;
    c.beginPath(); c.moveTo(x0 - 6, g.top); c.lineTo(x0, g.top + 7); c.lineTo(x0, fb - 5); c.quadraticCurveTo(x0, fb, x0 + 5, fb);
    c.lineTo(x1 - 5, fb); c.quadraticCurveTo(x1, fb, x1, fb - 5); c.lineTo(x1, g.top);
    c.strokeStyle = '#6F8597'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x0 + g.cw * 0.16, g.top + 14); c.lineTo(x0 + g.cw * 0.16, fb - 12); c.stroke();
  }
  // Noms et masses volumiques des liquides, à droite de l'éprouvette
  function cocktailNames(c, g, lays, sy) {
    lays.forEach(function (l, i) {
      if (l.h < g.Lh * 0.6) return;
      labL(c, g.tx + g.cw / 2 + 10, (sy[i] + sy[i + 1]) / 2 + g.fs * 0.35, l.mat.nom + ' · ' + nb(l.mat.rho) + ' kg/L', g.fs);
    });
  }
  // Rang d'arrivée d'un objet (0 : au fond, 3 : à la surface) et centre de l'objet à cet endroit :
  // posé SUR la surface (pas à cheval entre deux liquides : moins réaliste, mais plus clair)
  function realIdx(o, lays) { return lays.filter(function (l) { return l.mat.rho > o.rho; }).length; }
  function restY(g, o, p, lays, sy) { return (p === 0 ? g.ib : sy[p]) - o.h * g.os / 2 - 1; }
  function halo(c, x, y, rx, ry, col, a) {
    c.save(); c.globalAlpha = a; c.shadowColor = col; c.shadowBlur = 14; c.strokeStyle = col; c.lineWidth = 3.5;
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.stroke(); c.restore();
  }

  var L5 = (function () {
    var built = false, mode = '', t = 0, G = null, drag = null;
    // pesée du caillou
    var it = [], answer = -1, ft = null, done = false, quizOn = false, waterV = 1, CAPW = 1.25;
    // sciure et glycérine
    var rhoOk = false, quizOk = false;
    var WANT = [{ m: 0.72, v: 1.8 }, { m: 0.63, v: 0.5 }];
    // cocktail
    var lays = [], pour = null, nPoured = 0, phase = '', ob = [], fallT = 0, verdict = false, solidsOk = false;
    // entraînement et Challenge (un objet dans un cocktail déjà prêt)
    var hooks = null, qScore = { ok: 0, n: 0 }, qTok = 0, lastObj = '';

    function fr(n, d) { return '<span class="rh-frac"><span class="rh-frac__n">' + n + '</span><span class="rh-frac__d">' + d + '</span></span>'; }
    function inp(id) { return '<input type="text" inputmode="decimal" class="rh-in" id="' + id + '" autocomplete="off" spellcheck="false" aria-label="Nombre">'; }
    function L(s) { return '<span class="rh-calc__l">' + s + '</span>'; }
    function Gp(s) { return '<span class="rh-grp">' + s + '</span>'; }

    function build() {
      if (built) return;
      built = true;
      $('rh5-host').innerHTML =
        '<div class="mv-stage mv-stage--wide rh-stage3" id="rh5-stage"><canvas class="mv-cv" id="rh5-cv"></canvas></div>' +
        '<p class="mv-hint rh-hint" id="rh5-hint"></p>' +
        '<div class="mv-choices mv-choices--3 rh5-liq" id="rh5-liq" hidden></div>' +
        '<div class="rh-calcbox" id="rh5-calc"></div>' +
        '<div id="rh5-quiz" hidden><p class="mv-q" id="rh5-q"></p><div class="mv-choices rh-choices" id="rh5-choices"></div></div>' +
        '<p class="mv-msg" id="rh5-msg"></p>' +
        '<div class="ex-actions rh5-acts" id="rh5-acts" hidden></div>';
      $('rh5-choices').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && !b.disabled) choose(b); });
      $('rh5-liq').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && !b.disabled) pourLiq(b.getAttribute('data-k')); });
      $('rh5-calc').addEventListener('input', checkCalc);
      $('rh5-acts').addEventListener('click', function (e) {
        var b = e.target.closest('button'), a = b && b.getAttribute('data-a');
        if (a === 'ok') validate();
        else if (a === 'retry') retry();
        else if (a === 'next' && mode === 'quiz' && !hooks) ask(null);
        else if (a === 'memo' && window.Lessons && window.Lessons.skip) window.Lessons.skip();
      });
      var cv = $('rh5-cv');
      cv.addEventListener('pointerdown', down);
      cv.addEventListener('pointermove', move);
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      anim('screen-rho5', frame);
    }
    function msg(html, kind) { var m = $('rh5-msg'); m.innerHTML = html; m.className = 'mv-msg' + (kind ? ' mv-msg--' + kind : ''); }
    function hint(s) { $('rh5-hint').textContent = s || ''; }
    function acts(html) { var a = $('rh5-acts'); a.innerHTML = html || ''; a.hidden = !html; }
    function quiz(q, choices) {
      $('rh5-q').textContent = q;
      $('rh5-choices').innerHTML = choices.map(function (x, i) { return '<button type="button" class="mv-choice" data-i="' + i + '">' + x + '</button>'; }).join('');
      $('rh5-quiz').hidden = false;
    }
    function scrollTo(el) { try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (x) { el.scrollIntoView(); } }
    function reset(m) {
      build();
      mode = m; drag = null; hooks = null; qTok++; answer = -1; ft = null; done = false; quizOn = false; waterV = 1; rhoOk = false; quizOk = false;
      lays = []; pour = null; nPoured = 0; phase = ''; ob = []; fallT = 0; verdict = false; solidsOk = false;
      $('rh5-quiz').hidden = true; $('rh5-liq').hidden = true; $('rh5-calc').innerHTML = '';
      $('rh5-host').classList.remove('rh5-pad'); $('rh5-cv').style.cursor = '';
      msg('', ''); acts('');
    }
    function local(e) { var r = $('rh5-cv').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

    /* ---------- Étape 1 : le caillou et le bécher d'eau ---------- */
    function poids() {
      reset('poids');
      it = [{ k: 'stone', m: 0.3, home: -1 }, { k: 'water', m: 1, home: 1 }].map(function (o) {
        o.on = false; o.mv = 1; o.from = null; o.drag = false; o.wt = 0; o.weighed = false; return o;
      });
      hint('Glisse le caillou et le bécher d\'eau sur la balance.');
    }
    function sizes(g) { return { bw: g.bw * 1.05, bh: g.bh, s: g.bw * 0.95 }; }
    function homeX(g, side) { return g.w * (0.5 + side * (g.n ? 0.37 : 0.34)); }
    function where(o, g) {
      if (o.drag) return { x: drag.x - drag.ox, y: drag.y - drag.oy };
      var to = o.on ? { x: g.bx, y: g.top } : { x: homeX(g, o.home), y: g.floor };
      if (o.mv >= 1 || !o.from) return to;
      var k = ease(o.mv);
      return { x: lerp(o.from.x, to.x, k), y: lerp(o.from.y, to.y, k) - Math.sin(Math.PI * k) * g.h * 0.06 };
    }
    function hitP(o, g, p) {
      var q = where(o, g), z = sizes(g);
      if (o.k === 'stone') return Math.abs(p.x - q.x) < z.s * 0.45 && p.y > q.y - z.s * 0.45 && p.y < q.y + 8;
      return Math.abs(p.x - q.x) < z.bw * 0.62 && p.y > q.y - z.bh - 8 && p.y < q.y + 8;
    }
    // Position du caillou pendant sa chute dans le bécher (pied du caillou)
    function fallPos(g) {
      var W = it[1], B = where(W, g), z = sizes(g), from = it[0].fallFrom;
      var above = { x: B.x, y: B.y - z.bh - z.s * 0.12 }, surf = B.y - 3 - 1 / CAPW * (z.bh - 10), bottom = { x: B.x, y: B.y - 4 };
      if (ft < 0) return from;
      if (ft < 0.8) { var k = ease(ft / 0.8); return { x: lerp(from.x, above.x, k), y: lerp(from.y, above.y, k) - Math.sin(Math.PI * k) * g.h * 0.1 }; }
      if (ft < 1.05) { var k2 = (ft - 0.8) / 0.25; return { x: B.x, y: lerp(above.y, surf + z.s * 0.1, k2 * k2) }; }
      if (ft < 2) return { x: B.x, y: lerp(surf + z.s * 0.1, bottom.y, ease((ft - 1.05) / 0.95)) };
      return bottom;
    }
    function framePoids(c, g, dt) {
      it.forEach(function (o) {
        if (o.mv < 1 && !o.drag) o.mv = Math.min(1, o.mv + dt / 0.3);
        var landed = o.on && o.mv >= 1 && !o.drag;
        o.wt = landed ? o.wt + dt : 0;
        if (o.wt > 0.5) o.weighed = true;
      });
      if (!quizOn && it[0].weighed && it[1].weighed && ft === null) {
        quizOn = true;
        quiz('Est-ce que le caillou va flotter ou couler dans l\'eau ?', ['Il va flotter', 'Il va couler']);
        $('rh5-host').classList.add('rh5-pad');
        hint('');
        setTimeout(function () { scrollTo($('rh5-quiz')); }, 60);
      }
      var inWater = ft !== null && ft >= 1;
      if (ft !== null) {
        ft += dt;
        if (ft >= 1) waterV = 1 + 0.115 * ease((ft - 1) / 0.35);
        if (ft >= 2.4 && !done) reveal();
      }
      var S = it[0], W = it[1], z = sizes(g);
      var kg = 0;
      if (W.on && W.mv >= 1 && !W.drag) kg += 1 + (inWater ? 0.3 : 0);
      if (S.on && S.mv >= 1 && !S.drag && (ft === null || ft < 0)) kg += 0.3;

      room(c, g);
      digiScale(c, g, kg);
      function drawW(lift) {
        var p = where(W, g);
        beaker(c, p.x, p.y, z.bw, z.bh, MATS.eau, waterV / CAPW, { cap: CAPW, lift: lift });
        return p;
      }
      function drawS(p, lift) {
        if (lift) { c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.ellipse(p.x, p.y + 10, z.s * 0.3, 4, 0, 0, TAU); c.fill(); }
        stone(c, p.x, p.y, z.s);
      }
      var sp = ft !== null ? fallPos(g) : where(S, g);
      if (!W.drag) drawW(false);
      if (!S.drag) {
        drawS(sp, false);
        if (inWater) {                                    // le caillou est dans l'eau : on le voit à travers
          var B = where(W, g), lv = B.y - 3 - waterV / CAPW * (z.bh - 10), x0 = B.x - z.bw / 2 + 2.5;
          c.save(); c.beginPath(); c.rect(x0, lv, z.bw - 5, B.y - 2.5 - lv); c.clip();
          c.fillStyle = 'rgba(159,211,242,.5)'; c.fillRect(x0, lv, z.bw - 5, B.y - lv);
          c.restore();
        }
      }
      // éclaboussures quand le caillou entre dans l'eau
      if (ft !== null && ft > 1 && ft < 1.6) {
        var Bp = where(W, g), lv2 = Bp.y - 3 - waterV / CAPW * (z.bh - 10), a = 1 - (ft - 1) / 0.6;
        c.save(); c.globalAlpha = a; c.fillStyle = '#7FC3EA';
        for (var d = 0; d < 6; d++) {
          var side = d % 2 ? 1 : -1, u = (ft - 1) * (1.6 + d * 0.3);
          c.beginPath(); c.arc(Bp.x + side * (6 + d * 4) * (1 + u), lv2 - 26 * u + 30 * u * u, 2.4, 0, TAU); c.fill();
        }
        c.restore();
      }
      if (W.drag) drawW(true);
      if (S.drag) drawS(where(S, g), true);
      // masses affichées au-dessus des objets déjà pesés
      if (W.weighed && !inWater) { var wp = where(W, g); tag(c, wp.x, wp.y - z.bh - 6, '1,00 kg'); }
      if (S.weighed && !inWater) tag(c, sp.x, sp.y - z.s * 0.38 - 6, '0,30 kg');
    }
    function reveal() {
      done = true;
      var good = answer === 1, b = $('rh5-choices').querySelector('[data-i="' + answer + '"]');
      if (b) { b.classList.remove('is-picked'); b.classList.add(good ? 'mv-choice--ok' : 'mv-choice--bad'); }
      msg(good ? 'Bravo ! Le caillou coule, alors qu\'il est bien plus léger que l\'eau du bécher (0,3 kg contre 1 kg).'
        : 'Eh non, le caillou coule ! Pourtant, il est bien plus léger que l\'eau du bécher (0,3 kg contre 1 kg).', good ? 'ok' : 'bad');
      if (good && window.Confetti && $('confetti-canvas') && b) {
        try { var rc = b.getBoundingClientRect(); window.Confetti.burst($('confetti-canvas'), rc.left + rc.width / 2, rc.top + rc.height / 2); } catch (x) { /* décoratif */ }
      }
    }

    /* ---------- Étape 2 : la sciure de bois et la glycérine ---------- */
    function sciure() {
      reset('sciure');
      function row(i, name) {
        return '<div class="rh-calc"><span class="rh5-nm">' + name + '</span>' + Gp(L('ρ =') + fr(L('m'), L('V'))) +
          Gp('<span>=</span>' + fr(inp('rh5-m' + i), inp('rh5-v' + i)) + '<span>=</span><b class="rh-calc__r" id="rh5-r' + i + '">…</b><span>kg/L</span>') + '</div>';
      }
      $('rh5-calc').innerHTML = row(0, 'Sciure :') + row(1, 'Glycérine :');
      hint('Lis la masse et le volume de chaque matière, puis calcule les deux masses volumiques.');
    }
    function checkCalc() {
      if (mode !== 'sciure' || rhoOk) return;
      var all = true;
      WANT.forEach(function (w, i) {
        var em = $('rh5-m' + i), ev = $('rh5-v' + i), m = parseNum(em.value), v = parseNum(ev.value);
        var okm = Math.abs(m - w.m) < 0.001, okv = Math.abs(v - w.v) < 0.001;
        em.classList.toggle('is-ok', okm); ev.classList.toggle('is-ok', okv);
        $('rh5-r' + i).textContent = m >= 0 && v > 0 ? nb(m / v) : '…';
        if (!(okm && okv)) all = false;
      });
      if (!all) return;
      rhoOk = true;
      $('rh5-calc').querySelectorAll('.rh-in').forEach(function (x) { x.readOnly = true; });
      hint('');
      quiz('La sciure de bois va-t-elle flotter ou couler sur la glycérine ?', ['Elle va flotter', 'Elle va couler']);
      setTimeout(function () { try { $('rh5-quiz').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (x) { /* ancien navigateur */ } }, 60);
    }

    function choose(btn) {
      var i = +btn.getAttribute('data-i');
      if (mode === 'poids') {
        if (answer >= 0) return;
        answer = i;
        btn.classList.add('is-picked');
        $('rh5-choices').querySelectorAll('button').forEach(function (x) { x.disabled = true; });
        it.forEach(function (o) { o.drag = false; });
        drag = null;
        it[0].fallFrom = where(it[0], G);
        it[0].on = false;
        ft = -0.55;                                       // le temps de revenir sur la zone de travail
        scrollTo($('rh5-stage'));
      } else if (mode === 'sciure') {
        if (quizOk) return;
        if (i === 0) {
          quizOk = true;
          btn.classList.add('mv-choice--ok');
          $('rh5-choices').querySelectorAll('button').forEach(function (x) { x.disabled = true; });
          msg('Bravo ! La masse volumique de la sciure (0,4 kg/L) est plus petite que celle de la glycérine (1,26 kg/L) : la sciure flotte, même si elle est plus lourde ici (0,72 kg contre 0,63 kg).', 'ok');
          if (window.Confetti && $('confetti-canvas')) {
            try { var rc = btn.getBoundingClientRect(); window.Confetti.burst($('confetti-canvas'), rc.left + rc.width / 2, rc.top + rc.height / 2); } catch (x) { /* décoratif */ }
          }
        } else {
          btn.classList.add('mv-choice--bad'); btn.disabled = true; shake(btn);
          msg('Raté ! Ne compare pas les masses : compare les masses volumiques.', 'bad');
        }
      }
    }

    /* ---------- Étape 3 : le cocktail ---------- */
    function cocktail() {
      reset('cocktail');
      phase = 'pour';
      var keys = ['miel', 'eau', 'huile'].sort(function () { return Math.random() - 0.5; });
      $('rh5-liq').innerHTML = keys.map(function (k) {
        return '<button type="button" class="mv-choice" data-k="' + k + '">' + MATS[k].nom + '<small>' + nb(MATS[k].rho) + ' kg/L</small></button>';
      }).join('');
      $('rh5-liq').hidden = false;
      ob = OBJ.map(function (o, i) { return { o: o, slot: i, at: -1, mv: 1, from: null, drag: false, f: null }; });
      hint('Choisis le liquide à verser en premier : celui qui restera au fond.');
    }
    function pourLiq(k) {
      if (phase !== 'pour' || pour) return;
      var mat = MATS[k], ins = lays.filter(function (l) { return l.mat.rho > mat.rho; }).length;
      var above = lays.slice(ins), good;
      if (!lays.length) good = ['miel', 'eau', 'huile'].every(function (x) { return MATS[x].rho <= mat.rho; });
      else good = !above.length;
      var art = LIQ[k], txt;
      if (!lays.length) txt = good ? 'Bon choix : le miel est le plus dense des trois liquides (1,4 kg/L), il restera au fond.'
        : 'Attention : ' + art[0] + ' n\'est pas le liquide le plus dense, ' + art[1] + ' ne restera pas au fond !';
      else if (good) {
        var top = lays[lays.length - 1];
        txt = 'Bon choix : ' + art[0] + ' (' + nb(mat.rho) + ' kg/L) est moins dense que ' + LIQ[top.k][0] + ' (' + nb(top.mat.rho) + ' kg/L), ' + art[1] + ' reste au-dessus.';
      } else {
        txt = cap1(art[0]) + ' (' + nb(mat.rho) + ' kg/L) a une masse volumique plus grande que ' +
          above.map(function (l) { return LIQ[l.k][0] + ' (' + nb(l.mat.rho) + ' kg/L)'; }).join(' et ') + ' : ' + art[1] + ' passe en dessous !';
      }
      var layer = { k: k, mat: mat, h: 0 };
      lays.splice(ins, 0, layer);
      pour = { k: k, mat: mat, t: 0, layer: layer, cross: above.length > 0, good: good, txt: txt };
      $('rh5-liq').querySelectorAll('button').forEach(function (x) { x.disabled = true; });
      $('rh5-liq').querySelector('[data-k="' + k + '"]').classList.add('is-picked');
      msg('', '');
    }
    function endPour() {
      var p = pour, b = $('rh5-liq').querySelector('[data-k="' + p.k + '"]');
      pour = null; nPoured++;
      b.classList.remove('is-picked'); b.classList.add(p.good ? 'mv-choice--ok' : 'mv-choice--bad');
      $('rh5-liq').querySelectorAll('button').forEach(function (x) { x.disabled = x.classList.contains('mv-choice--ok') || x.classList.contains('mv-choice--bad'); });
      msg(p.txt, p.good ? 'ok' : 'bad');
      if (nPoured < 3) hint('Choisis le liquide suivant : il doit rester au-dessus des autres.');
      else { phase = 'predict'; hint('Glisse chaque objet là où tu penses qu\'il va s\'arrêter dans l\'éprouvette.'); }
    }
    function slotPos(g, i) { return { x: g.px, y: mode === 'quiz' ? g.h * 0.4 : g.h * (0.17 + i * 0.29) }; }
    function ghostPos(g, o, p, sy) { return { x: g.tx, y: restY(g, o, p, lays, sy) }; }
    function obPos(b, g, sy) {
      if (b.drag) return { x: drag.x - drag.ox, y: drag.y - drag.oy };
      if (b.f) return { x: b.f.x, y: b.f.y };
      var to = b.at >= 0 ? ghostPos(g, b.o, b.at, sy) : slotPos(g, b.slot);
      if (b.mv >= 1 || !b.from) return to;
      var k = ease(b.mv);
      return { x: lerp(b.from.x, to.x, k), y: lerp(b.from.y, to.y, k) };
    }
    function sysNow(g) { var y = g.ib, s = [y]; lays.forEach(function (l) { y -= l.h; s.push(y); }); return s; }
    function syncActs() {
      if (phase === 'predict') acts(ob.every(function (b) { return b.at >= 0; }) ? '<button type="button" class="btn-primary" data-a="ok">Valider</button>' : '');
    }
    function validate() {
      if (phase !== 'predict' || !ob.every(function (b) { return b.at >= 0; })) return;
      if (mode === 'quiz') { judgeQuiz(); return; }
      phase = 'fall'; fallT = 0; acts(''); msg('', ''); hint('');
    }
    function retry() {
      var g = G, sy = sysNow(g);
      ob.forEach(function (b) { b.from = obPos(b, g, sy); b.f = null; b.at = -1; b.mv = 0; });
      phase = 'predict'; verdict = false; acts(''); msg('', '');
      hint('Glisse chaque objet là où tu penses qu\'il va s\'arrêter dans l\'éprouvette.');
    }
    function judge() {
      verdict = true; phase = 'end';
      var bad = ob.filter(function (b) { return b.at !== realIdx(b.o, lays); });
      if (!bad.length) {
        solidsOk = true;
        msg('Bravo ! Chaque objet s\'arrête au-dessus des liquides plus denses que lui, et sous les liquides moins denses.', 'ok');
        if (window.Confetti && $('confetti-canvas')) { try { window.Confetti.burst($('confetti-canvas')); } catch (x) { /* décoratif */ } }
      } else {
        msg(bad.map(function (b) { return b.o.why; }).join('<br>'), 'bad');
        acts('<button type="button" class="btn-primary rh-retry" data-a="retry">Réessayer</button><button type="button" class="btn-primary" data-a="memo">À retenir</button>');
      }
    }
    /* ---------- Entraînement et Challenge : un seul objet, dans 2 ou 3 liquides déjà versés ---------- */
    function ask(h) {
      reset('quiz');
      hooks = h || null;
      var ks, o, n = 0;
      do { ks = shuffle(QLIQ.slice()).slice(0, 2 + rnd(2)).sort(function (a, b) { return MATS[b].rho - MATS[a].rho; }); n++; } while (!qOkSet(ks) && n < 200);
      var pool = QOBJ.filter(function (x) { return x.k !== lastObj && ks.every(function (k) { return Math.abs(MATS[k].rho - x.rho) >= 0.06; }); });
      o = pick(pool.length ? pool : QOBJ);
      lastObj = o.k;
      lays = ks.map(function (k) { return { k: k, mat: MATS[k], h: 0 }; });
      ob = [{ o: o, slot: 0, at: -1, mv: 1, from: null, drag: false, f: null, ok: null }];
      phase = 'predict';
      hint('Glisse l\'objet là où il va s\'arrêter dans l\'éprouvette, puis valide.');
      if (!hooks) qScoreShow();
    }
    function qScoreShow() {
      $('rh5-hint').insertAdjacentHTML('beforeend', qScore.n ? '<small class="rh-score">Réussies du premier coup : ' + qScore.ok + ' / ' + qScore.n + '</small>' : '');
    }
    function drill() { qScore = { ok: 0, n: 0 }; ask(null); }
    // Pourquoi l'objet s'arrête là : on le compare aux liquides juste au-dessus et juste en dessous
    function whyQ(o, real) {
      var n = lays.length, all = n > 2 ? 'les trois liquides' : 'les deux liquides', R2 = function (m) { return ' (' + nb(m.rho) + ' kg/L)'; };
      if (real === 0) return o.le + R2(o) + ' est plus dense que ' + all + ' : ' + o.il + ' coule au fond.';
      if (real === n) return o.le + R2(o) + ' est moins dense que ' + all + ' : ' + o.il + ' flotte à la surface.';
      var dn = lays[real - 1], up = lays[real];
      return o.le + R2(o) + ' est plus dense que ' + LIQ[up.k][0] + R2(up.mat) + ', mais moins dense que ' + LIQ[dn.k][0] + R2(dn.mat) + ' : ' + o.il + ' s\'arrête sur ' + LIQ[dn.k][0] + '.';
    }
    function judgeQuiz() {
      var b = ob[0], real = realIdx(b.o, lays), ok = b.at === real, tk = qTok;
      verdict = true; b.ok = ok; phase = 'qend'; acts('');
      if (ok) {
        msg('Bravo ! ' + whyQ(b.o, real), 'ok');
        confetti();
        if (hooks) { hooks.onSolved(); return; }
        qScore.n++; qScore.ok++;
        hint(''); qScoreShow();
        acts('<button type="button" class="btn-primary" data-a="next">Question suivante</button>');
        return;
      }
      if (hooks) {                                        // Challenge : −1, l'objet revient, on peut réessayer
        msg('Raté ! Compare la masse volumique de l\'objet à celles des liquides.', 'bad');
        hooks.onFail();
        setTimeout(function () {
          if (tk !== qTok) return;
          var g = G, sy = sysNow(g);
          b.from = obPos(b, g, sy); b.at = -1; b.mv = 0; b.ok = null; verdict = false; phase = 'predict';
          hint('Glisse l\'objet là où il va s\'arrêter dans l\'éprouvette, puis valide.');
        }, 1100);
        return;
      }
      qScore.n++;
      msg(whyQ(b.o, real), 'bad');
      hint(''); qScoreShow();
      setTimeout(function () {                            // entraînement : l'objet va à sa vraie place
        if (tk !== qTok) return;
        var g = G, sy = sysNow(g);
        b.from = obPos(b, g, sy); b.at = real; b.mv = 0; b.slow = true; verdict = false;
        acts('<button type="button" class="btn-primary" data-a="next">Question suivante</button>');
      }, 900);
    }

    function frameCocktail(c, g, dt) {
      if (pour) {
        pour.t += dt;
        pour.layer.h = g.Lh * ease((pour.t - 0.3) / 1.4);
        if (pour.t >= 2) { pour.layer.h = g.Lh; endPour(); }
      }
      lays.forEach(function (l) { if (!pour || l !== pour.layer) l.h = g.Lh; });   // suit la taille de l'écran
      var sy = sysNow(g);
      ob.forEach(function (b) { if (b.mv < 1 && !b.drag) b.mv = Math.min(1, b.mv + dt / (b.slow ? 0.9 : 0.3)); });
      if (phase === 'fall') {
        fallT += dt;
        var all = true;
        ob.forEach(function (b, i) {
          if (fallT < i * 1.1) { all = false; return; }
          var H = b.o.h * g.os, p = realIdx(b.o, lays), yEnd = restY(g, b.o, p, lays, sy), xEnd = g.tx + b.o.dx * g.cw;
          if (!b.f) b.f = { ph: 'fall', x: xEnd, y: -H, v: 0 };   // il arrive d'au-dessus de l'écran
          var f = b.f;
          if (f.ph === 'fall') {
            f.x = xEnd;
            if (!f.wet && f.y + H / 2 >= sy[sy.length - 1] - 2) f.wet = true;   // il touche la surface : désormais freiné
            if (!f.wet) f.v = Math.min(380, f.v + 1400 * dt);                     // dans l'air : il tombe
            else { var vt = clamp((yEnd - f.y) * 4, -90, 170); f.v += (vt - f.v) * Math.min(1, dt * 8); }   // dans les liquides : freiné
            f.y += f.v * dt;
            if (p === 0 && f.y > yEnd) { f.y = yEnd; f.v = 0; }
            if (Math.abs(f.y - yEnd) < 0.6 && Math.abs(f.v) < 6) { f.y = yEnd; f.v = 0; f.ph = 'rest'; f.rest = 0; }
          } else { f.x = xEnd; f.y = yEnd; f.rest += dt; }
          if (f.ph !== 'rest' || f.rest < 0.5) all = false;
        });
        if (all) judge();
      }

      room(c, g);
      sy = cocktailBack(c, g, lays);
      // le liquide qui traverse ceux qui sont moins denses que lui : des gouttes qui descendent
      if (pour && pour.cross && pour.t > 0.25 && pour.t < 1.85) {
        var li = lays.indexOf(pour.layer), yTo = sy[li + 1], yFrom = sy[sy.length - 1];
        c.save(); c.beginPath(); c.rect(g.tx - g.cw / 2 + 2, g.top, g.cw - 4, g.ib - g.top); c.clip();
        c.fillStyle = pour.mat.col; c.strokeStyle = 'rgba(46,58,70,.25)'; c.lineWidth = 1;
        for (var d = 0; d < 7; d++) {
          var fq = (pour.t * 1.3 + d / 7) % 1, yy = lerp(yFrom, yTo, fq), r = g.cw * (0.06 + 0.03 * hash(d)) * (1 - fq * 0.3);
          var xx = g.tx + Math.sin(d * 2.1 + pour.t * 3) * g.cw * 0.2;
          c.beginPath(); c.ellipse(xx, yy, r * 1.1, r * (1 + 0.25 * Math.sin(pour.t * 9 + d)), 0, 0, TAU); c.fill(); c.stroke();
        }
        c.restore();
      }
      // les objets
      var held = null;
      ob.forEach(function (b, i) {
        if (b.drag) { held = b; return; }
        // la prévision reste en transparence pendant que le vrai objet tombe
        var qz = mode === 'quiz';                         // entraînement : l'objet posé reste bien visible
        if (b.at >= 0 && b.mv >= 1 && !qz) { var gq = ghostPos(g, b.o, b.at, sy); c.save(); c.globalAlpha = 0.3; drawObj(c, b.o.k, gq.x, gq.y, g.os); c.restore(); }
        var p = obPos(b, g, sy);
        if (b.f || b.at < 0 || b.mv < 1 || qz) drawObj(c, b.o.k, p.x, p.y, g.os);
        if (b.at < 0 && !b.f && b.mv >= 1) {
          var H = b.o.h * g.os;
          label(c, p.x, p.y + H / 2 + g.fs * 1.15, b.o.nom, g.fs);
          label(c, p.x, p.y + H / 2 + g.fs * 2.3, nb(b.o.rho) + ' kg/L', g.fs);
        }
        if (verdict) {
          var ok = qz ? b.ok : b.at === realIdx(b.o, lays), col = ok ? '#1FA35A' : '#D2402F';
          halo(c, p.x, p.y, g.os * 0.68, b.o.h * g.os * 0.72, col, 0.75 + 0.25 * Math.sin(t * 5 + i));
        }
      });
      cocktailFront(c, g);
      cocktailNames(c, g, lays, sy);
      // la bouteille qui verse
      var vis = pour ? clamp(Math.min(pour.t / 0.25, (2 - pour.t) / 0.25), 0, 1) : 0;
      if (pour) {
        var full = 0.05 + 0.6 * (1 - clamp((pour.t - 0.3) / 1.4, 0, 1));
        vessel(c, g.tx + g.cw * 0.12, g.top - 4, pour.mat, 1, g.w * (g.n ? 0.15 : 0.105), vis, t, pour.t < 1.75 ? sy[sy.length - 1] : 0, full);
      }
      // l'objet tenu : ses silhouettes clignotent aux endroits possibles encore libres
      if (held) {
        var a = 0.18 + 0.16 * (0.5 + 0.5 * Math.sin(t * 7));
        for (var s = 0; s <= lays.length; s++) {
          if (ob.some(function (x) { return x !== held && x.at === s; })) continue;
          var gp = ghostPos(g, held.o, s, sy);
          c.save(); c.globalAlpha = a; drawObj(c, held.o.k, gp.x, gp.y, g.os); c.restore();
        }
        var hp = obPos(held, g, sy);
        c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.ellipse(hp.x + 4, hp.y + held.o.h * g.os / 2 + 8, g.os * 0.4, 4, 0, 0, TAU); c.fill();
        drawObj(c, held.o.k, hp.x, hp.y, g.os);
      }
    }

    /* ---------- Glisser-déposer (caillou et bécher, objets du cocktail) ---------- */
    function down(e) {
      var g = G;
      if (!g || drag) return;
      var p = local(e), i, hit = -1;
      if (mode === 'poids' && answer < 0) {
        for (i = it.length - 1; i >= 0; i--) if (it[i].mv >= 1 && hitP(it[i], g, p)) { hit = i; break; }
        if (hit < 0) return;
        var q = where(it[hit], g);
        drag = { i: hit, x: p.x, y: p.y, ox: p.x - q.x, oy: p.y - q.y };
        it[hit].on = false; it[hit].wt = 0; it[hit].drag = true;
      } else if ((mode === 'cocktail' || mode === 'quiz') && phase === 'predict') {
        var sy = sysNow(g);
        for (i = ob.length - 1; i >= 0; i--) {
          var b = ob[i], bp = obPos(b, g, sy);
          if (b.mv >= 1 && Math.abs(p.x - bp.x) < g.os * 0.6 && Math.abs(p.y - bp.y) < b.o.h * g.os * 0.6 + 4) { hit = i; break; }
        }
        if (hit < 0) return;
        var bq = obPos(ob[hit], g, sy);
        drag = { i: hit, x: p.x, y: p.y, ox: p.x - bq.x, oy: p.y - bq.y };
        ob[hit].at = -1; ob[hit].drag = true;
        syncActs();
      } else return;
      e.preventDefault();
      try { $('rh5-cv').setPointerCapture(e.pointerId); } catch (x) { /* ancien navigateur */ }
      $('rh5-cv').style.cursor = 'grabbing';
    }
    function move(e) {
      var p = local(e);
      if (drag) { drag.x = p.x; drag.y = p.y; return; }
      var g = G, over = false;
      if (!g) return;
      if (mode === 'poids' && answer < 0) over = it.some(function (o) { return hitP(o, g, p); });
      if ((mode === 'cocktail' || mode === 'quiz') && phase === 'predict') {
        var sy = sysNow(g);
        over = ob.some(function (b) { var q = obPos(b, g, sy); return Math.abs(p.x - q.x) < g.os * 0.6 && Math.abs(p.y - q.y) < b.o.h * g.os * 0.6 + 4; });
      }
      $('rh5-cv').style.cursor = over ? 'grab' : '';
    }
    function up() {
      if (!drag) return;
      var g = G;
      $('rh5-cv').style.cursor = '';
      if (mode === 'poids') {
        var o = it[drag.i], q = where(o, g), z = sizes(g), cy = q.y - (o.k === 'stone' ? z.s * 0.18 : z.bh / 2);
        var on = Math.abs(q.x - g.bx) < g.SW * 0.55 && cy > g.top - g.bh * 1.6 && cy < g.floor;
        if (on) it.forEach(function (x) { if (x !== o && x.on) { x.from = where(x, g); x.on = false; x.mv = 0; } });
        o.drag = false; o.from = q; o.mv = 0; o.on = on;
      } else {
        var b = ob[drag.i], sy = sysNow(g), bp = obPos(b, g, sy), best = -1, bd = Math.max(34, g.os * 1.1);
        for (var s = 0; s <= lays.length; s++) {
          var gp = ghostPos(g, b.o, s, sy), d = Math.sqrt((gp.x - bp.x) * (gp.x - bp.x) + (gp.y - bp.y) * (gp.y - bp.y));
          if (d < bd) { bd = d; best = s; }
        }
        if (best >= 0) ob.forEach(function (x) { if (x !== b && x.at === best) { x.from = obPos(x, g, sy); x.at = -1; x.mv = 0; } });
        b.drag = false; b.from = bp; b.mv = 0; b.at = best;
      }
      drag = null;
      syncActs();
    }

    function frame(dt) {
      t += dt;
      var cv = $('rh5-cv'), F = fit(cv), c = F.c;
      if (!mode) return;
      if (mode === 'cocktail' || mode === 'quiz') { G = gc(F.w, F.h); frameCocktail(c, G, dt); return; }
      G = g3(F.w, F.h);
      if (mode === 'poids') { framePoids(c, G, dt); return; }
      // sciure et glycérine : deux éprouvettes sur deux balances
      var g = G;
      room(c, g);
      [[SCIURE, 1.8, 0.3], [MATS.glycerine, 0.5, 0.7]].forEach(function (m) {
        var sg = { w: g.w, h: g.h, n: g.n, floor: g.floor, bodyH: g.bodyH, top: g.top, bx: g.w * m[2], SW: g.w * (g.n ? 0.4 : 0.27) };
        digiScale(c, sg, Math.round(m[0].rho * m[1] * 100) / 100);
        tube(c, sg.bx, g.top, g.ew, g.eh, m[0], m[1]);
        label(c, sg.bx, g.top - g.eh - 8, m[0].nom, Math.max(12, Math.round(g.w / 40)));
      });
    }

    function start() { build(); poids(); }
    function state() {
      return { mode: mode, done: done, answer: answer, quizOn: quizOn, rhoOk: rhoOk, quizOk: quizOk, poured: nPoured, phase: phase,
        placed: ob.filter(function (b) { return b.at >= 0; }).length, verdict: verdict, solidsOk: solidsOk,
        quiz: mode === 'quiz' ? { liq: lays.map(function (l) { return l.k; }), obj: ob[0].o.k, real: realIdx(ob[0].o, lays), ok: ob[0].ok } : null };
    }
    // Positions (en pixels du canevas) utiles aux tests automatiques
    function spots() {
      var g = G;
      if (!g) return null;
      if (mode === 'poids') return { items: it.map(function (o) { return where(o, g); }), scale: { x: g.bx, y: g.top }, s: sizes(g) };
      if (mode === 'cocktail' || mode === 'quiz') {
        var sy = sysNow(g), o0 = mode === 'quiz' ? ob[0].o : OBJ[0];
        return { obs: ob.map(function (b) { return obPos(b, g, sy); }), ghosts: sy.map(function (y, s) { return ghostPos(g, o0, s, sy); }), sy: sy };
      }
      return null;
    }
    return { start: start, poids: poids, sciure: sciure, cocktail: cocktail, drill: drill, ask: ask, quit: function () { hooks = null; }, state: state, spots: spots };
  })();

  /* =====================================================================
     LABORATOIRE « MASSE VOLUMIQUE » (paillasse du module Physique, écran screen-rholab)
     Une grande éprouvette graduée (2L) posée sur une balance numérique. On choisit une substance, on verse ce qu'on
     veut : volume et masse évoluent en temps réel. Plusieurs substances se rangent en couches (de la plus dense en bas
     à la moins dense en haut) ; celles qui formeraient un mélange homogène avec le contenu sont grisées.
     Onglet « Objets » : chaque objet cliqué apparaît une fois sur la paillasse ; glissé sur l'éprouvette, il remonte
     au-dessus puis tombe jusqu'à sa place (posé sur la première couche qu'il ne peut pas traverser).
     ===================================================================== */
  var Lab = (function () {
    var built = false, t = 0, G = null, CAP = 2;    // les objets n'ont ni masse ni volume : seulement leur ρ, pour voir où ils s'arrêtent
    var lays = [], cur = null, pouring = false, holdT = 0, vis = 0, full = false, stopHold = null;
    var ordN = 0, obs = [], drag = null, tab = 'liq', tableKey = '', icons = null, addedT = null;
    var THIN = ['eau', 'lait', 'coca', 'cocazero', 'eausalee'], THICK = ['sirop', 'miel', 'glycerine'];
    // Paires de liquides « organiques » qui se mélangent tout seuls (l'huile ne se mélange pas à l'alcool)
    var MISC = [['alcool', 'acetone'], ['alcool', 'essence'], ['acetone', 'essence'], ['acetone', 'huile'], ['essence', 'huile']];
    function aq(k) { return THIN.indexOf(k) >= 0 || THICK.indexOf(k) >= 0; }
    function nm(k) { return MATS[k].nom.toLowerCase(); }
    function LIQA(k) { return MATS[k].du.replace(/^de l'/, 'l\'').replace(/^de la /, 'la ').replace(/^du /, 'le ').replace(/^des /, 'les '); }
    // Pourquoi la substance x ne peut pas être ajoutée au contenu (texte court) ; '' si elle peut l'être
    function why(x) {
      for (var i = 0; i < lays.length; i++) {
        var k = lays[i].k, a = MATS[x], b = MATS[k];
        if (k === x || lays[i].v < 1e-4) continue;
        if (a.grain && b.grain) return 'Deux poudres se mélangent';
        if (a.grain || b.grain) {
          var gk = a.grain ? x : k, lk = a.grain ? k : x;
          if ((gk === 'sel' || gk === 'sucre') && aq(lk)) return a.grain ? 'Se dissout dans ' + LIQA(lk) : 'Dissoudrait le ' + nm(gk);
          continue;
        }
        if (k === 'mercure' || x === 'mercure') continue;
        var mix = (THIN.indexOf(x) >= 0 && THIN.indexOf(k) >= 0) ||
          ((x === 'alcool' || x === 'acetone') && aq(k)) || ((k === 'alcool' || k === 'acetone') && aq(x)) ||
          MISC.some(function (p) { return (p[0] === x && p[1] === k) || (p[1] === x && p[0] === k); }) ||
          (aq(x) && aq(k) && Math.abs(a.rho - b.rho) < 0.07);
        if (mix) return 'Se mélange avec ' + LIQA(k);
      }
      return '';
    }

    /* ---------- Géométrie ---------- */
    function gl(w, h) {
      var n = w < 520, g = { w: w, h: h, n: n, floor: h * 0.9, bx: w * 0.5 };
      g.SW = w * (n ? 0.44 : 0.28); g.bodyH = Math.max(22, h * 0.085); g.top = g.floor - g.bodyH - 6;
      g.cw = w * (n ? 0.2 : 0.12); g.ch = g.top - h * 0.17;
      g.x0 = g.bx - g.cw / 2; g.x1 = g.bx + g.cw / 2; g.tt = g.top - g.ch; g.fb = g.top - 7; g.ib = g.fb - 3;
      g.k = (g.ib - g.tt - 10) / 2.1;                  // pixels par litre
      g.os = g.cw * (n ? 0.4 : 0.38); g.fs = Math.max(10, Math.round(w / (n ? 36 : 50)));
      g.shelf = h * 0.5;
      return g;
    }
    function slotPos(g, i, o) {
      var cols = g.n ? [0.09, 0.21, 0.79, 0.91] : [0.1, 0.23, 0.77, 0.9], H = o.h * g.os;
      return { x: g.w * cols[i % 4], y: (i < 4 ? g.floor : g.shelf) - H / 2 - 1 };
    }
    function sysOf(g) { var y = g.ib, s = [y]; lays.forEach(function (l) { y -= l.v * g.k; s.push(y); }); return s; }
    function total() { return lays.reduce(function (s, l) { return s + l.v; }, 0); }
    // Places dans l'éprouvette : les objets arrêtés au même niveau se rangent côte à côte (3 par rangée), puis par-dessus
    function places(g, sy) {
      var grp = {};
      obs.forEach(function (b) {
        if (!b.inTube || b.ph === 'drag') return;
        var r = rest(g, b, sy); b.r = r;
        (grp[r.j] = grp[r.j] || []).push(b);
      });
      Object.keys(grp).forEach(function (j) {
        var L = grp[j].sort(function (a, b) { return a.ord - b.ord; });
        L.forEach(function (b, i) {
          var row = Math.floor(i / 3), n = Math.min(3, L.length - row * 3), col = i % 3, w = g.cw - 6;
          b.tx = g.x0 + 3 + (col + 0.5) * w / n;
          b.ty = b.r.y - row * g.os * 0.85;
        });
      });
    }
    // Où l'objet s'arrête : sur la première couche qu'il ne traverse pas (plus dense que lui, ou de grains) ; sinon au fond
    function rest(g, b, sy) {
      var H = b.o.h * g.os;
      for (var j = lays.length - 1; j >= 0; j--) {
        if (lays[j].v < 0.003) continue;
        if (lays[j].mat.grain || lays[j].mat.rho >= b.o.rho) return { j: j, y: sy[j + 1] - H / 2 - 1, solid: !!lays[j].mat.grain };
      }
      return { j: -1, y: g.ib - H / 2 - 1, solid: true };
    }
    function liquidTop(sy) { for (var j = lays.length - 1; j >= 0; j--) if (lays[j].v > 0.003) return lays[j].mat.grain ? null : sy[j + 1]; return null; }

    /* ---------- Interface ---------- */
    function build() {
      if (built) return;
      built = true;
      $('rl-host').innerHTML =
        '<div class="rl-top"><button type="button" class="st-btn rl-choose" id="rl-choose">Choisir une substance</button>' +
          '<button type="button" class="st-btn rl-reset" id="rl-reset">Réinitialiser</button></div>' +
        '<p class="rl-read" id="rl-read"></p>' +
        '<div class="mv-stage mv-stage--wide rl-stage"><canvas class="mv-cv" id="rl-cv"></canvas>' + ctrlHTML('rl', 'l', 'Verser') + '</div>' +
        '<p class="mv-hint rh-hint" id="rl-hint">Choisis une substance, puis reste appuyé sur « Verser ». Ajoute des objets et glisse-les dans l\'éprouvette.</p>' +
        '<div class="rl-table" id="rl-table"></div>' +
        '<div class="eq-catalog-overlay" id="rl-pick"><div class="eq-catalog-panel rl-panel" id="rl-panel">' +
          '<h2 class="eq-catalog-title">Choisis une substance</h2>' +
          '<div class="rl-tabs"><button type="button" class="rl-tab" data-tab="liq">Liquides</button><button type="button" class="rl-tab" data-tab="grain">Poudres et grains</button>' +
            '<button type="button" class="rl-tab" data-tab="obj">Objets</button></div>' +
          '<p class="rl-note" id="rl-note"></p><div class="rl-cards" id="rl-cards"></div>' +
          '<button type="button" class="btn-primary rl-close" id="rl-close">Fermer</button></div></div>';
      stopHold = holdBtn($('rl-hold'), function () { if (cur && total() < CAP - 1e-4) { pouring = true; holdT = 0; } }, function () { pouring = false; sync(); });
      $('rl-empty').addEventListener('click', function () { if (!pouring) { lays = []; full = false; sync(); } });
      $('rl-choose').addEventListener('click', openPick);
      $('rl-reset').addEventListener('click', start);
      var pk = $('rl-pick');
      pk.addEventListener('click', function (e) { if (e.target === pk) closePick(); });
      $('rl-close').addEventListener('click', closePick);
      pk.querySelector('.rl-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) { tab = b.getAttribute('data-tab'); cards(); } });
      $('rl-cards').addEventListener('click', function (e) {
        var b = e.target.closest('[data-k]');
        if (!b || b.disabled) return;
        var k = b.getAttribute('data-k');
        if (tab === 'obj') addObj(k, b);
        else { cur = k; full = false; closePick(); sync(); }
      });
      var cv = $('rl-cv');
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      anim('screen-rholab', frame);
    }
    function sync() {
      var m = cur && MATS[cur];
      $('rl-hold').textContent = m ? 'Verser ' + m.du : 'Verser';
      $('rl-hold').disabled = !m || total() >= CAP - 1e-4;
      $('rl-ctrl').classList.toggle('rh-off', !m);
      $('rl-empty').classList.toggle('is-shown', total() > 1e-4 && !pouring);
      $('rl-read').innerHTML = m ? '<b>' + m.nom + '</b> · masse volumique : <b>' + nb(m.rho) + ' kg/L</b>' : 'Aucune substance choisie';
    }
    function cards() {
      document.querySelectorAll('#rl-pick .rl-tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
      if (tab === 'obj') {
        if (!icons) icons = QOBJ.map(function (o) {
          var cv = document.createElement('canvas'), k = 2; cv.width = cv.height = 44 * k;
          var c = cv.getContext('2d'); c.scale(k, k); drawObj(c, o.k, 22, 22, 34); return cv.toDataURL('image/png');
        });
        $('rl-note').textContent = 'Touche un objet pour le poser sur la paillasse, puis glisse-le dans l\'éprouvette.';
        $('rl-cards').innerHTML = QOBJ.map(function (o, i) {
          var here = obs.some(function (b) { return b.o === o; });
          return '<button type="button" class="rl-card' + (here ? ' is-here' : '') + '" data-k="' + o.k + '"' + (here ? ' disabled' : '') + '><img class="rl-ico" src="' + icons[i] + '" alt="">' +
            '<span><b>' + o.nom + '</b><small>' + (here ? 'Sur la paillasse ✓' : 'ρ = ' + nb(o.rho) + ' kg/L') + '</small></span></button>';
        }).join('');
        return;
      }
      $('rl-note').textContent = lays.length ? 'Les substances grisées formeraient un mélange homogène avec le contenu de l\'éprouvette.' : '';
      $('rl-cards').innerHTML = KEYS.filter(function (k) { return tab === 'grain' ? MATS[k].grain : !MATS[k].grain; }).map(function (k) {
        var m = MATS[k], w = why(k);
        return '<button type="button" class="rl-card' + (k === cur ? ' on' : '') + '" data-k="' + k + '"' + (w ? ' disabled' : '') + '>' +
          '<span class="rl-sw" style="background:' + (m.metal ? '#C3CAD1' : m.col) + '"></span>' +
          '<span><b>' + m.nom + '</b><small>' + (w || 'ρ = ' + nb(m.rho) + ' kg/L') + '</small></span></button>';
      }).join('');
    }
    function openPick() { build(); cards(); $('rl-pick').style.display = 'flex'; }
    function closePick() { $('rl-pick').style.display = 'none'; }
    function addObj(k, btn) {
      var o = QOBJ.filter(function (x) { return x.k === k; })[0];
      if (!o || obs.some(function (b) { return b.o === o; })) return;
      var used = obs.map(function (b) { return b.slot; }), s = 0;
      while (used.indexOf(s) >= 0) s++;
      obs.push({ o: o, slot: s, ph: 'home', born: 0, x: 0, y: 0, v: 0, wet: false, inTube: false });
      // petite animation : la carte s'allume, la fenêtre sursaute, le texte confirme ; la fenêtre reste ouverte
      btn.classList.add('rl-added');
      btn.querySelector('small').textContent = 'Sur la paillasse ✓';
      var pn = $('rl-panel'); pn.classList.remove('rl-bump'); void pn.offsetWidth; pn.classList.add('rl-bump');
      $('rl-note').textContent = o.le + ' est sur la paillasse !';
      clearTimeout(addedT);
      addedT = setTimeout(function () { if (tab === 'obj' && $('rl-pick').style.display === 'flex') cards(); }, 900);
    }

    /* ---------- Tableau des mesures (en temps réel) ---------- */
    function table() {
      var rows = [], tot = 0;
      lays.slice().reverse().forEach(function (l) {
        if (l.v < 0.005) return;
        var m = l.mat.rho * l.v; tot += m;
        rows.push('<tr><td><span class="rl-sw rl-sw--s" style="background:' + (l.mat.metal ? '#C3CAD1' : l.mat.col) + '"></span>' + l.mat.nom + '</td><td>' + nb(l.mat.rho) + '</td><td>' + fix2(l.v) + '</td><td>' + fix2(m) + '</td></tr>');
      });
      var key = rows.join('');
      if (key !== tableKey) {
        tableKey = key;
        $('rl-table').innerHTML = rows.length ? '<table class="rl-tbl"><thead><tr><th>Dans l\'éprouvette</th><th>ρ (kg/L)</th><th>V (L)</th><th>m (kg)</th></tr></thead><tbody>' + key +
          (rows.length > 1 ? '<tr class="rl-tot"><td>Total</td><td></td><td></td><td>' + fix2(tot) + '</td></tr>' : '') + '</tbody></table>' : '';
      }
      return tot;
    }

    /* ---------- Animation ---------- */
    function frame(dt) {
      t += dt;
      var F = fit($('rl-cv')), c = F.c, g = gl(F.w, F.h);
      G = g;
      if (!built) return;
      if (pouring && cur) {                            // on verse doucement au début : de petits appuis pour ajuster
        holdT += dt;
        var dv = Math.min(CAP - total(), (1 / 3) * dt * Math.min(1, 0.15 + holdT * 0.9));
        var L = lays.filter(function (l) { return l.k === cur; })[0];
        if (!L) {
          L = { k: cur, mat: MATS[cur], v: 0 };
          lays.splice(lays.filter(function (l) { return l.mat.rho > L.mat.rho; }).length, 0, L);
        }
        L.v += dv;
        if (total() >= CAP - 1e-4) { pouring = false; full = true; $('rl-hold').classList.remove('is-on'); sync(); }
      }
      vis = clamp(vis + (pouring ? dt : -dt) * 6, 0, 1);
      var sy = sysOf(g), lt = liquidTop(sy);
      places(g, sy);
      // objets
      obs.forEach(function (b) {
        var H = b.o.h * g.os;
        b.born = Math.min(1, b.born + dt / 0.35);
        if (b.ph === 'drag') return;
        if (b.ph === 'home') { var p = slotPos(g, b.slot, b.o); b.x = p.x; b.y = p.y; return; }
        if (b.ph === 'move') {                         // retour sur la paillasse
          var q = slotPos(g, b.slot, b.o); b.mt = Math.min(1, b.mt + dt / 0.35);
          var e = ease(b.mt); b.x = lerp(b.fx, q.x, e); b.y = lerp(b.fy, q.y, e) - Math.sin(Math.PI * e) * g.h * 0.06;
          if (b.mt >= 1) b.ph = 'home';
          return;
        }
        var tx = b.tx;
        if (b.ph === 'lift') {                         // il remonte au-dessus de l'éprouvette
          b.mt = Math.min(1, b.mt + dt / 0.4);
          var e2 = ease(b.mt); b.x = lerp(b.fx, tx, e2); b.y = lerp(b.fy, g.tt - H / 2 - 6, e2);
          if (b.mt >= 1) { b.ph = 'fall'; b.v = 0; b.wet = false; }
          return;
        }
        // dans l'éprouvette : il tombe, freiné dans les liquides, jusqu'à sa place
        var r = { y: b.ty, solid: b.r.solid || b.ty < b.r.y - 1 };
        b.x += (tx - b.x) * Math.min(1, dt * 6);
        b.wet = lt !== null && b.y + H / 2 >= lt - 1;
        if (!b.wet) { b.v = Math.min(380, b.v + 1400 * dt); b.y += b.v * dt; }
        else { var vt = clamp((r.y - b.y) * 4, -90, 170); b.v += (vt - b.v) * Math.min(1, dt * 8); b.y += b.v * dt; }
        if (b.y > r.y && (r.solid || !b.wet)) { b.y = r.y; b.v = 0; }
      });
      var kg = table();

      room(c, g);
      // étagères des deux côtés
      c.fillStyle = '#B98F5E'; c.strokeStyle = '#8A643B'; c.lineWidth = 1;
      [[0, g.w * (g.n ? 0.29 : 0.31)], [g.w * (g.n ? 0.71 : 0.69), g.w]].forEach(function (s) { rr(c, s[0] - 4, g.shelf, s[1] - s[0] + 8, 6, 2); c.fill(); c.stroke(); });
      digiScale(c, g, Math.round(kg * 100) / 100);
      drawTube(c, g, sy);
      // la substance versée qui traverse les couches moins denses : des gouttes (ou des grains) qui descendent
      var Lp = pouring && cur ? lays.filter(function (l) { return l.k === cur; })[0] : null, li = Lp ? lays.indexOf(Lp) : -1;
      if (Lp && li < lays.length - 1 && sy[lays.length] < sy[li + 1] - 2) {
        c.save(); c.beginPath(); c.rect(g.x0 + 2, g.tt, g.cw - 4, g.ib - g.tt); c.clip();
        var yFrom = sy[lays.length], yTo = sy[li + 1];
        c.fillStyle = Lp.mat.metal ? '#C3CAD1' : Lp.mat.grain ? Lp.mat.dk : Lp.mat.col; c.strokeStyle = 'rgba(46,58,70,.25)'; c.lineWidth = 1;
        for (var d = 0; d < 7; d++) {
          var fq = (t * 1.3 + d / 7) % 1, yy = lerp(yFrom, yTo, fq), r2 = g.cw * (0.05 + 0.03 * hash(d)), xx = g.bx + Math.sin(d * 2.1 + t * 3) * g.cw * 0.2;
          c.beginPath(); c.ellipse(xx, yy, r2, r2 * 1.1, 0, 0, TAU); c.fill(); c.stroke();
        }
        c.restore();
      }
      // objets dans l'éprouvette, puis le verre par-dessus
      obs.forEach(function (b) { if (b.inTube && b.ph !== 'drag') drawObj(c, b.o.k, b.x, b.y, g.os); });
      tubeFront(c, g, sy);
      if (cur && vis > 0.01) vessel(c, g.bx + g.cw * 0.12, g.tt - 4, MATS[cur], 1, g.w * (g.n ? 0.15 : 0.1), vis, t, pouring ? sy[lays.length] : 0, 0.55);
      // objets sur la paillasse (ils apparaissent en grossissant), et leur masse volumique en dessous
      obs.forEach(function (b) {
        if (b.inTube || b.ph === 'drag') return;
        var s = g.os * (b.ph === 'home' ? 0.35 + 0.65 * easeBack(b.born) : 1), H = b.o.h * g.os;
        drawObj(c, b.o.k, b.x, b.y, s);
        if (b.ph === 'home' && b.born >= 1) label(c, b.x, b.y + H / 2 + g.fs * 1.25, nb(b.o.rho) + ' kg/L', g.fs);
      });
      if (drag) {
        var hb = drag.b, H2 = hb.o.h * g.os;
        c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.ellipse(hb.x + 4, hb.y + H2 / 2 + 8, g.os * 0.4, 4, 0, 0, TAU); c.fill();
        drawObj(c, hb.o.k, hb.x, hb.y, g.os);
        label(c, hb.x, hb.y - H2 / 2 - 8, hb.o.nom + ' · ' + nb(hb.o.rho) + ' kg/L', g.fs);
      }
      if (full && !pouring) label(c, g.bx, g.tt - 10, 'L\'éprouvette est pleine', g.fs);
    }
    function easeBack(x) { x = clamp(x, 0, 1); var s = 1.7; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); }
    function tubePath(c, g) {
      c.beginPath(); c.moveTo(g.x0 - 6, g.tt); c.lineTo(g.x0, g.tt + 7); c.lineTo(g.x0, g.fb - 5); c.quadraticCurveTo(g.x0, g.fb, g.x0 + 5, g.fb);
      c.lineTo(g.x1 - 5, g.fb); c.quadraticCurveTo(g.x1, g.fb, g.x1, g.fb - 5); c.lineTo(g.x1, g.tt);
    }
    function drawTube(c, g, sy) {
      c.fillStyle = 'rgba(255,255,255,.75)'; c.strokeStyle = '#6F8597'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(g.bx - g.cw * 0.85, g.top); c.lineTo(g.bx - g.cw * 0.68, g.fb); c.lineTo(g.bx + g.cw * 0.68, g.fb); c.lineTo(g.bx + g.cw * 0.85, g.top); c.closePath(); c.fill(); c.stroke();
      tubePath(c, g); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
      c.save(); c.beginPath(); c.rect(g.x0 + 2, g.tt, g.cw - 4, g.ib - g.tt + 1.5); c.clip();
      lays.forEach(function (l, i) { if (sy[i] - sy[i + 1] > 0.3) fillMat(c, g.x0 + 2, g.x1 - 2, sy[i + 1], sy[i] + (i ? 0.6 : 1.5), l.mat, g.cw); });
      c.restore();
    }
    function tubeFront(c, g, sy) {
      var fs = Math.max(10, Math.round(g.fs * 0.95));
      for (var i = 1; i <= 20; i++) {
        var v = i / 10, y = g.ib - v * g.k, maj = i % 5 === 0;
        c.strokeStyle = '#4E6375'; c.lineWidth = maj ? 1.8 : 1;
        c.beginPath(); c.moveTo(g.x1 - (maj ? g.cw * 0.3 : g.cw * 0.16), y); c.lineTo(g.x1, y); c.stroke();
        if (maj) {
          var tx = String(v).replace('.', ',') + 'L';
          c.font = '800 ' + fs + 'px Nunito, sans-serif'; c.textAlign = 'left';
          c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(tx, g.x1 + 5, y + fs * 0.35);
          c.fillStyle = '#2E3A46'; c.fillText(tx, g.x1 + 5, y + fs * 0.35);
        }
      }
      tubePath(c, g); c.strokeStyle = '#6F8597'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(g.x0 + g.cw * 0.14, g.tt + 14); c.lineTo(g.x0 + g.cw * 0.14, g.fb - 12); c.stroke();
      // noms des couches, à gauche de l'éprouvette (écran large seulement : le tableau les donne aussi)
      if (!g.n) lays.forEach(function (l, i) {
        if (sy[i] - sy[i + 1] < g.fs * 1.1) return;
        c.font = '800 ' + g.fs + 'px Nunito, sans-serif';
        labL(c, g.x0 - 10 - c.measureText(l.mat.nom).width, (sy[i] + sy[i + 1]) / 2 + g.fs * 0.35, l.mat.nom, g.fs);
      });
    }

    /* ---------- Glisser les objets ---------- */
    function local(e) { var r = $('rl-cv').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function hit(p) {
      var g = G;
      for (var i = obs.length - 1; i >= 0; i--) {
        var b = obs[i], H = b.o.h * g.os;
        if (b.ph === 'lift' || b.ph === 'move') continue;
        if (Math.abs(p.x - b.x) < g.os * 0.6 && Math.abs(p.y - b.y) < H * 0.6 + 4) return b;
      }
      return null;
    }
    function down(e) {
      if (!G || drag) return;
      var p = local(e), b = hit(p);
      if (!b) return;
      e.preventDefault();
      drag = { b: b, ox: p.x - b.x, oy: p.y - b.y };
      b.ph = 'drag'; b.inTube = false;
      try { $('rl-cv').setPointerCapture(e.pointerId); } catch (x) { /* ancien navigateur */ }
      $('rl-cv').style.cursor = 'grabbing';
    }
    function move(e) {
      var p = local(e);
      if (drag) { drag.b.x = p.x - drag.ox; drag.b.y = p.y - drag.oy; return; }
      if (G) $('rl-cv').style.cursor = hit(p) ? 'grab' : '';
    }
    function up() {
      if (!drag) return;
      var b = drag.b, g = G;
      drag = null; $('rl-cv').style.cursor = '';
      b.fx = b.x; b.fy = b.y; b.mt = 0;
      // lâché sur l'éprouvette ou au-dessus : il remonte en haut, puis tombe ; ailleurs, il retourne sur la paillasse
      if (Math.abs(b.x - g.bx) < g.cw * 0.5 + g.os * 0.6 && b.y < g.ib) { b.ph = 'lift'; b.inTube = true; b.ord = ++ordN; places(g, sysOf(g)); }
      else { b.ph = 'move'; b.inTube = false; }
    }

    function start() {
      build();
      lays = []; cur = null; pouring = false; full = false; obs = []; drag = null; tab = 'liq'; tableKey = '-';
      if (stopHold) stopHold();
      closePick(); sync(); table();
    }
    function state() {
      return { cur: cur, lays: lays.map(function (l) { return { k: l.k, v: Math.round(l.v * 1000) / 1000 }; }), total: total(), pouring: pouring,
        objs: obs.map(function (b) { return { k: b.o.k, ph: b.ph, inTube: b.inTube, x: b.x, y: b.y, v: b.v }; }) };
    }
    // Positions utiles aux tests automatiques
    function spots() {
      var g = G; if (!g) return null;
      var sy = sysOf(g);
      places(g, sy);
      return { tube: { x: g.bx, top: g.tt, ib: g.ib }, objs: obs.map(function (b) { return { k: b.o.k, x: b.x, y: b.y, rest: b.inTube ? b.ty : rest(g, b, sy).y }; }) };
    }
    return { start: start, state: state, spots: spots, why: why };
  })();

  /* =====================================================================
     Images des fiches « À retenir » (dessinées une fois, en image)
     ===================================================================== */
  function picture(w, h, draw, alt) {
    var cv = document.createElement('canvas'), k = 2;
    cv.width = w * k; cv.height = h * k;
    var c = cv.getContext('2d');
    c.scale(k, k);
    draw(c, geo(w, h, false));
    return '<img class="rh-memo-img" src="' + cv.toDataURL('image/png') + '" alt="' + alt + '">';
  }
  var memo = {
    // un petit caillou plus lourd qu'un gros sac de plumes
    stone: function () {
      return picture(340, 212, function (c, g) {
        room(c, g);
        balance(c, g, -MAXA, function (s, x, y) {
          if (s < 0) stone(c, x, y, g.bh * 1.05); else sack(c, x, y, g.bh * 1.25);
        }, false, function (s, x, y) { under(c, g, x, y, s < 0 ? 'Caillou' : 'Sac de plumes'); });
      }, 'Une balance penche du côté d\'un petit caillou, plus lourd qu\'un gros sac de plumes');
    },
    // un tiers de bécher de sable équilibre deux tiers de bécher d'eau
    sable: function () {
      return picture(340, 212, function (c, g) {
        room(c, g);
        balance(c, g, 0, function (s, x, y) {
          beaker(c, x, y, g.bw, g.bh, s < 0 ? MATS.sable : MATS.eau, s < 0 ? 1 / 3 : 2 / 3);
        }, true, function (s, x, y) { under(c, g, x, y, s < 0 ? 'Sable' : 'Eau'); });
      }, 'Une balance équilibrée : un peu de sable d\'un côté, deux fois plus d\'eau de l\'autre');
    },
    // 2L de miel sur la balance numérique : le premier litre clignote
    miel: function () {
      return picture(340, 200, function (c) {
        var g = g3(340, 200), y1 = g.top - 3 - 1 / 2.5 * (g.bh - 10);
        room(c, g);
        digiScale(c, g, 2.8);
        beaker(c, g.bx, g.top, g.bw, g.bh, MATS.miel, 2 / 2.5, { cap: 2.5 });
        dashLine(c, g.bx - g.bw / 2 - 6, g.bx + g.bw / 2 + 6, y1);
        tag(c, g.bx + g.bw / 2 + 62, g.top - g.bh * 0.62, '2L : 2,80 kg');
        tag(c, g.bx + g.bw / 2 + 62, y1 + 11, '1L : 1,40 kg');
      }, '2L de miel pèsent 2,80 kg sur une balance numérique : 1L pèse 2,80 divisé par 2, soit 1,40 kg');
    },
    // 1L d'eau contre 1L de sable
    litre: function () {
      return picture(340, 212, function (c, g) {
        room(c, g);
        balance(c, g, MAXA, function (s, x, y) {
          var m = s < 0 ? MATS.eau : MATS.sable;
          beaker(c, x, y, g.bw, g.bh, m, 1 / 1.5, { cap: 1.5, badge: nb(m.rho) + ' kg' });
        }, false, function (s, x, y) { under(c, g, x, y, '1L ' + (s < 0 ? MATS.eau : MATS.sable).de); });
      }, 'Une balance penche du côté d\'1L de sable (2 kg) face à 1L d\'eau (1 kg)');
    },
    // le cocktail réussi : miel, eau, huile, et les trois objets à leur place
    cocktail: function () {
      return picture(340, 230, function (c) {
        var g = gc(340, 230), lays = ['miel', 'eau', 'huile'].map(function (k) { return { k: k, mat: MATS[k], h: g.Lh }; });
        g.tx = 140;
        room(c, g);
        var sy = cocktailBack(c, g, lays);
        OBJ.forEach(function (o) { drawObj(c, o.k, g.tx + o.dx * g.cw, restY(g, o, realIdx(o, lays), lays, sy), g.os); });
        cocktailFront(c, g);
        cocktailNames(c, g, lays, sy);
        // les objets : noms à gauche de l'éprouvette, à leur hauteur
        ['Métal · 7,8 kg/L', 'Plastique · 1,2 kg/L', 'Bois · 0,6 kg/L'].forEach(function (txt, i) {
          var y = restY(g, OBJ[i], realIdx(OBJ[i], lays), lays, sy) + g.fs * 0.35;
          c.font = '800 ' + g.fs + 'px Nunito, sans-serif';
          labL(c, g.tx - g.cw / 2 - 10 - c.measureText(txt).width, y, txt, g.fs, '#5B3A1C');
        });
      }, 'Une éprouvette avec du miel au fond, de l\'eau au milieu et de l\'huile en haut ; un écrou en métal au fond, une brique en plastique sur le miel et un cube de bois à la surface');
    }
  };

  return { L1: L1, L2: L2, L3: L3, L4: L4, L5: L5, Lab: Lab, memo: memo, MATS: MATS };
})();
