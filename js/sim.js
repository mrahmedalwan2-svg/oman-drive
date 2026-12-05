/* Two-lane roundabout trainer in 3D (three.js r128).
   Traffic keeps right and goes round anticlockwise, as in Oman.
   Plan coordinates: x = east, y = north. three.js world position = (x, height, -y). */
(function(){
'use strict';
const OD=window.OD=window.OD||{};
const t=(k,v)=>OD.t(k,v);
const D2R=Math.PI/180;
/* geometry (metres) */
const RI=13.2,RIN=16,ROUT=20,RE=22,SPL=1.4,LW=3.6;
const ENL=SPL+LW/2,ENR=SPL+LW*1.5,HW=SPL+2*LW+0.4,GW=RE+1.6,ARM_END=300;
const P_ARM=270,T_ARMS=[0,90,180];
const V_APP=10,V_RING=7.5,V_EXIT=10;
const armP=(th,tt,s)=>{const a=th*D2R,c=Math.cos(a),n=Math.sin(a);return [c*tt-n*s,n*tt+c*s]};
const ringP=(r,deg)=>{const a=deg*D2R;return [r*Math.cos(a),r*Math.sin(a)]};
const norm=a=>((a%360)+360)%360;
const wrap=a=>{a=norm(a);return a>180?a-360:a};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,f)=>a+(b-a)*f;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- paths ---------- */
const PCACHE={};
function makePath(o){
 const ck=JSON.stringify(o);if(PCACHE[ck])return PCACHE[ck];
 const lane=o.lane,r=lane==='R'?ROUT:RIN,sl=lane==='R'?ENR:ENL;
 const xTh=o.x!=null?o.x:o.th+90*o.exit;const pts=[],ix={};let aIn;
 if(o.ring==null){
  pts.push(armP(o.th,o.t0,o.lc?ENR:sl));
  if(o.lc){pts.push(armP(o.th,o.t0-12,ENR));pts.push(armP(o.th,o.t0-30,ENL))}
  else if(o.t0-14>70)pts.push(armP(o.th,o.t0-14,sl));
  pts.push(armP(o.th,62,sl));ix.sig=pts.length-1;
  pts.push(armP(o.th,44,sl),armP(o.th,32,sl),armP(o.th,GW,sl));ix.gw=pts.length-1;
  aIn=o.th+(lane==='R'?27:21);pts.push(ringP(r,aIn));ix.inn=pts.length-1;
 }else{aIn=o.ring;pts.push(ringP(r,aIn-10),ringP(r,aIn));ix.inn=1}
 const aLeave=xTh-(lane==='R'?40:38);
 const n=Math.max(1,Math.round((aLeave-aIn)/15));
 for(let i=1;i<n;i++)pts.push(ringP(r,aIn+(aLeave-aIn)*i/n));
 pts.push(ringP(r,aLeave));ix.leave=pts.length-1;
 const so=lane==='R'?-ENR:-ENL;
 pts.push(armP(xTh,RE+2.6,so));ix.edge=pts.length-1;
 pts.push(armP(xTh,38,so),armP(xTh,70,so),armP(xTh,130,so),armP(xTh,ARM_END-30,so));
 const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],p[1],0)),false,'centripetal');
 const L=curve.getLength(),N=Math.ceil(L/0.3),sp=curve.getSpacedPoints(N);
 const X=new Float32Array(N+1),Y=new Float32Array(N+1),A=new Float32Array(N+1),R=new Float32Array(N+1);
 const ref=o.ring==null?o.th:o.ring-10;let prev=0;
 for(let i=0;i<=N;i++){const p=sp[i];X[i]=p.x;Y[i]=p.y;R[i]=Math.hypot(p.x,p.y);let a=Math.atan2(p.y,p.x)/D2R;
  if(i===0)a=ref+wrap(a-ref);else{while(a-prev>180)a-=360;while(a-prev<-180)a+=360}A[i]=a;prev=a}
 const sOf=i=>{const p=pts[i];let bi=0,bd=1e18;for(let k=0;k<=N;k++){const d=(X[k]-p[0])**2+(Y[k]-p[1])**2;if(d<bd){bd=d;bi=k}}return bi*L/N};
 const key={};for(const k in ix)key[k]=sOf(ix[k]);
 const P={L,N,X,Y,A,R,key,th:o.th,xTh,exit:o.exit,lane,aIn,aLeave,ring:o.ring!=null};
 P.sAtAng=a=>{for(let k=0;k<=N;k++)if(R[k]<23&&A[k]>=a)return k*L/N;return L};
 return PCACHE[ck]=P;
}
function samp(P,s,o){
 const f=clamp(s,0,P.L)/P.L*P.N;let i=Math.floor(f);if(i>=P.N)i=P.N-1;const u=f-i;
 o.x=P.X[i]+(P.X[i+1]-P.X[i])*u;o.y=P.Y[i]+(P.Y[i+1]-P.Y[i])*u;
 o.r=P.R[i]+(P.R[i+1]-P.R[i])*u;o.a=P.A[i]+(P.A[i+1]-P.A[i])*u;
 const i0=Math.max(0,i-4),i1=Math.min(P.N,i+5);let dx=P.X[i1]-P.X[i0],dy=P.Y[i1]-P.Y[i0];const l=Math.hypot(dx,dy)||1;o.hx=dx/l;o.hy=dy/l;
 return o;
}

/* ---------- state ---------- */
let renderer=null,scene,cam,W=2,H=1,root=null,ui={},raf=0,active=false,last=0,clock=0;
let hud=null,rtRear,rtSide,camRear,camSide,mRear,mSide,fRear,fSide,dashP,wheelM;
let exitSprites=[],ribbon=null,TX={},M={},blinkOn=false,mirrorTick=0;
const cars=[];let player=null,carId=0,D=null,spawnT=0;
const S={mode:'learn',routeSel:1,level:2,view:'top',ts:1,sound:true,lookT:0,yaw:0};
let want,look,curLook;

