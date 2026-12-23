// combustion.js
// La combustion (module Les Bases de la Chimie, 4e, Chap. A.4) : couleurs « braise », du jaune pâle (f1) au rouge braise (f4).
// Ce fichier : les scènes dessinées (canvas) où l'on manipule en glissant les objets.
//   Combustion.TriView : le triangle du feu sous la scène ; côtés séparés (« parts », découverte), puis assemblés
//                        (« live ») ; un côté se casse quand sa jauge tombe à zéro.
//   Combustion.L1      : leçon « Le triangle du feu » (classement, silex, cloche, feu à éteindre avec 3 jauges).
//   Combustion.MS      : scène de la leçon « La conservation de la masse » (bougie, paille de fer, cloche, jauges en grammes).
//   Combustion.Lab     : paillasse « Combustion » du Laboratoire (combustibles, objets pour éteindre ou attiser le feu).
// Les exercices (classement, équations, calculs de masse) sont dans js/combustion-ex.js.
// Chaque partie : start() remet à zéro, state() donne l'état lu par les consignes des leçons (js/lessons-data.js).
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
  function dist(ax, ay, bx, by) { return Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by)); }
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
  function popOpen() { return !!(window.Pop && window.Pop.isOpen && window.Pop.isOpen()); }
  function say(el, html, kind) {
    if (!el) return;
    el.innerHTML = html || '';
    el.className = 'mv-msg cb-msg' + (kind ? ' mv-msg--' + kind : '');
    if (kind === 'bad') shake(el);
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
      var e = $(a.s);
      if (e && e.classList.contains('active')) { try { a.fn(dt); } catch (x) { if (window.console) console.error(x); } }
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function txt(c, s, x, y, size, col, align, weight) {
    c.font = (weight || 800) + ' ' + size + 'px Nunito, sans-serif';
    c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.fillStyle = col || '#2E3A46'; c.fillText(s, x, y);
    c.textBaseline = 'alphabetic';
  }

  /* =====================================================================
     LA SCÈNE : un canvas en unités « logiques » (au moins 480 × 360), le sol en bas.
     sc : { frame(c, g, dt), down(p, g) → true si un objet est saisi, move(p, g), up(p, g), hover(p, g) }
     p : position du pointeur (unités logiques), avec sa vitesse (speed) pendant un glissé.
     ===================================================================== */
  function Stage(box, screenId, sc) {
    box.innerHTML = '<div class="mv-stage cb-stage"><canvas class="mv-cv"></canvas></div>';
    var cv = box.querySelector('canvas'), held = false, last = null;
    var g = geom(480, 360);
    function geom(w, h) { var u = Math.min(w / 480, h / 360), W = w / u, H = h / u; return { w: w, h: h, u: u, W: W, H: H, floor: H - 44, cx: W / 2 }; }
    function pt(e) {
      var r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) / g.u, y: (e.clientY - r.top) / g.u, t: performance.now() / 1000, speed: 0, vx: 0, vy: 0 };
    }
    cv.addEventListener('pointerdown', function (e) {
      var p = pt(e);
      if (sc.down && sc.down(p, g)) {
        held = true; last = p;
        try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ignoré */ }
        cv.style.cursor = 'grabbing';
        e.preventDefault();
      }
    });
    cv.addEventListener('pointermove', function (e) {
      var p = pt(e);
      if (held) {
        var dtp = Math.max(0.008, p.t - last.t);
        p.vx = (p.x - last.x) / dtp; p.vy = (p.y - last.y) / dtp; p.speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        last = p;
        if (sc.move) sc.move(p, g);
      } else cv.style.cursor = sc.hover && sc.hover(p, g) ? 'grab' : '';
    });
    function up(e) {
      if (!held) return;
      held = false; cv.style.cursor = '';
      if (sc.up) sc.up(pt(e), g);
    }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    anim(screenId, function (dt) {
      if (!cv.offsetParent) return;                       // vue cachée
      var F = fit(cv);
      g = geom(F.w, F.h);
      var c = F.c;
      c.save(); c.scale(g.u, g.u);
      sc.frame(c, g, popOpen() ? 0 : dt);                 // le temps s'arrête pendant les fenêtres des leçons
      c.restore();
    });
    return { geo: function () { return g; } };
  }

  /* =====================================================================
     Particules : flammes, fumée, étincelles, brume (eau, CO₂)
     ===================================================================== */
  var STOPS = [[255, 212, 90], [255, 176, 64], [236, 84, 30], [130, 32, 18]], BSTOPS = [[120, 175, 255], [70, 120, 245], [52, 82, 222], [40, 50, 160]];
  function colAt(st, t2) {
    t2 = clamp(t2, 0, 0.999);
    var i = Math.min(2, Math.floor(t2 * 3)), f2 = t2 * 3 - i, a = st[i], b = st[i + 1];
    return Math.round(lerp(a[0], b[0], f2)) + ',' + Math.round(lerp(a[1], b[1], f2)) + ',' + Math.round(lerp(a[2], b[2], f2));
  }
  function FX() {
    var P = [], S = [], K = [], M = [];
    return {
      flame: function (x, y, k, o) {
        o = o || {};
        var blue = !!o.blue, sz = (blue ? 7 : 11) + Math.random() * (blue ? 5 : 9);
        P.push({ x: x, y: y, vx: (Math.random() - 0.5) * (o.burst ? 320 : 26), vy: -((o.burst ? 140 + Math.random() * 280 : (blue ? 62 : 80) + Math.random() * 55) * (0.8 + 0.25 * Math.min(k, 2))),
          age: 0, life: o.burst ? 0.55 + Math.random() * 0.5 : (blue ? 0.34 : 0.5) + Math.random() * 0.35, r: sz * (0.65 + 0.35 * Math.min(k, 2)) * (o.size || 1),
          blue: blue, ax: o.ax === undefined ? x : o.ax });
      },
      smoke: function (x, y, o) {
        o = o || {};
        S.push({ x: x + (Math.random() - 0.5) * (o.spread || 30), y: y, vx: (Math.random() - 0.5) * 18, vy: -(22 + Math.random() * 30), age: 0, life: 1.6 + Math.random() * 1.4,
          r: 7 + Math.random() * 7, col: o.col || '105,104,108', a: o.a || 0.28, ceil: o.ceil });
      },
      spark: function (x, y, vx, vy, life) { K.push({ x: x, y: y, vx: vx, vy: vy, age: 0, life: life || 0.35 + Math.random() * 0.4 }); },
      mist: function (x, y, vx, vy, col, r, life) { M.push({ x: x, y: y, vx: vx, vy: vy, age: 0, life: life || 0.6 + Math.random() * 0.4, col: col || '150,200,255', r: r || 3 }); },
      step: function (dt) {
        P.forEach(function (p) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx += (p.ax - p.x) * 1.6 * dt; p.vy -= 20 * dt; });
        P = P.filter(function (p) { return p.age < p.life; });
        if (P.length > 520) P.splice(0, P.length - 520);
        S.forEach(function (p) {
          p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += 12 * dt;
          if (p.ceil !== undefined && p.y < p.ceil) { p.y = p.ceil; p.vx += (Math.random() - 0.5) * 30 * dt; p.age += dt * 0.3; }
        });
        S = S.filter(function (p) { return p.age < p.life; });
        K.forEach(function (p) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; });
        K = K.filter(function (p) { return p.age < p.life; });
        M.forEach(function (p) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt; p.vx *= (1 - 0.8 * dt); p.r += 9 * dt; });
        M = M.filter(function (p) { return p.age < p.life; });
      },
      drawBack: function (c) {
        S.forEach(function (p) {
          var tt = p.age / p.life;
          c.fillStyle = 'rgba(' + p.col + ',' + (p.a * (1 - tt)).toFixed(3) + ')';
          c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill();
        });
      },
      draw: function (c) {
        P.forEach(function (p) {
          var tt = p.age / p.life;
          c.fillStyle = 'rgba(' + colAt(p.blue ? BSTOPS : STOPS, tt) + ',' + ((p.blue ? 0.42 : 0.56) * Math.pow(1 - tt, 0.9)).toFixed(3) + ')';
          c.beginPath(); c.arc(p.x, p.y, Math.max(0.5, p.r * (1 - 0.55 * tt)), 0, TAU); c.fill();
        });
        M.forEach(function (p) {
          var tt = p.age / p.life;
          c.fillStyle = 'rgba(' + p.col + ',' + (0.55 * (1 - tt)).toFixed(3) + ')';
          c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill();
        });
        c.lineCap = 'round';
        K.forEach(function (p) {
          var tt = p.age / p.life;
          c.strokeStyle = 'rgba(255,' + Math.round(220 - 110 * tt) + ',70,' + (1 - tt).toFixed(2) + ')'; c.lineWidth = 2.2;
          c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025); c.stroke();
        });
      },
      clear: function () { P = []; S = []; K = []; M = []; },
      count: function () { return P.length; }
    };
  }
  function glow(c, x, y, r, a, blue) {
    if (r <= 1 || a <= 0) return;
    var gl = c.createRadialGradient(x, y, 1, x, y, r);
    gl.addColorStop(0, blue ? 'rgba(120,160,255,' + a + ')' : 'rgba(255,150,50,' + a + ')'); gl.addColorStop(1, 'rgba(255,120,40,0)');
    c.fillStyle = gl; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  // Flammes d'un foyer : x, y (base des flammes), w (largeur), k (intensité)
  function burn(fx, dt, x, y, w, k, o) {
    o = o || {};
    if (k <= 0.02 || !dt) return;
    var n = (o.rate || 130) * k * dt + Math.random();
    for (var i = 0; i < Math.floor(n); i++) fx.flame(x + (Math.random() - 0.5) * w, y + 4, k, { ax: x, blue: o.blue, size: o.size });
    if (Math.random() < dt * 4 * k) fx.smoke(x, y - 60 * Math.min(k, 1.5), { ceil: o.ceil, a: 0.16 });
  }

  /* =====================================================================
     Décor et objets dessinés (unités logiques)
     ===================================================================== */
  function room(c, g) {
    var gr = c.createLinearGradient(0, 0, 0, g.floor);
    gr.addColorStop(0, '#FBF3EA'); gr.addColorStop(1, '#F0DDC8');
    c.fillStyle = gr; c.fillRect(0, 0, g.W, g.floor);
    c.strokeStyle = 'rgba(190,110,40,.07)'; c.lineWidth = 1;
    for (var x = 16; x < g.W; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, g.floor); c.stroke(); }
    for (var y = g.floor - 32; y > 0; y -= 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(g.W, y); c.stroke(); }
    c.fillStyle = '#4E5860'; c.fillRect(0, g.floor, g.W, g.H - g.floor);
    c.fillStyle = '#6C7780'; c.fillRect(0, g.floor, g.W, 5);
  }
  function shadow(c, x, y, rx) { c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(x, y + 1, rx, rx * 0.12, 0, 0, TAU); c.fill(); }

  // Bûches empilées, vues de face (on voit le bois des extrémités) : 3 en bas, 2 au-dessus
  var LOGS = [[-50, -25], [0, -25], [50, -25], [-25, -69], [25, -69]], LOG_R = 25;
  function logEnd(c, x, y, r, burnt, hot) {
    var dx = r * 0.6, dy = -r * 0.42, L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L * r, ny = dx / L * r;
    c.fillStyle = '#4E3018'; c.beginPath(); c.arc(x + dx, y + dy, r, 0, TAU); c.fill();
    var bg = c.createLinearGradient(x - r, y - r, x + r, y + r);
    bg.addColorStop(0, '#7B4D26'); bg.addColorStop(1, '#4A2C14');
    c.fillStyle = bg;
    c.beginPath(); c.moveTo(x + nx, y + ny); c.lineTo(x + dx + nx, y + dy + ny); c.lineTo(x + dx - nx, y + dy - ny); c.lineTo(x - nx, y - ny); c.closePath(); c.fill();
    var fg = c.createRadialGradient(x - r * 0.2, y - r * 0.2, 2, x, y, r);
    fg.addColorStop(0, '#F1D29E'); fg.addColorStop(0.7, '#D9A866'); fg.addColorStop(1, '#B7803F');
    c.fillStyle = fg; c.beginPath(); c.arc(x, y, r - 3, 0, TAU); c.fill();
    c.strokeStyle = '#5A3818'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r - 2.5, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(150,95,45,.55)'; c.lineWidth = 1.4;
    [0.62, 0.36, 0.14].forEach(function (k) { c.beginPath(); c.arc(x + 1, y - 1, (r - 4) * k, 0, TAU); c.stroke(); });
    if (burnt > 0) {
      c.fillStyle = 'rgba(28,16,8,' + clamp(burnt, 0, 0.88).toFixed(2) + ')';
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(x + nx, y + ny); c.lineTo(x + dx + nx, y + dy + ny); c.lineTo(x + dx - nx, y + dy - ny); c.lineTo(x - nx, y - ny); c.closePath(); c.fill();
    }
    if (hot > 0) { c.strokeStyle = 'rgba(255,110,30,' + clamp(hot, 0, 0.9).toFixed(2) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r - 1, 0, TAU); c.stroke(); }
  }
  // Foyer de bûches : logs = tableau de 5 valeurs (0 : absente, sinon ce qui reste de la bûche) ; renvoie la base des flammes
  function drawPile(c, X, F, logs, lit, t, skip) {
    shadow(c, X, F, 92);
    var top = null, x0 = 1e9, x1 = -1e9;
    for (var i = 0; i < 5; i++) {
      if (!logs[i] || i === skip) continue;
      var L = LOGS[i], life = logs[i], r = LOG_R * (0.75 + 0.25 * life);
      logEnd(c, X + L[0], F + L[1] + (LOG_R - r), r, (1 - life) * 1.1, lit ? 0.35 + 0.3 * Math.sin(t * 7 + i) : 0);
      var ty = F + L[1] - r;
      top = top === null ? ty : Math.min(top, ty);
      x0 = Math.min(x0, X + L[0] - r); x1 = Math.max(x1, X + L[0] + r);
    }
    if (top === null) return { x: X, y: F - 10, w: 30, none: true };
    return { x: (x0 + x1) / 2, y: top + 14, w: Math.max(40, (x1 - x0) * 0.8) };
  }
  // Coupelle métallique ; renvoie le haut de la coupelle
  function dish(c, x, base, w) {
    w = w || 150;
    shadow(c, x, base, w * 0.55);
    var gr = c.createLinearGradient(0, base - 18, 0, base);
    gr.addColorStop(0, '#C3CBD2'); gr.addColorStop(1, '#69737C');
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(x - w / 2, base - 18); c.quadraticCurveTo(x - w * 0.46, base, x - w * 0.32, base);
    c.lineTo(x + w * 0.32, base); c.quadraticCurveTo(x + w * 0.46, base, x + w / 2, base - 18); c.closePath(); c.fill();
    c.strokeStyle = '#59636B'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = '#4C555D'; c.beginPath(); c.ellipse(x, base - 18, w / 2 - 1, 7, 0, 0, TAU); c.fill();
    c.strokeStyle = '#D5DBE0'; c.lineWidth = 2; c.stroke();
    return base - 18;
  }
  // Silex : pierre noire à facettes claires
  var SIL_PTS = [[-34, 6], [-27, -13], [-8, -20], [14, -18], [33, -7], [31, 11], [9, 18], [-21, 16]];
  function drawSilex(c, x, y, s, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
    c.beginPath(); SIL_PTS.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath();
    var gr = c.createLinearGradient(-30, -20, 30, 20); gr.addColorStop(0, '#6E7682'); gr.addColorStop(1, '#2C3138');
    c.fillStyle = gr; c.fill(); c.strokeStyle = '#1D2126'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = 'rgba(190,200,212,.45)';
    c.beginPath(); c.moveTo(-20, -10); c.lineTo(-6, -17); c.lineTo(2, -6); c.lineTo(-12, -2); c.closePath(); c.fill();
    c.fillStyle = 'rgba(190,200,212,.25)';
    c.beginPath(); c.moveTo(10, -12); c.lineTo(26, -6); c.lineTo(20, 6); c.lineTo(8, 0); c.closePath(); c.fill();
    c.restore();
  }
  // Cloche en verre : x (centre), bas, largeur, hauteur
  function drawCloche(c, x, yb, w, h, alpha) {
    var yt = yb - h;
    c.save(); c.globalAlpha = alpha === undefined ? 1 : alpha;
    c.fillStyle = 'rgba(215,236,250,.26)'; c.strokeStyle = 'rgba(90,130,165,.95)'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x - w / 2, yb); c.lineTo(x - w / 2, yt + w / 2); c.arc(x, yt + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, yb); c.fill(); c.stroke();
    c.fillStyle = 'rgba(90,130,165,.95)'; rr(c, x - 12, yt - 12, 24, 15, 5); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(x - w * 0.36, yb - 16); c.lineTo(x - w * 0.36, yt + w * 0.5); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.arc(x, yt + w / 2, w / 2 - 12, Math.PI * 1.15, Math.PI * 1.45); c.stroke();
    c.restore();
  }
  // Brumisateur (flacon pulvérisateur), buse vers la gauche (dir = -1) ou la droite ; renvoie la position de la buse
  function drawSpray(c, x, yb, a, dir) {
    dir = dir || 1;
    c.save(); c.globalAlpha = a === undefined ? 1 : a;
    if (dir < 0) { c.translate(2 * x, 0); c.scale(-1, 1); }
    shadow(c, x, yb, 26);
    var gr = c.createLinearGradient(x - 22, 0, x + 22, 0);
    gr.addColorStop(0, 'rgba(160,205,235,.85)'); gr.addColorStop(0.45, 'rgba(225,243,255,.95)'); gr.addColorStop(1, 'rgba(140,190,225,.85)');
    c.fillStyle = gr; rr(c, x - 22, yb - 86, 44, 86, 12); c.fill(); c.strokeStyle = '#5C8FB5'; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = 'rgba(80,150,220,.55)'; rr(c, x - 19, yb - 58, 38, 55, 9); c.fill();
    c.fillStyle = '#F4F7FA'; c.fillRect(x - 14, yb - 50, 28, 22);
    c.save(); if (dir < 0) { c.translate(2 * x, 0); c.scale(-1, 1); } txt(c, 'EAU', x, yb - 39, 10, '#2F6FA8'); c.restore();
    c.fillStyle = '#E5E9ED'; rr(c, x - 9, yb - 98, 18, 14, 3); c.fill(); c.strokeStyle = '#8C98A3'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#3D82C4'; rr(c, x - 13, yb - 118, 34, 22, 6); c.fill();
    c.fillStyle = '#2C649A'; c.beginPath(); c.moveTo(x - 4, yb - 98); c.lineTo(x - 13, yb - 80); c.lineTo(x - 7, yb - 78); c.lineTo(x + 3, yb - 97); c.closePath(); c.fill();
    c.fillStyle = '#2C649A'; c.fillRect(x + 19, yb - 112, 8, 7);
    c.restore();
    return { x: x + 27 * dir, y: yb - 108 };
  }
  // Boîte d'allumettes posée à plat, frottoir brun sur la face avant ; renvoie la zone du frottoir
  function drawBox(c, x, F) {
    shadow(c, x, F, 46);
    c.fillStyle = '#E9E1CF'; rr(c, x - 40, F - 34, 80, 12, 3); c.fill();
    c.fillStyle = '#C83A2A'; rr(c, x - 42, F - 26, 84, 26, 4); c.fill();
    c.strokeStyle = '#8E2316'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = '#5B3A24'; rr(c, x - 36, F - 21, 72, 15, 3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)';
    for (var i = 0; i < 18; i++) c.fillRect(x - 34 + i * 4, F - 20 + (i % 3) * 4, 2, 2);
    return { x0: x - 44, x1: x + 44, y0: F - 38, y1: F + 2 };
  }
  // Allumette : tête en (hx, hy), le bâton part vers la droite et le bas ; brûle (life 0 → 1), s'efface (fade)
  var M_DX = Math.cos(0.32) * 66, M_DY = Math.sin(0.32) * 66;
  function drawMatch(c, hx, hy, lit, k, alpha, t) {
    c.save(); c.globalAlpha = alpha;
    c.strokeStyle = lit ? '#6B4A2B' : '#E8CFA0'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(hx + 4, hy + 1.5); c.lineTo(hx + M_DX, hy + M_DY); c.stroke();
    if (!lit) { c.strokeStyle = '#E8CFA0'; c.beginPath(); c.moveTo(hx + 12, hy + 4); c.lineTo(hx + M_DX, hy + M_DY); c.stroke(); }
    c.fillStyle = lit ? '#2E2420' : '#B5332A'; c.beginPath(); c.ellipse(hx, hy, 6.5, 5, 0.32, 0, TAU); c.fill();
    if (lit && k > 0) {
      var h = 26 * k * (1 + 0.08 * Math.sin(t * 16)), w = 8 * Math.sqrt(k);
      glow(c, hx, hy - h * 0.4, 46 * k, 0.28);
      c.fillStyle = 'rgba(255,150,40,.92)'; c.beginPath(); c.moveTo(hx, hy - h); c.bezierCurveTo(hx + w, hy - h * 0.45, hx + w, hy + 4, hx, hy + 4); c.bezierCurveTo(hx - w, hy + 4, hx - w, hy - h * 0.45, hx, hy - h); c.fill();
      c.fillStyle = 'rgba(255,240,190,.95)'; c.beginPath(); c.ellipse(hx, hy - 3, w * 0.38, h * 0.22, 0, 0, TAU); c.fill();
    }
    c.restore();
  }
  // Flamme de bougie (forme de goutte)
  function candleFlame(c, x, y, k, t) {
    var h = 40 * k * (1 + 0.06 * Math.sin(t * 13)), w = 11 * Math.sqrt(k), sway = Math.sin(t * 3.1) * 2;
    glow(c, x, y - h * 0.4, h * 2.2, 0.3);
    function drop(sc, col) {
      c.fillStyle = col; c.beginPath(); c.moveTo(x + sway * sc, y - h * sc);
      c.bezierCurveTo(x + w * sc, y - h * 0.45 * sc, x + w * sc, y + 3, x, y + 3);
      c.bezierCurveTo(x - w * sc, y + 3, x - w * sc, y - h * 0.45 * sc, x + sway * sc, y - h * sc); c.fill();
    }
    drop(1, 'rgba(255,150,40,.9)'); drop(0.72, 'rgba(255,214,90,.95)'); drop(0.42, 'rgba(255,250,225,.95)');
    c.fillStyle = 'rgba(80,120,255,.55)'; c.beginPath(); c.ellipse(x, y, w * 0.55, 4, 0, 0, TAU); c.fill();
  }
  // Bougie sur son bougeoir ; wax : cire restante (g, 60 au départ) ; renvoie le haut de la mèche
  function drawCandle(c, x, base, wax) {
    shadow(c, x, base, 44);
    var hg = c.createLinearGradient(0, base - 12, 0, base);
    hg.addColorStop(0, '#E8C778'); hg.addColorStop(1, '#A9832E');
    c.fillStyle = hg; c.beginPath(); c.ellipse(x, base - 5, 42, 7, 0, 0, TAU); c.fill();
    c.fillRect(x - 16, base - 14, 32, 9);
    var H = 24 + 116 * clamp(wax / 60, 0, 1), top = base - 13 - H;
    var cg = c.createLinearGradient(x - 18, 0, x + 18, 0);
    cg.addColorStop(0, '#E9E2CE'); cg.addColorStop(0.35, '#FFFDF6'); cg.addColorStop(1, '#D9D0B8');
    c.fillStyle = cg; c.fillRect(x - 18, top, 36, H);
    c.fillStyle = '#FFF6DC'; c.beginPath(); c.ellipse(x, top, 18, 4.5, 0, 0, TAU); c.fill();
    c.strokeStyle = '#3A3030'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + 2, top - 7, x + 1, top - 12); c.stroke();
    return { x: x + 1, y: top - 11 };
  }
  // Paille de fer dans une coupelle : p (part brûlée, 0 → 1), le front incandescent avance de gauche à droite
  // rev : la combustion part de l'extrémité droite au lieu de la gauche
  function drawWool(c, x, base, p, lit, t, w, rev) {
    w = w || 150;
    var top = dish(c, x, base, w), N = 120, cy = top - 22, rx = w * 0.42, ry = 26;
    c.lineCap = 'round';
    for (var i = 0; i < N; i++) {
      var u = hash(i * 5.3), v = hash(i * 7.9), hx = x + (u - 0.5) * 2 * rx * 0.92, hy = cy + (v - 0.5) * 2 * ry * 0.8 * Math.sqrt(1 - Math.pow((u - 0.5) * 2, 2) * 0.6);
      var r = 8 + hash(i * 3.1) * 13, a0 = hash(i * 13.7) * TAU, sw = 2.2 + hash(i * 17.3) * 2.8, pos = rev ? 1 - u : u;
      var burnt = pos < p - 0.06, hot = lit && pos >= p - 0.06 && pos < p + 0.02;
      c.strokeStyle = hot ? (hash(i + Math.floor(t * 14)) > 0.4 ? '#FFC04D' : '#FF6A1E') : burnt ? (i % 2 ? '#2A2D35' : '#3A3F4A') : (i % 3 ? '#A8AFB6' : i % 3 === 1 ? '#8B939B' : '#C3C9CE');
      c.lineWidth = hot ? 2.2 : 1.5;
      c.beginPath(); c.ellipse(hx, hy, r, r * 0.55, hash(i * 2.2) * 0.8, a0, a0 + sw); c.stroke();
    }
    return { x: x + (clamp(p, 0, 1) - 0.5) * 2 * rx * 0.9 * (rev ? -1 : 1), y: cy - 6, cx: x, cy: cy, rx: rx, ry: ry };
  }
  // Balance électronique, grand afficheur ; renvoie le haut du plateau
  function drawScale(c, x, F, grams) {
    var W = 230, H = 46, y0 = F - H;
    shadow(c, x, F, W * 0.56);
    var gr = c.createLinearGradient(0, y0, 0, F);
    gr.addColorStop(0, '#F6F8FA'); gr.addColorStop(0.5, '#DCE2E7'); gr.addColorStop(1, '#A9B4BD');
    rr(c, x - W / 2, y0, W, H - 2, 11); c.fillStyle = gr; c.fill(); c.strokeStyle = '#6E7C88'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#7E8B96'; c.fillRect(x - 16, y0 - 7, 32, 8);
    var pg = c.createLinearGradient(x - 100, 0, x + 100, 0);
    pg.addColorStop(0, '#AEB9C2'); pg.addColorStop(0.3, '#F7F9FA'); pg.addColorStop(0.6, '#CDD5DC'); pg.addColorStop(1, '#9CA8B2');
    rr(c, x - 100, y0 - 13, 200, 8, 4); c.fillStyle = pg; c.fill(); c.strokeStyle = '#6E7C88'; c.lineWidth = 1; c.stroke();
    var lw = 122, lh = 28, lx = x - W / 2 + 14, ly = y0 + 8;
    c.fillStyle = '#2F3A42'; rr(c, lx - 3, ly - 3, lw + 6, lh + 6, 6); c.fill();
    var lg = c.createLinearGradient(0, ly, 0, ly + lh); lg.addColorStop(0, '#CFE0B8'); lg.addColorStop(1, '#AFC596');
    c.fillStyle = lg; rr(c, lx, ly, lw, lh, 4); c.fill();
    txt(c, g1(grams), lx + lw - 22, ly + lh / 2 + 1, 23, '#1D2A18', 'right', 900);
    txt(c, 'g', lx + lw - 10, ly + lh / 2 + 3, 15, '#1D2A18', 'center', 900);
    c.fillStyle = '#E0573E'; c.beginPath(); c.arc(x + W / 2 - 30, y0 + H / 2 - 1, 8, 0, TAU); c.fill();
    return y0 - 13;
  }
  // Papiers froissés, morceaux de carton, charbon de bois, lampe à alcool (b : part brûlée)
  function drawPaper(c, x, base, b) {
    var top = dish(c, x, base, 150), s = 1 - 0.65 * b;
    for (var i = 0; i < 5; i++) {
      var px = x + (i - 2) * 24 * s, py = top - 14 * s - (i % 2) * 12 * s, r = (16 + hash(i * 3) * 5) * s;
      c.beginPath();
      for (var k = 0; k < 9; k++) { var a = k / 9 * TAU, q = r * (0.75 + hash(i * 11 + k) * 0.4); if (k) c.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q * 0.85); else c.moveTo(px + Math.cos(a) * q, py + Math.sin(a) * q * 0.85); }
      c.closePath(); c.fillStyle = b > 0.55 ? '#5E5750' : i % 2 ? '#F6F3EC' : '#E7E2D7'; c.fill();
      c.strokeStyle = 'rgba(120,110,95,.5)'; c.lineWidth = 1; c.stroke();
      c.strokeStyle = 'rgba(120,110,95,.35)'; c.beginPath(); c.moveTo(px - r * 0.5, py - r * 0.2); c.lineTo(px + r * 0.1, py + r * 0.15); c.lineTo(px + r * 0.5, py - r * 0.3); c.stroke();
      if (b > 0.05 && b <= 0.55) { c.fillStyle = 'rgba(30,25,20,' + (b * 1.4).toFixed(2) + ')'; c.beginPath(); c.arc(px, py, r * 0.9, 0, TAU); c.fill(); }
    }
    return { x: x, y: top - 24 * s, w: 110 * s };
  }
  function drawCarton(c, x, base, b) {
    var top = dish(c, x, base, 160), s = 1 - 0.6 * b;
    var pcs = [[-34, -10, -0.25], [8, -14, 0.18], [30, -6, -0.1], [-8, -24, 0.05]];
    pcs.forEach(function (q, i) {
      c.save(); c.translate(x + q[0] * s, top + q[1] * s); c.rotate(q[2]);
      c.fillStyle = b > 0.6 ? '#4A3A2C' : '#C79A5E'; rr(c, -30 * s, -9 * s, 60 * s, 18 * s, 2); c.fill();
      c.strokeStyle = 'rgba(110,75,35,.7)'; c.lineWidth = 1; c.stroke();
      c.strokeStyle = 'rgba(110,75,35,.35)';
      for (var k = -24; k <= 24; k += 6) { c.beginPath(); c.moveTo(k * s, -8 * s); c.lineTo(k * s, 8 * s); c.stroke(); }
      if (b > 0.05 && b <= 0.6) { c.fillStyle = 'rgba(30,22,15,' + (b * 1.3).toFixed(2) + ')'; rr(c, -30 * s, -9 * s, 60 * s, 18 * s, 2); c.fill(); }
      c.restore();
    });
    return { x: x, y: top - 30 * s, w: 110 * s };
  }
  function drawCharcoal(c, x, base, b, glowK, t) {
    var top = dish(c, x, base, 150), s = 1 - 0.5 * b;
    for (var i = 0; i < 6; i++) {
      var cx = x + (i - 2.5) * 20 * s, cy = top - 10 * s - (i % 2) * 11 * s, r = (12 + hash(i * 3) * 4) * s;
      c.beginPath();
      for (var k = 0; k < 7; k++) { var a = k / 7 * TAU, q = r * (0.78 + hash(i * 11 + k) * 0.35); if (k) c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.8); else c.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.8); }
      c.closePath();
      if (glowK > 0) {
        var gr = c.createRadialGradient(cx, cy, 1, cx, cy, r * 1.1), pul = 0.7 + 0.3 * Math.sin(t * 5 + i * 1.7);
        gr.addColorStop(0, glowK > 1.2 ? '#FFF3C4' : '#FFB347'); gr.addColorStop(0.55 * pul, glowK > 1.2 ? '#FFB347' : '#E5541C'); gr.addColorStop(1, '#3A1F14');
        c.fillStyle = gr;
      } else c.fillStyle = '#2C2B2E';
      c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; c.stroke();
    }
    return { x: x, y: top - 18 * s, w: 90 * s };
  }
  function drawLamp(c, x, base, b) {
    shadow(c, x, base, 48);
    var cy = base - 34;
    c.save(); c.beginPath(); c.ellipse(x, cy, 44, 32, 0, 0, TAU); c.clip();
    c.fillStyle = 'rgba(225,240,250,.6)'; c.fillRect(x - 46, cy - 34, 92, 68);
    var lv = cy + 30 - 46 * (1 - b * 0.9);
    c.fillStyle = 'rgba(150,200,235,.8)'; c.fillRect(x - 46, lv, 92, 70);
    c.restore();
    c.strokeStyle = 'rgba(90,130,160,.95)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, cy, 44, 32, 0, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3.5; c.beginPath(); c.arc(x - 8, cy, 28, 3.6, 4.3); c.stroke();
    c.fillStyle = '#C9A240'; rr(c, x - 12, cy - 46, 24, 15, 4); c.fill(); c.strokeStyle = '#8C6D1F'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#F3EEE0'; c.fillRect(x - 3.5, cy - 57, 7, 11);
    c.fillStyle = '#4A4040'; c.fillRect(x - 3.5, cy - 58, 7, 3);
    return { x: x, y: cy - 58, w: 12 };
  }
  // Couverture anti-feu : pliée (posée), ou drapée sur le foyer (over)
  function drawBlanket(c, x, yb, over, s) {
    s = s || 1;
    if (!over) {
      shadow(c, x, yb, 70 * s);
      c.fillStyle = '#D23B2B'; rr(c, x - 64 * s, yb - 34 * s, 128 * s, 34 * s, 6 * s); c.fill();
      c.strokeStyle = '#8E2316'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#F4EFE6'; rr(c, x - 52 * s, yb - 28 * s, 104 * s, 22 * s, 4 * s); c.fill();
      txt(c, 'COUVERTURE', x, yb - 21 * s, 10 * s, '#B3261E', 'center', 900);
      txt(c, 'ANTI-FEU', x, yb - 11 * s, 9 * s, '#B3261E', 'center', 900);
      return;
    }
    var w = 110, top = yb - 118;
    c.fillStyle = '#E2DED3'; c.strokeStyle = '#A79F88'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x - w, yb); c.bezierCurveTo(x - w * 0.8, top + 30, x - 30, top, x, top); c.bezierCurveTo(x + 30, top, x + w * 0.8, top + 30, x + w, yb); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(140,130,105,.55)';
    [-0.6, -0.25, 0.15, 0.5].forEach(function (q) { c.beginPath(); c.moveTo(x + q * 40, top + 8); c.lineTo(x + q * w, yb - 4); c.stroke(); });
  }
  // Ventilateur sur pied, tourné vers la droite (dir = 1) ou la gauche
  function drawFan(c, x, yb, dir, t, s, on) {
    s = s || 1;
    c.save(); c.translate(x, yb); c.scale(s * dir, s);
    shadow(c, 0, 0, 36);
    c.fillStyle = '#5E6A74'; rr(c, -30, -10, 60, 10, 4); c.fill();
    c.fillStyle = '#7E8B96'; c.fillRect(-4, -72, 8, 64);
    c.fillStyle = '#3F4A53'; rr(c, -16, -88, 22, 22, 6); c.fill();
    var cx = 10, cy = -82, R = 34;
    c.strokeStyle = '#8A97A2'; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, cy, 9, R, 0, 0, TAU); c.stroke();
    var a = on ? t * 22 : 0.4;
    for (var i = 0; i < 3; i++) {
      var aa = a + i * TAU / 3;
      c.fillStyle = 'rgba(90,170,220,.85)';
      c.beginPath(); c.ellipse(cx, cy + Math.sin(aa) * R * 0.5, 5, R * 0.48 * Math.abs(Math.cos(aa)) + 4, 0, 0, TAU); c.fill();
    }
    c.fillStyle = '#2F3A42'; c.beginPath(); c.arc(cx, cy, 5, 0, TAU); c.fill();
    c.restore();
  }
  // Extincteurs : rouge (eau) ou blanc (CO₂) ; dir : côté de la lance ; renvoie le bout de la lance
  function drawExt(c, x, yb, kind, dir, s) {
    s = s || 1;
    c.save(); c.translate(x, yb); c.scale(s, s);
    shadow(c, 0, 0, 24);
    var co2 = kind === 'extco2';
    var gr = c.createLinearGradient(-22, 0, 22, 0);
    if (co2) { gr.addColorStop(0, '#C9CFD5'); gr.addColorStop(0.45, '#FFFFFF'); gr.addColorStop(1, '#B4BCC4'); }
    else { gr.addColorStop(0, '#A8231A'); gr.addColorStop(0.45, '#E8493A'); gr.addColorStop(1, '#94190F'); }
    c.fillStyle = gr; rr(c, -21, -100, 42, 100, 14); c.fill(); c.strokeStyle = co2 ? '#7E8892' : '#6E140C'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = co2 ? '#2F3A42' : '#F4EFE6'; rr(c, -15, -70, 30, 26, 3); c.fill();
    txt(c, co2 ? 'CO₂' : 'EAU', 0, -57, 11, co2 ? '#FFFFFF' : '#B3261E', 'center', 900);
    c.fillStyle = '#2F3A42'; rr(c, -9, -116, 18, 18, 4); c.fill();
    c.fillStyle = '#5E6A74'; c.fillRect(-14, -122, 28, 6);
    c.strokeStyle = '#1F252B'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(6 * dir, -108); c.quadraticCurveTo(30 * dir, -112, 34 * dir, -96); c.stroke();
    if (co2) { c.fillStyle = '#1F252B'; c.beginPath(); c.moveTo(30 * dir, -98); c.lineTo(50 * dir, -110); c.lineTo(54 * dir, -94); c.closePath(); c.fill(); }
    c.restore();
    return { x: x + (co2 ? 52 : 36) * dir * s, y: yb - (co2 ? 102 : 96) * s };
  }

  /* =====================================================================
     Jauges du triangle du feu (en haut à droite) : une petite bûche, O₂, une flamme. Au-dessus, de la place
     pour que le comburant déborde (ventilateur) et tremble.
     ===================================================================== */
  var TRI_COL = { fuel: '#C8661B', oxy: '#2F86D0', heat: '#E0412C' };
  function gauges(c, g, v, t) {
    var bw = 18, H = 92, top = 62, gap = 34, x0 = g.W - 26 - 2 * gap;
    ['fuel', 'oxy', 'heat'].forEach(function (k, i) {
      var x = x0 + i * gap, val = Math.max(0, v[k] || 0);
      c.fillStyle = 'rgba(255,255,255,.88)'; rr(c, x - bw / 2, top, bw, H, 7); c.fill();
      c.strokeStyle = '#B9A893'; c.lineWidth = 1.5; c.stroke();
      var fh = H * clamp(val, 0, 1) - 4;
      if (fh > 0.5) { c.fillStyle = TRI_COL[k]; rr(c, x - bw / 2 + 3, top + H - 2 - fh, bw - 6, fh, 4); c.fill(); }
      if (val > 1.01) {
        var ex = H * (val - 1), jx = (Math.random() - 0.5) * 2.6, jy = (Math.random() - 0.5) * 2;
        c.fillStyle = TRI_COL[k];
        rr(c, x - bw / 2 + 3 + jx, top - ex + jy, bw - 6, ex + 6, 4); c.fill();
        c.fillStyle = 'rgba(255,255,255,.7)';
        for (var b = 0; b < 2; b++) { c.beginPath(); c.arc(x + (hash(Math.floor(t * 6) + b * 7) - 0.5) * 6 + jx, top - ex * hash(Math.floor(t * 5) + b * 3) + jy, 1.6, 0, TAU); c.fill(); }
      }
      var iy = top + H + 17;
      if (k === 'fuel') { logEnd(c, x - 3, iy + 1, 8, 0, 0); }
      else if (k === 'oxy') { txt(c, 'O', x - 3, iy, 15, TRI_COL.oxy, 'center', 900); txt(c, '2', x + 5, iy + 5, 10, TRI_COL.oxy, 'center', 900); }
      else {
        c.fillStyle = '#FF8A2A'; c.beginPath(); c.moveTo(x, iy - 11); c.bezierCurveTo(x + 9, iy - 2, x + 8, iy + 8, x, iy + 8); c.bezierCurveTo(x - 8, iy + 8, x - 9, iy - 2, x, iy - 11); c.fill();
        c.fillStyle = '#FFE07A'; c.beginPath(); c.ellipse(x, iy + 3, 3, 4.5, 0, 0, TAU); c.fill();
      }
    });
  }

  /* =====================================================================
     Le triangle du feu sous la scène (SVG). mode « parts » : côtés séparés, visibles s'ils sont découverts ;
     mode « live » : triangle assemblé, un côté absent est cassé (gris, en pointillés, décalé).
     ===================================================================== */
  var TV_OFF = { fuel: [-22, -8], oxy: [22, -8], heat: [0, 18] }, TV_BRK = { fuel: [-14, 2, -10], oxy: [14, 2, 10], heat: [0, 12, 4] };
  var FLAME_SVG = '<path d="M110 74c14 16 22 28 22 42a22 22 0 0 1-44 0c0-10 6-17 11-22 1 8 4 12 8 13-2-12 0-23 3-33z" fill="#FF9A2E"/>' +
    '<path d="M110 102c7 8 10 14 10 20a10 10 0 0 1-20 0c0-6 4-11 10-20z" fill="#FFE07A"/>';
  function TriView(box) {
    box.classList.add('cb-tv');
    function side(k, x1, y1, x2, y2, tx, ty, rot, name) {
      return '<g class="cb-tv__side" data-k="' + k + '"><line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + TRI_COL[k] + '"/>' +
        '<text x="' + tx + '" y="' + ty + '" transform="rotate(' + rot + ' ' + tx + ' ' + ty + ')" text-anchor="middle" fill="' + TRI_COL[k] + '">' + name + '</text></g>';
    }
    box.innerHTML = '<svg class="cb-tv__svg" viewBox="-30 -16 280 238" aria-hidden="true">' +
      '<polygon class="cb-tv__bg" points="110,24 194,168 26,168"/>' +
      side('fuel', 26, 168, 110, 24, 50, 86, -60, 'COMBUSTIBLE') + side('oxy', 110, 24, 194, 168, 170, 86, 60, 'COMBURANT') +
      side('heat', 194, 168, 26, 168, 110, 194, 0, 'CHALEUR') +
      '<g class="cb-tv__fire">' + FLAME_SVG + '</g></svg><p class="cb-tv__cap">Le triangle du feu</p>';
    var G = {}, fire = box.querySelector('.cb-tv__fire'), bg = box.querySelector('.cb-tv__bg'), key = '';
    box.querySelectorAll('.cb-tv__side').forEach(function (s) { G[s.getAttribute('data-k')] = s; });
    function set(mode, on) {
      on = on || {};
      var k2 = mode + (on.fuel ? 1 : 0) + (on.oxy ? 1 : 0) + (on.heat ? 1 : 0) + (on.fire ? 1 : 0);
      if (k2 === key) return;
      key = k2;
      ['fuel', 'oxy', 'heat'].forEach(function (k) {
        var s = G[k], v = !!on[k], o;
        if (mode === 'parts') {
          o = TV_OFF[k];
          s.style.transform = 'translate(' + o[0] + 'px,' + o[1] + 'px) rotate(0deg)';
          s.style.opacity = v ? 1 : 0;
          s.classList.remove('is-broken');
        } else {
          s.style.opacity = 1;
          if (v) { s.style.transform = 'translate(0px,0px) rotate(0deg)'; s.classList.remove('is-broken'); }
          else { o = TV_BRK[k]; s.style.transform = 'translate(' + o[0] + 'px,' + o[1] + 'px) rotate(' + o[2] + 'deg)'; s.classList.add('is-broken'); }
        }
      });
      var all = mode === 'live' && on.fuel && on.oxy && on.heat;
      bg.style.opacity = all ? 1 : 0;
      fire.style.opacity = all && on.fire ? 1 : 0;
    }
    return { set: set };
  }
  // Triangle complet, statique (fiches « À retenir »)
  function triSVG() {
    function side(k, x1, y1, x2, y2) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + TRI_COL[k] + '"/>'; }
    return '<svg class="cb-tri__svg" viewBox="0 0 220 200" aria-hidden="true">' +
      '<polygon points="110,24 194,168 26,168" fill="rgba(255,190,90,.18)"/>' +
      side('fuel', 26, 168, 110, 24) + side('oxy', 110, 24, 194, 168) + side('heat', 194, 168, 26, 168) + FLAME_SVG +
      '<text x="50" y="86" transform="rotate(-60 50 86)" text-anchor="middle" fill="' + TRI_COL.fuel + '">COMBUSTIBLE</text>' +
      '<text x="170" y="86" transform="rotate(60 170 86)" text-anchor="middle" fill="' + TRI_COL.oxy + '">COMBURANT</text>' +
      '<text x="110" y="192" text-anchor="middle" fill="' + TRI_COL.heat + '">CHALEUR</text></svg>';
  }

  /* =====================================================================
     Frotter deux silex : un silex fixe au sol, l'autre à glisser dessus. Chaque passage rapide fait jaillir des
     étincelles vers le combustible ; au 4e, il s'enflamme. Partagé par la leçon 1 et le labo.
     ===================================================================== */
  var SIL_FIX = { dx: 140, dy: -17 }, SIL_GAP = 64;   // à droite (la plupart des élèves sont droitiers)
  function silexStrike(S, p, rel, fx, g, dir, onStrike) {
    // S.sil : silex mobile { dx, dy } ; rel : position relative du pointeur ; renvoie true si un coup est porté
    var fxp = { x: g.cx + SIL_FIX.dx, y: g.floor + SIL_FIX.dy };
    var ddx = S.sil.dx - SIL_FIX.dx, inZone = Math.abs(ddx) < 50 && S.sil.dy > -78 && S.sil.dy < -22;
    var crossed = S.silSide !== undefined && inZone && (ddx > 0) !== S.silSide;
    var hit = inZone && (!S.silIn || crossed) && p.speed > 200 && S.silCool <= 0;
    S.silIn = inZone; S.silSide = ddx > 0;
    if (!hit) return false;
    S.silCool = 0.14;
    for (var i = 0; i < 24; i++) fx.spark(fxp.x + ddx * 0.3, fxp.y - 18, dir * (170 + Math.random() * 280), -40 - Math.random() * 170, 0.35 + Math.random() * 0.4);
    onStrike();
    return true;
  }

  // Silex mobile : posé au sol, à droite du silex fixe, dans les limites de la scène
  function silexPlace(S, g) { if (S.sil.dx === null) S.sil.dx = Math.min(SIL_FIX.dx + SIL_GAP, g.W / 2 - 36); }
  // Silex lâché : il retombe au sol, à côté du silex fixe
  function silexFall(S, dt, g) {
    if (S.drag && S.drag.what === 'sil') return;
    if (S.sil.dy < -19) {
      S.sil.dy = Math.min(-19, S.sil.dy + dt * 520);
      // ni sur le combustible, ni sur l'autre silex : il revient à sa place
      if (S.sil.dy === -19 && S.sil.dx > -110 && S.sil.dx < SIL_FIX.dx + 66) S.sil.dx = Math.min(SIL_FIX.dx + SIL_GAP, g.W / 2 - 36);
    }
  }

  /* =====================================================================
     LEÇON 1 : LE TRIANGLE DU FEU (écran screen-cb1)
     Étape 1 : classement (js/combustion-ex.js) ; 2 : allumer le bois avec les silex ; 3 : la cloche ;
     4 : éteindre le feu (brumisateur, cloche, puis les bûches), avec les 3 jauges et le triangle assemblé.
     ===================================================================== */
  var L1 = (function () {
    var built = false, tv = null, S = null, fx = FX(), t = 0, disc = {}, sorter = null, G = { cx: 280, floor: 356 };
    var FIRE_Y = -70;                                     // centre du feu (relatif au sol)
    var CL_W = 196, CL_H = 214, CL_X = 8;                // la cloche, et sa place sur le feu (centrée sur les bûches vues en relief)
    function msg(h, k) { say($('cb1-msg'), h, k); }
    function build() {
      if (built) return;
      built = true;
      tv = TriView($('cb1-tri'));
      Stage($('cb1-stage'), 'screen-cb1', { frame: frame, down: down, move: move, up: up, hover: hover });
    }
    function view(v) { $('cb1-host').setAttribute('data-view', v); }
    function fresh(mode) {
      S = { mode: mode, logs: [1, 1, 1, 1, 1], lit: false, f: 0, oxy: 1, heat: 1, strikes: 0, emberT: 0, igniteT: -1, sil: { dx: null, dy: -19 }, silIn: false, silCool: 0,
        cloche: null, spray: null, drag: null, out: null, relightT: -1, relightWhat: null, used: {}, idle: 0, hinted: false, done4: false, sorted: false, flying: [], asmT: 0, chal: false };
      fx.clear(); msg('');
    }
    function comb() { return S.logs.reduce(function (a, b) { return a + (b ? 1 : 0); }, 0) / 5; }
    // cloche et feu à éteindre : le feu au moins à 288 unités du bord gauche, pour que la grande cloche tienne à côté
    function adj(g) {
      if (!S || (S.mode !== 'cloche' && S.mode !== 'fight') || g.cx >= 288) return g;
      var o = {}; for (var k in g) o[k] = g[k];
      o.cx = 288; return o;
    }
    function rel(p, g) { return { x: p.x - g.cx, y: p.y - g.floor }; }
    function hitSil(r) { return dist(r.x, r.y, S.sil.dx, S.sil.dy) < 40; }
    function hitCloche(r, C) { return C.dx !== null && r.x > C.dx - C.w / 2 && r.x < C.dx + C.w / 2 && r.y > C.dy - C.h - 12 && r.y < C.dy; }
    function hitSpray(r, P) { return P.dx !== null && r.x > P.dx - 34 && r.x < P.dx + 30 && r.y > P.dy - 122 && r.y < P.dy; }
    function logsFree() { return S.mode === 'fight' && S.used.spray && S.used.cloche && S.lit && S.relightT < 0; }
    function hover(p, g) {
      g = adj(g);
      var r = rel(p, g);
      if (S.mode === 'silex') return hitSil(r);
      if (S.cloche && !S.cloche.placed && !S.cloche.anim && hitCloche(r, S.cloche)) return true;
      if (S.spray && !S.spray.anim && hitSpray(r, S.spray)) return true;
      if (logsFree()) for (var i = 0; i < 5; i++) if (S.logs[i] && dist(r.x, r.y, LOGS[i][0], LOGS[i][1]) < LOG_R + 4) return true;
      return false;
    }
    function down(p, g) {
      g = adj(g);
      var r = rel(p, g);
      S.idle = 0;
      if (S.mode === 'silex' && hitSil(r)) { S.drag = { what: 'sil', ox: r.x - S.sil.dx, oy: r.y - S.sil.dy }; return true; }
      var C = S.cloche;
      if (C && !C.placed && !C.anim && hitCloche(r, C)) { S.drag = { what: 'cloche', ox: r.x - C.dx, oy: r.y - C.dy }; return true; }
      var P = S.spray;
      if (P && !P.anim && hitSpray(r, P)) { S.drag = { what: 'spray', ox: r.x - P.dx, oy: r.y - P.dy }; return true; }
      if (logsFree()) {
        for (var i = 4; i >= 0; i--) {
          if (S.logs[i] && dist(r.x, r.y, LOGS[i][0], LOGS[i][1]) < LOG_R + 4) {
            S.logs[i] = 0;
            S.drag = { what: 'log', i: i, dx: LOGS[i][0], dy: LOGS[i][1], ox: r.x - LOGS[i][0], oy: r.y - LOGS[i][1] };
            return true;
          }
        }
      }
      return false;
    }
    function move(p, g) {
      g = adj(g);
      var d = S.drag, r = rel(p, g);
      if (!d) return;
      var l0 = -(g.cx - 20), l1 = g.W - g.cx - 20;
      if (d.what === 'sil') {
        S.sil.dx = clamp(r.x - d.ox, l0, l1); S.sil.dy = clamp(r.y - d.oy, -g.floor + 30, -19);
        silexStrike(S, p, r, fx, g, -1, strike);
      } else if (d.what === 'cloche') {
        S.cloche.dx = clamp(r.x - d.ox, l0, l1); S.cloche.dy = clamp(r.y - d.oy, -g.floor + S.cloche.h + 10, 0);
      } else if (d.what === 'spray') {
        S.spray.dx = clamp(r.x - d.ox, l0, l1); S.spray.dy = clamp(r.y - d.oy, -g.floor + 130, 0);
      } else if (d.what === 'log') {
        d.dx = clamp(r.x - d.ox, l0, l1); d.dy = clamp(r.y - d.oy, -g.floor + 30, -LOG_R);
      }
    }
    function up() {
      var d = S.drag;
      S.drag = null;
      if (!d) return;
      if (d.what === 'cloche') {
        var C = S.cloche;
        if (Math.abs(C.dx - CL_X) < 115) { C.anim = { k: 'snap', t: 0, fx: C.dx, fy: C.dy }; }
        else C.anim = { k: 'drop', t: 0, fy: C.dy };
      } else if (d.what === 'spray') S.spray.anim = { k: 'drop', t: 0, fy: S.spray.dy };
      else if (d.what === 'log') {
        if (dist(d.dx, d.dy, 0, -45) > 120) {
          S.flying.push({ dx: d.dx, dy: d.dy, t: 0, i: d.i });
          if (comb() <= 0) out('fuel');
        } else S.logs[d.i] = 1;
      }
    }
    function strike() {
      S.strikes++;
      if (S.strikes === 2) for (var i = 0; i < 6; i++) fx.smoke(G.cx + 50, G.floor - 40, { a: 0.18, spread: 20 });
      if (S.strikes >= 4 && S.igniteT < 0 && !S.lit) S.igniteT = 0.3;
    }
    function out(why) {
      if (!S.lit) return;
      S.lit = false; S.out = why;
      if (S.mode === 'cloche' && why === 'oxy') {
        disc.oxy = 1;
        msg('Sous la cloche, le dioxygène de l\'air (le <b>comburant</b>) s\'épuise : le feu faiblit, puis s\'éteint.', 'ok');
      }
      if (S.mode === 'fight') {
        if (why === 'heat') { msg('Le brumisateur refroidit le feu : privé de <b>chaleur</b>, il s\'éteint…'); S.relightT = 1.7; S.relightWhat = 'spray'; }
        else if (why === 'oxy') { msg('Sous la cloche, privé de <b>comburant</b>, le feu s\'éteint…'); S.relightT = 1.7; S.relightWhat = 'cloche'; }
        else if (why === 'fuel') { S.done4 = true; msg('Plus de <b>combustible</b> : le feu s\'éteint pour de bon !', 'ok'); }
      }
    }
    function relight() {
      S.relightT = -1;
      if (S.relightWhat === 'spray') { S.spray.anim = { k: 'leave', t: 0, fx: S.spray.dx, fy: S.spray.dy }; S.used.spray = true; S.heat = 1; }
      else { S.cloche.anim = { k: 'leave', t: 0, fx: S.cloche.dx, fy: S.cloche.dy }; S.cloche.placed = false; S.cloche.lifting = true; S.used.cloche = true; S.oxy = 1; }
      S.lit = true; S.f = 0.35; S.out = null; S.idle = 0;
      for (var i = 0; i < 46; i++) fx.flame(G.cx + (Math.random() - 0.5) * 90, G.floor + FIRE_Y + 20, 1.6, { burst: true, ax: G.cx });
      if (S.used.spray && S.used.cloche) msg('Le feu est reparti… et il ne te reste plus d\'outil pour l\'éteindre !');
      else if (S.relightWhat === 'spray') msg('Le feu est reparti ! Le brumisateur est vide : éteins le feu d\'une autre façon.');
      else msg('Le feu est reparti ! Éteins-le d\'une autre façon.');
    }

    function frame(c, g, dt) {
      g = adj(g);
      t += dt; G = g;
      var X = g.cx, F = g.floor, i;
      S.silCool -= dt;
      if (S.mode === 'silex') { silexPlace(S, g); silexFall(S, dt, g); }
      // animations des objets (places de départ : la cloche à gauche, le brumisateur à droite)
      var C = S.cloche, P = S.spray;
      if (C && C.dx === null) C.dx = -Math.min(200, g.cx - C.w / 2 - 6);
      if (P && P.dx === null) P.dx = Math.min(205, g.W - g.cx - 36);
      if (C && C.anim) {
        var A = C.anim; A.t += dt;
        if (A.k === 'snap') { var k = ease(A.t / 0.3); C.dx = lerp(A.fx, CL_X, k); C.dy = lerp(A.fy, 0, k); if (A.t >= 0.3) { C.anim = null; C.placed = true; } }
        else if (A.k === 'drop') { C.dy = lerp(A.fy, 0, ease(A.t / 0.25)); if (A.t >= 0.25) C.anim = null; }
        else if (A.k === 'leave') { var k2 = ease(A.t / 0.9); C.dy = lerp(A.fy, -g.floor - 60, k2); C.dx = A.fx - k2 * 160; if (A.t >= 0.9) { S.cloche = C = null; } }
      }
      if (P && P.anim) {
        var B = P.anim; B.t += dt;
        if (B.k === 'drop') { P.dy = lerp(B.fy, 0, ease(B.t / 0.25)); if (B.t >= 0.25) P.anim = null; }
        else if (B.k === 'leave') { var k3 = ease(B.t / 0.8); P.dx = B.fx + k3 * (g.W / 2 + 120); P.dy = lerp(B.fy, -60, Math.sin(k3 * Math.PI)); if (B.t >= 0.8) { S.spray = P = null; } }
      }
      // allumage par les silex
      if (S.igniteT >= 0) { S.igniteT -= dt; if (S.igniteT < 0) { S.lit = true; S.f = 0.15; S.heat = 1; disc.heat = 1; msg('Les étincelles apportent la <b>chaleur</b> : le bois s\'enflamme !', 'ok'); } }
      if (S.strikes >= 3 && !S.lit) S.emberT += dt;
      // le feu
      var covered = !!(C && C.placed && !C.lifting), cb = comb(), spraying = false;
      var noz = P ? { x: X + P.dx - 27, y: F + P.dy - 108 } : null;
      if (noz && !P.anim && S.lit && dist(noz.x, noz.y, X, F + FIRE_Y) < 150) spraying = true;
      if (S.lit && dt) {
        if (covered) S.oxy = Math.max(0, S.oxy - dt * (S.mode === 'fight' ? 0.24 : 0.17));
        if (spraying) S.heat = Math.max(0, S.heat - dt * 0.32);
        if (cb <= 0) out('fuel');
        else if (S.oxy <= 0.02) out('oxy');
        else if (S.heat <= 0.01) out('heat');
      }
      if (S.relightT >= 0 && dt) { S.relightT -= dt; if (S.relightT < 0) relight(); }
      var T = S.lit ? (cb > 0 ? 0.4 + 0.6 * cb : 0) * clamp(S.oxy, 0, 1.6) * clamp(S.heat * 1.3, 0, 1) : 0;
      S.f += (T - S.f) * Math.min(1, dt * 3);
      // indice : plus d'outil, 10 s sans rien faire
      if (S.mode === 'fight' && S.used.spray && S.used.cloche && S.lit && !S.drag && dt) {
        S.idle += dt;
        if (S.idle > 10 && !S.hinted) { S.hinted = true; msg('Indice : on peut aussi priver le feu de son <b>combustible</b>.'); }
      }
      // dessin
      room(c, g);
      if (S.mode === 'silex') drawSilex(c, X + SIL_FIX.dx, F + SIL_FIX.dy, 1.15, 0);
      var skip = S.drag && S.drag.what === 'log' ? S.drag.i : -1;
      var fp = drawPile(c, X, F, S.logs, S.lit && S.f > 0.1, t, skip);
      if (S.emberT > 0 && !S.lit) glow(c, X + 50, F - 40, 26 + 6 * Math.sin(t * 6), 0.55);
      if (S.emberT > 0 && !S.lit && dt && Math.random() < dt * 5) fx.smoke(X + 50, F - 46, { a: 0.18, spread: 12 });
      var ceil = covered ? F - C.h + 26 : undefined;
      if (S.lit && !fp.none) {
        burn(fx, dt, fp.x, fp.y, fp.w, S.f, { ceil: ceil });
        glow(c, fp.x, fp.y - 30, 150 * Math.min(S.f, 1.4), 0.3);
      }
      if (!S.lit && S.out && dt && Math.random() < dt * 3 && S.out !== 'fuel') fx.smoke(X, F - 60, { a: 0.2, ceil: ceil });
      if (spraying && dt) for (i = 0; i < 5; i++) fx.mist(noz.x, noz.y, (X - noz.x) * (1.3 + Math.random() * 0.6), (F + FIRE_Y - noz.y) * (1.2 + Math.random() * 0.5) + (Math.random() - 0.5) * 60, '170,210,255', 3);
      fx.step(dt);
      fx.drawBack(c);
      fx.draw(c);
      if (C) drawCloche(c, X + C.dx, F + C.dy, C.w, C.h, 1);
      if (P) drawSpray(c, X + P.dx, F + P.dy, 1, -1);
      if (S.mode === 'silex') drawSilex(c, X + S.sil.dx, F + S.sil.dy, 1, -0.25);
      S.flying = S.flying.filter(function (L) {
        L.t += dt;
        var a = L.t < 1 ? 1 : clamp(1 - (L.t - 1) / 0.5, 0, 1);
        c.save(); c.globalAlpha = a; logEnd(c, X + L.dx, F + L.dy, LOG_R, 0.15, 0); c.restore();
        return L.t < 1.5;
      });
      if (S.drag && S.drag.what === 'log') logEnd(c, X + S.drag.dx, F + S.drag.dy, LOG_R, 0.1, 0.3);
      if (S.mode === 'fight') {
        gauges(c, g, { fuel: cb, oxy: S.oxy, heat: S.heat }, t);
        S.asmT += dt;
        if (S.asmT < 0.7) tv.set('parts', { fuel: 1, oxy: 1, heat: 1 });
        else tv.set('live', { fuel: cb > 0, oxy: S.oxy > 0.02, heat: S.heat > 0.01, fire: S.lit });
      } else tv.set('parts', disc);
    }

    // Étapes de la leçon (setup) ; l'étape 1 (classement) utilise Combustion.Sort (js/combustion-ex.js)
    function step1() {
      build(); fresh('sort'); disc = {}; view('sort');
      $('cb1-host').classList.remove('cb-chal');
      if (!sorter) sorter = window.Combustion.Sort($('cb1-sort'));
      sorter.deal(window.Combustion.SORT_LESSON(), { onDone: function () { S.sorted = true; disc.fuel = 1; tv.set('parts', disc); } });
      tv.set('parts', disc);
    }
    function step2() { build(); fresh('silex'); disc = { fuel: 1 }; view('stage'); }
    function step3() { build(); fresh('cloche'); disc = { fuel: 1, heat: 1 }; view('stage'); S.lit = true; S.f = 1; S.cloche = { dx: null, dy: 0, w: CL_W, h: CL_H, placed: false }; }
    function step4() {
      build(); fresh('fight'); disc = { fuel: 1, oxy: 1, heat: 1 }; view('stage');
      S.lit = true; S.f = 1;
      S.cloche = { dx: null, dy: 0, w: CL_W, h: CL_H, placed: false };
      S.spray = { dx: null, dy: 0 };
    }
    // Challenge : classer quelques objets (h = { onSolved, onFail })
    function sortChallenge(h) {
      build(); fresh('sort'); view('sort');
      $('cb1-host').classList.add('cb-chal');
      if (!sorter) sorter = window.Combustion.Sort($('cb1-sort'));
      sorter.deal(window.Combustion.SORT_CHAL(), { onDone: h.onSolved, onBad: h.onFail });
    }
    return {
      start: function () { build(); fresh('sort'); disc = {}; view('sort'); $('cb1-host').classList.remove('cb-chal'); tv.set('parts', disc); },
      step1: step1, step2: step2, step3: step3, step4: step4, sortChallenge: sortChallenge,
      quit: function () { if (built) $('cb1-host').classList.remove('cb-chal'); if (sorter) sorter.quit(); },
      state: function () { if (!S) return {}; return { mode: S.mode, sorted: S.sorted, lit: S.lit, f: S.f, out: S.out, done4: S.done4, strikes: S.strikes, oxy: S.oxy, heat: S.heat, comb: comb(), used: S.used }; },
      _S: function () { return S; }
    };
  })();

  /* =====================================================================
     LEÇON « LA CONSERVATION DE LA MASSE » : la scène (écran screen-cb3)
     Une balance ; une boîte d'allumettes et une allumette à glisser sur le frottoir, puis sur la mèche ou la paille
     de fer ; une cloche, suspendue au-dessus, à descendre sur le plateau de la balance (la balance pèse alors tout le
     système fermé : fer, cloche et air enfermé) ; des jauges en grammes (étape 5).
     ===================================================================== */
  var MS = (function () {
    var built = false, S = null, fx = FX(), t = 0;
    var CANDLE_HOLD = 40, DISH = 50, FE = 21, GAIN = 8, O2_IN = 16;   // 21 g de fer + 8 g de dioxygène → 29 g d'oxyde de fer
    var BELL = 350;                                                   // la cloche et l'air qu'elle enferme (dont O2_IN de dioxygène)
    function msg(h, k) { say($('cb3-msg'), h, k); }
    function build() {
      if (built) return;
      built = true;
      Stage($('cb3-scene'), 'screen-cb3', { frame: frame, down: down, move: move, up: up, hover: hover });
      $('cb3-fire').addEventListener('click', function () {
        if (!S || S.gaugesT < 0 || S.lit || S.spark) return;
        S.spark = { t: 0 }; $('cb3-fire').hidden = true;
      });
    }
    function fresh(obj, o) {
      o = o || {};
      S = { obj: obj, wax: 60, p: 0, lit: false, f: 0, match: { free: false, x: 0, y: 0, lit: false, life: 0, fade: 0 }, drag: null, cloche: o.cloche ? { y: null, placed: false } : null,
        closed: false, mClose: 0, closedT: 0, msg: null, m0: 0, gaugesT: o.gauges ? 0 : -1, done5: false, strikeIn: false, spark: null, rev: false };
      if (o.gauges) { S.closed = true; S.cloche = { y: null, placed: true }; }   // étape 5 : le feu démarre avec le bouton « Allumer le feu »
      $('cb3-fire').hidden = !o.gauges;
      S.m0 = mass();
      fx.clear(); msg('');
    }
    function mass() {
      if (S.closed && S.gaugesT < 0) return S.mClose;
      if (S.obj === 'candle') return CANDLE_HOLD + S.wax;
      return S.gaugesT >= 0 ? DISH + FE + BELL : DISH + FE + GAIN * S.p;
    }
    // cloche : bas de la cloche à restY quand elle est suspendue, sur le plateau de la balance quand elle est posée
    function lay(g) {
      var sx = g.cx;
      return { sx: sx, box: Math.min(g.W - 52, sx + 205), plate: g.floor - 46 - 13, cw: 194, ch: 178, restY: Math.min(150, g.floor - 190) };
    }
    function hitC(p, g, L) { var C = S.cloche; return C && C.y !== null && Math.abs(p.x - L.sx) < L.cw / 2 && p.y < C.y && p.y > C.y - L.ch; }
    function matchHead(g, L) {
      var M = S.match;
      if (M.free) return { x: M.x, y: M.y };
      return { x: L.box - 30, y: g.floor - 54 };
    }
    function hover(p, g) {
      var L = lay(g), h = matchHead(g, L);
      if (!S.match.fade && S.gaugesT < 0 && dist(p.x, p.y, h.x + M_DX * 0.5, h.y + M_DY * 0.5) < 40) return true;
      return !!(S.cloche && !S.cloche.placed && hitC(p, g, L));
    }
    function down(p, g) {
      var L = lay(g), h = matchHead(g, L);
      if (S.gaugesT >= 0) return false;
      if (!S.match.fade && dist(p.x, p.y, h.x + M_DX * 0.5, h.y + M_DY * 0.5) < 40) {
        S.match.free = true; S.match.x = h.x; S.match.y = h.y;
        S.drag = { what: 'match', ox: p.x - h.x, oy: p.y - h.y };
        return true;
      }
      var C = S.cloche;
      if (C && !C.placed && !C.anim && hitC(p, g, L)) {
        if (!S.lit) { msg('Allume d\'abord la paille de fer.', 'bad'); return false; }
        S.drag = { what: 'cloche', oy: p.y - C.y };
        return true;
      }
      return false;
    }
    function move(p, g) {
      var d = S.drag, L = lay(g);
      if (!d) return;
      if (d.what === 'match') {
        var M = S.match;
        M.x = clamp(p.x - d.ox, 8, g.W - 70); M.y = clamp(p.y - d.oy, 20, g.floor - 24);
        // frotter la tête sur la boîte
        var inBox = M.x > L.box - 46 && M.x < L.box + 46 && M.y > g.floor - 40 && M.y < g.floor + 2;
        if (inBox && !S.strikeIn && p.speed > 110 && !M.lit) {
          M.lit = true; M.life = 0;
          for (var i = 0; i < 12; i++) fx.spark(M.x, M.y, (Math.random() - 0.3) * 160, -60 - Math.random() * 120, 0.3);
        }
        S.strikeIn = inBox;
        tryLight(g, L);
      } else if (d.what === 'cloche') S.cloche.y = clamp(p.y - d.oy, L.restY, L.plate);
    }
    function up(p, g) {
      var d = S.drag, L = lay(g);
      S.drag = null;
      if (!d || d.what !== 'cloche') return;
      var C = S.cloche;
      C.anim = { t: 0, fy: C.y, ty: C.y > L.plate - 70 ? L.plate : L.restY };
    }
    function tryLight(g, L) {
      var M = S.match;
      if (!M.lit || S.lit || M.life > 9.6) return;
      if (S.obj === 'candle') {
        var top = L.plate - 13 - 24 - 116 * clamp(S.wax / 60, 0, 1) - 11;
        if (dist(M.x, M.y, L.sx + 1, top) < 28) ignite();
      } else {
        var cy = L.plate - 18 - 22;
        if (Math.abs(M.x - L.sx) < 82 && Math.abs(M.y - cy) < 44) { S.rev = M.x > L.sx; ignite(); }   // le feu part du bout touché
      }
    }
    function ignite() {
      S.lit = true; S.f = 0.3;
      if (S.obj === 'iron') for (var i = 0; i < 30; i++) fx.spark(S.match.x, S.match.y, (Math.random() - 0.5) * 300, -80 - Math.random() * 160, 0.4);
    }

    function frame(c, g, dt) {
      t += dt;
      var L = lay(g), X = L.sx, F = g.floor, M = S.match, i;
      // allumette
      if (M.lit && dt) {
        M.life += dt;
        if (M.life > 10 && !M.fade) M.fade = 0.001;
      }
      if (M.fade && dt) { M.fade += dt; if (M.fade > 0.6) { S.match = { free: false, x: 0, y: 0, lit: false, life: 0, fade: 0 }; if (S.drag && S.drag.what === 'match') S.drag = null; } }
      // cloche
      var C = S.cloche;
      if (C && C.y === null) C.y = C.placed ? L.plate : L.restY;
      if (C && C.anim) {
        var A = C.anim; A.t += dt;
        C.y = lerp(A.fy, A.ty, ease(A.t / 0.3));
        if (A.t >= 0.3) {
          C.anim = null;
          if (A.ty === L.plate) {
            C.placed = true; S.closed = true; S.mClose = DISH + FE + GAIN * S.p + BELL; S.closedT = 0;
            msg('La cloche est posée sur le plateau : la balance pèse maintenant <b>tout</b> ce qui est enfermé, la paille de fer, la cloche et l\'air qu\'elle contient.', '');
          }
        }
      }
      // étincelle du bouton « Allumer le feu » (étape 5)
      var spk = null;
      if (S.spark) {
        S.spark.t += dt;
        var k5 = clamp(S.spark.t / 0.55, 0, 1), end = { x: X - 180 * 0.42 * 0.9, y: L.plate - 18 - 22 - 4 };
        spk = { x: lerp(end.x + 40, end.x, k5), y: lerp(end.y - 110, end.y, k5 * k5) };
        if (dt && Math.random() < 0.8) fx.spark(spk.x, spk.y, (Math.random() - 0.5) * 60, -20 - Math.random() * 40, 0.25);
        if (k5 >= 1) {
          S.spark = null; spk = null; S.lit = true; S.f = 0.3;
          for (i = 0; i < 30; i++) fx.spark(end.x, end.y, (Math.random() - 0.3) * 260, -60 - Math.random() * 160, 0.4);
        }
      }
      // combustion
      if (S.lit && dt) {
        if (S.obj === 'candle') { S.wax = Math.max(14, S.wax - dt * 1.15); }
        else if (S.gaugesT >= 0) { S.gaugesT = Math.min(1, S.gaugesT + dt / 11); S.p = S.gaugesT; }
        else S.p = Math.min(1, S.p + dt * 0.03);
      }
      S.f += ((S.lit ? 1 : 0) - S.f) * Math.min(1, dt * 3);
      var m = mass(), dm = m - S.m0;
      if (S.obj === 'candle' && S.lit && dm < -4 && !S.msg) { S.msg = 'candle'; msg('La bougie devient de plus en plus petite : c\'est normal que sa masse diminue !', 'ok'); }
      if (S.obj === 'iron' && !S.cloche && dm > 2 && !S.msg) { S.msg = 'iron'; msg('La paille de fer brûle… mais cette fois, la masse <b>augmente</b> ! C\'est bizarre…', 'ok'); }
      if (S.cloche && S.closed && S.gaugesT < 0 && dt) {
        S.closedT += dt;
        if (S.closedT > 6 && !S.msg) { S.msg = 'obs'; msg('Avec la cloche, la masse affichée ne change plus, alors que la paille de fer brûle toujours.', 'ok'); }
      }
      if (S.gaugesT >= 1 && !S.done5) {
        S.done5 = true;
        msg('Quand on enferme la réaction, les réactifs se transforment en produits, mais ne disparaissent pas : on a exactement la même masse avant et après la combustion.', 'ok');
      }
      // dessin
      room(c, g);
      var plate = drawScale(c, X, F, m), fp;
      if (S.obj === 'candle') {
        fp = drawCandle(c, X, plate, S.wax);
        if (S.f > 0.05) candleFlame(c, fp.x, fp.y, Math.max(0.2, S.f) * 1.2, t);
      } else {
        var wl = drawWool(c, X, plate, S.p, S.lit && S.p < 1, t, 180, S.rev);
        if (S.lit && S.p < 1 && dt) {
          var ns = 60 * dt + Math.random();
          for (i = 0; i < Math.floor(ns); i++) fx.spark(wl.x + (Math.random() - 0.5) * 18, wl.y + 8, (Math.random() - 0.5) * 170, -70 - Math.random() * 150, 0.3 + Math.random() * 0.35);
          glow(c, wl.x, wl.y + 6, 60, 0.35);
          if (Math.random() < dt * 8) fx.flame(wl.x, wl.y + 6, 0.5, { size: 0.6 });
        }
      }
      if (S.gaugesT < 0) drawBox(c, L.box, F);
      fx.step(dt);
      fx.drawBack(c);
      fx.draw(c);
      if (C) {
        if (!C.placed) { c.strokeStyle = '#7E8B96'; c.lineWidth = 2; c.beginPath(); c.moveTo(L.sx, 0); c.lineTo(L.sx, C.y - L.ch - 10); c.stroke(); }
        drawCloche(c, L.sx, C.y, L.cw, L.ch, 1);
      }
      if (S.gaugesT < 0) {
        var h = matchHead(g, L);
        drawMatch(c, h.x, h.y, M.lit, M.lit ? clamp((10 - M.life) / 1.5, 0, 1) : 0, M.fade ? clamp(1 - M.fade / 0.6, 0, 1) : 1, t);
      }
      if (spk) { glow(c, spk.x, spk.y, 22, 0.7); c.fillStyle = '#FFF3C4'; c.beginPath(); c.arc(spk.x, spk.y, 3.5, 0, TAU); c.fill(); }
      if (S.gaugesT >= 0) massGauges(c, g, L);
    }
    // Jauges horizontales en grammes, même échelle : Fe et O₂ à gauche, Fe₃O₄ à droite (rayures en hélice, aux couleurs
    // des deux réactifs, en proportion des masses qui ont réagi : 21 g de fer pour 8 g de dioxygène)
    var FE_COL = '#7D8A96', O_COL = '#E0554F';
    function massGauges(c, g, L) {
      var p = S.gaugesT, vals = { fe: FE * (1 - p), o2: O2_IN - GAIN * p, pr: (FE + GAIN) * p }, MAX = FE + GAIN;
      var lx0 = 14, lw = Math.min(170, X0() - 30), rx0 = L.sx + L.cw / 2 + 16, rw = Math.min(180, g.W - rx0 - 14);
      function X0() { return L.sx - L.cw / 2; }
      function bar(x, y, w, val, col, name, stripes) {
        txt(c, name, x, y - 16, 15, '#2E3A46', 'left', 900);
        txt(c, Math.round(val) + ' g', x + w, y - 16, 14, '#2E3A46', 'right', 900);
        c.fillStyle = 'rgba(255,255,255,.9)'; rr(c, x, y, w, 24, 12); c.fill(); c.strokeStyle = '#B9A893'; c.lineWidth = 1.5; c.stroke();
        var fw = w * val / MAX;
        if (fw < 1) return;
        c.save(); rr(c, x + 2, y + 2, fw - 4 > 0 ? fw - 4 : 0.1, 20, 10); c.clip();
        if (!stripes) { c.fillStyle = col; c.fillRect(x, y, w, 24); }
        else {
          var P = 18, a = P * FE / MAX, off = (t * 14) % P;
          c.fillStyle = O_COL; c.fillRect(x, y, w, 24);
          c.fillStyle = FE_COL;
          for (var s = x - 40 - off; s < x + w + 40; s += P) { c.beginPath(); c.moveTo(s, y + 24); c.lineTo(s + a, y + 24); c.lineTo(s + a + 24, y); c.lineTo(s + 24, y); c.closePath(); c.fill(); }
        }
        var sh = c.createLinearGradient(0, y, 0, y + 24);
        sh.addColorStop(0, 'rgba(255,255,255,.45)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.18)');
        c.fillStyle = sh; c.fillRect(x, y, w, 24);
        c.restore();
      }
      if (lw >= 120) {
        var top = g.floor - 230;
        bar(lx0, top, lw, vals.fe, FE_COL, 'Fe');
        bar(lx0, top + 72, lw, vals.o2, O_COL, 'O₂');
        bar(rx0, top + 36, rw, vals.pr, null, 'Fe₃O₄', true);
      } else {                                        // écran étroit : les jauges au-dessus de la cloche
        var bw = Math.min(300, g.W - 28), bx = (g.W - bw) / 2, y0 = 34, gap = Math.max(46, Math.min(56, (g.floor - L.ch - 30 - y0) / 3));
        bar(bx, y0, bw, vals.fe, FE_COL, 'Fe');
        bar(bx, y0 + gap, bw, vals.o2, O_COL, 'O₂');
        bar(bx, y0 + 2 * gap, bw, vals.pr, null, 'Fe₃O₄', true);
      }
    }
    return {
      candle: function () { build(); fresh('candle'); },
      iron: function () { build(); fresh('iron'); },
      closed: function () { build(); fresh('iron', { cloche: true }); },
      gauges: function () { build(); fresh('iron', { gauges: true, center: true }); },
      fire: function () { $('cb3-fire').click(); },
      state: function () { if (!S) return {}; return { obj: S.obj, lit: S.lit, mass: mass(), dm: mass() - S.m0, msg: S.msg, closed: S.closed, done5: S.done5, p: S.p }; },
      _S: function () { return S; }
    };
  })();

  /* =====================================================================
     LE LABO : paillasse « Combustion » (écran screen-cblab)
     Menu à 2 onglets : un combustible, ou des objets (posés sur l'étagère, à glisser vers le feu).
     On allume toujours avec les silex. Jauges du triangle en haut à droite, triangle adaptatif sous la scène.
     ===================================================================== */
  var LAB_FUELS = [
    { k: 'bois', nom: 'Bois', d: 'Des bûches', rate: 0.012 },
    { k: 'papier', nom: 'Papier', d: 'Du papier froissé', rate: 0.07 },
    { k: 'carton', nom: 'Carton', d: 'Des morceaux de carton', rate: 0.035 },
    { k: 'charbon', nom: 'Charbon de bois', d: 'Il rougeoie', rate: 0.01 },
    { k: 'fer', nom: 'Paille de fer', d: 'Des fils de fer très fins', rate: 0.03 },
    { k: 'alcool', nom: 'Alcool à brûler', d: 'Dans une lampe', rate: 0.012 }
  ];
  var LAB_OBJS = [
    { k: 'cloche', nom: 'Cloche en verre', d: 'Enferme le feu', w: 196, h: 214 },
    { k: 'couverture', nom: 'Couverture anti-feu', d: 'Étouffe le feu', w: 130, h: 36 },
    { k: 'ventilo', nom: 'Ventilateur', d: 'Souffle de l\'air', w: 84, h: 122 },
    { k: 'exteau', nom: 'Extincteur à eau', d: 'Rouge', w: 50, h: 124 },
    { k: 'extco2', nom: 'Extincteur à CO₂', d: 'Blanc', w: 50, h: 124 }
  ];
  function objDef(k) { return LAB_OBJS.filter(function (o) { return o.k === k; })[0]; }
  function fuelDef(k) { return LAB_FUELS.filter(function (o) { return o.k === k; })[0]; }
  var Lab = (function () {
    var built = false, S = null, fx = FX(), t = 0, tv = null, tab = 'fuel', icons = {};
    var SHELF_Y = 118, PARK_S = 0.5;
    function msg(h, k) { say($('cbl-msg'), h, k); }
    function build() {
      if (built) return;
      built = true;
      // même présentation que les autres labos du module (Tests d'ions, pH) : sous-titre, boutons en pilule, fenêtre de choix en tuiles
      $('cbl-host').innerHTML =
        '<p class="app-subtitle lab-intro">Allume un combustible avec les silex, puis essaie d\'éteindre le feu avec les objets.</p>' +
        '<div class="ex-actions cb-lab-actions"><button type="button" class="btn-secondary" id="cbl-add">Choisir un combustible</button>' +
          '<button type="button" class="btn-secondary" id="cbl-obj">Ajouter un objet</button></div>' +
        '<div id="cbl-stage"></div><p class="mv-msg cb-msg" id="cbl-msg" aria-live="polite"></p>' +
        '<div class="lab-tools"><button type="button" class="btn-secondary lab-mini" id="cbl-reset">Réinitialiser</button></div><div id="cbl-tri"></div>' +
        '<div class="eq-catalog-overlay" id="cbl-pick"><div class="eq-catalog-panel cb-pick">' +
          '<h2 class="eq-catalog-title" id="cbl-ptitle"></h2><p class="cb-pick-note" id="cbl-note"></p><div class="cb-pick-grid" id="cbl-cards"></div>' +
          '<button type="button" class="btn-primary" id="cbl-close">Fermer</button></div></div>';
      tv = TriView($('cbl-tri'));
      Stage($('cbl-stage'), 'screen-cblab', { frame: frame, down: down, move: move, up: up, hover: hover });
      $('cbl-add').addEventListener('click', function () { tab = 'fuel'; openPick(); });
      $('cbl-obj').addEventListener('click', function () { tab = 'obj'; openPick(); });
      $('cbl-reset').addEventListener('click', function () { fresh(); });
      var pk = $('cbl-pick');
      pk.addEventListener('click', function (e) { if (e.target === pk) closePick(); });
      $('cbl-close').addEventListener('click', closePick);
      $('cbl-cards').addEventListener('click', function (e) {
        var b = e.target.closest('[data-k]');
        if (!b || b.disabled) return;
        var k = b.getAttribute('data-k');
        if (tab === 'fuel') { setFuel(k); closePick(); }
        else { S.objs.push({ k: k, parked: true, x: 0, y: 0, over: false }); closePick(); }
      });
    }
    function openPick() { cards(); $('cbl-pick').style.display = 'flex'; }
    function closePick() { $('cbl-pick').style.display = 'none'; }
    function icon(k) {
      if (icons[k]) return icons[k];
      var cv = document.createElement('canvas'), s = 2; cv.width = cv.height = 64 * s;
      var c = cv.getContext('2d'); c.scale(s, s);
      c.save(); c.translate(k === 'bois' ? 29 : 32, 58);
      var z = 0.3;
      c.scale(z, z);
      if (k === 'bois') drawPile(c, 0, 0, [1, 1, 1, 1, 1], false, 0);
      else if (k === 'papier') drawPaper(c, 0, 0, 0);
      else if (k === 'carton') drawCarton(c, 0, 0, 0);
      else if (k === 'charbon') drawCharcoal(c, 0, 0, 0, 0, 0);
      else if (k === 'fer') drawWool(c, 0, 0, 0, false, 0, 150);
      else if (k === 'alcool') { c.scale(1.3, 1.3); drawLamp(c, 0, 0, 0); }
      else if (k === 'cloche') { c.scale(0.58, 0.58); drawCloche(c, 0, 0, 196, 214); }
      else if (k === 'couverture') { c.scale(1.1, 1.1); drawBlanket(c, 0, -20, false); }
      else if (k === 'ventilo') { c.scale(1.05, 1.05); drawFan(c, -6, 0, 1, 0, 1, false); }
      else { c.scale(1.05, 1.05); drawExt(c, -8, 0, k, 1); }
      c.restore();
      return (icons[k] = cv.toDataURL('image/png'));
    }
    function tile(k, nom, d, cls, dis) {
      return '<button type="button" class="cb-pick-btn' + cls + '" data-k="' + k + '"' + (dis ? ' disabled' : '') + '><img src="' + icon(k) + '" alt=""><b>' + nom + '</b><small>' + d + '</small></button>';
    }
    function cards() {
      if (tab === 'fuel') {
        $('cbl-ptitle').textContent = 'Choisir un combustible';
        $('cbl-note').textContent = 'Il est posé au centre de la paillasse.';
        $('cbl-cards').innerHTML = LAB_FUELS.map(function (f) { return tile(f.k, f.nom, f.d, S.fuel === f.k ? ' on' : '', false); }).join('');
      } else {
        $('cbl-ptitle').textContent = 'Ajouter un objet';
        $('cbl-note').textContent = 'Il est posé sur l\'étagère : glisse-le ensuite vers le feu.';
        $('cbl-cards').innerHTML = LAB_OBJS.map(function (o) {
          var here = S.objs.some(function (b) { return b.k === o.k; });
          return tile(o.k, o.nom, here ? 'Sur l\'étagère ✓' : o.d, here ? ' is-here' : '', here);
        }).join('');
      }
    }
    function fresh() {
      S = { fuel: null, logs: [0, 0, 0, 0, 0], b: 0, lit: false, f: 0, oxy: 1, heat: 0, strikes: 0, sil: { dx: null, dy: -19 }, silIn: false, silCool: 0,
        objs: [], drag: null, flying: [], removeT: -1, fanSaid: false, why: null };
      fx.clear();
      msg('Choisis un combustible pour commencer.');
    }
    function setFuel(k) {
      S.fuel = k; S.logs = k === 'bois' ? [1, 1, 1, 1, 1] : [0, 0, 0, 0, 0]; S.b = 0; S.lit = false; S.f = 0; S.strikes = 0; S.removeT = -1; S.why = null;
      fx.clear();
      msg('Frotte le silex sur l\'autre silex pour faire jaillir des étincelles sur le combustible.');
    }
    function comb() {
      if (!S.fuel || S.removeT >= 0) return 0;
      if (S.fuel === 'bois') return S.logs.reduce(function (a, b) { return a + b; }, 0) / 5;
      return Math.max(0, 1 - S.b);
    }
    function rel(p, g) { return { x: p.x - g.cx, y: p.y - g.floor }; }
    function parkPos(o, g) {
      var x = 16, list = S.objs.filter(function (b) { return b.parked; });
      for (var i = 0; i < list.length; i++) { var d = objDef(list[i].k), w = d.w * PARK_S; if (list[i] === o) return { x: x + w / 2, y: SHELF_Y }; x += w + 12; }
      return { x: x, y: SHELF_Y };
    }
    function objBox(o, g) {
      var d = objDef(o.k), s = o.parked ? PARK_S : 1, P = o.parked ? parkPos(o, g) : { x: o.x, y: o.y };
      var w = d.w * s, h = (o.k === 'couverture' && o.over ? 120 : d.h) * s;
      if (o.k === 'ventilo' || /^ext/.test(o.k)) w += 20 * s;
      return { x0: P.x - w / 2, x1: P.x + w / 2, y0: P.y - h - 8, y1: P.y + 2, x: P.x, y: P.y };
    }
    function fuelHit(r) { return S.fuel && S.fuel !== 'bois' && S.removeT < 0 && Math.abs(r.x) < 80 && r.y > -90 && r.y < 2; }
    function hover(p, g) {
      var r = rel(p, g);
      if (S.fuel && dist(r.x, r.y, S.sil.dx, S.sil.dy) < 40) return true;
      for (var i = S.objs.length - 1; i >= 0; i--) { var B = objBox(S.objs[i], g); if (p.x > B.x0 && p.x < B.x1 && p.y > B.y0 && p.y < B.y1) return true; }
      if (S.fuel === 'bois') for (var j = 0; j < 5; j++) if (S.logs[j] && dist(r.x, r.y, LOGS[j][0], LOGS[j][1]) < LOG_R + 4) return true;
      return fuelHit(r);
    }
    function down(p, g) {
      var r = rel(p, g), i;
      if (S.fuel && dist(r.x, r.y, S.sil.dx, S.sil.dy) < 40) { S.drag = { what: 'sil', ox: r.x - S.sil.dx, oy: r.y - S.sil.dy }; return true; }
      for (i = S.objs.length - 1; i >= 0; i--) {
        var o = S.objs[i], B = objBox(o, g);
        if (p.x > B.x0 && p.x < B.x1 && p.y > B.y0 && p.y < B.y1) {
          var d = objDef(o.k);
          if (o.parked) { o.parked = false; o.x = p.x; o.y = p.y + d.h / 2; }
          o.over = false;
          S.objs.splice(i, 1); S.objs.push(o);          // au premier plan
          S.drag = { what: 'obj', o: o, ox: p.x - o.x, oy: p.y - o.y };
          return true;
        }
      }
      if (S.fuel === 'bois') {
        for (i = 4; i >= 0; i--) {
          if (S.logs[i] && dist(r.x, r.y, LOGS[i][0], LOGS[i][1]) < LOG_R + 4) {
            var life = S.logs[i]; S.logs[i] = 0;
            S.drag = { what: 'log', i: i, life: life, dx: LOGS[i][0], dy: LOGS[i][1], ox: r.x - LOGS[i][0], oy: r.y - LOGS[i][1] };
            return true;
          }
        }
      }
      if (fuelHit(r)) { S.drag = { what: 'fuel', dx: 0, dy: 0, ox: r.x, oy: r.y }; return true; }
      return false;
    }
    function move(p, g) {
      var d = S.drag, r = rel(p, g), lim = g.W / 2 - 16;
      if (!d) return;
      if (d.what === 'sil') {
        S.sil.dx = clamp(r.x - d.ox, -lim, lim); S.sil.dy = clamp(r.y - d.oy, -g.floor + 30, -19);
        silexStrike(S, p, r, fx, g, -1, strike);
      } else if (d.what === 'obj') {
        var def = objDef(d.o.k);
        d.o.x = clamp(p.x - d.ox, def.w / 2 - 10, g.W - def.w / 2 + 10); d.o.y = clamp(p.y - d.oy, def.h * 0.6, g.floor);
      } else { d.dx = clamp(r.x - d.ox, -lim, lim); d.dy = clamp(r.y - d.oy, -g.floor + 40, d.what === 'log' ? -LOG_R : 0); }
    }
    function up(p, g) {
      var d = S.drag;
      S.drag = null;
      if (!d) return;
      if (d.what === 'obj') {
        var o = d.o, def = objDef(o.k);
        if (p.y < SHELF_Y + 40) { o.parked = true; return; }
        o.y = g.floor;
        if ((o.k === 'cloche' && Math.abs(o.x - g.cx) < 115) || (o.k === 'couverture' && Math.abs(o.x - g.cx) < 115)) { o.x = g.cx; o.over = true; return; }
        if (o.k !== 'cloche' && o.k !== 'couverture' && Math.abs(o.x - g.cx) < 80) o.x = g.cx + (o.x < g.cx ? -1 : 1) * 92;   // ni dans le feu, ni sur le combustible
        o.x = clamp(o.x, def.w / 2, g.W - def.w / 2);
      } else if (d.what === 'log') {
        if (dist(d.dx, d.dy, 0, -45) > 120) { S.flying.push({ dx: d.dx, dy: d.dy, t: 0, life: d.life }); }
        else S.logs[d.i] = d.life;
      } else if (d.what === 'fuel') {
        if (dist(d.dx, d.dy, 0, 0) > 130) { S.removeT = 0; S.remDx = d.dx; S.remDy = d.dy; }
      }
    }
    function covered() { return S.objs.some(function (o) { return o.over && !o.parked && (o.k === 'cloche' || o.k === 'couverture'); }); }
    function strike() {
      S.strikes++;
      if (S.strikes >= 4) {
        S.strikes = 0;
        if (S.lit) return;
        if (!S.fuel || comb() <= 0) { msg('Il n\'y a rien à faire brûler : il manque le <b>combustible</b> !', 'bad'); return; }
        if (covered()) { msg('Les étincelles n\'atteignent pas le combustible : il est recouvert !', 'bad'); return; }
        if (S.oxy < 0.3) { msg('Il n\'y a pas assez de <b>dioxygène</b> autour du combustible : attends que l\'air revienne.', 'bad'); return; }
        S.igniteT = 0.3;
      }
    }
    function out(why) {
      if (!S.lit) return;
      S.lit = false; S.why = why;
      for (var i = 0; i < 20; i++) fx.smoke(fuelPt.x, fuelPt.y - 20, { a: 0.24 });
      if (why === 'fuel') msg(comb() <= 0 && S.fuel && S.removeT < 0 ? 'Tout le combustible a brûlé : le feu s\'éteint.' : 'Plus de <b>combustible</b> : le feu s\'éteint.', 'ok');
      else if (why === 'oxy') { S.coolSaid = false; msg('Privé de <b>comburant</b> (le dioxygène de l\'air), le feu s\'éteint… mais le combustible est encore très chaud.', 'ok'); }
      else msg('Refroidi, le feu est privé de <b>chaleur</b> : il s\'éteint.', 'ok');
    }
    var fuelPt = { x: 0, y: 0 };
    function frame(c, g, dt) {
      t += dt;
      var X = g.cx, F = g.floor, i, cb = comb(), cov = covered();
      S.silCool -= dt;
      silexPlace(S, g); silexFall(S, dt, g);
      if (S.igniteT >= 0) {
        S.igniteT -= dt;
        if (S.igniteT < 0) { S.igniteT = -1; if (comb() > 0 && !covered()) { S.lit = true; S.f = 0.2; S.heat = 1; S.why = null; msg('Ça brûle : combustible, comburant et chaleur sont réunis.', 'ok'); } }
      }
      // objets actifs
      var fan = null, water = null, co2 = null;
      S.objs.forEach(function (o) {
        if (o.parked || (S.drag && S.drag.o === o && o.y < F - 4 && o.k !== 'ventilo' && !/^ext/.test(o.k))) return;
        var dx = X - o.x;
        if (o.k === 'ventilo' && Math.abs(dx) > 50 && Math.abs(dx) < 270 && o.y > F - 30) fan = o;
        if (/^ext/.test(o.k)) {
          var dir = dx >= 0 ? 1 : -1, s = o.parked ? PARK_S : 1;
          var tip = { x: o.x + (o.k === 'extco2' ? 52 : 36) * dir * s, y: o.y - (o.k === 'extco2' ? 102 : 96) * s };
          if (Math.abs(X - tip.x) < 190 && Math.abs(tip.y - (F - 50)) < 170) { if (o.k === 'exteau') water = tip; else co2 = tip; }
        }
      });
      // comburant, chaleur, combustible
      var blanket = S.objs.some(function (o) { return o.over && o.k === 'couverture'; }), cloche = S.objs.some(function (o) { return o.over && o.k === 'cloche'; });
      if (dt) {
        if (blanket) S.oxy = Math.max(0, S.oxy - dt * 1.0);
        else if (cloche) S.oxy = Math.max(0, S.oxy - dt * (S.lit ? 0.18 : 0));
        else if (co2) S.oxy = Math.max(0, S.oxy - dt * 0.6);
        else { var tg = fan && S.fuel ? 1.5 : 1; S.oxy += (tg - S.oxy) * Math.min(1, dt * 1.1); }
        if (water) S.heat = Math.max(0, S.heat - dt * 0.5);
        else if (S.lit) S.heat += (1 - S.heat) * Math.min(1, dt * 2);
        else S.heat = Math.max(0, S.heat - dt * (S.why === 'oxy' ? 0.1 : 0.45));   // étouffé : le combustible reste chaud un moment
        if (S.lit) {
          var fd = fuelDef(S.fuel), burnK = fd.rate * S.f * (fan && S.oxy > 1.1 ? 1.8 : 1);   // le ventilateur fait brûler plus vite
          if (S.fuel === 'bois') { for (i = 0; i < 5; i++) if (S.logs[i]) S.logs[i] = Math.max(0, S.logs[i] - dt * burnK); }
          else S.b = Math.min(1, S.b + dt * burnK);
          cb = comb();
          if (cb <= 0.001) out('fuel');
          else if (S.oxy < 0.05) out('oxy');
          else if (S.heat < 0.03) out('heat');
        } else if (S.why === 'oxy' && S.fuel && S.removeT < 0) {
          // l'air revient alors que le combustible est encore chaud : le feu repart
          if (S.heat > 0.03 && S.oxy > 0.35 && comb() > 0 && !cov) {
            S.lit = true; S.f = 0.2; S.why = null; S.coolSaid = false;
            msg('L\'air revient alors que le combustible est encore <b>chaud</b> : le feu se rallume ! Il fallait l\'étouffer plus longtemps.', 'bad');
          } else if (S.heat <= 0.03 && cov && !S.coolSaid) {
            S.coolSaid = true;
            msg('Le combustible a refroidi : le feu ne peut plus repartir, même si l\'air revient.', 'ok');
          }
        }
      }
      if (S.lit && fan && S.oxy > 1.2 && !S.fanSaid) { S.fanSaid = true; msg('Le ventilateur apporte plus d\'air, donc plus de <b>comburant</b> : le feu est plus vif et consomme plus vite le combustible !', 'ok'); }
      if (S.removeT >= 0 && dt) { S.removeT += dt; if (S.removeT > 1.5) { S.fuel = null; S.removeT = -1; S.b = 0; msg('Le combustible a été retiré. Choisis-en un autre.'); } }
      var T = S.lit ? (cb > 0 ? 0.45 + 0.55 * Math.min(1, cb * 1.5) : 0) * clamp(S.oxy, 0, 1.6) * clamp(S.heat * 1.3, 0, 1) : 0;
      S.f += (T - S.f) * Math.min(1, dt * 3);
      // dessin
      room(c, g);
      c.fillStyle = '#B98552'; c.fillRect(8, SHELF_Y, g.W - 140, 7); c.fillStyle = '#8A5E33'; c.fillRect(8, SHELF_Y + 7, g.W - 140, 3);
      drawSilex(c, X + SIL_FIX.dx, F + SIL_FIX.dy, 1.15, 0);
      var fp = { x: X, y: F - 40, w: 60, none: !S.fuel }, k = S.f;
      if (S.fuel) {
        c.save();
        if (S.removeT >= 0) { c.translate(S.remDx, S.remDy); c.globalAlpha = S.removeT < 1 ? 1 : clamp(1 - (S.removeT - 1) / 0.5, 0, 1); }
        else if (S.drag && S.drag.what === 'fuel') c.translate(S.drag.dx, S.drag.dy);
        if (S.fuel === 'bois') fp = drawPile(c, X, F, S.logs, S.lit && k > 0.1, t, -1);
        else if (S.fuel === 'papier') fp = drawPaper(c, X, F, S.b);
        else if (S.fuel === 'carton') fp = drawCarton(c, X, F, S.b);
        else if (S.fuel === 'charbon') fp = drawCharcoal(c, X, F, S.b, S.lit ? k * 1.1 : 0, t);
        else if (S.fuel === 'fer') { var wl = drawWool(c, X, F, S.b, S.lit, t, 150, true); fp = { x: wl.x, y: wl.y + 6, w: 20 }; }   // part de la droite, côté silex
        else if (S.fuel === 'alcool') fp = drawLamp(c, X, F, S.b);
        c.restore();
      }
      fuelPt = fp;
      var ceil = cloche ? F - 214 + 26 : undefined;
      if (S.lit && S.fuel) {
        var kind = S.fuel;
        if (kind === 'alcool') { burn(fx, dt, fp.x, fp.y, 10, k, { blue: true, rate: 70, ceil: ceil }); glow(c, fp.x, fp.y - 20, 70 * k, 0.22, true); }
        else if (kind === 'charbon') { burn(fx, dt, fp.x, fp.y, fp.w, k * 0.5, { rate: 40, ceil: ceil }); glow(c, fp.x, fp.y, 110 * k, 0.3); }
        else if (kind === 'fer') {
          var ns = 70 * k * dt + Math.random();
          for (i = 0; i < Math.floor(ns); i++) fx.spark(fp.x + (Math.random() - 0.5) * 16, fp.y, (Math.random() - 0.5) * 180, -70 - Math.random() * 150, 0.3 + Math.random() * 0.35);
          glow(c, fp.x, fp.y, 70 * k, 0.35);
          if (S.b >= 1) S.b = 1;
        } else { burn(fx, dt, fp.x, fp.y, fp.w, k, { ceil: ceil }); glow(c, fp.x, fp.y - 30, 150 * Math.min(k, 1.6), 0.3); }
      }
      if (!S.lit && S.why && dt && Math.random() < dt * 2 && S.heat > 0.05) fx.smoke(fp.x, fp.y - 20, { a: 0.2, ceil: ceil });
      if (water && dt) for (i = 0; i < 6; i++) fx.mist(water.x, water.y, (X - water.x) * (1.4 + Math.random() * 0.5), (F - 55 - water.y) * 1.3 + (Math.random() - 0.5) * 70, '90,160,235', 3.2);
      if (co2 && dt) for (i = 0; i < 6; i++) fx.mist(co2.x, co2.y, (X - co2.x) * (1.4 + Math.random() * 0.5), (F - 55 - co2.y) * 1.3 + (Math.random() - 0.5) * 80, '245,248,250', 6, 0.9);
      if (fan && dt && Math.random() < dt * 14) { var dir = X > fan.x ? 1 : -1; fx.mist(fan.x + dir * 40, F - 82 + (Math.random() - 0.5) * 50, dir * 260, 0, '200,220,235', 1.6, 0.6); }
      fx.step(dt);
      fx.drawBack(c);
      fx.draw(c);
      // objets
      S.objs.forEach(function (o) {
        var s = o.parked ? PARK_S : 1, P = o.parked ? parkPos(o, g) : { x: o.x, y: o.y }, dir = X >= P.x ? 1 : -1;
        if (o.k === 'cloche') drawCloche(c, P.x, P.y, 196 * s, 214 * s);
        else if (o.k === 'couverture') drawBlanket(c, P.x, P.y, o.over, s);
        else if (o.k === 'ventilo') drawFan(c, P.x, P.y, dir, t, s, !o.parked);
        else drawExt(c, P.x, P.y, o.k, dir, s);
      });
      drawSilex(c, X + S.sil.dx, F + S.sil.dy, 1, -0.25);
      S.flying = S.flying.filter(function (L) {
        L.t += dt;
        c.save(); c.globalAlpha = L.t < 1 ? 1 : clamp(1 - (L.t - 1) / 0.5, 0, 1); logEnd(c, X + L.dx, F + L.dy, LOG_R * (0.75 + 0.25 * L.life), (1 - L.life) * 1.1, 0); c.restore();
        return L.t < 1.5;
      });
      if (S.drag && S.drag.what === 'log') logEnd(c, X + S.drag.dx, F + S.drag.dy, LOG_R * (0.75 + 0.25 * S.drag.life), (1 - S.drag.life) * 1.1, 0.3);
      gauges(c, g, { fuel: cb, oxy: S.oxy, heat: S.heat }, t);
      tv.set('live', { fuel: cb > 0, oxy: S.oxy > 0.05, heat: S.heat > 0.03, fire: S.lit });
    }
    return {
      start: function () { build(); fresh(); closePick(); },
      state: function () { if (!S) return {}; return { fuel: S.fuel, lit: S.lit, f: S.f, oxy: S.oxy, heat: S.heat, comb: comb(), objs: S.objs.map(function (o) { return o.k + (o.parked ? ':p' : o.over ? ':o' : ':f'); }) }; },
      _S: function () { return S; }, setFuel: function (k) { setFuel(k); }
    };
  })();

  return {
    // outils partagés avec js/combustion-ex.js
    kit: { $: $, clamp: clamp, lerp: lerp, ease: ease, hash: hash, rnd: rnd, pick: pick, shuffle: shuffle, sub: sub, g1: g1, confetti: confetti, shake: shake, say: say, rr: rr, txt: txt,
      logEnd: logEnd, drawCandle: drawCandle, drawPaper: drawPaper, drawCarton: drawCarton, drawCharcoal: drawCharcoal, drawLamp: drawLamp, drawWool: drawWool, drawSilex: drawSilex, dish: dish, drawScale: drawScale, candleFlame: candleFlame, glow: glow },
    TRI_COL: TRI_COL, triSVG: triSVG, TriView: TriView,
    L1: L1, MS: MS, Lab: Lab
  };
})();
