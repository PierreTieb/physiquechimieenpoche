// mouvement.js
// Les mouvements (module Les Bases de la Physique) : écrans des leçons et labo Vitesse, tout en orange.
//   Mouvement.Traj    : leçon 1, les trajectoires (démos vues de dessus, puis classement par glisser-déposer)
//   Mouvement.Ref     : leçon 2, les référentiels (le cycliste sans décor, la voiture qui fait le tour de la Terre)
//   Mouvement.Var     : leçon 3, la variation de vitesse (exemples avec compteur, puis levier + graphique)
//   Mouvement.Vitesse : labo Vitesse (paillasse du Laboratoire et leçon 4)
// Chaque partie : start() remet à zéro, state() donne l'état lu par les consignes des leçons (js/lessons-data.js).
window.Mouvement = (function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var TAU = Math.PI * 2;

  /* =====================================================================
     Outils communs
     ===================================================================== */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function mix(c1, c2, t) {             // mélange de deux couleurs #RRGGBB
    var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    var r = Math.round(lerp(a >> 16, b >> 16, t)), g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  function shake(el) { if (!el) return; el.classList.remove('mv-shake'); void el.offsetWidth; el.classList.add('mv-shake'); }

  // Canvas net sur les écrans haute densité ; renvoie le contexte et la taille en pixels CSS
  function fit(cv) {
    var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c: c, w: w, h: h };
  }

  // Boucle d'animation partagée : une animation n'avance que si son écran est affiché
  var anims = [], lastT = 0;
  function anim(screenId, fn) { anims.push({ s: screenId, fn: fn }); }
  function tick(now) {
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0;
    lastT = now;
    anims.forEach(function (a) {
      var el = $(a.s);
      if (el && el.classList.contains('active')) { try { a.fn(dt, now / 1000); } catch (e) { if (window.console) console.error(e); } }
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  /* ---------- Dessins ---------- */
  // Voiture vue de dessus, avant vers +x
  function carTop(c, x, y, ang, L, col) {
    var W = L * 0.52;
    c.save(); c.translate(x, y); c.rotate(ang);
    c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, -L / 2 + 2, -W / 2 + 3, L, W, W * 0.35); c.fill();
    c.fillStyle = '#26303A';
    [[-L * 0.3, -W / 2 - L * 0.03], [L * 0.22, -W / 2 - L * 0.03], [-L * 0.3, W / 2 - L * 0.07], [L * 0.22, W / 2 - L * 0.07]].forEach(function (p) {
      rr(c, p[0], p[1], L * 0.18, L * 0.1, 2); c.fill();
    });
    c.fillStyle = col; rr(c, -L / 2, -W / 2, L, W, W * 0.38); c.fill();
    c.fillStyle = 'rgba(25,40,60,.78)';
    rr(c, L * 0.06, -W * 0.37, L * 0.2, W * 0.74, 3); c.fill();
    rr(c, -L * 0.38, -W * 0.33, L * 0.13, W * 0.66, 3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)'; rr(c, -L * 0.22, -W * 0.34, L * 0.26, W * 0.68, 3); c.fill();
    c.fillStyle = '#FFF4B8';
    c.beginPath(); c.arc(L * 0.46, -W * 0.3, L * 0.045, 0, TAU); c.arc(L * 0.46, W * 0.3, L * 0.045, 0, TAU); c.fill();
    c.restore();
  }
  // Voiture vue de profil, posée au sol en (x, gy), avant vers +x ; rot : rotation des roues
  function carSide(c, x, gy, L, col, rot, brake) {
    var r = L * 0.115, H = L * 0.2;
    c.save(); c.translate(x, gy);
    c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(0, 0, L * 0.5, Math.max(2, L * 0.03), 0, 0, TAU); c.fill();
    var by = -r * 0.75;
    // habitacle
    c.fillStyle = col;
    c.beginPath(); c.moveTo(-L * 0.34, by - H); c.lineTo(-L * 0.22, by - H - L * 0.17); c.lineTo(L * 0.1, by - H - L * 0.17); c.lineTo(L * 0.26, by - H); c.closePath(); c.fill();
    c.fillStyle = '#CFE8F6';
    c.beginPath(); c.moveTo(-L * 0.29, by - H - L * 0.01); c.lineTo(-L * 0.2, by - H - L * 0.14); c.lineTo(-L * 0.07, by - H - L * 0.14); c.lineTo(-L * 0.07, by - H - L * 0.01); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-L * 0.03, by - H - L * 0.01); c.lineTo(-L * 0.03, by - H - L * 0.14); c.lineTo(L * 0.08, by - H - L * 0.14); c.lineTo(L * 0.2, by - H - L * 0.01); c.closePath(); c.fill();
    // caisse
    c.fillStyle = col; rr(c, -L * 0.5, by - H, L, H, H * 0.45); c.fill();
    c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-L * 0.46, by - H * 0.72, L * 0.92, H * 0.12);
    c.fillStyle = '#FFF2A8'; rr(c, L * 0.44, by - H * 0.8, L * 0.06, H * 0.3, 2); c.fill();
    c.fillStyle = brake ? '#FF2A1A' : '#B3261E'; rr(c, -L * 0.5, by - H * 0.8, L * 0.05, H * 0.3, 2); c.fill();
    if (brake) { c.fillStyle = 'rgba(255,40,20,.35)'; c.beginPath(); c.arc(-L * 0.5, by - H * 0.65, H * 0.6, 0, TAU); c.fill(); }
    // roues
    [-L * 0.3, L * 0.3].forEach(function (wx) {
      c.fillStyle = '#26303A'; c.beginPath(); c.arc(wx, -r, r, 0, TAU); c.fill();
      c.fillStyle = '#9AA6B2'; c.beginPath(); c.arc(wx, -r, r * 0.5, 0, TAU); c.fill();
      c.strokeStyle = '#4A5562'; c.lineWidth = Math.max(1, r * 0.16);
      c.beginPath(); c.moveTo(wx + Math.cos(rot) * r * 0.5, -r + Math.sin(rot) * r * 0.5); c.lineTo(wx - Math.cos(rot) * r * 0.5, -r - Math.sin(rot) * r * 0.5);
      c.moveTo(wx + Math.cos(rot + 1.57) * r * 0.5, -r + Math.sin(rot + 1.57) * r * 0.5); c.lineTo(wx - Math.cos(rot + 1.57) * r * 0.5, -r - Math.sin(rot + 1.57) * r * 0.5); c.stroke();
    });
    c.restore();
  }
  // Arbre vu de profil (pied en x, gy)
  function treeSide(c, x, gy, s, k) {
    c.fillStyle = '#8A5A35'; c.fillRect(x - s * 0.07, gy - s * 0.45, s * 0.14, s * 0.45);
    c.fillStyle = k ? '#4F9A45' : '#62AE52';
    c.beginPath(); c.arc(x, gy - s * 0.62, s * 0.3, 0, TAU); c.arc(x - s * 0.18, gy - s * 0.5, s * 0.22, 0, TAU); c.arc(x + s * 0.18, gy - s * 0.5, s * 0.22, 0, TAU); c.fill();
  }
  // Arbre vu de dessus
  function treeTop(c, x, y, s) {
    c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.arc(x + s * 0.15, y + s * 0.15, s, 0, TAU); c.fill();
    c.fillStyle = '#4F9A45'; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill();
    c.fillStyle = '#6DBB5E'; c.beginPath(); c.arc(x - s * 0.25, y - s * 0.25, s * 0.55, 0, TAU); c.fill();
  }
  // Petit drapeau à damier (arrivée)
  function checker(c, x, y, w, h, n) {
    var cw = w / n;
    for (var i = 0; i < n; i++) for (var j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#222' : '#fff'; c.fillRect(x + i * cw, y + j * h / 2, cw + 0.5, h / 2 + 0.5); }
  }

  /* ---------- Compteur de vitesse (aiguille, pas de chiffres) ---------- */
  // n : 0 → 1 (aiguille), red : 0 → 1 (zone rouge qui apparaît), jit : tremblement de l'aiguille (radians)
  function gauge(c, cx, cy, R, n, red, jit) {
    var a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
    c.save();
    c.fillStyle = 'rgba(255,255,255,.92)'; c.strokeStyle = '#2E3A46'; c.lineWidth = Math.max(2, R * 0.06);
    c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); c.stroke();
    if (red > 0) {
      c.strokeStyle = 'rgba(229,56,43,' + clamp(red, 0, 1) + ')'; c.lineWidth = R * 0.16;
      c.beginPath(); c.arc(cx, cy, R * 0.8, lerp(a0, a1, 0.68), a1); c.stroke();
    }
    c.strokeStyle = '#2E3A46'; c.lineWidth = Math.max(1.2, R * 0.035);
    for (var i = 0; i <= 10; i++) {
      var a = lerp(a0, a1, i / 10), r1 = i % 5 ? R * 0.78 : R * 0.7;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * R * 0.88, cy + Math.sin(a) * R * 0.88); c.stroke();
    }
    var an = lerp(a0, a1, clamp(n, 0, 1)) + (jit || 0);
    c.strokeStyle = '#D9382B'; c.lineWidth = Math.max(2, R * 0.07); c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx - Math.cos(an) * R * 0.12, cy - Math.sin(an) * R * 0.12); c.lineTo(cx + Math.cos(an) * R * 0.74, cy + Math.sin(an) * R * 0.74); c.stroke();
    c.fillStyle = '#2E3A46'; c.beginPath(); c.arc(cx, cy, R * 0.1, 0, TAU); c.fill();
    c.restore();
  }

  // Formules de la vitesse (aide « ? » du labo, fiches À retenir)
  function frac(a, b) { return '<span class="mv-frac"><span>' + a + '</span><span>' + b + '</span></span>'; }
  var FORMULAS = '<div class="mv-formulas">' +
    '<div class="mv-formula"><span class="mv-eq"><b>v</b> = ' + frac('<b>d</b>', '<b>t</b>') + '</span><small>pour calculer une vitesse</small></div>' +
    '<div class="mv-formula"><span class="mv-eq"><b>d</b> = <b>v</b> × <b>t</b></span><small>pour calculer une distance</small></div>' +
    '<div class="mv-formula"><span class="mv-eq"><b>t</b> = ' + frac('<b>d</b>', '<b>v</b>') + '</span><small>pour calculer un temps</small></div></div>' +
    '<p class="mv-units"><b>v</b> : vitesse en mètres par seconde (<b>m/s</b>) · <b>d</b> : distance en mètres (<b>m</b>) · <b>t</b> : temps en secondes (<b>s</b>)</p>';

  /* =====================================================================
     LABO VITESSE : route verticale vue de dessus + vitesse, distance, temps
     ===================================================================== */
  var Vitesse = (function () {
    var KEYS = ['v', 'd', 't'];
    var NAMES = { v: 'Vitesse', d: 'Distance', t: 'Temps de parcours' }, UNITS = { v: 'm/s', d: 'm', t: 's' };
    var F = {}, target = null, train = false, lesson = false, solved = null, built = false, hooks = null;
    var trip = { V: 0, dur: 0, time: 0, stop: 0, on: false, key: '' }, off = 0, finishY = null, oldFinish = null, trees = [];

    // Problèmes à résultat entier (entraînement du labo et leçon 4)
    var WHO = [
      { who: 'Un piéton', v: [1, 2], t: [120, 900, 30] },
      { who: 'Un cycliste', v: [4, 9], t: [60, 300, 10] },
      { who: 'Une coureuse', v: [3, 7], t: [40, 240, 10] },
      { who: 'Une voiture', v: [12, 35], t: [10, 120, 5] },
      { who: 'Un TGV', v: [60, 83], t: [30, 300, 10] },
      { who: 'Un guépard', v: [20, 30], t: [4, 20, 1] },
      { who: 'Un scooter', v: [8, 14], t: [30, 180, 10] }
    ];
    function problem() {
      var p = pick(WHO), v = rint(p.v[0], p.v[1]), t = p.t[0] + p.t[2] * rint(0, Math.floor((p.t[1] - p.t[0]) / p.t[2]));
      return { who: p.who, v: v, t: t, d: v * t };
    }

    function build() {
      if (built) return;
      built = true;
      $('vt-host').innerHTML =
        '<div class="vt-lab" id="vt-lab">' +
          '<div class="vt-road"><canvas class="mv-cv" id="vt-cv"></canvas></div>' +
          '<div class="vt-panel">' +
            '<p class="vt-ask" id="vt-ask" hidden></p>' +
            KEYS.map(function (k) {
              return '<div class="vt-field" id="vt-f-' + k + '"><p class="vt-name">' + NAMES[k] + '</p>' +
                '<div class="vt-in"><input type="text" id="vt-' + k + '" inputmode="decimal" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="' + NAMES[k] + ' en ' + UNITS[k] + '">' +
                '<span class="vt-unit">' + UNITS[k] + '</span></div>' +
                '<button type="button" class="vt-act" id="vt-a-' + k + '" hidden>Calculer</button></div>';
            }).join('') +
            '<p class="vt-msg" id="vt-msg"></p>' +
            '<div class="vt-tools">' +
              '<button type="button" class="btn-primary vt-train" id="vt-train">S\'entraîner</button>' +
              '<button type="button" class="vt-help" id="vt-help" aria-label="Rappel des formules">?</button>' +
              '<button type="button" class="vt-clear" id="vt-clear">Tout effacer</button>' +
              '<button type="button" class="btn-primary vt-next" id="vt-next" hidden>Question suivante</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      KEYS.forEach(function (k) {
        F[k] = { inp: $('vt-' + k), act: $('vt-a-' + k), box: $('vt-f-' + k) };
        F[k].inp.addEventListener('input', function () { onInput(k); });
        F[k].inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (k === target) act(); } });
        F[k].act.addEventListener('click', act);
      });
      $('vt-train').addEventListener('click', function () { if (train) cancelTrain(); else startTrain(); });
      $('vt-help').addEventListener('click', help);
      $('vt-clear').addEventListener('click', function () { clearAll(); });
      $('vt-next').addEventListener('click', nextDrill);
      for (var i = 0; i < 14; i++) trees.push({ side: i % 2, x: hash(i) , y: hash(i + 40), s: 0.6 + hash(i + 90) * 0.6 });
      anim('screen-vitesse', draw);
    }

    function raw(k) { return F[k].inp.value.replace(/\s/g, '').replace(',', '.'); }
    function val(k) { var s = raw(k); return /^\d+(\.\d+)?$|^\.\d+$/.test(s) ? parseFloat(s) : NaN; }
    function filled(k) { return raw(k) !== ''; }
    function okNum(k) { var x = val(k); return isFinite(x) && x > 0; }
    function fmt(x) { var s = (Math.round(x * 100) / 100).toString(); return s.replace('.', ','); }
    function others(k) { return KEYS.filter(function (o) { return o !== k; }); }
    function exact(k) {
      var v = val('v'), d = val('d'), t = val('t');
      return k === 'v' ? d / t : k === 'd' ? v * t : d / v;
    }
    function msg(t, cls) { var m = $('vt-msg'); m.textContent = t || ''; m.className = 'vt-msg' + (cls ? ' ' + cls : ''); }
    function mark(k, cls) {
      F[k].inp.classList.remove('vt-ok', 'vt-bad', 'vt-calc');
      if (cls) F[k].inp.classList.add(cls);
    }

    // Choix de la case à trouver : la case vide quand les deux autres sont remplies
    function onInput(k) {
      mark(k, null);
      if (k !== target) {
        if (target) {
          // Une donnée a changé : la réponse calculée ne vaut plus, celle de l'élève est à revérifier
          if (F[target].inp.classList.contains('vt-calc')) F[target].inp.value = '';
          mark(target, null);
        }
        solved = null;
      } else solved = null;
      var empty = KEYS.filter(function (o) { return !filled(o); });
      if (empty.length === 1 && (!target || !filled(target))) target = empty[0];
      else if (empty.length >= 2) target = null;
      else if (empty.length === 1 && target && filled(target)) target = empty[0];
      msg('');
      refresh();
    }
    function dataOk() { return target && others(target).every(okNum); }
    function refresh() {
      KEYS.forEach(function (k) {
        var a = F[k].act, show = false, lab = 'Calculer';
        if (k === target && dataOk()) {
          if (filled(k)) { show = !F[k].inp.classList.contains('vt-ok') && !F[k].inp.classList.contains('vt-calc'); lab = 'Vérifier'; }
          else { show = !train && !lesson; }
        }
        a.hidden = !show; a.textContent = lab;
        F[k].box.classList.toggle('vt-field--target', k === target);
      });
      setTrip();
    }

    function act() {
      if (!target || !dataOk()) return;
      var k = target, x = exact(k);
      if (!filled(k)) {                                   // Calculer : la réponse s'affiche
        F[k].inp.value = fmt(x);
        mark(k, 'vt-calc');
        msg(NAMES[k] + ' calculée : ' + fmt(x) + ' ' + UNITS[k], 'vt-msg--info');
        refresh();
        return;
      }
      var a = val(k);
      // Réponse juste entre l'arrondi à l'unité inférieure et l'arrondi à l'unité supérieure
      var ok = isFinite(a) && a >= Math.floor(x + 1e-9) - 1e-9 && a <= Math.ceil(x - 1e-9) + 1e-9;
      if (ok) {
        mark(k, 'vt-ok'); solved = k;
        msg('Bravo, c\'est juste !', 'vt-msg--ok');
        if (train) { train = false; $('vt-train').textContent = 'S\'entraîner'; }
        celebrate(F[k].inp);
        if (hooks) hooks.onSolved();
      } else {
        mark(k, 'vt-bad'); shake(F[k].box);
        if (hooks && isFinite(a)) hooks.onFail();
        msg(isFinite(a) ? 'Ce n\'est pas ça : vérifie ton calcul' + (hooks ? '.' : ' (bouton ?).') :'Écris un nombre (avec une virgule si besoin).', 'vt-msg--bad');
      }
      refresh();
    }
    function celebrate(el) {
      if (!window.Confetti || !$('confetti-canvas')) return;
      try { var r = el.getBoundingClientRect(); window.Confetti.burst($('confetti-canvas'), r.left + r.width / 2, r.top + r.height / 2); } catch (e) { /* décoratif */ }
    }

    function fill(p, ask) {
      KEYS.forEach(function (k) { F[k].inp.value = k === ask ? '' : String(p[k]); mark(k, null); });
      target = ask; solved = null;
    }
    function startTrain() {
      var p = problem();
      fill(p, pick(KEYS));
      train = true; $('vt-train').textContent = 'Annuler';
      msg('Calcule la valeur qui manque, écris-la puis vérifie.', 'vt-msg--info');
      refresh();
    }
    function cancelTrain() {               // on garde les valeurs affichées, le bouton Calculer revient
      train = false; $('vt-train').textContent = 'S\'entraîner';
      msg('');
      refresh();
    }
    function clearAll() {
      KEYS.forEach(function (k) { F[k].inp.value = ''; F[k].inp.readOnly = false; mark(k, null); F[k].box.classList.remove('vt-field--given'); });
      target = null; solved = null; train = false; $('vt-train').textContent = 'S\'entraîner';
      msg('');
      refresh();
    }
    function help() {
      window.Pop.open('<h2 class="eq-catalog-title">Les formules de la vitesse</h2>' + FORMULAS +
        '<div class="ex-actions"><button type="button" class="btn-primary" data-pop="close">Fermer</button></div>');
    }

    /* ---------- Trajet de la voiture ---------- */
    // La voiture roule dès que deux valeurs sont connues ; c'est le décor qui défile
    function setTrip() {
      var V = 0, T = 0;
      if (dataOk()) {
        var o = others(target), v = val('v'), d = val('d'), t = val('t');
        if (target === 'v') { V = d / t; T = t; } else if (target === 'd') { V = v; T = t; } else { V = v; T = d / v; }
      }
      var key = V ? V.toFixed(4) + '|' + T.toFixed(4) : '';
      if (key === trip.key) return;
      trip.key = key; trip.V = V; trip.on = !!V;
      trip.dur = clamp(T, 2.5, 8); trip.time = 0; trip.stop = 0;
      if (finishY !== null) oldFinish = finishY;
      finishY = null;
    }
    function pxSpeed(V) { return clamp(16 * Math.pow(V, 0.55), 6, 900); }

    function draw(dt, now) {
      var cv = $('vt-cv'); if (!cv) return;
      var f = fit(cv), c = f.c, w = f.w, h = f.h;
      var S = 0;
      if (trip.on) {
        if (trip.stop > 0) { trip.stop -= dt; if (trip.stop <= 0) { trip.time = 0; oldFinish = finishY; finishY = null; } }
        else {
          S = pxSpeed(trip.V);
          trip.time += dt;
          if (trip.time >= trip.dur) { trip.time = trip.dur; trip.stop = 1.4; }
        }
      }
      off += S * dt;
      if (oldFinish !== null) { oldFinish += S * dt; if (oldFinish > h + 40) oldFinish = null; }
      var roadW = w * 0.56, rx = (w - roadW) / 2, carY = h * 0.66, L = Math.min(roadW * 0.6, 70);
      // herbe et arbres
      c.fillStyle = '#8CC872'; c.fillRect(0, 0, w, h);
      var tile = 520;
      trees.forEach(function (tr) {
        var y = ((tr.y * tile + off) % tile) - 40;
        for (var yy = y; yy < h + 40; yy += tile) {
          var x = tr.side ? rx + roadW + 10 + tr.x * (rx - 22) : 10 + tr.x * (rx - 22);
          treeTop(c, x, yy, 9 * tr.s + 4);
        }
      });
      // route
      c.fillStyle = '#5E6873'; c.fillRect(rx, 0, roadW, h);
      c.fillStyle = '#F2F4F6'; c.fillRect(rx + 3, 0, 3, h); c.fillRect(rx + roadW - 6, 0, 3, h);
      c.fillStyle = '#F7F1D0';
      var dash = 46;
      for (var y = (off % dash) - dash; y < h; y += dash) c.fillRect(w / 2 - 2, y, 4, dash * 0.55);
      // traits de vitesse
      if (trip.V > 20 && S > 0) {
        var k = clamp((trip.V - 20) / 80, 0, 1);
        c.strokeStyle = 'rgba(255,255,255,' + (0.25 + 0.45 * k) + ')'; c.lineWidth = 2;
        for (var i = 0; i < 10; i++) {
          var lx = rx + 10 + hash(i + 3) * (roadW - 20), ly = ((hash(i + 7) * h + off * 1.6) % (h + 60)) - 60;
          if (Math.abs(lx - w / 2) < L * 0.35) continue;
          c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx, ly + 20 + 50 * k); c.stroke();
        }
      }
      // ligne d'arrivée : elle descend vers la voiture et l'atteint à la fin du trajet
      if (trip.on) {
        if (trip.stop <= 0) finishY = carY - L / 2 - (trip.dur - trip.time) * S;
        else if (finishY === null) finishY = carY - L / 2;
      }
      [finishY, oldFinish].forEach(function (fy) { if (fy !== null && fy > -20 && fy < h + 20) checker(c, rx, fy - 8, roadW, 16, 10); });
      // voiture (elle tremble un peu à grande vitesse)
      var jx = 0, jy = 0;
      if (S > 0 && trip.V > 40) { var a = clamp((trip.V - 40) / 160, 0, 1) * 1.6; jx = (Math.random() - 0.5) * a; jy = (Math.random() - 0.5) * a; }
      carTop(c, w / 2 + L * 0.0 + jx, carY + jy, -Math.PI / 2, L, '#E8590C');
      // jauge du trajet (départ en bas, drapeau en haut)
      var gx = w - 12, g0 = h - 18, g1 = 26;
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(46,58,70,.45)'; c.lineWidth = 11;
      c.beginPath(); c.moveTo(gx, g0); c.lineTo(gx, g1 - 6); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(gx, g0); c.lineTo(gx, g1); c.stroke();
      checker(c, gx - 7, g1 - 16, 14, 10, 4);
      if (trip.on) {
        var p = trip.dur ? trip.time / trip.dur : 0;
        c.fillStyle = '#E8590C'; c.beginPath(); c.arc(gx, lerp(g0, g1, p), 6, 0, TAU); c.fill();
      }
      if (!trip.on) {
        // sur une route étroite (téléphone), le texte passe sur 3 lignes
        var lines = w < 200 ? ['Remplis deux valeurs', 'pour faire rouler', 'la voiture'] : ['Remplis deux valeurs', 'pour faire rouler la voiture'];
        c.fillStyle = 'rgba(255,255,255,.88)'; rr(c, 8, 12, w - 16, 12 + lines.length * 16, 12); c.fill();
        c.fillStyle = '#5E2E00'; c.font = '800 ' + (w < 200 ? 11 : 12) + 'px Nunito, sans-serif'; c.textAlign = 'center';
        lines.forEach(function (t, i) { c.fillText(t, w / 2, 30 + i * 16); });
      }
    }

    // Labo libre (paillasse) : tout est vide
    function start() {
      build();
      lesson = false; hooks = null;
      $('vt-lab').classList.remove('vt-lab--lesson');
      endDrill();
      clearAll();
    }
    // Entraînement de la leçon « Calculer une vitesse » : deux valeurs données, la troisième à calculer, question après question
    var drillScore = { ok: 0, n: 0 }, firstTry = true;
    function endDrill() { $('vt-ask').hidden = true; $('vt-next').hidden = true; $('vt-lab').classList.remove('vt-lab--drill'); }
    function nextDrill() {
      var p = problem(), k = pick(KEYS), who = p.who.charAt(0).toLowerCase() + p.who.slice(1);
      firstTry = true;
      ask(p, k, {
        onSolved: function () { drillScore.n++; if (firstTry) drillScore.ok++; $('vt-next').hidden = false; score(); },
        onFail: function () { firstTry = false; }
      });
      $('vt-lab').classList.add('vt-lab--drill');
      $('vt-ask').innerHTML = { v: 'Calcule la <b>vitesse</b> d\'' + who + '.', d: 'Calcule la <b>distance</b> parcourue par ' + who + '.', t: 'Calcule le <b>temps de parcours</b> d\'' + who + '.' }[k] +
        '<small id="vt-score"></small>';
      $('vt-ask').hidden = false; $('vt-next').hidden = true;
      score();
    }
    function score() { var e = $('vt-score'); if (e) e.textContent = drillScore.n ? 'Réussies du premier coup : ' + drillScore.ok + ' / ' + drillScore.n : ''; }
    function drill() { build(); drillScore = { ok: 0, n: 0 }; nextDrill(); }
    // Leçon 4 : deux valeurs données (non modifiables), la troisième à calculer, sans bouton Calculer
    // Challenge : h = { onSolved, onFail } (une réponse juste, une réponse fausse)
    function ask(p, k, h) {
      build();
      endDrill();
      clearAll();
      lesson = true; hooks = h || null;
      $('vt-lab').classList.add('vt-lab--lesson');
      fill(p, k);
      others(k).forEach(function (o) { F[o].inp.readOnly = true; F[o].box.classList.add('vt-field--given'); });
      refresh();
      setTimeout(function () { try { F[k].inp.focus({ preventScroll: true }); } catch (e) { /* rien */ } }, 50);
    }
    function state() { return { solved: solved, target: target }; }

    function quit() { hooks = null; }

    return { start: start, ask: ask, drill: drill, state: state, problem: problem, help: help, quit: quit };
  })();

  /* =====================================================================
     LEÇON 1 : LES TRAJECTOIRES
     ===================================================================== */
  var Traj = (function () {
    var built = false, mode = 'rect', s = 0, pause = 0, loops = {}, placed = 0, sel = null, drag = null, goal = 9, hooks = null;
    var KINDS = {
      rect: { name: 'rectiligne', cap: 'Trajectoire <b class="mv-o">rectiligne</b> : une ligne droite' },
      circ: { name: 'circulaire', cap: 'Trajectoire <b class="mv-o">circulaire</b> : un cercle' },
      curv: { name: 'curviligne', cap: 'Trajectoire <b class="mv-o">curviligne</b> : une courbe quelconque' }
    };
    // Objets à classer : chacun s'anime dans sa petite carte
    var ITEMS = [
      { id: 'fusee', name: 'Fusée au décollage', z: 'rect', draw: drFusee },
      { id: 'ascenseur', name: 'Ascenseur', z: 'rect', draw: drAscenseur },
      { id: 'train', name: 'Train sur une voie droite', z: 'rect', draw: drTrain },
      { id: 'carrousel', name: 'Carrousel vu de dessus', z: 'circ', draw: drCarrousel },
      { id: 'roue', name: 'Grande roue', z: 'circ', draw: drRoue },
      { id: 'satellite', name: 'Satellite autour de la Terre', z: 'circ', draw: drSatellite },
      { id: 'skieur', name: 'Skieur en slalom', z: 'curv', draw: drSkieur },
      { id: 'ballon', name: 'Ballon lancé', z: 'curv', draw: drBallon },
      { id: 'feuille', name: 'Feuille qui tombe', z: 'curv', draw: drFeuille }
    ];
    var ZICON = {
      rect: '<svg viewBox="0 0 40 20" aria-hidden="true"><path d="M3 14L37 6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
      circ: '<svg viewBox="0 0 40 20" aria-hidden="true"><circle cx="20" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="3"/></svg>',
      curv: '<svg viewBox="0 0 40 20" aria-hidden="true"><path d="M3 15C10 0 18 2 21 10S32 20 37 4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
    };

    function build() {
      if (built) return;
      built = true;
      $('tj-host').innerHTML =
        '<div class="mv-stage" id="tj-demo"><canvas class="mv-cv" id="tj-cv"></canvas></div>' +
        '<p class="mv-cap" id="tj-cap"></p>' +
        '<div class="tj-game" id="tj-game" hidden>' +
          '<p class="mv-hint">Glisse chaque objet dans la colonne de sa trajectoire (ou touche l\'objet, puis la colonne).</p>' +
          '<div class="tj-pool" id="tj-pool"></div>' +
          '<p class="mv-msg" id="tj-msg"></p>' +
          '<div class="tj-zones">' + ['rect', 'circ', 'curv'].map(function (z) {
            return '<div class="tj-zone tj-zone--' + z + '" data-z="' + z + '"><p class="tj-zname">' + ZICON[z] + '<span>' + KINDS[z].name.charAt(0).toUpperCase() + KINDS[z].name.slice(1) + '</span></p><div class="tj-drop"></div></div>';
          }).join('') + '</div>' +
        '</div>';
      var game = $('tj-game');
      game.addEventListener('pointerdown', down);
      game.addEventListener('click', function (e) {
        var z = e.target.closest('.tj-zone');
        if (z && sel && !drag) drop(sel, z.getAttribute('data-z'));
      });
      anim('screen-mv-traj', frame);
    }

    /* ---------- Démonstrations vues de dessus ---------- */
    function path(kind, u, w, h) {          // position sur la trajectoire, u : 0 → 1
      if (kind === 'rect') return { x: lerp(-0.08 * w, 1.08 * w, u), y: h * 0.52 };
      if (kind === 'circ') { var a = -Math.PI / 2 + u * TAU, R = h * 0.33; return { x: w / 2 + Math.cos(a) * R, y: h / 2 + Math.sin(a) * R }; }
      var x = lerp(-0.08 * w, 1.08 * w, u);
      return { x: x, y: h * 0.5 + h * 0.26 * Math.sin((x / w) * TAU * 1.1 + 0.6) * (0.75 + 0.25 * Math.cos(x / w * 5)) };
    }
    function frame(dt, now) {
      if (!$('tj-demo').hidden) demoFrame(dt);
      drawCards(now);
    }
    function demoFrame(dt) {
      if (window.Pop && window.Pop.isOpen()) dt = 0;      // la voiture attend « C'est parti » (fenêtre de consigne fermée)
      var f = fit($('tj-cv')), c = f.c, w = f.w, h = f.h, dur = mode === 'circ' ? 5 : 4.2;
      if (pause > 0) { pause -= dt; if (pause <= 0) s = 0; }
      else {
        s += dt / dur;
        if (s >= 1) {
          loops[mode] = (loops[mode] || 0) + 1;
          $('tj-cap').innerHTML = KINDS[mode].cap;
          if (mode === 'circ') s -= 1; else { s = 1; pause = 0.9; }
        }
      }
      c.fillStyle = '#9BD07F'; c.fillRect(0, 0, w, h);
      // décor : quelques arbres
      [[0.08, 0.15], [0.3, 0.88], [0.62, 0.1], [0.9, 0.82], [0.85, 0.2], [0.14, 0.8]].forEach(function (p, i) { treeTop(c, p[0] * w, p[1] * h, 9 + (i % 3) * 3); });
      // route
      c.strokeStyle = '#6B7580'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = Math.max(22, h * 0.13);
      if (mode === 'circ') {
        var R = h * 0.33;
        c.beginPath(); c.moveTo(w / 2 - R - h * 0.4, h / 2); c.lineTo(w / 2 + R + h * 0.6, h / 2); c.moveTo(w / 2, -20); c.lineTo(w / 2, h + 20); c.stroke();
        c.beginPath(); c.arc(w / 2, h / 2, R, 0, TAU); c.stroke();
        c.fillStyle = '#7DBE62'; c.beginPath(); c.arc(w / 2, h / 2, R - c.lineWidth / 2, 0, TAU); c.fill();
        c.fillStyle = '#E9A23B'; c.beginPath(); c.arc(w / 2, h / 2, R * 0.25, 0, TAU); c.fill();
      } else {
        c.beginPath();
        for (var i = 0; i <= 80; i++) { var p = path(mode, i / 80, w, h); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); }
        c.stroke();
      }
      // positions successives (comme une chronophotographie) et trajectoire en pointillés
      var n = Math.floor(s * 26);
      c.strokeStyle = 'rgba(232,89,12,.85)'; c.lineWidth = 3; c.setLineDash([7, 6]);
      c.beginPath();
      for (var j = 0; j <= 120 * s; j++) { var q = path(mode, j / 120, w, h); if (j) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }
      c.stroke(); c.setLineDash([]);
      c.fillStyle = '#E8590C';
      for (var k = 0; k <= n; k++) { var d = path(mode, k / 26, w, h); c.beginPath(); c.arc(d.x, d.y, 4, 0, TAU); c.fill(); }
      if ((loops[mode] || 0) > 0 && mode === 'circ') {
        c.beginPath(); c.setLineDash([7, 6]); c.arc(w / 2, h / 2, h * 0.33, 0, TAU); c.stroke(); c.setLineDash([]);
      }
      var a = path(mode, s, w, h), b = path(mode, Math.min(1, s + 0.004), w, h), b2 = path(mode, Math.max(0, s - 0.004), w, h);
      carTop(c, a.x, a.y, Math.atan2(b.y - b2.y, b.x - b2.x), Math.max(40, h * 0.16), '#2F6FD0');
    }

    /* ---------- Cartes animées ---------- */
    function sky(c, w, h, top, bot) { var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    function drFusee(c, w, h, t) {
      sky(c, w, h, '#7FB9EA', '#D7ECFA');
      c.fillStyle = '#8BC56E'; c.fillRect(0, h - 10, w, 10);
      c.fillStyle = '#9AA6B2'; c.fillRect(w * 0.5 - 16, h - 18, 32, 8);
      var u = (t % 3.2) / 3.2, y = lerp(h - 16, -42, u * u);
      var x = w / 2;
      c.fillStyle = '#FFB020'; c.beginPath(); c.moveTo(x - 5, y + 2); c.lineTo(x, y + 12 + Math.random() * 8); c.lineTo(x + 5, y + 2); c.fill();
      c.fillStyle = '#F4F6F8'; rr(c, x - 6, y - 26, 12, 28, 5); c.fill();
      c.fillStyle = '#D9382B'; c.beginPath(); c.moveTo(x - 6, y - 20); c.quadraticCurveTo(x, y - 38, x + 6, y - 20); c.fill();
      c.beginPath(); c.moveTo(x - 6, y - 4); c.lineTo(x - 11, y + 3); c.lineTo(x - 6, y + 2); c.fill();
      c.beginPath(); c.moveTo(x + 6, y - 4); c.lineTo(x + 11, y + 3); c.lineTo(x + 6, y + 2); c.fill();
      c.fillStyle = '#5FA8E0'; c.beginPath(); c.arc(x, y - 14, 2.6, 0, TAU); c.fill();
    }
    function drAscenseur(c, w, h, t) {
      c.fillStyle = '#E6DCCF'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#C9BBA8';
      for (var i = 0; i < 4; i++) for (var j = 0; j < 2; j++) { c.fillRect(8 + j * (w - 30), 6 + i * (h / 4), 14, h / 4 - 12); }
      c.fillStyle = '#B7C3CE'; c.fillRect(w / 2 - 15, 0, 30, h);
      c.strokeStyle = '#6E7C8C'; c.lineWidth = 1;
      var y = h / 2 + Math.sin(t * 1.1) * (h / 2 - 16);
      c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, y - 11); c.stroke();
      c.fillStyle = '#E8590C'; rr(c, w / 2 - 12, y - 11, 24, 22, 3); c.fill();
      c.fillStyle = '#FFE0C2'; c.fillRect(w / 2 - 8, y - 7, 16, 12);
      c.fillStyle = '#5E2E00'; c.beginPath(); c.arc(w / 2, y - 3, 2.5, 0, TAU); c.fill(); c.fillRect(w / 2 - 2.5, y, 5, 5);
    }
    function drTrain(c, w, h, t) {
      sky(c, w, h, '#A9D6F5', '#E4F3FC');
      c.fillStyle = '#8BC56E'; c.fillRect(0, h * 0.7, w, h * 0.3);
      c.fillStyle = '#8A7560'; c.fillRect(0, h * 0.7 - 2, w, 4);
      c.fillStyle = '#5E6873';
      for (var x = 0; x < w; x += 8) c.fillRect(x, h * 0.7 + 2, 4, 3);
      var L = 120, x0 = ((t * 40) % (w + L + 20)) - L - 10;
      for (var k = 0; k < 3; k++) {
        var wx = x0 + k * 40;
        c.fillStyle = k === 2 ? '#D9382B' : '#2F6FD0'; rr(c, wx, h * 0.7 - 20, 36, 16, 4); c.fill();
        c.fillStyle = '#DDEFFB'; for (var q = 0; q < 3; q++) c.fillRect(wx + 4 + q * 10, h * 0.7 - 17, 7, 5);
        c.fillStyle = '#26303A'; c.beginPath(); c.arc(wx + 8, h * 0.7 - 3, 3, 0, TAU); c.arc(wx + 28, h * 0.7 - 3, 3, 0, TAU); c.fill();
      }
    }
    function drCarrousel(c, w, h, t) {
      c.fillStyle = '#F3E3C3'; c.fillRect(0, 0, w, h);
      var R = h * 0.4, a0 = t * 0.9;
      c.fillStyle = '#F7C08A'; c.beginPath(); c.arc(w / 2, h / 2, R + 4, 0, TAU); c.fill();
      c.strokeStyle = '#E8590C'; c.lineWidth = 2;
      for (var i = 0; i < 12; i++) { var b = a0 + i * TAU / 12; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(b) * (R + 4), h / 2 + Math.sin(b) * (R + 4)); c.stroke(); }
      var cols = ['#D9382B', '#2F6FD0', '#3FAE6B', '#9B59B6', '#F2B705', '#E8590C'];
      for (var j = 0; j < 6; j++) {
        var a = a0 + j * TAU / 6, x = w / 2 + Math.cos(a) * R * 0.75, y = h / 2 + Math.sin(a) * R * 0.75;
        c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2);
        c.fillStyle = cols[j]; rr(c, -3.5, -7, 7, 14, 3); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -7, 2.5, 0, TAU); c.fill();
        c.restore();
      }
      c.fillStyle = '#D9382B'; c.beginPath(); c.arc(w / 2, h / 2, 6, 0, TAU); c.fill();
    }
    function drRoue(c, w, h, t) {
      sky(c, w, h, '#9FD0F3', '#E7F4FC');
      c.fillStyle = '#8BC56E'; c.fillRect(0, h - 8, w, 8);
      var cx = w / 2, cy = h * 0.45, R = h * 0.36, a0 = t * 0.5;
      c.strokeStyle = '#6E7C8C'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(cx - R * 0.6, h - 8); c.lineTo(cx, cy); c.lineTo(cx + R * 0.6, h - 8); c.stroke();
      c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
      c.lineWidth = 1;
      for (var i = 0; i < 8; i++) { var a = a0 + i * TAU / 8; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke(); }
      var cols = ['#D9382B', '#2F6FD0', '#3FAE6B', '#F2B705'];
      for (var j = 0; j < 8; j++) {
        var b = a0 + j * TAU / 8, x = cx + Math.cos(b) * R, y = cy + Math.sin(b) * R;
        c.fillStyle = cols[j % 4]; rr(c, x - 4, y, 8, 7, 2); c.fill();
      }
    }
    function drSatellite(c, w, h, t) {
      c.fillStyle = '#0F1B3D'; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,.7)';
      for (var i = 0; i < 18; i++) c.fillRect(hash(i) * w, hash(i + 20) * h, 1.3, 1.3);
      var cx = w / 2, cy = h / 2;
      c.fillStyle = '#2F7FD1'; c.beginPath(); c.arc(cx, cy, h * 0.18, 0, TAU); c.fill();
      c.fillStyle = '#5CB85C'; c.beginPath(); c.ellipse(cx - 4, cy - 3, 6, 4, 0.5, 0, TAU); c.ellipse(cx + 5, cy + 5, 4, 3, 0, 0, TAU); c.fill();
      var a = t * 1.1, x = cx + Math.cos(a) * h * 0.38, y = cy + Math.sin(a) * h * 0.38;
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = '#5FA8E0'; c.fillRect(-9, -2, 6, 4); c.fillRect(3, -2, 6, 4);
      c.fillStyle = '#D7DEE6'; c.fillRect(-3, -3, 6, 6);
      c.restore();
    }
    function drSkieur(c, w, h, t) {
      // piste vue de dessus : le skieur descend (la piste défile vers le haut) en contournant les portes
      c.fillStyle = '#EEF5FB'; c.fillRect(0, 0, w, h);
      var sp = 26, Y = t * sp, P = 17, y = h * 0.42;
      function xAt(yy) { return w / 2 + Math.sin(yy / P) * w * 0.3; }
      for (var g = Math.floor((Y - y - 20) / (P * Math.PI)); g < (Y + h) / (P * Math.PI) + 1; g++) {
        var yy0 = P * (Math.PI / 2 + g * Math.PI), sgn = g % 2 ? -1 : 1, gx = w / 2 + sgn * (w * 0.3 + 7), gy = yy0 - Y + y;
        c.fillStyle = sgn > 0 ? '#D9382B' : '#2F6FD0';
        c.fillRect(gx - 1, gy - 10, 2.4, 12);
        c.beginPath(); c.moveTo(gx + 1, gy - 10); c.lineTo(gx + 1 + 7 * sgn, gy - 7); c.lineTo(gx + 1, gy - 4); c.fill();
      }
      var x = xAt(Y), dx = xAt(Y + 1) - x;
      c.save(); c.translate(x, y); c.rotate(Math.atan2(1, dx) - Math.PI / 2);
      c.strokeStyle = '#2E3A46'; c.lineWidth = 2; c.beginPath(); c.moveTo(-3, -8); c.lineTo(-3, 8); c.moveTo(3, -8); c.lineTo(3, 8); c.stroke();
      c.fillStyle = '#E8590C'; c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.fill();
      c.fillStyle = '#FFD9AE'; c.beginPath(); c.arc(0, 1.5, 2.2, 0, TAU); c.fill();
      c.restore();
      // traces de ski derrière le skieur
      c.strokeStyle = 'rgba(120,150,180,.35)'; c.lineWidth = 1.5; c.beginPath();
      for (var k = 0; k <= 40; k++) { var yy = Y - k * 3; var px = xAt(yy), py = y - k * 3; if (k) c.lineTo(px, py); else c.moveTo(px, py); }
      c.stroke();
    }
    function drBallon(c, w, h, t) {
      sky(c, w, h, '#A9D6F5', '#E4F3FC');
      c.fillStyle = '#7DBE62'; c.fillRect(0, h - 12, w, 12);
      var u = (t % 2.2) / 2.2, x = lerp(10, w - 10, u), y = (h - 18) - 4 * (h * 0.62) * u * (1 - u);
      c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(x, h - 12, 6, 2, 0, 0, TAU); c.fill();
      c.fillStyle = '#F08A24'; c.strokeStyle = '#7A3300'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, 6.5, 0, TAU); c.fill(); c.stroke();
      var ra = t * 6;
      c.beginPath(); c.moveTo(x + Math.cos(ra) * 6.5, y + Math.sin(ra) * 6.5); c.lineTo(x - Math.cos(ra) * 6.5, y - Math.sin(ra) * 6.5); c.stroke();
      c.beginPath(); c.arc(x + Math.cos(ra + 1.57) * 9, y + Math.sin(ra + 1.57) * 9, 6.5, ra + 1.57 + 2.4, ra + 1.57 + 3.9); c.stroke();
    }
    function drFeuille(c, w, h, t) {
      sky(c, w, h, '#FCE9C9', '#F8D3A0');
      c.fillStyle = '#B98552'; c.fillRect(0, h - 8, w, 8);
      var u = (t % 5) / 5, y = lerp(-10, h - 12, u), ph = t * 2.4, x = w / 2 + Math.sin(ph) * w * 0.3;
      c.save(); c.translate(x, y); c.rotate(Math.cos(ph) * 0.7);
      c.fillStyle = '#E8590C'; c.beginPath(); c.ellipse(0, 0, 9, 4.5, 0, 0, TAU); c.fill();
      c.strokeStyle = '#A33F06'; c.lineWidth = 1; c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.stroke();
      c.restore();
    }
    function drawCards(now) {
      document.querySelectorAll('#tj-game .tj-card').forEach(function (card) {
        var it = ITEMS.filter(function (i) { return i.id === card.getAttribute('data-id'); })[0];
        var f = fit(card.querySelector('canvas'));
        f.c.save(); it.draw(f.c, f.w, f.h, now + it.id.length * 0.37); f.c.restore();
      });
    }

    /* ---------- Classement (glisser-déposer ou toucher puis colonne) ---------- */
    function down(e) {
      var card = e.target.closest('.tj-pool .tj-card:not(.tj-card--done)');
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
        drag.card.classList.add('tj-card--drag');
        drag.card.style.width = r.width + 'px';
        document.body.appendChild(drag.card);
        select(null);
      }
      drag.card.style.left = (e.clientX - drag.dx) + 'px';
      drag.card.style.top = (e.clientY - drag.dy) + 'px';
      var z = zoneAt(e.clientX, e.clientY);
      document.querySelectorAll('.tj-zone').forEach(function (el) { el.classList.toggle('tj-zone--over', el === z); });
    }
    function zoneAt(x, y) {
      var el = document.elementFromPoint(x, y);
      return el ? el.closest('.tj-zone') : null;
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return;
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      var d = drag;
      document.querySelectorAll('.tj-zone').forEach(function (el) { el.classList.remove('tj-zone--over'); });
      if (!d.moving) { drag = null; select(sel === d.card ? null : d.card); return; }
      var z = zoneAt(e.clientX, e.clientY);
      d.card.classList.remove('tj-card--drag'); d.card.style.left = d.card.style.top = d.card.style.width = '';
      d.ph.parentNode.insertBefore(d.card, d.ph); d.ph.parentNode.removeChild(d.ph);
      setTimeout(function () { drag = null; }, 0);
      if (z) drop(d.card, z.getAttribute('data-z'));
    }
    function select(card) {
      if (sel) sel.classList.remove('tj-card--sel');
      sel = card;
      if (sel) sel.classList.add('tj-card--sel');
    }
    function drop(card, z) {
      var it = ITEMS.filter(function (i) { return i.id === card.getAttribute('data-id'); })[0], m = $('tj-msg');
      select(null);
      if (it.z === z) {
        // l'objet reste à sa place (flou, voile vert) pour que les autres ne se réarrangent pas ;
        // une petite copie s'ajoute dans la colonne choisie
        var mini = card.cloneNode(true);
        mini.classList.remove('tj-card--bad', 'mv-shake'); mini.classList.add('tj-card--ok');
        document.querySelector('.tj-zone[data-z="' + z + '"] .tj-drop').appendChild(mini);
        card.classList.add('tj-card--done');
        placed++;
        m.className = 'mv-msg mv-msg--ok';
        m.textContent = placed === goal ? 'Bravo, tout est bien classé !' : 'Oui : ' + it.name.toLowerCase() + ', trajectoire ' + KINDS[z].name + '.';
      } else {
        card.classList.add('tj-card--bad'); shake(card);
        setTimeout(function () { card.classList.remove('tj-card--bad'); }, 700);
        m.className = 'mv-msg mv-msg--bad';
        m.textContent = 'Non, observe bien la ligne que suit l\'objet.';
        if (hooks) hooks.onFail();
        return;
      }
      if (hooks && placed === goal) hooks.onSolved();
    }

    function deal(items) {
      placed = 0; goal = items.length; select(null);
      document.querySelectorAll('#tj-game .tj-drop').forEach(function (d) { d.innerHTML = ''; });
      $('tj-msg').textContent = '';
      $('tj-pool').innerHTML = items.map(function (it) {
        return '<div class="tj-card" data-id="' + it.id + '"><canvas></canvas><span>' + it.name + '</span></div>';
      }).join('');
    }
    function shuffled() { return ITEMS.slice().sort(function () { return Math.random() - 0.5; }); }
    function start() {
      build();
      loops = {}; hooks = null;
      demo('rect');
      deal(shuffled());
    }
    // Challenge : 3 objets tirés au hasard à classer ; h = { onSolved, onFail }
    function challenge(h) {
      build();
      hooks = h;
      deal(shuffled().slice(0, 3));
      game();
    }
    function quit() { hooks = null; }
    function demo(kind) {
      build();
      mode = kind; s = 0; pause = 0;
      $('tj-demo').hidden = false; $('tj-game').hidden = true;
      $('tj-cap').innerHTML = loops[kind] ? KINDS[kind].cap : '&nbsp;';
      $('tj-cap').hidden = false;
    }
    function game() {
      build();
      $('tj-demo').hidden = true; $('tj-cap').hidden = true; $('tj-game').hidden = false;
    }
    function state() { return { loops: loops, placed: placed, total: goal }; }

    return { start: start, demo: demo, game: game, state: state, challenge: challenge, quit: quit };
  })();

  /* =====================================================================
     LEÇON 2 : LES RÉFÉRENTIELS
     ===================================================================== */
  var Ref = (function () {
    var built = false, scene = 'velo', answer = null, rev = 0, time = 0, bgOff = 0, veloDone = false, routeDone = false;
    // voiture et Terre
    var R = 6.371e6, phi = 0, phiFar = 0, zoomT = -1, carDone = false, dots = [], dotT = 0, okT = 0;

    function build() {
      if (built) return;
      built = true;
      $('rf-host').innerHTML =
        '<div class="mv-stage mv-stage--wide" id="rf-stage"><canvas class="mv-cv" id="rf-cv"></canvas></div>' +
        '<p class="mv-q" id="rf-q"></p>' +
        '<div class="mv-choices" id="rf-choices"></div>' +
        '<p class="mv-msg" id="rf-msg"></p>' +
        '<div class="ex-actions"><button type="button" class="btn-secondary" id="rf-replay" hidden>Rejouer</button></div>';
      $('rf-choices').addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (b && !b.disabled) choose(b);
      });
      $('rf-replay').addEventListener('click', function () { set(scene); });
      anim('screen-mv-ref', frame);
    }

    function set(sc) {
      build();
      scene = sc; answer = null; rev = 0; time = 0; zoomT = -1; phi = 0; phiFar = 0; carDone = false; dots = []; okT = 0;
      $('rf-msg').textContent = ''; $('rf-msg').className = 'mv-msg'; $('rf-msg').style.color = '';
      $('rf-replay').hidden = true;
      if (sc === 'velo') {
        $('rf-q').textContent = 'Le cycliste se déplace-t-il ?';
        $('rf-choices').innerHTML = '<button type="button" class="mv-choice" data-a="oui">Oui, il se déplace</button><button type="button" class="mv-choice" data-a="non">Non, il ne se déplace pas</button>';
      } else {
        $('rf-q').textContent = 'Quelle est la trajectoire de la voiture ?';
        $('rf-choices').innerHTML = '<button type="button" class="mv-choice" data-a="rect">Rectiligne</button><button type="button" class="mv-choice" data-a="circ">Circulaire</button>';
      }
    }
    function choose(b) {
      var a = b.getAttribute('data-a'), m = $('rf-msg');
      if (scene === 'velo') {
        if (answer) return;
        answer = a; rev = 0;
        b.classList.add('mv-choice--bad'); shake(b);
        $('rf-choices').querySelectorAll('button').forEach(function (x) { x.disabled = true; });
        m.className = 'mv-msg mv-msg--bad';
        m.innerHTML = a === 'oui' ? 'Raté ! Il pédale sur un vélo d\'appartement : <b>par rapport au salon</b>, il ne se déplace pas.'
          : 'Raté ! Il roule sur une route : <b>par rapport à la route</b>, il avance.';
        setTimeout(function () {
          veloDone = true;
          if (scene === 'velo' && answer) {
            $('rf-replay').hidden = false;
            m.innerHTML += '<br><span class="mv-msg__more">Sans rien autour de lui, impossible de savoir ! Essaie l\'autre réponse avec « Rejouer ».</span>';
          }
        }, 1800);
        return;
      }
      if (a === 'circ') {
        b.classList.add('mv-choice--bad'); b.disabled = true; shake(b);
        m.className = 'mv-msg mv-msg--bad';
        m.textContent = 'Regarde bien : la route semble être une ligne droite !';
        return;
      }
      if (answer) return;
      answer = 'rect';
      b.classList.add('mv-choice--ok');
      $('rf-choices').querySelectorAll('button').forEach(function (x) { x.disabled = true; });
      m.className = 'mv-msg mv-msg--ok';
      m.textContent = 'Rectiligne… vu d\'ici ! Prenons un peu de recul.';
      okT = 1.3;
    }

    function frame(dt) {
      time += dt;
      var f = fit($('rf-cv'));
      if (scene === 'velo') drawVelo(f.c, f.w, f.h, dt); else drawRoute(f.c, f.w, f.h, dt);
    }

    /* ---------- Le cycliste ---------- */
    function drawVelo(c, w, h, dt) {
      if (answer) rev = Math.min(1, rev + dt / 1.2);
      c.fillStyle = '#F4F2EF'; c.fillRect(0, 0, w, h);
      var gy = h * 0.8, k = h / 150;
      if (answer === 'non') {
        bgOff += dt * 150 * k * ease(rev);
        c.globalAlpha = ease(rev);
        sky(c, w, h);
        c.fillStyle = '#B9DDA2';
        for (var i = -1; i < 5; i++) { var hx = ((i * 180 - bgOff * 0.3) % 900 + 900) % 900 - 180; c.beginPath(); c.ellipse(hx * (w / 600), gy - 2, 140 * k, 45 * k, 0, Math.PI, TAU); c.fill(); }
        for (var j = 0; j < 7; j++) { var tx = ((j * 110 - bgOff * 0.7) % 770 + 770) % 770 - 60; treeSide(c, tx * (w / 600), gy - 2, 46 * k, j % 2); }
        c.fillStyle = '#6B7580'; c.fillRect(0, gy, w, h - gy);
        c.fillStyle = '#F2F4F6';
        for (var x = -((bgOff) % 60); x < w; x += 60) c.fillRect(x, gy + (h - gy) * 0.45, 30, 3);
        c.globalAlpha = 1;
      } else if (answer === 'oui') {
        c.globalAlpha = ease(rev);
        c.fillStyle = '#F6E3C6'; c.fillRect(0, 0, w, gy);
        c.fillStyle = '#C99A6B'; c.fillRect(0, gy, w, h - gy);
        c.strokeStyle = 'rgba(120,80,40,.3)'; c.lineWidth = 1;
        for (var p = 0; p < w; p += 50) { c.beginPath(); c.moveTo(p, gy); c.lineTo(p - 30, h); c.stroke(); }
        // fenêtre, cadre, plante
        c.fillStyle = '#fff'; c.fillRect(w * 0.08, h * 0.12, w * 0.2, h * 0.36);
        c.fillStyle = '#BFE3FA'; c.fillRect(w * 0.08 + 5, h * 0.12 + 5, w * 0.2 - 10, h * 0.36 - 10);
        c.fillStyle = '#fff'; c.fillRect(w * 0.18 - 2, h * 0.12, 4, h * 0.36);
        c.fillStyle = '#8A5A35'; c.fillRect(w * 0.7, h * 0.16, w * 0.14, h * 0.2);
        c.fillStyle = '#F7C08A'; c.fillRect(w * 0.7 + 5, h * 0.16 + 5, w * 0.14 - 10, h * 0.2 - 10);
        c.fillStyle = '#E8590C'; c.beginPath(); c.arc(w * 0.77, h * 0.26, h * 0.04, 0, TAU); c.fill();
        c.fillStyle = '#B5652F'; c.fillRect(w * 0.88, gy - 30 * k, 24 * k, 30 * k);
        c.fillStyle = '#3FAE6B'; c.beginPath(); c.ellipse(w * 0.88 + 12 * k, gy - 44 * k, 18 * k, 20 * k, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(232,89,12,.25)'; c.beginPath(); c.ellipse(w / 2, gy + 14 * k, w * 0.3, 10 * k, 0, 0, TAU); c.fill();
        c.globalAlpha = 1;
      }
      var still = answer === 'oui';
      bike(c, w / 2, gy - (still ? 10 * k * ease(rev) : 0), k, time * 4.5, still ? ease(rev) : 0);
    }
    function sky(c, w, h) { var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8EC8F2'); g.addColorStop(1, '#E3F2FC'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    // Cycliste de profil, roues au sol en gy ; stand : support de vélo d'appartement (0 → 1)
    function bike(c, x, gy, k, th, stand) {
      var r = 17 * k, rw = { x: x - 28 * k, y: gy - r }, fw = { x: x + 28 * k, y: gy - r }, bb = { x: x - 3 * k, y: gy - r + 3 * k };
      var seat = { x: x - 11 * k, y: gy - r - 27 * k }, head = { x: x + 19 * k, y: gy - r - 24 * k }, bar = { x: x + 21 * k, y: gy - r - 31 * k };
      var hip = { x: seat.x + 1 * k, y: seat.y - 3 * k }, sh = { x: x + 9 * k, y: gy - r - 50 * k };
      function leg(a, col) {
        var foot = { x: bb.x + Math.cos(a) * 8 * k, y: bb.y + Math.sin(a) * 8 * k };
        var A = 21 * k, B = 20 * k, dx = foot.x - hip.x, dy = foot.y - hip.y, d = Math.min(Math.hypot(dx, dy), A + B - 0.01);
        var base = Math.atan2(dy, dx), off = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1));
        var knee = { x: hip.x + Math.cos(base - off) * A, y: hip.y + Math.sin(base - off) * A };
        c.strokeStyle = col; c.lineWidth = 5.5 * k; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(hip.x, hip.y); c.lineTo(knee.x, knee.y); c.lineTo(foot.x, foot.y); c.stroke();
        c.strokeStyle = '#2E3A46'; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(foot.x - 3 * k, foot.y); c.lineTo(foot.x + 4 * k, foot.y); c.stroke();
      }
      function wheel(p) {
        c.strokeStyle = '#2E3A46'; c.lineWidth = 3 * k; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.stroke();
        c.strokeStyle = '#9AA6B2'; c.lineWidth = 1;
        for (var i = 0; i < 6; i++) { var a = th * 1.4 + i * Math.PI / 3; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); c.stroke(); }
      }
      if (stand > 0) {                    // support d'appartement sous la roue arrière
        c.globalAlpha = stand;
        c.strokeStyle = '#4A5562'; c.lineWidth = 4 * k; c.lineCap = 'round';
        c.beginPath(); c.moveTo(rw.x - 16 * k, gy + 10 * k); c.lineTo(rw.x, rw.y); c.lineTo(rw.x + 16 * k, gy + 10 * k); c.stroke();
        c.fillStyle = '#2E3A46'; c.beginPath(); c.arc(rw.x, gy + 2 * k, 4 * k, 0, TAU); c.fill();
        c.fillStyle = '#4A5562'; c.fillRect(fw.x - 10 * k, gy + 6 * k, 20 * k, 5 * k);
        c.globalAlpha = 1;
      }
      leg(th + Math.PI, '#1E4FA8');
      wheel(rw); wheel(fw);
      c.strokeStyle = '#E8590C'; c.lineWidth = 3.5 * k; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(rw.x, rw.y); c.lineTo(bb.x, bb.y); c.lineTo(seat.x, seat.y); c.lineTo(rw.x, rw.y);
      c.moveTo(bb.x, bb.y); c.lineTo(head.x, head.y); c.lineTo(seat.x + 1 * k, seat.y + 1 * k);
      c.moveTo(head.x, head.y); c.lineTo(fw.x, fw.y); c.moveTo(head.x, head.y); c.lineTo(bar.x, bar.y); c.stroke();
      c.strokeStyle = '#2E3A46'; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(seat.x - 5 * k, seat.y); c.lineTo(seat.x + 4 * k, seat.y); c.moveTo(bar.x, bar.y); c.lineTo(bar.x + 5 * k, bar.y + 2 * k); c.stroke();
      // corps
      c.strokeStyle = '#2F6FD0'; c.lineWidth = 8 * k; c.beginPath(); c.moveTo(hip.x, hip.y); c.lineTo(sh.x, sh.y); c.stroke();
      c.strokeStyle = '#FFD9AE'; c.lineWidth = 3.5 * k; c.beginPath(); c.moveTo(sh.x, sh.y); c.lineTo(sh.x + 8 * k, sh.y + 10 * k); c.lineTo(bar.x + 3 * k, bar.y); c.stroke();
      c.fillStyle = '#FFD9AE'; c.beginPath(); c.arc(sh.x + 5 * k, sh.y - 9 * k, 6.5 * k, 0, TAU); c.fill();
      c.fillStyle = '#E8590C'; c.beginPath(); c.arc(sh.x + 4 * k, sh.y - 11 * k, 7 * k, Math.PI * 1.05, Math.PI * 2.05); c.fill();
      leg(th, '#2F6FD0');
      c.fillStyle = '#2E3A46'; c.beginPath(); c.arc(bb.x, bb.y, 2.5 * k, 0, TAU); c.fill();
    }

    /* ---------- La voiture sur la route, puis vue de l'espace ---------- */
    // Pendant le dézoom, « Rectiligne » et son message passent du vert au rouge : ce n'est plus la bonne réponse
    function redden(q) {
      var b = $('rf-choices').querySelector('[data-a="rect"]'), m = $('rf-msg'), t = clamp(q * 1.15, 0, 1);
      if (!b) return;
      var edge = mix('#4FBE7A', '#E9756B', t);
      b.style.borderColor = edge; b.style.boxShadow = '0 4px 0 ' + edge;
      b.style.background = mix('#E5F7EC', '#FDECEA', t); b.style.color = mix('#10391F', '#6B1610', t);
      m.style.color = mix('#2F9E5E', '#D9463B', t);
    }
    function drawRoute(c, w, h, dt) {
      if (okT > 0) { okT -= dt; if (okT <= 0) zoomT = 0; }
      var Lpx = w * 0.24, z0 = Lpx / 4.5, zf = 0.34 * Math.min(w, h) / R;
      var q = 0;
      if (zoomT >= 0) { zoomT += dt; q = ease(zoomT / 6.5); if (!carDone) redden(q); }
      var z = Math.exp(lerp(Math.log(z0), Math.log(zf), q));
      // la voiture avance ; une fois la Terre entière à l'écran, elle en fait le tour (vitesse pas à l'échelle)
      var far = q >= 0.999;
      var dphi = (far ? TAU / 7 : 7 / R) * dt;
      phi += dphi;
      if (far) {
        phiFar += dphi;
        dotT += dt;
        if (dotT > 0.12) { dotT = 0; dots.push(phi); if (dots.length > 60) dots.shift(); }
        if (phiFar >= TAU && !carDone) {
          carDone = true; routeDone = true;
          var m = $('rf-msg'); m.className = 'mv-msg mv-msg--ok'; m.style.color = '';
          m.innerHTML = 'Vue depuis l\'espace, la voiture tourne autour de la Terre : sa trajectoire est <b>circulaire</b> !';
          $('rf-replay').hidden = false;
        }
      }
      // caméra : la voiture reste à l'écran (aux 2/3 de la hauteur de près) et monte vers le haut à mesure
      // que la Terre rapetisse, jusqu'à ce que le centre de la Terre soit au centre de l'écran
      var carW = { x: R * Math.sin(phi), y: R * Math.cos(phi) }, Rf = R * zf, Rz = R * z, S;
      if (far) S = function (X, Y) { return { x: w / 2 + X * z, y: h / 2 - Y * z }; };
      else {
        var big = 3 * h, k = clamp(Math.log(big / Rz) / Math.log(big / Rf), 0, 1);
        var carY = lerp(h * 0.62, h / 2 - Rf, ease(k));
        S = function (X, Y) { return { x: w / 2 + (X - carW.x) * z, y: carY - (Y - carW.y) * z }; };
      }
      var C = { x: carW.x * (1 - q), y: carW.y * (1 - q) };    // pour l'arc de sol visible
      // ciel → espace
      c.fillStyle = mix('#BFE3FA', '#0B1430', clamp((q - 0.3) * 1.8, 0, 1)); c.fillRect(0, 0, w, h);
      if (q > 0.5) { c.fillStyle = 'rgba(255,255,255,' + (q - 0.5) * 1.6 + ')'; for (var i = 0; i < 40; i++) c.fillRect(hash(i) * w, hash(i + 50) * h, 1.5, 1.5); }
      // collines au loin (de près seulement)
      var near = clamp(1 - q * 5, 0, 1), sCar = phi * R;
      if (near > 0) {
        c.globalAlpha = near; c.fillStyle = '#A8D58E';
        for (var hI = Math.floor(sCar * 0.08 / 260) - 1; hI < Math.floor(sCar * 0.08 / 260) + 5; hI++) {
          var hx = hI * 260 - sCar * 0.08 * (z / z0);
          c.beginPath(); c.ellipse(w / 2 + hx - w * 0.3, h * 0.73, 170, 60, 0, Math.PI, TAU); c.fill();
        }
        c.globalAlpha = 1;
      }
      // la Terre (ou le sol de près)
      var Ec = S(0, 0), Rp = R * z;
      var ground = mix('#7FBF5E', '#2F7FD1', clamp((q - 0.55) * 2.6, 0, 1));
      c.fillStyle = ground;
      if (Rp < 30000) {
        c.beginPath(); c.arc(Ec.x, Ec.y, Rp, 0, TAU); c.fill();
        if (q > 0.6) {
          c.save(); c.beginPath(); c.arc(Ec.x, Ec.y, Rp, 0, TAU); c.clip();
          c.fillStyle = 'rgba(92,184,92,' + clamp((q - 0.6) * 2.5, 0, 1) + ')';
          [[-0.3, 0.2, 0.35, 0.22], [0.35, -0.1, 0.25, 0.35], [-0.1, -0.55, 0.3, 0.15], [0.1, 0.6, 0.2, 0.12]].forEach(function (e) {
            c.beginPath(); c.ellipse(Ec.x + e[0] * Rp, Ec.y + e[1] * Rp, e[2] * Rp, e[3] * Rp, 0.4, 0, TAU); c.fill();
          });
          c.restore();
          c.strokeStyle = 'rgba(160,210,255,' + (q - 0.6) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(Ec.x, Ec.y, Rp + 3, 0, TAU); c.stroke();
        }
      } else {
        var a = clamp(1.5 * (w / z) / R, 1e-9, Math.PI), cphi = Math.atan2(C.x, C.y), pts = [];
        for (var j = 0; j <= 60; j++) { var an = cphi - a + 2 * a * j / 60; pts.push(S(R * Math.sin(an), R * Math.cos(an))); }
        c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
        pts.forEach(function (p) { c.lineTo(p.x, p.y); });
        c.lineTo(pts[pts.length - 1].x, h + 2000); c.lineTo(pts[0].x, h + 2000); c.closePath(); c.fill();
        // la route (bande grise le long du sol)
        c.strokeStyle = 'rgba(94,104,115,' + near + ')'; c.lineWidth = Math.max(1, 1.4 * z);
        c.beginPath(); pts.forEach(function (p, n) { if (n) c.lineTo(p.x, p.y + c.lineWidth / 2); else c.moveTo(p.x, p.y + c.lineWidth / 2); }); c.stroke();
      }
      // décor le long de la route : arbres et poteaux (de près)
      if (near > 0) {
        c.globalAlpha = near;
        var step = 9, first = Math.floor((sCar - (w / 2) / z) / step) - 1, lastI = Math.floor((sCar + (w / 2) / z) / step) + 1;
        for (var n = first; n <= lastI; n++) {
          var an2 = n * step / R, p = S(R * Math.sin(an2), R * Math.cos(an2)), hh = hash(n);
          if (hh < 0.45) treeSide(c, p.x, p.y + 1, (5 + hh * 6) * z, n % 2);
          else if (hh < 0.6) { c.fillStyle = '#E9EDF1'; c.fillRect(p.x - 0.08 * z, p.y - 1.1 * z, 0.16 * z, 1.1 * z); c.fillStyle = '#D9382B'; c.fillRect(p.x - 0.08 * z, p.y - 1.1 * z, 0.16 * z, 0.15 * z); }
        }
        c.globalAlpha = 1;
      }
      // trajectoire vue de l'espace (positions successives)
      if (dots.length) {
        c.fillStyle = '#FFB066';
        dots.forEach(function (d) { var p = S((R) * Math.sin(d), (R) * Math.cos(d)); var nrm = { x: Math.sin(d), y: -Math.cos(d) }; c.beginPath(); c.arc(p.x + nrm.x * 14, p.y + nrm.y * 14, 3, 0, TAU); c.fill(); });
      }
      // la voiture, jamais plus petite que 34 px (pas à l'échelle)
      var cp = S(carW.x, carW.y), L = Math.max(4.5 * z, 36);
      c.save(); c.translate(cp.x, cp.y); c.rotate(phi);
      carSide(c, 0, 0, L, '#E8590C', -sCar / 0.33, false);
      c.restore();
    }

    function start() { build(); veloDone = false; routeDone = false; set('velo'); }
    function state() { return { veloDone: veloDone, routeDone: routeDone, scene: scene }; }
    return { start: start, scene: set, state: state };
  })();

  /* =====================================================================
     LEÇON 3 : LA VARIATION DE VITESSE
     ===================================================================== */
  var Var = (function () {
    var built = false, ex = 0, time = 0, off = 0, answered = {}, mode = 'graph', hooks = null, target = null;
    var EX = [
      { a: 'acc', ok: 'Oui ! Sa vitesse augmente : son mouvement est <b class="mv-acc">accéléré</b>.' },
      { a: 'ral', ok: 'Oui ! Sa vitesse diminue : son mouvement est <b class="mv-ral">ralenti</b>.' },
      { a: 'uni', ok: 'Oui ! Sa vitesse ne change pas : son mouvement est <b class="mv-uni">uniforme</b>.' }
    ];
    var WORDS = { acc: 'Accéléré', uni: 'Uniforme', ral: 'Ralenti' };
    // levier et graphique
    var g = { v: 0.4, m: 'uni', lock: null, t: 0, pts: [], seen: {}, dur: {} }, VMIN = 0.12, VMAX = 0.92, RATE = 0.085, WIN = 16;

    function build() {
      if (built) return;
      built = true;
      $('va-host').innerHTML =
        '<div class="mv-stage mv-stage--wide" id="va-stage"><canvas class="mv-cv" id="va-cv"></canvas></div>' +
        '<div id="va-ex">' +
          '<p class="mv-q">Comment varie sa vitesse ?</p>' +
          '<div class="mv-choices mv-choices--3" id="va-choices">' + ['acc', 'uni', 'ral'].map(function (k) {
            return '<button type="button" class="mv-choice" data-a="' + k + '">' + WORDS[k] + '</button>';
          }).join('') + '</div>' +
          '<p class="mv-msg" id="va-msg"></p>' +
        '</div>' +
        '<div class="va-model" id="va-model" hidden><div id="va-model-svg"></div><p class="mv-msg" id="va-cmsg"></p></div>' +
        '<div class="va-gr" id="va-gr" hidden>' +
          '<div class="va-lever" id="va-lever" role="radiogroup" aria-label="Levier de vitesse">' +
            '<div class="va-slot"><span class="va-knob" id="va-knob"></span></div>' +
            '<div class="va-pos">' + ['acc', 'uni', 'ral'].map(function (k) {
              return '<button type="button" class="va-p va-p--' + k + '" data-m="' + k + '" role="radio">' + WORDS[k] + '</button>';
            }).join('') + '</div>' +
          '</div>' +
          '<div class="va-graphbox"><canvas class="mv-cv" id="va-graph"></canvas></div>' +
        '</div>';
      $('va-choices').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && !b.disabled) choose(b); });
      $('va-lever').addEventListener('click', function (e) {
        var b = e.target.closest('[data-m]');
        if (b && !b.disabled) setMode(b.getAttribute('data-m'));
      });
      var slot = $('va-lever').querySelector('.va-slot');
      slot.addEventListener('pointerdown', slideStart);
      slot.addEventListener('pointermove', slideMove);
      slot.addEventListener('pointerup', slideEnd);
      slot.addEventListener('pointercancel', slideEnd);
      anim('screen-mv-var', frame);
    }

    /* ---------- Les trois exemples ---------- */
    function example(k) {
      build();
      mode = 'ex'; ex = k; time = 0; off = 0;
      $('va-ex').hidden = false; $('va-gr').hidden = true;
      $('va-msg').innerHTML = ''; $('va-msg').className = 'mv-msg';
      // Les réponses des exemples précédents ne sont plus proposées (grisées)
      $('va-choices').querySelectorAll('button').forEach(function (b) {
        var a = b.getAttribute('data-a'), used = EX.slice(0, k).some(function (e) { return e.a === a; });
        b.className = 'mv-choice' + (used ? ' mv-choice--used' : '');
        b.disabled = used;
      });
    }
    function choose(b) {
      var a = b.getAttribute('data-a'), m = $('va-msg');
      if (answered[ex] && mode === 'ex' && $('va-choices').querySelector('.mv-choice--ok')) return;
      if (a === EX[ex].a) {
        b.classList.add('mv-choice--ok');
        $('va-choices').querySelectorAll('button').forEach(function (x) { if (x !== b) x.disabled = true; });
        answered[ex] = true;
        m.className = 'mv-msg mv-msg--ok'; m.innerHTML = EX[ex].ok;
      } else {
        b.classList.add('mv-choice--bad'); shake(b);
        setTimeout(function () { b.classList.remove('mv-choice--bad'); }, 700);
        m.className = 'mv-msg mv-msg--bad'; m.textContent = 'Non, observe bien le compteur de vitesse.';
      }
    }

    function frame(dt) {
      if (mode === 'ex' && window.Pop && window.Pop.isOpen()) dt = 0;   // l'exemple attend « C'est parti »
      time += dt;
      var f = fit($('va-cv')), c = f.c, w = f.w, h = f.h;
      if (mode === 'ex') {
        var tau = time % 8, u = tau / 8;
        if (ex === 0) skiScene(c, w, h, dt, u);
        else if (ex === 1) brakeScene(c, w, h, dt, u);
        else trainScene(c, w, h, dt);
      } else graphFrame(c, w, h, dt);
    }
    function speedLines(c, w, h, k, gy) {
      if (k <= 0) return;
      c.strokeStyle = 'rgba(255,255,255,' + (0.5 * k) + ')'; c.lineWidth = 2;
      for (var i = 0; i < 8; i++) {
        var y = hash(i + 4) * gy * 0.9 + 6, x = ((hash(i) * w - off * 2.2) % (w + 80) + w + 80) % (w + 80) - 40;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30 + 60 * k, y); c.stroke();
      }
    }
    function landscape(c, w, h, gy) {
      var gr = c.createLinearGradient(0, 0, 0, gy); gr.addColorStop(0, '#8EC8F2'); gr.addColorStop(1, '#E3F2FC');
      c.fillStyle = gr; c.fillRect(0, 0, w, gy);
      c.fillStyle = '#B9DDA2';
      for (var i = -1; i < 5; i++) { var hx = ((i * 220 - off * 0.25) % 1100 + 1100) % 1100 - 220; c.beginPath(); c.ellipse(hx, gy, 150, 50, 0, Math.PI, TAU); c.fill(); }
      for (var j = 0; j < 8; j++) { var tx = ((j * 130 - off * 0.8) % 1040 + 1040) % 1040 - 80; treeSide(c, tx, gy, 52, j % 2); }
      c.fillStyle = '#6B7580'; c.fillRect(0, gy, w, h - gy);
      c.fillStyle = '#F2F4F6';
      for (var x = -(off % 70); x < w; x += 70) c.fillRect(x, gy + (h - gy) * 0.5, 36, 3);
    }
    function meter(c, w, h, n, red, jit) { gauge(c, w - h * 0.2 - 10, h * 0.22 + 8, h * 0.2, n, red, jit); }
    function skiScene(c, w, h, dt, u) {
      var sp = lerp(25, 330, Math.pow(u, 1.6)), ang = 0.5;
      off += sp * dt;
      c.fillStyle = '#CDE7F8'; c.fillRect(0, 0, w, h);
      // pente qui défile (le sauteur reste au centre, la piste n'a jamais de fin)
      c.save(); c.translate(w * 0.42, h * 0.55); c.rotate(ang);
      c.fillStyle = '#FFFFFF'; c.fillRect(-w * 2, 0, w * 4, h * 2);
      c.fillStyle = '#E3EEF6'; c.fillRect(-w * 2, 0, w * 4, 5);
      for (var i = -12; i < 12; i++) {
        var x = i * 70 - (off % 70);
        c.fillStyle = 'rgba(160,190,215,.55)'; c.fillRect(x, 12, 26, 2);
        if (((i + Math.floor(off / 70)) % 4 + 4) % 4 === 0) { c.save(); c.translate(x, 0); c.rotate(-ang); treeSide(c, 0, 0, 40, 1); c.restore(); }
      }
      // sauteur accroupi
      c.strokeStyle = '#2E3A46'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-26, -2); c.lineTo(30, -2); c.stroke();
      c.strokeStyle = '#2F6FD0'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(-4, -4); c.lineTo(6, -14); c.lineTo(-6, -22); c.lineTo(10, -30); c.stroke();
      c.fillStyle = '#E8590C'; c.beginPath(); c.arc(16, -32, 6, 0, TAU); c.fill();
      c.restore();
      speedLines(c, w, h, clamp((u - 0.35) * 1.6, 0, 1), h * 0.8);
      var n = lerp(0.08, 0.93, u);
      meter(c, w, h, n, clamp((u - 0.6) / 0.35, 0, 1), (Math.random() - 0.5) * 0.25 * Math.pow(u, 3));
    }
    function brakeScene(c, w, h, dt, u) {
      var sp = lerp(620, 30, Math.pow(u, 0.8)), gy = h * 0.72;
      off += sp * dt;
      landscape(c, w, h, gy);
      speedLines(c, w, h, clamp(0.9 - u * 1.8, 0, 1), gy);
      carSide(c, w * 0.42, gy + (h - gy) * 0.35, w * 0.3, '#2F6FD0', -off / 18, true);
      var n = lerp(0.95, 0.1, u);
      meter(c, w, h, n, clamp(1 - u * 2.2, 0, 1), (Math.random() - 0.5) * 0.25 * Math.pow(1 - u, 3));
    }
    function trainScene(c, w, h, dt) {
      var gy = h * 0.72;
      off += 260 * dt;
      landscape(c, w, h, gy);
      var y = gy + (h - gy) * 0.4;
      // voie ferrée à la place de la route : herbe, ballast, traverses et rail
      c.fillStyle = '#8BC56E'; c.fillRect(0, gy, w, h - gy);
      c.fillStyle = '#A39383'; c.fillRect(0, y - 2, w, (h - y) * 0.6 + 4);
      c.fillStyle = '#6E5A47';
      for (var sx = -(off % 22); sx < w; sx += 22) c.fillRect(sx, y + 2, 12, 5);
      c.fillStyle = '#5E6873'; c.fillRect(0, y, w, 3);
      for (var k = 0; k < 3; k++) {
        var x = w * 0.08 + k * w * 0.27, L = w * 0.25;
        c.fillStyle = k === 2 ? '#D9382B' : '#E8590C'; rr(c, x, y - h * 0.2, L, h * 0.17, 8); c.fill();
        c.fillStyle = '#DDEFFB'; for (var q = 0; q < 4; q++) rr(c, x + 8 + q * (L - 16) / 4, y - h * 0.17, (L - 16) / 4 - 6, h * 0.06, 3), c.fill();
        c.fillStyle = '#26303A'; c.beginPath(); c.arc(x + L * 0.2, y - 3, 6, 0, TAU); c.arc(x + L * 0.8, y - 3, 6, 0, TAU); c.fill();
      }
      meter(c, w, h, 0.6, 0, (Math.random() - 0.5) * 0.01);
    }

    /* ---------- Le levier et le graphique de la vitesse ---------- */
    function graph() {
      build();
      mode = 'graph';
      $('va-ex').hidden = true; $('va-gr').hidden = false;
      g = { v: 0.4, m: 'uni', lock: null, t: 0, pts: [], seen: {}, dur: {}, segs: [], won: false };
      hooks = null; target = null;
      $('va-model').hidden = true;
      lever();
    }
    // Challenge : reproduire avec le levier un graphique de 3 phases (modèle tracé en noir, sans les couleurs)
    function challenge(h) {
      graph();
      hooks = h;
      var all = ['acc', 'uni', 'ral'];
      target = [pick(all)];
      while (target.length < 3) target.push(pick(all.filter(function (m) { return m !== target[target.length - 1]; })));
      var y = [0], i;
      target.forEach(function (m) { y.push(y[y.length - 1] + (m === 'acc' ? 1 : m === 'ral' ? -1 : 0)); });
      var lo = Math.min.apply(null, y), hi = Math.max.apply(null, y), d = 'M';
      for (i = 0; i < y.length; i++) d += (i ? 'L' : '') + (22 + i * 60) + ' ' + (56 - (y[i] - lo + (2 - (hi - lo)) / 2) * 20);
      $('va-model-svg').innerHTML = '<svg class="va-model__svg" viewBox="0 0 220 70" aria-label="Graphique à reproduire"><path d="M14 4V64H214" fill="none" stroke="#2E3A46" stroke-width="2"/>' +
        '<text x="18" y="10" font-size="9" font-weight="800" fill="#2E3A46">vitesse</text><text x="214" y="62" font-size="9" font-weight="800" text-anchor="end" fill="#2E3A46">temps</text>' +
        '<path d="' + d + '" fill="none" stroke="#1F2E48" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      $('va-cmsg').textContent = ''; $('va-cmsg').className = 'mv-msg';
      $('va-model').hidden = false;
    }
    function quit() { hooks = null; target = null; }
    // Suite des phases du levier qui ont duré au moins 0,8 s (les hésitations plus courtes ne comptent pas)
    function watch(dt) {
      var segs = g.segs, last = segs[segs.length - 1];
      if (last && last.m === g.m) last.d += dt; else segs.push({ m: g.m, d: dt });
      if (!target || !hooks || g.won) return;
      var seq = [];
      segs.forEach(function (s) { if (s.d >= 0.8 && seq[seq.length - 1] !== s.m) seq.push(s.m); });
      if (segs[segs.length - 1].d >= 1 && seq.slice(-target.length).join() === target.join()) {
        g.won = true;
        $('va-cmsg').className = 'mv-msg mv-msg--ok'; $('va-cmsg').textContent = 'Bravo, c\'est le bon graphique !';
        hooks.onSolved();
      }
    }
    function setMode(m) {
      if (m === g.lock) return;
      g.m = m;
      lever();
    }
    // Le levier se manie aussi en touchant la manette et en la faisant glisser (ou en touchant la glissière) :
    // la manette suit le doigt, le mode change dès qu'elle passe dans un autre tiers, elle se cale au lâcher.
    // Elle ne peut pas entrer dans la position bloquée (limite de vitesse atteinte).
    var slide = null;                       // { id : doigt, f : centre de la manette, de 0 (haut) à 1 (bas) }
    function slideAt(e) {
      var r = $('va-lever').querySelector('.va-slot').getBoundingClientRect();
      slide.f = clamp((e.clientY - r.top) / r.height, 1 / 6, 5 / 6);
      if (g.lock === 'acc') slide.f = Math.max(slide.f, 0.5);
      if (g.lock === 'ral') slide.f = Math.min(slide.f, 0.5);
      var m = slide.f < 1 / 3 ? 'acc' : slide.f < 2 / 3 ? 'uni' : 'ral';
      if (m !== g.m && m !== g.lock) g.m = m;
      lever();
    }
    function slideStart(e) {
      if (!e.target.closest('.va-slot')) return;
      e.preventDefault();
      slide = { id: e.pointerId, f: 0.5 };
      try { e.target.closest('.va-slot').setPointerCapture(e.pointerId); } catch (x) { /* rien */ }
      $('va-knob').classList.add('va-knob--drag');
      slideAt(e);
    }
    function slideMove(e) { if (slide && e.pointerId === slide.id) slideAt(e); }
    function slideEnd(e) {
      if (!slide || e.pointerId !== slide.id) return;
      slide = null;
      $('va-knob').classList.remove('va-knob--drag');
      lever();
    }
    function lever() {
      var pos = { acc: 0, uni: 1, ral: 2 }[g.m];
      if (slide) {
        // pendant le glissement, la limite atteinte repousse aussi la manette hors de la position bloquée
        if (g.lock === 'acc') slide.f = Math.max(slide.f, 0.5);
        if (g.lock === 'ral') slide.f = Math.min(slide.f, 0.5);
      }
      $('va-knob').style.transform = 'translateY(' + (slide ? (slide.f * 3 - 0.5) * 100 : pos * 100) + '%)';
      $('va-knob').className = 'va-knob va-knob--' + g.m + (slide ? ' va-knob--drag' : '');
      $('va-lever').querySelectorAll('[data-m]').forEach(function (b) {
        var m = b.getAttribute('data-m');
        b.disabled = m === g.lock;
        b.setAttribute('aria-checked', m === g.m);
        b.classList.toggle('on', m === g.m);
      });
    }
    var COL = { acc: '#E5382B', uni: '#2F9E5E', ral: '#2F6FD0' };
    function graphFrame(c, w, h, dt) {
      // vitesse : elle monte ou descend selon le levier ; aux limites, le levier repasse seul sur Uniforme
      if (g.m === 'acc') { g.v += RATE * dt; if (g.v >= VMAX) { g.v = VMAX; g.m = 'uni'; g.lock = 'acc'; lever(); } }
      else if (g.m === 'ral') { g.v -= RATE * dt; if (g.v <= VMIN) { g.v = VMIN; g.m = 'uni'; g.lock = 'ral'; lever(); } }
      if (g.lock === 'acc' && g.v < VMAX - 0.03) { g.lock = null; lever(); }
      if (g.lock === 'ral' && g.v > VMIN + 0.03) { g.lock = null; lever(); }
      g.t += dt;
      g.pts.push({ t: g.t, v: g.v, m: g.m });
      while (g.pts.length && g.pts[0].t < g.t - WIN - 1) g.pts.shift();
      g.dur[g.m] = (g.dur[g.m] || 0) + dt;
      if (g.dur[g.m] >= 1) g.seen[g.m] = true;
      watch(dt);
      // la voiture
      var gy = h * 0.72, sp = 40 + g.v * 640;
      off += sp * dt;
      landscape(c, w, h, gy);
      speedLines(c, w, h, clamp((g.v - 0.55) * 2.5, 0, 1), gy);
      carSide(c, w * 0.42, gy + (h - gy) * 0.35, w * 0.3, '#E8590C', -off / 18, g.m === 'ral');
      meter(c, w, h, g.v, clamp((g.v - 0.7) / 0.22, 0, 1), (Math.random() - 0.5) * 0.25 * Math.pow(g.v, 4));
      // le graphique
      var gc = $('va-graph'); if (!gc) return;
      var F = fit(gc), x = F.c, W = F.w, H = F.h, L = 34, B = H - 26, T = 12, Rr = W - 12;
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
      x.strokeStyle = '#EEF0F2'; x.lineWidth = 1;
      for (var gyy = T; gyy < B; gyy += (B - T) / 4) { x.beginPath(); x.moveTo(L, gyy); x.lineTo(Rr, gyy); x.stroke(); }
      x.strokeStyle = '#2E3A46'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(L, T - 4); x.lineTo(L, B); x.lineTo(Rr, B); x.stroke();
      x.fillStyle = '#2E3A46';
      x.beginPath(); x.moveTo(L, T - 8); x.lineTo(L - 4, T); x.lineTo(L + 4, T); x.fill();
      x.beginPath(); x.moveTo(Rr + 4, B); x.lineTo(Rr - 4, B - 4); x.lineTo(Rr - 4, B + 4); x.fill();
      x.font = '800 12px Nunito, sans-serif'; x.textAlign = 'right'; x.fillText('Temps', Rr, B + 18);
      x.save(); x.translate(14, (T + B) / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillText('Vitesse', 0, 0); x.restore();
      var t0 = g.t - WIN;
      function P(p) { return { x: L + (p.t - t0) / WIN * (Rr - L - 6), y: B - 4 - p.v * (B - T - 8) }; }
      x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round';
      for (var i = 1; i < g.pts.length; i++) {
        var a = g.pts[i - 1], b = g.pts[i];
        if (b.t < t0) continue;
        var pa = P(a), pb = P(b);
        if (pa.x < L) pa.x = L;
        x.strokeStyle = COL[b.m]; x.beginPath(); x.moveTo(pa.x, pa.y); x.lineTo(pb.x, pb.y); x.stroke();
      }
    }

    function start() { build(); answered = {}; example(0); }
    function state() { return { answered: answered, seen: g.seen, ex: ex, mode: mode }; }
    return { start: start, example: example, graph: graph, state: state, challenge: challenge, quit: quit };
  })();

  return { Vitesse: Vitesse, Traj: Traj, Ref: Ref, Var: Var, FORMULAS: FORMULAS, frac: frac };
})();