/* ---------- textures ---------- */
const FONT='Alexandria, "IBM Plex Sans Arabic", Arial, sans-serif';
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const tx=new THREE.CanvasTexture(c);tx.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());tx.userData={c,draw};return tx}
function redraw(tx){const c=tx.userData.c,g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);tx.userData.draw(g,c.width,c.height);tx.needsUpdate=true}
function rbArrows(g,cx,cy,r,lw,col){g.strokeStyle=col;g.fillStyle=col;g.lineWidth=lw;for(let k=0;k<3;k++){const a1=(90+120*k)*D2R,a2=a1-78*D2R;g.beginPath();g.arc(cx,cy,r,a2,a1,false);g.stroke();const px=cx+r*Math.cos(a2),py=cy+r*Math.sin(a2),dx=Math.sin(a2),dy=-Math.cos(a2),nx=Math.cos(a2),ny=Math.sin(a2),h=lw*1.1;g.beginPath();g.moveTo(px+dx*h*1.7,py+dy*h*1.7);g.lineTo(px+nx*h,py+ny*h);g.lineTo(px-nx*h,py-ny*h);g.closePath();g.fill()}}
const drawGive=(g,w,h)=>{g.lineJoin='round';g.beginPath();g.moveTo(w*.08,h*.1);g.lineTo(w*.92,h*.1);g.lineTo(w*.5,h*.9);g.closePath();g.fillStyle='#fff';g.fill();g.lineWidth=w*.09;g.strokeStyle='#d7262b';g.stroke()};
const drawRb=(g,w,h)=>{g.fillStyle='#1f4fa3';g.beginPath();g.arc(w/2,h/2,w*.46,0,7);g.fill();rbArrows(g,w/2,h/2,w*.21,w*.065,'#fff')};
const drawRbWarn=(g,w,h)=>{g.lineJoin='round';g.beginPath();g.moveTo(w*.5,h*.07);g.lineTo(w*.94,h*.85);g.lineTo(w*.06,h*.85);g.closePath();g.fillStyle='#fff';g.fill();g.lineWidth=w*.08;g.strokeStyle='#d7262b';g.stroke();rbArrows(g,w*.5,h*.6,w*.13,w*.045,'#111')};
function drawDir(g,w,h){
 g.fillStyle='#127a3e';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=8;g.strokeRect(10,10,w-20,h-20);
 const cx=w/2,cy=h*.6,r=34;g.lineWidth=16;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();
 const arm=(x1,y1,x2,y2,hd)=>{g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();if(!hd)return;const a=Math.atan2(y2-y1,x2-x1),hl=28,hw=22;g.beginPath();g.moveTo(x2+Math.cos(a)*hl,y2+Math.sin(a)*hl);g.lineTo(x2-Math.sin(a)*hw,y2+Math.cos(a)*hw);g.lineTo(x2+Math.sin(a)*hw,y2-Math.cos(a)*hw);g.closePath();g.fillStyle='#fff';g.fill()};
 arm(cx,cy+r,cx,h-24,false);arm(cx+r,cy,cx+112,cy,true);arm(cx,cy-r,cx,cy-r-56,true);arm(cx-r,cy,cx-112,cy,true);
 g.fillStyle='#fff';g.textBaseline='middle';
 const lab=(x,y,ar,en,al)=>{g.textAlign=al;g.font=`700 36px ${FONT}`;g.fillText(ar,x,y-20);g.font=`700 26px ${FONT}`;g.fillText(en,x,y+20)};
 lab(cx+156,cy,'السيب','Seeb','left');lab(cx+40,cy-r-62,'نزوى','Nizwa','left');lab(cx-156,cy,'مطرح','Muttrah','right');
}
const drawNum=n=>(g,w,h)=>{g.fillStyle='#a31f34';g.beginPath();g.arc(w/2,h/2,w*.44,0,7);g.fill();g.lineWidth=w*.06;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.font=`800 ${Math.round(w*.54)}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(String(n),w/2,h/2+w*.03)};
const drawStripes=(g,w,h)=>{g.fillStyle='#fbfbf8';g.fillRect(0,0,w,h);g.strokeStyle='#a31f34';g.lineWidth=w*.13;for(let i=-3;i<7;i++){g.beginPath();g.moveTo(i*w/3,h);g.lineTo(i*w/3+h,0);g.stroke()}};
const drawRoof=(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#a31f34';g.font=`800 ${Math.round(h*.6)}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('تعليم',w/2,h/2+2)};
const drawArrow=kind=>(g,w,h)=>{
 g.fillStyle='#f4f4f4';g.strokeStyle='#f4f4f4';g.lineJoin='round';g.lineWidth=w*.13;
 const head=(x,y,a,L,Wd)=>{const bx=x-Math.cos(a)*L,by=y-Math.sin(a)*L;g.beginPath();g.moveTo(x,y);g.lineTo(bx-Math.sin(a)*Wd/2,by+Math.cos(a)*Wd/2);g.lineTo(bx+Math.sin(a)*Wd/2,by-Math.cos(a)*Wd/2);g.closePath();g.fill()};
 if(kind==='SR'){const x=w*.4;g.beginPath();g.moveTo(x,h*.99);g.lineTo(x,h*.18);g.stroke();head(x,h*.02,-Math.PI/2,h*.2,w*.5);
  g.beginPath();g.moveTo(x,h*.74);g.quadraticCurveTo(x,h*.58,w*.66,h*.55);g.stroke();head(w*.99,h*.55,0,w*.36,h*.15)}
 else{const x=w*.64;g.beginPath();g.moveTo(x,h*.99);g.lineTo(x,h*.4);g.arc(x-w*.2,h*.4,w*.2,0,Math.PI,true);g.lineTo(x-w*.4,h*.5);g.stroke();head(x-w*.4,h*.64,Math.PI/2,h*.15,w*.34);
  g.beginPath();g.moveTo(x,h*.93);g.quadraticCurveTo(x,h*.8,w*.36,h*.8);g.stroke();head(w*.01,h*.8,Math.PI,w*.36,h*.13)}
};

