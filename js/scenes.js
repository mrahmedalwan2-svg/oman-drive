/* Small animated diagrams for the lessons (SVG). One clock drives every scene that is on screen. */
(function(){
'use strict';
const OD=window.OD=window.OD||{};
const RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const lerp=(a,b,f)=>a+(b-a)*f,ease=f=>f<.5?2*f*f:1-(2-2*f)*(2-2*f)/2,inv=f=>f<.5?Math.sqrt(f/2):1-Math.sqrt((1-f)/2);
const C={sand:'#F1DCAB',sand2:'#E4CC95',asph:'#3C434C',lot:'#5A636E',line:'#F6F6F2',yel:'#F5BA0B',grass:'#7FB05A',curb:'#E3DCCB',ok:'#18A957',bad:'#E5303E',amb:'#FFB020',glass:'#18222D',sky:'#BFE0F7',rope:'#FF8A1F'};
const COLS={w:'#F4F4F1',b:'#2E6FE8',d:'#2B3038',r:'#C8323E',s:'#C5CAD1'};
const LX=127,RX=193;let U=0;

/* ---------- timing helpers ---------- */
function kv(k,t,lin){if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<=k[i][0]){const a=k[i-1],b=k[i],f=(t-a[0])/((b[0]-a[0])||1);return lerp(a[1],b[1],lin?f:ease(f))}return k[k.length-1][1]}
const inWin=(w,t)=>{for(let i=0;i<w.length;i++)if(t>=w[i][0]&&t<w[i][1])return true;return false};
function mkPath(pts){const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return {pts,L,len:L[L.length-1]}}
function at(P,d){d=d<0?0:d>P.len?P.len:d;let i=1;while(i<P.L.length-1&&P.L[i]<d)i++;const a=P.pts[i-1],b=P.pts[i],f=(d-P.L[i-1])/((P.L[i]-P.L[i-1])||1);return [lerp(a[0],b[0],f),lerp(a[1],b[1],f)]}

/* ---------- drawing helpers ---------- */
const defs=()=>`<pattern id="st${U}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#fbfbf8"/><rect width="4" height="8" fill="#A01D36"/></pattern><pattern id="hz${U}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#FFB020" fill-opacity=".28"/><rect width="3" height="7" fill="#FFB020"/></pattern>`;
/* a car seen from above, nose up. "under" is drawn below the body and "over" above it; both move with the car */
function car(cls,kind,under,over){
 const fill=kind==='me'?`url(#st${U})`:COLS[kind];
 return `<g class="${cls} car">${under||''}<rect x="-13" y="-20" width="26" height="46" rx="8" opacity=".2"/>
<rect x="-12" y="-22" width="24" height="44" rx="7" fill="${fill}" stroke="#1b1f24" stroke-opacity=".5" stroke-width="1"/>
<path d="M-9 -8Q0 -13 9 -8L8 0H-8Z" fill="${C.glass}"/><rect x="-8" y="10" width="16" height="6" rx="2" fill="${C.glass}"/>
${kind==='me'?'<rect x="-6" y="2" width="12" height="6" rx="1.5" fill="#fff" stroke="#A01D36" stroke-width="1.3"/>':''}
<rect x="-10.5" y="-22" width="5" height="2.6" rx="1" fill="#FFF3C4"/><rect x="5.5" y="-22" width="5" height="2.6" rx="1" fill="#FFF3C4"/>
<rect class="tl" x="-10.5" y="19.6" width="5" height="2.6" rx="1"/><rect class="tl" x="5.5" y="19.6" width="5" height="2.6" rx="1"/>
<circle class="bk l" cx="-12" cy="-18" r="3.6"/><circle class="bk l" cx="-12" cy="18" r="3.6"/><circle class="bk r" cx="12" cy="-18" r="3.6"/><circle class="bk r" cx="12" cy="18" r="3.6"/>${over||''}</g>`}
const badge=(cls,x,y,ok)=>`<g class="${cls}" transform="translate(${x} ${y})"><circle r="16" fill="${ok?C.ok:C.bad}" stroke="#fff" stroke-width="3"/><path d="${ok?'M-7 0l5 5 9-10':'M-6 -6 6 6M6 -6-6 6'}" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const RING=`<g class="fx f-ring"><circle class="pulse" r="31" fill="none" stroke="${C.amb}" stroke-width="3.5"/></g>`;
const GZ={rear:`<path class="fx g-rear" d="M-6 20L-30 118Q0 130 30 118L6 20Z" fill="#FFE27A" fill-opacity=".55"/>`,
 rl:`<path class="fx g-rl" d="M-12 8L-92 92Q-78 118 -44 116Z" fill="#FFE27A" fill-opacity=".6"/>`,
 l:`<path class="fx g-l" d="M-12 -2L-86 -6Q-92 30 -78 58Z" fill="#FFE27A" fill-opacity=".6"/>`};
/* a two-lane road seen from above; the dashes and the roadside scroll so the cars look as if they are moving */
function road(tint){
 let g=`<rect width="320" height="280" fill="${C.sand}"/><g class="scr-b">`;
 for(let y=-140;y<430;y+=140)g+=`<ellipse cx="46" cy="${y}" rx="20" ry="12" fill="${C.sand2}"/><ellipse cx="282" cy="${y+70}" rx="24" ry="13" fill="${C.sand2}"/><circle cx="70" cy="${y+50}" r="5" fill="#7FA35C"/><circle cx="258" cy="${y+116}" r="6" fill="#7FA35C"/>`;
 g+=`</g><rect x="88" width="144" height="280" fill="${C.asph}"/>`;
 if(tint)g+=`<rect x="${tint[0]-31}" width="62" height="280" fill="${tint[1]}" opacity=".22"/>`;
 g+=`<rect x="94" width="3.5" height="280" fill="${C.yel}"/><rect x="222.5" width="3.5" height="280" fill="${C.yel}"/><g class="scr-a">`;
 for(let y=-44;y<330;y+=44)g+=`<rect x="158.2" y="${y}" width="3.6" height="24" rx="1.8" fill="${C.line}"/>`;
 return g+'</g>'}
const SCR=v=>[{c:'scr-a',v,period:44},{c:'scr-b',v,period:140}];
function lot(){let g=`<rect width="320" height="280" fill="${C.lot}"/><g stroke="#fff" stroke-opacity=".4" stroke-width="2.5">`;for(let x=28;x<320;x+=66)g+=`<path d="M${x} 0V64"/>`;return g+'<path d="M0 64H320" stroke-opacity=".25"/></g>'}
/* the view from the driver's seat: bonnet, dashboard, and lines on the ground that run to the vanishing point */
function dview(o){
 const VX=160,VY=112,HY=204;
 const ln=(x,col,w,dash,cls)=>{const x2=VX+(x-VX)*((280-VY)/(HY-VY));return `<path ${cls?`class="${cls}" `:''}d="M${VX} ${VY}L${x2.toFixed(1)} 280" stroke="${col}" stroke-width="${w}"${dash?` stroke-dasharray="${dash}"`:''} stroke-linecap="round"/>`};
 let g=`<rect width="320" height="280" fill="${C.sky}"/><path d="M0 ${VY}L36 94 78 104 128 86 176 101 228 89 286 103 320 95V${VY}Z" fill="#C7A98B"/><rect y="${VY}" width="320" height="170" fill="${o.road?C.sand:C.lot}"/>`;
 if(o.road)g+=`<path d="M${VX} ${VY}L-170 280H560Z" fill="${C.asph}"/>`+ln(124,C.line,4,'16 14','flow')+ln(232,C.yel,4.5);
 if(o.ropeR)g+=ln(209,C.rope,5.5);if(o.ropeL)g+=ln(142,C.rope,5.5);
 g+=`<path d="M-10 212Q150 192 330 208V280H-10Z" fill="#F3F3EE" stroke="#B9BDB8" stroke-width="2"/><path d="M-10 250Q160 232 330 250V280H-10Z" fill="#1A2029"/><path d="M96 284a64 64 0 0 1 128 0" fill="none" stroke="#0D1115" stroke-width="13"/>
<path d="M0 0H22L52 208H0Z" fill="#1A2029"/><rect width="320" height="12" fill="#1A2029"/><rect x="134" y="12" width="52" height="16" rx="5" fill="#0D1115"/>`;
 const dot=(cls,x,y,on)=>`<g class="${on?'':'fx '}${cls}"><circle class="pulse" cx="${x}" cy="${y}" r="9" fill="${C.yel}" stroke="#1b1f24" stroke-width="1.6"/></g>`;
 if(o.dotL)g+=dot('f-dl',142,203,o.dotL===2);if(o.dotR)g+=dot('f-dr',209,201,o.dotR===2);
 return g}
function rainLines(){let g='';for(let i=0;i<26;i++)g+=`<path d="M${(i*53)%350-10} ${(i*37)%320-30}l-4 13"/>`;return g}
/* two-second (or four-second) rule: a roadside post passes the car in front, then reaches you */
function gap(v,yl,ym,n,rain){
 const t1=(yl+10)/v,tEnd=t1+n,dur=tEnd+2.2,at=[[0,''],[t1,'0']];for(let i=1;i<=n;i++)at.push([t1+i,String(i)]);
 const post=`<g class="a-post"><rect x="-2.5" y="-2.5" width="5" height="5" fill="#59626D"/><circle r="10" fill="#fff" stroke="${C.bad}" stroke-width="3.5"/></g>`;
 const rn=rain?`<rect width="320" height="280" fill="#3A6EA5" opacity=".2"/><g class="rain" stroke="#DCEBFA" stroke-width="2" stroke-linecap="round" opacity=".75">${rainLines()}</g>`:'';
 return {dur,html:road()+post+car('a-lead','w')+car('a-me','me')+rn+`<g transform="translate(52 132)"><circle r="28" fill="#161C24" stroke="#fff" stroke-width="2.5"/><text class="t-cnt" y="12" text-anchor="middle" font-size="34" fill="#fff"></text></g>`+badge('fx f-ok',52,196,true),
  actors:[{c:'a-post',x:[[0,256]],y:[[0,-10],[dur,-10+v*dur]],lin:true},{c:'a-lead',x:[[0,RX]],y:[[0,yl]]},{c:'a-me',x:[[0,RX]],y:[[0,ym]]}],
  txt:[{c:'t-cnt',at}],fx:[{c:'f-ok',on:[[tEnd+.1,dur]]}],scroll:SCR(v),still:tEnd+.5}}

/* ---------- the scenes ---------- */
const DEF={
 ctr(){const ar=(a,b)=>`<path class="pulse" d="M${a} 170H${b}M${a+5} 165l-5 5 5 5M${b-5} 165l5 5-5 5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  return {dur:4,html:road([RX,C.ok])+ar(164,177)+ar(209,221)+car('a-me','me'),actors:[{c:'a-me',x:[[0,RX]],y:[[0,170]]}],scroll:SCR(90),still:1}},
 drift(){return {dur:6.4,html:road()+`<rect class="fx f-edge" x="220" width="8" height="280" fill="${C.bad}"/>`+car('a-me','me')+badge('fx f-no',264,150,false)+badge('fx f-ok',264,150,true),
  actors:[{c:'a-me',x:[[0,RX],[1.2,RX],[2.6,210],[3.7,210],[4.9,RX],[6.4,RX]],y:[[0,170]],r:[[1.2,0],[1.9,7],[2.6,0],[3.7,0],[4.3,-7],[4.9,0]]}],
  fx:[{c:'f-edge',on:[[2.3,4]]},{c:'f-no',on:[[2.3,4]]},{c:'f-ok',on:[[5,6.4]]}],scroll:SCR(90),still:3}},
 far(){const near=`<g class="fx f-near"><path d="M0 -26V-56" stroke="${C.bad}" stroke-width="3.2" stroke-dasharray="1 7" stroke-linecap="round"/><circle cy="-64" r="7" fill="none" stroke="${C.bad}" stroke-width="3.2"/></g>`,
   far=`<g class="fx f-far"><path d="M0 -26V-150" stroke="${C.ok}" stroke-width="3.2" stroke-dasharray="1 7" stroke-linecap="round"/><circle cy="-158" r="8" fill="none" stroke="${C.ok}" stroke-width="3.2"/><circle cy="-158" r="2.6" fill="${C.ok}"/></g>`;
  return {dur:7.4,html:road()+car('a-me','me',near+far)+badge('fx f-no',264,130,false)+badge('fx f-ok',264,60,true),
  actors:[{c:'a-me',x:[[0,RX],[.6,186],[1.2,200],[1.8,187],[2.4,199],[3,RX],[7.4,RX]],y:[[0,188]],r:[[0,0],[.3,-5],[.9,5],[1.5,-5],[2.1,5],[2.7,-3],[3,0]]}],
  fx:[{c:'f-near',on:[[0,3.1]]},{c:'f-no',on:[[.3,3.1]]},{c:'f-far',on:[[3.5,7.4]]},{c:'f-ok',on:[[3.9,7.4]]}],scroll:SCR(90),still:5}},
 hands(){return {dur:4,html:`<rect width="320" height="280" fill="#27303A"/><path d="M0 226Q160 176 320 226V280H0Z" fill="#1A2029"/>
<g class="a-wh"><circle r="80" fill="none" stroke="#0D1115" stroke-width="22"/><circle r="80" fill="none" stroke="#46525F" stroke-width="2.5"/><path d="M-72 0H-22M22 0H72M0 22V72" stroke="#0D1115" stroke-width="18" stroke-linecap="round"/><circle r="24" fill="#0D1115"/><circle r="9" fill="#46525F"/>
<circle cx="-80" r="18" fill="#E2B083" stroke="#B98258" stroke-width="2.5"/><circle cx="80" r="18" fill="#E2B083" stroke="#B98258" stroke-width="2.5"/></g>
<g font-size="26" fill="#fff" text-anchor="middle"><circle cx="32" cy="132" r="21" fill="${C.ok}"/><text x="32" y="141">9</text><circle cx="288" cy="132" r="21" fill="${C.ok}"/><text x="288" y="141">3</text></g>`,
  actors:[{c:'a-wh',x:[[0,160]],y:[[0,132]],r:[[0,0],[1,-11],[2,0],[3,11],[4,0]]}],still:0}},
 ref1(){return {dur:5,html:lot()+`<path class="dr f-rope" d="M196 86V262" stroke="${C.rope}" stroke-width="5.5" stroke-linecap="round"/>`+car('a-me','me'),actors:[{c:'a-me',x:[[0,140]],y:[[0,226]]}],fx:[{c:'f-rope',on:[[.5,5]]}],still:3}},
 ref2(){const wh=`<g class="fx f-wh"><circle class="pulse" cx="11" cy="-13" r="5.5" fill="${C.yel}" stroke="#1b1f24" stroke-width="1.2"/><circle class="pulse" cx="11" cy="14" r="5.5" fill="${C.yel}" stroke="#1b1f24" stroke-width="1.2"/></g>`;
  return {dur:5.4,html:lot()+`<path d="M196 86V262" stroke="${C.rope}" stroke-width="5.5" stroke-linecap="round"/>`+car('a-me','me','',wh)+badge('fx f-ok',246,170,true),
  actors:[{c:'a-me',x:[[0,185]],y:[[0,310],[3,172],[5.4,172]],s:1}],fx:[{c:'f-wh',on:[[3.1,5.4]]},{c:'f-ok',on:[[3.3,5.4]]}],still:4}},
 ref3(){return {dur:4,html:dview({ropeR:1,dotR:1}),fx:[{c:'f-dr',on:[[.8,4]]}],still:2}},
 ref4(){return {dur:4,html:dview({ropeL:1,dotL:1,dotR:2}),fx:[{c:'f-dl',on:[[.8,4]]}],still:2}},
 ref5(){return {dur:4,html:dview({road:1,dotL:2,dotR:2})+badge('',272,62,true),still:1}},
 keepR(){return {dur:4,html:road([RX,C.ok])+car('a-me','me')+badge('',264,176,true),actors:[{c:'a-me',x:[[0,RX]],y:[[0,176]]}],scroll:SCR(90),still:1}},
 overtake(){return {dur:7,html:road()+car('a-me','me')+car('a-b','b'),actors:[{c:'a-me',x:[[0,RX]],y:[[0,160]]},
   {c:'a-b',x:[[0,RX],[.9,RX],[2,LX],[4.3,LX],[5.4,RX],[7,RX]],y:[[0,330],[7,-70]],r:[[.9,0],[1.45,-13],[2,0],[4.3,0],[4.85,13],[5.4,0]],bl:[[.4,2.1,'l'],[4,5.5,'r']],lin:'y'}],scroll:SCR(90),still:3.2}},
 flash(){const beam=`<path class="fx f-fl" d="M-10 -22L-20 -72H20L10 -22Z" fill="#FFF7B0" fill-opacity=".9"/>`;
  return {dur:8,html:road()+car('a-me','me')+car('a-c','d',beam),actors:[
   {c:'a-me',x:[[0,LX],[2.8,LX],[4.4,RX],[8,RX]],y:[[0,140]],r:[[2.8,0],[3.6,13],[4.4,0]],bl:[[1.8,4.8,'r']]},
   {c:'a-c',x:[[0,LX]],y:[[0,330],[1.2,214],[4.4,214],[7.4,-70]]}],
  fx:[{c:'f-fl',on:[[1.3,1.55],[1.8,2.05],[2.3,2.55]]}],scroll:SCR(90),still:2}},
 lc1(){return {dur:5,html:road()+car('a-d','s','',RING)+car('a-me','me',GZ.rear+GZ.rl),actors:[{c:'a-me',x:[[0,RX]],y:[[0,140]]},{c:'a-d',x:[[0,LX]],y:[[0,262],[5,244]],lin:true}],
   fx:[{c:'g-rear',on:[[.4,1.9]]},{c:'g-rl',on:[[2.3,4.7]]},{c:'f-ring',on:[[2.6,4.7]]}],scroll:SCR(90),still:3.2}},
 lc2(){const zone=`<path d="M-14 2L-80 2L-80 62L-14 42Z" fill="url(#hz${U})"/>`;
   return {dur:5,html:road()+car('a-me','me',zone+GZ.l)+car('a-d','s','',RING),actors:[{c:'a-me',x:[[0,RX]],y:[[0,140]]},{c:'a-d',x:[[0,LX]],y:[[0,178]]}],
   fx:[{c:'g-l',on:[[1,3.8]]},{c:'f-ring',on:[[1.3,3.8]]}],scroll:SCR(90),still:2}},
 lc3(){return {dur:4.2,html:road()+car('a-me','me')+car('a-d','s'),actors:[{c:'a-me',x:[[0,RX]],y:[[0,140]],bl:[[0,4.2,'l']]},{c:'a-d',x:[[0,LX]],y:[[0,178],[4.2,-70]],lin:true}],scroll:SCR(90),still:1}},
 lc4(){return {dur:6,html:road()+car('a-me','me'),actors:[{c:'a-me',x:[[0,RX],[1.4,RX],[4.4,LX],[6,LX]],y:[[0,150]],r:[[1.4,0],[2.9,-8],[4.4,0]],bl:[[0,5.2,'l']]}],scroll:SCR(90),still:3}},
 lc5(){return {dur:4,html:road([LX,C.ok])+car('a-me','me')+badge('fx f-ok',58,150,true),actors:[{c:'a-me',x:[[0,LX]],y:[[0,150]],bl:[[0,1.3,'l']]}],fx:[{c:'f-ok',on:[[1.6,4]]}],scroll:SCR(90),still:3}},
 gap2(){return gap(67.5,70,205,2,false)},
 gap4(){return gap(47.5,40,230,4,true)},
 tyres(){
  const side=(cls,col,learner)=>`<g class="${cls}"><ellipse cy="192" rx="54" ry="5" opacity=".22"/><g transform="scale(-1 1)"><path d="M-50 176V160Q-50 152 -40 150L-22 148L-12 130Q-9 126 -3 126H22Q28 126 31 131L40 149L46 151Q50 153 50 160V176Z" fill="${col}" stroke="#1b1f24" stroke-opacity=".5" stroke-width="1.2"/><path d="M-17 147L-9 132H6V147ZM10 132H22L30 147H10Z" fill="${C.glass}"/></g><circle cx="-28" cy="178" r="13" fill="#15181B"/><circle cx="-28" cy="178" r="5" fill="#9AA3AD"/><circle cx="28" cy="178" r="13" fill="#15181B"/><circle cx="28" cy="178" r="5" fill="#9AA3AD"/>${learner?'<rect x="-12" y="117" width="18" height="9" rx="2" fill="#fff" stroke="#A01D36" stroke-width="1.5"/>':''}</g>`;
  return {dur:5.6,html:`<rect width="320" height="280" fill="${C.sky}"/><path d="M0 150L40 128 86 140 140 118 190 136 246 122 300 138 320 130V192H0Z" fill="#D8BE9C"/><rect y="191" width="320" height="89" fill="${C.asph}"/><path d="M0 240H320" stroke="${C.line}" stroke-width="3.5" stroke-dasharray="24 20"/>`
   +side('a-lead',COLS.w,false)+side('a-me',`url(#st${U})`,true)+`<g class="fx f-sight"><path d="M50 138L221 191" stroke="${C.ok}" stroke-width="3.2" stroke-dasharray="1 7" stroke-linecap="round"/><circle class="pulse" cx="226" cy="188" r="9" fill="none" stroke="${C.ok}" stroke-width="3.2"/></g>`+badge('fx f-ok',150,74,true),
   actors:[{c:'a-lead',x:[[0,258]],y:[[0,0]]},{c:'a-me',x:[[0,-70],[2.6,44],[5.6,44]],y:[[0,0]]}],fx:[{c:'f-sight',on:[[2.8,5.6]]},{c:'f-ok',on:[[3,5.6]]}],still:4}},
 /* the roundabout from above: the learner car takes exit k, giving way and signalling as it should */
 rb(k){k=Math.min(4,Math.max(1,+k||2));
  const D=Math.PI/180,S=4.1,X=x=>160+x*S,Y=y=>160-y*S,armP=(th,tt,s)=>{const a=th*D;return [Math.cos(a)*tt-Math.sin(a)*s,Math.sin(a)*tt+Math.cos(a)*s]},ringP=(r,d)=>[r*Math.cos(d*D),r*Math.sin(d*D)],px=p=>[X(p[0]),Y(p[1])],pl=pts=>pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join('');
  const RC=['#1f8f4e','#1f4fa3','#d98a00','#a31f34'];
  let g=`<rect width="320" height="320" fill="${C.sand}"/>`;
  for(const th of [0,90,180,270])g+=`<path d="${pl([armP(th,45,-9),armP(th,45,9),armP(th,18,9),armP(th,18,-9)])}Z" fill="${C.asph}"/>`;
  g+=`<circle cx="160" cy="160" r="${22*S}" fill="${C.asph}"/><circle cx="160" cy="160" r="${13.2*S}" fill="${C.grass}" stroke="${C.curb}" stroke-width="3"/><circle cx="160" cy="160" r="${18*S}" fill="none" stroke="${C.line}" stroke-width="1.3" stroke-dasharray="6 7"/><circle cx="160" cy="160" r="13" fill="#C9A227"/><circle cx="160" cy="160" r="6" fill="#E3C04A"/>`;
  for(const th of [0,90,180,270])g+=`<path d="${pl([armP(th,23.6,1.4),armP(th,45,1.4),armP(th,45,-1.4),armP(th,23.6,-1.4)])}Z" fill="${C.curb}"/><path d="${pl([armP(th,23.6,5),armP(th,45,5)])}" stroke="${C.line}" stroke-width="1.3"/><path d="${pl([armP(th,26,-5),armP(th,45,-5)])}" stroke="${C.line}" stroke-width="1.3" stroke-dasharray="5 6"/><path d="${pl([armP(th,23.6,1.8),armP(th,23.6,8.6)])}" stroke="${C.line}" stroke-width="2.2" stroke-dasharray="3 2.4"/>`;
  const lane=k<=2?'R':'L',r=lane==='R'?20:16,s=lane==='R'?6.8:3.2,x=270+90*k,a0=270+(lane==='R'?27:21),a1=x-(lane==='R'?40:38),pts=[armP(270,41,s),armP(270,24.2,s)];let iSig=-1;
  for(let a=a0;a<a1;a+=3){if(iSig<0&&a>=x-80)iSig=pts.length;pts.push(ringP(r,a))}pts.push(ringP(r,a1),armP(x,24.6,-s),armP(x,41,-s));
  const P=mkPath(pts.map(px)),fGW=P.L[1]/P.len,fSig=iSig<0?fGW:P.L[iSig]/P.len,T=5.4+k*1.5,tA=2.1,tGo=3.4,tOf=f=>tGo+inv((f-fGW)/(1-fGW))*(T-tGo),tS=k===1?0:tOf(fSig);
  const bl=k===1?[[0,T-.25,'r']]:k===2?[[tS,T-.25,'r']]:[[0,tS,'l'],[tS,T-.25,'r']];
  const o=[];for(let a=196;a<320;a+=3)o.push(ringP(20,a));o.push(ringP(20,320),armP(360,24.6,-6.8),armP(360,46,-6.8));
  g+=`<path d="${pl(pts)}" fill="none" stroke="${RC[k-1]}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity=".5"/>`;
  for(let j=1;j<=4;j++){const p=armP(270+90*j,34,-13),me=j===k;g+=`<g opacity="${me?1:.5}"><circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="${me?13:10}" fill="${RC[j-1]}" stroke="#fff" stroke-width="${me?2.5:0}"/><text x="${X(p[0]).toFixed(1)}" y="${(Y(p[1])+(me?5.5:4.5)).toFixed(1)}" text-anchor="middle" font-size="${me?16:13}" fill="#fff">${j}</text></g>`}
  return {vb:'0 0 320 320',dur:T+.8,html:g+car('a-o','w')+car('a-me','me'),actors:[{c:'a-o',path:o.map(px),prog:[[0,0],[5.2,1]],lin:true,s:.6},{c:'a-me',path:P.pts,prog:[[0,0],[tA,fGW],[tGo,fGW],[T,1]],bl,s:.6}],still:tGo+1.2}}
};

