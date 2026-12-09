// Trophées de l'appli L'énergie : chargé en fin de page, après les scripts de l'appli.
// Le labo de l'énergie mécanique (window.Conservation.create) est suivi de la même façon que les chaînes ci-dessous.
// Les espaces de chaîne d'énergie (Labo, leçons, Challenge) sont créés plus tard, au besoin, par window.Chaine.create :
// on l'enveloppe pour garder chaque espace créé et lire ses chaînes (lab.paths(), voir js/chaine.js).
(function () {
  'use strict';
  var T = window.Trophees, C = window.Chaine;
  if (!T) return;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Chaînes d'énergie : Recyclage et Unlimited power ! ---------- */
  var labs = [];
  if (C && C.create) {
    var creer = C.create;
    C.create = function (host) {
      var lab = creer.apply(this, arguments);
      labs.push({ lab: lab, host: host });
      return lab;
    };
  }
  // Un chemin est fonctionnel quand toutes ses pièces sont « vertes » et toutes ses flèches bien reliées
  // (calcul fait par l'appli même au Challenge, où le vert n'est pas affiché)
  function marche(p) { return p.every(function (t) { return t.ok && t.link; }); }
  function verifierLab(lab) {
    var ch;
    try { ch = lab.paths() || []; } catch (e) { return; }
    var arbres = {};
    ch.forEach(function (p) {
      if (!p.length) return;
      // Unlimited power ! : un chemin qui marche et repasse par le même convertisseur (éolienne → ventilateur → éolienne…)
      if (marche(p)) {
        var vus = {};
        p.forEach(function (t) {
          if (t.kind !== 'conv') return;
          if (vus[t.ref]) T.unlock('unlimited');
          vus[t.ref] = 1;
        });
      }
      var a = arbres[p[0].id] = arbres[p[0].id] || { source: p[0].kind === 'source', ok: true, convs: {} };
      if (!marche(p)) a.ok = false;
      p.forEach(function (t) { if (t.kind === 'conv') a.convs[t.ref] = 1; });
    });
    // Recyclage : une chaîne entière (avec ses fourches) qui part d'une source, qui marche partout,
    // et qui utilise au moins 10 convertisseurs différents
    Object.keys(arbres).forEach(function (k) {
      var a = arbres[k];
      if (a.source && a.ok && Object.keys(a.convs).length >= 10) T.unlock('recyclage');
    });
  }

  /* ---------- Équilibriste : l'objet reste 3 s au sommet de la bosse centrale (16 m), au labo de l'énergie mécanique ---------- */
  // Possible (hauteurs entières) : 16 m sans frottement (tous astres ; sur la Lune aussi « Juste l'air »),
  // et sur la Lune : métal 18 m, bois 22 m. L'objet s'y attarde en roulant presque sans vitesse.
  // Temps compté sur le chrono du labo (state().t) : le mode accéléré ×3 ne change rien, la pause ne compte pas.
  var sims = [], CS = window.Conservation;
  if (CS && CS.create) {
    var creerCs = CS.create;
    CS.create = function (host) {
      var sim = creerCs.apply(this, arguments);
      if (host && host.id === 'conservation-host') sims.push({ sim: sim, host: host, depuis: -1 });
      return sim;
    };
  }
  function verifierSim(x) {
    var s;
    try { s = x.sim.state(); } catch (e) { return; }
    // Sommet de la bosse (16 m ; plus haut que tout autre point d'arrêt possible entre les deux pentes), quasi immobile
    var auSommet = (s.running || s.stopped) && s.h >= 14.5 && s.h <= 16.05 && s.v < 0.1;
    if (!auSommet || x.depuis < 0 || s.t < x.depuis) x.depuis = auSommet ? s.t : -1;
    else if (s.t - x.depuis >= 3) T.unlock('equilibriste');
  }

  /* ---------- Duels ---------- */
  var duelVu = false;
  function duels() {
    var course = $('screen-course'), k = $('cc-kicker');
    var enDuel = !!(course && course.classList.contains('active') && k && /^Duel /.test(k.textContent));
    // Joyeux duelliste : une course de duel a démarré (le titre de la question commence par « Duel XXXX · »)
    if (enDuel && !duelVu) T.unlock('duelliste');
    duelVu = enDuel;
    // Esprit de compétition : écran d'arrivée d'un duel (résultats avec les deux joueurs dessinés), compté une fois
    var fin = document.querySelector('#cc-card .cc-res .cc-duo');
    if (fin && !fin.dataset.pcpCompte) { fin.dataset.pcpCompte = '1'; T.compteur('duels'); }
  }

  /* ---------- Nullos : 5 questions passées (ou chaînes changées) dans une même course du Challenge ---------- */
  // En course : écran de la course affiché, sans l'écran d'arrivée (qui s'affiche sur le même écran)
  T.passer(function (c) { return c.closest('#cc-skip'); }, function () {
    var course = $('screen-course');
    return !!(course && course.classList.contains('active') && !document.querySelector('#cc-card .cc-res'));
  });

  /* ---------- Médaille du Challenge ---------- */
  // L'appli ne garde que le meilleur temps ; la médaille se recalcule avec les seuils actuels (js/challenge-data.js)
  function medaille() {
    var D = window.CHALLENGE_DATA, r = null;
    if (!D || !D.MEDAILLES) return;
    try { r = JSON.parse(localStorage.getItem('energie.challenge.record')); } catch (e) { /* stockage indisponible */ }
    var m = '';
    if (r && typeof r.t === 'number') {
      for (var i = 0; i < D.MEDAILLES.length; i++) if (r.t < D.MEDAILLES[i].max) { m = D.MEDAILLES[i].id; break; }
    }
    T.medaille('energie', m);
  }

  /* ---------- Leçons ---------- */
  // Toutes les leçons, et celles de 5e à part (les leçons de 3e arrivent ensuite)
  function lecons() {
    var L = window.LECONS || [], fait = {};
    try { fait = JSON.parse(localStorage.getItem('energie.lecons.finies')) || {}; } catch (e) { /* stockage indisponible */ }
    var cinq = L.filter(function (l) { return l.niveau === '5e'; });
    var n = function (liste) { return liste.filter(function (l) { return fait[l.id]; }).length; };
    T.lecons('energie', n(L), L.length, n(cinq), cinq.length);
  }

  var tour = 0;
  setInterval(function () {
    labs = labs.filter(function (x) { return document.body.contains(x.host); });
    labs.forEach(function (x) { if (x.host.offsetParent) verifierLab(x.lab); });
    sims.forEach(function (x) { if (x.host.offsetParent) verifierSim(x); });
    duels();
    if (++tour % 4 === 1) { lecons(); medaille(); }
  }, 400);
})();