/* ---------- scene ---------- */
function mark(){const m={p:[],c:[]};
 m.q=(a,b,c,d,col)=>{const z=0.035;m.p.push(a[0],a[1],z,b[0],b[1],z,c[0],c[1],z,a[0],a[1],z,c[0],c[1],z,d[0],d[1],z);for(let i=0;i<6;i++)m.c.push(col[0],col[1],col[2])};
 m.seg=(p1,p2,w,col)=>{const dx=p2[0]-p1[0],dy=p2[1]-p1[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*w/2,ny=dx/l*w/2;m.q([p1[0]+nx,p1[1]+ny],[p2[0]+nx,p2[1]+ny],[p2[0]-nx,p2[1]-ny],[p1[0]-nx,p1[1]-ny],col)};
 m.arm=(th,s,t1,t2,w,col,dash,gap)=>{if(!dash){m.seg(armP(th,t1,s),armP(th,t2,s),w,col);return}for(let tt=t1;tt<t2;tt+=dash+gap)m.seg(armP(th,tt,s),armP(th,Math.min(t2,tt+dash),s),w,col)};
 m.arcS=(r,a,b,w,col)=>{const n=Math.max(1,Math.ceil((b-a)/3));for(let i=0;i<n;i++){const x=a+(b-a)*i/n,y=a+(b-a)*(i+1)/n;m.q(ringP(r-w/2,x),ringP(r-w/2,y),ringP(r+w/2,y),ringP(r+w/2,x),col)}};
 m.arc=(r,a1,a2,w,col,dash,gap)=>{if(!dash){m.arcS(r,a1,a2,w,col);return}const dA=dash/r/D2R,gA=gap/r/D2R;for(let a=a1;a<a2;a+=dA+gA)m.arcS(r,a,Math.min(a2,a+dA),w,col)};
 return m}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0xd5e6ee);scene.fog=new THREE.Fog(0xd5e6ee,160,520);
 scene.add(new THREE.HemisphereLight(0xffffff,0xb9a57d,0.74));const sun=new THREE.DirectionalLight(0xffffff,0.5);sun.position.set(60,120,30);scene.add(sun);
 M.asph=new THREE.MeshLambertMaterial({color:0x3d434a});M.curb=new THREE.MeshLambertMaterial({color:0xdcd6c8});M.grass=new THREE.MeshLambertMaterial({color:0x78a552});
 M.apron=new THREE.MeshLambertMaterial({color:0xb7a98e});M.sand=new THREE.MeshLambertMaterial({color:0xd7c193});M.gold=new THREE.MeshLambertMaterial({color:0xc9a227});
 M.trunk=new THREE.MeshLambertMaterial({color:0x8a6a45});M.frond=new THREE.MeshLambertMaterial({color:0x4f8a3a});M.post=new THREE.MeshLambertMaterial({color:0x9aa1a8});
 M.back=new THREE.MeshLambertMaterial({color:0x8c939a});M.bld=[0xf3eee4,0xe7ddcc,0xdacdb4].map(c=>new THREE.MeshLambertMaterial({color:c}));
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(1600,1600),M.sand);ground.rotation.x=-Math.PI/2;ground.position.y=-0.04;scene.add(ground);
 const flat=new THREE.Group();flat.rotation.x=-Math.PI/2;scene.add(flat);
 flat.add(new THREE.Mesh(new THREE.RingGeometry(RI-0.4,RE+0.2,160,1),M.asph));
 for(const th of [0,90,180,270]){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(ARM_END-(RE-4),2*HW),M.asph);const c=armP(th,(ARM_END+RE-4)/2,0);m.position.set(c[0],c[1],0);m.rotation.z=th*D2R;flat.add(m);
  for(const side of [1,-1])flat.add(fillet(th,side));
  scene.add(splitter(th));
 }
 /* markings */
 const mk=mark(),WH=[0.95,0.95,0.93],YE=[0.95,0.72,0.05];
 mk.arc(18,0,360,0.16,WH,3,5);mk.arc(RI+0.35,0,360,0.16,WH);
 for(const th of [0,90,180,270]){
  mk.arc(RE-0.4,th+27,th+63,0.16,WH);
  mk.arm(th,SPL+LW,GW,46,0.16,WH);mk.arm(th,SPL+LW,46,ARM_END,0.16,WH,3,6);mk.arm(th,-(SPL+LW),RE+3,ARM_END,0.16,WH,3,6);
  for(const sd of [1,-1]){mk.arm(th,sd*(HW-0.45),RE+6,ARM_END,0.18,YE);mk.arm(th,sd*(SPL+0.32),RE+5,ARM_END,0.15,YE)}
  for(let s=SPL+0.4;s<HW-0.6;s+=1.5)mk.seg(armP(th,GW,s),armP(th,GW,Math.min(HW-0.5,s+0.9)),0.45,WH);
  for(const sl of [ENL,ENR]){const a=armP(th,GW+9.6,sl),b=armP(th,GW+7,sl-0.75),c=armP(th,GW+7,sl+0.75);mk.seg(a,b,0.16,WH);mk.seg(b,c,0.16,WH);mk.seg(c,a,0.16,WH)}
 }
 const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(mk.p,3));mg.setAttribute('color',new THREE.Float32BufferAttribute(mk.c,3));
 flat.add(new THREE.Mesh(mg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})));
 /* lane arrows */
 TX.SR=canvasTex(160,400,drawArrow('SR'));TX.LU=canvasTex(160,400,drawArrow('LU'));
 const aG=new THREE.PlaneGeometry(2.0,5.0);
 for(const th of [0,90,180,270])for(const tt of [37,64])for(const [sl,tx] of [[ENR,TX.SR],[ENL,TX.LU]]){const m=new THREE.Mesh(aG,new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));const p=armP(th,tt,sl);m.position.set(p[0],p[1],0.05);m.rotation.z=(th+90)*D2R;flat.add(m)}
 /* central island */
 const isl=new THREE.Mesh(new THREE.CylinderGeometry(RI,RI,0.32,72),M.curb);isl.position.y=0.16;scene.add(isl);
 const ap=new THREE.Mesh(new THREE.RingGeometry(RI-1.8,RI-0.25,72),M.apron);ap.rotation.x=-Math.PI/2;ap.position.y=0.33;scene.add(ap);
 const gr=new THREE.Mesh(new THREE.CircleGeometry(RI-1.8,64),M.grass);gr.rotation.x=-Math.PI/2;gr.position.y=0.34;scene.add(gr);
 const ped=new THREE.Mesh(new THREE.CylinderGeometry(2.6,3,1.2,24),M.curb);ped.position.y=0.9;scene.add(ped);
 const prof=[[0,0],[1.7,0],[1.9,.35],[2.05,1],[1.75,1.9],[1.05,2.55],[.8,3.1],[1.05,3.4],[1.1,3.75],[.65,4.35],[.2,4.85],[0,5]].map(p=>new THREE.Vector2(p[0],p[1]));
 const dal=new THREE.Group();dal.add(new THREE.Mesh(new THREE.LatheGeometry(prof,28),M.gold));
 const sp=new THREE.Mesh(new THREE.CylinderGeometry(.14,.32,3.2,10),M.gold);sp.position.set(1.9,2.6,0);sp.rotation.z=-0.75;dal.add(sp);
 const hd=new THREE.Mesh(new THREE.TorusGeometry(1.0,.13,8,20,Math.PI),M.gold);hd.position.set(-1.6,2.6,0);hd.rotation.z=Math.PI/2;dal.add(hd);
 dal.position.y=1.5;dal.scale.setScalar(1.25);dal.rotation.y=0.6;scene.add(dal);
 const fG=new THREE.ConeGeometry(0.55,3.8,4);fG.translate(0,1.9,0);fG.scale(1,1,0.28);
 for(let k=0;k<4;k++){const a=(45+90*k)*D2R,x=Math.cos(a)*7.8,z=Math.sin(a)*7.8;const tr=new THREE.Mesh(new THREE.CylinderGeometry(.2,.32,6.5,7),M.trunk);tr.position.set(x,3.6,z);scene.add(tr);
  for(let f=0;f<7;f++){const piv=new THREE.Group();piv.position.set(x,6.8,z);piv.rotation.y=f*2*Math.PI/7+k;const fr=new THREE.Mesh(fG,M.frond);fr.rotation.z=-1.15;piv.add(fr);scene.add(piv)}}
 for(const [x,y,w,d,h] of [[48,44,14,10,9],[70,30,10,16,7],[-46,40,16,12,12],[-64,66,12,12,8],[44,-52,12,16,10],[-50,-46,14,10,7],[92,82,20,14,16],[-95,-70,18,18,11],[85,-92,16,12,9],[-82,96,14,18,13],[150,60,24,20,10],[-150,-40,22,18,9]]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M.bld[Math.abs(x+y)%3]);m.position.set(x,h/2,-y);scene.add(m)}
 /* signs */
 TX.give=canvasTex(256,256,drawGive);TX.rb=canvasTex(256,256,drawRb);TX.rbw=canvasTex(256,256,drawRbWarn);TX.dir=canvasTex(640,320,drawDir);
 const face=th=>Math.atan2(Math.cos(th*D2R),-Math.sin(th*D2R));
 for(const th of [0,90,180,270]){signPost(TX.give,armP(th,GW+0.6,HW+1.1),face(th),[1.3,1.3],2.1);signPost(TX.rb,armP(th,RE+2.4,0),face(th),[1.1,1.1],1.3)}
 signPost(TX.rbw,armP(P_ARM,96,HW+1.2),face(P_ARM),[1.5,1.5],2.2);
 const board=signPost(TX.dir,armP(P_ARM,72,HW+2.4),face(P_ARM),[6.4,3.2],2.6);board.userData.wide=true;
 for(let k=1;k<=4;k++){const sp2=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(128,128,drawNum(k)),depthTest:false,transparent:true}));const p=armP(P_ARM+90*k,RE+8,-(HW+1.5));sp2.position.set(p[0],5.2,-p[1]);sp2.scale.set(3.6,3.6,1);sp2.renderOrder=5;scene.add(sp2);exitSprites.push(sp2)}
 /* car parts */
 TX.stripes=canvasTex(128,128,drawStripes);TX.stripes.wrapS=TX.stripes.wrapT=THREE.RepeatWrapping;TX.roof=canvasTex(256,96,drawRoof);
 M.learner=new THREE.MeshLambertMaterial({map:TX.stripes});M.roofSign=new THREE.MeshLambertMaterial({map:TX.roof});
 if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load('700 36px Alexandria'),document.fonts.load('700 26px Alexandria','Seeb')]).then(()=>{redraw(TX.dir);redraw(TX.roof);exitSprites.forEach(s=>redraw(s.material.map))}).catch(()=>{});
 cam=new THREE.PerspectiveCamera(50,W/H,0.5,1200);cam.position.set(0,90,140);
 want=new THREE.Vector3();look=new THREE.Vector3();curLook=new THREE.Vector3(0,0,20);
 buildHud();
}
function fillet(th,side){
 const tc=Math.sqrt(RE*RE-HW*HW),ac=Math.atan2(HW,tc)/D2R;const C=armP(th,tc,side*HW),A=armP(th,tc+8,side*HW);
 const sh=new THREE.Shape();sh.moveTo(A[0],A[1]);sh.lineTo(C[0],C[1]);
 const a0=th+side*ac,a1=th+side*(ac+14);for(let i=1;i<=8;i++){const p=ringP(RE+0.1,a0+(a1-a0)*i/8);sh.lineTo(p[0],p[1])}
 const Q=armP(th,tc+1.5,side*(HW+5));sh.quadraticCurveTo(Q[0],Q[1],A[0],A[1]);
 return new THREE.Mesh(new THREE.ShapeGeometry(sh,8),M.asph);
}
function splitter(th){
 const sh=new THREE.Shape(),t0=RE+1.6,rN=SPL,P=(tt,s)=>armP(th,tt,s);let p=P(ARM_END,-SPL);sh.moveTo(p[0],p[1]);p=P(t0+rN,-SPL);sh.lineTo(p[0],p[1]);
 for(let i=1;i<=12;i++){const f=-Math.PI/2+Math.PI*i/12;const q=P(t0+rN-rN*Math.cos(f),rN*Math.sin(f));sh.lineTo(q[0],q[1])}
 p=P(ARM_END,SPL);sh.lineTo(p[0],p[1]);
 const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:0.16,bevelEnabled:false}),M.curb);m.rotation.x=-Math.PI/2;return m;
}
let POST=null;
function signPost(tex,pos,face,size,height){
 POST=POST||new THREE.CylinderGeometry(0.06,0.06,1,6);const g=new THREE.Group();const wide=size[0]>3;
 for(const dx of wide?[-size[0]*0.3,size[0]*0.3]:[0]){const post=new THREE.Mesh(POST,M.post);post.scale.y=height+size[1]*0.5;post.position.set(dx,(height+size[1]*0.5)/2,0);g.add(post)}
 const s=new THREE.Mesh(new THREE.PlaneGeometry(size[0],size[1]),new THREE.MeshBasicMaterial({map:tex,transparent:true}));s.position.set(0,height+size[1]/2,0.08);g.add(s);
 const b=new THREE.Mesh(new THREE.PlaneGeometry(size[0]*0.92,size[1]*0.92),M.back);b.position.set(0,height+size[1]/2,0.05);b.rotation.y=Math.PI;g.add(b);
 g.position.set(pos[0],0,-pos[1]);g.rotation.y=face;scene.add(g);return g;
}
function buildHud(){
 hud={scene:new THREE.Scene(),cam:new THREE.OrthographicCamera(-1,1,1,-1,-2,2)};
 rtRear=new THREE.WebGLRenderTarget(384,112);rtSide=new THREE.WebGLRenderTarget(224,160);
 camRear=new THREE.PerspectiveCamera(24,384/112,0.3,600);camSide=new THREE.PerspectiveCamera(28,224/160,0.3,600);
 const mm=rt=>{const g=new THREE.PlaneGeometry(1,1),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));return new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:rt.texture}))};
 mRear=mm(rtRear);mSide=mm(rtSide);const fm=new THREE.MeshBasicMaterial({color:0x101317});
 fRear=new THREE.Mesh(new THREE.PlaneGeometry(1,1),fm);fSide=new THREE.Mesh(new THREE.PlaneGeometry(1,1),fm);
 dashP=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0x1b2026}));
 wheelM=new THREE.Mesh(new THREE.TorusGeometry(0.5,0.05,8,40,Math.PI),new THREE.MeshBasicMaterial({color:0x0b0e11}));
 fRear.position.z=fSide.position.z=-0.5;dashP.position.z=-0.8;wheelM.position.z=-0.3;
 hud.scene.add(fRear,fSide,mRear,mSide,dashP,wheelM);
}
function layoutHud(){
 const a=W/H;hud.cam.left=-a;hud.cam.right=a;hud.cam.updateProjectionMatrix();
 const rw=Math.min(1.15,a*0.62),rh=rw*112/384;mRear.scale.set(rw,rh,1);mRear.position.set(0,1-rh/2-0.26,0);fRear.scale.set(rw+0.05,rh+0.05,1);fRear.position.set(0,mRear.position.y,-0.5);
 const sw=Math.min(0.72,a*0.44),sh=sw*160/224;mSide.scale.set(sw,sh,1);mSide.position.set(a-sw/2-0.05,-0.22,0);fSide.scale.set(sw+0.05,sh+0.05,1);fSide.position.set(mSide.position.x,-0.22,-0.5);
 dashP.scale.set(2*a+0.1,0.34,1);dashP.position.set(0,-0.86,-0.8);wheelM.position.set(0,-1.13,-0.3);wheelM.scale.setScalar(Math.min(1,a*1.1));
}

