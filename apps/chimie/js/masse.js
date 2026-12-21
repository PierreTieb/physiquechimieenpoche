// masse.js
// La masse volumique (module Les Bases de la Physique, 4e) : écrans des leçons, en bleu canard.
//   Masse.L1 : leçon « Plumes ou plomb ? » (la devinette sur la balance, puis équilibrer sable et eau)
//   Masse.L2 : leçon « Un litre de matière » (verser 1 L, peser, comparer ; entraînement avec des couples tirés au hasard)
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
     Les matières (masse d'1 L, en kg)
     Valeurs de la matière elle-même, sans l'air entre les grains : comme dans un vrai mélange, le sucre est plus
     dense que l'eau. Le sable est compté à 2 kg pour 1 L, comme dans la leçon 1 (sable mouillé).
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
    alcool:    { nom: 'Alcool', de: 'd\'alcool', du: 'de l\'alcool', rho: 0.79, col: '#E9F4F8' },
    essence:   { nom: 'Essence', de: 'd\'essence', du: 'de l\'essence', rho: 0.75, col: '#F4E3A0' },
    glycerine: { nom: 'Glycérine', de: 'de glycérine', du: 'de la glycérine', rho: 1.26, col: '#EEF5F8' },
    acetone:   { nom: 'Acétone', de: 'd\'acétone', du: 'de l\'acétone', rho: 0.79, col: '#CFE9F6' },
    mercure:   { nom: 'Mercure', de: 'de mercure', du: 'du mercure', rho: 13.5, col: '#AEB7C0', metal: true },
    sable:     { nom: 'Sable', de: 'de sable', du: 'du sable', rho: 2, col: '#E2C285', dk: '#B9935A', lt: '#F4DFB0', grain: 1 },
    gravier:   { nom: 'Gravier', de: 'de gravier', du: 'du gravier', rho: 2.6, col: '#A39E97', dk: '#6F6A64', lt: '#CFCAC3', grain: 3 },
    sel:       { nom: 'Sel', de: 'de sel', du: 'du sel', rho: 2.17, col: '#F7F8FA', dk: '#C9D0D8', lt: '#FFFFFF', grain: 1 },
    terre:     { nom: 'Terre', de: 'de terre', du: 'de la terre', rho: 2.6, col: '#7A5236', dk: '#563621', lt: '#9A6E4E', grain: 1.5 },
    sucre:     { nom: 'Sucre', de: 'de sucre', du: 'du sucre', rho: 1.59, col: '#FAFAFA', dk: '#D8DDE3', lt: '#FFFFFF', grain: 1.3 },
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
    gr.addColorStop(0, '#F3FBFA'); gr.addColorStop(1, '#D9EFEC');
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

  // Bécher posé en (x, base) ; frac : remplissage de 0 à 1 ; o.cap : graduations (en L), o.okLine : trait 1 L en vert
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
          var t = one ? '1 L' : String(v).replace('.', ',');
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
  function vessel(c, x, y, mat, side, s, alpha, t, surface) {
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
      var gx = -Math.sin(0.95), gyv = Math.cos(0.95), kk = -0.5 * k, L = 3 * k;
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
    var SAND = 1 / 3, AIM = 2 / 3, TOL = 0.05, RATE = 1 / 4.5;   // bécher de 1,5 L : 1 L en 3 s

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
     Deux béchers gradués (1,5 L) sur la paillasse, de part et d'autre de la balance ; on les glisse sur les plateaux.
     Modes : 'pour' (verser 1 L), 'place' (peser), 'quiz' (huile ou eau ?), 'train' (couples au hasard)
     ===================================================================== */
  var L2 = (function () {
    var built = false, mode = 'pour', t = 0, bal = { a: 0, v: 0, T: 0 }, bk = [], geoC = null, drag = null;
    var stillT = 0, weighed = false, quizOk = false, answered = false, ready = false, lastPair = '', score = { ok: 0, n: 0 }, first = true;
    var CAP = 1.5, TOL = 0.05, RATE = 1 / 3, SLOW = 0.3;     // versement : 1 L en 3 s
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
      if (b.vol > 1 + TOL) msg('Trop ' + b.mat.de + ' : tu as dépassé le trait 1 L. Vide le bécher et recommence.', 'bad');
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
        return '<button type="button" class="mv-choice" data-i="' + i + '" disabled>1 L ' + x.mat.de + '</button>';
      }).join('');
      $('rh2-q').innerHTML = 'Qu\'est-ce qui pèse le plus lourd : 1 L ' + bk[0].mat.de + ' ou 1 L ' + bk[1].mat.de + ' ?';
      msg('', '');
      sync();
    }
    function hint() {
      $('rh2-hint').textContent = mode === 'pour' ? 'Reste appuyé sur un bouton pour verser, relâche au trait 1 L.'
        : mode === 'place' ? 'Glisse les deux béchers sur les plateaux de la balance.'
        : mode === 'train' && score.n ? 'Réussies du premier coup : ' + score.ok + ' / ' + score.n
        : 'Verse 1 L dans chaque bécher, puis glisse-les sur la balance.';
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
        msg(b.vol > 1 ? 'Ce bécher contient plus d\'1 L : vide-le et recommence.' : 'Remplis d\'abord ce bécher jusqu\'au trait 1 L.', 'bad');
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
        msg('Bravo ! 1 L ' + hv.mat.de + ' pèse <b>' + nb(hv.mat.rho) + ' kg</b>, alors que 1 L ' + lt.mat.de + ' pèse <b>' + nb(lt.mat.rho) + ' kg</b>.', 'ok');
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
        if (stillT > 0.4 && !weighed) { weighed = true; msg('1 L de sable pèse <b>2 kg</b> : deux fois plus que 1 L d\'eau, qui pèse <b>1 kg</b>.', 'ok'); }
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
     Modes : 'oil' (1 L d'huile, glissé sur la balance), 'miel' (la bouteille se bloque : 2 L), 'mielFull' (rappel),
             'div' (2 L de miel : diviser par 2), 'cafe' (bidon de 5 L), 'sirop' (la bouteille se vide à 0,5 L),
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
    var n = w < 520, g = { w: w, h: h, n: n, floor: h * 0.9, bx: w * 0.45, tx: w * 0.84 };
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
  // Trait en tirets (repère « 1 L ») de x0 à x1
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
      c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(v + ' L', x0 - 7, y + fs * 0.35);
      c.fillStyle = '#2E3A46'; c.fillText(v + ' L', x0 - 7, y + fs * 0.35);
    }
    rr(c, x0, top, jw, jh, r); c.strokeStyle = '#7E95A6'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x0 + jw * 0.88, top + jh * 0.1); c.lineTo(x0 + jw * 0.88, base - jh * 0.12); c.stroke();
    if (blinkA >= 0) dashLine(c, x0 - 6, x0 + jw + 6, ib - k);
  }
  // Éprouvette graduée tous les 0,1 L jusqu'à 2 L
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
        var t = String(v).replace('.', ',') + ' L';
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
    var mat = MATS.huile, vol = 0, stock = Infinity, pouring = false, released = false, stuck = false, vis = 0;
    var phrases = [], nextPhr = 0, phrN = 0, emptied = false;
    var onScale = true, mv = 1, from = null, drag = null;
    var done = false, okT = 0, solved = false, score = 0, lastKey = '', stopHold = null;
    var TOL = 0.05, CAPB = 2.5;
    var PHR = ['Hé, arrête !', 'Stop !', 'Ça va déborder !', 'Lâche ce bouton !', 'Ça ne s\'arrête plus !'];
    var TRAIN = KEYS.filter(function (k) { return !MATS[k].grain; });

    function build() {
      if (built) return;
      built = true;
      $('rh3-host').innerHTML =
        '<div class="mv-stage mv-stage--wide rh-stage3"><canvas class="mv-cv" id="rh3-cv"></canvas>' + ctrlHTML('rh3', 'l', '') +
          '<button type="button" class="btn-primary rh-next" id="rh3-next">Matière suivante</button></div>' +
        '<p class="mv-hint rh-hint" id="rh3-hint"></p>' +
        '<div class="rh-calcbox" id="rh3-calc"></div>' +
        '<p class="mv-msg" id="rh3-msg"></p>';
      stopHold = holdBtn($('rh3-hold'), press, release);
      $('rh3-empty').addEventListener('click', function () {
        if (solved || pouring || !onScaleOk()) return;
        vol = 0; released = false; msg('', ''); sync(); update();
      });
      $('rh3-next').addEventListener('click', function () { if (mode === 'train' && solved) train(true); });
      $('rh3-calc').addEventListener('input', update);
      var cv = $('rh3-cv');
      cv.addEventListener('pointerdown', down);
      cv.addEventListener('pointermove', move);
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      anim('screen-rho3', frame);
    }
    function msg(html, kind) { var m = $('rh3-msg'); m.innerHTML = html; m.className = 'mv-msg' + (kind ? ' mv-msg--' + kind : ''); }
    function onScaleOk() { return mode === 'oil' ? !onScale : true; }   // huile : on verse sur la paillasse
    function shown() { return Math.round(mat.rho * vol * 100) / 100; }  // masse affichée (kg)
    function scaleKg() { return (mode !== 'oil' || (onScale && mv >= 1 && !drag)) ? shown() : 0; }

    /* ---------- Calcul sous l'animation ---------- */
    function inp(id) { return '<input type="text" inputmode="decimal" class="rh-in" id="' + id + '" autocomplete="off" spellcheck="false" aria-label="Nombre">'; }
    function calcHTML(kind) {
      if (kind === 'div') return '<div class="rh-calc"><span class="rh-calc__m">' + fix2(shown()) + ' kg</span><span>÷</span>' + inp('rh3-a') +
        '<span>=</span><b class="rh-calc__r" id="rh3-r">…</b><span>kg</span></div>';
      if (kind === 'vol') return '<div class="rh-calc rh-calc--rule"><span>masse volumique = masse ÷ volume</span></div>' +
        '<div class="rh-calc"><span class="rh-calc__m">' + fix2(shown()) + ' kg</span><span>÷</span>' + inp('rh3-a') + '<span>L</span>' +
        '<span>=</span><b class="rh-calc__r" id="rh3-r">…</b><span>kg/L</span></div>';
      if (kind === 'frac') return '<div class="rh-calc"><span>masse volumique</span><span>=</span>' +
        '<span class="rh-frac"><span class="rh-frac__n">' + inp('rh3-a') + '<span>kg</span></span><span class="rh-frac__d">' + inp('rh3-b') + '<span>L</span></span></span>' +
        '<span>=</span><b class="rh-calc__r" id="rh3-r">…</b><span>kg/L</span></div>';
      return '';
    }
    function update() {
      if (!o.calc || !$('rh3-a')) return;
      var a = parseNum($('rh3-a').value), b = o.calc === 'frac' ? parseNum($('rh3-b').value) : NaN, r = NaN, good = false;
      if (o.calc === 'frac') {
        if (a >= 0 && b > 0) r = a / b;
        good = !pouring && vol >= 0.1 - TOL && Math.abs(a - shown()) < 0.001 && Math.abs(b - vol) <= TOL + 1e-9;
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
      var m = mat;
      msg(mode === 'div' ? 'Bravo ! 2,80 ÷ 2 = 1,40 : 1 L de miel pèse <b>1,4 kg</b>. La masse volumique du miel est de <b>1,4 kg/L</b>.'
        : mode === 'cafe' ? 'Bravo ! 6,00 ÷ 5 = 1,20 : 1 L de café moulu pèse <b>1,2 kg</b>. La masse volumique du café moulu est de <b>1,2 kg/L</b>.'
        : mode === 'sirop' ? 'Bravo ! 0,65 ÷ 0,5 = 1,30 : si 0,5 L de sirop pèse 0,65 kg, alors 1 L pèse deux fois plus. La masse volumique du sirop est de <b>1,3 kg/L</b>.'
        : 'Bravo ! D\'après tes mesures, la masse volumique ' + m.du + ' est d\'environ <b>' + nb(r) + ' kg/L</b>.', 'ok');
      if (mode === 'train') { score++; hint(); }
      sync();
      var el = $('rh3-r');
      if (window.Confetti && $('confetti-canvas') && el) {
        try { var rc = el.getBoundingClientRect(); window.Confetti.burst($('confetti-canvas'), rc.left + rc.width / 2, rc.top + rc.height / 2); } catch (x) { /* décoratif */ }
      }
    }

    /* ---------- Verser ---------- */
    function canPour() { return !drag && !solved && onScaleOk() && stock > 1e-6 && vol < o.cap - 1e-6 && !(mode === 'oil' && done); }
    function press() {
      if (!canPour()) return;
      pouring = true;
      if (mode === 'miel') { stuck = true; nextPhr = 0.35; }
      msg('', '');
    }
    function release() {
      released = true;
      if (stuck) { sync(); return; }                      // la bouteille de miel est bloquée : elle continue de couler
      if (!pouring) return;
      pouring = false;
      if (mode === 'oil') {
        if (Math.abs(vol - 1) <= TOL) vol = 1;            // au trait : exactement 1 L
        else if (vol > 1) msg('Trop d\'huile : tu as dépassé le trait 1 L. Vide le bécher et recommence.', 'bad');
      }
      sync(); update();
    }
    function sync() {
      var ctrl = $('rh3-ctrl'), hold = $('rh3-hold'), emp = $('rh3-empty');
      var off = !o.pour || solved || (mode === 'oil' && (onScale || done)) || (o.stock && emptied);
      ctrl.classList.toggle('rh-off', !!off);
      hold.disabled = !!drag || stuck || stock <= 1e-6;
      emp.style.display = o.empty ? '' : 'none';
      emp.classList.toggle('is-shown', !!o.empty && released && !pouring && vol > 0);
      $('rh3-next').classList.toggle('is-shown', mode === 'train' && solved);
    }
    function hint() {
      $('rh3-hint').textContent = mode === 'train' ? (score ? 'Calculs réussis : ' + score : 'Verse, lis la masse et le volume, puis calcule.') : (o.hint || '');
    }

    /* ---------- Les étapes ---------- */
    function setup(m, opt) {
      build();
      if (stopHold) stopHold();
      mode = m; o = opt; mat = MATS[opt.mat];
      vol = opt.vol || 0; stock = opt.stock || Infinity; pouring = false; released = false; stuck = false; vis = 0;
      phrases = []; phrN = 0; emptied = false;
      onScale = opt.onScale !== false; mv = 1; from = null; drag = null;
      done = !!opt.done; okT = 0; solved = false;
      $('rh3-hold').textContent = 'Verser ' + mat.du;
      $('rh3-calc').innerHTML = opt.calcLater ? '' : calcHTML(opt.calc);
      msg('', '');
      hint(); sync();
    }
    function oil() { setup('oil', { mat: 'huile', box: 'beaker', cap: CAPB, pour: true, empty: true, onScale: false, hint: 'Verse 1 L d\'huile, puis glisse le bécher sur la balance.' }); }
    function miel() { setup('miel', { mat: 'miel', box: 'beaker', cap: CAPB, pour: true, stock: 2, rate: 1 / 1.5, hint: 'Verse 1 L de miel dans le bécher posé sur la balance.' }); }
    function mielFull() { setup('mielFull', { mat: 'miel', box: 'beaker', cap: CAPB, vol: 2, done: true, hint: '2 L de miel sur la balance.' }); }
    function div() { setup('div', { mat: 'miel', box: 'beaker', cap: CAPB, vol: 2, calc: 'div', target: 2, blink: true, pale: '#FBD9A0', hint: 'Par combien faut-il diviser la masse pour connaître celle d\'1 L ?' }); }
    function cafe() { setup('cafe', { mat: 'cafe', box: 'jar', cap: 5.45, vol: 5, calc: 'div', target: 5, blink: true, pale: '#B48A6C', hint: 'Par combien faut-il diviser la masse pour connaître celle d\'1 L ?' }); }
    function sirop() { setup('sirop', { mat: 'sirop', box: 'beaker', cap: CAPB, pour: true, stock: 0.5, calc: 'vol', calcLater: true, target: 0.5, hint: 'Verse le sirop dans le bécher posé sur la balance.' }); }
    function acet() { setup('acet', { mat: 'acetone', box: 'tube', cap: 2, pour: true, empty: true, calc: 'frac', hint: 'Verse le volume que tu veux, puis remplis le calcul.' }); }
    function train(nextOne) {
      var k, n = 0;
      do { k = TRAIN[Math.floor(Math.random() * TRAIN.length)]; n++; } while (k === lastKey && n < 50);
      lastKey = k;
      if (!nextOne) score = 0;
      setup('train', { mat: k, box: 'tube', cap: 2, pour: true, empty: true, calc: 'frac' });
    }

    /* ---------- Glisser-déposer du bécher d'huile ---------- */
    function cpos(g) {
      if (drag) return { x: drag.x - drag.ox, y: drag.y - drag.oy };
      var to = onScale ? { x: g.bx, y: g.top } : { x: g.tx, y: g.floor };
      if (mv >= 1 || !from) return to;
      var k = ease(mv);
      return { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k) - Math.sin(Math.PI * k) * g.h * 0.05 };
    }
    function local(e) { var r = $('rh3-cv').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function hit(g, p) { var q = cpos(g); return Math.abs(p.x - q.x) <= g.bw * 0.7 && p.y >= q.y - g.bh - 10 && p.y <= q.y + 10; }
    function down(e) {
      if (mode !== 'oil' || !G || drag || pouring || mv < 1 || done) return;
      var p = local(e);
      if (!hit(G, p)) return;
      e.preventDefault();
      try { $('rh3-cv').setPointerCapture(e.pointerId); } catch (x) { /* ancien navigateur */ }
      var q = cpos(G);
      drag = { x: p.x, y: p.y, ox: p.x - q.x, oy: p.y - q.y };
      onScale = false; okT = 0;
      $('rh3-cv').style.cursor = 'grabbing';
      msg('', ''); sync();
    }
    function move(e) {
      if (!drag) { $('rh3-cv').style.cursor = mode === 'oil' && G && !done && hit(G, local(e)) ? 'grab' : ''; return; }
      var l = local(e); drag.x = l.x; drag.y = l.y;
    }
    function up() {
      if (!drag) return;
      var g = G, q = cpos(g), cy = q.y - g.bh / 2, target = Math.abs(q.x - g.bx) < g.SW * 0.55 && cy > g.top - g.bh * 1.6 && cy < g.top + g.bh * 0.6;
      if (target && Math.abs(vol - 1) > 1e-9) {
        msg(vol > 1 ? 'Ce bécher contient plus d\'1 L : vide-le et recommence.' : 'Remplis d\'abord ce bécher jusqu\'au trait 1 L.', 'bad');
        target = false;
      }
      from = q; mv = 0; onScale = target; drag = null;
      $('rh3-cv').style.cursor = '';
      sync();
    }

    /* ---------- Animation ---------- */
    function frame(dt) {
      t += dt;
      var F = fit($('rh3-cv')), c = F.c, g = g3(F.w, F.h);
      G = g;
      if (!mode) return;
      if (mv < 1 && !drag) mv = Math.min(1, mv + dt / 0.3);
      if (pouring) {
        var dv = Math.min((o.rate || 1 / 3) * dt, stock, o.cap - vol);
        vol += dv; stock -= dv;
        if (vol >= o.cap - 1e-6) { pouring = false; sync(); }
        if (stock <= 1e-6) {
          pouring = false; stuck = false; emptied = true; stock = 0;
          vol = Math.round(vol * 1000) / 1000;
          if (mode === 'miel') msg('Oups… On a plus d\'1 L, mais ce n\'est pas grave : on va se débrouiller !', 'ok');
          if (mode === 'sirop') {
            msg('La bouteille est vide : il n\'y avait que <b>0,5 L</b> de sirop. Calcule quand même sa masse volumique.', '');
            $('rh3-calc').innerHTML = calcHTML('vol');
          }
          $('rh3-hold').classList.remove('is-on');
          sync();
        }
      }
      if (stuck && stock > 0) {
        nextPhr -= dt;
        if (nextPhr <= 0) { phrases.push({ s: PHR[phrN % PHR.length], t0: t, i: phrN }); phrN++; nextPhr = 0.7; }
      }
      vis = clamp(vis + (pouring ? dt : -dt) * 6, 0, 1);
      if (mode === 'oil' && !done) {
        okT = onScale && mv >= 1 && !drag && vol === 1 ? okT + dt : 0;
        if (okT > 0.5) { done = true; msg('La balance indique <b>0,92 kg</b> : 1 L d\'huile pèse 0,92 kg. La masse volumique de l\'huile est donc de <b>0,92 kg/L</b>.', 'ok'); sync(); }
      }
      if (mode === 'miel' && emptied && !done) { okT += dt; if (okT > 1) done = true; }

      room(c, g);
      digiScale(c, g, scaleKg());
      var p = cpos(g), blinkA = o.blink ? 0.85 * (0.5 - 0.5 * Math.cos(t * Math.PI * 0.9)) : -1, topY, level;
      if (o.box === 'jar') {
        jerrican(c, p.x, p.y, g.jw, g.jh, mat, vol, o.cap, blinkA, o.pale);
        topY = p.y - g.jh;
      } else if (o.box === 'tube') {
        tube(c, p.x, p.y, g.ew, g.eh, mat, vol);
        topY = p.y - g.eh;
        level = p.y - 10 - vol * ((g.eh - 20) / 2.1);
      } else {
        beaker(c, p.x, p.y, g.bw, g.bh, mat, vol / o.cap, { cap: o.cap, okLine: mode === 'oil' && vol === 1, lift: !!drag });
        topY = p.y - g.bh;
        level = p.y - 3 - vol / o.cap * (g.bh - 10);
        if (o.blink) {
          var x0 = p.x - g.bw / 2 + 2.5, x1 = p.x + g.bw / 2 - 2.5, y1 = p.y - 3 - 1 / o.cap * (g.bh - 10), r = g.bw * 0.14, bb = p.y - 2.5;
          c.save();
          c.beginPath(); c.moveTo(x0, y1); c.lineTo(x0, bb - r); c.quadraticCurveTo(x0, bb, x0 + r, bb); c.lineTo(x1 - r, bb); c.quadraticCurveTo(x1, bb, x1, bb - r); c.lineTo(x1, y1); c.closePath();
          c.globalAlpha = blinkA; c.fillStyle = o.pale; c.fill(); c.restore();
          dashLine(c, x0 - 8, x1 + 8, y1);
        }
      }
      // la bouteille qui verse, bec au-dessus du récipient, corps vers la droite
      if (o.pour && level !== undefined) {
        var tipX = p.x + (o.box === 'tube' ? 0 : g.bw * 0.2), tipY = topY - (o.box === 'tube' ? 6 : g.bh * 0.2);
        if (stuck) tipX += Math.sin(t * 40) * 1.2;
        vessel(c, tipX, tipY, mat, 1, g.bw * (o.box === 'tube' ? (g.n ? 0.8 : 0.75) : g.n ? 0.95 : 0.9), vis, t, level);
      }
      // les petites phrases (apparaissent et disparaissent en fondu)
      phrases = phrases.filter(function (ph) { return t - ph.t0 < 1.3; });
      phrases.forEach(function (ph) {
        var age = t - ph.t0, a = Math.min(1, age / 0.15) * (age > 0.85 ? Math.max(0, 1 - (age - 0.85) / 0.45) : 1);
        var side = ph.i % 2 ? 1 : -1, x = g.bx + side * g.w * (g.n ? 0.24 : 0.26), y = g.h * (0.3 + 0.13 * (ph.i % 3)) - age * 8;
        c.save(); c.globalAlpha = a;
        var fs = Math.max(15, Math.round(g.w / 32));
        c.font = '900 ' + fs + 'px Nunito, sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round';
        var tw = c.measureText(ph.s).width; x = clamp(x, tw / 2 + 6, g.w - tw / 2 - 6);
        c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeText(ph.s, x, y);
        c.fillStyle = '#D2402F'; c.fillText(ph.s, x, y);
        c.restore();
      });
    }

    function start() { build(); oil(); }
    function state() { return { mode: mode, done: done, vol: vol, kg: scaleKg() }; }
    return { start: start, oil: oil, miel: miel, mielFull: mielFull, div: div, cafe: cafe, sirop: sirop, acet: acet, train: function () { train(false); }, state: state };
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
    // 2 L de miel sur la balance numérique : le premier litre clignote
    miel: function () {
      return picture(340, 200, function (c) {
        var g = g3(340, 200), y1 = g.top - 3 - 1 / 2.5 * (g.bh - 10);
        room(c, g);
        digiScale(c, g, 2.8);
        beaker(c, g.bx, g.top, g.bw, g.bh, MATS.miel, 2 / 2.5, { cap: 2.5 });
        dashLine(c, g.bx - g.bw / 2 - 6, g.bx + g.bw / 2 + 6, y1);
        tag(c, g.bx + g.bw / 2 + 62, g.top - g.bh * 0.62, '2 L : 2,80 kg');
        tag(c, g.bx + g.bw / 2 + 62, y1 + 11, '1 L : 1,40 kg');
      }, '2 L de miel pèsent 2,80 kg sur une balance numérique : 1 L pèse 2,80 ÷ 2 = 1,40 kg');
    },
    // 1 L d'eau contre 1 L de sable
    litre: function () {
      return picture(340, 212, function (c, g) {
        room(c, g);
        balance(c, g, MAXA, function (s, x, y) {
          var m = s < 0 ? MATS.eau : MATS.sable;
          beaker(c, x, y, g.bw, g.bh, m, 1 / 1.5, { cap: 1.5, badge: nb(m.rho) + ' kg' });
        }, false, function (s, x, y) { under(c, g, x, y, '1 L ' + (s < 0 ? MATS.eau : MATS.sable).de); });
      }, 'Une balance penche du côté d\'1 L de sable (2 kg) face à 1 L d\'eau (1 kg)');
    }
  };

  return { L1: L1, L2: L2, L3: L3, memo: memo, MATS: MATS };
})();
