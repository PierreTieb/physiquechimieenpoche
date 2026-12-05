/* « Comment marchent les aimants ? » : un aimant et la Terre en suspension dans l'espace (three.js r128, lib/three.min.js, chargé à la première ouverture).
   Écran de choix : les deux objets flottent, on ne les fait pas tourner ; toucher l'un d'eux le place au centre, l'autre s'en va.
   Exploration : la caméra tourne seule, lentement, autour de l'objet ; l'élève la fait tourner au doigt ou à la souris. Des points lumineux apparaissent
   un par un autour de l'objet : amener un point face à soi (il est légèrement « aimanté » vers le centre quand on s'en approche) ouvre son explication
   (js/aimant-notes.js, js/terre-notes.js) et fait apparaître le point suivant ailleurs. Un point lu porte une coche jaune. Aucune autre action n'est demandée.
   La Terre explorée se redresse (axe de rotation vertical, affiché) et perd un quart de sa sphère, du pôle Nord au pôle Sud, pour montrer ses couches. */
(()=>{const $=id=>document.getElementById(id),sec=$('mag'),cv=$('mag-c'),hint=$('mag-hint'),pan=$('mag-panel'),load=$('mag-load'),
  title=$('mag-title'),dots=$('mag-dots'),tagM=$('mag-tag-m'),tagE=$('mag-tag-e'),R=Math.PI/180,TAU=2*Math.PI,
  cl=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)},
  ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),
  side=matchMedia('(min-aspect-ratio: 1/1)');
/* les deux objets : points lumineux (azimut, hauteur en degrés, dans l'ordre d'apparition), rayon des points, recul de la caméra (panneau fermé / ouvert),
   position de départ de la caméra. Aimant couché le long de x (Nord vers +x) ; Terre droite, la part retirée face à +z (azimut 0). */
const SUJ={
  aimant:{le:'l’aimant',titre:['L’aimant','Les secrets de l’aimant'],spots:[[25,20],[160,30],[215,-24],[322,26]],pr:2.35,fit:[2.75,2.15],start:[-15,16],notes:window.AIMANT_NOTES},
  terre:{le:'la Terre',titre:['La Terre','Les secrets de la Terre'],spots:[[22,8],[118,-26],[205,14],[290,56],[330,22],[160,-46]],pr:1.95,fit:[2.75,2.45],start:[-38,14],notes:window.TERRE_NOTES}};
const FOV=40,AUTO=.13,ZONE=20*R,OPEN=2.5*R,LEAVE=12*R,FREE=28*R,ER=1.35,TILT=23*R,
  CUT0=45*R,CUT1=135*R;   // part retirée : de 45° à 135° autour de l'axe (repère de three.js, centrée sur +z)
let T,rd,scene,cam,stars,texDot,texChk,magnet,earth,eTilt,eSpin,wedge,eFix,axisMat,axisLbl=[];
let state='off',cur='aimant',W=1,H=1,raf=0,last=0,time=0,tState=0,built=false,poseC=null,poseX=null;
let az=0,el=0,dist=10,vaz=0,vel=0,drag=null,down=null,lastTouch=-1e9,offX=0,offY=0,lit=0,trans=null,openI=-1,hideTok=0,hintTok=0;
let tilt=TILT,spin=0,cut=0;   // inclinaison et rotation de la Terre, part retirée (0 : en place, 1 : partie)
for(const k in SUJ){const s=SUJ[k];s.SP=s.spots.map(([a,e])=>({az:a*R,el:e*R}));s.P=s.spots.map(()=>({st:'off',t0:0,block:false,d:9}));s.spr=[];s.arrowData=[]}
const S=()=>SUJ[cur];

const dirOf=(a,e)=>new T.Vector3(Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a));

/* ---------- textures dessinées ---------- */
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=4;return t}
function letterTex(ch){return canvasTex(128,128,(x,w,h)=>{x.font='700 104px Fredoka, Nunito, sans-serif';x.textAlign='center';x.textBaseline='middle';
  x.fillStyle='rgba(0,0,0,.18)';x.fillText(ch,w/2+3,h/2+8);x.fillStyle='#fff';x.fillText(ch,w/2,h/2+5)})}
function labelTex(txt){return canvasTex(512,96,(x,w,h)=>{x.font='800 38px Nunito, sans-serif';const tw=x.measureText(txt).width+40;x.fillStyle='rgba(20,24,48,.62)';
  x.beginPath();x.moveTo((w-tw)/2+24,8);x.arcTo((w+tw)/2,8,(w+tw)/2,h-8,24);x.arcTo((w+tw)/2,h-8,(w-tw)/2,h-8,24);x.arcTo((w-tw)/2,h-8,(w-tw)/2,8,24);x.arcTo((w-tw)/2,8,(w+tw)/2,8,24);x.fill();
  x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,h/2+2)})}