/* ---------- cars ---------- */
const CG={},CM={};const COLORS=[0xf3f3ef,0xf3f3ef,0xd2d6da,0xb9bec4,0x2b2f35,0x1f4fa3,0x7d1e2c,0xc5ad84,0x5c636a,0xf3f3ef];
function carKit(){if(CG.body)return;
 CG.body=new THREE.BoxGeometry(4.3,0.72,1.82);CG.cab=new THREE.BoxGeometry(2.25,0.62,1.64);CG.roof=new THREE.BoxGeometry(2.05,0.07,1.56);
 CG.wheel=new THREE.CylinderGeometry(0.36,0.36,0.26,14);CG.wheel.rotateX(Math.PI/2);CG.lamp=new THREE.BoxGeometry(0.06,0.16,0.4);CG.blink=new THREE.BoxGeometry(0.14,0.14,0.16);
 CG.shadow=new THREE.PlaneGeometry(4.8,2.3);CG.shadow.rotateX(-Math.PI/2);CG.sign=new THREE.BoxGeometry(0.95,0.34,0.42);
 CM.glass=new THREE.MeshLambertMaterial({color:0x1d2833});CM.tyre=new THREE.MeshLambertMaterial({color:0x15181b});CM.head=new THREE.MeshBasicMaterial({color:0xfff6d8});
 CM.tail=new THREE.MeshBasicMaterial({color:0xc0182a});CM.shadow=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false});CM.white=new THREE.MeshLambertMaterial({color:0xf4f4f0});CM.bodies={}}
