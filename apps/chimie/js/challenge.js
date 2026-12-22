// challenge.js
// Mode Challenge : 2 minutes pour marquer un maximum de points.
// Avant de commencer, on choisit son niveau : « 4e » (sans les questions de 3e) ou « 3e » (toutes les questions).
// Chaque question est rangée au niveau où la notion arrive (lvl) ; le tri fin des niveaux viendra avec les prochaines notions.
// - Chimie : molécules, transformations, équations, combustion (4e) ; combustion des carburants, atomes, ions, tests, pH (3e) ;
// - Physique : la matière, la masse volumique, trajectoires, référentiels, variation de vitesse (4e) ;
//   décrire un mouvement, calculer une vitesse (3e).
// Barème : 1 point par question à choix, 3 points pour une manipulation, 5 points pour une question de labo.
// Chaque validation fausse retire 1 point à la question en cours ; passer une question coûte 5 secondes.
// Les questions s'affichent sur les écrans des modules existants, sous un bandeau fixe (chrono, score).
// Mode Duel : un code de 4 caractères (qui contient aussi le choix des questions) fixe le tirage au sort ;
// deux élèves qui tapent le même code ont exactement les mêmes questions. Pas de serveur : l'appli
// n'annonce pas de vainqueur, les élèves comparent leurs scores. Un duel ne compte pas dans les meilleurs scores.
window.Challenge = (function () {
  'use strict';

  // Module affiché (data-module de <html>, posé dans le <head>) : la Chimie et la Physique ont chacune leurs questions,
  // leurs meilleurs scores et leurs codes de duel (un code de duel de chimie est refusé en physique, et inversement).
  var PHYSIQUE = document.documentElement.getAttribute('data-module') === 'physique';
  var MOD = PHYSIQUE ? 'physique' : 'chimie';
  var DURATION = 120000, PASS_COST = 5000, KEY = MOD + '-challenge-best', KEY_LVL = MOD + '-challenge-level';
  // Seuils provisoires des médailles : à ajuster après un essai en classe
  var MEDALS = [
    { min: 30, id: 'platine', name: 'de platine' },
    { min: 24, id: 'or', name: 'd\'or' },
    { min: 17, id: 'argent', name: 'd\'argent' },
    { min: 10, id: 'bronze', name: 'de bronze' }
  ];
  // « La totale » a disparu le 2026-12-22 : le niveau 3e contient toutes les questions
  var LEVELS = PHYSIQUE ? [
    { id: '4e', name: 'Niveau 4e', desc: 'La matière, la masse volumique, trajectoires, référentiels et variation de vitesse' },
    { id: '3e', name: 'Niveau 3e', desc: 'Toutes les questions, avec en plus : décrire un mouvement et calculer une vitesse' }
  ] : [
    { id: '4e', name: 'Niveau 4e', desc: 'Molécules, transformations, équations chimiques et combustion' },
    { id: '3e', name: 'Niveau 3e', desc: 'Toutes les questions, avec en plus : combustion des carburants, atomes, ions, tests d\'identification et pH' }
  ];
  function levelOf(id) { return LEVELS.filter(function (l) { return l.id === id; })[0] || LEVELS[1]; }
  // Part des questions à 1, 3 et 5 points dans le tirage
  var TIER_WEIGHT = { 1: .5, 3: .3, 5: .2 };

  var $ = function (id) { return document.getElementById(id); };
  function quiz(spec, h) {
    var Q = window.Ions.expert, P = window.Ions.pools;
    Q.hooks.onSolved = h.onSolved; Q.hooks.onFail = h.onFail; Q.hooks.onNext = h.onNext;
    Q.startExpert({ type: spec.type, ions: spec.ions, pool: spec.ions ? P.ions : P.atoms, shake: false });
  }
  function phLab(kind, h) {
    var X = window.PhLab.challenge;
    X.hooks.onSolved = h.onSolved; X.hooks.onFail = h.onFail;
    X.start(kind);
  }
  // Consigne affichée sous le titre de l'écran (questions de physique faites sur les écrans des leçons et du labo)
  function task(screen, html) {
    var t = $('ch-task');
    if (!t) { t = document.createElement('p'); t.id = 'ch-task'; t.className = 'ch-task'; }
    t.innerHTML = html;
    $(screen).querySelector('h1').insertAdjacentElement('afterend', t);
  }
  // Surveillance d'un état (eau, piston) : fn() est appelée régulièrement jusqu'à la fin de la question
  function poll(fn) { q.timer = setInterval(fn, 150); }
  function MV() { return window.Mouvement; }

  // Changer l'état de l'eau : réaliser le changement d'état demandé (chaque autre changement d'état coûte 1 point)
  var CHANGES = ['Fusion', 'Solidification', 'Vaporisation', 'Liquéfaction'];
  function states(h) {
    var want = CHANGES[Math.floor(Math.random() * 4)], busy = false;
    window.States.start();
    task('screen-states', 'Réalise une <b>' + want.toLowerCase() + '</b> de l\'eau.');
    poll(function () {
      var s = window.States.state();
      if (busy && !s.busy) { if (s.last === want) h.onSolved(); else h.onFail(); }
      busy = s.busy;
    });
  }
  // Propriétés de la matière au piston : à l'élève de choisir l'état et la manipulation
  var PISTON = [
    { t: 'Montre qu\'un gaz est <b>compressible</b>.', ok: function (s) { return s.sub === 'gas' && s.drag && !s.cond && s.ph < s.ref - 20; } },
    { t: 'Montre qu\'un gaz est <b>extensible</b>.', ok: function (s) { return s.sub === 'gas' && s.drag && s.ph > s.ref + 20; } },
    { t: 'Fais <b>se dilater</b> un gaz sans toucher au piston.', ok: function (s) { return s.sub === 'gas' && !s.drag && s.tau > .65 && s.ph > s.ref + 10; } },
    { t: 'Fais <b>se contracter</b> un gaz sans toucher au piston.', ok: function (s) { return s.sub === 'gas' && !s.drag && s.tau < .2 && s.ph < s.ref - 8; } },
    { t: '<b>Liquéfie</b> un gaz.', ok: function (s) { return s.sub === 'gas' && s.cond; } },
    { t: 'Montre qu\'un liquide est <b>incompressible</b>.', ok: function (s) { return s.sub === 'liquid' && s.tried; } },
    { t: 'Montre qu\'un solide est <b>incompressible</b>.', ok: function (s) { return s.sub === 'solid' && s.tried; } }
  ];
  function piston(h) {
    var p = PISTON[Math.floor(Math.random() * PISTON.length)], done = false;
    window.PistonLab.start();
    task('screen-piston', p.t);
    poll(function () { if (!done && p.ok(window.PistonLab.state())) { done = true; h.onSolved(); } });
  }
  // La masse volumique (écrans des leçons 3, 4 et 5 du chapitre)
  function MS() { return window.Masse; }
  function rhoCalc(h) {
    task('screen-rho3', 'Mesure la masse et le volume d\'un liquide, calcule sa masse volumique, puis valide.');
    MS().L3.chal(h);
  }
  function rhoDose(h) {
    task('screen-rho4', 'Calcule, puis verse exactement ce qui est demandé avant de valider (calculatrice autorisée).');
    MS().L4.ask(h);
  }
  function rhoFlotte(h) {
    task('screen-rho5', 'Place l\'objet là où il va s\'arrêter, puis valide.');
    MS().L5.ask(h);
  }
  // La combustion (js/combustion.js)
  function CB() { return window.Combustion; }
  function cbTri(h) { task('screen-cb1', 'Retrouve le <b>combustible</b>, le <b>comburant</b> et la <b>source de chaleur</b>, puis valide.'); CB().Tri.ask(h); }
  function cbFeu(h) { var t = CB().Fight.ask(h); task('screen-cb3', t); }
  function cbEq(lvl) {
    return function (h) { var t = CB().Rx.ask(lvl, h); task('screen-cb2', t + '. Équilibre l\'équation, puis fais réagir.'); };
  }
  // Labo Vitesse : deux valeurs données, la troisième à calculer et à écrire
  function vitesse(h) {
    var V = MV().Vitesse, p = V.problem(), k = ['v', 'd', 't'][Math.floor(Math.random() * 3)];
    var who = p.who.charAt(0).toLowerCase() + p.who.slice(1);           // « un cycliste », « une voiture »…
    task('screen-vitesse', { v: 'Calcule la <b>vitesse</b> d\'' + who + '.', d: 'Calcule la <b>distance</b> parcourue par ' + who + '.', t: 'Calcule le <b>temps de parcours</b> d\'' + who + '.' }[k] +
      ' Écris le résultat dans sa case, puis vérifie.');
    V.ask(p, k, h);
  }

  var KINDS = PHYSIQUE ? [
    { id: 'qcm', lvl: '4e', pts: 1, label: 'Question à choix', screen: 'screen-ch-qcm', qcm: true },
    { id: 'trajSort', lvl: '4e', pts: 3, label: 'Classer des trajectoires', screen: 'screen-mv-traj', run: function (h) {
      task('screen-mv-traj', 'Classe ces 3 objets selon leur trajectoire.'); MV().Traj.challenge(h); } },
    { id: 'varGraph', lvl: '4e', pts: 3, label: 'Reproduire un graphique de vitesse', screen: 'screen-mv-var', run: function (h) {
      task('screen-mv-var', 'Avec le levier, fais varier la vitesse de la voiture pour obtenir ce graphique.'); MV().Var.challenge(h); } },
    { id: 'states', lvl: '4e', pts: 3, label: 'Changer l\'état de l\'eau', screen: 'screen-states', run: states },
    { id: 'piston', lvl: '4e', pts: 3, label: 'Propriétés de la matière', screen: 'screen-piston', run: piston },
    { id: 'rhoCalc', lvl: '4e', pts: 3, label: 'Calculer une masse volumique', screen: 'screen-rho3', run: rhoCalc },
    { id: 'rhoFlotte', lvl: '4e', pts: 3, label: 'Flotter ou couler', screen: 'screen-rho5', run: rhoFlotte },
    { id: 'rhoDose', lvl: '4e', pts: 5, label: 'Verser une masse ou un volume', screen: 'screen-rho4', run: rhoDose },
    { id: 'substance', lvl: '4e', pts: 5, label: 'Identifier une substance', screen: 'screen-temp', run: function (h) { window.TempLab.start('exp', h); } },
    { id: 'vitesse', lvl: '3e', pts: 5, label: 'Calculer une vitesse', screen: 'screen-vitesse', run: vitesse }
  ] : [
    { id: 'qcm', lvl: '4e', pts: 1, label: 'Question à choix', screen: 'screen-ch-qcm', qcm: true },
    { id: 'molId', lvl: '4e', pts: 3, label: 'Identifier une molécule', screen: 'screen-exercise1-2', run: function (h) { window.Exercise.startChallenge('identify', h); } },
    { id: 'molBuild', lvl: '4e', pts: 3, label: 'Construire une molécule', screen: 'screen-exercise1-2', run: function (h) { window.Exercise.startChallenge('build', h); } },
    { id: 'atomBuild', lvl: '3e', pts: 3, label: 'Construire un atome', screen: 'screen-atom-expert-q', run: function (h) { quiz({ type: 'construct', ions: false }, h); } },
    { id: 'atomId', lvl: '3e', pts: 3, label: 'Identifier un atome', screen: 'screen-atom-expert-q', run: function (h) { quiz({ type: 'identify', ions: false }, h); } },
    { id: 'ionBuild', lvl: '3e', pts: 3, label: 'Construire un ion', screen: 'screen-atom-expert-q', run: function (h) { quiz({ type: 'construct', ions: true }, h); } },
    { id: 'ionId', lvl: '3e', pts: 3, label: 'Identifier un ion', screen: 'screen-atom-expert-q', run: function (h) { quiz({ type: 'identify', ions: true }, h); } },
    { id: 'cbTri', lvl: '4e', pts: 3, label: 'Le triangle du feu', screen: 'screen-cb1', run: cbTri },
    { id: 'cbFeu', lvl: '4e', pts: 3, label: 'Éteindre un feu', screen: 'screen-cb3', run: cbFeu },
    { id: 'cbEq', lvl: '4e', pts: 5, label: 'Équilibrer une combustion', screen: 'screen-cb2', run: cbEq(1) },
    { id: 'cbEq3', lvl: '3e', pts: 5, label: 'La combustion d\'un carburant', screen: 'screen-cb2', run: cbEq(2) },
    { id: 'eqWrite', lvl: '4e', pts: 5, label: 'Écrire une équation', screen: 'screen-expert', run: function (h) { window.Expert.startOne('write', h, game.sigs); } },
    { id: 'eqBalance', lvl: '4e', pts: 5, label: 'Équilibrer une équation', screen: 'screen-expert', run: function (h) { window.Expert.startOne('balance', h, game.sigs); } },
    { id: 'ionLab', lvl: '3e', pts: 5, label: 'Identifier un ion au labo', screen: 'screen-atom-expert-lab',
      run: function (h) { var X = window.Lab.expert; X.hooks.onSolved = h.onSolved; X.hooks.onFail = h.onFail; X.hooks.onNext = h.onNext; X.hooks.nextLabel = 'Question suivante'; X.start(); } },
    { id: 'phMeasure', lvl: '3e', pts: 5, label: 'Mesurer un pH', screen: 'screen-phlab-ch', run: function (h) { phLab('measure', h); } },
    { id: 'phIdentify', lvl: '3e', pts: 5, label: 'Identifier une solution par son pH', screen: 'screen-phlab-ch', run: function (h) { phLab('identify', h); } }
  ];

  var game = null, q = null, token = 0, tick = 0, popT = 0, lastLevel = null;

  /* ---------- Duel : code et tirage au sort commun ---------- */
  // 32 caractères faciles à lire et à taper (ni O/0, ni I/1) ; 4 caractères = un peu plus d'un million de codes.
  // Le nombre n que représente le code donne le tirage ; n % 3 donne le niveau (0 : 4e, 1 : 3e ; 2, l'ancienne « totale »,
  // vaut désormais 3e) et (n ÷ 3) % 2 le module : 0 pour la Chimie, 1 pour la Physique (n % 6 = module × 3 + niveau).
  var ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', NCODES = 32 * 32 * 32 * 32, KEY_DUEL = MOD + '-duel-launch';
  var MOD_N = PHYSIQUE ? 1 : 0;
  function codeModule(code) { return Math.floor(codeToNum(code) / 3) % 2; }
  var nativeRandom = Math.random;
  function codeToNum(c) {
    c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length !== 4) return -1;
    var n = 0;
    for (var i = 0; i < 4; i++) { var d = ABC.indexOf(c[i]); if (d < 0) return -1; n = n * 32 + d; }
    return n;
  }
  function numToCode(n) { var s = ''; for (var i = 0; i < 4; i++) { s = ABC[n % 32] + s; n = Math.floor(n / 32); } return s; }
  function duelLevel(code) { return codeToNum(code) % 3 === 0 ? '4e' : '3e'; }
  // Code au hasard dont le reste par 6 désigne le module et le niveau
  function newCode(lvl) {
    var r = MOD_N * 3 + (lvl === '4e' ? 0 : 1), n = Math.floor(nativeRandom() * NCODES);
    n = n - n % 6 + r;
    return numToCode(n >= NCODES ? n - 6 : n);
  }
  // Revanche : code suivant calculé à partir du précédent, le même chez les deux joueurs, mêmes module et questions
  function rematchCode(code) {
    var n = codeToNum(code), r = n % 6, m = (n * 7919 + 104729) % NCODES;
    m = m - m % 6 + r;
    return numToCode(m >= NCODES ? m - 6 : m);
  }
  // Générateur pseudo-aléatoire (mulberry32), re-semé à chaque question à partir du code et du numéro de la question :
  // une erreur, un confetti ou une animation chez un joueur ne décale pas la suite des questions de l'autre.
  function seeded(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seedQuestion(n) { Math.random = seeded(Math.imul(codeToNum(game.duel) + 1, 2654435761) ^ Math.imul(n + 1, 40503)); }

  /* ---------- Meilleurs scores, mémorisés dans le navigateur ---------- */
  function readBest() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function writeBest(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
  function medal(score) { for (var i = 0; i < MEDALS.length; i++) if (score >= MEDALS[i].min) return MEDALS[i]; return null; }
  function pts(n) { return n + ' point' + (Math.abs(n) > 1 ? 's' : ''); }
  function medalHtml(md, cls) {
    if (!md) return '<div class="ch-nomedal' + (cls === 'medal--mini' ? ' medal--mini' : '') + '" aria-hidden="true">🎗️</div>';
    return '<div class="medal medal--' + md.id + (cls ? ' ' + cls : '') + '" role="img" aria-label="Médaille ' + md.name + '">' +
      '<span class="medal__ribbon"></span><span class="medal__disc"><span class="medal__ring"></span><span class="medal__star">★</span><span class="medal__shine"></span></span>' +
      '<i class="medal__spark"></i><i class="medal__spark"></i><i class="medal__spark"></i></div>';
  }

  function renderBests() {
    var b = readBest();
    $('ch-bests').innerHTML = '<h2 class="ch-bests__title">Mes meilleurs scores</h2><div class="ch-bests__list">' + LEVELS.map(function (l) {
      var r = b[l.id];
      return '<div class="ch-best">' + (r ? medalHtml(medal(r.score), 'medal--mini') : '<div class="ch-best__none" aria-hidden="true">—</div>') +
        '<span class="ch-best__name">' + l.name + '</span><b class="ch-best__score">' + (r ? pts(r.score) : 'pas encore joué') + '</b></div>';
    }).join('') + '</div>';
    var top = LEVELS.reduce(function (m, l) { return b[l.id] && b[l.id].score > m ? b[l.id].score : m; }, -1);
    var hb = $('home-best');
    hb.textContent = top >= 0 ? 'Meilleur score : ' + pts(top) : '';
    hb.hidden = top < 0;
  }

  function openPage() {
    renderBests();
    window.App.showScreen('screen-challenge');
  }

  /* ---------- Choix du niveau (duel : avant de créer le code) ---------- */
  function begin(duel) {
    try { lastLevel = localStorage.getItem(KEY_LVL) || lastLevel; } catch (e) { /* stockage indisponible */ }
    if (lastLevel && !LEVELS.some(function (l) { return l.id === lastLevel; })) lastLevel = null;   // ancienne « totale »
    var html = '<h2 class="eq-catalog-title">Quel niveau ?</h2><p class="pop-text">' +
      (duel ? 'Choisis le niveau du duel : ton adversaire aura exactement les mêmes questions.' : 'Choisis le niveau de ta partie de 2 minutes.') + '</p>' +
      '<div class="ch-levels" role="radiogroup">' + LEVELS.map(function (l) {
        return '<button type="button" class="ch-level' + (l.id === lastLevel ? ' on' : '') + '" role="radio" aria-checked="' + (l.id === lastLevel) + '" data-pop="lvl" data-lvl="' + l.id + '">' +
          '<span class="ch-level__box" aria-hidden="true"></span><span><b>' + l.name + '</b><small>' + l.desc + '</small></span></button>';
      }).join('') + '</div>' +
      '<div class="ex-actions"><button type="button" class="btn-secondary" data-pop="close">Annuler</button>' +
      '<button type="button" class="btn-primary ch-go" data-pop="go"' + (lastLevel ? '' : ' disabled') + '>' + (duel ? 'Créer le code' : 'C\'est parti !') + '</button></div>';
    window.Pop.open(html, function (a, b) {
      if (a === 'lvl') {
        lastLevel = b.getAttribute('data-lvl');
        document.querySelectorAll('.ch-level').forEach(function (x) {
          var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on);
        });
        document.querySelector('.ch-go[data-pop="go"]').disabled = false;
      } else if (a === 'go' && lastLevel) {
        try { localStorage.setItem(KEY_LVL, lastLevel); } catch (e) { /* stockage indisponible */ }
        if (duel) { showCode(newCode(lastLevel), 'create'); return; }
        var lv = lastLevel;
        calcReady(levelOf(lv).name, function () { startGame(lv); });
      }
    });
  }

  /* ---------- Duel : créer, rejoindre, lancer ---------- */
  var DUO_SVG = '<svg class="ch-duo" viewBox="0 0 120 56" aria-hidden="true"><circle cx="24" cy="15" r="9" fill="currentColor"/><path d="M8 54v-8a16 16 0 0 1 32 0v8z" fill="currentColor"/>' +
    '<path d="M64 4L50 30h10l-6 22 18-30H61l7-18z" fill="#FFD84D" stroke="#B8860B" stroke-width="2" stroke-linejoin="round"/>' +
    '<circle cx="96" cy="15" r="9" fill="currentColor"/><path d="M80 54v-8a16 16 0 0 1 32 0v8z" fill="currentColor"/></svg>';
  function openDuel() {
    window.Pop.open('<h2 class="eq-catalog-title">Mode Duel</h2>' + DUO_SVG +
      '<p class="pop-text">Un joueur crée le duel et donne le code à l\'autre : vous aurez exactement les mêmes questions. À la fin, comparez vos scores !</p>' +
      '<div class="pop-choices">' +
      '<button type="button" class="mode-btn mode-btn--yellow" data-pop="create"><span class="mode-btn__title">Créer un duel</span><span class="mode-btn__subtitle">Choisis le niveau et obtiens un code</span></button>' +
      '<button type="button" class="mode-btn mode-btn--orange" data-pop="join"><span class="mode-btn__title">Rejoindre un duel</span><span class="mode-btn__subtitle">Tape le code de ton adversaire</span></button>' +
      '</div><button type="button" class="btn-secondary" data-pop="close">Annuler</button>', function (a) {
      if (a === 'create') begin(true);
      else if (a === 'join') openJoin();
    });
  }
  function openJoin(err) {
    window.Pop.open('<h2 class="eq-catalog-title">Rejoindre un duel</h2><p class="pop-text">Tape le code à 4 caractères de ton adversaire.</p>' +
      '<input class="ch-code-in" id="ch-code-in" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Code du duel">' +
      (err ? '<p class="ch-code-err">' + err + '</p>' : '') +
      '<div class="ex-actions"><button type="button" class="btn-secondary" data-pop="close">Annuler</button>' +
      '<button type="button" class="btn-primary ch-go" data-pop="ok">Valider</button></div>', function (a) {
      if (a !== 'ok') return;
      var c = $('ch-code-in').value;
      if (codeToNum(c) < 0) openJoin('Ce code n\'existe pas : vérifie les 4 caractères avec ton adversaire.');
      else if (codeModule(c) !== MOD_N) openJoin('Ce code est celui d\'un duel ' + (MOD_N ? 'de chimie : rejoins-le depuis le Challenge des Bases de la chimie.' : 'de physique : rejoins-le depuis le Challenge des Bases de la physique.'));
      else showCode(c.toUpperCase().replace(/[^A-Z0-9]/g, ''), 'join');
    }, { lock: true });
    var inp = $('ch-code-in');
    inp.addEventListener('input', function () { inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') document.querySelector('[data-pop="ok"]').click(); });
    setTimeout(function () { inp.focus(); }, 50);
  }
  // mode : 'create' (code créé), 'join' (code tapé) ou 'rematch' (code de la revanche)
  function showCode(code, mode) {
    var created = mode === 'create';
    window.Pop.open('<h2 class="eq-catalog-title">' + ({ create: 'Ton code de duel', join: 'Duel trouvé !', rematch: 'Revanche !' })[mode] + '</h2>' +
      '<p class="ch-code">' + code + '</p><p class="ch-code-lvl">' + levelOf(duelLevel(code)).name + '</p>' +
      '<p class="pop-text">' + (created ? 'Donne ce code à ton adversaire. Quand vous êtes prêts tous les deux, lancez la partie en même temps !'
        : 'Quand vous êtes prêts tous les deux, lancez la partie en même temps !') + '</p>' +
      '<div class="ex-actions"><button type="button" class="btn-secondary" data-pop="close">Annuler</button>' +
      '<button type="button" class="btn-primary ch-go" data-pop="launch">Lancer la partie</button></div>', function (a) {
      if (a === 'launch') launchDuel(code);
    }, { lock: true });
  }
  // La page est rechargée avant un duel : les modules repartent de zéro (ils évitent de reposer leurs derniers tirages),
  // et les deux joueurs ont alors les mêmes questions, quoi qu'ils aient fait avant.
  function launchDuel(code) {
    try { sessionStorage.setItem(KEY_DUEL, code); } catch (e) { return calcReady('Duel ' + code, function () { startGame(duelLevel(code), code); }); }
    location.reload();
  }
  function resumeDuel() {
    var code = null;
    try { code = sessionStorage.getItem(KEY_DUEL); sessionStorage.removeItem(KEY_DUEL); } catch (e) { /* stockage indisponible */ }
    if (codeToNum(code) < 0) return;
    window.App.showScreen('screen-challenge');
    var n = 3;
    calcReady('Duel ' + code + ' · ' + levelOf(duelLevel(code)).name, function count() {
      window.Pop.open('<p class="pop-kicker">Duel ' + code + ' · ' + levelOf(duelLevel(code)).name + '</p><p class="ch-count">' + (n || 'Partez !') + '</p>', null, { lock: true });
      if (n-- > 0) setTimeout(count, 800);
      else setTimeout(function () { window.Pop.close(); startGame(duelLevel(code), code); }, 600);
    });
  }
  // Avant chaque partie (solo ou duel, tous niveaux pour l'instant) : prévenir que la calculatrice peut servir.
  // Le chrono ne part qu'au clic sur « Prêt » (comme le mode difficile de Conversion training).
  var CALC_SVG = '<svg class="ch-calc" viewBox="0 0 64 80" aria-hidden="true"><rect x="4" y="4" width="56" height="72" rx="9" fill="#3E4C5A"/>' +
    '<rect x="11" y="11" width="42" height="17" rx="3" fill="#CFE8D2"/><text x="49" y="24.5" text-anchor="end" font-family="Nunito, sans-serif" font-weight="800" font-size="11" fill="#2E3A46">0,92</text>' +
    [0, 1, 2, 3].map(function (c) { return [0, 1, 2].map(function (r) {
      return '<rect x="' + (11 + c * 11) + '" y="' + (35 + r * 13) + '" width="9" height="10" rx="2.5" fill="' + (c === 3 ? '#F4A940' : '#E8EEF3') + '"/>'; }).join(''); }).join('') + '</svg>';
  function calcReady(kicker, go) {
    window.Pop.open('<p class="pop-kicker">' + kicker + '</p><h2 class="eq-catalog-title">Prends ta calculatrice</h2>' + CALC_SVG +
      '<p class="pop-text">La calculatrice peut être nécessaire dans ce challenge. Le chrono démarre quand tu cliques sur « Prêt ».</p>' +
      '<div class="ex-actions"><button type="button" class="btn-secondary" data-pop="close">Annuler</button>' +
      '<button type="button" class="btn-primary" data-pop="ready">Prêt</button></div>', function (a) {
      if (a !== 'ready') return;
      window.Pop.close();
      go();
    }, { lock: true });
  }

  /* ---------- Partie ---------- */
  function startGame(lvl, duel) {
    game = { lvl: lvl, duel: duel || null, n: 0, score: 0, endAt: Date.now() + DURATION, log: [], sigs: [], last: null, over: false };
    document.body.classList.add('ch-run');
    $('ch-hud').hidden = false;
    $('ch-score').textContent = '0';
    clearInterval(tick);
    tick = setInterval(updateTime, 200);
    updateTime();
    nextQuestion();
  }
  function remaining() { return Math.max(0, game.endAt - Date.now()); }
  function updateTime() {
    if (!game || game.over) return;
    var ms = remaining(), s = Math.ceil(ms / 1000);
    $('ch-time').textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
    $('ch-time').classList.toggle('ch-hud__time--end', s <= 20);
    if (ms <= 0) endGame();
  }

  function pickKind() {
    var pool = KINDS.filter(function (k) { return game.lvl === '3e' || k.lvl === '4e'; });
    var r = Math.random(), tier = r < TIER_WEIGHT[1] ? 1 : (r < TIER_WEIGHT[1] + TIER_WEIGHT[3] ? 3 : 5);
    var list = pool.filter(function (k) { return k.pts === tier && k.id !== game.last; });
    if (!list.length) list = pool.filter(function (k) { return k.id !== game.last; });
    return list[Math.floor(Math.random() * list.length)];
  }

  function nextQuestion() {
    cleanup();
    if (!game || game.over) return;
    if (game.duel) seedQuestion(game.n++);
    var k = pickKind(), t = ++token;
    game.last = k.id;
    q = { kind: k, stake: k.pts, token: t, done: false };
    updateStake();
    window.Pop.close();
    window.App.showScreen(k.screen);
    if (k.qcm) {
      var cats = window.Qcm.CATS[game.lvl === '4e' ? '4e' : '3e'];
      var host = $('ch-qcm-host');
      host.innerHTML = '';
      var head = document.createElement('p');
      head.className = 'ch-qhead';
      head.textContent = k.label + ' · 1 point';
      var body = document.createElement('div');
      host.appendChild(head); host.appendChild(body);
      window.Qcm.render(body, window.Qcm.make(cats), function (ok) {
        if (t !== token) return;
        if (ok) solved(t);
        else { q.stake = 0; updateStake(); finishQuestion(t, 'fail', 1900); }
      });
      return;
    }
    k.run({
      onSolved: function () { solved(t); },
      onFail: function () { failed(t); },
      onNext: function () { if (t === token && q.done) nextQuestion(); }
    });
  }

  function updateStake() {
    var s = $('ch-stake');
    s.textContent = q.stake + ' pt' + (q.stake > 1 ? 's' : '');
    s.classList.toggle('ch-hud__stake--zero', q.stake === 0);
  }
  function popMsg(text, good) {
    var p = $('ch-pop');
    p.textContent = text;
    p.className = 'ch-hud__pop ' + (good ? 'ch-hud__pop--good' : 'ch-hud__pop--bad');
    void p.offsetWidth;
    p.classList.add('show');
    clearTimeout(popT);
    popT = setTimeout(function () { p.classList.remove('show'); }, 1100);
  }

  function solved(t) {
    if (!q || t !== token || q.done) return;
    game.score += q.stake;
    $('ch-score').textContent = game.score;
    popMsg('+' + q.stake, true);
    finishQuestion(t, 'ok', 1400);
  }
  function failed(t) {
    if (!q || t !== token || q.done || q.stake === 0) return;
    q.stake--;
    updateStake();
    popMsg('−1', false);
  }
  // Fin d'une question : on la note dans le récapitulatif puis on enchaîne
  function finishQuestion(t, status, delay) {
    q.done = true;
    game.log.push({ label: q.kind.label, max: q.kind.pts, got: status === 'ok' ? q.stake : 0, status: status });
    setTimeout(function () { if (t === token && game && !game.over) nextQuestion(); }, delay);
  }
  function pass() {
    if (!game || game.over || !q || q.done) return;
    q.done = true;
    game.log.push({ label: q.kind.label, max: q.kind.pts, got: 0, status: 'pass' });
    game.endAt -= PASS_COST;
    popMsg('−5 s', false);
    updateTime();
    if (!game.over) nextQuestion();
  }

  // Arrête ce qui tourne encore sur l'écran de la question précédente
  function cleanup() {
    var t = $('ch-task');
    if (t) t.parentNode.removeChild(t);
    if (!q) return;
    clearInterval(q.timer);
    var id = q.kind.id;
    if (id === 'substance' && window.TempLab) window.TempLab.stop();
    if (/^ph/.test(id)) window.PhLab.challenge.stop();
    if (id === 'trajSort') MV().Traj.quit();
    if (id === 'varGraph') MV().Var.quit();
    if (id === 'vitesse') MV().Vitesse.quit();
    if (id === 'states') window.States.stop();
    if (id === 'piston') window.PistonLab.stop();
    if (id === 'rhoCalc') MS().L3.quit();
    if (id === 'rhoDose') MS().L4.quit();
    if (id === 'rhoFlotte') MS().L5.quit();
    if (id === 'cbTri') CB().Tri.quit();
    if (id === 'cbFeu') CB().Fight.quit();
    if (/^cbEq/.test(id)) CB().Rx.quit();
  }

  function stopGame() {
    clearInterval(tick);
    Math.random = nativeRandom;
    if (game) game.over = true;
    token++;
    cleanup();
    q = null;
    document.body.classList.remove('ch-run');
    $('ch-hud').hidden = true;
    window.Pop.close();
  }

  /* ---------- Fin de partie : médaille, record, récapitulatif ---------- */
  function endGame() {
    if (!game || game.over) return;
    if (q && !q.done) game.log.push({ label: q.kind.label, max: q.kind.pts, got: 0, status: 'time' });
    stopGame();
    if (game.duel) return duelResults();
    var sc = game.score, md = medal(sc), all = readBest(), prev = all[game.lvl], record = !prev || sc > prev.score;
    if (record) { all[game.lvl] = { score: sc, medal: md ? md.id : null, date: new Date().toISOString() }; writeBest(all); }
    var nextMd = MEDALS.slice().reverse().filter(function (m) { return m.min > sc; })[0];
    var ok = game.log.filter(function (r) { return r.status === 'ok'; }).length;
    $('ch-results').innerHTML =
      (md && md.id === 'platine' ? '<div class="ch-banner"><span>Champion de la ' + MOD + ' !</span></div>' : '') +
      medalHtml(md, 'medal--big') +
      '<h1 class="app-title ch-res__title">' + (md ? 'Médaille ' + md.name + ' !' : 'Pas de médaille cette fois') + '</h1>' +
      '<p class="ch-res__score"><b>' + sc + '</b> ' + (sc > 1 ? 'points' : 'point') + '</p>' +
      '<p class="ch-res__lvl">' + levelOf(game.lvl).name + ' · ' + ok + ' question' + (ok > 1 ? 's' : '') + ' réussie' + (ok > 1 ? 's' : '') + '</p>' +
      '<p class="app-subtitle ch-res__msg">' + (!md ? 'Il te manque ' + pts(nextMd.min - sc) + ' pour la médaille de bronze. Entraîne-toi avec les leçons et retente ta chance !'
        : (nextMd ? 'Bravo ! Encore ' + pts(nextMd.min - sc) + ' et tu décroches la médaille suivante.' : 'Score exceptionnel ! Félicitations !')) + '</p>' +
      (record ? '<p class="ch-record">🏆 Nouveau meilleur score !</p>' : '<p class="ch-res__best">Meilleur score : ' + pts(prev.score) + '</p>') +
      '<div class="ch-res__card"><h2>Récapitulatif</h2>' + recapHtml(game.log) + '</div>' +
      '<div class="ex-actions"><button type="button" class="btn-secondary" data-do="home">Accueil</button>' +
      '<button type="button" class="btn-primary ch-go" data-do="again">Rejouer</button></div>';
    window.App.showScreen('screen-ch-results');
    renderBests();
    if (md) setTimeout(function () { burst(); if (md.id === 'platine') setTimeout(burst, 700); }, 400);
  }
  // Fin d'un duel : le score et le code, sans vainqueur (l'appli ne connaît pas le score de l'adversaire) ni record
  function duelResults() {
    var sc = game.score, ok = game.log.filter(function (r) { return r.status === 'ok'; }).length;
    $('ch-results').innerHTML =
      '<div class="ch-res__duel">' + DUO_SVG + '</div>' +
      '<h1 class="app-title ch-res__title">Fin du duel !</h1>' +
      '<p class="ch-res__score"><b>' + sc + '</b> ' + (sc > 1 ? 'points' : 'point') + '</p>' +
      '<p class="ch-res__lvl">Duel ' + game.duel + ' · ' + levelOf(game.lvl).name + ' · ' + ok + ' question' + (ok > 1 ? 's' : '') + ' réussie' + (ok > 1 ? 's' : '') + '</p>' +
      '<p class="app-subtitle ch-res__msg">Compare ton score avec celui de ton adversaire : le plus grand score gagne le duel !</p>' +
      '<div class="ch-res__card"><h2>Récapitulatif</h2>' + recapHtml(game.log) + '</div>' +
      '<div class="ex-actions"><button type="button" class="btn-secondary" data-do="home">Accueil</button>' +
      '<button type="button" class="btn-primary ch-go" data-do="rematch">Revanche</button></div>' +
      '<p class="ch-res__hint">Revanche : de nouvelles questions, les mêmes pour vous deux si vous la lancez tous les deux.</p>';
    window.App.showScreen('screen-ch-results');
  }
  function recapHtml(log) {
    if (!log.length) return '<p class="muted">Aucune question.</p>';
    var STATUS = { ok: '', fail: 'ratée', pass: 'passée', time: 'temps écoulé' };
    return '<table class="ch-recap"><tbody>' + log.map(function (r, i) {
      return '<tr class="ch-recap--' + r.status + '"><th><span class="ch-recap__n">' + (i + 1) + '</span>' + r.label +
        (STATUS[r.status] ? ' <small>' + STATUS[r.status] + '</small>' : '') + '</th>' +
        '<td class="ch-recap__pts">' + (r.got > 0 ? '+' + r.got : '0') + '<small>/' + r.max + '</small></td></tr>';
    }).join('') + '</tbody></table>';
  }
  function burst() {
    if (!window.Confetti || !$('confetti-canvas')) return;
    try { window.Confetti.burst($('confetti-canvas')); } catch (e) { /* décoratif */ }
  }

  function askQuit() {
    window.Pop.open('<h2 class="eq-catalog-title">Quitter la partie ?</h2><p class="pop-text">Ta partie en cours sera perdue et ton score ne sera pas enregistré.</p>' +
      '<div class="ex-actions"><button type="button" class="btn-secondary ch-danger" data-pop="quit">Quitter</button>' +
      '<button type="button" class="btn-primary" data-pop="close">Continuer la partie</button></div>', function (a) {
      if (a === 'quit') { stopGame(); game = null; openPage(); }
    });
  }

  function init() {
    if (PHYSIQUE) {
      var r = document.querySelectorAll('#screen-challenge .ch-rule span');
      r[1].textContent = 'Manipuler : trajectoires, vitesse, eau, piston, masse volumique, flotter ou couler';
      r[2].textContent = 'Calculer : une vitesse, une masse ou un volume ; identifier une substance';
    }
    renderBests();
    $('btn-ch-solo').addEventListener('click', function () { begin(false); });
    $('btn-ch-duel').addEventListener('click', openDuel);
    $('btn-back-challenge').addEventListener('click', function () { window.App.showScreen('screen-home'); });
    $('ch-quit').addEventListener('click', askQuit);
    $('ch-pass').addEventListener('click', pass);
    $('ch-results').addEventListener('click', function (e) {
      var b = e.target.closest('[data-do]');
      if (!b) return;
      var d = b.getAttribute('data-do');
      if (d === 'again') { openPage(); begin(false); }
      else if (d === 'rematch') { var c = rematchCode(game.duel); openPage(); showCode(c, 'rematch'); }
      else window.App.showScreen('screen-home');
    });
    // Après le rechargement qui lance un duel (après les autres initialisations de la page)
    setTimeout(resumeDuel, 0);
  }

  document.addEventListener('DOMContentLoaded', init);
  return { openPage: openPage };
})();
