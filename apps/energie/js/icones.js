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
      '<path d="M24 46h16M28 57h8" stroke="#7D8896" stroke-width="2" stroke-linecap="round"/>' + reflet('M23 16q3-4 7-5')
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
