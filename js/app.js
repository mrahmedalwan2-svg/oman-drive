/* App shell: language, pages, progress, signs practice, practice test, install. */
(function(){
'use strict';
const OD=window.OD,t=(k,v)=>OD.t(k,v),L=o=>OD.L(o);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const IC={
 phone:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>',
 wa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3 .78.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.25-.12-1.47-.72-1.7-.8s-.39-.12-.56.12-.64.8-.78.97-.29.18-.54.06a6.7 6.7 0 0 1-3.3-2.9c-.25-.43.25-.4.71-1.33a.45.45 0 0 0-.02-.42c-.06-.12-.56-1.34-.76-1.84s-.4-.42-.56-.42h-.48a.92.92 0 0 0-.66.31 2.8 2.8 0 0 0-.87 2.07 4.86 4.86 0 0 0 1 2.58 11.1 11.1 0 0 0 4.27 3.77c1.6.69 2.22.75 3.02.63a2.57 2.57 0 0 0 1.69-1.19 2.1 2.1 0 0 0 .15-1.19c-.06-.1-.23-.16-.48-.28z"/></svg>',
 copy:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-3v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zm2 0h5a1 1 0 0 1 1 1v7h2V5h-8z"/></svg>',
 share:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 16a3 3 0 0 0-2.3 1.1l-6.9-3.5a3 3 0 0 0 0-1.2l6.9-3.5A3 3 0 1 0 15 7l-6.9 3.5a3 3 0 1 0 0 3l6.9 3.5A3 3 0 1 0 18 16z"/></svg>',
 down:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3h2v9.6l3.3-3.3 1.4 1.4L12 16.4l-5.7-5.7 1.4-1.4 3.3 3.3zM5 19h14v2H5z"/></svg>',
 home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 11h3v9h5v-6h4v6h5v-9h3z"/></svg>',
 round:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 0 1 7.4 5h-2.2A6 6 0 0 0 6.3 10H9l-4 4-4-4h3.2A8 8 0 0 1 12 4zm7.8 6 4 4h-3.2A8 8 0 0 1 4.6 15h2.2a6 6 0 0 0 10.9-1H15z"/></svg>',
 road:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h2l-2 20H5zm8 0h2l2 20h-2zM11 3h2v3h-2zm0 5h2v3h-2zm0 5h2v3h-2zm0 5h2v3h-2z"/></svg>',
 sign:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 1.5 20.5h21zm0 4.2 7 12.3H5zM11 10h2v4h-2zm0 5h2v2h-2z"/></svg>',
 test:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2h6v2h4v18H5V4h4zm0 4H7v14h10V6h-2v2H9zm1.2 9.6-2.4-2.4 1.4-1.4 1 1 3.6-3.6 1.4 1.4z"/></svg>'
};

/* ---------- saved progress (this device only) ---------- */
const KEY='od.v1';
const Store={d:{round:{},watched:{},signs:{},cases:{},test:{best:0},theme:'auto'},
 load(){try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x)Object.assign(this.d,x)}catch(e){}},
 save(){try{localStorage.setItem(KEY,JSON.stringify(this.d))}catch(e){}},
 round(r,score,pass){const o=this.d.round[r]||{best:0,pass:false};o.best=Math.max(o.best,score);o.pass=o.pass||pass;this.d.round[r]=o;this.save();renderProgress()},
 roundWatched(r){this.d.watched[r]=1;this.save()},
 caseResult(id,mode,pass){const c=this.d.cases||(this.d.cases={}),o=c[id]||{};if(mode==='learn')o.watched=1;else{o.tries=(o.tries||0)+1;if(pass)o.pass=1}c[id]=o;this.save();renderProgress()},
 sign(id,ok){const b=this.d.signs[id]||0;this.d.signs[id]=ok?Math.min(5,b+1):0;this.save()},
 learned(){return Object.values(this.d.signs).filter(b=>b>=3).length},
 reset(){this.d.round={};this.d.watched={};this.d.signs={};this.d.cases={};this.d.test={best:0};this.save()}};
Store.load();OD.Store=Store;

/* ---------- small helpers ---------- */
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),2400)}
function copyText(txt,done){const ok=()=>toast(done);if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(txt).then(ok,fallback);else fallback();
 function fallback(){const i=document.createElement('textarea');i.value=txt;i.setAttribute('readonly','');i.style.position='fixed';i.style.opacity='0';document.body.appendChild(i);i.select();try{document.execCommand('copy');ok()}catch(e){}i.remove()}}
function src(ids){if(!ids||!ids.length)return '';return `<span class="src">${t('src')}: ${ids.map(id=>{const s=OD.C.src[id];return `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(L(s))}</a>`}).join(OD.lang==='ar'?'، ':', ')}</span>`}
const sign=(id,label)=>OD.signImg(id,label==null?OD.signName(id):label,OD.SIGNS[id]&&OD.SIGNS[id].w?'wide':'');
const nSigns=()=>OD.SIGN_IDS.length;

