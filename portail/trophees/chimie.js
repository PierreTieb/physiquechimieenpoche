// Trophées de l'appli Les Bases de la chimie et de son module Les Bases de la Physique (copie apps/physique, même code,
// <html data-module="physique">) : chargé en fin de page, après les scripts de l'appli
(function () {
  'use strict';
  var T = window.Trophees;
  if (!T) return;
  var $ = function (id) { return document.getElementById(id); };

  // Joyeux duelliste : la page vient d'être rechargée pour lancer un duel (js/challenge.js), la partie démarre
  var duelLance = false;
  // (clé propre à chaque module : chimie-duel-launch, physique-duel-launch)
  try { duelLance = !!(sessionStorage.getItem('chimie-duel-launch') || sessionStorage.getItem('physique-duel-launch')); } catch (e) { /* stockage indisponible */ }

  // Nullos : 5 questions passées dans la même partie du Challenge (Chimie ou Physique)
  var enPartie = false;
  T.passer(function (c) { return c.closest('#ch-pass'); }, function () { return document.body.classList.contains('ch-run'); });

  // Non là c'est trop : des 9 dans toutes les cases de coefficients d'une équation
  document.addEventListener('input', function (e) {
    var i = e.target;
    if (!i.classList || !i.classList.contains('eq-coef')) return;
    var bloc = i.parentElement;
    while (bloc && bloc.querySelectorAll('.eq-coef').length < 2) bloc = bloc.parentElement;
    if (!bloc) return;
    var cases = [].slice.call(bloc.querySelectorAll('.eq-coef'));
    if (cases.every(function (c) { return c.value.trim() === '9'; })) T.unlock('trop');
  }, true);

  // Attention très chaud !! : toutes les couleurs de flamme des ions, vues au bec Bunsen (labos et leçons ;
  // bench : paillasse « Ions, acides et bases » du labo)
  function flammes() {
    var Lb = window.Lab;
    if (!Lb || !Lb.data) return;
    var vues = [];
    ['free', 'test', 'expert', 'bench'].forEach(function (k) {
      try {
        (Lb[k].state().history || []).forEach(function (h) { if (h.test === 'flame' && h.result) vues = T.ajoute('flammes', h.result); });
      } catch (e) { /* labo pas encore ouvert */ }
    });
    var F = Lb.data.tests.flame, toutes = Object.keys(F).map(function (k) { return F[k].name; });
    if (vues.length && toutes.every(function (n) { return vues.indexOf(n) >= 0; })) T.unlock('chaud2');
  }

  // Leçons terminées du module affiché (chimie ou physique ; les trophées de leçons ne concernent pour l'instant que la chimie)
  function lecons() {
    var L = window.LessonsData || [], fait = {}, m = document.documentElement.getAttribute('data-module') === 'physique' ? 'physique' : 'chimie';
    try { fait = JSON.parse(localStorage.getItem('chimie-lessons-done')) || {}; } catch (e) { /* stockage indisponible */ }
    var liste = (L.ofModule ? L.ofModule(m) : L).filter(function (l) { return !l.parent; });
    T.lecons(m, liste.filter(function (l) { return fait[l.id]; }).length, liste.length);
  }

  var n = 0;
  setInterval(function () {
    var r = document.body.classList.contains('ch-run');
    if (r && !enPartie) {
      if (duelLance) { T.unlock('duelliste'); duelLance = false; }
    }
    enPartie = r;
    // Esprit de compétition : fin d'une partie en duel (écran de fin du duel, compté une fois)
    var fin = document.querySelector('#ch-results .ch-res__duel');
    if (fin && !fin.dataset.pcpCompte) { fin.dataset.pcpCompte = '1'; T.compteur('duels'); }
    // Attention super chaud !!! : la température maximale du graphique (500 °C), en leçon, au labo ou au Challenge
    try { if (window.TempLab.state().T >= 499.5) T.unlock('chaud3'); } catch (e) { /* écran pas encore ouvert */ }
    flammes();
    if (++n % 4 === 1) lecons();
  }, 400);
})();