function earthTex(){const t=canvasTex(2048,1024,(x,w,h)=>{
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#5CB6EE');g.addColorStop(.5,'#2E8EDF');g.addColorStop(1,'#5CB6EE');x.fillStyle=g;x.fillRect(0,0,w,h);
  const pr=(lo,la)=>[(lo+180)/360*w,(90-la)/180*h];
  if(typeof LAND!='undefined'){
    const l=document.createElement('canvas');l.width=w;l.height=h;const y=l.getContext('2d'),path=()=>{y.beginPath();for(const r of LAND){for(let i=0;i<r.length;i+=2){const[p,q]=pr(r[i],r[i+1]);i?y.lineTo(p,q):y.moveTo(p,q)}y.closePath()}};
    // contour clair « cartoon » autour des côtes, puis les terres, puis la neige des pôles
    path();y.lineJoin='round';y.strokeStyle='rgba(190,235,255,.55)';y.lineWidth=14;y.stroke();
    path();y.fillStyle='#6CC24A';y.fill();y.strokeStyle='#4D9A35';y.lineWidth=4;y.stroke();
    y.globalCompositeOperation='source-atop';y.fillStyle='#F4FBFF';y.fillRect(0,0,w,pr(0,71)[1]);y.fillRect(0,pr(0,-60)[1],w,h);
    x.drawImage(l,0,0)}
  x.fillStyle='#F4FBFF';x.fillRect(0,0,w,pr(0,84)[1]);x.fillRect(0,pr(0,-80)[1],w,h)});
  // la part retirée tombe sur l'Atlantique : l'Amérique d'un côté de la coupe, l'Europe et l'Afrique de l'autre
  t.wrapS=T.RepeatWrapping;t.offset.x=.139;return t}
function cloudTex(){const t=canvasTex(1024,512,(x,w,h)=>{x.fillStyle='#fff';let s=11;const r=()=>(s=(s*9301+49297)%233280)/233280;
  for(let i=0;i<26;i++){const cx=r()*w,cy=h*(.18+r()*.64),n=3+r()*4|0;x.globalAlpha=.9;
    for(let j=0;j<n;j++){x.beginPath();x.ellipse(cx+j*18-n*9,cy+(r()-.5)*10,16+r()*18,9+r()*8,0,0,7);x.fill()}}});t.wrapS=T.RepeatWrapping;return t}
/* coupe de la Terre : croûte (élargie pour être visible), manteau, noyau externe liquide, graine ; rayons des couches profondes à l'échelle */
function layersTex(){return canvasTex(1024,1024,(x,w)=>{const c=w/2,ring=(r,f)=>{x.beginPath();x.arc(c,c,r,0,TAU);x.fillStyle=f;x.fill()},
  rad=(r0,r1,a,b)=>{const g=x.createRadialGradient(c,c,r0,c,c,r1);g.addColorStop(0,a);g.addColorStop(1,b);return g},line=r=>{x.beginPath();x.arc(c,c,r,0,TAU);x.strokeStyle='rgba(60,20,0,.28)';x.lineWidth=4;x.stroke()};
  ring(c,'#8A5A35');ring(c*.955,rad(c*.546,c*.955,'#D24A24','#F39A45'));ring(c*.546,rad(c*.19,c*.546,'#FFE07A','#FFB82A'));ring(c*.19,rad(0,c*.19,'#FFFFFF','#FFEE9A'));
  // remous clairs dans le fer liquide
  x.strokeStyle='rgba(255,250,210,.55)';x.lineWidth=7;x.lineCap='round';for(let i=0;i<7;i++){const a=i/7*TAU,r=c*(.3+.17*(i%3)/2);x.beginPath();x.arc(c,c,r,a,a+.7);x.stroke()}
  line(c*.955);line(c*.546);line(c*.19)})}
