// qcm.js
// Questions à choix (une seule bonne réponse parmi 3 au plus, ou vrai / faux), générées au hasard
// par thème. Utilisées par le Challenge (1 point chacune) et par les entraînements de certaines leçons.
// Une question : { q (énoncé HTML), visual (illustration HTML ou ''), choices: [HTML], answer (indice),
//                  explain (HTML, montré en cas d'erreur), pt (true : bouton « Tableau périodique ») }
window.Qcm = (function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var MINUS = '−';

  // ---------- Outils ----------
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // good : bonne réponse ; bads : mauvaises réponses (les 2 premières différentes sont gardées)
  // o.fixed : garder l'ordre (vrai / faux, acide / neutre / basique…)
  function mk(q, good, bads, o) {
    o = o || {};
    var others = [];
    bads.forEach(function (b) { if (b !== good && others.indexOf(b) < 0 && others.length < 2) others.push(b); });
    var choices = o.fixed ? o.fixed : shuffle([good].concat(others));
    return { q: q, visual: o.visual || '', choices: choices, answer: choices.indexOf(good), explain: o.explain || '', pt: !!o.pt };
  }
  function trueFalse(q, isTrue, explain) { return mk(q, isTrue ? 'Vrai' : 'Faux', [], { fixed: ['Vrai', 'Faux'], explain: explain }); }
  function de(name) { var n = name.toLowerCase(); return (/^[aeiouyhéèêâîô]/.test(n) ? "d'" : 'de ') + n; }
  function plural(n, w) { return n + ' ' + w + (n > 1 ? 's' : ''); }
  function sub(f) { return window.Molecules.formatSubscripts(f); }
  function big(html) { return '<div class="qcm-formula">' + html + '</div>'; }
  function ionTxt(sym, charge) { return sym + window.AtomKit.chargeSup(charge); }
  // Deux valeurs numériques différentes de good, proches d'elle
  function nearBads(good, list) {
    var out = [];
    list.concat([good + 1, good + 2, good - 1, good + 3]).forEach(function (v) {
      if (v >= 0 && v !== good && out.indexOf(v) < 0) out.push(v);
    });
    return out.slice(0, 2);
  }

  // ---------- Illustrations ----------
  // Représentation microscopique : triangles serrés et rangés, serrés en vrac, ou très écartés
  function microSVG(kind) {
    var seed = 7 + rnd(90), out = '';
    function r() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function tri(x, y, a) { return '<polygon class="st-tri" points="0,-5.2 -4.5,2.6 4.5,2.6" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + a.toFixed(0) + ')"/>'; }
    var row, col;
    if (kind === 'solid') {
      for (row = 0; row < 4; row++) for (col = 0; col < 8; col++) {
        var up = (row + col) % 2 === 0;
        out += tri(31 + col * 5.4, 53 - row * 6.2 + (up ? 0 : -1.6), up ? 0 : 180);
      }
    } else if (kind === 'liquid') {
      for (row = 0; row < 2; row++) for (col = 0; col < 13; col++) out += tri(8 + col * 7 + (r() - .5) * 2.4, 53 - row * 7.5 + (r() - .5) * 2, r() * 360);
    } else {
      for (var i = 0; i < 12; i++) out += tri(8 + (i % 4) * 26 + r() * 10, 8 + Math.floor(i / 4) * 19 + r() * 9, r() * 360);
    }
    return '<svg class="qcm-svg" viewBox="0 0 100 60" aria-hidden="true"><rect x="2" y="2" width="96" height="58" rx="6" class="qcm-beaker"/>' + out + '</svg>';
  }
  // Courbe de température d'un changement d'état : palier (corps pur) ou pente (mélange)
  function curveSVG(pure, cooling) {
    var d = pure ? 'M14 50L40 30H66L92 10' : 'M14 50L36 34L70 22L92 10';
    if (cooling) d = pure ? 'M14 10L40 30H66L92 50' : 'M14 10L36 22L70 34L92 50';
    return '<svg class="qcm-svg" viewBox="0 0 100 62" aria-hidden="true">' +
      '<path d="M10 4V56H96" fill="none" stroke="#3B4652" stroke-width="1.4"/>' +
      '<text x="12" y="9" font-size="5.5" fill="#3B4652">T (°C)</text><text x="96" y="61" font-size="5.5" text-anchor="end" fill="#3B4652">temps</text>' +
      '<path d="' + d + '" fill="none" stroke="#1F2E48" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  }

  // ================= Questions de 4e =================
  var CHG = [
    { n: 'Fusion', a: 'solide', b: 'liquide', heat: true },
    { n: 'Solidification', a: 'liquide', b: 'solide', heat: false },
    { n: 'Vaporisation', a: 'liquide', b: 'gazeux', heat: true },
    { n: 'Liquéfaction', a: 'gazeux', b: 'liquide', heat: false }
  ];
  function etats() {
    var c = pick(CHG), others = shuffle(CHG.filter(function (x) { return x !== c; }));
    var k = rnd(4);
    if (k === 0) return mk('Comment s\'appelle le passage de l\'état ' + c.a + ' à l\'état ' + c.b + ' ?', c.n, others.map(function (x) { return x.n; }));
    if (k === 1) return mk('La <b>' + c.n.toLowerCase() + '</b> est le passage :', 'de l\'état ' + c.a + ' à l\'état ' + c.b,
      others.map(function (x) { return 'de l\'état ' + x.a + ' à l\'état ' + x.b; }));
    if (k === 2) return mk('Pour réaliser une <b>' + c.n.toLowerCase() + '</b>, il faut :', c.heat ? 'chauffer' : 'refroidir', [], { fixed: ['chauffer', 'refroidir'] });
    return mk('Pendant un changement d\'état, le nombre de molécules :', 'reste le même', ['augmente', 'diminue']);
  }

  var MICRO = [
    { k: 'solid', n: 'solide', d: 'serrées et rangées' },
    { k: 'liquid', n: 'liquide', d: 'serrées mais désordonnées' },
    { k: 'gas', n: 'gazeux', d: 'très écartées et désordonnées' }
  ];
  function micro() {
    var m = pick(MICRO), others = MICRO.filter(function (x) { return x !== m; });
    if (rnd(2)) {
      return mk('Cette représentation microscopique montre une matière à l\'état :', m.n, [], {
        visual: microSVG(m.k), fixed: ['solide', 'liquide', 'gazeux'], explain: 'Un triangle représente une molécule.'
      });
    }
    return mk('À l\'état ' + m.n + ', les molécules sont :', m.d, others.map(function (x) { return x.d; }));
  }

  var GAZ = [
    ['Un gaz est compressible.', true],
    ['Un gaz est extensible.', true],
    ['Un liquide est compressible.', false],
    ['Un solide est compressible.', false],
    ['Un liquide est extensible.', false],
    ['Un gaz se dilate quand on le chauffe.', true],
    ['Un gaz se contracte quand on le refroidit.', true],
    ['Un gaz se contracte quand on le chauffe.', false],
    ['Les molécules d\'un gaz sont serrées les unes contre les autres.', false],
    ['Un gaz occupe tout le volume disponible.', true],
    ['On peut liquéfier un gaz en le comprimant.', true],
    ['On peut liquéfier un gaz en le chauffant.', false],
    ['Un solide n\'est ni compressible ni extensible.', true]
  ];
  function gaz() {
    var g = pick(GAZ);
    return trueFalse(g[0], g[1], 'Seul le gaz est compressible et extensible : ses molécules sont très écartées les unes des autres.');
  }

  function palier() {
    var k = rnd(3), pure = !!rnd(2);
    if (k === 0) {
      return mk('Cette courbe de température a été obtenue pendant un changement d\'état. Il s\'agit :', pure ? 'd\'un corps pur' : 'd\'un mélange', [], {
        visual: curveSVG(pure, !!rnd(2)), fixed: ['d\'un corps pur', 'd\'un mélange'], explain: 'Un corps pur change d\'état à température constante : sa courbe présente un palier.'
      });
    }
    if (k === 1) return mk('Pendant le changement d\'état d\'un <b>corps pur</b>, la température :', 'reste constante', ['augmente', 'diminue']);
    return mk('Pendant le changement d\'état d\'un <b>mélange</b>, la température :', 'continue de varier', ['reste constante', 'devient nulle']);
  }

  // Molécules dont la formule suit la règle générique (les variantes fausses ont alors la même allure)
  var molCache = null;
  function molecules() {
    if (molCache) return molCache;
    var M = window.Molecules;
    molCache = M.getAllKnown().filter(function (m) {
      var syms = Object.keys(m.counts);
      return sub(m.formula) === M.buildFormula(m.counts) && (syms.length > 1 || m.counts[syms[0]] > 1);
    });
    return molCache;
  }
  function elName(sym) { return window.Units.getBySymbol(sym).name; }
  function composition(counts) {
    var parts = Object.keys(counts).map(function (s) { return plural(counts[s], 'atome') + ' ' + de(elName(s)); });
    return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' et ' + parts[parts.length - 1] : parts[0];
  }
  function formule() {
    var k = rnd(5);
    if (k === 3) return mk('Que désigne l\'écriture <b>Co</b> ?', 'l\'atome de cobalt',
      ['une molécule faite d\'un atome de carbone et d\'un atome d\'oxygène', 'deux atomes de carbone'],
      { explain: 'Co (C majuscule, o minuscule) est le symbole du cobalt. CO est une molécule : 1 carbone et 1 oxygène.' });
    if (k === 4) return mk('Dans la formule CO' + sub('2') + ', le petit 2 indique :', '2 atomes d\'oxygène', ['2 atomes de carbone', '2 molécules de CO']);
    var m = pick(molecules()), M = window.Molecules, syms = Object.keys(m.counts);
    if (k <= 1) {
      var s = pick(syms), n = m.counts[s];
      return mk('Combien d\'atomes ' + de(elName(s)) + ' y a-t-il dans une molécule de formule ' + sub(m.formula) + ' ?', String(n),
        nearBads(n, []).filter(function (v) { return v > 0; }).map(String), { visual: big(sub(m.formula)) });
    }
    var good = M.buildFormula(m.counts), bads = [];
    function variant(fn) { var c = {}; syms.forEach(function (x) { c[x] = m.counts[x]; }); fn(c); var f = M.buildFormula(c); if (f !== good) bads.push(f); }
    if (syms.length > 1) variant(function (c) { var t = c[syms[0]]; c[syms[0]] = c[syms[1]]; c[syms[1]] = t; });
    variant(function (c) { c[syms[syms.length - 1]] += 1; });
    variant(function (c) { var x = syms[0]; c[x] = c[x] > 1 ? c[x] - 1 : c[x] + 2; });
    return mk('Quelle est la formule de la molécule composée de ' + composition(m.counts) + ' ?', good, shuffle(bads));
  }

  // Nom courant d'une substance (catalogue), sinon l'étiquette de l'énoncé sans son article
  function subName(s) {
    var c = window.Equations.getCatalog().filter(function (x) { return x.formula === s.formula; })[0];
    if (c) return c.name;
    return s.label.replace(/^(de l'|de la |du |des |de |d'|l'|le |la |les )/i, '');
  }
  function reaction() {
    var r = pick(window.Equations.getReactions()), wantR = !!rnd(2);
    var want = r.substances.filter(function (s) { return (s.type === 'reactif') === wantR; });
    var other = r.substances.filter(function (s) { return (s.type === 'reactif') !== wantR; });
    var phrase = r.template.replace(/\{(\d+)\}/g, function (_, i) { return '<b>' + r.substances[+i].label + '</b>'; });
    return mk('Quel est ' + (wantR ? 'un réactif' : 'un produit') + ' de cette transformation ?', subName(pick(want)),
      shuffle(other).map(subName), {
        visual: '<p class="qcm-phrase">' + phrase + '</p>',
        explain: 'Les réactifs sont les substances de départ (état initial), les produits celles obtenues à la fin (état final).'
      });
  }

  function balanced(subs) {
    var t = {};
    subs.forEach(function (s) {
      var c = window.Molecules.parseFormulaInput(s.f);
      Object.keys(c).forEach(function (k) { t[k] = (t[k] || 0) + c[k] * s.c * (s.r ? 1 : -1); });
    });
    return Object.keys(t).every(function (k) { return t[k] === 0; });
  }
  function equationHTML(subs) {
    function side(r) {
      return subs.filter(function (s) { return s.r === r; }).map(function (s) { return (s.c > 1 ? s.c + ' ' : '') + sub(s.f); }).join(' + ');
    }
    return big(side(true) + ' → ' + side(false));
  }
  function equation() {
    var k = rnd(4);
    if (k === 2) return mk('Lors d\'une transformation chimique, les atomes :', 'sont conservés', ['disparaissent', 'se transforment en d\'autres atomes'],
      { explain: 'Principe de Lavoisier : rien ne se perd, rien ne se crée, tout se transforme.' });
    if (k === 3) return mk('Dans une équation chimique, les réactifs s\'écrivent :', 'avant la flèche', [], { fixed: ['avant la flèche', 'après la flèche'] });
    var b = pick(window.Equations.getBalanceBank()), subs = [];
    b.r.forEach(function (x) { subs.push({ f: x[0], c: x[1], r: true }); });
    b.p.forEach(function (x) { subs.push({ f: x[0], c: x[1], r: false }); });
    var ok = !!rnd(2);
    if (!ok) {
      var cand = shuffle(subs);
      for (var i = 0; i < cand.length; i++) {
        var old = cand[i].c;
        cand[i].c = old > 1 ? 1 : 2;
        if (!balanced(subs)) break;
        cand[i].c = old;
      }
    }
    var isBal = balanced(subs);
    return mk('Cette équation chimique est-elle équilibrée ?', isBal ? 'Oui' : 'Non', [], {
      visual: equationHTML(subs), fixed: ['Oui', 'Non'],
      explain: 'Compte les atomes de chaque sorte de chaque côté de la flèche : ils doivent être les mêmes.'
    });
  }

  var TRANSFO = [
    ['Un glaçon qui fond', false], ['De l\'eau qui bout dans une casserole', false], ['De la buée sur une vitre froide', false],
    ['Du sel qui se dissout dans l\'eau', false], ['Du chocolat qui fond au soleil', false],
    ['Du bicarbonate de soude versé dans du vinaigre : des bulles de gaz apparaissent', true],
    ['La combustion du bois dans une cheminée', true], ['Un clou en fer qui rouille', true],
    ['Du zinc plongé dans de l\'acide chlorhydrique : un gaz se dégage', true],
    ['Du sucre chauffé qui devient noir (carbone) en dégageant de l\'eau', true]
  ];
  function transfo() {
    if (!rnd(4)) return mk('Il y a une transformation chimique lorsque :', 'de nouvelles molécules apparaissent',
      ['la matière change d\'état', 'les molécules restent les mêmes']);
    var t = pick(TRANSFO);
    return mk('« ' + t[0] + ' » est une transformation :', t[1] ? 'chimique' : 'physique', [], {
      fixed: ['physique', 'chimique'],
      explain: 'Transformation chimique : on ne retrouve pas les mêmes molécules entre l\'état initial et l\'état final.'
    });
  }

  // ================= La combustion (js/combustion.js) =================
  var ROLE3 = ['la chaleur', 'le comburant', 'le combustible'];
  function feu() {
    var k = rnd(10);
    if (k === 0) return mk('Pour qu\'une combustion se produise, il faut :', 'un combustible, un comburant et une source de chaleur',
      ['un combustible et de l\'eau', 'un comburant et du dioxyde de carbone'], { explain: 'Ce sont les trois éléments du triangle du feu.' });
    if (k === 1) return mk('Le comburant le plus courant est :', 'le dioxygène de l\'air', ['le diazote de l\'air', 'le dioxyde de carbone']);
    if (k === 2) return mk('Un combustible est une matière :', 'capable de brûler', ['qui empêche le feu de prendre', 'qui permet à une autre matière de brûler'],
      { explain: 'Le combustible brûle ; le comburant (souvent le dioxygène) lui permet de brûler.' });
    if (k === 3) return mk('Une combustion est une transformation :', 'chimique qui libère beaucoup de chaleur', ['physique', 'chimique qui absorbe de la chaleur']);
    if (k === 4) return trueFalse('Il y a du dioxygène partout dans l\'air : une combustion mal maîtrisée pourrait enflammer tout l\'air d\'une pièce.', false,
      'L\'air contient du comburant, mais pas de combustible : il ne peut pas brûler tout seul.');
    if (k === 5) return trueFalse('Dans du dioxygène pur, une combustion est plus intense que dans l\'air.', true, 'L\'air ne contient qu\'environ 20 % de dioxygène : avec plus de comburant, la combustion est plus vive.');
    if (k === 6) return mk('Sur un feu de casserole d\'huile, il ne faut <b>jamais</b> :', 'jeter de l\'eau', ['poser un couvercle', 'couper la plaque'],
      { explain: 'L\'eau se vaporise d\'un coup au fond de l\'huile brûlante et projette l\'huile enflammée.' });
    var M = [['Jeter de l\'eau sur un feu de bois', 0], ['Poser une couverture anti-feu sur un feu', 1], ['Poser un couvercle sur une casserole en feu', 1],
      ['Fermer le robinet d\'un feu de gaz', 2], ['Couper les arbres devant un feu de forêt (pare-feu)', 2], ['Arroser un feu de papiers', 0]], m = pick(M);
    return mk(m[0] + ' prive le feu :', 'de ' + ROLE3[m[1]].replace(/^la /, '').replace(/^le /, ''), ROLE3.filter(function (x, i) { return i !== m[1]; }).map(function (x) { return 'de ' + x.replace(/^la /, '').replace(/^le /, ''); }),
      { explain: 'L\'eau refroidit (elle supprime la chaleur), on étouffe un feu en le privant d\'air (le comburant), on peut aussi retirer ce qui brûle (le combustible).' });
  }
  function CBQ() { return window.Combustion; }
  function combu() {
    var k = rnd(7);
    if (k === 0) return mk('Dans la combustion du méthane, le comburant est :', 'le dioxygène', ['le méthane', 'l\'eau']);
    if (k === 1) return mk('Les produits de la combustion du méthane sont :', 'le dioxyde de carbone et l\'eau', ['le méthane et le dioxygène', 'le carbone et le dihydrogène'],
      { explain: 'CH₄ + 2 O₂ → CO₂ + 2 H₂O : les produits sont écrits après la flèche.' });
    if (k === 2) return mk('La combustion du carbone produit :', 'du dioxyde de carbone', ['de l\'eau', 'du dioxygène'], { visual: big('C + O₂ → ?') });
    if (k === 3) return trueFalse('La combustion du méthane produit 2 fois plus d\'eau que de dioxyde de carbone.', true, 'CH₄ + 2 O₂ → CO₂ + 2 H₂O : 2 H₂O pour 1 CO₂.');
    if (k === 4) return mk('Un moteur qui brûle du dihydrogène rejette :', 'seulement de l\'eau', ['du dioxyde de carbone', 'du méthane'], { visual: big('2 H₂ + O₂ → 2 H₂O') });
    var e = pick(CBQ().EQS.filter(function (x) { return x.r.length === 2; }));
    if (k === 5) {
      var fuel = e.r[0][0];
      return mk('Dans cette combustion, le combustible est :', sub(fuel), [sub('O2')].concat(e.p.map(function (x) { return sub(x[0]); })),
        { visual: big(CBQ().eqText(e)), explain: 'Le dioxygène O₂ est le comburant ; le combustible est l\'autre réactif.' });
    }
    var coefs = e.r.concat(e.p).map(function (x) { return x[1]; }), ok = !!rnd(2);
    if (!ok) { var i = rnd(coefs.length); coefs[i] = coefs[i] > 1 ? coefs[i] - 1 : coefs[i] + 1; }
    return mk('Cette équation de combustion est-elle équilibrée ?', ok ? 'Oui' : 'Non', [], {
      visual: big(CBQ().eqText(e, coefs)), fixed: ['Oui', 'Non'],
      explain: 'Compte les atomes de chaque sorte de chaque côté de la flèche : ils doivent être les mêmes.' });
  }
  var MASSQ = [
    ['Une bougie brûle, posée sur une balance, à l\'air libre. La masse affichée :', 0, 'Les produits (dioxyde de carbone et eau) sont des gaz qui s\'échappent.'],
    ['Du charbon de bois brûle sur une balance, à l\'air libre. La masse affichée :', 0, 'Le dioxyde de carbone produit est un gaz qui s\'échappe.'],
    ['De l\'alcool brûle dans une coupelle posée sur une balance, à l\'air libre. La masse affichée :', 0, 'Les produits (dioxyde de carbone et eau) sont des gaz qui s\'échappent.'],
    ['De la paille de fer brûle sur une balance, à l\'air libre. La masse affichée :', 1, 'Le fer se combine au dioxygène de l\'air : l\'oxyde de fer formé, un solide, reste sur la balance.'],
    ['Une bougie brûle dans un bocal fermé posé sur une balance. La masse affichée :', 2, 'Récipient fermé : rien n\'entre et rien ne sort, la masse est conservée.'],
    ['De la paille de fer brûle dans un bocal fermé posé sur une balance. La masse affichée :', 2, 'Récipient fermé : rien n\'entre et rien ne sort, la masse est conservée.']
  ];
  function cbmasse() {
    if (!rnd(5)) return trueFalse('Pendant une combustion, des atomes disparaissent.', false, 'Les atomes sont conservés : ils se réarrangent pour former les produits.');
    var m = pick(MASSQ), ch = ['diminue', 'augmente', 'ne change pas'];
    return mk(m[0], ch[m[1]], [], { fixed: ch, explain: m[2] });
  }

  // ================= Questions de 3e =================
  var PART = [
    ['Le proton a une charge électrique :', 'positive', ['négative', 'nulle (il est neutre)']],
    ['Le neutron a une charge électrique :', 'nulle (il est neutre)', ['positive', 'négative']],
    ['L\'électron a une charge électrique :', 'négative', ['positive', 'nulle (il est neutre)']],
    ['Les électrons se trouvent :', 'autour du noyau', ['dans le noyau', 'collés aux neutrons']],
    ['Le noyau d\'un atome contient :', 'des protons et des neutrons', ['des protons et des électrons', 'uniquement des électrons']],
    ['Un atome est électriquement :', 'neutre', ['positif', 'négatif']],
    ['Un atome possède toujours autant :', 'de protons que d\'électrons', ['de protons que de neutrons', 'de neutrons que d\'électrons']],
    ['Le nom d\'un atome dépend de son nombre :', 'de protons', ['de neutrons', 'd\'électrons']],
    ['Les nucléons sont :', 'les protons et les neutrons', ['les protons et les électrons', 'les neutrons et les électrons']],
    ['On connaît aujourd\'hui environ :', '118 types d\'atomes', ['20 types d\'atomes', 'un million de types d\'atomes']]
  ];
  function particules() { var p = pick(PART); return mk(p[0], p[1], p[2]); }

  function ecriture() {
    // Atomes 1 à 18, comme le tableau périodique affiché par l'appli
    var els = window.Units.getAll().filter(function (e) { return e.z <= 18; }), el = pick(els), A = el.mass, Z = el.z, N = A - Z;
    if (!rnd(4)) {
      var near = els.filter(function (e) { return Math.abs(e.z - Z) <= 3 && e !== el; });
      var lab = function (e) { return e.name + ' (' + e.symbol + ')'; };
      return mk('Quel atome possède ' + plural(Z, 'proton') + ' ?', lab(el), shuffle(near).map(lab), { pt: true });
    }
    var w = pick([['protons', Z, [A, N]], ['neutrons', N, [A, Z]], ['électrons', Z, [N, A]], ['nucléons', A, [Z, N]]]);
    return mk('D\'après son écriture conventionnelle, combien ' + (/^[aeiouyé]/.test(w[0]) ? 'd\'' : 'de ') + '<b>' + w[0] + '</b> possède cet atome ?', String(w[1]),
      nearBads(w[1], w[2]).map(String), {
        visual: '<div class="atom-cell qcm-cell">' + window.AtomKit.cellHTML(el, 0) + '</div>',
        explain: 'En haut : les nucléons. En bas : les protons (le numéro atomique). Électrons = protons ; neutrons = nucléons − protons.'
      });
  }

  function ion() {
    var k = rnd(5);
    if (k === 4) {
      var p = !!rnd(2);
      return mk('Un ion ' + (p ? 'positif' : 'négatif') + ' est un atome qui a :', p ? 'perdu des électrons' : 'gagné des électrons',
        [p ? 'gagné des électrons' : 'perdu des électrons', p ? 'gagné des protons' : 'perdu des protons']);
    }
    var it = pick(window.Ions.pools.ions), el = window.Units.getByZ(it.z), c = it.charge, n = Math.abs(c), t = ionTxt(el.symbol, c);
    if (k === 0) {
      var v = c > 0 ? 'perdu ' : 'gagné ', o = c > 0 ? 'gagné ' : 'perdu ';
      return mk('L\'ion ' + t + ' est un atome ' + de(el.name) + ' qui a :', v + plural(n, 'électron'),
        [o + plural(n, 'électron'), v + plural(n + 1, 'électron')]);
    }
    if (k === 1) return mk('L\'ion ' + t + ' est :', c > 0 ? 'un ion positif' : 'un ion négatif', [], { fixed: ['un ion positif', 'un ion négatif'] });
    var e = it.z - c;
    return mk('Combien d\'électrons possède l\'ion ' + t + ' ?', String(e), nearBads(e, [it.z, it.z + c]).map(String), {
      pt: true, explain: 'L\'atome ' + de(el.name) + ' a ' + plural(it.z, 'électron') + ' ; l\'ion en a ' + (c > 0 ? 'perdu ' : 'gagné ') + n + '.'
    });
  }

  function tests() {
    var L = window.Lab, T = L.data.tests;
    function ionK(key) { return L.ionHTML(L.data.ions.filter(function (i) { return i.key === key; })[0]); }
    var k = rnd(5);
    if (k === 0) {
      var key = pick(['Cu2+', 'Fe2+', 'Fe3+']);
      return mk('Avec la soude, un précipité <b>' + T.naoh[key] + '</b> révèle la présence de l\'ion :', ionK(key),
        ['Cu2+', 'Fe2+', 'Fe3+'].filter(function (x) { return x !== key; }).map(ionK));
    }
    if (k === 1) {
      var key2 = pick(Object.keys(T.naoh));
      return mk('Avec la soude, l\'ion ' + ionK(key2) + ' forme un précipité :', T.naoh[key2],
        shuffle(['bleu', 'vert', 'rouille', 'blanc'].filter(function (x) { return x !== T.naoh[key2]; })));
    }
    if (k === 2) return mk('Le nitrate d\'argent forme un précipité blanc avec l\'ion :', ionK('Cl-'), shuffle(['Na+', 'Cu2+', 'Fe2+', 'Zn2+']).map(ionK));
    if (k === 3) {
      var fk = pick(Object.keys(T.flame));
      return mk('Au test à la flamme, une flamme <b>' + T.flame[fk].name + '</b> révèle la présence de l\'ion :', ionK(fk),
        shuffle(Object.keys(T.flame).filter(function (x) { return x !== fk; })).map(ionK));
    }
    return mk('Quel réactif permet de mettre en évidence l\'ion ' + ionK('Cl-') + ' ?', 'le nitrate d\'argent', ['la soude', 'l\'eau']);
  }

  // Bandelette de papier pH colorée, avec la gamme de la boîte
  function stripHTML(v) {
    var P = window.PhLab;
    return '<div class="qcm-strip">' + P.wheelSVG({ cls: 'qcm-wheel' }) + '<div class="qcm-strip__paper" style="background:' + P.colorAt(v) + '"></div></div>';
  }
  function ph() {
    var k = rnd(9), P = window.PhLab, KIND = ['acide', 'neutre', 'basique'];
    if (k === 6) {
      // Comparaison de deux solutions dont le pH est donné
      var two = shuffle(P.SUBS).filter(function (s, i, a) { return a.findIndex(function (x) { return x.ph === s.ph; }) === i; }).slice(0, 2);
      var more = !!rnd(2), a = two[0], b = two[1];
      var isTrue = more ? a.ph < b.ph : a.ph > b.ph;
      var art = function (n) {
        var l = n.charAt(0).toLowerCase() + n.slice(1);
        if (/^[aeiou]/.test(l)) return 'l\'' + l;
        return (l === 'soude' ? 'la ' : 'le ') + l;
      };
      var A = art(a.n);
      return trueFalse(A.charAt(0).toUpperCase() + A.slice(1) + ' (pH = ' + P.phTxt(a.ph) + ') est plus ' + (more ? 'acide' : 'basique') + ' que ' + art(b.n) + ' (pH = ' + P.phTxt(b.ph) + ').',
        isTrue, 'Plus le pH est petit, plus la solution est acide ; plus il est grand, plus elle est basique.');
    }
    if (k === 7) {
      var sv = pick([1, 2, 3, 4, 5, 7, 9, 10, 11, 12, 13]);
      return mk('Une goutte de solution a coloré cette bandelette de papier pH. La solution est :', P.kindOf(sv), [], {
        visual: stripHTML(sv), fixed: KIND, explain: 'La couleur de la bandelette correspond à un pH de ' + sv + '.'
      });
    }
    if (k === 8) {
      var iv = pick([1, 3, 5, 7, 7, 9, 11, 13]), n = P.counts(iv), half = function (x) { return Math.max(1, Math.round(x / 2)); };
      return mk('Ce bécher représente les ions ' + ionTxt('H', 1) + ' et ' + ionTxt('HO', -1) + ' d\'une solution. Elle est :', P.kindOf(iv), [], {
        visual: '<div class="qcm-beaker-ions">' + P.ionsSVG(half(n.h), half(n.ho)) + '</div>', fixed: KIND,
        explain: 'Plus d\'ions H⁺ : acide ; plus d\'ions HO⁻ : basique ; autant des deux : neutre.'
      });
    }
    if (k === 0) {
      var v = rnd(15);
      return mk('Une solution de <b>pH = ' + v + '</b> est :', v < 7 ? 'acide' : (v === 7 ? 'neutre' : 'basique'), [], {
        fixed: ['acide', 'neutre', 'basique'], explain: 'pH inférieur à 7 : acide ; égal à 7 : neutre ; supérieur à 7 : basique.'
      });
    }
    var H = ionTxt('H', 1), HO = ionTxt('HO', -1);
    if (k === 1) return mk('Les ions responsables du caractère <b>acide</b> d\'une solution sont les ions :', H, [HO, ionTxt('Na', 1)]);
    if (k === 2) return mk('Les ions responsables du caractère <b>basique</b> d\'une solution sont les ions :', HO, [H, ionTxt('Cl', -1)]);
    if (k === 3) return mk('Le pH d\'une solution se mesure avec :', 'du papier pH ou un pH-mètre', ['un thermomètre', 'une balance']);
    if (k === 4) {
      var vals = shuffle([1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13]).slice(0, 3), min = Math.min.apply(null, vals);
      return mk('Quelle solution est la plus acide ?', 'pH = ' + min, vals.filter(function (x) { return x !== min; }).map(function (x) { return 'pH = ' + x; }),
        { explain: 'Plus le pH est petit, plus la solution est acide.' });
    }
    return mk('Une solution qui contient autant d\'ions ' + H + ' que d\'ions ' + HO + ' est :', 'neutre', [], { fixed: ['acide', 'neutre', 'basique'] });
  }

  // ================= Les mouvements (module physique) =================
  var TRAJ = ['rectiligne', 'circulaire', 'curviligne'], VAR = ['accéléré', 'uniforme', 'ralenti'];
  var TK = { rect: 0, circ: 1, curv: 2 }, VK = { acc: 0, uni: 1, ral: 2 };
  function nb(x) { return String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function dec(x) { return nb(Math.round(x * 100) / 100).replace('.', ','); }
  function frac(a, b) { return '<span class="mv-frac"><span>' + a + '</span><span>' + b + '</span></span>'; }

  // Positions successives d'un objet (intervalles de temps égaux), sens du mouvement donné par la flèche.
  // path : 'rect', 'circ' ou 'curv' ; speed : 'acc' (écarts qui grandissent), 'uni' (écarts égaux) ou 'ral'
  function chronoSVG(path, speed) {
    function P(u) {
      if (path === 'circ') { var a = -Math.PI / 2 + u * 1.7 * Math.PI; return [60 + 22 * Math.cos(a), 32 + 22 * Math.sin(a)]; }
      var x = 12 + 92 * u;
      return [x, path === 'rect' ? 32 : 32 + 15 * Math.sin(u * 2 * Math.PI + .3)];
    }
    var line = '', dots = '', n = 8, i;
    for (i = 0; i <= 40; i++) { var p = P(-.02 + 1.1 * i / 40); line += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
    for (i = 0; i < n; i++) {
      var s = i / (n - 1), u = speed === 'acc' ? s * s : speed === 'ral' ? 1 - (1 - s) * (1 - s) : s, q = P(u);
      dots += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="2.6" fill="#E8590C"/>';
    }
    var e = P(1.08), f = P(1.03), ang = Math.atan2(e[1] - f[1], e[0] - f[0]) * 180 / Math.PI;
    return '<svg class="qcm-svg" viewBox="0 0 120 64" aria-hidden="true"><rect x="1" y="1" width="118" height="62" rx="6" fill="#FFF8F1" stroke="#F0C9A4"/>' +
      '<path d="' + line + '" fill="none" stroke="#F0B47A" stroke-width="1.4" stroke-dasharray="3 3"/>' + dots +
      '<path d="M0 -3.5L6 0L0 3.5z" fill="#5E2E00" transform="translate(' + e[0].toFixed(1) + ' ' + e[1].toFixed(1) + ') rotate(' + ang.toFixed(0) + ')"/></svg>';
  }
  // Vitesse au cours du temps : droite qui monte, plate ou qui descend
  function vgraphSVG(speed) {
    var d = { acc: 'M18 48L100 14', uni: 'M18 30H100', ral: 'M18 14L100 48' }[speed];
    return '<svg class="qcm-svg" viewBox="0 0 110 64" aria-hidden="true"><path d="M14 4V56H106" fill="none" stroke="#3B4652" stroke-width="1.4"/>' +
      '<text x="17" y="8" font-size="6" font-weight="700" fill="#3B4652">vitesse</text><text x="106" y="63" font-size="6" font-weight="700" text-anchor="end" fill="#3B4652">temps</text>' +
      '<path d="' + d + '" fill="none" stroke="#1F2E48" stroke-width="2.8" stroke-linecap="round"/></svg>';
  }
  var CHRONO_TXT = 'Les points marquent les positions de l\'objet à intervalles de temps égaux.';
  var CHRONO_EXPL = 'Plus les points sont écartés, plus l\'objet va vite : écarts qui grandissent, accéléré ; écarts égaux, uniforme ; écarts qui diminuent, ralenti.';

  var OBJETS = [
    ['une nacelle de grande roue', 'circ'], ['une fusée qui décolle à la verticale', 'rect'], ['un ascenseur', 'rect'],
    ['un train sur une voie toute droite', 'rect'], ['la pointe de l\'aiguille d\'une horloge', 'circ'], ['un enfant sur un manège', 'circ'],
    ['un ballon de basket lancé vers le panier', 'curv'], ['une feuille morte qui tombe en virevoltant', 'curv'], ['un skieur qui fait du slalom', 'curv'],
    ['une bille lâchée qui tombe tout droit', 'rect'], ['un papillon qui vole de fleur en fleur', 'curv'], ['une voiture qui fait le tour d\'un rond-point', 'circ']
  ];
  function traj() {
    var k = rnd(4);
    if (k === 3) return mk('La trajectoire d\'un objet est :', 'la ligne qui relie toutes ses positions successives', ['la distance qu\'il parcourt', 'sa vitesse au cours du temps']);
    if (k === 2) {
      var p = pick(['rect', 'circ', 'curv']);
      return mk('Ces points marquent les positions successives d\'un objet. Sa trajectoire est :', TRAJ[TK[p]], [], {
        visual: chronoSVG(p, 'uni'), fixed: TRAJ, explain: 'Ligne droite : rectiligne ; cercle : circulaire ; toute autre courbe : curviligne.'
      });
    }
    var o = pick(OBJETS);
    return mk('Quelle est la trajectoire ' + (/^la /.test(o[0]) ? 'de ' : 'd\'') + o[0] + ' ?', TRAJ[TK[o[1]]], [], {
      fixed: TRAJ, explain: 'Ligne droite : rectiligne ; cercle : circulaire ; toute autre courbe : curviligne.'
    });
  }

  // [situation, par rapport à quoi, objet observé, en mouvement ?]
  var REFS = [
    ['Un passager est assis dans un train qui roule.', 'au wagon', 'le passager', false],
    ['Un passager est assis dans un train qui roule.', 'au quai de la gare', 'le passager', true],
    ['Un cycliste roule sur une route.', 'à son vélo', 'le cycliste', false],
    ['Un cycliste roule sur une route.', 'à la route', 'le cycliste', true],
    ['Une personne pédale sur un vélo d\'appartement.', 'au sol de la pièce', 'la personne', false],
    ['Un enfant est assis sur un manège qui tourne.', 'à son cheval de bois', 'l\'enfant', false],
    ['Un enfant est assis sur un manège qui tourne.', 'à ses parents qui le regardent', 'l\'enfant', true],
    ['Une conductrice roule sur l\'autoroute.', 'à son siège', 'la conductrice', false],
    ['Une conductrice roule sur l\'autoroute.', 'aux arbres du bord de la route', 'la conductrice', true],
    ['Une valise est posée sur un tapis roulant d\'aéroport.', 'au tapis roulant', 'la valise', false],
    ['Une valise est posée sur un tapis roulant d\'aéroport.', 'au sol de l\'aéroport', 'la valise', true]
  ];
  var REF3 = ['terrestre', 'géocentrique', 'héliocentrique'];
  function refer() {
    var k = rnd(6);
    if (k <= 2) {
      var r = pick(REFS);
      return mk(r[0] + ' Par rapport ' + r[1] + ', ' + r[2] + ' est :', r[3] ? 'en mouvement' : 'immobile', [], {
        visual: '', fixed: ['immobile', 'en mouvement'], explain: 'On regarde si sa position change par rapport à la référence choisie.'
      });
    }
    if (k === 3) {
      var w = pick([['le mouvement d\'un ballon de football', 0], ['le mouvement de la Lune autour de la Terre', 1], ['le mouvement d\'un satellite autour de la Terre', 1],
        ['le mouvement de la Terre autour du Soleil', 2], ['le mouvement de Mars autour du Soleil', 2], ['le mouvement d\'une voiture sur une route', 0]]);
      return mk('Pour étudier ' + w[0] + ', on choisit le référentiel :', REF3[w[1]], [], {
        fixed: REF3, explain: 'Terrestre : le sol ; géocentrique : le centre de la Terre ; héliocentrique : le centre du Soleil.'
      });
    }
    if (k === 4) {
      var i = rnd(3), REFD = ['le sol (la Terre)', 'le centre de la Terre', 'le centre du Soleil'];
      return mk('La référence du référentiel <b>' + REF3[i] + '</b> est :', REFD[i], REFD.filter(function (x, j) { return j !== i; }));
    }
    return pick([
      function () { return trueFalse('La trajectoire d\'un objet dépend du référentiel choisi.', true, 'Exemple : sur une route droite, une voiture a une trajectoire rectiligne ; vue depuis l\'espace, elle tourne avec la Terre.'); },
      function () { return trueFalse('Un même objet peut être immobile dans un référentiel et en mouvement dans un autre.', true, 'Le passager d\'un train est immobile par rapport au wagon et en mouvement par rapport au quai.'); },
      function () { return trueFalse('Pour décrire un mouvement, il est inutile de préciser le référentiel.', false, 'Il faut toujours préciser par rapport à quoi on observe le mouvement.'); }
    ])();
  }

  function chrono() {
    var s = pick(['acc', 'uni', 'ral']);
    if (rnd(3)) {
      return mk(CHRONO_TXT + ' Le mouvement de l\'objet est :', VAR[VK[s]], [], {
        visual: chronoSVG(pick(['rect', 'curv', 'circ']), s), fixed: VAR, explain: CHRONO_EXPL
      });
    }
    var t = { acc: 'de plus en plus écartés', uni: 'toujours à la même distance les uns des autres', ral: 'de plus en plus serrés' }[s];
    return mk('Les positions d\'un objet sont marquées à intervalles de temps égaux. Les points sont ' + t + ' : le mouvement est :', VAR[VK[s]], [], {
      fixed: VAR, explain: CHRONO_EXPL
    });
  }

  var SITU = [
    ['Une voiture qui freine devant un feu rouge', 'ral'], ['Un sprinteur juste après le départ d\'un 100 m', 'acc'],
    ['Un TGV qui roule toujours à 300 km/h', 'uni'], ['Une pomme qui tombe d\'un arbre', 'acc'],
    ['Un avion qui se pose et freine sur la piste', 'ral'], ['Un tapis roulant d\'aéroport', 'uni'], ['Une moto qui démarre', 'acc']
  ];
  function vgraph() {
    var k = rnd(3), s = pick(['acc', 'uni', 'ral']);
    if (k === 0) return mk('Ce graphique montre la vitesse d\'un objet au cours du temps. Son mouvement est :', VAR[VK[s]], [], {
      visual: vgraphSVG(s), fixed: VAR, explain: 'La courbe monte : accéléré ; elle reste plate : uniforme ; elle descend : ralenti.'
    });
    if (k === 1) return mk('Quand la vitesse d\'un objet ' + { acc: 'augmente', uni: 'reste constante', ral: 'diminue' }[s] + ', son mouvement est :', VAR[VK[s]], [], { fixed: VAR });
    var x = pick(SITU);
    return mk(x[0] + ' a un mouvement :', VAR[VK[x[1]]], [], { fixed: VAR });
  }

  // Décrire un mouvement en deux mots (3e)
  var DESC = [
    ['Une voiture qui démarre sur une route toute droite', 'rect', 'acc'], ['Une nacelle de grande roue qui tourne à vitesse constante', 'circ', 'uni'],
    ['Un skieur qui ralentit en faisant des virages', 'curv', 'ral'], ['Un TGV qui freine en ligne droite avant d\'entrer en gare', 'rect', 'ral'],
    ['Une fusée qui décolle à la verticale', 'rect', 'acc'], ['Un satellite qui tourne autour de la Terre à vitesse constante', 'circ', 'uni'],
    ['Un manège qui s\'arrête de tourner', 'circ', 'ral'], ['Un ascenseur qui monte à vitesse constante', 'rect', 'uni']
  ];
  function words(p, s) { return 'mouvement ' + TRAJ[TK[p]] + ' ' + VAR[VK[s]]; }
  function wrongWords(p, s) {
    var ps = ['rect', 'circ', 'curv'].filter(function (x) { return x !== p; }), ss = ['acc', 'uni', 'ral'].filter(function (x) { return x !== s; });
    return shuffle([words(p, pick(ss)), words(pick(ps), s), words(pick(ps), pick(ss))]);
  }
  function decrire() {
    if (rnd(2)) {
      var p = pick(['rect', 'circ', 'curv']), s = pick(['acc', 'uni', 'ral']);
      return mk(CHRONO_TXT + ' Comment décrire ce mouvement ?', words(p, s), wrongWords(p, s), {
        visual: chronoSVG(p, s), explain: 'Un mot pour la trajectoire, un mot pour la variation de la vitesse. ' + CHRONO_EXPL
      });
    }
    var d = pick(DESC);
    return mk(d[0] + ' : comment décrire son mouvement ?', words(d[1], d[2]), wrongWords(d[1], d[2]), { explain: 'Un mot pour la trajectoire, un mot pour la variation de la vitesse.' });
  }

  function vitesse() {
    var k = rnd(7), V = '<b>v</b>', D = '<b>d</b>', T = '<b>t</b>';
    if (k === 0) return mk('La formule qui permet de calculer une vitesse est :', V + ' = ' + frac(D, T), [V + ' = ' + D + ' × ' + T, V + ' = ' + frac(T, D)]);
    if (k === 1) return mk('La formule qui permet de calculer une distance parcourue est :', D + ' = ' + V + ' × ' + T, [D + ' = ' + frac(V, T), D + ' = ' + frac(T, V)]);
    if (k === 2) return mk('La formule qui permet de calculer un temps de parcours est :', T + ' = ' + frac(D, V), [T + ' = ' + V + ' × ' + D, T + ' = ' + frac(V, D)]);
    if (k === 3) return mk('L\'unité officielle de la vitesse est :', 'le mètre par seconde (m/s)', ['le mètre (m)', 'la seconde (s)'],
      { explain: 'La vitesse est une distance (en m) divisée par un temps (en s) : elle s\'exprime en m/s.' });
    var p = window.Mouvement.Vitesse.problem();
    if (k === 4) return mk(p.who + ' parcourt ' + nb(p.d) + ' m en ' + nb(p.t) + ' s. Sa vitesse est :', p.v + ' m/s', [nb(p.d * p.t) + ' m/s', dec(p.t / p.d) + ' m/s'],
      { explain: 'v = d / t = ' + nb(p.d) + ' / ' + nb(p.t) + ' = ' + p.v + ' m/s' });
    if (k === 5) return mk(p.who + ' se déplace à ' + p.v + ' m/s pendant ' + nb(p.t) + ' s. La distance parcourue est :', nb(p.d) + ' m', [nb(p.v + p.t) + ' m', nb(p.d * 60) + ' m'],
      { explain: 'd = v × t = ' + p.v + ' × ' + nb(p.t) + ' = ' + nb(p.d) + ' m' });
    return mk(p.who + ' se déplace à ' + p.v + ' m/s et parcourt ' + nb(p.d) + ' m. Le temps de parcours est :', nb(p.t) + ' s', [nb(p.d * p.v) + ' s', nb(p.d + p.v) + ' s'],
      { explain: 't = d / v = ' + nb(p.d) + ' / ' + p.v + ' = ' + nb(p.t) + ' s' });
  }

  // ---------- La masse volumique (valeurs de js/masse.js) ----------
  function MAT() { return window.Masse.MATS; }
  function kgL(x) { return dec(x) + ' kg/L'; }
  var RHO = '<b>ρ</b>', MM = '<b>m</b>', VV = '<b>V</b>';
  function rho() {
    var k = rnd(7);
    if (k === 0) return mk('La masse volumique d\'une matière, c\'est :', 'la masse d\'1L de cette matière', ['le volume d\'1 kg de cette matière', 'la masse de toute la matière']);
    if (k === 1) return mk('En classe, on exprime la masse volumique en :', 'kilogrammes par litre (kg/L)', ['kilogrammes (kg)', 'litres (L)']);
    if (k === 2) return mk('La formule qui permet de calculer une masse volumique est :', RHO + ' = ' + frac(MM, VV), [RHO + ' = ' + MM + ' × ' + VV, RHO + ' = ' + frac(VV, MM)]);
    if (k === 3) return mk('La formule qui permet de calculer une masse est :', MM + ' = ' + RHO + ' × ' + VV, [MM + ' = ' + frac(RHO, VV), MM + ' = ' + frac(VV, RHO)]);
    if (k === 4) return mk('La formule qui permet de calculer un volume est :', VV + ' = ' + frac(MM, RHO), [VV + ' = ' + MM + ' × ' + RHO, VV + ' = ' + frac(RHO, MM)]);
    if (k === 5) return mk('Le symbole de la masse volumique est :', 'ρ (la lettre grecque « rhô »)', ['m', 'V']);
    var key = pick(['huile', 'miel', 'sirop', 'eausalee', 'glycerine', 'sable', 'sel', 'sucre']), m = MAT()[key], V = pick([2, 4, 0.5]), M = m.rho * V;
    return mk(dec(V) + 'L ' + de(m.nom) + ' pèsent ' + dec(M) + ' kg. Sa masse volumique est :', kgL(m.rho), [kgL(M * V), kgL(V / M)],
      { explain: 'ρ = ' + frac(dec(M), dec(V)) + ' = ' + kgL(m.rho) });
  }
  function rhoCmp() {
    var k = rnd(4);
    if (k === 0) return trueFalse('Un kilo de plomb est plus lourd qu\'un kilo de plumes.', false, 'Un kilo, c\'est un kilo : les deux ont la même masse. Il faut beaucoup plus de plumes, c\'est tout.');
    if (k === 1) return trueFalse('Un litre de plomb est plus lourd qu\'un litre de plumes.', true, 'Pour le même volume, le plomb a une bien plus grande masse : sa masse volumique est plus grande.');
    var keys = Object.keys(MAT()).filter(function (x) { return x !== 'mercure'; }), a, b, n = 0;
    do { a = MAT()[pick(keys)]; b = MAT()[pick(keys)]; n++; } while ((a === b || Math.abs(a.rho - b.rho) < 0.05) && n < 50);
    if (k === 2) return mk('Qu\'est-ce qui pèse le plus lourd ?<br><small>Masses volumiques : ' + a.nom.toLowerCase() + ' ' + kgL(a.rho) + ' ; ' + b.nom.toLowerCase() + ' ' + kgL(b.rho) + '</small>',
      '1L ' + de(a.rho > b.rho ? a.nom : b.nom), ['1L ' + de(a.rho > b.rho ? b.nom : a.nom), 'les deux pèsent pareil'],
      { explain: 'Pour le même volume, la matière qui a la plus grande masse volumique est la plus lourde.' });
    return mk('Pour comparer deux matières, il faut peser :', 'le même volume de chacune', ['la même masse de chacune', 'tout ce qu\'on a de chacune']);
  }
  function flotte() {
    var k = rnd(4);
    if (k === 0) return mk('Dans un mélange hétérogène, la substance qui se place en bas est celle qui a :', 'la plus grande masse volumique', ['la plus grande masse', 'le plus grand volume']);
    if (k === 1) return mk('Un caillou de 0,3 kg est plus léger qu\'1L d\'eau (1 kg). Mis dans l\'eau, il :', 'coule', ['flotte'],
      { fixed: ['flotte', 'coule'], explain: 'Ce n\'est pas la masse qui compte : la masse volumique du caillou (environ 2,6 kg/L) est plus grande que celle de l\'eau.' });
    var objs = [['un bouchon de liège', 0.24], ['un cube de bois', 0.6], ['une bougie', 0.9], ['une brique en plastique', 1.2], ['une bille de verre', 2.5], ['un écrou en métal', 7.8]];
    if (k === 2) {
      var o = pick(objs), lk = pick(['eau', 'huile', 'miel'].filter(function (x) { return Math.abs(MAT()[x].rho - o[1]) > 0.05; })), liq = MAT()[lk];
      return mk('On met ' + o[0] + ' (' + kgL(o[1]) + ') dans ' + LIQART[lk] + ' (' + kgL(liq.rho) + '). ' + (/^une /.test(o[0]) ? 'Elle' : 'Il') + ' :',
        o[1] < liq.rho ? 'flotte' : 'coule', [o[1] < liq.rho ? 'coule' : 'flotte'], { fixed: ['flotte', 'coule'],
          explain: 'Un objet flotte si sa masse volumique est plus petite que celle du liquide, il coule si elle est plus grande.' });
    }
    var pairs = [['huile', 'eau'], ['eau', 'miel'], ['huile', 'miel'], ['alcool', 'huile'], ['eau', 'sirop'], ['eau', 'glycerine']], pr = pick(pairs);
    var up = MAT()[pr[0]], dn = MAT()[pr[1]], top = rnd(2) === 0, poured = top ? up : dn, under = top ? dn : up;
    return mk('On verse doucement ' + LIQART[poured === up ? pr[0] : pr[1]] + ' (' + kgL(poured.rho) + ') sur ' + LIQART[poured === up ? pr[1] : pr[0]] + ' (' + kgL(under.rho) + '). ' + (/^du /.test(LIQART[poured === up ? pr[0] : pr[1]]) ? 'Il' : 'Elle') + ' :',
      poured.rho < under.rho ? 'reste au-dessus' : 'passe en dessous', [poured.rho < under.rho ? 'passe en dessous' : 'reste au-dessus'],
      { fixed: ['reste au-dessus', 'passe en dessous'], explain: 'Le liquide qui a la plus petite masse volumique se place au-dessus.' });
  }
  var LIQART = { huile: 'de l\'huile', eau: 'de l\'eau', miel: 'du miel', alcool: 'de l\'alcool', sirop: 'du sirop', glycerine: 'de la glycérine' };

  var GEN = {
    rho: rho, rhoCmp: rhoCmp, flotte: flotte, feu: feu, combu: combu, cbmasse: cbmasse,
    etats: etats, micro: micro, gaz: gaz, palier: palier, formule: formule, reaction: reaction, equation: equation, transfo: transfo,
    particules: particules, ecriture: ecriture, ion: ion, tests: tests, ph: ph,
    traj: traj, refer: refer, chrono: chrono, vgraph: vgraph, decrire: decrire, vitesse: vitesse
  };
  // Thèmes du Challenge selon le module affiché (data-module de <html>, posé dans le <head>)
  // Thèmes par niveau du Challenge : le niveau 3e reprend tous ceux de 4e
  var C4 = document.documentElement.getAttribute('data-module') === 'physique'
    ? ['etats', 'micro', 'gaz', 'palier', 'rho', 'rhoCmp', 'flotte', 'traj', 'refer', 'chrono', 'vgraph']
    : ['formule', 'reaction', 'equation', 'transfo', 'feu', 'combu', 'cbmasse'];
  var CATS = { '4e': C4, '3e': C4.concat(document.documentElement.getAttribute('data-module') === 'physique'
    ? ['decrire', 'vitesse'] : ['particules', 'ecriture', 'ion', 'tests', 'ph']) };

  // Une question d'un des thèmes donnés (pas deux fois de suite le même thème, ni le même énoncé)
  var lastCat = null, lastQ = null;
  function make(cats) {
    var pool = cats.length > 1 ? cats.filter(function (c) { return c !== lastCat; }) : cats, q;
    lastCat = pick(pool);
    for (var t = 0; t < 6; t++) { q = GEN[lastCat](); if (q.q + q.visual !== lastQ) break; }
    lastQ = q.q + q.visual;
    return q;
  }

  // ---------- Affichage d'une question ----------
  // onAnswer(ok) est appelé dès le choix ; la bonne réponse est alors mise en évidence.
  function render(host, item, onAnswer) {
    host.innerHTML = '<div class="qcm-card">' +
      '<p class="qcm-q">' + item.q + '</p>' +
      (item.visual ? '<div class="qcm-visual">' + item.visual + '</div>' : '') +
      '<div class="qcm-choices' + (item.choices.length === 2 ? ' qcm-choices--2' : '') + '">' + item.choices.map(function (c, i) {
        return '<button type="button" class="qcm-choice" data-i="' + i + '">' + c + '</button>';
      }).join('') + '</div>' +
      (item.pt ? '<div class="ex-actions"><button type="button" class="btn-secondary qcm-pt">Tableau périodique</button></div>' : '') +
      '<p class="qcm-explain" hidden></p></div>';
    var done = false;
    host.querySelector('.qcm-choices').addEventListener('click', function (e) {
      var b = e.target.closest('.qcm-choice');
      if (!b || done) return;
      done = true;
      var i = +b.getAttribute('data-i'), ok = i === item.answer, btns = host.querySelectorAll('.qcm-choice');
      btns.forEach(function (x) { x.disabled = true; });
      btns[item.answer].classList.add('qcm-choice--ok');
      if (!ok) {
        b.classList.add('qcm-choice--bad');
        if (item.explain) { var ex = host.querySelector('.qcm-explain'); ex.innerHTML = item.explain; ex.hidden = false; }
      }
      onAnswer(ok);
    });
    var ptb = host.querySelector('.qcm-pt');
    if (ptb) ptb.addEventListener('click', showTable);
  }

  function showTable() {
    window.Pop.open('<h2 class="eq-catalog-title">Tableau périodique</h2><div class="pt-scroll" id="qcm-pt"></div>' +
      '<button type="button" class="btn-primary" data-pop="close">Fermer</button>');
    window.PeriodicTable.renderView($('qcm-pt'), 18);
  }

  // ---------- Entraînement (écran « screen-qcm ») ----------
  var train = { cats: null, score: { ok: 0, total: 0 } };
  function trainNext() {
    $('btn-qcm-next').style.display = 'none';
    render($('qcm-host'), make(train.cats), function (ok) {
      train.score.total++;
      if (ok) {
        train.score.ok++;
        var b = $('qcm-host').querySelector('.qcm-choice--ok');
        if (window.Confetti && b) { try { var r = b.getBoundingClientRect(); window.Confetti.burst($('confetti-canvas'), r.left + r.width / 2, r.top); } catch (e) { /* décoratif */ } }
      }
      $('qcm-score').textContent = 'Score : ' + train.score.ok + ' / ' + train.score.total;
      $('btn-qcm-next').style.display = '';
    });
  }
  function startTraining(title, cats) {
    train = { cats: cats, score: { ok: 0, total: 0 } };
    $('qcm-title').textContent = title;
    $('qcm-score').textContent = 'Score : 0 / 0';
    trainNext();
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('btn-qcm-next').addEventListener('click', trainNext);
  });

  return { CATS: CATS, make: make, render: render, startTraining: startTraining, microSVG: microSVG };
})();
