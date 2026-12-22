// lessons-data.js
// Contenu du mode Leçons. Une leçon se déroule sur l'écran d'un labo existant (host) :
//   start()        : remet le labo à zéro au début de la leçon
//   state()        : état du labo, transmis aux vérifications des consignes
//   steps          : consignes, de quatre sortes
//     { title, text }                          explication seule
//     { title, text, quiz: { q, choices, answer (indice dans choices), explain } }
//     { title, text, task, check(state, ctx), hold }  manipulation vérifiée automatiquement
//                                               (hold : durée en ms pendant laquelle la réussite doit durer, pour laisser observer)
//     { title, text, task, form: { fields: [{ key, label, expect(ctx) }] } }   valeurs à écrire
//   (setup(ctx) : appelé au début de la consigne ; cls : classe posée sur <body> pendant la consigne ;
//    prep(ctx) : remet le labo dans l'état de départ quand on reprend la consigne depuis la liste des étapes)
//   memo()         : fiche « À retenir » de fin de leçon
//   train          : { label, screen, start } entraînement proposé avec la leçon
window.LessonsData = (function () {
  'use strict';

  // module : Les Bases de la Physique ou Les Bases de la Chimie (voir js/app.js) ; chaque groupe (chapitre) numérote ses leçons à partir de 1
  var GROUPS = [
    { name: 'Les transformations physiques', module: 'physique' },
    // soon : boutons « Bientôt » (inutilisables), par ex. soon: ['t5'], pour voir le dégradé complet des couleurs du groupe
    { name: 'La masse volumique', module: 'physique' },
    { name: 'Molécules et transformations', module: 'chimie' },
    { name: 'La combustion', module: 'chimie' },
    { name: 'Atomes et ions', module: 'chimie' },
    { name: 'Les mouvements', module: 'physique' }
  ];

  // ---------- Petites aides ----------
  function countsIs(c, want) {
    var a = Object.keys(c).filter(function (k) { return c[k] > 0; }), b = Object.keys(want);
    return a.length === b.length && b.every(function (k) { return c[k] === want[k]; });
  }
  function has(list, x) { return list.indexOf(x) >= 0; }
  function tested(s, ion, test, result) {
    return s.history.some(function (h) { return h.ion === ion && h.test === test && h.result === result; });
  }
  function sub(f) { return window.Molecules.formatSubscripts(f); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function ion(sym, c) { return sym + window.AtomKit.chargeSup(c); }
  function cell(z) { return '<div class="atom-cell lesson-cell">' + window.AtomKit.cellHTML(window.Units.getByZ(z), 0) + '</div>'; }
  // Blocs « À retenir » déjà présents dans un labo
  function blocks(sel) {
    return Array.prototype.map.call(document.querySelectorAll(sel), function (b) { return b.outerHTML; }).join('');
  }
  function memo(title, html) { return '<div class="st-memo"><h3 class="st-memo__h">' + title + '</h3>' + html + '</div>'; }
  function qcm(title, cats) {
    return { label: 'Questions sur ' + title, screen: 'screen-qcm', start: function () { window.Qcm.startTraining(title.charAt(0).toUpperCase() + title.slice(1), cats); } };
  }
  function atom() { return window.AtomCours.ctrl().getCounts(); }
  function gas() { window.PistonLab.choose('gas'); }
  function newPhrase() { window.EquationsCours.startNewReaction(); }
  function freshLab() { window.Lab.free.start(); }
  // Les mouvements (js/mouvement.js)
  function MV() { return window.Mouvement; }
  function MVfrac(a, b) { return window.Mouvement.frac(a, b); }
  function nb(x) { return String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  // La masse volumique (js/masse.js)
  function MS() { return window.Masse; }
  // La combustion (js/combustion.js)
  function CB() { return window.Combustion; }

  // Échelle de pH avec quelques solutions de la vie courante
  var PH_SCALE = '<div class="ph-scale ph-scale--subs">' +
    [['Citron', 2], ['Eau pure', 7], ['Savon', 10], ['Soude', 13]].map(function (s) {
      return '<span class="ph-mark" style="left:' + (s[1] / 14 * 100).toFixed(1) + '%">' + s[0] + '</span>';
    }).join('') +
    '<div class="ph-bar"></div><div class="ph-ticks"><span>0</span><span>7</span><span>14</span></div>' +
    '<div class="ph-zones"><span class="ph-z--acid">Acide</span><span class="ph-z--neutral">Neutre</span><span class="ph-z--base">Basique</span></div></div>';
  var PH_SCALE_PLAIN = '<div class="ph-scale ph-scale--memo"><div class="ph-bar"></div><div class="ph-ticks"><span>0</span><span>7</span><span>14</span></div>' +
    '<div class="ph-zones"><span class="ph-z--acid">Acide</span><span class="ph-z--neutral">Neutre</span><span class="ph-z--base">Basique</span></div></div>';

  var L = [
    // ================= 1. Changements d'état =================
    {
      id: 'etats', group: 0, color: 'r1', title: 'Les changements d\'état', sub: 'Solide, liquide, gaz : chauffer et refroidir l\'eau',
      host: 'screen-states', start: function () { window.States.start(); }, state: function () { return window.States.state(); },
      steps: [
        { title: 'Les trois états de la matière', text: 'La matière existe sous trois états : <b>solide</b>, <b>liquide</b> et <b>gazeux</b>. Dans ce labo, on étudie l\'eau.',
          task: 'Mets de l\'eau à l\'état solide dans le bécher.',
          check: function (s) { if (s.cur && s.cur !== 'solid') { window.States.start(); return false; } return s.cur === 'solid'; } },
        { title: 'La fusion', text: 'Quand on chauffe un solide, il devient liquide : c\'est la <b class="st-red">fusion</b>.',
          task: 'Chauffe la glace pour la faire fondre.', prep: function () { window.States.pick('solid'); }, check: function (s) { return !s.busy && s.last === 'Fusion'; } },
        { title: 'La vaporisation', text: 'Quand on chauffe un liquide, il devient gazeux : c\'est la <b class="st-red">vaporisation</b>.',
          task: 'Continue de chauffer pour obtenir de la vapeur d\'eau.', prep: function () { window.States.pick('liquid'); }, check: function (s) { return !s.busy && s.last === 'Vaporisation'; } },
        { title: 'La liquéfaction', text: 'Quand on refroidit un gaz, il redevient liquide : c\'est la <b class="st-blue">liquéfaction</b>.',
          task: 'Refroidis la vapeur d\'eau.', prep: function () { window.States.pick('gas'); }, check: function (s) { return !s.busy && s.last === 'Liquéfaction'; } },
        { title: 'La solidification', text: 'Quand on refroidit un liquide, il devient solide : c\'est la <b class="st-blue">solidification</b>.',
          task: 'Refroidis l\'eau liquide pour obtenir de la glace.', prep: function () { window.States.pick('liquid'); }, check: function (s) { return !s.busy && s.last === 'Solidification'; } },
        { title: 'La représentation microscopique', text: 'Pour représenter la matière à l\'échelle microscopique, on utilise des symboles simples : ici, <b>un triangle représente une molécule d\'eau</b>. Un corps pur n\'utilise qu\'un seul type de symbole, et la disposition des symboles dépend de l\'état de la matière.',
          task: 'Passe en mode microscopique et observe les molécules de la glace.', hold: 3000, prep: function () { window.States.pick('solid'); },
          check: function (s) { return s.micro && s.cur === 'solid' && !s.busy; } },
        { title: 'L\'état solide', text: 'Tu viens d\'observer les molécules de la glace.',
          quiz: { q: 'À l\'état solide, les molécules sont :', choices: ['serrées et rangées', 'serrées mais désordonnées', 'très écartées et agitées'], answer: 0 } },
        { title: 'Observer le liquide', text: 'Reste en mode microscopique pendant la fusion.',
          task: 'Chauffe la glace et observe les molécules de l\'eau liquide.', hold: 3000, prep: function () { window.States.pick('solid'); },
          check: function (s) { return s.micro && s.cur === 'liquid' && !s.busy; } },
        { title: 'L\'état liquide', text: 'Tu viens d\'observer les molécules de l\'eau liquide.',
          quiz: { q: 'À l\'état liquide, les molécules sont :', choices: ['serrées et rangées', 'serrées mais désordonnées', 'très écartées et agitées'], answer: 1 } },
        { title: 'Observer le gaz', text: 'Reste en mode microscopique pendant la vaporisation.',
          task: 'Chauffe l\'eau liquide et observe les molécules de la vapeur d\'eau.', hold: 3000, prep: function () { window.States.pick('liquid'); },
          check: function (s) { return s.micro && s.cur === 'gas' && !s.busy; } },
        { title: 'L\'état gazeux', text: 'Tu viens d\'observer les molécules de la vapeur d\'eau.',
          quiz: { q: 'À l\'état gazeux, les molécules sont :', choices: ['serrées et rangées', 'serrées mais désordonnées', 'très écartées et agitées'], answer: 2 } },
        { title: 'Le nombre de molécules', text: 'Compare le nombre de triangles dans les trois états.',
          quiz: { q: 'Pendant un changement d\'état, le nombre de molécules :', choices: ['augmente', 'reste le même', 'diminue'], answer: 1,
            explain: 'Les molécules ne disparaissent pas et n\'apparaissent pas : elles changent seulement de disposition.' } }
      ],
      memo: function () { return blocks('#st-overlay .st-memo'); },
      train: qcm('les changements d\'état', ['etats', 'micro'])
    },

    // ================= 2. Températures de changement d'état =================
    {
      id: 'temperatures', group: 0, color: 'r2', title: 'Températures de changement d\'état', sub: 'Le palier du corps pur, la courbe d\'un mélange',
      host: 'screen-temp', start: function () { window.TempLab.start('free'); }, state: function () { return window.TempLab.state(); },
      steps: [
        { title: 'Le labo des températures', text: 'Dans ce labo, tu chauffes ou refroidis une substance avec le curseur, et le graphique trace l\'évolution de sa température.',
          task: 'Appuie sur « Choisir une substance » et choisis l\'eau dans les corps purs.', check: function (s) { return s.sub === 'Eau'; } },
        { title: 'Refroidir l\'eau', text: 'Glisse le curseur côté bleu pour refroidir. Observe bien la courbe pendant que l\'eau se transforme en glace.',
          task: 'Refroidis l\'eau jusqu\'à ce qu\'elle soit entièrement solide.', prep: function () { window.TempLab.choose('Eau'); }, check: function (s) { return s.sub === 'Eau' && has(s.labs, 'Solidification'); } },
        { title: 'Le palier', text: 'Pendant la solidification, la courbe devient horizontale : on appelle cela un <b>palier</b>.',
          quiz: { q: 'Pendant la solidification de l\'eau pure, la température :', choices: ['continue de baisser', 'reste constante, à 0 °C', 'augmente'], answer: 1 } },
        { title: 'Chauffer l\'eau', text: 'Glisse maintenant le curseur côté rouge pour chauffer.',
          task: 'Chauffe l\'eau jusqu\'à ce qu\'elle se vaporise.', prep: function () { window.TempLab.choose('Eau'); }, check: function (s) { return s.sub === 'Eau' && has(s.labs, 'Vaporisation'); } },
        { title: 'L\'ébullition de l\'eau', text: 'Regarde la hauteur du deuxième palier sur la courbe.',
          quiz: { q: 'À quelle température l\'eau pure se vaporise-t-elle ?', choices: ['0 °C', '50 °C', '100 °C'], answer: 2 } },
        { title: 'Un mélange', text: 'L\'eau salée est un <b>mélange</b> : elle contient plusieurs types de molécules.',
          task: 'Choisis l\'eau salée dans les mélanges, puis refroidis-la jusqu\'à ce qu\'elle devienne solide.',
          check: function (s) { return s.mix && has(s.labs, 'Solidification'); } },
        { title: 'La courbe du mélange', text: 'Compare cette courbe avec celle de l\'eau pure.',
          quiz: { q: 'Pendant la solidification de l\'eau salée, la température :', choices: ['reste constante', 'continue de baisser : il n\'y a pas de palier', 'augmente'], answer: 1 } },
        { title: 'Reconnaître un corps pur', text: 'Tu as observé un corps pur et un mélange.',
          quiz: { q: 'Un palier sur la courbe de température permet de reconnaître :', choices: ['un corps pur', 'un mélange', 'un gaz'], answer: 0 } }
      ],
      memo: function () { return blocks('#tp-memo .st-memo'); },
      train: { label: 'Identifier une substance inconnue', screen: 'screen-temp', start: function () { window.TempLab.start('exp'); } }
    },

    // ================= 3. Propriétés des gaz =================
    {
      id: 'gaz', group: 0, color: 'r3', title: 'Les propriétés des gaz', sub: 'Compressibilité, extensibilité, dilatation et contraction thermique',
      host: 'screen-piston', start: function () { window.PistonLab.start(); }, state: function () { return window.PistonLab.state(); },
      steps: [
        { title: 'Le cylindre à piston', text: 'Ce cylindre est fermé par un piston que l\'on peut pousser ou tirer. Le curseur à gauche chauffe (en haut) ou refroidit (en bas).',
          task: 'Remplis le cylindre de gaz.', check: function (s) { return s.sub === 'gas'; } },
        { title: 'La compressibilité', text: 'Une matière est <b>compressible</b> si l\'on peut diminuer son volume en appuyant dessus.',
          task: 'Pousse le piston vers le bas pour comprimer le gaz.', prep: gas, check: function (s) { return s.sub === 'gas' && !s.cond && s.ph < s.ref - 20; } },
        { title: 'L\'extensibilité', text: 'Une matière est <b>extensible</b> si l\'on peut augmenter son volume en tirant dessus.',
          task: 'Tire le piston vers le haut pour étendre le gaz.', prep: gas, check: function (s) { return s.sub === 'gas' && s.ph > s.ref + 20; } },
        { title: 'La dilatation thermique', text: 'Une matière se <b>dilate</b> quand son volume augmente sous l\'effet de la chaleur.',
          task: 'Lâche le piston, puis chauffe le gaz et observe le piston.', prep: gas, check: function (s) { return s.sub === 'gas' && !s.drag && s.tau > .65 && s.ph > s.ref + 10; } },
        { title: 'La contraction thermique', text: 'Une matière se <b>contracte</b> quand son volume diminue parce qu\'elle refroidit.',
          task: 'Refroidis le gaz et observe le piston.', prep: gas, check: function (s) { return s.sub === 'gas' && !s.drag && s.tau < .2 && s.ph < s.ref - 8; } },
        { title: 'Liquéfier un gaz', text: 'Si l\'on rapproche assez les molécules d\'un gaz, il devient liquide : c\'est la <b>liquéfaction</b>.',
          task: 'Refroidis encore le gaz, ou comprime-le très fort, jusqu\'à ce qu\'il devienne liquide.', prep: gas, check: function (s) { return s.sub === 'gas' && s.cond; } },
        { title: 'Et les liquides ?', text: 'Voyons si un liquide se comporte comme un gaz.',
          task: 'Remplis le cylindre de liquide et essaie de pousser le piston.', check: function (s) { return s.sub === 'liquid' && s.tried; } },
        { title: 'Le liquide', text: 'Le piston n\'a pas bougé.',
          quiz: { q: 'Un liquide est-il compressible ?', choices: ['Oui', 'Non'], answer: 1,
            explain: 'Les molécules d\'un liquide sont déjà serrées les unes contre les autres : on ne peut pas les rapprocher.' } },
        { title: 'Le solide', text: 'Pense à la disposition des molécules dans un solide.',
          quiz: { q: 'Un solide est :', choices: ['compressible', 'extensible', 'ni compressible ni extensible'], answer: 2 } }
      ],
      memo: function () { return document.getElementById('pi-memo-body').innerHTML; },
      train: qcm('les propriétés des gaz', ['gaz'])
    },

    // ================= La masse volumique (js/masse.js) : bleu canard, du plus pâle (t1) au plus soutenu (t5) =================
    {
      id: 'rho-plume', group: 1, color: 't1', title: 'Plumes ou plomb ?', sub: 'Plus de matière, est-ce forcément plus lourd ?',
      host: 'screen-rho1', start: function () { MS().L1.start(); }, state: function () { return MS().L1.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'La devinette', text: 'Voici une devinette bien connue : <b>qu\'est-ce qui pèse le plus lourd, un kilo de plumes ou un kilo de plomb ?</b><br><br>Les deux tombent sur une balance… qui n\'arrive pas à se décider !',
          task: 'Qu\'est-ce qui pèse le plus lourd ? Réponds sous l\'animation.', setup: function () { MS().L1.plume(); },
          check: function (s) { return s.plumeDone; } },
        { title: 'Le sable et l\'eau', text: 'Sur cette balance, un bécher contient un peu de <b>sable</b>. L\'autre bécher est vide.<br><br>Verse de l\'<b>eau</b> dans le bécher vide pour que la balance soit <b>équilibrée</b>.',
          task: 'Équilibre la balance : reste appuyé sur « Verser de l\'eau » et relâche au bon moment.', setup: function () { MS().L1.sable(); },
          check: function (s) { return s.sableOk; }, hold: 600 }
      ],
      memo: function () {
        return memo('La matière a une masse', '<p>Toute matière a une masse. Mais certaines matières sont faites de <b>particules plus lourdes ou plus serrées</b> : une plus grande quantité de matière n\'a pas forcément une masse plus importante.</p>' +
            MS().memo.stone() + '<p class="rh-cap">Un petit caillou peut être plus lourd qu\'un gros sac de plumes.</p>') +
          memo('Comparer des matières', MS().memo.sable() + '<p class="rh-cap">Un peu de sable pèse autant que beaucoup plus d\'eau.</p>' +
            '<p>Pour comparer des matières, il faut mesurer leur <b class="rh-t">masse volumique</b>.</p>');
      }
    },
    {
      id: 'rho-litre', group: 1, color: 't2', title: 'Un litre de matière', sub: 'Comparer des matières en pesant le même volume',
      host: 'screen-rho2', start: function () { MS().L2.start(); }, state: function () { return MS().L2.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'Le même volume', text: 'Dans la leçon précédente, il fallait beaucoup plus d\'eau que de sable pour équilibrer la balance.<br><br>Pour comparer correctement deux matières, il faut en prendre <b>la même quantité</b>, c\'est-à-dire <b>le même volume</b> : en général <b>1 litre (1L)</b>.',
          task: 'Verse 1L d\'eau et 1L de sable : reste appuyé sur les boutons et relâche au trait 1L.', setup: function () { MS().L2.pour(); },
          check: function (s) { return s.poured; } },
        { title: 'La pesée', text: 'Tes deux béchers contiennent maintenant 1L de matière chacun. Pose-les sur la balance pour les comparer.',
          task: 'Glisse les deux béchers sur les plateaux de la balance.', setup: function () { MS().L2.place(); },
          check: function (s) { return s.weighed; }, hold: 1200 },
        { title: 'L\'huile ou l\'eau ?', text: 'L\'huile a l\'air épaisse et lourde… Mais qu\'est-ce qui pèse le plus lourd : <b>1L d\'huile ou 1L d\'eau</b> ?<br><br>Verse 1L de chaque, pose les deux béchers sur la balance, puis réponds.',
          task: 'Verse, pèse, puis réponds sous l\'animation : qu\'est-ce qui pèse le plus lourd ?', setup: function () { MS().L2.quiz(); },
          check: function (s) { return s.quizOk; } },
        { title: 'La masse volumique', text: '1L d\'huile pèse 0,92 kg : on dit donc que la <b class="rh-t">masse volumique</b> de l\'huile est de <b>0,92 kg par L</b>.<br><br>' +
            'De même, 1L d\'eau pèse 1 kg : la masse volumique de l\'eau est de <b>1 kg par L</b>.<br>1L de sable pèse 2 kg : la masse volumique du sable est de <b>2 kg par L</b>.' }
      ],
      memo: function () {
        return memo('Comparer deux matières', '<p>Pour comparer deux matières, on compare la masse d\'un <b>même volume</b> de chacune, en général <b>1L</b>.</p>' + MS().memo.litre()) +
          memo('La masse volumique', '<p>1L d\'huile pèse 0,92 kg : on dit que la <b class="rh-t">masse volumique</b> de l\'huile est de <b>0,92 kg par L</b>.</p>' +
            '<p>Eau : 1 kg par L · Huile : 0,92 kg par L · Sable : 2 kg par L</p>');
      },
      train: { label: 'Compare 1L de deux matières tirées au hasard', screen: 'screen-rho2', start: function () { MS().L2.train(); } }
    },
    {
      id: 'rho-calcul', group: 1, color: 't3', title: 'Calculer une masse volumique', sub: 'La masse d\'1L… même sans avoir 1L',
      host: 'screen-rho3', start: function () { MS().L3.start(); }, state: function () { return MS().L3.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'La définition', text: 'La <b class="rh-t">masse volumique</b> d\'une matière, c\'est <b>la masse d\'1 litre</b> de cette matière. Elle se compte en <b>kilogrammes par litre (kg/L)</b>.<br><br>' +
            'Pour la mesurer, on utilise maintenant une <b>balance numérique</b> : elle affiche directement la masse de ce qu\'on pose dessus.',
          task: 'Verse 1L d\'huile dans le bécher posé sur la balance : reste appuyé et relâche au trait 1L.', setup: function () { MS().L3.oil(); },
          check: function (s) { return s.mode === 'oil' && s.done; }, hold: 1500 },
        { title: 'Le miel', text: 'Même chose avec du <b>miel</b>.<br><br>Regarde bien la masse affichée pendant que tu verses.',
          task: 'Reste appuyé sur « Verser du miel » et relâche au trait 1L.', setup: function () { MS().L3.miel(); },
          check: function (s) { return s.mode === 'miel' && s.done; }, hold: 1500 },
        { title: 'Diviser', text: 'Nous avons maintenant <b>2L de miel</b>, et la balance indique <b>2,80 kg</b>.<br><br>Mais la masse volumique, c\'est la masse d\'<b>1L</b> de matière… Pas question de recommencer : on va calculer !<br><br>' +
            'Dans le bécher, la moitié du miel clignote : c\'est 1L. <b>Par combien faut-il diviser la masse</b> pour connaître la masse d\'1L de miel ?',
          task: 'Tape le nombre par lequel il faut diviser la masse, sous l\'animation.', setup: function () { MS().L3.div(); },
          check: function (s) { return s.mode === 'div' && s.done; }, hold: 1500 },
        { title: 'Le sable', text: 'Voici un bidon transparent rempli de <b>5L de sable</b>, posé sur la balance.<br><br>Quelle est la masse d\'1L de sable ?',
          task: 'Tape le nombre par lequel il faut diviser la masse, sous l\'animation.', setup: function () { MS().L3.sable(); },
          check: function (s) { return s.mode === 'sable' && s.done; }, hold: 1500 },
        { title: 'Le sirop', text: 'Pour le miel, on a divisé la masse par 2, car il y avait 2L. Pour le sable, par 5, car il y avait 5L.<br>On divise toujours la masse par le volume :<br>' +
            '<span class="rh-rule">masse volumique = <span class="rh-frac rh-frac--txt"><span class="rh-frac__n">masse</span><span class="rh-frac__d">volume</span></span></span><br>Verse du <b>sirop</b>… mais il n\'en reste pas beaucoup dans la bouteille !',
          task: 'Verse tout le sirop, puis calcule sa masse volumique sous l\'animation.', setup: function () { MS().L3.sirop(); },
          check: function (s) { return s.mode === 'sirop' && s.done; }, hold: 1500 },
        { title: 'L\'acétone', text: 'Dernière matière : l\'<b>acétone</b>. Cette fois, tu verses <b>le volume que tu veux</b> dans une éprouvette graduée (chaque petit trait vaut 0,1L).<br><br>' +
            'Lis la masse sur la balance et le volume sur l\'éprouvette, puis écris-les dans le calcul.',
          task: 'Verse de l\'acétone, puis remplis le calcul avec la masse et le volume.', setup: function () { MS().L3.acet(); },
          check: function (s) { return s.mode === 'acet' && s.done; }, hold: 1500 }
      ],
      memo: function () {
        return memo('La masse volumique', '<p>La <b class="rh-t">masse volumique</b> d\'une matière, c\'est <b>la masse d\'1 litre</b> de cette matière. Elle se compte en <b>kilogrammes par litre (kg/L)</b>.</p>' +
            '<p>Huile : 0,92 kg/L · Miel : 1,4 kg/L · Sable : 2 kg/L · Sirop : 1,3 kg/L</p>') +
          memo('La calculer', '<p>Si on n\'a pas exactement 1L, on divise la masse par le volume :</p><p class="rh-rule">masse volumique = <span class="rh-frac rh-frac--txt"><span class="rh-frac__n">masse</span><span class="rh-frac__d">volume</span></span></p>' +
            MS().memo.miel() + '<p class="rh-cap">2L de miel pèsent 2,80 kg : la masse volumique du miel est de <span class="rh-frac rh-frac--txt"><span class="rh-frac__n">2,80</span><span class="rh-frac__d">2</span></span> = 1,4 kg/L.</p>');
      },
      train: { label: 'Calcule la masse volumique d\'une matière tirée au hasard', screen: 'screen-rho3', start: function () { MS().L3.train(); } }
    },
    {
      id: 'rho-formules', group: 1, color: 't4', title: 'Les formules de la masse volumique', sub: 'ρ, m et V : calculer ce qui manque',
      host: 'screen-rho4', start: function () { MS().L4.start(); }, state: function () { return MS().L4.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'Les notations', text: 'En physique, on écrit les grandeurs avec des lettres :<br>' +
            '• <b>ρ</b> (la lettre grecque « rhô ») : la masse volumique, en <b>kg/L</b> ;<br>• <b>m</b> : la masse, en <b>kg</b> ;<br>• <b>V</b> : le volume, en <b>L</b>.<br><br>' +
            'La formule de la leçon précédente s\'écrit alors : <span class="rh-rule">ρ = <span class="rh-frac rh-frac--txt"><span class="rh-frac__n">m</span><span class="rh-frac__d">V</span></span></span><br>Dans l\'éprouvette, il y a 0,7L d\'<b>eau salée</b>, posée sur la balance.',
          task: 'Calcule la masse volumique de l\'eau salée : remplis les trois cases sous l\'animation.', setup: function () { MS().L4.rho(); },
          check: function (s) { return s.mode === 'rho' && s.done; }, hold: 1500 },
        { title: 'Calculer une masse', text: 'Souvent, la masse volumique d\'une matière est déjà connue : on la trouve dans des tables. Ce qui manque, c\'est la <b>masse</b> ou le <b>volume</b>.<br><br>' +
            'L\'<b>éthanol</b> a une masse volumique de <b>0,8 kg/L</b>, et on a besoin de <b>1,2L</b> d\'éthanol. Mais la carafe n\'est pas graduée : on va se servir de la balance !<br>' +
            'Pour calculer la masse : <span class="rh-rule">m = ρ × V</span>',
          task: 'L\'éthanol a une masse volumique de 0,8 kg/L : calcule la masse d\'1,2L d\'éthanol, puis verse-le jusqu\'à ce que la balance indique cette masse.', setup: function () { MS().L4.mass(); },
          check: function (s) { return s.mode === 'mass' && s.done; }, hold: 1500 },
        { title: 'Calculer un volume', text: 'Pour un gâteau, il faut <b>0,4 kg de sucre</b>. Mais pas de balance : juste un <b>verre doseur</b> gradué !<br><br>' +
            'Le sucre a une masse volumique de <b>1,6 kg/L</b>. Pour calculer le volume : <span class="rh-rule">V = <span class="rh-frac rh-frac--txt"><span class="rh-frac__n">m</span><span class="rh-frac__d">ρ</span></span></span>',
          task: 'Le sucre a une masse volumique de 1,6 kg/L : calcule le volume de 0,4 kg de sucre, puis verse-le jusqu\'au bon trait du verre doseur.', setup: function () { MS().L4.volume(); },
          check: function (s) { return s.mode === 'vol' && s.done; }, hold: 1500 }
      ],
      memo: function () {
        return memo('Les notations', '<p><b>ρ</b> (rhô) : la masse volumique, en <b>kg/L</b><br><b>m</b> : la masse, en <b>kg</b><br><b>V</b> : le volume, en <b>L</b></p>') +
          memo('Les trois formules', '<p class="rh-rule">ρ = <span class="rh-frac rh-frac--txt"><span class="rh-frac__n">m</span><span class="rh-frac__d">V</span></span></p><p class="rh-cap">pour calculer une masse volumique</p>' +
            '<p class="rh-rule">m = ρ × V</p><p class="rh-cap">pour calculer une masse</p>' +
            '<p class="rh-rule">V = <span class="rh-frac rh-frac--txt"><span class="rh-frac__n">m</span><span class="rh-frac__d">ρ</span></span></p><p class="rh-cap">pour calculer un volume</p>');
      },
      train: { label: 'Verse la bonne masse ou le bon volume d\'une matière tirée au hasard', screen: 'screen-rho4', start: function () { MS().L4.drill(); } }
    },

    {
      id: 'rho-flotte', group: 1, color: 't5', title: 'Flotter ou couler ?', sub: 'Prévoir ce qui va en haut et ce qui va en bas',
      host: 'screen-rho5', start: function () { MS().L5.start(); }, state: function () { return MS().L5.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'En haut ou en bas ?', text: 'Rappel : dans un <b>mélange homogène</b>, on ne voit qu\'une seule substance. Dans un <b>mélange hétérogène</b>, on distingue plusieurs substances : l\'une se retrouve <b>en haut</b>, l\'autre <b>en bas</b>.<br><br>' +
            'Mais comment savoir laquelle ira en bas ? Commençons par peser un <b>caillou</b> et un <b>bécher d\'eau</b>.',
          task: 'Glisse le caillou et le bécher d\'eau sur la balance, puis réponds sous l\'animation.', setup: function () { MS().L5.poids(); },
          check: function (s) { return s.mode === 'poids' && s.done; }, hold: 1500 },
        { title: 'La sciure et la glycérine', text: 'Le caillou est plus léger que l\'eau du bécher… et pourtant, il coule ! Connaître les <b>masses</b> ne suffit pas pour prévoir ce qui sera en haut et ce qui sera en bas : il faut comparer les <b class="rh-t">masses volumiques</b>.<br><br>' +
            'Voici de la <b>sciure de bois</b> et de la <b>glycérine</b> (un liquide épais et transparent), chacune dans une éprouvette posée sur une balance. Pour calculer leur masse volumique : <span class="rh-rule">ρ = <span class="rh-frac rh-frac--txt"><span class="rh-frac__n">m</span><span class="rh-frac__d">V</span></span></span>',
          task: 'Calcule les deux masses volumiques sous l\'animation, puis réponds : la sciure va-t-elle flotter ou couler sur la glycérine ?', setup: function () { MS().L5.sciure(); },
          check: function (s) { return s.mode === 'sciure' && s.quizOk; }, hold: 1500 },
        { title: 'Le cocktail', text: 'Une matière <b>flotte</b> sur une autre si sa masse volumique est <b>plus petite</b> ; elle <b>coule</b> si sa masse volumique est <b>plus grande</b>. C\'est vrai pour les liquides comme pour les solides !<br><br>' +
            'Prépare un cocktail à plusieurs étages : choisis dans quel ordre verser le <b>miel</b>, l\'<b>eau</b> et l\'<b>huile</b>, <b>en commençant par celui du bas</b>. Ensuite, prévois où vont s\'arrêter trois objets.',
          task: 'Verse les trois liquides en commençant par celui du bas, puis place les trois objets là où ils vont s\'arrêter.', setup: function () { MS().L5.cocktail(); },
          check: function (s) { return s.mode === 'cocktail' && s.solidsOk; }, hold: 1500 }
      ],
      memo: function () {
        return memo('Flotter ou couler', '<p>Une matière <b>flotte</b> sur une autre si sa masse volumique est <b>plus petite</b>. Elle <b>coule</b> si sa masse volumique est <b>plus grande</b>.</p>' +
            '<p>La masse ne suffit pas pour prévoir : un caillou de 0,3 kg coule dans 1 kg d\'eau.</p>') +
          memo('Un mélange hétérogène', '<p>Dans un mélange hétérogène, les substances se rangent de la plus dense, <b>en bas</b>, à la moins dense, <b>en haut</b>.</p>' + MS().memo.cocktail() +
            '<p class="rh-cap">Chaque objet s\'arrête sur le premier liquide plus dense que lui.</p>');
      },
      train: { label: 'Prévois où va s\'arrêter un objet dans un cocktail de liquides', screen: 'screen-rho5', start: function () { MS().L5.drill(); } }
    },

    // ================= Les mouvements (js/mouvement.js) =================
    // Seule « Calculer une vitesse » a un entraînement ; le dernier bouton devient « À retenir ».
    {
      id: 'trajectoires', group: 5, color: 'o1', title: 'Les trajectoires', sub: 'Rectiligne, circulaire ou curviligne : classer les mouvements',
      host: 'screen-mv-traj', start: function () { MV().Traj.start(); }, state: function () { return MV().Traj.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'La trajectoire', text: 'Quand un objet se déplace, il occupe une suite de positions. La ligne qui relie toutes ces positions s\'appelle la <b>trajectoire</b>.<br><br>Ici, la voiture est vue de dessus : les points orange marquent ses positions successives. Quand la trajectoire est une <b>ligne droite</b>, elle est <b class="mv-o">rectiligne</b>.',
          task: 'Observe la trajectoire de la voiture sur la route droite.', setup: function () { MV().Traj.demo('rect'); },
          check: function (s) { return s.loops.rect >= 1; } },
        { title: 'Le rond-point', text: 'Sur un rond-point, la voiture tourne autour du centre. Quand la trajectoire est un <b>cercle</b>, elle est <b class="mv-o">circulaire</b>.',
          task: 'Observe la voiture faire un tour complet du rond-point.', setup: function () { MV().Traj.demo('circ'); },
          check: function (s) { return s.loops.circ >= 1; } },
        { title: 'La route sinueuse', text: 'Quand la trajectoire n\'est ni une ligne droite, ni un cercle, elle est <b class="mv-o">curviligne</b>.',
          task: 'Observe la trajectoire de la voiture sur la route qui serpente.', setup: function () { MV().Traj.demo('curv'); },
          check: function (s) { return s.loops.curv >= 1; } },
        { title: 'À toi de classer', text: 'Chacun de ces objets est en mouvement. Observe bien la ligne que suit chacun d\'eux.',
          task: 'Classe les 9 objets selon leur trajectoire.', setup: function () { MV().Traj.game(); },
          check: function (s) { return s.placed >= s.total; } }
      ],
      memo: function () {
        function row(path, dots, txt) {
          return '<div class="mv-memo-row"><svg viewBox="0 0 110 66" aria-hidden="true"><path d="' + path + '" fill="none" stroke="#F0B47A" stroke-width="3" stroke-dasharray="6 5"/>' +
            dots.map(function (d) { return '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="3.6" fill="#E8590C"/>'; }).join('') + '</svg><p>' + txt + '</p></div>';
        }
        var circ = [], curv = [];
        for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2; circ.push([55 + Math.cos(a) * 24, 33 + Math.sin(a) * 24]); }
        for (var j = 0; j <= 8; j++) { var x = 10 + j * 11.25; curv.push([x, 33 + 20 * Math.sin((x - 10) / 90 * Math.PI * 2.2)]); }
        var cp = 'M10 33' + curv.map(function (p) { return 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');
        return memo('La trajectoire', '<p>La <b>trajectoire</b> est la ligne qui relie toutes les positions occupées par un objet au cours de son mouvement.</p>') +
          memo('Trois sortes de trajectoires',
            row('M10 50L100 16', [[10, 50], [25, 44.3], [40, 38.7], [55, 33], [70, 27.3], [85, 21.7], [100, 16]], 'Une <b>ligne droite</b> : trajectoire <b class="mv-o">rectiligne</b>.') +
            row('M79 33A24 24 0 1 1 79 32.9', circ, 'Un <b>cercle</b> : trajectoire <b class="mv-o">circulaire</b>.') +
            row(cp, curv, '<b>Toute autre courbe</b> : trajectoire <b class="mv-o">curviligne</b>.'));
      }
    },
    {
      id: 'referentiels', group: 5, color: 'o2', title: 'Les référentiels', sub: 'Un mouvement dépend de ce que l\'on prend comme référence',
      host: 'screen-mv-ref', start: function () { MV().Ref.start(); }, state: function () { return MV().Ref.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'Il se déplace ou pas ?', text: 'Voici un cycliste qui pédale. Regarde-le bien avant de répondre.',
          task: 'Le cycliste se déplace-t-il ? Réponds sous l\'animation.', setup: function () { MV().Ref.scene('velo'); },
          check: function (s) { return s.veloDone; } },
        { title: 'Le référentiel', text: 'Pour dire si un objet se déplace, il faut préciser <b>par rapport à quoi</b>.<br><br>Un mouvement ne s\'observe qu\'en prenant l\'environnement comme référence : on l\'appelle le <b class="mv-o">référentiel</b>.' },
        { title: 'Dans le train', text: 'Un passager est assis dans un train qui roule.',
          quiz: { q: 'Par rapport au wagon, le passager est :', choices: ['immobile', 'en mouvement'], answer: 0,
            explain: 'Il reste toujours à la même place dans le wagon.' } },
        { title: 'Vu du quai', text: 'Une personne attend sur le quai de la gare et regarde passer le même train.',
          quiz: { q: 'Par rapport au quai, le passager est :', choices: ['immobile', 'en mouvement'], answer: 1,
            explain: 'Le train l\'emporte : il s\'éloigne du quai.' } },
        { title: 'La voiture sur la route', text: 'Une voiture roule sur une longue route. La caméra la suit.',
          task: 'Quelle est la trajectoire de la voiture ? Réponds sous l\'animation, puis regarde jusqu\'au bout.', setup: function () { MV().Ref.scene('route'); },
          check: function (s) { return s.routeDone; } },
        { title: 'Changer de référentiel', text: 'Par rapport à la route (le <b>référentiel terrestre</b>), la trajectoire de la voiture est <b>rectiligne</b>.<br><br>Vue depuis l\'espace, par rapport au centre de la Terre (le <b>référentiel géocentrique</b>), elle est <b>circulaire</b>.<br><br>La trajectoire d\'un objet dépend donc du référentiel choisi.' }
      ],
      memo: function () {
        function row(svg, txt) { return '<div class="mv-memo-row"><svg viewBox="0 0 110 66" aria-hidden="true">' + svg + '</svg><p>' + txt + '</p></div>'; }
        var spin = function (dur) { return '<animateTransform attributeName="transform" type="rotate" from="0 55 33" to="360 55 33" dur="' + dur + 's" repeatCount="indefinite"/>'; };
        return memo('L\'importance du référentiel', '<p>Un mouvement ne s\'observe qu\'en prenant l\'environnement comme référence : c\'est le <b class="mv-o">référentiel</b>.</p>' +
            '<p>Selon le référentiel choisi, un même objet peut être immobile ou en mouvement, et sa trajectoire peut changer : il faut toujours préciser le référentiel.</p>') +
          memo('Trois référentiels',
            row('<rect width="110" height="66" fill="#D9EEFB"/><rect y="48" width="110" height="18" fill="#8BC56E"/><rect y="46" width="110" height="5" fill="#6B7580"/>' +
                '<g transform="translate(18 46)"><rect x="-1.5" y="-14" width="3" height="14" fill="#8A5A35"/><circle cy="-17" r="7" fill="#4F9A45"/></g>' +
                '<g><animateTransform attributeName="transform" type="translate" from="-30 0" to="125 0" dur="4s" repeatCount="indefinite"/>' +
                '<rect x="0" y="36" width="24" height="8" rx="3" fill="#E8590C"/><path d="M5 36l3-5h9l3 5z" fill="#E8590C"/><circle cx="6" cy="45" r="2.6" fill="#26303A"/><circle cx="18" cy="45" r="2.6" fill="#26303A"/></g>',
              '<b>Terrestre</b> : la référence est le sol (la Terre). Pour les mouvements de la vie courante : voiture, cycliste, ballon…') +
            row('<rect width="110" height="66" fill="#0F1B3D"/><circle cx="55" cy="33" r="24" fill="none" stroke="#4A5A85" stroke-dasharray="3 3"/>' +
                '<circle cx="55" cy="33" r="10" fill="#2F7FD1"/><ellipse cx="52" cy="30" rx="4" ry="3" fill="#5CB85C"/>' +
                '<g>' + spin(6) + '<circle cx="79" cy="33" r="4" fill="#D7DEE6"/></g>',
              '<b>Géocentrique</b> : la référence est le centre de la Terre. Pour le mouvement de la Lune et des satellites autour de la Terre.') +
            row('<rect width="110" height="66" fill="#0F1B3D"/><circle cx="55" cy="33" r="25" fill="none" stroke="#4A5A85" stroke-dasharray="3 3"/>' +
                '<circle cx="55" cy="33" r="10" fill="#FFC21A"/><circle cx="55" cy="33" r="13" fill="#FFC21A" opacity=".25"/>' +
                '<g>' + spin(9) + '<circle cx="80" cy="33" r="4.5" fill="#2F7FD1"/></g>',
              '<b>Héliocentrique</b> : la référence est le centre du Soleil. Pour le mouvement des planètes autour du Soleil.'));
      }
    },
    {
      id: 'variation', group: 5, color: 'o3', title: 'La variation de vitesse', sub: 'Accéléré, uniforme ou ralenti : le compteur et le graphique',
      host: 'screen-mv-var', start: function () { MV().Var.start(); }, state: function () { return MV().Var.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'Décrire un mouvement', text: 'Pour décrire un mouvement, on utilise deux mots : un pour la <b>trajectoire</b> (rectiligne, circulaire ou curviligne), un pour la <b>variation de la vitesse</b> :' +
            '<br>• la vitesse augmente : mouvement <b class="mv-acc">accéléré</b> ;<br>• la vitesse reste constante : mouvement <b class="mv-uni">uniforme</b> ;<br>• la vitesse diminue : mouvement <b class="mv-ral">ralenti</b>.' },
        { title: 'Le saut à ski', text: 'Un sauteur à ski dévale la piste d\'élan. Le compteur indique sa vitesse.',
          task: 'Choisis le mot qui décrit la variation de sa vitesse.', setup: function () { MV().Var.example(0); },
          check: function (s) { return !!s.answered[0]; } },
        { title: 'La voiture qui freine', text: 'Cette voiture freine. Observe son compteur de vitesse.',
          task: 'Choisis le mot qui décrit la variation de sa vitesse.', setup: function () { MV().Var.example(1); },
          check: function (s) { return !!s.answered[1]; } },
        { title: 'Le train', text: 'Un train roule sur une voie droite. Observe son compteur de vitesse.',
          task: 'Choisis le mot qui décrit la variation de sa vitesse.', setup: function () { MV().Var.example(2); },
          check: function (s) { return !!s.answered[2]; } },
        { title: 'Le graphique de la vitesse', text: 'Le graphique trace la vitesse de la voiture au cours du temps. La courbe est <b class="mv-acc">rouge</b> quand elle monte (accéléré), <b class="mv-uni">verte</b> quand elle reste plate (uniforme) et <b class="mv-ral">bleue</b> quand elle descend (ralenti).',
          task: 'Fais évoluer la vitesse de la voiture avec le levier : fais apparaître les trois couleurs sur le graphique.', setup: function () { MV().Var.graph(); },
          check: function (s) { return s.seen.acc && s.seen.uni && s.seen.ral; } }
      ],
      memo: function () {
        function row(path, col, txt) {
          return '<div class="mv-memo-row"><svg viewBox="0 0 110 66" aria-hidden="true"><path d="M14 6V56H104" fill="none" stroke="#2E3A46" stroke-width="2"/>' +
            '<path d="' + path + '" fill="none" stroke="' + col + '" stroke-width="4" stroke-linecap="round"/>' +
            '<text x="104" y="64" font-size="7" font-weight="800" text-anchor="end" fill="#2E3A46">temps</text><text x="4" y="10" font-size="7" font-weight="800" fill="#2E3A46">v</text></svg><p>' + txt + '</p></div>';
        }
        return memo('Décrire un mouvement', '<p>Un mouvement se décrit avec deux mots : un pour la <b>trajectoire</b>, un pour la <b>variation de la vitesse</b>.</p>' +
            '<p>Exemple : un sauteur à ski qui dévale une piste droite a un mouvement <b>rectiligne accéléré</b>.</p>') +
          memo('La variation de vitesse',
            row('M18 50L98 12', '#E5382B', 'La vitesse augmente : mouvement <b class="mv-acc">accéléré</b>.') +
            row('M18 30H98', '#2F9E5E', 'La vitesse reste constante : mouvement <b class="mv-uni">uniforme</b>.') +
            row('M18 12L98 50', '#2F6FD0', 'La vitesse diminue : mouvement <b class="mv-ral">ralenti</b>.'));
      }
    },
    {
      id: 'vitesse', group: 5, color: 'o4', title: 'Calculer une vitesse', sub: 'Vitesse, distance et temps de parcours',
      host: 'screen-vitesse', start: function () { MV().Vitesse.start(); }, state: function () { return MV().Vitesse.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'La vitesse', text: 'La <b>vitesse</b> est la distance parcourue par unité de temps. Son symbole est <b>v</b>.<br>Son unité officielle est le <b>mètre par seconde (m/s)</b> ; le km/h est aussi utilisé.<br><br>On la calcule en divisant la distance <b>d</b> (en m) par le temps de parcours <b>t</b> (en s) :' +
            '<p class="lesson-eq"><b>v</b> = ' + MVfrac('<b>d</b>', '<b>t</b>') + '</p>' },
        { title: 'Calculer une vitesse', text: 'Dans le labo, la distance et le temps sont déjà écrits. Calcule la vitesse avec la formule, écris-la dans sa case puis vérifie.',
          setup: function (ctx) { ctx.p = MV().Vitesse.problem(); MV().Vitesse.ask(ctx.p, 'v'); },
          task: function (ctx) { return ctx.p.who + ' parcourt ' + nb(ctx.p.d) + ' m en ' + nb(ctx.p.t) + ' s. Calcule sa vitesse.'; },
          check: function (s) { return s.solved === 'v'; } },
        { title: 'Calculer une distance', text: 'En transformant la formule de la vitesse, on obtient la distance parcourue :<p class="lesson-eq"><b>d</b> = <b>v</b> × <b>t</b></p>' },
        { title: 'Calcule la distance', text: 'Cette fois, la vitesse et le temps sont donnés.',
          setup: function (ctx) { ctx.p = MV().Vitesse.problem(); MV().Vitesse.ask(ctx.p, 'd'); },
          task: function (ctx) { return ctx.p.who + ' se déplace à ' + nb(ctx.p.v) + ' m/s pendant ' + nb(ctx.p.t) + ' s. Calcule la distance parcourue.'; },
          check: function (s) { return s.solved === 'd'; } },
        { title: 'Calculer un temps', text: 'On peut aussi trouver le temps de parcours :<p class="lesson-eq"><b>t</b> = ' + MVfrac('<b>d</b>', '<b>v</b>') + '</p>' },
        { title: 'Calcule le temps', text: 'Il ne reste plus que le temps à trouver.',
          setup: function (ctx) { ctx.p = MV().Vitesse.problem(); MV().Vitesse.ask(ctx.p, 't'); },
          task: function (ctx) { return ctx.p.who + ' parcourt ' + nb(ctx.p.d) + ' m à ' + nb(ctx.p.v) + ' m/s. Calcule le temps de parcours.'; },
          check: function (s) { return s.solved === 't'; } }
      ],
      memo: function () {
        return memo('La vitesse', '<p>La <b>vitesse</b> est la distance parcourue par unité de temps. Son unité officielle est le <b>m/s</b> (le km/h est aussi utilisé).</p>') +
          memo('Les trois formules', MV().FORMULAS);
      },
      train: { label: 'Calcule une vitesse, une distance ou un temps de parcours', screen: 'screen-vitesse', start: function () { MV().Vitesse.drill(); } }
    },

    // ================= 4. Atomes et molécules =================
    {
      id: 'molecules', group: 2, color: 'b2', title: 'Atomes et molécules', sub: 'Construire des molécules et écrire leur formule chimique',
      host: 'screen-mode1-1', start: function () { window.App.sandbox().clearAll(); }, state: function () { return window.App.sandbox().getCounts(); },
      steps: [
        { title: 'Molécules et atomes', text: 'Une <b>molécule</b> est une particule microscopique qui constitue la matière. Chaque molécule est faite d\'<b>atomes</b> liés entre eux.<br><br>Un <b>atome</b> est indivisible. Les atomes sont classés dans le <b>tableau périodique</b> : chaque atome a un nom et un <b>symbole</b> (H pour l\'hydrogène, O pour l\'oxygène…).' },
        { title: 'La molécule d\'eau', text: 'Fais glisser (ou touche) les atomes du tableau pour les poser dans la zone de construction.',
          task: 'Construis une molécule d\'eau : 2 atomes d\'hydrogène et 1 atome d\'oxygène.',
          setup: function () { window.App.sandbox().clearAll(); }, check: function (c) { return countsIs(c, { H: 2, O: 1 }); } },
        { title: 'La formule chimique', text: 'Pour écrire la <b>formule chimique</b> d\'une molécule, on écrit le symbole de chaque atome et, en bas à droite, le nombre de fois où il est présent (on n\'écrit rien s\'il n\'y en a qu\'un). La molécule d\'eau s\'écrit donc <b>H' + '₂' + 'O</b>.',
          quiz: { q: 'Dans la molécule de formule CO' + '₂' + ', combien y a-t-il d\'atomes d\'oxygène ?', choices: ['1', '2', '3'], answer: 1 } },
        { title: 'Le dioxyde de carbone', text: 'Utilise la formule pour savoir quels atomes poser.',
          task: 'Construis la molécule de dioxyde de carbone, de formule CO' + '₂' + '.',
          setup: function () { window.App.sandbox().clearAll(); }, check: function (c) { return countsIs(c, { C: 1, O: 2 }); } },
        { title: 'Le méthane', text: 'Le méthane est le gaz utilisé dans les cuisinières.',
          task: 'Construis la molécule de méthane, de formule CH' + '₄' + '.',
          setup: function () { window.App.sandbox().clearAll(); }, check: function (c) { return countsIs(c, { C: 1, H: 4 }); } },
        { title: 'Attention à l\'écriture', text: 'Une formule s\'écrit avec précision : la moindre modification change son sens.',
          quiz: { q: 'Que désigne l\'écriture <b>Co</b> ?', choices: ['l\'atome de cobalt', 'une molécule faite d\'un carbone et d\'un oxygène', 'deux atomes de carbone'], answer: 0,
            explain: 'Co (une majuscule puis une minuscule) est le symbole du cobalt. CO (deux majuscules) est une molécule : 1 atome de carbone et 1 atome d\'oxygène.' } },
        { title: 'Corps pur et mélange', text: 'Un <b>corps pur</b> ne contient qu\'un seul type de molécule. Un <b>mélange</b> contient plusieurs types de molécules.',
          quiz: { q: 'L\'air contient du diazote, du dioxygène et du dioxyde de carbone. C\'est :', choices: ['un corps pur', 'un mélange'], answer: 1 } }
      ],
      memo: function () {
        return memo('Molécules et atomes', '<p>Une <b>molécule</b> est une particule microscopique qui constitue la matière : elle est faite d\'<b>atomes</b> liés entre eux.</p><p>Un <b>atome</b> est indivisible. Les atomes sont classés dans le tableau périodique ; chacun a un nom et un symbole.</p>') +
          memo('La formule chimique', '<p>On écrit les symboles des atomes de la molécule et, en bas à droite de chacun, le nombre de fois où il est présent (rien s\'il n\'y en a qu\'un).</p><p>Exemples : H' + '₂' + 'O (eau), CO' + '₂' + ' (dioxyde de carbone), CH' + '₄' + ' (méthane).</p><p class="st-memo__note">Attention aux majuscules : Co est l\'atome de cobalt, CO est une molécule.</p>') +
          memo('Corps pur et mélange', '<p>Un <b>corps pur</b> contient un seul type de molécule ; un <b>mélange</b> en contient plusieurs.</p>');
      },
      train: { label: 'Identifier et construire des molécules', screen: 'screen-exercise1-2', start: function () { window.Exercise.startTraining(); } }
    },

    // ================= 5. La transformation chimique =================
    {
      id: 'transformation', group: 2, color: 'b3', title: 'La transformation chimique', sub: 'Réactifs, produits et équation chimique',
      host: 'screen-equations-cours', start: function () { window.EquationsCours.startNewReaction(); }, state: function () { return window.EquationsCours.state(); },
      steps: [
        { title: 'Transformation chimique', text: 'Il y a une <b>transformation chimique</b> lorsqu\'on ne retrouve pas les mêmes molécules entre l\'<b>état initial</b> et l\'<b>état final</b>. On parle aussi de réaction chimique.<br><br>Exemple : le sucre chauffé donne du carbone et de l\'eau.<br>Contre-exemple : la glace qui fond reste de l\'eau, c\'est une transformation physique.' },
        { title: 'Physique ou chimique ?', text: 'Applique la définition.',
          quiz: { q: 'Du bicarbonate de soude versé dans du vinaigre fait apparaître un gaz. C\'est une transformation :', choices: ['physique', 'chimique'], answer: 1 } },
        { title: 'Les réactifs', text: 'Les <b class="eq-hl-green">réactifs</b> sont les substances présentes à l\'état initial : on les mélange pour démarrer la transformation.',
          task: 'Clique sur les réactifs dans la phrase.', prep: newPhrase, check: function (s) { return s.reactifs; } },
        { title: 'Les produits', text: 'Les <b class="eq-hl-red">produits</b> sont les substances obtenues à l\'état final.',
          task: 'Clique sur les produits dans la phrase.', prep: newPhrase, setup: function () { window.EquationsCours.setStage(2); },
          check: function (s) { return s.produits; } },
        { title: 'L\'équation chimique', text: 'Une transformation s\'écrit avec une <b>équation chimique</b> : réactifs → produits. On remplace les noms par les formules chimiques ; le catalogue des substances t\'aide à les trouver.',
          task: 'Écris les formules des réactifs et des produits, puis valide.', prep: newPhrase, setup: function () { window.EquationsCours.setStage(3); },
          check: function (s) { return s.solved; } }
      ],
      memo: function () {
        return memo('La transformation chimique', '<p>Il y a transformation chimique lorsqu\'on ne retrouve pas les mêmes molécules entre l\'<b>état initial</b> et l\'<b>état final</b>.</p><p>Les <b class="eq-hl-green">réactifs</b> sont consommés, les <b class="eq-hl-red">produits</b> sont formés.</p>') +
          memo('L\'équation chimique', '<p class="lesson-eq">Réactif 1 + Réactif 2 → Produit 1 + Produit 2</p><p>On écrit les formules chimiques des réactifs avant la flèche, celles des produits après.</p>');
      },
      train: { label: 'Écrire des équations chimiques', screen: 'screen-equations-exercice', start: function () { window.EquationsExercice.start(); } }
    },

    // ================= 6. Équilibrer une équation =================
    {
      id: 'equilibrer', group: 2, color: 'b4', title: 'Équilibrer une équation', sub: 'Les coefficients et la conservation des atomes',
      host: 'screen-balance', start: function () { window.Balance.start(); }, state: function () { return window.Balance.state(); },
      steps: [
        { title: 'La conservation des atomes', text: 'Pendant une transformation chimique, les atomes des réactifs se réarrangent pour former les produits, mais ils sont <b>conservés</b> : on doit retrouver les mêmes atomes des deux côtés de l\'équation.<br><br>C\'est le principe de Lavoisier : « Rien ne se perd, rien ne se crée, tout se transforme ».' },
        { title: 'Une équation incomplète', text: 'Voici l\'équation de la formation de l\'eau : H₂ + O₂ → H₂O. Les pastilles sous les molécules comptent les atomes de chaque côté de la flèche.<br><br>Il y a 2 atomes d\'oxygène au départ, mais un seul à l\'arrivée : l\'équation n\'est pas <b>équilibrée</b>.',
          setup: function () { window.Balance.setStep(1); } },
        { title: 'Les molécules d\'eau', text: 'Les atomes ne peuvent ni disparaître ni apparaître : pour garder les 2 atomes d\'oxygène, il faut former <b>2 molécules d\'eau</b>. On l\'indique par un <b>coefficient</b> écrit devant la formule.',
          task: 'Écris le coefficient 2 devant la molécule d\'eau.', setup: function () { window.Balance.setStep(2); },
          check: function (s) { return s.h2o === '2'; } },
        { title: 'Le dihydrogène', text: '2 molécules d\'eau contiennent 4 atomes d\'hydrogène : il faut donc en apporter 4 au départ.',
          task: 'Écris le bon coefficient devant la molécule de dihydrogène pour équilibrer l\'équation.', setup: function () { window.Balance.setStep(3); },
          check: function (s) { return s.balanced; } },
        { title: 'Les règles', text: 'L\'équation 2 H₂ + O₂ → 2 H₂O est équilibrée : on trouve 4 atomes H et 2 atomes O de chaque côté. Le coefficient 1 ne s\'écrit pas.',
          quiz: { q: 'Pour équilibrer une équation, on peut modifier :', choices: ['les coefficients devant les formules', 'les petits chiffres dans les formules'], answer: 0,
            explain: 'Changer un petit chiffre (indice) changerait la molécule elle-même : H₂O deviendrait une autre substance.' } }
      ],
      memo: function () {
        return memo('La conservation des atomes', '<p>Pendant une transformation chimique, les atomes sont <b>conservés</b> : rien ne se perd, rien ne se crée, tout se transforme (Lavoisier).</p>') +
          memo('Équilibrer une équation', '<p>On place des <b>coefficients</b> devant les formules pour avoir, <b>au total</b>, les mêmes atomes dans l\'état initial et dans l\'état final.</p><p class="lesson-eq">2 H₂ + O₂ → 2 H₂O</p><p class="st-memo__note">On ne change jamais les petits chiffres des formules. Le coefficient 1 ne s\'écrit pas. On utilise les plus petits coefficients possibles.</p>');
      },
      train: { label: 'Équilibrer des équations', screen: 'screen-balance-exercice', start: function () { window.BalanceExercise.start(); } }
    },

    // ================= La combustion (js/combustion.js) : « braise », du jaune pâle (f1) au rouge braise (f4) =================
    {
      id: 'cb-triangle', group: 3, color: 'f1', title: 'Le triangle du feu', sub: 'Combustible, comburant et source de chaleur',
      host: 'screen-cb1', start: function () { CB().L1.start(); }, state: function () { return CB().L1.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'La combustion', text: 'Une <b class="cb-t">combustion</b> est une <b>transformation chimique</b> qui libère beaucoup de <b>chaleur</b> (et souvent de la lumière : une flamme).<br><br>' +
            'Voici une bougie posée sur la paillasse. Sous la scène, le <b>triangle du feu</b> montre ce qui est réuni.',
          task: 'Allume la bougie avec une allumette.', setup: function () { CB().L1.candle(); },
          check: function (s) { return s.lit && s.f > 0.6; }, hold: 1200 },
        { title: 'Le triangle du feu', text: 'Pour qu\'une combustion se produise, il faut <b>trois éléments</b> : c\'est le <b class="cb-t">triangle du feu</b>.<br>' +
            '• le <b style="color:#A9500F">combustible</b> : la matière qui brûle (ici, la cire de la bougie) ;<br>' +
            '• le <b style="color:#1F6FB2">comburant</b> : la matière qui permet au combustible de brûler (ici, le <b>dioxygène</b> de l\'air) ;<br>' +
            '• la <b style="color:#C0321F">source de chaleur</b> : le point chaud qui démarre la réaction (ici, l\'allumette). Ensuite, la combustion s\'entretient toute seule avec sa propre chaleur.',
          quiz: { q: 'Dans cette expérience, le comburant est :', choices: ['le dioxygène de l\'air', 'la cire de la bougie', 'l\'allumette'], answer: 0,
            explain: 'La cire brûle : c\'est le combustible. L\'allumette apporte la chaleur. Le comburant, c\'est le dioxygène de l\'air.' } },
        { title: 'Sous la cloche', text: 'Le combustible et le comburant sont tous les deux des <b>réactifs</b> : ils sont consommés pendant la combustion.<br><br>' +
            'Que se passe-t-il si on enferme la bougie allumée sous une cloche en verre, avec seulement l\'air qu\'elle contient ?',
          task: 'Pose la cloche sur la bougie allumée, et observe la quantité de dioxygène.', setup: function () { CB().L1.cloche(); },
          check: function (s) { return s.events.indexOf('out:o2') >= 0; }, hold: 800 },
        { title: 'Pourquoi ?', text: 'La bougie s\'est éteinte alors qu\'il restait de la cire.',
          quiz: { q: 'Pourquoi la bougie s\'est-elle éteinte ?', choices: ['il n\'y avait plus assez de dioxygène sous la cloche', 'la cloche a refroidi la flamme', 'toute la cire avait brûlé'], answer: 0,
            explain: 'La combustion consomme le dioxygène : sans assez de comburant, elle s\'arrête. Le triangle du feu n\'est plus complet.' } },
        { title: 'Le dioxygène pur', text: 'L\'air ne contient qu\'environ <b>20 % de dioxygène</b>. Que se passe-t-il avec du <b>dioxygène pur</b> ?<br><br>' +
            'Le <b>charbon de bois</b> est presque du carbone pur. Allumé, il rougeoie sans grande flamme.',
          task: 'Allume le charbon de bois, puis ouvre le robinet de dioxygène pur.', setup: function () { CB().L1.oxy(); },
          check: function (s) { return s.lit && s.o2flow && s.f > 1.5; }, hold: 1500 },
        { title: 'Vrai ou faux ?', text: 'Avec plus de comburant, la combustion est <b>plus intense</b> : le charbon brille beaucoup plus fort.<br><br>Mais sans combustible ou sans comburant, rien ne brûle.',
          quiz: { q: 'Un récipient rempli à 100 % de méthane (un combustible) prendrait facilement feu si on approchait une allumette.', choices: ['Vrai', 'Faux'], answer: 1,
            explain: 'Il n\'y a pas de comburant (pas de dioxygène) dans le récipient : pas de combustion possible.' } }
      ],
      memo: function () {
        return memo('La combustion', '<p>Une <b>combustion</b> est une transformation chimique qui libère beaucoup de <b>chaleur</b>. Pour qu\'elle se produise, il faut les trois éléments du <b>triangle du feu</b> :</p>' + CB().memo.tri()) +
          memo('Les trois éléments', '<p><b style="color:#A9500F">Combustible</b> : matière capable de brûler, souvent dite « inflammable ». C\'est un réactif de la combustion.</p>' +
            '<p><b style="color:#1F6FB2">Comburant</b> : matière ininflammable qui permet au combustible de brûler, c\'est aussi un réactif. Le plus courant : le <b>dioxygène</b> de l\'air.</p>' +
            '<p><b style="color:#C0321F">Source de chaleur</b> : point chaud qui permet à la réaction de démarrer ; ensuite elle s\'entretient par sa propre chaleur.</p>' +
            '<p class="st-memo__note">Plus il y a de comburant, plus la combustion est intense. S\'il manque un des trois éléments, la combustion s\'arrête.</p>');
      },
      train: { label: 'Retrouve le combustible, le comburant et la source de chaleur de situations de la vie courante', screen: 'screen-cb1', start: function () { CB().Tri.drill(); } }
    },
    {
      id: 'cb-equation', group: 3, color: 'f2', title: 'L\'équation d\'une combustion', sub: 'Réactifs, produits et conservation des atomes',
      host: 'screen-cb2', start: function () { CB().L2.start(); }, state: function () { return CB().L2.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'La combustion du méthane', text: 'Le <b>méthane</b> (CH₄) est le gaz de ville des cuisinières. Il brûle dans le dioxygène de l\'air et produit du <b>dioxyde de carbone</b> et de l\'<b>eau</b>.<br><br>' +
            'Au-dessus de l\'équation, les modèles moléculaires : les atomes de carbone en noir, d\'hydrogène en blanc, d\'oxygène en rouge.',
          setup: function () { CB().L2.eq('ch4'); },
          quiz: { q: 'Dans la combustion du méthane, le combustible est :', choices: ['le méthane', 'le dioxygène', 'le dioxyde de carbone'], answer: 0,
            explain: 'Le méthane brûle : c\'est le combustible. Le dioxygène est le comburant. Le dioxyde de carbone et l\'eau sont les produits.' } },
        { title: 'Équilibrer', text: 'Le combustible et le comburant sont les <b>réactifs</b> ; le dioxyde de carbone et l\'eau sont les <b>produits</b>.<br><br>' +
            'Pendant la combustion, les atomes sont <b>conservés</b> : il faut les mêmes atomes des deux côtés. Les pastilles sous l\'équation les comptent.',
          task: 'Règle les coefficients avec + et − pour équilibrer l\'équation, puis clique sur « Faire réagir ».', setup: function () { CB().L2.eq('ch4'); },
          check: function (s) { return s.key === 'ch4' && s.reacted; }, hold: 1200 },
        { title: 'Vrai ou faux ?', text: 'L\'équation équilibrée s\'écrit : <span class="lesson-eq">CH₄ + 2 O₂ → CO₂ + 2 H₂O</span>Les atomes se sont <b>réarrangés</b> : aucun n\'a disparu, aucun n\'est apparu.',
          quiz: { q: 'Cette combustion produit 2 fois plus d\'eau que de dioxyde de carbone.', choices: ['Vrai', 'Faux'], answer: 0,
            explain: 'Il y a un coefficient 2 devant H₂O et 1 (qu\'on n\'écrit pas) devant CO₂ : 2 molécules d\'eau pour 1 molécule de dioxyde de carbone.' } },
        { title: 'Le moteur à dihydrogène', text: 'Le <b>dihydrogène</b> (H₂) mélangé au dioxygène est un mélange explosif. Il est au cœur de prototypes de moteurs qui ne rejettent pas de dioxyde de carbone, seulement de l\'<b>eau</b>.',
          task: 'Équilibre l\'équation de la combustion du dihydrogène, puis fais réagir.', setup: function () { CB().L2.eq('h2'); },
          check: function (s) { return s.key === 'h2' && s.reacted; }, hold: 1200 },
        { title: 'Le butane', text: 'Le <b>butane</b> (C₄H₁₀) est le gaz des briquets. Il contient du carbone et de l\'hydrogène, comme le méthane : il produit lui aussi du dioxyde de carbone et de l\'eau.<br><br>' +
            'Méthode : équilibre d\'abord les atomes de <b>carbone</b>, puis d\'<b>hydrogène</b>, et termine par l\'<b>oxygène</b>. Si le nombre d\'oxygène ne tombe pas juste, double tous les coefficients et recommence !',
          task: 'Équilibre l\'équation de la combustion du butane, puis fais réagir.', setup: function () { CB().L2.eq('c4h10'); },
          check: function (s) { return s.key === 'c4h10' && s.reacted; }, hold: 1200 }
      ],
      memo: function () {
        return memo('L\'équation d\'une combustion', '<p>Le combustible et le comburant sont les <b>réactifs</b> ; ils forment les <b>produits</b>.</p>' + CB().memo.eq() +
            '<p>Un combustible qui contient du carbone et de l\'hydrogène (méthane, butane, bois, bougie…) produit du <b>dioxyde de carbone</b> et de l\'<b>eau</b>.</p>') +
          memo('La conservation des atomes', '<p>Les atomes des réactifs se <b>réarrangent</b> pour former les produits, mais ils sont <b>conservés</b> : on équilibre l\'équation avec des coefficients.</p>' +
            '<p class="lesson-eq">2 H₂ + O₂ → 2 H₂O</p><p class="lesson-eq">2 C₄H₁₀ + 13 O₂ → 8 CO₂ + 10 H₂O</p>');
      },
      train: { label: 'Équilibre l\'équation de combustions tirées au hasard', screen: 'screen-cb2', start: function () { CB().Rx.drill(); } }
    },
    {
      id: 'cb-feu', group: 3, color: 'f3', title: 'Lutter contre le feu', sub: 'Supprimer un élément du triangle du feu',
      host: 'screen-cb3', start: function () { CB().L3.start(); }, state: function () { return CB().L3.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'Éteindre un feu', text: 'Pour arrêter une combustion, il suffit de supprimer <b>un</b> des trois éléments du triangle du feu : le combustible, le comburant ou la chaleur.<br><br>' +
            'Voici un feu de bois. L\'<b>eau</b> absorbe la chaleur du feu et le refroidit.',
          task: 'Éteins le feu de bois en le privant de chaleur.', setup: function () { CB().L3.fire('bois', 'eau'); },
          check: function (s) { return s.ok; }, hold: 800 },
        { title: 'Étouffer le feu', text: 'Une <b>couverture anti-feu</b> (ou un torchon) posée sur le feu l\'empêche de recevoir l\'air : on dit qu\'on l\'<b>étouffe</b>.',
          task: 'Éteins cette corbeille de papiers en la privant de comburant.', setup: function () { CB().L3.fire('papier', 'cover'); },
          check: function (s) { return s.ok; }, hold: 800 },
        { title: 'Plus de combustible', text: 'Pour un feu de gaz, on ferme le <b>robinet</b>. Pour un feu de forêt, les pompiers coupent les arbres devant le feu : c\'est un <b>pare-feu</b>. Dans les deux cas, on retire ce qui pourrait brûler.',
          task: 'Éteins le feu du brûleur à gaz en le privant de combustible.', setup: function () { CB().L3.fire('gaz', 'remove'); },
          check: function (s) { return s.ok; }, hold: 800 },
        { title: 'Le feu de casserole', text: 'Attention, un piège ! De l\'huile a pris feu dans une casserole.',
          task: 'Éteins ce feu de casserole sans danger.', setup: function () { CB().L3.fire('huile', 'cover'); },
          check: function (s) { return s.ok; }, hold: 800 },
        { title: 'Jamais d\'eau sur l\'huile', text: 'L\'eau tombe au fond de l\'huile brûlante, se vaporise d\'un coup et projette l\'huile enflammée tout autour : c\'est très dangereux !',
          quiz: { q: 'Pour éteindre un feu d\'huile dans une casserole, il faut :', choices: ['poser un couvercle (ou un linge humide) et couper la plaque', 'jeter un verre d\'eau dessus', 'souffler dessus'], answer: 0,
            explain: 'L\'eau projette l\'huile enflammée ; souffler apporte de l\'air (du comburant). Le couvercle prive le feu de comburant.' } }
      ],
      memo: function () {
        return memo('Lutter contre le feu', '<p>Pour arrêter une combustion, on supprime <b>un des trois éléments</b> du triangle du feu :</p>' + CB().memo.fight()) +
          memo('Attention', '<p><b>Jamais d\'eau sur un feu d\'huile</b> ou sur un appareil électrique : on étouffe le feu (couvercle, couverture anti-feu).</p>' +
            '<p>En cas d\'incendie : on sort, on ferme la porte derrière soi et on appelle les pompiers (<b>18</b> ou <b>112</b>).</p>');
      },
      train: { label: 'Éteins des feux tirés au hasard avec la bonne méthode', screen: 'screen-cb3', start: function () { CB().Fight.drill(); } }
    },
    {
      id: 'cb-masse', group: 3, color: 'f4', title: 'La masse et la combustion', sub: 'La matière ne disparaît pas : elle se transforme',
      host: 'screen-cb4', start: function () { CB().L4.start(); }, state: function () { return CB().L4.state(); }, endLabel: 'À retenir',
      steps: [
        { title: 'Une bougie sur la balance', text: 'Pendant une combustion, les atomes sont conservés. Mais la <b>masse</b>, elle, change-t-elle ?<br><br>Une bougie est posée sur une balance.',
          task: 'Allume la bougie, puis observe la masse affichée par la balance.', setup: function () { CB().L4.candle(); },
          check: function (s) { return s.lit && s.dm < -3; }, hold: 600 },
        { title: 'Où est passée la matière ?', text: 'La masse de la bougie <b>diminue</b> pendant qu\'elle brûle.',
          quiz: { q: 'La masse de la bougie diminue car :', choices: ['les produits de la combustion (dioxyde de carbone et eau) sont des gaz qui partent dans l\'air', 'la matière de la bougie disparaît', 'la flamme est plus légère que l\'air'], answer: 0,
            explain: 'Rien ne disparaît : la cire se transforme en dioxyde de carbone et en vapeur d\'eau, des gaz qui s\'échappent de la balance.' } },
        { title: 'La paille de fer', text: 'La <b>paille de fer</b> brûle aussi : le fer réagit avec le dioxygène de l\'air.<br><span class="lesson-eq">3 Fe + 2 O₂ → Fe₃O₄</span>',
          task: 'Allume la paille de fer, puis observe la masse affichée par la balance.', setup: function () { CB().L4.iron(); },
          check: function (s) { return s.dm > 2.5; }, hold: 600 },
        { title: 'Plus lourde ?', text: 'Cette fois, la masse <b>augmente</b> !',
          quiz: { q: 'La masse de la paille de fer augmente car :', choices: ['le fer se combine au dioxygène de l\'air pour former de l\'oxyde de fer, un solide', 'la flamme ajoute de la matière', 'la paille de fer absorbe l\'humidité'], answer: 0,
            explain: 'Le produit, l\'oxyde de fer Fe₃O₄, est un solide qui reste sur la balance : il contient les atomes de fer ET les atomes d\'oxygène venus de l\'air.' } },
        { title: 'Dans un récipient fermé', text: 'Et si rien ne pouvait entrer ni sortir ? On allume la paille de fer, puis on la couvre d\'une cloche posée sur la balance : le récipient est fermé.',
          task: 'Allume la paille de fer, pose la cloche, puis observe la masse jusqu\'à la fin de la combustion.', setup: function () { CB().L4.closed(); },
          check: function (s) { return s.closed && (s.outClosed || s.litClosedT > 4); }, hold: 1500 },
        { title: 'La conservation de la masse', text: 'Dans le récipient fermé, la masse <b>ne change pas</b> : le dioxygène consommé était déjà dans la cloche, et l\'oxyde de fer formé y reste.',
          quiz: { q: 'Lors d\'une combustion dans un récipient fermé, la masse totale :', choices: ['ne change pas', 'augmente', 'diminue'], answer: 0,
            explain: 'Les atomes sont conservés : la masse des réactifs consommés est égale à la masse des produits formés. Rien ne se perd, rien ne se crée, tout se transforme !' } }
      ],
      memo: function () {
        return memo('La conservation de la masse', '<p>Pendant une combustion, les atomes sont conservés : la <b>masse des réactifs consommés</b> est égale à la <b>masse des produits formés</b>. Dans un récipient fermé, la masse ne change pas.</p>' +
            '<p class="st-memo__note">« Rien ne se perd, rien ne se crée, tout se transforme » (Lavoisier).</p>') +
          memo('À l\'air libre', '<p><b>Bougie, bois, alcool</b> : la masse <b>diminue</b>, car les produits (dioxyde de carbone, eau) sont des gaz qui s\'échappent.</p>' +
            '<p><b>Paille de fer</b> : la masse <b>augmente</b>, car le fer se combine au dioxygène de l\'air pour former de l\'oxyde de fer, un solide qui reste sur la balance.</p>');
      },
      train: qcm('la combustion', ['feu', 'combu', 'cbmasse'])
    },

    // ================= 7. L'atome =================
    {
      id: 'atome', group: 4, color: 'k1', title: 'L\'atome', sub: 'Protons, neutrons, électrons et écriture conventionnelle',
      host: 'screen-atom-cours', start: function () { window.AtomCours.reset(); }, state: atom,
      steps: [
        { title: 'L\'atome', text: 'Un <b>atome</b> est une particule microscopique qui constitue les molécules. Il est indivisible. On connaît aujourd\'hui <b>118 types d\'atomes</b>, classés dans le <b>tableau périodique des éléments</b>.' },
        { title: 'Le noyau et les protons', text: 'Au centre de l\'atome se trouve le <b>noyau</b>. Il contient des <b>protons</b>, des particules de charge <span class="ion-pos">positive (+)</span>.',
          task: 'Ajoute un proton.', setup: function () { window.AtomCours.reset(); }, check: function (c) { return c.protons === 1; } },
        { title: 'Le nom de l\'atome', text: 'Avec un seul proton, c\'est un atome d\'hydrogène ! Un atome est nommé en fonction de son <b>nombre de protons</b>.',
          task: 'Ajoute des protons jusqu\'à obtenir un atome d\'oxygène.', prep: function () { window.AtomCours.ctrl().setCounts(1, 0, 0); }, check: function (c) { return c.protons === 8; } },
        { title: 'Les neutrons', text: 'Le noyau contient aussi des <b>neutrons</b>, des particules neutres (sans charge). Tant que le noyau n\'a pas le bon nombre de neutrons, il tremble.<br><br>Les protons et les neutrons du noyau s\'appellent les <b>nucléons</b>.',
          task: 'Ajoute des neutrons jusqu\'à ce que le noyau de l\'atome d\'oxygène ne tremble plus.', prep: function () { window.AtomCours.ctrl().setCounts(8, 0, 0); }, check: function (c) { return c.protons === 8 && c.neutrons === 8; } },
        { title: 'Les électrons', text: 'Autour du noyau se trouvent les <b>électrons</b>, des particules de charge <span class="ion-neg">négative (−)</span>.<br><br>Un atome est <b>électriquement neutre</b> : il a autant de charges positives que de charges négatives, donc <b>autant de protons que d\'électrons</b>.',
          task: 'Ajoute des électrons pour que l\'atome d\'oxygène soit neutre.', prep: function () { window.AtomCours.ctrl().setCounts(8, 8, 0); }, check: function (c) { return c.protons === 8 && c.neutrons === 8 && c.electrons === 8; } },
        { title: 'L\'écriture conventionnelle', text: 'Chaque case du tableau périodique donne l\'<b>écriture conventionnelle</b> d\'un atome : son nom, son <b>symbole</b>, le nombre de <b>nucléons</b> en haut et le nombre de <b>protons</b> en bas (c\'est aussi son <b>numéro atomique</b>).' + cell(8) +
          'Pour l\'oxygène : 16 nucléons et 8 protons.' },
        { title: 'L\'atome de lithium', text: 'Voici l\'écriture conventionnelle du lithium :' + cell(3) +
          '• protons : le nombre du bas ;<br>• électrons : autant que de protons, car l\'atome est neutre ;<br>• neutrons : les nucléons sans les protons (nombre du haut − nombre du bas).',
          task: 'Construis l\'atome de lithium d\'après son écriture conventionnelle.', setup: function () { window.AtomCours.reset(); },
          check: function (c) { return c.protons === 3 && c.neutrons === 4 && c.electrons === 3; } },
        { title: 'Le sens inverse', text: 'Cette fois, l\'atome est déjà construit : compte ses particules pour trouver son écriture conventionnelle. Le tableau périodique t\'aide à trouver son symbole.',
          task: 'Écris l\'écriture conventionnelle de l\'atome construit.', cls: 'lesson-atom-hidden',
          setup: function (ctx) {
            var el = window.Units.getByZ([5, 6, 7, 9, 10, 11, 12, 13][Math.floor(Math.random() * 8)]);
            ctx.el = el;
            window.AtomCours.ctrl().setCounts(el.z, el.mass - el.z, el.z);
          },
          form: { table: true, fields: [
            { key: 'sym', label: 'Symbole', expect: function (ctx) { return ctx.el.symbol; } },
            { key: 'a', label: 'Nombre du haut (nucléons)', expect: function (ctx) { return String(ctx.el.mass); }, num: true },
            { key: 'z', label: 'Nombre du bas (protons)', expect: function (ctx) { return String(ctx.el.z); }, num: true }
          ] } }
      ],
      memo: function () {
        return memo('L\'atome', '<p>Particule microscopique qui constitue les molécules. Il est indivisible ; on en connaît 118 types, classés dans le tableau périodique.</p>') +
          memo('Sa composition', '<p>Un <b>noyau</b> qui contient des <b>protons</b> (charge <span class="ion-pos">+</span>) et des <b>neutrons</b> (neutres) : ce sont les <b>nucléons</b>.</p><p>Des <b>électrons</b> (charge <span class="ion-neg">−</span>) autour du noyau.</p>') +
          memo('Ses propriétés', '<p>Un atome est <b>électriquement neutre</b> : autant de protons que d\'électrons.</p><p>Un atome est nommé en fonction de son <b>nombre de protons</b>.</p>') +
          memo('L\'écriture conventionnelle', '<div class="lesson-memo-row">' + cell(3) + '<p>En haut : le nombre de <b>nucléons</b>.<br>En bas : le nombre de <b>protons</b> (numéro atomique).<br>Électrons = protons.<br>Neutrons = nucléons − protons.</p></div>');
      },
      train: { label: 'Construire et identifier des atomes', screen: 'screen-atom-exercice', start: function () { window.Ions.atomExercice.start(); } }
    },

    // ================= 8. Les ions =================
    {
      id: 'ions', group: 4, color: 'k2', title: 'Les ions', sub: 'Un atome qui a gagné ou perdu des électrons',
      host: 'screen-ion-cours', start: function () { window.Ions.cours.start(); }, state: function () { return window.Ions.cours.state(); },
      steps: [
        { title: 'Les ions', text: 'Un <b>ion</b> est un atome qui a <b>gagné</b> ou <b>perdu</b> un ou plusieurs électrons :<br>• un ion <span class="ion-pos">positif</span> a <span class="ion-pos">perdu</span> des électrons ; on note au-dessus de son symbole le nombre d\'électrons perdus suivi d\'un <span class="ion-pos">+</span> ;<br>• un ion <span class="ion-neg">négatif</span> a <span class="ion-neg">gagné</span> des électrons ; on note le nombre d\'électrons gagnés suivi d\'un <span class="ion-neg">−</span>.' },
        { title: 'Un atome', text: 'Un ion est avant tout un atome. Commençons donc par construire un atome neutre.',
          setup: function () { window.Ions.cours.lessonIon(1); },
          task: function (c, s) { return 'Construis l\'atome ' + s.name + ' (neutre).'; }, check: function (s) { return s.atomOK; } },
        { title: 'Un ion positif', text: 'Un ion <span class="ion-pos">positif</span> est un atome qui a <span class="ion-pos">perdu</span> des électrons. Pour retirer un électron, clique sur la zone des électrons de l\'atome.',
          prep: function () { window.Ions.cours.lessonIon(1); }, setup: function () { window.Ions.cours.goStep(2); },
          task: function (c, s) { return 'Retire ' + s.n + ' électron' + (s.n > 1 ? 's' : '') + ' pour fabriquer l\'ion ' + s.ion + '.'; }, check: function (s) { return s.ionOK; } },
        { title: 'Un autre atome', text: 'Fabriquons maintenant un ion négatif, à partir d\'un autre atome.',
          setup: function () { window.Ions.cours.lessonIon(-1); },
          task: function (c, s) { return 'Construis l\'atome ' + s.name + ' (neutre).'; }, check: function (s) { return s.atomOK; } },
        { title: 'Un ion négatif', text: 'Un ion <span class="ion-neg">négatif</span> est un atome qui a <span class="ion-neg">gagné</span> des électrons.',
          prep: function () { window.Ions.cours.lessonIon(-1); }, setup: function () { window.Ions.cours.goStep(2); },
          task: function (c, s) { return 'Ajoute ' + s.n + ' électron' + (s.n > 1 ? 's' : '') + ' pour fabriquer l\'ion ' + s.ion + '.'; }, check: function (s) { return s.ionOK; } }
      ],
      memo: function () {
        return memo('Les ions', '<p>Un ion est un atome qui a gagné ou perdu des électrons ; on l\'indique par un chiffre et un signe en haut du symbole.</p>' +
          '<p>Un ion avec un « <span class="ion-pos">+</span> » est <span class="ion-pos">positif</span> : il a <span class="ion-pos">perdu</span> des électrons. ' + ion('Na', 1) + ', ' + ion('Fe', 2) + ', ' + ion('Al', 3) + '</p>' +
          '<p>Un ion avec un « <span class="ion-neg">−</span> » est <span class="ion-neg">négatif</span> : il a <span class="ion-neg">gagné</span> des électrons. ' + ion('Cl', -1) + ', ' + ion('O', -2) + ', ' + ion('N', -3) + '</p>') +
          memo('Sa composition', '<p>Le noyau ne change pas : un ion a le même nombre de protons que son atome.</p><p>Exemple : l\'ion ' + ion('K', 1) + ' a 19 protons et 18 électrons ; l\'ion ' + ion('S', -2) + ' a 16 protons et 18 électrons.</p>');
      },
      train: { label: 'Construire et identifier des ions', screen: 'screen-ion-exercice', start: function () { window.Ions.exercice.start(); } }
    },

    // ================= 9. Identifier les ions =================
    {
      id: 'tests', group: 4, color: 'k3', title: 'Identifier les ions', sub: 'Soude, nitrate d\'argent et test à la flamme',
      host: 'screen-lab', start: function () { window.Lab.free.start(); }, state: function () { return window.Lab.free.state(); },
      steps: [
        { title: 'Les tests chimiques', text: 'Les ions dissous dans une solution sont invisibles. Pour les identifier, on verse quelques gouttes d\'un <b>réactif</b> : avec certains ions, il se forme un <b>précipité</b>, un solide coloré qui apparaît dans le tube.' },
        { title: 'La soude et l\'ion cuivre', text: 'Appuie sur « Sélectionner un ion », puis clique sur le flacon de soude pour en verser dans le tube.',
          setup: freshLab, task: 'Teste l\'ion ' + ion('Cu', 2) + ' avec la soude.', check: function (s) { return tested(s, 'Cu2+', 'naoh', 'bleu'); } },
        { title: 'Le précipité bleu', text: 'Observe la couleur du précipité.',
          quiz: { q: 'Avec la soude, l\'ion cuivre ' + ion('Cu', 2) + ' forme un précipité :', choices: ['vert', 'bleu', 'blanc'], answer: 1 } },
        { title: 'Les ions fer', text: 'Il existe deux ions fer. Pour faire un nouveau test, vide d\'abord le tube.',
          setup: freshLab, task: 'Teste l\'ion ' + ion('Fe', 2) + ' puis l\'ion ' + ion('Fe', 3) + ' avec la soude.',
          check: function (s) { return tested(s, 'Fe2+', 'naoh', 'vert') && tested(s, 'Fe3+', 'naoh', 'rouille'); } },
        { title: 'Le nitrate d\'argent', text: 'Le nitrate d\'argent révèle l\'ion chlorure.',
          setup: freshLab, task: 'Teste l\'ion ' + ion('Cl', -1) + ' avec le nitrate d\'argent.', check: function (s) { return tested(s, 'Cl-', 'ag', 'blanc'); } },
        { title: 'Le test à la flamme', text: 'Certains ions colorent la flamme d\'un bec : c\'est le <b>test à la flamme</b>. Clique sur le bec pour l\'allumer, puis à nouveau pour y tester l\'échantillon.',
          setup: freshLab, task: 'Teste l\'ion lithium ' + ion('Li', 1) + ' à la flamme.', check: function (s) { return tested(s, 'Li+', 'flame', 'rouge fuchsia'); } },
        { title: 'Un ion inconnu', text: 'Un ion inconnu se trouve dans le tube. Il forme un précipité avec l\'un des réactifs. Fais des tests, compare avec le tableau de données, puis indique quel ion est dans le tube.',
          setup: function () { window.Lab.free.mystery(pick(['Cl-', 'Fe2+', 'Fe3+', 'Zn2+'])); },
          task: 'Identifie l\'ion inconnu grâce à la soude et au nitrate d\'argent.', check: function (s) { return s.found; } },
        { title: 'Un autre ion inconnu', text: 'Cet ion ne forme aucun précipité, mais il colore la flamme. Fais le test à la flamme, puis indique quel ion est dans le tube.',
          setup: function () { window.Lab.free.mystery(pick(['Na+', 'Li+', 'Ca2+'])); },
          task: 'Identifie l\'ion inconnu grâce au test à la flamme.', check: function (s) { return s.found; } }
      ],
      memo: function () {
        return memo('Identifier un ion', '<p>On verse quelques gouttes d\'un réactif dans la solution : la couleur du <b>précipité</b> formé révèle l\'ion présent. Certains ions colorent aussi la flamme.</p>') +
          '<div class="lesson-memo-table">' + window.Lab.dataHTML() + '</div>';
      },
      train: { label: 'Identifier un ion inconnu', screen: 'screen-lab-test', start: function () { window.Lab.test.start(); } }
    },

    // ================= 10. Acides et bases =================
    {
      id: 'ph', group: 4, color: 'k4', title: 'Acides et bases', sub: 'Le pH et les ions H⁺ et HO⁻',
      host: 'screen-ph',
      start: function () { window.Lessons.setPh(7); window.PhLab.lesson.start(); },
      state: function () { return { v: +document.getElementById('ph-range').value, lab: window.PhLab.lesson.state() }; },
      steps: [
        { title: 'Le pH', text: 'Le <b>pH</b> (potentiel Hydrogène) mesure l\'<b>acidité</b> ou la <b>basicité</b> d\'une solution. Il varie de <b>0 à 14</b> :' + PH_SCALE +
          'de 0 à 7, la solution est <b>acide</b> ; à 7, elle est <b>neutre</b> ; de 7 à 14, elle est <b>basique</b>.' },
        { title: 'Une solution acide', text: 'Ce bécher contient des ions ' + ion('H', 1) + ' et des ions ' + ion('HO', -1) + '. Dans une solution <b>acide</b>, il y a une <b>majorité d\'ions ' + ion('H', 1) + '</b>.',
          task: 'Déplace le curseur pour obtenir une solution acide, et observe les ions du bécher.', hold: 1000, check: function (s) { return s.v < 7; } },
        { title: 'Une solution basique', text: 'Dans une solution <b>basique</b>, il y a une <b>majorité d\'ions ' + ion('HO', -1) + '</b>.',
          task: 'Déplace le curseur pour obtenir une solution basique, et observe les ions du bécher.', hold: 1000, check: function (s) { return s.v > 7; } },
        { title: 'Une solution neutre', text: 'Dans une solution <b>neutre</b>, comme l\'eau pure, il y a <b>autant d\'ions ' + ion('H', 1) + ' que d\'ions ' + ion('HO', -1) + '</b>.',
          task: 'Déplace le curseur pour obtenir une solution neutre, et observe les ions du bécher.', hold: 3000,
          prep: function () { window.Lessons.setPh(12); }, check: function (s) { return s.v === 7; } },
        { title: 'Mesurer le pH', cls: 'ph-lab-on', text: 'Au laboratoire, on mesure le pH avec du <b>papier pH</b> :' + window.PhLab.protocolHTML() },
        { title: 'Mesurer le pH d\'une solution', cls: 'ph-lab-on', text: 'Choisis un flacon. Fais glisser la pipette dans le bécher pour prélever la solution, puis au-dessus de la bandelette pour y déposer une goutte. La boîte s\'ouvre alors : fais glisser la bandelette sur le cercle et touche la couleur qui correspond.',
          task: 'Choisis une solution et mesure son pH avec le papier pH.', check: function (s) { return s.lab.history.some(function (h) { return h.ok; }); } }
      ],
      memo: function () {
        var cases = [[7, 2, 'acide', 'Majorité d\'ions ' + ion('H', 1)], [4, 4, 'neutre', 'Autant d\'ions ' + ion('H', 1) + ' que d\'ions ' + ion('HO', -1)], [2, 7, 'basique', 'Majorité d\'ions ' + ion('HO', -1)]];
        return memo('Le pH', '<p>Le pH mesure l\'acidité ou la basicité d\'une solution. Il varie de 0 à 14.</p>' + PH_SCALE_PLAIN) +
          memo('Les ions responsables', '<div class="ph-cases">' + cases.map(function (c) {
            return '<div class="ph-case"><div class="ph-case__img">' + window.PhLab.ionsSVG(c[0], c[1]) + '</div><b class="ph-z--' + (c[2] === 'acide' ? 'acid' : c[2] === 'neutre' ? 'neutral' : 'base') + '">Solution ' + c[2] + '</b><span>' + c[3] + '</span></div>';
          }).join('') + '</div>') +
          memo('Mesurer le pH', '<p>On dépose une goutte de solution sur une bandelette de <b>papier pH</b>, puis on compare sa couleur avec celles de la boîte.</p>');
      },
      train: { label: 'Mesurer le pH et identifier des solutions inconnues', screen: 'screen-phlab-test', start: function () { window.PhLab.test.start(); } }
    }
  ];

  L.GROUPS = GROUPS;
  // Leçons d'un module, dans l'ordre (sert aussi aux trophées de Physique Chimie en poche)
  L.ofModule = function (m) { return L.filter(function (l) { return GROUPS[l.group].module === m; }); };
  return L;
})();
