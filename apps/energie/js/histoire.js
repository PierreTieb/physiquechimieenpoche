// ===== Mode histoire : le moteur =====
// Vue à la première personne : on ne voit jamais le personnage, seulement le décor, les objets
// qui flottent devant lui (à droite), son ATH (corps en haut à gauche, objectif en haut à droite)
// et ses pensées (bulle en bas à gauche). Les tableaux sont décrits dans js/histoire-data.js.
// Progression : un tableau est réussi quand sa chaîne est construite ; une époque est validée
// quand tous ses tableaux le sont, et tout y devient alors accessible (logo Mémoire).
window.Histoire = (function () {
  'use strict';

  var EPOQUES = window.HISTOIRE || [];
  var F = window.CHAINE_DATA.FORMES;
  var KEY = 'energie.histoire.v1', KEY_FX = 'energie.histoire.reduit';
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pct(v) { return (clamp(v, 0, 1) * 100).toFixed(1) + '%'; }
  function ico(id, cls) { return window.pastel(window.ICONE(id), cls); }

  /* ---------- Progression ---------- */
  function lire() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  var prog = lire(); prog.faits = prog.faits || {}; prog.epoques = prog.epoques || {};
  function ecrire() { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) { /* rien */ } }
  function cle(e, k) { return EPOQUES[e].id + '.' + EPOQUES[e].tableaux[k].id; }
  function fait(e, k) { return !!prog.faits[cle(e, k)]; }
  function validee(e) { return !!prog.epoques[EPOQUES[e].id]; }
  function epoqueOuverte(e) { return e === 0 || validee(e - 1); }
  // Avant la validation d'une époque, ses tableaux se débloquent un par un ; après, tout est ouvert
  function accessible(e, k) {
    if (!epoqueOuverte(e)) return false;
    if (validee(e)) return true;
    for (var i = 0; i < k; i++) if (!fait(e, i)) return false;
    return true;
  }
  function prochain() {
    for (var e = 0; e < EPOQUES.length && epoqueOuverte(e); e++)
      for (var k = 0; k < EPOQUES[e].tableaux.length; k++) if (!fait(e, k)) return [e, k];
    return null;
  }

  /* ---------- Effets réduits ---------- */
  var reduit = false;
  try { reduit = localStorage.getItem(KEY_FX) === '1'; } catch (e) { /* rien */ }
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) reduit = true;

  /* ---------- Images « au pastel » des objets ----------
     Les objets flottent en continu : on les dessine une fois en image (le filtre pastel n'est
     jamais recalculé pendant l'animation, seule l'image se déplace). */
  var PASTEL_DEF = '<filter id="p" x="-10%" y="-10%" width="120%" height="120%">' +
    '<feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="4" result="warp"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="warp" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="wobbly"/>' +
    '<feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="9" result="grain"/>' +
    '<feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.9 0 0 0 2.05" result="grainMask"/>' +
    '<feComposite in="wobbly" in2="grainMask" operator="in"/></filter>';
  var IMG = {};
  function image(id) {
    if (!IMG[id]) IMG[id] = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 72 72" width="216" height="216"><defs>' +
      PASTEL_DEF + '</defs><g filter="url(#p)">' + window.ICONE(id) + '</g></svg>');
    return IMG[id];
  }

  /* ---------- Éventail : les flèches sortent de la flamme vers le haut ----------
     Chaque forme d'énergie est dessinée trois fois (rayons alternés) ; l'épaisseur
     de ses flèches montre la part de l'énergie qui part sous cette forme. */
  var ANCRE = { torche: [.53, .3], lampegraisse: [.68, .37], feudecamp: [.5, .42], bois: [.5, .5] };
  var EVENT = {};
  function eventail(fl) {
    var l = (fl || []).filter(function (x) { return x.w > 0; });
    if (!l.length) return '';
    var k = JSON.stringify(l);
    if (EVENT[k]) return EVENT[k];
    var n = l.length * 3, A = 150, s = '';
    for (var i = 0; i < n; i++) {
      var x = l[i % l.length], ang = -A / 2 + A * (i + .5) / n, t = 5 + 17 * x.w, L = 60 + 26 * x.w, r0 = 20;
      var hd = Math.min(20, 9 + t * .6), hw = t / 2 + 7, bout = -(r0 + L), col = -(r0 + L - hd);
      s += '<path transform="rotate(' + ang.toFixed(1) + ')" d="M' + (-t / 2).toFixed(1) + ' ' + (-r0) + 'V' + col.toFixed(1) + 'H' + (-hw).toFixed(1) +
        'L0 ' + bout.toFixed(1) + 'L' + hw.toFixed(1) + ' ' + col.toFixed(1) + 'H' + (t / 2).toFixed(1) + 'V' + (-r0) + 'Z" fill="' + F[x.f].fill +
        '" stroke="' + F[x.f].stroke + '" stroke-width="2.4" stroke-linejoin="round"/>';
    }
    EVENT[k] = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -120 240 130" width="480" height="260"><defs>' +
      PASTEL_DEF + '</defs><g filter="url(#p)">' + s + '</g></svg>');
    return EVENT[k];
  }
  function legende(fl) {
    return (fl || []).filter(function (x) { return x.w > 0; }).map(function (x) {
      return '<span class="hs-leg"><i style="background:' + F[x.f].fill + ';border-color:' + F[x.f].stroke + '"></i><span style="color:' + F[x.f].ink + '">' + F[x.f].abr + '</span>' +
        (x.tag ? '<em class="hs-tag hs-tag--' + x.tag + '">' + x.tag + '</em>' : '') + '</span>';
    }).join('');
  }

  /* ---------- Flèches d'énergie : leur largeur montre ce qui sort de la réserve ---------- */
  function flux(f, w, L) {
    var t = Math.round(5 + 22 * w), H = t + 16, y = H / 2, b = L - Math.round(10 + t * .45);
    var d = 'M2 ' + (y - t / 2) + 'H' + b + 'V2L' + (L - 1) + ' ' + y + 'L' + b + ' ' + (H - 2) + 'V' + (y + t / 2) + 'H2Z';
    return '<svg class="hs-fl__svg" width="' + L + '" height="' + H + '" viewBox="0 0 ' + L + ' ' + H + '" aria-hidden="true"><g filter="url(#pastel)"><path d="' + d +
      '" fill="' + F[f].fill + '" stroke="' + F[f].stroke + '" stroke-width="2" stroke-linejoin="round"/></g></svg>';
  }
  function fleches(list, L) {
    return (list || []).filter(function (x) { return x.w > 0; }).map(function (x) {
      return '<div class="hs-fl">' + flux(x.f, x.w, L) + '<span class="hs-fl__lab" style="color:' + F[x.f].ink + '">' + F[x.f].abr +
        (x.tag ? ' <em class="hs-tag hs-tag--' + x.tag + '">' + x.tag + '</em>' : '') + '</span></div>';
    }).join('');
  }

  /* ---------- Jauges ---------- */
  function jaugeHtml(cls, lab) {
    return '<div class="hs-g ' + cls + '"><span class="hs-g__lab">' + lab + '</span><div class="hs-g__bar"><i class="hs-g__fill"></i><i class="hs-g__ghost"></i></div></div>';
  }
  function majJauge(el, v) { el.style.setProperty('--v', pct(v)); el.classList.toggle('is-bas', v < .25); }
  // Aperçu du coût d'une action : la part qui sera consommée (hachures rouges) ou gagnée (vertes)
  function apercuJauge(el, v, d) {
    if (!el) return;
    if (d == null || v == null || Math.abs(d) < .001) { el.classList.remove('is-ghost', 'is-perte', 'is-gain'); return; }
    var a = clamp(v + d, 0, 1), b = clamp(v, 0, 1);
    el.style.setProperty('--gl', pct(Math.min(a, b)));
    el.style.setProperty('--gw', pct(Math.abs(a - b)));
    el.classList.toggle('is-perte', d < 0); el.classList.toggle('is-gain', d > 0);
    el.classList.add('is-ghost');
  }

  /* ---------- Décors ---------- */
  function hex(c) { var n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(a, b, k) { var x = hex(a), y = hex(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * k); }).join(',') + ')'; }
  function sapin(x, y, s) {
    return '<path d="M' + x + ' ' + (y - 190 * s) + 'L' + (x + 48 * s) + ' ' + (y - 112 * s) + 'H' + (x + 24 * s) + 'L' + (x + 70 * s) + ' ' + (y - 44 * s) +
      'H' + (x + 40 * s) + 'L' + (x + 88 * s) + ' ' + y + 'H' + (x - 88 * s) + 'L' + (x - 40 * s) + ' ' + (y - 44 * s) + 'H' + (x - 70 * s) +
      'L' + (x - 24 * s) + ' ' + (y - 112 * s) + 'H' + (x - 48 * s) + 'Z"/>';
  }
  function etoiles() {
    var s = '', seed = 7;
    function r() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = 0; i < 70; i++) s += '<circle cx="' + Math.round(r() * 1600) + '" cy="' + Math.round(r() * 470) + '" r="' + (1 + r() * 2.2).toFixed(1) + '" opacity="' + (.4 + r() * .6).toFixed(2) + '"/>';
    return s;
  }
  // Ciel du campement selon l'heure : [heure, haut, milieu, bas, collines, sol, arbres]
  var CIEL = [
    [12, '#4A8FD6', '#93C6F0', '#E4F3FA', '#A9CFA4', '#79B064', '#3D6E3A'],
    [17, '#5B8FCC', '#B4CDE6', '#F6E6C8', '#A6C29A', '#76A85E', '#3A6638'],
    [19, '#3E4D8F', '#E98A57', '#FFC77E', '#9C7E6A', '#5E6E40', '#2E4A2C'],
    [21, '#0B1230', '#1C2A5E', '#33497F', '#22355A', '#1B2B24', '#0F1C16'],
    [29, '#0B1230', '#1C2A5E', '#33497F', '#22355A', '#1B2B24', '#0F1C16'],
    [30, '#6C7DC4', '#E6A8BE', '#FFE3C9', '#9FB28E', '#5F8A55', '#2F4F2E']
  ];
  function ciel(h) {
    h = clamp(h, 12, 30);
    for (var i = 0; i < CIEL.length - 1 && h > CIEL[i + 1][0]; i++);
    var a = CIEL[i], b = CIEL[Math.min(i + 1, CIEL.length - 1)], k = b[0] === a[0] ? 0 : (h - a[0]) / (b[0] - a[0]);
    return a.slice(1).map(function (c, j) { return mix(c, b[j + 1], clamp(k, 0, 1)); });
  }
  function buches() {
    var P = [[1080, 700], [1126, 700], [1172, 700], [1218, 700], [1103, 660], [1149, 660], [1195, 660], [1126, 620]], s = '';
    P.forEach(function (p) {
      s += '<g class="hs-buche"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="22" fill="#E8C49A" stroke="#7A5530" stroke-width="4"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="11" fill="none" stroke="#B9874F" stroke-width="2.4"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="#B9874F"/></g>';
    });
    return s;
  }
  // Les baies cueillies, posées sur une feuille près du feu (une grappe par portion)
  function baies() {
    var P = [[548, 742], [588, 750], [628, 744], [568, 718], [608, 722], [588, 698]], s = '<ellipse cx="588" cy="752" rx="78" ry="20" fill="#7DB46A" stroke="#4E7F3E" stroke-width="3"/>';
    P.forEach(function (p) {
      s += '<g class="hs-baie" fill="#E2566A" stroke="#A3293C" stroke-width="2"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="9"/><circle cx="' + (p[0] + 12) + '" cy="' + (p[1] + 4) + '" r="8"/><circle cx="' + (p[0] + 5) + '" cy="' + (p[1] - 9) + '" r="7"/></g>';
    });
    return '<g class="hs-baies" transform="translate(12 -175)">' + s + '</g>';
  }
  function feuSvg(x, y, s, cls) {
    return '<g class="' + cls + '" style="transform-origin:' + x + 'px ' + y + 'px">' +
      '<path class="hs-flamme" style="transform-origin:' + x + 'px ' + y + 'px" d="M' + x + ' ' + (y - 150 * s) + 'c' + 26 * s + ' ' + 40 * s + ' ' + 58 * s + ' ' + 66 * s + ' ' + 58 * s + ' ' + 110 * s + 'a' + 58 * s + ' ' + 58 * s + ' 0 0 1-' + 116 * s + ' 0c0-' + 30 * s + ' ' + 18 * s + '-' + 44 * s + ' ' + 28 * s + '-' + 66 * s + ' ' + 8 * s + ' ' + 18 * s + ' ' + 16 * s + ' ' + 26 * s + ' ' + 26 * s + ' ' + 26 * s + ' 0-' + 26 * s + ' 0-' + 46 * s + ' 4-' + 70 * s + 'z" fill="#FFB347"/>' +
      '<path class="hs-flamme hs-flamme--b" style="transform-origin:' + x + 'px ' + y + 'px" d="M' + x + ' ' + (y - 84 * s) + 'c' + 16 * s + ' ' + 18 * s + ' ' + 30 * s + ' ' + 34 * s + ' ' + 30 * s + ' ' + 52 * s + 'a' + 30 * s + ' ' + 30 * s + ' 0 0 1-' + 60 * s + ' 0c0-' + 18 * s + ' ' + 14 * s + '-' + 34 * s + ' ' + 30 * s + '-' + 52 * s + 'z" fill="#FFE58A"/></g>';
  }
  function foyer(x, y, s) {
    return '<g fill="#8E96A0" stroke="#5A626C" stroke-width="' + 4 * s + '">' +
      [-110, -60, 0, 60, 110].map(function (dx, i) { return '<ellipse cx="' + (x + dx * s) + '" cy="' + (y + 18 * s + (i % 2) * 6 * s) + '" rx="' + 30 * s + '" ry="' + 18 * s + '"/>'; }).join('') + '</g>' +
      '<path d="M' + (x - 90 * s) + ' ' + (y + 4 * s) + 'l' + 160 * s + '-' + 38 * s + ' ' + 10 * s + ' ' + 18 * s + '-' + 160 * s + ' ' + 38 * s + 'z" fill="#9A6B3E" stroke="#5E3F22" stroke-width="' + 3 * s + '"/>' +
      '<path d="M' + (x + 90 * s) + ' ' + (y + 4 * s) + 'l-' + 160 * s + '-' + 38 * s + '-' + 10 * s + ' ' + 18 * s + ' ' + 160 * s + ' ' + 38 * s + 'z" fill="#7A5530" stroke="#5E3F22" stroke-width="' + 3 * s + '"/>';
  }

  /* ---------- Décor du village (époque 2) ----------
     Un seul grand décor : la forêt à gauche, les maisons au milieu, la rivière et le moulin à droite,
     le champ et le bœuf devant. Chaque tableau y place sa caméra (cam) ; les saisons changent les couleurs. */
  var SAISON = {   // ciel (haut, milieu, bas), collines, herbe, feuillage, sapins, champ en friche
    printemps: ['#5FA2E0', '#A9D4F2', '#EAF6FB', '#A9CF9A', '#8CC56E', '#8CC56E', '#4E8B4A', '#B5C46A'],
    ete:       ['#3F8FDB', '#8CC8F2', '#F6F3D6', '#BCC98A', '#A9C565', '#5E9C4A', '#3F7A3C', '#C2C46E'],
    automne:   ['#7D9CC4', '#C8D0D8', '#F2E3C6', '#C9AE7E', '#AFA05C', '#D98C3A', '#46703F', '#B9A563'],
    hiver:     ['#8DA2B8', '#C9D4DF', '#EEF3F7', '#DCE5EE', '#EEF3F8', '#B7A595', '#55705A', '#E8EEF4']
  };
  // Caméras : point du décor mis au centre de l'écran, et zoom
  var CAM = { champ: [700, 690, 1.12], moulin: [1110, 625, 1.25], foret: [430, 585, 1.02], village: [780, 610, .92] };
  var ARBRES = (function () {   // 20 emplacements, du plus proche du village au plus loin
    var l = [];
    for (var k = 0; k < 10; k++) {
      l.push({ x: 500 - 100 * k, y: 572, s: .8, sapin: k % 2 === 1 });
      l.push({ x: 450 - 100 * k, y: 614, s: 1, sapin: k % 2 === 0 });
    }
    return l.sort(function (a, b) { return b.x - a.x; });
  })();
  var MAISONS = [[760, 612, .95], [650, 612, .95], [870, 612, .95], [705, 572, .78], [815, 572, .78], [925, 572, .78], [595, 572, .78], [975, 612, .95], [545, 612, .95]];
  function arbre(a) {
    var x = a.x, y = a.y, s = a.s, t = '';
    if (a.sapin) t = '<path class="hs-v-tronc" d="M' + (x - 7 * s) + ' ' + y + 'v-' + 30 * s + 'h' + 14 * s + 'v' + 30 * s + 'z"/>' +
      '<path class="hs-v-sapin" d="M' + x + ' ' + (y - 150 * s) + 'l' + 34 * s + ' ' + 52 * s + 'h-' + 14 * s + 'l' + 30 * s + ' ' + 44 * s + 'h-' + 14 * s + 'l' + 28 * s + ' ' + 30 * s + 'h-' + 128 * s + 'l' + 28 * s + '-' + 30 * s + 'h-' + 14 * s + 'l' + 30 * s + '-' + 44 * s + 'h-' + 14 * s + 'z"/>';
    else t = '<path class="hs-v-tronc" d="M' + (x - 8 * s) + ' ' + y + 'v-' + 50 * s + 'h' + 16 * s + 'v' + 50 * s + 'z"/>' +
      '<g class="hs-v-feuille"><circle cx="' + x + '" cy="' + (y - 92 * s) + '" r="' + 44 * s + '"/><circle cx="' + (x - 34 * s) + '" cy="' + (y - 62 * s) + '" r="' + 28 * s + '"/><circle cx="' + (x + 34 * s) + '" cy="' + (y - 62 * s) + '" r="' + 28 * s + '"/></g>';
    return '<g class="hs-arbre"><g class="hs-arbre__grand">' + t + '</g>' +
      '<g class="hs-arbre__souche"><path d="M' + (x - 12 * s) + ' ' + y + 'v-' + 14 * s + 'h' + 24 * s + 'v' + 14 * s + 'z" fill="#9A6B3E" stroke="#5E3F22" stroke-width="2.4"/><ellipse cx="' + x + '" cy="' + (y - 14 * s) + '" rx="' + 12 * s + '" ry="' + 4 * s + '" fill="#E8C49A" stroke="#5E3F22" stroke-width="2"/></g>' +
      '<g class="hs-arbre__jeune"><path d="M' + x + ' ' + y + 'v-' + 40 * s + '" stroke="#7A5530" stroke-width="' + 4 * s + '"/><circle cx="' + x + '" cy="' + (y - 46 * s) + '" r="' + 14 * s + '" fill="#A9D98B" stroke="#5E9C46" stroke-width="2"/></g></g>';
  }
  function maison(p) {
    var x = p[0], y = p[1], s = p[2];
    return '<g class="hs-maison"><path class="hs-fumee" d="M' + (x + 22 * s) + ' ' + (y - 118 * s) + 'c-12-16 12-24 0-40s12-24 0-40" fill="none" stroke="#E4E8EE" stroke-width="' + 9 * s + '" stroke-linecap="round"/>' +
      '<rect x="' + (x + 15 * s) + '" y="' + (y - 116 * s) + '" width="' + 14 * s + '" height="' + 34 * s + '" fill="#9C968C" stroke="#625C53" stroke-width="2"/>' +
      '<rect class="hs-v-mur" x="' + (x - 42 * s) + '" y="' + (y - 62 * s) + '" width="' + 84 * s + '" height="' + 62 * s + '"/>' +
      '<path class="hs-v-toit" d="M' + (x - 56 * s) + ' ' + (y - 58 * s) + 'L' + x + ' ' + (y - 112 * s) + 'L' + (x + 56 * s) + ' ' + (y - 58 * s) + 'Z"/>' +
      '<rect x="' + (x - 12 * s) + '" y="' + (y - 34 * s) + '" width="' + 24 * s + '" height="' + 34 * s + '" fill="#8A5E36" stroke="#5E3F22" stroke-width="2"/></g>';
  }
  function champSvg() {
    var s = '';
    for (var i = 0; i < 10; i++) {
      var a = 140 + 84 * i, b = a + 84, c = -260 + 136 * i, d = c + 136;
      s += '<g class="hs-parc"><path class="hs-parc__sol" d="M' + a + ' 650H' + b + 'L' + d + ' 940H' + c + 'Z"/>' +
        '<g class="hs-parc__sillons" fill="none" stroke="#5E3F22" stroke-width="3" opacity=".55"><path d="M' + (a + 28) + ' 650L' + (c + 45) + ' 940M' + (a + 56) + ' 650L' + (c + 91) + ' 940"/></g></g>';
    }
    return '<g class="hs-champ">' + s + '</g>';
  }
  function boeufSvg() {
    // Vu de côté, tourné vers la gauche ; repère local : le sol sous ses pattes est en (0, 0)
    return '<g class="hs-boeuf" transform="translate(610 805) scale(.7)">' +
      '<g class="hs-b-araire" fill="none" stroke-linecap="round"><path d="M-120 -150L230 -36" stroke="#7A5530" stroke-width="10"/><path d="M226 -40l30 44" stroke="#7A5530" stroke-width="10"/><path d="M246 -6l34 14-40 4z" fill="#9AA6B4" stroke="#55606C" stroke-width="3"/></g>' +
      '<g class="hs-b-charrette"><path d="M-110 -120L150 -96" stroke="#7A5530" stroke-width="8" stroke-linecap="round"/>' +
      '<g fill="#EFD2A2" stroke="#8A5E36" stroke-width="3"><circle cx="190" cy="-136" r="20"/><circle cx="232" cy="-136" r="20"/><circle cx="274" cy="-136" r="20"/><circle cx="211" cy="-168" r="20"/><circle cx="253" cy="-168" r="20"/></g>' +
      '<rect x="150" y="-118" width="150" height="34" rx="4" fill="#C99A6B" stroke="#7A5530" stroke-width="4"/>' +
      '<circle cx="222" cy="-62" r="34" fill="#E8C49A" stroke="#7A5530" stroke-width="5"/><path d="M222 -96v68M188 -62h68" stroke="#7A5530" stroke-width="4"/></g>' +
      '<g class="hs-b-corps">' +
      '<g class="hs-b-jambes" stroke="#6E4524" stroke-width="16" stroke-linecap="round"><path d="M-74 -70V-6M-44 -66V-4M54 -66V-4M86 -70V-6"/></g>' +
      '<path d="M118 -140q24 24 12 70" fill="none" stroke="#6E4524" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M-100 -136Q-92 -176 -40 -176H74Q124 -176 126 -126V-92Q122 -56 80 -56H-56Q-102 -56 -104 -96Z" fill="#B9855A" stroke="#6E4524" stroke-width="5"/>' +
      '<g fill="#D9B08A" opacity=".85"><ellipse cx="-6" cy="-140" rx="30" ry="18"/><ellipse cx="80" cy="-104" rx="24" ry="15"/></g>' +
      '<g class="hs-b-tete"><path d="M-142 -192q-30-4-36-34M-104 -194q28-8 34-38" fill="none" stroke="#F3E6C8" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M-142 -192q-30-4-36-34M-104 -194q28-8 34-38" fill="none" stroke="#B9A57E" stroke-width="2" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M-152 -170q0-32 30-32h8q30 0 30 30v44q0 28-30 28h-10q-28 0-28-28z" fill="#C99568" stroke="#6E4524" stroke-width="5"/>' +
      '<ellipse cx="-124" cy="-112" rx="30" ry="19" fill="#F0C6B0" stroke="#6E4524" stroke-width="4"/>' +
      '<g fill="#3A2614"><circle cx="-136" cy="-166" r="5"/><circle cx="-102" cy="-166" r="5"/><circle cx="-134" cy="-112" r="3.4"/><circle cx="-114" cy="-112" r="3.4"/></g>' +
      '<path class="hs-b-herbe" d="M-150 -86q4-20 10-26M-130 -86q-2-22 6-30M-112 -86q2-18-4-26" fill="none" stroke="#5E9C46" stroke-width="5" stroke-linecap="round"/></g>' +
      '</g><rect class="hs-ancre-boeuf" x="-80" y="-200" width="190" height="200" fill="none"/></g>';
  }
  function moulinSvg() {
    var pales = '';
    for (var i = 0; i < 12; i++) pales += '<rect x="-9" y="-80" width="18" height="24" rx="3" transform="rotate(' + i * 30 + ')" fill="#C99A6B" stroke="#7A5530" stroke-width="3"/>';
    return '<g class="hs-moulin">' +
      '<g class="hs-m-chantier"><path d="M1060 665h112v-26h-112z" fill="#B9B2A6" stroke="#6E685F" stroke-width="3"/><g stroke="#9A6B3E" stroke-width="7" stroke-linecap="round"><path d="M1066 640v-78M1166 640v-78M1060 566h112M1066 600l100-36"/></g></g>' +
      '<g class="hs-m-fini"><path d="M1170 600h40l-8 14h-32z" fill="#9A6B3E" stroke="#5E3F22" stroke-width="3"/>' +
      '<rect class="hs-v-mur" x="1058" y="582" width="114" height="84"/><path d="M1046 588L1115 528L1184 588Z" fill="#C8644A" stroke="#8A3E2E" stroke-width="4" stroke-linejoin="round"/>' +
      '<rect x="1096" y="626" width="28" height="40" fill="#8A5E36" stroke="#5E3F22" stroke-width="3"/><rect x="1138" y="606" width="20" height="18" fill="#6FA8DC" stroke="#5E3F22" stroke-width="3"/>' +
      '<g transform="translate(1224 668)"><g class="hs-roue"><circle r="64" fill="none" stroke="#7A5530" stroke-width="8"/>' +
      '<g stroke="#B9874F" stroke-width="5"><path d="M0 -62V62M-62 0H62M-44 -44L44 44M44 -44L-44 44"/></g>' + pales + '<circle r="10" fill="#7A5530"/></g></g>' +
      '<path class="hs-riv-pied" d="M1150 716q74-22 148 0v26h-148z"/></g>' +
      '<rect class="hs-ancre-moulin" x="1168" y="600" width="112" height="150" fill="none"/></g>';
  }

  var DECORS = {
    village: {
      html: function () {
        var arbres = ARBRES.map(arbre).join(''), maisons = MAISONS.map(maison).join('');
        return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' +
          '<defs><linearGradient id="hsV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="hs-v1"/><stop offset=".6" class="hs-v2"/><stop offset="1" class="hs-v3"/></linearGradient></defs>' +
          '<g class="hs-pano">' +
          '<rect x="-1400" y="-600" width="4400" height="2100" fill="url(#hsV)"/>' +
          '<g class="hs-v-soleil"><circle cx="1290" cy="170" r="92" fill="#FFF6D2" opacity=".35"/><circle cx="1290" cy="170" r="50" fill="#FFE58A"/></g>' +
          '<path class="hs-v-loin" d="M-1400 520C-900 470 -600 478 -300 498C0 518 200 452 520 456C820 460 1000 430 1300 468C1600 500 2100 440 3000 478V1500H-1400Z"/>' +
          '<path class="hs-v-sol" d="M-1400 560C-600 540 0 556 600 560C1100 564 1500 548 3000 554V1500H-1400Z"/>' +
          '<g class="hs-arbres">' + arbres + '</g>' +
          '<path class="hs-riv-lit" d="M1150 556C1170 640 1190 760 1170 960H1880C1640 780 1340 640 1240 556Z"/>' +
          '<path class="hs-riv hs-riv--haute" d="M1150 556C1170 640 1190 760 1170 960H1880C1640 780 1340 640 1240 556Z"/>' +
          '<path class="hs-riv hs-riv--basse" d="M1176 558C1206 650 1250 780 1270 960H1680C1520 790 1330 650 1220 558Z"/>' +
          '<g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"><path d="M1290 760q20-8 40 0M1380 840q24-8 48 0M1250 690q14-6 28 0"/></g>' +
          '<g class="hs-maisons">' + maisons + '</g>' + moulinSvg() + champSvg() + boeufSvg() +
          '</g></svg><div class="hs-neige"></div>';
      },
      maj: function (root, sc) {
        var sa = sc.saison || 'printemps', c = SAISON[sa], svg = root.querySelector('svg'), hiver = sa === 'hiver';
        root.querySelector('.hs-v1').style.stopColor = c[0];
        root.querySelector('.hs-v2').style.stopColor = c[1];
        root.querySelector('.hs-v3').style.stopColor = c[2];
        svg.style.setProperty('--v-loin', c[3]); svg.style.setProperty('--v-herbe', c[4]);
        svg.style.setProperty('--v-feuille', c[5]); svg.style.setProperty('--v-sapin', c[6]);
        svg.style.setProperty('--v-toit', hiver ? '#F2F5F8' : '#C9A35E');
        svg.classList.toggle('is-hiver', hiver);
        root.querySelector('.hs-v-soleil').style.opacity = hiver ? .45 : 1;
        root.querySelector('.hs-neige').style.display = hiver ? '' : 'none';
        var cam = CAM[sc.cam] || CAM.village;
        root.querySelector('.hs-pano').style.transform = 'translate(' + Math.round(800 - cam[0] * cam[2]) + 'px,' + Math.round(470 - cam[1] * cam[2]) + 'px) scale(' + cam[2] + ')';
        // Forêt : les arbres les plus proches du village tombent d'abord ; les jeunes arbres poussent sur les souches
        var n = Math.round(clamp(sc.foret == null ? 1 : sc.foret, 0, 1) * ARBRES.length), coupes = ARBRES.length - n, jeunes = Math.min(coupes, Math.ceil((sc.plants || 0) / 1.5));
        [].forEach.call(root.querySelectorAll('.hs-arbre'), function (g, i) {
          var debout = i >= coupes, jeune = !debout && i < jeunes;   // on replante d'abord près du village
          g.querySelector('.hs-arbre__grand').style.opacity = debout ? 1 : 0;
          g.querySelector('.hs-arbre__souche').style.opacity = debout || jeune ? 0 : 1;
          g.querySelector('.hs-arbre__jeune').style.opacity = jeune ? 1 : 0;
        });
        // Maisons, et la fumée de celles qui ont du feu
        [].forEach.call(root.querySelectorAll('.hs-maison'), function (g, i) {
          g.style.opacity = i < (sc.maisons || 0) ? 1 : 0;
          g.querySelector('.hs-fumee').style.opacity = i < (sc.fumees || 0) ? .85 : 0;
        });
        // Rivière : haute ou basse (l'été)
        var basse = sc.riviere === 'basse';
        root.querySelector('.hs-riv--haute').style.opacity = basse ? 0 : 1;
        root.querySelector('.hs-riv--basse').style.opacity = basse ? 1 : 0;
        // Moulin : chantier, puis fini ; la roue tourne vite ou lentement
        var m = sc.moulin || 0, roue = root.querySelector('.hs-roue');
        root.querySelector('.hs-m-chantier').style.opacity = m > 0 && m < 1 ? 1 : 0;
        root.querySelector('.hs-m-fini').style.opacity = m >= 1 ? 1 : 0;
        roue.style.animationDuration = sc.roue === 'lent' ? '11s' : '3.2s';
        roue.style.animationPlayState = m >= 1 && sc.roue && !$('hs').classList.contains('is-reduit') ? 'running' : 'paused';
        // Champ : les parcelles labourées (de gauche à droite), le blé en été, la neige en hiver
        var lab = Math.round(clamp(sc.champ || 0, 0, 1) * 10);
        [].forEach.call(root.querySelectorAll('.hs-parc'), function (g, i) {
          var l = i < lab;
          g.querySelector('.hs-parc__sol').style.fill = hiver ? c[7] : l ? (sc.ble ? '#E3C065' : '#9A6B47') : c[7];
          g.querySelector('.hs-parc__sillons').style.opacity = l && !hiver ? .55 : 0;
        });
        // Le bœuf : au travail (charrue), au pré (il broute), à la charrette, ou couché (épuisé)
        var b = root.querySelector('.hs-boeuf'), pose = sc.boeuf || 'pre';
        b.style.opacity = pose === 'cache' ? 0 : 1;
        b.classList.toggle('is-travail', pose === 'travail');
        b.classList.toggle('is-pre', pose === 'pre');
        b.classList.toggle('is-charrette', pose === 'charrette');
        b.classList.toggle('is-couche', pose === 'couche');
      }
    },
    campement: {
      html: function () {
        return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' +
          '<defs><linearGradient id="hsC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="hs-c1"/><stop offset=".62" class="hs-c2"/><stop offset="1" class="hs-c3"/></linearGradient>' +
          '<radialGradient id="hsL"><stop offset="0" stop-color="#FFB45A" stop-opacity=".75"/><stop offset=".45" stop-color="#FF9A45" stop-opacity=".3"/><stop offset="1" stop-color="#FF8A3A" stop-opacity="0"/></radialGradient></defs>' +
          '<rect width="1600" height="900" fill="url(#hsC)"/>' +
          '<g class="hs-etoiles" fill="#fff">' + etoiles() + '</g>' +
          '<g class="hs-soleil"><circle r="96" fill="#FFF6D2" opacity=".35"/><circle r="52" fill="#FFE58A"/></g>' +
          '<g class="hs-lune"><path d="M-14 -44A46 46 0 1 0 40 22 36 36 0 1 1 -14 -44Z" fill="#F8F0C8"/></g>' +
          '<path class="hs-loin" d="M0 530C200 480 340 470 520 505C700 540 820 455 1020 445C1200 435 1400 495 1600 475V900H0Z"/>' +
          '<g class="hs-arbres">' + sapin(70, 620, 1.25) + sapin(200, 600, .95) + sapin(300, 615, 1.15) + sapin(980, 590, .7) + sapin(1180, 615, 1.1) + sapin(1300, 600, .9) + sapin(1440, 620, 1.3) + sapin(1560, 605, 1) + '</g>' +
          '<path class="hs-sol" d="M0 600C300 570 600 590 900 600C1200 610 1400 580 1600 590V900H0Z"/>' +
          '<circle class="hs-lueur" cx="780" cy="640" r="720" fill="url(#hsL)"/>' +
          '<g class="hs-tas">' + buches() + '</g>' + baies() +
          // Le feu de camp, grand et bien dans le champ de vision ; le rectangle invisible sert de repère à sa jauge et à ses flèches
          foyer(780, 720, 1.6) + feuSvg(780, 732, 1.6, 'hs-feu') +
          '<rect class="hs-ancre-feu" x="687" y="492" width="186" height="240" fill="none"/>' +
          '</svg>';
      },
      maj: function (root, sc) {
        var c = ciel(sc.h);
        root.querySelector('.hs-c1').style.stopColor = c[0];
        root.querySelector('.hs-c2').style.stopColor = c[1];
        root.querySelector('.hs-c3').style.stopColor = c[2];
        root.querySelector('.hs-loin').style.fill = c[3];
        root.querySelector('.hs-sol').style.fill = c[4];
        root.querySelector('.hs-arbres').style.fill = c[5];
        // Soleil (6 h → 20 h) et Lune (20 h → 6 h) : même arc, de gauche à droite ; hors de leur temps,
        // ils attendent (invisibles) au bout de leur arc, pour ne jamais traverser le ciel en diagonale
        var a = (sc.h - 6) / 14, sun = root.querySelector('.hs-soleil'), ka = clamp(a, 0, 1);
        sun.style.transform = 'translate(' + Math.round(800 - 720 * Math.cos(Math.PI * ka)) + 'px,' + Math.round(640 - 520 * Math.sin(Math.PI * ka)) + 'px)';
        sun.style.opacity = a > 0 && a < .97 ? 1 : 0;
        var b = (sc.h - 20) / 10, moon = root.querySelector('.hs-lune'), kb = clamp(b, 0, 1);
        moon.style.transform = 'translate(' + Math.round(800 - 720 * Math.cos(Math.PI * kb)) + 'px,' + Math.round(640 - 520 * Math.sin(Math.PI * kb)) + 'px)';
        moon.style.opacity = b > .05 && b < .97 ? 1 : 0;
        var nuit = clamp((sc.h - 18.5) / 2.5, 0, 1) * clamp(30 - sc.h, 0, 1);
        root.querySelector('.hs-etoiles').style.opacity = nuit;
        var feu = root.querySelector('.hs-feu');
        feu.style.opacity = sc.feu > 0 ? 1 : 0;
        feu.style.transform = 'scale(' + (sc.feu > 0 ? .55 + .45 * sc.feu : .3) + ')';
        root.querySelector('.hs-lueur').style.opacity = sc.feu > 0 ? (.25 + .75 * nuit) * (.6 + .4 * sc.feu) : 0;
        var n = Math.min(8, Math.ceil((sc.bois || 0) - .01));
        [].forEach.call(root.querySelectorAll('.hs-buche'), function (g, i) { g.style.opacity = i < n ? 1 : 0; });
        var nb = Math.min(6, sc.baies || 0);
        root.querySelector('.hs-baies').style.opacity = nb > 0 ? 1 : 0;
        [].forEach.call(root.querySelectorAll('.hs-baie'), function (g, i) { g.style.opacity = i < nb ? 1 : 0; });
      }
    },
    grotte: {
      html: function () {
        var arcs = '', f = [1, .78, .6, .46, .35, .27, .2], col = ['#3B2E25', '#4A3A2F', '#3F3128', '#4D3C30', '#41332A', '#504033', '#9C8470'];
        f.forEach(function (k, i) {
          var w = 1700 * k, hh = 1100 * k, by = 470 + 520 * k, x1 = 800 - w / 2, x2 = 800 + w / 2, top = by - hh + w / 2;
          // Le dernier arc est la paroi du fond : noire (on ne voit pas le bout) tant qu'on n'en approche pas
          arcs += '<path' + (i === f.length - 1 ? ' class="hs-fond"' : '') + ' d="M' + x1 + ' ' + by + 'V' + top + 'A' + w / 2 + ' ' + w / 2 + ' 0 0 1 ' + x2 + ' ' + top + 'V' + by + 'Z" fill="' + col[i] + '" stroke="#241B15" stroke-width="' + (10 * k).toFixed(1) + '"/>';
        });
        // Peintures (animaux et mains, à l'ocre) sur la paroi du fond
        var peinture = '<g class="hs-peinture"><g transform="translate(800 455) scale(.75) translate(-806 -486)">' +
          '<g fill="#B5562E"><ellipse cx="760" cy="508" rx="58" ry="26"/><circle cx="706" cy="498" r="16"/><path d="M714 486q-8-14 4-18M730 486q4-14 14-12" stroke="#B5562E" stroke-width="5" fill="none"/></g>' +
          '<g stroke="#B5562E" stroke-width="7" stroke-linecap="round"><path d="M728 530v22M748 532v22M782 530v22M804 528v22"/></g>' +
          '<g fill="#7A3B22"><ellipse cx="868" cy="470" rx="34" ry="14"/><circle cx="900" cy="462" r="9"/><path d="M846 480l-4 16M860 482v16M880 482v16M892 478l4 16" stroke="#7A3B22" stroke-width="4"/></g>' +
          '<g fill="#C0392B" opacity=".85"><path d="M668 430c0-8 4-12 8-12s8 4 8 12v6l4-14c2-5 8-3 7 2l-5 18 8-10c3-4 8 0 5 4l-12 18c-4 6-10 8-16 6-6-2-7-8-7-14z"/><path d="M930 520c0-7 3-10 7-10s7 3 7 10v5l3-12c2-4 7-3 6 2l-4 15 7-8c3-3 7 0 4 4l-10 15c-3 5-9 7-14 5-5-2-6-7-6-12z"/></g>' +
          '</g></g>';
        return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><rect width="1600" height="900" fill="#1A1410"/>' +
          '<g class="hs-tunnel" style="transform-origin:800px 470px">' + arcs + peinture +
          '<path d="M0 900L640 610H960L1600 900Z" fill="#2B211A" opacity=".85"/>' +
          '</g></svg>';
      },
      maj: function (root, sc) {
        root.querySelector('.hs-tunnel').style.transform = 'scale(' + Math.pow(1.25, sc.salle || 0).toFixed(3) + ')';
        root.querySelector('.hs-peinture').style.opacity = sc.peinture ? 1 : 0;
        root.querySelector('.hs-fond').style.fill = sc.fond ? '#9C8470' : '#070504';
      }
    },
    steppe: {
      html: function () {
        return '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">' +
          '<defs><linearGradient id="hsS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FA6BC"/><stop offset=".6" stop-color="#D5DFE8"/><stop offset="1" stop-color="#EEF3F7"/></linearGradient>' +
          '<radialGradient id="hsH"><stop offset="0" stop-color="#FFB45A" stop-opacity=".7"/><stop offset="1" stop-color="#FF8A3A" stop-opacity="0"/></radialGradient></defs>' +
          '<rect width="1600" height="900" fill="url(#hsS)"/>' +
          '<path d="M0 520L180 420 300 470 470 360 640 470 760 430 900 500 1080 380 1260 470 1420 410 1600 480V900H0Z" fill="#C3D1DE"/>' +
          '<path d="M470 360l50 40-40-6zM1080 380l60 50-50-10z" fill="#F4F8FB"/>' +
          '<g class="hs-camp" style="transform-origin:800px 540px">' +
          '<g fill="none" stroke="#B9C3CF" stroke-width="5" stroke-linecap="round" opacity=".9"><path d="M802 470c-10-14 10-22 0-36s10-22 0-36"/></g>' +
          '<circle cx="802" cy="530" r="30" fill="url(#hsH)"/>' +
          '<path d="M730 540l34-62 34 62z" fill="#9A6B3E" stroke="#5E3F22" stroke-width="3"/><path d="M756 540l8-22 8 22z" fill="#4A2F18"/>' +
          '<path d="M820 542l28-50 28 50z" fill="#B9874F" stroke="#5E3F22" stroke-width="3"/><path d="M842 542l6-16 6 16z" fill="#4A2F18"/>' +
          '<path d="M680 544l22-40 22 40z" fill="#8A5E36" stroke="#5E3F22" stroke-width="3"/>' +
          '</g>' +
          '<path d="M0 600C220 560 420 575 640 560C860 548 1080 575 1300 560C1440 552 1530 565 1600 560V900H0Z" fill="#E6EDF4"/>' +
          '<path d="M0 680C300 650 600 670 900 660C1200 650 1400 670 1600 660V900H0Z" fill="#F6F9FC"/>' +
          '<g fill="#D5DFE8" opacity=".9"><ellipse cx="800" cy="890" rx="16" ry="7"/><ellipse cx="770" cy="820" rx="13" ry="6"/><ellipse cx="796" cy="762" rx="11" ry="5"/><ellipse cx="776" cy="716" rx="9" ry="4"/><ellipse cx="792" cy="684" rx="7" ry="3"/></g>' +
          '<g class="hs-halte"><circle cx="600" cy="790" r="300" fill="url(#hsH)"/>' + foyer(600, 820, .7) + feuSvg(600, 828, .7, 'hs-feu') + '</g>' +
          '</svg><div class="hs-neige"></div>';
      },
      maj: function (root, sc) {
        var k = .35 + 1.25 * clamp((sc.km || 0) / 12, 0, 1);
        root.querySelector('.hs-camp').style.transform = 'translateY(' + Math.round(40 * k) + 'px) scale(' + k.toFixed(3) + ')';
        root.querySelector('.hs-halte').style.opacity = sc.halte ? 1 : 0;
      }
    }
  };

  /* ---------- État ---------- */
  var cur = null;          // { e, k, ep, def, S }
  var occupe = false;      // une suite d'étapes est en cours : les boutons attendent
  var fin = null;          // échec ou réussite demandés par le tableau
  var gen = 0;             // change quand on quitte ou relance : les suites en cours s'arrêtent
  var sel = null;          // action choisie au premier toucher (écran tactile)
  var vue = {}, acts = [], decorNom = null, lab = null, chaineOk = false;

  /* ---------- Rendu ---------- */
  function rendre() {
    if (!cur) return;
    vue = cur.def.vue(cur.S) || {};
    var sc = vue.scene || {};
    if (DECORS[decorNom]) DECORS[decorNom].maj($('hs-scene'), sc);
    majHud(vue.hud);
    majBut(vue.but);
    majObjets(vue.objets || []);
    majChoix(vue.choix);
    majFx(vue.fx || {});
    majActions();
  }

  function majHud(hud) {
    hud = hud || {};
    var box = $('hs-corps'), g = box.querySelector('.hs-g--reserve'), ch = box.querySelector('.hs-ch'), fl = box.querySelector('.hs-corps__fl');
    var aR = hud.reserve != null, aC = hud.chaleur != null;
    box.hidden = !aR && !aC;
    g.hidden = !aR; ch.hidden = !aC;
    if (aR) majJauge(g, hud.reserve);
    if (aC) ch.style.setProperty('--v', pct((clamp(hud.chaleur, -1, 1) + 1) / 2));
    var c = apCorps || hud.corps, k = c ? JSON.stringify(c) : '';
    fl.classList.toggle('is-apercu', !!apCorps);
    if (fl.dataset.k !== k) {
      fl.dataset.k = k;
      fl.innerHTML = c ? fleches([{ f: 'mecanique', w: c.mecanique }, { f: 'thermique', w: c.thermique }], 86) : '';
    }
  }

  function majBut(b) {
    b = b || {};
    $('hs-but-t').textContent = b.texte || '';
    $('hs-but-cpt').innerHTML = (b.cpt || []).map(function (c) { return '<span class="hs-cpt">' + c[0] + ' : <b>' + c[1] + '</b></span>'; }).join('');
  }

  // Objets : celui qu'on tient (tenu) est en grand, tout près de la caméra ; les objets du décor (petit)
  // et ceux du sac vont dans la colonne de droite.
  function carte(o) {
    var c = document.createElement('div');
    c.className = 'hs-o'; c.dataset.o = o.id; c.dataset.icon = o.icon;
    // Objet du décor (le feu de camp) : pas d'image, la jauge et les flèches se posent sur le grand feu de la scène
    c.innerHTML = (o.scene ? '<img class="hs-o__eventail" alt="" draggable="false">' :
      '<div class="hs-o__corps"><img class="hs-o__eventail" alt="" draggable="false"><img class="hs-o__img" alt="" draggable="false"></div>') +
      '<div class="hs-o__bas"><span class="hs-o__nom"></span>' + jaugeHtml('hs-o__g', 'Réserve') + '<div class="hs-o__leg"></div></div>';
    if (!o.scene) c.querySelector('.hs-o__img').src = image(o.icon);
    var a = ANCRE[o.icon] || [.5, .4];
    c.style.setProperty('--ax', a[0]); c.style.setProperty('--ay', a[1]);
    return c;
  }
  // Place la jauge et l'éventail d'un objet du décor sur sa position à l'écran (repère invisible dans le SVG)
  function placerScene(c, nom) {
    var a = $('hs-scene').querySelector('.hs-ancre-' + nom), r = $('hs').getBoundingClientRect();
    if (!a) return;
    var b = a.getBoundingClientRect();
    c.style.left = Math.round(b.left + b.width / 2 - r.left) + 'px';
    c.style.top = Math.round(b.top + b.height * .32 - r.top) + 'px';
    c.style.setProperty('--fw', Math.round(b.width * 3.4) + 'px');
    c.style.setProperty('--bw', Math.round(b.width) + 'px');
    c.style.setProperty('--bh', Math.round(b.height) + 'px');
    // À droite de l'écran, l'étiquette passe à gauche de l'objet (pour ne pas cacher les jauges de droite)
    c.classList.toggle('is-gauche', b.left + b.width / 2 - r.left > r.width * .55);
  }
  function majObjets(list) {
    var tenu = $('hs-tenu'), col = $('hs-objets'), vus = {}, iCol = 0;
    col.classList.toggle('is-rangee', list.filter(function (o) { return !o.tenu; }).length >= 3);   // trois objets : deux par ligne
    list.forEach(function (o) {
      vus[o.id] = 1;
      if (apFl && apFl[o.id]) { o = Object.assign({}, o, { fl: apFl[o.id] }); }
      var aPart = o.tenu || o.scene, box = aPart ? tenu : col, c = $('hs').querySelector('[data-o="' + o.id + '"]');
      if (c && (c.dataset.icon !== o.icon || c.parentNode !== box || !!c.querySelector('.hs-o__corps') === !!o.scene)) { c.remove(); c = null; }
      if (!c) c = carte(o);
      if (aPart) { if (c.parentNode !== tenu) tenu.appendChild(c); }
      else { if (col.children[iCol] !== c) col.insertBefore(c, col.children[iCol] || null); iCol++; }
      if (o.scene) placerScene(c, o.scene);
      c.classList.toggle('hs-o--scene', !!o.scene);
      c.classList.toggle('hs-o--tenu', !!o.tenu);
      c.classList.toggle('hs-o--petit', !!o.petit);   // objet du décor (le feu) : simple étiquette, il n'est pas tenu
      c.classList.toggle('is-eteint', !!o.eteint);
      c.querySelector('.hs-o__nom').textContent = o.nom;
      var g = c.querySelector('.hs-g');
      g.hidden = o.reserve == null;
      g.classList.toggle('hs-g--grande', !!o.grande);
      if (o.reserve != null) majJauge(g, o.reserve);
      var k = JSON.stringify(o.fl || []), ev = c.querySelector('.hs-o__eventail');
      if (c.dataset.fl !== k) {
        c.dataset.fl = k;
        var src = eventail(o.fl);
        ev.hidden = !src; if (src) ev.src = src;
        c.querySelector('.hs-o__leg').innerHTML = legende(o.fl);
      }
    });
    [].slice.call($('hs').querySelectorAll('.hs-o')).forEach(function (c) { if (!vus[c.dataset.o]) c.remove(); });
  }

  function majChoix(choix) {
    var box = $('hs-prep');
    if (!choix) { box.hidden = true; box.innerHTML = ''; return; }
    var S = cur.S;
    box.hidden = false;
    box.classList.toggle('hs-prep--un', choix.length === 1);
    box.innerHTML = '<h2 class="hs-prep__t">' + (vue.choixTitre || 'Préparer le voyage') + '</h2><div class="hs-prep__grid">' + choix.map(function (q) {
      return '<div class="hs-prep__q"><span class="hs-prep__lab">' + q.titre + '</span><div class="hs-prep__opts">' + q.options.map(function (o, i) {
        return '<button type="button" class="hs-opt' + (S.choix[q.cle] === o.v ? ' is-on' : '') + '" data-cle="' + q.cle + '" data-i="' + i + '"' + (occupe ? ' disabled' : '') + '>' +
          (o.icon ? ico(o.icon, 'hs-opt__ico') : '<span class="hs-opt__ico"></span>') + '<span>' + o.label + '</span></button>';
      }).join('') + '</div></div>';
    }).join('') + '</div>';
  }

  // Effets d'écran : givre (froid), chaleur, fatigue (bords sombres), obscurité autour de la flamme
  function majFx(fx) {
    var root = $('hs'), froid = fx.froid || 0, chaud = fx.chaud || 0;
    // Froid : teinte bleue, flocons et vent ; chaud : teinte orangée et braises (animés seulement s'ils se voient)
    var f = $('hs-froid'), c = $('hs-chaud');
    f.style.opacity = froid; f.classList.toggle('on', froid > .02);
    c.style.opacity = chaud; c.classList.toggle('on', chaud > .02);
    root.querySelector('.hs-fx__teinte').style.opacity = froid;
    root.querySelector('.hs-fx__fatigue').style.opacity = (fx.fatigue || 0) * .92;
    var noir = root.querySelector('.hs-fx__noir'), plein = root.querySelector('.hs-fx__plein');
    if (fx.lumiere) {
      noir.style.opacity = fx.noir || 0; plein.style.opacity = 0;
      var o = root.querySelector('[data-o="' + fx.lumiere.objet + '"]'), r = root.getBoundingClientRect();
      if (o) {
        var b = o.querySelector('.hs-o__corps').getBoundingClientRect(), ax = parseFloat(o.style.getPropertyValue('--ax')) || .5, ay = parseFloat(o.style.getPropertyValue('--ay')) || .4;
        // Une flamme tenue près de la caméra éclaire surtout ce qu'on regarde : le centre de la lumière glisse vers le milieu de l'écran
        var k = fx.lumiere.centre || 0, x = b.left + b.width * ax - r.left, y = b.top + b.height * ay - r.top;
        x += (r.width / 2 - x) * k; y += (r.height * .45 - y) * k;
        noir.style.setProperty('--hs-x', Math.round(x) + 'px');
        noir.style.setProperty('--hs-y', Math.round(y) + 'px');
      }
      noir.style.setProperty('--hs-r', (18 + 38 * fx.lumiere.r).toFixed(1) + 'vmax');
    } else {
      noir.style.opacity = 0; plein.style.opacity = fx.noir || 0;
    }
    $('hs-scene').classList.toggle('is-tremble', !!fx.tremble && !reduit);
  }

  // Pas de marche ou de course : la vue tangue un instant
  function pas(m) {
    var sc = $('hs-scene');
    sc.classList.remove('is-marche', 'is-course');
    if (!m || reduit) return;
    void sc.offsetWidth;
    sc.classList.add(m === 'course' ? 'is-course' : 'is-marche');
  }

  /* ---------- Actions ---------- */
  function estTactile() { return document.documentElement.classList.contains('is-touch'); }
  // Deux colonnes : les actions (fond blanc) et les consommations (fond de couleur, compteur de la ressource).
  // Un tableau peut renommer les colonnes (def.colonnes) et mettre des actions ordinaires à droite (col: 'droite').
  // Toutes sont là dès le début ; une action jamais encore possible porte un cadenas, qui s'ouvre (animation)
  // la première fois qu'elle le devient, et sa couleur apparaît en fondu.
  var CADENAS = '<svg class="hs-cad" viewBox="0 0 24 24" aria-hidden="true"><path class="hs-cad__anse" d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#5E6B7C" stroke-width="2.6" stroke-linecap="round"/>' +
    '<rect x="5" y="11" width="14" height="10" rx="2.5" fill="#8A97A8" stroke="#5E6B7C" stroke-width="1.4"/><circle cx="12" cy="15.6" r="1.7" fill="#fff"/></svg>';
  function possible(a) { return a.possible !== undefined ? !!a.possible : !a.off; }
  function deverrouiller(el, cle, p) {
    var o = cur.ouverts, verrou = !o[cle] && !p;
    if (p && !o[cle]) {
      o[cle] = true;
      if (el.classList.contains('is-verrou')) {
        el.classList.add('is-ouvre');
        setTimeout(function () { el.classList.remove('is-ouvre'); }, 1500);
      }
    }
    el.classList.toggle('is-verrou', verrou);
  }
  function creerAction(a) {
    var el;
    if (a.bascule) {
      el = document.createElement('div');
      el.className = 'hs-bascule';
      el.innerHTML = a.options.map(function (op) {
        return '<button type="button" class="hs-bas__opt" data-v="' + op.v + '">' + ico(op.icon, 'hs-bas__ico') + '<span>' + op.label + '</span>' + CADENAS + '</button>';
      }).join('') + '<i class="hs-bas__curseur" aria-hidden="true"></i>';
    } else {
      el = document.createElement('button');
      el.type = 'button';
      el.className = 'hs-act' + (a.col === 'conso' ? ' hs-act--conso' : '');   // 'droite' : carte blanche, colonne de droite
      if (a.teinte) el.dataset.teinte = a.teinte;
      el.innerHTML = '<span class="hs-act__ico-box"></span><span class="hs-act__txt"><span class="hs-act__lab"></span><small></small></span>' +
        '<b class="hs-act__n" hidden></b>' + CADENAS + '<span class="hs-act__ok" aria-hidden="true">Y aller</span>';
    }
    el.dataset.id = a.id;
    return el;
  }
  function majCarte(el, a) {
    var p = possible(a);
    deverrouiller(el, a.id, p);
    el.disabled = !p || occupe;
    el.classList.toggle('hs-act--go', !!a.go && p);
    el.classList.toggle('is-sel', sel === a.id);
    if (el.dataset.icon !== a.icon) { el.dataset.icon = a.icon; el.querySelector('.hs-act__ico-box').innerHTML = ico(a.icon, 'hs-act__ico'); }
    el.querySelector('.hs-act__lab').textContent = a.label;
    el.querySelector('small').textContent = p ? (a.temps || '') : (a.off || '');
    var n = el.querySelector('.hs-act__n');
    n.hidden = a.compte == null; if (a.compte != null) n.textContent = a.compte;
  }
  function majBascule(el, a) {
    var i = 0;
    a.options.forEach(function (op, k) {
      var b = el.querySelector('[data-v="' + op.v + '"]'), p = possible(op);
      deverrouiller(b, a.id + ':' + op.v, p);
      b.disabled = !p || occupe;
      b.classList.toggle('is-on', op.v === a.valeur);
      if (op.v === a.valeur) i = k;
    });
    el.style.setProperty('--i', i);
    el.style.setProperty('--n', a.options.length);
  }
  function majActions() {
    var box = $('hs-actions');
    if (!cur) { box.innerHTML = ''; box.dataset.t = ''; return; }
    if (!occupe) acts = cur.def.actions(cur.S) || [];
    if (box.dataset.t !== cur.def.id) {
      box.dataset.t = cur.def.id;
      var t = cur.def.colonnes || ['Actions', 'Consommations'];
      box.innerHTML = '<div class="hs-col" data-col="action"><p class="hs-col__t">' + t[0] + '</p></div>' +
        '<div class="hs-col hs-col--conso" data-col="conso"><p class="hs-col__t">' + t[1] + '</p></div>';
    }
    var nb = 0;
    acts.forEach(function (a) {
      var col = box.querySelector('[data-col="' + (a.col === 'conso' || a.col === 'droite' ? 'conso' : 'action') + '"]');
      var el = col.querySelector('[data-id="' + a.id + '"]');
      if (!el) { el = creerAction(a); col.appendChild(el); }
      if (a.bascule) majBascule(el, a); else majCarte(el, a);
      if (a.col === 'conso' || a.col === 'droite') nb++;
    });
    box.querySelector('[data-col="conso"]').hidden = !nb;
  }
  function action(id) { return acts.filter(function (a) { return a.id === id; })[0]; }
  function optionBascule(btn) {
    var a = action(btn.closest('.hs-bascule').dataset.id);
    return a && a.options.filter(function (op) { return op.v === btn.dataset.v; })[0];
  }

  // Survol d'une action : les jauges montrent ce qu'elle coûte, et les flèches (corps, objets) ce qu'elle met en jeu
  var apCorps = null, apFl = null;
  function apercu(a) {
    var ap = a && a.apercu, S = cur && cur.S, hud = vue.hud || {};
    var nc = ap && ap.corps !== undefined ? ap.corps : null, nf = ap && ap.fl ? ap.fl : null;
    if (JSON.stringify(nc) !== JSON.stringify(apCorps) || JSON.stringify(nf) !== JSON.stringify(apFl)) {
      apCorps = nc; apFl = nf;
      if (cur) { majHud(vue.hud); majObjets(vue.objets || []); }
    }
    var corps = $('hs-corps');
    apercuJauge(corps.querySelector('.hs-g--reserve'), hud.reserve, ap ? ap.reserve : null);
    var ch = corps.querySelector('.hs-ch');
    if (ap && ap.chaleur != null && hud.chaleur != null && Math.abs(ap.chaleur) > .001) {
      ch.style.setProperty('--gv', pct((clamp(hud.chaleur + ap.chaleur, -1, 1) + 1) / 2));
      ch.classList.add('is-ghost');
    } else ch.classList.remove('is-ghost');
    (vue.objets || []).forEach(function (o) {
      var g = $('hs').querySelector('[data-o="' + o.id + '"] .hs-g');   // aussi les objets du décor (le bœuf)
      apercuJauge(g, o.reserve, ap && ap.objets ? ap.objets[o.id] : null);
    });
    $('hs').classList.toggle('is-blink', !!(a && estTactile()));
    return S;
  }
  function deselect() { if (sel) { sel = null; majActions(); } apercu(null); }

  function agir(a) {
    if (occupe || !cur || !a || !possible(a)) return;
    sel = null; apercu(null);
    var S = cur.S, st = cur.def.faire(S, a.id, E);
    if (st === null && !fin) { rendre(); return; }   // simple remarque : rien n'a changé
    var marche = !!S.mvt;
    pas(S.mvt); S.mvt = null;
    // On prend son temps : la jauge descend lentement, la marche dure le temps de quelques pas
    run([marche && !reduit ? 2300 : 1400].concat(st || []));
  }
  var LENT = 1.5;   // toutes les pauses des tableaux sont allongées d'autant

  /* ---------- Suites d'étapes ---------- */
  function run(list) {
    occupe = true;
    var jeton = gen, i = 0;
    rendre();
    function next() {
      if (jeton !== gen) return;
      if (i >= list.length || (fin && i > 0)) {
        occupe = false;
        var f = fin; fin = null;
        rendre();
        if (f) montrerFin(f);
        return;
      }
      var premier = i === 0, st = list[i++], r = typeof st === 'function' ? st(cur.S, E) : st;
      rendre();
      if (r && typeof r.then === 'function') r.then(next);
      else setTimeout(next, typeof r === 'number' ? (premier ? r : r * LENT) : 0);
    }
    next();
  }

  /* ---------- Bulle de pensée ---------- */
  function dit(t, extra, avant) {
    var b = $('hs-dit');
    b.innerHTML = t ? (avant || '') + '<span class="hs-dit__q">' + t + '</span>' + (extra || '') : '';
    b.classList.toggle('is-vide', !t);
    if (t) { b.classList.remove('is-new'); void b.offsetWidth; b.classList.add('is-new'); }
  }

  // Ce que les tableaux peuvent demander au moteur
  var E = {
    dit: function (t) { dit(t); },
    clic: function (t, avant) {
      return new Promise(function (res) {
        dit(t, '<button type="button" class="lc-btn lc-btn--go hs-dit__ok">Continuer</button>', avant);
        var b = $('hs-dit').querySelector('.hs-dit__ok'), jeton = gen;
        b.focus({ preventScroll: true });
        b.addEventListener('click', function () { if (jeton === gen) { dit(''); res(); } });
      });
    },
    // Un nouvel élément de l'ATH : il s'allume, et le personnage dit ce qu'il comprend
    decouvre: function (cible, titre, texte) {
      rendre();
      var el = cible.indexOf('objet:') === 0 ? $('hs').querySelector('[data-o="' + cible.slice(6) + '"]') :
        $('hs-corps').querySelector(cible === 'reserve' ? '.hs-g--reserve' : '.hs-ch');
      if (el) el.classList.add('is-decouvre');
      return E.clic(texte, '<b class="hs-nouveau">Nouveau : ' + titre + '</b>').then(function () { if (el) el.classList.remove('is-decouvre'); });
    },
    // Un nouvel objet : présenté au centre, puis il va se ranger à sa place sur le côté
    revele: function (o) {
      rendre();
      return new Promise(function (res) {
        var r = $('hs-reveal'), jeton = gen;
        r.innerHTML = '<div class="hs-reveal__in"><img class="hs-reveal__img" src="' + image(o.icon) + '" alt=""><h2 class="hs-reveal__nom">' + o.nom + '</h2>' +
          '<p class="hs-reveal__dit">' + o.texte + '</p><button type="button" class="lc-btn lc-btn--go">Continuer</button></div>';
        r.hidden = false;
        r.querySelector('button').addEventListener('click', function () {
          var img = r.querySelector('.hs-reveal__img'), cible = o.id && $('hs-objets').querySelector('[data-o="' + o.id + '"] .hs-o__img');
          r.classList.add('is-part');
          if (cible && !reduit) {
            var a = img.getBoundingClientRect(), b = cible.getBoundingClientRect();
            img.style.transform = 'translate(' + Math.round(b.left + b.width / 2 - a.left - a.width / 2) + 'px,' + Math.round(b.top + b.height / 2 - a.top - a.height / 2) + 'px) scale(' + (b.width / a.width).toFixed(3) + ')';
          }
          setTimeout(function () { r.hidden = true; r.classList.remove('is-part'); r.innerHTML = ''; if (jeton === gen) res(); }, reduit ? 80 : 650);
        });
      });
    },
    echec: function (o) { fin = { type: 'echec', o: o }; },
    gagne: function (o) { fin = { type: 'gagne', o: o }; }
  };

  /* ---------- Échec, réussite ---------- */
  function montrerFin(f) { if (f.type === 'echec') echec(f.o); else gagne(f.o); }
  function echec(o) {
    var v = $('hs-voile');
    v.innerHTML = '<div class="hs-voile__in"><p class="hs-voile__dit">' + o.texte + '</p>' +
      (o.conseil ? '<p class="hs-voile__conseil">' + o.conseil + '</p>' : '') +
      '<button type="button" class="lc-btn lc-btn--go">' + (o.bouton || cur.def.bouton || 'Recommencer la journée') + '</button></div>';
    v.hidden = false;
    v.querySelector('button').addEventListener('click', function () { v.hidden = true; v.innerHTML = ''; recommencer(); });
  }
  function recommencer() {
    var S = cur.S;
    sel = null; dit('');
    cur.def.depart(S);
    var sc = $('hs-scene');
    sc.classList.add('is-init');   // retour au début de la journée : le ciel saute, il ne repasse pas en arrière
    rendre();
    requestAnimationFrame(function () { requestAnimationFrame(function () { sc.classList.remove('is-init'); }); });
    var st = cur.def.reprise ? cur.def.reprise(S, E) : null;
    if (st && st.length) run(st); else rendre();
  }
  function badge() {
    var b = $('hs-badge');
    b.hidden = false; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    if (window.Confetti) window.Confetti.burst();
    setTimeout(function () { b.hidden = true; }, 1500);
  }
  function gagne(o) {
    badge();
    var jeton = gen;
    setTimeout(function () {
      if (jeton !== gen) return;
      modal('<p class="lc-modal__kicker">Tableau réussi</p><h2 class="lc-modal__title">' + o.titre + '</h2>' +
        '<div class="lc-modal__text">' + (o.texte || '') + (o.apres || '') + '</div>' +
        '<div class="lc-actions"><button type="button" class="lc-btn lc-btn--go" data-do="chaine">Construire la chaîne</button></div>', 'large hs-centre');
    }, 1400);
  }

  /* ---------- Construire la chaîne du tableau ---------- */
  function ouvrirChaine() {
    var ch = cur.def.chaine, box = $('hs-chaine');
    fermerChaine();
    chaineOk = false;
    box.innerHTML = '<div class="hs-chaine__head"><div class="hs-chaine__txt"><p class="lc-modal__kicker">' + ch.titre + '</p><p class="hs-chaine__tache">' + ch.tache + '</p></div>' +
      '<button type="button" class="hs-rond hs-rond--aide" data-do="aide" aria-label="Ce qui est attendu" title="Ce qui est attendu">?</button>' +
      '<button type="button" class="lc-btn lc-btn--go hs-chaine__ok" data-do="suivant" hidden>Continuer</button></div><div class="hs-chaine__host ch-host"></div>';
    box.hidden = false;
    lab = window.Chaine.create(box.querySelector('.hs-chaine__host'), {
      sources: ch.sources, convs: ch.convs, formes: ch.formes, side: true, compact: true, maxZoom: 1,
      onChange: function () { setTimeout(verifierChaine, 0); }
    });
    lab.open();
    modal('<p class="lc-modal__kicker">Chaîne d\'énergie</p><h2 class="lc-modal__title">' + ch.titre + '</h2><div class="lc-modal__text">' + ch.consigne +
      '<p>Glisse les pièces depuis le menu de droite : elles s\'aimantent. Une chaîne correcte devient <b class="ok-word">verte</b>.</p></div>' +
      '<div class="lc-task"><span class="lc-task__ico" aria-hidden="true">➜</span><span>' + ch.tache + '</span></div>' +
      '<div class="lc-actions"><button type="button" class="lc-btn lc-btn--go" data-do="fermer">C\'est parti</button></div>');
  }
  // Bouton « ? » : ce qui est attendu, pièce par pièce (énergie de la source, énergies du convertisseur…)
  function aideChaine() {
    var ch = cur.def.chaine;
    modal('<p class="lc-modal__kicker">' + ch.titre + '</p><h2 class="lc-modal__title">Ce qui est attendu</h2><div class="lc-modal__text hs-aide">' + (ch.aide || ch.consigne) + '</div>' +
      '<div class="lc-actions"><button type="button" class="lc-btn lc-btn--go" data-do="fermer">Compris</button></div>', 'large');
  }
  function verifierChaine(force) {
    if (chaineOk || !lab || !cur) return;
    var ok = !!force;
    if (!ok) try { ok = cur.def.chaine.verifier(lab.paths()); } catch (e) { ok = false; }
    if (!ok) return;
    chaineOk = true;
    prog.faits[cle(cur.e, cur.k)] = 1; ecrire();
    badge();
    var box = $('hs-chaine');
    box.querySelector('.hs-chaine__tache').innerHTML = cur.def.chaine.bravo;
    box.querySelector('.hs-chaine__head').classList.add('is-ok');
    box.querySelector('.hs-chaine__ok').hidden = false;
  }
  function fermerChaine() {
    if (lab) { try { lab.destroy(); } catch (e) { /* rien */ } lab = null; }
    var box = $('hs-chaine'); box.hidden = true; box.innerHTML = '';
  }
  function suivant() {
    fermerChaine();
    var ep = EPOQUES[cur.e];
    if (cur.k + 1 < ep.tableaux.length) lancer(cur.e, cur.k + 1);
    else finEpoque();
  }
  function finEpoque() {
    var ep = EPOQUES[cur.e], suiv = EPOQUES[cur.e + 1];
    prog.epoques[ep.id] = 1; ecrire();
    occupe = true; rendre();
    modal('<div class="lc-end__ico" aria-hidden="true">' + ico('memoire', 'lc-end__svg') + '</div>' +
      '<h2 class="lc-modal__title lc-end__title">' + ep.titre + ' terminée !</h2><p class="lc-modal__text lc-end__text">' + ep.fin + '</p>' +
      '<p class="lc-modal__text lc-end__text muted">Tous ses tableaux sont maintenant accessibles depuis la Mémoire.</p>' +
      '<div class="lc-actions"><button type="button" class="lc-btn lc-btn--go" data-do="retenir" data-e="' + cur.e + '" data-from="fin">À retenir</button>' +
      (suiv ? '<button type="button" class="lc-btn" data-do="epoque">Époque suivante</button>' : '<button type="button" class="lc-btn" data-do="accueil">Retour à l\'accueil</button>') + '</div>');
  }
  function retenir(e, depuisFin) {
    var ep = EPOQUES[e];
    var html = '<p class="lc-modal__kicker">' + ep.titre + ' · ' + ep.nom + '</p><h2 class="lc-modal__title">À retenir</h2><div class="recap">' +
      ep.retenir.map(function (r) { return '<section class="recap__item"><h3 class="recap__title">' + r.titre + '</h3>' + r.html + '</section>'; }).join('') + '</div>' +
      '<div class="lc-actions">' + (depuisFin ? '<button type="button" class="lc-btn lc-btn--go" data-do="finepoque">Retour</button>' : '<button type="button" class="lc-btn lc-btn--go" data-do="memoire">Retour</button>') + '</div>';
    modal(html, true);
  }

  /* ---------- Mémoire : les époques, leurs tableaux, les chaînes trouvées ---------- */
  function memoire() {
    var html = '<div class="hs-mem__head">' + ico('memoire', 'hs-mem__ico') + '<h2 class="lc-modal__title">Mémoire</h2>' +
      '<button type="button" class="hs-rond hs-mem__x" data-do="fermer" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg></button></div>';
    EPOQUES.forEach(function (ep, e) {
      var ouv = epoqueOuverte(e), val = validee(e);
      html += '<section class="hs-mem__ep' + (ouv ? '' : ' is-ferme') + '"><h3 class="hs-mem__titre">' + ep.titre + ' · ' + ep.nom + (val ? ' <span class="hs-mem__ok">✓ validée</span>' : '') + '</h3><div class="hs-mem__tabs">';
      ep.tableaux.forEach(function (t, k) {
        var acc = accessible(e, k), f = fait(e, k), ici = cur && cur.e === e && cur.k === k;
        html += '<button type="button" class="hs-mem__tab' + (f ? ' is-fait' : '') + (ici ? ' is-ici' : '') + '" data-tab="' + e + ':' + k + '"' + (acc ? '' : ' disabled') + '>' +
          '<span class="hs-mem__n">' + (f ? '✓' : acc ? k + 1 : '·') + '</span>' + t.nom + '</button>';
      });
      html += '</div>';
      var ch = ep.tableaux.filter(function (t, k) { return fait(e, k) && t.chaine; });
      if (ch.length) html += '<h4 class="hs-mem__sous">Chaînes trouvées</h4>' + ch.map(function (t) {
        return '<div class="hs-mem__ch"><span class="hs-mem__chn">' + t.nom + '</span>' + window.Activites.mini(t.chaine.mini) + '</div>';
      }).join('');
      if (val) html += '<div class="lc-actions"><button type="button" class="lc-btn" data-do="retenir" data-e="' + e + '">À retenir</button></div>';
      html += '</section>';
    });
    html += '<label class="hs-mem__fx"><input type="checkbox" data-do="reduit"' + (reduit ? ' checked' : '') + '> Effets réduits (moins de mouvements à l\'écran)</label>';
    modal(html, 'xl');
  }

  /* ---------- Fenêtre ---------- */
  // taille : rien (normale), true / 'large', 'xl' (Mémoire) ; 'hs-centre' : texte centré
  function modal(html, taille) {
    var card = $('hs-card'), t = taille === true ? 'large' : (taille || '');
    card.innerHTML = html;
    card.classList.toggle('lc-card--wide', /large|xl/.test(t));
    card.classList.toggle('hs-card--xl', /xl/.test(t));
    card.classList.toggle('hs-centre', /hs-centre/.test(t));
    card.scrollTop = 0;
    $('hs-modal').hidden = false;
    requestAnimationFrame(function () { if (window.Activites) window.Activites.lier(card); });
  }
  function fermerModal() { $('hs-modal').hidden = true; $('hs-card').innerHTML = ''; }
  function onModal(ev) {
    var b = ev.target.closest('[data-do]'), t = ev.target.closest('[data-tab]');
    if (t && !t.disabled) { var p = t.dataset.tab.split(':'); fermerModal(); lancer(+p[0], +p[1]); return; }
    if (!b) return;
    var a = b.dataset.do;
    if (a === 'reduit') { setReduit(b.checked); return; }
    if (a === 'go') { fermerModal(); demarrer(); }
    else if (a === 'fermer') fermerModal();
    else if (a === 'chaine') { fermerModal(); ouvrirChaine(); }
    else if (a === 'retenir') retenir(+b.dataset.e, b.dataset.from === 'fin');
    else if (a === 'finepoque') finEpoque();
    else if (a === 'memoire') memoire();
    else if (a === 'accueil') { fermerModal(); window.App.show('screen-home'); }
    else if (a === 'epoque') { fermerModal(); lancer(cur.e + 1, 0); }
  }
  function setReduit(v) {
    reduit = !!v;
    try { localStorage.setItem(KEY_FX, reduit ? '1' : '0'); } catch (e) { /* rien */ }
    $('hs').classList.toggle('is-reduit', reduit);
    rendre();
  }

  /* ---------- Lancer un tableau ---------- */
  function kicker() { return cur.ep.titre + ' · ' + cur.ep.nom + ' — Tableau ' + (cur.k + 1) + ' / ' + cur.ep.tableaux.length; }
  function poserDecor(nom) {
    if (decorNom === nom) return;
    decorNom = nom;
    $('hs-scene').innerHTML = DECORS[nom].html();
  }
  function lancer(e, k) {
    gen++; occupe = false; fin = null; sel = null;
    fermerChaine(); fermerModal();
    $('hs-reveal').hidden = true; $('hs-voile').hidden = true;
    var ep = EPOQUES[e], def = ep.tableaux[k];
    cur = { e: e, k: k, ep: ep, def: def, S: { p: {} }, ouverts: {} };
    apCorps = null; apFl = null;
    $('hs-actions').dataset.t = '';
    prog.courant = cle(e, k); ecrire();
    poserDecor(def.decor);
    $('hs').dataset.decor = def.decor;
    def.depart(cur.S);
    dit('');
    // Premier affichage sans transition (le Soleil et la Lune ne doivent pas glisser depuis un coin)
    var sc = $('hs-scene');
    sc.classList.add('is-init');
    rendre();
    requestAnimationFrame(function () { requestAnimationFrame(function () { sc.classList.remove('is-init'); }); });
    modal('<p class="lc-modal__kicker">' + kicker() + '</p><h2 class="lc-modal__title">' + def.nom + '</h2>' +
      '<div class="lc-modal__text">' + def.texte + '</div>' +
      '<div class="lc-task"><span class="lc-task__ico" aria-hidden="true">➜</span><span>' + def.but + '</span></div>' +
      '<div class="lc-actions"><button type="button" class="lc-btn lc-btn--go" data-do="go">C\'est parti</button></div>');
  }
  function demarrer() {
    var st = cur.def.debut ? cur.def.debut(cur.S, E) : null;
    if (st && st.length) run(st); else rendre();
  }

  function open() {
    window.App.show('screen-histoire');
    var n = prochain();
    if (n) { lancer(n[0], n[1]); return; }
    // Tout est fait : on reste sur le dernier tableau joué et on ouvre la Mémoire
    var p = (prog.courant || '').split('.'), e = 0, k = 0;
    EPOQUES.forEach(function (ep, i) { if (ep.id === p[0]) { e = i; ep.tableaux.forEach(function (t, j) { if (t.id === p[1]) k = j; }); } });
    lancer(e, k);
    memoire();
  }
  function leave() {
    gen++; occupe = false; fin = null; sel = null;
    fermerChaine(); fermerModal();
    $('hs-reveal').hidden = true; $('hs-voile').hidden = true;
  }

  /* ---------- Raccourci de développement ----------
     Zone invisible sous le logo Mémoire : trois clics rapides font avancer le jeu d'un pas
     (bouton principal d'une fenêtre, « Continuer », chaîne validée, ou meilleure action du tableau). */
  function dev() {
    if (!cur) return;
    var card = $('hs-card'), b;
    if (!$('hs-modal').hidden) {
      b = card.querySelector('[data-do="epoque"]') || card.querySelector('[data-do="go"]') || card.querySelector('[data-do="chaine"]') ||
        card.querySelector('[data-do="fermer"]') || card.querySelector('.lc-btn--go');
      if (b) b.click();
      return;
    }
    if (!$('hs-reveal').hidden && (b = $('hs-reveal').querySelector('button'))) { b.click(); return; }
    if (!$('hs-voile').hidden && (b = $('hs-voile').querySelector('button'))) { b.click(); return; }
    if (!$('hs-chaine').hidden) { if (chaineOk) suivant(); else verifierChaine(true); return; }
    if ((b = $('hs-dit').querySelector('.hs-dit__ok'))) { b.click(); return; }
    if (occupe || !cur.def.auto) return;
    var a = cur.def.auto(cur.S);
    if (!a) return;
    if (typeof a === 'object') {
      if (a.choix) { cur.S.choix[a.choix] = a.v; cur.S.survol = null; if (cur.def.choisir) cur.def.choisir(cur.S, a.choix, a.v, E); }
      else if (a.bascule && cur.def.basculer) cur.def.basculer(cur.S, a.bascule, a.v);
      rendre();
      return;
    }
    acts = cur.def.actions(cur.S) || [];
    agir(action(a));
  }

  /* ---------- Démarrage ---------- */
  function init() {
    var hs = $('hs');
    if (!hs) return;
    hs.classList.toggle('is-reduit', reduit);
    $('hs-mem').innerHTML = ico('memoire', 'hs-rond__ico');
    $('hs-corps-ico').innerHTML = ico('humain', 'hs-corps__ico');
    $('hs-mem').addEventListener('click', function () { if (cur) memoire(); });
    $('hs-quit').addEventListener('click', function () { window.App.show('screen-home'); });
    var devClics = [];
    $('hs-dev').addEventListener('click', function () {
      var t = Date.now();
      devClics = devClics.filter(function (x) { return t - x < 900; });
      devClics.push(t);
      if (devClics.length >= 3) { devClics = []; dev(); }
    });
    $('hs-modal').addEventListener('click', onModal);
    $('hs-modal').addEventListener('change', function (ev) { if (ev.target.dataset.do === 'reduit') setReduit(ev.target.checked); });
    $('hs-chaine').addEventListener('click', function (ev) {
      if (ev.target.closest('[data-do="suivant"]')) suivant();
      else if (ev.target.closest('[data-do="aide"]')) aideChaine();
    });
    // Froid (comme « Les Bases de la chimie ») : flocons qui filent en biais et traînées de vent ; chaud : braises qui montent
    var fr = '', ch = '', i, s;
    for (i = 0; i < 40; i++) {
      s = 3 + Math.random() * 4;
      fr += '<span class="hs-flocon" style="left:' + (-30 + Math.random() * 120).toFixed(1) + '%;width:' + s.toFixed(1) + 'px;height:' + s.toFixed(1) +
        'px;animation-duration:' + (3 + Math.random() * 3.5).toFixed(2) + 's;animation-delay:-' + (Math.random() * 6).toFixed(2) + 's"></span>';
    }
    for (i = 0; i < 8; i++) {
      fr += '<span class="hs-vent" style="top:' + (6 + Math.random() * 88).toFixed(1) + '%;width:' + (90 + Math.random() * 120).toFixed(0) +
        'px;animation-duration:' + (1.4 + Math.random() * 1.2).toFixed(2) + 's;animation-delay:-' + (Math.random() * 2).toFixed(2) + 's"></span>';
    }
    for (i = 0; i < 30; i++) {
      s = 2.5 + Math.random() * 3.5;
      ch += '<span class="hs-braise" style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + s.toFixed(1) + 'px;height:' + s.toFixed(1) +
        'px;animation-duration:' + (3 + Math.random() * 3).toFixed(2) + 's;animation-delay:-' + (Math.random() * 6).toFixed(2) + 's"></span>';
    }
    $('hs-froid').innerHTML = fr; $('hs-chaud').innerHTML = ch;

    var box = $('hs-actions');
    box.addEventListener('click', function (ev) {
      // Interrupteur (marcher / courir) : on bascule tout de suite, sans dépenser de temps
      var opt = ev.target.closest('.hs-bas__opt');
      if (opt) {
        if (opt.disabled || occupe || !cur || !cur.def.basculer) return;
        cur.def.basculer(cur.S, opt.closest('.hs-bascule').dataset.id, opt.dataset.v);
        sel = null; rendre(); apercu(estTactile() ? null : optionBascule(opt));
        return;
      }
      var b = ev.target.closest('.hs-act');
      if (!b || b.disabled || occupe) return;
      var a = action(b.dataset.id);
      if (!a) return;
      // Écran tactile : un premier toucher montre ce que l'action va coûter, le second la lance
      if (estTactile() && a.apercu && sel !== a.id) { sel = a.id; majActions(); apercu(a); return; }
      agir(a);
    });
    box.addEventListener('mouseover', function (ev) {
      if (estTactile() || occupe) return;
      var opt = ev.target.closest('.hs-bas__opt');
      if (opt) { apercu(opt.disabled ? null : optionBascule(opt)); return; }
      var b = ev.target.closest('.hs-act');
      apercu(b && !b.disabled ? action(b.dataset.id) : null);
    });
    box.addEventListener('mouseleave', function () { if (!estTactile()) apercu(null); });
    hs.addEventListener('click', function (ev) { if (sel && !ev.target.closest('.hs-act')) deselect(); });

    $('hs-prep').addEventListener('click', function (ev) {
      var b = ev.target.closest('.hs-opt');
      if (!b || occupe || !cur || !vue.choix) return;
      var q = vue.choix.filter(function (x) { return x.cle === b.dataset.cle; })[0];
      if (!q) return;
      var v = q.options[+b.dataset.i].v;
      cur.S.choix[q.cle] = v; cur.S.survol = null;
      if (cur.def.choisir) cur.def.choisir(cur.S, q.cle, v, E);
      rendre();
    });
    // Survol d'un choix (ordinateur) : le tableau peut montrer ce que ce choix donnerait (ex. la torche en main)
    $('hs-prep').addEventListener('mouseover', function (ev) {
      if (estTactile() || occupe || !cur || !vue.choix) return;
      var b = ev.target.closest('.hs-opt'), S = cur.S, nv = null;
      if (b) { var q = vue.choix.filter(function (x) { return x.cle === b.dataset.cle; })[0]; if (q) nv = { cle: q.cle, v: q.options[+b.dataset.i].v }; }
      if (JSON.stringify(nv) === JSON.stringify(S.survol || null)) return;
      S.survol = nv; rendre();
    });
    $('hs-prep').addEventListener('mouseleave', function () { if (cur && cur.S.survol) { cur.S.survol = null; rendre(); } });
    $('hs-scene').addEventListener('animationend', function (ev) {
      if (ev.target === $('hs-scene')) ev.target.classList.remove('is-marche', 'is-course');
    });
    window.addEventListener('resize', function () {
      if (cur && document.getElementById('screen-histoire').classList.contains('active')) { majObjets(vue.objets || []); majFx(vue.fx || {}); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  return { open: open, leave: leave };
})();
