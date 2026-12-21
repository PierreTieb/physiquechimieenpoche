// ===== Challenge : données =====
// Une course contre la montre en deux épreuves (niveau 5e) :
//   1. 5 questions à choix tirées dans QUESTIONS (une par type, types tirés au hasard) ;
//   2. 3 chaînes à construire dans le labo : une de chaque niveau de CHAINES, dans l'ordre.
// Pénalités (secondes) : PENALITE.qcm par réponse fausse ou question passée (épreuve 1),
//                        PENALITE.chaine par « Valider » raté ou chaîne changée (épreuve 2).
// Médailles : temps total (pénalités comprises) sous lequel on les obtient, de la meilleure à la moins bonne.
//
// Écriture des textes : {c:…} consommée, {p:…} produite, {o:…} nom d'objet, {s:…} mot clé
// (source, renouvelable), {n:…} négation, {f:electrique} → « énergie électrique » dans sa couleur.
// Réponses : 'f:<forme>' (flèche d'énergie) ou 'o:<source ou convertisseur>' (icône + nom du labo).
// Chaîne à compléter (type « cache ») : 's:<source>', 'c:<convertisseur>', 'f:<forme>' ou 'f:<forme>+<forme>' (fourche), '?'.
// Énergie produite : la bonne réponse est toujours l'énergie utile ; les deux mauvaises ne sont jamais
// une autre énergie produite par l'objet (on est sûr qu'elles sont fausses).
(function () {
  'use strict';

  var PENALITE = { qcm: 15, chaine: 5 };
  // Seuils provisoires, à ajuster après les essais en classe
  var MEDAILLES = [
    { id: 'platine', nom: 'de platine', max: 60 },
    { id: 'or', nom: 'd\'or', max: 90 },
    { id: 'argent', nom: 'd\'argent', max: 150 },
    { id: 'bronze', nom: 'de bronze', max: 240 }
  ];

  var QUESTIONS = [
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la lampe} ?', bon: 'f:electrique', faux: ['f:lumineuse', 'f:chimique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le radiateur} ?', bon: 'f:electrique', faux: ['f:thermique', 'f:lumineuse'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le grille-pain} ?', bon: 'f:electrique', faux: ['f:thermique', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le réfrigérateur} ?', bon: 'f:electrique', faux: ['f:thermique', 'f:chimique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le sèche-cheveux} ?', bon: 'f:electrique', faux: ['f:thermique', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le ventilateur} ?', bon: 'f:electrique', faux: ['f:mecanique', 'f:chimique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le moteur électrique} ?', bon: 'f:electrique', faux: ['f:mecanique', 'f:lumineuse'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la télévision} ?', bon: 'f:electrique', faux: ['f:lumineuse', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la pile} ?', bon: 'f:chimique', faux: ['f:electrique', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le panneau solaire} ?', bon: 'f:lumineuse', faux: ['f:electrique', 'f:thermique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:l\'éolienne} ?', bon: 'f:mecanique', faux: ['f:electrique', 'f:thermique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la dynamo de vélo} ?', bon: 'f:mecanique', faux: ['f:electrique', 'f:lumineuse'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le barrage hydraulique} ?', bon: 'f:mecanique', faux: ['f:electrique', 'f:chimique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la bougie} ?', bon: 'f:chimique', faux: ['f:lumineuse', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le briquet} ?', bon: 'f:chimique', faux: ['f:thermique', 'f:lumineuse'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le feu} ?', bon: 'f:chimique', faux: ['f:thermique', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la gazinière} ?', bon: 'f:chimique', faux: ['f:thermique', 'f:mecanique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:le moteur thermique} ?', bon: 'f:chimique', faux: ['f:mecanique', 'f:electrique'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:l\'être humain} ?', bon: 'f:chimique', faux: ['f:mecanique', 'f:lumineuse'] },
    { type: 'conso', q: 'Quelle énergie est {c:consommée} par {o:la plante} ?', bon: 'f:lumineuse', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la lampe} ?', bon: 'f:lumineuse', faux: ['f:electrique', 'f:mecanique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le radiateur} ?', bon: 'f:thermique', faux: ['f:electrique', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le grille-pain} ?', bon: 'f:thermique', faux: ['f:electrique', 'f:mecanique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le réfrigérateur} ?', bon: 'f:thermique', faux: ['f:electrique', 'f:mecanique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le sèche-cheveux} ?', bon: 'f:thermique', faux: ['f:electrique', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le ventilateur} ?', bon: 'f:mecanique', faux: ['f:electrique', 'f:lumineuse'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le moteur électrique} ?', bon: 'f:mecanique', faux: ['f:electrique', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la télévision} ?', bon: 'f:lumineuse', faux: ['f:electrique', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la pile} ?', bon: 'f:electrique', faux: ['f:chimique', 'f:thermique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le panneau solaire} ?', bon: 'f:electrique', faux: ['f:lumineuse', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:l\'éolienne} ?', bon: 'f:electrique', faux: ['f:mecanique', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la dynamo de vélo} ?', bon: 'f:electrique', faux: ['f:mecanique', 'f:thermique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le barrage hydraulique} ?', bon: 'f:electrique', faux: ['f:mecanique', 'f:thermique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la bougie} ?', bon: 'f:lumineuse', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le briquet} ?', bon: 'f:thermique', faux: ['f:chimique', 'f:mecanique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le feu} ?', bon: 'f:thermique', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la gazinière} ?', bon: 'f:thermique', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le moteur thermique} ?', bon: 'f:mecanique', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:l\'être humain} ?', bon: 'f:mecanique', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:la plante} ?', bon: 'f:chimique', faux: ['f:lumineuse', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le Soleil} ?', bon: 'f:lumineuse', faux: ['f:electrique', 'f:chimique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le vent} ?', bon: 'f:mecanique', faux: ['f:thermique', 'f:lumineuse'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:l\'eau} ?', bon: 'f:mecanique', faux: ['f:electrique', 'f:lumineuse'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le charbon} ?', bon: 'f:chimique', faux: ['f:mecanique', 'f:lumineuse'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:le pétrole} ?', bon: 'f:chimique', faux: ['f:thermique', 'f:lumineuse'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:l\'uranium} ?', bon: 'f:nucleaire', faux: ['f:chimique', 'f:electrique'] },
    { type: 'prod', q: 'Quelle énergie est {p:produite} par {o:les aliments} ?', bon: 'f:chimique', faux: ['f:nucleaire', 'f:electrique'] },
    { type: 'source', q: 'Lequel de ces éléments est une {s:source d\'énergie} ?', bon: 'o:vent', faux: ['o:eolienne', 'o:humain'] },
    { type: 'source', q: 'Lequel de ces éléments est une {s:source d\'énergie} ?', bon: 'o:soleil', faux: ['o:photovoltaique', 'o:briquet'] },
    { type: 'source', q: 'Lequel de ces éléments est une {s:source d\'énergie} ?', bon: 'o:eau', faux: ['o:barrage', 'o:television'] },
    { type: 'source', q: 'Lequel de ces éléments est une {s:source d\'énergie} ?', bon: 'o:petrole', faux: ['o:voiture', 'o:gaziniere'] },
    { type: 'source', q: 'Lequel de ces éléments est une {s:source d\'énergie} ?', bon: 'o:aliments', faux: ['o:humain', 'o:plante'] },
    { type: 'source', q: 'Lequel de ces éléments est une {s:source d\'énergie} ?', bon: 'o:charbon', faux: ['o:radiateur', 'o:ventilateur'] },
    { type: 'source', q: 'Lequel de ces éléments {n:n\'est pas} une {s:source d\'énergie} ?', bon: 'o:eolienne', faux: ['o:vent', 'o:soleil'] },
    { type: 'source', q: 'Lequel de ces éléments {n:n\'est pas} une {s:source d\'énergie} ?', bon: 'o:photovoltaique', faux: ['o:soleil', 'o:charbon'] },
    { type: 'source', q: 'Lequel de ces éléments {n:n\'est pas} une {s:source d\'énergie} ?', bon: 'o:barrage', faux: ['o:eau', 'o:uranium'] },
    { type: 'source', q: 'Lequel de ces éléments {n:n\'est pas} une {s:source d\'énergie} ?', bon: 'o:pile', faux: ['o:petrole', 'o:vent'] },
    { type: 'source', q: 'Lequel de ces éléments {n:n\'est pas} une {s:source d\'énergie} ?', bon: 'o:plante', faux: ['o:soleil', 'o:eau'] },
    { type: 'source', q: 'Lequel de ces éléments {n:n\'est pas} une {s:source d\'énergie} ?', bon: 'o:lampe', faux: ['o:terre', 'o:charbon'] },
    { type: 'renouv', q: 'Laquelle de ces sources est {s:renouvelable} ?', bon: 'o:soleil', faux: ['o:charbon', 'o:petrole'] },
    { type: 'renouv', q: 'Laquelle de ces sources est {s:renouvelable} ?', bon: 'o:vent', faux: ['o:uranium', 'o:charbon'] },
    { type: 'renouv', q: 'Laquelle de ces sources est {s:renouvelable} ?', bon: 'o:eau', faux: ['o:petrole', 'o:uranium'] },
    { type: 'renouv', q: 'Laquelle de ces sources est {s:renouvelable} ?', bon: 'o:terre', faux: ['o:charbon', 'o:uranium'] },
    { type: 'renouv', q: 'Laquelle de ces sources est {s:renouvelable} ?', bon: 'o:vent', faux: ['o:petrole', 'o:charbon'] },
    { type: 'renouv', q: 'Laquelle de ces sources {n:n\'est pas} {s:renouvelable} ?', bon: 'o:charbon', faux: ['o:soleil', 'o:vent'] },
    { type: 'renouv', q: 'Laquelle de ces sources {n:n\'est pas} {s:renouvelable} ?', bon: 'o:petrole', faux: ['o:eau', 'o:terre'] },
    { type: 'renouv', q: 'Laquelle de ces sources {n:n\'est pas} {s:renouvelable} ?', bon: 'o:uranium', faux: ['o:soleil', 'o:eau'] },
    { type: 'renouv', q: 'Laquelle de ces sources {n:n\'est pas} {s:renouvelable} ?', bon: 'o:petrole', faux: ['o:vent', 'o:soleil'] },
    { type: 'renouv', q: 'Laquelle de ces sources {n:n\'est pas} {s:renouvelable} ?', bon: 'o:uranium', faux: ['o:terre', 'o:vent'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:vent', 'f:mecanique', '?', 'f:electrique'], bon: 'o:eolienne', faux: ['o:photovoltaique', 'o:pile'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:soleil', 'f:lumineuse', '?', 'f:electrique'], bon: 'o:photovoltaique', faux: ['o:eolienne', 'o:plante'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:eau', 'f:mecanique', '?', 'f:electrique'], bon: 'o:barrage', faux: ['o:photovoltaique', 'o:radiateur'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:soleil', 'f:lumineuse', '?', 'f:chimique'], bon: 'o:plante', faux: ['o:photovoltaique', 'o:bougie'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:aliments', 'f:chimique', '?', 'f:mecanique+thermique'], bon: 'o:humain', faux: ['o:pile', 'o:ventilateur'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:petrole', 'f:chimique', '?', 'f:mecanique+thermique'], bon: 'o:voiture', faux: ['o:moteurelec', 'o:eolienne'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['f:chimique', '?', 'f:electrique'], bon: 'o:pile', faux: ['o:photovoltaique', 'o:lampe'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['f:electrique', '?', 'f:lumineuse+thermique'], bon: 'o:lampe', faux: ['o:bougie', 'o:radiateur'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['f:electrique', '?', 'f:mecanique+thermique'], bon: 'o:ventilateur', faux: ['o:voiture', 'o:radiateur'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['f:chimique', '?', 'f:lumineuse+thermique'], bon: 'o:bougie', faux: ['o:lampe', 'o:pile'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['f:electrique', '?', 'f:thermique+mecanique'], bon: 'o:sechecheveux', faux: ['o:humain', 'o:lampe'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['f:mecanique', '?', 'f:electrique'], bon: 'o:dynamo', faux: ['o:pile', 'o:photovoltaique'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:vent', 'f:mecanique', '?', 'f:electrique', 'c:lampe', 'f:lumineuse'], bon: 'o:eolienne', faux: ['o:photovoltaique', 'o:pile'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:soleil', 'f:lumineuse', '?', 'f:electrique', 'c:radiateur', 'f:thermique'], bon: 'o:photovoltaique', faux: ['o:plante', 'o:barrage'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:eau', 'f:mecanique', '?', 'f:electrique', 'c:ventilateur', 'f:mecanique'], bon: 'o:barrage', faux: ['o:photovoltaique', 'o:humain'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:soleil', 'f:lumineuse', 'c:photovoltaique', 'f:electrique', '?', 'f:lumineuse+thermique'], bon: 'o:lampe', faux: ['o:plante', 'o:bougie'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:vent', 'f:mecanique', 'c:eolienne', 'f:electrique', '?', 'f:mecanique+thermique'], bon: 'o:moteurelec', faux: ['o:voiture', 'o:humain'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:aliments', 'f:chimique', 'c:humain', 'f:mecanique', '?', 'f:electrique'], bon: 'o:dynamo', faux: ['o:pile', 'o:photovoltaique'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:soleil', 'f:lumineuse', 'c:plante', 'f:chimique', '?', 'f:thermique+lumineuse'], bon: 'o:feudecamp', faux: ['o:radiateur', 'o:photovoltaique'] },
    { type: 'cache', q: 'Quel {o:convertisseur} se cache derrière le « ? » ?', chaine: ['s:eau', 'f:mecanique', 'c:barrage', 'f:electrique', '?', 'f:thermique'], bon: 'o:radiateur', faux: ['o:pile', 'o:gaziniere'] },
    { type: 'intrus', q: 'Lequel de ces objets {n:ne} {c:consomme} {n:pas} d\'{f:electrique} ?', bon: 'o:pile', faux: ['o:lampe', 'o:radiateur'] },
    { type: 'intrus', q: 'Lequel de ces objets {n:ne} {c:consomme} {n:pas} d\'{f:electrique} ?', bon: 'o:bougie', faux: ['o:ventilateur', 'o:television'] },
    { type: 'intrus', q: 'Lequel de ces objets {n:ne} {c:consomme} {n:pas} d\'{f:electrique} ?', bon: 'o:photovoltaique', faux: ['o:grillepain', 'o:frigo'] },
    { type: 'intrus', q: 'Lequel de ces objets {p:produit} de l\'{f:electrique} ?', bon: 'o:eolienne', faux: ['o:ventilateur', 'o:lampe'] },
    { type: 'intrus', q: 'Lequel de ces objets {p:produit} de l\'{f:electrique} ?', bon: 'o:pile', faux: ['o:radiateur', 'o:television'] },
    { type: 'intrus', q: 'Lequel de ces objets {p:produit} de l\'{f:electrique} ?', bon: 'o:dynamo', faux: ['o:sechecheveux', 'o:moteurelec'] },
    { type: 'intrus', q: 'Lequel de ces objets {c:consomme} de l\'{f:chimique} ?', bon: 'o:gaziniere', faux: ['o:radiateur', 'o:photovoltaique'] },
    { type: 'intrus', q: 'Lequel de ces objets {c:consomme} de l\'{f:chimique} ?', bon: 'o:voiture', faux: ['o:moteurelec', 'o:eolienne'] },
    { type: 'intrus', q: 'Lequel de ces objets {p:produit} de l\'{f:mecanique} ?', bon: 'o:ventilateur', faux: ['o:lampe', 'o:radiateur'] },
    { type: 'intrus', q: 'Lequel de ces objets {p:produit} de l\'{f:lumineuse} ?', bon: 'o:bougie', faux: ['o:radiateur', 'o:pile'] },
    { type: 'intrus', q: 'Lequel de ces objets {c:consomme} de l\'{f:lumineuse} ?', bon: 'o:plante', faux: ['o:lampe', 'o:bougie'] }
  ];

  // ----- Épreuve 2 : chaînes à construire (une tirée par niveau) -----
  //   ★   : la chaîne d'un convertisseur qui produit une seule énergie (sans source)
  //   ★★  : la chaîne d'un convertisseur qui produit deux énergies (fourche)
  //   ★★★ : une source → une centrale (éolienne, panneau solaire, barrage, hydrolienne, centrale nucléaire, à charbon ou géothermique) → un seul objet
  // Dans le menu, la bonne pièce est toujours citée en premier (les autres servent de leurres).
  var A = window.Activites;
  var TOUTES = ['thermique', 'lumineuse', 'mecanique', 'chimique', 'electrique', 'nucleaire'];
  var CONV = {};
  window.CHAINE_DATA.CONVERTISSEURS.forEach(function (c) { CONV[c.id] = c; });

  // [identifiant, « de la pile »] : niveaux 1 et 2
  var UNE = [
    ['radiateur', 'du radiateur'], ['frigo', 'du réfrigérateur'], ['hautparleur', 'du haut-parleur'], ['pile', 'de la pile'],
    ['photovoltaique', 'du panneau solaire'], ['solairethermique', 'du panneau solaire thermique'], ['eolienne', 'de l\'éolienne'],
    ['hydrolienne', 'de l\'hydrolienne'], ['barrage', 'du barrage hydraulique'], ['dynamo', 'de la dynamo de vélo'],
    ['plante', 'de la plante'], ['chargeur', 'du chargeur'], ['batterie', 'de la batterie'], ['batonlumineux', 'du bâton lumineux'],
    ['frein', 'du frein']
  ];
  var DEUX = [
    ['lampe', 'de la lampe'], ['grillepain', 'du grille-pain'], ['sechecheveux', 'du sèche-cheveux'], ['ventilateur', 'du ventilateur'],
    ['moteurelec', 'du moteur électrique'], ['lampedynamo', 'de la lampe dynamo'],
    ['gaziniere', 'de la gazinière'], ['voiture', 'du moteur thermique'], ['briquet', 'du briquet'], ['bougie', 'de la bougie'],
    ['humain', 'de l\'être humain'], ['feudecamp', 'du feu'], ['boeuf', 'du bœuf']
  ];
  // Leurres : trois autres convertisseurs de la même liste
  function leurres(liste, i) { return [5, 9, 12].map(function (k) { return liste[(i + k) % liste.length][0]; }); }
  function niveau1(x, i) {
    var c = CONV[x[0]];
    return { tache: 'Construis la chaîne ' + x[1].replace(/^(du |de la |de l')(.*)$/, '$1{o:$2}') + ' : l\'énergie {c:consommée} et l\'énergie {p:produite}.',
      sources: [], convs: [x[0]].concat(leurres(UNE, i)),
      verifier: function (p) { return A.has(p, ['fleche:' + c.in, 'conv:' + c.id, 'fleche:' + c.out[0]]); } };
  }
  function niveau2(x, i) {
    var c = CONV[x[0]];
    return { tache: 'Construis la chaîne ' + x[1].replace(/^(du |de la |de l')(.*)$/, '$1{o:$2}') + ' : l\'énergie {c:consommée} et les {p:deux énergies produites}.',
      sources: [], convs: [x[0]].concat(leurres(DEUX, i)),
      verifier: function (p) {
        return c.out.every(function (f) { return A.has(p, ['fleche:' + c.in, 'conv:' + c.id, 'fleche:' + f]); });
      } };
  }

  // Niveau 3 : [consigne, source, objet, énergie utile de l'objet]
  var CENTRALES = ['eolienne', 'photovoltaique', 'barrage', 'hydrolienne', 'centralenucleaire', 'centralecharbon', 'geothermie'];
  var LEURRES_SRC = { vent: ['soleil', 'charbon'], soleil: ['vent', 'petrole'], eau: ['soleil', 'charbon'], lune: ['soleil', 'petrole'],
    uranium: ['charbon', 'vent'], charbon: ['uranium', 'soleil'], terre: ['uranium', 'eau'] };
  var LEURRES_OBJ = ['lampe', 'radiateur', 'ventilateur', 'television', 'grillepain'];
  var TROIS = [
    ['Allume une {o:lampe} grâce au {o:vent}.', 'vent', 'lampe', 'lumineuse'],
    ['Allume une {o:lampe} grâce au {o:Soleil}.', 'soleil', 'lampe', 'lumineuse'],
    ['Allume une {o:lampe} grâce aux marées, que provoque la {o:Lune}.', 'lune', 'lampe', 'lumineuse'],
    ['Fais tourner un {o:ventilateur} grâce au {o:vent}.', 'vent', 'ventilateur', 'mecanique'],
    ['Fais tourner un {o:ventilateur} grâce à l\'{o:eau} d\'un barrage.', 'eau', 'ventilateur', 'mecanique'],
    ['Fais tourner un {o:ventilateur} grâce aux marées, que provoque la {o:Lune}.', 'lune', 'ventilateur', 'mecanique'],
    ['Chauffe la maison avec un {o:radiateur} grâce au {o:Soleil}.', 'soleil', 'radiateur', 'thermique'],
    ['Chauffe la maison avec un {o:radiateur} grâce au {o:vent}.', 'vent', 'radiateur', 'thermique'],
    ['Sèche tes cheveux avec un {o:sèche-cheveux} grâce à l\'{o:eau} d\'un barrage.', 'eau', 'sechecheveux', 'thermique'],
    ['Fais griller du pain avec un {o:grille-pain} grâce aux marées, que provoque la {o:Lune}.', 'lune', 'grillepain', 'thermique'],
    ['Regarde la {o:télévision} grâce au {o:Soleil}.', 'soleil', 'television', 'lumineuse'],
    ['Regarde la {o:télévision} grâce au {o:vent}.', 'vent', 'television', 'lumineuse'],
    ['Fais tourner un {o:moteur électrique} grâce à l\'{o:eau} d\'un barrage.', 'eau', 'moteurelec', 'mecanique'],
    ['Fais fonctionner un {o:réfrigérateur} grâce au {o:Soleil}.', 'soleil', 'frigo', 'thermique'],
    ['Écoute de la musique avec un {o:haut-parleur} grâce au {o:vent}.', 'vent', 'hautparleur', 'mecanique'],
    ['Allume une {o:lampe} grâce à l\'{o:uranium}.', 'uranium', 'lampe', 'lumineuse'],
    ['Chauffe la maison avec un {o:radiateur} grâce au {o:charbon}.', 'charbon', 'radiateur', 'thermique'],
    ['Fais tourner un {o:ventilateur} grâce à la {o:chaleur de la Terre}.', 'terre', 'ventilateur', 'mecanique']
  ];
  function niveau3(x) {
    var objets = [x[2]].concat(LEURRES_OBJ.filter(function (o) { return o !== x[2]; }).slice(0, 2));
    return { tache: x[0], sources: [x[1]].concat(LEURRES_SRC[x[1]]), convs: objets.concat(CENTRALES),
      verifier: function (p) { return A.relie(p, 'source:' + x[1], ['conv:' + x[2], 'fleche:' + x[3]]).length > 0; } };
  }

  var CHAINES = [UNE.map(niveau1), DEUX.map(niveau2), TROIS.map(niveau3)];
  CHAINES.forEach(function (niv) { niv.forEach(function (c) { c.formes = TOUTES; }); });

  window.CHALLENGE_DATA = { PENALITE: PENALITE, MEDAILLES: MEDAILLES, QUESTIONS: QUESTIONS, CHAINES: CHAINES };
})();
