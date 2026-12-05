/* « Comment marchent les aimants ? » : les explications des points lumineux, dans l'ordre où ils apparaissent.
   Chaque explication est reconstruite à chaque ouverture (h()) : ses schémas animés repartent du début, et les angles « en désordre » sont retirés au hasard.
   Code couleur : Nord en rouge, Sud en bleu (textes et schémas). Les animations sont des @keyframes générées pour chaque élément (style embarqué). */
window.AIMANT_NOTES=(()=>{
const N='#E0393E',S='#2F6FD6',NL='#F7C9C9',SL='#C9DAF7',rnd=(a,b)=>a+Math.random()*(b-a),f=v=>(+v).toFixed(1);
let css='',uid=0;
/* animation propre à un élément : images clés en % → style « animation » ; ease : fonction de temps par défaut */
const anim=(frames,dur,ease)=>{const n='mgk'+(++uid);css+=`@keyframes ${n}{${frames}}`;return `animation:${n} ${dur}s ${ease||'ease-in-out'} infinite`};
const tr=(x,y,r)=>`transform:translate(${f(x)}px,${f(y)}px)${r!=null?` rotate(${f(r)}deg)`:''}`;
const pack=html=>{const s=`<style>${css}</style>`;css='';return s+html};

/* aimant droit (Sud bleu à gauche, Nord rouge à droite ; flip : l'inverse), coin haut-gauche en (x, y) */
function bar(x,y,w,h,flip){const l=flip?N:S,r=flip?S:N,rx=Math.min(5,h*.2),fs=Math.round(h*.6);
  return `<g transform="translate(${x} ${y})"><rect width="${w/2}" height="${h}" rx="${rx}" fill="${l}"/><rect x="${w/4}" width="${w/4}" height="${h}" fill="${l}"/>`+
    `<rect x="${w/2}" width="${w/2}" height="${h}" rx="${rx}" fill="${r}"/><rect x="${w/2}" width="${w/4}" height="${h}" fill="${r}"/>`+
    `<rect x="3" y="2.5" width="${w-6}" height="${f(h*.16)}" rx="${f(h*.08)}" fill="#fff" opacity=".28"/>`+
    `<text x="${w/4}" y="${h/2}" font-size="${fs}" class="mg-l">${flip?'N':'S'}</text><text x="${w*3/4}" y="${h/2}" font-size="${fs}" class="mg-l">${flip?'S':'N'}</text></g>`}
/* mini-aimant (Nord rouge vers l'angle 0°), centré à l'origine */
const mini=(w=18,h=6)=>`<rect x="${-w/2}" y="${-h/2}" width="${w/2}" height="${h}" rx="2" fill="${S}"/><rect x="${-w/4}" y="${-h/2}" width="${w/4}" height="${h}" fill="${S}"/>`+
  `<rect x="0" y="${-h/2}" width="${w/2}" height="${h}" rx="2" fill="${N}"/><rect x="0" y="${-h/2}" width="${w/4}" height="${h}" fill="${N}"/>`;
/* trombone en fer, centré à l'origine (couché) */
const clip=()=>`<path d="M-10 -4.5H8.5A4.5 4.5 0 0 1 8.5 4.5H-11A3.4 3.4 0 0 1 -11 -2.3H6" fill="none" stroke="#8C97A6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
const fade=dur=>anim('0%{opacity:0}4%{opacity:1}90%{opacity:1}97%,100%{opacity:0}',dur,'linear');

/* lignes de champ dans le plan : deux « charges » magnétiques près des extrémités de l'aimant, lignes tracées du Nord vers le Sud */
function fieldLines(nx,ny,sx,sy,angles,box){const out=[],ax=Math.atan2(ny-sy,nx-sx),mx=(nx+sx)/2,my=(ny+sy)/2;
  const E=(x,y)=>{let ex=0,ey=0;for(const[px,py,q]of[[nx,ny,1],[sx,sy,-1]]){const dx=x-px,dy=y-py,r3=Math.pow(dx*dx+dy*dy,1.5)+1e-9;ex+=q*dx/r3;ey+=q*dy/r3}return[ex,ey]};
  for(const a of angles)for(const sg of[1,-1]){const t=ax+sg*a*Math.PI/180;let x=nx+3*Math.cos(t),y=ny+3*Math.sin(t),ok=false;const P=[[x,y]];
    for(let i=0;i<3000;i++){const[ex,ey]=E(x,y),n=Math.hypot(ex,ey);x+=ex/n;y+=ey/n;if(i%3==2)P.push([x,y]);
      if(Math.hypot(x-sx,y-sy)<3){P.push([x,y]);ok=true;break}if(x<box[0]||x>box[2]||y<box[1]||y>box[3])break}
    out.push(P);if(!ok)out.push(P.map(([u,v])=>[2*mx-u,2*my-v]).reverse())}
  return out.map(P=>'M'+P.map(([x,y])=>f(x)+' '+f(y)).join('L'))}

/* ---------- 1 · les deux pôles ---------- */
function n1(){
  const lines=fieldLines(204,75,116,75,[38,62,92,128],[-30,-30,350,180]);
  const field=`<svg class="mg-svg" viewBox="0 0 320 150" role="img" aria-label="Aimant et ses lignes de champ, qui sortent du pôle Nord et rentrent par le pôle Sud">
    <g fill="none" stroke-linecap="round">${lines.map(d=>`<path d="${d}" stroke="#AEB9CC" stroke-width="1.3"/><path d="${d}" class="mg-flow" stroke="#E9A400" stroke-width="2.2"/>`).join('')}</g>
    ${bar(110,62,100,26)}</svg>`;
  const row=(y,flip,cls)=>{const att=cls=='att',dl=att?24:-22,dr=att?-24:22,xl=att?40:56,xr=att?184:168;
    const go=att?'20%{transform:translateX(0);animation-timing-function:cubic-bezier(.6,0,1,.6)}40%':'24%{transform:translateX(0);animation-timing-function:cubic-bezier(.1,.9,.3,1)}38%';
    const k=d=>`0%{opacity:0;transform:translateX(0)}5%{opacity:1}${go}{transform:translateX(${d}px)}88%{opacity:1;transform:translateX(${d}px)}96%,100%{opacity:0;transform:translateX(${d}px)}`;
    return `<g style="${anim(k(dl),4.6,'linear')}">${bar(xl,y,96,24)}</g><g style="${anim(k(dr),4.6,'linear')}">${bar(xr,y,96,24,flip)}</g>`};
  const meet=`<svg class="mg-svg" viewBox="0 0 320 150" role="img" aria-label="Deux aimants : Nord face à Sud ils s'attirent, Nord face à Nord ils se repoussent">
    ${row(14,false,'att')}<text x="160" y="58" class="mg-cap"><tspan fill="${N}">Nord</tspan> face à <tspan fill="${S}">Sud</tspan> : ils s’attirent</text>
    ${row(84,true,'rep')}<text x="160" y="128" class="mg-cap"><tspan fill="${N}">Nord</tspan> face à <tspan fill="${N}">Nord</tspan> : ils se repoussent</text></svg>`;
  /* aimant cassé : la fissure apparaît, les morceaux s'écartent, et chacun prend un Nord et un Sud */
  const D=6.4,fd='0%{opacity:0}5%{opacity:1}90%{opacity:1}97%,100%{opacity:0}',
    mv=d=>anim(`0%,30%{transform:translateX(0)}42%,100%{transform:translateX(${d}px)}`,D,'ease-out'),
    newc=anim('0%,46%{opacity:0}58%,100%{opacity:1}',D,'linear'),old=anim('0%,46%{opacity:1}54%,100%{opacity:0}',D,'linear'),
    crack=anim('0%,14%{opacity:0;stroke-dashoffset:40}26%{opacity:1;stroke-dashoffset:0}34%{opacity:1}40%,100%{opacity:0;stroke-dashoffset:0}',D,'linear'),
    L=(x,ch,st)=>`<text x="${x}" y="35" font-size="18" class="mg-l" style="${st}">${ch}</text>`;
  const brk=`<svg class="mg-svg" viewBox="0 0 320 96" role="img" aria-label="Un aimant cassé en deux donne deux aimants complets">
    <g style="${anim(fd,D,'linear')}">
    <g style="${mv(-18)}"><rect x="80" y="20" width="80" height="30" rx="5" fill="${S}"/><rect x="120" y="20" width="40" height="30" fill="${N}" style="${newc}"/>
      ${L(120,'S',old)}${L(100,'S',newc)}${L(140,'N',newc)}</g>
    <g style="${mv(18)}"><rect x="160" y="20" width="80" height="30" rx="5" fill="${N}"/><rect x="160" y="20" width="40" height="30" fill="${S}" style="${newc}"/>
      ${L(200,'N',old)}${L(180,'S',newc)}${L(220,'N',newc)}</g>
    <path d="M160 16L155 26L164 33L156 42L161 54" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" stroke-dasharray="40" style="${crack}"/>
    <text x="160" y="80" class="mg-cap" style="${newc}">Deux aimants complets !</text></g></svg>`;
  return pack(`<p>Un aimant a deux extrémités, appelées <b>pôles</b> : le pôle <b class="cn">Nord</b> et le pôle <b class="cs">Sud</b>.</p>
    <p>Autour de lui, des <b>lignes de champ</b> invisibles sortent du pôle <b class="cn">Nord</b> et rentrent dans le pôle <b class="cs">Sud</b>.</p>${field}
    <p>Deux aimants <b>s’attirent</b> si l’on approche le pôle <b class="cn">Nord</b> de l’un du pôle <b class="cs">Sud</b> de l’autre.
    Ils <b>se repoussent</b> si l’on approche deux pôles identiques (<b class="cn">Nord</b> et <b class="cn">Nord</b>, ou <b class="cs">Sud</b> et <b class="cs">Sud</b>).</p>${meet}
    <p>Et si on casse un aimant en deux ? On n’obtient pas un <b class="cn">Nord</b> tout seul et un <b class="cs">Sud</b> tout seul, mais <b>deux aimants complets</b>, chacun avec son <b class="cn">Nord</b> et son <b class="cs">Sud</b>.</p>${brk}
    <p>Les pôles vont toujours par deux : on dit qu’un aimant est un <b>dipôle magnétique</b>.</p>`)}

/* ---------- 2 · la magnétite ---------- */
function n2(){
  const D=5.2,C=[[44,113,0,72,-26,-64,0],[78,113,0,58,-44,-22,.3],[276,113,0,-66,-19,77,.15]];
  const clips=C.map(([x,y,r0,dx,dy,r,dl])=>`<g transform="translate(${x} ${y})"><g style="${anim(`0%{opacity:0;${tr(0,0,r0)}}5%{opacity:1}${20+dl*30}%{${tr(0,0,r0)};animation-timing-function:cubic-bezier(.55,0,1,.5)}${34+dl*30}%{${tr(dx,dy,r)}}88%{opacity:1;${tr(dx,dy,r)}}96%,100%{opacity:0;${tr(dx,dy,r)}}`,D,'linear')}">${clip()}</g></g>`).join('');
  const rock=`<svg class="mg-svg" viewBox="0 0 320 140" role="img" aria-label="Une pierre de magnétite attire des trombones">
    <rect x="0" y="118" width="320" height="10" rx="3" fill="#D8C3A2"/>
    <path d="M112 118L116 96L132 76L158 66L184 70L203 86L210 118Z" fill="#2B2C33"/>
    <path d="M132 76L158 66L160 92L128 100Z" fill="#41434D"/><path d="M160 92L184 70L203 86L190 104Z" fill="#373943"/><path d="M116 96L128 100L124 118L112 118Z" fill="#1F2026"/>
    <path d="M138 80L150 75M170 74L180 77M190 90L196 96" stroke="#AEB6C6" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
    ${clips}</svg>`;
  return pack(`<p>Les premiers aimants connus sont des <b>pierres</b> : des morceaux de <b>magnétite</b>, une roche qu’on appelait autrefois la « <b>pierre d’aimant</b> ».</p>${rock}
    <dl class="fiche"><dt>Nom</dt><dd>magnétite</dd><dt>Aspect</dt><dd>roche noire et brillante</dd><dt>Composition</dt><dd>du fer et de l’oxygène</dd><dt>Propriété</dt><dd>elle attire les objets en fer</dd></dl>
    <p>Il y a plus de 2 500 ans, les Grecs en trouvaient dans une région appelée la <b>Magnésie</b> : c’est de là que vient le mot « <b>magnétisme</b> ».</p>
    <p>Aujourd’hui, la plupart des aimants (ceux du frigo, des écouteurs ou des moteurs) sont <b>fabriqués en usine</b>, avec des matériaux bien plus puissants que la magnétite.</p>`)}

/* ---------- 3 · les mini-aimants ---------- */
function n3(){
  const D=4.8,grid=(x0,y0,dis)=>{let s='';for(let r=0;r<3;r++)for(let c=0;c<4;c++){const x=x0+21+c*29,y=y0+18+r*24;
      if(!dis){s+=`<g transform="translate(${x} ${y})">${mini()}</g>`;continue}
      const a=rnd(0,360),j=rnd(6,14)*(Math.random()<.5?-1:1),d=rnd(1.4,2.6);
      s+=`<g transform="translate(${x} ${y})"><g style="${anim(`0%,100%{transform:rotate(${f(a)}deg)}50%{transform:rotate(${f(a+j)}deg)}`,d)}">${mini()}</g></g>`}return s};
  const jump=anim(`0%{opacity:0;${tr(0,0)}}5%{opacity:1}22%{${tr(0,0)};animation-timing-function:cubic-bezier(.55,0,1,.5)}34%{${tr(0,-38,-8)}}88%{opacity:1;${tr(0,-38,-8)}}96%,100%{opacity:0;${tr(0,-38,-8)}}`,D,'linear');
  const svg=`<svg class="mg-svg" viewBox="0 0 320 172" role="img" aria-label="Dans un aimant, les mini-aimants sont alignés ; dans le fer, ils sont en désordre">
    <defs><linearGradient id="mg-fer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3E7EB"/><stop offset="1" stop-color="#B7BEC6"/></linearGradient></defs>
    <text x="85" y="16" class="mg-cap">Un aimant</text><text x="235" y="16" class="mg-cap">Un morceau de fer</text>
    <text x="85" y="31" class="mg-sub">mini-aimants alignés</text><text x="235" y="31" class="mg-sub">mini-aimants en désordre</text>
    <rect x="20" y="40" width="65" height="82" rx="8" fill="${SL}"/><rect x="85" y="40" width="65" height="82" rx="8" fill="${NL}"/><rect x="70" y="40" width="30" height="82" fill="${SL}"/><rect x="85" y="40" width="15" height="82" fill="${NL}"/>
    <rect x="170" y="40" width="130" height="82" rx="8" fill="url(#mg-fer)"/>
    ${grid(20,40,false)}${grid(170,40,true)}
    <g transform="translate(85 166)"><g style="${jump}">${clip()}</g></g><g transform="translate(235 166)">${clip()}</g></svg>`;
  return pack(`<p>Un aimant est fait de milliards de <b>mini-aimants</b>, beaucoup trop petits pour être vus.</p>${svg}
    <p>Dans un aimant, ils sont tous <b>alignés</b>, tournés dans le même sens : leurs effets <b>s’additionnent</b>, et l’aimant attire le fer.</p>
    <p>Dans un morceau de fer ordinaire, il y a aussi des mini-aimants, mais ils sont <b>en désordre</b>, tournés dans tous les sens : leurs effets <b>s’annulent</b>, et le fer n’attire rien.</p>`)}

/* ---------- 4 · le fer ---------- */
function n4(){
  /* trois objets sous un aimant qui descend : seul le trombone en fer saute */
  const D=4.8,down=anim(`0%{opacity:0;${tr(0,-24)}}5%{opacity:1}12%{${tr(0,-24)}}30%{${tr(0,0)}}88%{opacity:1;${tr(0,0)}}96%,100%{opacity:0;${tr(0,0)}}`,D),
    hop=anim(`0%{opacity:0;${tr(0,0)}}5%{opacity:1}30%{${tr(0,0)};animation-timing-function:cubic-bezier(.55,0,1,.5)}40%{${tr(0,-50,-90)}}88%{opacity:1;${tr(0,-50,-90)}}96%,100%{opacity:0;${tr(0,-50,-90)}}`,D,'linear'),
    still=fade(D),col=(x,obj,name,ok)=>`<g style="${down}">${bar(x-34,34,68,18)}</g><g transform="translate(${x} 0)">${obj}</g>
      <text x="${x}" y="141" class="mg-cap">${name}</text><text x="${x}" y="157" class="mg-cap" style="fill:${ok?'#1F8A4C':'#B03A2E'}">${ok?'attiré':'pas attiré'}</text>`;
  const three=`<svg class="mg-svg" viewBox="0 0 320 164" role="img" aria-label="Un aimant attire un trombone en fer, mais pas une canette en aluminium ni une pièce en cuivre">
    <rect x="0" y="118" width="320" height="6" rx="3" fill="#D8C3A2"/>
    ${col(55,`<g transform="translate(0 113)"><g style="${hop}">${clip()}</g></g>`,'Fer',true)}
    ${col(160,`<g style="${still}"><rect x="-12" y="80" width="24" height="38" rx="3" fill="#C9D0D8"/><rect x="-12" y="88" width="24" height="14" fill="#6FA8DC"/><ellipse cx="0" cy="80" rx="12" ry="3" fill="#E4E9EE"/></g>`,'Aluminium',false)}
    ${col(265,`<g style="${still}"><ellipse cx="0" cy="114" rx="15" ry="4.5" fill="#9C5524"/><ellipse cx="0" cy="112" rx="15" ry="4.5" fill="#D9833F"/></g>`,'Cuivre',false)}</svg>`;
  /* le clou qu'on aimante : trois passages d'un aimant (pôle Nord en bas), toujours de la tête vers la pointe ; les mini-aimants s'alignent peu à peu */
  const T=9,X0=48,X1=272,PASS=[[6,22],[32,48],[58,74]],K=[.55,.2,0],xs=[62,90,118,146,174,202,230];
  const mag=anim(`0%{opacity:0;${tr(X0,-6)}}3%{opacity:1}6%{${tr(X0,0)}}22%{${tr(X1,0)}}25%{${tr(X1,-34)}}30%{${tr(X0,-34)}}32%{${tr(X0,0)}}48%{${tr(X1,0)}}51%{${tr(X1,-34)}}56%{${tr(X0,-34)}}58%{${tr(X0,0)}}74%{${tr(X1,0)}}80%,100%{${tr(X1,-30)}}`,T,'linear');
  const minis=xs.map(x=>{const a=180+rnd(-165,165),q=(x-X0)/(X1-X0);let k=`0%{transform:rotate(${f(a)}deg)}`;
    PASS.forEach(([s,e],i)=>{const t=s+(e-s)*q,from=180+(a-180)*(i?K[i-1]:1),to=180+(a-180)*K[i];k+=`${f(t)}%{transform:rotate(${f(from)}deg)}${f(Math.min(99,t+2.5))}%{transform:rotate(${f(to)}deg)}`});
    return `<g transform="translate(${x} 100)"><g style="${anim(k+'100%{transform:rotate(180deg)}',T,'ease-out')}">${mini(16,5.5)}</g></g>`}).join('');
  const pole=anim('0%,80%{opacity:0}86%,100%{opacity:1}',T,'linear'),
    stick=anim(`0%,82%{${tr(0,0)};animation-timing-function:cubic-bezier(.55,0,1,.5)}88%,100%{${tr(-8,-24,-70)}}`,T,'linear');
  const nail=`<svg class="mg-svg" viewBox="0 0 320 150" role="img" aria-label="On frotte un clou avec un aimant : ses mini-aimants s'alignent et il devient un aimant">
    <defs><linearGradient id="mg-clou" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6EAEE"/><stop offset=".5" stop-color="#C3CAD2"/><stop offset="1" stop-color="#9AA3AD"/></linearGradient></defs>
    <g style="${anim('0%{opacity:0}3%{opacity:1}93%{opacity:1}99%,100%{opacity:0}',T,'linear')}">
    <rect x="34" y="80" width="12" height="40" rx="3" fill="url(#mg-clou)"/><path d="M44 88H262L292 100L262 112H44Z" fill="url(#mg-clou)"/>
    <path d="M44 88H112V112H44Z" fill="${N}" style="${pole};mix-blend-mode:multiply" opacity=".5"/><path d="M212 88H262L292 100L262 112H212Z" fill="${S}" style="${pole};mix-blend-mode:multiply" opacity=".5"/>
    ${minis}
    <text x="60" y="132" font-size="15" class="mg-l" style="fill:${N};${pole}">N</text><text x="262" y="132" font-size="15" class="mg-l" style="fill:${S};${pole}">S</text>
    <g style="${mag}"><g transform="rotate(0)"><rect x="-9" y="36" width="18" height="25" rx="3" fill="${S}"/><rect x="-9" y="61" width="18" height="25" rx="3" fill="${N}"/><rect x="-9" y="54" width="18" height="14" fill="${N}"/><rect x="-9" y="54" width="18" height="7" fill="${S}"/>
      <text x="0" y="48" font-size="12" class="mg-l">S</text><text x="0" y="74" font-size="12" class="mg-l">N</text></g></g>
    <g transform="translate(306 128)"><g style="${stick}">${clip()}</g></g></g></svg>`;
  return pack(`<p>Le fer est attiré par les aimants : on dit que c’est un matériau <b>magnétique</b>. Pourtant, un clou en fer n’attire pas les trombones : il n’est <b>pas aimanté</b>.</p>
    <p>Attention, tous les métaux ne sont pas attirés ! Le <b>fer</b>, le <b>nickel</b> et le <b>cobalt</b> le sont. L’aluminium, le cuivre, l’or ou l’argent ne le sont pas, pas plus que le bois, le plastique ou le verre.</p>${three}
    <p>Mais on peut transformer un clou en aimant : il suffit de le frotter plusieurs fois avec un aimant, <b>toujours dans le même sens</b>. Ses mini-aimants s’alignent peu à peu… et le clou devient lui-même un <b>aimant</b> !</p>${nail}`)}

// outils de dessin repris par les explications de la Terre (js/terre-notes.js)
window.MG_OUTILS={N,S,NL,SL,rnd,f,anim,tr,pack,bar,mini,clip,fade,fieldLines};
return [{t:'Deux pôles : Nord et Sud',h:n1},{t:'Des pierres qui attirent le fer',h:n2},{t:'À l’intérieur : des mini-aimants',h:n3},{t:'Le fer : attiré, mais pas aimanté',h:n4}]})();