function haloTex(){return canvasTex(256,256,(x,w)=>{const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);
  g.addColorStop(0,'rgba(120,180,255,0)');g.addColorStop(.6,'rgba(120,180,255,0)');g.addColorStop(.655,'rgba(150,200,255,.55)');g.addColorStop(.75,'rgba(120,180,255,.18)');g.addColorStop(1,'rgba(120,180,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)})}
/* point lumineux : cœur blanc et halo bleuté ; point lu : coche jaune lumineuse */
function dotTex(){return canvasTex(128,128,(x,w)=>{let g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.2,'rgba(255,255,255,1)');
  g.addColorStop(.36,'rgba(190,220,255,.6)');g.addColorStop(1,'rgba(150,190,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)})}
function checkTex(){return canvasTex(128,128,(x,w)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,216,77,.55)');g.addColorStop(.5,'rgba(255,200,60,.2)');g.addColorStop(1,'rgba(255,200,60,0)');
  x.fillStyle=g;x.fillRect(0,0,w,w);x.lineCap=x.lineJoin='round';const ck=()=>{x.beginPath();x.moveTo(38,66);x.lineTo(56,84);x.lineTo(92,44);x.stroke()};
  x.shadowColor='#FFC83A';x.shadowBlur=14;x.strokeStyle='#FFE27A';x.lineWidth=15;ck();x.shadowBlur=0;x.strokeStyle='#FFF6CC';x.lineWidth=6;ck()})}

/* ---------- lignes de champ (tubes qui s'effacent au loin) et petites flèches jaunes qui y circulent ---------- */
function field(s,parent,paths){s.lineMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false});
  paths.forEach(pts=>{const c=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(c,Math.max(40,pts.length>>1),.011,5,false),pos=g.attributes.position,col=[];
    for(let i=0;i<pos.count;i++){const d=Math.hypot(pos.getX(i),pos.getY(i),pos.getZ(i)),f=1-sm(5,8.5,d);col.push(.08+.6*f,.1+.68*f,.24+.76*f)}  // s'efface vers la couleur du fond
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));parent.add(new T.Mesh(g,s.lineMat));
    const len=c.getLength(),n=Math.max(1,Math.round(len/1.7));for(let j=0;j<n;j++)s.arrowData.push({c,len,u0:j/n})});
  s.arrows=new T.InstancedMesh(new T.ConeGeometry(.042,.13,10),new T.MeshBasicMaterial({color:0xFFD84D}),s.arrowData.length);
  s.arrows.instanceMatrix.setUsage(T.DynamicDrawUsage);s.arrows.frustumCulled=false;s.arrows.visible=false;parent.add(s.arrows)}
/* sphère partielle dont la texture reste à sa place (three.js étale sinon la texture sur la seule partie construite) */
function partSphere(r,p0,pl,mat,ws,hs){const g=new T.SphereGeometry(r,ws,hs,p0,pl),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,(p0+uv.getX(i)*pl)/TAU);return new T.Mesh(g,mat)}
/* face de coupe : demi-disque dans le plan vertical qui contient la direction phi (repère des sphères de three.js) */
function cutFace(phi,mat){const m=new T.Mesh(new T.CircleGeometry(ER,96,-Math.PI/2,Math.PI),mat);m.rotation.y=phi+Math.PI;return m}

