// combustion-ex.js
// La combustion : les exercices, à charger après js/combustion.js.
//   Combustion.Sort  : classer des objets (combustible ou non), par glisser-déposer ou en touchant l'objet puis la colonne.
//   Combustion.CEq   : une équation de combustion (modèles moléculaires, pastilles des atomes) : étiquettes « combustible »
//                      et « comburant » à glisser sous les réactifs, coefficients, puis « Allumer le feu ! ».
//   Combustion.MassQ : un calcul de masse sur une équation en mots (masses entières, cases sous chaque substance).
//   Combustion.L2    : leçon « L'équation d'une combustion » et son entraînement (écran screen-cb2).
//   Combustion.L3    : leçon « La conservation de la masse » et son entraînement (écran screen-cb3).
//   Combustion.chal  : les questions du Challenge (classer, étiquettes, calcul de masse).
(function () {
  'use strict';
  var CB = window.Combustion, K = CB.kit, $ = K.$, TAU = Math.PI * 2;

  function fit(cv) {
    var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c: c, w: w, h: h };
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function de(n) { return /^[aeiouyéèêh]/i.test(n) ? 'd\'' + n : 'de ' + n; }
  function le(n) { return /^[aeiouyéèêh]/i.test(n) ? 'l\'' + n : 'le ' + n; }

  /* =====================================================================
     CLASSER : combustible ou non combustible
     ===================================================================== */
  // Petits dessins des cartes (unités : 120 × 80)
  function sc(c, x, y, s, fn) { c.save(); c.translate(x, y); c.scale(s, s); fn(); c.restore(); }
  var ICONS = {
    bois: function (c) { K.logEnd(c, 40, 56, 17, 0, 0); K.logEnd(c, 76, 56, 17, 0, 0); K.logEnd(c, 58, 26, 17, 0, 0); },
    papier: function (c) { sc(c, 60, 78, 0.62, function () { K.drawPaper(c, 0, 0, 0); }); },
    carton: function (c) {
      c.fillStyle = '#C99A5B'; c.fillRect(30, 30, 60, 42); c.strokeStyle = '#8A6230'; c.lineWidth = 1.5; c.strokeRect(30, 30, 60, 42);
      c.fillStyle = '#D9AE72'; c.beginPath(); c.moveTo(30, 30); c.lineTo(20, 16); c.lineTo(58, 16); c.lineTo(60, 30); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(60, 30); c.lineTo(62, 16); c.lineTo(100, 16); c.lineTo(90, 30); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(240,225,190,.8)'; c.fillRect(54, 30, 12, 42);
    },
    bougie: function (c) { sc(c, 60, 78, 0.48, function () { K.drawCandle(c, 0, 0, 60); }); },
    alcool: function (c) {
      c.fillStyle = 'rgba(205,230,245,.7)'; K.rr(c, 42, 24, 36, 52, 8); c.fill(); c.strokeStyle = '#6F96B3'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = 'rgba(80,150,220,.55)'; K.rr(c, 44, 40, 32, 34, 6); c.fill();
      c.fillStyle = '#E9EEF2'; c.fillRect(52, 10, 16, 15); c.fillStyle = '#C0392B'; K.rr(c, 50, 4, 20, 9, 3); c.fill();
      c.fillStyle = '#fff'; c.fillRect(45, 46, 30, 16); K.txt(c, 'ALCOOL', 60, 54, 7.5, '#1F5E99', 'center', 900);
    },
    tissu: function (c) {
      [['#4F7CC2', 62], ['#E2A13B', 48], ['#C2504F', 34]].forEach(function (q) {
        c.fillStyle = q[0]; K.rr(c, 24, q[1], 72, 13, 5); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(28, q[1] + 6.5); c.lineTo(92, q[1] + 6.5); c.stroke(); c.setLineDash([]);
      });
    },
    charbon: function (c) { sc(c, 60, 80, 0.55, function () { K.drawCharcoal(c, 0, 0, 0, 0, 0); }); },
    pierre: function (c) {
      c.fillStyle = '#8D949B'; c.beginPath(); c.moveTo(24, 70); c.bezierCurveTo(18, 44, 40, 22, 64, 26); c.bezierCurveTo(92, 28, 104, 52, 96, 70); c.closePath(); c.fill();
      c.fillStyle = '#A9B0B6'; c.beginPath(); c.ellipse(52, 40, 16, 7, -0.3, 0, TAU); c.fill();
      c.fillStyle = '#6E757C'; c.beginPath(); c.ellipse(78, 60, 10, 4, 0.2, 0, TAU); c.fill();
    },
    eau: function (c) {
      c.fillStyle = 'rgba(225,240,250,.55)'; c.beginPath(); c.moveTo(38, 12); c.lineTo(82, 12); c.lineTo(76, 74); c.lineTo(44, 74); c.closePath(); c.fill();
      c.fillStyle = 'rgba(80,160,230,.6)'; c.beginPath(); c.moveTo(40.5, 32); c.lineTo(79.5, 32); c.lineTo(76, 74); c.lineTo(44, 74); c.closePath(); c.fill();
      c.strokeStyle = '#6F96B3'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(38, 12); c.lineTo(44, 74); c.lineTo(76, 74); c.lineTo(82, 12); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(46, 38); c.lineTo(49, 66); c.stroke();
    },
    sable: function (c) {
      c.fillStyle = '#E6C27A'; c.beginPath(); c.moveTo(14, 72); c.bezierCurveTo(36, 30, 84, 30, 106, 72); c.closePath(); c.fill();
      c.fillStyle = '#C9A25A';
      for (var i = 0; i < 40; i++) { var u = K.hash(i * 3.3), v = K.hash(i * 5.7); c.fillRect(26 + u * 68, 48 + v * 22 - (1 - Math.abs(u - 0.5) * 2) * 8, 1.6, 1.6); }
    },
    cuillere: function (c) {
      c.save(); c.translate(60, 44); c.rotate(-0.5);
      var g = c.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, '#EEF1F4'); g.addColorStop(1, '#8E98A2');
      c.fillStyle = g; c.beginPath(); c.ellipse(-24, 0, 16, 11, 0, 0, TAU); c.fill(); c.strokeStyle = '#6E7881'; c.lineWidth = 1.2; c.stroke();
      K.rr(c, -10, -3, 52, 6, 3); c.fill(); c.stroke();
      c.restore();
    },
    assiette: function (c) {
      c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(60, 62, 46, 11, 0, 0, TAU); c.fill();
      c.fillStyle = '#FBFCFD'; c.beginPath(); c.ellipse(60, 52, 48, 17, 0, 0, TAU); c.fill(); c.strokeStyle = '#9AA6B1'; c.lineWidth = 1.5; c.stroke();
      c.strokeStyle = '#3F78B8'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(60, 52, 42, 14, 0, 0, TAU); c.stroke();
      c.fillStyle = '#EEF2F5'; c.beginPath(); c.ellipse(60, 53, 27, 8.5, 0, 0, TAU); c.fill(); c.strokeStyle = '#C9D2DA'; c.lineWidth = 1; c.stroke();
    },
    brique: function (c) {
      c.fillStyle = '#B5482F'; K.rr(c, 16, 32, 88, 36, 3); c.fill();
      c.fillStyle = '#CF5E40'; c.beginPath(); c.moveTo(16, 32); c.lineTo(30, 20); c.lineTo(112, 20); c.lineTo(104, 32); c.closePath(); c.fill();
      c.fillStyle = '#8E3320'; c.beginPath(); c.moveTo(104, 32); c.lineTo(112, 20); c.lineTo(112, 56); c.lineTo(104, 68); c.closePath(); c.fill();
      c.fillStyle = '#7A2A1A'; [40, 62, 84].forEach(function (x) { c.beginPath(); c.ellipse(x, 26, 6, 2.6, 0, 0, TAU); c.fill(); });
    }
  };
  // z : 'c' combustible, 'n' non combustible ; n : nom dans les messages ; f : féminin
  var SORT_ITEMS = [
    { id: 'bois', name: 'Du bois', n: 'le bois', z: 'c' },
    { id: 'papier', name: 'Du papier', n: 'le papier', z: 'c' },
    { id: 'carton', name: 'Du carton', n: 'le carton', z: 'c' },
    { id: 'bougie', name: 'Une bougie', n: 'la cire de la bougie', f: 1, z: 'c' },
    { id: 'alcool', name: 'De l\'alcool', n: 'l\'alcool', z: 'c' },
    { id: 'tissu', name: 'Du tissu', n: 'le tissu', z: 'c' },
    { id: 'charbon', name: 'Du charbon de bois', n: 'le charbon de bois', z: 'c', extra: 1 },
    { id: 'pierre', name: 'Une pierre', n: 'la pierre', f: 1, z: 'n' },
    { id: 'eau', name: 'De l\'eau', n: 'l\'eau', f: 1, z: 'n' },
    { id: 'sable', name: 'Du sable', n: 'le sable', z: 'n' },
    { id: 'cuillere', name: 'Une cuillère en métal', n: 'la cuillère en métal', f: 1, z: 'n' },
    { id: 'brique', name: 'Une brique', n: 'la brique', f: 1, z: 'n' },
    { id: 'assiette', name: 'Une assiette en porcelaine', n: 'l\'assiette en porcelaine', f: 1, z: 'n' }
  ];
  function itemOf(id) { return SORT_ITEMS.filter(function (i) { return i.id === id; })[0]; }
  CB.SORT_LESSON = function () { return K.shuffle(SORT_ITEMS.filter(function (i) { return !i.extra; })); };
  CB.SORT_CHAL = function () {
    var c = K.shuffle(SORT_ITEMS.filter(function (i) { return i.z === 'c'; })), n = K.shuffle(SORT_ITEMS.filter(function (i) { return i.z === 'n'; }));
    var k = 1 + K.rnd(3);
    return K.shuffle(c.slice(0, k).concat(n.slice(0, 4 - k)));
  };
  var DEF = 'Un <b>combustible</b> est une matière capable de brûler';
  var FLAME_ICO = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M10 1c4 5 7 9 7 14a7 7 0 0 1-14 0c0-3 2-6 4-8 0 3 1 4 3 5-1-4 0-8 0-11z" fill="#FF8A2A"/><path d="M10 12c2 2 3 4 3 6a3 3 0 0 1-6 0c0-2 1-4 3-6z" fill="#FFE07A"/></svg>';
  var NO_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#7E8892" stroke-width="2.6"/><path d="M6 18 18 6" stroke="#7E8892" stroke-width="2.6"/></svg>';

  CB.Sort = function (box) {
    box.innerHTML = '<p class="cb-def">' + DEF + '.</p><div class="tj-pool cb-pool"></div><p class="mv-msg cb-msg cb-sort-msg" aria-live="polite"></p>' +
      '<div class="tj-zones cb-zones">' +
        '<div class="tj-zone cb-zone--c" data-z="c"><p class="tj-zname">' + FLAME_ICO + 'Combustible</p><div class="tj-drop"></div></div>' +
        '<div class="tj-zone cb-zone--n" data-z="n"><p class="tj-zname">' + NO_ICO + 'Non combustible</p><div class="tj-drop"></div></div></div>';
    var pool = box.querySelector('.cb-pool'), msgEl = box.querySelector('.cb-sort-msg'), drag = null, sel = null, hooks = {}, placed = 0, goal = 0;
    function msg(h, k) { K.say(msgEl, h, k); msgEl.classList.add('cb-sort-msg'); }
    function zoneAt(x, y) { var el = document.elementFromPoint(x, y); return el && box.contains(el) ? el.closest('.tj-zone') : null; }
    function select(card) { if (sel) sel.classList.remove('tj-card--sel'); sel = card; if (sel) sel.classList.add('tj-card--sel'); }
    function down(e) {
      var card = e.target.closest('.cb-pool .tj-card:not(.tj-card--done)');
      if (!card) return;
      e.preventDefault();
      var r = card.getBoundingClientRect();
      drag = { card: card, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moving: false, ph: null, id: e.pointerId };
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
      document.addEventListener('pointercancel', up);
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moving) {
        if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 8) return;
        drag.moving = true;
        var r = drag.card.getBoundingClientRect();
        drag.ph = document.createElement('div'); drag.ph.className = 'tj-ph';
        drag.ph.style.width = r.width + 'px'; drag.ph.style.height = r.height + 'px';
        drag.card.parentNode.insertBefore(drag.ph, drag.card);
        drag.card.classList.add('tj-card--drag'); drag.card.style.width = r.width + 'px';
        document.body.appendChild(drag.card);
        select(null);
      }
      drag.card.style.left = (e.clientX - drag.dx) + 'px';
      drag.card.style.top = (e.clientY - drag.dy) + 'px';
      var z = zoneAt(e.clientX, e.clientY);
      box.querySelectorAll('.tj-zone').forEach(function (el) { el.classList.toggle('tj-zone--over', el === z); });
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return;
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      var d = drag;
      box.querySelectorAll('.tj-zone').forEach(function (el) { el.classList.remove('tj-zone--over'); });
      if (!d.moving) { drag = null; select(sel === d.card ? null : d.card); return; }
      var z = zoneAt(e.clientX, e.clientY);
      d.card.classList.remove('tj-card--drag'); d.card.style.left = d.card.style.top = d.card.style.width = '';
      d.ph.parentNode.insertBefore(d.card, d.ph); d.ph.parentNode.removeChild(d.ph);
      setTimeout(function () { drag = null; }, 0);
      if (z) drop(d.card, z.getAttribute('data-z'));
    }
    function drop(card, z) {
      var it = itemOf(card.getAttribute('data-id'));
      select(null);
      if (it.z === z) {
        var mini = card.cloneNode(false);
        mini.className = 'tj-card tj-card--ok'; mini.setAttribute('data-id', it.id);
        var cv = document.createElement('canvas'); mini.appendChild(cv);
        box.querySelector('.tj-zone[data-z="' + z + '"] .tj-drop').appendChild(mini);
        paint(cv, it.id);
        card.classList.add('tj-card--done');
        placed++;
        if (placed === goal) msg('Bravo, tout est bien classé ! ' + DEF + '.', 'ok');
        else msg('Oui ! ' + DEF + ' : ' + it.n + (z === 'c' ? ' brûle, c\'est un combustible.' : ' ne brûle pas, ce n\'est pas un combustible.'), 'ok');
        if (placed === goal && hooks.onDone) hooks.onDone();
      } else {
        card.classList.add('tj-card--bad'); K.shake(card);
        setTimeout(function () { card.classList.remove('tj-card--bad'); }, 700);
        msg('Non ! ' + DEF + '. ' + cap(it.n) + ' brûle-t-' + (it.f ? 'elle' : 'il') + ' ?', 'bad');
        if (hooks.onBad) hooks.onBad();
      }
    }
    function paint(cv, id) {
      var F = fit(cv), s = Math.min(F.w / 120, F.h / 80);
      F.c.save(); F.c.translate((F.w - 120 * s) / 2, (F.h - 80 * s) / 2); F.c.scale(s, s); ICONS[id](F.c); F.c.restore();
    }
    pool.addEventListener('pointerdown', down);
    box.querySelectorAll('.tj-zone').forEach(function (zn) {
      zn.addEventListener('click', function () { if (sel && !drag) drop(sel, zn.getAttribute('data-z')); });
    });
    window.addEventListener('resize', function () { box.querySelectorAll('.tj-card canvas').forEach(function (cv) { if (cv.offsetParent) paint(cv, cv.parentNode.getAttribute('data-id')); }); });
    return {
      deal: function (items, h) {
        hooks = h || {}; placed = 0; goal = items.length; select(null); msg('');
        box.querySelectorAll('.tj-drop').forEach(function (d) { d.innerHTML = ''; });
        pool.innerHTML = items.map(function (it) { return '<div class="tj-card" data-id="' + it.id + '"><canvas></canvas><span>' + it.name + '</span></div>'; }).join('');
        requestAnimationFrame(function () { pool.querySelectorAll('.tj-card').forEach(function (cd) { paint(cd.querySelector('canvas'), cd.getAttribute('data-id')); }); });
      },
      quit: function () { hooks = {}; },
      state: function () { return { placed: placed, goal: goal }; }
    };
  };

  /* =====================================================================
     LES RÉACTIONS : formule, nom, rôle (fuel : combustible, oxy : comburant)
     ===================================================================== */
  function parse(f) {
    var o = {}, m, re = /([A-Z][a-z]?)(\d*)/g;
    while ((m = re.exec(f))) o[m[1]] = (o[m[1]] || 0) + (m[2] ? +m[2] : 1);
    return o;
  }
  var MM = { C: 12, H: 1, O: 16, S: 32, Mg: 24, Al: 27, P: 31, Fe: 56 };
  function molar(f) { var o = parse(f), m = 0; Object.keys(o).forEach(function (k) { m += MM[k] * o[k]; }); return m; }
  // R(clé, équation, nom du combustible, noms des produits, précision)
  function R(k, eq, fuel, prods, note) {
    var sides = eq.split('->'), subs = [];
    sides.forEach(function (side, si) {
      side.split(' + ').forEach(function (t) {
        var m = t.trim().match(/^(\d*)\s*(\S+)$/), f = m[2];
        subs.push({ f: f, c: m[1] ? +m[1] : 1, type: si ? 'produit' : 'reactif' });
      });
    });
    var pi = 0;
    subs.forEach(function (s) {
      if (s.type === 'reactif') { s.role = s.f === 'O2' ? 'oxy' : 'fuel'; s.name = s.f === 'O2' ? 'dioxygène' : fuel; }
      else s.name = prods[pi++];
      s.mass = s.c * molar(s.f);
    });
    return { k: k, fuel: fuel, subs: subs, note: note || '' };
  }
  var REACTIONS = [
    R('c', 'C + O2 -> CO2', 'carbone', ['dioxyde de carbone']),
    R('s', 'S + O2 -> SO2', 'soufre', ['dioxyde de soufre']),
    R('ch4', 'CH4 + 2 O2 -> CO2 + 2 H2O', 'méthane', ['dioxyde de carbone', 'eau'], 'le gaz naturel'),
    R('h2', '2 H2 + O2 -> 2 H2O', 'dihydrogène', ['eau']),
    R('co', '2 C + O2 -> 2 CO', 'carbone', ['monoxyde de carbone'], 'quand il manque du dioxygène : le monoxyde de carbone est un gaz très toxique'),
    R('co2', '2 CO + O2 -> 2 CO2', 'monoxyde de carbone', ['dioxyde de carbone']),
    R('mg', '2 Mg + O2 -> 2 MgO', 'magnésium', ['oxyde de magnésium']),
    R('al', '4 Al + 3 O2 -> 2 Al2O3', 'aluminium', ['oxyde d\'aluminium']),
    R('p', '4 P + 5 O2 -> 2 P2O5', 'phosphore', ['oxyde de phosphore']),
    R('c3h8', 'C3H8 + 5 O2 -> 3 CO2 + 4 H2O', 'propane', ['dioxyde de carbone', 'eau']),
    R('eth', 'C2H6O + 3 O2 -> 2 CO2 + 3 H2O', 'éthanol', ['dioxyde de carbone', 'eau'], 'l\'alcool'),
    R('meth', '2 CH4O + 3 O2 -> 2 CO2 + 4 H2O', 'méthanol', ['dioxyde de carbone', 'eau']),
    R('c2h6', '2 C2H6 + 7 O2 -> 4 CO2 + 6 H2O', 'éthane', ['dioxyde de carbone', 'eau']),
    R('fe', '3 Fe + 2 O2 -> Fe3O4', 'fer', ['oxyde de fer'])
  ];
  function reaction(k) { return REACTIONS.filter(function (r) { return r.k === k; })[0]; }
  function ctxOf(r) {
    var p = r.subs.filter(function (s) { return s.type === 'produit'; }).map(function (s) { return s.name; });
    return 'La combustion du <b>' + r.fuel + '</b>' + (r.note && r.k !== 'co' ? ' (' + r.note + ')' : '') + ' dans le dioxygène produit ' +
      p.map(function (n, i) { return (i ? ' et ' : '') + (/^[aeiouyéèh]/i.test(n) ? 'de l\'' : 'du ') + n; }).join('') +
      (r.k === 'co' ? ', ' + r.note : '') + '.';
  }
  CB.REACTIONS = REACTIONS;

  /* =====================================================================
     UNE ÉQUATION DE COMBUSTION (étiquettes, coefficients, « Allumer le feu ! »)
     o : { coefs: 'hidden' | 'edit' | 'fixed', chips: 'after' | 'live' | 'none', fire: true/false, needBalance, tagsPlaced, ghost,
           ctx, score: { c, t } ou null, onTags, onBadTag, onReact, onFizz }
     ===================================================================== */
  var PAD = 3, BASE_FONT = 28, MIN_FONT = 10;
  var FLAME = '<svg viewBox="0 0 60 80" aria-hidden="true"><path d="M30 2c12 16 24 28 24 46a24 24 0 0 1-48 0c0-12 7-20 13-26 1 9 4 14 9 15-3-13 0-25 2-35z" fill="#FF8A2A"/>' +
    '<path d="M30 36c8 9 12 15 12 23a12 12 0 0 1-24 0c0-7 5-14 12-23z" fill="#FFD25A"/><path d="M30 54c4 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z" fill="#FFF6D8"/></svg>';
  var instances = [];
  CB.CEq = function (box) {
    box.innerHTML = '<p class="cbq-ctx"></p>' +
      '<div class="bal-scene cbq-scene"><div class="bal-row"></div><div class="bal-chips"></div><div class="cbq-flame">' + FLAME + '</div></div>' +
      '<div class="cbq-pool"></div>' +
      '<div class="bal-equation bal-equation--fit cbq-eq"><div class="bal-eq-inner"></div></div>' +
      '<p class="mv-msg cb-msg cbq-msg" aria-live="polite"></p>' +
      '<div class="ex-actions cbq-actions"><span class="cbq-score" hidden></span><button type="button" class="btn-primary cbq-fire" hidden>Allumer le feu !</button>' +
        '<button type="button" class="btn-secondary cbq-next" hidden></button></div>';
    var q = function (s) { return box.querySelector(s); };
    var el = { ctx: q('.cbq-ctx'), scene: q('.cbq-scene'), row: q('.bal-row'), chips: q('.bal-chips'), flame: q('.cbq-flame'), pool: q('.cbq-pool'), eq: q('.cbq-eq'),
      inner: q('.bal-eq-inner'), msg: q('.cbq-msg'), score: q('.cbq-score'), fire: q('.cbq-fire'), next: q('.cbq-next') };
    var Rx = null, o = {}, subs = [], groups = [], inputs = [], raw = [], tags = {}, reacted = false, fizzled = false, busy = false, chipsOn = false, nextFn = null, drag = null, sel = null, gen = 0;

    function coefOf(i) { return o.coefs === 'hidden' ? 1 : o.coefs === 'fixed' ? subs[i].c : raw[i] === '' ? 1 : parseInt(raw[i], 10); }
    function msg(h, k) { K.say(el.msg, h, k); el.msg.classList.add('cbq-msg'); }
    function totals() {
      var left = {}, right = {}, order = [];
      subs.forEach(function (s, i) {
        var side = s.type === 'reactif' ? left : right;
        Object.keys(s.counts).forEach(function (sym) {
          if (order.indexOf(sym) === -1) order.push(sym);
          side[sym] = (side[sym] || 0) + s.counts[sym] * coefOf(i);
        });
      });
      return { left: left, right: right, order: order };
    }
    function balanced() { var t = totals(); return t.order.every(function (s) { return (t.left[s] || 0) === (t.right[s] || 0); }); }
    function correct() { return subs.every(function (s, i) { return coefOf(i) === s.c; }); }
    function bothTags() { return tags.fuel !== null && tags.oxy !== null; }

    function build() {
      el.row.innerHTML = ''; el.inner.innerHTML = ''; groups = []; inputs = [];
      subs.forEach(function (s, i) {
        if (i > 0) {
          var glyph = s.type !== subs[i - 1].type ? '\u2192' : '+';
          var rs = document.createElement('span'); rs.className = 'bal-sign' + (glyph === '+' ? '' : ' cbq-arrow'); rs.textContent = glyph; el.row.appendChild(rs);
          var es = document.createElement('span'); es.className = 'bal-eqsign'; es.textContent = glyph; el.inner.appendChild(es);
        }
        var g = document.createElement('div');
        g.className = 'bal-group' + (s.type === 'produit' && o.ghost !== false ? ' cbq-ghost' : '');
        el.row.appendChild(g);
        groups.push({ el: g, cells: [] });
        var term = document.createElement('span'); term.className = 'bal-term cbq-term';
        var top = document.createElement('span'); top.className = 'cbq-top';
        var inp = document.createElement('input');
        inp.type = 'text'; inp.className = 'bal-coef'; inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('autocomplete', 'off');
        inp.setAttribute('aria-label', 'Coefficient devant ' + s.f);
        if (o.coefs === 'hidden') inp.hidden = true;
        if (o.coefs === 'fixed') { inp.readOnly = true; inp.value = s.c === 1 ? '' : String(s.c); inp.classList.add('cbq-coef--fixed'); if (s.c === 1) inp.hidden = true; }
        inp.addEventListener('focus', function () { inp.select(); });
        inp.addEventListener('input', function () { onCoef(i, inp); });
        top.appendChild(inp); inputs.push(inp);
        var f = document.createElement('span'); f.className = 'bal-formula'; f.textContent = K.sub(s.f); top.appendChild(f);
        term.appendChild(top);
        var slot = document.createElement('span');
        slot.className = 'cbq-slot' + (s.type === 'reactif' ? '' : ' cbq-slot--none');
        if (s.type === 'reactif') slot.setAttribute('data-i', i);
        term.appendChild(slot);
        el.inner.appendChild(term);
      });
      el.pool.innerHTML = '<span class="cbq-pool__h">Étiquettes :</span><span class="cbq-tag cbq-tag--fuel" data-tag="fuel">combustible</span><span class="cbq-tag cbq-tag--oxy" data-tag="oxy">comburant</span>';
    }
    function onCoef(i, input) {
      if (reacted || busy || o.coefs !== 'edit') { input.value = raw[i]; return; }
      raw[i] = input.value.replace(/[^1-9]/g, '').slice(-1);
      input.value = raw[i];
      input.classList.remove('bal-coef--ok', 'bal-coef--bad');
      render();
      update();
    }
    function makeCell(i) {
      var cell = document.createElement('div'); cell.className = 'bal-cell bal-pop';
      var mol = document.createElement('div'); mol.className = 'bal-free'; cell.appendChild(mol);
      groups[i].el.appendChild(cell);
      var b = window.MoleculeBuilder.create(mol);
      subs[i].symbols.forEach(function (sym) { b.addSymbol(sym); });
      if (!subs[i].box) {
        var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        b.getPlacedAtoms().forEach(function (a) { x0 = Math.min(x0, a.x - a.radius); y0 = Math.min(y0, a.y - a.radius); x1 = Math.max(x1, a.x + a.radius); y1 = Math.max(y1, a.y + a.radius); });
        subs[i].box = { x: x0 - PAD, y: y0 - PAD, w: (x1 - x0) + 2 * PAD, h: (y1 - y0) + 2 * PAD };
      }
      cell.addEventListener('animationend', function () { cell.classList.remove('bal-pop'); });
      return cell;
    }
    function layoutGroup(i) {
      var g = groups[i], n = g.cells.length, bx = subs[i].box;
      if (!n || !bx) return;
      var W = g.el.clientWidth, H = g.el.clientHeight, best = { s: 0, c: 1 };
      for (var c = 1; c <= n; c++) { var r = Math.ceil(n / c), s = Math.min(1, W / (c * bx.w), H / (r * bx.h)); if (s > best.s) best = { s: s, c: c }; }
      var cw = bx.w * best.s, ch = bx.h * best.s;
      g.el.style.gridTemplateColumns = 'repeat(' + best.c + ', ' + cw + 'px)';
      g.el.style.gridAutoRows = ch + 'px';
      g.cells.forEach(function (cell) { cell.style.width = cw + 'px'; cell.style.height = ch + 'px'; cell.firstChild.style.transform = 'scale(' + best.s + ') translate(' + (-bx.x) + 'px,' + (-bx.y) + 'px)'; });
    }
    function layout() {
      if (!groups.length || !box.offsetParent) return;
      groups.forEach(function (g, i) { if (subs[i].box) g.el.style.flex = Math.max(subs[i].box.w, 40) + ' 1 0'; });
      groups.forEach(function (g, i) { layoutGroup(i); });
    }
    function render() {
      subs.forEach(function (s, i) {
        var g = groups[i], n = coefOf(i);
        while (g.cells.length > n) g.el.removeChild(g.cells.pop());
        while (g.cells.length < n) g.cells.push(makeCell(i));
      });
      layout();
      chips();
    }
    function chips() {
      if (!chipsOn) { el.chips.innerHTML = ''; return; }
      var t = totals();
      el.chips.innerHTML = t.order.map(function (sym) {
        var l = t.left[sym] || 0, r = t.right[sym] || 0, ok = l === r;
        return '<span class="bal-chip bal-chip--' + (ok ? 'ok' : 'bad') + '">' + sym + ' : ' + l + ' \u2192 ' + r + ' ' + (ok ? '\u2713' : '\u2717') + '</span>';
      }).join('');
    }
    function fitEq() {
      var outer = el.eq, inner = el.inner;
      if (!outer.clientWidth) return;
      var cs = window.getComputedStyle(outer), avail = outer.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), size = BASE_FONT;
      for (var k = 0; k < 3; k++) {
        outer.style.fontSize = size + 'px';
        var w = inner.getBoundingClientRect().width;
        if (!w || w <= avail) return;
        size = Math.max(MIN_FONT, size * (avail / w) * 0.985);
      }
    }
    // Bouton « Allumer le feu ! » : visible une fois les étiquettes placées ; en leçon (needBalance), grisé tant que l'équation n'est pas juste
    function update() {
      var show = o.fire && bothTags() && !reacted;
      el.fire.hidden = !show;
      if (!show) return;
      var ok = correct();
      el.fire.disabled = busy || (o.needBalance && !ok);
      if (o.needBalance && !busy) {
        if (ok) msg('L\'équation est équilibrée : tu peux allumer le feu !', 'ok');
        else if (balanced()) msg('Les atomes sont bien équilibrés, mais utilise les plus petits coefficients possibles.', 'bad');
        else msg('');
      }
    }

    /* ----- Étiquettes : glisser, ou toucher l'étiquette puis la case sous le réactif ----- */
    function selTag(t) { if (sel) sel.classList.remove('cbq-tag--sel'); sel = t; if (sel) sel.classList.add('cbq-tag--sel'); }
    // la case vide que l'étiquette glissée chevauche le plus (r : rectangle de l'étiquette)
    function slotOver(r) {
      var best = null, ba = 0;
      box.querySelectorAll('.cbq-slot[data-i]').forEach(function (sl) {
        if (sl.firstChild) return;
        var q = sl.getBoundingClientRect(), m = 6;
        var w = Math.min(r.right, q.right + m) - Math.max(r.left, q.left - m), h = Math.min(r.bottom, q.bottom + m) - Math.max(r.top, q.top - m);
        if (w > 0 && h > 0 && w * h > ba) { ba = w * h; best = sl; }
      });
      return best;
    }
    // poser une étiquette dans sa case ; dans la réserve, sa place reste vide (l'autre étiquette ne bouge pas)
    function seat(t, slot, k, i) {
      if (t.parentNode === el.pool) { var ph = t.cloneNode(true); ph.classList.remove('cbq-tag--sel'); ph.classList.add('cbq-tag--ph'); ph.removeAttribute('data-tag'); el.pool.insertBefore(ph, t); }
      t.classList.add('cbq-tag--on'); slot.appendChild(t); tags[k] = i;
    }
    function place(tag, slot) {
      var k = tag.getAttribute('data-tag'), i = +slot.getAttribute('data-i'), s = subs[i];
      selTag(null);
      if (slot.firstChild) return;
      if (s.role === k) {
        seat(tag, slot, k, i);
        msg(k === 'fuel' ? 'Oui : ' + le(s.name) + ' est le <b>combustible</b>, la matière qui brûle.' : 'Oui : le dioxygène est le <b>comburant</b>, il permet au combustible de brûler.', 'ok');
        fitEq();
        if (bothTags()) {
          if (o.onTags) o.onTags();
          if (o.chips === 'live') { chipsOn = true; chips(); }
        }
        update();
      } else {
        K.shake(tag);
        msg(k === 'fuel' ? 'Non : le dioxygène ne brûle pas, il permet au combustible de brûler : c\'est le <b>comburant</b>.' :
          'Non : ' + le(s.name) + ' est la matière qui brûle : c\'est le <b>combustible</b>.', 'bad');
        if (o.onBadTag) o.onBadTag();
      }
    }
    function tdown(e) {
      var t = e.target.closest('.cbq-tag:not(.cbq-tag--on):not(.cbq-tag--ph)');
      if (!t || busy) return;
      e.preventDefault();
      var r = t.getBoundingClientRect();
      drag = { t: t, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moving: false, ph: null, id: e.pointerId };
      document.addEventListener('pointermove', tmove);
      document.addEventListener('pointerup', tup);
      document.addEventListener('pointercancel', tup);
    }
    function tmove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moving) {
        if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 6) return;
        drag.moving = true; selTag(null);
        var r = drag.t.getBoundingClientRect();
        drag.ph = document.createElement('span'); drag.ph.className = 'cbq-tag cbq-tag--ph'; drag.ph.style.width = r.width + 'px';
        drag.t.parentNode.insertBefore(drag.ph, drag.t);
        drag.t.classList.add('cbq-tag--drag'); document.body.appendChild(drag.t);
      }
      drag.t.style.left = (e.clientX - drag.dx) + 'px'; drag.t.style.top = (e.clientY - drag.dy) + 'px';
      var s = slotOver(drag.t.getBoundingClientRect());
      box.querySelectorAll('.cbq-slot').forEach(function (x) { x.classList.toggle('cbq-slot--over', x === s); });
    }
    function tup(e) {
      if (!drag || e.pointerId !== drag.id) return;
      document.removeEventListener('pointermove', tmove);
      document.removeEventListener('pointerup', tup);
      document.removeEventListener('pointercancel', tup);
      var d = drag; drag = null;
      box.querySelectorAll('.cbq-slot').forEach(function (x) { x.classList.remove('cbq-slot--over'); });
      if (!d.moving) { selTag(sel === d.t ? null : d.t); return; }
      d.t.style.left = (e.clientX - d.dx) + 'px'; d.t.style.top = (e.clientY - d.dy) + 'px';
      var s = slotOver(d.t.getBoundingClientRect());
      d.t.classList.remove('cbq-tag--drag'); d.t.style.left = d.t.style.top = '';
      d.ph.parentNode.insertBefore(d.t, d.ph); d.ph.parentNode.removeChild(d.ph);
      if (s) place(d.t, s);
    }
    el.pool.addEventListener('pointerdown', tdown);
    el.inner.addEventListener('click', function (e) {
      if (!sel) return;
      var term = e.target.closest('.cbq-term'), s = term && term.querySelector('.cbq-slot[data-i]');
      if (s) place(sel, s);
    });

    /* ----- Allumer le feu ----- */
    function fire() {
      if (busy || reacted || !bothTags()) return;
      var ok = correct(), my = gen;
      busy = true; update();
      var arrow = el.row.querySelector('.cbq-arrow').getBoundingClientRect(), sr = el.scene.getBoundingClientRect();
      var ax = arrow.left + arrow.width / 2, ay = arrow.top + arrow.height / 2;
      var cells = [];
      subs.forEach(function (s, i) { if (s.type === 'reactif') groups[i].cells.forEach(function (c) { c.classList.remove('bal-pop'); cells.push(c); }); });
      cells.forEach(function (c) {
        var r = c.getBoundingClientRect(), dx = ax - (r.left + r.width / 2), dy = ay - (r.top + r.height / 2);
        c.style.transition = ok ? 'transform .8s ease-in, opacity .8s ease-in' : 'transform .55s ease-in-out';
        c.style.transform = ok ? 'translate(' + dx + 'px,' + dy + 'px) scale(.35)' : 'translate(' + dx * 0.45 + 'px,' + dy * 0.45 + 'px)';
        if (ok) c.style.opacity = '0';
      });
      if (ok) {
        el.flame.style.left = (ax - sr.left) + 'px'; el.flame.style.top = (ay - sr.top) + 'px';
        setTimeout(function () { if (my === gen) el.flame.classList.add('on'); }, 650);
        setTimeout(function () {
          if (my !== gen) return;
          el.flame.classList.remove('on');
          subs.forEach(function (s, i) {
            if (s.type !== 'produit') return;
            groups[i].el.classList.remove('cbq-ghost');
            groups[i].cells.forEach(function (c) { c.classList.remove('bal-pop'); void c.offsetWidth; c.classList.add('bal-pop'); });
          });
          inputs.forEach(function (inp) { if (o.coefs === 'edit') { inp.readOnly = true; inp.classList.add('bal-coef--ok'); } });
          reacted = true; busy = false;
          if (o.chips !== 'none') { chipsOn = true; chips(); }
          update();
          if (o.score && !o.failed) { o.score.c++; o.score.t++; }
          showScore();
          if (o.onReact) o.onReact();
          K.confetti(el.fire.hidden ? el.next : el.fire);
        }, 1500);
      } else {
        setTimeout(function () { if (my === gen) cells.forEach(function (c) { c.style.transform = ''; }); }, 600);
        setTimeout(function () {
          if (my !== gen) return;
          cells.forEach(function (c) { c.style.transition = ''; });
          busy = false; fizzled = true;
          if (o.chips !== 'none') { chipsOn = true; chips(); }
          if (o.coefs === 'edit') inputs.forEach(function (inp, i) { inp.classList.remove('bal-coef--ok', 'bal-coef--bad'); inp.classList.add(coefOf(i) === subs[i].c ? 'bal-coef--ok' : 'bal-coef--bad'); });
          if (o.score && !o.failed) { o.failed = true; o.score.t++; }
          showScore();
          update();
          if (o.onFizz) o.onFizz(balanced());
        }, 1200);
      }
    }
    el.fire.addEventListener('click', fire);
    el.next.addEventListener('click', function () { if (nextFn && !busy) nextFn(); });
    function showScore() { el.score.hidden = !o.score; if (o.score) el.score.textContent = 'Score : ' + o.score.c + ' / ' + o.score.t; }

    var api = {
      load: function (rx, opts) {
        gen++;
        Rx = rx; o = opts || {}; reacted = false; fizzled = false; busy = false; tags = { fuel: null, oxy: null }; nextFn = null; selTag(null);
        var re = rx.subs.filter(function (s) { return s.type === 'reactif'; }), pr = rx.subs.filter(function (s) { return s.type === 'produit'; });
        if (o.shuffle !== false && K.rnd(2)) re = re.slice().reverse();
        subs = re.concat(pr).map(function (s) { var cn = parse(s.f), sy = []; Object.keys(cn).forEach(function (k) { for (var j = 0; j < cn[k]; j++) sy.push(k); }); return { f: s.f, c: s.c, type: s.type, role: s.role, name: s.name, counts: cn, symbols: sy, box: null }; });
        raw = subs.map(function () { return ''; });
        chipsOn = o.chips === 'live' && !!o.tagsPlaced;
        el.ctx.innerHTML = o.ctx || ctxOf(rx);
        el.flame.classList.remove('on');
        el.next.hidden = true;
        msg('');
        build();
        if (o.tagsPlaced) {
          ['fuel', 'oxy'].forEach(function (k) {
            var i = -1; subs.forEach(function (s, j) { if (s.role === k) i = j; });
            var t = el.pool.querySelector('[data-tag="' + k + '"]'), slot = el.inner.querySelector('.cbq-slot[data-i="' + i + '"]');
            seat(t, slot, k, i);
          });
        }
        render();
        fitEq(); layout();
        showScore();
        update();
        instances.indexOf(api) < 0 && instances.push(api);
        // écran pas encore affiché (entraînement ouvert directement) : mise en page dès qu'il est visible
        var tries = 0, my = gen;
        (function wait() { if (my !== gen) return; if (box.offsetParent) { fitEq(); layout(); } else if (tries++ < 120) requestAnimationFrame(wait); })();
      },
      next: function (label, fn) { nextFn = fn; el.next.textContent = label; el.next.hidden = !fn; },
      reveal: function () {                                     // la solution, puis la combustion
        subs.forEach(function (s, i) { raw[i] = s.c === 1 ? '' : String(s.c); inputs[i].value = raw[i]; inputs[i].classList.remove('bal-coef--bad'); });
        if (!bothTags()) ['fuel', 'oxy'].forEach(function (k) {
          if (tags[k] !== null) return;
          var i = -1; subs.forEach(function (s, j) { if (s.role === k) i = j; });
          var t = el.pool.querySelector('[data-tag="' + k + '"]'), slot = el.inner.querySelector('.cbq-slot[data-i="' + i + '"]');
          seat(t, slot, k, i);
        });
        render(); fitEq();
        fire();
      },
      say: msg,
      layout: function () { fitEq(); layout(); },
      stop: function () { gen++; busy = false; },
      state: function () { return { labels: bothTags(), reacted: reacted, fizzled: fizzled, balanced: subs.length ? balanced() : false, correct: subs.length ? correct() : false, k: Rx && Rx.k }; }
    };
    return api;
  };
  window.addEventListener('resize', function () { instances.forEach(function (x) { x.layout(); }); });

  /* =====================================================================
     UN CALCUL DE MASSE (équation en mots, masses entières, une case sous chaque substance)
     ===================================================================== */
  var KS = [0.25, 0.5, 1, 1.5, 2, 3];
  function massProblem(o) {
    o = o || {};
    var pool = REACTIONS.filter(function (r) { return !o.single || r.subs.length === 3; });
    var r = K.pick(pool), ks = KS.filter(function (k) { return r.subs.every(function (s) { return Math.abs(s.mass * k - Math.round(s.mass * k)) < 1e-9; }) && r.subs.every(function (s) { return s.mass * k <= 400; }); });
    var k = K.pick(ks.length ? ks : [1]);
    var m = r.subs.map(function (s) { return Math.round(s.mass * k); });
    var ask = o.single ? r.subs.length - 1 : K.rnd(r.subs.length);
    return { r: r, m: m, ask: ask, text: massText(r, m, ask) };
  }
  function verb(x) { return x < 2 ? 'réagit' : 'réagissent'; }
  function massText(r, m, ask) {
    var S = r.subs, re = [], pr = [];
    S.forEach(function (s, i) { (s.type === 'reactif' ? re : pr).push(i); });
    var fuel = re.filter(function (i) { return S[i].role === 'fuel'; })[0], oxy = re.filter(function (i) { return S[i].role === 'oxy'; })[0];
    function g(i) { return m[i] + ' g ' + de(S[i].name); }
    function list(ix) { return ix.map(function (i, j) { return (j ? (j === ix.length - 1 ? ' et ' : ', ') : '') + g(i); }).join(''); }
    if (S[ask].type === 'produit') {
      var others = pr.filter(function (i) { return i !== ask; });
      return g(fuel) + ' ' + verb(m[fuel]) + ' entièrement avec ' + g(oxy) + '.' + (others.length ? ' Il se forme ' + list(others) + '.' : '') +
        ' Quelle masse ' + de(S[ask].name) + ' se forme ?';
    }
    if (ask === fuel) return cap(le(S[fuel].name)) + ' réagit entièrement avec ' + g(oxy) + ' : il se forme ' + list(pr) + '. Quelle masse ' + de(S[fuel].name) + ' a brûlé ?';
    return g(fuel) + ' ' + verb(m[fuel]) + ' entièrement avec du dioxygène : il se forme ' + list(pr) + '. Quelle masse de dioxygène a été consommée ?';
  }
  CB.MassQ = function (box) {
    box.innerHTML = '<p class="cbm-q"></p><div class="cbm-eq"></div><p class="mv-msg cb-msg cbm-msg" aria-live="polite"></p>' +
      '<div class="ex-actions cbm-actions"><span class="cbq-score cbm-score" hidden></span><button type="button" class="btn-primary cbm-check">Vérifier</button>' +
      '<button type="button" class="btn-secondary cbm-next" hidden></button></div>';
    var q = function (s) { return box.querySelector(s); };
    var el = { q: q('.cbm-q'), eq: q('.cbm-eq'), msg: q('.cbm-msg'), score: q('.cbm-score'), check: q('.cbm-check'), next: q('.cbm-next') };
    var P = null, h = {}, solved = false, failed = false, nextFn = null;
    function msg(t, k) { K.say(el.msg, t, k); el.msg.classList.add('cbm-msg'); }
    function input() { return el.eq.querySelector('input.cbm-ask'); }
    function showScore() { el.score.hidden = !h.score; if (h.score) el.score.textContent = 'Score : ' + h.score.c + ' / ' + h.score.t; }
    function check() {
      if (solved || !P) return;
      var inp = input(), v = inp.value.replace(/\s/g, '').replace(',', '.');
      if (!/^\d+([.]\d+)?$/.test(v)) { msg('Écris un nombre dans la case vide (en grammes).', 'bad'); return; }
      var x = parseFloat(v), want = P.m[P.ask], S = P.r.subs, ask = S[P.ask];
      if (x === want) {
        solved = true; inp.readOnly = true; inp.classList.add('cbm-in--ok'); inp.classList.remove('cbm-in--bad');
        el.check.hidden = true;
        if (h.score && !failed) { h.score.c++; h.score.t++; }
        showScore();
        msg('Bravo ! La masse se conserve : masse des réactifs = masse des produits.', 'ok');
        K.confetti(inp);
        if (h.onSolved) h.onSolved();
        return;
      }
      inp.classList.add('cbm-in--bad');
      var known = 0; S.forEach(function (s, i) { if (i !== P.ask) known += P.m[i]; });
      var reac = 0; S.forEach(function (s, i) { if (s.type === 'reactif' && i !== P.ask) reac += P.m[i]; });
      var t;
      if (x === known && (ask.type === 'reactif' || S.filter(function (s) { return s.type === 'produit'; }).length > 1)) t = 'Attention, tu as additionné toutes les masses ! La masse des réactifs est égale à la masse des produits : ici, il faut <b>soustraire</b>.';
      else if (ask.type === 'produit' && S.length === 3 && x === Math.abs(P.m[0] - P.m[1])) t = 'Attention, tu as soustrait ! La masse du produit formé est égale à la <b>somme</b> des masses des réactifs.';
      else t = 'Ce n\'est pas ça. Pendant la combustion, la masse se conserve : la masse des réactifs est égale à la masse des produits.';
      if (h.score && !failed) h.score.t++;
      failed = true;
      showScore();
      msg(t, 'bad');
      if (h.onFail) h.onFail();
      if (h.reveal) api.next('Voir la réponse', function () {
        inp.value = want; inp.readOnly = true; inp.classList.remove('cbm-in--bad'); inp.classList.add('cbm-in--ok'); solved = true; el.check.hidden = true;
        msg('La réponse : ' + want + ' g ' + de(ask.name) + '.', 'ok');
        api.next(h.nextLabel || 'Question suivante', h.onNext);
      });
    }
    el.check.addEventListener('click', check);
    el.eq.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
    el.next.addEventListener('click', function () { if (nextFn) nextFn(); });
    var api = {
      load: function (p, hooks) {
        P = p; h = hooks || {}; solved = false; failed = false; nextFn = null;
        el.q.innerHTML = p.text;
        var S = p.r.subs;
        function sp(s, i) {
          var ask = i === p.ask;
          return '<label class="cbm-sp' + (ask ? ' cbm-sp--ask' : '') + '"><span class="cbm-n">' + s.name + '</span><span class="cbm-box"><input type="text" inputmode="decimal" autocomplete="off" class="cbm-in' + (ask ? ' cbm-ask' : '') + '"' +
            (ask ? '' : ' value="' + p.m[i] + '" readonly tabindex="-1"') + ' aria-label="Masse ' + de(s.name) + ' (g)"><span class="cbm-u">g</span></span></label>';
        }
        function zone(type, title) {
          var h = [];
          S.forEach(function (s, i) { if (s.type === type) h.push(sp(s, i)); });
          return '<div class="cbm-zone cbm-zone--' + type + '"><p class="cbm-zt">' + title + '</p><div class="cbm-row">' + h.join('<span class="cbm-op">+</span>') + '</div></div>';
        }
        el.eq.innerHTML = zone('reactif', 'Réactifs') +
          '<div class="cbm-down" aria-hidden="true"><svg viewBox="0 0 40 46"><path d="M20 2v30" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M5 26l15 17 15-17z" fill="currentColor"/></svg></div>' +
          zone('produit', 'Produits');
        el.check.hidden = false; el.next.hidden = true;
        msg('');
        showScore();
      },
      next: function (label, fn) { nextFn = fn; el.next.textContent = label; el.next.hidden = !fn; },
      state: function () { return { solved: solved, failed: failed }; }
    };
    return api;
  };

  /* =====================================================================
     LEÇON 2 : L'ÉQUATION D'UNE COMBUSTION (écran screen-cb2)
     ===================================================================== */
  CB.L2 = (function () {
    var eq = null, score = null, last = null;
    function E() { if (!eq) eq = CB.CEq($('cb2-eq')); return eq; }
    function step1() {
      E().load(reaction('c'), { coefs: 'hidden', chips: 'after', fire: true, ctx: 'Le <b>carbone</b> (le charbon de bois en contient beaucoup) est le <b>combustible</b> ; le <b>dioxygène</b> de l\'air est le <b>comburant</b>. Leur combustion produit du dioxyde de carbone.',
        onReact: function () { eq.say('Les réactifs ont réagi : ils ont formé le produit, le dioxyde de carbone.', 'ok'); } });
    }
    function step2() {
      E().load(reaction('ch4'), { coefs: 'hidden', chips: 'after', fire: true, ctx: 'Le <b>méthane</b> (le gaz naturel) est le <b>combustible</b> ; le <b>dioxygène</b> est le <b>comburant</b>. Leur combustion produit du dioxyde de carbone et de l\'eau.',
        onFizz: function () { eq.say('Rien ne se passe : l\'équation n\'est pas équilibrée ! Regarde les pastilles : il n\'y a pas autant d\'atomes de chaque sorte avant et après la flèche.', 'bad'); } });
    }
    function step3() {
      E().load(reaction('ch4'), { coefs: 'edit', chips: 'live', fire: true, needBalance: true, tagsPlaced: true, shuffle: false,
        onReact: function () { eq.say('La combustion du méthane a eu lieu : CH₄ + 2 O₂ → CO₂ + 2 H₂O.', 'ok'); } });
    }
    function drill() {
      score = { c: 0, t: 0 };
      one();
    }
    function one() {
      var pool = REACTIONS.filter(function (r) { return r.k !== last; }), r = K.pick(pool);
      last = r.k;
      var o = { coefs: 'edit', chips: 'live', fire: true, score: score };
      o.onReact = function () { eq.say(o.revealed ? 'Voici l\'équation équilibrée.' : 'Bravo, l\'équation est équilibrée : la combustion a lieu !', 'ok'); eq.next('Équation suivante', one); };
      o.onFizz = function (bal) {
        eq.say(bal ? 'Le feu ne prend pas : les atomes sont bien équilibrés, mais utilise les plus petits coefficients possibles.' :
          'Le feu ne prend pas : l\'équation n\'est pas équilibrée. Corrige les coefficients et rallume le feu.', 'bad');
        eq.next('Voir la solution', function () { o.revealed = true; eq.next('', null); eq.reveal(); });
      };
      E().load(r, o);
    }
    // Challenge : placer les étiquettes sur une équation équilibrée
    function tags(h) {
      E().load(K.pick(REACTIONS), { coefs: 'fixed', chips: 'none', fire: false, ghost: false,
        onTags: function () { eq.say('Bravo !', 'ok'); h.onSolved(); }, onBadTag: h.onFail });
    }
    return {
      start: function () { E(); }, step1: step1, step2: step2, step3: step3, drill: drill, tags: tags,
      quit: function () { if (eq) eq.stop(); },
      state: function () { return E().state(); }
    };
  })();

  /* =====================================================================
     LEÇON 3 : LA CONSERVATION DE LA MASSE (écran screen-cb3)
     Vues : la scène (balance), l'équation du fer, un calcul de masse.
     ===================================================================== */
  CB.L3 = (function () {
    var eq = null, mq = null, score = null, v = 'scene';
    function view(x) { v = x; $('cb3-host').setAttribute('data-view', x); }
    function E() { if (!eq) eq = CB.CEq($('cb3-eq')); return eq; }
    function Q() { if (!mq) mq = CB.MassQ($('cb3-mass')); return mq; }
    function step4() {
      view('eq');
      E().load(reaction('fe'), { coefs: 'edit', chips: 'live', fire: true, ctx: 'Le <b>fer</b> brûle dans le <b>dioxygène</b> et forme de l\'<b>oxyde de fer</b> Fe₃O₄ (les atomes de fer sont en gris).',
        onReact: function () { eq.say('Il y a autant d\'atomes de chaque sorte avant et après la combustion : ils se sont seulement <b>réarrangés</b>.', 'ok'); },
        onFizz: function (bal) { eq.say(bal ? 'Le feu ne prend pas : utilise les plus petits coefficients possibles.' : 'Le feu ne prend pas : l\'équation n\'est pas équilibrée. Corrige les coefficients et rallume le feu.', 'bad'); } });
    }
    function step6() { view('mass'); Q().load(massProblem({ single: true }), {}); }
    function drill() { score = { c: 0, t: 0 }; view('mass'); one(); }
    function one() {
      var hooks = { score: score, reveal: true, onNext: one };
      hooks.onSolved = function () { mq.next('Question suivante', one); };
      Q().load(massProblem(), hooks);
    }
    function massChal(h) { view('mass'); Q().load(massProblem(), { onSolved: h.onSolved, onFail: h.onFail }); }
    return {
      start: function () { view('scene'); CB.MS.candle(); },
      step1: function () { view('scene'); CB.MS.candle(); },
      step2: function () { view('scene'); CB.MS.iron(); },
      step3: function () { view('scene'); CB.MS.closed(); },
      step4: step4,
      step5: function () { view('scene'); CB.MS.gauges(); },
      step6: step6, drill: drill, massChal: massChal,
      quit: function () { if (eq) eq.stop(); },
      state: function () { return { view: v, ms: CB.MS.state(), eq: eq ? eq.state() : {}, mass: mq ? mq.state() : {} }; }
    };
  })();

  /* =====================================================================
     Fiches « À retenir »
     ===================================================================== */
  var C = CB.TRI_COL;
  CB.memo = {
    tri: function () {
      return '<div class="cb-memo-tri">' + CB.triSVG() + '</div>' +
        '<p><b style="color:' + C.fuel + '">Le combustible</b> : une matière capable de brûler (bois, papier, alcool…).</p>' +
        '<p><b style="color:' + C.oxy + '">Le comburant</b> : il permet au combustible de brûler. C\'est souvent le <b>dioxygène</b> de l\'air.</p>' +
        '<p><b style="color:' + C.heat + '">La chaleur</b> : une source de chaleur (étincelle, flamme…) démarre la combustion.</p>';
    },
    fight: function () {
      return '<table class="cb-memo-table"><tr><td><b style="color:' + C.heat + '">Chaleur</b></td><td>L\'extincteur à eau, l\'eau des pompiers refroidissent le feu.</td></tr>' +
        '<tr><td><b style="color:' + C.oxy + '">Comburant</b></td><td>La couverture anti-feu étouffe le feu : il n\'a plus de dioxygène.</td></tr>' +
        '<tr><td><b style="color:' + C.fuel + '">Combustible</b></td><td>La tranchée pare-feu : on coupe les arbres devant un feu de forêt. On ferme le robinet du gaz.</td></tr></table>';
    },
    air: function () {
      function pic(fn) {
        var cv = document.createElement('canvas'), s = 2; cv.width = 260 * s; cv.height = 250 * s;
        var c = cv.getContext('2d'); c.scale(s, s); fn(c, 130, 240); return cv.toDataURL('image/png');
      }
      function arrow(c, x1, y1, x2, y2, col, w) {
        var a = Math.atan2(y2 - y1, x2 - x1), hl = w * 2.4;
        c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - Math.cos(a) * hl * 0.6, y2 - Math.sin(a) * hl * 0.6); c.stroke();
        c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - Math.cos(a - 0.45) * hl, y2 - Math.sin(a - 0.45) * hl); c.lineTo(x2 - Math.cos(a + 0.45) * hl, y2 - Math.sin(a + 0.45) * hl); c.closePath(); c.fill();
      }
      function bigArrow(c, x, up, col) {                       // au-dessus de la balance (bas de la flèche à 70 unités du sol)
        var y0 = up ? 170 : 92, y1 = up ? 92 : 170;
        arrow(c, x, y0, x, y1, col, 9);
        K.txt(c, 'masse', x, 76, 13, col, 'center', 900);
      }
      var candle = pic(function (c, X, F) {
        var top = K.drawCandle(c, X + 18, K.drawScale(c, X, F, 84.6), 16);
        K.candleFlame(c, top.x, top.y, 1.1, 0.4);
        [-16, 14].forEach(function (d, j) {
          c.save(); c.strokeStyle = 'rgba(120,128,138,.75)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath();
          for (var y = 0; y <= 34; y += 4) { var px = top.x + d + Math.sin(y / 7 + j) * 4, py = top.y - 52 - y; if (y) c.lineTo(px, py); else c.moveTo(px, py); }
          c.stroke(); c.restore();
          arrow(c, top.x + d + Math.sin(34 / 7 + j) * 4, top.y - 84, top.x + d + Math.sin(34 / 7 + j) * 4, top.y - 100, 'rgba(120,128,138,.85)', 3);
        });
        K.txt(c, 'gaz', top.x + 44, top.y - 84, 14, '#6B7480', 'center', 900);
        bigArrow(c, 30, false, '#D9473C');
      });
      var iron = pic(function (c, X, F) {
        var w = K.drawWool(c, X + 14, K.drawScale(c, X, F, 74.2), 0.45, true, 0.3, 150);
        K.glow(c, w.x, w.y + 6, 40, 0.4);
        [-38, 0, 38].forEach(function (d) { arrow(c, w.cx + d * 1.2, w.cy - 92, w.cx + d * 0.7, w.cy - 40, '#2F86D0', 3.5); });
        K.txt(c, 'O', w.cx + 70, w.cy - 82, 15, '#2F86D0', 'center', 900); K.txt(c, '2', w.cx + 79, w.cy - 77, 10, '#2F86D0', 'center', 900);
        bigArrow(c, 30, true, '#2E9B5A');
      });
      return '<div class="cb-memo-air"><figure><img src="' + candle + '" alt=""><figcaption>La masse de la bougie <b>diminue</b></figcaption></figure>' +
        '<figure><img src="' + iron + '" alt=""><figcaption>La masse de la paille de fer <b>augmente</b></figcaption></figure></div>';
    },
    eq: function () {
      return '<p class="cb-memo-eq"><span class="cb-memo-t"><span>CH₄</span><small class="cbq-tag cbq-tag--fuel cbq-tag--on">combustible</small></span> + ' +
        '<span class="cb-memo-t"><span>2 O₂</span><small class="cbq-tag cbq-tag--oxy cbq-tag--on">comburant</small></span> → <span class="cb-memo-t"><span>CO₂ + 2 H₂O</span><small>&nbsp;</small></span></p>';
    }
  };

  /* =====================================================================
     Challenge
     ===================================================================== */
  CB.chal = {
    sort: function (h) { CB.L1.sortChallenge(h); },
    tags: function (h) { CB.L2.tags(h); },
    mass: function (h) { CB.L3.massChal(h); },
    quit: function () { CB.L1.quit(); CB.L2.quit(); CB.L3.quit(); }
  };
  CB.massProblem = massProblem;
})();
