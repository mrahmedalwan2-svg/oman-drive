/* App shell: screens, navigation, progress, signs practice, test, lessons. */
(function(){
'use strict';
const OD=window.OD,t=(k,v)=>OD.t(k,v),L=o=>OD.L(o);
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ---------- icons: 24 px, drawn with strokes ("f" = filled) ---------- */
const I=(d,c)=>`<svg class="i${c?' '+c:''}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC={
 phone:I('<path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/>','f'),
 wa:I('<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3 .78.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.25-.12-1.47-.72-1.7-.8s-.39-.12-.56.12-.64.8-.78.97-.29.18-.54.06a6.7 6.7 0 0 1-3.3-2.9c-.25-.43.25-.4.71-1.33a.45.45 0 0 0-.02-.42c-.06-.12-.56-1.34-.76-1.84s-.4-.42-.56-.42h-.48a.92.92 0 0 0-.66.31 2.8 2.8 0 0 0-.87 2.07 4.86 4.86 0 0 0 1 2.58 11.1 11.1 0 0 0 4.27 3.77c1.6.69 2.22.75 3.02.63a2.57 2.57 0 0 0 1.69-1.19 2.1 2.1 0 0 0 .15-1.19c-.06-.1-.23-.16-.48-.28z"/>','f'),
 copy:I('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/>'),
 share:I('<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8 15.8 6.7M8.2 13.2l7.6 4.1"/>'),
 down:I('<path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14"/>'),
 chev:I('<path d="m9 5 7 7-7 7"/>','flip'),
 x:I('<path d="M6 6l12 12M18 6 6 18"/>'),
 search:I('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
 play:I('<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>','f'),
 eye:I('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
 check:I('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
 flame:I('<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-1.8.8-3 1.8-4 .2 1.5 1 2.3 1.7 2.5C10 9 10.5 5.5 12 3z"/>'),
 set:I('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
 fine:I('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
 lic:I('<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.6 5.4-1.6 6 0M14 10h4M14 14h3"/>'),
 tips:I('<path d="M9 18h6M10 21h4M8.5 14.5a6 6 0 1 1 7 0c-.6.5-1 1.2-1 2h-5c0-.8-.4-1.5-1-2z"/>'),
 book:I('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19"/>'),
 gauge:I('<path d="M4.5 16a8 8 0 1 1 15 0"/><path d="m12 13 3.5-4"/><circle cx="12" cy="13.5" r="1.2"/>'),
 limit:I('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.4"/>'),
 vol:I('<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>')
};
const WHEEL='<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="24" cy="24" r="5" fill="currentColor"/><path d="M7 21h12M29 21h12M24 29v13" stroke="currentColor" stroke-width="5"/></svg>';
/* pictures for the Oman notes that are not road signs */
const OMAN_ICON={
 car:'<svg viewBox="0 0 100 100" class="sv"><defs><pattern id="lcs" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#fbfbf8"/><rect width="5" height="10" fill="#a31f34"/></pattern></defs><rect x="40" y="18" width="20" height="9" rx="2" fill="#fff" stroke="#a31f34" stroke-width="2"/><path d="M14 64V54L24 38H74L86 54V64Z" fill="url(#lcs)" stroke="#6e1422" stroke-width="2"/><path d="M28 41H48V53H21ZM52 41H71L80 53H52Z" fill="#1d2833"/><circle cx="30" cy="66" r="8" fill="#15181b"/><circle cx="70" cy="66" r="8" fill="#15181b"/></svg>',
 danger:'<svg viewBox="0 0 100 100" class="sv"><rect x="10" y="10" width="80" height="80" rx="18" fill="#2b2f35"/><path d="M50 24 78 72H22z" fill="none" stroke="#ff4b55" stroke-width="7" stroke-linejoin="round"/><path d="M50 43 61 62H39z" fill="none" stroke="#ff4b55" stroke-width="5" stroke-linejoin="round"/></svg>',
 phone:'<svg viewBox="0 0 100 100" class="sv"><rect x="30" y="10" width="38" height="74" rx="8" fill="#2b2f35"/><rect x="35" y="19" width="28" height="50" rx="2" fill="#8fb9dc"/><circle cx="72" cy="74" r="18" fill="#d7263d"/><path d="M64 66l16 16m0-16L64 82" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/></svg>',
 belt:'<svg viewBox="0 0 100 100" class="sv"><circle cx="50" cy="21" r="12" fill="#2b2f35"/><path d="M26 90V54a24 24 0 0 1 48 0v36z" fill="#2b2f35"/><path d="M32 40 68 86" stroke="#ffc42e" stroke-width="10" stroke-linecap="round"/></svg>',
 sos:'<svg viewBox="0 0 100 100" class="sv"><rect x="6" y="24" width="88" height="52" rx="16" fill="#d7263d"/><text x="50" y="61" text-anchor="middle" font-family="Alexandria,Arial,sans-serif" font-weight="800" font-size="29" fill="#fff">9999</text></svg>'
};

/* ---------- saved progress (this device only) ---------- */
const KEY='od.v1';
const Store={d:{round:{},watched:{},signs:{},cases:{},lessons:{},test:{best:0},hard:{best:0,pass:0,tries:0},bx:{},theme:'auto'},
 load(){try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x)Object.assign(this.d,x)}catch(e){}for(const k of ['round','watched','signs','cases','lessons'])if(!this.d[k])this.d[k]={};if(!this.d.test)this.d.test={best:0};if(!this.d.hard)this.d.hard={best:0,pass:0,tries:0};if(!this.d.bx)this.d.bx={}},
 save(){try{localStorage.setItem(KEY,JSON.stringify(this.d))}catch(e){}},
 round(r,score,pass){const o=this.d.round[r]||{best:0,pass:false};o.best=Math.max(o.best,score);o.pass=o.pass||pass;this.d.round[r]=o;this.save()},
 roundWatched(r){this.d.watched[r]=1;this.save()},
 caseResult(id,mode,pass){const o=this.d.cases[id]||{};if(mode==='learn')o.watched=1;else{o.tries=(o.tries||0)+1;if(pass)o.pass=1}this.d.cases[id]=o;this.save()},
 sign(id,ok){const b=this.d.signs[id]||0;this.d.signs[id]=ok?Math.min(5,b+1):0;this.save()},
 lesson(id){this.d.lessons[id]=1;this.save()},
 learned(){const S=OD.SIGNS||{},d=this.d.signs;return Object.keys(d).filter(k=>S[k]&&d[k]>=3).length},
 reset(){this.d.round={};this.d.watched={};this.d.signs={};this.d.cases={};this.d.lessons={};this.d.test={best:0};this.d.hard={best:0,pass:0,tries:0};this.d.bx={};this.save()},
 bx(side,pass,hints){const o=this.d.bx[side]||{tries:0,pass:0,solo:0};o.tries++;if(pass){o.pass=1;if(!hints)o.solo=1}this.d.bx[side]=o;this.save()}};
Store.load();OD.Store=Store;

/* ---------- small helpers ---------- */
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('show'),2400)}
function copyText(txt,done){const ok=()=>toast(done);if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(txt).then(ok,fallback);else fallback();
 function fallback(){const i=document.createElement('textarea');i.value=txt;i.setAttribute('readonly','');i.style.position='fixed';i.style.opacity='0';document.body.appendChild(i);i.select();try{document.execCommand('copy');ok()}catch(e){}i.remove()}}
function src(ids){if(!ids||!ids.length)return '';return `<span class="src">${t('src')}: ${ids.map(id=>{const s=OD.C.src[id];return `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(L(s))}</a>`}).join(OD.lang==='ar'?'، ':', ')}</span>`}
const sign=(id,label)=>OD.signImg(id,label==null?OD.signName(id):label,'');
const isWide=id=>{const s=OD.SIGNS[id];return !!(s&&(s.g==='mark'||s.w))};
const nSigns=()=>OD.SIGN_IDS.length;
const CASES=()=>OD.Sim?OD.Sim.cases:[];
const seg=(name,items,cur)=>`<div class="seg" role="group" data-seg="${name}">${items.map(([v,lab])=>`<button type="button" data-v="${v}" aria-pressed="${String(v)===String(cur)}">${lab}</button>`).join('')}</div>`;
function dashes(n,filled,cls,seen){let h='';for(let i=0;i<n;i++)h+=`<i${i<filled?' class="on"':i<filled+(seen||0)?' class="half"':''}></i>`;return `<span class="dashes${cls?' '+cls:''}" aria-hidden="true">${h}</span>`}
function ring(v,max,label,size){const f=max?Math.min(1,v/max):0;return `<span class="ring" style="--sz:${size}px"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" class="rg-bg"/>${f>0?`<circle cx="50" cy="50" r="42" class="rg-fg" style="--da:${(263.9*f).toFixed(1)}" transform="rotate(-90 50 50)"/>`:''}</svg><b>${label}</b></span>`}
function bxCard(){const o=Store.d.bx||{},n=['R','L'].filter(k=>(o[k]||{}).pass).length;
 return `<a class="free bxc" href="#road/barrels"><img src="img/barrels.webp?v=5" alt="" loading="lazy" width="960" height="400">${n?`<span class="cc-st${n===2?' ok':''}">${n===2?IC.check:'1/2'}</span>`:''}<span class="free-tx"><b>${t('bx_title')}</b><span>${t('bx_card_s')}</span></span><span class="free-go">${IC.play}</span></a>`}
const row=(href,icon,label,color)=>`<a class="row" href="${href}"><span class="row-ic ${color}">${IC[icon]}</span><b>${label}</b>${IC.chev}</a>`;
function mountScenes(root){if(!OD.Scene)return;for(const el of $$('.scene[data-scene]',root))OD.Scene.mount(el,el.dataset.scene,el.dataset.arg,el.dataset.vb)}
const waLink=()=>`https://wa.me/${OD.COACH.wa}?text=${encodeURIComponent(t('waText'))}`;

/* ---------- bottom sheet ---------- */
const sheet=$('#sheet');
function openSheet(html){$('.sh-body',sheet).innerHTML=html;$('.sh-close',sheet).textContent=t('sg_close');sheet.style.transform='';
 if(sheet.showModal){if(!sheet.open)sheet.showModal()}else sheet.setAttribute('open','');requestAnimationFrame(()=>sheet.classList.add('open'))}
/* language picker: each language written in its own script */
const GLOBE='<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.9 5.8 3.9 9s-1.3 6.2-3.9 9c-2.6-2.8-3.9-5.8-3.9-9S9.4 5.8 12 3z"/>';
function openLang(){openSheet(`<h2>${t('language')}</h2><div class="lopts">${OD.LANGS.map(([k,n])=>`<button type="button" class="lopt" data-lang="${k}" lang="${k}" aria-pressed="${k===OD.lang}"><span>${n}</span>${k===OD.lang?I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'):''}</button>`).join('')}</div>`)}
function closeSheet(){if(!sheet.hasAttribute('open'))return;sheet.classList.remove('open');sheet.style.transform='';setTimeout(()=>{if(sheet.close)sheet.close();else sheet.removeAttribute('open')},RM?0:240)}
sheet.addEventListener('click',e=>{if(e.target===sheet)closeSheet()});
sheet.addEventListener('cancel',e=>{e.preventDefault();closeSheet()});
{let y0=null,dy=0;const body=$('.sh-body',sheet);
 sheet.addEventListener('touchstart',e=>{y0=body.scrollTop<=0?e.touches[0].clientY:null;dy=0},{passive:true});
 sheet.addEventListener('touchmove',e=>{if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy>0){sheet.style.transition='none';sheet.style.transform=`translateY(${dy}px)`}},{passive:true});
 sheet.addEventListener('touchend',()=>{if(y0==null)return;sheet.style.transition='';if(dy>90)closeSheet();else sheet.style.transform='';y0=null})}

/* ---------- static words ---------- */
function applyStatic(){
 document.documentElement.lang=OD.lang;document.documentElement.dir=OD.lang==='ar'?'rtl':'ltr';
 document.title=t('docTitle');
 const lb=$('.langbtn');if(lb)lb.innerHTML=I(GLOBE)+`<span lang="${OD.lang}">${OD.LANGS.find(x=>x[0]===OD.lang)[2]}</span>`;
 $$('[data-t]').forEach(el=>{el.textContent=t(el.dataset.t)});
 $$('[data-ta]').forEach(el=>{el.setAttribute('aria-label',t(el.dataset.ta))});
}

/* ---------- home ---------- */
function seenCases(){return CASES().filter(id=>{const c=Store.d.cases[id];return c&&!c.pass&&(c.watched||c.tries)}).length}
function nextCase(){const ids=CASES();for(let i=0;i<ids.length;i++)if(!(Store.d.cases[ids[i]]||{}).pass)return i;return -1}
function renderHome(){
 const n=OD.COACH,ids=CASES(),passed=ids.filter(id=>(Store.d.cases[id]||{}).pass).length,nx=nextCase(),started=passed>0||ids.some(id=>Store.d.cases[id]);
 const LS=OD.C.lessons,ld=LS.filter(l=>Store.d.lessons[l.id]).length,best=Store.d.test.best||0;
 $('#v-home').innerHTML=`<div class="wrap">
 <section class="coach" aria-label="${esc(t('coachName'))}">
  <span class="coach-av" aria-hidden="true">${WHEEL}</span>
  <div class="coach-tx"><h2>${t('coachName')}</h2><p>${t('coachRole')}</p></div>
  <a class="coach-num" href="tel:${n.tel}" dir="ltr" aria-label="${esc(t('call')+' '+n.show)}">${n.show}</a>
  <div class="coach-act"><a class="fab call" href="tel:${n.tel}" aria-label="${esc(t('call'))}">${IC.phone}</a><a class="fab wa" href="${waLink()}" target="_blank" rel="noopener" aria-label="${esc(t('whatsapp'))}">${IC.wa}</a><button type="button" class="fab cp" data-copy="${n.show}" aria-label="${esc(t('copyNum'))}">${IC.copy}</button></div>
 </section>
 <section class="hero">
  <div class="hero-media"><img src="img/hero.webp?v=3" alt="" width="960" height="792" decoding="async"><div class="hero-live" id="heroLive"></div></div>
  <div class="hero-body">
   <h1>${t('tile_round_t')}</h1>
   <p class="hero-sub">${nx<0?t('h_allDone'):t('h_caseN',{i:nx+1,n:ids.length})+': '+esc(L(OD.C.cases[ids[nx]].t))}</p>
   ${dashes(ids.length,passed,'',seenCases())}
   <div class="hero-act"><button type="button" class="btn go" data-case="${ids[nx<0?0:nx]}">${IC.play}<span>${t(started?'h_continue':'h_start')}</span></button><a class="btn glass" href="#round">${t('h_allCases')}</a></div>
  </div>
 </section>
 <div class="duo">
  <a class="tile t-signs" href="#signs"><span class="tile-art">${sign('stop','')}${sign('rbwarn','')}${sign('rbman','')}</span><b>${t('tab_signs')}</b><span class="tile-meta">${Store.learned()}/${nSigns()}</span></a>
  <a class="tile t-road" href="#road"><span class="tile-art scene" data-scene="lc4" data-vb="60 95 200 110"></span><b>${t('tab_road')}</b><span class="tile-meta">${ld}/${LS.length}</span></a>
 </div>
 ${bxCard()}
 <a class="banner" href="#test">${ring(best,20,best||'?',58)}<span class="bn-tx"><b>${t('h_test_t')}</b><span>${best?t('h_test_best',{b:best}):t('h_test_new')}</span></span><span class="bn-go">${IC.chev}</span></a>
 <section class="sec"><h2 class="sec-h">${t('h_oman')}</h2><div class="hscroll">${OD.C.oman.map((o,i)=>`<button type="button" class="ocard" data-oman="${i}"><span class="oc-art">${OMAN_ICON[o.i]||sign(o.i,'')}</span><b>${L(o.h)}</b></button>`).join('')}</div></section>
 <nav class="rows" aria-label="${esc(t('more'))}">${row('#home/fines','fine',t('row_fines'),'c-red')}${row('#home/licence','lic',t('row_lic'),'c-blue')}${row('#home/tips','tips',t('row_tips'),'c-amber')}${row('#home/settings','set',t('row_set'),'c-ink')}${row('#home/sources','book',t('row_src'),'c-green')}</nav>
 <p class="foot">${t('coachNote')}</p></div>`;
 mountScenes($('#v-home'));
}
function openOman(i){const o=OD.C.oman[i];if(!o)return;openSheet(`<div class="sh-art">${OMAN_ICON[o.i]||sign(o.i,'')}</div><h2>${L(o.h)}</h2><p>${L(o.p)}</p>${src(o.src)}`)}

/* ---------- roundabout ---------- */
const RCOL=['#1f8f4e','#1f4fa3','#d98a00','#a31f34'],RS={seg:'cases',exit:2};
function renderRound(){
 const ids=CASES(),st=Store.d.cases,passed=ids.filter(id=>(st[id]||{}).pass).length;
 $('#v-round').innerHTML=`<div class="wrap"><header class="scr-h"><h1>${t('tile_round_t')}</h1>${seg('rseg',[['cases',t('tab_cases')],['how',t('seg_how')]],RS.seg)}</header>
 <div id="rCases"${RS.seg!=='cases'?' hidden':''}>
  <div class="prog-line">${dashes(ids.length,passed,'',seenCases())}<b>${passed}/${ids.length}</b></div>
  <div class="cgrid">${ids.map((id,i)=>{const s=st[id]||{};return `<button type="button" class="ccard" data-case="${id}"><span class="cc-img"><img src="img/cases/${id}.webp?v=3" alt="" loading="lazy" width="480" height="300"><span class="cc-n">${i+1}</span>${s.pass?`<span class="cc-st ok" title="${esc(t('c_passed'))}">${IC.check}</span>`:s.watched||s.tries?`<span class="cc-st" title="${esc(t('c_watched'))}">${IC.eye}</span>`:''}<span class="cc-play">${IC.play}</span></span><b>${esc(L(OD.C.cases[id].t))}</b></button>`}).join('')}</div>
  <button type="button" class="free" data-case="free"><img src="img/free.webp?v=3" alt="" loading="lazy" width="960" height="400"><span class="free-tx"><b>${t('tab_free')}</b><span>${t('free_s')}</span></span><span class="free-go">${IC.play}</span></button>
 </div>
 <div id="rHow"${RS.seg!=='how'?' hidden':''}>
  <div class="how-stage scene" id="howScene"></div>
  <div class="exits" role="group" aria-label="${esc(t('how_pick'))}">${[1,2,3,4].map(k=>`<button type="button" data-exit="${k}" style="--c:${RCOL[k-1]}" aria-pressed="${RS.exit===k}"><i>${k}</i>${t('r'+k)}</button>`).join('')}</div>
  <div class="facts" id="howFacts"></div>
  <nav class="rows">${row('#round/rules','book',t('how_more'),'c-blue')}</nav>
 </div></div>`;
 if(RS.seg==='how')mountHow();
}
function mountHow(){const el=$('#howScene');if(!el)return;if(OD.Scene)OD.Scene.mount(el,'rb',RS.exit);const r=OD.C.round.routes[RS.exit-1];
 $('#howFacts').innerHTML=[['col_lane',r.lane],['col_in',r.inn],['col_out',r.out]].map(([k,v])=>`<div class="fact"><span>${t(k)}</span><b>${L(v)}</b></div>`).join('')}
function planSvg(){
 const D2R=Math.PI/180,S=4.1,X=x=>(160+x*S).toFixed(1),Y=y=>(160-y*S).toFixed(1),armP=(th,tt,s)=>{const a=th*D2R;return [Math.cos(a)*tt-Math.sin(a)*s,Math.sin(a)*tt+Math.cos(a)*s]},ringP=(r,d)=>[r*Math.cos(d*D2R),r*Math.sin(d*D2R)];
 const pl=pts=>pts.map((p,i)=>(i?'L':'M')+X(p[0])+' '+Y(p[1])).join(' ');
 let g=`<rect width="320" height="320" fill="#F1DCAB"/>`;
 for(const th of [0,90,180,270])g+=`<path d="${pl([armP(th,45,-9),armP(th,45,9),armP(th,18,9),armP(th,18,-9)])}Z" fill="#3c434c"/>`;
 g+=`<circle cx="160" cy="160" r="${22*S}" fill="#3c434c"/><circle cx="160" cy="160" r="${13.2*S}" fill="#7fb05a" stroke="#e3dccb" stroke-width="3"/><circle cx="160" cy="160" r="${18*S}" fill="none" stroke="#f4f4f4" stroke-width="1.2" stroke-dasharray="6 7"/>`;
 for(const th of [0,90,180,270])g+=`<path d="${pl([armP(th,23.6,1.4),armP(th,45,1.4),armP(th,45,-1.4),armP(th,23.6,-1.4)])}Z" fill="#e3dccb"/><path d="${pl([armP(th,23.6,5),armP(th,45,5)])}" stroke="#f4f4f4" stroke-width="1.2"/><path d="${pl([armP(th,26,-5),armP(th,45,-5)])}" stroke="#f4f4f4" stroke-width="1.2" stroke-dasharray="5 6"/>`;
 const route=k=>{const lane=k<=2?'R':'L',r=lane==='R'?20:16,s=lane==='R'?6.8:3.2,x=270+90*k,a0=270+(lane==='R'?27:21),a1=x-(lane==='R'?40:38),pts=[armP(270,44,s),armP(270,23.6,s)];
  for(let a=a0;a<=a1;a+=4)pts.push(ringP(r,a));pts.push(ringP(r,a1),armP(x,24.6,-s),armP(x,44,-s));return pts};
 for(let k=4;k>=1;k--)g+=`<path d="${pl(route(k))}" fill="none" stroke="${RCOL[k-1]}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" opacity=".95"/>`;
 for(let k=1;k<=4;k++){const p=armP(270+90*k,33,-12.5);g+=`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="10" fill="${RCOL[k-1]}"/><text x="${X(p[0])}" y="${(+Y(p[1])+4.5).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="Alexandria,Arial,sans-serif">${k}</text>`}
 return `<svg viewBox="0 0 320 320" class="plan" role="img" aria-label="${esc(t('plan_cap'))}">${g}</svg>`;
}
function rulesHtml(){const R=OD.C.round;
 return `<div class="pcard"><p>${L(R.intro)}</p>${src(R.intro.src)}</div>
 <figure class="pfig">${planSvg()}<figcaption>${t('plan_cap')}</figcaption></figure>
 <div class="routes">${R.routes.map((r,i)=>`<article class="rt" style="--c:${RCOL[i]}"><h3><i>${r.n}</i>${L(r.name)}</h3><dl><dt>${t('col_lane')}</dt><dd>${L(r.lane)}</dd><dt>${t('col_in')}</dt><dd>${L(r.inn)}</dd><dt>${t('col_out')}</dt><dd>${L(r.out)}</dd></dl></article>`).join('')}</div>
 <h2 class="psec-h">${t('steps_title')}</h2><ol class="timeline">${R.steps.map(s=>`<li><p>${L(s)}</p></li>`).join('')}</ol>${src(['jp','lnk'])}
 <div class="pcard note-ic"><span>${sign('rbwarn','')}</span><div><h3>${L(R.warn.h)}</h3><p>${L(R.warn.p)}</p>${src(R.warn.src)}</div></div>
 <div class="pcard note-ic"><span>${sign('rbman','')}</span><div><h3>${L(R.miss.h)}</h3><p>${L(R.miss.p)}</p>${src(R.miss.src)}</div></div>`}

/* ---------- road: animated lessons and tools ---------- */
function renderRoad(){
 const LS=OD.C.lessons;
 $('#v-road').innerHTML=`<div class="wrap"><header class="scr-h"><h1>${t('tile_road_t')}</h1></header>${bxCard()}
 <div class="lessons">${LS.map(l=>{const ok=Store.d.lessons[l.id];return `<a class="lesson" href="#road/${l.id}"><span class="ls-art scene" data-scene="${l.th[0]}" data-vb="${l.th[1]}"></span><span class="ls-tx"><b>${esc(L(l.t))}</b><span>${t('l_slides',{n:l.slides.length})}</span></span>${ok?`<span class="ls-ok">${IC.check}</span>`:`<span class="ls-go">${IC.play}</span>`}</a>`}).join('')}</div>
 <div class="duo tools"><a class="tool" href="#road/stop"><span class="row-ic c-red">${IC.gauge}</span><b>${t('tool_stop')}</b></a><a class="tool" href="#road/limits"><span class="row-ic c-blue">${IC.limit}</span><b>${t('tool_lim')}</b></a></div>
 <nav class="rows">${row('#road/guide','book',t('road_more'),'c-ink')}</nav></div>`;
 mountScenes($('#v-road'));
}
let ST=null,voiceOn=false;try{voiceOn=localStorage.getItem('od.voice')==='1'}catch(e){}
const canSpeak='speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined';
function hush(){if(canSpeak)try{speechSynthesis.cancel()}catch(e){}}
function speak(txt){if(!voiceOn||!canSpeak||!txt)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.lang={ar:'ar-SA',en:'en-GB',hi:'hi-IN'}[OD.lang];u.rate=OD.lang==='en'?1:0.95;const vs=speechSynthesis.getVoices().filter(v=>v.lang&&v.lang.toLowerCase().startsWith(OD.lang));if(vs.length)u.voice=vs[0];speechSynthesis.speak(u)}catch(e){}}
function openStory(id){const l=OD.C.lessons.find(x=>x.id===id);if(!ST||ST.l!==l)ST={l,i:0};renderStory()}
function renderStory(){
 const f=$('#focus'),l=ST.l,n=l.slides.length,s=l.slides[ST.i],last=ST.i===n-1;
 f.className='focus story';f.hidden=false;
 f.innerHTML=`<header class="fc-top"><button type="button" class="ib2" data-fc-close aria-label="${esc(t('sg_close'))}">${IC.x}</button>${dashes(n,ST.i+1)}<span class="fc-count" dir="ltr">${ST.i+1}/${n}</span>${canSpeak?`<button type="button" class="ib2${voiceOn?' on':''}" data-voice aria-pressed="${voiceOn}" aria-label="${esc(t('voice'))}">${IC.vol}</button>`:''}</header>
 <div class="st-stage">${s.img?`<div class="st-img">${sign(s.img,'')}</div>`:`<div class="scene" data-scene="${s.sc}"></div>`}<button type="button" class="st-tap prev" data-st="-1" aria-label="${esc(t('prev'))}"></button><button type="button" class="st-tap next" data-st="1" aria-label="${esc(t('sg_next'))}"></button></div>
 <div class="st-cap" aria-live="polite"><span class="st-title">${esc(L(l.t))}</span><h2>${esc(L(s.c))}</h2></div>
 <footer class="fc-bot">${ST.i>0?`<button type="button" class="btn ghost" data-st="-1">${t('prev')}</button>`:''}<button type="button" class="btn ${last?'go':'primary'}" data-st="1">${last?IC.check+'<span>'+t('done')+'</span>':t('sg_next')}</button></footer>`;
 mountScenes(f);speak(L(s.c));
}
function storyStep(d){if(!ST)return;const n=ST.l.slides.length,i=ST.i+d;if(i<0)return;if(i>=n){Store.lesson(ST.l.id);const id=ST.l.id;ST=null;toast(t('story_done'));renderRoad();renderHome();goBack('#road');return}ST.i=i;renderStory()}
let gapSpeed=80,gapWet=false;
function stopCalc(kmh){const mph=kmh/1.609344;return {th:0.3*mph,br:0.0153*mph*mph}}
function stopHtml(){return `<div class="pcard stop">
 <p class="stop-num"><b id="stN">0</b><span>${t('total')}</span></p>
 <div class="stopviz" aria-hidden="true"><span class="sv-th" id="svTh"></span><span class="sv-br" id="svBr"></span></div>
 <p class="kv"><span><i class="k-th"></i>${t('think')} <b id="stTh"></b></span><span><i class="k-br"></i>${t('brake')} <b id="stBr"></b></span></p>
 <label class="rng"><span>${t('speed')} <b id="spdV" dir="ltr">${gapSpeed}</b> ${t('kmh')}</span><input type="range" id="spd" min="20" max="140" step="10" value="${gapSpeed}"></label>
 <label class="chk"><input type="checkbox" id="wet"${gapWet?' checked':''}><span>${t('wet')}</span></label>
 <p class="stop-note" id="stNote" aria-live="polite"></p></div>
 <p class="foot">${L(OD.C.road.gapNote)} ${src(['hc'])}</p>`}
function renderGap(){
 if(!$('#stN'))return;const c=stopCalc(gapSpeed),tot=c.th+c.br,total=gapWet?tot*2:tot,two=gapSpeed/3.6*2,mx=stopCalc(140),scale=100/((mx.th+mx.br)*2);
 $('#stN').textContent=(gapWet?t('atLeast')+' ':'')+Math.round(total);$('#svTh').style.width=(c.th*scale).toFixed(1)+'%';$('#svBr').style.width=((total-c.th)*scale).toFixed(1)+'%';
 $('#stTh').textContent=Math.round(c.th)+' '+t('m');$('#stBr').textContent=Math.round(total-c.th)+' '+t('m');
 $('#stNote').textContent=t('carsN',{n:Math.round(total/4)})+'. '+t('twoSec',{m:Math.round(two)})+(gapWet?' '+t('fourSec',{m:Math.round(two*2)}):'')}
function limitsHtml(){const R=OD.C.road;return `<div class="limits">${R.limits.map(([r,v])=>`<div class="lim"><span class="lim-n${String(v).length>3?' sm':''}" dir="ltr">${v}</span><b>${L(r)}</b></div>`).join('')}</div><p class="foot">${L(R.limitsNote)} ${src(R.limitsNote.src)}</p>`}
function guideHtml(){const R=OD.C.road,li=a=>a.map(x=>`<li>${L(x)}${src(x.src)}</li>`).join(''),ol=a=>`<ol class="timeline">${a.map(x=>`<li><p>${L(x)}</p></li>`).join('')}</ol>`;
 return `<h2 class="psec-h">${t('pos_title')}</h2><ul class="checks">${li(R.pos)}</ul>
 <h2 class="psec-h">${t('ref_title')}</h2>${ol(R.ref)}
 <h2 class="psec-h">${t('which_title')}</h2><ul class="checks">${li(R.which)}</ul>
 <h2 class="psec-h">${t('change_title')}</h2>${ol(R.change)}${src(R.changeSrc)}
 <h2 class="psec-h">${t('gap_title')}</h2><div class="pcard"><p>${L(R.count)}</p><p>${L(R.queue)} ${src(R.queue.src)}</p><p>${L(R.young)} ${src(R.young.src)}</p></div>`}

/* ---------- signs ---------- */
const SG={tab:'browse',group:'all',q:'',quizGroup:'all',cur:null,opts:null,ans:null,streak:0};
const gIdx=(r,k)=>OD.lang==='ar'?r[k]:OD.lang==='hi'&&r[k+4]?r[k+4]:r[k+2];
function groupName(g){const r=OD.SIGN_GROUPS.find(x=>x[0]===g);return r?gIdx(r,1):g}
function groupDesc(g){const r=OD.SIGN_GROUPS.find(x=>x[0]===g);return r?gIdx(r,2):''}
function idsOf(g){return OD.SIGN_IDS.filter(id=>g==='all'||OD.SIGNS[id].g===g)}
function renderSigns(){
 const chips=(cur,attr)=>`<div class="chips" role="group">${[['all',t('sg_all')]].concat(OD.SIGN_GROUPS.map(g=>[g[0],gIdx(g,1)])).map(([g,lab])=>`<button type="button" ${attr}="${g}" aria-pressed="${cur===g}">${lab}<small>${idsOf(g).length}</small></button>`).join('')}</div>`;
 $('#v-signs').innerHTML=`<div class="wrap"><header class="scr-h"><h1>${t('signs_title')}</h1>${seg('sgtab',[['browse',t('sg_browse')],['quiz',t('sg_quiz')]],SG.tab)}</header>
 <div id="sgBrowse"${SG.tab!=='browse'?' hidden':''}><label class="search">${IC.search}<input type="search" id="sgSearch" placeholder="${esc(t('sg_search'))}" aria-label="${esc(t('sg_search'))}" value="${esc(SG.q)}" autocomplete="off" enterkeyhint="search"></label>${chips(SG.group,'data-sgg')}<div id="sgGrid"></div>
 <p class="foot">${t('sg_credit')} <a href="${OD.SIGN_SOURCE.url}" target="_blank" rel="noopener">${t('sg_srcLink')}</a></p></div>
 <div id="sgQuiz"${SG.tab!=='quiz'?' hidden':''}><a class="hbanner" href="#test/hard"><span class="hb-ic">${IC.flame}</span><span class="bn-tx"><b>${t('ht_title')}</b><span>${t('ht_sub',{n:HN,s:HSEC})}</span></span><span class="bn-go">${IC.chev}</span></a>${chips(SG.quizGroup,'data-sgq')}<div id="sgCard"></div></div></div>`;
 renderGrid();if(SG.tab==='quiz')renderSignQuiz();
}
function renderGrid(){
 const el=$('#sgGrid');if(!el)return;const q=SG.q.trim().toLowerCase();let html='';
 for(const g of OD.SIGN_GROUPS.map(x=>x[0])){if(SG.group!=='all'&&SG.group!==g)continue;
  const ids=idsOf(g).filter(id=>{if(!q)return true;const s=OD.SIGNS[id];return (s.ar+' '+s.en+' '+s.d+' '+s.de+' '+(s.hi||'')+' '+(s.dh||'')).toLowerCase().includes(q)});if(!ids.length)continue;
  html+=`<section class="sgroup"><h2>${groupName(g)}</h2><p>${groupDesc(g)}</p><div class="sgrid${g==='mark'?' wide':''}">${ids.map(id=>`<button type="button" class="stile${isWide(id)?' w':''}" data-sign="${id}">${sign(id,'')}<span>${esc(OD.signName(id))}</span>${(Store.d.signs[id]||0)>=3?`<i class="lb" title="${esc(t('sg_learnedBadge'))}">${IC.check}</i>`:''}</button>`).join('')}</div></section>`}
 el.innerHTML=html||`<p class="empty">${t('sg_empty')}</p>`;
}
function openSign(id){const s=OD.SIGNS[id],oL=OD.lang==='en'?'ar':'en',other=oL==='en'?s.en:s.ar;
 openSheet(`<div class="sh-art${isWide(id)?' w':''}">${sign(id)}</div><span class="sh-g">${groupName(s.g)}</span><h2>${esc(OD.signName(id))}</h2><span class="sh-o" lang="${oL}" dir="auto">${esc(other)}</span><p>${esc(OD.signNote(id))}</p>`)}
function nextSign(){
 const ids=idsOf(SG.quizGroup);let tot=0;const w=ids.map(id=>{const x=Math.max(0.2,6-(Store.d.signs[id]||0)+(id===SG.cur?-5:0));tot+=x;return x});
 let r=Math.random()*tot,pick=ids[0];for(let i=0;i<ids.length;i++){r-=w[i];if(r<=0){pick=ids[i];break}}
 const g=OD.SIGNS[pick].g;let pool=ids.filter(x=>x!==pick&&OD.SIGNS[x].g===g);if(pool.length<3)pool=OD.SIGN_IDS.filter(x=>x!==pick&&OD.SIGNS[x].g===g);if(pool.length<3)pool=OD.SIGN_IDS.filter(x=>x!==pick);
 SG.cur=pick;SG.opts=shuffle([pick].concat(shuffle(pool).slice(0,3)));SG.ans=null;renderSignQuiz();
}
const fbHead=(ok,rightLab)=>ok?`<b>${IC.check}${t('sg_right')}</b>`:`<b>${IC.x}${t('sg_wrong')} ${esc(rightLab)}</b>`;
function renderSignQuiz(){
 const el=$('#sgCard');if(!el)return;if(!SG.cur||!idsOf(SG.quizGroup).includes(SG.cur)){nextSign();return}
 const done=SG.ans!=null,ok=SG.ans===SG.cur;
 el.innerHTML=`<div class="qhead"><span class="streak${SG.streak>1?' hot':''}" title="${esc(t('sg_streak',{n:SG.streak}))}">${IC.flame}<b>${SG.streak}</b></span><span>${t('sg_learned',{k:Store.learned(),n:nSigns()})}</span></div>
 <div class="q-sign${isWide(SG.cur)?' w':''}">${sign(SG.cur,'?')}</div><h2 class="q-text">${t('sg_q')}</h2>
 <div class="opts">${SG.opts.map(id=>`<button type="button" class="opt${done?(id===SG.cur?' right':id===SG.ans?' wrong':' dim'):''}" data-sgans="${id}"${done?' disabled':''}>${esc(OD.signName(id))}</button>`).join('')}</div>
 ${done?`<div class="q-after ${ok?'ok':'bad'}">${fbHead(ok,OD.signName(SG.cur))}<p>${esc(OD.signNote(SG.cur))}</p><button type="button" class="btn ${ok?'go':'primary'}" data-sgnext>${t('sg_next')}</button></div>`:''}`;
 if(done){const a=$('.q-after',el);if(a&&a.scrollIntoView)a.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'})}
}

/* ---------- practice test ---------- */
const TN=20;let TS=null;
function newTest(){
 const bank=shuffle(OD.C.quiz.map((_,i)=>i)).slice(0,15).map(i=>({k:'q',i,ord:shuffle([0,1,2])}));
 const sgn=shuffle(OD.SIGN_IDS.filter(id=>OD.SIGNS[id].g!=='mark')).slice(0,5).map(id=>{const g=OD.SIGNS[id].g;let pool=OD.SIGN_IDS.filter(x=>x!==id&&OD.SIGNS[x].g===g);if(pool.length<2)pool=OD.SIGN_IDS.filter(x=>x!==id);return {k:'s',id,opts:shuffle([id].concat(shuffle(pool).slice(0,2)))}});
 TS={qs:shuffle(bank.concat(sgn)),i:0,ok:0,ans:null,miss:[],res:[],done:false};
}
function qView(q){
 if(q.k==='q'){const Q=OD.C.quiz[q.i],T=Q[OD.lang]||(OD.lang==='hi'&&Q.en)||Q.ar;return {text:T[0],sign:Q.sign||null,opts:q.ord.map(j=>({v:j,lab:T[1][j]})),right:Q.a,expl:T[2],rightLab:T[1][Q.a]}}
 return {text:t('sg_q'),sign:q.id,opts:q.opts.map(id=>({v:id,lab:OD.signName(id)})),right:q.id,expl:OD.signNote(q.id),rightLab:OD.signName(q.id)};
}
function renderTest(){
 const best=Store.d.test.best||0,run=TS&&!TS.done&&(TS.i>0||TS.ans!=null);
 const H=Store.d.hard,hb=H.best||0,hrun=HT&&!HT.done&&(HT.i>0||HT.ans!=null);
 $('#v-test').innerHTML=`<div class="wrap"><header class="scr-h"><h1>${t('tab_test')}</h1></header><div class="tcards">
 <article class="tcard">${ring(best,TN,best||'?',92)}<div class="tc-tx"><h2>${t('test_title')}</h2><div class="chipline"><span>${t('t_chip_q')}</span><span>${t('t_chip_pass')}</span></div></div>
  <div class="tc-act">${run?`<a class="btn primary" href="#test/run">${t('t_resume')} <span dir="ltr">${TS.i+1}/${TN}</span></a><button type="button" class="btn ghost" data-t-start>${t('t_restart')}</button>`:`<button type="button" class="btn primary" data-t-start>${IC.play}<span>${t('test_start')}</span></button>`}</div></article>
 <article class="tcard hard">${ring(hb,HN,hb||'?',92)}<div class="tc-tx"><h2>${t('ht_title')}</h2><div class="chipline"><span>${t('ht_chip_q',{n:HN})}</span><span>${t('ht_chip_t',{s:HSEC})}</span><span>${t('ht_chip_pass',{p:HPASS})}</span></div></div>
  <div class="tc-act">${hrun?`<a class="btn call" href="#test/hard">${t('t_resume')} <span dir="ltr">${HT.i+1}/${HN}</span></a><button type="button" class="btn ghost" data-h-start>${t('t_restart')}</button>`:`<button type="button" class="btn call" data-h-start>${IC.flame}<span>${t('ht_start')}</span></button>`}</div></article>
 </div><p class="foot">${t('t_notOfficial')}</p></div>`;
}
function renderRun(){
 const f=$('#focus');f.className='focus quizrun';f.hidden=false;
 const top=`<header class="fc-top"><button type="button" class="ib2" data-fc-close aria-label="${esc(t('sg_close'))}">${IC.x}</button><span class="dashes tight" aria-hidden="true">${TS.qs.map((_,i)=>`<i class="${i<TS.res.length?(TS.res[i]?'on':'bad'):i===TS.i&&!TS.done?'cur':''}"></i>`).join('')}</span><span class="fc-count" dir="ltr">${Math.min(TS.i+1,TN)}/${TN}</span></header>`;
 if(TS.done){const pass=TS.ok>=16;
  f.innerHTML=top+`<div class="result">${ring(TS.ok,TN,TS.ok,150)}<h2 class="verdict ${pass?'ok':'bad'}">${t(pass?'test_pass':'test_fail')}</h2><p class="res-sub">${t('test_score',{s:TS.ok,n:TN})}</p>
  <div class="res-act"><button type="button" class="btn primary" data-t-start>${t('test_again')}</button><button type="button" class="btn ghost" data-fc-close>${t('sg_close')}</button></div>
  <div class="cta"><b>${t('test_cta')}</b><span>${t('test_cta2')}</span><div class="cta-act"><a class="btn call" href="tel:${OD.COACH.tel}">${IC.phone}<span dir="ltr">${OD.COACH.show}</span></a><a class="btn wa" href="${waLink()}" target="_blank" rel="noopener">${IC.wa}<span>${t('whatsapp')}</span></a></div></div>
  ${TS.miss.length?`<h3 class="psec-h">${t('test_review')}</h3><ul class="review">${TS.miss.map(q=>{const v=qView(q);return `<li>${v.sign?sign(v.sign,''):''}<div><b>${esc(v.text)}</b><p>${esc(v.rightLab)}. ${esc(v.expl)}</p></div></li>`}).join('')}</ul>`:''}</div>`;return}
 const q=TS.qs[TS.i],v=qView(q),done=TS.ans!=null,ok=done&&TS.ans===v.right;
 f.innerHTML=top+`<div class="q-body">${v.sign?`<div class="q-sign${isWide(v.sign)?' w':''}">${sign(v.sign,'?')}</div>`:''}<h2 class="q-text">${esc(v.text)}</h2>
 <div class="opts">${v.opts.map(o=>`<button type="button" class="opt${done?(o.v===v.right?' right':o.v===TS.ans?' wrong':' dim'):''}" data-tans="${o.v}"${done?' disabled':''}>${esc(o.lab)}</button>`).join('')}</div></div>
 ${done?`<footer class="q-fb ${ok?'ok':'bad'}"><div class="q-fb-in">${fbHead(ok,v.rightLab)}<p>${esc(v.expl)}</p><button type="button" class="btn ${ok?'go':'primary'}" data-t-next>${TS.i===TN-1?t('test_finish'):t('test_next')}</button></div></footer>`:''}`;
}

/* ---------- hard signs test: 30 signs, a clock on every question, look-alike choices ---------- */
const HN=30,HSEC=15,HPASS=27;let HT=null,hRaf=0;
/* signs that are easy to mix up: wrong answers come from here first */
const FAM=[['stop','give','mStop','mGive','lRed'],['zbend','dblL','dblR','bendR','bendL'],['narrowR','twoway','dualEnd','divert'],['ascent','descent','headroom'],
 ['tjunc','cross','rbwarn','dead'],['hump','bumpy','sand','rocks'],['cyclists','animals','plane','noped','nohorse'],['maxWt','maxLen','maxH','maxW','limit'],
 ['noped','nobus','nohorse','closed','nohorn'],['endAll','endLimit','endNoOver','endNoOverT','limit'],['count300','count200','count100'],['rbAnti','rbClock','rbman','rbwarn'],
 ['motorway','motorwayEnd','dead','oneway'],['firstaid','hosp','phone','fuel','mechanic','camp'],['park','parkDis','bus','mParkYes','mDisabled','mBusOnly'],
 ['oneway','ahead','mOneWay','aheadl','aheadr'],['right','left','turnR','turnL','uturnM'],['keepr','keepl','either','trucksRight'],
 ['lRed','lAmber','lGreen','lStd','lPed','lCycle','lArrows'],['mDash','mWarnDash','mSolid','mSolidDash','mDblDash','mDouble'],
 ['mNoPark','mLoad','mBusOnly','mParkYes','mDisabled'],['mStop','mGive','mTurnGap','mBox','mHatch','mRumble','mWadiPosts','mOneWay'],['places','subway','dead','motorway']];
const HQUOTA={prio:1,warn:7,proh:3,end:2,info:6,mand:4,light:2,mark:5};
function likeOf(id){const out=new Set();for(const f of FAM)if(f.includes(id))for(const x of f)if(x!==id&&OD.SIGNS[x])out.add(x);return [...out]}
function distract(id,n,sameShape){
 const wide=isWide(id),fit=x=>x!==id&&(!sameShape||isWide(x)===wide);let a=shuffle(likeOf(id).filter(fit));
 if(a.length<n){const g=OD.SIGNS[id].g;a=a.concat(shuffle(OD.SIGN_IDS.filter(x=>fit(x)&&!a.includes(x)&&OD.SIGNS[x].g===g)))}
 if(a.length<n)a=a.concat(shuffle(OD.SIGN_IDS.filter(x=>fit(x)&&!a.includes(x))));return a.slice(0,n)}
function newHard(){
 let ids=[];
 for(const g in HQUOTA){const P=idsOf(g),W=P.map(id=>(Store.d.signs[id]||0)>=3?1:2.2);   /* signs you have not learned yet come up more */
  for(let k=0;k<HQUOTA[g]&&P.length;k++){let r=Math.random()*W.reduce((a,b)=>a+b,0),i=0;for(;i<P.length-1;i++){r-=W[i];if(r<=0)break}ids.push(P[i]);P.splice(i,1);W.splice(i,1)}}
 HT={qs:shuffle(ids).map(id=>{const k=Math.random()<0.5?'i':'n';return {k,id,opts:shuffle([id].concat(distract(id,3,k==='n')))}}),i:0,ok:0,ans:null,res:[],miss:[],done:false,left:HSEC,t0:0,used:0};
 Store.d.hard.tries=(Store.d.hard.tries||0)+1;Store.save()}
function hStop(){if(hRaf)cancelAnimationFrame(hRaf);hRaf=0}
function hTick(now){hRaf=0;if(!HT||HT.done||HT.ans!=null||cur.sub!=='hard')return;
 const dt=Math.min(0.25,Math.max(0,(now-HT.t0)/1000));HT.t0=now;HT.left-=dt;HT.used+=dt;   /* a hidden page gets no frames, so the clock waits */
 if(HT.left<=0){HT.left=0;hAnswer('_t');return}
 const c=$('#hClock');if(c){c.style.setProperty('--f',(HT.left/HSEC).toFixed(4));c.classList.toggle('warn',HT.left<=5);c.classList.toggle('alarm',HT.left<=3);const n=$('b',c),v=String(Math.ceil(HT.left));if(n.textContent!==v)n.textContent=v}
 hRaf=requestAnimationFrame(hTick)}
function hAnswer(v){const q=HT.qs[HT.i];hStop();HT.ans=v;const ok=v===q.id;HT.res[HT.i]=ok;if(ok)HT.ok++;else{HT.miss.push(q);if(navigator.vibrate)try{navigator.vibrate(60)}catch(_){}}Store.sign(q.id,ok);renderHard()}
const mmss=s=>`<span dir="ltr">${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}</span>`;
function renderHard(){
 const f=$('#focus');f.className='focus quizrun hardrun';f.hidden=false;hStop();
 const top=`<header class="fc-top"><button type="button" class="ib2" data-fc-close aria-label="${esc(t('sg_close'))}">${IC.x}</button><span class="dashes tight" aria-hidden="true">${HT.qs.map((_,i)=>`<i class="${i<HT.res.length?(HT.res[i]?'on':'bad'):i===HT.i&&!HT.done?'cur':''}"></i>`).join('')}</span><span class="fc-count" dir="ltr">${Math.min(HT.i+1,HN)}/${HN}</span></header>`;
 if(HT.done){const pass=HT.ok>=HPASS;
  f.innerHTML=top+`<div class="result">${ring(HT.ok,HN,HT.ok,150)}<h2 class="verdict ${pass?'ok':'bad'}">${t(pass?'ht_pass':'ht_fail',{p:HPASS})}</h2><p class="res-sub">${t('ht_score',{s:HT.ok,n:HN,m:mmss(HT.used)})}</p>
  <div class="res-act"><button type="button" class="btn primary" data-h-start>${t('test_again')}</button><button type="button" class="btn ghost" data-fc-close>${t('sg_close')}</button></div>
  <div class="cta"><b>${t('test_cta')}</b><span>${t('test_cta2')}</span><div class="cta-act"><a class="btn call" href="tel:${OD.COACH.tel}">${IC.phone}<span dir="ltr">${OD.COACH.show}</span></a><a class="btn wa" href="${waLink()}" target="_blank" rel="noopener">${IC.wa}<span>${t('whatsapp')}</span></a></div></div>
  ${HT.miss.length?`<h3 class="psec-h">${t('test_review')}</h3><ul class="review">${HT.miss.map(q=>`<li><span class="rv-art${isWide(q.id)?' w':''}">${sign(q.id,'')}</span><div><b>${esc(OD.signName(q.id))}</b><p>${esc(OD.signNote(q.id))}</p></div></li>`).join('')}</ul>`:''}</div>`;return}
 const q=HT.qs[HT.i],done=HT.ans!=null,ok=done&&HT.ans===q.id,late=HT.ans==='_t';
 const st=id=>done?(id===q.id?' right':id===HT.ans?' wrong':' dim'):'';
 const clock=`<div class="hclock${done?' stop':''}" id="hClock" style="--f:${(HT.left/HSEC).toFixed(4)}"><i></i><b>${Math.ceil(HT.left)}</b></div>`;
 const body=q.k==='i'
  ?`<div class="q-sign${isWide(q.id)?' w':''}">${sign(q.id,'?')}</div><h2 class="q-text">${t('sg_q')}</h2><div class="opts">${q.opts.map(id=>`<button type="button" class="opt${st(id)}" data-hans="${id}"${done?' disabled':''}>${esc(OD.signName(id))}</button>`).join('')}</div>`
  :`<h2 class="q-text hq-name"><span>${t('ht_pick')}</span>${esc(OD.signName(q.id))}</h2><div class="hgrid${isWide(q.id)?' w':''}">${q.opts.map((id,i)=>`<button type="button" class="hopt${st(id)}" data-hans="${id}"${done?' disabled':''} aria-label="${i+1}">${sign(id,'')}${done?`<span>${esc(OD.signName(id))}</span>`:''}</button>`).join('')}</div>`;
 f.innerHTML=top+clock+`<div class="q-body">${body}</div>
 ${done?`<footer class="q-fb ${ok?'ok':'bad'}"><div class="q-fb-in">${ok?`<b>${IC.check}${t('sg_right')}</b>`:`<b>${IC.x}${late?t('ht_late'):t('sg_wrong')} ${esc(OD.signName(q.id))}</b>`}<p>${esc(OD.signNote(q.id))}</p><button type="button" class="btn ${ok?'go':'primary'}" data-h-next>${HT.i===HN-1?t('test_finish'):t('test_next')}</button></div></footer>`:''}`;
 if(!done){HT.t0=performance.now();hRaf=requestAnimationFrame(hTick)}
}

/* ---------- pages that open from a list row ---------- */
let deferredPrompt=null;
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function settingsHtml(){
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),th=Store.d.theme||'auto';
 return `<div class="pcard set"><div class="setrow"><span>${t('language')}</span>${seg('lang',OD.LANGS.map(([k,n])=>[k,`<span lang="${k}">${n}</span>`]),OD.lang)}</div>
 <div class="setrow"><span>${t('theme')}</span>${seg('theme',['auto','light','dark'].map(x=>[x,t('th_'+x)]),th)}</div></div>
 <div class="pcard set"><div class="setrow"><span>${t('app_title')}</span>
 ${standalone()?`<p class="ok-line">${IC.check}${t('installed')}</p>`:`<button type="button" class="btn primary" id="installBtn">${IC.down}<span>${t('install')}</span></button><p class="help" id="installHelp"${deferredPrompt?' hidden':''}>${t(ios?'ios_help':'and_help')}</p>`}
 <button type="button" class="btn" id="shareBtn">${IC.share}<span>${t('share')}</span></button><p class="help">${t('offline_ok')}</p></div></div>
 <div class="pcard set"><div class="setrow"><span>${t('set_progress')}</span><p class="help">${t('prog_local')}</p><button type="button" class="btn" id="resetBtn">${t('resetProg')}</button></div></div>
 <p class="foot">${t('appName')}. ${t('set_about')}.</p>`}
const SUB={
 'home/fines':()=>({title:t('row_fines'),html:`${OD.C.fines.map(f=>`<article class="pcard"><h3>${L(f.o)}</h3><p>${L(f.w)}</p>${src(f.src)}</article>`).join('')}<p class="foot">${t('fines_note')}</p>`}),
 'home/licence':()=>({title:t('row_lic'),html:`<ol class="timeline">${OD.C.licence.map(s=>`<li><h3>${L(s.h)}</h3><p>${L(s.p)}</p>${src(s.src)}</li>`).join('')}</ol>`}),
 'home/tips':()=>({title:t('row_tips'),html:`<ul class="checks">${OD.C.tips.map(x=>`<li>${L(x)}</li>`).join('')}</ul><p class="foot">${t('tips_note')} ${src(['ex'])}</p>`}),
 'home/settings':()=>({title:t('row_set'),html:settingsHtml()}),
 'home/sources':()=>({title:t('row_src'),html:`<div class="rows links">${OD.C.srcOrder.map(id=>{const s=OD.C.src[id];return `<a class="row" href="${esc(s.url)}" target="_blank" rel="noopener"><b>${esc(L(s))}</b>${IC.chev}</a>`}).join('')}</div><p class="foot">${t('disclaimer')}</p>`}),
 'round/rules':()=>({title:t('steps_title'),html:rulesHtml()}),
 'road/guide':()=>({title:t('road_more'),html:guideHtml()}),
 'road/stop':()=>({title:t('tool_stop'),html:stopHtml(),after:renderGap}),
 'road/limits':()=>({title:t('tool_lim'),html:limitsHtml()})
};

/* ---------- the live 3D roundabout on the home screen ---------- */
const liveOK=()=>!liveBlocked&&!RM&&!!window.THREE&&!(navigator.connection&&navigator.connection.saveData)&&!(navigator.deviceMemory&&navigator.deviceMemory<2);
let liveSeen=false,liveBlocked=false,heroVisible=true,heroIO=null,heroEl=null;
function heroSync(){
 if(!OD.Sim||OD.Sim.isOpen())return;const h=$('#heroLive');
 if(h!==heroEl&&window.IntersectionObserver){if(!heroIO)heroIO=new IntersectionObserver(es=>{const v=es[es.length-1].isIntersecting;if(v!==heroVisible){heroVisible=v;heroRun()}},{threshold:0.05});heroIO.disconnect();heroEl=h;if(h)heroIO.observe(h)}
 heroRun();
}
function heroRun(){
 if(!OD.Sim||OD.Sim.isOpen())return;const h=$('#heroLive');
 if(cur.tab==='home'&&!cur.sub&&!cur.focus&&!document.hidden&&heroVisible&&h&&liveOK()&&!heroRest){if(OD.Sim.attract(h)&&liveSeen)h.classList.add('on');heroArm()}
 else{OD.Sim.pause();if(!heroRest){clearTimeout(heroTimer);heroTimer=0}}
}
/* the live hero rests on its last frame after 30 s without a touch: saves battery, and gives a weak phone
   the idle time it needs for its own background work (Chrome only fetches app updates when it is idle) */
const HERO_REST=30000;let heroRest=false,heroTimer=0,heroArmAt=0;
function heroArm(){heroArmAt=Date.now();clearTimeout(heroTimer);heroTimer=setTimeout(()=>{heroTimer=0;if(OD.Sim&&!OD.Sim.isOpen()&&cur.tab==='home'&&!cur.sub){heroRest=true;OD.Sim.pause()}},HERO_REST)}
function heroWake(){if(heroRest){heroRest=false;heroRun()}else if(heroTimer&&Date.now()-heroArmAt>1000)heroArm()}
for(const k of ['pointerdown','keydown','wheel','scroll'])window.addEventListener(k,heroWake,{passive:true,capture:true});

/* ---------- navigation ---------- */
const TABS=['home','round','road','signs','test'];let cur={tab:'home',sub:null,focus:false},navCount=0;const scrollPos={};
const RENDER={home:renderHome,round:renderRound,road:renderRoad,signs:renderSigns,test:renderTest};
function parse(){const h=(location.hash||'#home').slice(1).split('/');let tab=h[0],sub=h[1]||null;if(!TABS.includes(tab)){tab='home';sub=null}return {tab,sub}}
function goBack(fallback){if(navCount>0)history.back();else location.replace(fallback)}
/* number each history entry, so Back/Forward can be told apart from a fresh tap (true = came back to an old entry) */
let hIdx=0,hMax=0;
function revisit(){let st=null;try{st=history.state}catch(e){}
 if(st&&typeof st.odi==='number'){const old=st.odi!==hIdx;hIdx=st.odi;hMax=Math.max(hMax,hIdx);return old}
 hIdx=++hMax;try{history.replaceState(Object.assign({},st,{odi:hIdx}),'')}catch(e){}return false}
function route(){
 const prev=cur,r=parse(),key=r.tab+'/'+r.sub,old=revisit();heroRest=false;
 if(!prev.sub)scrollPos[prev.tab]=window.scrollY;
 const lesson=r.tab==='road'&&!!r.sub&&OD.C.lessons.some(l=>l.id===r.sub),run=r.tab==='test'&&r.sub==='run',hard=r.tab==='test'&&r.sub==='hard',bx=r.tab==='road'&&r.sub==='barrels'&&!!OD.Barrels;
 r.focus=lesson||run||hard||bx;hStop();const sub=r.sub&&!r.focus?SUB[key]:null;
 if(r.sub&&!r.focus&&!sub){location.replace('#'+r.tab);return}
 cur=r;closeSheet();
 if(!r.sub&&(prev.tab!==r.tab||prev.sub)&&r.tab!=='signs')RENDER[r.tab]();
 for(const x of TABS)$('#v-'+x).hidden=!!sub||x!==r.tab;
 const sv=$('#v-sub');sv.hidden=!sub;
 if(sub){const d=sub();sv.innerHTML=`<div class="wrap prose">${d.html}</div>`;$('#barTitle').textContent=d.title;if(d.after)d.after();mountScenes(sv)}else sv.innerHTML='';
 document.body.classList.toggle('is-sub',!!sub);
 const f=$('#focus');
 if(lesson)openStory(r.sub);else if(run){if(!TS)newTest();renderRun()}else if(hard){if(!HT)newHard();renderHard()}else{f.hidden=true;f.innerHTML='';ST=null;hush()}
 if(bx)OD.Barrels.open();else if(OD.Barrels&&OD.Barrels.isOpen())OD.Barrels.close();
 document.documentElement.classList.toggle('focus-open',!!r.focus);
 $$('.nav a').forEach(a=>{if(a.dataset.v===r.tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 window.scrollTo(0,!r.sub&&(prev.tab===r.tab||old)?(scrollPos[r.tab]||0):0);
 const v=sub?sv:$('#v-'+r.tab);if(!r.focus&&(prev.tab!==r.tab||prev.sub!==r.sub)){v.classList.remove('enter');void v.offsetWidth;v.classList.add('enter')}
 heroSync();
}
function refresh(){renderHome();renderRound();if(cur.tab==='home'&&!cur.sub)heroSync()}
function renderAll(){applyStatic();renderHome();renderRound();renderRoad();renderSigns();renderTest();if(OD.Sim)OD.Sim.relabel();if(OD.Barrels)OD.Barrels.relabel()}
function setLang(l){OD.lang=l;try{localStorage.setItem('od.lang',l)}catch(e){}renderAll();const p=cur;cur={tab:p.tab,sub:p.sub?'~':null,focus:false};route()}
function applyTheme(){const th=Store.d.theme||'auto';document.documentElement.dataset.theme=th;const dark=th==='dark'||(th==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);$('meta[name="theme-color"]').setAttribute('content',dark?'#0B0F14':'#F2F4F7')}

/* ---------- events ---------- */
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;const d=b.dataset;
 if(d.case){e.preventDefault();if(OD.Sim)OD.Sim.open(d.case);return}
 if(d.copy){copyText(d.copy,t('copied'));return}
 if(b.classList.contains('langbtn')){openLang();return}
 if(d.lang&&b.classList.contains('lopt')){closeSheet();if(d.lang!==OD.lang)setLang(d.lang);return}
 if(b.hasAttribute('data-back')||b.hasAttribute('data-fc-close')){goBack('#'+cur.tab);return}
 if(b.hasAttribute('data-sheet-close')){closeSheet();return}
 const sg=b.closest('[data-seg]');
 if(sg&&d.v!=null){const k=sg.dataset.seg,v=d.v;
  if(k==='rseg'){RS.seg=v;renderRound()}
  else if(k==='sgtab'){SG.tab=v;renderSigns()}
  else if(k==='lang'){if(v!==OD.lang)setLang(v)}
  else if(k==='theme'){Store.d.theme=v;Store.save();applyTheme();$$('button',sg).forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}
  return}
 if(d.exit){RS.exit=+d.exit;$$('[data-exit]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));mountHow();return}
 if(d.oman!=null){openOman(+d.oman);return}
 if(d.st){storyStep(+d.st);return}
 if(b.hasAttribute('data-voice')){voiceOn=!voiceOn;try{localStorage.setItem('od.voice',voiceOn?'1':'0')}catch(_){}if(!voiceOn)hush();if(ST)renderStory();return}
 if(b.id==='resetBtn'){if(d.sure){Store.reset();TS=null;HT=null;toast(t('resetDone'));delete d.sure;b.textContent=t('resetProg');renderHome();renderRound();renderRoad();renderSigns();renderTest();return}d.sure='1';b.textContent=t('resetSure');setTimeout(()=>{if(b.isConnected&&d.sure){delete d.sure;b.textContent=t('resetProg')}},3500);return}
 if(b.id==='installBtn'){if(deferredPrompt){deferredPrompt.prompt();deferredPrompt.userChoice.finally(()=>{deferredPrompt=null})}else{const h=$('#installHelp');if(h){h.hidden=false;h.classList.add('flash')}}return}
 if(b.id==='shareBtn'){const url=location.href.split('#')[0];if(navigator.share)navigator.share({title:t('appName'),url}).catch(()=>{});else copyText(url,t('linkCopied'));return}
 if(d.sgg){SG.group=d.sgg;$$('[data-sgg]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderGrid();return}
 if(d.sgq){SG.quizGroup=d.sgq;$$('[data-sgq]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));SG.cur=null;renderSignQuiz();return}
 if(d.sign){openSign(d.sign);return}
 if(d.sgans){if(SG.ans!=null)return;SG.ans=d.sgans;const ok=SG.ans===SG.cur;SG.streak=ok?SG.streak+1:0;Store.sign(SG.cur,ok);if(navigator.vibrate&&!ok)try{navigator.vibrate(60)}catch(_){}renderSignQuiz();return}
 if(b.hasAttribute('data-sgnext')){nextSign();return}
 if(b.hasAttribute('data-t-start')){newTest();if(cur.sub==='run')renderRun();else location.hash='#test/run';return}
 if(b.hasAttribute('data-h-start')){newHard();if(cur.sub==='hard')renderHard();else location.hash='#test/hard';return}
 if(d.hans!=null&&HT&&HT.ans==null&&cur.sub==='hard'){hAnswer(d.hans);return}
 if(b.hasAttribute('data-h-next')&&HT){HT.ans=null;HT.i++;HT.left=HSEC;if(HT.i>=HN){HT.done=true;const h=Store.d.hard;h.best=Math.max(h.best||0,HT.ok);if(HT.ok>=HPASS)h.pass=1;Store.save()}renderHard();const qb=$('.q-body');if(qb)qb.scrollTop=0;return}
 if(d.tans!=null&&TS&&TS.ans==null){const q=TS.qs[TS.i],v=qView(q),raw=d.tans;TS.ans=q.k==='q'?+raw:raw;const ok=TS.ans===v.right;TS.res[TS.i]=ok;if(ok)TS.ok++;else{TS.miss.push(q);if(navigator.vibrate)try{navigator.vibrate(60)}catch(_){}}renderRun();return}
 if(b.hasAttribute('data-t-next')&&TS){TS.ans=null;TS.i++;if(TS.i>=TN){TS.done=true;Store.d.test.best=Math.max(Store.d.test.best||0,TS.ok);Store.save()}renderRun();const qb=$('.q-body');if(qb)qb.scrollTop=0;return}
 if(b.closest('.nav')&&d.v===cur.tab&&!cur.sub){e.preventDefault();window.scrollTo({top:0,behavior:RM?'auto':'smooth'});return}
});
document.addEventListener('input',e=>{
 if(e.target.id==='sgSearch'){SG.q=e.target.value;renderGrid()}
 else if(e.target.id==='spd'){gapSpeed=+e.target.value;$('#spdV').textContent=gapSpeed;renderGap()}
 else if(e.target.id==='wet'){gapWet=e.target.checked;renderGap()}
});
document.addEventListener('keydown',e=>{if(!ST||cur.sub==null)return;if(e.key==='ArrowLeft')storyStep(OD.lang==='ar'?1:-1);else if(e.key==='ArrowRight')storyStep(OD.lang==='ar'?-1:1);else if(e.key==='Escape')goBack('#road')});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;const h=$('#installHelp');if(h)h.hidden=true});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;if(cur.sub==='settings')route()});
window.addEventListener('scroll',()=>{$('#bar').classList.toggle('scrolled',window.scrollY>4)},{passive:true});
document.addEventListener('visibilitychange',()=>{if(!OD.Sim)return;if(document.hidden)OD.Sim.pause();else if(OD.Sim.isOpen())OD.Sim.resume();else{heroRest=false;heroSync()}});

/* ---------- start ---------- */
if(OD.Sim){OD.Sim.mount();OD.Sim.onChange=refresh;OD.Sim.onClose=heroSync;OD.Sim.onLive=()=>{liveSeen=true;const h=$('#heroLive');if(h)h.classList.add('on')};OD.Sim.onSlow=()=>{liveBlocked=true;const h=$('#heroLive');if(h)h.classList.remove('on')}}
if(OD.Barrels){OD.Barrels.onExit=()=>goBack('#road');OD.Barrels.onResult=(side,pass,hints)=>{Store.bx(side,pass,hints);renderRoad();renderHome()}}
applyTheme();if(matchMedia('(prefers-color-scheme: dark)').addEventListener)matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
/* the app places the scroll itself (per tab); the browser's own restore fights it on reload */
try{history.scrollRestoration='manual'}catch(e){}
renderAll();window.addEventListener('hashchange',()=>{navCount++;route()});cur={tab:'~',sub:null,focus:false};route();
{const v=$('#v-'+cur.tab);if(v&&!cur.sub&&!RM){v.classList.remove('enter');v.classList.add('boot');setTimeout(()=>v.classList.remove('boot'),1400)}}
/* updates: Chrome only looks for a new sw.js once the page goes quiet, and a busy page (the live 3D hero
   on a slow phone) may never go quiet — so ask for it ourselves: shortly after opening, and when the app comes back */
if('serviceWorker' in navigator&&location.protocol!=='file:'){
  const SW=navigator.serviceWorker;let swLast=0;
  const swCheck=()=>{const t=Date.now();if(t-swLast<6e5)return;swLast=t;
    SW.getRegistration().then(r=>{if(r&&r.active&&!r.installing&&!r.waiting)return r.update()}).catch(()=>{})};
  window.addEventListener('load',()=>{SW.register('sw.js').catch(()=>{});setTimeout(swCheck,3000)});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')swCheck()});
}
})();
