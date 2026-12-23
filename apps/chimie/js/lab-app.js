// lab-app.js
// Mode "Identifier les ions" : mini-labo.
//  - Labo libre : on choisit un ion, on teste soude / nitrate d'argent / flamme.
//  - Faire des tests : un ion inconnu est dans le tube, il faut l'identifier.
//  - Labo « Ions, acides et bases » (cfg.ph) : le labo libre, plus une étagère en haut à droite avec la boîte de papier pH,
//    une bandelette et une pipette. Le liquide se choisit dans deux onglets : des ions, ou des solutions acides et basiques.
// Règle des tests : un précipité bloque tout nouveau test (il faut vider) ;
// un test sans effet n'empêche pas les suivants.
(function () {
  'use strict';

  var K = window.AtomKit;
  var $ = function (id) { return document.getElementById(id); };

  // ---------- Données ----------
  var IONS = [
    { key: 'Cu2+', sym: 'Cu', charge: 2 }, { key: 'Cl-', sym: 'Cl', charge: -1 },
    { key: 'Zn2+', sym: 'Zn', charge: 2 },
    { key: 'Li+', sym: 'Li', charge: 1 },  { key: 'Na+', sym: 'Na', charge: 1 },
    { key: 'Fe2+', sym: 'Fe', charge: 2 }, { key: 'Fe3+', sym: 'Fe', charge: 3 },
    { key: 'Ca2+', sym: 'Ca', charge: 2 }
  ];
  var PREC_COLOR = { bleu: '#3E86E0', vert: '#6FA862', rouille: '#B4531F', blanc: '#FFFFFF' };
  var DATA = {
    naoh: { 'Cu2+': 'bleu', 'Fe2+': 'vert', 'Fe3+': 'rouille', 'Zn2+': 'blanc' },
    ag:   { 'Cl-': 'blanc' },
    flame: {
      'Na+':  { name: 'jaune',         color: '#FFD91A' },
      'Cu2+': { name: 'vert bleuté',   color: '#2FD3B0' },
      'Li+':  { name: 'rouge fuchsia', color: '#E0207F' },
      'Ca2+': { name: 'jaune orangé',  color: '#FF9A1F' }
    }
  };
  var FLAME_NORMAL = '#FFAA3C';
  // Labo « Ions, acides et bases » : ions présents dans les solutions du papier pH (pour les tests de la soude, du
  // nitrate d'argent et de la flamme ; les autres solutions ne réagissent à aucun test) et étiquette courte du tube.
  // Une solution faite d'un seul ion (onglet « Ions ») est neutre : pH 7.
  var SOL_IONS = {
    'Acide chlorhydrique': ['H+', 'Cl-'], 'Soude': ['Na+', 'HO-'], 'Eau de Javel diluée': ['Na+', 'Cl-'], 'Bicarbonate de soude dissous': ['Na+']
  };
  var SOL_TAG = {
    'Acide chlorhydrique': 'HCl', 'Jus de citron': 'Citron', 'Soda': 'Soda', 'Vinaigre': 'Vinaigre', 'Jus d\'orange': 'Orange', 'Lait': 'Lait',
    'Eau pure': 'Eau', 'Eau minérale': 'Eau min.', 'Bicarbonate de soude dissous': 'Bicarb.', 'Eau savonneuse': 'Savon', 'Eau de Javel diluée': 'Javel', 'Soude': 'Soude'
  };
  var ION_LIQ = 'rgba(160,210,235,.6)';
  // Résultat d'un test pour le contenu du tube : un ion seul (clé key) ou une solution (liste ions)
  function look(table, s) {
    var keys = s.ions || [s.key];
    for (var i = 0; i < keys.length; i++) if (table[keys[i]]) return table[keys[i]];
    return null;
  }
  var REACTIFS = {
    naoh: { label: 'la soude' },
    ag: { label: "le nitrate d'argent" }
  };

  // ---------- Géométrie de la scène (viewBox 360 x 270) ----------
  var FL_REST = { naoh: [42, 160], ag: [112, 160] };
  var TUBE = [205, 110];          // embouchure du tube au repos
  var BURN = [305, 185];          // sommet du bec
  var TUBE_FLAME = [300, 100];    // embouchure du tube quand il est incliné au-dessus de la flamme

  function ionHTML(i) { return i.sym + K.chargeSup(i.charge); }
  function pos(t) { return '<span class="ion-pos">' + t + '</span>'; }
  function chargeTxt(c) { var n = Math.abs(c); return (n > 1 ? n : '') + (c > 0 ? '+' : '\u2212'); }
  function byKey(k) { return IONS.filter(function (i) { return i.key === k; })[0]; }
  function move(el, x, y, rot) {
    el.style.transform = 'translate(' + x + 'px,' + y + 'px)' + (rot ? ' rotate(' + rot + 'deg)' : '');
  }
  function confetti(anchor) {
    var canvas = $('confetti-canvas');
    if (!window.Confetti || !canvas) return;
    try {
      var r = anchor.getBoundingClientRect();
      window.Confetti.burst(canvas, r.left + r.width / 2, r.top + r.height / 2);
    } catch (e) { /* décoratif */ }
  }

  // ---------- Icônes pour le tableau de données ----------
  function tubeIcon(color) {
    var blob = color
      ? '<path d="M6.2 33Q6.2 41.5 12 41.5T17.8 33Q15 30.5 12 31.5T6.2 33Z" fill="' + PREC_COLOR[color] + '" stroke="#8C98A4" stroke-width=".7"/>' : '';
    return '<svg viewBox="0 0 24 46" width="24" height="44" aria-hidden="true">' +
      '<path d="M6 5V35A6 6 0 0 0 18 35V5" fill="rgba(170,215,238,.5)" stroke="#8FA3B3" stroke-width="1.4"/>' + blob +
      '<rect x="4.5" y="2.5" width="15" height="3.2" rx="1.6" fill="#DCE6EE" stroke="#8FA3B3" stroke-width="1"/>' +
      '<path d="M8.6 9V30" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/></svg>';
  }
  function flameIcon(color) {
    return '<svg viewBox="-12 0 24 36" width="24" height="36" aria-hidden="true">' +
      '<path d="M0 34C-10 31-10 16-1.5 3-1 9 4 11 5 17 8 22 8 31 0 34Z" fill="' + color + '" fill-opacity=".9"/>' +
      '<path d="M0 34C-4.5 32.5-5 25-.5 18 .5 22 3.5 24 3.5 28 3.5 31.5 2 33.4 0 34Z" fill="#5C93FF" fill-opacity=".85"/></svg>';
  }

  function dataHTML(withPh) {
    var order1 = ['Cl-', 'Cu2+', 'Fe2+', 'Fe3+', 'Zn2+'];
    function cell(color, what) {
      return '<td>' + tubeIcon(color) + '<span class="lab-cap">' + (color ? 'précipité ' + color : 'rien') + '</span></td>';
    }
    var t1 = '<table class="lab-table"><thead><tr><th>Ion</th><th>Soude<br><small>NaOH</small></th>' +
      '<th>Nitrate d\'argent<br><small>AgNO\u2083</small></th></tr></thead><tbody>';
    order1.forEach(function (k) {
      t1 += '<tr><th class="lab-ion-cell">' + ionHTML(byKey(k)) + '</th>' + cell(DATA.naoh[k]) + cell(DATA.ag[k]) + '</tr>';
    });
    t1 += '</tbody></table>';
    var t2 = '<table class="lab-table"><thead><tr><th>Ion</th><th>Flamme</th></tr></thead><tbody>';
    ['Na+', 'Cu2+', 'Li+', 'Ca2+'].forEach(function (k) {
      var f = DATA.flame[k];
      t2 += '<tr><th class="lab-ion-cell">' + ionHTML(byKey(k)) + '</th><td>' + flameIcon(f.color) +
        '<span class="lab-cap">' + f.name + '</span></td></tr>';
    });
    t2 += '</tbody></table>';
    var t3 = '';
    if (withPh) {
      var H = 'H<sup class="ion-charge ion-pos">+</sup>', HO = 'HO<sup class="ion-charge ion-neg">\u2212</sup>';
      t3 = '<p class="lab-table-title">Le pH (papier pH)</p><table class="lab-table lab-table--ph"><thead><tr><th>pH</th><th>Solution</th><th>Ions</th></tr></thead><tbody>' +
        '<tr><th class="lab-ph-cell" style="background:#F38A2B">pH &lt; 7</th><td><b>acide</b></td><td>majorité d\'ions ' + H + '</td></tr>' +
        '<tr><th class="lab-ph-cell" style="background:#8CC43F">pH = 7</th><td><b>neutre</b></td><td>autant d\'ions ' + H + ' que d\'ions ' + HO + '</td></tr>' +
        '<tr><th class="lab-ph-cell" style="background:#3563AF;color:#fff">pH &gt; 7</th><td><b>basique</b></td><td>majorité d\'ions ' + HO + '</td></tr></tbody></table>';
    }
    return '<p class="lab-table-title">Tests chimiques</p>' + t1 + '<p class="lab-table-title">Test à la flamme</p>' + t2 + t3;
  }

  // ---------- Scène SVG ----------
  // Flacon de réactif, dessiné bouchon en haut (0,0) : il pivote autour du bouchon pour verser
  function flaskSVG(id, formula, l1, l2, glass, liquid, cap, band) {
    return '<g class="lab-flask" id="' + id + '" role="button" aria-label="Flacon ' + formula + '">' +
      '<rect x="-30" y="-2" width="60" height="96" fill="transparent"/>' +
      '<rect x="-7.5" y="0" width="15" height="12" rx="3" fill="' + cap + '"/>' +
      '<path d="M-4.5 3v7M-1.5 3v7M1.5 3v7M4.5 3v7" stroke="#fff" stroke-width="1" opacity=".22"/>' +
      '<path d="M-5.5 11.5h11V19c0 4 19 5 19 15v48c0 5-4 8-9 8h-31c-5 0-9-3-9-8V34c0-10 19-11 19-15z" fill="' + glass + '" stroke="#6F8597" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M-22.5 52h45v30c0 4-3 6.5-7 6.5h-31c-4 0-7-2.5-7-6.5z" fill="' + liquid + '"/>' +
      '<rect x="-20" y="40" width="40" height="38" rx="5" fill="#fff" fill-opacity=".96"/>' +
      '<path d="M-20 45a5 5 0 0 1 5-5h30a5 5 0 0 1 5 5v1h-40z" fill="' + band + '"/>' +
      '<text x="0" y="58" text-anchor="middle" font-size="10.5" font-weight="800" fill="#1F2A36">' + formula + '</text>' +
      '<text x="0" y="68" text-anchor="middle" font-size="7.5" font-weight="700" fill="#3C4A58">' + l1 + '</text>' +
      (l2 ? '<text x="0" y="76" text-anchor="middle" font-size="7.5" font-weight="700" fill="#3C4A58">' + l2 + '</text>' : '') +
      '<path d="M-19.5 36c2-4 6-6 10-7" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".75"/>' +
      '<path d="M22 50v28" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".45"/>' +
      '</g>';
  }
  // Étagère du pH, en haut à droite (labo « Ions, acides et bases ») : boîte de papier pH, bandelette, pipette
  var PH = { PIP_REST: [384, 26], STRIP_X: 341, STRIP_TOP: 20 };
  function phShelfSVG(p) {
    var P = window.PhLab;
    return '<path d="M236 28h162" stroke="#B88A57" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M252 31v12l10-12zM382 31v12l-10-12z" fill="#9C7243"/>' +
      // boîte de papier pH (même dessin que la paillasse du pH)
      '<g id="' + p + '-box" class="phl-hit" role="button" aria-label="Boîte de papier pH"><g transform="translate(92,-194)">' +
        '<rect x="150" y="176" width="66" height="50" fill="transparent"/>' +
        '<rect x="154" y="190" width="58" height="32" rx="5" fill="#EFE3C8" stroke="#B9A57E" stroke-width="1.5"/>' +
        '<path d="M154 200h58" stroke="#D9C9A4" stroke-width="1"/>' +
        '<rect x="151" y="182" width="64" height="12" rx="5" fill="#F8F0DD" stroke="#B9A57E" stroke-width="1.5"/>' +
        '<g transform="translate(159 194.5) scale(.09)">' + P.wheelSVG({ mini: true }).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>' +
        '<text x="199" y="211" text-anchor="middle" font-size="10" font-weight="800" fill="#6B5A35">pH</text></g></g>' +
      // papier essuie-tout et bandelette
      '<rect x="316" y="17" width="50" height="9" rx="2" fill="#fff" stroke="#DCE3E8"/>' +
      '<rect id="' + p + '-strip" x="324" y="18" width="34" height="7" rx="1.6" fill="' + P.STRIP_BLANK + '" stroke="#C9B98A" stroke-width=".8"/>' +
      '<text x="275" y="-17" text-anchor="middle" class="phl-cap">boîte de papier pH</text>' +
      '<text x="341" y="11" text-anchor="middle" class="phl-cap">bandelette</text>';
  }
  function phPipSVG(p) {
    return '<g id="' + p + '-pip" class="phl-pip" role="button" aria-label="Pipette : fais-la glisser">' +
        '<rect x="-14" y="-96" width="28" height="100" fill="transparent"/>' + window.PhLab.pipetteSVG(p + '-pipliq') + '</g>' +
      '<rect x="376" y="6" width="16" height="22" rx="3" fill="rgba(215,235,247,.55)" stroke="#8FA3B3" stroke-width="1.2" pointer-events="none"/>' +
      '<circle id="' + p + '-pdrop" r="2.6" cx="0" cy="0" style="opacity:0"/>';
  }
  function sceneSVG(p, ph) {
    var f = window.Molecules.formatSubscripts;
    return '<svg class="lab-svg" id="' + p + '-svg" viewBox="' + (ph ? '0 -72 400 342' : '0 0 360 270') + '" role="img" aria-label="Laboratoire">' +
      '<defs><clipPath id="' + p + '-clip"><path d="M-13 0 V108 A13 13 0 0 0 13 108 V0 Z"/></clipPath>' +
        '<radialGradient id="' + p + '-glow"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".75"/><stop offset=".55" stop-color="#FFC566" stop-opacity=".25"/><stop offset="1" stop-color="#FFB040" stop-opacity="0"/></radialGradient></defs>' +
      '<rect x="0" y="250" width="' + (ph ? 400 : 360) + '" height="20" class="lab-table-top"/>' +
      '<path d="M0 250h' + (ph ? 400 : 360) + '" stroke="#B9A584" stroke-width="2"/>' + (ph ? phShelfSVG(p) : '') +
      // portoir en bois du tube
      '<path d="M176 250v-16q0-5 5-5h48q5 0 5 5v16z" fill="#D2A876"/>' +
      '<path d="M176 236h58" stroke="#B88A57" stroke-width="1.5"/>' +
      '<ellipse cx="205" cy="230.5" rx="16" ry="3" fill="#9C7243"/>' +
      '<path d="M182 241h10M218 241h10" stroke="#E6C496" stroke-width="2" stroke-linecap="round"/>' +
      // bec électrique (bec benzène)
      '<g id="' + p + '-burner" class="lab-burner" role="button" aria-label="Bec benzène">' +
        '<rect x="272" y="120" width="66" height="130" fill="transparent"/>' +
        '<path d="M330 244h18q6 0 8 6" fill="none" stroke="#E06A3B" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M282 250v-5q0-7 8-7h30q8 0 8 7v5z" fill="#55616D"/>' +
        '<path d="M287 241q2-2 6-2h24" stroke="#7D8995" stroke-width="2" stroke-linecap="round" fill="none"/>' +
        '<rect x="297" y="188" width="16" height="52" rx="2.5" fill="#97A3AF"/>' +
        '<path d="M300.5 192v44" stroke="#C9D2DA" stroke-width="2.4" stroke-linecap="round"/>' +
        '<rect x="293" y="214" width="24" height="10" rx="3.5" fill="#66727E"/>' +
        '<circle cx="305" cy="219" r="2.6" fill="#2F3740"/>' +
        '<rect x="296" y="182" width="18" height="8" rx="2.5" fill="#55616D"/>' +
      '</g>' +
      '<g class="lab-flame" id="' + p + '-flame" style="opacity:0">' +
        '<g transform="translate(305,185)">' +
          '<ellipse cx="0" cy="-26" rx="30" ry="40" fill="url(#' + p + '-glow)"/>' +
          '<path id="' + p + '-fout" d="M0 0C-16-6-17-30-3-64-1-50 9-43 11-30 15-19 12-5 0 0Z" fill="' + FLAME_NORMAL + '" fill-opacity=".5"/>' +
          '<path d="M0 0C-10-4-11-20-2-42-1-33 6-27 7-19 9-11 7-3 0 0Z" fill="#FFD27A" fill-opacity=".45"/>' +
          '<path d="M0 0C-6-3-7-12-1-24 0-18 4-15 4.5-10 5.5-5 4-1.5 0 0Z" fill="#3D7BFF" fill-opacity=".85"/>' +
        '</g></g>' +
      // flacons
      flaskSVG(p + '-fl-naoh', 'NaOH', 'Soude', '', 'rgba(214,236,248,.9)', 'rgba(170,214,238,.75)', '#2B3A67', '#5B8BD6') +
      flaskSVG(p + '-fl-ag', f('AgNO3'), 'Nitrate', 'd\'argent', 'rgba(176,110,40,.9)', 'rgba(120,70,20,.55)', '#2B2B2B', '#9AA6B4') +
      // tube à essais
      '<g class="lab-tube" id="' + p + '-tube" style="opacity:0">' +
        '<path d="M-14 0V108A14 14 0 0 0 14 108V0" fill="rgba(235,245,252,.45)"/>' +
        '<g clip-path="url(#' + p + '-clip)">' +
          '<rect id="' + p + '-tliq" x="-14" y="34" width="28" height="100" fill="' + ION_LIQ + '"/>' +
          '<ellipse cx="0" cy="34" rx="13" ry="2.4" fill="rgba(200,232,248,.95)"/>' +
          '<rect id="' + p + '-cloud" x="-14" y="34" width="28" height="100" fill="#fff" style="opacity:0;transition:opacity .8s"/>' +
          '<g id="' + p + '-blob" style="opacity:0;transition:opacity .9s">' +
            '<path d="M-13 110Q-13 123 0 123T13 110Q8 103 0 105T-13 110Z" class="lab-blob"/><ellipse cx="-3" cy="104" rx="8" ry="4.5" class="lab-blob"/>' +
          '</g>' +
        '</g>' +
        '<path d="M-14 0V108A14 14 0 0 0 14 108V0" fill="none" stroke="#7F98AC" stroke-width="2.2" stroke-linecap="round"/>' +
        '<rect x="-17.5" y="-3" width="35" height="6.5" rx="3.2" fill="#DCE6EE" stroke="#7F98AC" stroke-width="1.6"/>' +
        '<path d="M-8 9V100" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>' +
        '<rect x="-12.5" y="48" width="25" height="22" rx="5" fill="#fff" fill-opacity=".96" stroke="#D3DCE4"/>' +
        '<text id="' + p + '-label" x="0" y="63" text-anchor="middle" font-size="10" font-weight="800" fill="#1F2A36"></text>' +
      '</g>' +
      '<circle id="' + p + '-drop" r="4" cx="0" cy="0" style="opacity:0"/>' + (ph ? phPipSVG(p) : '') +
    '</svg>';
  }

  // ============================================================
  function createLab(cfg) {
    var p = cfg.prefix, free = cfg.mode === 'free', ph = !!cfg.ph;
    var root = null, els = {};
    // pH (cfg.ph) : bandelette ('blank' | 'colored'), pipette remplie, glissé en cours, pointe de la pipette, mesures
    var strip = 'blank', pipFull = false, pdrag = null, tip = PH.PIP_REST.slice(), phHist = [], chosenPh = null, pickTab = 'ions';
    var SOLS = [];
    var ion = null, precip = null, busy = false, lit = false;
    var history = [];               // tests réalisés : { ion, test: 'naoh' | 'ag' | 'flame', result } (lu par la leçon)
    var timers = [], flameTimer = null;
    var unknown = null, lastUnknown = null, chosen = null, found = false, failed = false;
    var mys = false;                // labo libre : ion mystère imposé par une leçon
    function testing() { return !free || mys; }

    function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; clearTimeout(flameTimer); }
    function say(html, cls) {
      els.feedback.innerHTML = html;
      els.feedback.className = 'ex-feedback' + (cls ? ' ' + cls : '');
    }

    function tpl() {
      var tools = '<div class="lab-tools">' +
        '<button type="button" class="btn-secondary lab-mini" id="' + p + '-empty">Vider</button>' +
        '<button type="button" class="btn-secondary lab-mini" id="' + p + '-off" style="display:none">Éteindre le bec</button>' +
        '<button type="button" class="btn-secondary lab-mini" id="' + p + '-data">Tableau de données</button></div>';
      var bottom = free
        ? '<div class="ex-actions" id="' + p + '-mys" style="display:none"><button type="button" class="btn-secondary" id="' + p + '-choose">Quel ion est dans le tube ?</button>' +
          '<button type="button" class="btn-primary" id="' + p + '-validate" disabled>Valider</button></div>' +
          '<div class="ex-actions"><button type="button" class="btn-primary" id="' + p + '-totest">Faire des tests</button></div>'
        : '<div class="ex-actions"><button type="button" class="btn-secondary" id="' + p + '-choose">Quel ion est dans le tube ?</button>' +
          '<button type="button" class="btn-primary" id="' + p + '-validate" disabled>Valider</button>' +
          (cfg.expert ? '<button type="button" class="btn-primary btn-primary--alt" id="' + p + '-other" style="display:none">Autre échantillon</button>' : '') + '</div>' +
          (cfg.expert ? '' : '<div class="ex-actions"><button type="button" class="btn-secondary lab-mini" id="' + p + '-tolab">Retourner au labo</button></div>');
      var grid = IONS.map(function (i) {
        return '<button type="button" class="lab-ion-btn" data-k="' + i.key + '">' + ionHTML(i) + '</button>';
      }).join('');
      // labo « Ions, acides et bases » : deux onglets (ions, solutions acides et basiques)
      var pickBody = ph
        ? '<div class="lab-tabs"><button type="button" class="lab-tab on" data-tab="ions">Ions</button><button type="button" class="lab-tab" data-tab="ph">Acides et bases</button></div>' +
          '<div class="lab-tabpane" data-pane="ions"><p class="lab-pick-note">Une solution qui contient un seul type d\'ion (elle est neutre).</p><div class="lab-ion-grid">' + grid + '</div></div>' +
          '<div class="lab-tabpane" data-pane="ph" hidden><p class="lab-pick-note">Des solutions de la vie courante, acides, neutres ou basiques.</p><div class="phl-subs">' +
            window.PhLab.SUBS.map(function (q, k) { return '<button type="button" class="phl-sub" data-s="' + k + '"><span class="phl-sw" style="background:' + q.liq + '"></span>' + q.n + '</button>'; }).join('') + '</div></div>'
        : '<div class="lab-ion-grid">' + grid + '</div>';
      var cmp = !ph ? '' :
        '<div class="eq-catalog-overlay" id="' + p + '-cmp"><div class="eq-catalog-panel phl-cmp-panel">' +
          '<h2 class="eq-catalog-title">Compare les couleurs</h2>' +
          '<p class="phl-help">Fais glisser la bandelette sur le cercle, puis touche la couleur qui correspond.</p>' +
          '<div class="phl-area" id="' + p + '-area">' + window.PhLab.wheelSVG() +
          '<div class="phl-dstrip" id="' + p + '-dstrip" aria-label="Bandelette de papier pH"></div></div>' +
          '<p class="ex-feedback phl-cmsg" id="' + p + '-cmsg"></p>' +
          '<div class="ex-actions"><button type="button" class="btn-secondary" id="' + p + '-cclose">Fermer</button>' +
          '<button type="button" class="btn-primary" id="' + p + '-cok">Valider</button></div></div></div>';
      return '<button type="button" class="btn-back" id="' + p + '-back">← Retour</button>' +
        '<h1 class="app-title app-title--small">' + cfg.title + '</h1>' +
        (cfg.expert ? '<p class="exp-progress" id="' + p + '-progress"></p>' : '') +
        '<p class="app-subtitle lab-intro">' + cfg.intro + '</p>' +
        (free ? '<div class="ex-actions"><button type="button" class="btn-secondary" id="' + p + '-select">' + selLabel() + '</button></div>' : '') +
        '<div class="lab-board"><div class="lab-scene' + (ph ? ' lab-scene--ph' : '') + '">' + sceneSVG(p, ph) + '</div></div>' +
        '<p class="ex-feedback" id="' + p + '-feedback"></p>' + tools + bottom +
        '<div class="eq-catalog-overlay" id="' + p + '-pick"><div class="eq-catalog-panel">' +
          '<h2 class="eq-catalog-title">' + (ph ? 'Choisir une solution' : free ? 'Sélectionner un ion' : 'Quel ion est dans le tube ?') + '</h2>' +
          pickBody +
          '<button type="button" class="btn-primary" id="' + p + '-pickclose">Fermer</button></div></div>' +
        '<div class="eq-catalog-overlay" id="' + p + '-dataov"><div class="eq-catalog-panel lab-data-panel">' +
          '<h2 class="eq-catalog-title">Tableau de données</h2><div>' + dataHTML(ph) + '</div>' +
          '<button type="button" class="btn-primary" id="' + p + '-dataclose">Fermer</button></div></div>' + cmp;
    }
    function selLabel() { return ph ? 'Choisir une solution' : 'Sélectionner un ion'; }

    // ---------- Tube ----------
    function labelSVG(i) {
      return i ? i.sym + '<tspan dy="-4" font-size="7" fill="' + (i.charge > 0 ? '#D9463B' : '#1F3FA8') + '">' + chargeTxt(i.charge) + '</tspan>' : '?';
    }
    function resetPrecip() {
      precip = null;
      els.cloud.style.opacity = 0;
      els.blob.style.opacity = 0;
    }
    function showTube(i) {
      ion = i;
      resetPrecip();
      els.label.innerHTML = testing() ? '?' : i.tag ? '<tspan font-size="' + (i.tag.length > 6 ? 6.2 : 8) + '">' + i.tag + '</tspan>' : labelSVG(i);
      els.tliq.setAttribute('fill', i.liq || ION_LIQ);
      if (ph) phReset();
      move(els.tube, TUBE[0], TUBE[1]);
      els.tube.style.opacity = 1;
      els.empty.disabled = false;
    }
    function hideTube() {
      ion = null;
      resetPrecip();
      els.tube.style.opacity = 0;
      els.empty.disabled = true;
      if (ph) phReset();
    }
    function emptyTube() {
      if (busy) return;
      if (!testing()) {
        hideTube();
        els.select.innerHTML = selLabel();
        say(ph ? 'Le tube est vide. Choisis une solution pour recommencer.' : 'Le tube est vide. Sélectionne un ion pour recommencer.', '');
      } else {
        // Même échantillon, tube remis à zéro
        els.tube.style.opacity = 0;
        busy = true;
        later(350, function () { resetPrecip(); els.tube.style.opacity = 1; busy = false; });
        say('Le tube est rempli à nouveau avec le même échantillon.', '');
      }
    }

    // ---------- Contrôles avant un test ----------
    function canTest() {
      if (busy) return false;
      if (!ion) { say(ph ? "Choisis d'abord une solution : un tube apparaîtra dans le labo." : "Sélectionne d'abord un ion : un tube apparaîtra dans le labo.", 'error'); return false; }
      if (precip) { say("Un précipité s'est formé dans le tube : vide-le pour faire un nouveau test.", 'error'); return false; }
      return true;
    }

    // ---------- Une goutte tombe ----------
    function dropFall(x, y0, y1, color, done) {
      var d = els.drop;
      d.style.transition = 'none';
      d.setAttribute('fill', color);
      d.style.transform = 'translate(' + x + 'px,' + y0 + 'px)';
      d.style.opacity = 1;
      void d.getBoundingClientRect();
      d.style.transition = 'transform .4s ease-in';
      d.style.transform = 'translate(' + x + 'px,' + y1 + 'px)';
      later(410, function () { d.style.opacity = 0; done(); });
    }

    // ---------- Test chimique : le flacon vient verser une goutte ----------
    function pour(which) {
      if (!canTest()) return;
      busy = true;
      var fl = which === 'naoh' ? els.flNaoh : els.flAg;
      var r = FL_REST[which], tx = TUBE[0], ty = TUBE[1] - 14;
      var dropColor = which === 'naoh' ? 'rgba(160,210,235,.9)' : 'rgba(255,255,255,.95)';
      say('', '');
      move(fl, tx, ty);
      later(620, function () { move(fl, tx, ty, 180); });
      later(1220, function () {
        dropFall(tx, ty + 2, TUBE[1] + 34, dropColor, function () {
          var color = look(DATA[which], ion);
          history.push({ ion: ion.key || ion.n, test: which, result: color || null });
          if (color) {
            precip = color;
            els.blob.querySelectorAll('.lab-blob').forEach(function (b) { b.style.fill = PREC_COLOR[color]; });
            els.cloud.style.fill = PREC_COLOR[color];
            els.cloud.style.opacity = 0.55;
            later(850, function () { els.cloud.style.opacity = 0.12; els.blob.style.opacity = 1; });
            say('Avec ' + REACTIFS[which].label + ', un précipité ' + color + ' se forme. Pour refaire un test, il faut vider le tube.', 'success');
          } else {
            say('Avec ' + REACTIFS[which].label + ', il ne se passe rien.', '');
          }
        });
      });
      later(2100, function () { move(fl, tx, ty, 0); });
      later(2700, function () { move(fl, r[0], r[1]); });
      later(3300, function () { busy = false; });
    }

    // ---------- Flamme ----------
    function setFlame(color, opacity) {
      els.fout.style.fill = color;
      els.fout.style.fillOpacity = opacity;
    }
    function light() {
      lit = true;
      els.flame.style.opacity = 1;
      els.off.style.display = '';
      setFlame(FLAME_NORMAL, 0.45);
    }
    function extinguish() {
      if (busy) return;
      lit = false;
      els.flame.style.opacity = 0;
      els.off.style.display = 'none';
    }
    function onBurner() {
      if (busy) return;
      if (!lit) {
        light();
        say('Le bec est allumé. Clique à nouveau dessus pour tester ton échantillon à la flamme.', '');
        return;
      }
      if (!canTest()) return;
      busy = true;
      say('', '');
      move(els.tube, TUBE_FLAME[0], TUBE_FLAME[1], 125);
      later(800, function () {
        dropFall(TUBE_FLAME[0], TUBE_FLAME[1] + 4, BURN[1] - 32, 'rgba(160,210,235,.9)', function () {
          var f = look(DATA.flame, ion);
          history.push({ ion: ion.key || ion.n, test: 'flame', result: f ? f.name : null });
          if (f) {
            setFlame(f.color, 0.85);
            say('La flamme devient ' + f.name + '.', '');
            clearTimeout(flameTimer);
            flameTimer = setTimeout(function () { setFlame(FLAME_NORMAL, 0.45); }, 3200);
          } else {
            say('La flamme ne change pas de couleur.', '');
          }
        });
      });
      later(2300, function () { move(els.tube, TUBE[0], TUBE[1], 0); });
      later(3100, function () { busy = false; });
    }

    // ---------- Sélection d'un ion ----------
    function openPick() { if (ph) showTab(pickTab); els.pick.style.display = 'flex'; }
    function showTab(t) {
      pickTab = t;
      els.pick.querySelectorAll('.lab-tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === t); });
      els.pick.querySelectorAll('.lab-tabpane').forEach(function (d) { d.hidden = d.getAttribute('data-pane') !== t; });
    }
    function onPickSol(k) {
      closePick();
      if (busy) return;
      var q = SOLS[k];
      showTube(q);
      els.select.innerHTML = 'Solution : ' + q.n;
      say('Le tube est prêt. Clique sur un flacon ou sur le bec pour tester, ou prélève une goutte avec la pipette pour mesurer le pH.', '');
    }
    function closePick() { els.pick.style.display = 'none'; }
    function onPickIon(key) {
      closePick();
      var i = byKey(key);
      if (!testing()) {
        if (busy) return;
        showTube(i);
        els.select.innerHTML = 'Ion sélectionné : ' + ionHTML(i);
        say(ph ? 'Le tube est prêt. Clique sur un flacon ou sur le bec pour tester, ou prélève une goutte avec la pipette pour mesurer le pH.'
          : 'Le tube est prêt. Clique sur un flacon ou sur le bec pour tester.', '');
      } else {
        chosen = i;
        els.choose.innerHTML = 'Ton choix : ' + ionHTML(i);
        els.validate.disabled = found;
      }
    }

    // ---------- pH (labo « Ions, acides et bases ») ----------
    function phOf(s) { return s.ph === undefined ? 7 : s.ph; }
    function setStrip(st) { strip = st; els.strip.setAttribute('fill', st === 'colored' && ion ? window.PhLab.colorAt(phOf(ion)) : window.PhLab.STRIP_BLANK); }
    function setPip(v) { pipFull = v; els.pipliq.setAttribute('fill', v && ion ? (ion.liq || ION_LIQ) : 'transparent'); }
    function placePip(x, y, smooth) {
      tip = [x, y];
      els.pip.classList.toggle('phl-pip--smooth', !!smooth);
      els.pip.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    }
    function phReset() { pdrag = null; setPip(false); setStrip('blank'); placePip(PH.PIP_REST[0], PH.PIP_REST[1], false); if (els.cmp) els.cmp.style.display = 'none'; }
    function svgPoint(e) {
      var pt = els.svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(els.svg.getScreenCTM().inverse());
    }
    // la pointe dans le liquide du tube (au repos sur son portoir)
    function inTube(x, y) { return Math.abs(x - TUBE[0]) < 11 && y > TUBE[1] + 40 && y < TUBE[1] + 116; }
    // cône invisible au-dessus de la bandelette : la goutte tombe si la pointe y entre
    function inCone(x, y) { var dy = PH.STRIP_TOP - y; return dy > 2 && dy < 78 && Math.abs(x - PH.STRIP_X) <= dy * .45 + 10; }
    function pDown(e) {
      if (busy) return;
      if (!ion) { say('Choisis d\'abord une solution : la pipette sert à en prélever une goutte.', 'error'); return; }
      var q = svgPoint(e);
      pdrag = { dx: tip[0] - q.x, dy: tip[1] - q.y };
      els.pip.classList.add('phl-pip--drag');
      e.preventDefault();
    }
    function pMove(e) {
      if (!pdrag) return;
      var q = svgPoint(e), x = Math.max(12, Math.min(396, q.x + pdrag.dx)), y = Math.max(-60, Math.min(244, q.y + pdrag.dy));
      placePip(x, y, false);
      if (!pipFull && inTube(x, y)) {
        if (strip === 'colored') setStrip('blank');          // nouvelle bandelette pour une nouvelle mesure
        setPip(true);
        say('La pipette est remplie : approche-la au-dessus de la bandelette pour y déposer une goutte.', '');
      } else if (pipFull && strip === 'blank' && inCone(x, y)) {
        pEnd();
        dropOnStrip();
      }
    }
    function pEnd() {
      if (!pdrag) return;
      pdrag = null;
      els.pip.classList.remove('phl-pip--drag');
      later(250, function () { if (!pdrag && !busy) placePip(PH.PIP_REST[0], PH.PIP_REST[1], true); });
    }
    function dropOnStrip() {
      busy = true;
      var d = els.pdrop, x = tip[0], y = tip[1];
      d.setAttribute('fill', ion.liq || ION_LIQ);
      d.style.transition = 'none';
      d.style.transform = 'translate(' + x + 'px,' + (y + 3) + 'px)';
      d.style.opacity = 1;
      void d.getBoundingClientRect();
      d.style.transition = 'transform .32s ease-in';
      d.style.transform = 'translate(' + PH.STRIP_X + 'px,' + (PH.STRIP_TOP + 3) + 'px)';
      setPip(false);
      later(340, function () { d.style.opacity = 0; setStrip('colored'); say('La goutte colore la bandelette…', ''); });
      later(700, function () { placePip(PH.PIP_REST[0], PH.PIP_REST[1], true); });
      later(1840, function () { busy = false; openCmp(); });
    }
    function openCmp() {
      if (strip !== 'colored') { say('Dépose d\'abord une goutte de solution sur la bandelette de papier pH, avec la pipette.', 'error'); return; }
      chosenPh = null;
      els.cmsg.textContent = ''; els.cmsg.className = 'ex-feedback phl-cmsg';
      els.cok.style.display = '';
      els.wheel.querySelectorAll('.phl-sec').forEach(function (x) { x.classList.remove('on'); });
      els.dstrip.style.background = window.PhLab.colorAt(phOf(ion));
      els.cmp.style.display = 'flex';
      els.dstrip.style.left = Math.max(0, els.area.clientWidth - els.dstrip.offsetWidth - 4) + 'px';
      els.dstrip.style.top = '4px';
    }
    function onSector(sec) {
      chosenPh = +sec.getAttribute('data-ph');
      els.wheel.querySelectorAll('.phl-sec').forEach(function (x) { x.classList.toggle('on', x === sec); });
      if (sec.parentNode.lastChild !== sec) sec.parentNode.insertBefore(sec, els.wheel.querySelector('.phl-num'));
    }
    function onAnswer() {
      if (chosenPh === null) { els.cmsg.textContent = 'Touche d\'abord une couleur du cercle.'; els.cmsg.className = 'ex-feedback phl-cmsg error'; return; }
      var v = phOf(ion), ok = chosenPh === v;
      phHist.push({ n: ion.n || ion.key, ok: ok });
      if (ok) {
        var H = 'H<sup class="ion-charge ion-pos">+</sup>', HO = 'HO<sup class="ion-charge ion-neg">\u2212</sup>';
        els.cmsg.innerHTML = 'Bien lu ! Le pH est de ' + v + ' : la solution est ' + (v < 7 ? '<b>acide</b>, elle contient une majorité d\'ions ' + H
          : v > 7 ? '<b>basique</b>, elle contient une majorité d\'ions ' + HO : '<b>neutre</b>, elle contient autant d\'ions ' + H + ' que d\'ions ' + HO) + '.';
        els.cmsg.className = 'ex-feedback phl-cmsg success';
        els.cok.style.display = 'none';
        confetti(els.cmsg);
      } else {
        els.cmsg.textContent = 'Pas tout à fait : compare encore la couleur de la bandelette avec le cercle.';
        els.cmsg.className = 'ex-feedback phl-cmsg error';
      }
    }
    function dragStrip() {
      var d = els.dstrip, st = null;
      d.addEventListener('pointerdown', function (e) {
        try { d.setPointerCapture(e.pointerId); } catch (x) { /* pointeur simulé */ }
        st = { x: e.clientX, y: e.clientY, l: d.offsetLeft, t: d.offsetTop };
        d.classList.add('drag');
        e.preventDefault();
      });
      d.addEventListener('pointermove', function (e) {
        if (!st) return;
        var a = els.area;
        d.style.left = Math.max(0, Math.min(a.clientWidth - d.offsetWidth, st.l + e.clientX - st.x)) + 'px';
        d.style.top = Math.max(0, Math.min(a.clientHeight - d.offsetHeight, st.t + e.clientY - st.y)) + 'px';
      });
      function end() { st = null; d.classList.remove('drag'); }
      d.addEventListener('pointerup', end);
      d.addEventListener('pointercancel', end);
      d.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    }
    function initPh(g) {
      SOLS = window.PhLab.SUBS.map(function (q) { return { n: q.n, ph: q.ip, liq: q.liq, ions: SOL_IONS[q.n] || [], tag: SOL_TAG[q.n] || q.n }; });
      els.svg = g('svg'); els.strip = g('strip'); els.pip = g('pip'); els.pipliq = g('pipliq'); els.pdrop = g('pdrop');
      els.cmp = g('cmp'); els.area = g('area'); els.dstrip = g('dstrip'); els.cmsg = g('cmsg'); els.cok = g('cok');
      els.wheel = els.area.querySelector('.phl-wheel');
      els.wheel.classList.add('phl-wheel--pick');
      els.pip.addEventListener('pointerdown', pDown);
      window.addEventListener('pointermove', pMove);
      window.addEventListener('pointerup', pEnd);
      window.addEventListener('pointercancel', pEnd);
      els.pip.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
      g('box').addEventListener('click', function () { if (!busy) openCmp(); });
      g('cclose').addEventListener('click', function () { els.cmp.style.display = 'none'; });
      els.cok.addEventListener('click', onAnswer);
      els.wheel.addEventListener('click', function (e) { var sec = e.target.closest('.phl-sec'); if (sec) onSector(sec); });
      els.cmp.addEventListener('click', function (e) { if (e.target === els.cmp) els.cmp.style.display = 'none'; });
      dragStrip();
      els.pick.querySelector('.lab-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) showTab(b.getAttribute('data-tab')); });
      els.pick.querySelectorAll('.phl-sub').forEach(function (b) { b.addEventListener('click', function () { onPickSol(+b.getAttribute('data-s')); }); });
      phReset();
    }

    // ---------- Mode test : ion inconnu ----------
    function newUnknown() {
      var pool = IONS.filter(function (i) { return i.key !== lastUnknown; });
      unknown = pool[Math.floor(Math.random() * pool.length)];
      lastUnknown = unknown.key;
      chosen = null; found = false; failed = false;
      if (els.other) els.other.style.display = 'none';
      els.choose.innerHTML = 'Quel ion est dans le tube ?';
      els.validate.textContent = 'Valider';
      els.validate.disabled = true;
      showTube(unknown);
      say('', '');
    }
    function onValidate() {
      if (found) {
        if (cfg.expert) { if (cfg.expert.onNext) cfg.expert.onNext(); } else if (!free) newUnknown();
        return;
      }
      if (!chosen || busy) return;
      var ok = chosen.key === unknown.key;
      if (ok) {
        found = true;
        say("Bravo, c'est bien l'ion " + ionHTML(unknown) + ' qui est dans le tube !', 'success');
        confetti(els.validate);
        els.validate.textContent = free ? 'Trouvé !' : 'Ion suivant';
        if (free) els.validate.disabled = true;
        if (cfg.expert) {
          els.validate.textContent = cfg.expert.nextLabel || 'Voir mon score';
          if (els.other) els.other.style.display = 'none';
          if (cfg.expert.onSolved) cfg.expert.onSolved(!failed);
        }
      } else {
        failed = true;
        if (els.other) els.other.style.display = '';
        if (cfg.expert && cfg.expert.onFail) cfg.expert.onFail();
        say("Ce n'est pas cet ion qui est dans le tube, refais des tests avec cet échantillon et compare au tableau de données.", 'error');
      }
    }

    // ---------- Labo libre : ion mystère (leçon) ----------
    function setMystery(on) {
      mys = on;
      els.mys.style.display = on ? '' : 'none';
      els.select.style.display = on ? 'none' : '';
    }
    function mystery(key) {
      if (!root || !free) return;
      start();
      setMystery(true);
      unknown = byKey(key);
      chosen = null; found = false; failed = false;
      els.choose.innerHTML = 'Quel ion est dans le tube ?';
      els.validate.textContent = 'Valider';
      els.validate.disabled = true;
      showTube(unknown);
      say('Un ion inconnu est dans le tube : fais des tests pour l\'identifier.', '');
    }

    // ---------- Démarrage ----------
    function start() {
      if (!root) return;
      clearTimers();
      busy = false;
      lit = false;
      history = [];
      els.flame.style.opacity = 0;
      els.off.style.display = 'none';
      move(els.flNaoh, FL_REST.naoh[0], FL_REST.naoh[1]);
      move(els.flAg, FL_REST.ag[0], FL_REST.ag[1]);
      els.drop.style.opacity = 0;
      els.pick.style.display = 'none';
      els.dataov.style.display = 'none';
      if (free) {
        setMystery(false);
        hideTube();
        els.select.innerHTML = selLabel();
        phHist = []; pickTab = 'ions';
        say(ph ? 'Choisis une solution pour remplir le tube.' : '', '');
      } else {
        newUnknown();
      }
    }

    function init() {
      root = $(cfg.sectionId);
      if (!root) return;
      root.innerHTML = tpl();
      var g = function (s) { return $(p + '-' + s); };
      els = {
        feedback: g('feedback'), tube: g('tube'), label: g('label'), cloud: g('cloud'), blob: g('blob'),
        flNaoh: g('fl-naoh'), flAg: g('fl-ag'), flame: g('flame'), fout: g('fout'), drop: g('drop'), tliq: g('tliq'),
        empty: g('empty'), off: g('off'), pick: g('pick'), dataov: g('dataov'),
        select: g('select'), choose: g('choose'), validate: g('validate'), other: g('other'), progress: g('progress'), mys: g('mys')
      };
      g('fl-naoh').addEventListener('click', function () { pour('naoh'); });
      g('fl-ag').addEventListener('click', function () { pour('ag'); });
      g('burner').addEventListener('click', onBurner);
      els.flame.style.pointerEvents = 'none';
      els.empty.addEventListener('click', emptyTube);
      els.off.addEventListener('click', extinguish);
      g('data').addEventListener('click', function () { els.dataov.style.display = 'flex'; });
      g('dataclose').addEventListener('click', function () { els.dataov.style.display = 'none'; });
      g('pickclose').addEventListener('click', closePick);
      window.PeriodicTable.wireOverlay(els.pick);
      window.PeriodicTable.wireOverlay(els.dataov);
      els.pick.querySelectorAll('.lab-ion-btn').forEach(function (b) {
        b.addEventListener('click', function () { onPickIon(b.getAttribute('data-k')); });
      });
      if (free) {
        els.select.addEventListener('click', openPick);
        els.choose.addEventListener('click', openPick);
        els.validate.addEventListener('click', onValidate);
        g('totest').addEventListener('click', function () { clearTimers(); window.App.showScreen('screen-lab-test'); window.Lab.test.start(); });
      } else {
        els.choose.addEventListener('click', openPick);
        els.validate.addEventListener('click', onValidate);
        if (els.other) els.other.addEventListener('click', function () { if (!busy) newUnknown(); });
        if (g('tolab')) g('tolab').addEventListener('click', function () { clearTimers(); window.App.showScreen('screen-lab'); window.Lab.free.start(); });
      }
      g('back').addEventListener('click', function () { clearTimers(); window.App.showScreen(cfg.backTo || 'screen-mode2'); });
      if (ph) initPh(g);
      hideTube();
      move(els.flNaoh, FL_REST.naoh[0], FL_REST.naoh[1]);
      move(els.flAg, FL_REST.ag[0], FL_REST.ag[1]);
    }

    document.addEventListener('DOMContentLoaded', init);
    return {
      start: start,
      setProgress: function (t) { if (els.progress) els.progress.textContent = t; },
      state: function () { return { ion: ion && (ion.key || ion.n), precip: precip, busy: busy, history: history.slice(), found: mys && found, strip: strip, pip: pipFull, ph: phHist.slice() }; },
      mystery: mystery,
      hooks: cfg.expert || null
    };
  }

  var free = createLab({
    sectionId: 'screen-lab', prefix: 'lab', mode: 'free', title: 'Identifier les ions',
    intro: "Dans ce laboratoire, teste le comportement de certains ions en contact de soude, de nitrate d'argent ou d'une flamme."
  });
  var test = createLab({
    sectionId: 'screen-lab-test', prefix: 'lt', mode: 'test', title: 'Faire des tests',
    intro: "Un ion inconnu se trouve dans le tube : fais des tests pour l'identifier."
  });
  // Labo « Ions, acides et bases » (paillasse du labo) : ions et pH sur une seule paillasse
  var bench = createLab({
    sectionId: 'screen-ionlab', prefix: 'ilb', mode: 'free', ph: true, title: 'Ions, acides et bases', backTo: 'screen-labo',
    intro: 'Choisis une solution, puis teste-la avec la soude, le nitrate d\'argent, la flamme et le papier pH.'
  });
  // Question « ion mystère » du Challenge
  var expert = createLab({
    sectionId: 'screen-atom-expert-lab', prefix: 'axl', mode: 'test', title: 'Ion mystère', expert: {},
    intro: "Un ion inconnu se trouve dans le tube : fais des tests pour l'identifier."
  });
  // data : résultats des tests, repris par les questions à choix et la leçon
  window.Lab = { free: free, test: test, expert: expert, bench: bench, data: { ions: IONS, tests: DATA }, ionHTML: ionHTML, dataHTML: dataHTML };
})();