/* ---------- construction de la scène ---------- */
function build(){T=THREE;rd=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});rd.setClearColor(0,0);
  scene=new T.Scene();cam=new T.PerspectiveCamera(FOV,1,.1,300);scene.add(cam);
  scene.add(new T.HemisphereLight(0xe6eeff,0x1b2040,.75));const key=new T.DirectionalLight(0xffffff,.95);key.position.set(3,5,4);cam.add(key);
  const rim=new T.DirectionalLight(0x9db8ff,.45);rim.position.set(-6,2,-5);scene.add(rim);
  texDot=dotTex();texChk=checkTex();

  // étoiles
  const sg=new T.BufferGeometry(),sp=[],sc=[];for(let i=0;i<900;i++){const v=new T.Vector3(Math.random()*2-1,Math.random()*2-1,Math.random()*2-1).normalize().multiplyScalar(80+Math.random()*40);
    sp.push(v.x,v.y,v.z);const k=.35+Math.random()*.65,b=Math.random();sc.push(k*(b<.2?.8:1),k*(b<.2?.88:1),k)}
  sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));sg.setAttribute('color',new T.Float32BufferAttribute(sc,3));
  stars=new T.Points(sg,new T.PointsMaterial({size:2,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false}));scene.add(stars);

  // aimant : deux moitiés aux arêtes arrondies (Sud bleu vers -x, Nord rouge vers +x), lettres sur les quatre faces longues
  const A=SUJ.aimant;magnet=new T.Group();scene.add(magnet);A.obj=A.fix=magnet;
  const s=.36,r=.08,sh=new T.Shape();sh.moveTo(-s+r,-s);sh.lineTo(s-r,-s);sh.quadraticCurveTo(s,-s,s,-s+r);sh.lineTo(s,s-r);sh.quadraticCurveTo(s,s,s-r,s);
  sh.lineTo(-s+r,s);sh.quadraticCurveTo(-s,s,-s,s-r);sh.lineTo(-s,-s+r);sh.quadraticCurveTo(-s,-s,-s+r,-s);
  [[0xE0393E,1,'N'],[0x2F6FD6,-1,'S']].forEach(([c,sx,ch])=>{const g=new T.ExtrudeGeometry(sh,{depth:1.5,bevelEnabled:true,bevelThickness:.04,bevelSize:.03,bevelSegments:3,curveSegments:6});
    g.translate(0,0,-.75);g.rotateY(Math.PI/2);const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.36,metalness:.05}));m.position.x=sx*.79;magnet.add(m);
    const lm=new T.MeshBasicMaterial({map:letterTex(ch),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),pg=new T.PlaneGeometry(.52,.52);
    [[0,0,'z'],[-Math.PI/2,0,'y'],[Math.PI/2,0,'-y'],[0,Math.PI,'-z']].forEach(([rx,ry,f])=>{const p=new T.Mesh(pg,lm),d=s+.031;p.rotation.set(rx,ry,0,'YXZ');
      p.position.set(sx*.95,f=='y'?d:f=='-y'?-d:0,f=='z'?d:f=='-z'?-d:0);magnet.add(p)})});
  A.proxy=new T.Mesh(new T.SphereGeometry(1.75,12,8),new T.MeshBasicMaterial({visible:false}));magnet.add(A.proxy);
  // lignes de champ de l'aimant : deux « charges » magnétiques près des extrémités, lignes dans 4 plans passant par l'axe, du Nord vers le Sud
  const QX=1.3,lines=[],E=(x,y)=>{let ex=0,ey=0;for(const[px,q]of[[QX,1],[-QX,-1]]){const dx=x-px,r3=Math.pow(dx*dx+y*y,1.5)+1e-9;ex+=q*dx/r3;ey+=q*y/r3}return[ex,ey]};
  for(const a of[40,70,106,142]){let x=QX+.06*Math.cos(a*R),y=.06*Math.sin(a*R),ok=false;const pts=[[x,y]];
    for(let i=0;i<6000;i++){const[ex,ey]=E(x,y),n=Math.hypot(ex,ey);x+=.02*ex/n;y+=.02*ey/n;if(i%4==3)pts.push([x,y]);if(Math.hypot(x+QX,y)<.06){ok=true;break}if(Math.hypot(x,y)>9)break}
    lines.push(pts);if(!ok)lines.push(pts.map(([u,v])=>[-u,v]).reverse())}
  const mp=[];for(let k=0;k<4;k++){const ph=k*90*R+45*R;for(const L of lines)mp.push(L.map(([u,v])=>new T.Vector3(u,v*Math.cos(ph),v*Math.sin(ph))))}
  field(A,magnet,mp);

  // la Terre, version cartoon : continents (js/land.js), nuages, halo ; inclinée de 23° et tournant sur elle-même à l'écran de choix.
  // Le globe est fait de deux morceaux : les trois quarts qui restent et la part (un quart, d'un pôle à l'autre) qui s'en va à l'exploration ; faces de coupe aux couches dessinées.
  const B=SUJ.terre;earth=new T.Group();scene.add(earth);B.obj=earth;eTilt=new T.Group();earth.add(eTilt);eSpin=new T.Group();eTilt.add(eSpin);
  const gm=new T.MeshStandardMaterial({map:earthTex(),roughness:.85,metalness:0}),cm=new T.MeshStandardMaterial({map:cloudTex(),transparent:true,opacity:.85,depthWrite:false,roughness:1}),
    lt=layersTex(),fm=new T.MeshStandardMaterial({map:lt,emissiveMap:lt,emissive:0xffffff,emissiveIntensity:.5,roughness:.9,side:T.DoubleSide});
  eSpin.add(partSphere(ER,CUT1,TAU-(CUT1-CUT0),gm,96,64),partSphere(ER*1.03,CUT1,TAU-(CUT1-CUT0),cm,64,40),cutFace(CUT0,fm),cutFace(CUT1,fm));
  wedge=new T.Group();eSpin.add(wedge);wedge.add(partSphere(ER,CUT0,CUT1-CUT0,gm,32,64),partSphere(ER*1.03,CUT0,CUT1-CUT0,cm,24,40),cutFace(CUT0,fm),cutFace(CUT1,fm));
  const halo=new T.Sprite(new T.SpriteMaterial({map:haloTex(),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));halo.scale.setScalar(4.25);earth.add(halo);
  B.proxy=new T.Mesh(new T.SphereGeometry(1.6,12,8),new T.MeshBasicMaterial({visible:false}));earth.add(B.proxy);
  // ce qui n'apparaît qu'à l'exploration : axe de rotation et ses pôles, lignes de champ (axe magnétique penché de 10°), points lumineux
  eFix=new T.Group();earth.add(eFix);B.fix=eFix;
  axisMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false});const ax=new T.Mesh(new T.CylinderGeometry(.013,.013,2*ER+1.1,8),axisMat);eFix.add(ax);
  [['Pôle Nord géographique',1],['Pôle Sud géographique',-1]].forEach(([t,sg])=>{const m=new T.Sprite(new T.SpriteMaterial({map:labelTex(t),transparent:true,opacity:0,depthWrite:false}));
    m.scale.set(1.45,.27,1);m.position.y=sg*(ER+.66);m.renderOrder=5;eFix.add(m);axisLbl.push(m)});
  const fg=new T.Group();fg.rotation.z=10*R;eFix.add(fg);const ep=[];
  for(const a of[75,135,180,225,285])for(const L of[1.6,2.3,3.3,4.9]){const L0=L*ER,t0=Math.asin(Math.sqrt(ER/L0)),pts=[];   // ligne de dipôle r = L sin²θ, du Sud vers le Nord
    for(let i=0;i<=60;i++){const t=Math.PI-t0-(Math.PI-2*t0)*i/60,q=L0*Math.sin(t)**2,x=q*Math.sin(t);pts.push(new T.Vector3(x*Math.sin(a*R),q*Math.cos(t),x*Math.cos(a*R)))}ep.push(pts)}
  field(B,fg,ep);

  // points lumineux
  for(const k in SUJ){const s=SUJ[k];s.SP.forEach(p=>{const m=new T.Sprite(new T.SpriteMaterial({map:texDot,transparent:true,depthTest:false,depthWrite:false}));m.renderOrder=10;m.visible=false;
    m.position.copy(dirOf(p.az,p.el).multiplyScalar(s.pr));s.fix.add(m);s.spr.push(m)})}
  built=true}