/* ---------- static words ---------- */
function applyStatic(){
 const bs=$('.brand svg');if(bs)bs.outerHTML=OD.signImg('rbman','');
 document.documentElement.lang=OD.lang;document.documentElement.dir=OD.lang==='ar'?'rtl':'ltr';
 document.title=OD.lang==='ar'?'سياقة عُمان: دليل السياقة والدوار والعلامات':'Oman Drive: roundabouts, lanes and signs';
 $$('[data-t]').forEach(el=>{el.textContent=t(el.dataset.t)});
 $$('[data-ta]').forEach(el=>{el.setAttribute('aria-label',t(el.dataset.ta))});
}

/* ---------- coach ---------- */
function coachCard(){
 const n=OD.COACH;return `<section class="coach" aria-labelledby="coachName">
 <div class="coach-top"><span class="coach-wheel" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="24" cy="24" r="5" fill="currentColor"/><path d="M6 21h13M29 21h13M24 29v14" stroke="currentColor" stroke-width="5"/></svg></span>
 <div><p class="coach-kick">${t('coachKicker')}</p><h2 id="coachName" class="coach-name">${t('coachName')}</h2><p class="coach-role">${t('coachRole')}</p></div></div>
 <a class="coach-num" href="tel:${n.tel}" dir="ltr" aria-label="${esc(t('call')+' '+n.show)}">${n.show}</a>
 <div class="coach-act"><a class="btn call" href="tel:${n.tel}">${IC.phone}<span>${t('call')}</span></a>
 <a class="btn wa" href="https://wa.me/${n.wa}?text=${encodeURIComponent(t('waText'))}" target="_blank" rel="noopener">${IC.wa}<span>${t('whatsapp')}</span></a>
 <button class="btn ghost" type="button" data-copy="${n.show}">${IC.copy}<span>${t('copyNum')}</span></button></div>
 <p class="coach-note">${t('coachNote')}</p></section>`;
}

/* ---------- home ---------- */
const OMAN_ICON={phone:'<svg viewBox="0 0 100 100" class="sv"><rect x="32" y="12" width="36" height="70" rx="7" fill="#2b2f35"/><rect x="37" y="21" width="26" height="48" rx="2" fill="#8fb9dc"/><circle cx="72" cy="74" r="17" fill="#c62a35"/><path d="M64 66l16 16m0-16L64 82" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>',danger:'<svg viewBox="0 0 100 100" class="sv"><rect x="10" y="10" width="80" height="80" rx="18" fill="#2b2f35"/><path d="M50 24 78 72H22z" fill="none" stroke="#ff4b55" stroke-width="7" stroke-linejoin="round"/><path d="M50 43 61 62H39z" fill="none" stroke="#ff4b55" stroke-width="5" stroke-linejoin="round"/></svg>',belt:'<svg viewBox="0 0 100 100" class="sv"><circle cx="50" cy="21" r="11" fill="#2b2f35"/><path d="M28 88V52a22 22 0 0 1 44 0v36z" fill="#2b2f35"/><path d="M33 40 67 84" stroke="#f2b705" stroke-width="9" stroke-linecap="round"/></svg>',sos:'<svg viewBox="0 0 100 100" class="sv"><rect x="6" y="24" width="88" height="52" rx="14" fill="#c62a35"/><text x="50" y="61" text-anchor="middle" font-family="Alexandria,Arial,sans-serif" font-weight="800" font-size="29" fill="#fff">9999</text></svg>',car:'<svg viewBox="0 0 100 100" class="sv"><defs><pattern id="lcs" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#fbfbf8"/><rect width="5" height="10" fill="#a31f34"/></pattern></defs><rect x="40" y="18" width="20" height="9" rx="2" fill="#fff" stroke="#a31f34" stroke-width="2"/><path d="M14 64 V54 L24 38 H74 L86 54 V64 Z" fill="url(#lcs)" stroke="#6e1422" stroke-width="2"/><path d="M28 41 H48 V53 H21 Z M52 41 H71 L80 53 H52 Z" fill="#1d2833"/><circle cx="30" cy="66" r="8" fill="#15181b"/><circle cx="70" cy="66" r="8" fill="#15181b"/></svg>',
 phone:'<svg viewBox="0 0 100 100" class="sv"><circle cx="50" cy="50" r="42" fill="#fff" stroke="#d7262b" stroke-width="10"/><rect x="36" y="24" width="28" height="52" rx="5" fill="#111"/><rect x="40" y="30" width="20" height="36" fill="#8fb6e6"/><line x1="23" y1="23" x2="77" y2="77" stroke="#d7262b" stroke-width="8"/></svg>',
 belt:'<svg viewBox="0 0 100 100" class="sv"><rect x="6" y="6" width="88" height="88" rx="10" fill="#1f4fa3"/><circle cx="50" cy="24" r="8" fill="#fff"/><path d="M36 86 V48 Q36 36 50 36 Q64 36 64 48 V86 Z" fill="#fff"/><path d="M60 36 L38 80" stroke="#f2b705" stroke-width="7" stroke-linecap="round"/></svg>',
 sos:'<svg viewBox="0 0 100 100" class="sv"><rect x="6" y="6" width="88" height="88" rx="10" fill="#d7262b"/><text x="50" y="62" text-anchor="middle" fill="#fff" font-size="30" font-weight="800" font-family="Alexandria,Arial,sans-serif">9999</text></svg>'};
