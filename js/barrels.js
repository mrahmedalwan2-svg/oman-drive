/* Barrels test trainer (the drum test of the ROP yard test).
   The car starts between two barrels beside a passage of two rows of four barrels, then reverses into and
   through the passage without touching a barrel. The six reference-point steps follow the Abu Hamza driving
   school. The yard is laid out from the textbook path, so each reference point falls where the steps say. */
(function(){
'use strict';
const OD=window.OD=window.OD||{};
const t=(k,v)=>OD.t(k,v);
const DEG=Math.PI/180;
const RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ---------- geometry in metres. Plan: x east, y north. Car frame: origin at the rear axle, +x forward, +y left ---------- */
const CAR={L:2.6,RO:0.85,FO:0.95,HW:0.865,MX:1.95,MW:0.14,EX:1.25,EY:0.37,EH:1.15,DMAX:35*DEG,RATIO:15.5};
const RMIN=CAR.L/Math.tan(CAR.DMAX),RB=0.29,BH=0.88,SP=2.2;
const IDEAL={d1:1.0,th1:40*DEG,d2:1.2,gap:0.5};
const VMAX=0.8,ACC=1.4,DEC=3.2,SRATE=0.62,VAUTO=0.7,VFIN=1.05;

function move(p,ds,d){
 if(Math.abs(d)<1e-6)return {x:p.x+ds*Math.cos(p.h),y:p.y+ds*Math.sin(p.h),h:p.h};
 const R=CAR.L/Math.tan(d),dh=ds/R;
 return {x:p.x+R*(Math.sin(p.h+dh)-Math.sin(p.h)),y:p.y-R*(Math.cos(p.h+dh)-Math.cos(p.h)),h:p.h+dh};
}
const at=(p,lx,ly)=>({x:p.x+lx*Math.cos(p.h)-ly*Math.sin(p.h),y:p.y+lx*Math.sin(p.h)+ly*Math.cos(p.h)});
const rel=(p,q)=>{const dx=q.x-p.x,dy=q.y-p.y,c=Math.cos(p.h),s=Math.sin(p.h);return {x:dx*c+dy*s,y:-dx*s+dy*c}};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const eyeP=p=>{const e=at(p,CAR.EX,CAR.EY);return {x:e.x,y:e.y,h:p.h}};
const aRight=(p,q)=>{const r=rel(eyeP(p),q);return Math.atan2(-r.y,-r.x)/DEG};     /* from straight back, toward the right */
const aBehindL=(p,q)=>{const r=rel(eyeP(p),q);return Math.atan2(-r.x,r.y)/DEG};    /* behind the line straight out of the driver's window */
const centre=p=>at(p,(CAR.L+CAR.FO-CAR.RO)/2,0);
const corners=p=>[at(p,-CAR.RO,CAR.HW),at(p,-CAR.RO,-CAR.HW),at(p,CAR.L+CAR.FO,CAR.HW),at(p,CAR.L+CAR.FO,-CAR.HW)];

/* ---------- the yard ---------- */
const Y=(()=>{
 const s0={x:0,y:0,h:0},s1=move(s0,-IDEAL.d1,0),s2=move(s1,-IDEAL.th1*RMIN,-CAR.DMAX),s3=move(s2,-IDEAL.d2,0),s4=move(s3,-(Math.PI/2-IDEAL.th1)*RMIN,-CAR.DMAX);
 const b1=at(s3,-CAR.RO,-(CAR.HW+IDEAL.gap+RB)),ox=-s4.x,oy=-b1.y,W=b1.x-s4.x;
 const P0={x:s0.x+ox,y:s0.y+oy,h:0},bar=[];
 for(let i=0;i<4;i++){bar.push({x:W,y:-i*SP,row:'R',i});bar.push({x:-W,y:-i*SP,row:'L',i})}
 /* the start gate: one barrel in each mirror. On full lock the front swings wide, so the outer barrel stands further out */
 const GX=-CAR.RO,GIN=CAR.HW+0.75+RB,GOUT=CAR.HW+1.45+RB;
 for(const q of [at(P0,GX,GOUT),at(P0,GX,-GIN)]){bar.push({x:q.x,y:q.y,row:'gR'});bar.push({x:-q.x,y:q.y,row:'gL'})}
 const yb=-3*SP-RB-0.45;
 return {W,P0,bar,box:{x0:-1.62,x1:1.62,y1:yb,y0:yb-6},pad:{x0:-12.5,x1:12.5,y0:-16,y1:8.5}};
})();

/* one side of the test: where you start, which way you turn, the barrels you watch, and the textbook path */
function side(s){
 const start=s>0?{x:Y.P0.x,y:Y.P0.y,h:0}:{x:-Y.P0.x,y:Y.P0.y,h:Math.PI},turn=-s*CAR.DMAX;
 const B1={x:s*Y.W,y:0},B2={x:s*Y.W,y:-SP},p1=move(start,-IDEAL.d1,0);
 const A2=s>0?aRight(p1,B1):aBehindL(p1,B2);
 const path=[];let p=start;path.push({x:p.x,y:p.y});
 const seg=(len,d)=>{const n=Math.max(1,Math.ceil(Math.abs(len)/0.08));for(let i=0;i<n;i++){p=move(p,len/n,d);path.push({x:p.x,y:p.y})}};
 seg(-IDEAL.d1,0);seg(-IDEAL.th1*RMIN,turn);seg(-IDEAL.d2,0);seg(-(Math.PI/2-IDEAL.th1)*RMIN,turn);
 const cy=(Y.box.y0+Y.box.y1)/2-(CAR.L+CAR.FO-CAR.RO)/2;seg(-(p.y-cy),0);
 return {s,start,turn,B1,B2,A2,path};
}
const SIDES={1:side(1),'-1':side(-1)};

/* ---------- the run ---------- */
let S={hints:true};try{const v=JSON.parse(localStorage.getItem('od.bx')||'{}');if(v.hints!=null)S.hints=!!v.hints}catch(e){}
const saveS=()=>{try{localStorage.setItem('od.bx',JSON.stringify(S))}catch(e){}};
let D=null,cur={s:1,mode:'brief'};
const AUTO=[{k:1,w:1},{k:2,r:'d1'},{k:2,w:.45},{k:3,s:1},{k:3,r:'th1'},{k:4,w:.35},{k:4,s:0},{k:4,r:'d2'},{k:5,w:.35},{k:5,s:1},{k:5,r:'al'},{k:6,w:.35},{k:6,s:0},{k:6,r:'fin'},{k:6,w:.7}];
function newRun(s,mode){
 const C=SIDES[s];cur={s,mode};
 D={C,mode,hints:mode==='watch'||S.hints,p:{x:C.start.x,y:C.start.y,h:C.start.h},v:0,d:0,dT:0,rev:false,trav:0,t:0,k:1,done:false,res:null,close:9,closeIdx:-1,pill:'',hitT:0,
  auto:mode==='watch'?{i:0,tt:0,dist:0,v:0,h0:C.start.h,h1:wrap(C.start.h-Math.PI/2)}:null,note:'',noteT:0};
}
function contact(p){
 let min=9,idx=-1;
 for(let i=0;i<Y.bar.length;i++){const r=rel(p,Y.bar[i]);
  const bx=Math.max(-CAR.RO-r.x,0,r.x-(CAR.L+CAR.FO)),by=Math.max(Math.abs(r.y)-CAR.HW,0);
  const mx=Math.max(CAR.MX-0.08-r.x,0,r.x-(CAR.MX+0.06)),my=Math.max(Math.abs(r.y)-(CAR.HW+CAR.MW),0);
  const d=Math.min(Math.hypot(bx,by),Math.hypot(mx,my))-RB;if(d<min){min=d;idx=i}}
 return {min,idx};
}
const inside=(q,b)=>q.x>=b.x0&&q.x<=b.x1&&q.y>=b.y0&&q.y<=b.y1;
const inBox=p=>corners(p).every(q=>inside(q,Y.box));
const lockFrac=()=>D.d/D.C.turn;
function phys(h){
 D.t+=h;
 if(D.auto)autoStep(h);if(D.done)return;
 const dd=D.dT-D.d;if(dd)D.d+=Math.sign(dd)*Math.min(Math.abs(dd),SRATE*h);
 if(D.auto)D.v=D.auto.v;
 else{const want=D.rev?-VMAX:0;if(D.v>want)D.v=Math.max(want,D.v-ACC*h);else if(D.v<want)D.v=Math.min(want,D.v+DEC*h)}
 if(D.v){const ds=D.v*h;D.p=move(D.p,ds,D.d);D.trav-=ds;if(D.auto)D.auto.dist-=ds}
 const c=contact(D.p);D.close=c.min;D.closeIdx=c.idx;
 if(c.min<0){end(false,'hit',c.idx);return}
 if(!corners(D.p).every(q=>inside(q,Y.pad))){end(false,'out');return}
 if(at(D.p,-CAR.RO,0).y<Y.box.y0&&Math.abs(D.p.x)<4){end(false,'far');return}
 if(!D.auto){track();if(D.k>=5&&!D.rev&&Math.abs(D.v)<1e-3&&inBox(D.p))end(true)}
}
function nextA(){const A=D.auto;A.i++;A.tt=0;A.dist=0;A.h0=D.p.h;A.h1=wrap(D.p.h-Math.PI/2)}
function autoStep(h){
 const A=D.auto,a=AUTO[A.i];if(!a){end(true,'watch');return}
 D.k=a.k;
 if(a.w!=null){A.v=0;D.rev=false;A.tt+=h;if(A.tt>=a.w)nextA();return}
 if(a.s!=null){A.v=0;D.rev=false;D.dT=a.s*D.C.turn;if(Math.abs(D.d-D.dT)<1e-4){D.d=D.dT;nextA()}return}
 let done=false;
 if(a.r==='d1')done=A.dist>=IDEAL.d1;
 else if(a.r==='th1')done=Math.abs(wrap(D.p.h-A.h0))>=IDEAL.th1;
 else if(a.r==='d2')done=A.dist>=IDEAL.d2;
 else if(a.r==='al'){const e=wrap(D.p.h-Math.PI/2);done=Math.abs(e)<=0.0015||(A.h1&&Math.sign(e)!==Math.sign(A.h1))}
 else if(a.r==='fin')done=centre(D.p).y<=(Y.box.y0+Y.box.y1)/2;
 if(done){A.v=0;D.rev=false;nextA();return}
 A.v=-(a.r==='fin'?VFIN:VAUTO);D.rev=true;
}

/* which step you are on, from what your hands do; and whether that was early or late */
const sideGap=()=>Math.abs(rel(D.p,D.C.B1).y)-CAR.HW-RB;
function cue2(){const C=D.C;return C.s>0?aRight(D.p,C.B1)>=C.A2-0.2:aBehindL(D.p,C.B2)<=C.A2+0.2}
function track(){
 const C=D.C,lf=lockFrac(),k0=D.k;
 if(D.k===1&&D.trav>0.04)D.k=2;
 if(D.k<=2&&lf>0.6){D.k=3;if(D.hints){const e=C.s>0?aRight(D.p,C.B1)-C.A2:C.A2-aBehindL(D.p,C.B2);if(e<-3)note('bx_early');else if(e>6)note('bx_late')}}
 else if(D.k===3&&lf<0.3){D.k=4;if(D.hints){const g=sideGap();if(g>IDEAL.gap+0.3)note('bx_early');else if(g<IDEAL.gap-0.22)note('bx_late')}}
 else if(D.k===4&&lf>0.6){D.k=5;if(D.hints){const b=rel(D.p,C.B1).x+CAR.RO;if(b<-0.35)note('bx_early');else if(b>0.5)note('bx_late')}}
 else if(D.k===5&&lf<0.3&&Math.abs(wrap(D.p.h-Math.PI/2))<12*DEG)D.k=6;
 if(D.k!==k0)D.pill='';
}
/* the hint for the next move. It looks a little ahead of the car, so it shows while there is still time to react */
const LEAD=0.2;
function pillNow(){
 if(!D||D.done||!D.hints)return '';const C=D.C,p=D.p,lf=lockFrac(),moving=D.v<-0.1,q=moving?move(p,-LEAD,D.d):p,turnK=C.s>0?'now_turnR':'now_turnL';
 if(D.k<=2){if(lf>=0.6)return '';return (C.s>0?aRight(q,C.B1)>=C.A2-0.2:aBehindL(q,C.B2)<=C.A2+0.2)?turnK:''}
 if(D.k===3){if(lf<=0.6)return '';const b=rel(q,C.B1),g=Math.abs(b.y)-CAR.HW-RB;   /* the gap left, or (after a late turn) the gap no longer closing */
  return b.x<-CAR.RO&&(g<=IDEAL.gap+0.04||(moving&&g>sideGap()+0.002))||Math.abs(wrap(q.h-C.start.h))>=IDEAL.th1+4*DEG?'now_straight':''}
 if(D.k===4){if(lf>=0.3)return '';return rel(q,C.B1).x>=-CAR.RO-0.05?turnK:''}
 if(D.k===5){if(lf<=0.6)return '';return Math.abs(wrap(q.h-Math.PI/2))<=3*DEG||Math.abs(wrap(p.h-Math.PI/2))<=3*DEG?'now_straight':''}
 if(inBox(p))return 'now_stop';
 /* in the passage: where will the back of the car be in 2 m? keep it in the middle */
 if(Math.abs(p.x)<3.5&&p.y<3){const f=at(move(p,-2,D.d),-CAR.RO,0).x;if(f>0.2)return 'now_corrL';if(f<-0.2)return 'now_corrR';if(Math.abs(D.d)>3*DEG)return 'now_straight'}
 return D.close<0.15?'now_close':'';
}
function note(k){D.note=k;D.noteT=D.t}
function end(pass,kind,idx){
 if(D.done)return;D.done=true;D.rev=false;D.v=0;D.res={pass,kind:kind||'',idx:idx==null?-1:idx};
 if(D.auto)D.res.watch=true;
 else if(OD.Barrels.onResult)try{OD.Barrels.onResult(D.C.s>0?'R':'L',pass,D.hints)}catch(e){}
 if(!pass&&kind==='hit'){D.hitT=0;if(navigator.vibrate)try{navigator.vibrate([90,50,90])}catch(e){}}
 renderSheet();
}

/* ---------- 3D ---------- */
let R3=null,raf=0,last=0,focus={x:0,y:0},SHOT=null;
const P3=(x,y,h)=>new THREE.Vector3(x,h||0,-y);
function rng(seed){let s=seed>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const x=new THREE.CanvasTexture(c);x.anisotropy=4;return x}
function grain(g,w,h,base,n,seed){g.fillStyle=base;g.fillRect(0,0,w,h);const r=rng(seed);for(let i=0;i<n;i++){const v=r();g.fillStyle=v>0.5?`rgba(255,255,255,${(v-0.5)*0.16})`:`rgba(0,0,0,${(0.5-v)*0.2})`;g.fillRect(r()*w,r()*h,1+r()*2.5,1+r()*2.5)}}
function build3D(cv){
 let renderer=null;
 try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2))}catch(e){renderer=null}
 if(!renderer||!renderer.getContext())return null;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xcfe3ee);scene.fog=new THREE.Fog(0xd8e6ee,40,120);
 const keep=[];const M=o=>{const m=o.map?new THREE.MeshLambertMaterial(o):new THREE.MeshLambertMaterial(o);m.side=THREE.DoubleSide;keep.push(m);return m};
 const MB=o=>{const m=new THREE.MeshBasicMaterial(o);m.side=THREE.DoubleSide;keep.push(m);return m};
 const G=g=>{keep.push(g);return g};
 scene.add(new THREE.HemisphereLight(0xffffff,0xcdb88f,0.82));
 const sun=new THREE.DirectionalLight(0xfff6e6,0.62);sun.position.set(-18,30,12);scene.add(sun);
 /* ground: sand all round, an asphalt pad, white lines of the finishing box */
 const sand=canvasTex(256,256,(g,w,h)=>grain(g,w,h,'#e2cd9b',5200,7));sand.wrapS=sand.wrapT=THREE.RepeatWrapping;sand.repeat.set(24,24);keep.push(sand);
 const gr=new THREE.Mesh(G(new THREE.PlaneGeometry(200,200)),M({map:sand}));gr.rotation.x=-Math.PI/2;scene.add(gr);
 const asp=canvasTex(256,256,(g,w,h)=>{grain(g,w,h,'#5f646b',7000,11);const r=rng(5);for(let i=0;i<6;i++){g.fillStyle=`rgba(0,0,0,${0.025+r()*0.03})`;g.beginPath();g.ellipse(r()*w,r()*h,8+r()*26,5+r()*14,r()*3,0,7);g.fill()}});
 asp.wrapS=asp.wrapT=THREE.RepeatWrapping;asp.repeat.set(5,5);keep.push(asp);
 const pw=Y.pad.x1-Y.pad.x0,ph=Y.pad.y1-Y.pad.y0;
 const pad=new THREE.Mesh(G(new THREE.PlaneGeometry(pw,ph)),M({map:asp}));pad.rotation.x=-Math.PI/2;pad.position.copy(P3((Y.pad.x0+Y.pad.x1)/2,(Y.pad.y0+Y.pad.y1)/2,0.01));scene.add(pad);
 const kerbM=M({color:0xd8d2c4}),kerbG=G(new THREE.BoxGeometry(1,0.22,0.3));
 for(const [x0,y0,x1,y1] of [[Y.pad.x0,Y.pad.y0,Y.pad.x1,Y.pad.y0],[Y.pad.x0,Y.pad.y1,Y.pad.x1,Y.pad.y1],[Y.pad.x0,Y.pad.y0,Y.pad.x0,Y.pad.y1],[Y.pad.x1,Y.pad.y0,Y.pad.x1,Y.pad.y1]]){
  const len=Math.hypot(x1-x0,y1-y0),k=new THREE.Mesh(kerbG,kerbM);k.scale.x=len;k.position.copy(P3((x0+x1)/2,(y0+y1)/2,0.11));k.rotation.y=Math.atan2(y1-y0,x1-x0);scene.add(k)}
 const lineM=MB({color:0xf4f4f0}),lineG=G(new THREE.PlaneGeometry(1,1));
 const line=(x0,y0,x1,y1,w,m)=>{const l=new THREE.Mesh(lineG,m||lineM),len=Math.hypot(x1-x0,y1-y0);l.scale.set(len,w,1);l.rotation.x=-Math.PI/2;l.rotation.z=Math.atan2(y1-y0,x1-x0);l.position.copy(P3((x0+x1)/2,(y0+y1)/2,0.02));scene.add(l);return l};
 const B=Y.box;line(B.x0,B.y0,B.x1,B.y0,0.12);line(B.x0,B.y1,B.x1,B.y1,0.12);line(B.x0,B.y0,B.x0,B.y1,0.12);line(B.x1,B.y0,B.x1,B.y1,0.12);
 /* a low wall and a few palms, so the mirrors show something beyond the barrels */
 const wallM=M({color:0xe9dcc2}),wallG=G(new THREE.BoxGeometry(1,1.1,0.35));
 for(const [x0,y0,x1,y1] of [[-24,-26,24,-26],[-24,17,24,17],[-24,-26,-24,17],[24,-26,24,17]]){const len=Math.hypot(x1-x0,y1-y0),w=new THREE.Mesh(wallG,wallM);w.scale.x=len;w.position.copy(P3((x0+x1)/2,(y0+y1)/2,0.55));w.rotation.y=Math.atan2(y1-y0,x1-x0);scene.add(w)}
 const trunkM=M({color:0x8a6a45}),leafM=M({color:0x3f7d3a}),trunkG=G(new THREE.CylinderGeometry(0.16,0.24,5,7)),leafG=G(new THREE.ConeGeometry(1.9,1.1,7));
 for(const [x,y] of [[-19,12],[-15,13.5],[18,11],[20,-20],[-21,-19]]){const tr=new THREE.Mesh(trunkG,trunkM);tr.position.copy(P3(x,y,2.5));scene.add(tr);const lf=new THREE.Mesh(leafG,leafM);lf.position.copy(P3(x,y,5.1));lf.rotation.x=Math.PI;scene.add(lf)}
 /* barrels: 200-litre drums, orange with white bands */
 const dTex=canvasTex(64,256,(g,w,h)=>{const band=['#f3f1ec','#e04e1f','#f3f1ec','#e04e1f','#f3f1ec'];const bh=h/band.length;band.forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*bh,w,bh+1)});g.fillStyle='rgba(0,0,0,.28)';for(const y of [h*0.33,h*0.66])g.fillRect(0,y-2,w,4);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,0,w,5)});keep.push(dTex);
 const shTex=canvasTex(64,64,(g,w,h)=>{const r=g.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2);r.addColorStop(0,'rgba(0,0,0,.42)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});keep.push(shTex);
 const drumG=G(new THREE.CylinderGeometry(RB,RB,BH,26,1,true)),lidG=G(new THREE.CircleGeometry(RB,26)),ribG=G(new THREE.TorusGeometry(RB+0.008,0.014,6,26)),shG=G(new THREE.PlaneGeometry(1,1));
 const drumM=M({map:dTex}),lidM=M({color:0x7d838a}),ribM=M({color:0x9a3514}),shM=MB({map:shTex,transparent:true,depthWrite:false});
 const hitM=M({color:0xff3b3b,emissive:0x661010});
 const drums=Y.bar.map((b,i)=>{const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const c=new THREE.Mesh(drumG,drumM);c.position.y=BH/2;body.add(c);const lid=new THREE.Mesh(lidG,lidM);lid.rotation.x=-Math.PI/2;lid.position.y=BH;body.add(lid);
  for(const y of [0.3,0.58]){const r=new THREE.Mesh(ribG,ribM);r.rotation.x=Math.PI/2;r.position.y=y;body.add(r)}
  const sh=new THREE.Mesh(shG,shM);sh.scale.set(RB*3.2,RB*3.2,1);sh.rotation.x=-Math.PI/2;sh.position.set(0.12,0.015,0.1);g.add(sh);
  g.position.copy(P3(b.x,b.y,0));scene.add(g);return {g,body,c}});
 /* the learner car: white, maroon stripe, roof sign */
 const car=new THREE.Group(),carBody=new THREE.Group();car.add(carBody);
 const white=M({color:0xf4f5f2}),maroon=M({color:0xa01d36}),glass=M({color:0x24313d}),tyre=M({color:0x1b1d20}),rim=M({color:0xb9bec4}),yellow=M({color:0xffc42e});
 const mk=(geo,m,x,y,z,parent)=>{const o=new THREE.Mesh(G(geo),m);o.position.set(x,y,z);(parent||carBody).add(o);return o};
 const len=CAR.L+CAR.FO+CAR.RO,cx=(CAR.L+CAR.FO-CAR.RO)/2;
 mk(new THREE.BoxGeometry(len,0.62,CAR.HW*2),white,cx,0.56,0);
 mk(new THREE.BoxGeometry(len*0.62,0.09,0.02),maroon,cx+0.1,0.66,CAR.HW+0.006);mk(new THREE.BoxGeometry(len*0.62,0.09,0.02),maroon,cx+0.1,0.66,-CAR.HW-0.006);
 const prof=new THREE.Shape();prof.moveTo(0.05,0);prof.lineTo(0.55,0.56);prof.lineTo(2.05,0.58);prof.lineTo(2.6,0.02);prof.lineTo(0.05,0);
 const cab=new THREE.Mesh(G(new THREE.ExtrudeGeometry(prof,{depth:1.48,bevelEnabled:false})),glass);cab.position.set(-0.2,0.86,-0.74);carBody.add(cab);
 mk(new THREE.BoxGeometry(1.45,0.05,1.36),white,0.98,1.445,0);
 mk(new THREE.BoxGeometry(0.62,0.17,0.2),yellow,0.95,1.56,0);
 const mirrors=[mk(new THREE.BoxGeometry(0.12,0.1,0.15),white,CAR.MX,0.98,CAR.HW+0.07),mk(new THREE.BoxGeometry(0.12,0.1,0.15),white,CAR.MX,0.98,-CAR.HW-0.07)];
 const tailM=MB({color:0x7a0d17}),revM=MB({color:0x9aa0a6}),headM=MB({color:0xfff3c4});
 for(const z of [0.62,-0.62]){mk(new THREE.BoxGeometry(0.04,0.12,0.3),tailM,-CAR.RO-0.01,0.68,z);mk(new THREE.BoxGeometry(0.04,0.1,0.14),revM,-CAR.RO-0.012,0.6,z*0.62);mk(new THREE.BoxGeometry(0.04,0.12,0.3),headM,CAR.L+CAR.FO+0.01,0.68,z)}
 const wheelG=G(new THREE.CylinderGeometry(0.31,0.31,0.22,18));wheelG.rotateX(Math.PI/2);const hubG=G(new THREE.CylinderGeometry(0.17,0.17,0.23,12));hubG.rotateX(Math.PI/2);
 const wheels=[];for(const [x,z,front] of [[0,0.76,0],[0,-0.76,0],[CAR.L,0.76,1],[CAR.L,-0.76,1]]){const w=new THREE.Group();w.position.set(x,0.31,z);const spin=new THREE.Group();w.add(spin);spin.add(new THREE.Mesh(wheelG,tyre));spin.add(new THREE.Mesh(hubG,rim));car.add(w);wheels.push({w,spin,front})}
 const csh=new THREE.Mesh(shG,shM);csh.scale.set(len+0.6,CAR.HW*2+0.7,1);csh.rotation.x=-Math.PI/2;csh.position.set(cx,0.016,0);car.add(csh);
 scene.add(car);
 /* reference ring and the textbook path */
 const ringM=MB({color:0xffc42e,transparent:true,opacity:0.95,depthWrite:false});
 const ring=new THREE.Mesh(G(new THREE.RingGeometry(RB+0.12,RB+0.24,40)),ringM);ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);
 const pathM=MB({color:0x14a35a,transparent:true,opacity:0.6,depthWrite:false});
 const ghosts={};for(const s of [1,-1]){const pts=SIDES[s].path,pos=[],idx=[];
  for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,nx=-dy/l*0.07,ny=dx/l*0.07,p=pts[i];
   pos.push(p.x+nx,0.025,-(p.y+ny),p.x-nx,0.025,-(p.y-ny));if(i){const j=i*2;idx.push(j-2,j-1,j,j-1,j+1,j)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);keep.push(g);const m=new THREE.Mesh(g,pathM);m.visible=false;scene.add(m);ghosts[s]=m}
 const cams={main:new THREE.PerspectiveCamera(38,1,0.1,240),lm:new THREE.PerspectiveCamera(30,1.4,0.08,150),rm:new THREE.PerspectiveCamera(30,1.4,0.08,150),look:new THREE.PerspectiveCamera(64,1.4,0.05,150)};
 return {renderer,scene,cams,car,carBody,wheels,drums,hitM,drumM,ring,ghosts,tailM,revM,mirrors,keep,spin:0};
}
function dispose3D(){
 if(!R3)return;try{for(const o of R3.keep)if(o.dispose)o.dispose();R3.renderer.dispose();if(R3.renderer.forceContextLoss)R3.renderer.forceContextLoss()}catch(e){}R3=null;
}
function placeCam(cam,p,lx,ly,h,ang,pitch){
 const e=at(p,lx,ly);cam.position.copy(P3(e.x,e.y,h));const a=p.h+ang;cam.lookAt(P3(e.x+Math.cos(a)*10,e.y+Math.sin(a)*10,h+Math.tan(pitch)*10));
}
function viewRect(el,cr){const r=el.getBoundingClientRect();return {x:r.left-cr.left,y:r.top-cr.top,w:r.width,h:r.height}}
function draw(time){
 if(!R3||!D)return;const {renderer,scene,cams,car,wheels,drums}=R3,p=D.p;
 car.position.copy(P3(p.x,p.y,0));car.rotation.y=p.h;
 R3.spin+=D.v*0.016/0.31;for(const w of wheels){w.spin.rotation.z=R3.spin;w.w.rotation.y=w.front?D.d:0}
 R3.revM.color.setHex(D.v<-0.01?0xffffff:0x9aa0a6);R3.tailM.color.setHex(D.v>-0.01&&D.rev===false&&D.t>0.2?0xff2a3c:0x7a0d17);
 /* the barrel you touched tips over */
 for(let i=0;i<drums.length;i++){const dr=drums[i],hit=!!(D.res&&D.res.kind==='hit'&&D.res.idx===i);dr.c.material=hit?R3.hitM:R3.drumM;
  if(hit){D.hitT=Math.min(1,D.hitT+(RM?1:0.05));const b=Y.bar[i],c=centre(p);dr.g.rotation.y=Math.atan2(b.y-c.y,b.x-c.x);dr.body.rotation.z=-0.3*D.hitT}else if(dr.body.rotation.z){dr.body.rotation.z=0;dr.g.rotation.y=0}}
 /* reference ring on the barrel the current step talks about */
 const C=D.C,ref=D.done?null:(D.k<=2?(C.s>0?C.B1:C.B2):D.k<=4?C.B1:null);
 R3.ring.visible=!!ref&&D.hints;if(ref){R3.ring.position.copy(P3(ref.x,ref.y,0.03));const k=RM?1:1+0.12*Math.sin(time*5);R3.ring.scale.set(k,k,1)}
 for(const s of [1,-1])R3.ghosts[s].visible=D.hints&&s===C.s&&!D.done&&D.mode!=='brief';
 const cv=renderer.domElement,cr=cv.getBoundingClientRect(),W=cr.width,H=cr.height;if(W<2||H<2)return;
 const pr=Math.min(window.devicePixelRatio||1,2);if(renderer.getPixelRatio()!==pr)renderer.setPixelRatio(pr);
 const sz=renderer.getSize(new THREE.Vector2());if(Math.abs(sz.x-W)>0.5||Math.abs(sz.y-H)>0.5)renderer.setSize(W,H,false);
 /* main view: from above, following the car; the mirror strip covers the top, so aim a little north */
 const cc=centre(p),k=SHOT?0:0.08;focus.x+=(cc.x-focus.x)*k;focus.y+=(cc.y-focus.y)*k;
 const strip=ui.views.getBoundingClientRect(),sh=Math.max(0,strip.bottom-cr.top),asp=W/H,vf=38*DEG,dist=Math.max(11.5/(2*Math.tan(vf/2)*asp),13/(2*Math.tan(vf/2)))*(1+sh/H*0.9)*(SHOT?SHOT.zoom:1);
 const visH=2*dist*Math.tan(vf/2),north=visH*(sh/H)*0.5,el=(SHOT?SHOT.el:72)*DEG;
 const m=cams.main;m.aspect=asp;m.updateProjectionMatrix();m.position.copy(P3(focus.x,focus.y+north-dist*Math.cos(el),dist*Math.sin(el)));m.lookAt(P3(focus.x,focus.y+north,0));
 renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);car.visible=true;renderer.render(scene,m);
 /* mirrors and the look view */
 const S2=Math.PI;
 placeCam(cams.lm,p,CAR.MX-0.05,CAR.HW+0.17,1.02,S2-9*DEG,-6*DEG);placeCam(cams.rm,p,CAR.MX-0.05,-CAR.HW-0.17,1.02,S2+9*DEG,-6*DEG);
 if(C.s>0)placeCam(cams.look,p,CAR.EX,CAR.EY,CAR.EH,S2+52*DEG,-9*DEG);else placeCam(cams.look,p,CAR.EX,CAR.EY,CAR.EH,S2/2+18*DEG,-12*DEG);
 renderer.setScissorTest(true);
 for(const el of ui.vs){const v=el.dataset.v,r=viewRect(el,cr);if(r.w<4||r.h<4)continue;const cam=cams[v];cam.aspect=r.w/r.h;cam.updateProjectionMatrix();
  if(v!=='look'){cam.projectionMatrix.elements[0]*=-1;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}
  car.visible=v!=='look';for(const mm of R3.mirrors)mm.visible=v==='look'||v==='main';const y=H-r.y-r.h;renderer.setViewport(r.x,y,r.w,r.h);renderer.setScissor(r.x,y,r.w,r.h);renderer.render(scene,cam)}
 renderer.setScissorTest(false);car.visible=true;for(const mm of R3.mirrors)mm.visible=true;
 frameLook();
}
/* the car's window frame drawn over the look view, with the pillar edge the step talks about */
let lookKey='';
function frameLook(){
 const el=ui.look,cam=R3&&R3.cams.look;if(!el||!cam||!D)return;const r=el.getBoundingClientRect(),w=r.width,h=r.height,C=D.C,key=[C.s,w|0,h|0,D.hints,D.k<=2&&!D.done].join(',');if(key===lookKey)return;lookKey=key;
 const e=at(D.p,CAR.EX,CAR.EY),sx=a=>{const d=C.s>0?D.p.h+Math.PI+a*DEG:D.p.h+Math.PI/2+a*DEG,v=P3(e.x+Math.cos(d)*10,e.y+Math.sin(d)*10,CAR.EH).project(cam);return v.z>1?(a>0?-9e3:9e3):(v.x+1)/2*w};
 const win=C.s>0?[[-40,C.A2-10,0.10,0.6],[C.A2,C.A2+20,0.16,0.58],[C.A2+28,C.A2+85,0.08,0.64]]:[[-70,C.A2,0.06,0.66],[C.A2+11,C.A2+46,0.1,0.62],[C.A2+52,C.A2+100,0.14,0.56]];
 let d=`M0 0H${w}V${h}H0Z`;
 for(const [a0,a1,t0,t1] of win){let x0=sx(a0),x1=sx(a1);if(x0>x1)[x0,x1]=[x1,x0];x0=Math.max(-2,x0);x1=Math.min(w+2,x1);if(x1-x0<2)continue;d+=`M${x0.toFixed(1)} ${(t0*h).toFixed(1)}H${x1.toFixed(1)}V${(t1*h).toFixed(1)}H${x0.toFixed(1)}Z`}
 const xe=sx(C.A2),cue=D.hints&&D.k<=2&&!D.done&&xe>0&&xe<w?`<line x1="${xe.toFixed(1)}" y1="${(0.04*h).toFixed(1)}" x2="${xe.toFixed(1)}" y2="${(0.7*h).toFixed(1)}" class="bx-edge"/>`:'';
 ui.frame.setAttribute('viewBox',`0 0 ${w.toFixed(1)} ${h.toFixed(1)}`);ui.frame.innerHTML=`<path d="${d}" fill-rule="evenodd" class="bx-in"/>${cue}`;
}
function loop(now){raf=requestAnimationFrame(loop);const dt=last?Math.min(0.05,(now-last)/1000):0;last=now;if(D&&!D.done&&D.mode!=='brief')advance(dt);draw(now/1000);tick()}
function advance(dt){const n=Math.max(1,Math.ceil(dt/0.005)),h=dt/n;for(let i=0;i<n&&D&&!D.done;i++)phys(h)}

