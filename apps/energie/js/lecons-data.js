// ===== Leçons : contenu des étapes =====
// L'ordre compte : la teinte de chaque bouton et le fond de chaque leçon glissent de l'aube
// (première leçon) vers le crépuscule (dernière) en passant par le jour.
// Une étape : { titre (liste des étapes), consigne (fenêtre), tache (bandeau), type (activité), … }
(function () {
  'use strict';

  var A = window.Activites, mini = A.mini, fl = A.fleche, FRAC = A.frac;
  var F = window.CHAINE_DATA.FORMES;
  var TOUTES = ['thermique', 'lumineuse', 'mecanique', 'chimique', 'electrique', 'nucleaire'];
  function bac(id, desc) { return { id: id, nom: F[id].nom, desc: desc, couleur: F[id] }; }
  function formule(f, legende) { return '<div class="formule">' + f + '</div>' + (legende ? '<ul class="unites">' + legende.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>' : ''); }

  /* ---------------------------------------------------------------- 5e ---- */

  var FORMES = {
    id: 'formes', niveau: '5e', titre: "Les formes d'énergie",
    sousTitre: "Repérer l'énergie autour de soi et la classer en six familles",
    fin: 'Tu sais maintenant repérer l\'énergie autour de toi et la ranger dans ses six familles : les six formes d\'énergie.',
    bac: 'chaine',
    etapes: [
      { titre: 'L\'énergie autour de nous', type: 'scene', large: true,
        consigne: '<p>L\'énergie est présente partout : elle est nécessaire au bon fonctionnement de notre quotidien.</p>' +
          '<p>Observe bien cette scène. Certains éléments <b>consomment</b> de l\'énergie, d\'autres en <b>produisent</b>. Attention, d\'autres n\'ont rien à voir avec l\'énergie !</p>',
        tache: 'Clique sur les 10 éléments qui consomment ou produisent de l\'énergie.',
        elements: [
          { id: 'soleil', nom: 'Le Soleil', energie: true, msg: 'Le Soleil produit de la lumière et de la chaleur.' },
          { id: 'centrale', nom: 'La centrale nucléaire', energie: true, msg: 'La centrale nucléaire produit de l\'électricité.' },
          { id: 'eolienne', nom: 'L\'éolienne', energie: true, msg: 'L\'éolienne tourne grâce au vent et produit de l\'électricité.' },
          { id: 'voiture', nom: 'La voiture', energie: true, msg: 'La voiture brûle du carburant pour avancer.' },
          { id: 'chien', nom: 'Le chien qui court', energie: true, msg: 'Le chien mange pour avoir de l\'énergie… et il s\'en sert pour courir !' },
          { id: 'barbecue', nom: 'Le barbecue', energie: true, msg: 'Le charbon de bois brûle et chauffe la grille.' },
          { id: 'lampadaire', nom: 'Le lampadaire', energie: true, msg: 'Le lampadaire consomme de l\'électricité pour éclairer la rue.' },
          { id: 'four', nom: 'Le four', energie: true, msg: 'Le four consomme de l\'électricité pour chauffer.' },
          { id: 'television', nom: 'La télévision', energie: true, msg: 'La télévision consomme de l\'électricité pour afficher des images.' },
          { id: 'pile', nom: 'La pile', energie: true, msg: 'Les substances contenues dans la pile réagissent pour fournir de l\'électricité.' },
          { id: 'chaise', nom: 'La chaise', energie: false, msg: 'Une chaise ne consomme pas d\'énergie et n\'en produit pas.' },
          { id: 'livre', nom: 'Le livre', energie: false, msg: 'Un livre ne consomme pas d\'énergie et n\'en produit pas.' },
          { id: 'cadre', nom: 'Le tableau', energie: false, msg: 'Un tableau accroché au mur ne consomme pas d\'énergie et n\'en produit pas.' }
        ] },
      { titre: 'Six familles d\'énergie', type: 'tri', multi: true, large: true,
        consigne: '<p>On peut classer les énergies en <b>six familles</b> : ce sont les <b>formes d\'énergie</b>.</p>' +
          '<ul class="formes-list">' +
          '<li>' + fl('thermique') + ' la chaleur, le froid…</li><li>' + fl('lumineuse') + ' la lumière</li>' +
          '<li>' + fl('mecanique') + ' les mouvements, la vitesse, la gravité</li><li>' + fl('chimique') + ' les réactions chimiques, les aliments…</li>' +
          '<li>' + fl('electrique') + ' l\'électricité</li><li>' + fl('nucleaire') + ' les réactions nucléaires</li></ul>' +
          '<p>Un élément peut aller dans <b>plusieurs familles</b> : celle de l\'énergie qu\'il consomme et celle de l\'énergie qu\'il produit.</p>',
        tache: 'Range chaque élément dans au moins une famille (glisse-le, ou clique sur lui puis sur une famille).',
        faux: 'Ce n\'est ni l\'énergie qu\'il consomme, ni celle qu\'il produit en premier.',
        bacs: [bac('thermique', 'la chaleur, le froid'), bac('lumineuse', 'la lumière'), bac('mecanique', 'les mouvements, la vitesse'),
          bac('chimique', 'les réactions chimiques, les aliments'), bac('electrique', 'l\'électricité'), bac('nucleaire', 'les réactions nucléaires')],
        items: [
          { id: 'soleil', nom: 'Le Soleil', ok: ['lumineuse', 'thermique'] },
          { id: 'centrale', nom: 'La centrale nucléaire', ok: ['nucleaire', 'electrique'] },
          { id: 'eolienne', nom: 'L\'éolienne', ok: ['mecanique', 'electrique'] },
          { id: 'voiture', nom: 'La voiture', ok: ['chimique', 'mecanique'],
            non: { thermique: 'Le moteur chauffe, mais la voiture sert d\'abord à avancer.' } },
          { id: 'chien', nom: 'Le chien qui court', ok: ['mecanique', 'chimique'],
            non: { thermique: 'Le chien a chaud quand il court, mais ce qui compte ici, c\'est son mouvement et ce qu\'il mange.' } },
          { id: 'barbecue', nom: 'Le barbecue', ok: ['chimique', 'thermique'],
            non: { lumineuse: 'Les braises brillent un peu, mais un barbecue sert d\'abord à chauffer.' } },
          { id: 'lampadaire', nom: 'Le lampadaire', ok: ['electrique', 'lumineuse'],
            non: { thermique: 'Une lampe chauffe un peu, mais elle sert d\'abord à éclairer.' } },
          { id: 'four', nom: 'Le four', ok: ['electrique', 'thermique'],
            non: { lumineuse: 'Le four a une petite lampe, mais il sert d\'abord à chauffer.' } },
          { id: 'television', nom: 'La télévision', ok: ['electrique', 'lumineuse'],
            non: { mecanique: 'La télévision fait aussi du son, mais elle sert d\'abord à afficher des images, c\'est-à-dire de la lumière.',
              thermique: 'La télévision tiédit un peu, mais elle sert d\'abord à afficher des images.' } },
          { id: 'pile', nom: 'La pile', ok: ['chimique', 'electrique'] }
        ] }
    ],
    retenir: [
      { html: '<p>L\'énergie est présente partout et elle est nécessaire au bon fonctionnement de notre quotidien.</p>' +
        '<p>On classe les énergies en <b>six familles</b> : ce sont les <b>formes d\'énergie</b>.</p>' +
        '<ul class="formes-list">' +
        '<li>' + fl('thermique', 'Énergie thermique') + ' la chaleur, le froid…</li><li>' + fl('lumineuse', 'Énergie lumineuse') + ' la lumière</li>' +
        '<li>' + fl('mecanique', 'Énergie mécanique') + ' les mouvements, la vitesse, la gravité</li><li>' + fl('chimique', 'Énergie chimique') + ' les réactions chimiques, les aliments…</li>' +
        '<li>' + fl('electrique', 'Énergie électrique') + ' l\'électricité</li><li>' + fl('nucleaire', 'Énergie nucléaire') + ' les réactions nucléaires</li></ul>' },
      { titre: 'Un objet, plusieurs formes', html: '<p>Un objet peut être lié à deux formes d\'énergie : celle qu\'il <b>consomme</b> et celle qu\'il <b>produit</b>. Exemple : le four consomme de l\'énergie électrique et produit de l\'énergie thermique.</p>' }
    ]
  };

  var SOURCES_DU_COURS = [['soleil', ['lumineuse', 'thermique']], ['charbon', ['chimique']], ['uranium', ['nucleaire']], ['vent', ['mecanique']],
    ['eau', ['mecanique']], ['lune', ['mecanique']], ['petrole', ['chimique']], ['terre', ['thermique']]];

  var SOURCES_LABO = ['soleil', 'charbon', 'uranium', 'vent', 'eau', 'petrole', 'lune', 'terre'];
  function sourcesReliees(p) {
    return SOURCES_LABO.filter(function (id) {
      return p.some(function (c) { return c[0].kind === 'source' && c[0].ref === id && c[0].ok; });
    }).length;
  }
  var SOURCES = {
    id: 'sources', niveau: '5e', titre: "Les sources d'énergie",
    sousTitre: 'Reconnaître une source, renouvelable ou non renouvelable',
    fin: 'Tu sais reconnaître une source d\'énergie, dire quelle forme d\'énergie elle fournit, et si elle est renouvelable ou non.',
    bac: 'chaine',
    etapes: [
      { titre: 'Source ou pas source ?', type: 'tri', large: true,
        consigne: '<p>Une <b>source d\'énergie</b> est un objet qui produit de l\'énergie <b>sans contrainte de fonctionnement</b> : elle n\'a besoin de rien d\'autre pour en produire.</p>' +
          '<p>Le Soleil produit de la chaleur et de la lumière et n\'a besoin de rien pour ça : <b>c\'est une source</b> !</p>' +
          '<p>Une éolienne produit de l\'énergie, mais elle ne fonctionne pas sans le vent : <b>ce n\'est pas une source</b>.</p>',
        tache: 'Range chaque carte : source d\'énergie, ou pas ?',
        faux: 'Pose-toi la question : a-t-il besoin de quelque chose d\'autre pour produire de l\'énergie ?',
        bacs: [{ id: 'source', nom: 'Source d\'énergie', desc: 'produit de l\'énergie sans avoir besoin de rien', couleur: { fill: '#C9EBB8', stroke: '#5E9C46', ink: '#24452A' } },
          { id: 'pas', nom: 'Pas une source', desc: 'a besoin de quelque chose pour fonctionner', couleur: { fill: '#E3E7EC', stroke: '#7D8896', ink: '#2E3A48' } }],
        items: [
          { id: 'soleil', nom: 'Soleil', ok: ['source'] },
          { id: 'vent', nom: 'Vent', ok: ['source'], non: { pas: 'Le vent souffle tout seul, il n\'a besoin de rien : c\'est une source.' } },
          { id: 'eolienne', nom: 'Éolienne', ok: ['pas'], non: { source: 'L\'éolienne ne tourne pas sans vent : ce n\'est pas une source.' } },
          { id: 'charbon', nom: 'Charbon', ok: ['source'] },
          { id: 'eau', nom: 'Eau qui coule', ok: ['source'] },
          { id: 'barrage', nom: 'Barrage', ok: ['pas'], non: { source: 'Le barrage a besoin de l\'eau qui coule pour produire de l\'électricité.' } },
          { id: 'petrole', nom: 'Pétrole', ok: ['source'] },
          { id: 'lampe', nom: 'Lampe', ok: ['pas'], non: { source: 'La lampe a besoin d\'électricité pour éclairer.' } },
          { id: 'uranium', nom: 'Uranium', ok: ['source'] },
          { id: 'centrale', nom: 'Centrale nucléaire', ok: ['pas'], non: { source: 'La centrale a besoin d\'uranium pour fonctionner.' } },
          { id: 'photovoltaique', nom: 'Panneau solaire', ok: ['pas'], non: { source: 'Le panneau solaire a besoin de la lumière du Soleil.' } }
        ] },
      { titre: 'Ce que fournit chaque source', type: 'chaine', place: 180, zoom: 0.9,
        consigne: '<p>Chaque source fournit une forme d\'énergie. Dans ce labo, les sources sont déjà posées les unes au-dessus des autres.</p>' +
          '<p>Glisse une <b>flèche</b> à la sortie de chaque source : celle de l\'énergie qu\'elle fournit. Quand c\'est juste, la source et sa flèche deviennent <b class="ok-word">vertes</b>.</p>',
        tache: 'Accroche à chaque source la flèche de l\'énergie qu\'elle fournit.',
        sources: [], convs: [], formes: TOUTES,
        // Deux colonnes de quatre sources, avec la place d'une flèche à droite de chacune
        preset: SOURCES_LABO.map(function (id, i) { return { kind: 'source', ref: id, x: i < 4 ? 0 : 330, y: (i % 4) * 128, locked: true }; }),
        verifier: function (p) { return sourcesReliees(p) === SOURCES_LABO.length; },
        progres: function (p) { return '<b>' + sourcesReliees(p) + '</b> / ' + SOURCES_LABO.length + ' sources reliées'; } },
      { titre: 'Renouvelable ou non ?', type: 'tri', large: true,
        consigne: '<p>Une source <b>renouvelable</b> est une source qui <b>ne s\'épuisera pas</b> à l\'échelle de l\'humanité : elle se renouvelle sans cesse. Exemples : le Soleil, le vent, l\'eau.</p>' +
          '<p>Une source <b>non renouvelable</b> est une source qui <b>s\'épuisera</b> à l\'échelle de l\'humanité : ses réserves diminuent chaque fois qu\'on l\'utilise. Exemples : le charbon, le pétrole, l\'uranium.</p>',
        rappel: '<p><b>Renouvelable</b> : ne s\'épuisera pas à l\'échelle de l\'humanité.</p><p><b>Non renouvelable</b> : s\'épuisera à l\'échelle de l\'humanité.</p>',
        tache: 'Range chaque source : renouvelable ou non renouvelable ?',
        faux: 'Relis les définitions : cette source peut-elle s\'épuiser à l\'échelle de l\'humanité ?',
        bacs: [{ id: 're', nom: 'Renouvelable', desc: 'ne s\'épuisera pas à l\'échelle de l\'humanité', couleur: { fill: '#C9EBB8', stroke: '#5E9C46', ink: '#24452A' } },
          { id: 'nr', nom: 'Non renouvelable', desc: 's\'épuisera à l\'échelle de l\'humanité', couleur: { fill: '#F6D2C4', stroke: '#B5523F', ink: '#5A1F12' } }],
        items: [
          { id: 'soleil', nom: 'Soleil', ok: ['re'] }, { id: 'vent', nom: 'Vent', ok: ['re'] }, { id: 'eau', nom: 'Eau', ok: ['re'] },
          { id: 'lune', nom: 'Lune', ok: ['re'], non: { nr: 'La Lune fait monter et descendre la mer (les marées) depuis toujours : elle ne s\'épuise pas.' } },
          { id: 'terre', nom: 'Chaleur de la Terre', ok: ['re'], non: { nr: 'La Terre est chaude à l\'intérieur et le restera très, très longtemps : cette source ne s\'épuise pas à notre échelle.' } },
          { id: 'bois', nom: 'Bois', ok: ['re'], non: { nr: 'Le bois repousse : il est renouvelable… à condition de replanter les arbres !' }, oui: { re: 'Oui, le bois est renouvelable… si on replante les arbres !' } },
          { id: 'charbon', nom: 'Charbon', ok: ['nr'] }, { id: 'petrole', nom: 'Pétrole', ok: ['nr'] },
          { id: 'gaz', nom: 'Gaz naturel', ok: ['nr'], non: { re: 'Le gaz naturel est extrait du sous-sol, comme le pétrole : ses réserves s\'épuisent.' } },
          { id: 'uranium', nom: 'Uranium', ok: ['nr'], non: { re: 'L\'uranium est extrait du sous-sol : ses réserves s\'épuiseront.' } }
        ] }
    ],
    retenir: [
      { titre: 'Source d\'énergie', html: '<p>Une <b>source d\'énergie</b> est un objet qui produit de l\'énergie <b>sans contrainte de fonctionnement</b>.</p>' +
        '<p>Le Soleil est une source ; une éolienne n\'est pas une source, car elle ne fonctionne pas sans le vent.</p>' +
        '<div class="src-list">' + SOURCES_DU_COURS.map(function (s) { return mini([['source', s[0]]].concat(s[1].length > 1 ? [['fourche', s[1].map(function (f) { return [f]; })]] : [['fleche', s[1][0]]])); }).join('') + '</div>' },
      { titre: 'Renouvelable ou non renouvelable', html: '<p>Une source <b>renouvelable</b> ne s\'épuisera pas à l\'échelle de l\'humanité : Soleil, vent, eau, Lune…</p>' +
        '<p>Une source <b>non renouvelable</b> s\'épuisera à l\'échelle de l\'humanité : charbon, pétrole, gaz naturel, uranium.</p>' +
        '<p class="muted">Fais glisser le curseur pour voir passer les années.</p>', widget: 'frise' }
    ]
  };

  var CONVERTISSEURS = {
    id: 'convertisseurs', niveau: '5e', titre: 'Les convertisseurs',
    sousTitre: "Trouver l'énergie consommée et l'énergie produite par un objet",
    fin: 'Tu sais trouver l\'énergie consommée et la ou les énergies produites par un convertisseur.',
    bac: 'chaine',
    etapes: [
      { titre: 'Le ventilateur', type: 'convertisseur', conv: 'ventilateur', produit: ['mecanique'],
        consigne: '<p>Un <b>convertisseur</b> est un objet qui <b>consomme</b> une forme d\'énergie et en <b>produit</b> une autre.</p>' +
          '<p>Allume le ventilateur et observe ce qu\'il fait. Glisse ensuite les flèches dans les cases : à gauche l\'énergie consommée, à droite l\'énergie produite.</p>',
        tache: 'Allume le ventilateur, puis place l\'énergie qu\'il consomme et celle qu\'il produit.',
        indiceIn: 'Le ventilateur se branche sur une prise…',
        indiceOut: 'Que font les pales du ventilateur ?',
        bravo: 'Bravo : le ventilateur convertit l\'énergie électrique en énergie mécanique (le mouvement des pales).' },
      { titre: 'Le panneau solaire', type: 'convertisseur', conv: 'photovoltaique', produit: ['electrique'],
        consigne: '<p>Attention : un convertisseur ne consomme pas toujours de l\'électricité !</p><p>Observe le panneau solaire (photovoltaïque) : que reçoit-il ? Que fournit-il ?</p>',
        tache: 'Mets le panneau solaire au soleil, puis place l\'énergie qu\'il consomme et celle qu\'il produit.',
        indiceIn: 'Le panneau solaire a besoin du Soleil : que lui envoie le Soleil ?',
        indiceOut: 'Le panneau solaire permet de recharger une batterie ou d\'allumer une lampe…',
        bravo: 'Bravo : le panneau solaire convertit l\'énergie lumineuse en énergie électrique.' },
      { titre: 'La lampe', type: 'convertisseur', conv: 'lampe', produit: ['lumineuse', 'thermique'],
        consigne: '<p>Un convertisseur peut produire <b>plusieurs</b> formes d\'énergie. Allume la lampe et observe bien : que produit-elle ?</p>',
        tache: 'Allume la lampe, puis place l\'énergie qu\'elle consomme et les deux énergies qu\'elle produit.',
        indiceIn: 'Pour s\'allumer, la lampe est branchée… sur quoi ?',
        indiceOut: 'La lampe éclaire… et si tu la touches après un moment ?',
        bravo: 'Bravo : la lampe convertit l\'énergie électrique en énergie lumineuse, et aussi en énergie thermique : elle chauffe.' }
    ],
    retenir: [
      { titre: 'Convertisseur', html: '<p>Un <b>convertisseur</b> est un objet qui <b>consomme</b> une forme d\'énergie et en <b>produit</b> une autre.</p>' +
        mini([['fleche', 'electrique'], ['conv', 'ventilateur'], ['fleche', 'mecanique']]) +
        '<p>Le ventilateur convertit l\'énergie électrique en énergie mécanique.</p>' +
        mini([['fleche', 'lumineuse'], ['conv', 'photovoltaique'], ['fleche', 'electrique']]) +
        '<p>Un convertisseur ne consomme pas toujours de l\'électricité : le panneau solaire consomme de l\'énergie lumineuse.</p>' },
      { titre: 'Plusieurs énergies produites', html: mini([['fleche', 'electrique'], ['conv', 'lampe'], ['fourche', [['lumineuse'], ['thermique']]]]) +
        '<p>Un convertisseur peut produire plusieurs formes d\'énergie : la lampe produit de l\'énergie lumineuse et de l\'énergie thermique.</p>' }
    ]
  };

  var NON_RENOUV = ['source:charbon', 'source:petrole', 'source:gaz', 'source:uranium'];
  function sourcesVersLampe(p) {
    var ids = {};
    A.relie(p, 'source:*', ['conv:lampe', 'fleche:lumineuse']).forEach(function (c) { ids[c[0].ref] = true; });
    return Object.keys(ids).length;
  }
  var CHAINES = {
    id: 'chaines', niveau: '5e', titre: "Les chaînes d'énergie",
    sousTitre: "Représenter le trajet de l'énergie, de la source à l'objet",
    fin: 'Tu sais représenter le trajet de l\'énergie par une chaîne, de la source jusqu\'à l\'objet, et même jusqu\'à la centrale électrique !',
    bac: 'chaine',
    etapes: [
      { titre: 'Les règles', type: 'chaine', large: true,
        consigne: '<p>Pour représenter le trajet de l\'énergie, on dessine une <b>chaîne d\'énergie</b> :</p>' +
          '<ul><li>la <b>source</b> dans un <b>encadré</b> ;</li><li>le <b>convertisseur</b> dans un <b>ovale</b> ;</li><li>chaque <b>forme d\'énergie</b> sur une <b>flèche</b>.</li></ul>' +
          mini([['source', 'soleil'], ['fleche', 'lumineuse'], ['conv', 'photovoltaique'], ['fleche', 'electrique']]) +
          '<p>Commence par la lampe : glisse les pièces, elles s\'aimantent entre elles.</p>',
        tache: 'Construis la chaîne de la lampe : l\'énergie qu\'elle consomme, la lampe, l\'énergie qu\'elle produit.',
        sources: [], convs: ['lampe'], formes: TOUTES,
        verifier: function (p) { return A.has(p, ['fleche:electrique', 'conv:lampe', 'fleche:lumineuse']); } },
      { titre: 'L\'éolienne', type: 'chaine',
        consigne: '<p>Cette fois, la chaîne part d\'une <b>source</b>. Quelle source fait tourner une éolienne ?</p>',
        tache: 'Construis la chaîne de l\'éolienne, en partant de sa source.',
        sources: ['soleil', 'vent', 'eau', 'charbon'], convs: ['eolienne', 'photovoltaique', 'hydrolienne', 'lampe'], formes: TOUTES,
        verifier: function (p) { return A.has(p, ['source:vent', 'fleche:mecanique', 'conv:eolienne', 'fleche:electrique'], true); } },
      { titre: 'Le briquet', type: 'chaine',
        consigne: '<p>Plus difficile : le briquet produit <b>deux</b> formes d\'énergie.</p><p>Glisse deux flèches à la sortie du briquet : elles forment une fourche.</p>',
        tache: 'Construis la chaîne du briquet : l\'énergie qu\'il consomme et les deux énergies qu\'il produit.',
        sources: ['gaz', 'petrole', 'bois'], convs: ['briquet', 'bougie', 'lampe'], formes: TOUTES,
        verifier: function (p) {
          return A.has(p, ['fleche:chimique', 'conv:briquet', 'fleche:thermique']) && A.has(p, ['fleche:chimique', 'conv:briquet', 'fleche:lumineuse']);
        } },
      { titre: 'Du vent à la lumière', type: 'chaine',
        consigne: '<p>Une chaîne peut contenir <b>plusieurs convertisseurs</b> : l\'énergie produite par l\'un est consommée par le suivant.</p>',
        tache: 'Allume une lampe à partir du vent : construis toute la chaîne, de la source jusqu\'à la lumière.',
        convs: ['eolienne', 'hydrolienne', 'photovoltaique', 'alternateur', 'dynamo', 'lampe', 'radiateur', 'ventilateur', 'pile', 'batterie'], formes: TOUTES,
        verifier: function (p) { return A.relie(p, 'source:vent', ['conv:lampe', 'fleche:lumineuse']).length > 0; } },
      { titre: 'Une source non renouvelable', type: 'chaine',
        consigne: '<p>Le charbon, le pétrole, le gaz naturel et l\'uranium sont des sources <b>non renouvelables</b>. On les utilise pourtant beaucoup !</p>',
        tache: 'Fais tourner un ventilateur à partir d\'une source non renouvelable.',
        convs: ['chaudiere', 'reacteur', 'turbine', 'alternateur', 'voiture', 'eolienne', 'photovoltaique', 'ventilateur', 'lampe'], formes: TOUTES,
        verifier: function (p) { return A.relie(p, NON_RENOUV, ['conv:ventilateur', 'fleche:mecanique']).length > 0; } },
      { titre: 'Trois façons d\'allumer une lampe', type: 'chaine',
        consigne: '<p>Il existe de nombreuses façons de produire l\'électricité qui allume une lampe.</p><p>Construis trois chaînes différentes, chacune partant d\'une <b>source différente</b>.</p>',
        tache: 'Allume trois lampes à partir de trois sources différentes.',
        verifier: function (p) { return sourcesVersLampe(p) >= 3; },
        progres: function (p) { return 'Sources différentes : <b>' + Math.min(3, sourcesVersLampe(p)) + '</b> / 3'; } },
      { titre: 'La centrale nucléaire', type: 'chaine',
        consigne: '<p>Dans une centrale nucléaire, l\'<b>uranium</b> fait chauffer de l\'eau dans le <b>réacteur</b>. La vapeur fait tourner une <b>turbine</b>, qui entraîne un <b>alternateur</b> : il produit l\'électricité.</p>',
        tache: 'Construis la chaîne de la centrale nucléaire, de l\'uranium jusqu\'à l\'énergie électrique.',
        sources: ['uranium', 'charbon', 'eau', 'vent'], convs: ['reacteur', 'chaudiere', 'turbine', 'alternateur', 'eolienne', 'lampe'], formes: TOUTES,
        verifier: function (p) {
          return A.has(p, ['source:uranium', 'fleche:nucleaire', 'conv:reacteur', 'fleche:thermique', 'conv:turbine', 'fleche:mecanique', 'conv:alternateur', 'fleche:electrique'], true);
        } }
    ],
    retenir: [
      { titre: 'Les règles', html: '<p>Une <b>chaîne d\'énergie</b> représente le trajet de l\'énergie : la <b>source</b> dans un encadré, le <b>convertisseur</b> dans un ovale, les <b>formes d\'énergie</b> sur des flèches.</p>' +
        mini([['source', 'vent'], ['fleche', 'mecanique'], ['conv', 'eolienne'], ['fleche', 'electrique']]) },
      { titre: 'Plusieurs énergies produites', html: '<p>Un convertisseur peut produire plusieurs formes d\'énergie : on dessine une fourche.</p>' +
        mini([['fleche', 'chimique'], ['conv', 'briquet'], ['fourche', [['thermique'], ['lumineuse']]]]) },
      { titre: 'Plusieurs convertisseurs', html: '<p>L\'énergie produite par un convertisseur peut être consommée par le suivant. Exemple : la centrale nucléaire.</p>' +
        mini([['source', 'uranium'], ['fleche', 'nucleaire'], ['conv', 'reacteur'], ['fleche', 'thermique'], ['conv', 'turbine'], ['fleche', 'mecanique'], ['conv', 'alternateur'], ['fleche', 'electrique']]) }
    ]
  };

  /* ---------------------------------------------------------------- 3e ---- */

  var CINETIQUE = {
    id: 'cinetique', niveau: '3e', titre: "L'énergie cinétique",
    sousTitre: 'Découvrir le rôle de la masse et de la vitesse',
    fin: 'Tu as découvert que l\'énergie cinétique dépend de la masse… et encore plus de la vitesse !',
    bac: 'conservation',
    etapes: [
      { titre: 'Le rôle de la masse', type: 'balles', mode: 'masse',
        consigne: '<p>Un objet en mouvement possède de l\'<b>énergie cinétique</b>. Pour faire glisser la cible, la balle doit lui en fournir : plus la cible va loin, plus la balle lui a donné d\'énergie.</p>' +
          '<p>Commence par comparer deux balles lancées à la <b>même vitesse</b>.</p>',
        tache: 'Lance la balle de basket puis le médecine-ball à la même vitesse, et compare.',
        question: { question: 'Le médecine-ball (1 200 g) est deux fois plus lourd que la balle de basket (600 g). À la même vitesse, la distance parcourue par la cible…',
          choix: ['a doublé', 'est restée la même', 'a été multipliée par 4', 'a été divisée par 2'], bonne: 0,
          indice: 'Compare les deux distances dans le tableau.',
          bravo: 'Oui : quand la masse double, l\'énergie cinétique double aussi.' } },
      { titre: 'Le rôle de la vitesse', type: 'balles', mode: 'vitesse',
        consigne: '<p>Cette fois, garde la <b>même balle</b> et change la <b>vitesse</b> du lancer.</p>',
        tache: 'Lance la même balle à vitesse faible, puis à vitesse forte, et compare.',
        question: { question: 'La vitesse forte (6 m/s) est le double de la vitesse faible (3 m/s). Avec la même balle, la distance parcourue par la cible…',
          choix: ['a été multipliée par 4', 'a doublé', 'est restée la même', 'a été multipliée par 3'], bonne: 0,
          indice: 'Compare les deux distances dans le tableau : combien de fois plus grande ?',
          bravo: 'Exactement : quand la vitesse double, l\'énergie cinétique est multipliée par 4. La vitesse compte encore plus que la masse !' } },
      { titre: 'Défi : le plus loin possible', type: 'balles', mode: 'record',
        consigne: '<p>Utilise ce que tu viens de découvrir pour envoyer la cible le plus loin possible.</p>',
        tache: 'Envoie la cible dans la zone verte, au-delà de 2 m.' }
    ],
    retenir: [
      { titre: 'Énergie cinétique', html: '<p>Un objet en mouvement possède de l\'<b>énergie cinétique</b>. Elle dépend de sa <b>masse</b> et de sa <b>vitesse</b> :</p>' +
        formule('E<sub>c</sub> = ' + FRAC + ' × m × v<sup>2</sup>', ['E<sub>c</sub> : énergie cinétique, en joules (J)', 'm : masse, en kilogrammes (kg)', 'v : vitesse, en mètres par seconde (m/s)']) },
      { titre: 'Masse et vitesse', html: '<ul><li>Si la <b>masse</b> double, l\'énergie cinétique <b>double</b>.</li><li>Si la <b>vitesse</b> double, l\'énergie cinétique est multipliée par <b>4</b> (la vitesse est au carré).</li></ul>' +
        '<p class="muted">Pour passer des km/h aux m/s, on divise par 3,6 : 108 km/h = 30 m/s.</p>' }
    ]
  };

  var PESANTEUR = {
    id: 'pesanteur', niveau: '3e', titre: "L'énergie potentielle de pesanteur",
    sousTitre: 'Comprendre le rôle de la masse, de la hauteur et de la gravité',
    fin: 'Tu as retrouvé les trois ingrédients de l\'énergie potentielle de pesanteur : la masse, l\'intensité de la pesanteur et la hauteur.',
    bac: 'conservation',
    etapes: [
      { titre: 'La masse', type: 'pieds', cas: 'masse', lettre: 'm',
        consigne: '<p>Un objet placé en hauteur possède de l\'<b>énergie potentielle de pesanteur</b> (E<sub>pp</sub>). Quand il tombe, elle se transforme en énergie cinétique… et le pied qui le reçoit le sent bien !</p>' +
          '<p>Pour chaque situation, devine quel pied aura le plus mal, puis regarde. Chaque bonne réponse complète la formule.</p>',
        tache: 'Une boule de pétanque ou une balle de tennis : quel pied aura le plus mal ?' },
      { titre: 'La hauteur', type: 'pieds', cas: 'hauteur', lettre: 'h',
        consigne: '<p>Deux boules de pétanque identiques : l\'une est lâchée à quelques centimètres du pied, l\'autre à plus d\'un mètre.</p>',
        tache: 'Lâchée de près ou de haut : quel pied aura le plus mal ?' },
      { titre: 'La gravité', type: 'pieds', cas: 'gravite', lettre: 'g',
        consigne: '<p>Même boule, même hauteur… mais un pied est sur Terre, l\'autre sur la Lune !</p>' +
          '<p>Sur la Lune, les objets tombent moins vite : la Lune les attire moins fort que la Terre. Cette attraction se mesure avec <b>g</b>, l\'<b>intensité de la pesanteur</b>, en newtons par kilogramme (N/kg).</p>',
        tache: 'Sur Terre ou sur la Lune : quel pied aura le plus mal ?' }
    ],
    retenir: [
      { titre: 'Énergie potentielle de pesanteur', html: '<p>Un objet en hauteur possède de l\'<b>énergie potentielle de pesanteur</b>. Elle dépend de sa masse, de l\'intensité de la pesanteur et de sa hauteur :</p>' +
        formule('E<sub>pp</sub> = m × g × h', ['E<sub>pp</sub> : énergie potentielle de pesanteur, en joules (J)', 'm : masse, en kilogrammes (kg)', 'g : intensité de la pesanteur, en newtons par kilogramme (N/kg)', 'h : hauteur par rapport au sol, en mètres (m)']) },
      { titre: 'L\'intensité de la pesanteur g', html: '<p><b>g</b> mesure avec quelle force un astre attire les objets.</p>' +
        '<ul><li>Sur la <b>Terre</b> : g ≈ 9,8 N/kg (on prend souvent <b>g = 10 N/kg</b>).</li><li>Sur la <b>Lune</b> : g ≈ 1,6 N/kg, environ six fois moins.</li></ul>' +
        '<p class="muted">Exemple : une boule de 0,7 kg à 1 m du sol, sur Terre : E<sub>pp</sub> = 0,7 × 10 × 1 = 7 J.</p>' }
    ]
  };

  var MECANIQUE = {
    id: 'mecanique', niveau: '3e', titre: "L'énergie mécanique et les frottements",
    sousTitre: "Suivre la conservation de l'énergie, et ce que les frottements en font",
    fin: 'L\'énergie ne disparaît jamais : elle se convertit. Les frottements convertissent l\'énergie mécanique en énergie thermique.',
    bac: 'conservation',
    etapes: [
      { titre: 'Une voiture lancée', type: 'voiture', phase: 'roule',
        consigne: '<p>Cette voiture de course roule à vive allure : elle possède de l\'<b>énergie cinétique</b>.</p>' +
          '<p>Calcule-la avec la formule E<sub>c</sub> = ' + FRAC + ' × m × v<sup>2</sup>. Pas de calculatrice : place les bonnes valeurs, le calcul se fera tout seul quand tout sera <b class="ok-word">vert</b>.</p>',
        tache: 'Complète la formule avec la masse et la vitesse de la voiture.' },
      { titre: 'Coup de frein !', type: 'voiture', phase: 'freine',
        consigne: '<p>La voiture freine fort, jusqu\'à s\'arrêter. Observe bien les disques de frein dans les roues.</p><p>Calcule ensuite à nouveau son énergie cinétique.</p>',
        tache: 'Observe le freinage, puis calcule l\'énergie cinétique de la voiture arrêtée.' },
      { titre: 'Où est passée l\'énergie ?', type: 'voiture', phase: 'qcm',
        consigne: '<p>Avant de freiner, la voiture avait 450 000 J d\'énergie cinétique. Arrêtée, elle n\'en a plus du tout…</p>',
        tache: 'Trouve où sont partis les 450 000 J.',
        question: { question: 'Où sont partis les 450 000 J d\'énergie cinétique ?',
          choix: ['Ils ont été convertis en énergie thermique dans les freins : les disques ont chauffé', 'Ils ont disparu : l\'énergie peut se détruire',
            'Ils sont retournés dans le réservoir d\'essence', 'Ils sont restés stockés dans le moteur pour redémarrer', 'Ils ont été convertis en énergie lumineuse par les feux stop'],
          bonne: 0,
          faux: [null, 'L\'énergie ne peut ni disparaître, ni apparaître : elle se convertit d\'une forme en une autre.', 'Le carburant ne se reforme pas quand on freine.',
            'Le moteur ne garde pas d\'énergie quand la voiture freine.', 'Les feux stop consomment un peu d\'électricité, mais ils ne récupèrent pas l\'énergie du mouvement.'],
          bravo: 'Oui ! L\'énergie ne disparaît jamais : elle se convertit. En frottant sur les disques, les freins ont converti l\'énergie cinétique en énergie thermique.' } },
      { titre: 'Le grand huit sans frottement', type: 'huit', mode: 'sans', large: true,
        consigne: '<p>Sur un grand huit, le wagon possède deux énergies : l\'énergie <b>cinétique</b> E<sub>c</sub> (il bouge) et l\'énergie <b>potentielle de pesanteur</b> E<sub>pp</sub> (il est en hauteur).</p>' +
          '<p>Leur somme s\'appelle l\'<b>énergie mécanique</b> : <b>E<sub>m</sub> = E<sub>c</sub> + E<sub>pp</sub></b>.</p>' +
          '<p>Ici, la piste n\'a <b>aucun frottement</b>. Lâche le wagon et observe les jauges.</p>',
        tache: 'Lâche le wagon et observe les jauges pendant un aller-retour.',
        lock: { objet: 'wagon', astre: 'terre', hauteur: 30, revetement: 'aucun' },
        question: { question: 'Que devient l\'énergie mécanique E<sub>m</sub> pendant le trajet ?',
          choix: ['Elle reste la même : quand E<sub>c</sub> augmente, E<sub>pp</sub> diminue d\'autant', 'Elle augmente quand le wagon descend', 'Elle diminue petit à petit', 'Elle devient nulle en bas de la descente'],
          bonne: 0, indice: 'Regarde bien la jauge bleue de l\'énergie mécanique.',
          bravo: 'Exactement : sans frottement, l\'énergie mécanique se conserve. L\'énergie potentielle se convertit en énergie cinétique, et inversement.' } },
      { titre: 'Avec des frottements', type: 'huit', mode: 'avec', large: true,
        consigne: '<p>Dans la réalité, il y a toujours des frottements. Choisis un revêtement qui frotte, puis lâche le wagon.</p><p>Observe la jauge rouge de l\'énergie thermique.</p>',
        tache: 'Choisis un revêtement qui frotte, lâche le wagon et observe l\'énergie mécanique.',
        lock: { objet: 'wagon', astre: 'terre', hauteur: 30 }, revetements: ['bois', 'metal', 'glace', 'caoutchouc', 'air'],
        question: { question: 'L\'énergie mécanique du wagon diminue. Où passe-t-elle ?',
          choix: ['Elle est convertie en énergie thermique : les rails et les roues chauffent', 'Elle disparaît', 'Elle est stockée dans le wagon pour plus tard', 'Elle devient de l\'énergie électrique'],
          bonne: 0, indice: 'Regarde quelle jauge augmente pendant que l\'énergie mécanique diminue.',
          bravo: 'Bravo : les frottements convertissent l\'énergie mécanique en énergie thermique. La somme E<sub>m</sub> + énergie thermique, elle, ne change pas : l\'énergie se conserve.' } }
    ],
    retenir: [
      { titre: 'Énergie mécanique', html: '<p>L\'<b>énergie mécanique</b> d\'un objet est la somme de son énergie cinétique et de son énergie potentielle de pesanteur :</p>' +
        formule('E<sub>m</sub> = E<sub>c</sub> + E<sub>pp</sub>', ['toutes les énergies s\'expriment en joules (J)']) },
      { titre: 'Sans frottement', html: '<p>L\'énergie mécanique se <b>conserve</b> : quand l\'objet descend, son énergie potentielle se convertit en énergie cinétique ; quand il remonte, c\'est l\'inverse.</p>' },
      { titre: 'Avec des frottements', html: '<p>L\'énergie mécanique <b>diminue</b> : les frottements la convertissent en <b>énergie thermique</b> (ça chauffe). Même l\'air suffit à freiner un objet !</p>' +
        '<p>Exemple : en freinant, la voiture de 1 000 kg lancée à 30 m/s a converti ses 450 000 J d\'énergie cinétique en énergie thermique dans ses freins.</p>' +
        '<p><b>L\'énergie ne disparaît jamais, elle se convertit</b> : c\'est la conservation de l\'énergie.</p>' }
    ]
  };

  window.LECONS = [FORMES, SOURCES, CONVERTISSEURS, CHAINES, CINETIQUE, PESANTEUR, MECANIQUE];
})();