function renderHome(){
 const n=nSigns(),tile=(href,ic,tk,sk)=>`<a class="tile" href="${href}"><span class="tile-ic">${ic}</span><span class="tile-t">${t(tk)}</span><span class="tile-s">${t(sk,{n})}</span></a>`;
 $('#v-home').innerHTML=`<div class="wrap">${coachCard()}
 <section class="intro"><h1>${t('homeTitle')}</h1><p>${t('homeSub',{n})}</p></section>
 <h2 class="h2">${t('startHere')}</h2>
 <div class="tiles">${tile('#round',sign('rbman',''),'tile_round_t','tile_round_s')}${tile('#road',sign('mOneWay',''),'tile_road_t','tile_road_s')}${tile('#signs',sign('give',''),'tile_signs_t','tile_signs_s')}${tile('#test',sign('lGreen',''),'tile_test_t','tile_test_s')}</div>
 <section class="card prog" id="prog"></section>
 <section class="block"><h2 class="h2">${t('oman_title')}</h2><p class="lead">${t('oman_sub')}</p>
 <div class="oman">${OD.C.oman.map(o=>`<article class="om"><span class="om-ic">${OMAN_ICON[o.i]||sign(o.i,'')}</span><div><h3>${L(o.h)}</h3><p>${L(o.p)}</p>${src(o.src)}</div></article>`).join('')}</div></section>
 <section class="block"><h2 class="h2">${t('fines_title')}</h2>
 <div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">${t('col_off')}</th><th scope="col">${t('col_what')}</th></tr></thead><tbody>${OD.C.fines.map(f=>`<tr><th scope="row">${L(f.o)}</th><td>${L(f.w)}${src(f.src)}</td></tr>`).join('')}</tbody></table></div>
 <p class="note">${t('fines_note')}</p></section>
 <section class="block"><h2 class="h2">${t('lic_title')}</h2><ol class="steps">${OD.C.licence.map(s=>`<li><h3>${L(s.h)}</h3><p>${L(s.p)}</p>${src(s.src)}</li>`).join('')}</ol></section>
 <section class="block"><h2 class="h2">${t('tips_title')}</h2><p class="note">${t('tips_note')}</p><ul class="ticks">${OD.C.tips.map(x=>`<li>${L(x)}</li>`).join('')}</ul>${src(['ex'])}</section>
 <section class="card appcard" id="appcard"></section>
 <section class="block"><h2 class="h2">${t('src_title')}</h2><ul class="srcs">${OD.C.srcOrder.map(id=>{const s=OD.C.src[id];return `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(L(s))}</a></li>`}).join('')}</ul><p class="note">${t('disclaimer')}</p></section></div>`;
 renderProgress();renderAppCard();
}
function renderProgress(){
 const el=$('#prog');if(!el)return;const passed=Object.values(Store.d.cases||{}).filter(o=>o.pass).length,nCases=OD.Sim&&OD.Sim.cases?OD.Sim.cases.length:12,learned=Store.learned(),best=Store.d.test.best||0;
 el.innerHTML=`<h2 class="h2">${t('prog_title')}</h2><div class="stats">
 <div class="stat"><b>${passed}<small>/${nCases}</small></b><span>${t('prog_cases')}</span></div>
 <div class="stat"><b>${learned}<small>/${nSigns()}</small></b><span>${t('prog_signs')}</span></div>
 <div class="stat"><b>${best}<small>/20</small></b><span>${t('prog_test')}</span></div></div>
 <p class="note">${t('prog_local')} <button type="button" class="linkbtn" id="resetBtn">${t('resetProg')}</button></p>`;
}
let deferredPrompt=null;
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function renderAppCard(){
 const el=$('#appcard');if(!el)return;const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),th=Store.d.theme||'auto';
 el.innerHTML=`<h2 class="h2">${t('app_title')}</h2>
 ${standalone()?`<p class="ok-line">${t('installed')}</p>`:`<button type="button" class="btn primary" id="installBtn">${IC.down}<span>${t('install')}</span></button><p class="help" id="installHelp" ${deferredPrompt?'hidden':''}>${t(ios?'ios_help':'and_help')}</p>`}
 <p class="note">${t('offline_ok')}</p>
 <button type="button" class="btn ghost" id="shareBtn">${IC.share}<span>${t('share')}</span></button>
 <div class="setrow"><span>${t('language')}</span><div class="seg" role="group"><button type="button" data-lang="ar" aria-pressed="${OD.lang==='ar'}">العربية</button><button type="button" data-lang="en" aria-pressed="${OD.lang==='en'}">English</button></div></div>
 <div class="setrow"><span>${t('theme')}</span><div class="seg" role="group">${['auto','light','dark'].map(x=>`<button type="button" data-theme="${x}" aria-pressed="${th===x}">${t('th_'+x)}</button>`).join('')}</div></div>`;
}