/* ---------- interface ---------- */
let ui=null;
const IX='<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>';
const IRE='<svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.5H9" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
const IBULB='<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M8.5 14.5a6 6 0 1 1 7 0c-.6.5-1 1.2-1 2h-5c0-.8-.4-1.5-1-2z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" fill="none"/></svg>';
const ILOCK=d=>`<svg viewBox="0 0 24 24"><path d="${d>0?'M12 5 5 12l7 7M19 5l-7 7 7 7':'M12 5l7 7-7 7M5 5l7 7-7 7'}" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
const WHEEL='<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" stroke-width="7"/><circle cx="32" cy="32" r="7.5" fill="currentColor"/><path d="M8 29h17M39 29h17M32 39v21" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><rect x="28.5" y="2.5" width="7" height="9" rx="2" fill="#FFC42E"/></svg>';
const PLAY='<svg viewBox="0 0 24 24"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>';
const EYE='<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>';
function buildUI(){
 const el=document.createElement('div');el.className='drive bxd';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
 el.innerHTML=`<div class="dv-stage" dir="ltr"><canvas class="bx-cv"></canvas>
  <div class="bx-views"><div class="bxv" data-v="lm"><span></span></div><div class="bxv look" data-v="look"><svg class="bx-frame" preserveAspectRatio="none" aria-hidden="true"></svg><span></span></div><div class="bxv" data-v="rm"><span></span></div></div>
  <div class="dv-top"><button type="button" class="ib bx-x">${IX}</button><div class="dv-title" dir="auto"></div><button type="button" class="ib bx-re">${IRE}</button><button type="button" class="ib bx-hint">${IBULB}</button></div>
  <div class="bx-pill" dir="auto" hidden></div><div class="sim-toast" dir="auto" role="status" aria-live="assertive"></div><div class="nogl" dir="auto" hidden></div></div>
 <div class="dv-sheet"><ol class="sim-steps"></ol><div class="sim-cap" aria-live="polite"></div><div class="bx-side seg" role="group"></div>
  <div class="bx-ctl" dir="ltr"><button type="button" class="bx-full" data-steer="1">${ILOCK(1)}</button><div class="bx-wheel">${WHEEL}</div><button type="button" class="bx-full" data-steer="-1">${ILOCK(-1)}</button><button type="button" class="bx-rev"><b>R</b><span></span></button></div>
  <div class="sim-act"></div></div>`;
 document.body.appendChild(el);const q=s=>el.querySelector(s);
 ui={el,stage:q('.dv-stage'),cv:q('.bx-cv'),views:q('.bx-views'),vs:[...el.querySelectorAll('.bxv')],look:q('.bxv.look'),frame:q('.bx-frame'),title:q('.dv-title'),hint:q('.bx-hint'),re:q('.bx-re'),
  pill:q('.bx-pill'),toast:q('.sim-toast'),nogl:q('.nogl'),sheet:q('.dv-sheet'),steps:q('.sim-steps'),cap:q('.sim-cap'),sideSeg:q('.bx-side'),ctl:q('.bx-ctl'),wheel:q('.bx-wheel svg'),wheelBox:q('.bx-wheel'),
  full:[...el.querySelectorAll('.bx-full')],rev:q('.bx-rev'),act:q('.sim-act')};
 q('.bx-x').addEventListener('click',()=>{if(OD.Barrels.onExit)OD.Barrels.onExit();else OD.Barrels.close()});
 ui.re.addEventListener('click',()=>{if(cur.mode==='brief')return;newRun(cur.s,cur.mode);lookKey='';focusReset();renderSheet()});
 ui.hint.addEventListener('click',()=>{S.hints=!S.hints;saveS();if(D&&D.mode==='try')D.hints=S.hints;lookKey='';labels();toast(t(S.hints?'bx_hintsOn':'bx_hintsOff'),'info')});
 ui.sideSeg.addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;const s=+b.dataset.s;if(s===cur.s)return;newRun(s,'brief');lookKey='';focusReset();renderSheet()});
 ui.act.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='watch'||a==='try'){newRun(cur.s,a);lookKey='';focusReset();renderSheet()}
  else if(a==='other'){newRun(-cur.s,'try');lookKey='';focusReset();renderSheet()}
  else if(a==='again'){newRun(cur.s,D&&D.mode==='watch'?'watch':'try');lookKey='';focusReset();renderSheet()}});
 for(const b of ui.full)b.addEventListener('click',()=>{if(!D||D.mode!=='try'||D.done)return;const s=+b.dataset.steer;D.dT=Math.abs(D.dT-s*CAR.DMAX)<1e-3?0:s*CAR.DMAX});
 /* the wheel: drag sideways to steer, tap to straighten */
 let drag=null;
 ui.wheelBox.addEventListener('pointerdown',e=>{if(!D||D.mode!=='try'||D.done)return;drag={x:e.clientX,d:D.dT,moved:false};try{ui.wheelBox.setPointerCapture(e.pointerId)}catch(_){}});
 ui.wheelBox.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>4)drag.moved=true;D.dT=Math.max(-CAR.DMAX,Math.min(CAR.DMAX,drag.d-dx/110*CAR.DMAX))});
 const up=()=>{if(drag&&!drag.moved&&D)D.dT=0;drag=null};ui.wheelBox.addEventListener('pointerup',up);ui.wheelBox.addEventListener('pointercancel',()=>{drag=null});
 /* reverse: hold */
 const on=e=>{if(!D||D.mode!=='try'||D.done)return;e.preventDefault();D.rev=true;try{ui.rev.setPointerCapture(e.pointerId)}catch(_){}},off=()=>{if(D&&D.mode==='try')D.rev=false};
 ui.rev.addEventListener('pointerdown',on);ui.rev.addEventListener('pointerup',off);ui.rev.addEventListener('pointercancel',off);ui.rev.addEventListener('lostpointercapture',off);
 ui.rev.addEventListener('contextmenu',e=>e.preventDefault());
 document.addEventListener('keydown',e=>{if(!isOpen()||!D||D.mode!=='try'||D.done)return;
  if(e.key==='ArrowDown'||e.key===' '){D.rev=true;e.preventDefault()}else if(e.key==='ArrowLeft'){D.dT=CAR.DMAX;e.preventDefault()}else if(e.key==='ArrowRight'){D.dT=-CAR.DMAX;e.preventDefault()}else if(e.key==='ArrowUp'){D.dT=0;e.preventDefault()}});
 document.addEventListener('keyup',e=>{if(D&&(e.key==='ArrowDown'||e.key===' '))D.rev=false});
}
function toast(msg,kind){const el=ui.toast;el.textContent=msg;el.className='sim-toast show'+(kind?' '+kind:'');clearTimeout(el._t);el._t=setTimeout(()=>{el.className='sim-toast'+(kind?' '+kind:'')},2300)}
function labels(){
 const [lm,lk,rm]=ui.vs.map(v=>v.querySelector('span'));lm.textContent=t('bx_vLm');rm.textContent=t('bx_vRm');lk.textContent=t(cur.s>0?'bx_vBack':'bx_vWin');
 ui.title.textContent=t('bx_title')+': '+t(cur.s>0?'bx_R':'bx_L');
 ui.hint.setAttribute('aria-pressed',String(S.hints));ui.hint.setAttribute('aria-label',t('bx_hints'));ui.re.setAttribute('aria-label',t('replay'));
 ui.el.querySelector('.bx-x').setAttribute('aria-label',t('sg_close'));
 ui.full[0].setAttribute('aria-label',t('bx_lockL'));ui.full[1].setAttribute('aria-label',t('bx_lockR'));ui.wheelBox.setAttribute('aria-label',t('bx_wheel'));ui.wheelBox.setAttribute('title',t('bx_wheel'));
 ui.rev.querySelector('span').textContent=t('bx_rev');ui.sheet.setAttribute('dir',OD.lang==='ar'?'rtl':'ltr');
}
const stepKey=k=>'bx_'+(cur.s>0?'R':'L')+k;
function renderSheet(){
 if(!ui)return;labels();const sh=ui.sheet,mode=D?D.mode:'brief',st=D&&D.done?'res':mode==='brief'?'brief':'run';
 sh.className='dv-sheet s-'+st;ui.sideSeg.hidden=st!=='brief';ui.ctl.hidden=st!=='run';ui.ctl.classList.toggle('auto',mode==='watch');
 ui.re.hidden=st==='brief';ui.hint.hidden=mode==='watch';
 ui.sideSeg.innerHTML=[1,-1].map(s=>{const o=(OD.Store&&OD.Store.d.bx||{})[s>0?'R':'L']||{};return `<button type="button" data-s="${s}" aria-pressed="${cur.s===s}">${t(s>0?'bx_R':'bx_L')}${o.pass?' ✓':''}</button>`}).join('');
 ui.steps.innerHTML='';ui.cap.innerHTML='';ui.act.innerHTML='';ui.pill.hidden=true;
 if(st==='brief'){
  const src=OD.C&&OD.C.src||{},a=id=>src[id]?`<a href="${src[id].url}" target="_blank" rel="noopener">${OD.L(src[id])}</a>`:'';
  ui.cap.innerHTML=`<p class="brief">${t('bx_brief')}</p><p class="rule">${t('bx_rule')}</p><p class="bx-src">${t('bx_src')} ${a('ahR')}${OD.lang==='ar'?'، ':', '}${a('ahL')}</p>`;
  ui.act.innerHTML=`<button type="button" class="btn ghost" data-a="watch">${EYE}<span>${t('watch')}</span></button><button type="button" class="btn go" data-a="try">${PLAY}<span>${t('tryIt')}</span></button>`;
 }else if(st==='run'){
  if(mode==='watch')ui.act.innerHTML=`<button type="button" class="btn go" data-a="try">${PLAY}<span>${t('tryIt')}</span></button>`;
  stepsUI(true);
 }else{
  const r=D.res,ok=r.pass;let h,p;
  if(r.watch){h=t('bx_watched');p=t('bx_watched_s')}
  else if(ok){h=t('bx_pass');p=t('bx_pass_s')+(D.hints?' '+t('bx_withHints'):'')}
  else{h=t(r.kind==='hit'?'bx_hit':r.kind==='far'?'bx_far':'bx_out');p=t(r.kind==='hit'?'bx_hit_s':'bx_fix')}
  ui.cap.innerHTML=`<div class="res ${ok?'ok':'bad'}">${h}</div><p class="bx-rp">${p}</p>`;
  ui.act.innerHTML=r.watch?`<button type="button" class="btn ghost" data-a="again">${t('replay')}</button><button type="button" class="btn go" data-a="try">${PLAY}<span>${t('tryIt')}</span></button>`
   :ok?`<button type="button" class="btn ghost" data-a="again">${t('again')}</button><button type="button" class="btn primary" data-a="other">${t('bx_other')}</button>`
   :`<button type="button" class="btn ghost" data-a="watch">${t('watch')}</button><button type="button" class="btn primary" data-a="again">${t('again')}</button>`;
 }
 if(st!=='run')ui.cap.scrollTop=0;
}
let shownK=0,shownPill='',shownNote=0;
function stepsUI(force){
 if(!D)return;const k=D.k;if(!force&&k===shownK)return;shownK=k;
 ui.steps.innerHTML=[1,2,3,4,5,6].map(i=>i===k?`<li class="now"><b>${i}/6</b></li>`:`<li class="${i<k?'done':''}"></li>`).join('');
 ui.cap.textContent=D.hints?t(stepKey(k)):t('bx_goal');
}
function tick(){
 if(!ui||!D)return;
 ui.wheel.style.transform=`rotate(${(-D.d/DEG*CAR.RATIO).toFixed(1)}deg)`;
 ui.full[0].setAttribute('aria-pressed',String(D.dT>CAR.DMAX*0.95));ui.full[1].setAttribute('aria-pressed',String(D.dT<-CAR.DMAX*0.95));
 ui.rev.classList.toggle('on',!!D.rev&&!D.done);
 if(D.mode==='brief'||D.done){if(!ui.pill.hidden)ui.pill.hidden=true;return}
 stepsUI(false);
 const pk=D.mode==='watch'?'':pillNow();
 if(pk!==shownPill){shownPill=pk;ui.pill.hidden=!pk;if(pk){ui.pill.textContent=t(pk);ui.pill.className='bx-pill'+(pk==='now_close'?' warn':'');void ui.pill.offsetWidth;ui.pill.classList.add('pop')}}
 if(D.note&&D.noteT!==shownNote){shownNote=D.noteT;toast(t(D.note),'info')}
}
function focusReset(){if(D){const c=centre(D.p);focus.x=c.x-1.5*D.C.s;focus.y=c.y-1.2}}

/* ---------- open and close ---------- */
function isOpen(){return !!(ui&&!ui.el.hidden)}
function open(){
 if(!ui)buildUI();
 if(!isOpen()){ui.el.hidden=false;document.documentElement.classList.add('drive-open');
  if(!R3&&window.THREE)R3=build3D(ui.cv);ui.nogl.hidden=!!R3;if(!R3)ui.nogl.textContent=t('webglFail');
  newRun(cur.s||1,'brief');lookKey='';shownK=0;shownPill='';focusReset();renderSheet();last=0;if(!raf)raf=requestAnimationFrame(loop)}
}
function close(){
 if(!ui||ui.el.hidden)return;ui.el.hidden=true;document.documentElement.classList.remove('drive-open');
 if(raf)cancelAnimationFrame(raf);raf=0;dispose3D();if(D)D.rev=false;
 /* a canvas whose WebGL context was released cannot make a new one: next time, start from a fresh canvas */
 const nc=document.createElement('canvas');nc.className='bx-cv';ui.cv.replaceWith(nc);ui.cv=nc;
}
OD.Barrels={open,close,isOpen,onExit:null,onResult:null,
 relabel(){if(isOpen()){lookKey='';renderSheet()}},
 /* test hooks */
 _debug:()=>({D,Y,SIDES,CAR,IDEAL}),
 _start(s,mode){newRun(s,mode);lookKey='';focusReset();renderSheet()},
 _input(o){if(!D)return;if(o.rev!=null)D.rev=!!o.rev;if(o.steer!=null)D.dT=o.steer*CAR.DMAX},
 _advance(sec){if(!D)return;const n=Math.ceil(sec/0.005);for(let i=0;i<n&&!D.done;i++)phys(0.005);tick()},
 _contact:p=>contact(p),
 _shot(o){SHOT=o||null;if(ui)ui.el.classList.toggle('shot',!!o);if(o&&D){const c=centre(D.p);focus.x=c.x+(o.dx||0);focus.y=c.y+(o.dy||0)}},_cue:()=>D?{a:D.C.s>0?aRight(D.p,D.C.B1):aBehindL(D.p,D.C.B2),A2:D.C.A2,k:D.k,pill:pillNow()}:null
};
})();