function bodyMat(hex){return CM.bodies[hex]||(CM.bodies[hex]=new THREE.MeshLambertMaterial({color:hex}))}
function carMesh(kind,hex){
 carKit();const g=new THREE.Group(),learner=kind==='player',bm=learner?M.learner:bodyMat(hex);
 const b=new THREE.Mesh(CG.body,bm);b.position.y=0.62;g.add(b);
 const c=new THREE.Mesh(CG.cab,CM.glass);c.position.set(-0.3,1.28,0);g.add(c);
 const r=new THREE.Mesh(CG.roof,learner?CM.white:bm);r.position.set(-0.3,1.62,0);g.add(r);
 for(const x of [1.38,-1.38])for(const z of [0.86,-0.86]){const w=new THREE.Mesh(CG.wheel,CM.tyre);w.position.set(x,0.36,z);g.add(w)}
 for(const z of [0.6,-0.6]){const h=new THREE.Mesh(CG.lamp,CM.head);h.position.set(2.16,0.72,z);g.add(h);const tl=new THREE.Mesh(CG.lamp,CM.tail);tl.position.set(-2.16,0.72,z);g.add(tl)}
 const bL=new THREE.MeshBasicMaterial({color:0x6b4200}),bR=new THREE.MeshBasicMaterial({color:0x6b4200});
 for(const [x,z,m] of [[2.12,-0.84,bL],[-2.12,-0.84,bL],[2.12,0.84,bR],[-2.12,0.84,bR]]){const k=new THREE.Mesh(CG.blink,m);k.position.set(x,0.64,z);g.add(k)}
 const sh=new THREE.Mesh(CG.shadow,CM.shadow);sh.position.y=0.03;g.add(sh);
 if(learner){const s=new THREE.Mesh(CG.sign,M.roofSign);s.position.set(-0.3,1.84,0);g.add(s)}
 const o={g,lit:[0,0],set(l,r){if(l!==o.lit[0]){o.lit[0]=l;bL.color.setHex(l?0xffb300:0x6b4200)}if(r!==o.lit[1]){o.lit[1]=r;bR.color.setHex(r?0xffb300:0x6b4200)}},dispose(){bL.dispose();bR.dispose()}};
 return o;
}
function addCar(kind,P,opt){
 const c={id:++carId,kind,P,s:opt.s||0,v:opt.v||0,go:false,clear:0,sig:0,hold:null,vCap:null,exitOK:false,exitClear:0,pace:false,auto:!!opt.auto,pos:{}};
 c.mesh=carMesh(kind,opt.color);scene.add(c.mesh.g);cars.push(c);samp(P,c.s,c.pos);place(c);return c;
}
function removeCar(c){scene.remove(c.mesh.g);c.mesh.dispose();const i=cars.indexOf(c);if(i>=0)cars.splice(i,1)}
function place(c){const p=c.pos;c.mesh.g.position.set(p.x,0,-p.y);c.mesh.g.rotation.y=Math.atan2(p.hy,p.hx)}
function autoSig(c){const P=c.P,k=P.key;if(c.s>k.edge+3)return 0;if(P.ring)return c.s>P.sAtAng(P.xTh-80)?1:0;if(P.exit===1)return 1;if(c.s>k.inn&&c.pos.a>P.xTh-80)return 1;return P.lane==='L'?-1:0}

/* ---------- traffic rules ---------- */
function threat(th,self){
 const phi=th+24;
 for(const c of cars){if(c===self)continue;const p=c.pos;if(p.r>23||p.r<13)continue;if(c.s>c.P.key.edge-1)continue;
  let d=norm(phi-p.a);if(d>352)d-=360;if(d<-8)continue;if(p.a+d>c.P.aLeave+3)continue;if(d*D2R*p.r<27)return c}
 return null;
}
function followCap(c){
 const p=c.pos;let gap=1e9;
 for(const o of cars){if(o===c)continue;const q=o.pos,dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d>18||d<0.01)continue;
  const inC=p.r<22.8&&p.r>13.5,inO=q.r<22.8&&q.r>13.5;
  if(inC&&inO){if(Math.abs(p.r-q.r)>2.3)continue;const da=norm(q.a-p.a);if(da>90)continue;const arc=da*D2R*p.r;if(arc<gap)gap=arc}
  else{const f=(dx*p.hx+dy*p.hy)/d;if(f<0.7)continue;if(Math.abs(dx*p.hy-dy*p.hx)>2.1)continue;if(d<gap)gap=d}}
 return gap>60?99:Math.max(0,(gap-6.2)*1.5);
}
function outerBusy(c){
 const p=c.pos;for(const o of cars){if(o===c)continue;const q=o.pos;if(q.r<18.2||q.r>22.6)continue;if(o.s>o.P.key.edge)continue;const da=wrap(q.a-p.a);if(da>-32&&da<10)return o}return null;
}
function baseV(c){const k=c.P.key,s=c.s;const ring=c.kind==='blind'?9.5:V_RING;
 if(c.P.ring)return s<k.edge?ring:V_EXIT;if(s<k.gw-16)return V_APP;if(s<k.inn)return lerp(V_APP,6,clamp((s-(k.gw-16))/16,0,1));if(s<k.edge)return ring;return V_EXIT}
function drive(c,dt){
 const k=c.P.key;let vt=baseV(c);
 if(!c.go&&!c.P.ring&&c.s<k.gw){const dist=k.gw-0.5-c.s;
  if(c.auto){if(dist<16){if(threat(c.P.th,c))c.clear=0;else c.clear+=dt;if(c.clear>(c.kind==='player'?0.9:0.35))c.go=true}}
  if(!c.go)vt=Math.min(vt,Math.sqrt(2*3.4*Math.max(0,dist)))}
 if(c.P.lane==='L'&&!c.exitOK&&c.s>k.leave-9&&c.s<k.edge){if(outerBusy(c)){c.exitClear=0;vt=Math.min(vt,c.s>k.leave-2.5?0:2.5)}else{c.exitClear+=dt;if(c.exitClear>0.3)c.exitOK=true}}
 vt=Math.min(vt,followCap(c));
 if(c.hold!=null){const d=c.hold-c.s;vt=Math.min(vt,d<=0.05?0:Math.sqrt(2*3*d))}
 if(c.vCap!=null)vt=Math.min(vt,c.vCap);
 c.v+=clamp(vt-c.v,-6*dt,2.8*dt);if(c.v<0)c.v=0;c.s+=c.v*dt;samp(c.P,c.s,c.pos);
}
function pace(c,dt){
 const pa=player.pos.a,prog=clamp((pa-(player.P.aLeave-74))/50,0,1),wantA=pa+lerp(-28,-7,prog);
 let sW=Math.min(c.s+14*dt,Math.max(c.s,(wantA-(c.P.aIn-10))*D2R*ROUT));if(followCap(c)<0.5)sW=c.s;
 c.v=(sW-c.s)/Math.max(dt,1e-4);c.s=sW;samp(c.P,c.s,c.pos);
}
function spawnTraffic(){
 const th=T_ARMS[Math.floor(Math.random()*3)],r=Math.random(),exit=r<0.33?1:r<0.68?2:r<0.9?3:4,lane=exit<=2?'R':'L';
 const sp=armP(th,80,lane==='R'?ENR:ENL);for(const c of cars){const dx=c.pos.x-sp[0],dy=c.pos.y-sp[1];if(dx*dx+dy*dy<169)return false}
 addCar('traffic',makePath({th,exit,lane,t0:80}),{v:9,auto:true,color:COLORS[Math.floor(Math.random()*COLORS.length)]});return true;
}
function spawnGap(){const lv=D?D.level:2;return lv>=3?1.7+Math.random()*1.1:(D&&D.mode==='learn'?3.6+Math.random()*1.6:3.0+Math.random()*1.6)}
function simStep(dt){
 const lv=D?D.level:2;if(lv>=2){spawnT-=dt;if(spawnT<=0){spawnT=spawnTraffic()?spawnGap():0.4}}
 for(const c of cars.slice()){
  if(c.pace){pace(c,dt);continue}
  drive(c,dt);
  if(c!==player&&c.s>=c.P.L-0.5)removeCar(c);
 }
}

