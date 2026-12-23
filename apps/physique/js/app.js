window.App = (function () {
  'use strict';

  var SCREEN_THEMES = {
    'screen-home': 'home',
    'screen-lessons': 'home',
    'screen-labo': 'home',
    'screen-challenge': 'yellow',
    'screen-ch-results': 'yellow',
    'screen-ch-qcm': 'yellow',
    'screen-qcm': 'home',
    'screen-ph': 'k4',
    'screen-phlab-test': 'k4',
    'screen-phlab-ch': 'k4',
    'screen-mode1-1': 'b1',
    'screen-exercise1-2': 'b2',
    'screen-equations-cours': 'b3',
    'screen-equations-exercice': 'yellow',
    'screen-balance-exercice': 'orange',
    'screen-expert': 'red',
    'screen-balance': 'b4',
    'screen-atom-cours': 'g1',
    'screen-atom-exercice': 'g2',
    'screen-ion-cours': 'g3',
    'screen-ion-exercice': 'g4',
    'screen-atom-expert-q': 'g2',
    'screen-atom-expert-lab': 'g5',
    'screen-lab': 'g5',
    'screen-lab-test': 'g5',
    'screen-ionlab': 'g5',
    'screen-states': 'r1',
    'screen-temp': 'r2',
    'screen-piston': 'r4',
    'screen-rho1': 't1',
    'screen-rho2': 't2',
    'screen-rho3': 't3',
    'screen-rho4': 't4',
    'screen-rho5': 't5',
    'screen-rholab': 't3',
    'screen-cb1': 'f1',
    'screen-cb2': 'f2',
    'screen-cb3': 'f3',
    'screen-cblab': 'f4',
    'screen-mv-traj': 'o1',
    'screen-mv-ref': 'o2',
    'screen-mv-var': 'o3',
    'screen-vitesse': 'o4'
  };

  // Anciens menus (supprimés) : les modules y renvoient encore en quittant un écran,
  // on redirige alors vers le menu d'où l'élève est venu (Leçons, Laboratoire…).
  var LEGACY_MENUS = ['screen-mode1', 'screen-mode2', 'screen-mode3', 'screen-eq-practice', 'screen-atom-challenge'];
  // Arrêt des animations des labos quand on quitte leur écran
  var STOPPERS = {
    'screen-states': function () { if (window.States) window.States.stop(); },
    'screen-temp': function () { if (window.TempLab) window.TempLab.stop(); },
    'screen-piston': function () { if (window.PistonLab) window.PistonLab.stop(); }
  };

  // Module affiché (attribut data-module de <html>, posé dans le <head> de index.html) : chaque module a ses leçons
  // et ses paillasses ; le Challenge est commun aux deux (mêmes questions mélangées, mêmes meilleurs scores et médailles).
  var MODULE = document.documentElement.getAttribute('data-module') === 'physique' ? 'physique' : 'chimie';
  var TEXTS = {
    chimie: { title: 'Les Bases de la Chimie', sub: 'Tout ce qu\'il faut savoir sur les molécules, la combustion, les atomes et les ions au collège',
      labo: 'Des paillasses libres pour construire des atomes et des molécules, faire brûler des combustibles, identifier des ions et mesurer le pH' },
    physique: { title: 'Les Bases de la Physique', sub: 'Tout ce qu\'il faut savoir sur la matière et les mouvements au collège',
      labo: 'Des paillasses libres pour chauffer, refroidir, comprimer la matière et calculer des vitesses' }
  };

  var current = 'screen-home', returnTo = 'screen-home', listeners = [];
  // Écrans partagés entre une leçon et un labo : ouverts depuis le labo, ils prennent la couleur du labo
  // (le labo « Atomes et molécules » est bleu foncé) et montrent l'interrupteur Molécules / Atomes.
  var LABO_THEMES = { 'screen-mode1-1': 'bl', 'screen-atom-cours': 'bl' };

  function showScreen(id) {
    if (LEGACY_MENUS.indexOf(id) >= 0) id = returnTo;
    if (id !== current && STOPPERS[current]) STOPPERS[current]();
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) screens[i].classList.remove('active');
    var target = document.getElementById(id);
    var labo = returnTo === 'screen-labo' && !!LABO_THEMES[id];
    if (target) { target.classList.add('active'); target.classList.toggle('is-labo', labo); }
    document.body.setAttribute('data-theme', (labo && LABO_THEMES[id]) || SCREEN_THEMES[id] || 'home');
    current = id;
    window.scrollTo(0, 0);
    listeners.forEach(function (fn) { fn(id); });
  }

  // Ouvre un écran en retenant le menu auquel ses boutons « Retour » doivent ramener
  function open(id, from, startFn) {
    returnTo = from || current;
    showScreen(id);
    if (startFn) startFn();
  }
  function back() { showScreen(returnTo); }

  function wire(id, fn) {
    var b = document.getElementById(id);
    if (b) b.addEventListener('click', fn);
  }

  // Boutons « Retour » des écrans d'activité : retour au menu d'origine
  var BACK_BUTTONS = [
    'btn-back-to-mode1', 'btn-back-to-mode1-ex', 'btn-back-to-mode1-eqc', 'btn-back-to-mode1-eqx', 'btn-back-to-mode1-bal',
    'btn-back-to-practice-bx', 'btn-back-to-mode2', 'btn-back-to-mode2-ion', 'btn-back-to-mode3', 'btn-back-to-mode3-tp',
    'btn-back-to-mode3-pi', 'btn-back-ph', 'btn-back-qcm',
    'btn-back-mv-traj', 'btn-back-mv-ref', 'btn-back-mv-var', 'btn-back-vitesse', 'btn-back-rho1', 'btn-back-rho2', 'btn-back-rho3', 'btn-back-rho4', 'btn-back-rho5', 'btn-back-rholab',
    'btn-back-cb1', 'btn-back-cb2', 'btn-back-cb3', 'btn-back-cblab'
  ];

  // Paillasses du laboratoire : [titre, sous-titre, couleur, écran, démarrage, module]
  var BENCHES = [
    ['Températures', 'Chauffe et refroidis des substances, ou ferme le bécher avec un piston', 'r2', 'screen-temp', function () { window.TempLab.start('free', null, { labo: true }); }, 'physique'],
    ['Masse volumique', 'Verse et pèse des substances, prépare un cocktail et fais-y tomber des objets', 't3', 'screen-rholab', function () { window.Masse.Lab.start(); }, 'physique'],
    ['Vitesse', 'Calcule une vitesse, une distance ou un temps de parcours', 'o3', 'screen-vitesse', function () { window.Mouvement.Vitesse.start(); }, 'physique'],
    ['Atomes et molécules', 'Assemble des atomes pour former des molécules, ou construis un atome avec ses protons, neutrons et électrons', 'bl', 'screen-mode1-1', function () { if (sandbox) sandbox.clearAll(); }, 'chimie'],
    ['Combustion', 'Allume un combustible avec le silex, attise le feu ou éteins-le : le triangle du feu en action', 'f4', 'screen-cblab', function () { window.Combustion.Lab.start(); }, 'chimie'],
    ['Ions, acides et bases', 'Soude, nitrate d\'argent, flamme et papier pH : identifie des ions et mesure le pH de solutions', 'k3', 'screen-ionlab', function () { window.Lab.bench.start(); }, 'chimie']
  ].filter(function (b) { return b[5] === MODULE; });
  var sandbox = null;

  function buildLabo() {
    var list = document.getElementById('labo-list');
    list.innerHTML = BENCHES.map(function (b, i) {
      return '<button type="button" class="mode-btn mode-btn--' + b[2] + '" data-i="' + i + '">' +
        '<span class="mode-btn__title">' + b[0] + '</span><span class="mode-btn__subtitle">' + b[1] + '</span></button>';
    }).join('');
    list.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-i]');
      if (!btn) return;
      var b = BENCHES[+btn.getAttribute('data-i')];
      open(b[3], 'screen-labo', b[4]);
    });
  }

  function init() {
    var tx = TEXTS[MODULE];
    document.title = tx.title;
    document.getElementById('home-title').textContent = tx.title;
    document.getElementById('home-sub').textContent = tx.sub;
    document.getElementById('labo-sub').textContent = tx.labo;
    wire('btn-lessons', function () { window.Lessons.openMenu(); });
    wire('btn-labo', function () { showScreen('screen-labo'); });
    wire('btn-challenge', function () { window.Challenge.openPage(); });
    wire('btn-back-lessons', function () { showScreen('screen-home'); });
    wire('btn-back-labo', function () { showScreen('screen-home'); });
    BACK_BUTTONS.forEach(function (id) { wire(id, back); });
    buildLabo();
    // Interrupteur du labo « Atomes et molécules » : passe d'un écran à l'autre sans quitter le labo
    document.addEventListener('click', function (e) {
      var b = e.target.closest('.am-switch__btn');
      if (!b || b.classList.contains('on')) return;
      showScreen(b.getAttribute('data-am') === 'atom' ? 'screen-atom-cours' : 'screen-mode1-1');
    });

    // Bac à sable de la paillasse Molécules (celui de « Teste-toi » est
    // initialisé par exercise.js, qui gère aussi son propre écran).
    sandbox = window.Sandbox.create({
      panelEl: document.getElementById('atoms-panel'),
      dropZoneEl: document.getElementById('drop-zone'),
      clearBtnEl: document.getElementById('btn-clear'),
      formulaEl: document.getElementById('formula-brute'),
      nameEl: document.getElementById('formula-name')
    });
  }

  // Pas de zoom par double clic / double tap, dans toute l'appli.
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('DOMContentLoaded', init);

  return {
    showScreen: showScreen,
    open: open,
    back: back,
    current: function () { return current; },
    module: MODULE,
    onShow: function (fn) { listeners.push(fn); },
    sandbox: function () { return sandbox; }
  };
})();
