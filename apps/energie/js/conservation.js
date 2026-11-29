// ===== Conservation de l'énergie : un objet roule sur une piste =====
// Énergies suivies à chaque instant : cinétique Ec = ½·m·v², potentielle de pesanteur Epp = m·g·h,
// mécanique Em = Ec + Epp, et thermique (ce que les frottements ont converti). Le total reste constant.
//
// Utilisation : var sim = Conservation.create(hote, options)
//   options.mode        : 'bac' (tous les réglages) ou 'lecon'
//   options.lock        : réglages imposés { objet, astre, revetement, hauteur } (leur choix disparaît)
//   options.revetements : revêtements proposés (identifiants), tous par défaut
//   options.onTick      : appelé à chaque image avec l'état (voir state())
// Méthodes : open(), close(), destroy(), state(), lacher(), remonter()
(function () {
  'use strict';

  var OBJETS = [
    { id: 'tennis', nom: 'Balle de tennis', m: 0.06, k: 0.0011, forme: 'balle', r: 9 },
    { id: 'petanque', nom: 'Boule de pétanque', m: 0.7, k: 0.0013, forme: 'boule', r: 10 },
    { id: 'skateur', nom: 'Skateur', m: 50, k: 0.3, forme: 'skate', r: 3 },
    { id: 'wagon', nom: 'Wagon de grand huit', m: 500, k: 0.9, forme: 'wagon', r: 3 }
  ];
  var ASTRES = [
    { id: 'lune', nom: 'Lune', g: 1.6, air: 0 },
    { id: 'mars', nom: 'Mars', g: 3.7, air: 0.01 },
    { id: 'terre', nom: 'Terre', g: 9.8, air: 1 },
    { id: 'jupiter', nom: 'Jupiter', g: 24.8, air: 1, note: 'on imagine un sol' }
  ];
  var REVETEMENTS = [
    { id: 'aucun', nom: 'Aucun frottement', mu: 0, air: false, rail: '#C3CFDC', bord: '#7D8EA0' },
    { id: 'air', nom: 'Juste l\'air', mu: 0, air: true, rail: '#C3CFDC', bord: '#7D8EA0' },
    { id: 'glace', nom: 'Glace', mu: 0.02, air: true, rail: '#D6F1FF', bord: '#7FB8D6' },
    { id: 'metal', nom: 'Métal', mu: 0.05, air: true, rail: '#A9B4C0', bord: '#5E6B7A' },
    { id: 'bois', nom: 'Bois', mu: 0.15, air: true, rail: '#D9AE7E', bord: '#8A5E36' },
    { id: 'caoutchouc', nom: 'Caoutchouc très résistant', mu: 0.5, air: true, rail: '#5A5258', bord: '#2E282D' }
  ];
  var COULEURS = {
    ec: { fill: '#A8DC8E', stroke: '#5E9C46', nom: 'Énergie cinétique', court: 'Ec' },
    epp: { fill: '#F9B26E', stroke: '#C9772E', nom: 'Énergie potentielle de pesanteur', court: 'Epp' },
    em: { fill: '#9ECDF4', stroke: '#3F86C8', nom: 'Énergie mécanique', court: 'Em' },
    eth: { fill: '#F4908A', stroke: '#C2423B', nom: 'Énergie thermique', court: 'Thermique' }
  };

  // ----- La piste (en mètres) : creux, bosse, creux, remontée -----
  var PTS = [[0, 40], [35, 0], [60, 16], [85, 0], [120, 40]];
  var XMAX = 120, HMAX = 38;
  function seg(x) { for (var i = 0; i < PTS.length - 2; i++) if (x < PTS[i + 1][0]) return i; return PTS.length - 2; }
  function y(x) {
    var i = seg(x), a = PTS[i], b = PTS[i + 1], s = (x - a[0]) / (b[0] - a[0]);
    return a[1] + (b[1] - a[1]) * (1 - Math.cos(Math.PI * s)) / 2;
  }
  function dy(x) {
    var i = seg(x), a = PTS[i], b = PTS[i + 1], s = (x - a[0]) / (b[0] - a[0]);
    return (b[1] - a[1]) * Math.PI / 2 * Math.sin(Math.PI * s) / (b[0] - a[0]);
  }
  // Point de départ sur la pente de gauche, à la hauteur h
  function x0(h) { return 35 * Math.acos(1 - 2 * (40 - h) / 40) / Math.PI; }

  // ----- Dessin -----
  var SX = 7.7, OX = 40, OY = 370;
  function px(x) { return OX + x * SX; }
  function py(h) { return OY - h * SX; }
  function trackPath() {
    var d = '';
    for (var x = 0; x <= XMAX + 0.01; x += 0.5) d += (x ? 'L' : 'M') + px(x).toFixed(1) + ' ' + py(y(x)).toFixed(1);
    return d;
  }
  function fmt(v) {
    if (!isFinite(v)) return '—';
    var a = Math.abs(v), d = a < 10 ? 2 : a < 100 ? 1 : 0;
    if (a < 0.005) return '0 J';
    return v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' J';
  }
  function num(v, d) { return v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }); }

  function objetSvg(o) {
    if (o.forme === 'balle') return '<g class="cs-roll"><circle r="9" fill="#D7EB5A" stroke="#93A82B" stroke-width="2"/><path d="M-8-3q8 4 16 0M-8 4q8-4 16 0" fill="none" stroke="#fff" stroke-width="1.6"/></g>';
    if (o.forme === 'boule') return '<g class="cs-roll"><circle r="10" fill="#B9C3CF" stroke="#5E6B7A" stroke-width="2"/><path d="M-9-2h18M-9 3h18" stroke="#7D8896" stroke-width="1.4"/><path d="M-5-6q3-3 7-3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>';
    if (o.forme === 'skate') return '<g transform="translate(0 -3)">' +
      '<g stroke="#4E5A68" stroke-width="3.4" stroke-linecap="round" fill="none"><path d="M-4-6l-5-12M4-6l3-12M-1-30l-7 9M-1-30l9 7"/></g>' +
      '<path d="M-2-18l1-14" stroke="#F4908A" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="0" cy="-38" r="5.5" fill="#F1C8A6" stroke="#9A6B3E" stroke-width="1.6"/>' +
      '<path d="M-6-40q6-8 12 0z" fill="#9ECDF4" stroke="#3F86C8" stroke-width="1.4"/>' +
      '<rect x="-16" y="-6" width="32" height="4" rx="2" fill="#C99A6B" stroke="#8A5E36" stroke-width="1.4"/>' +
      '<g fill="#4E5A68"><circle cx="-10" cy="0" r="3"/><circle cx="10" cy="0" r="3"/></g></g>';
    return '<g transform="translate(0 -3)">' +
      '<path d="M-20-24h40l-3 18h-34z" fill="#F4908A" stroke="#C2423B" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M-14-24v-6q0-3 3-3h4v9M6-24v-6q0-3 3-3h4v9" fill="#FFE58A" stroke="#C9A43A" stroke-width="1.6"/>' +
      '<path d="M-16-18h32" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>' +
      '<g fill="#4E5A68" stroke="#2E3A48" stroke-width="1.4"><circle cx="-12" cy="-3" r="4"/><circle cx="12" cy="-3" r="4"/></g></g>';
  }
  function decor(a) {
    var sky = { lune: ['#0B1026', '#232B4E'], mars: ['#E9A27C', '#F6D2B4'], terre: ['#9ECDF4', '#E4F3FF'], jupiter: ['#E6C9A0', '#F5E6CC'] }[a.id];
    var sol = { lune: '#9AA0A8', mars: '#C7774A', terre: '#9BCB7E', jupiter: '#C9A27A' }[a.id];
    var h = '<defs><linearGradient id="cs-sky-' + a.id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[0] + '"/><stop offset="1" stop-color="' + sky[1] + '"/></linearGradient></defs>' +
      '<rect width="1000" height="400" fill="url(#cs-sky-' + a.id + ')"/>';
    if (a.id === 'lune') h += '<g fill="#fff" opacity=".8"><circle cx="120" cy="40" r="1.4"/><circle cx="300" cy="80" r="1"/><circle cx="520" cy="30" r="1.6"/><circle cx="700" cy="70" r="1.1"/><circle cx="880" cy="36" r="1.3"/><circle cx="640" cy="120" r=".9"/></g>' +
      '<circle cx="830" cy="90" r="26" fill="#7FB5E8"/><path d="M812 82q8-8 16 0t14 4" fill="none" stroke="#A9D98B" stroke-width="6" stroke-linecap="round"/>';
    if (a.id === 'terre') h += '<circle cx="880" cy="70" r="26" fill="#FFF3B0" opacity=".9"/>';
    if (a.id === 'mars') h += '<circle cx="860" cy="70" r="16" fill="#FFF1DE" opacity=".8"/>';
    if (a.id === 'jupiter') h += '<g fill="none" stroke="#D2A878" stroke-width="10" opacity=".45"><path d="M0 60q250 20 500 0t500 0"/><path d="M0 130q250-16 500 0t500 0"/></g>';
    h += '<path d="M0 ' + OY + 'H1000V400H0z" fill="' + sol + '"/>';
    return h;
  }

  // La piste et ses boutons de lancement restent toujours visibles (bloc « collant ») ;
  // les jauges et les réglages défilent en dessous ou à côté.
  var TEMPLATE =
    '<div class="cs">' +
      '<div class="cs-stage">' +
        '<div class="cs-scene"><svg class="cs-svg cs-svg--fond" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Piste et objet"></svg>' +
          '<svg class="cs-svg cs-svg--chaleur" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>' +
          '<svg class="cs-svg cs-svg--vif" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>' +
          '<div class="cs-objet" aria-hidden="true"><svg viewBox="-40 -50 80 80"></svg></div>' +
          '<div class="cs-read" aria-live="off"></div>' +
          '<button type="button" class="cs-depart" data-a="up" title="Remettre au départ"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.1-5M5 4v4h4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Remettre au départ</span></button>' +
        '</div>' +
        '<div class="cs-run">' +
          '<button type="button" class="cs-btn cs-btn--go" data-a="go">Lâcher</button>' +
          '<button type="button" class="cs-btn cs-btn--speed" data-a="speed" aria-pressed="false">Accéléré ×3</button>' +
        '</div>' +
      '</div>' +
      '<div class="cs-side">' +
        '<div class="cs-gauges"></div>' +
        '<div class="cs-ctl"></div>' +
      '</div>' +
    '</div>';

  function create(host, opts) {
    opts = opts || {};
    var lock = opts.lock || {};
    var revs = REVETEMENTS.filter(function (r) { return !opts.revetements || opts.revetements.indexOf(r.id) >= 0; });
    var cfg = {
      objet: lock.objet || 'wagon', astre: lock.astre || 'terre',
      revetement: lock.revetement || (opts.revetements ? opts.revetements[0] : 'aucun'), hauteur: lock.hauteur || 30
    };
    var S = null, raf = 0, last = 0, alive = true, speed = 1;
    host.innerHTML = TEMPLATE;
    var svg = host.querySelector('.cs-svg--fond'), vif = host.querySelector('.cs-svg--vif'), read = host.querySelector('.cs-read');
    var chaleur = host.querySelector('.cs-svg--chaleur'), objet = host.querySelector('.cs-objet'), objetSvgEl = objet.firstChild;
    var sceneEl = host.querySelector('.cs-scene'), K = 1;
    // Échelle de la scène (unités du dessin → pixels), recalculée seulement quand sa taille change
    function echelle() {
      K = (sceneEl.clientWidth || 1000) / 1000;
      objet.style.width = (80 * K) + 'px'; objet.style.height = (80 * K) + 'px';
      objet.style.transformOrigin = (40 * K) + 'px ' + (50 * K) + 'px';
      vu = {}; dirty = true;
    }
    var obs = window.ResizeObserver ? new ResizeObserver(echelle) : null;
    if (obs) obs.observe(sceneEl); else window.addEventListener('resize', echelle);
    // Valeurs déjà affichées : on ne touche à la page que si quelque chose a changé
    var vu = {}, dirty = true, lastText = 0;
    function poser(el, attr, v) { var k = attr + (el.__k || (el.__k = Math.random())); if (vu[k] === v) return; vu[k] = v; el.setAttribute(attr, v); }
    function texte(el, v) { if (el.textContent !== v) el.textContent = v; }
    var gauges = host.querySelector('.cs-gauges'), ctl = host.querySelector('.cs-ctl'), depart = host.querySelector('.cs-depart');
    var G = {};

    function obj() { return OBJETS.filter(function (o) { return o.id === cfg.objet; })[0]; }
    function ast() { return ASTRES.filter(function (o) { return o.id === cfg.astre; })[0]; }
    function rev() { return REVETEMENTS.filter(function (o) { return o.id === cfg.revetement; })[0]; }

    // ----- État physique -----
    function reset() {
      dirty = true;
      var o = obj(), a = ast(), h = Math.max(2, Math.min(HMAX, cfg.hauteur));
      var x = x0(h);
      S = { x: x, x0: x, dir: 1, m: o.m, g: a.g, E0: o.m * a.g * y(x), E: o.m * a.g * y(x), eth: 0, running: false, stopped: false, t: 0, power: 0, roll: 0, h0: y(x), passes: 0, side: -1 };
      draw();
    }
    function speedOf() { return Math.sqrt(Math.max(0, 2 * (S.E - S.m * S.g * y(S.x)) / S.m)); }
    function physics(dt) {
      var o = obj(), a = ast(), r = rev();
      var mu = r.mu, k = r.air ? o.k * a.air : 0;
      var n = Math.ceil(dt / 0.0025), h = dt / n, p = 0;
      for (var i = 0; i < n; i++) {
        var s = dy(S.x), cos = 1 / Math.sqrt(1 + s * s), v = speedOf();
        if (v < 1e-3) {
          // À l'arrêt : l'objet repart vers le bas, sauf si le frottement le retient
          if (Math.abs(s) <= mu * 1.05 || (Math.abs(s) < 1e-3 && (mu > 0 || k > 0))) { S.stopped = true; S.running = false; break; }
          S.dir = s > 0 ? -1 : 1;
        }
        var P = (mu * S.m * S.g * cos + k * v * v) * v;
        var lost = Math.min(P * h, Math.max(0, S.E - S.m * S.g * y(S.x)));
        S.E -= lost; S.eth += lost; p += lost;
        // Au repos, la pente met l'objet en mouvement (petit déplacement ½·a·t²)
        var ds = v < 1e-3 ? 0.5 * S.g * Math.abs(s) * cos * h * h : v * h;
        var nx = S.x + S.dir * ds * cos;
        nx = Math.max(0.01, Math.min(XMAX - 0.01, nx));
        if (S.E - S.m * S.g * y(nx) < 0) { S.dir = -S.dir; continue; }
        S.roll += (nx - S.x) / cos;
        // Passages par le point le plus bas de la première vallée (pour compter les allers-retours)
        var side = nx < 35 ? -1 : 1;
        if (nx < 60 && side !== S.side) { S.passes++; S.side = side; }
        S.x = nx;
      }
      S.power = p / dt;
      S.t += dt;
    }
    function state() {
      var v = speedOf(), epp = S.m * S.g * y(S.x), ec = Math.max(0, S.E - epp);
      return { t: S.t, running: S.running, stopped: S.stopped, E0: S.E0, Ec: ec, Epp: epp, Em: S.E, Eth: S.eth, v: v, h: y(S.x), passes: S.passes,
        objet: cfg.objet, astre: cfg.astre, revetement: cfg.revetement, hauteur: cfg.hauteur };
    }

    // ----- Rendu -----
    var els = {};
    function buildScene() {
      var r = rev(), a = ast(), o = obj(), d = trackPath();
      var piliers = '';
      for (var x = 5; x < XMAX; x += 10) piliers += '<path d="M' + px(x) + ' ' + (py(y(x)) + 6) + 'V' + OY + '"/>';
      var ticks = '';
      for (var hh = 10; hh <= 40; hh += 10) ticks += '<path d="M8 ' + py(hh) + 'h12"/><text x="24" y="' + (py(hh) + 4) + '">' + hh + ' m</text>';
      // Décor et piste « pastel » : dessinés une seule fois (le filtre coûte cher, on ne le recalcule jamais pendant l'animation)
      svg.innerHTML = decor(a) +
        '<g class="cs-piliers" stroke="' + r.bord + '" stroke-width="3" opacity=".55">' + piliers + '</g>' +
        '<g filter="url(#pastel)"><path d="' + d + '" fill="none" stroke="' + r.bord + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + r.rail + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>' +
        '<g class="cs-ticks" stroke="' + (a.id === 'lune' ? '#C9D2E6' : '#52627A') + '" fill="' + (a.id === 'lune' ? '#C9D2E6' : '#52627A') + '">' + ticks + '</g>' +
        (a.note ? '<text class="cs-note" x="990" y="392" text-anchor="end">' + a.nom + ' : ' + a.note + '</text>' : '');
      // La chaleur : un calque dont seule la transparence change (rien à redessiner)
      chaleur.innerHTML = '<path d="' + d + '" fill="none" stroke="#E2453B" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
      chaleur.style.opacity = 0;
      // Le repère de départ (ne change qu'au réglage de la hauteur)
      vif.innerHTML = '<g class="cs-start"><path class="cs-start__line" d="" stroke-dasharray="6 6"/><text class="cs-start__txt"></text></g>';
      // L'objet : un petit élément à part, déplacé sans rien redessiner
      objetSvgEl.innerHTML = '<g class="cs-heatw" opacity="0"><path d="M-12-26q3-4 0-8t0-8M0-30q3-4 0-8t0-8M12-26q3-4 0-8t0-8" fill="none" stroke="#E2453B" stroke-width="2.2" stroke-linecap="round"/></g>' + objetSvg(o);
      els.obj = objet; els.roll = objetSvgEl.querySelector('.cs-roll');
      els.heatw = objetSvgEl.querySelector('.cs-heatw');
      els.sl = vif.querySelector('.cs-start__line'); els.st = vif.querySelector('.cs-start__txt');
      vu = {}; dirty = true;
    }
    function buildGauges() {
      gauges.innerHTML = ['ec', 'epp', 'em', 'eth'].map(function (k) {
        var c = COULEURS[k];
        return '<div class="cs-g cs-g--' + k + '" style="--f:' + c.fill + ';--s:' + c.stroke + '">' +
          '<div class="cs-g__val">0 J</div><div class="cs-g__bar"><div class="cs-g__fill"></div></div>' +
          '<div class="cs-g__nom"><b>' + c.court + '</b><small>' + c.nom + '</small></div></div>';
      }).join('') + '<p class="cs-total"></p>';
      ['ec', 'epp', 'em', 'eth'].forEach(function (k) {
        var g = gauges.querySelector('.cs-g--' + k);
        G[k] = { val: g.querySelector('.cs-g__val'), fill: g.querySelector('.cs-g__fill') };
      });
      G.total = gauges.querySelector('.cs-total');
      G.total.innerHTML = 'Em + thermique = <b></b>'; G.totalB = G.total.querySelector('b');
      read.innerHTML = '<span>v = <b></b></span><span>h = <b></b></span><span>m = <b></b></span><span>g = <b></b></span>';
      G.read = [].slice.call(read.querySelectorAll('b'));
    }
    function draw() {
      if (!els.obj) return;
      var s = dy(S.x), ang = Math.atan(s), o = obj();
      var nxp = -Math.sin(ang), nyp = Math.cos(ang); // normale (vers le haut, repère mètres)
      var off = (o.forme === 'balle' || o.forme === 'boule') ? o.r + 5 : 5;
      var X = px(S.x) + nxp * off, Y = py(y(S.x)) - nyp * off;
      var tr = 'translate(' + ((X - 40) * K).toFixed(1) + 'px,' + ((Y - 50) * K).toFixed(1) + 'px) rotate(' + (-ang * 180 / Math.PI).toFixed(1) + 'deg)';
      if (vu.obj !== tr) { vu.obj = tr; objet.style.transform = tr; }
      if (els.roll) poser(els.roll, 'transform', 'rotate(' + Math.round(S.roll * SX / o.r * 180 / Math.PI) + ')');
      var st = state(), E0 = S.E0 || 1;
      var op = Math.min(.85, st.Eth / E0 * .9).toFixed(2);
      if (vu.heat !== op) { vu.heat = op; chaleur.style.opacity = op; }
      var pw = st.running ? Math.min(1, S.power / (E0 * 0.25)) : 0;
      poser(els.heatw, 'opacity', pw.toFixed(1));
      // Hauteur de départ
      var yy = py(S.h0);
      poser(els.sl, 'd', 'M' + px(0) + ' ' + yy + 'H' + px(XMAX));
      poser(els.st, 'x', px(XMAX) - 4); poser(els.st, 'y', yy - 8);
      texte(els.st, 'départ : ' + num(S.h0, 1) + ' m');
      var dl = (px(S.x0) / 10).toFixed(2) + '%', dt2 = (py(S.h0) / 4).toFixed(2) + '%';
      if (depart.style.left !== dl) depart.style.left = dl;
      if (depart.style.top !== dt2) depart.style.top = dt2;
      // Jauges (même échelle pour toutes : l'énergie du départ) : un simple étirement, à chaque image
      [['ec', st.Ec], ['epp', st.Epp], ['em', st.Em], ['eth', st.Eth]].forEach(function (p) {
        var k = Math.max(0, Math.min(1, p[1] / E0)).toFixed(3);
        if (G[p[0]].k !== k) { G[p[0]].k = k; G[p[0]].fill.style.transform = 'scaleY(' + k + ')'; }
      });
      // Textes : 10 fois par seconde au plus (illisibles plus vite de toute façon), et toujours à l'arrêt
      var now = performance.now();
      if (!st.running || now - lastText > 100) {
        lastText = now;
        [['ec', st.Ec], ['epp', st.Epp], ['em', st.Em], ['eth', st.Eth]].forEach(function (p) { texte(G[p[0]].val, fmt(p[1])); });
        texte(G.totalB, fmt(st.Em + st.Eth));
        texte(G.read[0], num(st.v, 1) + ' m/s'); texte(G.read[1], num(st.h, 1) + ' m');
        texte(G.read[2], num(S.m, S.m < 1 ? 2 : 0) + ' kg'); texte(G.read[3], num(S.g, 1) + ' N/kg');
      }
      if (opts.onTick) { try { opts.onTick(st); } catch (e) { /* rien */ } }
    }

    // ----- Animation -----
    function loop(now) {
      if (!alive) return;
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (S.running) physics(dt * speed);
      if (S.running || dirty) { dirty = S.running; draw(); updateButtons(); }
      raf = requestAnimationFrame(loop);
    }
    function lacher() {
      dirty = true;
      if (S.stopped) { reset(); S.running = true; }
      else S.running = !S.running;
      updateButtons();
    }
    function remonter() { reset(); updateButtons(); }

    // ----- Réglages -----
    function chips(key, list, label) {
      if (lock[key]) return '';
      return '<div class="cs-set"><span class="cs-set__l">' + label + '</span><div class="cs-opts cs-opts--' + key + '">' + list.map(function (x) {
        var detail = key === 'objet' ? num(x.m, x.m < 1 ? 2 : 0) + ' kg' : key === 'astre' ? 'g = ' + num(x.g, 1) + ' N/kg' : '';
        return '<button type="button" class="cs-opt" data-k="' + key + '" data-v="' + x.id + '" aria-pressed="' + (cfg[key] === x.id) + '"><b>' + x.nom + '</b>' +
          (detail ? '<small>' + detail + '</small>' : '') + '</button>';
      }).join('') + '</div></div>';
    }
    function buildCtl() {
      ctl.innerHTML =
        (lock.hauteur ? '' : '<div class="cs-set"><label class="cs-set__l" for="cs-h-' + uid + '">Hauteur de départ : <b class="cs-hv">' + num(cfg.hauteur, 0) + ' m</b></label>' +
          '<input type="range" class="cs-range" id="cs-h-' + uid + '" min="2" max="' + HMAX + '" step="1" value="' + cfg.hauteur + '"></div>') +
        chips('objet', OBJETS, 'Objet') + chips('astre', ASTRES, 'Astre') + (revs.length > 1 ? chips('revetement', revs, 'Revêtement de la piste') : '');
    }
    function updateButtons() {
      var b = host.querySelector('[data-a="go"]');
      if (!b) return;
      var t = S.running ? 'Pause' : S.stopped ? 'Relâcher' : S.t > 0 ? 'Reprendre' : 'Lâcher';
      if (b.textContent !== t) b.textContent = t;
    }
    var uid = Math.random().toString(36).slice(2, 7);
    host.addEventListener('click', function (ev) {
      var c = ev.target.closest('.cs-opt');
      if (c) {
        cfg[c.dataset.k] = c.dataset.v;
        ctl.querySelectorAll('.cs-opt[data-k="' + c.dataset.k + '"]').forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        buildScene(); reset(); return;
      }
      var b = ev.target.closest('[data-a]');
      if (!b) return;
      if (b.dataset.a === 'go') lacher();
      if (b.dataset.a === 'up') remonter();
      if (b.dataset.a === 'speed') { speed = speed === 1 ? 3 : 1; b.setAttribute('aria-pressed', speed === 3 ? 'true' : 'false'); }
    });
    ctl.addEventListener('input', function (ev) {
      if (!ev.target.matches('.cs-range')) return;
      cfg.hauteur = +ev.target.value;
      ctl.querySelector('.cs-hv').textContent = num(cfg.hauteur, 0) + ' m';
      reset();
    });

    buildScene(); buildGauges(); buildCtl(); echelle(); reset();
    // Sans réglage à choisir, le panneau des réglages disparaît
    ctl.hidden = !ctl.innerHTML;
    var started = false;
    function open() {
      if (!started) { started = true; last = performance.now(); raf = requestAnimationFrame(loop); }
    }
    return {
      open: open,
      close: function () { if (S) S.running = false; },
      destroy: function () { alive = false; cancelAnimationFrame(raf); if (obs) obs.disconnect(); else window.removeEventListener('resize', echelle); host.innerHTML = ''; },
      state: state, lacher: lacher, remonter: remonter,
      set: function (o) { Object.keys(o).forEach(function (k) { cfg[k] = o[k]; }); buildScene(); buildCtl(); reset(); ctl.hidden = !ctl.innerHTML; }
    };
  }

  window.Conservation = { create: create, OBJETS: OBJETS, ASTRES: ASTRES, REVETEMENTS: REVETEMENTS, COULEURS: COULEURS };
})();