/* ---------- drill ---------- */
const sigVal=r=>r===1?1:r===2?0:-1;
const sigKey=r=>r===1?'sigR':r===2?'sigN':'sigL';
function clearCars(){for(const c of cars.slice())removeCar(c);player=null}
function startDrill(){
 audio();clearCars();if(ribbon){scene.remove(ribbon);ribbon.geometry.dispose();ribbon=null}
 const route=S.routeSel==='rand'?1+Math.floor(Math.random()*4):S.routeSel,lane=route<=2?'R':'L';
 D={route,lane,mode:S.mode,level:S.mode==='learn'?2:S.level,steps:[],si:0,faults:[],q:null,blind:null,done:false,later:null,slowUntil:0,atGap:false,clearFor:0,hes:false,waitBlind:false,cap:null,res:null,fb:null,cur:null};
 if(D.level>=2){spawnT=0;for(let i=0;i<440;i++)simStep(0.05)}
 const P=makePath({th:P_ARM,exit:route,lane,t0:100,lc:lane==='L'});
 for(const c of cars.slice()){const dx=c.pos.x-P.X[0],dy=c.pos.y-P.Y[0];if(dx*dx+dy*dy<400)removeCar(c)}
 player=addCar('player',P,{v:0,auto:S.mode==='learn'});
 const k=P.key,st=[{id:'lane',s:0},{id:'sig',s:3},{id:'gap',s:k.gw-20},{id:'inside',s:k.inn+4}];
 if(route>=2)st.push({id:'exitSig',s:P.sAtAng(P.xTh-80)});
 if(lane==='L'&&(D.mode==='learn'||D.level>=3))st.push({id:'blindSpawn',s:P.sAtAng(P.aLeave-104)});
 if(lane==='L')st.push({id:'check',s:P.sAtAng(P.aLeave-25)});
 st.push({id:'exit',s:k.edge},{id:'done',s:k.edge+22});st.sort((a,b)=>a.s-b.s);D.steps=st;
 if(S.mode==='learn')buildRibbon(P);
 S.ts=1;drawSteps();setStart(true);
}
function buildRibbon(P){
 const pos=[],step=1.2;for(let s=0;s<P.key.edge+30;s+=step){const a={},b={};samp(P,s,a);samp(P,Math.min(P.L,s+step),b);const nx=-a.hy*0.45,ny=a.hx*0.45,mx=-b.hy*0.45,my=b.hx*0.45;
  pos.push(a.x+nx,0.07,-(a.y+ny),b.x+mx,0.07,-(b.y+my),b.x-mx,0.07,-(b.y-my),a.x+nx,0.07,-(a.y+ny),b.x-mx,0.07,-(b.y-my),a.x-nx,0.07,-(a.y-ny))}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 ribbon=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xf2b705,transparent:true,opacity:0.5,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));scene.add(ribbon);
}
function caption(parts){D.cap=parts;D.q=null;D.fb=null;renderPanel()}
function slow(sec){S.ts=0.35;D.slowUntil=clock+sec}
function onStep(st){
 const learn=D.mode==='learn';if(STEP_LBL[st.id]){D.cur=st.id;drawSteps()}
 switch(st.id){
 case 'lane':if(learn){caption([['cap_intro',{n:D.route,dir:t('r'+D.route)}],['cap_'+(D.lane==='R'?'laneR':'laneL')]]);slow(3.4)}else{player.hold=0;ask('lane')}break;
 case 'sig':if(learn){caption([['cap_'+sigKey(D.route)]]);player.sig=sigVal(D.route);slow(2.4)}else ask('sig');break;
 case 'gap':if(learn)caption([['cap_gap']]);else{caption([['q_gap']]);player.hold=player.P.key.gw-0.5;D.atGap=true}break;
 case 'inside':if(learn)caption([['cap_inside']]);break;
 case 'exitSig':if(learn){caption([['cap_exitSig']]);player.sig=1;slow(2.4)}else ask('exitSig');break;
 case 'blindSpawn':D.wantBlind=true;break;
 case 'check':if(learn){caption([['cap_check']]);slow(2.6);if(D.blind)D.later=[1.8,()=>{caption([['cap_blind']]);releaseBlind()}]}else ask('check');break;
 case 'exit':player.sig=0;if(learn)caption([['cap_exit']]);break;
 case 'done':finish();break;
 }
}
function trySpawnBlind(){
 const pa=player.pos.a;if(pa>player.P.aLeave-50){D.wantBlind=false;return}
 let ring=null;for(const off of [-30,-38,-24,-44]){const sp=ringP(ROUT,pa+off);if(!cars.some(c=>(c.pos.x-sp[0])**2+(c.pos.y-sp[1])**2<110)){ring=pa+off;break}}if(ring==null)return;
 const P=makePath({th:0,exit:0,lane:'R',ring:Math.round(ring*2)/2,x:player.P.xTh+90});
 const c=addCar('blind',P,{color:0xd2d6da,auto:true});c.s=10*D2R*ROUT;c.go=true;c.pace=true;samp(P,c.s,c.pos);place(c);D.blind=c;D.wantBlind=false;
}
function releaseBlind(){if(!D.blind||!D.blind.pace)return;D.blind.pace=false;D.blind.v=Math.max(D.blind.v,9.5);player.vCap=2.6;D.waitBlind=true}
function ask(kind){
 S.ts=kind==='lane'?1:0.06;D.q={kind,opts:null};
 if(kind==='lane')D.q.opts=[['L','laneL'],['R','laneR']];
 else if(kind==='sig')D.q.opts=[[-1,'sigL'],[0,'sigN'],[1,'sigR']];
 else if(kind==='exitSig')D.q.opts=[[-1,'sigL'],[0,'sigKeep'],[1,'sigR']];
 else if(kind==='check')D.q.opts=shuffle([['mirror','o_mirror'],['now','o_exitNow'],['stop','o_stop']]);
 else if(kind==='blind')D.q.opts=shuffle([['pass','o_letPass'],['pri','o_priority'],['stop','o_stop']]);
 D.q.spatial=kind==='lane'||kind==='sig'||kind==='exitSig';D.fb=null;renderPanel();
}
function fault(key,pen,crit){if(key&&!D.faults.some(f=>f.k===key))D.faults.push({k:key,pen,crit:!!crit})}
function answer(v){
 if(!D||!D.q)return;const kind=D.q.kind;let ok=false,msg='',next=null;
 if(kind==='lane'){ok=v===D.lane;if(!ok)fault('f_lane',20);msg='cap_'+(D.lane==='R'?'laneR':'laneL');player.hold=null}
 else if(kind==='sig'){ok=v===sigVal(D.route);if(!ok)fault('f_sig',10);msg='cap_'+sigKey(D.route);player.sig=sigVal(D.route)}
 else if(kind==='exitSig'){ok=v===1;if(!ok)fault('f_exitSig',10);msg='fb_exitSig';player.sig=1}
 else if(kind==='check'){ok=v==='mirror';
  if(v==='now'){fault('f_check',D.blind?20:15);msg=D.blind?'fb_blindPri':'fb_check';if(D.blind){brakeFx();releaseBlind()}}
  else if(v==='stop'){fault('f_check',10);msg='fb_noStop'}else msg='fb_check';
  if(D.blind&&v!=='now')next=()=>ask('blind')}
 else if(kind==='blind'){ok=v==='pass';if(v==='pri'){fault('f_blind',30,true);msg='fb_blindPri';brakeFx()}else if(v==='stop'){fault('f_check',10);msg='fb_blindStop'}else msg='cap_blind';releaseBlind()}
 D.q=null;D.fb={ok,msg,next};renderPanel();
 if(ok)setTimeout(()=>{if(D&&D.fb&&D.fb.msg===msg)cont()},next?700:1100);
}
function cont(){if(!D||!D.fb)return;const n=D.fb.next;D.fb=null;if(n){n();return}S.ts=1;renderPanel()}
function onGo(){
 if(!D||!D.atGap)return;audio();
 if(threat(P_ARM,player)){fault('f_gap',30,true);toast(t('fb_gap'),'bad');brakeFx(true);return}
 D.atGap=false;player.hold=null;player.go=true;ui.go.hidden=true;caption([['cap_inside']]);
}
function finish(){
 D.done=true;S.ts=1;D.cur='end';drawSteps();player.hold=player.s+18;
 if(D.mode==='learn'){D.res={learn:true};OD.Store&&OD.Store.roundWatched&&OD.Store.roundWatched(D.route)}
 else{const score=Math.max(0,100-D.faults.reduce((a,f)=>a+f.pen,0)),pass=score>=70&&!D.faults.some(f=>f.crit);D.res={score,pass};OD.Store&&OD.Store.round&&OD.Store.round(D.route,score,pass)}
 renderPanel();setStart(false);
}