/* ---------- roundabout page ---------- */
const RCOL=['#1f8f4e','#1f4fa3','#d98a00','#a31f34'];
function planSvg(){
 const D2R=Math.PI/180,S=4.1,X=x=>(160+x*S).toFixed(1),Y=y=>(160-y*S).toFixed(1),armP=(th,tt,s)=>{const a=th*D2R;return [Math.cos(a)*tt-Math.sin(a)*s,Math.sin(a)*tt+Math.cos(a)*s]},ringP=(r,d)=>[r*Math.cos(d*D2R),r*Math.sin(d*D2R)];
 const pl=pts=>pts.map((p,i)=>(i?'L':'M')+X(p[0])+' '+Y(p[1])).join(' ');
 let g=`<rect width="320" height="320" fill="var(--sand2)"/>`;
 for(const th of [0,90,180,270]){const a=armP(th,45,-9),b=armP(th,45,9),c=armP(th,18,9),d=armP(th,18,-9);g+=`<path d="${pl([a,b,c,d])}Z" fill="#3d434a"/>`}
 g+=`<circle cx="160" cy="160" r="${22*S}" fill="#3d434a"/><circle cx="160" cy="160" r="${13.2*S}" fill="#78a552" stroke="#dcd6c8" stroke-width="3"/><circle cx="160" cy="160" r="${18*S}" fill="none" stroke="#f4f4f4" stroke-width="1.2" stroke-dasharray="6 7"/>`;
 for(const th of [0,90,180,270]){const a=armP(th,23.6,1.4),b=armP(th,45,1.4),c=armP(th,45,-1.4),d=armP(th,23.6,-1.4);g+=`<path d="${pl([a,b,c,d])}Z" fill="#dcd6c8"/>`;
  g+=`<path d="${pl([armP(th,23.6,5),armP(th,45,5)])}" stroke="#f4f4f4" stroke-width="1.2"/><path d="${pl([armP(th,26,-5),armP(th,45,-5)])}" stroke="#f4f4f4" stroke-width="1.2" stroke-dasharray="5 6"/>`}
 const route=k=>{const lane=k<=2?'R':'L',r=lane==='R'?20:16,s=lane==='R'?6.8:3.2,x=270+90*k,a0=270+(lane==='R'?27:21),a1=x-(lane==='R'?40:38),pts=[armP(270,44,s),armP(270,23.6,s)];
  for(let a=a0;a<=a1;a+=4)pts.push(ringP(r,a));pts.push(ringP(r,a1),armP(x,24.6,-s),armP(x,44,-s));return pts};
 for(let k=4;k>=1;k--)g+=`<path d="${pl(route(k))}" fill="none" stroke="${RCOL[k-1]}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" opacity=".95"/>`;
 for(let k=1;k<=4;k++){const p=armP(270+90*k,33,-12.5);g+=`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="10" fill="${RCOL[k-1]}"/><text x="${X(p[0])}" y="${(+Y(p[1])+4.5).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="Alexandria,Arial,sans-serif">${k}</text>`}
 const car=armP(270,40,6.8);g+=`<rect x="${(+X(car[0])-4).toFixed(1)}" y="${(+Y(car[1])-8).toFixed(1)}" width="8" height="16" rx="2" fill="#a31f34" stroke="#fff" stroke-width="1.5"/>`;
 return `<svg viewBox="0 0 320 320" class="plan" role="img" aria-label="${esc(t('plan_cap'))}">${g}</svg>`;
}
function renderRoundText(){
 $('#roundHead').innerHTML=`<h1>${t('round_title')}</h1><p class="lead">${t('round_sub')}</p>`;
 const R=OD.C.round;
 $('#roundRules').innerHTML=`<section class="card"><h2 class="h2">${t('rules_title')}</h2><p>${L(R.intro)} ${src(R.intro.src)}</p>
 <div class="planbox"><figure>${planSvg()}<figcaption>${t('plan_cap')}</figcaption></figure>
 <div class="routes">${R.routes.map((r,i)=>`<article class="rt" style="--rc:${RCOL[i]}"><h3><span class="dot">${r.n}</span>${L(r.name)}</h3><dl><dt>${t('col_lane')}</dt><dd>${L(r.lane)}</dd><dt>${t('col_in')}</dt><dd>${L(r.inn)}</dd><dt>${t('col_out')}</dt><dd>${L(r.out)}</dd></dl></article>`).join('')}</div></div></section>
 <section class="card"><h2 class="h2">${t('steps_title')}</h2><ol class="steps">${R.steps.map(s=>`<li><p>${L(s)}</p></li>`).join('')}</ol>${src(['jp','lnk'])}</section>
 <section class="note-card warn"><span class="nc-ic">${sign('rbwarn','')}</span><div><h3>${L(R.warn.h)}</h3><p>${L(R.warn.p)}</p>${src(R.warn.src)}</div></section>
 <section class="note-card"><span class="nc-ic">${sign('rbman','')}</span><div><h3>${L(R.miss.h)}</h3><p>${L(R.miss.p)}</p>${src(R.miss.src)}</div></section>`;
}