/* ---------- mise en page ---------- */
function resize(){W=innerWidth;H=innerHeight;rd.setPixelRatio(Math.min(2,devicePixelRatio));rd.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
  stars.material.size=2*Math.min(2,devicePixelRatio);
  const port=W/H<.9,t=Math.tan(FOV/2*R),a=W/H,q0=new T.Quaternion();
  poseC={m:{p:port?new T.Vector3(0,1.85,0):new T.Vector3(-2.35,0,0),q:new T.Quaternion().setFromEuler(new T.Euler(.42,-.62,.36)),s:1},
    e:{p:port?new T.Vector3(0,-1.85,0):new T.Vector3(2.35,0,0),q:q0,s:1},az:0,el:0,dist:1.14*(port?Math.max(1.85/(t*a),3.6/t):Math.max(4.15/(t*a),2.1/t))};
  const far=(sg)=>port?new T.Vector3(3*sg,-16*sg,-14):new T.Vector3(17*sg,-3*sg,-16),s=S();
  poseX={m:cur=='aimant'?{p:new T.Vector3(),q:q0,s:1}:{p:far(-1),q:poseC.m.q,s:.35},e:cur=='terre'?{p:new T.Vector3(),q:q0,s:1}:{p:far(1),q:q0,s:.35},
    az:s.start[0]*R,el:s.start[1]*R,dist:viewFit().d}}
/* zone libre de l'écran (sans le panneau d'explication ni les bandeaux) → recul de la caméra et décalage de l'image */
function viewFit(){const t=Math.tan(FOV/2*R),o=openI>=0,sd=side.matches;let x1=W,y0=58,y1=H-60;
  if(o){const b=pan.getBoundingClientRect();if(sd)x1=b.left-8;else{y1=b.top-6;y0=52}}
  const fw=Math.max(.2,x1/W),fh=Math.max(.2,(y1-y0)/H),r=S().fit[o?1:0],d=Math.max(r/(t*fh),r/(t*cam.aspect*fw));
  return{d,ox:W/2-x1/2,oy:H/2-(y0+y1)/2}}

