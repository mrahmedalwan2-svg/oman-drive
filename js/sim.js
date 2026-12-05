/* Two-lane roundabout trainer in 3D (three.js r128): 12 real cases plus free driving.
   Traffic keeps right and goes round anticlockwise, as in Oman.
   Plan coordinates: x = east, y = north. three.js world position = (x, height, -y).
   The road signs in the scene are the real sign images from js/signs.js, not drawings. */
(function(){
'use strict';
const OD=window.OD=window.OD||{};
const t=(k,v)=>OD.t(k,v),L=o=>OD.L(o);
const D2R=Math.PI/180;
const RI=13.2,RIN=16,ROUT=20,RE=22,SPL=1.4,LW=3.6;
const ENL=SPL+LW/2,ENR=SPL+LW*1.5,HW=SPL+2*LW+0.4,GW=RE+1.6,ARM_END=300,ZEB=RE+16;
const P_ARM=270,V_APP=10,V_RING=7.5,V_EXIT=10,DANGER=3,TIGHT=4.5,SAFE=6;
const armP=(th,tt,s)=>{const a=th*D2R,c=Math.cos(a),n=Math.sin(a);return [c*tt-n*s,n*tt+c*s]};
const ringP=(r,deg)=>{const a=deg*D2R;return [r*Math.cos(a),r*Math.sin(a)]};
const norm=a=>((a%360)+360)%360,wrap=a=>{a=norm(a);return a>180?a-360:a};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,f)=>a+(b-a)*f;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const f1=x=>(Math.round(Math.min(x,99)*10)/10).toFixed(1);

/* ---------- the 12 cases: traffic set-up (texts live in content.js) ---------- */
const CASES=['empty','carLeft','inner','exitBefore','wrongSig','queue','truck','laneChange','blind','cutAcross','ped','missed'];
/* amb:false = no passing traffic. The side car of 'blind' and 'missed' needs the outer lane free to appear. */
const CS={
 empty:{route:2,amb:false},
 carLeft:{route:2,cars:[{arm:180,exit:2,lane:'R',off:2.0},{arm:90,exit:3,lane:'L',off:12.5,type:'suv'}]},
 inner:{route:1,cars:[{arm:180,exit:3,lane:'L',off:2.2,type:'suv'},{arm:180,exit:2,lane:'R',off:13.5}]},
 exitBefore:{route:2,cars:[{arm:90,exit:2,lane:'R',off:1.5,ref:'leave',type:'pickup'},{arm:90,exit:3,lane:'L',off:12}]},
 wrongSig:{route:2,cars:[{arm:180,exit:2,lane:'R',off:2.8,sig:1,type:'pickup'},{arm:90,exit:3,lane:'L',off:14}]},
 queue:{route:2,queue:true,cars:[{arm:180,exit:2,lane:'R',off:6.2},{arm:90,exit:3,lane:'L',off:17,type:'suv'}]},
 truck:{route:2,cars:[{arm:180,exit:2,lane:'R',off:1.8,type:'bus'},{arm:90,exit:3,lane:'L',off:15}]},
 laneChange:{route:3,t0:130,overtake:true},
 blind:{route:3,blind:true,amb:false},
 cutAcross:{route:2,cut:true,cars:[{arm:90,exit:4,lane:'L',off:1.4,type:'suv',tag:'C',kAfter:0.55}]},
 ped:{route:1,ped:true},
 missed:{route:3,blocker:true,amb:false}
};
const ctext=id=>(OD.C.cases||{})[id]||{t:{ar:id,en:id},goal:{ar:'',en:''},look:{ar:'',en:''},rule:{ar:'',en:''}};

/* ---------- paths ---------- */
const PC={};
function makePath(o){
 const ck=JSON.stringify(o);if(PC[ck])return PC[ck];
 const lane=o.lane,r=lane==='R'?ROUT:RIN,sl=lane==='R'?ENR:ENL,xTh=o.x!=null?o.x:o.th+90*o.exit,pts=[],ix={};let aIn;
 if(o.ring==null){
  if(o.lc){const S0=o.lcS||o.t0-12;pts.push(armP(o.th,o.t0,ENR));if(o.t0-S0>3)pts.push(armP(o.th,S0,ENR));ix.lc0=pts.length-1;pts.push(armP(o.th,S0-18,ENL));ix.lc1=pts.length-1;for(const v of [62,44,32])if(v<S0-24)pts.push(armP(o.th,v,ENL))}
  else{pts.push(armP(o.th,o.t0,sl));if(o.t0-14>70)pts.push(armP(o.th,o.t0-14,sl));for(const v of [62,44,32])if(v<o.t0-5)pts.push(armP(o.th,v,sl))}
  pts.push(armP(o.th,GW,sl));ix.gw=pts.length-1;
  aIn=o.th+(lane==='R'?27:21);pts.push(ringP(r,aIn));ix.inn=pts.length-1;
 }else{aIn=o.ring;pts.push(ringP(r,aIn-10),ringP(r,aIn));ix.inn=1}
 const aLeave=xTh-(lane==='R'?40:38),n=Math.max(1,Math.round((aLeave-aIn)/15));
 for(let i=1;i<n;i++)pts.push(ringP(r,aIn+(aLeave-aIn)*i/n));
 pts.push(ringP(r,aLeave));ix.leave=pts.length-1;
 const so=lane==='R'?-ENR:-ENL;pts.push(armP(xTh,RE+2.6,so));ix.edge=pts.length-1;
 pts.push(armP(xTh,38,so),armP(xTh,70,so),armP(xTh,130,so),armP(xTh,ARM_END-30,so));
 const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],p[1],0)),false,'centripetal');
 const Lp=curve.getLength(),N=Math.ceil(Lp/0.3),sp=curve.getSpacedPoints(N);
 const X=new Float32Array(N+1),Y=new Float32Array(N+1),A=new Float32Array(N+1),R=new Float32Array(N+1);
 const ref=o.ring==null?o.th:o.ring-10;let prev=0;
 for(let i=0;i<=N;i++){const p=sp[i];X[i]=p.x;Y[i]=p.y;R[i]=Math.hypot(p.x,p.y);let a=Math.atan2(p.y,p.x)/D2R;
  if(i===0)a=ref+wrap(a-ref);else{while(a-prev>180)a-=360;while(a-prev<-180)a+=360}A[i]=a;prev=a}
 const near=p=>{let bi=0,bd=1e18;for(let k=0;k<=N;k++){const d=(X[k]-p[0])**2+(Y[k]-p[1])**2;if(d<bd){bd=d;bi=k}}return bi*Lp/N};
 const key={};for(const k in ix)key[k]=near(pts[ix[k]]);
 const P={L:Lp,N,X,Y,A,R,key,th:o.th,xTh,exit:o.exit,lane,aIn,aLeave,ring:o.ring!=null,sNear:near};
 P.sAtAng=a=>{for(let k=0;k<=N;k++)if(R[k]<23&&A[k]>=a)return k*Lp/N;return Lp};
 return PC[ck]=P;
}
function vNom(P,s){const k=P.key;if(P.ring)return s<k.edge?V_RING:V_EXIT;if(s<k.gw-16)return V_APP;if(s<k.inn)return lerp(V_APP,6,clamp((s-(k.gw-16))/16,0,1));if(s<k.edge)return V_RING;return V_EXIT}
function ttAt(P,s){if(!P.tt){const tt=new Float32Array(P.N+1),ds=P.L/P.N;for(let i=1;i<=P.N;i++)tt[i]=tt[i-1]+ds/Math.max(1,vNom(P,(i-0.5)*ds));P.tt=tt}
 const f=clamp(s/P.L*P.N,0,P.N),i=Math.min(P.N-1,Math.floor(f));return P.tt[i]+(P.tt[i+1]-P.tt[i])*(f-i)}
function samp(P,s,o){
 const f=clamp(s,0,P.L)/P.L*P.N;let i=Math.floor(f);if(i>=P.N)i=P.N-1;const u=f-i;
 o.x=P.X[i]+(P.X[i+1]-P.X[i])*u;o.y=P.Y[i]+(P.Y[i+1]-P.Y[i])*u;o.r=P.R[i]+(P.R[i+1]-P.R[i])*u;o.a=P.A[i]+(P.A[i+1]-P.A[i])*u;
 const i0=Math.max(0,i-4),i1=Math.min(P.N,i+5),dx=P.X[i1]-P.X[i0],dy=P.Y[i1]-P.Y[i0],l=Math.hypot(dx,dy)||1;o.hx=dx/l;o.hy=dy/l;return o;
}

/* ---------- state ---------- */
let renderer=null,scene,cam,W=2,H=1,raf=0,active=false,last=0,clock=0,mounted=false;
let hud=null,RT={},HC={},HM={},TX={},M={},OV={},exitSprites=[],ribbon=null,mirrorTick=0,blinkOn=false,spawnT=0;
const cars=[],peds=[];let player=null,carId=0,D=null,RP=null;
const S={cur:'empty',mode:'learn',routeSel:1,level:2,view:'top',ts:1,snd:1,hints:true,yaw:0,lookT:0,lookDir:-1,drag:null,auto:null};
try{const v=JSON.parse(localStorage.getItem('od.sim')||'{}');if(v.snd!=null)S.snd=v.snd;if(v.hints!=null)S.hints=v.hints;if(v.view)S.view=v.view}catch(e){}
const saveS=()=>{try{localStorage.setItem('od.sim',JSON.stringify({snd:S.snd,hints:S.hints,view:S.view}))}catch(e){}};
const ui={};let want,look,curLook;
let RO=null,attT=0,attF=0,attShown=false,attN=0,attSlow=0;const ATT_A0=0.24;