/* ---------- road page ---------- */
const laneSvg=`<svg viewBox="0 0 320 200" class="diag" aria-hidden="true"><rect width="320" height="200" fill="#3d434a"/><path d="M8 0V200M312 0V200" stroke="#f2b705" stroke-width="4"/><path d="M160 0V200" stroke="#f4f4f4" stroke-width="3" stroke-dasharray="18 14"/>
<path d="M236 150 L236 18" stroke="#f2b705" stroke-width="2" stroke-dasharray="3 6"/><circle cx="236" cy="14" r="5" fill="#f2b705"/>
<rect x="208" y="120" width="56" height="70" rx="12" fill="url(#lcs2)" stroke="#6e1422" stroke-width="2"/><rect x="214" y="132" width="44" height="16" rx="4" fill="#1d2833"/>
<path d="M168 160 H204 M268 160 H304" stroke="#fff" stroke-width="2.5"/><path d="M168 154 v12 M204 154 v12 M268 154 v12 M304 154 v12" stroke="#fff" stroke-width="2.5"/>
<defs><pattern id="lcs2" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#fbfbf8"/><rect width="5" height="10" fill="#a31f34"/></pattern></defs></svg>`;
let gapSpeed=80,gapWet=false;
function stopCalc(kmh){const mph=kmh/1.609344;return {th:0.3*mph,br:0.0153*mph*mph}}
function renderGap(){
 const el=$('#gapOut');if(!el)return;const c=stopCalc(gapSpeed),tot=c.th+c.br,total=gapWet?tot*2:tot,two=gapSpeed/3.6*2;
 const maxT=stopCalc(140),scale=100/((maxT.th+maxT.br)*2);
 el.innerHTML=`<div class="bar" aria-hidden="true"><span class="b-th" style="width:${(c.th*scale).toFixed(1)}%"></span><span class="b-br" style="width:${((total-c.th)*scale).toFixed(1)}%"></span></div>
 <p class="big"><b>${gapWet?t('atLeast')+' ':''}${Math.round(total)}</b> ${t('total')}</p>
 <p class="kv"><span><i class="k-th"></i>${t('think')}: ${Math.round(c.th)} ${t('m')}</span><span><i class="k-br"></i>${t('brake')}: ${Math.round(total-c.th)} ${t('m')}</span><span>${t('carsN',{n:Math.round(total/4)})}</span></p>
 <p>${t('twoSec',{m:Math.round(two)})}${gapWet?' '+t('fourSec',{m:Math.round(two*2)}):''}</p>`;
}
function renderRoad(){
 const R=OD.C.road,li=a=>a.map(x=>`<li>${L(x)}${src(x.src)}</li>`).join('');
 $('#v-road').innerHTML=`<div class="wrap"><h1>${t('road_title')}</h1><p class="lead">${t('road_sub')}</p>
 <section class="card"><h2 class="h2">${t('pos_title')}</h2><div class="two">${laneSvg}<ul class="ticks">${li(R.pos)}</ul></div></section>
 <section class="card"><h2 class="h2">${t('ref_title')}</h2><ol class="steps">${R.ref.map(x=>`<li><p>${L(x)}</p></li>`).join('')}</ol>
  <p class="coach-mini">${IC.phone}<a href="tel:${OD.COACH.tel}">${t('coachName')}</a> <span dir="ltr">${OD.COACH.show}</span></p></section>
 <section class="card"><h2 class="h2">${t('which_title')}</h2><ul class="ticks">${li(R.which)}</ul></section>
 <section class="card"><h2 class="h2">${t('change_title')}</h2><ol class="steps">${R.change.map(x=>`<li><p>${L(x)}</p></li>`).join('')}</ol>${src(R.changeSrc)}</section>
 <section class="card"><h2 class="h2">${t('gap_title')}</h2>
  <div class="tool"><label class="rng"><span>${t('speed')}: <b id="spdV" dir="ltr">${gapSpeed}</b> ${t('kmh')}</span><input type="range" id="spd" min="20" max="140" step="10" value="${gapSpeed}"></label>
  <label class="chk"><input type="checkbox" id="wet" ${gapWet?'checked':''}> ${t('wet')}</label><div id="gapOut" aria-live="polite"></div></div>
  <p>${L(R.count)}</p><p>${L(R.queue)} ${src(R.queue.src)}</p><p>${L(R.young)} ${src(R.young.src)}</p><p class="note">${L(R.gapNote)} ${src(['hc'])}</p></section>
 <section class="card"><h2 class="h2">${t('limits_title')}</h2><div class="tbl-wrap"><table class="tbl lim"><thead><tr><th scope="col">${t('col_road')}</th><th scope="col">${t('col_limit')}</th></tr></thead><tbody>${R.limits.map(([r,v])=>`<tr><th scope="row">${L(r)}</th><td dir="ltr">${v} km/h</td></tr>`).join('')}</tbody></table></div><p class="note">${L(R.limitsNote)} ${src(R.limitsNote.src)}</p></section></div>`;
 renderGap();
}

