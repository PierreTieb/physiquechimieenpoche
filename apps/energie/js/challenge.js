// ===== Mode Challenge : une course contre la montre (niveau 5e) =====
// Épreuve 1 : 5 questions à choix (3 propositions). Épreuve 2 : 3 chaînes à construire dans le labo,
// de plus en plus difficiles. Chaque erreur ajoute des secondes de pénalité au chrono ; le meilleur temps est gardé.
// Mode Duel : un code de 4 caractères fixe tous les tirages (questions, ordre des propositions, chaînes) :
// deux élèves qui tapent le même code ont exactement la même course. Pas de serveur : l'appli n'annonce pas
// de vainqueur, les élèves comparent leurs temps. Un duel ne compte pas dans le record.
// Données : js/challenge-data.js.
window.Challenge = (function () {
  'use strict';

  var D = window.CHALLENGE_DATA, F = window.CHAINE_DATA.FORMES, A = window.Activites;
  var PEN = D.PENALITE, NB_Q = 5, KEY = 'energie.challenge.record';
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Outils ---------- */
  function shuffle(a, r) { r = r || Math.random; a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function readRecord() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function writeRecord(r) { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) { /* rien */ } }
  // 83,4 s → « 1:23 » (chrono) ou « 1 min 23 s » (résultats)
  function horloge(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function duree(s) { s = Math.floor(s); var m = Math.floor(s / 60), r = s % 60; return m ? m + ' min ' + ('0' + r).slice(-2) + ' s' : r + ' s'; }
  function nomForme(f) { var n = F[f].nom; return n.charAt(0).toLowerCase() + n.slice(1); }

  // Mise en évidence des mots clés : {c:consommée} {p:produite} {o:la lampe} {s:source} {n:n'est pas} {f:electrique}
  function texte(t) {
    return t.replace(/\{([cposnf]):([^}]*)\}/g, function (m, k, v) {
      if (k === 'f') return '<b class="k-f" style="color:' + F[v].stroke + '">' + nomForme(v) + '</b>';
      return '<b class="k-' + k + '">' + v + '</b>';
    });
  }
  // Une réponse : flèche d'énergie, ou icône + nom (même cadre pour une source et un convertisseur : pas d'indice)
  function reponse(r) {
    var k = r.slice(0, 1), id = r.slice(2);
    if (k === 'f') return A.fleche(id, F[id].abr);
    var d = window.Chaine.REF['source:' + id] || window.Chaine.REF['conv:' + id];
    return '<span class="cq-obj">' + pastel(ICONE(id), 'cq-obj__ico') + '<span>' + (d ? d.nom : id) + '</span></span>';
  }
  // Petite chaîne d'une question « convertisseur caché »
  function chaine(items) {
    return A.mini(items.map(function (x) {
      if (x === '?') return ['cache'];
      var k = x.slice(0, 1), v = x.slice(2);
      if (k === 's') return ['source', v];
      if (k === 'c') return ['conv', v];
      var f = v.split('+');
      return f.length > 1 ? ['fourche', f.map(function (y) { return [y, F[y].abr]; })] : ['fleche', v, F[v].abr];
    }));
  }

  /* ---------- Tirages : tous dépendent d'un nombre (la graine) ---------- */
  // Générateur pseudo-aléatoire (mulberry32). Chaque tirage a sa propre suite, calculée à partir de la graine,
  // du type de tirage et de son numéro : une erreur ou un « Changer » chez un joueur ne décale rien chez l'autre.
  function seeded(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rng(quoi, n) { return seeded(Math.imul(run.seed + 1, 2654435761) ^ Math.imul(quoi * 977 + n + 1, 40503)); }

  /* ---------- Duel : le code ---------- */
  // 32 caractères faciles à lire et à taper (ni O/0, ni I/1) ; 4 caractères = un peu plus d'un million de codes.
  var ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', NCODES = 32 * 32 * 32 * 32;
  function nettoie(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function codeToNum(c) {
    c = nettoie(c);
    if (c.length !== 4) return -1;
    var n = 0;
    for (var i = 0; i < 4; i++) { var d = ABC.indexOf(c[i]); if (d < 0) return -1; n = n * 32 + d; }
    return n;
  }
  function numToCode(n) { var s = ''; for (var i = 0; i < 4; i++) { s = ABC[n % 32] + s; n = Math.floor(n / 32); } return s; }
  function newCode() { return numToCode(Math.floor(Math.random() * NCODES)); }
  // Revanche : code suivant calculé à partir du précédent, le même chez les deux joueurs
  function rematchCode(code) { return numToCode((codeToNum(code) * 7919 + 104729) % NCODES); }

  /* ---------- Chrono ---------- */
  // Temps affiché = temps écoulé (hors pauses) + pénalités
  var run = null, tick = null;
  function ecoule() { return run ? run.base + (run.from ? (performance.now() - run.from) / 1000 : 0) : 0; }
  function total() { return ecoule() + (run ? run.pen : 0); }
  function marche() { if (run && !run.from) run.from = performance.now(); }
  function pause() { if (run && run.from) { run.base += (performance.now() - run.from) / 1000; run.from = 0; } }
  function affiche() { $('cc-time').textContent = horloge(total()); }
  // epreuve : 1 (questions) ou 2 (chaînes) ; le nombre de pénalités de chaque épreuve sert au détail final
  function penalite(s, epreuve) {
    run.pen += s;
    run.nb[epreuve]++;
    affiche();
    var p = $('cc-pen');
    p.textContent = '+' + s + ' s';
    p.classList.remove('show'); void p.offsetWidth; p.classList.add('show');
    var c = $('cc-chrono');
    c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit');
  }

  /* ---------- Course ---------- */
  var questions = [], qi = 0, niveau = 0, mission = null, tirs = [0, 0, 0], lab = null, busy = false;

  // 5 types différents parmi 6, une question de chaque
  function tirerQuestions() {
    var parType = {}, r = rng(1, 0);
    D.QUESTIONS.forEach(function (q) { (parType[q.type] = parType[q.type] || []).push(q); });
    return shuffle(Object.keys(parType).sort(), r).slice(0, NB_Q).map(function (t) { return parType[t][Math.floor(r() * parType[t].length)]; });
  }
  // Chaînes d'un niveau dans un ordre propre à la partie ; « Changer » passe à la suivante (on fait le tour avant de revoir une chaîne)
  function tirerChaine(n) {
    var ordre = shuffle(D.CHAINES[n], rng(3, n));
    return ordre[tirs[n]++ % ordre.length];
  }
  function prefixe() { return run && run.duel ? 'Duel ' + run.duel + ' · ' : ''; }

  // code : code du duel (rien en solo)
  function start(code) {
    run = { base: 0, from: 0, pen: 0, nb: { 1: 0, 2: 0 }, duel: code || null,
      seed: code ? codeToNum(code) : Math.floor(Math.random() * NCODES) };
    questions = tirerQuestions(); qi = 0; niveau = 0; tirs = [0, 0, 0]; busy = false;
    App.show('screen-course');
    affiche();
    clearInterval(tick);
    tick = setInterval(affiche, 250);
    // Duel : le compte à rebours a déjà eu lieu, la course part tout de suite (en même temps chez les deux joueurs)
    if (code) { marche(); montrerQuestion(); return; }
    modal(tableau1() + '<div class="lc-actions"><button type="button" class="lc-btn lc-btn--go" data-do="go1">Partez !</button></div>');
  }

  // Petits tableaux présentés avant chaque épreuve (seul endroit où les pénalités sont expliquées)
  function tableau(n, titre, lignes) {
    return '<p class="lc-modal__kicker">Épreuve ' + n + ' / 2</p><h2 class="lc-modal__title">' + titre + '</h2>' +
      '<table class="cc-tab"><tbody>' + lignes.map(function (l) {
        return '<tr' + (l[2] ? ' class="cc-tab__pen"' : '') + '><th>' + l[0] + '</th><td>' + l[1] + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  function tableau1() {
    return tableau(1, 'Les questions', [
      [NB_Q + ' questions', '3 propositions, une seule est juste'],
      ['Réponse fausse', '+' + PEN.qcm + ' s', 1],
      ['Question passée', '+' + PEN.qcm + ' s', 1]
    ]);
  }
  function tableau2() {
    return tableau(2, 'Les chaînes d\'énergie', [
      ['3 chaînes', 'à construire dans le labo, de plus en plus difficiles (★, ★★, ★★★)'],
      ['Valider', 'rien ne devient vert : c\'est <b>Valider</b> qui dit si ta chaîne est juste'],
      ['Chaîne fausse', '+' + PEN.chaine + ' s', 1],
      ['Chaîne changée', '+' + PEN.chaine + ' s', 1]
    ]) + '<p class="muted cc-tab__note">Le chrono est arrêté pendant que tu lis.</p>';
  }

  /* ----- Épreuve 1 : les questions ----- */
  function montrerQuestion() {
    var q = questions[qi];
    busy = false;
    $('cc-kicker').textContent = prefixe() + 'Épreuve 1 · Question ' + (qi + 1) + ' / ' + NB_Q;
    $('cc-title').textContent = 'Les questions';
    $('cc-skip').innerHTML = 'Passer <small>+' + PEN.qcm + ' s</small>';
    $('cc-skip').hidden = false; $('cc-check').hidden = true;
    $('cc-task').innerHTML = '';
    $('cc-bar').hidden = true;
    var choix = shuffle([q.bon].concat(q.faux), rng(2, qi));
    var w = $('cc-work');
    w.className = 'lc-work cc-work';
    w.innerHTML = '<div class="cq' + (q.chaine ? ' cq--chaine' : '') + '">' +
      '<p class="cq__q">' + texte(q.q) + '</p>' +
      (q.chaine ? '<div class="cq__chaine">' + chaine(q.chaine) + '</div>' : '') +
      '<div class="cq__list' + (q.bon.charAt(0) === 'f' ? ' cq__list--f' : '') + '">' + choix.map(function (r) {
        return '<button type="button" class="cq__c" data-r="' + r + '">' + reponse(r) + '</button>';
      }).join('') + '</div><p class="cq__msg" aria-live="polite"></p></div>';
    requestAnimationFrame(function () { A.lier(w); });
  }
  function repondre(b) {
    if (busy || b.disabled) return;
    var q = questions[qi], msg = $('cc-work').querySelector('.cq__msg');
    if (b.getAttribute('data-r') === q.bon) {
      busy = true;
      b.classList.add('ok');
      msg.className = 'cq__msg ok'; msg.textContent = 'Bravo !';
      $('cc-work').querySelectorAll('.cq__c').forEach(function (x) { x.disabled = true; });
      setTimeout(suivante, 650);
    } else {
      b.disabled = true;
      b.classList.add('bad');
      msg.className = 'cq__msg'; msg.textContent = 'Non : +' + PEN.qcm + ' s. Essaie encore !';
      penalite(PEN.qcm, 1);
    }
  }
  function suivante() {
    qi++;
    if (qi < NB_Q) { montrerQuestion(); return; }
    pause();
    modal(tableau2() + '<div class="lc-actions"><button type="button" class="lc-btn lc-btn--go" data-do="go2">C\'est reparti !</button></div>');
  }

  /* ----- Épreuve 2 : les chaînes ----- */
  function montrerChaine(c) {
    mission = c;
    busy = false;
    var etoiles = '★★★'.slice(0, niveau + 1);
    $('cc-kicker').textContent = prefixe() + 'Épreuve 2 · Chaîne ' + (niveau + 1) + ' / 3 · ' + etoiles;
    $('cc-title').textContent = 'Les chaînes';
    $('cc-skip').innerHTML = 'Changer <small>+' + PEN.chaine + ' s</small>';
    $('cc-skip').hidden = false; $('cc-check').hidden = false;
    $('cc-bar').hidden = false;
    $('cc-bar').classList.remove('done', 'bad');
    $('cc-task').innerHTML = texte(c.tache);
    if (lab) { lab.destroy(); lab = null; }
    var w = $('cc-work');
    w.className = 'lc-work lc-work--chaine cc-work';
    w.innerHTML = '<div class="lc-chaine"><div class="ch-host"></div></div>';
    lab = Chaine.create(w.querySelector('.ch-host'), {
      // Menu mélangé (la bonne pièce est citée en premier dans les données) ; même ordre chez les deux joueurs d'un duel
      sources: shuffle(c.sources, rng(4, niveau * 100 + tirs[niveau])), convs: shuffle(c.convs, rng(5, niveau * 100 + tirs[niveau])), formes: c.formes, sansVert: true,
      hint: 'Glisse les pièces depuis le menu. Rien ne devient vert ici : c\'est <b>Valider</b> qui dira si ta chaîne est juste.'
    });
    lab.open();
  }
  function valider() {
    if (busy || !lab) return;
    var ok = false;
    try { ok = mission.verifier(lab.paths()); } catch (e) { ok = false; }
    if (!ok) {
      penalite(PEN.chaine, 2);
      var bar = $('cc-bar');
      bar.classList.remove('bad'); void bar.offsetWidth; bar.classList.add('bad');
      App.say('Pas encore : +' + PEN.chaine + ' s. Vérifie chaque énergie consommée et produite, et relis la consigne.', 3200);
      return;
    }
    busy = true;
    $('cc-bar').classList.add('done');
    var b = $('cc-badge');
    b.hidden = false; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    Confetti.burst();
    setTimeout(function () {
      b.hidden = true;
      niveau++;
      if (niveau < 3) montrerChaine(tirerChaine(niveau)); else fin();
    }, 1400);
  }
  function passer() {
    if (busy || !run) return;
    var qcm = $('cc-check').hidden;
    penalite(qcm ? PEN.qcm : PEN.chaine, qcm ? 1 : 2);
    if (qcm) { busy = true; suivante(); }
    else montrerChaine(tirerChaine(niveau));
  }

  /* ----- Arrivée ----- */
  // Détail du temps (solo et duel)
  function detail() {
    return '<ul class="cc-res__det">' +
      '<li><span>Temps de course</span><b>' + duree(run.base) + '</b></li>' +
      '<li><span>Questions : fausses ou passées (' + run.nb[1] + ' × ' + PEN.qcm + ' s)</span><b>+' + run.nb[1] * PEN.qcm + ' s</b></li>' +
      '<li><span>Chaînes : fausses ou changées (' + run.nb[2] + ' × ' + PEN.chaine + ' s)</span><b>+' + run.nb[2] * PEN.chaine + ' s</b></li>' +
      '</ul>';
  }
  function fin() {
    pause();
    clearInterval(tick);
    if (run.duel) return finDuel();
    var t = total(), rec = readRecord(), record = !rec || t < rec.t, md = medaille(t);
    if (record) writeRecord({ t: t, date: new Date().toISOString() });
    majAccueil();
    affiche();
    if (record || md) Confetti.burst();
    modal('<div class="cc-res">' +
      '<p class="lc-modal__kicker">Arrivée !</p>' + medailleHtml(md, true) +
      '<h2 class="lc-modal__title cc-res__md">' + (md ? 'Médaille ' + md.nom + ' !' : 'Pas de médaille cette fois') + '</h2>' +
      '<div class="cc-res__time">' + duree(t) + '</div>' + conseil(t, md) +
      (record ? '<p class="cc-res__rec">' + (rec ? 'Nouveau record !' : 'Premier record !') + '</p>'
        : '<p class="muted">Ton record : <b>' + duree(rec.t) + '</b></p>') +
      detail() + '</div>' +
      '<div class="lc-actions"><button type="button" class="lc-btn" data-do="menu">Retour</button>' +
      '<button type="button" class="lc-btn lc-btn--go" data-do="again">Rejouer</button></div>');
    run = null;
  }

  // Fin d'un duel : le temps et le code, sans vainqueur (l'appli ne connaît pas le temps de l'adversaire) ni record
  var dernierDuel = null;
  function finDuel() {
    affiche();
    dernierDuel = run.duel;
    modal('<div class="cc-res">' + DUO_SVG +
      '<p class="lc-modal__kicker">Fin du duel ' + run.duel + '</p>' +
      '<div class="cc-res__time">' + duree(total()) + '</div>' +
      (medaille(total()) ? '<p class="cc-res__rec">Médaille ' + medaille(total()).nom + '</p>' : '') +
      '<p class="cc-res__msg">Compare ton temps avec celui de ton adversaire : <b>le plus rapide gagne le duel !</b></p>' +
      detail() + '</div>' +
      '<div class="lc-actions"><button type="button" class="lc-btn" data-do="menu">Retour</button>' +
      '<button type="button" class="lc-btn lc-btn--go" data-do="rematch">Revanche</button></div>' +
      '<p class="muted cc-res__hint">Revanche : une nouvelle course, la même pour vous deux, sans retaper de code. Appuyez en même temps !</p>');
    run = null;
  }

  /* ---------- Duel : créer, rejoindre, lancer ---------- */
  var DUO_SVG = '<svg class="cc-duo" viewBox="0 0 120 56" aria-hidden="true"><circle cx="24" cy="15" r="9" fill="currentColor"/><path d="M8 54v-8a16 16 0 0 1 32 0v8z" fill="currentColor"/>' +
    '<path d="M64 4L50 30h10l-6 22 18-30H61l7-18z" fill="#FFD84D" stroke="#B8860B" stroke-width="2" stroke-linejoin="round"/>' +
    '<circle cx="96" cy="15" r="9" fill="currentColor"/><path d="M80 54v-8a16 16 0 0 1 32 0v8z" fill="currentColor"/></svg>';
  function ouvrirDuel() {
    modal('<div class="cc-duel">' + DUO_SVG + '<h2 class="lc-modal__title">Mode Duel</h2>' +
      '<p class="lc-modal__text">Un joueur crée le duel et donne le code à l\'autre : vous aurez exactement la même course. À la fin, comparez vos temps !</p>' +
      '<div class="cc-duel__choix">' +
      '<button type="button" class="cc-duel__btn" data-do="create"><b>Créer un duel</b><span>Obtiens un code à donner</span></button>' +
      '<button type="button" class="cc-duel__btn" data-do="join"><b>Rejoindre un duel</b><span>Tape le code de ton adversaire</span></button>' +
      '</div><div class="lc-actions"><button type="button" class="lc-btn" data-do="close">Annuler</button></div></div>');
  }
  function rejoindre(err) {
    modal('<div class="cc-duel"><h2 class="lc-modal__title">Rejoindre un duel</h2><p class="lc-modal__text">Tape le code à 4 caractères de ton adversaire.</p>' +
      '<input class="cc-code-in" id="cc-code-in" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Code du duel">' +
      (err ? '<p class="cc-code-err">' + err + '</p>' : '') +
      '<div class="lc-actions"><button type="button" class="lc-btn" data-do="close">Annuler</button>' +
      '<button type="button" class="lc-btn lc-btn--go" data-do="joinok">Valider</button></div></div>');
    var inp = $('cc-code-in');
    inp.addEventListener('input', function () { inp.value = nettoie(inp.value).slice(0, 4); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') $('cc-card').querySelector('[data-do="joinok"]').click(); });
    setTimeout(function () { inp.focus(); }, 50);
  }
  // mode : 'create' (code créé) ou 'join' (code tapé)
  function montrerCode(code, mode) {
    modal('<div class="cc-duel"><h2 class="lc-modal__title">' + (mode === 'create' ? 'Ton code de duel' : 'Duel trouvé !') + '</h2>' +
      '<p class="cc-code">' + code + '</p>' +
      '<p class="lc-modal__text">' + (mode === 'create' ? 'Donne ce code à ton adversaire. ' : '') +
      'Quand vous êtes prêts tous les deux, lancez la course en même temps !</p>' +
      '<div class="cc-duel__tab">' + tableau1() + '</div>' +
      '<div class="lc-actions"><button type="button" class="lc-btn" data-do="close">Annuler</button>' +
      '<button type="button" class="lc-btn lc-btn--go" data-do="launch" data-code="' + code + '">Lancer la course</button></div></div>');
  }
  // Compte à rebours, puis départ
  var compteur = null;
  function lancerDuel(code) {
    var n = 3;
    (function compte() {
      modal('<div class="cc-duel"><p class="lc-modal__kicker">Duel ' + code + '</p><p class="cc-count">' + (n || 'Partez !') + '</p></div>');
      if (n-- > 0) compteur = setTimeout(compte, 800);
      else compteur = setTimeout(function () { compteur = null; closeModal(); start(code); }, 600);
    })();
  }

  /* ---------- Fenêtre ---------- */
  function modal(html) {
    var card = $('cc-card');
    card.innerHTML = html;
    card.scrollTop = 0;
    $('cc-modal').hidden = false;
  }
  function closeModal() { $('cc-modal').hidden = true; }
  function onModal(ev) {
    var b = ev.target.closest('[data-do]');
    if (!b) return;
    var a = b.getAttribute('data-do');
    closeModal();
    if (a === 'go1') { marche(); montrerQuestion(); }
    else if (a === 'go2') { marche(); montrerChaine(tirerChaine(0)); }
    else if (a === 'resume') marche();
    else if (a === 'quit') { leave(); App.show('screen-challenge'); }
    else if (a === 'menu') { leave(); App.show('screen-challenge'); }
    else if (a === 'again') { leave(); start(); }
    else if (a === 'create') montrerCode(newCode(), 'create');
    else if (a === 'join') rejoindre();
    else if (a === 'joinok') {
      var c = $('cc-code-in') ? $('cc-code-in').value : '';
      if (codeToNum(c) < 0) rejoindre('Ce code n\'existe pas : vérifie les 4 caractères avec ton adversaire.');
      else montrerCode(nettoie(c), 'join');
    }
    else if (a === 'launch') { leave(); lancerDuel(b.getAttribute('data-code')); }
    // Revanche : pas de code à retaper, le suivant se calcule tout seul (le même chez les deux joueurs)
    else if (a === 'rematch') { leave(); lancerDuel(rematchCode(dernierDuel)); }
  }
  function quitter() {
    if (!run) { leave(); App.show('screen-challenge'); return; }
    var etait = !!run.from;
    pause();
    modal('<h2 class="lc-modal__title">Abandonner la course ?</h2><p class="lc-modal__text">Ton temps ne sera pas enregistré.</p>' +
      '<div class="lc-actions"><button type="button" class="lc-btn" data-do="quit">Abandonner</button>' +
      '<button type="button" class="lc-btn lc-btn--go" data-do="' + (etait ? 'resume' : 'close') + '">Continuer</button></div>');
  }

  // Quitter l'écran de course (appelé aussi par la navigation)
  function leave() {
    clearInterval(tick); tick = null;
    clearTimeout(compteur); compteur = null;
    if (lab) { lab.destroy(); lab = null; }
    closeModal();
    $('cc-badge').hidden = true;
    $('cc-work').innerHTML = '';
    run = null;
  }

  /* ---------- Médailles ---------- */
  // La médaille se recalcule depuis le temps : un ancien record suit les seuils actuels
  function medaille(t) { for (var i = 0; i < D.MEDAILLES.length; i++) if (t < D.MEDAILLES[i].max) return D.MEDAILLES[i]; return null; }
  // Médaille dessinée au pastel (comme les icônes de l'appli). Le dessin reste fixe : seuls le reflet
  // et les étincelles posés par-dessus bougent (transformations CSS, le filtre pastel n'est jamais recalculé).
  var METAL = {
    bronze:  { disc: '#F2C29A', bord: '#B87A4B', creux: '#F9DCC2', etoile: '#FFF1E2', r1: '#BFE5AE', r2: '#5E9C46' },
    argent:  { disc: '#DCE4EE', bord: '#8394A8', creux: '#EEF3F8', etoile: '#FFFFFF', r1: '#F6B5AE', r2: '#C2423B' },
    or:      { disc: '#F8D877', bord: '#B88A2E', creux: '#FBE7A6', etoile: '#FFF6D2', r1: '#9ECDF4', r2: '#3F86C8' },
    platine: { disc: '#E4E6F6', bord: '#8A86C0', creux: '#F3F1FC', etoile: '#FFFFFF', r1: '#DABDED', r2: '#9463BA' }
  };
  function medailleSvg(id) {
    var m = METAL[id];
    return '<svg class="medal__svg" viewBox="0 0 64 80" aria-hidden="true"><g filter="url(#pastel)">' +
      '<path d="M17 2h11l8 28H25z" fill="' + m.r1 + '" stroke="' + m.r2 + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M47 2H36l-8 28h11z" fill="' + m.r1 + '" stroke="' + m.r2 + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M21.5 4l7 24M42.5 4l-7 24" stroke="#fff" stroke-width="2" opacity=".7"/>' +
      '<circle cx="32" cy="52" r="24" fill="' + m.disc + '" stroke="' + m.bord + '" stroke-width="2.8"/>' +
      '<circle cx="32" cy="52" r="17" fill="' + m.creux + '" stroke="' + m.bord + '" stroke-width="1.6" opacity=".95"/>' +
      '<path d="M32 41l3.3 6.8 7.5 1.1-5.4 5.3 1.3 7.4L32 58.1l-6.7 3.5 1.3-7.4-5.4-5.3 7.5-1.1z" fill="' + m.etoile + '" stroke="' + m.bord + '" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M15 45q3-10 13-13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>' +
      '</g></svg>';
  }
  function medailleHtml(md, big, cls) {
    if (!md) return big ? '<div class="cc-nomedal" aria-hidden="true">⏱️</div>' : '';
    return '<div class="medal medal--' + md.id + (big ? ' medal--big' : '') + (cls ? ' ' + cls : '') + '" role="img" aria-label="Médaille ' + md.nom + '">' +
      medailleSvg(md.id) + '<span class="medal__shine"></span>' +
      (big ? '<i class="medal__spark"></i><i class="medal__spark"></i><i class="medal__spark"></i>' : '') + '</div>';
  }
  // Ce qu'il manque pour la médaille suivante (le platine reste une surprise une fois l'or obtenu)
  function conseil(t, md) {
    var i = md ? D.MEDAILLES.indexOf(md) : D.MEDAILLES.length;
    if (i <= 1) return '';
    var cible = D.MEDAILLES[i - 1];
    return '<p class="muted cc-res__tip">Encore ' + duree(t - cible.max + 1) + ' de moins et tu décroches la médaille ' + cible.nom + '.</p>';
  }

  // Le record et sa médaille : sur l'écran du Challenge et sur le bouton de l'accueil (dès la première course)
  function majAccueil() {
    var r = readRecord(), md = r && medaille(r.t);
    $('cc-record').innerHTML = r ? medailleHtml(md, false, 'medal--rec') + '<span>Ton record<b>' + duree(r.t) + '</b>' + (md ? '<small>Médaille ' + md.nom + '</small>' : '') + '</span>'
      : '<span>Pas encore de record : à toi de jouer !</span>';
    var btn = $('btn-challenge'), best = btn.querySelector('.mode-btn__best'), med = btn.querySelector('.cc-btn-medal');
    best.hidden = !r;
    best.textContent = r ? 'Record : ' + duree(r.t) : '';
    med.innerHTML = medailleHtml(md, false, 'medal--btn');
    btn.classList.toggle('has-medal', !!md);
  }

  function init() {
    majAccueil();
    $('cc-solo').addEventListener('click', function () { start(); });
    $('cc-duel').addEventListener('click', ouvrirDuel);
    $('cc-quit').addEventListener('click', quitter);
    $('cc-skip').addEventListener('click', passer);
    $('cc-check').addEventListener('click', valider);
    $('cc-modal').addEventListener('click', onModal);
    $('cc-work').addEventListener('click', function (ev) { var b = ev.target.closest('.cq__c'); if (b) repondre(b); });
    $('cc-pen').addEventListener('animationend', function () { $('cc-pen').classList.remove('show'); });
    window.addEventListener('resize', function () { if ($('cc-work').querySelector('.cq')) A.lier($('cc-work')); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  return { leave: leave, accueil: majAccueil };
})();
