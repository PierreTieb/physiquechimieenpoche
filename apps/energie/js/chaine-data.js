// ===== Chaîne d'énergie : données (formes, sources, convertisseurs) =====
// Les icônes sont dessinées en SVG (viewBox 0 0 64 64) ; le filtre « pastel » est ajouté au rendu.
(function () {
  'use strict';

  // ----- Les 6 formes d'énergie du cours (5e, Chap C.1) -----
  // Couleurs communes à toute l'appli : thermique rouge, lumineuse jaune, mécanique bleu,
  // chimique mauve, électrique bleu foncé, nucléaire jaune orangé fluo.
  // (3e, à venir : Ec vert #A8DC8E, Epp orange #F9B26E, Em = bleu de la mécanique.)
  var FORMES = {
    thermique:  { nom: 'Énergie thermique',  court: 'Thermique',  fill: '#F4908A', stroke: '#C2423B', ink: '#6E1612' },
    lumineuse:  { nom: 'Énergie lumineuse',  court: 'Lumineuse',  fill: '#FBE48A', stroke: '#C9A43A', ink: '#6B5410' },
    mecanique:  { nom: 'Énergie mécanique',  court: 'Mécanique',  fill: '#9ECDF4', stroke: '#3F86C8', ink: '#143D66' },
    chimique:   { nom: 'Énergie chimique',   court: 'Chimique',   fill: '#DABDED', stroke: '#9463BA', ink: '#4A2366' },
    electrique: { nom: 'Énergie électrique', court: 'Électrique', fill: '#5F7CCB', stroke: '#2E4690', ink: '#FFFFFF' },
    nucleaire:  { nom: 'Énergie nucléaire',  court: 'Nucléaire',  fill: '#FFB81F', stroke: '#DC7F00', ink: '#5A2E00' }
  };
  var ORDRE_FORMES = ['thermique', 'lumineuse', 'mecanique', 'chimique', 'electrique', 'nucleaire'];
  // Nom court écrit dans les flèches qu'on manipule (« E. Thermique ») ; le nom complet reste dans « À retenir » et les consignes
  ORDRE_FORMES.forEach(function (id) { FORMES[id].abr = 'E. ' + FORMES[id].court; });

  // Symbole « radioactif » centré en (32, 34), rayon 13
  var TREFLE = '<path d="M30 30.5L25.5 22.7A13 13 0 0 1 38.5 22.7L34 30.5A4 4 0 0 0 30 30.5Z"/>' +
    '<path d="M36 34L45 34A13 13 0 0 1 38.5 45.3L34 37.5A4 4 0 0 0 36 34Z"/>' +
    '<path d="M30 37.5L25.5 45.3A13 13 0 0 1 19 34L28 34A4 4 0 0 0 30 37.5Z"/>' +
    '<circle cx="32" cy="34" r="2.6"/>';
  var REFLET = function (d) { return '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>'; };

  // ----- Sources (cours + ajouts) -----
  var SOURCES = [
    { id: 'soleil', nom: 'Soleil', out: ['lumineuse', 'thermique'], icon:
      '<g stroke="#F2B544" stroke-width="3.6" stroke-linecap="round"><path d="M32 4v9M32 51v9M4 32h9M51 32h9M12 12l6.5 6.5M45.5 45.5L52 52M12 52l6.5-6.5M45.5 18.5L52 12"/></g>' +
      '<circle cx="32" cy="32" r="13" fill="#FFDB70" stroke="#E0A33A" stroke-width="2.4"/>' + REFLET('M25 28q2.5-5 8.5-5.5') },
    { id: 'charbon', nom: 'Charbon', out: ['chimique'], icon:
      '<path d="M8 48l7-13 11-3 9 5 10-3 9 12-5 8H13z" fill="#6E6A72" stroke="#3F3B44" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M21 31l6-12 11 1 5 10-4 6-12 1z" fill="#85808A" stroke="#3F3B44" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M26 34l3 14M44 36l-4 16M27 20l3 13" fill="none" stroke="#4A4650" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M15 41l4-4M28 24l4-2" fill="none" stroke="#C4BFC9" stroke-width="2.4" stroke-linecap="round"/>' },
    { id: 'petrole', nom: 'Pétrole', out: ['chimique'], icon:
      '<rect x="15" y="10" width="34" height="45" rx="6" fill="#86A0C2" stroke="#4E6382" stroke-width="2.2"/>' +
      '<path d="M15 23h34M15 42h34" stroke="#4E6382" stroke-width="2.2"/>' +
      '<path d="M32 26c-4.5 5.5-6 8-6 10.5a6 6 0 0 0 12 0c0-2.5-1.5-5-6-10.5z" fill="#3E3A45"/>' + REFLET('M20 14v6M20 28v10') },
    { id: 'uranium', nom: 'Uranium', out: ['nucleaire'], icon:
      '<circle cx="32" cy="33" r="21" fill="#F9E27A" stroke="#D2B140" stroke-width="2.4"/>' +
      '<g fill="#5C5636">' + TREFLE + '</g>' + REFLET('M18 26q3-8 11-10') },
    { id: 'vent', nom: 'Vent', out: ['mecanique'], icon:
      '<g fill="none" stroke="#7AB4E0" stroke-width="4.6" stroke-linecap="round"><path d="M6 23h30a7 7 0 1 0-7-7"/><path d="M6 33h40a7 7 0 1 1-7 7"/><path d="M10 43h16a5 5 0 1 1-5 5"/></g>' +
      '<g fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"><path d="M9 23h20M9 33h28"/></g>' },
    { id: 'eau', nom: 'Eau', out: ['mecanique'], icon:
      '<path d="M32 6C24 18 15 28 15 38a17 17 0 0 0 34 0C49 28 40 18 32 6Z" fill="#A4D6F3" stroke="#4F97C9" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M21 43q5.5 4 11 0t11 0" fill="none" stroke="#4F97C9" stroke-width="2.2" stroke-linecap="round"/>' + REFLET('M23 33q1-6 6-11') },
    { id: 'lune', nom: 'Lune', out: ['mecanique'], icon:
      '<path d="M34 5A19 19 0 1 0 50 35 15 15 0 1 1 34 5Z" fill="#F8F0C8" stroke="#CDBF86" stroke-width="2.2"/>' +
      '<circle cx="22" cy="32" r="2.4" fill="#E2D7A8"/><circle cx="20" cy="20" r="1.6" fill="#E2D7A8"/>' +
      '<g fill="none" stroke="#6FAEDB" stroke-width="3" stroke-linecap="round"><path d="M6 52q6.5-5 13 0t13 0 13 0 13 0"/><path d="M10 59q5.5-4 11 0t11 0 11 0"/></g>' },
    { id: 'gaz', nom: 'Gaz naturel', out: ['chimique'], icon:
      '<path d="M32 5c4 10 15 17 15 31a15 15 0 0 1-30 0c0-8 5-13 7-19 2 5 4 7 6 8 0-8 1-14 2-20Z" fill="#9CC4F2" stroke="#4F7FC4" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M32 30c3.5 4.5 7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 3.5-7.5 7-12z" fill="#E2EEFF"/>' +
      '<rect x="18" y="53" width="28" height="6" rx="3" fill="#B9C3CF" stroke="#7D8896" stroke-width="1.8"/>' },
    { id: 'bois', nom: 'Bois', out: ['chimique'], icon:
      '<g stroke="#8A5E36" stroke-width="3"><circle cx="21" cy="44" r="11" fill="#EFD2A2"/><circle cx="43" cy="44" r="11" fill="#EFD2A2"/><circle cx="32" cy="24" r="11" fill="#F3DAB0"/></g>' +
      '<g fill="none" stroke="#B9874F" stroke-width="1.6"><circle cx="21" cy="44" r="5.5"/><circle cx="43" cy="44" r="5.5"/><circle cx="32" cy="24" r="5.5"/></g>' +
      '<g fill="#B9874F"><circle cx="21" cy="44" r="1.5"/><circle cx="43" cy="44" r="1.5"/><circle cx="32" cy="24" r="1.5"/></g>' },
    { id: 'aliments', nom: 'Aliments', out: ['chimique'], icon:
      '<path d="M32 21c-6-5-21-4-21 12 0 12 9 24 16 24 2 0 3.5-1 5-1s3 1 5 1c7 0 16-12 16-24 0-16-15-17-21-12Z" fill="#F5A3A3" stroke="#C9605F" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M32 21c0-5 1-9 4-12" fill="none" stroke="#8A5E36" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M36 14c4-5 10-5 13-3-3 4-9 5-13 3z" fill="#A9D98B" stroke="#5E9C46" stroke-width="2" stroke-linejoin="round"/>' + REFLET('M17 32q1-6 6-8') },
    { id: 'terre', nom: 'Chaleur de la Terre', out: ['thermique'], icon:
      '<g fill="none" stroke="#A9B7C6" stroke-width="3" stroke-linecap="round"><path d="M22 28c-3-4 3-6 0-10s3-6 0-10"/><path d="M42 28c-3-4 3-6 0-10s3-6 0-10"/></g>' +
      '<path d="M5 32h54v26H5z" fill="#D2AE84" stroke="#9A7550" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M5 40q14 4 27 0t27 0" fill="none" stroke="#9A7550" stroke-width="1.8"/>' +
      '<path d="M12 58c2-8 10-12 20-12s18 4 20 12Z" fill="#F49A6E" stroke="#C8603A" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M22 54q4-4 9-4" fill="none" stroke="#FFD29A" stroke-width="2.4" stroke-linecap="round"/>' }
  ];

  // ----- Convertisseurs : une énergie consommée (in), une ou plusieurs produites (out) -----
  var CONVERTISSEURS = [
    { id: 'lampe', nom: 'Lampe', in: 'electrique', out: ['lumineuse', 'thermique'],
      aide: 'La lampe est alimentée par l\'électricité et fournit essentiellement de la lumière. Elle produit aussi un peu de chaleur.',
      icon: '<g stroke="#F2C24E" stroke-width="2.6" stroke-linecap="round"><path d="M32 2v4M10 12l3 3M54 12l-3 3M4 30h4M56 30h4"/></g>' +
        '<path d="M32 9a15 15 0 0 0-9 27c2 2 3 4 3 7h12c0-3 1-5 3-7a15 15 0 0 0-9-27Z" fill="#FFE58A" stroke="#D6A93A" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M28 34l2-8 2 5 2-5 2 8" fill="none" stroke="#E5923A" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<rect x="25" y="44" width="14" height="10" rx="2.5" fill="#BAC4D0" stroke="#7D8896" stroke-width="2"/><path d="M25 48h14M29 57h6" stroke="#7D8896" stroke-width="2" stroke-linecap="round"/>' + REFLET('M24 18q3-4 7-5') },
    { id: 'radiateur', nom: 'Radiateur', in: 'electrique', out: ['thermique'],
      aide: 'Le radiateur électrique est alimenté par l\'électricité et chauffe la pièce.',
      icon: '<g fill="none" stroke="#F0857A" stroke-width="2.8" stroke-linecap="round"><path d="M20 15c-3-3 3-5 0-9M32 15c-3-3 3-5 0-9M44 15c-3-3 3-5 0-9"/></g>' +
        '<rect x="8" y="20" width="48" height="30" rx="6" fill="#F7E1DA" stroke="#C48F80" stroke-width="2.4"/>' +
        '<g fill="#FBF0EC" stroke="#C48F80" stroke-width="1.8"><rect x="14" y="24" width="6" height="22" rx="3"/><rect x="23" y="24" width="6" height="22" rx="3"/><rect x="32" y="24" width="6" height="22" rx="3"/><rect x="41" y="24" width="6" height="22" rx="3"/></g>' +
        '<path d="M14 50v6M50 50v6" stroke="#C48F80" stroke-width="3" stroke-linecap="round"/>' },
    { id: 'grillepain', nom: 'Grille-pain', in: 'electrique', out: ['thermique', 'lumineuse'],
      aide: 'Le grille-pain est alimenté par l\'électricité. Ses résistances chauffent le pain et deviennent si chaudes qu\'elles brillent d\'une lueur orange.',
      icon: '<g fill="#F2C98A" stroke="#B98544" stroke-width="2"><path d="M18 26v-12q0-4 5-4t5 4v12z"/><path d="M34 26v-14q0-4 5-4t5 4v14z"/></g>' +
        '<path d="M8 32q0-10 10-10h28q10 0 10 10v18q0 5-5 5H13q-5 0-5-5Z" fill="#CFE3EF" stroke="#6F94AE" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M56 34h3v10" fill="none" stroke="#6F94AE" stroke-width="2.4" stroke-linecap="round"/>' +
        '<g fill="#F6A25E"><rect x="16" y="40" width="10" height="3" rx="1.5"/><rect x="38" y="40" width="10" height="3" rx="1.5"/></g>' + REFLET('M13 32q1-4 5-5') },
    { id: 'frigo', nom: 'Réfrigérateur', in: 'electrique', out: ['thermique'],
      aide: 'Le réfrigérateur est alimenté par l\'électricité. Il retire la chaleur de l\'intérieur pour garder les aliments au froid, et la rejette par la grille à l\'arrière (elle est tiède).',
      icon: '<rect x="16" y="5" width="32" height="54" rx="6" fill="#E6F2FA" stroke="#7FA3BF" stroke-width="2.4"/>' +
        '<path d="M16 24h32" stroke="#7FA3BF" stroke-width="2.2"/><path d="M22 12v7M22 30v10" stroke="#7FA3BF" stroke-width="3" stroke-linecap="round"/>' +
        '<g stroke="#79B7E6" stroke-width="2" stroke-linecap="round"><path d="M37 34v14M31 37l12 8M43 37l-12 8"/></g>' + REFLET('M20 9h8') },
    { id: 'sechecheveux', nom: 'Sèche-cheveux', in: 'electrique', out: ['thermique', 'mecanique'],
      aide: 'Le sèche-cheveux est alimenté par l\'électricité. Un petit moteur fait tourner une hélice qui souffle de l\'air, et une résistance réchauffe cet air.',
      icon: '<g fill="none" stroke="#F0857A" stroke-width="2.6" stroke-linecap="round"><path d="M3 24h7M2 30h8M3 36h7"/></g>' +
        '<path d="M37 38l4 19h9l-2-19z" fill="#F4A9BF" stroke="#C4698A" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M22 19h22a11 11 0 0 1 0 22H22z" fill="#F7B9CB" stroke="#C4698A" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<rect x="12" y="22" width="11" height="16" rx="3" fill="#F4A9BF" stroke="#C4698A" stroke-width="2.2"/>' +
        '<circle cx="44" cy="30" r="5" fill="#FBE0E8" stroke="#C4698A" stroke-width="1.8"/>' + REFLET('M26 23h12') },
    { id: 'ventilateur', nom: 'Ventilateur', in: 'electrique', out: ['mecanique', 'thermique'],
      aide: 'Le ventilateur est alimenté par l\'électricité. Son moteur fait tourner les pales pour créer un courant d\'air. Le moteur chauffe un peu.',
      icon: '<path d="M32 46v9" stroke="#7D8896" stroke-width="4" stroke-linecap="round"/><ellipse cx="32" cy="57" rx="13" ry="3.5" fill="#BAC4D0" stroke="#7D8896" stroke-width="2"/>' +
        '<circle cx="32" cy="25" r="21" fill="#F3F8FC" stroke="#9FB3C4" stroke-width="2.2"/>' +
        '<g fill="#A9D8F0" stroke="#5A9CC4" stroke-width="2"><ellipse cx="32" cy="14" rx="6" ry="10"/><ellipse cx="32" cy="14" rx="6" ry="10" transform="rotate(120 32 25)"/><ellipse cx="32" cy="14" rx="6" ry="10" transform="rotate(240 32 25)"/></g>' +
        '<circle cx="32" cy="25" r="4" fill="#7FA3BF"/>' },
    { id: 'hautparleur', nom: 'Haut-parleur', in: 'electrique', out: ['mecanique'],
      aide: 'Le haut-parleur est alimenté par l\'électricité. Sa membrane vibre et fait bouger l\'air : c\'est le son que l\'on entend.',
      icon: '<path d="M8 24h10l15-13v42L18 40H8z" fill="#CBC4EE" stroke="#7B70C2" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<g fill="none" stroke="#7B70C2" stroke-width="3" stroke-linecap="round"><path d="M41 24q6 8 0 16"/><path d="M48 18q11 14 0 28"/></g>' + REFLET('M12 28h5') },
    { id: 'television', nom: 'Télévision', in: 'electrique', out: ['lumineuse', 'mecanique', 'thermique'],
      aide: 'La télévision est alimentée par l\'électricité. Son écran fournit de la lumière (les images) et ses haut-parleurs font vibrer l\'air (le son). Elle tiédit un peu.',
      icon: '<path d="M27 46l-5 10h20l-5-10" fill="#BAC4D0" stroke="#7D8896" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<rect x="5" y="9" width="54" height="37" rx="5" fill="#7D8AA8" stroke="#4E5A75" stroke-width="2.4"/>' +
        '<rect x="10" y="14" width="44" height="27" rx="3" fill="#BFE3F7"/>' +
        '<path d="M10 33l11-9 8 7 9-10 16 13v7H10z" fill="#A9D98B"/><circle cx="20" cy="20" r="3" fill="#FFE58A"/>' + REFLET('M14 18l5-1') },
    { id: 'moteurelec', nom: 'Moteur électrique', in: 'electrique', out: ['mecanique', 'thermique'],
      aide: 'Alimenté par de l\'électricité (une pile, une prise…), le moteur électrique se met à tourner et peut entraîner une roue, une hélice… Il chauffe un peu en tournant.',
      icon: '<path d="M3 25h8M3 41h8" stroke="#C9A030" stroke-width="3.2" stroke-linecap="round"/>' +
        '<rect x="10" y="15" width="34" height="36" rx="7" fill="#C9D1DA" stroke="#6D7682" stroke-width="2.4"/>' +
        '<path d="M10 24h34M10 42h34" stroke="#9AA3AD" stroke-width="1.8"/>' +
        '<rect x="44" y="27" width="6" height="12" rx="1.5" fill="#AAB4BF" stroke="#6D7682" stroke-width="2"/>' +
        '<path d="M50 33h11" stroke="#6D7682" stroke-width="3.6" stroke-linecap="round"/>' +
        '<path d="M54 22q7 4 7 11M54 44q7-4 7-11" fill="none" stroke="#3F86C8" stroke-width="2.2" stroke-linecap="round"/>' + REFLET('M15 21v24') },
    { id: 'electrolyse', nom: 'Cuve d\'électrolyse', in: 'electrique', out: ['chimique'],
      aide: 'Dans la cuve, l\'électricité décompose l\'eau : des bulles de gaz se forment autour des deux tiges. Ce gaz pourra brûler plus tard.',
      icon: '<path d="M22 14V6h20v8" fill="none" stroke="#E2603A" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M30 1l-4 6h3l-2 5 6-7h-3l2-4z" fill="#FFE066" stroke="#C9A030" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path d="M10 22h44v30q0 7-7 7H17q-7 0-7-7z" fill="#EEF7FD" stroke="#5E8FB8" stroke-width="2.4"/>' +
        '<path d="M10 32h44v20q0 7-7 7H17q-7 0-7-7z" fill="#A4D6F3"/>' +
        '<path d="M22 14v36M42 14v36" stroke="#6D7682" stroke-width="4.4" stroke-linecap="round"/>' +
        '<g fill="#fff" stroke="#5E8FB8" stroke-width="1.2"><circle cx="26" cy="44" r="2.2"/><circle cx="26.5" cy="36" r="1.8"/><circle cx="25.5" cy="29" r="1.4"/><circle cx="38" cy="46" r="2.2"/><circle cx="37.5" cy="38" r="1.8"/></g>' },
    // Science simplifiée (choix de l'enseignant) : le chargeur « remplit » la batterie, la batterie la « vide »
    { id: 'chargeur', nom: 'Chargeur', in: 'electrique', out: ['chimique'],
      aide: 'Branché sur une prise, le chargeur recharge la batterie : l\'électricité qu\'il consomme transforme les substances de la batterie (une réaction chimique), qui la gardent en réserve.',
      icon: '<path d="M14 9V3M26 9V3" stroke="#7D8896" stroke-width="3.4" stroke-linecap="round"/>' +
        '<rect x="7" y="9" width="26" height="24" rx="5" fill="#F4F6F9" stroke="#7D8896" stroke-width="2.4"/>' +
        '<path d="M22 14l-6 9h5l-3 7 8-10h-5l3-6z" fill="#FFE066" stroke="#C9A030" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M20 33v8q0 9 10 9h10" fill="none" stroke="#55585F" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="40" y="26" width="19" height="34" rx="4" fill="#3E4A5C" stroke="#232B36" stroke-width="2.2"/>' +
        '<rect x="43" y="30" width="13" height="22" rx="2" fill="#E2F3D6"/>' +
        '<g fill="#A9D98B"><rect x="45" y="44" width="9" height="6" rx="1"/><rect x="45" y="37" width="9" height="5" rx="1"/></g>' + REFLET('M11 14v10') },
    { id: 'batterie', nom: 'Batterie', in: 'chimique', out: ['electrique'],
      aide: 'La batterie (d\'un téléphone, d\'une voiture électrique…) contient des substances qui réagissent entre elles (une réaction chimique) : elle fournit de l\'électricité. Une fois vide, on la recharge avec un chargeur.',
      icon: '<rect x="6" y="19" width="44" height="26" rx="5" fill="#E2F3D6" stroke="#5E9C46" stroke-width="2.4"/>' +
        '<rect x="50" y="26" width="6" height="12" rx="2" fill="#5E9C46"/>' +
        '<g fill="#A9D98B"><rect x="10" y="23" width="9" height="18" rx="2"/><rect x="21" y="23" width="9" height="18" rx="2"/></g>' +
        '<path d="M33 10l-8 16h7l-4 14 13-19h-7l4-11z" fill="#FFE066" stroke="#C9A030" stroke-width="2" stroke-linejoin="round"/>' },
    { id: 'pile', nom: 'Pile', in: 'chimique', out: ['electrique'],
      aide: 'Dans la pile, des substances réagissent entre elles (une réaction chimique). Cette réaction fournit de l\'électricité à l\'appareil branché.',
      icon: '<rect x="27" y="5" width="10" height="7" rx="2" fill="#BAC4D0" stroke="#7D8896" stroke-width="2"/>' +
        '<rect x="20" y="11" width="24" height="48" rx="5" fill="#8C8F9C" stroke="#55585F" stroke-width="2.4"/>' +
        '<path d="M20 16a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v14H20z" fill="#F6C26B" stroke="#55585F" stroke-width="2.4"/>' +
        '<path d="M32 16v8M28 20h8" stroke="#7A5418" stroke-width="2.4" stroke-linecap="round"/><path d="M28 47h8" stroke="#E8EAEE" stroke-width="2.4" stroke-linecap="round"/>' + REFLET('M24 34v18') },
    { id: 'photovoltaique', nom: 'Panneau solaire', in: 'lumineuse', out: ['electrique'],
      aide: 'Le panneau solaire capte la lumière du Soleil et fournit de l\'électricité à la maison.',
      icon: '<circle cx="11" cy="11" r="6" fill="#FFDB70" stroke="#E0A33A" stroke-width="2"/>' +
        '<path d="M32 42v13M23 57h18" stroke="#7D8896" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M8 44l13-27h35l-13 27z" fill="#8FB3E6" stroke="#4B6FA8" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<g stroke="#4B6FA8" stroke-width="1.5"><path d="M14.5 30.5h35M20 17l-7 27M32 17l-7 27M44 17l-7 27"/></g>' + REFLET('M24 21l-2 4') },
    { id: 'solairethermique', nom: 'Panneau solaire thermique', in: 'lumineuse', out: ['thermique'],
      aide: 'Le panneau solaire thermique capte la lumière du Soleil pour chauffer l\'eau qui circule dans ses tuyaux : c\'est l\'eau chaude de la douche.',
      icon: '<rect x="43" y="7" width="17" height="12" rx="6" fill="#F7B9A6" stroke="#C96A5E" stroke-width="2.2"/>' +
        '<path d="M6 48l12-28h32l-12 28z" fill="#D9EEF2" stroke="#5E8E9A" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<g stroke="#E5826A" stroke-width="2.6" stroke-linecap="round"><path d="M13 46l11-25M20 46l11-25M27 46l11-25M34 46l11-25"/></g>' +
        '<path d="M48 19v4" stroke="#C96A5E" stroke-width="2.4"/><path d="M22 48v8M42 48v8" stroke="#7D8896" stroke-width="3" stroke-linecap="round"/>' },
    { id: 'eolienne', nom: 'Éolienne', in: 'mecanique', out: ['electrique'],
      aide: 'Le vent fait tourner les pales de l\'éolienne. Ce mouvement est transformé en électricité envoyée sur le réseau.',
      icon: '<ellipse cx="32" cy="58" rx="20" ry="4" fill="#B9E2A0"/>' +
        '<path d="M30 26h4l2.5 32h-9z" fill="#F1F5F8" stroke="#8A9AAA" stroke-width="2" stroke-linejoin="round"/>' +
        '<g fill="#FFFFFF" stroke="#8A9AAA" stroke-width="2" stroke-linejoin="round"><path d="M32 24L29.5 3q2.5-3 5 0Z"/><path d="M32 24L29.5 3q2.5-3 5 0Z" transform="rotate(120 32 24)"/><path d="M32 24L29.5 3q2.5-3 5 0Z" transform="rotate(240 32 24)"/></g>' +
        '<circle cx="32" cy="24" r="3.4" fill="#BAC4D0" stroke="#8A9AAA" stroke-width="1.6"/>' },
    { id: 'hydrolienne', nom: 'Hydrolienne', in: 'mecanique', out: ['electrique'],
      aide: 'Posée au fond de l\'eau, l\'hydrolienne est mise en rotation par le courant de la rivière ou des marées, et fournit de l\'électricité.',
      icon: '<rect x="4" y="8" width="56" height="50" rx="8" fill="#CBE8F7"/>' +
        '<path d="M4 14q7-5 14 0t14 0 14 0 14 0" fill="none" stroke="#4F97C9" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M4 54q14-6 28-2t28 0v6H4z" fill="#E6CFA6"/>' +
        '<path d="M30 34h4l1 19h-6z" fill="#BAC4D0" stroke="#7D8896" stroke-width="1.8"/>' +
        '<g fill="#F3F8FC" stroke="#5A7D99" stroke-width="2" stroke-linejoin="round"><path d="M32 32L30 18q2-3 4 0Z"/><path d="M32 32L30 18q2-3 4 0Z" transform="rotate(120 32 32)"/><path d="M32 32L30 18q2-3 4 0Z" transform="rotate(240 32 32)"/></g>' +
        '<circle cx="32" cy="32" r="3" fill="#7D8896"/>' +
        '<g fill="none" stroke="#7FB8DF" stroke-width="2" stroke-linecap="round"><path d="M8 28h8M7 36h10M50 26h7"/></g>' },
    { id: 'barrage', nom: 'Barrage hydraulique', in: 'mecanique', out: ['electrique'],
      aide: 'L\'eau retenue derrière le barrage tombe dans de grands tuyaux et fait tourner des turbines reliées à des alternateurs : le barrage fournit de l\'électricité.',
      icon: '<path d="M3 22h22v36H3z" fill="#A4D6F3"/>' +
        '<g fill="none" stroke="#4F97C9" stroke-width="2" stroke-linecap="round"><path d="M6 30q3-2 6 0t6 0M6 40q3-2 6 0t6 0"/></g>' +
        '<path d="M24 12h10l9 46H24z" fill="#D2D9E1" stroke="#7D8896" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<rect x="25" y="6" width="8" height="6" rx="1" fill="#E6EEF5" stroke="#7D8896" stroke-width="1.6"/>' +
        '<path d="M41 50q9 0 20 4v4H41z" fill="#A4D6F3" stroke="#4F97C9" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M50 24l-6 10h5l-3 8 8-11h-5l3-7z" fill="#FFE066" stroke="#C9A030" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M2 58h60" stroke="#7D8896" stroke-width="2.4" stroke-linecap="round"/>' },
    { id: 'alternateur', nom: 'Alternateur', in: 'mecanique', out: ['electrique', 'thermique'],
      aide: 'Quand on fait tourner l\'axe de l\'alternateur (avec une turbine, un moteur…), il fournit de l\'électricité. Il chauffe un peu en tournant.',
      icon: '<path d="M18 13q14-9 28 0" fill="none" stroke="#7D8896" stroke-width="2.6" stroke-linecap="round"/><path d="M46 13l-1-6M46 13l-6 1" stroke="#7D8896" stroke-width="2.6" stroke-linecap="round"/>' +
        '<rect x="46" y="31" width="14" height="7" rx="2" fill="#BAC4D0" stroke="#7D8896" stroke-width="2"/>' +
        '<rect x="8" y="20" width="40" height="30" rx="7" fill="#D3DBE4" stroke="#6D7D90" stroke-width="2.4"/>' +
        '<g stroke="#E3A56B" stroke-width="3"><path d="M16 21v28M22 21v28M28 21v28M34 21v28M40 21v28"/></g>' +
        '<path d="M8 50h40v4H8z" fill="#9AA6B4"/>' + REFLET('M12 25v8') },
    { id: 'dynamo', nom: 'Dynamo de vélo', in: 'mecanique', out: ['electrique'],
      aide: 'Frottée contre la roue, la dynamo tourne quand on pédale et fournit de l\'électricité pour allumer les phares du vélo.',
      icon: '<circle cx="26" cy="38" r="21" fill="none" stroke="#55585F" stroke-width="4.4"/>' +
        '<g stroke="#9AA6B4" stroke-width="1.6"><path d="M26 18v40M6 38h40M12 24l28 28M40 24L12 52"/></g><circle cx="26" cy="38" r="3.5" fill="#7D8896"/>' +
        '<rect x="40" y="4" width="11" height="22" rx="5.5" fill="#F2C56B" stroke="#B98544" stroke-width="2.2" transform="rotate(35 45.5 15)"/>' +
        '<circle cx="42" cy="21" r="2.4" fill="#55585F"/>' },
    { id: 'lampedynamo', nom: 'Lampe dynamo', in: 'mecanique', out: ['lumineuse', 'thermique'],
      aide: 'En tournant la manivelle, on fait tourner une petite dynamo cachée dans la lampe : elle allume l\'ampoule, sans pile. L\'ampoule chauffe un peu.',
      icon: '<g stroke="#F2C94C" stroke-width="2.6" stroke-linecap="round"><path d="M8 20l-5-4M6 34H1M8 48l-5 4"/></g>' +
        '<path d="M44 26V12h10" fill="none" stroke="#3B3B44" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<rect x="51" y="6" width="7" height="13" rx="2.5" fill="#8C8F9C" stroke="#3B3B44" stroke-width="1.8"/>' +
        '<path d="M18 24h32q9 0 9 9v2q0 9-9 9H18z" fill="#55585F" stroke="#3B3B44" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<ellipse cx="16" cy="34" rx="7" ry="12" fill="#FFF3B0" stroke="#3B3B44" stroke-width="2.4"/>' +
        '<path d="M28 29h18" stroke="#8C8F9C" stroke-width="2" stroke-linecap="round"/>' + REFLET('M13 28v6') },
    { id: 'reacteur', nom: 'Réacteur nucléaire', in: 'nucleaire', out: ['thermique'],
      aide: 'Dans le réacteur, les noyaux des atomes d\'uranium se cassent (réaction nucléaire) et dégagent énormément de chaleur, qui fait bouillir de l\'eau.',
      icon: '<path d="M8 56V34a24 24 0 0 1 48 0v22z" fill="#E3E6EC" stroke="#7C8798" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M4 56h56" stroke="#7C8798" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="32" cy="38" r="10" fill="#F9E27A" stroke="#D2B140" stroke-width="2"/>' +
        '<g fill="#5C5636" transform="translate(32 38) scale(.62) translate(-32 -34)">' + TREFLE + '</g>' + REFLET('M14 30q3-10 12-14') },
    { id: 'chaudiere', nom: 'Chaudière', in: 'chimique', out: ['thermique', 'lumineuse'],
      aide: 'La chaudière brûle du gaz, du fioul ou du bois (une combustion, réaction chimique) pour chauffer l\'eau des radiateurs. On voit aussi la lueur des flammes.',
      icon: '<path d="M24 8V3M40 8V3" stroke="#A77E5E" stroke-width="3.4" stroke-linecap="round"/>' +
        '<rect x="13" y="7" width="38" height="50" rx="6" fill="#F4E1CF" stroke="#A77E5E" stroke-width="2.4"/>' +
        '<circle cx="23" cy="18" r="4.5" fill="#fff" stroke="#A77E5E" stroke-width="1.8"/><path d="M23 18l2-2" stroke="#C96A5E" stroke-width="1.6" stroke-linecap="round"/>' +
        '<rect x="20" y="29" width="24" height="20" rx="3.5" fill="#5E4A44" stroke="#A77E5E" stroke-width="2"/>' +
        '<path d="M32 32c4 5 7 7 7 10.5a7 7 0 0 1-14 0c0-3.5 3-5.5 7-10.5z" fill="#F7A35C"/><path d="M32 38c2 2.5 3 3.5 3 5a3 3 0 0 1-6 0c0-1.5 1-2.5 3-5z" fill="#FFE58A"/>' },
    { id: 'gaziniere', nom: 'Gazinière', in: 'chimique', out: ['thermique', 'lumineuse'],
      aide: 'La gazinière brûle du gaz (une combustion, réaction chimique). Ses petites flammes bleues chauffent la casserole.',
      icon: '<g fill="#8FC3F5" stroke="#3F6FC8" stroke-width="1.6" stroke-linejoin="round">' +
        '<path d="M16 40c-3-6 0-10 2-15 1 5 4 8 3 15z"/><path d="M26 40c-3-7 0-12 3-17 1 6 4 9 3 17z"/><path d="M36 40c-3-7 0-12 3-17 1 6 4 9 3 17z"/><path d="M46 40c-3-6 0-10 2-15 1 5 4 8 3 15z"/></g>' +
        '<ellipse cx="32" cy="42" rx="20" ry="5" fill="#8C8F9C" stroke="#3B3B44" stroke-width="2.2"/>' +
        '<path d="M6 38h12M46 38h12" stroke="#3B3B44" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="3" y="46" width="58" height="13" rx="3" fill="#55585F" stroke="#3B3B44" stroke-width="2.2"/>' +
        '<g fill="#BAC4D0" stroke="#3B3B44" stroke-width="1.4"><circle cx="16" cy="52.5" r="3"/><circle cx="48" cy="52.5" r="3"/></g>' },
    { id: 'turbine', nom: 'Turbine à vapeur', in: 'thermique', out: ['mecanique'],
      aide: 'La vapeur très chaude et sous pression souffle sur les ailettes de la turbine et la fait tourner très vite.',
      icon: '<g fill="#EEF2F6" stroke="#A9B7C6" stroke-width="1.8"><circle cx="9" cy="24" r="5"/><circle cx="7" cy="34" r="5.5"/><circle cx="10" cy="44" r="4.5"/></g>' +
        '<path d="M54 31h8v6h-8z" fill="#BAC4D0" stroke="#7D8896" stroke-width="1.8"/>' +
        '<path d="M15 23l39-9v40l-39-9z" fill="#CBD5E1" stroke="#6B7A8F" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<g stroke="#6B7A8F" stroke-width="2" stroke-linecap="round"><path d="M23 22v24M31 20v28M39 18v32M47 16v36"/></g>' + REFLET('M19 27l8-2') },
    { id: 'geothermie', nom: 'Centrale géothermique', in: 'thermique', out: ['electrique'],
      aide: 'La chaleur des profondeurs de la Terre fait bouillir de l\'eau. La vapeur fait tourner une turbine reliée à un alternateur, qui fournit de l\'électricité.',
      icon: '<path d="M2 50h60v12H2z" fill="#D98A6A"/>' +
        '<path d="M6 56q6-4 12 0t12 0 12 0 12 0" fill="none" stroke="#F4908A" stroke-width="2.4" stroke-linecap="round"/>' +
        '<g fill="#FFFFFF" stroke="#B9C3CF" stroke-width="1.6"><circle cx="47" cy="15" r="6"/><circle cx="54" cy="8" r="4.6"/><circle cx="42" cy="7" r="3.8"/></g>' +
        '<path d="M42 50V22h10v28" fill="#CBD7E3" stroke="#7D8896" stroke-width="2.2"/>' +
        '<path d="M6 50V32h32v18z" fill="#E3E8ED" stroke="#7D8896" stroke-width="2.4"/>' +
        '<path d="M24 35l-5 8h4l-2 6 7-9h-4l2-5z" fill="#FFE066" stroke="#C9A030" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<path d="M2 50h60" stroke="#9A5A40" stroke-width="2.4"/>' },
    { id: 'voiture', nom: 'Moteur thermique', in: 'chimique', out: ['mecanique', 'thermique'],
      aide: 'Le moteur thermique (celui d\'une voiture, d\'un camion…) brûle de l\'essence, du gazole ou du gaz (une combustion, réaction chimique) pour faire tourner les roues. Il devient aussi très chaud.',
      icon: '<g fill="#E3E8EE" stroke="#A9B7C6" stroke-width="1.6"><circle cx="5" cy="44" r="3"/><circle cx="4" cy="36" r="2.2"/></g>' +
        '<path d="M8 44l6-13q2-5 8-5h20q5 0 8 4l8 10q3 1 3 4v6H8z" fill="#F5A3A3" stroke="#C9605F" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M18 32q1-2 4-2h7v9H15zM33 30h8q2 0 4 2l5 7H33z" fill="#D5ECF8" stroke="#C9605F" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<g fill="#55555F" stroke="#3B3B44" stroke-width="1.8"><circle cx="20" cy="50" r="6.5"/><circle cx="46" cy="50" r="6.5"/></g><g fill="#BAC4D0"><circle cx="20" cy="50" r="2.5"/><circle cx="46" cy="50" r="2.5"/></g>' },
    { id: 'briquet', nom: 'Briquet', in: 'chimique', out: ['thermique', 'lumineuse'],
      aide: 'Le briquet brûle le gaz qu\'il contient (une combustion, réaction chimique). Sa flamme chauffe et éclaire.',
      icon: '<path d="M27 19c-5-5-1-10 2-15 2 4 7 7 5 13-1 2-4 3-7 2z" fill="#FFB347" stroke="#E2603A" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M29 16c-1-2 0-4 1-6 1 2 3 3 2 5z" fill="#FFE58A"/>' +
        '<rect x="21" y="20" width="20" height="10" rx="2" fill="#C9D6E2" stroke="#7D8896" stroke-width="2"/>' +
        '<circle cx="36" cy="25" r="3" fill="#9AA6B4" stroke="#7D8896" stroke-width="1.4"/>' +
        '<rect x="19" y="29" width="24" height="31" rx="5" fill="#F4908A" stroke="#C2423B" stroke-width="2.4"/>' + REFLET('M24 35v14') },
    { id: 'bougie', nom: 'Bougie', in: 'chimique', out: ['lumineuse', 'thermique'],
      aide: 'La cire de la bougie brûle (une combustion, réaction chimique). La flamme éclaire et chauffe.',
      icon: '<path d="M32 4c4.5 6.5 8 10 8 14.5a8 8 0 0 1-16 0c0-4.5 3.5-8 8-14.5z" fill="#FFD27A" stroke="#E59A3A" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M32 12c2 3 3.5 4.5 3.5 6.5a3.5 3.5 0 0 1-7 0c0-2 1.5-3.5 3.5-6.5z" fill="#FFF3C4"/>' +
        '<path d="M32 26v4" stroke="#55585F" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M23 30h18v26a3 3 0 0 1-3 3H26a3 3 0 0 1-3-3z" fill="#FBE3EC" stroke="#C98AA5" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M23 31h18v4q-3 0-3 4t-3 0-3-2-3 1-3-2-3 0z" fill="#F8D2E0"/>' + REFLET('M27 40v12') },
    { id: 'batonlumineux', nom: 'Bâton lumineux', in: 'chimique', out: ['lumineuse'],
      aide: 'Quand on plie le bâton, deux liquides se mélangent et réagissent (une réaction chimique) : le bâton brille d\'une lumière colorée, sans chauffer.',
      icon: '<circle cx="32" cy="32" r="27" fill="#DFFFC7" opacity=".75"/>' +
        '<g transform="rotate(35 32 32)"><rect x="26" y="5" width="12" height="54" rx="6" fill="#A6F07A" stroke="#4F9E2E" stroke-width="2.4"/>' +
        '<rect x="26" y="5" width="12" height="7" rx="3" fill="#E8F7DD" stroke="#4F9E2E" stroke-width="2"/><rect x="26" y="52" width="12" height="7" rx="3" fill="#E8F7DD" stroke="#4F9E2E" stroke-width="2"/>' +
        '<path d="M30 16v30" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/></g>' },
    { id: 'humain', nom: 'Être humain', in: 'chimique', out: ['mecanique', 'thermique'],
      aide: 'Grâce aux aliments que nous mangeons et digérons, nos muscles peuvent nous faire bouger. Notre corps produit aussi de la chaleur : on transpire quand on fait du sport.',
      icon: '<circle cx="38" cy="10" r="6.5" fill="#F6CFA8" stroke="#B98A5E" stroke-width="2.2"/>' +
        '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M35 20l-6 16" stroke="#6FA8DC" stroke-width="8"/>' +
        '<path d="M34 23l-11 3-4 8M34 23l7 9 9-2" stroke="#F6CFA8" stroke-width="5"/>' +
        '<path d="M29 36l-11 6-5 10M29 36l9 9 1 12" stroke="#7B70C2" stroke-width="6"/></g>' +
        '<g fill="none" stroke="#9FB3C4" stroke-width="2" stroke-linecap="round"><path d="M4 22h8M2 30h9M5 38h6"/></g>' },
    { id: 'plante', nom: 'Plante', in: 'lumineuse', out: ['chimique'],
      aide: 'Avec la lumière du Soleil, la plante fabrique sa propre matière (ses feuilles, ses fruits…), qui pourra servir d\'aliment : c\'est la photosynthèse.',
      icon: '<path d="M32 44V20" stroke="#5E9C46" stroke-width="3" stroke-linecap="round"/>' +
        '<g fill="#A9D98B" stroke="#5E9C46" stroke-width="2.2" stroke-linejoin="round"><path d="M32 32c-11 0-16-7-16-14 9 0 16 5 16 14z"/><path d="M32 26c10 0 15-6 15-13-9 0-15 5-15 13z"/><path d="M32 20c-3-5-1-12 0-15 2 3 4 10 0 15z"/></g>' +
        '<path d="M18 44h28l-4 15H22z" fill="#E7A67D" stroke="#A8653E" stroke-width="2.4" stroke-linejoin="round"/><path d="M16 44h32" stroke="#A8653E" stroke-width="3" stroke-linecap="round"/>' },
    { id: 'photolyse', nom: 'Photolyse', in: 'lumineuse', out: ['chimique'],
      aide: 'Grâce à une substance spéciale, la lumière décompose l\'eau : des bulles de gaz se forment. Ce gaz pourra brûler plus tard.',
      icon: '<circle cx="11" cy="11" r="7" fill="#FFDB70" stroke="#E0A33A" stroke-width="2"/>' +
        '<g stroke="#F2B544" stroke-width="2.6" stroke-linecap="round"><path d="M20 18l8 8M13 22l3 9M22 11l9 3"/></g>' +
        '<path d="M22 30h36v22q0 7-7 7H29q-7 0-7-7z" fill="#A4D6F3" stroke="#5E8FB8" stroke-width="2.4"/>' +
        '<path d="M22 30h36" stroke="#5E8FB8" stroke-width="2.4"/>' +
        '<rect x="30" y="48" width="20" height="6" rx="2" fill="#7FB08A" stroke="#4E7F5E" stroke-width="1.6"/>' +
        '<g fill="#fff" stroke="#5E8FB8" stroke-width="1.2"><circle cx="34" cy="42" r="2.2"/><circle cx="41" cy="37" r="1.8"/><circle cx="46" cy="43" r="2"/><circle cx="38" cy="25" r="1.8"/><circle cx="45" cy="21" r="1.4"/></g>' },
    { id: 'frein', nom: 'Frein', in: 'mecanique', out: ['thermique'],
      aide: 'Le frein frotte contre la roue qui tourne pour la ralentir. Ce frottement fait beaucoup chauffer le disque.',
      icon: '<circle cx="28" cy="36" r="22" fill="#D6DCE3" stroke="#6D7D90" stroke-width="2.4"/>' +
        '<circle cx="28" cy="36" r="9" fill="#BAC4D0" stroke="#6D7D90" stroke-width="2"/>' +
        '<g fill="#9AA6B4"><circle cx="28" cy="21" r="2"/><circle cx="14" cy="38" r="2"/><circle cx="20" cy="49" r="2"/><circle cx="37" cy="50" r="2"/><circle cx="16" cy="25" r="2"/></g>' +
        '<path d="M38 10q19 4 22 24h-11q-1-10-11-13z" fill="#F28C7A" stroke="#B5523F" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<g fill="none" stroke="#F0857A" stroke-width="2" stroke-linecap="round"><path d="M54 44c-2-2 2-4 0-6M60 48c-2-2 2-4 0-6"/></g>' },
    { id: 'montgolfiere', nom: 'Montgolfière', in: 'thermique', out: ['mecanique'],
      aide: 'Le brûleur chauffe l\'air contenu dans le ballon. L\'air chaud, plus léger, fait monter la montgolfière.',
      icon: '<path d="M32 4C19 4 12 13 12 23c0 10 9 17 14 23h12c5-6 14-13 14-23C52 13 45 4 32 4z" fill="#F7B9CB" stroke="#C4698A" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M32 4c-6 0-9 9-9 19 0 9 3 16 5 23h8c2-7 5-14 5-23 0-10-3-19-9-19z" fill="#FFE58A" stroke="#C4698A" stroke-width="1.8"/>' +
        '<path d="M27 46l1 7M37 46l-1 7" stroke="#8A5E36" stroke-width="1.6"/>' +
        '<rect x="26" y="53" width="12" height="8" rx="2" fill="#C99A6B" stroke="#8A5E36" stroke-width="2"/>' + REFLET('M17 18q2-7 9-10') },
    { id: 'cuisson', nom: 'Viande qui cuit', in: 'thermique', out: ['chimique'],
      aide: 'Dans la poêle chaude, la chaleur transforme la viande (des réactions chimiques) : sa couleur, son goût et ses nutriments changent.',
      icon: '<g fill="none" stroke="#C9CED6" stroke-width="2.4" stroke-linecap="round"><path d="M20 22q-4-5 0-9t0-9M32 20q-4-5 0-9t0-9M44 22q-4-5 0-9t0-9"/></g>' +
        '<path d="M48 44h14" stroke="#3B3B44" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M3 40h47q0 14-12 14H15Q3 54 3 40z" fill="#55585F" stroke="#3B3B44" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M10 40q-1-12 16-13 15-1 17 7 1 6-5 6z" fill="#B5654A" stroke="#7A3A26" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<g stroke="#6E2E1C" stroke-width="2" stroke-linecap="round"><path d="M17 37l6-7M25 37l6-7M33 37l5-6"/></g>' +
        '<path d="M8 58q4-3 8 0t8 0 8 0 8 0" fill="none" stroke="#F4908A" stroke-width="2.2" stroke-linecap="round"/>' },
    // Feu de camp et bâtons frottés
    { id: 'feudecamp', nom: 'Feu de camp', in: 'chimique', out: ['thermique', 'lumineuse'],
      aide: 'Le bois brûle (une combustion, réaction chimique). On fait un feu de camp surtout pour se réchauffer ; il éclaire aussi.',
      icon: '<path d="M32 6c6 9 14 15 14 26a14 14 0 0 1-28 0c0-7 4-10 6-15 2 4 4 6 6 6 0-6 0-11 2-17z" fill="#FFB347" stroke="#E2603A" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M32 24c4 4 7 8 7 12a7 7 0 0 1-14 0c0-4 3-8 7-12z" fill="#FFE58A"/>' +
        '<g stroke="#8A5E36" stroke-width="2.4" stroke-linejoin="round"><path d="M6 50l46-11 4 7-46 11z" fill="#C99A6B"/><path d="M58 50L12 39l-4 7 46 11z" fill="#B9874F"/></g>' +
        '<g fill="#A9B2BC" stroke="#6D7682" stroke-width="1.6"><ellipse cx="6" cy="58" rx="5" ry="3.4"/><ellipse cx="58" cy="58" rx="5" ry="3.4"/><ellipse cx="32" cy="60" rx="5" ry="3"/></g>' },
    { id: 'batons', nom: 'Bâtons frottés', in: 'mecanique', out: ['thermique'],
      aide: 'On frotte très vite un bâton contre un autre. Le frottement chauffe tant le bois qu\'il finit par fumer… puis par prendre feu.',
      icon: '<g fill="none" stroke="#B9C3CF" stroke-width="2.4" stroke-linecap="round" opacity=".9"><path d="M26 30c-4-4 4-7 0-11s4-7 0-11"/><path d="M34 28c-3-3 3-6 0-9"/></g>' +
        '<path d="M4 50h56" stroke="#8A5E36" stroke-width="8" stroke-linecap="round"/><path d="M4 50h56" stroke="#C99A6B" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M14 60L50 14" stroke="#8A5E36" stroke-width="7" stroke-linecap="round"/><path d="M14 60L50 14" stroke="#D9B07C" stroke-width="3.4" stroke-linecap="round"/>' +
        '<g fill="#FFB347" stroke="#E2603A" stroke-width="1"><circle cx="18" cy="43" r="2.6"/><circle cx="27" cy="44" r="2"/><circle cx="23" cy="38" r="1.6"/></g>' },
    // Bœuf et moulin à eau
    { id: 'boeuf', nom: 'Bœuf', in: 'chimique', out: ['mecanique', 'thermique'],
      aide: 'Comme nous, le bœuf tire son énergie de ce qu\'il mange (l\'herbe). Ses muscles lui permettent de tirer une charrue ou une charrette ; son corps produit aussi de la chaleur.',
      icon: '<g stroke="#6E4524" stroke-width="5" stroke-linecap="round"><path d="M22 42v14M29 43v14M44 43v14M51 42v14"/></g>' +
        '<g stroke="#B9855A" stroke-width="2.2" stroke-linecap="round"><path d="M22 42v12M29 43v12M44 43v12M51 42v12"/></g>' +
        '<path d="M58 28q6 6 3 17" fill="none" stroke="#6E4524" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M16 28q2-9 12-9h21q10 0 10 10v8q0 9-10 9H26q-10 0-10-9z" fill="#B9855A" stroke="#6E4524" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<g fill="#D9B08A" opacity=".85"><ellipse cx="34" cy="27" rx="6" ry="4"/><ellipse cx="48" cy="36" rx="5" ry="3.4"/></g>' +
        '<path d="M8 16q-6-2-6-9M18 16q5-3 6-9" fill="none" stroke="#F3E6C8" stroke-width="3.4" stroke-linecap="round"/>' +
        '<path d="M5 24q0-9 8-9h2q7 0 7 8v10q0 7-7 7h-3q-7 0-7-7z" fill="#C99568" stroke="#6E4524" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<ellipse cx="11" cy="36" rx="7" ry="4.6" fill="#F0C6B0" stroke="#6E4524" stroke-width="1.8"/>' +
        '<g fill="#3A2614"><circle cx="9" cy="24" r="1.6"/><circle cx="17" cy="24" r="1.6"/><circle cx="9" cy="36.5" r="1"/><circle cx="13" cy="36.5" r="1"/></g>' },
    // Le moulin ne change pas la forme de l'énergie : il la transmet (de la rivière à la meule)
    { id: 'moulin', nom: 'Moulin à eau', in: 'mecanique', out: ['mecanique'],
      aide: 'Le courant de la rivière fait tourner la grande roue du moulin, et la roue fait tourner la meule qui écrase le blé. Le moulin ne change pas la forme de l\'énergie : il la transmet.',
      icon: '<path d="M2 50q7-4 14 0t14 0 14 0 14 0 4 0v12H2z" fill="#A4D6F3" stroke="#4F97C9" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M30 26h28v28H30z" fill="#F1E3C6" stroke="#8A6A44" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M26 28L44 11l18 17z" fill="#C8644A" stroke="#8A3E2E" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M40 54V42h8v12" fill="#9A6B3E" stroke="#6E4524" stroke-width="2"/>' +
        '<circle cx="18" cy="38" r="15" fill="none" stroke="#7A5530" stroke-width="3.4"/>' +
        '<g stroke="#B9874F" stroke-width="2.2"><path d="M18 23v30M3 38h30M7.4 27.4l21.2 21.2M28.6 27.4L7.4 48.6"/></g>' +
        '<g fill="#C99A6B" stroke="#7A5530" stroke-width="1.6"><rect x="15" y="19" width="6" height="6" rx="1"/><rect x="15" y="51" width="6" height="6" rx="1"/><rect x="-1" y="35" width="6" height="6" rx="1"/><rect x="31" y="35" width="6" height="6" rx="1"/></g>' +
        '<circle cx="18" cy="38" r="3.4" fill="#7A5530"/>' }
  ];

  window.CHAINE_DATA = { FORMES: FORMES, ORDRE_FORMES: ORDRE_FORMES, SOURCES: SOURCES, CONVERTISSEURS: CONVERTISSEURS };
})();