/* ---------- signs page ---------- */
const SG={tab:'browse',group:'all',q:'',quizGroup:'all',cur:null,opts:null,ans:null,streak:0};
function groupName(g){const r=OD.SIGN_GROUPS.find(x=>x[0]===g);return r?(OD.lang==='ar'?r[1]:r[3]):g}
function groupDesc(g){const r=OD.SIGN_GROUPS.find(x=>x[0]===g);return r?(OD.lang==='ar'?r[2]:r[4]):''}
function idsOf(g){return OD.SIGN_IDS.filter(id=>g==='all'||OD.SIGNS[id].g===g)}
function renderSigns(){
 const n=nSigns(),chips=(cur,attr)=>`<div class="chips" role="group">${[['all',t('sg_all')]].concat(OD.SIGN_GROUPS.map(g=>[g[0],OD.lang==='ar'?g[1]:g[3]])).map(([g,lab])=>`<button type="button" ${attr}="${g}" aria-pressed="${cur===g}">${lab} <small>${idsOf(g).length}</small></button>`).join('')}</div>`;
 $('#v-signs').innerHTML=`<div class="wrap"><h1>${t('signs_title')}</h1><p class="lead">${t('signs_sub',{n})}</p><p class="note sg-src">${t('sg_src')} <a href="${OD.SIGN_SOURCE.url}" target="_blank" rel="noopener">${t('sg_srcLink')}</a></p>
 <div class="seg big" role="group"><button type="button" data-sgtab="browse" aria-pressed="${SG.tab==='browse'}">${t('sg_browse')}</button><button type="button" data-sgtab="quiz" aria-pressed="${SG.tab==='quiz'}">${t('sg_quiz')}</button></div>
 <div id="sgBrowse" ${SG.tab!=='browse'?'hidden':''}><input type="search" id="sgSearch" placeholder="${t('sg_search')}" value="${esc(SG.q)}" autocomplete="off">${chips(SG.group,'data-sgg')}<p class="note" id="sgLearned"></p><div id="sgGrid"></div></div>
 <div id="sgQuiz" ${SG.tab!=='quiz'?'hidden':''}><p class="note">${t('sg_from')}</p>${chips(SG.quizGroup,'data-sgq')}<div class="card quiz" id="sgCard"></div></div></div>`;
 renderGrid();if(SG.tab==='quiz')renderSignQuiz();
}
function renderGrid(){
 const el=$('#sgGrid');if(!el)return;const q=SG.q.trim().toLowerCase();
 $('#sgLearned').textContent=t('sg_learned',{k:Store.learned(),n:nSigns()});
 let html='';
 for(const g of OD.SIGN_GROUPS.map(x=>x[0])){if(SG.group!=='all'&&SG.group!==g)continue;
  const ids=idsOf(g).filter(id=>{if(!q)return true;const s=OD.SIGNS[id];return (s.ar+' '+s.en+' '+s.d+' '+s.de).toLowerCase().includes(q)});if(!ids.length)continue;
  html+=`<section class="sgroup"><h2 class="h2">${groupName(g)}</h2><p class="note">${groupDesc(g)}</p><div class="sgrid">${ids.map(id=>`<button type="button" class="stile${OD.SIGNS[id].g==='mark'||OD.SIGNS[id].w?' w':''}" data-sign="${id}">${sign(id,'')}<span>${esc(OD.signName(id))}</span>${(Store.d.signs[id]||0)>=3?`<i class="lb">${t('sg_learnedBadge')}</i>`:''}</button>`).join('')}</div></section>`}
 el.innerHTML=html||`<p class="empty">${t('sg_empty')}</p>`;
}
function openSign(id){
 const d=$('#signDlg'),s=OD.SIGNS[id],other=OD.lang==='ar'?s.en:s.ar;
 d.querySelector('.dlg-body').innerHTML=`<div class="dlg-sign${s.g==='mark'||s.w?' w':''}">${sign(id)}</div><p class="dlg-g">${groupName(s.g)}</p><h2>${esc(OD.signName(id))}</h2><p class="dlg-o" lang="${OD.lang==='ar'?'en':'ar'}" dir="auto">${esc(other)}</p><p>${esc(OD.signNote(id))}</p>`;
 d.querySelector('.dlg-close').textContent=t('sg_close');
 if(d.showModal)d.showModal();else d.setAttribute('open','');
}
function nextSign(){
 const ids=idsOf(SG.quizGroup);let tot=0;const w=ids.map(id=>{const x=6-(Store.d.signs[id]||0)+(id===SG.cur?-5:0);tot+=Math.max(0.2,x);return Math.max(0.2,x)});
 let r=Math.random()*tot,pick=ids[0];for(let i=0;i<ids.length;i++){r-=w[i];if(r<=0){pick=ids[i];break}}
 const g=OD.SIGNS[pick].g;let pool=ids.filter(x=>x!==pick&&OD.SIGNS[x].g===g);if(pool.length<3)pool=OD.SIGN_IDS.filter(x=>x!==pick&&OD.SIGNS[x].g===g);if(pool.length<3)pool=OD.SIGN_IDS.filter(x=>x!==pick);
 SG.cur=pick;SG.opts=shuffle([pick].concat(shuffle(pool).slice(0,3)));SG.ans=null;renderSignQuiz();
}
function renderSignQuiz(){
 const el=$('#sgCard');if(!el)return;if(!SG.cur||!idsOf(SG.quizGroup).includes(SG.cur)){nextSign();return}
 const s=OD.SIGNS[SG.cur],done=SG.ans!=null;
 el.innerHTML=`<p class="qmeta">${t('sg_streak',{n:SG.streak})}</p><div class="qsign${s.g==='mark'||s.w?' w':''}">${sign(SG.cur,'?')}</div><h2 class="h2">${t('sg_q')}</h2>
 <div class="opts">${SG.opts.map(id=>`<button type="button" class="opt${done?(id===SG.cur?' right':id===SG.ans?' wrong':''):''}" data-sgans="${id}" ${done?'disabled':''}>${esc(OD.signName(id))}</button>`).join('')}</div>
 ${done?`<p class="fbk ${SG.ans===SG.cur?'ok':'bad'}">${SG.ans===SG.cur?'✓ '+t('sg_right'):'✗ '+t('sg_wrong')+' '+esc(OD.signName(SG.cur))}</p><p>${esc(OD.signNote(SG.cur))}</p><button type="button" class="btn primary" data-sgnext>${t('sg_next')}</button>`:''}`;
}