/* ---------- textures ---------- */
const FONT='Alexandria, "IBM Plex Sans Arabic", "Noto Sans Devanagari", "Kohinoor Devanagari", Arial, sans-serif';
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const tx=new THREE.CanvasTexture(c);tx.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());tx.userData={c,draw};return tx}
function redraw(tx){const c=tx.userData.c,g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);tx.userData.draw(g,c.width,c.height);tx.needsUpdate=true}
const drawNum=n=>(g,w,h)=>{g.fillStyle='#a31f34';g.beginPath();g.arc(w/2,h/2,w*.44,0,7);g.fill();g.lineWidth=w*.06;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.font=`800 ${Math.round(w*.54)}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(String(n),w/2,h/2+w*.03)};
const drawStripes=(g,w,h)=>{g.fillStyle='#fbfbf8';g.fillRect(0,0,w,h);g.strokeStyle='#a31f34';g.lineWidth=w*.13;for(let i=-3;i<7;i++){g.beginPath();g.moveTo(i*w/3,h);g.lineTo(i*w/3+h,0);g.stroke()}};
const drawRoof=(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#a31f34';g.font=`800 ${Math.round(h*.6)}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('تعليم',w/2,h/2+2)};
/* painted lane arrows on the approach (road paint, white) */
const drawArrow=kind=>(g,w,h)=>{
 g.fillStyle='#f4f4f4';g.strokeStyle='#f4f4f4';g.lineJoin='round';g.lineWidth=w*.13;
 const head=(x,y,a,Lh,Wd)=>{const bx=x-Math.cos(a)*Lh,by=y-Math.sin(a)*Lh;g.beginPath();g.moveTo(x,y);g.lineTo(bx-Math.sin(a)*Wd/2,by+Math.cos(a)*Wd/2);g.lineTo(bx+Math.sin(a)*Wd/2,by-Math.cos(a)*Wd/2);g.closePath();g.fill()};
 if(kind==='SR'){const x=w*.4;g.beginPath();g.moveTo(x,h*.99);g.lineTo(x,h*.18);g.stroke();head(x,h*.02,-Math.PI/2,h*.2,w*.5);g.beginPath();g.moveTo(x,h*.74);g.quadraticCurveTo(x,h*.58,w*.66,h*.55);g.stroke();head(w*.99,h*.55,0,w*.36,h*.15)}
 else{const x=w*.64;g.beginPath();g.moveTo(x,h*.99);g.lineTo(x,h*.4);g.arc(x-w*.2,h*.4,w*.2,0,Math.PI,true);g.lineTo(x-w*.4,h*.5);g.stroke();head(x-w*.4,h*.64,Math.PI/2,h*.15,w*.34);g.beginPath();g.moveTo(x,h*.93);g.quadraticCurveTo(x,h*.8,w*.36,h*.8);g.stroke();head(w*.01,h*.8,Math.PI,w*.36,h*.13)}
};
function drawTag(txt,bg){return (g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle=bg;const r=h/2-4;g.beginPath();g.moveTo(r+4,4);g.lineTo(w-r-4,4);g.arc(w-r-4,h/2,r,-Math.PI/2,Math.PI/2);g.lineTo(r+4,h-4);g.arc(r+4,h/2,r,Math.PI/2,Math.PI*1.5);g.fill();g.lineWidth=5;g.strokeStyle='rgba(255,255,255,.9)';g.stroke();g.fillStyle='#fff';g.font=`800 ${Math.round(h*.5)}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,h/2+2)}}
/* real sign images: the face shows the image, the back is a grey plate with the same outline */
const SMAT={};
function signMats(id){
 if(SMAT[id])return SMAT[id];
 const face=new THREE.MeshBasicMaterial({transparent:true,alphaTest:0.3,side:THREE.FrontSide});
 const back=new THREE.MeshLambertMaterial({color:0x8c939a,transparent:true,alphaTest:0.3});
 new THREE.TextureLoader().load(OD.signSrc(id),tx=>{
  tx.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());face.map=tx;face.needsUpdate=true;
  const c=document.createElement('canvas');c.width=tx.image.width;c.height=tx.image.height;const g=c.getContext('2d');g.drawImage(tx.image,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  back.map=new THREE.CanvasTexture(c);back.needsUpdate=true});
 return SMAT[id]={face,back};
}

/* ---------- scene ---------- */
function mark(){const m={p:[],c:[]};
 m.q=(a,b,c,d,col)=>{const z=0.035;m.p.push(a[0],a[1],z,b[0],b[1],z,c[0],c[1],z,a[0],a[1],z,c[0],c[1],z,d[0],d[1],z);for(let i=0;i<6;i++)m.c.push(col[0],col[1],col[2])};
 m.seg=(p1,p2,w,col)=>{const dx=p2[0]-p1[0],dy=p2[1]-p1[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*w/2,ny=dx/l*w/2;m.q([p1[0]+nx,p1[1]+ny],[p2[0]+nx,p2[1]+ny],[p2[0]-nx,p2[1]-ny],[p1[0]-nx,p1[1]-ny],col)};
 m.arm=(th,s,t1,t2,w,col,dash,gap)=>{if(!dash){m.seg(armP(th,t1,s),armP(th,t2,s),w,col);return}for(let tt=t1;tt<t2;tt+=dash+gap)m.seg(armP(th,tt,s),armP(th,Math.min(t2,tt+dash),s),w,col)};
 m.arcS=(r,a,b,w,col)=>{const n=Math.max(1,Math.ceil((b-a)/3));for(let i=0;i<n;i++){const x=a+(b-a)*i/n,y=a+(b-a)*(i+1)/n;m.q(ringP(r-w/2,x),ringP(r-w/2,y),ringP(r+w/2,y),ringP(r+w/2,x),col)}};
 m.arc=(r,a1,a2,w,col,dash,gap)=>{if(!dash){m.arcS(r,a1,a2,w,col);return}const dA=dash/r/D2R,gA=gap/r/D2R;for(let a=a1;a<a2;a+=dA+gA)m.arcS(r,a,Math.min(a2,a+dA),w,col)};
 return m}
function build(){
 scene=new THREE.Scene();scene.fog=new THREE.Fog(0xd6e8f5,420,1750);
 scene.add(new THREE.HemisphereLight(0xffffff,0xb9a57d,0.74));const sun=new THREE.DirectionalLight(0xffffff,0.5);sun.position.set(60,120,30);scene.add(sun);
 const mat=c=>new THREE.MeshLambertMaterial({color:c});
 Object.assign(M,{asph:mat(0x3d434a),curb:mat(0xdcd6c8),grass:mat(0x78a552),apron:mat(0xb7a98e),sand:mat(0xd7c193),gold:mat(0xc9a227),trunk:mat(0x8a6a45),frond:mat(0x4f8a3a),post:mat(0x9aa1a8),white:mat(0xf3eee4),bld:[0xf3eee4,0xe7ddcc,0xdacdb4].map(mat)});
 /* sky dome and the Hajar mountains on the horizon */
 const sg=new THREE.SphereGeometry(1600,32,16),sp=sg.attributes.position,sc=[],h0=new THREE.Color(0xd6e8f5),h1=new THREE.Color(0x4f9fe6);
 for(let i=0;i<sp.count;i++){const f=clamp(sp.getY(i)/1600*3.4,0,1),c=h0.clone().lerp(h1,f);sc.push(c.r,c.g,c.b)}
 sg.setAttribute('color',new THREE.Float32BufferAttribute(sc,3));scene.add(new THREE.Mesh(sg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})));
 const mp=[],mc=[],NM=140;let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const hs=[];for(let i=0;i<=NM;i++)hs.push(i===NM?hs[0]:40+90*Math.abs(Math.sin(i*0.31))+60*rnd());
 for(let i=0;i<NM;i++){const a0=i/NM*Math.PI*2,a1=(i+1)/NM*Math.PI*2,R0=880,R1=980,p=(a,r,y)=>[Math.cos(a)*r,y,-Math.sin(a)*r];
  const A=p(a0,R0,-4),B=p(a1,R0,-4),C=p(a1,R1,hs[i+1]),Dd=p(a0,R1,hs[i]);mp.push(...A,...B,...C,...A,...C,...Dd);
  for(let k=0;k<6;k++){const top=k===2||k===4||k===5;mc.push(top?0.70:0.55,top?0.55:0.42,top?0.41:0.32)}}
 const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(mp,3));mg.setAttribute('color',new THREE.Float32BufferAttribute(mc,3));mg.computeVertexNormals();
 scene.add(new THREE.Mesh(mg,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,flatShading:true})));
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(2400,2400),M.sand);ground.rotation.x=-Math.PI/2;ground.position.y=-0.04;scene.add(ground);
 const flat=new THREE.Group();flat.rotation.x=-Math.PI/2;scene.add(flat);
 flat.add(new THREE.Mesh(new THREE.RingGeometry(RI-0.4,RE+0.2,160,1),M.asph));
 for(const th of [0,90,180,270]){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(ARM_END-(RE-4),2*HW),M.asph);const c=armP(th,(ARM_END+RE-4)/2,0);m.position.set(c[0],c[1],0);m.rotation.z=th*D2R;flat.add(m);
  for(const side of [1,-1])flat.add(fillet(th,side));scene.add(splitter(th));
 }
 /* road markings */
 const mk=mark(),WH=[0.95,0.95,0.93],YE=[0.95,0.72,0.05];
 mk.arc(18,0,360,0.16,WH,3,5);mk.arc(RI+0.35,0,360,0.16,WH);
 for(const th of [0,90,180,270]){
  mk.arc(RE-0.4,th+27,th+63,0.16,WH);
  mk.arm(th,SPL+LW,GW,46,0.16,WH);mk.arm(th,SPL+LW,46,ARM_END,0.16,WH,3,6);mk.arm(th,-(SPL+LW),RE+3,ZEB-0.5,0.16,WH,3,6);mk.arm(th,-(SPL+LW),ZEB+4,ARM_END,0.16,WH,3,6);
  for(const sd of [1,-1]){mk.arm(th,sd*(HW-0.45),RE+6,ARM_END,0.18,YE);mk.arm(th,sd*(SPL+0.32),RE+5,ARM_END,0.15,YE)}
  for(let s=SPL+0.4;s<HW-0.6;s+=1.5)mk.seg(armP(th,GW,s),armP(th,GW,Math.min(HW-0.5,s+0.9)),0.45,WH);
  for(const sl of [ENL,ENR]){const a=armP(th,GW+9.6,sl),b=armP(th,GW+7,sl-0.75),c=armP(th,GW+7,sl+0.75);mk.seg(a,b,0.16,WH);mk.seg(b,c,0.16,WH);mk.seg(c,a,0.16,WH)}
  for(let s=-(HW-0.7);s<-(SPL+0.3);s+=1.0)mk.seg(armP(th,ZEB,s),armP(th,ZEB+3.5,s),0.5,WH);
 }
 const mgeo=new THREE.BufferGeometry();mgeo.setAttribute('position',new THREE.Float32BufferAttribute(mk.p,3));mgeo.setAttribute('color',new THREE.Float32BufferAttribute(mk.c,3));
 flat.add(new THREE.Mesh(mgeo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})));
 TX.SR=canvasTex(160,400,drawArrow('SR'));TX.LU=canvasTex(160,400,drawArrow('LU'));
 const aG=new THREE.PlaneGeometry(2.0,5.0);
 for(const th of [0,90,180,270])for(const tt of [52,76])for(const [sl,tx] of [[ENR,TX.SR],[ENL,TX.LU]]){const m=new THREE.Mesh(aG,new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));const p=armP(th,tt,sl);m.position.set(p[0],p[1],0.05);m.rotation.z=(th+90)*D2R;flat.add(m)}
 /* central island with a dallah and palms; buildings; a mosque */
 const isl=new THREE.Mesh(new THREE.CylinderGeometry(RI,RI,0.32,72),M.curb);isl.position.y=0.16;scene.add(isl);
 const ap=new THREE.Mesh(new THREE.RingGeometry(RI-1.8,RI-0.25,72),M.apron);ap.rotation.x=-Math.PI/2;ap.position.y=0.33;scene.add(ap);
 const gr=new THREE.Mesh(new THREE.CircleGeometry(RI-1.8,64),M.grass);gr.rotation.x=-Math.PI/2;gr.position.y=0.34;scene.add(gr);
 const ped=new THREE.Mesh(new THREE.CylinderGeometry(2.6,3,1.2,24),M.curb);ped.position.y=0.9;scene.add(ped);
 const prof=[[0,0],[1.7,0],[1.9,.35],[2.05,1],[1.75,1.9],[1.05,2.55],[.8,3.1],[1.05,3.4],[1.1,3.75],[.65,4.35],[.2,4.85],[0,5]].map(p=>new THREE.Vector2(p[0],p[1]));
 const dal=new THREE.Group();dal.add(new THREE.Mesh(new THREE.LatheGeometry(prof,28),M.gold));
 const spt=new THREE.Mesh(new THREE.CylinderGeometry(.14,.32,3.2,10),M.gold);spt.position.set(1.9,2.6,0);spt.rotation.z=-0.75;dal.add(spt);
 const hd=new THREE.Mesh(new THREE.TorusGeometry(1.0,.13,8,20,Math.PI),M.gold);hd.position.set(-1.6,2.6,0);hd.rotation.z=Math.PI/2;dal.add(hd);
 dal.position.y=1.5;dal.scale.setScalar(1.25);dal.rotation.y=0.6;scene.add(dal);
 const fG=new THREE.ConeGeometry(0.55,3.8,4);fG.translate(0,1.9,0);fG.scale(1,1,0.28);
 const palm=(x,z,hgt)=>{const tr=new THREE.Mesh(new THREE.CylinderGeometry(.2,.32,hgt,7),M.trunk);tr.position.set(x,hgt/2+0.3,z);scene.add(tr);for(let f=0;f<7;f++){const piv=new THREE.Group();piv.position.set(x,hgt+0.3,z);piv.rotation.y=f*2*Math.PI/7+x;const fr=new THREE.Mesh(fG,M.frond);fr.rotation.z=-1.15;piv.add(fr);scene.add(piv)}};
 for(let k=0;k<4;k++){const a=(45+90*k)*D2R;palm(Math.cos(a)*7.8,Math.sin(a)*7.8,6.5)}
 for(const [x,y] of [[34,30],[-34,30],[34,-30],[-30,-36],[60,24],[-24,62]])palm(x,-y,7+Math.abs(x%3));
 for(const [x,y,w,d,h] of [[48,44,14,10,9],[70,30,10,16,7],[-46,40,16,12,12],[44,-52,12,16,10],[-50,-46,14,10,7],[92,82,20,14,16],[-95,-70,18,18,11],[85,-92,16,12,9],[150,60,24,20,10],[-150,-40,22,18,9],[120,-150,30,20,14],[-130,140,26,22,12]]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M.bld[Math.abs(x+y)%3]);m.position.set(x,h/2,-y);scene.add(m)}
 const mq=new THREE.Group();mq.position.set(-74,0,-78);const base=new THREE.Mesh(new THREE.BoxGeometry(20,7,20),M.white);base.position.y=3.5;mq.add(base);
 const dome=new THREE.Mesh(new THREE.SphereGeometry(6.4,20,12,0,Math.PI*2,0,Math.PI/2),M.gold);dome.position.y=7;mq.add(dome);
 const mn=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.3,24,10),M.white);mn.position.set(8,12,8);mq.add(mn);const mt=new THREE.Mesh(new THREE.ConeGeometry(1.3,3,10),M.gold);mt.position.set(8,25.5,8);mq.add(mt);scene.add(mq);
 /* street lights on the medians */
 const ts=[50,90,130,170,210,250],cnt=ts.length*4,dm=new THREE.Object3D();
 const poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.11,.16,9,8),M.post,cnt),arms=new THREE.InstancedMesh(new THREE.BoxGeometry(7.2,.14,.2),M.post,cnt),lamps=new THREE.InstancedMesh(new THREE.BoxGeometry(.7,.16,.34),M.white,cnt*2);let ii=0,li=0;
 for(const th of [0,90,180,270])for(const tt of ts){const p=armP(th,tt,0),rot=Math.atan2(Math.cos(th*D2R),-Math.sin(th*D2R));dm.position.set(p[0],4.5,-p[1]);dm.rotation.set(0,rot,0);dm.updateMatrix();poles.setMatrixAt(ii,dm.matrix);dm.position.y=9;dm.updateMatrix();arms.setMatrixAt(ii,dm.matrix);
  for(const sd of [1,-1]){const q=armP(th,tt,sd*3.5);dm.position.set(q[0],8.9,-q[1]);dm.updateMatrix();lamps.setMatrixAt(li++,dm.matrix)}ii++}
 scene.add(poles,arms,lamps);
 /* real signs: give way at every entry, roundabout on every splitter nose, and on our approach the warning and the roundabout map sign */
 const face=th=>Math.atan2(Math.cos(th*D2R),-Math.sin(th*D2R));
 for(const th of [0,90,180,270]){signPost('give',armP(th,GW+0.6,HW+1.1),face(th),1.25,2.0);signPost('rbman',armP(th,RE+2.4,0),face(th),0.95,1.25)}
 signPost('rbwarn',armP(P_ARM,96,HW+1.2),face(P_ARM),1.45,2.1);signPost('rbAnti',armP(P_ARM,70,HW+1.6),face(P_ARM),2.5,2.1);
 for(let k=1;k<=4;k++){const s2=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(128,128,drawNum(k)),depthTest:false,transparent:true}));const p=armP(P_ARM+90*k,RE+8,-(HW+1.5));s2.position.set(p[0],5.2,-p[1]);s2.scale.set(3.6,3.6,1);s2.renderOrder=5;scene.add(s2);exitSprites.push(s2)}
 TX.stripes=canvasTex(128,128,drawStripes);TX.stripes.wrapS=TX.stripes.wrapT=THREE.RepeatWrapping;TX.roof=canvasTex(256,96,drawRoof);
 M.learner=new THREE.MeshLambertMaterial({map:TX.stripes});M.roofSign=new THREE.MeshLambertMaterial({map:TX.roof});
 buildOverlays(flat);
 if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load('800 40px Alexandria'),document.fonts.load('800 40px Alexandria','تعليم')]).then(()=>{redraw(TX.roof);exitSprites.forEach(s=>redraw(s.material.map));if(OV.lookSpr)redraw(OV.lookSpr.material.map)}).catch(()=>{});
 cam=new THREE.PerspectiveCamera(50,W/H,0.5,3000);cam.position.set(0,90,140);
 want=new THREE.Vector3();look=new THREE.Vector3();curLook=new THREE.Vector3(0,0,20);
 buildHud();
}
function fillet(th,side){
 const tc=Math.sqrt(RE*RE-HW*HW),ac=Math.atan2(HW,tc)/D2R,C=armP(th,tc,side*HW),A=armP(th,tc+8,side*HW),sh=new THREE.Shape();sh.moveTo(A[0],A[1]);sh.lineTo(C[0],C[1]);
 const a0=th+side*ac,a1=th+side*(ac+14);for(let i=1;i<=8;i++){const p=ringP(RE+0.1,a0+(a1-a0)*i/8);sh.lineTo(p[0],p[1])}
 const Q=armP(th,tc+1.5,side*(HW+5));sh.quadraticCurveTo(Q[0],Q[1],A[0],A[1]);return new THREE.Mesh(new THREE.ShapeGeometry(sh,8),M.asph);
}
function splitter(th){
 const sh=new THREE.Shape(),t0=RE+1.6,rN=SPL,Pp=(tt,s)=>armP(th,tt,s);let p=Pp(ARM_END,-SPL);sh.moveTo(p[0],p[1]);p=Pp(t0+rN,-SPL);sh.lineTo(p[0],p[1]);
 for(let i=1;i<=12;i++){const f=-Math.PI/2+Math.PI*i/12,q=Pp(t0+rN-rN*Math.cos(f),rN*Math.sin(f));sh.lineTo(q[0],q[1])}
 p=Pp(ARM_END,SPL);sh.lineTo(p[0],p[1]);const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:0.16,bevelEnabled:false}),M.curb);m.rotation.x=-Math.PI/2;return m;
}
let POST=null;
function signPost(id,pos,face,width,height){
 const s=OD.SIGNS[id];if(!s)return null;const w=width,h=width*s.img[1]/s.img[0],mats=signMats(id);
 POST=POST||new THREE.CylinderGeometry(0.06,0.06,1,6);const g=new THREE.Group(),wide=w>2;
 for(const dx of wide?[-w*0.3,w*0.3]:[0]){const post=new THREE.Mesh(POST,M.post);post.scale.y=height+h*0.5;post.position.set(dx,(height+h*0.5)/2,-0.02);g.add(post)}
 const f=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mats.face);f.position.set(0,height+h/2,0.04);g.add(f);
 const b=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mats.back);b.position.set(0,height+h/2,0.02);b.rotation.y=Math.PI;g.add(b);
 g.position.set(pos[0],0,-pos[1]);g.rotation.y=face;scene.add(g);return g;
}
/* gap overlay: the "look here" zone on the roundabout, halos and seconds above cars */
function buildOverlays(flat){
 OV.zoneMat=new THREE.MeshBasicMaterial({color:0x2fbf71,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});
 OV.zone=new THREE.Mesh(new THREE.RingGeometry(RI+0.3,RE-0.15,8,1,0,1),OV.zoneMat);OV.zone.position.z=0.06;OV.zone.visible=false;flat.add(OV.zone);
 const hg=new THREE.RingGeometry(2.3,3.0,28);hg.rotateX(-Math.PI/2);OV.halos=[];OV.labels=[];
 for(let i=0;i<4;i++){const h=new THREE.Mesh(hg,new THREE.MeshBasicMaterial({color:0xff3b30,transparent:true,opacity:.9,depthWrite:false}));h.visible=false;h.renderOrder=3;scene.add(h);OV.halos.push(h);
  const tx=canvasTex(200,84,drawTag('','#c62a35'));const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:false,transparent:true}));sp.scale.set(4.4,1.85,1);sp.visible=false;sp.renderOrder=6;sp.userData.key='';scene.add(sp);OV.labels.push(sp)}
 OV.lookSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(320,96,(g,w,h)=>drawTag('👁 '+t('lookHere'),'#1f4fa3')(g,w,h)),depthTest:false,transparent:true}));OV.lookSpr.scale.set(9,2.7,1);OV.lookSpr.visible=false;OV.lookSpr.renderOrder=6;scene.add(OV.lookSpr);
}
function setZone(phi){OV.zone.geometry.dispose();OV.zone.geometry=new THREE.RingGeometry(RI+0.3,RE-0.15,48,1,(phi-96)*D2R,100*D2R);const p=ringP(18,phi-48);OV.lookSpr.position.set(p[0],6.5,-p[1])}
function setTag(sp,txt,bg){const key=txt+bg;if(sp.userData.key===key)return;sp.userData.key=key;sp.material.map.userData.draw=drawTag(txt,bg);redraw(sp.material.map)}
function buildHud(){
 hud={scene:new THREE.Scene(),cam:new THREE.OrthographicCamera(-1,1,1,-1,-2,2)};
 RT.rear=new THREE.WebGLRenderTarget(384,112);RT.l=new THREE.WebGLRenderTarget(224,160);RT.r=new THREE.WebGLRenderTarget(224,160);RT.map=new THREE.WebGLRenderTarget(256,256);
 HC.rear=new THREE.PerspectiveCamera(24,384/112,0.3,2000);HC.l=new THREE.PerspectiveCamera(28,1.4,0.3,2000);HC.r=new THREE.PerspectiveCamera(28,1.4,0.3,2000);HC.map=new THREE.OrthographicCamera(-34,34,34,-34,1,400);
 const mm=(rt,flip)=>{const g=new THREE.PlaneGeometry(1,1);if(flip){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))}return new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:rt.texture}))};
 const fm=new THREE.MeshBasicMaterial({color:0x101317}),pl=()=>new THREE.Mesh(new THREE.PlaneGeometry(1,1),fm);
 HM.rear=mm(RT.rear,true);HM.l=mm(RT.l,true);HM.r=mm(RT.r,true);HM.map=mm(RT.map,false);HM.fRear=pl();HM.fl=pl();HM.fr=pl();HM.fmap=pl();
 HM.dash=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0x1b2026}));HM.wheel=new THREE.Mesh(new THREE.TorusGeometry(0.5,0.05,8,40,Math.PI),new THREE.MeshBasicMaterial({color:0x0b0e11}));
 HM.me=new THREE.Mesh(new THREE.CircleGeometry(1,3),new THREE.MeshBasicMaterial({color:0xf2b705}));
 for(const k of ['fRear','fl','fr','fmap'])HM[k].position.z=-0.5;HM.dash.position.z=-0.8;HM.wheel.position.z=-0.3;HM.me.position.z=0.2;
 hud.scene.add(HM.fRear,HM.fl,HM.fr,HM.fmap,HM.rear,HM.l,HM.r,HM.map,HM.dash,HM.wheel,HM.me);
}
function layoutHud(){
 const a=W/H,u=px=>px*2/H,X=px=>-a+u(px),Y=py=>1-u(py);hud.cam.left=-a;hud.cam.right=a;hud.cam.updateProjectionMatrix();
 const top=60,rw=Math.min(W*0.36,250),rh=rw*112/384,ms=Math.min(W*0.26,H*0.3,130),sw=Math.min(W*0.26,150),sh=sw/1.4,sy=H*0.6;
 const set=(m,f,cx,cy,w,h)=>{m.scale.set(u(w),u(h),1);m.position.set(X(cx),Y(cy),m.position.z);f.scale.set(u(w+6),u(h+6),1);f.position.set(X(cx),Y(cy),-0.5)};
 set(HM.rear,HM.fRear,W/2,top+rh/2,rw,rh);set(HM.map,HM.fmap,8+ms/2,top+ms/2,ms,ms);set(HM.l,HM.fl,8+sw/2,sy,sw,sh);set(HM.r,HM.fr,W-8-sw/2,sy,sw,sh);
 HM.me.scale.set(u(7),u(9),1);HM.me.position.set(X(8+ms/2),Y(top+ms/2+ms/2*(10/34)),0.2);HM.me.rotation.z=Math.PI/2;
 HM.dash.scale.set(2*a+0.1,0.3,1);HM.dash.position.set(0,-0.88,-0.8);HM.wheel.position.set(0,-1.14,-0.3);HM.wheel.scale.setScalar(Math.min(1,a*1.1));
}

/* ---------- vehicles and people ---------- */
const VT={
 car:{len:4.6,wid:1.8,low:[[-2.3,.3],[2.3,.3],[2.3,.62],[2.12,.86],[1.15,.98],[-1.95,1.02],[-2.28,.9],[-2.3,.66]],cab:[[1.12,.97],[.4,1.41],[-.98,1.43],[-1.72,1.0]],wr:.33,wx:[1.42,-1.4],ly:.7,cols:[0xf3f3ef,0xf3f3ef,0xd2d6da,0xb9bec4,0x2b2f35,0x7d1e2c,0x1f4fa3,0x5c636a]},
 suv:{len:4.95,wid:1.96,low:[[-2.47,.4],[2.47,.4],[2.47,.8],[2.36,1.04],[1.4,1.13],[-2.4,1.15],[-2.47,1.0]],cab:[[1.36,1.12],[.86,1.74],[-2.28,1.76],[-2.4,1.14]],wr:.4,wx:[1.52,-1.5],ly:.86,cols:[0xf3f3ef,0xf3f3ef,0xc5ad84,0x2b2f35,0xd2d6da]},
 pickup:{len:5.3,wid:1.86,low:[[-2.65,.4],[2.65,.4],[2.65,.76],[2.5,1.0],[1.6,1.08],[-2.65,1.1]],cab:[[1.55,1.08],[1.0,1.68],[-.45,1.7],[-.55,1.08]],wr:.38,wx:[1.75,-1.7],ly:.82,cols:[0xf3f3ef,0xd2d6da,0xb9bec4,0x7d1e2c]},
 bus:{len:12,wid:2.5,bus:true,wr:.5,wx:[4.1,-3.6],ly:.9,cols:[0xf4f4f0]}
};
const CM={};
function kit(){if(CM.glass)return;const b=c=>new THREE.MeshBasicMaterial({color:c});CM.glass=new THREE.MeshLambertMaterial({color:0x1c2632});CM.tyre=new THREE.MeshLambertMaterial({color:0x15181b});CM.head=b(0xfff6d8);CM.maroon=new THREE.MeshLambertMaterial({color:0xa31f34});CM.shadow=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false});CM.white=new THREE.MeshLambertMaterial({color:0xf4f4f0});CM.bodies={};
 CM.lamp=new THREE.BoxGeometry(0.06,0.16,0.4);CM.blink=new THREE.BoxGeometry(0.14,0.14,0.16);CM.sign=new THREE.BoxGeometry(0.95,0.34,0.42)}
const bodyMat=hex=>CM.bodies[hex]||(CM.bodies[hex]=new THREE.MeshLambertMaterial({color:hex}));
function vGeo(T){if(T.g)return T.g;const g={};
 if(T.bus){g.body=new THREE.BoxGeometry(T.len,2.55,T.wid);g.body.translate(0,1.75,0);g.win=new THREE.BoxGeometry(T.len-1.4,0.8,T.wid+0.04);g.win.translate(-0.4,2.3,0);g.stripe=new THREE.BoxGeometry(T.len+0.02,0.3,T.wid+0.04);g.stripe.translate(0,1.2,0);g.front=new THREE.BoxGeometry(0.08,1.2,T.wid-0.3);g.front.translate(T.len/2,2.2,0)}
 else{const ex=(pts,depth)=>{const sh=new THREE.Shape();sh.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)sh.lineTo(pts[i][0],pts[i][1]);sh.closePath();const geo=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:2,curveSegments:2});geo.translate(0,0,-depth/2);return geo};
  g.body=ex(T.low,T.wid-0.1);g.cab=ex(T.cab,T.wid-0.3);const c=T.cab;g.roof=new THREE.BoxGeometry(c[1][0]-c[2][0]+0.12,0.07,T.wid-0.26);g.roof.translate((c[1][0]+c[2][0])/2,Math.max(c[1][1],c[2][1])+0.04,0)}
 g.wheel=new THREE.CylinderGeometry(T.wr,T.wr,0.26,16);g.wheel.rotateX(Math.PI/2);g.shadow=new THREE.PlaneGeometry(T.len+0.3,T.wid+0.5);g.shadow.rotateX(-Math.PI/2);return T.g=g}
function carMesh(type,hex,learner){
 kit();const T=VT[type]||VT.car,G=vGeo(T),g=new THREE.Group(),body=new THREE.Group();g.add(body);const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);if(x!=null)o.position.set(x,y,z);body.add(o);return o};
 const bm=learner?M.learner:bodyMat(hex);
 if(T.bus){add(G.body,bm);add(G.win,CM.glass);add(G.stripe,CM.maroon);add(G.front,CM.glass)}else{add(G.body,bm);add(G.cab,CM.glass);add(G.roof,learner?CM.white:bm)}
 const half=T.len/2,zw=T.wid/2-0.18,tail=new THREE.MeshBasicMaterial({color:0x7a0d17}),bL=new THREE.MeshBasicMaterial({color:0x6b4200}),bR=new THREE.MeshBasicMaterial({color:0x6b4200});
 for(const z of [zw-0.1,-(zw-0.1)]){add(CM.lamp,CM.head,half+0.02,T.ly,z);add(CM.lamp,tail,-half-0.02,T.ly,z)}
 for(const [x,z,m] of [[half-0.06,-zw,bL],[-half+0.06,-zw,bL],[half-0.06,zw,bR],[-half+0.06,zw,bR]])add(CM.blink,m,x,T.ly-0.05,z);
 for(const x of T.wx)for(const z of [T.wid/2-0.16,-(T.wid/2-0.16)]){const w=new THREE.Mesh(G.wheel,CM.tyre);w.position.set(x,T.wr,z);g.add(w)}
 const sh=new THREE.Mesh(G.shadow,CM.shadow);sh.position.y=0.03;g.add(sh);
 if(learner){const s=new THREE.Mesh(CM.sign,M.roofSign);s.position.set((T.cab[1][0]+T.cab[2][0])/2,1.62,0);body.add(s)}
 const o={g,body,lit:[0,0],br:0,
  set(l,r){if(l!==o.lit[0]){o.lit[0]=l;bL.color.setHex(l?0xffb300:0x6b4200)}if(r!==o.lit[1]){o.lit[1]=r;bR.color.setHex(r?0xffb300:0x6b4200)}},
  brake(on){if(on!==o.br){o.br=on;tail.color.setHex(on?0xff2236:0x7a0d17)}},
  dispose(){tail.dispose();bL.dispose();bR.dispose()}};
 return o;
}
const PG={};
function pedMesh(kind){
 if(!PG.robe){PG.robe=new THREE.CylinderGeometry(0.17,0.3,1.44,10);PG.head=new THREE.SphereGeometry(0.125,12,10);PG.cap=new THREE.CylinderGeometry(0.115,0.12,0.09,12);PG.sh=new THREE.CircleGeometry(0.45,16);PG.sh.rotateX(-Math.PI/2);
  PG.white=new THREE.MeshLambertMaterial({color:0xf7f7f4});PG.black=new THREE.MeshLambertMaterial({color:0x17181b});PG.skin=new THREE.MeshLambertMaterial({color:0xb98258})}
 kit();const g=new THREE.Group(),body=new THREE.Group();g.add(body);const ab=kind==='abaya';
 const r=new THREE.Mesh(PG.robe,ab?PG.black:PG.white);r.position.y=0.72;body.add(r);const h=new THREE.Mesh(PG.head,ab?PG.black:PG.skin);h.position.y=1.58;if(ab)h.scale.setScalar(1.12);body.add(h);
 if(!ab){const c=new THREE.Mesh(PG.cap,PG.white);c.position.y=1.67;body.add(c)}const s=new THREE.Mesh(PG.sh,CM.shadow);s.position.y=0.03;g.add(s);return {g,body};
}
function addCar(kind,P,opt){
 const T=VT[opt.type||'car'];const c={id:++carId,kind,P,s:opt.s||0,v:opt.v||0,vp:opt.v||0,go:false,clear:0,sig:0,sigShown:0,hold:null,vCap:null,k:1,exitOK:false,exitClear:0,pace:null,auto:!!opt.auto,type:opt.type||'car',len:T.len,
  color:opt.color!=null?opt.color:T.cols[Math.floor(Math.random()*T.cols.length)],learner:!!opt.learner,pos:{},hPrev:null};
 c.mesh=carMesh(c.type,c.color,c.learner);scene.add(c.mesh.g);cars.push(c);samp(P,c.s,c.pos);place(c,0);return c;
}
function removeCar(c){scene.remove(c.mesh.g);c.mesh.dispose();const i=cars.indexOf(c);if(i>=0)cars.splice(i,1)}
function place(c,dt){
 const p=c.pos,h=Math.atan2(p.hy,p.hx);c.mesh.g.position.set(p.x,0,-p.y);c.mesh.g.rotation.y=h;
 if(dt>0){const acc=(c.v-c.vp)/dt;let dh=c.hPrev==null?0:h-c.hPrev;if(dh>Math.PI)dh-=2*Math.PI;if(dh<-Math.PI)dh+=2*Math.PI;const kap=c.v>0.5?dh/(c.v*dt):0;
  c.mesh.body.rotation.z=lerp(c.mesh.body.rotation.z,clamp(acc*0.007,-0.035,0.02),0.2);c.mesh.body.rotation.x=lerp(c.mesh.body.rotation.x,clamp(c.v*c.v*kap*0.012,-0.05,0.05),0.2);c.mesh.brake(acc<-1.2||c.v<0.3)}
 c.hPrev=h;c.vp=c.v;
}
function autoSig(c){const P=c.P,k=P.key;if(c.s>k.edge+3)return 0;if(P.ring)return c.s>P.sAtAng(P.xTh-80)?1:0;if(P.exit===1)return 1;if(c.s>k.inn&&c.pos.a>P.xTh-80)return 1;return P.lane==='L'?-1:0}

/* ---------- traffic rules ---------- */
function threat(th,self){
 const phi=th+24;
 for(const c of cars){if(c===self)continue;const p=c.pos;if(p.r>23||p.r<13)continue;if(c.s>c.P.key.edge-1)continue;
  let d=norm(phi-p.a);if(d>352)d-=360;if(p.a+d>c.P.aLeave+3)continue;if(d*D2R*p.r<27)return c}
 return null;
}
function followCap(c){
 const p=c.pos;let gap=1e9;
 for(const o of cars){if(o===c)continue;const q=o.pos,dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d>26||d<0.01)continue;
  const need=(c.len+o.len)/2,inC=p.r<22.8&&p.r>13.5,inO=q.r<22.8&&q.r>13.5;
  if(inC&&inO){if(Math.abs(p.r-q.r)>2.3)continue;const da=norm(q.a-p.a);if(da>90)continue;const arc=da*D2R*p.r-need;if(arc<gap)gap=arc}
  else{const f=(dx*p.hx+dy*p.hy)/d;if(f<0.7)continue;if(Math.abs(dx*p.hy-dy*p.hx)>2.1)continue;if(d-need<gap)gap=d-need}}
 return gap>50?99:Math.max(0,(gap-1.9)*1.5);
}
function outerBusy(c){const p=c.pos;for(const o of cars){if(o===c)continue;const q=o.pos;if(q.r<18.2||q.r>22.6)continue;if(o.s>o.P.key.edge)continue;const da=wrap(q.a-p.a);if(da>-32&&da<10)return o}return null}
function baseV(c){if(c.kind==='blind'&&c.s<c.P.key.edge)return 9.5;return vNom(c.P,c.s)*c.k}
function drive(c,dt){
 const k=c.P.key;let vt=baseV(c);
 if(!c.go&&!c.P.ring&&c.s<k.gw){const dist=k.gw-0.5-c.s;
  if(c.auto&&c.kind!=='player'){if(dist<16){if(threat(c.P.th,c))c.clear=0;else c.clear+=dt;if(c.clear>0.35)c.go=true}}
  if(!c.go)vt=Math.min(vt,Math.sqrt(2*3.4*Math.max(0,dist)))}
 if(c.P.lane==='L'&&!c.exitOK&&c.s>k.leave-9&&c.s<k.edge){if(outerBusy(c)){c.exitClear=0;vt=Math.min(vt,c.s>k.leave-2.5?0:2.5)}else{c.exitClear+=dt;if(c.exitClear>0.3)c.exitOK=true}}
 vt=Math.min(vt,followCap(c));
 if(c.hold!=null){const d=c.hold-c.s;vt=Math.min(vt,d<=0.05?0:Math.sqrt(2*3*d))}
 if(c.vCap!=null)vt=Math.min(vt,c.vCap);
 c.v+=clamp(vt-c.v,-6*dt,2.8*dt);if(c.v<0)c.v=0;c.s+=c.v*dt;samp(c.P,c.s,c.pos);
}
function pace(c,dt){
 const pa=player.pos.a,pc=c.pace;let off;
 if(pc.kind==='blind'){const prog=clamp((pa-(player.P.aLeave-74))/50,0,1);off=lerp(-28,-7,prog)}else off=lerp(-30,-3,clamp((pa-pc.a0)/40,0,1));
 let sW=Math.min(c.s+14*dt,Math.max(c.s,(pa+off-(c.P.aIn-10))*D2R*ROUT));if(followCap(c)<0.5)sW=c.s;
 c.v=(sW-c.s)/Math.max(dt,1e-4);c.s=sW;samp(c.P,c.s,c.pos);
}
/* the gap, seen from the learner's entry. ttc counts only cars that really cross the entry (the truth, used for marking).
   A car signalling right that has not started to leave is shown as "?", because you can't know yet if it will turn off. */
function gapInfo(){
 const phi=player.P.aIn;let ttc=99,car=null,unc=null;const list=[];
 for(const c of cars){if(c===player)continue;const P=c.P,p=c.pos;if(c.s>P.key.edge-1)continue;
  const onRing=p.r<=24&&p.r>=12.5&&(P.ring||c.s>=P.key.gw-0.5);let d,tt,pass,sig=false;
  if(onRing){d=wrap(phi-p.a);const passLim=-(c.len/2+3)/p.r/D2R;if(d<passLim||d>120)continue;
   /* a car that will turn off before you but gives no signal looks exactly like one that keeps coming, so it counts as coming */
   sig=c.sigShown>0&&c.s<P.key.leave;pass=p.a+d<=P.aLeave+2||(!sig&&c.s<P.key.leave);tt=d<0?0:d*D2R*p.r/Math.max(c.v,3.5)}
  else{/* still on its own approach road: it counts once it has committed to coming in (look left at the entry before yours too) */
   if(P.ring||!c.go||P.key.gw-c.s>45)continue;const phiU=P.aIn+norm(phi-P.aIn);pass=phiU<=P.aLeave+2;if(!pass)continue;
   tt=(ttAt(P,P.sAtAng(phiU))-ttAt(P,c.s))/Math.max(0.5,c.k);d=tt;if(tt>12)continue}
  if(!pass&&!(sig&&d<120))continue;
  const e={c,t:tt,pass,sig};list.push(e);
  if(pass&&tt<ttc){ttc=tt;car=c}
  if(sig&&tt<7&&(!unc||tt<unc.t))unc=e}
 list.sort((a,b)=>a.t-b.t);return {ttc,car,unc,list};
}
function stateOf(g){return g.ttc<DANGER?'bad':(g.ttc<TIGHT||g.unc)?'care':'ok'}
/* what the learner is shown: a signalling car is never shown as safe or as a number */
function viewOf(g){const first=g.list[0];if(first&&first.sig&&first.t>=1.5)return {st:'care',val:'?',sig:true};return {st:stateOf(g),val:g.ttc>=60?'—':t('secs',{t:f1(g.ttc)}),sig:false}}

/* ---------- traffic generation ---------- */
const AMB_CASE=[[0,1],[90,1]];
function spawnAmbient(){
 let th,exit;if(D&&D.kind==='case'){[th,exit]=AMB_CASE[Math.floor(Math.random()*2)]}else{const arms=D?[0,90,180]:[0,90,180,270];th=arms[Math.floor(Math.random()*arms.length)];const r=Math.random();exit=r<0.33?1:r<0.68?2:r<0.9?3:4}
 const lane=exit<=2?'R':'L',sp=armP(th,80,lane==='R'?ENR:ENL);for(const c of cars){const dx=c.pos.x-sp[0],dy=c.pos.y-sp[1];if(dx*dx+dy*dy<180)return false}
 const lr=!D&&!cars.some(c=>c.learner)&&Math.random()<0.6;
 const T=lr?'car':['car','car','car','suv','suv','pickup'][Math.floor(Math.random()*6)];addCar('traffic',makePath({th,exit,lane,t0:80}),{v:9,auto:true,type:T,learner:lr});return true;
}
function ambGap(){const lv=D?D.level:2;if(D&&D.kind==='case')return 5.5+Math.random()*4;return lv>=3?1.7+Math.random()*1.1:(D&&D.mode==='learn'?3.6+Math.random()*1.6:3.0+Math.random()*1.6)}
/* free drive: after a real wait at the line no new cars are sent, so a safe gap always comes */
function courtesy(){return !!(D&&D.kind==='free'&&D.T0!=null&&!D.went&&D.simT-D.T0>(D.mode==='learn'?2.5:D.level>=3?10:7))}
function simStep(dt){
 const lv=D?D.level:2;if(lv>=1&&!courtesy()){spawnT-=dt;if(spawnT<=0)spawnT=spawnAmbient()?ambGap():0.4}
 if(D)D.simT+=dt;
 for(const c of cars.slice()){if(c.pace){pace(c,dt);continue}drive(c,dt);if(c!==player&&c.s>=c.P.L-0.5)removeCar(c)}
 for(const p of peds)stepPed(p,dt);
}
function stepPed(p,dt){
 if(p.walking){p.s=Math.min(p.s1,p.s+1.25*dt);p.walkT+=dt;if(p.s>=p.s1)p.walking=false}
 const q=armP(p.th,p.t,p.s);p.m.g.position.set(q[0],0,-q[1]);p.m.g.rotation.y=p.face;p.m.body.position.y=p.walking?Math.abs(Math.sin(p.walkT*6.5))*0.05:0;p.m.body.rotation.z=p.walking?Math.sin(p.walkT*6.5)*0.04:0;
}
function addPed(th,tAt,s0,s1,kind){const m=pedMesh(kind);scene.add(m.g);const a=armP(th,tAt,s0),b=armP(th,tAt,s1);const p={id:'p'+(++carId),th,t:tAt,s:s0,s0,s1,m,kind,walking:false,walkT:0,face:Math.atan2(b[1]-a[1],b[0]-a[0])};peds.push(p);stepPed(p,0);return p}

/* ---------- drills ---------- */
const sigVal=r=>r===1?1:r===2?0:-1,sigKey=r=>r===1?'sigR':r===2?'sigN':'sigL';
const STEP={intro:'st_lane',look:'st_gap',gap:'st_gap',inside:'st_in',exitSig:'st_out',check:'st_check',exit:'st_exit'};
const QCASE={emptyQ:'empty',laneQ:'laneChange',cutQ:'cutAcross',pedQ:'ped',missedQ:'missed'};
function clearAll(){for(const c of cars.slice())removeCar(c);for(const p of peds)scene.remove(p.m.g);peds.length=0;player=null;if(ribbon){scene.remove(ribbon);ribbon.geometry.dispose();ribbon=null}}
function startDrill(mode){
 if(!renderer)return;audio();stopReplay();clearAll();S.mode=mode;
 const kind=S.cur==='free'?'free':'case',cs=kind==='case'?CS[S.cur]:{};
 const route=kind==='free'?(S.routeSel==='rand'?1+Math.floor(Math.random()*4):S.routeSel):cs.route,lane=route<=2?'R':'L';
 D={kind,cid:S.cur,cs,mode,route,lane,level:kind==='free'?(mode==='learn'?2:S.level):(cs.amb===false?0:1),ev:[],ei:0,notes:[],q:null,fb:null,done:false,later:[],slowUntil:0,
  atGap:false,went:false,cap:null,res:null,cur:null,simT:0,T0:null,sched:[],g:null,clearFor:0,gapWin:0,hes:false,rec:[],recT:0,recEnd:0,autoEntry:mode==='learn'};
 spawnT=0;if(D.level>=1)for(let i=0;i<380;i++)simStep(0.05);D.simT=0;
 const P=makePath({th:P_ARM,exit:route,lane,t0:cs.t0||100,lc:lane==='L',lcS:cs.overtake?112:undefined});
 for(const c of cars.slice()){const dx=c.pos.x-P.X[0],dy=c.pos.y-P.Y[0];if(dx*dx+dy*dy<500||(c.P.th===P_ARM&&!c.P.ring))removeCar(c)}
 player=addCar('player',P,{type:'car',v:0,learner:true});setZone(P.aIn);
 if(cs.cars)D.sched=cs.cars.map(o=>Object.assign({done:false,car:null},o));
 if(cs.queue){const F=addCar('traffic',makePath({th:P_ARM,exit:2,lane:'R',t0:60}),{type:'suv',v:0});F.s=F.P.key.gw-0.6;F.hold=F.s;samp(F.P,F.s,F.pos);place(F,0);D.front=F;
  player.s=P.key.gw-0.6-(F.len+player.len)/2-2.3;samp(P,player.s,player.pos);place(player,0);D.T0=0}
 if(cs.overtake){const O=addCar('traffic',makePath({th:P_ARM,exit:3,lane:'L',t0:160}),{type:'suv',v:16,auto:true,color:0x2b2f35});O.k=1.8;D.over=O}
 if(cs.ped){const th=norm(P.xTh);D.ped=addPed(th,ZEB+1.75,-(HW+2.2),-(SPL+0.4),'dish');addPed(th,ZEB+1.2,HW+2.6,HW+2.6,'abaya')}
 D.ev=buildEvents();if(mode==='learn')buildRibbon(P);
 if(S.view==='driver')S.yaw=0;S.ts=1;D.cur=null;renderSheet();drawSteps();updGo();
}
function buildEvents(){
 const P=player.P,k=P.key,cs=D.cs,free=D.kind==='free',learn=D.mode==='learn',ev=[{id:'intro',s:0},{id:'sig',s:3}];
 if(cs.overtake)ev.push({id:'laneQ',s:3.2});
 if(!cs.queue)ev.push({id:'look',s:k.gw-34});
 if(D.cid==='empty')ev.push({id:'emptyQ',s:k.gw-30});
 ev.push({id:'gap',s:k.gw-22},{id:'inside',s:k.inn+4});
 if(D.route>=2)ev.push({id:'exitSig',s:P.sAtAng(P.xTh-80)});
 if(D.lane==='L'&&(cs.blind||(free&&(learn||D.level>=3))))ev.push({id:'blindSpawn',s:P.sAtAng(P.aLeave-104)});
 if(cs.blocker)ev.push({id:'blockSpawn',s:P.sAtAng(P.aLeave-104)});
 if(D.lane==='L')ev.push({id:'check',s:P.sAtAng(P.aLeave-25)});
 if(cs.ped)ev.push({id:'ped',s:P.sAtAng(P.aLeave-12)});
 ev.push({id:'exit',s:k.edge},{id:'done',s:k.edge+(cs.ped?26:22)});
 return ev.sort((a,b)=>a.s-b.s);
}
function buildRibbon(P){
 const pos=[],step=1.2;for(let s=0;s<P.key.edge+30;s+=step){const a={},b={};samp(P,s,a);samp(P,Math.min(P.L,s+step),b);const nx=-a.hy*0.45,ny=a.hx*0.45,mx=-b.hy*0.45,my=b.hx*0.45;
  pos.push(a.x+nx,0.07,-(a.y+ny),b.x+mx,0.07,-(b.y+my),b.x-mx,0.07,-(b.y-my),a.x+nx,0.07,-(a.y+ny),b.x-mx,0.07,-(b.y-my),a.x-nx,0.07,-(a.y-ny))}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 ribbon=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xf2b705,transparent:true,opacity:0.45,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));scene.add(ribbon);
}
function cap(parts){D.cap=parts;D.q=null;D.fb=null;renderSheet();speak(capText(parts))}
const capText=parts=>parts.map(x=>Array.isArray(x)?t(x[0],x[1]):L(x)).join(' ');
function slow(sec){S.ts=0.35;D.slowUntil=clock+sec}
function note(k,v,type,crit){if(D.notes.some(n=>n.k===k))return;D.notes.push({k,v,type,crit:!!crit,pen:type==='bad'?30:type==='warn'?10:0})}
function onEv(e){
 const learn=D.mode==='learn',free=D.kind==='free',cs=D.cs,k=player.P.key;if(STEP[e.id]){D.cur=e.id;drawSteps()}
 switch(e.id){
 case 'intro':
  if(free){if(learn){cap([['cap_intro',{n:D.route,dir:t('r'+D.route)}],['cap_'+(D.lane==='R'?'laneR':'laneL')]]);slow(3.2)}else{player.hold=0;ask('lane')}}
  else{const c=ctext(D.cid);cap(cs.queue?[['cap_queue']]:[c.s||c.goal]);slow(2.6)}break;
 case 'sig':if(cs.overtake){player.sig=0;break}if(free&&!learn)ask('sig');else{player.sig=sigVal(D.route);if(free){cap([['cap_'+sigKey(D.route)]]);slow(2.2)}}break;
 case 'laneQ':if(learn){cap([['cap_overtake']]);slow(2.6);D.later.push([2.4,()=>laneWait()])}else ask('laneQ');break;
 case 'look':cap([['cap_lookLeft']]);break;
 case 'emptyQ':if(learn)cap([['cap_lookLeft']]);else ask('emptyQ');break;
 case 'gap':D.atGap=true;if(!(D.autoEntry&&D.cid==='empty'))player.hold=k.gw-0.5;break;
 case 'inside':if(D.went)cap([['cap_inside']]);break;
 case 'exitSig':if(free&&!learn)ask('exitSig');else{player.sig=1;cap([['cap_exitSig']]);if(learn)slow(2)}break;
 case 'blindSpawn':D.wantPace='blind';break;
 case 'blockSpawn':D.wantPace='block';break;
 case 'check':
  if(cs.blocker){if(learn){cap([['cap_blocked']]);slow(2.6);S.auto=[95,2.2];D.later.push([1.8,()=>goRound()])}else ask('missedQ')}
  else if(learn){cap([['cap_check']]);slow(2.6);S.auto=[95,2.2];if(D.pacer)D.later.push([1.8,()=>{cap([['cap_blind']]);releasePacer()}])}
  else ask('check');break;
 case 'check2':cap([['cap_clearNow']]);if(learn)S.auto=[95,1.8];break;
 case 'ped':if(D.ped)D.ped.walking=true;if(learn){cap([['cap_ped']]);slow(2.4);pedHold()}else ask('pedQ');break;
 case 'exit':player.sig=0;if(learn)cap([['cap_exit']]);break;
 case 'done':finish();break;
 }
}
function laneWait(){if(!player)return;const P2=makePath({th:P_ARM,exit:3,lane:'L',t0:130,lc:true,lcS:92});player.s=P2.sNear([player.pos.x,player.pos.y]);player.P=P2;samp(P2,player.s,player.pos);player.vCap=6;D.waitOver=true}
function goRound(){
 if(!player)return;const P2=makePath({th:P_ARM,exit:D.route+4,lane:'L',t0:100,lc:true});const a=player.pos.a;player.P=P2;player.s=P2.sAtAng(a);samp(P2,player.s,player.pos);player.exitOK=false;
 D.ev=D.ev.slice(0,D.ei).concat([{id:'check2',s:P2.sAtAng(P2.aLeave-25)},{id:'exit',s:P2.key.edge},{id:'done',s:P2.key.edge+22}]);
 if(D.pacer&&D.pacer.pace)D.pacer.pace.rel=P2.aLeave-360+10;
}
function pedHold(){const xTh=player.P.xTh;player.hold=player.P.sNear(armP(xTh,ZEB-2.4,-ENR));D.pedHold=true}
function trySpawnPacer(){
 const pa=player.pos.a;if(pa>player.P.aLeave-50){D.wantPace=null;return}
 let ring=null;for(const off of [-30,-38,-24,-44]){const sp=ringP(ROUT,pa+off);if(!cars.some(c=>(c.pos.x-sp[0])**2+(c.pos.y-sp[1])**2<110)){ring=pa+off;break}}if(ring==null)return;
 const blk=D.wantPace==='block',P=makePath({th:0,exit:0,lane:'R',ring:Math.round(ring*2)/2,x:player.P.xTh+90});
 const c=addCar(blk?'traffic':'blind',P,{type:blk?'suv':'car',color:blk?0x2b2f35:0xd2d6da});c.s=10*D2R*ROUT;c.go=true;c.pace={kind:blk?'block':'blind',a0:pa};samp(P,c.s,c.pos);place(c,0);D.pacer=c;D.wantPace=null;
}
function releasePacer(){const c=D.pacer;if(!c||!c.pace)return;c.pace=null;c.v=Math.max(c.v,9.5);c.k=1.25;player.vCap=2.6;D.waitPacer=true}
/* scheduled traffic: each car is timed to reach the learner's entry a set number of seconds after the learner reaches the line */
function playerETA(){
 const p=player,stop=p.P.key.gw-0.5;if(p.s>=stop-0.3)return 0;let s=p.s,v=p.v,tt=0;
 for(let i=0;i<1500&&s<stop-0.05;i++){const dt=0.04;let vt=vNom(p.P,s);if(p.vCap!=null)vt=Math.min(vt,p.vCap);vt=Math.min(vt,Math.sqrt(2*3*Math.max(0,stop-s)));v+=clamp(vt-v,-6*dt,2.8*dt);if(v<0.05&&stop-s<0.4)break;s+=v*dt;tt+=dt}return tt;
}
function refS(P,sc){if(sc.ref==='leave')return P.key.leave;const phi=player.P.aIn;return P.sAtAng(P.aIn+norm(phi-P.aIn))}
function schedule(){
 if(!D.sched.length)return;const now=D.simT,T0=D.T0!=null?D.T0:now+playerETA();
 for(const sc of D.sched){if(sc.done)continue;const Tarr=T0+sc.off;
  if(!sc.car){const need=Tarr-now;let pick=null;
   for(const t0 of [160,140,120,100,85,72,60]){const P=makePath({th:sc.arm,exit:sc.exit,lane:sc.lane,t0}),sr=refS(P,sc),tr=ttAt(P,sr);if(tr<=need*1.06){pick={P,sr,tr};break}}
   if(!pick){if(need>40)continue;const P=makePath({th:sc.arm,exit:sc.exit,lane:sc.lane,t0:60});pick={P,sr:refS(P,sc)}}
   else if(pick.tr<need*0.78&&need>6)continue;
   const c=addCar('traffic',pick.P,{type:sc.type||'car',v:9.5});c.go=true;c.sc=sc;if(sc.sig!=null)c.sigOverride=sc.sig;sc.car=c;sc.sRef=pick.sr;if(sc.tag==='C')D.cutCar=c}
  else{const c=sc.car;if(!cars.includes(c)||c.s>=sc.sRef){sc.done=true;c.k=sc.kAfter||1;continue}const rem=ttAt(c.P,sc.sRef)-ttAt(c.P,c.s),left=Math.max(0.5,Tarr-now);c.k=lerp(c.k,clamp(rem/left,0.55,1.45),0.08)}}
}
/* questions */
function ask(kind){
 S.ts=kind==='lane'?1:0.06;const q={kind,opts:null,spatial:false};
 if(kind==='lane'){q.opts=[['L',['laneL']],['R',['laneR']]];q.spatial=true;q.text=['q_lane',{n:D.route}]}
 else if(kind==='sig'){q.opts=[[-1,['sigL']],[0,['sigN']],[1,['sigR']]];q.spatial=true;q.text=['q_sig']}
 else if(kind==='exitSig'){q.opts=[[-1,['sigL']],[0,['sigKeep']],[1,['sigR']]];q.spatial=true;q.text=['q_exitSig',{m:D.route-1}]}
 else if(kind==='check'){q.opts=shuffle([['mirror',['o_mirror']],['now',['o_exitNow']],['stop',['o_stop']]]);q.text=['q_check']}
 else if(kind==='blind'){q.opts=shuffle([['pass',['o_letPass']],['pri',['o_priority']],['stop',['o_stop']]]);q.text=['q_blind']}
 else{const Q=ctext(QCASE[kind]).q;q.cq=Q;q.text=Q.q;q.opts=shuffle(Q.opts.map(o=>[o.v,o]))}
 D.q=q;D.fb=null;renderSheet();speak(capText([q.text]));
}
function answer(v){
 if(!D||!D.q)return;const q=D.q,kind=q.kind;let ok=false,msg=null,next=null;
 if(kind==='lane'){ok=v===D.lane;if(!ok)note('f_lane',null,'warn');msg=['cap_'+(D.lane==='R'?'laneR':'laneL')];player.hold=null}
 else if(kind==='sig'){ok=v===sigVal(D.route);if(!ok)note('f_sig',null,'warn');msg=['cap_'+sigKey(D.route)];player.sig=sigVal(D.route)}
 else if(kind==='exitSig'){ok=v===1;if(!ok)note('f_exitSig',null,'warn');msg=['fb_exitSig'];player.sig=1}
 else if(kind==='check'){ok=v==='mirror';if(v==='now'){note('f_check',null,D.pacer?'bad':'warn',!!D.pacer);msg=[D.pacer?'fb_blindPri':'fb_check'];if(D.pacer){brakeFx();releasePacer()}}else if(v==='stop'){note('f_check',null,'warn');msg=['fb_noStop']}else msg=['fb_check'];if(D.pacer&&D.pacer.pace&&v!=='now')next=()=>ask('blind')}
 else if(kind==='blind'){ok=v==='pass';if(v==='pri'){note('f_blind',null,'bad',true);msg=['fb_blindPri'];brakeFx()}else if(v==='stop'){note('f_check',null,'warn');msg=['fb_blindStop']}else msg=['cap_blind'];releasePacer()}
 else{const Q=q.cq;ok=v===Q.ok;const crit=(Q.crit||[]).includes(v);if(!ok){D.notes.push({k:'f_case',txt:Q.fb[v],type:crit?'bad':'warn',crit,pen:crit?30:10});if(crit)brakeFx()}msg=ok?null:Q.fb[v];
  if(kind==='emptyQ'){if(v==='slow')D.autoEntry=true}
  else if(kind==='laneQ')laneWait();
  else if(kind==='pedQ')pedHold();
  else if(kind==='missedQ')goRound();
  else if(kind==='cutQ'){player.vCap=4;D.later.push([2.6,()=>{if(player)player.vCap=null}])}
  if(!msg)msg=ctext(QCASE[kind]).rule}
 D.q=null;D.fb={ok,msg,next};renderSheet();speak((ok?t('fb_ok')+'. ':'')+capText([msg]));
 if(ok){const m=msg;setTimeout(()=>{if(D&&D.fb&&D.fb.msg===m)cont()},next?700:1400)}
}
function cont(){if(!D||!D.fb)return;const n=D.fb.next;D.fb=null;if(n){n();return}S.ts=1;renderSheet()}
function onGo(){
 if(!D||!D.atGap||D.went)return;audio();const g=gapInfo();D.g=g;
 if(g.ttc<DANGER){note('go_danger',{t:f1(g.ttc)},'bad',true);toast(t('go_danger',{t:f1(g.ttc)}),'bad');brakeFx();return}
 if(g.unc)note('go_unc',null,'warn');else if(g.ttc<TIGHT)note('go_tight',{t:f1(g.ttc)},'warn');else if(g.ttc>=60)note('go_clear',null,'good');else note('go_good',{t:f1(g.ttc)},'good');
 commit();
}
function commit(){D.went=true;D.atGap=false;player.hold=null;player.go=true;updGo();cap([['cap_inside']])}
function finish(){
 D.done=true;S.ts=1;D.cur='end';drawSteps();updGo();player.hold=player.s+18;D.recEnd=D.simT+2;
 const crit=D.notes.some(n=>n.crit);
 if(D.kind==='case'){D.res={pass:D.mode==='learn'?null:!crit};if(OD.Store&&OD.Store.caseResult)OD.Store.caseResult(D.cid,D.mode,!crit)}
 else if(D.mode==='practice'){const score=Math.max(0,100-D.notes.reduce((a,n)=>a+n.pen,0));D.res={score,pass:score>=70&&!crit};if(OD.Store&&OD.Store.round)OD.Store.round(D.route,score,D.res.pass)}
 else{D.res={learn:true};if(OD.Store&&OD.Store.roundWatched)OD.Store.roundWatched(D.route)}
 renderSheet();renderCases();
 if(D.kind==='case'){const c=ctext(D.cid);speak(L(c.r||c.rule))}
}
/* every frame: the controller that watches the learner's drive */
function control(dtR,dt){
 if(!D||D.done||!player){updGo();return}const k=player.P.key,learn=D.mode==='learn';
 if(D.slowUntil&&clock>D.slowUntil){D.slowUntil=0;if(!D.q&&!D.fb)S.ts=1}
 for(const l of D.later.slice()){l[0]-=dtR;if(l[0]<=0){D.later.splice(D.later.indexOf(l),1);l[1]()}}
 if(D.front&&!D.front.go&&D.simT>2.2){D.front.hold=null;D.front.go=true}
 schedule();
 while(!D.q&&!D.fb&&!D.done&&D.ei<D.ev.length&&player.s>=D.ev[D.ei].s)onEv(D.ev[D.ei++]);
 if(D.wantPace)trySpawnPacer();
 if(D.waitPacer&&D.pacer){const da=wrap(D.pacer.pos.a-player.pos.a);if(da>20||D.pacer.s>D.pacer.P.key.edge||!cars.includes(D.pacer)){player.vCap=null;D.waitPacer=false}}
 if(D.pacer&&D.pacer.pace&&D.pacer.pace.kind==='block'&&D.pacer.pace.rel!=null&&player.pos.a>D.pacer.pace.rel){D.pacer.pace=null;D.pacer.v=9.5;D.pacer.k=1.2}
 if(D.waitOver&&D.over){const O=D.over;if(!cars.includes(O)||O.pos.y>player.pos.y+12){player.vCap=null;D.waitOver=false;O.k=1;player.sig=-1;cap([['cap_moveNow']])}}
 if(D.over&&D.over.k>1&&D.over.pos.y>player.pos.y+20)D.over.k=1;
 if(D.pedHold&&D.ped&&!D.ped.walking&&D.ped.s>=D.ped.s1-0.05){player.hold=null;D.pedHold=false}
 if(D.cs.cut&&!D.cutDone&&D.cutCar&&cars.includes(D.cutCar)){const C=D.cutCar,da=wrap(C.pos.a-player.pos.a);if(C.s>C.P.key.leave-1&&player.s>k.inn&&da>0&&da<120&&da*D2R*20<45){D.cutDone=true;if(learn){cap([['cap_cut']]);slow(2.4);player.vCap=4;D.later.push([2.6,()=>{if(player)player.vCap=null}])}else ask('cutQ')}}
 if(D.atGap&&!D.went){const g=gapInfo();D.g=g;const atLine=player.v<0.25&&player.s>k.gw-2.6,st=stateOf(g);
  if(D.T0==null&&atLine)D.T0=D.simT;
  if(D.autoEntry){const ready=st==='ok'&&g.ttc>=SAFE&&followCap(player)>5&&(!D.sched.length||atLine);D.clearFor=ready?D.clearFor+dt:0;
   if(D.clearFor>0.45&&player.s>k.gw-16){commit();if(learn)cap([['cap_goNow']])}
   else if(learn&&atLine&&!D.q){const key=viewOf(g).sig||(g.unc&&g.ttc>=TIGHT)?'w:sig':'w:car';if(D.waitKey!==key){D.waitKey=key;cap(key==='w:sig'?[['cap_waitSig']]:[['cap_wait']])}}}
  else if(atLine){if(st==='ok'&&g.ttc>=6){D.gapWin+=dt;D.bestGap=Math.max(D.bestGap||0,g.ttc)}else{if(D.gapWin>3&&!D.hes){D.hes=true;note('go_hes',{t:f1(Math.min(D.bestGap||6,9.9))},'warn')}D.gapWin=0;D.bestGap=0}}
 }else D.g=player.s<k.inn+3&&player.s>k.gw-40?gapInfo():null;
 updGo();
}
function updGo(){const v=!!(D&&!D.done&&D.atGap&&!D.went&&!D.autoEntry&&player&&player.v<0.25&&player.s>player.P.key.gw-2.6&&!D.q&&!D.fb&&!RP);if(ui.go.hidden===v)ui.go.hidden=!v}
function record(dt){
 if(!D||D.recEnd<0)return;if(D.recEnd>0&&D.simT>D.recEnd){D.recEnd=-1;return}
 D.recT-=dt;if(D.recT>0)return;D.recT=0.1;
 const f={t:D.simT,c:cars.map(c=>[c.id,c.type,c.color,c.learner?1:0,c.pos.x,c.pos.y,Math.atan2(c.pos.hy,c.pos.hx),c.mesh.lit[0],c.mesh.lit[1],c.mesh.br]),p:peds.map(p=>[p.id,p.kind,p.m.g.position.x,-p.m.g.position.z,p.face])};
 D.rec.push(f);if(D.rec.length>900)D.rec.shift();
}

/* ---------- replay ---------- */
function startReplay(){
 if(!D||D.rec.length<5)return;stopReplay();RP={i:0,t:D.rec[0].t,meshes:{},peds:{},me:null};
 for(const c of cars)c.mesh.g.visible=false;for(const p of peds)p.m.g.visible=false;if(ribbon)ribbon.visible=false;
 S.viewBefore=S.view;setView('top');ui.badge.hidden=false;renderSheet();
}
function stopReplay(){if(!RP)return;for(const id in RP.meshes){scene.remove(RP.meshes[id].g);RP.meshes[id].dispose()}for(const id in RP.peds)scene.remove(RP.peds[id].g);RP=null;for(const c of cars)c.mesh.g.visible=true;for(const p of peds)p.m.g.visible=true;ui.badge.hidden=true;if(S.viewBefore){setView(S.viewBefore);S.viewBefore=null}renderSheet()}
function stepReplay(dtR){
 const R=D.rec;RP.t+=dtR;while(RP.i<R.length-2&&R[RP.i+1].t<=RP.t)RP.i++;if(RP.t>=R[R.length-1].t){stopReplay();return}
 const a=R[RP.i],b=R[RP.i+1],u=clamp((RP.t-a.t)/Math.max(1e-3,b.t-a.t),0,1),bm={};for(const e of b.c)bm[e[0]]=e;const seen={};
 for(const e of a.c){const id=e[0],n=bm[id]||e;let m=RP.meshes[id];if(!m){m=RP.meshes[id]=carMesh(e[1],e[2],!!e[3]);scene.add(m.g)}seen[id]=1;
  let dh=n[6]-e[6];if(dh>Math.PI)dh-=2*Math.PI;if(dh<-Math.PI)dh+=2*Math.PI;m.g.position.set(lerp(e[4],n[4],u),0,-lerp(e[5],n[5],u));m.g.rotation.y=e[6]+dh*u;m.set(!!e[7],!!e[8]);m.brake(!!e[9]);m.g.visible=true;
  if(e[3])RP.me={x:m.g.position.x,y:-m.g.position.z,hx:Math.cos(m.g.rotation.y),hy:Math.sin(m.g.rotation.y)}}
 for(const id in RP.meshes)if(!seen[id])RP.meshes[id].g.visible=false;
 for(const e of a.p){let m=RP.peds[e[0]];if(!m){m=RP.peds[e[0]]=pedMesh(e[1]);scene.add(m.g)}m.g.position.set(e[2],0,-e[3]);m.g.rotation.y=e[4]}
 if(ui.rpbar)ui.rpbar.style.width=(100*(RP.t-R[0].t)/Math.max(1,R[R.length-1].t-R[0].t)).toFixed(1)+'%';
}

/* ---------- sound and voice ---------- */
let AC=null;
function audio(){if(!S.snd)return null;try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){AC=null}return AC}
function tick(){const a=AC&&S.snd?AC:null;if(!a||a.state!=='running')return;const o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.value=1500;g.gain.setValueAtTime(0.035,a.currentTime);g.gain.exponentialRampToValueAtTime(0.0001,a.currentTime+0.03);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+0.04)}
function beep(){const a=audio();if(!a)return;[0,0.22].forEach(d=>{const o=a.createOscillator(),g=a.createGain();o.type='sawtooth';o.frequency.value=430;g.gain.setValueAtTime(0.0001,a.currentTime+d);g.gain.linearRampToValueAtTime(0.05,a.currentTime+d+0.02);g.gain.linearRampToValueAtTime(0.0001,a.currentTime+d+0.16);o.connect(g);g.connect(a.destination);o.start(a.currentTime+d);o.stop(a.currentTime+d+0.2)})}
function brakeFx(){beep();try{navigator.vibrate&&navigator.vibrate([80,60,80])}catch(e){}if(ui.stage){ui.stage.classList.remove('shake');void ui.stage.offsetWidth;ui.stage.classList.add('shake')}}
function speak(txt){if(S.snd<2||!txt||!('speechSynthesis' in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt.replace(/[✓✗]/g,''));u.lang={ar:'ar-SA',en:'en-GB',hi:'hi-IN'}[OD.lang];u.rate=OD.lang==='en'?1.02:0.95;const vs=speechSynthesis.getVoices().filter(v=>v.lang&&v.lang.toLowerCase().startsWith(OD.lang));if(vs.length)u.voice=vs[0];speechSynthesis.speak(u)}catch(e){}}

/* ---------- camera ---------- */
function updCam(dtR){
 const p=RP&&RP.me?RP.me:(player?player.pos:{x:0,y:-38,hx:0,hy:1}),drv=S.view==='driver'&&!RP;
 if(S.lookT>0)S.lookT-=dtR;if(S.auto){S.auto[1]-=dtR;if(S.auto[1]<=0)S.auto=null}
 let yT=0;if(S.drag)yT=S.drag.yaw;else if(S.lookT>0)yT=S.lookDir*100;else if(S.auto)yT=S.auto[0];
 else if(drv&&S.hints&&D&&!D.done&&D.atGap&&!D.went&&player&&player.s>player.P.key.gw-12)yT=-58;
 S.yaw+=(yT-S.yaw)*(1-Math.exp(-dtR*(S.drag?18:6)));
 if(drv){
  const rx=p.hy,ry=-p.hx,yaw=S.yaw*D2R,ex=p.x+p.hx*0.25-rx*0.38,ey=p.y+p.hy*0.25-ry*0.38,dx=p.hx*Math.cos(yaw)+rx*Math.sin(yaw),dy=p.hy*Math.cos(yaw)+ry*Math.sin(yaw);
  cam.position.set(ex,1.22,-ey);cam.lookAt(ex+dx*10,1.02,-(ey+dy*10));
  HC.rear.position.set(p.x+p.hx*0.45,1.38,-(p.y+p.hy*0.45));HC.rear.lookAt(p.x-p.hx*20,1.15,-(p.y-p.hy*20));
  for(const [cm,sd] of [[HC.l,-1],[HC.r,1]]){const sx=p.x+p.hx*0.75+rx*1.02*sd,sy=p.y+p.hy*0.75+ry*1.02*sd;cm.position.set(sx,1.05,-sy);cm.lookAt(sx-p.hx*20+rx*2.6*sd,0.9,-(sy-p.hy*20+ry*2.6*sd))}
  const mx=p.x+p.hx*10,my=p.y+p.hy*10;HC.map.position.set(mx,150,-my);HC.map.up.set(p.hx,0,-p.hy);HC.map.lookAt(mx,0,-my);return;
 }
 const a=W/H;
 if(S.view==='top'||RP){
  let tx,ty,span=0;const pts=[[p.x,p.y]];
  if(!RP&&player&&D&&!D.done&&player.s>player.P.key.gw-40&&player.s<player.P.key.inn+6){pts.push(ringP(ROUT,player.P.aIn));const g=D.g;if(g&&g.car&&g.ttc<9)pts.push([g.car.pos.x,g.car.pos.y]);if(g&&g.unc)pts.push([g.unc.c.pos.x,g.unc.c.pos.y])}
  if(pts.length>1){tx=pts.reduce((s,q)=>s+q[0],0)/pts.length;ty=pts.reduce((s,q)=>s+q[1],0)/pts.length;for(const q of pts)span=Math.max(span,Math.hypot(q[0]-tx,q[1]-ty))}
  else{const f=clamp(0.62-(Math.hypot(p.x,p.y)-40)/150,0.25,0.62);tx=lerp(p.x,0,f);ty=lerp(p.y,0,f)}
  const hgt=(a<0.8?104:a<1.3?84:66)+Math.max(0,span-18)*1.6,back=hgt*0.46;want.set(tx,hgt,-ty+back);look.set(tx,0,-ty+3);
 }else{const B=S.view==='thumb'?[17,10,12]:[13,6.5,10];want.set(p.x-p.hx*B[0],B[1],-(p.y-p.hy*B[0]));look.set(p.x+p.hx*B[2],1,-(p.y+p.hy*B[2]))}
 cam.position.lerp(want,1-Math.exp(-dtR*3.2));curLook.lerp(look,1-Math.exp(-dtR*4.5));cam.lookAt(curLook);
}
function setView(v){
 S.view=v;if(!cam)return;cam.fov=v==='driver'?66:v==='chase'?56:50;cam.near=v==='driver'?0.08:v==='chase'?0.3:0.5;cam.updateProjectionMatrix();
 if(v!=='driver'){const p=player?player.pos:{x:0,y:-38};cam.position.set(p.x,60,-p.y+60);curLook.set(p.x,0,-p.y)}
 S.yaw=0;if(ui.look)ui.look.hidden=v!=='driver';if(ui.view)ui.view.setAttribute('aria-label',t('view_'+v));saveS();
}

/* ---------- overlays ---------- */
const COL={bad:'#c62a35',care:'#c77d00',ok:'#1f7f46'},HEX={bad:0xff3b30,care:0xffb000,ok:0x2fbf71};
function updOverlays(){
 const show=S.hints&&!RP&&D&&!D.done&&player&&player.s>player.P.key.gw-40&&player.s<player.P.key.inn+2&&D.g;
 const drv=S.view==='driver';OV.zone.visible=!!show;OV.lookSpr.visible=!!show&&!D.went&&!drv;
 for(let i=0;i<4;i++){OV.halos[i].visible=false;OV.labels[i].visible=false}
 if(!show)return;const g=D.g,vw=viewOf(g);OV.zoneMat.color.setHex(HEX[vw.st]);OV.zoneMat.opacity=vw.st==='ok'?0.22:0.34;
 let i=0;for(const e of g.list){if(i>=3)break;const c=e.c,s2=e.sig?'care':e.t<DANGER?'bad':e.t<TIGHT?'care':'ok';
  OV.halos[i].position.set(c.pos.x,0.08,-c.pos.y);OV.halos[i].material.color.setHex(HEX[s2]);OV.halos[i].visible=true;
  setTag(OV.labels[i],e.sig?'?':t('secs',{t:f1(e.t)}),COL[s2]);OV.labels[i].position.set(c.pos.x,c.type==='bus'?4.6:3.4,-c.pos.y);OV.labels[i].visible=!drv;i++}
}
function updGauge(){
 const el=ui.gm;const show=S.hints&&!RP&&D&&!D.done&&D.g&&player&&player.s<player.P.key.inn+1&&!D.went;el.hidden=!show;if(!show)return;
 const g=D.g,vw=viewOf(g),uncOnly=vw.sig||(g.unc&&g.ttc>=TIGHT);const key=vw.st+'|'+vw.val+'|'+uncOnly+OD.lang;if(el._k===key)return;el._k=key;
 el.className='gm '+vw.st;ui.gmv.textContent=vw.val;ui.gmt.textContent=g.ttc>=60&&!g.unc?t('gm_none'):(uncOnly?t('gm_sig'):t('gm_title'));
 ui.gmc.textContent=t(vw.st==='bad'?'gm_wait':vw.st==='care'?'gm_care':'gm_go');ui.gmb.style.width=(vw.sig?40:clamp(g.ttc,0,8)/8*100).toFixed(0)+'%';
}

/* ---------- loop ---------- */
function frame(now){
 raf=requestAnimationFrame(frame);const raw=last?(now-last)/1000:0.016,dtR=Math.min(0.05,raw);last=now;clock+=dtR;
 if(S.attract){attFrame(dtR,raw);return}
 if(RP&&D){stepReplay(dtR)}else{
  const dt=dtR*S.ts;let rem=dt;while(rem>1e-5){const h=Math.min(rem,0.02);simStep(h);rem-=h}
  control(dtR,dt);record(dt);
  const on=(clock*1.6)%1<0.5;
  for(const c of cars){place(c,dt);const sg=c===player?c.sig:(c.sigOverride!=null?c.sigOverride:autoSig(c));c.sigShown=sg;c.mesh.set(on&&sg<0,on&&sg>0)}
  if(player){const sg=player.sig;if(on!==blinkOn){blinkOn=on;if(on&&sg)tick()}ui.iL.classList.toggle('on',on&&sg<0);ui.iR.classList.toggle('on',on&&sg>0);ui.spd.textContent=Math.round(player.v*3.6)}
  updOverlays();updGauge();
 }
 updCam(dtR);render();
}
/* the live roundabout on the home screen: traffic goes round and the camera circles slowly */
function attCam(){const a=ATT_A0+attT*0.045,cx=Math.cos(a),cz=Math.sin(a);cam.position.set(cx*84,25,cz*84);cam.lookAt(cx*19,0,cz*19)}
function attFrame(dtR,raw){
 /* a phone that cannot keep up gets the still picture instead */
 if(attN<90){attN++;if(raw>0.06)attSlow++;if(attN===90&&attSlow>=55){S.attract=false;OD.Sim.pause();if(OD.Sim.onSlow)OD.Sim.onSlow();return}}
 let rem=dtR;while(rem>1e-5){const h=Math.min(rem,0.02);simStep(h);rem-=h}
 const on=(clock*1.6)%1<0.5;for(const c of cars){place(c,dtR);const sg=autoSig(c);c.sigShown=sg;c.mesh.set(on&&sg<0,on&&sg>0)}
 attT+=dtR;attF^=1;if(attF&&attShown)return;
 attDraw();if(!attShown){attShown=true;if(OD.Sim.onLive)OD.Sim.onLive()}
}
function attDraw(){
 attCam();for(const s of exitSprites)s.visible=false;OV.zone.visible=false;OV.lookSpr.visible=false;for(let i=0;i<4;i++){OV.halos[i].visible=false;OV.labels[i].visible=false}
 renderer.render(scene,cam);
}
function attract(host){
 if(!mounted||!host||!ui.dv.hidden||!window.THREE)return false;
 if(!renderer&&!init3D(true))return false;
 if(ui.cv.parentElement!==host){host.appendChild(ui.cv);if(RO)RO.observe(host)}
 if(!S.attract){S.attract=true;attShown=false;attN=0;attSlow=0;D=null;stopReplay();clearAll();spawnT=0;for(let i=0;i<320;i++)simStep(0.05)}
 cam.fov=48;cam.near=0.5;cam.updateProjectionMatrix();resize();
 if(!active){active=true;last=0;raf=requestAnimationFrame(frame)}
 return true;
}
function render(){
 const drv=S.view==='driver'&&!RP;if(player)player.mesh.g.visible=!drv&&!RP;for(const s of exitSprites)s.visible=!drv&&!S.clean;if(ribbon)ribbon.visible=!drv&&!RP;
 if(drv&&player){mirrorTick=(mirrorTick+1)%4;const k=['rear','l','r','map'][mirrorTick];if(k==='map')for(const s of exitSprites)s.visible=true;
  renderer.setRenderTarget(RT[k]);renderer.render(scene,HC[k]);renderer.setRenderTarget(null);for(const s of exitSprites)s.visible=false}
 renderer.render(scene,cam);
 if(drv){renderer.autoClear=false;renderer.clearDepth();renderer.render(hud.scene,hud.cam);renderer.autoClear=true}
}
function resize(){if(!renderer)return;const host=ui.cv.parentElement;if(!host)return;const r=host.getBoundingClientRect();if(r.width<2||r.height<2)return;W=Math.round(r.width);H=Math.round(r.height);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,S.attract?1.5:1.75));renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();layoutHud()}

/* ---------- interface ---------- */
const ICON={
 L:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5 3 12l7 7v-4h11V9H10z"/></svg>',
 R:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 7 7-7 7v-4H3V9h11z"/></svg>',
 x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4z"/></svg>',
 re:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5a7 7 0 1 1-6.7 9h2.1A5 5 0 1 0 12 7v3L7.5 6 12 2z"/></svg>',
 cam:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l2-2h6l2 2h3v12H4zm8 3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>',
 s0:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="m16 9 5 6m0-6-5 6" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
 s1:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 s2:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h3.5l4.5-4v14l-4.5-4H3z"/><path d="M14 9h8M14 12h6M14 15h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 hint:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-4 12.7V18h8v-3.3A7 7 0 0 0 12 2zm-3 18h6v2H9z"/></svg>',
 eye:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3"/></svg>'
};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function seg(name,items,cur){return `<div class="seg" role="group" data-g="${name}">${items.map(([v,lab])=>`<button type="button" data-v="${v}" aria-pressed="${String(v)===String(cur)}">${lab}</button>`).join('')}</div>`}
function renderCases(){if(OD.Sim.onChange)OD.Sim.onChange()}
function drawSteps(){
 if(!D||!player){ui.steps.innerHTML='';return}const uniq=[...new Set(D.ev.map(e=>e.id).filter(id=>STEP[id]&&id!=='look'))];const ci=uniq.indexOf(D.cur==='look'?'gap':D.cur);
 ui.steps.innerHTML=uniq.map((id,i)=>{const c=D.cur==='end'||i<ci?'done':i===ci?'now':'todo';return c==='now'?`<li class="now"><b>${i+1}/${uniq.length}</b> ${esc(t(STEP[id]))}</li>`:`<li class="${c}" title="${esc(t(STEP[id]))}"></li>`}).join('');
}
function optBtn(v,lab,spatial){const l=Array.isArray(lab)?t(lab[0],lab[1]):L(lab);return `<button type="button" class="btn opt" data-ans="${v}">${spatial&&(v===-1||v==='L')?ICON.L:''}<span>${esc(l)}</span>${spatial&&(v===1||v==='R')?ICON.R:''}</button>`}
function renderSheet(){
 const C=ui.cap,O=ui.opts,A=ui.act;O.innerHTML='';O.classList.remove('ltr');A.innerHTML='';ui.sheet.setAttribute('dir',OD.lang==='ar'?'rtl':'ltr');ui.sheet.className='dv-sheet';
 const title=S.cur==='free'?t('tab_free'):L(ctext(S.cur).t);ui.title.textContent=title;
 if(RP){ui.sheet.classList.add('s-replay');C.innerHTML=`<strong>${esc(t('replayBadge'))}</strong> ${esc(title)}<div class="rpbar"><i></i></div>`;ui.rpbar=C.querySelector('.rpbar i');A.innerHTML=`<button type="button" class="btn" data-a="stopReplay">${esc(t('stopReplay'))}</button>`;return}
 if(!D){
  ui.sheet.classList.add('s-brief');
  if(S.cur==='free'){C.innerHTML=`<p class="brief">${esc(t('free_sub'))}</p>`;
   O.innerHTML=`<div class="frow"><span>${esc(t('mode'))}</span>${seg('mode',[['learn',t('mode_learn')],['practice',t('mode_practice')]],S.mode)}</div>
   <div class="frow"><span>${esc(t('route'))}</span>${seg('route',[[1,t('r1')],[2,t('r2')],[3,t('r3')],[4,t('r4')],['rand',t('rRand')]],S.routeSel)}</div>
   <div class="frow"${S.mode==='learn'?' hidden':''}><span>${esc(t('level'))}</span>${seg('level',[[1,t('lv1')],[2,t('lv2')],[3,t('lv3')]],S.level)}</div>`;
   if(renderer)A.innerHTML=`<button type="button" class="btn primary" data-a="start">${esc(t('start'))}</button>`}
  else{const c=ctext(S.cur);C.innerHTML=`<p class="brief">${esc(L(c.s||c.goal))}</p>`;
   if(renderer)A.innerHTML=`<button type="button" class="btn" data-a="watch">${ICON.eye}<span>${esc(t('watch'))}</span></button><button type="button" class="btn primary" data-a="try">${esc(t('tryIt'))}</button>`}
  return}
 if(D.res){
  ui.sheet.classList.add('s-res');
  const goods=D.notes.filter(n=>n.type==='good'),bads=D.notes.filter(n=>n.type!=='good');const nt=n=>n.txt?L(n.txt):t(n.k,n.v);
  let head='';if(D.kind==='case'&&D.mode==='practice')head=`<span class="res ${D.res.pass?'ok':'bad'}"><b>${D.res.pass?'✓':'✗'}</b> ${esc(t(D.res.pass?'res_ok':'res_retry'))}</span>`;
  else if(D.res.score!=null)head=`<span class="res ${D.res.pass?'ok':'bad'}"><b>${esc(t('res_score',{s:D.res.score}))}</b> ${esc(t(D.res.pass?'res_pass':'res_fail'))}</span>`;
  else head=`<strong>${esc(t('cap_done'))}</strong>`;
  const cc=ctext(D.cid),rule=D.kind==='case'?`<p class="rule">${esc(L(cc.r||cc.rule))}</p>`:'';
  C.innerHTML=head+(goods.length||bads.length?`<ul class="notes">${goods.map(n=>`<li class="good">✓ ${esc(nt(n))}</li>`).join('')}${bads.map(n=>`<li class="${n.crit?'bad':'warn'}">✗ ${esc(nt(n))}</li>`).join('')}</ul>`:(D.mode==='practice'&&D.kind==='free'?`<p>${esc(t('res_clean'))}</p>`:''))+rule;
  /* after watching: try it yourself; after a miss: try again; after a pass: next */
  const ab=(act,key,main)=>`<button type="button" class="btn${main?' primary':''}" data-a="${act}">${esc(t(key))}</button>`;
  A.innerHTML=ab('replay','replay')+(D.kind!=='case'?ab('again','again')+ab('next','nextRoute',1):D.mode==='learn'?ab('next','nextCase')+ab('try','tryIt',1):D.res.pass?ab('again','again')+ab('next','nextCase',1):ab('next','nextCase')+ab('again','again',1));return}
 if(D.fb){C.innerHTML=`<span class="fb ${D.fb.ok?'ok':'bad'}">${D.fb.ok?'✓ '+esc(t('fb_ok')):'✗'}</span> ${esc(capText([D.fb.msg]))}`;if(!D.fb.ok)A.innerHTML=`<button type="button" class="btn primary" data-a="cont">${esc(t('cont'))}</button>`;return}
 if(D.q){ui.sheet.classList.add('s-q');const q=D.q;C.innerHTML=`<strong>${esc(capText([q.text]))}</strong>`;if(q.spatial)O.classList.add('ltr');O.innerHTML=q.opts.map(([v,lab])=>optBtn(v,lab,q.spatial)).join('');return}
 C.textContent=D.cap?capText(D.cap):'';
}
function toast(msg,kind){const el=ui.toast;el.textContent=msg;el.className='sim-toast show '+(kind||'');clearTimeout(el._t);el._t=setTimeout(()=>{el.className='sim-toast'},msg.length>60?5200:3400)}
function sndIcon(){ui.snd.innerHTML=ICON['s'+S.snd];ui.snd.setAttribute('aria-label',t('sound')+' / '+t('voice'));ui.hint.setAttribute('aria-pressed',String(S.hints));ui.hint.setAttribute('aria-label',t('hints'))}
function labels(){
 ui.unit.textContent=t('kmh');ui.go.textContent=t('go');ui.badge.textContent=t('replayBadge');
 for(const b of ui.dv.querySelectorAll('.lk span'))b.textContent=t(b.parentNode.dataset.look==='-1'?'lookL':'lookR');
 ui.dv.querySelector('.dv-x').setAttribute('aria-label',t('sg_close'));ui.dv.querySelector('.dv-re').setAttribute('aria-label',t('again'));
}
function buildUI(){
 const dv=document.createElement('div');dv.className='drive';dv.hidden=true;dv.setAttribute('role','dialog');dv.setAttribute('aria-modal','true');
 dv.innerHTML=`<div class="dv-stage" dir="ltr"><canvas class="sim-cv"></canvas>
  <div class="dv-top"><button type="button" class="ib dv-x">${ICON.x}</button><div class="dv-title" dir="auto"></div><button type="button" class="ib dv-re">${ICON.re}</button>
   <button type="button" class="ib dv-view">${ICON.cam}</button><button type="button" class="ib dv-snd"></button><button type="button" class="ib dv-hint">${ICON.hint}</button></div>
  <div class="dv-ind"><span class="ind l">${ICON.L}</span><span class="spd-w"><b class="spd">0</b><small class="unit"></small></span><span class="ind r">${ICON.R}</span></div>
  <div class="dv-look" hidden><button type="button" class="lk" data-look="-1">${ICON.L}<span></span></button><button type="button" class="lk" data-look="1"><span></span>${ICON.R}</button></div>
  <div class="dv-badge" dir="auto" hidden></div><div class="sim-toast" dir="auto" role="status" aria-live="assertive"></div><div class="nogl" dir="auto" hidden></div></div>
 <div class="dv-sheet"><div class="gm" hidden><span class="gm-t"></span><b class="gm-v"></b><div class="gm-bar"><i></i><s class="m3"></s><s class="m45"></s></div><span class="gm-c"></span></div>
  <ol class="sim-steps"></ol><div class="sim-cap" aria-live="polite"></div><div class="sim-opts"></div><div class="sim-act"></div><button type="button" class="hud-go" data-a="go" hidden></button></div>`;
 document.body.appendChild(dv);const q=s=>dv.querySelector(s);
 Object.assign(ui,{dv,stage:q('.dv-stage'),cv:q('.sim-cv'),title:q('.dv-title'),view:q('.dv-view'),snd:q('.dv-snd'),hint:q('.dv-hint'),iL:q('.ind.l'),iR:q('.ind.r'),spd:q('.spd'),unit:q('.unit'),look:q('.dv-look'),badge:q('.dv-badge'),toast:q('.sim-toast'),nogl:q('.nogl'),
  sheet:q('.dv-sheet'),gm:q('.gm'),gmt:q('.gm-t'),gmb:q('.gm-bar i'),gmv:q('.gm-v'),gmc:q('.gm-c'),steps:q('.sim-steps'),cap:q('.sim-cap'),opts:q('.sim-opts'),act:q('.sim-act'),go:q('.hud-go')});
 q('.dv-x').addEventListener('click',()=>close(true));
 q('.dv-re').addEventListener('click',()=>{if(D)startDrill(D.mode)});
 ui.view.addEventListener('click',()=>{const order=['top','chase','driver'];setView(order[(order.indexOf(S.view)+1)%3]);toast(S.view==='driver'?t('view_driver')+': '+t('drv_tip'):t('view_'+S.view),'info')});
 ui.snd.addEventListener('click',()=>{S.snd=(S.snd+1)%3;sndIcon();saveS();if(S.snd)audio();if(S.snd<2&&'speechSynthesis' in window)speechSynthesis.cancel();else if(D&&D.cap)speak(capText(D.cap))});
 ui.hint.addEventListener('click',()=>{S.hints=!S.hints;sndIcon();saveS()});
 for(const b of dv.querySelectorAll('.lk')){const dir=+b.dataset.look;b.addEventListener('pointerdown',e=>{e.preventDefault();S.lookDir=dir;S.lookT=99;try{b.setPointerCapture(e.pointerId)}catch(_){}});const up=()=>{if(S.lookT>1.2)S.lookT=1.2};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('contextmenu',e=>e.preventDefault())}
 ui.cv.addEventListener('pointerdown',e=>{if(S.view!=='driver'||RP)return;S.drag={x:e.clientX,y0:S.yaw,yaw:S.yaw};try{ui.cv.setPointerCapture(e.pointerId)}catch(_){}});
 ui.cv.addEventListener('pointermove',e=>{if(!S.drag)return;S.drag.yaw=clamp(S.drag.y0-(e.clientX-S.drag.x)/Math.max(200,W)*240,-135,135)});
 const endDrag=()=>{S.drag=null};ui.cv.addEventListener('pointerup',endDrag);ui.cv.addEventListener('pointercancel',endDrag);
 ui.sheet.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ans!=null){const raw=b.dataset.ans;answer(/^-?\d+$/.test(raw)?+raw:raw);return}
  const g=b.closest('.seg');if(g&&b.dataset.v!=null){const v=b.dataset.v;if(g.dataset.g==='mode')S.mode=v;else if(g.dataset.g==='route')S.routeSel=v==='rand'?'rand':+v;else if(g.dataset.g==='level')S.level=+v;renderSheet();return}
  const a=b.dataset.a;if(a==='go')onGo();else if(a==='cont')cont();else if(a==='watch')startDrill('learn');else if(a==='try')startDrill('practice');else if(a==='start')startDrill(S.mode);
  else if(a==='again')startDrill(D.mode);else if(a==='replay')startReplay();else if(a==='stopReplay')stopReplay();
  else if(a==='next'){if(D.kind==='case'){const i=CASES.indexOf(D.cid);S.cur=CASES[(i+1)%CASES.length];D=null;clearAll();updGo();renderSheet();drawSteps()}else{S.routeSel=D.route%4+1;startDrill(D.mode)}}});
 window.addEventListener('popstate',()=>{if(!ui.dv.hidden)close(false)});
 document.addEventListener('keydown',e=>{if(ui.dv.hidden)return;if(e.key==='Escape')close(true);else if((e.key===' '||e.key==='Enter')&&!ui.go.hidden&&e.target===document.body){e.preventDefault();onGo()}});
}
function open(id){
 S.attract=false;S.cur=id;D=null;stopReplay();ui.go.hidden=true;ui.dv.hidden=false;document.documentElement.classList.add('drive-open');
 if(ui.cv.parentElement!==ui.stage)ui.stage.insertBefore(ui.cv,ui.stage.firstChild);
 if(!renderer)init3D();if(renderer)clearAll();
 try{history.pushState({drive:1},'')}catch(e){}
 labels();sndIcon();ui.spd.textContent='0';ui.iL.classList.remove('on');ui.iR.classList.remove('on');if(renderer){resize();setView(S.view)}else ui.look.hidden=true;
 renderSheet();drawSteps();OD.Sim.resume();
 try{ui.dv.querySelector('.dv-x').focus({preventScroll:true})}catch(e){}
}
function close(back){if(!ui.dv||ui.dv.hidden)return;stopReplay();D=null;ui.go.hidden=true;if(renderer)clearAll();ui.dv.hidden=true;document.documentElement.classList.remove('drive-open');if('speechSynthesis' in window)speechSynthesis.cancel();OD.Sim.pause();renderCases();if(back){try{if(history.state&&history.state.drive)history.back()}catch(e){}}if(OD.Sim.onClose)OD.Sim.onClose()}
function init3D(silent){
 try{renderer=new THREE.WebGLRenderer({canvas:ui.cv,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75))}catch(e){renderer=null}
 if(!renderer||!renderer.getContext()){renderer=null;if(!silent){ui.nogl.hidden=false;ui.nogl.textContent=t('webglFail')}return false}
 build();if(window.ResizeObserver){RO=new ResizeObserver(resize);RO.observe(ui.stage)}else window.addEventListener('resize',resize);return true;
}

/* ---------- public ---------- */
OD.Sim={
 mount(){if(mounted)return;mounted=true;buildUI()},
 attract,isOpen:()=>!!(ui.dv&&!ui.dv.hidden),
 pause(){active=false;if(raf)cancelAnimationFrame(raf);raf=0},
 resume(){if(!renderer||active||!ui.dv||(ui.dv.hidden&&!S.attract))return;active=true;last=0;raf=requestAnimationFrame(frame)},
 relabel(){if(!mounted)return;renderCases();if(!ui.dv.hidden){renderSheet();drawSteps();labels();sndIcon();if(renderer)setView(S.view);if(OV.lookSpr){OV.lookSpr.material.map.userData.draw=(g,w,h)=>drawTag('👁 '+t('lookHere'),'#1f4fa3')(g,w,h);redraw(OV.lookSpr.material.map)}for(const l of OV.labels||[])l.userData.key='';if(ui.gm)ui.gm._k=''}},
 open,close,cases:CASES,
 _debug:()=>({D,cars,player,S,peds,RP,gap:D&&player?gapInfo():null,att:{n:attN,slow:attSlow,shown:attShown,on:!!S.attract,run:active}}),
 /* test hook: run the drive forward quickly without drawing */
 _advance(sec){let n=Math.ceil(sec/0.05);while(n-->0&&D){const dtR=0.05;clock+=dtR;const dt=dtR*S.ts;let rem=dt;while(rem>1e-5){const h=Math.min(rem,0.02);simStep(h);rem-=h}control(dtR,dt);record(dt);for(const c of cars){place(c,dt);c.sigShown=c===player?c.sig:(c.sigOverride!=null?c.sigOverride:autoSig(c))}}},
 _view:v=>setView(v),
 /* capture hooks used to make the pictures in img/ */
 _snap(o){S.clean=true;for(const c of cars){place(c,0);const sg=c===player?c.sig:(c.sigOverride!=null?c.sigOverride:autoSig(c));c.sigShown=sg;c.mesh.set(sg<0,sg>0)}updOverlays();OV.lookSpr.visible=false;for(const l of OV.labels)l.visible=false;
  if(o&&player){const p=player.pos,rx=p.hy,ry=-p.hx,b=o.b||17,sd=o.side||0,a=o.a==null?12:o.a,ls=o.ls||0;cam.fov=o.fov||50;cam.near=0.5;cam.updateProjectionMatrix();cam.position.set(p.x-p.hx*b+rx*sd,o.u||10,-(p.y-p.hy*b+ry*sd));cam.lookAt(p.x+p.hx*a+rx*ls,o.lh||1,-(p.y+p.hy*a+ry*ls))}
  else for(let i=0;i<40;i++)updCam(0.25);
  render();S.clean=false;return ui.cv.toDataURL('image/png')},
 _attShot(t){attT=t||0;for(const c of cars){place(c,0);const sg=autoSig(c);c.mesh.set(sg<0,sg>0)}attDraw();return ui.cv.toDataURL('image/png')}
};
})();
