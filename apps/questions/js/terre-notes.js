/* « Comment marchent les aimants ? », partie Terre : les explications des points lumineux autour de la Terre coupée, dans l'ordre d'apparition.
   Même principe que js/aimant-notes.js (schémas animés reconstruits à chaque ouverture), avec ses outils de dessin (window.MG_OUTILS). */
window.TERRE_NOTES=(()=>{const{N,S,f,anim,tr,pack,fieldLines}=window.MG_OUTILS,
  fadeAll=dur=>anim('0%{opacity:0}3%{opacity:1}93%{opacity:1}99%,100%{opacity:0}',dur,'linear'),
  // petit morceau de Terre vue de l'extérieur : océan et taches de continents, découpé par un clipPath
  surface=(id,cx,cy,r)=>`<g clip-path="url(#${id})"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#3E9BE6"/>
    <ellipse cx="${cx-r*.35}" cy="${cy-r*.3}" rx="${r*.32}" ry="${r*.22}" fill="#6CC24A"/><ellipse cx="${cx+r*.3}" cy="${cy+r*.25}" rx="${r*.28}" ry="${r*.36}" fill="#6CC24A"/>
    <ellipse cx="${cx-r*.2}" cy="${cy+r*.55}" rx="${r*.2}" ry="${r*.12}" fill="#6CC24A"/><ellipse cx="${cx+r*.45}" cy="${cy-r*.5}" rx="${r*.18}" ry="${r*.12}" fill="#6CC24A"/></g>`,
  // coupe de la Terre (rayons proportionnels aux vrais, sauf la croûte, élargie pour être visible)
  layers=(p,cx,cy,r)=>`<defs><radialGradient id="${p}m" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"><stop offset=".55" stop-color="#D9502A"/><stop offset="1" stop-color="#F39A45"/></radialGradient>
      <radialGradient id="${p}n" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r*.55}"><stop offset=".3" stop-color="#FFE07A"/><stop offset="1" stop-color="#FFBE2E"/></radialGradient>
      <radialGradient id="${p}g" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r*.19}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#FFF0A0"/></radialGradient></defs>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#8A5A35"/><circle cx="${cx}" cy="${cy}" r="${f(r*.955)}" fill="url(#${p}m)"/>
    <circle cx="${cx}" cy="${cy}" r="${f(r*.546)}" fill="url(#${p}n)" stroke="rgba(0,0,0,.12)"/><circle cx="${cx}" cy="${cy}" r="${f(r*.19)}" fill="url(#${p}g)" stroke="rgba(0,0,0,.12)"/>`,
  flowLines=(lines,col)=>`<g fill="none" stroke-linecap="round">${lines.map(d=>`<path d="${d}" stroke="${col||'#AEB9CC'}" stroke-width="1.3"/><path d="${d}" class="mg-flow" stroke="#E9A400" stroke-width="2.2"/>`).join('')}</g>`;

/* ---------- 1 · les couches ---------- */
function t1(){const D=9,cx=100,cy=104,r=88,pt=(a,q)=>[cx+q*Math.cos(a*Math.PI/180),cy+q*Math.sin(a*Math.PI/180)];
  const wedge=anim(`0%,12%{${tr(0,0)};opacity:1}22%,100%{${tr(26,-26)};opacity:0}`,D),
    L=[[-74,86,'Croûte','5 à 70 km d’épaisseur',22],[-50,66,'Manteau','environ 2 900 km',62],[-32,34,'Noyau externe','fer et nickel liquides',104],[-12,8,'Graine','fer et nickel solides',146]];
  const labels=L.map(([a,q,n,d,y],i)=>{const[x0,y0]=pt(a,q),t=26+i*10;
    return `<g style="${anim(`0%,${t}%{opacity:0}${t+4}%,100%{opacity:1}`,D,'linear')}"><path d="M${f(x0)} ${f(y0)}L194 ${y-4}H200" fill="none" stroke="#2E3A46" stroke-width="1.2"/><circle cx="${f(x0)}" cy="${f(y0)}" r="2.4" fill="#2E3A46"/>
      <text x="204" y="${y}" class="mg-cap" style="text-anchor:start">${n}</text><text x="204" y="${y+14}" class="mg-sub" style="text-anchor:start">${d}</text></g>`}).join('');
  const svg=`<svg class="mg-svg" viewBox="0 0 346 200" role="img" aria-label="Coupe de la Terre : croûte, manteau, noyau externe liquide et graine solide">
    <defs><clipPath id="tc-p3"><path d="M${cx} ${cy}L${cx+r} ${cy}A${r} ${r} 0 1 1 ${cx} ${cy-r}Z"/></clipPath><clipPath id="tc-p1"><path d="M${cx} ${cy}L${cx} ${cy-r}A${r} ${r} 0 0 1 ${cx+r} ${cy}Z"/></clipPath></defs>
    <g style="${fadeAll(D)}">${layers('tc',cx,cy,r)}${surface('tc-p3',cx,cy,r)}<g style="${wedge}">${surface('tc-p1',cx,cy,r)}</g>${labels}</g></svg>`;
  return pack(`<p>Si l’on pouvait couper la Terre en deux, on verrait qu’elle est faite de plusieurs <b>couches</b>, emboîtées les unes dans les autres.</p>${svg}
    <dl class="fiche"><dt>Croûte</dt><dd>de 5 à 70 km d’épaisseur : des roches solides, c’est là que nous vivons</dd>
      <dt>Manteau</dt><dd>environ 2 900 km : des roches très chaudes (de 1 000 à 3 500 °C)</dd>
      <dt>Noyau externe</dt><dd>environ 2 200 km : du <b>fer</b> et du nickel <b>liquides</b>, à plus de 4 000 °C</dd>
      <dt>Graine</dt><dd>1 200 km de rayon : du <b>fer</b> et du nickel <b>solides</b>, à environ 5 500 °C</dd></dl>
    <p>Au centre, il fait aussi chaud qu’à la surface du Soleil ! Pourtant la graine reste solide : elle est écrasée par le poids énorme de tout ce qu’il y a au-dessus d’elle.</p>
    <p>Du centre à la surface, il y a environ <b>6 400 km</b>.</p>`)}

/* ---------- 2 · la dynamo ---------- */
function t2(){const cx=160,cy=100,r=62,lines=fieldLines(cx,cy+26,cx,cy-26,[34,58,88,124],[-30,-40,350,240]);
  const arc=(a0,a1,q)=>{const p=a=>[cx+q*Math.cos(a*Math.PI/180),cy+q*Math.sin(a*Math.PI/180)],[x0,y0]=p(a0),[x1,y1]=p(a1),
      t=(a1+90)*Math.PI/180,hx=x1+5*Math.cos(t),hy=y1+5*Math.sin(t),n=(a1)*Math.PI/180;
    return `<path d="M${f(x0)} ${f(y0)}A${q} ${q} 0 0 1 ${f(x1)} ${f(y1)}" fill="none" stroke="#B5530F" stroke-width="2.6" stroke-linecap="round"/>`+
      `<path d="M${f(hx)} ${f(hy)}L${f(x1+3.5*Math.cos(n))} ${f(y1+3.5*Math.sin(n))}L${f(x1-3.5*Math.cos(n))} ${f(y1-3.5*Math.sin(n))}Z" fill="#B5530F"/>`};
  const swirl=`<g style="transform-origin:${cx}px ${cy}px;${anim('from{transform:rotate(0deg)}to{transform:rotate(360deg)}',5,'linear')}">${arc(0,70,24)}${arc(120,190,24)}${arc(240,310,24)}</g>`,
    boil=[[-14,-18,0],[16,10,.6],[-6,20,1.2]].map(([dx,dy,dl])=>`<g transform="translate(${cx+dx} ${cy+dy})"><circle r="4" fill="none" stroke="#fff" stroke-width="1.4" style="transform-origin:0 0;${anim('0%{transform:scale(.3);opacity:0}30%{opacity:.9}100%{transform:scale(1.6);opacity:0}',1.8,'ease-out')};animation-delay:${dl}s"/></g>`).join('');
  const svg=`<svg class="mg-svg" viewBox="0 0 320 200" role="img" aria-label="Le fer liquide du noyau tourne et crée le champ magnétique de la Terre">
    ${flowLines(lines)}${layers('td',cx,cy,r)}${swirl}${boil}
    <text x="${cx}" y="14" class="mg-sub">Nord</text><text x="${cx}" y="194" class="mg-sub">Sud</text></svg>`;
  return pack(`<p>Dans le <b>noyau externe</b>, le fer liquide n’est jamais immobile : chauffé par la graine et entraîné par la rotation de la Terre, il <b>tourne et bouillonne</b> sans arrêt.</p>${svg}
    <p>Ces mouvements de fer liquide créent le <b>champ magnétique</b> de la Terre, un peu comme une <b>dynamo</b> de vélo crée de l’électricité quand elle tourne.</p>
    <p>Souviens-toi des mini-aimants : quand le fer est trop chaud (au-delà de 770 °C), ils s’agitent trop pour rester alignés, et le fer ne peut plus être un aimant. Le centre de la Terre, à 5 500 °C, n’est donc pas un aimant géant : c’est le <b>mouvement</b> du fer liquide qui fabrique le champ.</p>`)}

/* ---------- 3 · le bouclier ---------- */
function t3(){const ex=232,ey=85,rows=[12,40,62,85,108,130,158];
  const paths=rows.map(y=>{const d=y-ey;if(Math.abs(d)>70)return `M-10 ${y}L340 ${y}`;const s=d<0||(d==0)?-1:1,ye=ey+s*(80+.3*Math.abs(d));
    return `M-10 ${y}L135 ${y}C170 ${y} 192 ${f(ye)} 340 ${f(ye)}`});
  const dots=paths.map((p,i)=>[0,1.6].map(o=>`<circle r="2.6" fill="#FF9A2E"><animateMotion dur="3.2s" repeatCount="indefinite" begin="-${f((i*.37+o)%3.2)}s" path="${p}"/></circle>`).join('')).join('');
  const svg=`<svg class="mg-svg" viewBox="0 0 320 186" role="img" aria-label="Le champ magnétique de la Terre dévie le vent solaire">
    <defs><radialGradient id="ts-sun"><stop offset=".55" stop-color="#FFE27A"/><stop offset=".8" stop-color="#FFB02E"/><stop offset="1" stop-color="#FFB02E" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="170" rx="0" fill="#1B2148"/>
    <circle cx="-40" cy="85" r="86" fill="url(#ts-sun)"/>
    <path d="M330 18C250 20 180 40 180 85C180 130 250 150 330 152" fill="rgba(130,170,255,.14)" stroke="#9DB8FF" stroke-width="1.6" stroke-dasharray="5 4"/>
    <g fill="none" stroke="#C7B8FF" stroke-width="1.2" opacity=".8"><ellipse cx="${ex+4}" cy="${ey}" rx="22" ry="30"/><ellipse cx="${ex+14}" cy="${ey}" rx="34" ry="46"/>
      <path d="M${ex} ${ey-30}C270 40 300 46 330 48M${ex} ${ey+30}C270 130 300 124 330 122"/></g>
    <circle cx="${ex}" cy="${ey}" r="15" fill="#3E9BE6"/><ellipse cx="${ex-4}" cy="${ey-4}" rx="6" ry="5" fill="#6CC24A"/><ellipse cx="${ex+5}" cy="${ey+6}" rx="5" ry="6" fill="#6CC24A"/>
    ${dots}
    <text x="34" y="182" class="mg-sub">Soleil</text><text x="118" y="182" class="mg-sub">vent solaire</text><text x="252" y="182" class="mg-sub">Terre et son bouclier</text></svg>`;
  return pack(`<p>Le Soleil ne nous envoie pas que de la lumière : il projette aussi, en permanence, des <b>particules électriques</b> à plus de 400 km par seconde. C’est le <b>vent solaire</b>, dangereux pour les êtres vivants.</p>${svg}
    <p>Le champ magnétique de la Terre <b>dévie</b> ces particules et les empêche d’arriver jusqu’au sol : c’est un <b>bouclier invisible</b> autour de notre planète.</p>
    <p>La planète Mars, elle, a perdu son champ magnétique il y a des milliards d’années : sans bouclier, le vent solaire lui a arraché une grande partie de son atmosphère.</p>`)}

/* ---------- 4 · les pôles magnétiques ---------- */
function t4(){const cx=160,cy=108,r=44,D=8,lines=fieldLines(cx,cy+28,cx,cy-28,[34,58,88,124],[-30,-40,350,250]);
  const show=anim('0%,14%{opacity:0}24%,100%{opacity:1}',D,'linear'),tag1=anim('0%,32%{opacity:0}40%,100%{opacity:1}',D,'linear'),tag2=anim('0%,44%{opacity:0}52%,100%{opacity:1}',D,'linear');
  const a=10*Math.PI/180,top=[cx+30*Math.sin(a),cy-30*Math.cos(a)],bot=[cx-30*Math.sin(a),cy+30*Math.cos(a)],cpx=110,cpy=56,na=Math.atan2(top[1]-cpy,top[0]-cpx)*180/Math.PI;
  const svg=`<svg class="mg-svg" viewBox="0 0 320 214" role="img" aria-label="Le champ de la Terre ressemble à celui d'un aimant droit placé à l'envers et un peu penché">
    <defs><clipPath id="tp-c"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
    <g style="${fadeAll(D)}">
    <g transform="rotate(10 ${cx} ${cy})">${flowLines(lines)}</g>
    ${surface('tp-c',cx,cy,r)}
    <path d="M${cx} 34V182" stroke="#6E7C8C" stroke-width="1.6" stroke-dasharray="4 4"/>
    <g style="${show}" transform="rotate(10 ${cx} ${cy})"><rect x="${cx-7}" y="${cy-30}" width="14" height="30" rx="3" fill="${S}"/><rect x="${cx-7}" y="${cy}" width="14" height="30" rx="3" fill="${N}"/>
      <rect x="${cx-7}" y="${cy-4}" width="14" height="4" fill="${S}"/><rect x="${cx-7}" y="${cy}" width="14" height="4" fill="${N}"/>
      <text x="${cx}" y="${cy-15}" font-size="11" class="mg-l">S</text><text x="${cx}" y="${cy+15}" font-size="11" class="mg-l">N</text></g>
    <g style="${tag1}"><path d="M${f(top[0]+4)} ${f(top[1]-2)}L226 62" stroke="${S}" stroke-width="1.2" fill="none"/><text x="230" y="60" class="mg-cap" style="text-anchor:start;fill:${S}">un pôle Sud</text><text x="230" y="74" class="mg-sub" style="text-anchor:start">magnétique !</text></g>
    <g style="${tag2}"><g transform="translate(${cpx} ${cpy})"><circle r="11" fill="#F7F3E8" stroke="#3C4A5C" stroke-width="2"/><g transform="rotate(${f(na)})"><path d="M8 0L0 -2.6L0 2.6Z" fill="${N}"/><path d="M-8 0L0 -2.6L0 2.6Z" fill="#9AA6B4"/></g></g>
      <text x="${cpx-16}" y="${cpy-2}" class="mg-sub" style="text-anchor:end">boussole</text></g>
    <text x="${cx}" y="24" class="mg-cap">Nord géographique</text><text x="${cx}" y="202" class="mg-cap">Sud géographique</text></g></svg>`;
  return pack(`<p>Les lignes de champ de la Terre ressemblent beaucoup à celles d’un aimant droit… placé <b>à l’envers</b> ! Elles sortent près du pôle Sud géographique et rentrent près du pôle Nord géographique.</p>${svg}
    <p>Le pôle magnétique qui se trouve dans l’Arctique, qu’on appelle souvent « pôle Nord magnétique », se comporte donc en réalité comme le pôle <b class="cs">Sud</b> d’un aimant. C’est pour cela qu’il attire le pôle <b class="cn">Nord</b> de l’aiguille des boussoles : un <b class="cn">Nord</b> attire un <b class="cs">Sud</b> !</p>
    <p>Autre surprise : l’axe magnétique est <b>penché d’environ 10°</b> par rapport à l’axe de rotation de la Terre. Les pôles magnétiques ne sont donc pas exactement aux pôles géographiques, et ils se déplacent même lentement, de plusieurs dizaines de kilomètres par an.</p>`)}

/* ---------- 5 · la boussole ---------- */
function t5(){const cx=160,cy=96,D=7.5;
  const needle=anim(`0%{opacity:0;transform:rotate(120deg)}4%{opacity:1;transform:rotate(120deg)}14%{transform:rotate(-62deg)}22%{transform:rotate(38deg)}30%{transform:rotate(-22deg)}37%{transform:rotate(12deg)}43%{transform:rotate(-6deg)}48%{transform:rotate(2deg)}53%{transform:rotate(0deg)}92%{opacity:1;transform:rotate(0deg)}98%,100%{opacity:0;transform:rotate(0deg)}`,D);
  let ticks='';for(let i=0;i<36;i++){const a=i*10*Math.PI/180,l=i%9==0?9:i%3==0?6:3;ticks+=`<path d="M${f(cx+70*Math.sin(a))} ${f(cy-70*Math.cos(a))}L${f(cx+(70-l)*Math.sin(a))} ${f(cy-(70-l)*Math.cos(a))}" stroke="#3C4A5C" stroke-width="${l>6?2:1.2}"/>`}
  const star=[0,90,180,270].map(a=>`<path d="M${cx} ${cy}L${cx-7} ${cy-7}L${cx} ${cy-44}Z" fill="#CDBF97" transform="rotate(${a} ${cx} ${cy})"/><path d="M${cx} ${cy}L${cx+7} ${cy-7}L${cx} ${cy-44}Z" fill="#B3A57A" transform="rotate(${a} ${cx} ${cy})"/>`).join('')+
    [45,135,225,315].map(a=>`<path d="M${cx} ${cy}L${cx-4} ${cy-4}L${cx} ${cy-26}L${cx+4} ${cy-4}Z" fill="#E2D8BC" transform="rotate(${a} ${cx} ${cy})"/>`).join('');
  const svg=`<svg class="mg-svg" viewBox="0 0 320 192" role="img" aria-label="L'aiguille d'une boussole oscille puis s'arrête en indiquant le Nord">
    <circle cx="${cx}" cy="${cy}" r="84" fill="#3C4A5C"/><circle cx="${cx}" cy="${cy}" r="76" fill="#F7F3E8"/>${ticks}${star}
    <text x="${cx}" y="${cy-52}" font-size="17" class="mg-l" style="fill:${N}">N</text><text x="${cx}" y="${cy+53}" font-size="16" class="mg-l" style="fill:#2E3A46">S</text>
    <text x="${cx+53}" y="${cy+1}" font-size="16" class="mg-l" style="fill:#2E3A46">E</text><text x="${cx-53}" y="${cy+1}" font-size="16" class="mg-l" style="fill:#2E3A46">O</text>
    <g style="transform-origin:${cx}px ${cy}px;${needle}"><path d="M${cx} ${cy-58}L${cx+8} ${cy}L${cx-8} ${cy}Z" fill="${N}"/><path d="M${cx} ${cy+58}L${cx+8} ${cy}L${cx-8} ${cy}Z" fill="#DDE3EA" stroke="#9AA6B4" stroke-width="1"/></g>
    <circle cx="${cx}" cy="${cy}" r="5" fill="#3C4A5C"/><circle cx="${cx}" cy="${cy}" r="2" fill="#F7F3E8"/></svg>`;
  return pack(`<p>Une boussole contient une <b>aiguille aimantée</b> : un petit aimant très léger, posé sur un pivot, libre de tourner. Souviens-toi du clou frotté avec un aimant : c’est ainsi qu’on fabriquait les premières aiguilles !</p>${svg}
    <p>Comme tout aimant, son pôle <b class="cn">Nord</b> est attiré par le pôle magnétique de l’Arctique : l’aiguille s’aligne sur les lignes de champ de la Terre et indique le <b>Nord</b>.</p>
    <p>Une fois le Nord trouvé, on connaît les autres <b>points cardinaux</b> : le <b>Sud</b> à l’opposé, l’<b>Est</b> à droite et l’<b>Ouest</b> à gauche quand on regarde vers le Nord.</p>
    <p>Inventée en Chine il y a environ 1 000 ans, la boussole a permis aux marins de se diriger même quand le ciel était couvert, sans Soleil ni étoiles. Les randonneurs, les marins et les pilotes s’en servent toujours… et ton téléphone en contient une minuscule !</p>`)}

/* ---------- 6 · les animaux ---------- */
function t6(){const bird=(d,dl)=>`<g><path d="M-10 0Q-5 -7 0 0Q5 -7 10 0" fill="none" stroke="#2E3A46" stroke-width="2.2" stroke-linecap="round">
      <animate attributeName="d" dur=".55s" repeatCount="indefinite" values="M-10 0Q-5 -7 0 0Q5 -7 10 0;M-10 0Q-5 5 0 0Q5 5 10 0;M-10 0Q-5 -7 0 0Q5 -7 10 0"/></path>
      <animateMotion dur="${d}s" repeatCount="indefinite" begin="-${dl}s" path="M-20 74C70 18 200 30 345 62"/></g>`;
  const turtle=`<g><g><ellipse cx="-4" cy="-7" rx="4" ry="2.2" fill="#7FB87A" transform="rotate(-30 -4 -7)"/><ellipse cx="-4" cy="7" rx="4" ry="2.2" fill="#7FB87A" transform="rotate(30 -4 7)"/>
      <ellipse cx="6" cy="-8" rx="6" ry="2.6" fill="#7FB87A" transform="rotate(-40 6 -8)"/><ellipse cx="6" cy="8" rx="6" ry="2.6" fill="#7FB87A" transform="rotate(40 6 8)"/>
      <circle cx="15" cy="0" r="4" fill="#8BC48A"/><ellipse cx="2" cy="0" rx="12" ry="8.5" fill="#4E8F4A"/><path d="M-6 0H10M2 -6V6" stroke="#3B7238" stroke-width="1.2"/></g>
      <animateMotion dur="13s" repeatCount="indefinite" rotate="auto" path="M-30 134C90 152 210 118 350 140"/></g>`;
  const svg=`<svg class="mg-svg" viewBox="0 0 320 170" role="img" aria-label="Des oiseaux migrateurs et une tortue de mer qui s'orientent grâce au champ magnétique">
    <defs><linearGradient id="ta-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDEEFF"/><stop offset="1" stop-color="#F5FAFF"/></linearGradient></defs>
    <rect width="320" height="104" fill="url(#ta-sky)"/><rect y="100" width="320" height="70" fill="#7EC3F0"/>
    <path d="M0 102Q20 96 40 102T80 102T120 102T160 102T200 102T240 102T280 102T320 102V108H0Z" fill="#9AD2F5"/>
    <g fill="none" stroke-linecap="round" opacity=".7">${['M-10 92Q160 -26 330 92','M-10 98Q160 6 330 98'].map(d=>`<path d="${d}" stroke="#C9B8F2" stroke-width="1.2"/><path d="${d}" class="mg-flow" stroke="#E9A400" stroke-width="2"/>`).join('')}</g>
    ${bird(8,0)}${bird(8,1.1)}${bird(8,2.4)}${turtle}
    <text x="62" y="16" class="mg-sub">oiseaux migrateurs</text><text x="262" y="164" class="mg-sub">tortue de mer</text></svg>`;
  return pack(`<p>Certains animaux <b>sentent le champ magnétique</b> de la Terre et s’en servent comme d’une boussole intégrée pour s’orienter pendant leurs longs voyages.</p>${svg}
    <p>Les <b>oiseaux migrateurs</b>, comme le rouge-gorge, retrouvent leur route entre l’Europe et l’Afrique ; les <b>pigeons voyageurs</b> rentrent chez eux depuis des centaines de kilomètres.</p>
    <p>Les <b>tortues de mer</b> traversent les océans et reviennent pondre sur la plage où elles sont nées ; les <b>saumons</b> retrouvent la rivière de leur naissance.</p>
    <p>Comment font-ils exactement ? Les scientifiques cherchent encore à le comprendre !</p>`)}

return [{t:'Les couches de la Terre',h:t1},{t:'Le noyau, une dynamo géante',h:t2},{t:'Un bouclier contre le vent solaire',h:t3},
  {t:'Où sont les pôles magnétiques ?',h:t4},{t:'La boussole et les points cardinaux',h:t5},{t:'Des animaux à boussole intégrée',h:t6}]})();