/* ---------- practice test ---------- */
let TS=null;
function newTest(){
 const bank=shuffle(OD.C.quiz.map((_,i)=>i)).slice(0,15).map(i=>({k:'q',i,ord:shuffle([0,1,2])}));
 const sgn=shuffle(OD.SIGN_IDS.filter(id=>OD.SIGNS[id].g!=='mark')).slice(0,5).map(id=>{const g=OD.SIGNS[id].g;let pool=OD.SIGN_IDS.filter(x=>x!==id&&OD.SIGNS[x].g===g);return {k:'s',id,opts:shuffle([id].concat(shuffle(pool).slice(0,2)))}});
 TS={qs:shuffle(bank.concat(sgn)),i:0,ok:0,ans:null,miss:[],done:false};renderTest();
}
function qView(q){
 if(q.k==='q'){const Q=OD.C.quiz[q.i],T=Q[OD.lang]||Q.ar;return {text:T[0],sign:Q.sign||null,opts:q.ord.map(j=>({v:j,lab:T[1][j]})),right:Q.a,expl:T[2],rightLab:T[1][Q.a]}}
 return {text:t('sg_q'),sign:q.id,opts:q.opts.map(id=>({v:id,lab:OD.signName(id)})),right:q.id,expl:OD.signNote(q.id),rightLab:OD.signName(q.id)};
}
function renderTest(){
 const el=$('#tBox');if(!el)return;const N=20;
 if(!TS){el.innerHTML=`<p class="note">${t('test_best',{b:Store.d.test.best||0,n:N})}</p><button type="button" class="btn primary big" data-t-start>${t('test_start')}</button>`;return}
 if(TS.done){const pass=TS.ok>=16;
  el.innerHTML=`<p class="verdict ${pass?'ok':'bad'}"><b>${t('test_score',{s:TS.ok,n:N})}</b> ${t(pass?'test_pass':'test_fail')}</p><p class="note">${t('test_best',{b:Store.d.test.best,n:N})}</p>
  ${TS.miss.length?`<h3>${t('test_review')}</h3><ul class="review">${TS.miss.map(q=>{const v=qView(q);return `<li>${v.sign?`<span class="rv-s">${sign(v.sign,'')}</span>`:''}<div><b>${esc(v.text)}</b><p>✓ ${esc(v.rightLab)}. ${esc(v.expl)}</p></div></li>`}).join('')}</ul>`:''}
  <div class="cta"><p><b>${t('test_cta')}</b> ${t('test_cta2')}</p><div class="coach-act"><a class="btn call" href="tel:${OD.COACH.tel}">${IC.phone}<span>${t('call')}</span></a><a class="btn wa" href="https://wa.me/${OD.COACH.wa}?text=${encodeURIComponent(t('waText'))}" target="_blank" rel="noopener">${IC.wa}<span>${t('whatsapp')}</span></a></div></div>
  <button type="button" class="btn primary" data-t-start>${t('test_again')}</button>`;return}
 const q=TS.qs[TS.i],v=qView(q),done=TS.ans!=null;
 el.innerHTML=`<div class="tprog"><span>${t('test_q',{i:TS.i+1,n:N})}</span><button type="button" class="linkbtn" data-t-quit>${t('test_quit')}</button></div><div class="pbar"><i style="width:${(TS.i/N*100).toFixed(0)}%"></i></div>
 ${v.sign?`<div class="qsign${OD.SIGNS[v.sign].g==='mark'||OD.SIGNS[v.sign].w?' w':''}">${sign(v.sign,'?')}</div>`:''}<h2 class="qtext">${esc(v.text)}</h2>
 <div class="opts">${v.opts.map(o=>`<button type="button" class="opt${done?(o.v===v.right?' right':o.v===TS.ans?' wrong':''):''}" data-tans="${o.v}" ${done?'disabled':''}>${esc(o.lab)}</button>`).join('')}</div>
 ${done?`<p class="fbk ${TS.ans===v.right?'ok':'bad'}">${TS.ans===v.right?'✓ '+t('sg_right'):'✗ '+t('sg_wrong')+' '+esc(v.rightLab)}</p><p>${esc(v.expl)}</p><button type="button" class="btn primary" data-t-next>${TS.i===N-1?t('test_finish'):t('test_next')}</button>`:''}`;
}
function renderTestPage(){
 $('#v-test').innerHTML=`<div class="wrap"><h1>${t('test_title')}</h1><p class="lead">${t('test_sub')}</p><p class="note">${t('test_note')}</p><section class="card quiz" id="tBox"></section></div>`;renderTest();
}

