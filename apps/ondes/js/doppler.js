// L'effet Doppler : une voiture klaxonne en roulant vers le récepteur, en s'éloignant de lui, ou les deux (elle passe devant lui).
// Scène : ondes resserrées devant, écartées derrière (échelle visuelle non proportionnelle, voir plan()).
// Graphique : sinusoïdes émise et reçue qui défilent ; la reçue apparaît en phase avec l'émise, puis s'en décale.
// Son : la source (440 Hz) ou le récepteur. Fenêtre « Formule » : fr = fe × vs / (vs − v).
// L'écran #screen-doppler porte data-etat (idle / run / done), data-vitesse et data-sens (approche / double / eloignement).
window.Doppler=(function(){
  var $=Utils.$,TWO=Math.PI*2,FE=440,VS=340,VMAX=500,MODES=['app','dbl','elo'],SENS={app:'approche',dbl:'double',elo:'eloignement'},
      NOM={app:'Approche',dbl:'Approche puis éloignement',elo:'Éloignement'},
      VE=.8,PASSE=.3;      // défilement du graphique (périodes émises par seconde) ; durée du fondu approche → éloignement (s)
  var scr=$('screen-doppler'),cv=$('dp-scene'),c=cv.getContext('2d'),cg=$('dp-graph'),g=cg.getContext('2d'),bgc=document.createElement('canvas');
  var st={v:25,mode:'app',state:'idle',t:0,last:0,run:false,W:600,H:260,GW:600,GH:150,audio:false,rec:false,P:null,boom:false,said:{},dirty:true,tone:null,phe:0,phr:0,recOn:false};
  function clamp(x,a,b){return Math.max(a,Math.min(b,x))}

  /* ---------- physique ---------- */
  function fA(){return st.v<VS?FE*VS/(VS-st.v):null}         // voiture qui s'approche (null : mur du son)
  function fE(){return FE*VS/(VS+st.v)}                      // voiture qui s'éloigne
  function fEnvers(){return FE*VS/(st.v-VS)}                 // plus vite que le son : klaxon reçu à l'envers, après le BOUM
  function sup(){return st.mode!=='elo'&&st.v>=VS}            // mur du son atteint quand la voiture arrive au récepteur
  // fréquence reçue à l'instant t (null : mur du son en approche) ; mode double : fondu très rapide au passage de la voiture
  function fRecue(t){
    var a=fA(),e=fE();
    if(st.mode==='elo')return e;if(st.mode==='app')return a;if(a==null)return e;
    var k=clamp((t-st.P.tA)/PASSE+.5,0,1);k=k*k*(3-2*k);return a+(e-a)*k;
  }
  // écart relatif |fr / fe − 1| qui règle la fenêtre de temps du graphique (moyenne des deux cas en mode double)
  function ecart(){var a=fA(),da=a==null?0:Math.abs(a/FE-1),de=Math.abs(fE()/FE-1);
    return st.mode==='app'?da:st.mode==='elo'?de:a==null?de:(da+de)/2}

  // Plan de l'animation. Rapport visuel voiture / onde : r = racine(v / vs) sous le mur du son (exagéré à basse vitesse
  // pour que l'effet se voie), r = v / vs au-delà ; r = 1 pile à 340 m/s. Durée d'environ 8 s (un peu plus lente
  // en dessous de 25 m/s, un peu plus courte au-dessus) ; les ondes ne vont jamais plus vite que CSMAX à l'écran :
  // sous 3 m/s environ la voiture n'a donc pas le temps de sortir, l'animation s'arrête quand même.
  // Récepteur : au bout de la route (approche), au début (éloignement) ou au milieu, au bord de la route (les deux).
  function carS(){return st.H/260}
  function plan(){
    var W=st.W,H=st.H,s=carS(),m=st.mode,M=st.v/VS,r=M<1?Math.sqrt(M):M,half=52*s;
    var xR=m==='elo'?30*s+8:m==='dbl'?W/2:W-30*s-8,x0=m==='elo'?xR+half+46*s:Math.max(half+10,64*s),xEnd=W+half+8,L=xEnd-x0;
    var T=st.v<=0?8:st.v<25?8+1.2*(1-st.v/25):8*Math.pow(25/st.v,.08);
    var CSMAX=W/.9,u=L/T,cs=r>0?u/r:CSMAX;
    if(cs>CSMAX){cs=CSMAX;u=r*CSMAX}
    var tExit=u>0?L/u:Infinity,tEnd=tExit<=T*1.02?tExit:T,tA=m==='elo'||u<=0?Infinity:(xR-x0)/u,tCut=m==='app'?Math.min(tA,tEnd):tEnd,
        lam=Math.max(26,Math.min(44,W/16)),d0=Math.abs(xR-x0),P={x0:x0,xR:xR,u:u,cs:cs,r:r,lam:lam,Te:lam/cs,tA:tA,tCut:tCut};
    if(sup()){P.tR0=tA;if(m==='app'){P.tREnd=d0/cs;tEnd=Math.max(tEnd,P.tREnd+.6)}else P.tREnd=tEnd}   // BOUM à l'arrivée, puis les ondes restées derrière
    else{P.tR0=d0/cs;P.tREnd=m==='app'?tCut:tEnd}
    P.tEnd=tEnd;P.yc=H*.93-28*s;P.yb=H*.93;P.yp=m==='dbl'?H*.735:P.yb;
    return P;
  }
  function carX(t){var P=st.P;return P.x0+P.u*Math.min(t,P.tEnd)}

  /* ---------- scène ---------- */
  function size(){
    var d=window.devicePixelRatio||1,w=cv.clientWidth,gw=cg.clientWidth;if(!w||!gw)return;
    st.W=w;st.H=cv.clientHeight||260;cv.width=w*d;cv.height=st.H*d;c.setTransform(d,0,0,d,0,0);
    st.GW=gw;st.GH=cg.clientHeight||150;cg.width=gw*d;cg.height=st.GH*d;g.setTransform(d,0,0,d,0,0);
    drawBg();st.P=plan();st.dirty=true;place();
  }
  // décor : crépuscule violet, collines, route
  function drawBg(){
    var d=window.devicePixelRatio||1,W=st.W,H=st.H,b,r=Utils.rng(11),top=H*.7;bgc.width=W*d;bgc.height=H*d;b=bgc.getContext('2d');b.setTransform(d,0,0,d,0,0);
    var sk=b.createLinearGradient(0,0,0,top);sk.addColorStop(0,'#150F28');sk.addColorStop(.6,'#2E1E4A');sk.addColorStop(1,'#5A3466');b.fillStyle=sk;b.fillRect(0,0,W,top);
    for(var i=0;i<70;i++){b.fillStyle='rgba(255,255,255,'+(.2+r()*.5)+')';b.beginPath();b.arc(r()*W,r()*top*.7,.5+r()*.9,0,TWO);b.fill()}
    function hills(amp,n,col){b.fillStyle=col;b.beginPath();b.moveTo(0,top);for(var i=0;i<=n;i++){var x=i*W/n;b.lineTo(x,top-amp*(.3+.7*r()))}b.lineTo(W,top);b.closePath();b.fill()}
    hills(H*.22,7,'#3A2652');hills(H*.13,9,'#26193D');
    var rd=b.createLinearGradient(0,top,0,H);rd.addColorStop(0,'#33303D');rd.addColorStop(1,'#1E1C25');b.fillStyle=rd;b.fillRect(0,top,W,H-top);
    b.fillStyle='rgba(255,255,255,.28)';b.fillRect(0,top,W,2);
    b.fillStyle='rgba(255,255,255,.5)';for(var x=6;x<W;x+=34)b.fillRect(x,H*.8,18,3);
  }
  function rr(x,y,w,h,rd){c.beginPath();c.moveTo(x+rd,y);c.arcTo(x+w,y,x+w,y+h,rd);c.arcTo(x+w,y+h,x,y+h,rd);c.arcTo(x,y+h,x,y,rd);c.arcTo(x,y,x+w,y,rd);c.closePath();c.fill()}
  function poly(p){c.beginPath();p.forEach(function(q,i){i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.closePath();c.fill()}
  // voiture vue de côté, tournée vers la droite ; x : centre, yb : bas des roues
  function car(x,yb,s,rot,horn){
    c.save();c.translate(x,yb);c.scale(s,s);
    c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(0,0,50,4,0,0,TWO);c.fill();
    c.fillStyle='#E5483A';poly([[-30,-33],[-19,-52],[17,-52],[33,-33]]);rr(-52,-35,104,24,9);
    c.fillStyle='#A9DDF7';poly([[-25,-35],[-16,-48],[-3,-48],[-3,-35]]);poly([[1,-35],[1,-48],[14,-48],[26,-35]]);
    c.fillStyle='#FF7F66';c.fillRect(-48,-30,96,3);
    c.fillStyle='#B0172A';c.fillRect(-52,-31,4,7);
    c.fillStyle='#FFE680';c.fillRect(47,-31,5,7);
    if(horn){c.fillStyle='rgba(255,230,128,.22)';c.beginPath();c.moveTo(52,-28);c.lineTo(80,-40);c.lineTo(80,-14);c.closePath();c.fill()}
    [-31,31].forEach(function(wx){c.fillStyle='#15151C';c.beginPath();c.arc(wx,-10,10,0,TWO);c.fill();c.fillStyle='#B9BCC8';c.beginPath();c.arc(wx,-10,4.5,0,TWO);c.fill();
      c.strokeStyle='#5A5D68';c.lineWidth=2;c.beginPath();for(var k=0;k<3;k++){var a=rot+k*TWO/3;c.moveTo(wx+Math.cos(a)*4.5,-10+Math.sin(a)*4.5);c.lineTo(wx+Math.cos(a)*8.5,-10+Math.sin(a)*8.5)}c.stroke()});
    c.restore();
  }
  function label(t,x,y){c.font='800 11px Figtree,sans-serif';var w=c.measureText(t).width+14;c.fillStyle='rgba(10,8,20,.72)';rr(x-w/2,y-15,w,19,9);c.fillStyle='#E4CCF5';c.textAlign='center';c.fillText(t,x,y-2)}
  function draw(){
    var P=st.P,W=st.W,H=st.H,s=carS(),t=st.t,run=st.state!=='idle';
    c.drawImage(bgc,0,0,W,H);
    // fronts d'onde : un cercle par émission, centré là où était la voiture ; fondu rapide quand le klaxon s'arrête
    if(run){var FADE=.18,maxR=Math.hypot(W,H),k0=Math.max(0,Math.ceil((t-maxR/P.cs)/P.Te)),k1=Math.floor(Math.min(t,P.tCut+FADE)/P.Te);
      c.lineWidth=2;
      for(var k=k0;k<=k1;k++){var te=k*P.Te,R=P.cs*(t-te);if(R<=0||R>maxR)continue;
        var f=te>P.tCut?1-(te-P.tCut)/FADE:1,a=.6*Math.sqrt(1-R/maxR)*f;if(a<=.01)continue;
        c.strokeStyle='rgba(225,200,255,'+a.toFixed(3)+')';c.beginPath();c.arc(P.x0+P.u*te,P.yc,R,0,TWO);c.stroke()}}
    // récepteur (secoué par le BOUM), tourné vers la voiture qui arrive ; dessiné avant la voiture, qui passe devant lui
    var ha=t-P.tA,bm=st.boom&&ha>=0&&ha<.9,dx=bm?4*s*Math.sin(ha*60)*Math.exp(-ha*5):0;
    Sprites.person(c,P.xR+dx,P.yp,s*.78,'air',st.mode!=='elo');
    label('Récepteur',P.xR,P.yp-102*s);
    var x=run?carX(t):P.x0;car(x,P.yb,s,(x-P.x0)/(10*s),run&&t<P.tCut);
    if(bm){var k=ha/.9,R0=(30+120*k)*s,gr=c.createRadialGradient(P.xR,P.yc,0,P.xR,P.yc,R0);gr.addColorStop(0,'rgba(255,250,220,'+(.85*(1-k))+')');gr.addColorStop(1,'rgba(255,200,120,0)');
      c.fillStyle=gr;c.beginPath();c.arc(P.xR,P.yc,R0,0,TWO);c.fill();
      var fs=Math.round((26+18*Math.min(1,k*4))*s);c.font='800 '+fs+'px Sora,Figtree,sans-serif';c.textAlign='center';c.lineWidth=5;c.strokeStyle='rgba(30,10,40,'+(1-k)+')';c.fillStyle='rgba(255,236,150,'+(1-k)+')';
      var bx=Math.max(70*s,Math.min(W-70*s,P.xR)),by=H*.36;c.strokeText('BOUM !',bx,by);c.fillText('BOUM !',bx,by)}
  }
  function place(){var a=$('dp-go');a.style.visibility=st.state==='run'?'hidden':'visible';a.style.left='50%';a.style.top=Math.round(st.H*.36)+'px'}

  /* ---------- graphique ---------- */
  function fmtMs(t){var m=t*1000;return(m<10?m.toFixed(1):String(Math.round(m))).replace('.',',')+' ms'}
  // durée affichée : de quoi voir les deux courbes se séparer d'une demi-période sur la largeur (3 à 8 périodes émises ;
  // à basse vitesse, le décalage reste petit mais visible)
  function fenetre(){var d=ecart();return(d>1e-9?clamp(.5/d,3,8):4)/FE}
  // ph : phase en périodes ; la courbe défile vers la droite quand ph augmente
  function curve(x0,w,t1,f,ph,b,A,col,lw,glow){
    var c=g,pp=w/(t1*f);                            // pixels par période
    c.strokeStyle=col;c.lineWidth=lw;
    if(glow){c.shadowColor=col;c.shadowBlur=8}
    if(pp<3){c.fillStyle=col;c.globalAlpha=.35;c.fillRect(x0,b-A,w,2*A);c.globalAlpha=1;c.beginPath();c.moveTo(x0,b-A);c.lineTo(x0+w,b-A);c.moveTo(x0,b+A);c.lineTo(x0+w,b+A);c.stroke()}   // trop de vibrations pour les dessiner
    else{c.beginPath();for(var x=0;x<=w;x+=.75){var y=b-A*Math.sin(TWO*(f*t1*x/w-ph));x?c.lineTo(x0+x,y):c.moveTo(x0+x,y)}c.stroke()}
    c.shadowBlur=0;
  }
  function boxText(lines,W,b){
    var c=g;c.font='800 12px Figtree,sans-serif';var w=0;lines.forEach(function(l){w=Math.max(w,c.measureText(l).width)});w=Math.min(W-16,w+24);
    var h=lines.length*17+12;c.fillStyle='rgba(12,6,22,.86)';c.strokeStyle='rgba(207,168,244,.6)';c.lineWidth=1.5;c.beginPath();c.roundRect?c.roundRect(W/2-w/2,b-h/2,w,h,10):c.rect(W/2-w/2,b-h/2,w,h);c.fill();c.stroke();
    c.fillStyle='#F1E2FF';c.textAlign='center';lines.forEach(function(l,i){c.fillText(l,W/2,b-h/2+21+i*17)});
  }
  function drawGraph(){
    var c=g,W=st.GW,H=st.GH,P=st.P,b=(H-18)/2+2,A=b-12,t=st.t,cap='';
    c.fillStyle='#050C11';c.fillRect(0,0,W,H);
    c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=1;c.setLineDash([2,5]);c.beginPath();c.moveTo(8,b);c.lineTo(W-8,b);c.stroke();c.setLineDash([]);
    if(st.state==='idle'){c.fillStyle='rgba(228,204,245,.75)';c.font='700 12px Figtree,sans-serif';c.textAlign='center';c.fillText('Démarre la voiture pour voir les deux sons.',W/2,b-8);setCap('');return}
    var recu=t>=P.tR0,fr=recu?fRecue(t):null,t1=fenetre(),w=W-20,mur=st.mode==='app'&&st.v>=VS;
    curve(10,w,t1,FE,st.phe,b,A,'#FFB26B',3.4,true);
    if(fr!=null)curve(10,w,t1,fr,st.phr,b,A,'#5FE0D2',1.8,false);
    c.fillStyle='rgba(233,238,242,.6)';c.font='700 10px Figtree,sans-serif';c.textAlign='left';c.fillText('0 ms',10,H-5);c.textAlign='right';c.fillText(fmtMs(t1),10+w,H-5);
    if(mur){
      if(recu)boxText(st.v===VS?['Mur du son atteint : toutes les ondes','arrivent en même temps. BOUM !']:['Mur du son dépassé : la voiture arrive avant','son propre son. BOUM, puis le klaxon à l\'envers.'],W,b);
      cap=recu?'Au mur du son et au-delà, la formule ne s\'applique plus.':'Le son n\'a pas encore atteint le récepteur…';
    }else if(!recu)cap='Le son n\'a pas encore atteint le récepteur…';
    else if(fr>20000)cap='Ultrasons : le son reçu est trop aigu pour être entendu.';
    else if(fr>17000)cap='Son reçu extrêmement aigu : la plupart des oreilles ne l\'entendent plus.';
    else if(sup())cap='Après le BOUM, le récepteur reçoit le son de la voiture qui s\'éloigne.';
    else if(st.v===0)cap='Les deux courbes sont confondues.';
    else cap='Les deux sons partent ensemble, puis se décalent.';
    setCap(cap);
  }
  var lastCap=null;function setCap(t){if(t!==lastCap){lastCap=t;$('dp-cap').textContent=t}}
  // Défilement (comme le graphique des caractéristiques du son) : la courbe reçue apparaît en phase avec l'émise,
  // puis chacune avance au rythme de sa propre fréquence, ce qui les décale peu à peu
  function phases(dt){
    st.phe+=VE*dt;
    var fr=st.t>=st.P.tR0?fRecue(st.t):null;
    if(fr==null){st.recOn=false;return}
    if(!st.recOn){st.recOn=true;st.phr=st.phe;return}
    st.phr+=VE*fr/FE*dt;
  }

  /* ---------- son ---------- */
  // volume : plus doux dans l'aigu, fondu vers le silence entre 14 000 et 17 000 Hz
  function gainFor(f){var a=.22;if(f>1500)a*=Math.sqrt(1500/f);if(f>14000)a*=Math.max(0,(17000-f)/3000);return a}
  function target(){
    if(st.state!=='run')return null;var P=st.P,t=st.t;
    if(!st.rec)return t<P.tCut?FE:null;
    if(t<P.tR0||t>=P.tREnd)return null;
    if(st.mode==='app'&&st.v>=VS)return st.v>VS?fEnvers():null;
    return fRecue(t);
  }
  function audio(){
    if(!st.audio)return;var f=target(),k=f==null?'0':f+'';if(k===st.tone)return;st.tone=k;
    if(f!=null)st.lastF=f;Tone.set(st.lastF||FE,f==null?0:gainFor(f));
  }
  function whoUI(){
    var w=$('dp-who');w.disabled=!st.audio;w.setAttribute('aria-checked',st.rec);$('dp-who-row').classList.toggle('off',!st.audio);
    $('dp-l-src').classList.toggle('on',st.audio&&!st.rec);$('dp-l-rec').classList.toggle('on',st.audio&&st.rec);
    var b=$('dp-audio');b.setAttribute('aria-pressed',st.audio);b.textContent=st.audio?'Couper le son':'Écouter';
  }
  function audioOff(){if(st.audio){st.audio=false;Tone.stop()}st.tone=null;whoUI()}

  /* ---------- déroulement ---------- */
  function msg(t,ok){var m=$('dp-msg');m.textContent=t;m.className='ex-feedback'+(ok?' ok':'')}
  function once(k,t){if(!st.said[k]){st.said[k]=1;msg(t)}}
  // cran du milieu (approche puis éloignement) : les deux mots sont allumés
  function sensUI(){
    var s=$('dp-sens');s.setAttribute('aria-valuenow',MODES.indexOf(st.mode));s.setAttribute('aria-valuetext',NOM[st.mode]);
    $('dp-l-app').classList.toggle('on',st.mode!=='elo');$('dp-l-elo').classList.toggle('on',st.mode!=='app');
  }
  function setMode(m){if(m===st.mode)return;st.mode=m;sensUI();reset()}
  function reset(){
    st.state='idle';st.t=0;st.boom=false;st.said={};st.P=plan();scr.dataset.etat='idle';
    $('dp-go').textContent='Démarrer';place();msg('Règle la vitesse et le sens, puis appuie sur Démarrer.');st.dirty=true;audio();
  }
  function go(){
    Sound.unlock();st.P=plan();st.t=0;st.boom=false;st.said={};st.state='run';st.phe=st.phr=0;st.recOn=false;
    scr.dataset.vitesse=String(st.v);scr.dataset.sens=SENS[st.mode];scr.dataset.etat='run';
    place();msg(st.v===0?'La voiture est à l\'arrêt et klaxonne…':'La voiture roule en klaxonnant…');st.dirty=true;
  }
  function step(dt){
    var P=st.P,t0=st.t;st.t+=dt;var t=st.t;
    if(st.state!=='run')return;
    phases(dt);
    if(sup()){if(t0<P.tA&&t>=P.tA){st.boom=true;if(st.audio&&st.rec)Sound.boom('air',30,1);
        msg(st.v===VS?'BOUM ! La voiture roule à la vitesse du son : toutes ses ondes arrivent en même temps.':'BOUM ! La voiture va plus vite que le son : elle arrive avant lui.')}}
    else{if(t>=P.tR0)once('recu','Le son atteint le récepteur.');if(t>=P.tA)once('cut',st.mode==='app'?'La voiture arrive au récepteur : fin du klaxon.':'La voiture passe devant le récepteur.')}
    if(t>=P.tEnd){st.state='done';scr.dataset.etat='done';$('dp-go').textContent='Rejouer';place();
      msg('Animation terminée : change la vitesse ou le sens, ou rejoue-la.',true)}
  }
  function loop(now){
    if(!st.run)return;var dt=Math.min(.05,(now-st.last)/1000||0);st.last=now;
    var live=st.state==='run'||(st.state==='done'&&st.t<st.P.tEnd+2.5);
    if(live){step(dt);st.dirty=true}
    audio();
    if(st.dirty){st.dirty=false;draw();drawGraph()}
    requestAnimationFrame(loop);
  }

  /* ---------- commandes ---------- */
  function fmtV(v){return String(v).replace('.',',')}
  function commit(){
    var f=$('dp-v'),v=parseFloat(String(f.value).replace(',','.').replace(/\s/g,''));
    if(isNaN(v)||v<0||v>VMAX){f.value=fmtV(st.v);msg('Écris une vitesse entre 0 et '+VMAX+' m/s.');return}
    v=Math.round(v*10)/10;f.value=fmtV(v);if(v!==st.v||st.state!=='idle'){st.v=v;reset()}
  }
  $('dp-v').addEventListener('change',commit);
  $('dp-v').addEventListener('keydown',function(e){if(e.key==='Enter'){commit();this.blur()}});
  // interrupteur à 3 crans : on touche le cran voulu (ou le mot Approche / Éloignement) ; flèches au clavier
  var tri=$('dp-sens');
  tri.addEventListener('click',function(e){var r=tri.getBoundingClientRect(),k=Math.floor(3*(e.clientX-r.left)/r.width);setMode(MODES[clamp(k,0,2)])});
  tri.addEventListener('keydown',function(e){var d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){setMode(MODES[clamp(MODES.indexOf(st.mode)+d,0,2)]);e.preventDefault()}});
  $('dp-l-app').addEventListener('click',function(){setMode('app')});
  $('dp-l-elo').addEventListener('click',function(){setMode('elo')});
  $('dp-go').addEventListener('click',function(){commit();go()});
  $('dp-audio').addEventListener('click',function(){
    if(st.audio){audioOff();return}
    Sound.unlock();var s=Tone.start(FE,0);if(s==='none'){msg('Le son n\'est pas disponible sur cet appareil.');return}
    st.audio=true;st.tone=null;whoUI();audio();
  });
  $('dp-who').addEventListener('click',function(){if(!st.audio)return;st.rec=!st.rec;st.tone=null;whoUI();audio()});
  window.addEventListener('resize',function(){if(st.run)size()});

  /* ---------- fenêtre « Formule » ---------- */
  var T='font-family="Figtree,sans-serif" font-weight="700"';
  function svg(h,inner){return'<svg viewBox="0 0 320 '+h+'" width="100%" role="img" aria-hidden="true" style="display:block;margin:10px 0">'+inner+'</svg>'}
  function wp(x,y,w,a,n){var d='',N=Math.max(24,Math.round(n*16));for(var i=0;i<=N;i++)d+=(i?'L':'M')+(x+w*i/N).toFixed(1)+' '+(y-a*Math.sin(TWO*n*i/N)).toFixed(1);return d}
  function strip(y,n,col,lab){return'<rect x="8" y="'+(y+12)+'" width="304" height="30" rx="8" fill="#0A0F13" stroke="#2A343C"/><path d="'+wp(14,y+27,292,10,n)+'" fill="none" stroke="'+col+'" stroke-width="2.2"/><text x="10" y="'+(y+8)+'" font-size="11" '+T+' fill="'+col+'">'+lab+'</text>'}
  function carSvg(x,y){return'<g transform="translate('+x+' '+y+') scale(.34)"><path d="M-30 -33 L-19 -52 L17 -52 L33 -33 Z" fill="#E5483A"/><rect x="-52" y="-35" width="104" height="24" rx="9" fill="#E5483A"/>'+
    '<path d="M-25 -35 L-16 -48 L-3 -48 L-3 -35 Z M1 -35 L1 -48 L14 -48 L26 -35 Z" fill="#A9DDF7"/><circle cx="-31" cy="-10" r="10" fill="#15151C"/><circle cx="31" cy="-10" r="10" fill="#15151C"/><circle cx="-31" cy="-10" r="4.5" fill="#B9BCC8"/><circle cx="31" cy="-10" r="4.5" fill="#B9BCC8"/></g>'}
  // ondes d'une source qui roule vers la droite : chaque cercle est centré là où était la voiture quand elle l'a émis
  function scheme(){
    var lam=20,r=.5,xc=176,y=86,o='';
    for(var k=0;k<4;k++){var R=(4-k)*lam,cx=xc-(4-k)*lam*r;o+='<circle cx="'+cx+'" cy="'+y+'" r="'+R+'" fill="none" stroke="#CFA8F4" stroke-opacity="'+(.4+.15*k).toFixed(2)+'" stroke-width="2"/>'}
    return svg(196,o+carSvg(xc,y+8)+'<path d="M'+(xc+22)+' '+(y+20)+' h24 m-6 -5 l6 5 l-6 5" fill="none" stroke="#E4CCF5" stroke-width="2.2"/>'+
      '<text x="316" y="190" text-anchor="end" font-size="11" '+T+' fill="#5FE0D2">devant : ondes resserrées</text><text x="4" y="190" font-size="11" '+T+' fill="#B79CFF">derrière : ondes écartées</text>');
  }
  function formule(){
    return'<p>Quand la <b class="t-dpe">source</b> d\'un son se déplace (ici la voiture qui klaxonne), ses ondes ne sont plus espacées de la même façon <b>devant</b> et <b>derrière</b> elle.</p>'+scheme()+
      '<p><b class="t-dpv">La voiture s\'approche</b> du récepteur : les ondes sont <b>resserrées</b>, elles arrivent plus souvent. La <b class="t-dpr">fréquence reçue</b> est <b>plus grande</b> que la <b class="t-dpe">fréquence émise</b> : le son entendu est plus <b class="t-aigu">aigu</b>.</p>'+
      svg(100,strip(0,5,'#FFB26B','Son émis par la voiture')+strip(50,7.5,'#5FE0D2','Son reçu quand elle s\'approche : plus de vibrations'))+
      '<p><b class="t-dpv">La voiture s\'éloigne</b> du récepteur : les ondes sont <b>écartées</b>, elles arrivent moins souvent. La <b class="t-dpr">fréquence reçue</b> est <b>plus petite</b> que la <b class="t-dpe">fréquence émise</b> : le son entendu est plus <b class="t-grave">grave</b>.</p>'+
      svg(100,strip(0,5,'#FFB26B','Son émis par la voiture')+strip(50,3.3,'#5FE0D2','Son reçu quand elle s\'éloigne : moins de vibrations'))+
      '<p>Une seule formule permet de calculer la fréquence reçue dans les deux cas :</p>'+
      '<div class="dp-eqn"><span><span class="t-dpr">f<sub>r</sub></span> = <span class="t-dpe">f<sub>e</sub></span> ×</span><span class="frac"><span><span class="t-dps">v<sub>s</sub></span></span><hr><span><span class="t-dps">v<sub>s</sub></span> − <span class="t-dpv">v</span></span></span></div>'+
      '<ul class="dp-def"><li><b class="t-dpr">f<sub>r</sub></b> : fréquence reçue (en Hz)</li><li><b class="t-dpe">f<sub>e</sub></b> : fréquence émise (en Hz)</li>'+
      '<li><b class="t-dps">v<sub>s</sub></b> : vitesse du son (en m/s), très souvent <b>340 m/s</b> dans l\'air</li>'+
      '<li><b class="t-dpv">v</b> : vitesse de l\'émetteur (en m/s), <b>positive</b> quand il s\'approche, <b>négative</b> quand il s\'éloigne</li></ul>'+
      '<div class="dp-ex"><p><b>Exemple :</b> une sirène émet un son de 1&nbsp;000&nbsp;Hz et roule à 30&nbsp;m/s.</p>'+
      '<p>Elle s\'approche : v&nbsp;=&nbsp;30&nbsp;m/s, donc f<sub>r</sub>&nbsp;=&nbsp;1&nbsp;000&nbsp;×&nbsp;340&nbsp;/&nbsp;(340&nbsp;−&nbsp;30) ≈&nbsp;<b class="t-dpr">1&nbsp;097&nbsp;Hz</b> (plus aigu).</p>'+
      '<p>Elle s\'éloigne : v&nbsp;=&nbsp;−30&nbsp;m/s, donc f<sub>r</sub>&nbsp;=&nbsp;1&nbsp;000&nbsp;×&nbsp;340&nbsp;/&nbsp;(340&nbsp;+&nbsp;30) ≈&nbsp;<b class="t-dpr">919&nbsp;Hz</b> (plus grave).</p></div>'+
      '<p>Si l\'émetteur s\'approche à la vitesse du son (<b>v = v<sub>s</sub></b>), c\'est le <b>mur du son</b> : toutes les ondes arrivent en même temps sur le récepteur (BOUM !) et la formule ne s\'applique plus.</p>';
  }
  $('dp-formule').addEventListener('click',function(){
    var ov=$('modal');document.querySelector('#modal .ov-panel').className='ov-panel screen--doppler';
    $('md-t').textContent='L\'effet Doppler';$('md-b').innerHTML=formule();ov.classList.add('open');$('md-x').focus({preventScroll:true});document.querySelector('#modal .ov-panel').scrollTop=0;
  });

  function start(){st.run=true;st.last=performance.now();sensUI();whoUI();size();reset();requestAnimationFrame(loop)}
  function stop(){if(!st.run)return;st.run=false;audioOff();st.state='idle';scr.dataset.etat='idle'}
  sensUI();
  return{start:start,stop:stop};
})();