/* ---------- sound ---------- */
let AC=null;
function audio(){if(!S.sound)return null;try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){AC=null}return AC}
function tick(){const a=AC&&S.sound?AC:null;if(!a||a.state!=='running')return;const o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.value=1500;g.gain.setValueAtTime(0.035,a.currentTime);g.gain.exponentialRampToValueAtTime(0.0001,a.currentTime+0.03);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+0.04)}
function beep(){const a=audio();if(!a)return;[0,0.22].forEach(d=>{const o=a.createOscillator(),g=a.createGain();o.type='sawtooth';o.frequency.value=430;g.gain.setValueAtTime(0.0001,a.currentTime+d);g.gain.linearRampToValueAtTime(0.05,a.currentTime+d+0.02);g.gain.linearRampToValueAtTime(0.0001,a.currentTime+d+0.16);o.connect(g);g.connect(a.destination);o.start(a.currentTime+d);o.stop(a.currentTime+d+0.2)})}
function brakeFx(){beep();if(ui.stage){ui.stage.classList.remove('shake');void ui.stage.offsetWidth;ui.stage.classList.add('shake')}}

/* ---------- camera ---------- */
function updCam(dtR){
 const p=player?player.pos:{x:0,y:-38,hx:0,hy:1};const drv=S.view==='driver';
 if(S.lookT>0)S.lookT-=dtR;const yawT=S.lookT>0?112:0;S.yaw+=(yawT-S.yaw)*(1-Math.exp(-dtR*7));
 if(drv){
  const rx=p.hy,ry=-p.hx,yaw=S.yaw*D2R,ex=p.x+p.hx*0.25-rx*0.38,ey=p.y+p.hy*0.25-ry*0.38,dx=p.hx*Math.cos(yaw)+rx*Math.sin(yaw),dy=p.hy*Math.cos(yaw)+ry*Math.sin(yaw);
  cam.position.set(ex,1.22,-ey);cam.lookAt(ex+dx*10,1.02,-(ey+dy*10));
  camRear.position.set(p.x+p.hx*0.45,1.38,-(p.y+p.hy*0.45));camRear.lookAt(p.x-p.hx*20,1.15,-(p.y-p.hy*20));
  const sx=p.x+p.hx*0.75+rx*1.02,sy=p.y+p.hy*0.75+ry*1.02;camSide.position.set(sx,1.05,-sy);camSide.lookAt(sx-p.hx*20+rx*2.6,0.9,-(sy-p.hy*20+ry*2.6));
  return;
 }
 const a=W/H;
 if(S.view==='top'){const f=clamp(0.62-(Math.hypot(p.x,p.y)-40)/150,0.25,0.62),tx=lerp(p.x,0,f),ty=lerp(p.y,0,f),hgt=a<0.8?118:a<1.3?92:76,back=a<0.8?54:46;want.set(tx,hgt,-ty+back);look.set(tx,0,-ty+4)}
 else{want.set(p.x-p.hx*13,6.5,-(p.y-p.hy*13));look.set(p.x+p.hx*10,1,-(p.y+p.hy*10))}
 const k=1-Math.exp(-dtR*3.2);cam.position.lerp(want,k);curLook.lerp(look,1-Math.exp(-dtR*4.5));cam.lookAt(curLook);
}
function setView(v){S.view=v;cam.fov=v==='driver'?64:50;cam.near=v==='driver'?0.08:0.5;cam.updateProjectionMatrix();
 if(v!=='driver'&&player){const p=player.pos;cam.position.set(p.x,60,-p.y+60);curLook.set(p.x,0,-p.y)}
 ui.look.hidden=v!=='driver';markSeg(ui.views,v)}

/* ---------- loop ---------- */
function frame(now){
 raf=requestAnimationFrame(frame);const dtR=Math.min(0.05,last?(now-last)/1000:0.016);last=now;clock+=dtR;
 if(D&&!D.done){
  if(D.slowUntil&&clock>D.slowUntil){D.slowUntil=0;if(!D.q&&!D.fb)S.ts=1}
  if(D.later){D.later[0]-=dtR;if(D.later[0]<=0){const f=D.later[1];D.later=null;f()}}
 }
 let dt=dtR*S.ts;while(dt>1e-5){const h=Math.min(dt,0.02);simStep(h);dt-=h}
 if(D&&player&&!D.done){
  while(!D.q&&!D.fb&&!D.done&&D.si<D.steps.length&&player.s>=D.steps[D.si].s)onStep(D.steps[D.si++]);
  if(D.wantBlind)trySpawnBlind();
  if(D.waitBlind&&D.blind){const da=wrap(D.blind.pos.a-player.pos.a);if(da>20||D.blind.s>D.blind.P.key.edge||!cars.includes(D.blind)){player.vCap=null;D.waitBlind=false}}
  if(D.atGap){const stopped=player.v<0.2&&player.s>player.P.key.gw-2.5;ui.go.hidden=!stopped;
   if(stopped){if(threat(P_ARM,player))D.clearFor=0;else{D.clearFor+=dtR;if(D.clearFor>7&&!D.hes){D.hes=true;fault('f_hes',5);toast(t('fb_clear'),'ok')}}}}
 }
 const on=(clock*1.6)%1<0.5;
 for(const c of cars){place(c);const sg=c===player?c.sig:autoSig(c);c.mesh.set(on&&sg<0,on&&sg>0)}
 if(player){const sg=player.sig;if(on!==blinkOn){blinkOn=on;if(on&&sg)tick()}
  ui.iL.classList.toggle('on',on&&sg<0);ui.iR.classList.toggle('on',on&&sg>0);ui.spd.textContent=Math.round(player.v*3.6)}
 updCam(dtR);render();
}
function render(){
 const drv=S.view==='driver';if(player)player.mesh.g.visible=!drv;for(const s of exitSprites)s.visible=!drv;if(ribbon)ribbon.visible=!drv;
 if(drv&&player){mirrorTick^=1;if(mirrorTick){renderer.setRenderTarget(rtRear);renderer.render(scene,camRear)}else{renderer.setRenderTarget(rtSide);renderer.render(scene,camSide)}renderer.setRenderTarget(null)}
 renderer.render(scene,cam);
 if(drv){renderer.autoClear=false;renderer.clearDepth();renderer.render(hud.scene,hud.cam);renderer.autoClear=true}
}
function resize(){if(!renderer)return;const r=ui.stage.getBoundingClientRect();W=Math.max(2,Math.round(r.width));H=Math.max(2,Math.round(r.height));renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();layoutHud()}