/* ---------- events ---------- */
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;
 if(b.dataset.copy){copyText(b.dataset.copy,t('copied'));return}
 if(b.classList.contains('langbtn')||b.dataset.lang){setLang(b.dataset.lang||(OD.lang==='ar'?'en':'ar'));return}
 if(b.dataset.theme){Store.d.theme=b.dataset.theme;Store.save();applyTheme();renderAppCard();return}
 if(b.id==='resetBtn'){if(b.dataset.sure){Store.reset();toast(t('resetDone'));renderProgress();return}b.dataset.sure='1';b.textContent=t('resetSure');setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent=t('resetProg')}},3500);return}
 if(b.id==='installBtn'){if(deferredPrompt){deferredPrompt.prompt();deferredPrompt.userChoice.finally(()=>{deferredPrompt=null;renderAppCard()})}else{const h=$('#installHelp');if(h){h.hidden=false;h.classList.add('flash')}}return}
 if(b.id==='shareBtn'){const url=location.href.split('#')[0];if(navigator.share)navigator.share({title:t('appName'),url}).catch(()=>{});else copyText(url,t('linkCopied'));return}
 if(b.dataset.sgtab){SG.tab=b.dataset.sgtab;renderSigns();return}
 if(b.dataset.sgg){SG.group=b.dataset.sgg;$$('[data-sgg]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderGrid();return}
 if(b.dataset.sgq){SG.quizGroup=b.dataset.sgq;$$('[data-sgq]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));SG.cur=null;renderSignQuiz();return}
 if(b.dataset.sign){openSign(b.dataset.sign);return}
 if(b.dataset.sgans){if(SG.ans!=null)return;SG.ans=b.dataset.sgans;const ok=SG.ans===SG.cur;SG.streak=ok?SG.streak+1:0;Store.sign(SG.cur,ok);renderSignQuiz();renderProgress();return}
 if(b.hasAttribute('data-sgnext')){nextSign();return}
 if(b.hasAttribute('data-t-start')){newTest();return}
 if(b.hasAttribute('data-t-quit')){TS=null;renderTest();return}
 if(b.dataset.tans!=null&&TS&&TS.ans==null){const q=TS.qs[TS.i],v=qView(q),raw=b.dataset.tans;TS.ans=q.k==='q'?+raw:raw;if(TS.ans===v.right)TS.ok++;else TS.miss.push(q);renderTest();return}
 if(b.hasAttribute('data-t-next')&&TS){TS.ans=null;TS.i++;if(TS.i>=20){TS.done=true;Store.d.test.best=Math.max(Store.d.test.best||0,TS.ok);Store.save();renderProgress()}renderTest();$('#tBox').scrollIntoView({block:'nearest'});return}
 if(b.classList.contains('dlg-close')){$('#signDlg').close?$('#signDlg').close():$('#signDlg').removeAttribute('open');return}
});
document.addEventListener('input',e=>{
 if(e.target.id==='sgSearch'){SG.q=e.target.value;renderGrid()}
 else if(e.target.id==='spd'){gapSpeed=+e.target.value;$('#spdV').textContent=gapSpeed;renderGap()}
 else if(e.target.id==='wet'){gapWet=e.target.checked;renderGap()}
});
$('#signDlg').addEventListener('click',e=>{if(e.target.id==='signDlg')e.target.close()});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;renderAppCard()});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;renderAppCard()});

/* ---------- language, theme, pages ---------- */
function applyTheme(){document.documentElement.dataset.theme=Store.d.theme||'auto';const dark=document.documentElement.dataset.theme==='dark'||(document.documentElement.dataset.theme==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);$('meta[name="theme-color"]').setAttribute('content',dark?'#16191d':'#2b3036')}
function renderAll(){applyStatic();renderHome();renderRoundText();renderRoad();renderSigns();renderTestPage();if(OD.Sim)OD.Sim.relabel()}
function setLang(l){OD.lang=l;try{localStorage.setItem('od.lang',l)}catch(e){}renderAll()}
const VIEWS=['home','round','road','signs','test'];let simMounted=false;
function route(){
 let v=(location.hash||'#home').slice(1);if(!VIEWS.includes(v))v='home';
 for(const x of VIEWS)$('#v-'+x).hidden=x!==v;
 $$('.tabs a').forEach(a=>{if(a.dataset.v===v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(v==='round'&&OD.Sim){if(!simMounted){simMounted=true;OD.Sim.mount($('#simRoot'))}OD.Sim.resume()}else if(OD.Sim){OD.Sim.close&&OD.Sim.close(false);OD.Sim.pause()}
 window.scrollTo(0,0);
}
document.addEventListener('visibilitychange',()=>{if(!OD.Sim)return;if(document.hidden)OD.Sim.pause();else if(location.hash==='#round')OD.Sim.resume()});
applyTheme();matchMedia('(prefers-color-scheme: dark)').addEventListener&&matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
renderAll();window.addEventListener('hashchange',route);route();
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