/* ---------- boucle ---------- */
function frame(now){raf=requestAnimationFrame(frame);const dt=last?Math.min(.05,(now-last)/1000):0;last=now;time+=dt;
  const eHeld=cur=='terre'&&(state=='ex'||trans);if(!eHeld)spin+=dt*.18;   // la Terre ne tourne plus sur elle-même quand on l'explore
  if(trans)stepTrans(dt);else if(state=='choix')idleChoice();else if(state=='ex')explore(dt,now);
  eTilt.rotation.z=tilt;eSpin.rotation.y=spin;wedge.position.set(cut*cut*4,cut*cut*1.8,cut*cut*7.5);wedge.scale.setScalar(1-.3*cut);   // la part s'écarte puis file hors de l'écran
  wedge.visible=cut<.999;
  // lignes de champ, flèches, axe : seulement pendant l'exploration
  lit+=((state=='ex'&&!trans?1:0)-lit)*Math.min(1,dt*2.5);
  for(const k in SUJ){const s=SUJ[k],v=k==cur?lit:0;s.lineMat.opacity=.6*v;s.lineMat.visible=v>.01;s.arrows.visible=v>.01}
  const ve=cur=='terre'?lit:0;axisMat.opacity=.8*ve;axisMat.visible=ve>.01;axisLbl.forEach(m=>{m.material.opacity=ve;m.visible=ve>.01});
  const s=S();if(s.arrows.visible){const m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),sc=new T.Vector3();
    // les flèches grossissent en partant, rapetissent en arrivant et disparaissent au loin
    s.arrowData.forEach((a,i)=>{const u=(a.u0+time*.42/a.len)%1,p=a.c.getPointAt(u),tg=a.c.getTangentAt(u),f=lit*sm(0,.03,u)*sm(1,.97,u)*(1-sm(4.5,7,p.length()));
      q.setFromUnitVectors(up,tg);m.compose(p,q,sc.setScalar(Math.max(1e-4,f)));s.arrows.setMatrixAt(i,m)});
    s.arrows.instanceMatrix.needsUpdate=true}
  spots();
  // caméra : orbite autour du centre, image décalée quand le panneau est ouvert
  cam.position.set(dist*Math.cos(el)*Math.sin(az),dist*Math.sin(el),dist*Math.cos(el)*Math.cos(az));cam.lookAt(0,0,0);
  if(Math.abs(offX)>.5||Math.abs(offY)>.5)cam.setViewOffset(W,H,offX,offY,W,H);else cam.clearViewOffset();
  rd.render(scene,cam);tags()}

function idleChoice(){const k=sm(0,1.2,time-tState),b=Math.sin(time*1.1)*.09*k;
  magnet.position.copy(poseC.m.p).y+=b;magnet.quaternion.copy(poseC.m.q).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.sin(time*.45)*.18*k));magnet.scale.setScalar(1);
  earth.position.copy(poseC.e.p).y-=Math.sin(time*1.1+1.6)*.08*k;earth.quaternion.copy(poseC.e.q);earth.scale.setScalar(1);tilt=TILT;cut=0;az=0;el=0;dist=poseC.dist;offX=offY=0}

function startTrans(kind){if(kind=='in')resize();const to=kind=='in'?poseX:poseC;
  if(kind=='out'){az=wrap(az);const o=cur=='aimant'?earth:magnet,x=cur=='aimant'?poseX.e:poseX.m;o.position.copy(x.p);o.scale.setScalar(x.s)}
  magnet.visible=earth.visible=true;
  trans={kind,t:0,dur:kind=='in'?1.7:1.4,to,f:{m:{p:magnet.position.clone(),q:magnet.quaternion.clone(),s:magnet.scale.x},e:{p:earth.position.clone(),q:earth.quaternion.clone(),s:earth.scale.x},
    az,el,dist,ox:offX,oy:offY,tilt,spin,spinT:Math.ceil((spin+.6)/TAU)*TAU,cut}};
  state='trans';hide(hint);tagM.hidden=tagE.hidden=true}
function stepTrans(dt){const z=trans,f=z.f,t=z.to;z.t+=dt/z.dur;const k=ease(Math.min(1,z.t)),inn=z.kind=='in';
  [['m',magnet],['e',earth]].forEach(([n,o])=>{const leaving=inn&&(n=='m')!=(cur=='aimant'),kk=leaving?k*k:k;
    o.position.lerpVectors(f[n].p,t[n].p,kk);o.quaternion.copy(f[n].q).slerp(t[n].q,kk);o.scale.setScalar(f[n].s+(t[n].s-f[n].s)*kk)});
  az=f.az+(t.az-f.az)*k;el=f.el+(t.el-f.el)*k;dist=f.dist+(t.dist-f.dist)*k;offX=f.ox*(1-k);offY=f.oy*(1-k);
  if(cur=='terre'){if(inn){tilt=f.tilt*(1-k);spin=f.spin+(f.spinT-f.spin)*k;cut=sm(.62,1,z.t)}
    else{tilt=TILT*k;spin+=dt*.18*k;cut=f.cut*(1-sm(0,.4,z.t))}}
  if(z.t<1)return;trans=null;tState=time;
  if(inn){state='ex';(cur=='aimant'?earth:magnet).visible=false;if(cur=='terre'){spin=0;tilt=0;cut=1}lastTouch=performance.now()-1200;enterTexts()}
  else{state='choix';title.textContent='Que veux-tu explorer ?';dots.hidden=true}}