/* ---------- the player ---------- */
const live=new Set(),byEl=new WeakMap();let raf=0,io=null;
if(window.IntersectionObserver)io=new IntersectionObserver(es=>{for(const e of es){const i=byEl.get(e.target);if(i)i.vis=e.isIntersecting}start()},{rootMargin:'40px'});
function draw(i,t){
 for(const o of i.A){const a=o.a;let x,y,r=0;
  if(o.P){const d=kv(a.prog,t,a.lin===true)*o.P.len,p=at(o.P,d),q1=at(o.P,d+2.5),q0=at(o.P,d-2.5);x=p[0];y=p[1];r=Math.atan2(q1[1]-q0[1],q1[0]-q0[0])*57.29578+90}
  else{x=kv(a.x,t,a.lin===true||a.lin==='x');y=kv(a.y,t,a.lin===true||a.lin==='y');if(a.r)r=kv(a.r,t)}
  o.el.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)})${a.s?` scale(${a.s})`:''}`);
  if(o.bk){let side=null;if(a.bl)for(const w of a.bl)if(t>=w[0]&&t<w[1])side=w[2];const on=!!side&&(RM||(i.abs*1.7)%1<.55);if(o.cur!==(on?side:'')){o.cur=on?side:'';for(const e of o.bkL)e.classList.toggle('on',on&&side==='l');for(const e of o.bkR)e.classList.toggle('on',on&&side==='r')}}
 }
 for(const f of i.F){const on=inWin(f.on,t);if(f.cur!==on){f.cur=on;for(const e of f.els)e.classList.toggle('on',on)}}
 for(const x of i.X){let v='';for(const k of x.at)if(t>=k[0])v=k[1];if(x.cur!==v){x.cur=v;x.el.textContent=v}}
 for(const s of i.S)s.el.setAttribute('transform',`translate(0 ${((s.v*i.abs)%s.period).toFixed(1)})`);
}
function tick(now){raf=0;let any=false;
 for(const i of live){if(!i.svg.isConnected){live.delete(i);if(io)io.unobserve(i.svg);continue}if(!i.vis)continue;any=true;i.abs=(now-i.t0)/1000;const span=i.def.dur+.5,t=i.abs%span;draw(i,Math.min(t,i.def.dur))}
 if(any&&!document.hidden)raf=requestAnimationFrame(tick)}
function start(){if(!raf&&!RM&&live.size&&!document.hidden)raf=requestAnimationFrame(tick)}
document.addEventListener('visibilitychange',start);
function mount(host,id,arg,vb){
 if(!host||!DEF[id])return null;const key=id+'|'+(arg==null?'':arg)+'|'+(vb||'');if(host._scn&&host._scn.key===key&&host._scn.svg.isConnected)return host._scn;
 U++;const def=DEF[id](arg);
 if(def.scroll)for(const a of def.actors)if(a.s==null&&a.c!=='a-post')a.s=1.2; /* road scenes: slightly larger cars */
 host.innerHTML=`<svg class="scn" viewBox="${vb||def.vb||'0 0 320 280'}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>${defs()}</defs>${def.html}</svg>`;
 const svg=host.firstChild,i={key,svg,def,t0:performance.now(),abs:0,vis:!io,A:[],F:[],X:[],S:[]};
 for(const a of def.actors||[]){const el=svg.querySelector('.'+a.c);if(!el)continue;const o={el,a,cur:null,bkL:[...el.querySelectorAll('.bk.l')],bkR:[...el.querySelectorAll('.bk.r')]};o.bk=o.bkL.length>0;if(a.path)o.P=mkPath(a.path);i.A.push(o)}
 for(const f of def.fx||[])i.F.push({els:[...svg.querySelectorAll('.'+f.c)],on:f.on,cur:null});
 for(const x of def.txt||[]){const el=svg.querySelector('.'+x.c);if(el)i.X.push({el,at:x.at,cur:null})}
 for(const s of def.scroll||[]){const el=svg.querySelector('.'+s.c);if(el)i.S.push({el,v:s.v,period:s.period})}
 host._scn=i;live.add(i);byEl.set(svg,i);if(io)io.observe(svg);draw(i,RM?(def.still||0):0);start();return i;
}
OD.Scene={mount,has:id=>!!DEF[id],ids:()=>Object.keys(DEF),
 /* test hook: draw a scene at a fixed time */
 _at(host,t){const i=host&&host._scn;if(i){i.abs=t;draw(i,Math.min(t,i.def.dur))}}};
})();
