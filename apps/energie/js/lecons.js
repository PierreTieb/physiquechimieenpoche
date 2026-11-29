// ===== Mode Leçons : déroulé des étapes, validation, « À retenir » =====
// Chaque étape (js/lecons-data.js) nomme une activité (js/activites.js) qui se monte dans la zone
// de travail et appelle api.reussi() quand la tâche est accomplie.
// Déroulé : fenêtre de consigne → « C'est parti » → validation automatique → ✓ + confettis →
// « Étape suivante » ; à la fin : message, « À retenir », puis l'activité reste libre.
window.Lecons = (function () {
  'use strict';

  var KEY_STEPS = 'energie.lecons.etapes', KEY_DONE = 'energie.lecons.finies';
  var L = window.LECONS || [];
  var cur = null, curIdx = -1, idx = 0, phase = 'idle', act = null, doneSteps = {}, recapActs = [];
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Progression mémorisée ---------- */
  function read(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
  function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* rien */ } }
  function saveStep(id, i) { var m = read(KEY_STEPS), l = m[id] || []; if (l.indexOf(i) < 0) l.push(i); m[id] = l; write(KEY_STEPS, m); }
  function markDone(id) { var d = read(KEY_DONE); d[id] = 1; write(KEY_DONE, d); }

  /* ---------- Ouverture d'une leçon ---------- */
  function open(i) {
    cur = L[i]; curIdx = i; idx = 0; phase = 'idle';
    doneSteps = {};
    (read(KEY_STEPS)[cur.id] || []).forEach(function (k) { doneSteps[k] = true; });
    $('lc-kicker').textContent = 'Leçon ' + (i + 1) + ' · Niveau ' + cur.niveau;
    $('lc-title').textContent = cur.titre;
    App.show('screen-lecon');
    App.setSky(App.lessonT(i));
    history.replaceState(null, '', location.pathname + location.search + '#lecon-' + cur.id);
    // On reprend à la première étape pas encore réussie
    var first = 0;
    while (first < cur.etapes.length - 1 && doneSteps[first]) first++;
    idx = first;
    showStep();
  }
  function step() { return cur.etapes[idx]; }

  function unmount() {
    if (act && act.destroy) { try { act.destroy(); } catch (e) { /* rien */ } }
    act = null;
    $('lc-work').innerHTML = '';
  }
  function mount() {
    unmount();
    var s = step(), host = $('lc-work');
    host.className = 'lc-work lc-work--' + s.type;
    var api = {
      reussi: function () { if (phase === 'doing') success(); },
      toast: function (t, ms) { App.say(t, ms); },
      etape: s, lecon: cur, index: idx,
      // Étapes déjà réussies (ex. lettres de la formule trouvées aux étapes précédentes)
      faites: function () { var o = {}; Object.keys(doneSteps).forEach(function (k) { o[k] = true; }); return o; },
      phase: function () { return phase; }
    };
    act = Activites.monter(host, s, api) || {};
  }
  function showStep() {
    var s = step();
    phase = 'intro';
    $('lc-step').textContent = (idx + 1) + '/' + cur.etapes.length;
    $('lc-task').textContent = s.tache;
    $('lc-bar').classList.remove('done', 'free');
    $('lc-next').textContent = 'Étape suivante';
    $('lc-next').hidden = !(doneSteps[idx] && idx < cur.etapes.length - 1);
    $('lc-redo').hidden = false;
    mount();
    openStepModal();
  }
  function openStepModal() {
    var s = step();
    modal(
      '<p class="lc-modal__kicker">Étape ' + (idx + 1) + ' / ' + cur.etapes.length + '</p>' +
      '<h2 class="lc-modal__title">' + s.titre + '</h2>' +
      '<div class="lc-modal__text">' + s.consigne + '</div>' +
      '<div class="lc-task"><span class="lc-task__ico" aria-hidden="true">➜</span><span>' + s.tache + '</span></div>' +
      '<div class="lc-actions"><button type="button" class="lc-btn lc-btn--go" data-do="go">' + (phase === 'intro' ? 'C\'est parti' : 'Fermer') + '</button></div>',
      !!s.large
    );
  }
  function go() {
    closeModal();
    if (phase !== 'intro') return;
    phase = 'doing';
    if (act && act.start) act.start();
  }
  function redo() {
    if (phase === 'end') return;
    if (phase === 'free') { mount(); return; }
    phase = 'doing';
    $('lc-bar').classList.remove('done');
    mount();
    if (act && act.start) act.start();
    App.say('Étape recommencée');
  }
  function success() {
    phase = 'done';
    doneSteps[idx] = true;
    saveStep(cur.id, idx);
    var b = $('lc-badge');
    b.hidden = false; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    Confetti.burst();
    setTimeout(function () { b.hidden = true; }, 1500);
    $('lc-bar').classList.add('done');
    if (act && act.reussite) act.reussite();
    if (idx < cur.etapes.length - 1) $('lc-next').hidden = false;
    else {
      // La leçon n'est terminée que si toutes ses étapes ont été réussies au moins une fois
      if (cur.etapes.every(function (x, k) { return doneSteps[k]; })) markDone(cur.id);
      setTimeout(function () { if (phase === 'done' && cur) showEnd(); }, 1500);
    }
  }
  function next() { if (idx < cur.etapes.length - 1) { idx++; showStep(); } }

  /* ---------- Fin de leçon ---------- */
  function showEnd() {
    phase = 'end';
    modal(
      '<div class="lc-end__ico" aria-hidden="true">' + pastel(MEDAILLE, 'lc-end__svg') + '</div>' +
      '<h2 class="lc-modal__title lc-end__title">Leçon terminée !</h2>' +
      '<p class="lc-modal__text lc-end__text">' + cur.fin + '</p>' +
      '<div class="lc-actions">' +
      '<button type="button" class="lc-btn lc-btn--go" data-do="recap">À retenir</button>' + suivanteBtn() + '</div>'
    );
  }
  // « Leçon suivante », ou retour au menu après la dernière leçon
  function suivanteBtn() {
    var suiv = L[curIdx + 1] && L[curIdx + 1].etapes;
    return suiv ? '<button type="button" class="lc-btn" data-do="suivante">Leçon suivante</button>'
      : '<button type="button" class="lc-btn" data-do="menu">Retour aux leçons</button>';
  }
  function freeMode() {
    closeModal();
    phase = 'free';
    $('lc-step').textContent = '✓';
    $('lc-task').textContent = 'Leçon terminée : revois « À retenir » quand tu veux.';
    $('lc-bar').classList.add('done', 'free');
    $('lc-next').textContent = 'À retenir';
    $('lc-next').hidden = false;
  }

  /* ---------- À retenir ---------- */
  function stopRecap() { recapActs.forEach(function (a) { if (a && a.destroy) a.destroy(); }); recapActs = []; }
  function showRecap() {
    var fromEnd = phase === 'end';
    var h = '<p class="lc-modal__kicker">' + cur.titre + '</p><h2 class="lc-modal__title">À retenir</h2><div class="recap">';
    cur.retenir.forEach(function (r, k) {
      h += '<section class="recap__item">' + (r.titre ? '<h3 class="recap__title">' + r.titre + '</h3>' : '') +
        (r.html || '') + (r.widget ? '<div class="recap__widget" data-w="' + k + '"></div>' : '') + '</section>';
    });
    h += '</div><div class="lc-actions">' +
      (fromEnd ? '<button type="button" class="lc-btn" data-do="end">Retour</button>' + suivanteBtn()
        : '<button type="button" class="lc-btn lc-btn--go" data-do="close">Fermer</button>') + '</div>';
    modal(h, true);
    $('lc-card').querySelectorAll('.recap__widget').forEach(function (n) {
      var r = cur.retenir[+n.getAttribute('data-w')];
      recapActs.push(Activites.retenir(n, r.widget, r));
    });
    $('lc-card').dataset.from = fromEnd ? 'end' : '';
  }

  /* ---------- Liste des étapes (depuis le compteur) ---------- */
  // Accessible : une étape déjà réussie, ou la première pas encore faite (on ne saute pas d'étape)
  function reachable(i) {
    var first = 0;
    while (first < cur.etapes.length && doneSteps[first]) first++;
    return !!doneSteps[i] || i === first || i === idx;
  }
  function toggleSteps(open) {
    var box = $('lc-steps');
    if (open == null) open = box.hidden;
    if (open) {
      box.innerHTML = cur.etapes.map(function (s, i) {
        var ok = reachable(i);
        return '<button type="button" data-goto="' + i + '" class="' + (doneSteps[i] ? 'done' : '') + (ok ? '' : ' locked') + '"' + (ok ? '' : ' disabled') +
          (i === idx && phase !== 'free' ? ' aria-current="step"' : '') + '>' +
          '<span class="lc-steps__n">' + (doneSteps[i] ? '✓' : ok ? i + 1 : '·') + '</span>' + s.titre + '</button>';
      }).join('');
    }
    box.hidden = !open;
    $('lc-step').setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function goto(i) {
    if (!reachable(i)) return;
    toggleSteps(false);
    closeModal();
    idx = i;
    showStep();
  }

  /* ---------- Fenêtre ---------- */
  function modal(html, wide) {
    stopRecap();
    var card = $('lc-card');
    card.innerHTML = html;
    card.classList.toggle('lc-card--wide', !!wide);
    card.scrollTop = 0;
    $('lc-modal').hidden = false;
    requestAnimationFrame(function () { Activites.lier(card); });
  }
  function closeModal() { stopRecap(); $('lc-modal').hidden = true; }
  function onModalClick(ev) {
    var b = ev.target.closest('[data-do]');
    if (!b) return;
    var a = b.getAttribute('data-do');
    if (a === 'go') go();
    else if (a === 'recap') showRecap();
    else if (a === 'free') freeMode();
    else if (a === 'end') showEnd();
    else if (a === 'close') closeModal();
    else if (a === 'menu') quit();
    else if (a === 'suivante') { closeModal(); open(curIdx + 1); }
    else if (a === 'bac') { closeModal(); leave(); App.show(cur.bac === 'chaine' ? 'screen-chaine' : 'screen-conservation'); }
  }
  // Quitter l'écran de la leçon (appelé aussi par la navigation)
  function leave() {
    closeModal(); toggleSteps(false); unmount(); phase = 'idle';
  }
  function quit() { leave(); cur = null; App.show('screen-lessons'); }

  var MEDAILLE =
    '<path d="M22 4h8l4 14h-8zM42 4h-8l-4 14h8z" fill="#9ECDF4" stroke="#3F86C8" stroke-width="2" stroke-linejoin="round"/>' +
    '<circle cx="32" cy="40" r="19" fill="#F8D877" stroke="#B88A2E" stroke-width="2.6"/>' +
    '<circle cx="32" cy="40" r="13" fill="#FBE7A6" stroke="#D6AE4A" stroke-width="1.8"/>' +
    '<path d="M32 31l2.6 5.4 6 .9-4.3 4.2 1 5.9-5.3-2.8-5.3 2.8 1-5.9-4.3-4.2 6-.9z" fill="#FFF6D2" stroke="#D6AE4A" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M20 34q3-8 11-10" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>';

  function init() {
    $('lc-quit').addEventListener('click', quit);
    $('lc-modal').addEventListener('click', onModalClick);
    $('lc-goal').addEventListener('click', function () {
      if (phase === 'free') showRecap();
      else if (phase === 'intro' || phase === 'doing' || phase === 'done') openStepModal();
    });
    $('lc-next').addEventListener('click', function () { if (phase === 'free') showRecap(); else next(); });
    $('lc-redo').addEventListener('click', redo);
    $('lc-step').addEventListener('click', function (ev) { ev.stopPropagation(); toggleSteps(); });
    $('lc-steps').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-goto]');
      if (b) goto(+b.getAttribute('data-goto'));
    });
    document.addEventListener('click', function (ev) {
      if (!$('lc-steps').hidden && !ev.target.closest('#lc-steps')) toggleSteps(false);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !$('lc-modal').hidden && phase !== 'intro' && phase !== 'end') closeModal();
    });
    window.addEventListener('resize', function () { if (!$('lc-modal').hidden) Activites.lier($('lc-card')); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  return {
    open: open, leave: leave,
    finies: function () { return read(KEY_DONE); }
  };
})();
