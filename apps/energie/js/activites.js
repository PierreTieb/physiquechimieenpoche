// ===== Activités des leçons =====
// Activites.monter(hote, etape, api) : monte l'activité nommée par etape.type ; api.reussi() valide l'étape.
// Chaque activité renvoie { destroy, start? } (start est appelé après « C'est parti »).
// Activites.retenir(hote, nom, bloc) : petites animations interactives de « À retenir ».
(function () {
  'use strict';

  var F = window.CHAINE_DATA.FORMES, ORDRE = window.CHAINE_DATA.ORDRE_FORMES;

  /* ================= Outils ================= */
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function ico(id, cls) { return pastel(ICONE(id), cls); }
  function num(v, d) { return Number(v).toLocaleString('fr-FR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function parse(s) { var v = parseFloat(String(s).replace(/[\s  ]/g, '').replace(',', '.')); return isFinite(v) ? v : null; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Rejoue une petite animation, puis retire sa classe (sinon elle se recopie sur l'élément glissé)
  function bump(el, cls) {
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    el.addEventListener('animationend', function fin(ev) { if (ev.target !== el) return; el.classList.remove(cls); el.removeEventListener('animationend', fin); });
  }
  function arrowSvg(f, w) {
    w = w || 112;
    return '<svg class="fl-mini" viewBox="0 0 ' + w + ' 46" preserveAspectRatio="none" aria-hidden="true"><g filter="url(#pastel)"><path d="' + Chaine.arrowPath(w) + '" fill="' + F[f].fill + '" stroke="' + F[f].stroke + '" stroke-width="2.2" stroke-linejoin="round"/></g></svg>';
  }
  // Longueur d'une flèche pour que son nom (« Énergie … ») tienne dedans
  function largeur(label) { return Math.max(120, Math.round(label.replace(/<[^>]+>/g, '').length * 7 + 46)); }
  function fleche(f, label) {
    // Sans nom particulier, toutes les flèches ont la même longueur (celle d'« Énergie électrique »)
    var w = label ? largeur(label) : 172;
    label = label || F[f].nom;
    return '<span class="mini-fl" style="color:' + F[f].ink + ';width:' + w + 'px">' + arrowSvg(f, w) + '<span>' + label + '</span></span>';
  }
  var FRAC = '<span class="frac"><span>1</span><span>2</span></span>';

  // Le filtre « pastel » (grain + bords tremblés) se calcule pixel par pixel : sur un dessin qui bouge à chaque image,
  // il serait recalculé 60 fois par seconde. On transforme donc ces dessins en image une seule fois,
  // puis c'est l'image qu'on déplace (presque gratuit).
  var PASTEL_DEF = '<filter id="p" x="-10%" y="-10%" width="120%" height="120%">' +
    '<feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="4" result="warp"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="warp" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="wobbly"/>' +
    '<feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="9" result="grain"/>' +
    '<feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.9 0 0 0 2.05" result="grainMask"/>' +
    '<feComposite in="wobbly" in2="grainMask" operator="in"/></filter>';
  function imagePastel(inner, x, y, w, h) {
    var src = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + x + ' ' + y + ' ' + w + ' ' + h + '" width="' + w * 2 + '" height="' + h * 2 + '">' +
      '<defs>' + PASTEL_DEF + '</defs><g filter="url(#p)">' + inner + '</g></svg>';
    return '<image x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" href="data:image/svg+xml,' + encodeURIComponent(src) + '"/>';
  }

  // Une zone de texte (message, conseil, réponse) garde toujours la même hauteur : on mesure, à la même
  // largeur, chacun des textes qu'elle pourra afficher, et on lui donne la hauteur du plus long.
  // Ainsi rien ne bouge à l'écran quand un message apparaît ou change.
  var MESURES = [];
  function reserver(box, textes) {
    textes = textes.filter(function (t) { return t; });
    if (getComputedStyle(box).display === 'block') box.style.display = 'flow-root';
    function mesure() {
      if (!box.isConnected || !box.clientWidth) return;
      var m = box.cloneNode(false);
      m.removeAttribute('id');
      m.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;height:auto;min-height:0;display:' + getComputedStyle(box).display + ';width:' + box.clientWidth + 'px';
      box.parentNode.appendChild(m);
      var hmax = 0;
      textes.forEach(function (t) { m.innerHTML = t; hmax = Math.max(hmax, m.offsetHeight); });
      m.remove();
      box.style.minHeight = Math.ceil(hmax) + 'px';
    }
    MESURES.push(mesure);
    mesure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(mesure);
  }
  window.addEventListener('resize', function () { MESURES.forEach(function (f) { f(); }); });

  // Petites chaînes trop longues : elles passent à la ligne, et une fine flèche relie la fin d'une ligne au début de la suivante
  var SVGNS = 'http://www.w3.org/2000/svg';
  function lier(root) {
    [].forEach.call(root.querySelectorAll('.mini'), function (m) {
      var old = m.querySelector('.mini-link');
      if (old) old.remove();
      var lines = [];
      [].forEach.call(m.children, function (k) {
        var L = lines[lines.length - 1];
        if (!L || k.offsetTop > L.top + 12) lines.push({ top: k.offsetTop, bottom: k.offsetTop + k.offsetHeight, items: [k] });
        else { L.items.push(k); L.bottom = Math.max(L.bottom, k.offsetTop + k.offsetHeight); }
      });
      if (lines.length < 2) return;
      var svg = document.createElementNS(SVGNS, 'svg'), d = '';
      svg.setAttribute('class', 'mini-link'); svg.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < lines.length - 1; i++) {
        var a = lines[i].items[lines[i].items.length - 1], b = lines[i + 1].items[0];
        var x1 = a.offsetLeft + a.offsetWidth + 2, y1 = a.offsetTop + a.offsetHeight / 2;
        var x2 = b.offsetLeft - 3, y2 = b.offsetTop + b.offsetHeight / 2;
        var ym = (lines[i].bottom + lines[i + 1].top) / 2, xr = x1 + 10, xl = x2 - 12;
        d += 'M' + x1 + ' ' + y1 + 'H' + xr + 'V' + ym + 'H' + xl + 'V' + y2 + 'H' + x2 + 'M' + (x2 - 6) + ' ' + (y2 - 4) + 'L' + x2 + ' ' + y2 + 'L' + (x2 - 6) + ' ' + (y2 + 4);
      }
      var p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', d); svg.appendChild(p);
      m.appendChild(svg);
    });
  }
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // Petite chaîne fixe (consignes et « À retenir ») : [['source','vent'], ['fleche','mecanique'], ['conv','eolienne'], …]
  function mini(items) {
    return '<div class="mini">' + items.map(function (p) {
      if (p[0] === 'fleche') return fleche(p[1], p[2]);
      if (p[0] === 'fourche') return '<span class="mini-fork">' + p[1].map(function (f) { return fleche(f[0], f[1]); }).join('') + '</span>';
      // Convertisseur à retrouver (Challenge) : un ovale vide avec un « ? »
      if (p[0] === 'cache') return '<span class="mini-p mini-p--conv mini-p--cache"><span class="mini-q">?</span></span>';
      var d = Chaine.REF[p[0] + ':' + p[1]];
      return '<span class="mini-p mini-p--' + p[0] + '">' + ico(p[1], 'mini-p__ico') + '<span>' + (p[2] || (d && d.nom) || p[1]) + '</span></span>';
    }).join('') + '</div>';
  }

  // Question à choix : q = { question, choix, bonne, bravo, faux: [message par choix] | indice }
  function qcm(box, q, onOk) {
    var order = q.melanger === false ? q.choix.map(function (c, i) { return i; }) : shuffle(q.choix.map(function (c, i) { return i; }));
    box.innerHTML = '<div class="qcm"><p class="qcm__q">' + q.question + '</p><div class="qcm__list">' + order.map(function (i, k) {
      return '<button type="button" class="qcm__c" data-c="' + i + '"><b>' + 'ABCDEF'[k] + '</b><span>' + q.choix[i] + '</span></button>';
    }).join('') + '</div><p class="qcm__msg" aria-live="polite"></p></div>';
    var msg = box.querySelector('.qcm__msg'), done = false;
    reserver(msg, [q.bravo || 'Bravo !', q.indice || 'Ce n\'est pas ça : réfléchis encore.'].concat(q.faux || []));
    box.querySelector('.qcm__list').addEventListener('click', function (ev) {
      var b = ev.target.closest('.qcm__c');
      if (!b || done) return;
      var i = +b.dataset.c;
      if (i === q.bonne) {
        done = true;
        b.classList.add('ok');
        box.querySelectorAll('.qcm__c').forEach(function (x) { x.disabled = true; });
        msg.className = 'qcm__msg ok'; msg.innerHTML = q.bravo || 'Bravo !';
        onOk();
      } else {
        bump(b, 'bad');
        msg.className = 'qcm__msg'; msg.innerHTML = (q.faux && q.faux[i]) || q.indice || 'Ce n\'est pas ça : réfléchis encore.';
      }
    });
  }

  // Glisser-déposer (souris et doigt) ; un simple clic « prend » l'élément, un clic sur une cible le pose
  function DnD(root, o) {
    var drag = null, picked = null;
    function targetAt(x, y) {
      var e = document.elementFromPoint(x, y), t = e && e.closest(o.target);
      t = t && root.contains(t) ? t : null;
      // Pointeur hors d'une case : c'est le centre de la pièce glissée qui compte (la pièce est au-dessus de la case)
      if (!t && drag && drag.ghost) {
        var r = drag.ghost.getBoundingClientRect();
        e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        t = e && e.closest(o.target);
        t = t && root.contains(t) ? t : null;
      }
      return t;
    }
    function over(t) { root.querySelectorAll(o.target).forEach(function (x) { x.classList.toggle('is-over', x === t); }); }
    function down(ev) {
      if (ev.button > 0) return;
      var it = ev.target.closest(o.item);
      if (!it || !root.contains(it) || it.classList.contains('is-off')) return;
      ev.preventDefault();
      drag = { it: it, sx: ev.clientX, sy: ev.clientY, moved: false, pid: ev.pointerId, ghost: null };
    }
    function move(ev) {
      if (!drag || ev.pointerId !== drag.pid) return;
      if (!drag.moved && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        var r = drag.it.getBoundingClientRect();
        drag.ghost = drag.it.cloneNode(true);
        drag.ghost.classList.remove('shake', 'pop', 'is-picked', 'is-dragged');
        drag.ghost.classList.add('dnd-ghost');
        drag.ghost.style.width = r.width + 'px'; drag.ghost.style.height = r.height + 'px';
        // la pièce reste tenue à l'endroit où on l'a attrapée (point d'appui, pas la position après les premiers pixels)
        drag.dx = drag.sx - r.left; drag.dy = drag.sy - r.top;
        document.body.appendChild(drag.ghost);
        drag.it.classList.add('is-dragged');
        unpick();
      }
      // légère inclinaison autour du point tenu (dans le même transform : une propriété rotate séparée
      // s'appliquerait après le déplacement et écarterait la pièce du pointeur)
      drag.ghost.style.transformOrigin = drag.dx + 'px ' + drag.dy + 'px';
      drag.ghost.style.transform = 'translate(' + (ev.clientX - drag.dx) + 'px,' + (ev.clientY - drag.dy) + 'px) rotate(-3deg)';
      over(targetAt(ev.clientX, ev.clientY));
    }
    function up(ev) {
      if (!drag || ev.pointerId !== drag.pid) return;
      var d = drag, t = d.moved ? targetAt(ev.clientX, ev.clientY) : null;   // avant de retirer la pièce glissée
      drag = null;
      over(null);
      if (d.moved) {
        d.ghost.remove(); d.it.classList.remove('is-dragged');
        if (t) o.drop(d.it, t);
      } else {
        if (picked === d.it) unpick();
        else { unpick(); picked = d.it; picked.classList.add('is-picked'); }
      }
    }
    function unpick() { if (picked) picked.classList.remove('is-picked'); picked = null; }
    function click(ev) {
      if (!picked) return;
      var t = ev.target.closest(o.target);
      if (t && root.contains(t) && !ev.target.closest(o.item)) { var p = picked; unpick(); o.drop(p, t); }
    }
    root.addEventListener('pointerdown', down);
    root.addEventListener('click', click);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return {
      destroy: function () {
        if (drag && drag.ghost) drag.ghost.remove();
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
      }
    };
  }

  /* ================= Scène du quotidien (leçon 1) ================= */
  var SCENE_QUOTIDIEN =
    '<defs><linearGradient id="sc-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9D3F5"/><stop offset="1" stop-color="#E9F5FD"/></linearGradient></defs>' +
    '<rect width="1000" height="560" fill="url(#sc-ciel)"/>' +
    '<g filter="url(#pastel)">' +
      '<path d="M0 250Q120 170 250 205T500 200T760 190 1000 215V560H0Z" fill="#CFE6C0"/>' +
      '<path d="M0 330Q160 280 330 305T650 300 1000 300V560H0Z" fill="#B5D99F"/>' +
      '<path d="M0 430H1000V560H0Z" fill="#A9D98B"/>' +
      '<path d="M0 478H1000V494H0Z" fill="#E3E6EA"/>' +
      '<path d="M0 494H1000V560H0Z" fill="#C2C8D0"/>' +
      '<g stroke="#FFFFFF" stroke-width="5" stroke-dasharray="34 30"><path d="M0 528H1000"/></g>' +
      // Maison coupée : deux pièces
      '<path d="M520 215H905V478H520Z" fill="#FDF7EC" stroke="#C9A27A" stroke-width="4"/>' +
      '<path d="M708 215V478" stroke="#E7D3B5" stroke-width="8"/>' +
      '<path d="M520 470H905" stroke="#C9A27A" stroke-width="6"/>' +
      '<path d="M498 222L712 112 927 222Z" fill="#F4908A" stroke="#C2423B" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M738 416H858V470H738Z" fill="#E8C49A" stroke="#9A6B3E" stroke-width="3"/>' +
      '<path d="M800 300H880" stroke="#9A6B3E" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M540 470V430" stroke="#C9A27A" stroke-width="0"/>' +
    '</g>';
  var SCENE_POS = {
    soleil: [418, 22, 92], centrale: [70, 155, 100], eolienne: [262, 120, 115], voiture: [70, 440, 110],
    chien: [205, 375, 78], barbecue: [345, 360, 82], lampadaire: [425, 318, 165], four: [548, 360, 92],
    television: [745, 335, 92], pile: [842, 384, 34], chaise: [628, 384, 82], livre: [832, 254, 46], cadre: [590, 240, 64]
  };

  function actScene(host, s, api) {
    host.innerHTML = '<div class="sc"><div class="sc-head"><span class="sc-count"></span><span class="sc-msg" aria-live="polite"></span></div>' +
      '<svg class="sc-svg" viewBox="0 0 1000 560" role="img" aria-label="Scène du quotidien">' + SCENE_QUOTIDIEN + '<g class="sc-items"></g><g class="sc-marks"></g></svg>' +
      '<div class="sc-found"></div></div>';
    var g = host.querySelector('.sc-items'), marks = host.querySelector('.sc-marks');
    var count = host.querySelector('.sc-count'), msg = host.querySelector('.sc-msg'), found = host.querySelector('.sc-found');
    reserver(msg, s.elements.map(function (e) { return e.msg; }));
    // Les étiquettes des éléments trouvés : la place de toutes est prévue dès le départ
    reserver(found, [s.elements.filter(function (e) { return e.energie; }).map(function (e) {
      return '<span class="sc-chip">' + ico(e.icone || e.id, 'sc-chip__ico') + e.nom + '</span>';
    }).join('')]);
    var total = s.elements.filter(function (e) { return e.energie; }).length, ok = {};
    s.elements.forEach(function (e) {
      var p = SCENE_POS[e.id];
      g.insertAdjacentHTML('beforeend', '<g class="sc-item" data-id="' + e.id + '" tabindex="0" role="button" aria-label="' + e.nom + '">' +
        '<rect x="' + p[0] + '" y="' + p[1] + '" width="' + p[2] + '" height="' + p[2] + '" fill="transparent"/>' +
        '<svg x="' + p[0] + '" y="' + p[1] + '" width="' + p[2] + '" height="' + p[2] + '" viewBox="0 0 64 64"><g filter="url(#pastel)">' + ICONE(e.icone || e.id) + '</g></svg></g>');
    });
    function upd() { count.innerHTML = '<b>' + Object.keys(ok).length + '</b> / ' + total + ' trouvés'; }
    function hit(id) {
      var e = s.elements.filter(function (x) { return x.id === id; })[0];
      if (!e) return;
      if (!e.energie) { msg.className = 'sc-msg no'; msg.textContent = e.msg; return; }
      if (ok[id]) return;
      ok[id] = true;
      var p = SCENE_POS[id], cx = p[0] + p[2] / 2, cy = p[1] + p[2] / 2, r = p[2] * .62;
      marks.insertAdjacentHTML('beforeend', '<ellipse class="sc-ring" cx="' + cx + '" cy="' + cy + '" rx="' + r + '" ry="' + r * .92 + '" fill="none" stroke="#E2453B" stroke-width="4" stroke-dasharray="6 4" filter="url(#pastel)"/>');
      found.insertAdjacentHTML('beforeend', '<span class="sc-chip">' + ico(e.icone || id, 'sc-chip__ico') + e.nom + '</span>');
      msg.className = 'sc-msg yes'; msg.textContent = e.msg || 'Oui !';
      upd();
      if (Object.keys(ok).length === total) api.reussi();
    }
    g.addEventListener('click', function (ev) { var it = ev.target.closest('.sc-item'); if (it) hit(it.dataset.id); });
    g.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { var it = ev.target.closest('.sc-item'); if (it) { ev.preventDefault(); hit(it.dataset.id); } } });
    upd();
    return {};
  }

  /* ================= Tri dans des bacs ================= */
  function actTri(host, s, api) {
    var cols = s.bacs.length > 3 ? 3 : s.bacs.length;
    host.innerHTML = '<div class="tri' + (s.multi ? ' tri--multi' : '') + '">' +
      (s.rappel ? '<div class="tri-rappel">' + s.rappel + '</div>' : '') +
      '<div class="tri-tray"></div><p class="tri-msg" aria-live="polite"></p>' +
      '<div class="tri-bacs" style="--cols:' + cols + '"></div><p class="tri-count"></p></div>';
    var tray = host.querySelector('.tri-tray'), bacs = host.querySelector('.tri-bacs');
    var msg = host.querySelector('.tri-msg'), count = host.querySelector('.tri-count');
    var textes = [s.faux || 'Pas tout à fait… réfléchis encore.', 'Oui !'];
    s.items.forEach(function (it) {
      Object.keys(it.non || {}).forEach(function (k) { textes.push(it.non[k]); });
      Object.keys(it.oui || {}).forEach(function (k) { textes.push(it.oui[k]); });
      if (it.bravo) textes.push(it.bravo);
    });
    reserver(msg, textes);
    function chipHtml(it) {
      return '<span class="tri-chip" data-id="' + it.id + '">' + ico(it.icone || it.id, 'tri-chip__ico') + '<span class="tri-chip__nom">' + it.nom + '</span></span>';
    }
    // Les familles se partagent la hauteur de l'écran (rien à faire défiler). Si leurs cases sont trop petites pour
    // montrer le nom de tous les éléments qu'elles pourront recevoir, on n'y montre que les icônes, dès le départ.
    var triRoot = host.querySelector('.tri');
    function placeBacs() {
      var corps = [].slice.call(bacs.querySelectorAll('.tri-bac__body'));
      triRoot.classList.remove('tri--compact');
      var trop = corps.some(function (c) {
        var b = c.parentNode.dataset.bac, m = c.cloneNode(false);
        m.style.cssText = 'position:absolute;left:-9999px;visibility:hidden;min-height:0;height:auto;flex:none;width:' + c.clientWidth + 'px';
        c.parentNode.appendChild(m);
        m.innerHTML = s.items.filter(function (it) { return it.ok.indexOf(b) >= 0; }).map(chipHtml).join('');
        var h = m.offsetHeight;
        m.remove();
        return h > c.clientHeight + 1;
      });
      triRoot.classList.toggle('tri--compact', trop);
    }
    MESURES.push(placeBacs);
    var placed = {};
    shuffle(s.items).forEach(function (it) {
      tray.insertAdjacentHTML('beforeend', '<div class="tri-card" data-id="' + it.id + '">' + ico(it.icone || it.id, 'tri-card__ico') + '<span>' + it.nom + '</span><i class="tri-card__n"></i></div>');
    });
    s.bacs.forEach(function (b) {
      var c = b.couleur || {};
      bacs.insertAdjacentHTML('beforeend', '<div class="tri-bac" data-bac="' + b.id + '" style="--f:' + (c.fill || '#E6EEF5') + ';--s:' + (c.stroke || '#7D8EA0') + ';--i:' + (c.ink || '#23344A') + '">' +
        '<div class="tri-bac__head"><b>' + b.nom + '</b>' + (b.desc ? '<small>' + b.desc + '</small>' : '') + '</div><div class="tri-bac__body"></div></div>');
    });
    placeBacs();
    function item(id) { return s.items.filter(function (x) { return x.id === id; })[0]; }
    function upd() {
      var n = Object.keys(placed).length;
      count.textContent = n + ' / ' + s.items.length + ' classés';
      if (n === s.items.length) api.reussi();
    }
    function chip(it, bacEl) {
      bacEl.querySelector('.tri-bac__body').insertAdjacentHTML('beforeend', '<span class="tri-chip" data-id="' + it.id + '" title="' + it.nom + (s.multi ? ' (toucher pour retirer)' : '') + '">' + ico(it.icone || it.id, 'tri-chip__ico') + '<span class="tri-chip__nom">' + it.nom + '</span></span>');
    }
    function drop(card, bacEl) {
      var it = item(card.dataset.id), b = bacEl.dataset.bac;
      if (bacEl.querySelector('.tri-chip[data-id="' + it.id + '"]')) return;
      if (it.ok.indexOf(b) < 0) {
        bump(card, 'shake'); bump(bacEl, 'shake');
        msg.className = 'tri-msg no';
        msg.innerHTML = (it.non && it.non[b]) || s.faux || 'Pas tout à fait… réfléchis encore.';
        return;
      }
      chip(it, bacEl);
      bump(bacEl, 'pop');
      msg.className = 'tri-msg yes';
      msg.innerHTML = (it.oui && it.oui[b]) || it.bravo || 'Oui !';
      placed[it.id] = (placed[it.id] || 0) + 1;
      if (s.multi) {
        card.classList.add('is-placed');
        card.querySelector('.tri-card__n').textContent = placed[it.id] > 1 ? '×' + placed[it.id] : '✓';
      } else card.classList.add('is-off', 'is-gone');
      upd();
    }
    var dnd = DnD(host.querySelector('.tri'), { item: '.tri-card', target: '.tri-bac', drop: drop });
    // Multi : un clic sur une étiquette rangée la retire
    if (s.multi) bacs.addEventListener('click', function (ev) {
      var c = ev.target.closest('.tri-chip');
      if (!c) return;
      var id = c.dataset.id; c.remove();
      placed[id]--; if (!placed[id]) delete placed[id];
      var card = tray.querySelector('[data-id="' + id + '"]');
      card.classList.toggle('is-placed', !!placed[id]);
      card.querySelector('.tri-card__n').textContent = placed[id] > 1 ? '×' + placed[id] : placed[id] ? '✓' : '';
      upd();
    });
    upd();
    return { destroy: dnd.destroy };
  }

  /* ================= Labo des chaînes (guidé) ================= */
  // Jetons d'un chemin : 'source:vent', 'fleche:mecanique', 'conv:eolienne'
  function tok(t) { return t.kind + ':' + t.ref; }
  function match(t, p) {
    if (typeof p === 'function') return p(t);
    if (Array.isArray(p)) return p.some(function (x) { return match(t, x); });
    var a = p.split(':');
    return t.kind === a[0] && (a[1] === '*' || t.ref === a[1]);
  }
  // Un chemin contient-il la suite de jetons « motif », toutes pièces vertes et bien reliées ?
  function contient(path, motif, depuisRacine) {
    for (var i = 0; i + motif.length <= path.length; i++) {
      if (depuisRacine && i > 0) break;
      var ok = true;
      for (var j = 0; j < motif.length && ok; j++) {
        var t = path[i + j];
        ok = match(t, motif[j]) && t.ok && t.link;
      }
      if (ok) return true;
    }
    return false;
  }
  function has(paths, motif, depuisRacine) { return paths.some(function (p) { return contient(p, motif, depuisRacine); }); }
  // Chemins partant d'une source donnée et menant, par des pièces vertes, à la suite « fin »
  function relie(paths, source, fin) {
    return paths.filter(function (p) {
      if (!p.length || !match(p[0], source)) return false;
      for (var i = 0; i + fin.length <= p.length; i++) {
        var ok = true;
        for (var j = 0; j < i + fin.length && ok; j++) ok = p[j].ok && p[j].link;
        for (var k = 0; k < fin.length && ok; k++) ok = match(p[i + k], fin[k]);
        if (ok) return true;
      }
      return false;
    });
  }

  function actChaine(host, s, api) {
    host.innerHTML = '<div class="lc-chaine"><div class="ch-host"></div>' +
      (s.progres ? '<p class="lc-chaine__prog" aria-live="polite"></p>' : '') + '</div>';
    var prog = host.querySelector('.lc-chaine__prog'), lab;
    function check() {
      var p = lab.paths(), ok = false;
      try { ok = s.verifier(p); } catch (e) { ok = false; }
      if (prog) { try { prog.innerHTML = s.progres(p); } catch (e) { /* rien */ } }
      if (ok) api.reussi();
    }
    lab = Chaine.create(host.querySelector('.ch-host'), {
      sources: s.sources, convs: s.convs, formes: s.formes, preset: s.preset, room: s.place || 0, maxZoom: s.zoom || 1,
      hint: s.indice, onChange: function () { setTimeout(check, 0); }
    });
    lab.open();
    check();
    return { destroy: function () { lab.destroy(); } };
  }

  /* ================= Convertisseur : ce qui entre, ce qui sort (leçon 3) ================= */
  var EFFETS = {
    lumineuse: '<g class="fx fx--lum"><circle r="78" fill="#FFE58A" opacity=".35"/><g stroke="#F2C24E" stroke-width="5" stroke-linecap="round"><path d="M0-92v-16M0 92v16M-92 0h-16M92 0h16M-65-65l-11-11M65 65l11 11M-65 65l-11 11M65-65l11-11"/></g></g>',
    thermique: '<g class="fx fx--th" fill="none" stroke="#E2453B" stroke-width="4" stroke-linecap="round"><path d="M-30-78q8-8 0-16t0-16"/><path d="M0-84q8-8 0-16t0-16"/><path d="M30-78q8-8 0-16t0-16"/></g>',
    mecanique: '<g class="fx fx--meca" fill="none" stroke="#3F86C8" stroke-width="4.5" stroke-linecap="round"><path d="M-84-20a86 86 0 0 1 22-48M84 20a86 86 0 0 1-22 48"/><path d="M-70-66l8-2-1 9M70 66l-8 2 1-9"/></g>',
    // Éclairs
    electrique: '<g class="fx fx--ele" fill="#8EA4E6" stroke="#2E4690" stroke-width="2.4" stroke-linejoin="round">' +
      [[-104, -58, -18], [108, -52, 16], [-120, 6, -8], [122, 14, 10]].map(function (b) {
        return '<path transform="translate(' + b[0] + ' ' + b[1] + ') rotate(' + b[2] + ')" d="M4-17L-9 2h8l-5 15L11-5H3l6-12z"/>';
      }).join('') + '</g>',
    chimique: '<g class="fx fx--chi" fill="#DABDED" stroke="#9463BA" stroke-width="2"><circle cx="-40" cy="-80" r="7"/><circle cx="-24" cy="-96" r="5"/><circle cx="36" cy="-86" r="6"/></g>'
  };
  var CV_W = 136;
  function actConvertisseur(host, s, api) {
    var c = Chaine.REF['conv:' + s.conv], on = false, slots = { in: null, out: [] };
    host.innerHTML = '<div class="cv">' +
      '<div class="cv-row">' +
        '<div class="cv-slot cv-slot--in" data-slot="in"><span class="cv-slot__l">Énergie consommée</span><div class="cv-slot__box"></div></div>' +
        '<div class="cv-dev"><svg class="cv-fx" viewBox="-120 -120 240 240" aria-hidden="true"></svg>' +
          '<div class="cv-oval">' + ico(s.conv, 'cv-oval__ico') + '<b>' + c.nom + '</b></div>' +
          '<button type="button" class="cv-switch" aria-pressed="false"><i></i><span>Allumer</span></button></div>' +
        '<div class="cv-outs">' + s.produit.map(function (f, i) {
          return '<div class="cv-slot cv-slot--out" data-slot="out' + i + '"><span class="cv-slot__l">Énergie produite</span><div class="cv-slot__box"></div></div>';
        }).join('') + '</div>' +
      '</div><p class="cv-msg" aria-live="polite">Allume d\'abord l\'appareil pour observer ce qu\'il fait.</p>' +
      '<div class="cv-pal">' + ORDRE.map(function (f) { return '<div class="cv-arrow" data-f="' + f + '" style="color:' + F[f].ink + '">' + arrowSvg(f, CV_W) + '<span>' + F[f].abr + '</span></div>'; }).join('') + '</div></div>';
    var root = host.querySelector('.cv'), fx = host.querySelector('.cv-fx'), msg = host.querySelector('.cv-msg'), sw = host.querySelector('.cv-switch');
    reserver(msg, ['Allume d\'abord l\'appareil pour observer ce qu\'il fait.', 'Observe bien, puis glisse les bonnes flèches dans les cases.',
      s.indiceIn || 'Ce n\'est pas l\'énergie que consomme cet appareil.', s.indiceOut || 'Ce n\'est pas ce que produit cet appareil.',
      'Cette énergie est déjà placée.', 'Oui ! Continue.', s.bravo || 'Bravo !']);
    sw.addEventListener('click', function () {
      on = !on;
      sw.setAttribute('aria-pressed', on); sw.querySelector('span').textContent = on ? 'Éteindre' : 'Allumer';
      root.classList.toggle('is-on', on);
      fx.innerHTML = on ? c.out.map(function (f) { return EFFETS[f] || ''; }).join('') : '';
      if (on && !slots.in) { msg.className = 'cv-msg'; msg.textContent = 'Observe bien, puis glisse les bonnes flèches dans les cases.'; }
    });
    function put(slotEl, f) {
      slotEl.querySelector('.cv-slot__box').innerHTML = '<span class="cv-put" style="color:' + F[f].ink + '">' + arrowSvg(f, CV_W) + '<span>' + F[f].abr + '</span></span>';
      slotEl.classList.add('is-full'); bump(slotEl, 'pop');
    }
    function drop(a, slotEl) {
      var f = a.dataset.f, k = slotEl.dataset.slot;
      if (!on) { msg.className = 'cv-msg no'; msg.textContent = 'Allume d\'abord l\'appareil pour observer ce qu\'il fait.'; bump(sw, 'shake'); return; }
      if (slotEl.classList.contains('is-full')) return;
      if (k === 'in') {
        if (f !== c.in) { bump(slotEl, 'shake'); msg.className = 'cv-msg no'; msg.innerHTML = s.indiceIn || 'Ce n\'est pas l\'énergie que consomme cet appareil.'; return; }
        slots.in = f; put(slotEl, f);
      } else {
        var ok = s.produit.indexOf(f) >= 0 || (s.tolere || []).indexOf(f) >= 0;
        if (!ok || slots.out.indexOf(f) >= 0) { bump(slotEl, 'shake'); msg.className = 'cv-msg no'; msg.innerHTML = slots.out.indexOf(f) >= 0 ? 'Cette énergie est déjà placée.' : (s.indiceOut || 'Ce n\'est pas ce que produit cet appareil.'); return; }
        slots.out.push(f); put(slotEl, f);
      }
      var fini = slots.in && s.produit.every(function (x) { return slots.out.indexOf(x) >= 0; });
      msg.className = 'cv-msg yes';
      msg.innerHTML = fini ? (s.bravo || 'Bravo !') : 'Oui ! Continue.';
      if (fini) api.reussi();
    }
    var dnd = DnD(root, { item: '.cv-arrow', target: '.cv-slot', drop: drop });
    return { destroy: dnd.destroy };
  }

  /* ================= Question seule, avec une illustration ================= */
  // Illustrations possibles au-dessus d'une question (aucune pour l'instant)
  var ILLUS = {};
  function actQcm(host, s, api) {
    host.innerHTML = '<div class="qx">' + (s.illus ? '<div class="qx-illus"></div>' : '') + '<div class="qx-q"' + (s.illus ? ' hidden' : '') + '></div></div>';
    var qbox = host.querySelector('.qx-q'), ill = null;
    function ask() { qbox.hidden = false; qcm(qbox, s, function () { api.reussi(); }); }
    if (s.illus) ill = ILLUS[s.illus](host.querySelector('.qx-illus'), function () { if (qbox.hidden) ask(); });
    else ask();
    return { destroy: function () { if (ill) ill.destroy(); } };
  }

  /* ================= Énergie cinétique : les balles et la cible (leçon 5) ================= */
  var BALLES = [
    { id: 'pingpong', nom: 'Balle de ping-pong', m: 0.0025, r: 7, fill: '#FFFFFF', stroke: '#B9C3CF' },
    { id: 'tennis', nom: 'Balle de tennis', m: 0.06, r: 10, fill: '#D7EB5A', stroke: '#93A82B' },
    { id: 'basket', nom: 'Balle de basket', m: 0.6, r: 17, fill: '#F7A35C', stroke: '#B5652A' },
    { id: 'medecine', nom: 'Médecine-ball', m: 1.2, r: 19, fill: '#A86A5A', stroke: '#6E3F33' }
  ];
  var VITESSES = [{ id: 3, nom: 'Faible', v: 3 }, { id: 6, nom: 'Forte', v: 6 }];
  function balleSvg(b) {
    var deco = b.id === 'basket' ? '<path d="M-17 0h34M0-17v34M-12-12q8 12 0 24M12-12q-8 12 0 24" fill="none" stroke="#8A4A1E" stroke-width="1.6"/>' :
      b.id === 'tennis' ? '<path d="M-9-4q9 5 18 0M-9 5q9-5 18 0" fill="none" stroke="#fff" stroke-width="1.8"/>' :
      b.id === 'medecine' ? '<path d="M-19 0h38" stroke="#6E3F33" stroke-width="2"/><circle r="5" fill="#E2B99A"/>' : '';
    return '<circle r="' + b.r + '" fill="' + b.fill + '" stroke="' + b.stroke + '" stroke-width="2.2"/>' + deco +
      '<path d="M' + (-b.r * .5) + ' ' + (-b.r * .45) + 'q' + (b.r * .3) + ' ' + (-b.r * .3) + ' ' + (b.r * .7) + ' ' + (-b.r * .3) + '" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>';
  }
  function actBalles(host, s, api) {
    var PXM = 200, X0 = 330, FLOOR = 240, K = 9; // la cible glisse d'1 m pour 9 J reçus
    var ticks = '';
    for (var d = 0; d <= 3; d += 0.5) ticks += '<path d="M' + (X0 + d * PXM) + ' ' + (FLOOR + 6) + 'v' + (d % 1 ? 8 : 14) + '"/>' + (d % 1 ? '' : '<text x="' + (X0 + d * PXM) + '" y="' + (FLOOR + 36) + '" text-anchor="middle">' + d + ' m</text>');
    host.innerHTML = '<div class="bl">' +
      '<svg class="bl-svg" viewBox="0 0 1000 290" role="img" aria-label="Lancer de balle sur une cible">' +
        '<rect width="1000" height="290" fill="#F7FAFD"/>' +
        (s.mode === 'record' ? '<rect x="' + (X0 + 2 * PXM) + '" y="' + (FLOOR - 90) + '" width="' + PXM + '" height="90" fill="#A8DC8E" opacity=".35"/><text class="bl-zone" x="' + (X0 + 2.5 * PXM) + '" y="' + (FLOOR - 98) + '" text-anchor="middle">Zone à atteindre</text>' : '') +
        '<g filter="url(#pastel)"><path d="M0 ' + FLOOR + 'H1000V290H0z" fill="#E8D3B0"/>' +
        '<path d="M20 ' + FLOOR + 'v-50h50l20 20v30z" fill="#C3D3E3" stroke="#6F8AA6" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M70 ' + (FLOOR - 30) + 'h22" stroke="#6F8AA6" stroke-width="5" stroke-linecap="round"/></g>' +
        '<text class="bl-lab" x="55" y="' + (FLOOR - 58) + '" text-anchor="middle">lanceur</text>' +
        '<g class="bl-ticks" stroke="#8A6A4A" stroke-width="2" fill="#6E5236">' + ticks + '</g>' +
        '<g class="bl-cible">' + imagePastel('<rect x="0" y="' + (FLOOR - 62) + '" width="70" height="62" rx="4" fill="#D9AE7E" stroke="#8A5E36" stroke-width="3"/>' +
          '<path d="M4 ' + (FLOOR - 58) + 'l62 54M66 ' + (FLOOR - 58) + 'l-62 54" stroke="#8A5E36" stroke-width="3"/>', -6, FLOOR - 68, 82, 74) +
          '<text class="bl-lab" x="35" y="' + (FLOOR - 70) + '" text-anchor="middle">cible</text></g>' +
        '<g class="bl-ball"></g>' +
        '<text class="bl-d" x="' + X0 + '" y="' + (FLOOR - 130) + '"></text>' +
      '</svg>' +
      '<div class="bl-ctl">' +
        '<div class="cs-set"><span class="cs-set__l">Balle</span><div class="cs-chips bl-b">' + BALLES.map(function (b, i) {
          return '<button type="button" class="cs-chip" data-b="' + b.id + '" aria-pressed="' + (i === 2) + '">' + b.nom + ' <small>' + (b.m < 1 ? num(b.m * 1000, b.m < 0.01 ? 1 : 0) + ' g' : num(b.m * 1000, 0) + ' g') + '</small></button>';
        }).join('') + '</div></div>' +
        '<div class="cs-set"><span class="cs-set__l">Vitesse de lancer</span><div class="cs-chips bl-v">' + VITESSES.map(function (v, i) {
          return '<button type="button" class="cs-chip" data-v="' + v.v + '" aria-pressed="' + (i === 0) + '">' + v.nom + ' <small>' + v.v + ' m/s</small></button>';
        }).join('') + '</div></div>' +
        '<button type="button" class="cs-btn cs-btn--go bl-go">Lancer</button>' +
      '</div>' +
      '<div class="bl-bottom"><table class="bl-tab"><thead><tr><th>Balle</th><th>Masse</th><th>Vitesse</th><th>Distance parcourue par la cible</th></tr></thead><tbody></tbody></table>' +
      '<div class="bl-q' + (s.question ? ' is-wait' : '') + '"></div></div></div>';
    var ball = host.querySelector('.bl-ball'), cible = host.querySelector('.bl-cible'), dtxt = host.querySelector('.bl-d');
    var tbody = host.querySelector('.bl-tab tbody'), qbox = host.querySelector('.bl-q'), go = host.querySelector('.bl-go');
    var cur = { b: 'basket', v: 3 }, res = [], busy = false, raf = 0, asked = false;
    function B(id) { return BALLES.filter(function (b) { return b.id === id; })[0]; }
    function placeBall(b, x) { ball.innerHTML = '<g transform="translate(' + x + ' ' + (FLOOR - b.r) + ')">' + balleSvg(b) + '</g>'; }
    function placeCible(d) { cible.setAttribute('transform', 'translate(' + (X0 + d * PXM) + ' 0)'); }
    placeBall(B(cur.b), 110); placeCible(0);
    tbody.innerHTML = lignesTab();
    if (s.question) qcm(qbox, s.question, function () { api.reussi(); });
    host.querySelector('.bl-ctl').addEventListener('click', function (ev) {
      var c = ev.target.closest('.cs-chip');
      if (c && !busy) {
        var grp = c.parentNode;
        grp.querySelectorAll('.cs-chip').forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        if (c.dataset.b) { cur.b = c.dataset.b; placeBall(B(cur.b), 110); }
        if (c.dataset.v) cur.v = +c.dataset.v;
        placeCible(0); dtxt.textContent = '';
      }
      if (ev.target.closest('.bl-go') && !busy) lancer();
    });
    function lancer() {
      busy = true; go.disabled = true;
      var b = B(cur.b), v = cur.v, Ec = 0.5 * b.m * v * v, d = Ec / K;
      var xHit = X0 - b.r, x1 = 110, t1 = (xHit - x1) / (v * PXM * 0.28) * 1000, t2 = 600 + d * 700;
      var t0 = performance.now();
      placeCible(0); dtxt.textContent = '';
      (function frame(now) {
        var t = now - t0;
        if (t < t1) { placeBall(b, x1 + (xHit - x1) * t / t1); }
        else {
          var k = Math.min(1, (t - t1) / t2), e = 1 - Math.pow(1 - k, 2.4);
          placeCible(d * e);
          placeBall(b, xHit - Math.min(18, d * 30) * Math.min(1, k * 3));
          dtxt.setAttribute('x', X0 + d * PXM * e + 35);
          dtxt.textContent = num(d * e * 100, 0) + ' cm';
          if (k >= 1) { fin(b, v, d); return; }
        }
        raf = requestAnimationFrame(frame);
      })(t0);
    }
    function fin(b, v, d) {
      busy = false; go.disabled = false;
      dtxt.textContent = d < 0.01 ? num(d * 1000, 0) + ' mm' : num(d * 100, 0) + ' cm';
      res.unshift({ b: b, v: v, d: d });
      tbody.innerHTML = lignesTab();
      verifier();
    }
    // Le tableau garde toujours 4 lignes (les 4 derniers lancers) : il ne grandit pas
    function lignesTab() {
      var rows = res.slice(0, 4).map(function (r) {
        return '<tr><td>' + r.b.nom + '</td><td>' + num(r.b.m * 1000, r.b.m < 0.01 ? 1 : 0) + ' g</td><td>' + (r.v === 3 ? 'Faible' : 'Forte') + ' (' + r.v + ' m/s)</td><td><b>' +
          (r.d < 0.01 ? num(r.d * 1000, 0) + ' mm' : num(r.d * 100, 0) + ' cm') + '</b></td></tr>';
      });
      while (rows.length < 4) rows.push('<tr class="is-empty"><td>&nbsp;</td><td></td><td></td><td></td></tr>');
      return rows.join('');
    }
    function a(bid, v) { return res.some(function (r) { return r.b.id === bid && (v == null || r.v === v); }); }
    function verifier() {
      if (api.phase() !== 'doing' || asked) return;
      if (s.mode === 'record') { if (res[0].d >= 2) { asked = true; api.reussi(); } return; }
      var pret = false;
      if (s.mode === 'masse') pret = VITESSES.some(function (v) { return a('basket', v.v) && a('medecine', v.v); });
      if (s.mode === 'vitesse') pret = BALLES.some(function (b) { return a(b.id, 3) && a(b.id, 6); });
      if (!pret) return;
      asked = true; qbox.classList.remove('is-wait');
    }
    return { destroy: function () { cancelAnimationFrame(raf); }, start: function () { if (res.length) verifier(); } };
  }

  /* ================= Énergie potentielle de pesanteur : quel pied aura le plus mal ? (leçon 6) ================= */
  var OBJ_PIED = {
    boule: { nom: 'Boule de pétanque', m: 0.7, r: 16, svg: '<circle r="16" fill="#B9C3CF" stroke="#5E6B7A" stroke-width="2.4"/><path d="M-15-3h30M-15 4h30" stroke="#7D8896" stroke-width="1.6"/><path d="M-8-10q4-4 10-4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>' },
    tennis: { nom: 'Balle de tennis', m: 0.06, r: 11, svg: '<circle r="11" fill="#D7EB5A" stroke="#93A82B" stroke-width="2.2"/><path d="M-10-4q10 5 20 0M-10 5q10-5 20 0" fill="none" stroke="#fff" stroke-width="1.8"/>' }
  };
  var CAS = {
    masse: { a: { o: 'boule', h: 1, g: 10 }, b: { o: 'tennis', h: 1, g: 10 }, bonne: 'a',
      explication: 'La boule de pétanque est bien plus lourde que la balle de tennis : à la même hauteur, plus la <b>masse m</b> est grande, plus l\'énergie potentielle de pesanteur est grande… et plus le pied a mal !' },
    hauteur: { a: { o: 'boule', h: 0.05, g: 10 }, b: { o: 'boule', h: 1.2, g: 10 }, bonne: 'b',
      explication: 'C\'est la même boule, mais lâchée de bien plus haut : plus la <b>hauteur h</b> est grande, plus l\'énergie potentielle de pesanteur est grande.' },
    gravite: { a: { o: 'boule', h: 1, g: 10, astre: 'Terre' }, b: { o: 'boule', h: 1, g: 1.6, astre: 'Lune' }, bonne: 'a',
      explication: 'Sur la Lune, la boule tombe bien moins vite : la Lune attire les objets moins fort que la Terre. Cette attraction se mesure avec <b>g, l\'intensité de la pesanteur</b>, en newtons par kilogramme (N/kg). Plus g est grande, plus l\'énergie potentielle de pesanteur est grande.' }
  };
  var PIED = '<path d="M60 316c-4-22 4-46 6-66l30-2c2 18 4 38 22 46 16 6 44 6 58 14 8 5 6 12-4 12H66c-4 0-6-2-6-4z" fill="#F1C8A6" stroke="#B9875E" stroke-width="3" stroke-linejoin="round"/>' +
    '<g fill="#F1C8A6" stroke="#B9875E" stroke-width="2.4"><circle cx="186" cy="312" r="7"/><circle cx="172" cy="307" r="6"/><circle cx="160" cy="304" r="5.5"/></g>' +
    '<path d="M74 268q4 8 14 10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>';
  var BOTTE = '<path d="M58 318V246h40v40q36 0 74 14 12 5 12 14v4z" fill="#ECEFF3" stroke="#7D8896" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M58 300h126" stroke="#9AA6B4" stroke-width="4"/><path d="M58 258h40" stroke="#F4908A" stroke-width="5"/>';

  function actPieds(host, s, api) {
    var cas = CAS[s.cas], SC = 200, GROUND = 320, busy = false, raf = 0, answered = false;
    var trouvees = {};
    (api.lecon.etapes || []).forEach(function (e, i) { if (e.lettre && api.faites()[i]) trouvees[e.lettre] = true; });
    function lettre(l) { return '<span class="pf-l' + (trouvees[l] ? ' is-on' : '') + '" data-l="' + l + '">' + (trouvees[l] ? l : '?') + '</span>'; }
    function panneau(k, c) {
      var o = OBJ_PIED[c.o], lune = c.astre === 'Lune', top = GROUND - 30 - c.h * SC - o.r;
      return '<div class="pf-p" data-k="' + k + '"><p class="pf-t"><b>' + k.toUpperCase() + '</b> ' + o.nom + ' · ' + num(o.m * 1000, 0) + ' g · ' +
        (c.h < 1 ? num(c.h * 100, 0) + ' cm' : num(c.h, 1) + ' m') + (c.astre ? ' · sur la ' + c.astre.replace('Terre', 'Terre') : '') + '</p>' +
        '<svg class="pf-svg' + (lune ? ' pf-svg--lune' : '') + '" viewBox="0 0 300 360" role="img" aria-label="Pied ' + k.toUpperCase() + '">' +
        (lune ? '<rect width="300" height="360" fill="#141B3A"/><g fill="#fff" opacity=".8"><circle cx="40" cy="40" r="1.4"/><circle cx="250" cy="70" r="1.2"/><circle cx="200" cy="24" r="1.5"/><circle cx="90" cy="110" r="1"/></g><circle cx="250" cy="40" r="16" fill="#7FB5E8"/>'
          : '<rect width="300" height="360" fill="#EAF5FD"/>') +
        '<path d="M0 ' + GROUND + 'H300V360H0z" fill="' + (lune ? '#9AA0A8' : '#A9D98B') + '"/>' +
        '<g class="pf-foot" filter="url(#pastel)">' + (lune ? BOTTE : PIED) + '</g>' +
        '<g class="pf-h" stroke="' + (lune ? '#C9D2E6' : '#52627A') + '" fill="' + (lune ? '#C9D2E6' : '#52627A') + '"><path d="M250 ' + (GROUND - 22) + 'V' + (top + o.r) + '" stroke-width="2" stroke-dasharray="5 4"/>' +
          '<text x="258" y="' + ((GROUND - 22 + top + o.r) / 2 + 5) + '">h</text></g>' +
        '<g class="pf-obj" transform="translate(150 ' + top + ')">' + o.svg + '</g>' +
        '<g class="pf-boom" opacity="0" transform="translate(150 ' + (GROUND - 34) + ')"><path d="M0-30l6 16 17-6-10 14 15 9-18 1 2 18-12-13-12 13 2-18-18-1 15-9-10-14 17 6z" fill="#FFE58A" stroke="#E2603A" stroke-width="2.4" stroke-linejoin="round"/></g>' +
        '<text class="pf-aie" x="150" y="150" text-anchor="middle" opacity="0">Aïe !</text>' +
        '</svg><div class="pf-gauge"><span>Douleur</span><i><b></b></i></div></div>';
    }
    host.innerHTML = '<div class="pf"><div class="pf-formule">E<sub>pp</sub> = ' + lettre('m') + ' × ' + lettre('g') + ' × ' + lettre('h') + '</div>' +
      '<div class="pf-row">' + panneau('a', cas.a) + panneau('b', cas.b) + '</div>' +
      '<div class="pf-q"><p class="qcm__q">Quel pied aura le plus mal ?</p><div class="pf-btns">' +
        '<button type="button" class="qcm__c" data-r="a"><b>A</b><span>Le pied A</span></button>' +
        '<button type="button" class="qcm__c" data-r="b"><b>B</b><span>Le pied B</span></button>' +
        '<button type="button" class="qcm__c" data-r="=">=<span>Autant l\'un que l\'autre</span></button></div>' +
        '<p class="qcm__msg" aria-live="polite"></p></div></div>';
    var msg = host.querySelector('.pf-q .qcm__msg');
    reserver(msg, ['Regarde bien…', 'Bien vu ! ' + cas.explication,
      'Ce n\'est pas ça. ' + cas.explication + ' <button type="button" class="lc-btn lc-btn--small pf-retry">Revoir la question</button>']);
    var Epp = { a: OBJ_PIED[cas.a.o].m * cas.a.g * cas.a.h, b: OBJ_PIED[cas.b.o].m * cas.b.g * cas.b.h };
    var maxE = Math.max(Epp.a, Epp.b);
    function reset() {
      ['a', 'b'].forEach(function (k) {
        var p = host.querySelector('.pf-p[data-k="' + k + '"]'), c = cas[k], o = OBJ_PIED[c.o];
        p.querySelector('.pf-obj').setAttribute('transform', 'translate(150 ' + (GROUND - 30 - c.h * SC - o.r) + ')');
        p.querySelector('.pf-boom').setAttribute('opacity', 0);
        p.querySelector('.pf-aie').setAttribute('opacity', 0);
        p.querySelector('.pf-foot').setAttribute('transform', '');
        p.querySelector('.pf-gauge b').style.width = '0%';
      });
    }
    function animate(done) {
      busy = true;
      var t0 = performance.now(), parts = ['a', 'b'].map(function (k) {
        var c = cas[k], o = OBJ_PIED[c.o], y0 = GROUND - 30 - c.h * SC - o.r, y1 = GROUND - 30 - o.r;
        return { k: k, y0: y0, y1: y1, T: Math.sqrt(2 * c.h / c.g) * 2600, hit: false, p: host.querySelector('.pf-p[data-k="' + k + '"]') };
      });
      (function frame(now) {
        var t = now - t0, all = true;
        parts.forEach(function (q) {
          var k = Math.min(1, t / q.T);
          q.p.querySelector('.pf-obj').setAttribute('transform', 'translate(150 ' + (q.y0 + (q.y1 - q.y0) * k * k).toFixed(1) + ')');
          if (k >= 1 && !q.hit) {
            q.hit = true;
            var e = Epp[q.k] / maxE;
            q.p.querySelector('.pf-boom').setAttribute('opacity', Math.max(.25, e));
            q.p.querySelector('.pf-boom').setAttribute('transform', 'translate(150 ' + (GROUND - 34) + ') scale(' + (.5 + e) + ')');
            var aie = q.p.querySelector('.pf-aie');
            aie.setAttribute('opacity', 1); aie.style.fontSize = (18 + 34 * e) + 'px';
            aie.textContent = e > .5 ? 'AÏE !' : e > .15 ? 'Aïe' : 'aïe';
            q.p.querySelector('.pf-foot').setAttribute('transform', 'translate(0 ' + (4 * e) + ')');
            q.p.querySelector('.pf-gauge b').style.width = (Math.max(.04, e) * 100).toFixed(0) + '%';
          }
          if (k < 1) all = false;
        });
        if (!all || t < Math.max(parts[0].T, parts[1].T) + 500) raf = requestAnimationFrame(frame);
        else { busy = false; done(); }
      })(t0);
    }
    host.querySelector('.pf-btns').addEventListener('click', function (ev) {
      var b = ev.target.closest('.qcm__c');
      if (!b || busy || answered) return;
      var r = b.dataset.r;
      host.querySelectorAll('.pf-btns .qcm__c').forEach(function (x) { x.disabled = true; });
      b.classList.add('is-chosen');
      reset();
      msg.className = 'qcm__msg'; msg.textContent = 'Regarde bien…';
      animate(function () {
        if (r === cas.bonne) {
          answered = true;
          b.classList.add('ok');
          msg.className = 'qcm__msg ok'; msg.innerHTML = 'Bien vu ! ' + cas.explication;
          var l = host.querySelector('.pf-l[data-l="' + s.lettre + '"]');
          l.textContent = s.lettre; l.classList.add('is-on', 'is-new');
          api.reussi();
        } else {
          b.classList.add('bad');
          msg.className = 'qcm__msg'; msg.innerHTML = 'Ce n\'est pas ça. ' + cas.explication +
            ' <button type="button" class="lc-btn lc-btn--small pf-retry">Revoir la question</button>';
        }
      });
    });
    host.addEventListener('click', function (ev) {
      if (!ev.target.closest('.pf-retry')) return;
      reset();
      host.querySelectorAll('.pf-btns .qcm__c').forEach(function (x) { x.disabled = false; x.classList.remove('bad', 'is-chosen'); });
      msg.textContent = '';
    });
    return { destroy: function () { cancelAnimationFrame(raf); } };
  }

  /* ================= Voiture de course : énergie cinétique et freinage (leçon 7) ================= */
  var VOITURE = { m: 1000, v: 30 };
  function voitureSvg() {
    return '<g class="vt-car">' + imagePastel(
      '<path d="M-150 30q0-18 22-22l60-10 20-26h70q14 0 22 14l12 16 70 8q20 3 22 20v10h-298z" fill="#F4908A" stroke="#C2423B" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M-150 30h48v10h-48z" fill="#C2423B"/><path d="M-160 -6h34v8h-34z" fill="#4E5A68"/><path d="M-146 2v12" stroke="#4E5A68" stroke-width="5"/>' +
      '<path d="M-40-22h56q8 0 12 8l6 10h-82z" fill="#BFE3F7" stroke="#3F86C8" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<circle cx="-12" cy="-22" r="14" fill="#FFE58A" stroke="#C9A43A" stroke-width="2.4"/><path d="M-22-24h18" stroke="#2E3A48" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M120 26h30" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>', -172, -46, 336, 96) +
      '<rect x="-96" y="12" width="128" height="22" rx="6" fill="#FFFFFF" stroke="#C2423B" stroke-width="2"/>' +
      '<text class="vt-mass" x="-32" y="29" text-anchor="middle">1 000 kg</text>' +
      '<circle class="vt-stop" cx="-150" cy="22" r="5" fill="#7A1F1A"/>' +
      [-100, 110].map(function (x) {
        return '<g transform="translate(' + x + ' 48)"><circle r="30" fill="#3A4452" stroke="#1F2630" stroke-width="3"/>' +
          '<g class="vt-disc"><path d="M0-28v7M0 21v7M-28 0h7M21 0h7M-20-20l5 5M15 15l5 5M-20 20l5-5M15-15l5-5" stroke="#5E6B7A" stroke-width="3" stroke-linecap="round"/>' +
          '<circle r="17" class="vt-disc__c" fill="#B9C3CF" stroke="#7D8896" stroke-width="2"/>' +
          '<g fill="#7D8896"><circle cx="9" cy="0" r="2.4"/><circle cx="-9" cy="0" r="2.4"/><circle cx="0" cy="9" r="2.4"/><circle cx="0" cy="-9" r="2.4"/></g></g>' +
          '<path class="vt-caliper" d="M-6-19h12v8H-6z" fill="#F9B26E" stroke="#C9772E" stroke-width="1.6"/>' +
          '<g class="vt-waves" opacity="0" fill="none" stroke="#E2453B" stroke-width="3" stroke-linecap="round"><path d="M-10-38q5-5 0-10t0-10M2-42q5-5 0-10t0-10M14-38q5-5 0-10t0-10"/></g></g>';
      }).join('') + '</g>';
  }
  function actVoiture(host, s, api) {
    var W = 1000;
    var barriere = '', route = '';
    for (var i = 0; i < 14; i++) barriere += '<path d="M' + (i * 100) + ' 168v34" stroke="#7D8896" stroke-width="6"/>';
    for (var j = 0; j < 12; j++) route += '<path d="M' + (j * 120) + ' 296h60" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>';
    host.innerHTML = '<div class="vt">' +
      '<div class="vt-scene"><svg class="vt-svg" viewBox="0 0 1000 340" role="img" aria-label="Voiture de course">' +
        '<rect width="1000" height="340" fill="#DCEEFB"/>' +
        '<g class="vt-far" filter="url(#pastel)"><path d="M0 150Q150 100 300 130T600 120T1000 130V180H0z" fill="#CFE6C0"/></g>' +
        '<g class="vt-barr">' + imagePastel('<path d="M0 172H1400" stroke="#C9D6E2" stroke-width="12"/>' + barriere, -10, 156, 1420, 52) + '</g>' +
        '<path d="M0 204H1000V340H0z" fill="#9AA3AE"/><path d="M0 204H1000" stroke="#E3E6EA" stroke-width="8"/>' +
        '<g class="vt-route">' + route + '</g>' +
        '<g class="vt-pos" transform="translate(500 232)">' + voitureSvg() + '</g>' +
      '</svg>' +
      '<div class="vt-cpt"><b class="vt-kmh">108 km/h</b><span class="vt-ms">= 30 m/s</span></div></div>' +
      '<div class="vt-bottom"></div></div>';
    var root = host.querySelector('.vt'), barr = host.querySelector('.vt-barr'), routeG = host.querySelector('.vt-route');
    var kmh = host.querySelector('.vt-kmh'), ms = host.querySelector('.vt-ms'), bottom = host.querySelector('.vt-bottom');
    var wheels = host.querySelectorAll('.vt-disc'), discs = host.querySelectorAll('.vt-disc__c'), waves = host.querySelectorAll('.vt-waves'), stop = host.querySelector('.vt-stop');
    var v = s.phase === 'roule' || s.phase === 'freine' ? VOITURE.v : 0, off = 0, heat = s.phase === 'qcm' ? .85 : 0, raf = 0, last = performance.now(), braking = null;
    function setHeat(k) {
      var c = 'rgb(' + Math.round(185 + 70 * k) + ',' + Math.round(195 - 120 * k) + ',' + Math.round(207 - 150 * k) + ')';
      discs.forEach(function (d) { d.setAttribute('fill', c); d.style.filter = k > .3 ? 'drop-shadow(0 0 ' + (k * 8).toFixed(1) + 'px #FF7A3A)' : ''; });
      waves.forEach(function (w) { w.setAttribute('opacity', Math.max(0, (k - .25) * 1.3).toFixed(2)); });
    }
    function setSpeed() {
      kmh.textContent = num(v * 3.6, 0) + ' km/h';
      ms.textContent = '= ' + num(v, 0) + ' m/s';
      root.classList.toggle('is-moving', v > 0.5);
    }
    (function loop(now) {
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      if (braking) {
        var k = Math.min(1, (now - braking.t0) / 4000);
        v = VOITURE.v * (1 - k);
        heat = Math.max(heat, k * .95);
        stop.setAttribute('fill', '#FF4A3A');
        if (k >= 1) { braking = null; v = 0; bottom.classList.remove('is-braking'); }
        setSpeed();
      }
      off += v * 30 * dt;
      var rot = (off / 30 * 180 / Math.PI) % 360;
      wheels.forEach(function (w) { w.setAttribute('transform', 'rotate(' + rot.toFixed(1) + ')'); });
      barr.setAttribute('transform', 'translate(' + (-(off * .9 % 100)) + ' 0)');
      routeG.setAttribute('transform', 'translate(' + (-(off % 120)) + ' 0)');
      setHeat(heat);
      raf = requestAnimationFrame(loop);
    })(last);
    setSpeed();

    // Formule à trous : l'élève ne calcule pas, il place les bonnes valeurs ; le calcul se fait quand tout est vert
    function formule(vAttendue) {
      bottom.innerHTML = '<div class="ft">' +
        '<p class="ft-l">E<sub>c</sub> = ' + FRAC + ' × m × v<sup>2</sup></p>' +
        '<p class="ft-l">E<sub>c</sub> = ' + FRAC + ' × <span class="ft-in"><input type="text" inputmode="decimal" autocomplete="off" data-k="m" aria-label="Masse en kg"><small>kg</small></span>' +
        ' × <span class="ft-in ft-in--sq"><input type="text" inputmode="decimal" autocomplete="off" data-k="v" aria-label="Vitesse en m/s"><sup class="ft-sq">2</sup><small>m/s</small></span></p>' +
        '<p class="ft-hint" aria-live="polite"></p><div class="ft-res"></div></div>';
      var ok = {}, hint = bottom.querySelector('.ft-hint'), resEl = bottom.querySelector('.ft-res');
      var exp = { m: VOITURE.m, v: vAttendue };
      reserver(hint, ['La vitesse doit être en mètres par seconde (m/s) : regarde sous le compteur.', 'La masse doit être en kilogrammes (kg) : regarde ce qui est écrit sur la voiture.',
        'Regarde la masse écrite sur la voiture.', 'Regarde la vitesse indiquée par le compteur.']);
      reserver(resEl, [lignesRes().map(function (l) { return '<p class="ft-l ft-l--res">' + l + '</p>'; }).join('')]);
      function lignesRes() {
        var v2 = exp.v * exp.v, E = 0.5 * exp.m * v2;
        return ['E<sub>c</sub> = ' + FRAC + ' × ' + num(exp.m) + ' × ' + num(exp.v) + '<sup>2</sup>', 'E<sub>c</sub> = ' + FRAC + ' × ' + num(exp.m) + ' × ' + num(v2), 'E<sub>c</sub> = <b>' + num(E) + ' J</b>'];
      }
      function test(inp, final) {
        var k = inp.dataset.k, x = parse(inp.value), good = x != null && Math.abs(x - exp[k]) < 1e-9;
        ok[k] = good;
        inp.parentNode.classList.toggle('ok', good);
        inp.parentNode.classList.toggle('bad', final && !good && inp.value.trim() !== '');
        if (good) inp.readOnly = true;
        if (final && !good && inp.value.trim() !== '') {
          if (k === 'v' && x != null && Math.abs(x - exp.v * 3.6) < 1e-9 && exp.v) hint.textContent = 'La vitesse doit être en mètres par seconde (m/s) : regarde sous le compteur.';
          else if (k === 'm' && x === 1) hint.textContent = 'La masse doit être en kilogrammes (kg) : regarde ce qui est écrit sur la voiture.';
          else hint.textContent = k === 'm' ? 'Regarde la masse écrite sur la voiture.' : 'Regarde la vitesse indiquée par le compteur.';
        } else if (good) hint.textContent = '';
        if (ok.m && ok.v) calcul();
      }
      function calcul() {
        if (resEl.dataset.done) return;
        resEl.dataset.done = '1';
        var lignes = lignesRes();
        lignes.forEach(function (l, i) { setTimeout(function () { resEl.insertAdjacentHTML('beforeend', '<p class="ft-l ft-l--res">' + l + '</p>'); if (i === lignes.length - 1) api.reussi(); }, 500 * (i + 1)); });
      }
      bottom.querySelectorAll('input').forEach(function (inp) {
        inp.addEventListener('input', function () { test(inp, false); });
        inp.addEventListener('change', function () { test(inp, true); });
        inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') test(inp, true); });
      });
    }
    if (s.phase === 'roule') formule(VOITURE.v);
    if (s.phase === 'freine') { formule(0); bottom.classList.add('is-braking'); bottom.insertAdjacentHTML('beforeend', '<p class="vt-wait">Freinage en cours…</p>'); }
    if (s.phase === 'qcm') { v = 0; setSpeed(); stop.setAttribute('fill', '#FF4A3A'); qcm(bottom, s.question, function () { api.reussi(); }); }
    return {
      start: function () { if (s.phase === 'freine') braking = { t0: performance.now() }; },
      destroy: function () { cancelAnimationFrame(raf); }
    };
  }

  /* ================= Grand huit : énergie mécanique (leçon 7) ================= */
  function actHuit(host, s, api) {
    host.innerHTML = '<div class="hu"><div class="hu-sim"></div><div class="hu-q is-wait"></div></div>';
    var qbox = host.querySelector('.hu-q'), asked = false;
    qcm(qbox, s.question, function () { api.reussi(); });
    var sim = Conservation.create(host.querySelector('.hu-sim'), {
      mode: 'lecon', lock: s.lock, revetements: s.revetements,
      onTick: function (st) {
        if (asked || api.phase() !== 'doing') return;
        var pret = s.mode === 'sans' ? st.passes >= 2 : (st.revetement !== 'aucun' && st.Em <= 0.6 * st.E0);
        if (!pret) return;
        asked = true; qbox.classList.remove('is-wait');
        setTimeout(function () { qbox.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 50);
      }
    });
    host.querySelector('.cs-side').appendChild(qbox);
    sim.open();
    return { destroy: function () { sim.destroy(); } };
  }

  /* ================= « À retenir » : la frise du temps (leçon 2) ================= */
  // Réserves estimées au rythme actuel de consommation (ordres de grandeur)
  var RESERVES = [
    { id: 'petrole', nom: 'Pétrole', ans: 50 }, { id: 'gaz', nom: 'Gaz naturel', ans: 50 },
    { id: 'uranium', nom: 'Uranium', ans: 100 }, { id: 'charbon', nom: 'Charbon', ans: 130 }
  ];
  var RENOUV = [{ id: 'soleil', nom: 'Soleil' }, { id: 'vent', nom: 'Vent' }, { id: 'eau', nom: 'Eau' }];
  function retFrise(el) {
    el.innerHTML = '<div class="fr">' +
      '<label class="fr-l">Dans <b class="fr-y">0 an</b><input type="range" class="cs-range fr-r" min="0" max="200" step="5" value="0" aria-label="Années qui passent"></label>' +
      '<div class="fr-cols"><div class="fr-col"><h4>Non renouvelables</h4><div class="fr-list fr-nr"></div></div>' +
      '<div class="fr-col"><h4>Renouvelables</h4><div class="fr-list fr-re"></div></div></div>' +
      '<p class="fr-note">Estimations au rythme actuel de consommation.</p></div>';
    var nr = el.querySelector('.fr-nr'), re = el.querySelector('.fr-re'), yEl = el.querySelector('.fr-y');
    nr.innerHTML = RESERVES.map(function (r) { return '<div class="fr-it" data-id="' + r.id + '">' + ico(r.id, 'fr-ico') + '<span>' + r.nom + '</span><i class="fr-j"><b></b></i><small></small></div>'; }).join('');
    re.innerHTML = RENOUV.map(function (r) { return '<div class="fr-it fr-it--re" data-id="' + r.id + '">' + ico(r.id, 'fr-ico') + '<span>' + r.nom + '</span><i class="fr-j"><b style="width:100%"></b></i><small>toujours là</small></div>'; }).join('');
    function upd(y) {
      yEl.textContent = y + (y > 1 ? ' ans' : ' an');
      RESERVES.forEach(function (r) {
        var it = nr.querySelector('[data-id="' + r.id + '"]'), k = Math.max(0, 1 - y / r.ans);
        it.querySelector('b').style.width = (k * 100).toFixed(0) + '%';
        it.classList.toggle('is-empty', k <= 0);
        it.querySelector('small').textContent = k <= 0 ? 'épuisé' : 'reste ' + Math.round(k * 100) + ' %';
      });
      re.classList.toggle('is-pulse', y > 0);
    }
    el.querySelector('.fr-r').addEventListener('input', function (ev) { upd(+ev.target.value); });
    upd(0);
    return {};
  }

  var ACT = { scene: actScene, tri: actTri, chaine: actChaine, convertisseur: actConvertisseur, qcm: actQcm, balles: actBalles, pieds: actPieds, voiture: actVoiture, huit: actHuit };
  var RET = { frise: retFrise };

  window.Activites = {
    monter: function (host, s, api) { MESURES = []; return ACT[s.type](host, s, api); },
    retenir: function (host, nom, bloc) { return RET[nom] ? RET[nom](host, bloc) : null; },
    mini: mini, fleche: fleche, lier: lier, frac: FRAC,
    has: has, relie: relie, match: match
  };
})();
