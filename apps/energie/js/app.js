// ===== L'Énergie sous toutes ses formes - accueil et navigation =====
(function () {
  'use strict';

  // Ambiances du décor. « top » sert aussi de couleur à la barre du navigateur.
  var AMBIANCES = {
    jour: '#4A8FD6', aube: '#6C7DC4', crepuscule: '#3E4D8F', nuit: '#070D26',
    orage: '#3D464F', hiver: '#8FAECB', canicule: '#5FA6DE'
  };
  // Le fond de chaque écran (celui d'une leçon est calculé d'après sa place : voir setSky)
  var FOND_ECRAN = {
    'screen-home': 'jour',
    'screen-lessons': 'aube',
    'screen-sandbox': 'jour',
    'screen-chaine': 'hiver',
    'screen-conservation': 'canicule',
    'screen-histoire': 'orage'
  };

  var root = document.documentElement;
  var meta = document.querySelector('meta[name="theme-color"]');

  // ----- Support : téléphone ou ordinateur -----
  //  - is-phone : écran étroit (téléphone tenu droit, ou fenêtre étroite) → disposition « téléphone »
  //  - is-short : écran peu haut (téléphone tourné) → disposition « ordinateur », en plus compact
  //  - is-handset : vrai téléphone (écran tactile dont le petit côté est court) ; une tablette n'en est pas un
  // On ne demande jamais de tourner le téléphone : les deux sens fonctionnent.
  // Seule exception : le mode histoire, qui se joue à l'horizontale sur téléphone (voir css/histoire.css).
  function detect() {
    var touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    root.classList.toggle('is-phone', window.innerWidth < 700);
    root.classList.toggle('is-short', window.innerHeight < 500 && window.innerWidth >= 700);
    root.classList.toggle('is-touch', touch);
    root.classList.toggle('is-handset', touch && Math.min(screen.width, screen.height) < 520);
  }
  detect();
  window.addEventListener('resize', detect);
  window.addEventListener('orientationchange', function () { setTimeout(detect, 250); });

  // ----- Ciel des leçons : mélange aube → jour → crépuscule -----
  var SKY_VARS = ['--sky-top', '--sky-mid', '--sky-low', '--hill-far', '--hill-mid', '--hill-near', '--turbine', '--glow', '--title', '--title-shadow', '--subtitle'];
  var SKY = {
    aube: ['#6C7DC4', '#E6A8BE', '#FFE3C9', '#B6B7A4', '#87A47A', '#5F8A55', '#FBEFEA', 'rgba(255,214,190,.6)', '#FFFFFF', 'rgba(80,50,110,.45)', '#FFF4F2'],
    jour: ['#4A8FD6', '#93C6F0', '#E4F3FA', '#A9CFA4', '#7DB46A', '#5A9A47', '#F4F8FB', 'rgba(255,250,220,.55)', '#FFFFFF', 'rgba(22,60,110,.45)', '#F2F8FF'],
    crepuscule: ['#3E4D8F', '#E98A57', '#FFC77E', '#9C7E6A', '#6E6F48', '#4A5634', '#FFE2C4', 'rgba(255,170,90,.55)', '#FFF7EC', 'rgba(70,30,20,.5)', '#FFE9D4']
  };
  function rgba(c) {
    if (c[0] === '#') { var n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255, 1]; }
    var m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1];
  }
  function mixColor(a, b, k) {
    var x = rgba(a), y = rgba(b), r = x.map(function (v, i) { return v + (y[i] - v) * k; });
    return 'rgba(' + Math.round(r[0]) + ',' + Math.round(r[1]) + ',' + Math.round(r[2]) + ',' + r[3].toFixed(3) + ')';
  }
  function clearSky() { SKY_VARS.forEach(function (v) { root.style.removeProperty(v); }); }
  function setAmbiance(id) {
    if (!AMBIANCES[id]) id = 'jour';
    clearSky();
    root.setAttribute('data-ambiance', id);
    if (meta) meta.setAttribute('content', AMBIANCES[id]);
  }
  // t = 0 : aube, 0,5 : jour, 1 : crépuscule
  function setSky(t) {
    var a = t < .5 ? SKY.aube : SKY.jour, b = t < .5 ? SKY.jour : SKY.crepuscule, k = t < .5 ? t * 2 : (t - .5) * 2;
    root.setAttribute('data-ambiance', 'lecon');
    SKY_VARS.forEach(function (v, i) { root.style.setProperty(v, mixColor(a[i], b[i], k)); });
    if (meta) meta.setAttribute('content', mixColor(a[0], b[0], k));
  }

  // ----- Message court -----
  var toast = document.getElementById('toast'), toastTimer;
  function say(text, ms) {
    toast.textContent = text; toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, ms || 1800);
  }
  function soon(btn) {
    btn.classList.remove('nudge'); void btn.offsetWidth; btn.classList.add('nudge');
    say('Prochainement…');
  }

  // ----- Boutons des leçons : de l'aube au crépuscule en passant par le jour -----
  // Trois teintes repères (t = 0 aube, 0,5 jour, 1 crépuscule) ; chaque leçon prend
  // la teinte intermédiaire qui correspond à sa place dans la liste. Le soleil suit
  // un arc : il se lève à gauche, passe en haut, se couche à droite.
  var TEINTES = [
    { b1: '#BCC1EC', b2: '#F1C4D4', b3: '#FFE5CE', dark: '#9A7BA8', text: '#3A2A55', sun: '#FFF3DC', glow: '#FFC4A8' },
    { b1: '#86BDEE', b2: '#B6DBF8', b3: '#E4F3FF', dark: '#3C76B6', text: '#0F3360', sun: '#FFFFF4', glow: '#FFF0B0' },
    { b1: '#A29EDD', b2: '#E6AAC0', b3: '#F6A468', dark: '#A9573E', text: '#321A45', sun: '#FFE1A2', glow: '#F78B3F' }
  ];
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(h1, h2, k) {
    var a = rgb(h1), b = rgb(h2);
    return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(',') + ')';
  }
  function mixA(h1, h2, k, alpha) { return mix(h1, h2, k).replace('rgb(', 'rgba(').replace(')', ',' + alpha + ')'); }
  function teinte(t) {
    var i = t < .5 ? 0 : 1, k = (t - i * .5) * 2, A = TEINTES[i], B = TEINTES[i + 1];
    return {
      '--b1': mix(A.b1, B.b1, k), '--b2': mix(A.b2, B.b2, k), '--b3': mix(A.b3, B.b3, k),
      '--c-dark': mix(A.dark, B.dark, k), '--c-text': mix(A.text, B.text, k),
      '--sun': mix(A.sun, B.sun, k),
      '--glow-a': mixA(A.glow, B.glow, k, .7), '--glow-b': mixA(A.glow, B.glow, k, .25),
      '--sx': (10 + 78 * t).toFixed(1) + '%',
      '--sy': (108 - 140 * (1 - Math.pow(2 * t - 1, 2))).toFixed(1) + '%'
    };
  }
  // Place d'une leçon entre l'aube (0) et le crépuscule (1)
  function lessonT(i) { var n = (window.LECONS || []).length; return n > 1 ? i / (n - 1) : 0; }

  var list = document.getElementById('lesson-list');
  function buildLessons() {
    var lecons = window.LECONS || [], niveau = null, box = null;
    var done = window.Lecons ? window.Lecons.finies() : {};
    list.innerHTML = '';
    lecons.forEach(function (l, i) {
      if (l.niveau !== niveau) {
        niveau = l.niveau;
        var h = document.createElement('h2');
        h.className = 'lesson-level'; h.textContent = 'Niveau ' + niveau;
        list.appendChild(h);
        box = document.createElement('div');
        box.className = 'mode-list';
        list.appendChild(box);
      }
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'mode-btn mode-btn--lecon'; b.dataset.lecon = l.id;
      var vars = teinte(lessonT(i));
      Object.keys(vars).forEach(function (k) { b.style.setProperty(k, vars[k]); });
      b.innerHTML = '<span class="mode-btn__num">' + (i + 1) + '</span>' +
        '<span class="mode-btn__title">' + l.titre + '</span>' +
        '<span class="mode-btn__subtitle">' + l.sousTitre + '</span>' +
        (done[l.id] ? '<span class="lesson-done" aria-label="Leçon terminée">✓</span>' : '');
      b.addEventListener('click', function () {
        if (window.Lecons && l.etapes) window.Lecons.open(i); else soon(b);
      });
      box.appendChild(b);
    });
  }

  // ----- Modules pas encore construits -----
  ['btn-challenge'].forEach(function (id) {
    var btn = document.getElementById(id);
    btn.addEventListener('click', function () { soon(btn); });
  });

  // ----- Labos du bac à sable -----
  var chaineLab = null, consLab = null;
  function openLab(id) {
    if (id === 'screen-chaine') {
      if (!chaineLab) chaineLab = window.Chaine.create(document.getElementById('chaine-host'), { storeKey: 'energie.chaine.v1' });
      chaineLab.open();
    }
    if (id === 'screen-conservation') {
      if (!consLab) consLab = window.Conservation.create(document.getElementById('conservation-host'), { mode: 'bac' });
      consLab.open();
    }
  }
  function closeLab(id) {
    if (id === 'screen-chaine' && chaineLab) chaineLab.close();
    if (id === 'screen-conservation' && consLab) consLab.close();
  }
  document.getElementById('ch-clear').addEventListener('click', function () { if (chaineLab) chaineLab.clear(); });

  // ----- Navigation entre écrans -----
  var HASH = {
    'screen-lessons': '#lecons', 'screen-sandbox': '#bac-a-sable',
    'screen-chaine': '#chaine', 'screen-conservation': '#conservation', 'screen-histoire': '#histoire'
  };
  var FULL = { 'screen-chaine': 1, 'screen-conservation': 1, 'screen-lecon': 1, 'screen-histoire': 1 };
  var current = 'screen-home';
  function show(id) {
    closeLab(current);
    if (current === 'screen-lecon' && id !== 'screen-lecon' && window.Lecons) window.Lecons.leave();
    if (current === 'screen-histoire' && id !== 'screen-histoire' && window.Histoire) window.Histoire.leave();
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) screens[i].classList.toggle('active', screens[i].id === id);
    root.classList.toggle('is-full', !!FULL[id]);
    if (FOND_ECRAN[id]) setAmbiance(FOND_ECRAN[id]);
    if (id === 'screen-lessons') buildLessons();
    current = id;
    window.scrollTo(0, 0);
    openLab(id);
    var h = HASH[id] || (id === 'screen-lecon' ? location.hash : '');
    if (location.hash !== h) history.replaceState(null, '', location.pathname + location.search + h);
  }
  setAmbiance(FOND_ECRAN[current]);
  buildLessons();
  document.getElementById('btn-lessons').addEventListener('click', function () { show('screen-lessons'); });
  document.getElementById('btn-sandbox').addEventListener('click', function () { show('screen-sandbox'); });
  document.getElementById('btn-chaine').addEventListener('click', function () { show('screen-chaine'); });
  document.getElementById('btn-conservation').addEventListener('click', function () { show('screen-conservation'); });
  document.getElementById('btn-story').addEventListener('click', function () { if (window.Histoire) window.Histoire.open(); });
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-go]');
    if (b) show(b.dataset.go);
  });

  window.App = { show: show, say: say, setSky: setSky, lessonT: lessonT, current: function () { return current; } };

  // Accès direct : …/index.html#lecons, #bac-a-sable, #chaine, #conservation ou #lecon-<id>
  window.addEventListener('DOMContentLoaded', function () {
    var m = location.hash.match(/^#lecon-(.+)$/);
    if (m && window.Lecons) {
      var k = (window.LECONS || []).map(function (l) { return l.id; }).indexOf(m[1]);
      if (k >= 0) { window.Lecons.open(k); return; }
    }
    if (location.hash === '#histoire' && window.Histoire) { window.Histoire.open(); return; }
    Object.keys(HASH).forEach(function (id) { if (location.hash === HASH[id]) show(id); });
  });
})();
