// ===== Icônes « au pastel » des leçons (viewBox 0 0 64 64) =====
// Les sources et convertisseurs du labo restent dans chaine-data.js ; ICONE(id) cherche partout.
(function () {
  'use strict';

  function reflet(d) { return '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>'; }

  var I = {
    lampadaire:
      '<g stroke="#F2C24E" stroke-width="2.2" stroke-linecap="round" opacity=".85"><path d="M47 30v6M40 29l-3 5M54 29l3 5"/></g>' +
      '<path d="M26 60V20q0-9 10-9h6" fill="none" stroke="#5E6B7A" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M39 9h16l-3 8H42z" fill="#8E99A6" stroke="#4E5A68" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M43 17h8l3 7H40z" fill="#FFE58A" stroke="#D6A93A" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M19 60h14" stroke="#5E6B7A" stroke-width="4" stroke-linecap="round"/>',
    four:
      '<rect x="8" y="9" width="48" height="48" rx="6" fill="#E6EEF5" stroke="#7D8EA0" stroke-width="2.4"/>' +
      '<path d="M8 21h48" stroke="#7D8EA0" stroke-width="2.2"/>' +
      '<g fill="#7D8EA0"><circle cx="16" cy="15" r="2.2"/><circle cx="24" cy="15" r="2.2"/></g>' +
      '<rect x="40" y="13" width="11" height="4" rx="2" fill="#F4908A"/>' +
      '<rect x="14" y="26" width="36" height="24" rx="4" fill="#FFC27A" stroke="#C7803A" stroke-width="2"/>' +
      '<path d="M19 42q4-4 8 0t8 0 8 0" fill="none" stroke="#E2603A" stroke-width="2.2" stroke-linecap="round"/>' +
      reflet('M18 30h12'),
    chien:
      '<g fill="none" stroke="#9ECDF4" stroke-width="2.2" stroke-linecap="round"><path d="M1 34h6M3 42h5"/></g>' +
      '<path d="M16 31q-7-3-8-11" fill="none" stroke="#9A6B3E" stroke-width="3.4" stroke-linecap="round"/>' +
      '<g stroke="#9A6B3E" stroke-width="4.6" stroke-linecap="round"><path d="M20 39l-8 9M27 42l-2 11M37 42l5 10M42 38l9 6"/></g>' +
      '<g stroke="#E8C49A" stroke-width="2" stroke-linecap="round"><path d="M20 39l-8 9M27 42l-2 11M37 42l5 10M42 38l9 6"/></g>' +
      '<ellipse cx="30" cy="34" rx="15" ry="9.5" fill="#E8C49A" stroke="#9A6B3E" stroke-width="2.2"/>' +
      '<path d="M52 23q8 0 8 4.5T52 32" fill="#E8C49A" stroke="#9A6B3E" stroke-width="2"/>' +
      '<circle cx="47" cy="25" r="8.5" fill="#E8C49A" stroke="#9A6B3E" stroke-width="2.2"/>' +
      '<path d="M42 18q-5 2-3 11 5-1 6-7z" fill="#B98754" stroke="#9A6B3E" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<circle cx="49.5" cy="23" r="1.5" fill="#3A2A1A"/><circle cx="59" cy="27" r="1.8" fill="#4A3A2A"/>' +
      reflet('M22 29q4-3 9-3'),
    barbecue:
      '<g stroke="#5E6B7A" stroke-width="3" stroke-linecap="round"><path d="M23 44l-7 15M41 44l7 15M32 46v13"/></g>' +
      '<path d="M22 31q-5-7 1-12 0 5 3 6 0-8 6-12-1 8 4 10 2-3 1-7 7 6 4 15z" fill="#FFB347" stroke="#E2603A" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M28 31q-2-5 2-8 1 3 3 3 2 2 1 5z" fill="#FFE58A"/>' +
      '<path d="M10 31h44q-2 15-22 15T10 31z" fill="#8E99A6" stroke="#4E5A68" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M7 31h50" stroke="#4E5A68" stroke-width="2.8" stroke-linecap="round"/>' + reflet('M16 35q4 4 9 5'),
    centrale:
      '<g fill="#FFFFFF" stroke="#C4CCD6" stroke-width="1.6"><circle cx="36" cy="9" r="5"/><circle cx="44" cy="5" r="6"/><circle cx="52" cy="9" r="4.5"/></g>' +
      '<path d="M30 13q10 2 20 0-5 16 1 44H29q6-28 1-44z" fill="#E1E6EC" stroke="#7D8896" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M31 22q9 1.5 18 0" fill="none" stroke="#F4908A" stroke-width="3"/>' +
      '<path d="M5 57V41h19v16z" fill="#E6EEF5" stroke="#7D8896" stroke-width="2"/>' +
      '<path d="M7 41a7.5 7.5 0 0 1 15 0z" fill="#C9D6E2" stroke="#7D8896" stroke-width="2"/>' +
      '<path d="M3 58h58" stroke="#7D8896" stroke-width="2.6" stroke-linecap="round"/>',
    voiture:
      '<g fill="#D9DEE5"><circle cx="3.5" cy="41" r="2.4"/><circle cx="2" cy="35" r="1.6"/></g>' +
      '<path d="M5 45v-8q0-5 6-6l10-2 7-8h15q5 0 8 5l4 4 5 1q4 1 4 5v9z" fill="#9ECDF4" stroke="#3F86C8" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M24 29l5-6h7v6zM39 29v-6h4q3 0 5 3l2 3z" fill="#E4F3FF" stroke="#3F86C8" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<g fill="#4E5A68" stroke="#2E3A48" stroke-width="2"><circle cx="17" cy="46" r="6.5"/><circle cx="48" cy="46" r="6.5"/></g>' +
      '<g fill="#C9D6E2"><circle cx="17" cy="46" r="2.6"/><circle cx="48" cy="46" r="2.6"/></g>' +
      '<circle cx="59" cy="38" r="1.8" fill="#FFE58A"/>' + reflet('M11 35h9'),
    chaise:
      '<path d="M18 7h8v28h-8z" fill="#E8C49A" stroke="#9A6B3E" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<g stroke="#9A6B3E" stroke-width="3.6" stroke-linecap="round"><path d="M20 35v22M44 38v19"/></g>' +
      '<rect x="16" y="32" width="32" height="6" rx="2.5" fill="#E8C49A" stroke="#9A6B3E" stroke-width="2.2"/>' +
      '<path d="M20 12v18" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>',
    livre:
      '<path d="M14 12h32q4 0 4 4v34q0 4-4 4H14z" fill="#F7B9CB" stroke="#C4698A" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M14 12q-4 0-4 4v34q0 4 4 4" fill="#F4A9BF" stroke="#C4698A" stroke-width="2.2"/>' +
      '<rect x="22" y="20" width="20" height="9" rx="2" fill="#FFF3DA" stroke="#C4698A" stroke-width="1.6"/>' +
      '<path d="M50 17v32" stroke="#FFF3DA" stroke-width="2.4"/>',
    cadre:
      '<path d="M22 12l10-8 10 8" fill="none" stroke="#9A6B3E" stroke-width="1.8"/>' +
      '<rect x="8" y="12" width="48" height="40" rx="3" fill="#E8C49A" stroke="#9A6B3E" stroke-width="2.4"/>' +
      '<rect x="14" y="18" width="36" height="28" fill="#DFF0FB"/>' +
      '<path d="M14 46l10-13 7 7 8-10 11 16z" fill="#A9D98B"/><circle cx="42" cy="25" r="3.2" fill="#FFE58A"/>',
    barrage:
      '<path d="M3 22h22v36H3z" fill="#A4D6F3"/>' +
      '<g fill="none" stroke="#4F97C9" stroke-width="2" stroke-linecap="round"><path d="M6 30q3-2 6 0t6 0M6 40q3-2 6 0t6 0"/></g>' +
      '<path d="M24 12h10l9 46H24z" fill="#D2D9E1" stroke="#7D8896" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<rect x="25" y="6" width="8" height="6" rx="1" fill="#E6EEF5" stroke="#7D8896" stroke-width="1.6"/>' +
      '<path d="M41 50q9 0 20 4v4H41z" fill="#A4D6F3" stroke="#4F97C9" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M2 58h60" stroke="#7D8896" stroke-width="2.4" stroke-linecap="round"/>',
    ampoule:
      '<path d="M32 6a16 16 0 0 0-10 28c2 2 3 5 3 8h14c0-3 1-6 3-8A16 16 0 0 0 32 6Z" fill="#FFE58A" stroke="#D6A93A" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M28 34l2-9 2 6 2-6 2 9" fill="none" stroke="#E5923A" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<rect x="24" y="42" width="16" height="11" rx="2.5" fill="#BAC4D0" stroke="#7D8896" stroke-width="2"/>' +
      '<path d="M24 46h16M28 57h8" stroke="#7D8896" stroke-width="2" stroke-linecap="round"/>' + reflet('M23 16q3-4 7-5'),

    // ----- Mode histoire -----
    baies:
      '<path d="M8 12q22 4 30 34M24 16q4 10 16 12M30 30q10-2 18 4" fill="none" stroke="#8A5E36" stroke-width="2.8" stroke-linecap="round"/>' +
      '<g fill="#A9D98B" stroke="#5E9C46" stroke-width="2" stroke-linejoin="round"><path d="M14 13c-2-7 4-11 9-9-1 6-4 9-9 9z"/><path d="M40 28c4-6 11-5 13-1-4 4-9 5-13 1z"/></g>' +
      '<g fill="#E2566A" stroke="#A3293C" stroke-width="1.8"><circle cx="36" cy="48" r="6"/><circle cx="46" cy="44" r="5.4"/><circle cx="41" cy="55" r="5.6"/><circle cx="50" cy="38" r="4.6"/><circle cx="48" cy="54" r="4.8"/></g>' +
      '<g fill="#fff" opacity=".7"><circle cx="34" cy="46" r="1.6"/><circle cx="44.5" cy="42" r="1.4"/><circle cx="39" cy="53" r="1.4"/></g>',
    peaux:
      '<path d="M12 14q8 4 20 2t20-2q-2 8 2 14t2 16q-6 4-6 12-8-2-18 0T14 56q0-8-6-12 4-8 2-16t2-14z" fill="#D9B38A" stroke="#8F6640" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<g fill="#B98A5C" opacity=".75"><ellipse cx="24" cy="26" rx="5" ry="3.4"/><ellipse cx="40" cy="34" rx="6" ry="4"/><ellipse cx="27" cy="44" rx="4" ry="3"/></g>' +
      '<path d="M16 20q3 6 2 12M48 20q-3 6-2 12" fill="none" stroke="#F1D6B4" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>',
    viande:
      '<path d="M44 40l10 10q4 0 4 4t-4 4q-4 0-4-4L40 44z" fill="#FBF1DC" stroke="#A99A7A" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M16 46C6 40 6 22 18 14c12-8 30-2 30 12 0 10-8 14-16 18-6 3-10 5-16 2z" fill="#D9705C" stroke="#9C3F2E" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M18 22c6-4 14-4 20 0" fill="none" stroke="#F4B3A2" stroke-width="2.6" stroke-linecap="round"/>' + reflet('M14 30q0-6 4-9'),
    sac:
      '<path d="M22 14q10 6 20 0l-3 8q12 8 12 22 0 14-19 14T13 44q0-14 12-22z" fill="#C99A6B" stroke="#7A5530" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M24 22q8 3 16 0" fill="none" stroke="#7A5530" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M26 8q6 4 12 0" fill="none" stroke="#D9705C" stroke-width="5" stroke-linecap="round"/>' +
      '<g fill="#D9705C" stroke="#9C3F2E" stroke-width="1.6"><ellipse cx="24" cy="11" rx="5" ry="4"/><ellipse cx="40" cy="11" rx="5" ry="4"/></g>' + reflet('M19 36q1-6 5-9'),
    memoire:
      '<path d="M31 12C24 9 16 12 15 19C9 20 6 27 9 32C5 37 8 45 14 46C15 52 23 55 28 51C30 53 31 52 31 50Z" fill="#C5D0DD"/>' +
      '<path d="M33 12C40 9 48 12 49 19C55 20 58 27 55 32C59 37 56 45 50 46C49 52 41 55 36 51C34 53 33 52 33 50Z" fill="#B3C1D1"/>' +
      '<path d="M31 12C24 9 16 12 15 19C9 20 6 27 9 32C5 37 8 45 14 46C15 52 23 55 28 51C30 53 31 52 31 50ZM33 12C40 9 48 12 49 19C55 20 58 27 55 32C59 37 56 45 50 46C49 52 41 55 36 51C34 53 33 52 33 50Z" fill="none" stroke="#56677D" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<g fill="none" stroke="#56677D" stroke-width="1.8" stroke-linecap="round" opacity=".7"><path d="M20 21q6 1 7 7M13 32q6-3 10 2M19 43q4-4 9-2M51 32q-6-3-10 2"/></g>' +
      '<path d="M41 6L29 31h9l-5 24 16-30h-9l6-19z" fill="#FFE58A" stroke="#C9A030" stroke-width="2" stroke-linejoin="round"/>',
    marcher:
      '<g fill="#E8C49A" stroke="#9A6B3E" stroke-width="2"><path d="M13 30c-2-9 3-16 9-16s9 7 8 15c-1 6-4 10-9 10s-7-4-8-9z"/><path d="M34 46c-1-8 3-14 9-14s9 6 8 13c-1 6-4 9-9 9s-7-3-8-8z"/></g>' +
      '<g fill="#E8C49A" stroke="#9A6B3E" stroke-width="1.6"><circle cx="16" cy="9" r="2.6"/><circle cx="22" cy="7.6" r="2.4"/><circle cx="27.6" cy="9.6" r="2.2"/><circle cx="37" cy="27" r="2.6"/><circle cx="43" cy="25.6" r="2.4"/><circle cx="48.6" cy="27.6" r="2.2"/></g>',
    courir:
      '<g fill="none" stroke="#9ECDF4" stroke-width="3" stroke-linecap="round"><path d="M3 24h12M1 33h14M5 42h10"/></g>' +
      '<g fill="#E8C49A" stroke="#9A6B3E" stroke-width="2"><path d="M22 34c-2-9 3-16 9-16s9 7 8 15c-1 6-4 10-9 10s-7-4-8-9z" transform="rotate(-25 30 30)"/><path d="M40 52c-1-8 3-14 9-14s9 6 8 13c-1 6-4 9-9 9s-7-3-8-8z" transform="rotate(-25 48 48)"/></g>',

    // ----- Mode histoire, époque 2 (le village) -----
    houe:
      '<path d="M12 60L44 12" stroke="#7A5530" stroke-width="6.4" stroke-linecap="round"/><path d="M12 60L44 12" stroke="#C99A6B" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M37 9q9-6 19 1l-3 6q-7-3-13 1z" fill="#9AA6B4" stroke="#55606C" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M52 13l-2 15q-1 5-5 3l-3-12z" fill="#B9C3CF" stroke="#55606C" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M4 60q12-6 26-2" fill="none" stroke="#8A5E36" stroke-width="3" stroke-linecap="round"/>',
    meule:
      '<path d="M6 40v9q26 12 52 0v-9" fill="#9C968C" stroke="#625C53" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<ellipse cx="32" cy="40" rx="26" ry="9" fill="#BDB7AD" stroke="#625C53" stroke-width="2.4"/>' +
      '<path d="M12 30v6q20 9 40 0v-6" fill="#ADA79D" stroke="#625C53" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<ellipse cx="32" cy="30" rx="20" ry="7" fill="#CFC9BF" stroke="#625C53" stroke-width="2.2"/>' +
      '<ellipse cx="32" cy="30" rx="4" ry="1.8" fill="#625C53"/>' +
      '<path d="M44 30V12" stroke="#7A5530" stroke-width="5" stroke-linecap="round"/><path d="M44 30V12" stroke="#C99A6B" stroke-width="2" stroke-linecap="round"/>' +
      '<g fill="#FFFFFF" stroke="#D8CFBF" stroke-width="1"><circle cx="8" cy="52" r="2.4"/><circle cx="13" cy="55" r="2"/><circle cx="56" cy="53" r="2.2"/></g>',
    farine:
      '<path d="M20 16q12 5 24 0l1 7q11 9 11 21 0 14-24 14T8 44q0-12 11-21z" fill="#F6F1E6" stroke="#9C8E74" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M20 22q12 4 24 0" fill="none" stroke="#9C8E74" stroke-width="2.6" stroke-linecap="round"/>' +
      '<g fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity=".9"><path d="M24 10q-2-4 1-7M32 9q0-4 2-6M40 10q2-4 0-7"/></g>' +
      '<path d="M32 52V32" stroke="#C99A3E" stroke-width="2.2" stroke-linecap="round"/>' +
      '<g fill="#E3B65A" stroke="#B98A2E" stroke-width="1.4"><ellipse cx="28.5" cy="36" rx="2.6" ry="4" transform="rotate(-30 28.5 36)"/><ellipse cx="35.5" cy="36" rx="2.6" ry="4" transform="rotate(30 35.5 36)"/>' +
      '<ellipse cx="28.5" cy="43" rx="2.6" ry="4" transform="rotate(-30 28.5 43)"/><ellipse cx="35.5" cy="43" rx="2.6" ry="4" transform="rotate(30 35.5 43)"/><ellipse cx="32" cy="30" rx="2.4" ry="3.8"/></g>',
    pain:
      '<path d="M6 42q0-22 26-22t26 22q0 10-26 10T6 42z" fill="#E3A85F" stroke="#9A6430" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<g fill="none" stroke="#F6D7A6" stroke-width="3" stroke-linecap="round"><path d="M19 31l6 8M30 27l6 10M41 30l5 8"/></g>' +
      '<path d="M8 46q24 8 48 0" fill="none" stroke="#B9783C" stroke-width="2" stroke-linecap="round" opacity=".7"/>',
    foret:
      '<path d="M18 60V40" stroke="#7A5530" stroke-width="4.4" stroke-linecap="round"/>' +
      '<g fill="#8CC56E" stroke="#4E7F3E" stroke-width="2.4"><circle cx="18" cy="30" r="13"/><circle cx="11" cy="38" r="8"/><circle cx="26" cy="38" r="8"/></g>' +
      '<path d="M45 60V46" stroke="#7A5530" stroke-width="4.4" stroke-linecap="round"/>' +
      '<path d="M45 4l11 17h-6l9 15h-7l8 12H30l8-12h-7l9-15h-6z" fill="#5E9C5A" stroke="#3A6A38" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M4 60h56" stroke="#5E9C46" stroke-width="3" stroke-linecap="round"/>',
    hache:
      '<g stroke="#8A5E36" stroke-width="2.4"><ellipse cx="32" cy="54" rx="24" ry="7" fill="#C99A6B"/><path d="M8 54v-6q24-8 48 0v6" fill="none"/></g>' +
      '<ellipse cx="32" cy="48" rx="24" ry="7" fill="#EFD2A2" stroke="#8A5E36" stroke-width="2.4"/>' +
      '<ellipse cx="32" cy="48" rx="12" ry="3.4" fill="none" stroke="#B9874F" stroke-width="1.6"/>' +
      '<path d="M20 46L46 8" stroke="#7A5530" stroke-width="5.4" stroke-linecap="round"/><path d="M20 46L46 8" stroke="#C99A6B" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M38 6q-12 2-14 14l9 4q2-8 8-10z" fill="#B9C3CF" stroke="#55606C" stroke-width="2.2" stroke-linejoin="round"/>',
    pousse:
      '<path d="M8 58q24-14 48 0z" fill="#C99A6B" stroke="#8A5E36" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M32 52V20" stroke="#5E9C46" stroke-width="3.6" stroke-linecap="round"/>' +
      '<g fill="#A9D98B" stroke="#5E9C46" stroke-width="2.2" stroke-linejoin="round"><path d="M32 40c-12 0-17-7-17-14 10 0 17 5 17 14z"/><path d="M32 32c11 0 16-6 16-13-10 0-16 5-16 13z"/><path d="M32 22c-4-5-2-12 0-16 3 4 5 11 0 16z"/></g>',
    charrette:
      '<g fill="#EFD2A2" stroke="#8A5E36" stroke-width="2.2"><circle cx="16" cy="24" r="7"/><circle cx="30" cy="24" r="7"/><circle cx="44" cy="24" r="7"/><circle cx="23" cy="13" r="7"/><circle cx="37" cy="13" r="7"/></g>' +
      '<path d="M4 31h52v11H4z" fill="#C99A6B" stroke="#7A5530" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M56 36l7-3" stroke="#7A5530" stroke-width="3.4" stroke-linecap="round"/>' +
      '<circle cx="22" cy="48" r="10" fill="#E8C49A" stroke="#7A5530" stroke-width="2.6"/><path d="M22 38v20M12 48h20" stroke="#7A5530" stroke-width="2"/><circle cx="22" cy="48" r="2.6" fill="#7A5530"/>',
    herbe:
      '<path d="M4 58q28-8 56 0" fill="#8CC56E" stroke="#4E7F3E" stroke-width="2.4"/>' +
      '<g fill="none" stroke="#5E9C46" stroke-width="3" stroke-linecap="round"><path d="M12 56q-2-14 4-24M18 56q2-18-6-30M26 55q0-16 6-26M34 55q-2-20 4-34M42 55q2-14-4-24M50 56q0-14 6-22"/></g>' +
      '<g fill="#FFE58A" stroke="#D2B140" stroke-width="1.4"><circle cx="21" cy="30" r="3"/><circle cx="46" cy="34" r="3"/></g>'
  };

  window.ICONES = I;
  // Icône d'une pièce du labo (source ou convertisseur) ou d'une icône de leçon
  window.ICONE = function (id) {
    if (I[id]) return I[id];
    var D = window.CHAINE_DATA, all = D.SOURCES.concat(D.CONVERTISSEURS);
    for (var k = 0; k < all.length; k++) if (all[k].id === id) return all[k].icon;
    return '';
  };
  window.pastel = function (svg, cls) {
    return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 64 64" aria-hidden="true"><g filter="url(#pastel)">' + svg + '</g></svg>';
  };
})();