function enterTexts(){const s=S();sec.dataset.lus=s.P.filter(q=>q.st=='lu').length;title.textContent=s.titre[W<480?0:1];dots.innerHTML='<i></i>'.repeat(s.P.length);dots.hidden=false;marks();sec.dataset.sujet=cur;
  if(s.P[0].st=='off')setTimeout(()=>{if(state=='ex'){spawn(0);say(`Fais tourner ${s.le} avec ton doigt ou ta souris, et amène le point lumineux face à toi`)}},500);
  else say(s.P.every(p=>p.st=='lu')?'Tu peux relire chaque secret en ramenant sa coche face à toi':`Fais tourner ${s.le} pour retrouver le point lumineux`)}

/* exploration : inertie, rotation automatique, attraction douce vers le point le plus proche du centre, ouverture / fermeture des explications */
function explore(dt,now){const s=S(),cd=dirOf(az,el);let best=-1,bd=9;
  s.P.forEach((p,i)=>{if(p.st=='off')return;p.d=Math.acos(cl(cd.dot(dirOf(s.SP[i].az,s.SP[i].el)),-1,1));if(p.block&&p.d>FREE)p.block=false;if(!p.block&&p.d<bd){bd=p.d;best=i}});
  if(openI>=0&&drag&&s.P[openI].d>LEAVE)closeNote();
  const pull=!drag&&best>=0&&bd<ZONE&&(openI<0||openI==best);
  if(pull){const k=Math.min(1,dt*(openI>=0?6:2.4)),sp=s.SP[best];az+=wrap(sp.az-az)*k;el+=(sp.el-el)*k;vaz*=.85;vel*=.85;if(openI<0&&bd<OPEN)openNote(best)}
  else if(!drag){az+=vaz*dt;el+=vel*dt;const f=Math.exp(-dt*4);vaz*=f;vel*=f;if(openI<0)az+=AUTO*dt*sm(2200,3600,now-lastTouch)}
  el=cl(el,-65*R,65*R);const v=viewFit(),k=Math.min(1,dt*4);dist+=(v.d-dist)*k;offX+=(v.ox-offX)*k;offY+=(v.oy-offY)*k}

/* points : apparition (petit rebond), clignotement discret, estompés quand ils passent derrière l'objet */
const back3=t=>1+2.70158*Math.pow(t-1,3)+1.70158*Math.pow(t-1,2);
function spots(){const cd=cam.position.clone().normalize();
  for(const k in SUJ)SUJ[k].spr.forEach((m,i)=>{const p=SUJ[k].P[i];m.visible=k==cur&&p.st!='off'&&state=='ex'&&!trans;if(!m.visible)return;
    const a=time-p.t0,pop=a<.7?back3(a/.7):1,front=.35+.65*sm(-.25,.35,cd.dot(m.position.clone().normalize()));
    const blink=p.st=='lu'?1:.82+.18*Math.sin(time*3.6+i);m.material.map=p.st=='lu'?texChk:texDot;
    m.scale.setScalar(.62*Math.max(0,pop)*blink);m.material.opacity=front*(p.st=='lu'?1:.65+.35*blink)})}
function spawn(i){const P=S().P;if(i>=P.length||P[i].st!='off')return;P[i].st='on';P[i].t0=time}

/* ---------- explications ---------- */
function openNote(i){const s=S();openI=i;hideTok++;const p=s.P[i];if(p.st!='lu'){p.st='lu';spawn(i+1)}
  sec.dataset.lus=s.P.filter(q=>q.st=='lu').length;
  $('mag-p-n').textContent=`Secret ${i+1} sur ${s.P.length}`;$('mag-p-t').textContent=s.notes[i].t;$('mag-p-b').innerHTML=s.notes[i].h();
  pan.hidden=false;pan.querySelector('.mag-p-in').scrollTop=0;void pan.offsetWidth;pan.classList.add('on');hide(hint);marks()}
function closeNote(){if(openI<0)return;const s=S();s.P[openI].block=true;openI=-1;lastTouch=performance.now();pan.classList.remove('on');const tk=++hideTok;
  setTimeout(()=>{if(tk==hideTok){pan.hidden=true;$('mag-p-b').innerHTML=''}},350);
  if(s.P.every(p=>p.st=='lu'))say(`Bravo, tu as découvert les ${s.P.length} secrets de ${s.le} ! Ramène une coche face à toi pour relire un secret.`);
  else if(s.P.some(p=>p.st=='on'))say(`Un nouveau point lumineux est apparu : fais tourner ${s.le} pour le trouver !`)}