/* ---------- interface ---------- */
const ICON={
 L:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5 3 12l7 7v-4h11V9H10z"/></svg>',
 R:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 7 7-7 7v-4H3V9h11z"/></svg>',
 snd:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="w" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 eye:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3"/></svg>'
};
function seg(name,items,cur){return `<div class="seg" role="group" data-g="${name}">${items.map(([v,lab])=>`<button type="button" data-v="${v}" aria-pressed="${String(v)===String(cur)}">${lab}</button>`).join('')}</div>`}
function markSeg(el,v){if(!el)return;for(const b of el.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.v===String(v)))}
function renderBar(){
 const routes=[[1,`<b>1</b> ${t('r1')}`],[2,`<b>2</b> ${t('r2')}`],[3,`<b>3</b> ${t('r3')}`],[4,`<b>4</b> ${t('r4')}`],['rand',t('rRand')]];
 ui.bar.innerHTML=`<div class="sim-row"><span class="sim-lbl">${t('mode')}</span>${seg('mode',[['learn',t('mode_learn')],['practice',t('mode_practice')]],S.mode)}</div>
 <div class="sim-row"><span class="sim-lbl">${t('route')}</span>${seg('route',routes,S.routeSel)}</div>
 <div class="sim-row" ${S.mode==='learn'?'hidden':''}><span class="sim-lbl">${t('level')}</span>${seg('level',[[1,`1 ${t('lv1')}`],[2,`2 ${t('lv2')}`],[3,`3 ${t('lv3')}`]],S.level)}</div>`;
}
function renderHudText(){
 ui.views.innerHTML=[['top','view_top'],['chase','view_chase'],['driver','view_driver']].map(([v,k])=>`<button type="button" data-v="${v}" aria-pressed="${S.view===v}">${t(k)}</button>`).join('');
 ui.go.textContent=t('go');ui.look.innerHTML=ICON.eye+`<span>${t('look')}</span>`;ui.snd.setAttribute('aria-label',t('sound'));ui.unit.textContent=t('kmh');
}
const STEP_LBL={lane:'st_lane',sig:'st_sig',gap:'st_gap',inside:'st_in',exitSig:'st_out',check:'st_check',exit:'st_exit'};
function drawSteps(){
 if(!D){ui.steps.innerHTML='';return}
 const ids=D.steps.map(s=>s.id).filter(id=>STEP_LBL[id]);const ci=ids.indexOf(D.cur);
 ui.steps.innerHTML=ids.map((id,i)=>`<li class="${D.cur==='end'||i<ci?'done':i===ci?'now':''}">${t(STEP_LBL[id])}</li>`).join('');
}
function renderPanel(){
 const P=ui.cap,O=ui.opts;O.innerHTML='';O.classList.remove('ltr');
 if(!D){P.textContent=t('pressStart');return}
 if(D.res){
  if(D.res.learn){P.innerHTML=`<strong>${t('cap_done')}</strong>`}
  else{const f=D.faults;P.innerHTML=`<span class="res ${D.res.pass?'ok':'bad'}"><b>${t('res_score',{s:D.res.score})}</b> ${t(D.res.pass?'res_pass':'res_fail')}</span>`+(f.length?`<ul class="faults">${f.map(x=>`<li>${t(x.k)} <i>−${x.pen}</i></li>`).join('')}</ul>`:`<p>${t('res_clean')}</p>`)}
  O.innerHTML=`<button type="button" class="btn" data-a="again">${t('again')}</button><button type="button" class="btn primary" data-a="next">${t('nextRoute')}</button>`;return}
 if(D.fb){P.innerHTML=`<span class="fb ${D.fb.ok?'ok':'bad'}">${D.fb.ok?'✓ '+t('fb_ok'):'✗'}</span> ${t(D.fb.msg)}`;if(!D.fb.ok)O.innerHTML=`<button type="button" class="btn primary" data-a="cont">${t('cont')}</button>`;return}
 if(D.q){const q=D.q;let txt=q.kind==='lane'?t('q_lane',{n:D.route}):q.kind==='sig'?t('q_sig'):q.kind==='exitSig'?t('q_exitSig',{m:D.route-1}):q.kind==='check'?t('q_check'):t('q_blind');
  P.innerHTML=`<strong>${txt}</strong>`;if(q.spatial)O.classList.add('ltr');
  O.innerHTML=q.opts.map(([v,k])=>`<button type="button" class="btn opt" data-ans="${v}">${(v===-1||v==='L')?ICON.L:''}<span>${t(k)}</span>${(v===1||v==='R')?ICON.R:''}</button>`).join('');return}
 P.textContent=D.cap?D.cap.map(([k,v])=>t(k,v)).join(' '):'';
}
function setStart(running){ui.start.textContent=running?t('again'):t('start')}
function toast(msg,kind){const el=ui.toast;el.textContent=msg;el.className='sim-toast show '+(kind||'');clearTimeout(el._t);el._t=setTimeout(()=>{el.className='sim-toast'},3200)}
function buildUI(){
 root.innerHTML=`<div class="sim-bar"></div>
 <div class="stage" dir="ltr"><canvas class="sim-cv" aria-label="3D"></canvas>
  <div class="hud-views seg" role="group"></div>
  <div class="hud-ind"><span class="ind l">${ICON.L}</span><span class="spd-w"><b class="spd">0</b><small class="unit"></small></span><span class="ind r">${ICON.R}</span></div>
  <button type="button" class="hud-snd" aria-pressed="true">${ICON.snd}</button>
  <button type="button" class="hud-go" hidden></button><button type="button" class="hud-look" hidden></button>
  <div class="sim-toast" role="status" aria-live="assertive"></div><div class="nogl" hidden></div></div>
 <div class="sim-panel"><ol class="sim-steps" aria-label="steps"></ol><div class="sim-cap" aria-live="polite"></div><div class="sim-opts"></div>
  <div class="sim-act"><button type="button" class="btn primary sim-start"></button></div></div>`;
 const q=s=>root.querySelector(s);
 ui={bar:q('.sim-bar'),stage:q('.stage'),cv:q('.sim-cv'),views:q('.hud-views'),iL:q('.ind.l'),iR:q('.ind.r'),spd:q('.spd'),unit:q('.unit'),snd:q('.hud-snd'),go:q('.hud-go'),look:q('.hud-look'),toast:q('.sim-toast'),nogl:q('.nogl'),steps:q('.sim-steps'),cap:q('.sim-cap'),opts:q('.sim-opts'),start:q('.sim-start')};
 ui.bar.addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(!b)return;const g=b.closest('.seg').dataset.g,v=b.dataset.v;
  if(g==='mode'){S.mode=v;renderBar();stopDrill()}else if(g==='route'){S.routeSel=v==='rand'?'rand':+v;markSeg(b.closest('.seg'),v);stopDrill()}else if(g==='level'){S.level=+v;markSeg(b.closest('.seg'),v);stopDrill()}});
 ui.views.addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(b&&renderer)setView(b.dataset.v)});
 ui.go.addEventListener('click',onGo);
 ui.look.addEventListener('click',()=>{S.lookT=1.4});
 ui.snd.addEventListener('click',()=>{S.sound=!S.sound;ui.snd.setAttribute('aria-pressed',String(S.sound));if(S.sound)audio()});
 ui.start.addEventListener('click',()=>{if(!renderer)return;startDrill()});
 ui.opts.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ans!=null){const raw=b.dataset.ans;answer(/^-?\d+$/.test(raw)?+raw:raw);return}
  const a=b.dataset.a;if(a==='cont')cont();else if(a==='again')startDrill();else if(a==='next'){const r=D?D.route:1;S.routeSel=r%4+1;renderBar();startDrill()}});
 renderBar();renderHudText();renderPanel();setStart(false);
}
function stopDrill(){clearCars();D=null;if(ribbon){scene.remove(ribbon);ribbon.geometry.dispose();ribbon=null}S.ts=1;ui.go.hidden=true;drawSteps();renderPanel();setStart(false);if(renderer&&S.mode&&scene){spawnT=0;D=null}}

/* ---------- public ---------- */
OD.Sim={
 mount(el){
  if(root)return;root=el;buildUI();
  try{renderer=new THREE.WebGLRenderer({canvas:ui.cv,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75))}
  catch(e){renderer=null}
  if(!renderer||!renderer.getContext()){renderer=null;ui.nogl.hidden=false;ui.nogl.textContent=t('webglFail');return}
  build();resize();
  if(window.ResizeObserver)new ResizeObserver(resize).observe(ui.stage);else window.addEventListener('resize',resize);
  setView('top');OD.Sim.resume();
 },
 pause(){active=false;if(raf)cancelAnimationFrame(raf);raf=0},
 resume(){if(!renderer||active)return;active=true;last=0;raf=requestAnimationFrame(frame)},
 relabel(){if(!root)return;renderBar();renderHudText();drawSteps();renderPanel();setStart(!!(D&&!D.done));if(!renderer)ui.nogl.textContent=t('webglFail')},
 _debug:()=>({D,cars,player,S})
};
})();