function marks(){const P=S().P;[...dots.children].forEach((d,i)=>d.classList.toggle('lu',!!P[i]&&P[i].st=='lu'))}
function say(t){const k=++hintTok;hint.textContent=t;hint.classList.remove('off');hint.hidden=false;setTimeout(()=>{if(k==hintTok)hint.classList.add('off')},7000)}
function hide(e){if(e==hint){hintTok++;hint.classList.add('off')}}

/* étiquettes de l'écran de choix, sous chaque objet */
function tags(){if(state!='choix'){tagM.hidden=tagE.hidden=true;return}
  [[tagM,magnet,1.05],[tagE,earth,1.75]].forEach(([e,o,dy])=>{const v=o.position.clone();v.y-=dy;v.project(cam);e.hidden=false;
    e.style.transform=`translate(${((v.x+1)/2*W).toFixed(0)}px,${((1-v.y)/2*H).toFixed(0)}px) translate(-50%,0)`})}

/* ---------- gestes ---------- */
function pick(e){const r=new T.Raycaster(),b=cv.getBoundingClientRect();r.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:-(e.clientY-b.top)/b.height*2+1},cam);
  const h=r.intersectObjects([SUJ.aimant.proxy,SUJ.terre.proxy],false)[0];return h?(h.object==SUJ.aimant.proxy?'aimant':'terre'):null}
cv.addEventListener('pointerdown',e=>{if(state=='choix'){down={x:e.clientX,y:e.clientY};return}if(state!='ex'||drag)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};vaz=vel=0;lastTouch=performance.now();try{cv.setPointerCapture(e.pointerId)}catch(_){}hide(hint)});
cv.addEventListener('pointermove',e=>{if(state=='choix'&&e.pointerType=='mouse'){cv.style.cursor=pick(e)?'pointer':'';return}
  if(!drag||e.pointerId!=drag.id)return;const k=2.6/Math.min(W,H),dx=e.clientX-drag.x,dy=e.clientY-drag.y,now=performance.now(),dtm=Math.max(.008,(now-drag.t)/1000);
  az-=dx*k;el=cl(el+dy*k,-65*R,65*R);vaz=-dx*k/dtm*.6;vel=dy*k/dtm*.6;drag.x=e.clientX;drag.y=e.clientY;drag.t=now;lastTouch=now});
const up=e=>{if(state=='choix'&&down){const m=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(m<12){const o=pick(e);if(o){cur=o;cv.style.cursor='';startTrans('in')}}return}
  if(drag&&e.pointerId==drag.id){if(performance.now()-drag.t>90)vaz=vel=0;drag=null;lastTouch=performance.now()}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
addEventListener('keydown',e=>{if(sec.hidden)return;if(e.key=='Escape'){back();return}
  if(state!='ex'||e.target.closest('button'))return;const s={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!s)return;e.preventDefault();
  if(openI>=0)closeNote();az+=s[0]*14*R;el=cl(el+s[1]*10*R,-65*R,65*R);lastTouch=performance.now()});
addEventListener('resize',()=>{if(!sec.hidden&&built)resize()});
$('mag-p-ok').onclick=closeNote;

/* ---------- ouverture / fermeture ---------- */
function back(){if(trans)return;if(state=='ex'){if(openI>=0)closeNote();startTrans('out')}else close()}
function show(){$('start').hidden=true;sec.hidden=false;if(window.THREE)return go();load.hidden=false;
  const s=document.createElement('script');s.src='lib/three.min.js';s.onload=go;s.onerror=()=>load.textContent='Impossible de charger la 3D';document.head.appendChild(s)}
function go(){load.hidden=true;if(!built)build();resize();for(const k in SUJ)SUJ[k].P.forEach(p=>{p.st='off';p.block=false});openI=-1;pan.hidden=true;pan.classList.remove('on');
  magnet.position.copy(poseC.m.p);magnet.quaternion.copy(poseC.m.q);magnet.scale.setScalar(1);earth.position.copy(poseC.e.p);earth.scale.setScalar(1);magnet.visible=earth.visible=true;
  tilt=TILT;cut=0;az=el=0;dist=poseC.dist;offX=offY=0;lit=0;state='choix';tState=time;title.textContent='Que veux-tu explorer ?';dots.hidden=true;hide(hint);
  delete sec.dataset.lus;delete sec.dataset.sujet;last=0;if(!raf)raf=requestAnimationFrame(frame)}
function close(){cancelAnimationFrame(raf);raf=0;state='off';trans=null;drag=down=null;sec.hidden=true;pan.hidden=true;$('start').hidden=false;$('go-mag').focus({preventScroll:true})}
$('go-mag').onclick=show;$('mag-quit').onclick=back})();
