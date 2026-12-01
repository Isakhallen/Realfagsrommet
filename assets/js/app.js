/* ================= App: navigasjon, kontroller, sløyfe ================= */
const SUBJ={ma:{n:'Matematikk',c:'#58C4DD'},fy:{n:'Fysikk',c:'#F4D345'},ki:{n:'Kjemi',c:'#FC6255'},bi:{n:'Biologi',c:'#5CD0B3'},na:{n:'Naturfag',c:'#83C167'},ge:{n:'Geografi',c:'#F0AC5F'}};
const COURSES={
  '1P':{n:'Matematikk 1P',s:'ma',tr:1},'1T':{n:'Matematikk 1T',s:'ma',tr:1},
  '2P':{n:'Matematikk 2P',s:'ma',tr:2},'R1':{n:'Matematikk R1',s:'ma',tr:2},'S1':{n:'Matematikk S1',s:'ma',tr:2},
  'R2':{n:'Matematikk R2',s:'ma',tr:3},'S2':{n:'Matematikk S2',s:'ma',tr:3},
  'UNI':{n:'Utenfor pensum',s:'ma',tr:3,vg:'universitetsnivå'},
  'FY1':{n:'Fysikk 1',s:'fy',tr:2},'FY2':{n:'Fysikk 2',s:'fy',tr:3},
  'KJ1':{n:'Kjemi 1',s:'ki',tr:2},'KJ2':{n:'Kjemi 2',s:'ki',tr:3},
  'BI1':{n:'Biologi 1',s:'bi',tr:2},'BI2':{n:'Biologi 2',s:'bi',tr:3},
  'NAT':{n:'Naturfag',s:'na',tr:1},'GEO':{n:'Geografi',s:'ge',tr:1,trs:[1,2]}};
const SHORT={UNI:'Uni',FY1:'Fy1',FY2:'Fy2',KJ1:'Kj1',KJ2:'Kj2',BI1:'Bi1',BI2:'Bi2',NAT:'Nat',GEO:'Geo'};
const trOf=c=>c.trs||[c.tr];
const vgOf=c=>c.vg||(c.trs?'Vg'+c.trs.join('–'):'Vg'+c.tr);
const sc=k=>SHORT[k]||k;
/* Kjører siden som vanlig nettside (index.html har data-site="1") eller som Claude-artefakt? */
const SITE=document.documentElement.dataset.site==='1';
const HOME_TITLE=document.title||'Realfagsrommet';
const WEB=/^https?:$/.test(location.protocol);
function shareURL(id){const base=location.href.split('#')[0].replace(/index\.html$/,'');if(SITE&&WEB)return new URL('animasjon/'+id+'/',base).href;return SITE?base+'#'+id:'#'+id}
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---- KaTeX ---- */
const TEXMAC={'\\cB':'\\textcolor{58C4DD}{#1}','\\cY':'\\textcolor{F4D345}{#1}','\\cR':'\\textcolor{FC6255}{#1}','\\cG':'\\textcolor{83C167}{#1}','\\cT':'\\textcolor{5CD0B3}{#1}','\\cO':'\\textcolor{F0AC5F}{#1}','\\cP':'\\textcolor{B189C6}{#1}','\\cK':'\\textcolor{E07AC8}{#1}'};
function texHTML(s,display){if(window.katex){try{return katex.renderToString(s,{displayMode:display,throwOnError:false,macros:Object.assign({},TEXMAC)})}catch(e){}}return`<span class="rawtex">${esc(s)}</span>`}
const inl=html=>String(html).replace(/\$([^$]+)\$/g,(m,t)=>texHTML(t,false));
/* som inl, men $$...$$ blir en egen formellinje */
const blk=html=>inl(String(html).replace(/\$\$([^$]+)\$\$/g,(m,t)=>texHTML(t,true)));
/* avsnitt i løsningsforslag: kodeblokker (<pre>) står som de er, alt annet blir <p> med formler */
const para=s=>/^<pre[\s>]/.test(s)?s:`<p>${blk(s)}</p>`;

/* ---- filtre ---- */
const F={s:null,tr:null,c:null,t:null,q:''};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
/* Faget som vises: valgt fag, eller faget til valgt kurs */
const viewS=()=>F.c?COURSES[F.c].s:F.s;
const inSubj=(m,s)=>m.s===s||m.c.some(k=>COURSES[k].s===s);
/* ---- temaer (kapitler) i hvert fag, fra temaer.js ---- */
const _tm={};
function temas(s){if(_tm[s])return _tm[s];const L=((typeof TEMA!=='undefined'&&TEMA[s])||[]).map(([id,n,ids])=>({id,n,ids:ids.filter(i=>MOD[i]&&inSubj(MOD[i],s))})).filter(t=>t.ids.length);
  const used=new Set(L.flatMap(t=>t.ids));const rest=MODS.filter(m=>inSubj(m,s)&&!used.has(m.id)).map(m=>m.id);if(rest.length)L.push({id:'andre',n:'Andre emner',ids:rest});return _tm[s]=L}
const temaById=(s,id)=>s&&id?temas(s).find(t=>t.id===id)||null:null;
const temaOf=(m,s)=>temas(s).find(t=>t.ids.includes(m.id));
/* Hvilket fag og tema en animasjon ble åpnet fra (styrer brødsmuler og forrige/neste) */
const ctx={s:null,t:null};
function searchText(m){return m._q||(m._q=norm([m.title,m.short||'',m.lead||'',(m.about||[]).join(' '),(m.kw||''),m.c.map(k=>COURSES[k].n+' '+k).join(' '),Object.keys(SUBJ).filter(s=>inSubj(m,s)).flatMap(s=>temas(s).filter(t=>t.ids.includes(m.id)).map(t=>t.n)).join(' ')].join(' ')))}
function matches(m,noT){if(F.s&&!inSubj(m,F.s))return false;if(F.tr&&!m.c.some(k=>trOf(COURSES[k]).includes(F.tr)))return false;if(F.c&&!m.c.includes(F.c))return false;
  if(F.t&&!noT){const t=temaById(viewS(),F.t);if(t&&!t.ids.includes(m.id))return false}
  if(F.q){const q=norm(F.q).split(/\s+/).filter(Boolean);const t=searchText(m);if(!q.every(w=>t.includes(w)))return false}return true}
function setF(o){Object.assign(F,o);if(F.t&&!temaById(viewS(),F.t))F.t=null;refreshFilters()}

function temaChips(){const s=viewS();if(!s)return'';const ts=temas(s).map(t=>[t,t.ids.filter(id=>matches(MOD[id],true)).length]).filter(([t,n])=>n);
  return`<button type="button" class="chip tchip" data-t="" aria-pressed="${!F.t}">Alle temaer</button>`+ts.map(([t,n])=>`<button type="button" class="chip tchip" data-t="${t.id}" aria-pressed="${F.t===t.id}">${esc(t.n)} <span class="n">${n}</span></button>`).join('')}
function buildFilters(){
  const st=$('#subjTabs');st.innerHTML=[['','Alle']].concat(Object.entries(SUBJ).map(([k,v])=>[k,v.n])).map(([k,n])=>`<button type="button" data-s="${k}" aria-pressed="${(F.s||'')===k}">${k?`<span class="sdot" style="--c:${SUBJ[k].c}"></span>`:''}${n}</button>`).join('');
  $('#trinnF').innerHTML=[[0,'Alle'],[1,'Vg1'],[2,'Vg2'],[3,'Vg3']].map(([k,n])=>`<button type="button" class="chip" data-tr="${k}" aria-pressed="${(F.tr||0)===k}">${n}</button>`).join('');
  const cs=Object.entries(COURSES).filter(([k,v])=>(!F.s||v.s===F.s)&&(!F.tr||trOf(v).includes(F.tr)));
  $('#courseF').innerHTML=cs.map(([k,v])=>`<button type="button" class="chip" data-c="${k}" aria-pressed="${F.c===k}" title="${v.n}">${sc(k)}</button>`).join('');
  const tc=temaChips();$('#temaBar').innerHTML=tc;$('#temaBar').hidden=!tc;
}
/* Menyen: åpne/lukke-valg brukeren har gjort, huskes mens siden er åpen */
const navOpen={};
function buildList(){
  const box=$('#mlist'),s0=viewS(),cur=Stage.mod&&Stage.mod.id;
  const isOpen=(k,def)=>F.q?true:k in navOpen?navOpen[k]:def;
  const item=(m,s,t)=>`<a class="mi" href="#${m.id}" data-id="${m.id}" data-s="${s}" data-t="${t}"${cur===m.id?' aria-current="page"':''}><span>${esc(m.short||m.title)}</span><span class="mc">${m.c.map(sc).join(' · ')}</span></a>`;
  const grp=(k,cls,head,inner,open)=>`<details class="${cls}" data-k="${k}"${open?' open':''}><summary>${head}</summary><div class="gi">${inner}</div></details>`;
  let html='';
  if(s0){for(const t of temas(s0)){const ms=t.ids.map(id=>MOD[id]).filter(m=>matches(m,true));if(!ms.length)continue;
      html+=grp(s0+'/'+t.id,'tgroup',`<span>${esc(t.n)}</span><span class="n">${ms.length}</span>`,ms.map(m=>item(m,s0,t.id)).join(''),F.t===t.id||ms.some(m=>m.id===cur)&&(ctx.t?ctx.t===t.id:temaOf(MOD[cur],s0)===t))}}
  else{for(const s of Object.keys(SUBJ)){const ms=MODS.filter(m=>m.s===s&&matches(m));if(!ms.length)continue;let inner='';
      for(const t of temas(s)){const tm=ms.filter(m=>temaOf(m,s)===t);if(tm.length)inner+=`<h6>${esc(t.n)}</h6>`+tm.map(m=>item(m,s,t.id)).join('')}
      html+=grp(s,'mgroup',`<span class="sdot" style="--c:${SUBJ[s].c}"></span><span>${SUBJ[s].n}</span><span class="n">${ms.length}</span>`,inner,ms.some(m=>m.id===cur))}}
  box.innerHTML=html||'<p class="empty">Ingen emner passer søket.</p>';
  box.querySelectorAll('details').forEach(d=>{d.open=isOpen(d.dataset.k,d.open)});
}
function buildGallery(){
  const g=$('#gallery'),s0=viewS(),tt=temaById(s0,F.t);const all=MODS.filter(m=>matches(m));
  const card=(m,s,t)=>`<a class="card" href="#${m.id}" data-s="${s||''}" data-t="${t||''}" style="--c:${SUBJ[m.s].c}"><div class="th"><canvas width="640" height="400" data-id="${m.id}" aria-hidden="true"></canvas></div><div class="ct">${esc(m.title)}</div><div class="cm"><span class="sdot" style="--c:${SUBJ[m.s].c}"></span>${m.c.map(sc).join(' · ')}</div></a>`;
  const grid=(ms,s,t)=>`<div class="gallery">${ms.map(m=>card(m,s,t)).join('')}</div>`;
  const title=tt?tt.n:F.c?COURSES[F.c].n:F.s?SUBJ[F.s].n:'Alle animasjoner';
  $('#galTitle').textContent=title+(F.tr&&!F.c?' · Vg'+F.tr:'');
  $('#galSub').textContent=(tt?(F.c?COURSES[F.c].n:SUBJ[s0].n)+' · ':'')+all.length+(all.length===1?' animasjon':' animasjoner')+(F.q?` som passer «${F.q}»`:'');
  let html='';
  if(tt)html=grid(tt.ids.map(id=>MOD[id]).filter(m=>matches(m)),s0,tt.id);
  else if(s0){for(const t of temas(s0)){const ms=t.ids.map(id=>MOD[id]).filter(m=>matches(m));if(ms.length)html+=`<section class="gsec"><h3><button type="button" data-t="${t.id}">${esc(t.n)}</button><span>${ms.length}</span></h3>${grid(ms,s0,t.id)}</section>`}}
  else if(!F.q){for(const s of Object.keys(SUBJ)){const ms=all.filter(m=>m.s===s);if(ms.length)html+=`<section class="gsec" style="--c:${SUBJ[s].c}"><h3><span class="sdot" style="--c:${SUBJ[s].c}"></span><button type="button" data-s="${s}">${SUBJ[s].n}</button><span>${ms.length}</span></h3>${grid(ms,s,'')}</section>`}}
  else if(all.length)html=grid(all,'','');
  g.innerHTML=html||'<p class="empty">Ingen animasjoner passer. Prøv et annet søkeord eller fjern filteret.</p>';
  g.querySelectorAll('canvas').forEach(c=>thumbIO&&thumbIO.observe(c));
}
function buildCourseGrid(){
  $('#courseGrid').innerHTML=Object.entries(SUBJ).map(([s,v])=>{const cs=Object.entries(COURSES).filter(([k,c])=>c.s===s).sort((a,b)=>a[1].tr-b[1].tr);const n=MODS.filter(m=>m.s===s).length;
    return`<div class="cgrp" style="--c:${v.c}"><h3>${v.n}<span>${n} animasjoner</span></h3>`+cs.map(([k,c])=>`<button type="button" class="cbtn" data-c="${k}" aria-pressed="${F.c===k}"><span>${c.n.replace('Matematikk ','')} <span style="color:var(--fg-3)">· ${vgOf(c)}</span></span><span class="n">${MODS.filter(m=>m.c.includes(k)).length}</span></button>`).join('')
      +`<div class="ctemas"><span>Temaer</span>`+temas(s).filter(t=>t.id!=='andre').map(t=>`<button type="button" class="tlink" data-s="${s}" data-t="${t.id}" aria-pressed="${!F.c&&F.s===s&&F.t===t.id}">${esc(t.n)}</button>`).join('')+'</div></div>'}).join('');
}
function refreshFilters(){buildFilters();buildList();buildGallery();buildCourseGrid()}
function toGallery(){requestAnimationFrame(()=>$('#galTitle').scrollIntoView({behavior:REDUCED?'auto':'smooth',block:'start'}))}

/* ---- miniatyrer ---- */
let thumbIO=null;const thumbQ=[];
function renderThumb(cv){const m=MOD[cv.dataset.id];if(!m||cv._done)return;cv._done=true;const ctx=cv.getContext('2d');const W=640,H=400;try{const S=newState(m,W,H);S.touched=true;const oi=INTRO;INTRO=1;for(let i=0;i<(m.warm??70);i++){S.t+=1/30;if(m.update)m.update(S,1/30)}render(ctx,S,m,W,H,1);INTRO=oi;X=Stage.ctx}catch(e){console.warn('miniatyr',m.id,e)}}

/* ---- kontroller ---- */
let ctlEls={};
const fmtCtl=(c,v)=>c.fmt?c.fmt(v):nf(v,c.d??decOf(c.step||1))+(c.unit?' '+c.unit:'');
const toSl=(c,v)=>c.log?Math.round(1000*Math.log(v/c.min)/Math.log(c.max/c.min)):v;
const fromSl=(c,r)=>{if(!c.log)return +r;const v=c.min*Math.pow(c.max/c.min,r/1000);return c.sig?+v.toPrecision(c.sig):v};/* sig: antall gjeldende siffer på log-glidebrytere */
const rawCtl=(c,v)=>c.log?nfs(v,4):nf(v,c.d??decOf(c.step||1));
function msgCtl(el,txt){let m=el.querySelector('.cmsg');if(!m){m=document.createElement('small');m.className='cmsg';m.setAttribute('role','status');el.append(m)}m.textContent=txt;m.hidden=!txt;clearTimeout(el._mt);if(txt)el._mt=setTimeout(()=>{m.hidden=true},7000)}
function typedCtl(c,el,src){const v0=parseNum(src,c.unit);if(!isFinite(v0)){msgCtl(el,'Skriv et tall, for eksempel 9,81 eller 1,5·10^-3.');return}
  const st=c.step||1;let v=!c.log&&Number.isInteger(st)&&st>=1?Math.round(v0/st)*st:v0;v=clamp(v,c.min,c.max);const u=c.unit?' '+c.unit:'';
  msgCtl(el,v0<c.min||v0>c.max?`Må være mellom ${rawCtl(c,c.min)} og ${rawCtl(c,c.max)}${u} her. Satt til ${rawCtl(c,v)}${u}.`:v!==v0?`Rundet av til ${rawCtl(c,v)}${u}.`:'');
  changeP(c,v);const r=el.querySelector('input[type=range]');r.value=toSl(c,v);fillPct(c,r)}
function fillPct(c,inp){const t=(inp.value-inp.min)/((inp.max-inp.min)||1);inp.style.setProperty('--fill',(t*100).toFixed(1)+'%')}
function buildControls(){
  const box=$('#ctrls');box.textContent='';ctlEls={};const m=Stage.mod,S=Stage.S;
  m.controls.forEach((c,i)=>{let el=document.createElement('div');const cid='c-'+m.id+'-'+(c.id||i);
    if(c.type==='seg'){el.className='ctl';el.innerHTML=`<span class="lab">${c.label||''}</span><div class="seg" role="group" aria-label="${esc((c.label||'').replace(/<[^>]+>/g,''))}">`+c.options.map(([v,n])=>`<button type="button" data-v="${esc(v)}" aria-pressed="${S.p[c.id]===v}">${n}</button>`).join('')+'</div>';
      el.querySelectorAll('button').forEach(b=>b.onclick=()=>{const o=c.options.find(o=>String(o[0])===b.dataset.v);changeP(c,o[0])})}
    else if(c.type==='sel'){el.className='ctl';el.innerHTML=`<label for="${cid}">${c.label}</label><select id="${cid}">`+c.options.map(([v,n])=>`<option value="${esc(v)}"${S.p[c.id]===v?' selected':''}>${n}</option>`).join('')+'</select>';
      el.querySelector('select').onchange=e=>{const o=c.options.find(o=>String(o[0])===e.target.value);changeP(c,o[0])}}
    else if(c.type==='check'){el=document.createElement('label');el.className='ctl chk';el.innerHTML=`<input type="checkbox" id="${cid}"${S.p[c.id]?' checked':''}><span>${c.label}</span>`;el.querySelector('input').onchange=e=>changeP(c,e.target.checked)}
    else if(c.type==='btns'){el.className='ctl btns';c.items.forEach(([n,f])=>{const b=document.createElement('button');b.type='button';b.innerHTML=n;b.onclick=()=>{Stage.S.touched=true;hideHint();f(Stage.S);refreshShow()};el.append(b)})}
    else if(c.type==='data'){/* egne tall eller tallpar, f.eks. datasett */el.className='ctl data';el.innerHTML=`<label for="${cid}">${c.label}</label><textarea id="${cid}" rows="${c.rows||2}" spellcheck="false" placeholder="${esc(c.ph||'')}"></textarea><button type="button" class="apply">${c.btn||'Bruk tallene'}</button>${c.help?`<small class="chelp">${c.help}</small>`:''}`;
      const ta=el.querySelector('textarea');ta.value=el._last=c.get(S);
      const apply=()=>{let err;try{err=c.set(Stage.S,ta.value)}catch(e){err=e.message}msgCtl(el,err||'');if(!err){ZV.chk=true;Stage.S.touched=true;hideHint();ta.value=el._last=c.get(Stage.S);refreshShow()}};
      el.querySelector('button').onclick=apply;ta.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();apply()}}}
    else if(c.type==='func'){/* egen funksjon f(x) */el.className='ctl func';el.innerHTML=`<label for="${cid}">${c.label}</label><div class="fxrow"><span>${c.pre||'f(x) ='}</span><input id="${cid}" type="text" spellcheck="false" autocomplete="off" autocapitalize="off"><button type="button" class="apply">Tegn</button></div>${c.help?`<small class="chelp">${c.help}</small>`:''}`;
      const inp=el.querySelector('input');inp.value=c.get(S);
      const apply=()=>{let err;try{err=c.set(Stage.S,parseFx(inp.value),inp.value)}catch(e){err=e.message}msgCtl(el,err||'');if(!err){ZV.chk=true;Stage.S.touched=true;hideHint()}};
      el.querySelector('button').onclick=apply;inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply()}}}
    else{el.className='ctl';el.innerHTML=`<label for="${cid}">${c.label}</label><input class="num" type="text" inputmode="decimal" spellcheck="false" autocomplete="off" aria-label="Skriv inn verdi: ${esc(c.label.replace(/<[^>]+>/g,''))}" title="Klikk og skriv inn en verdi" value="${esc(fmtCtl(c,S.p[c.id]))}"><input type="range" id="${cid}" min="${c.log?0:c.min}" max="${c.log?1000:c.max}" step="${c.log?1:c.step||1}" value="${toSl(c,S.p[c.id])}">`;
      const inp=el.querySelector('input[type=range]'),num=el.querySelector('.num');fillPct(c,inp);inp.oninput=()=>{fillPct(c,inp);changeP(c,fromSl(c,inp.value))};
      /* tallet ved glidebryteren kan skrives inn direkte */
      num.onfocus=()=>{num.value=rawCtl(c,Stage.S.p[c.id]);num.select()};
      num.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();num.blur()}else if(e.key==='Escape'){num.dataset.esc=1;num.blur()}};
      num.onblur=()=>{if(!num.dataset.esc&&num.value.trim()!==rawCtl(c,Stage.S.p[c.id]))typedCtl(c,el,num.value);delete num.dataset.esc;num.value=fmtCtl(c,Stage.S.p[c.id])}}
    el._c=c;box.append(el);if(c.id)ctlEls[c.id]=el});
  refreshShow();
}
function changeP(c,v){const S=Stage.S;S.p[c.id]=v;if(c.type)ZV.chk=true;S.touched=true;hideHint();const el=ctlEls[c.id];if(el){if(c.type==='seg')el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===String(v)));else if(!c.type){const n=el.querySelector('.num');if(document.activeElement!==n)n.value=fmtCtl(c,v)}}if(c.snap)S.v[c.id]=v;if(Stage.mod.change)Stage.mod.change(S,c.id);refreshShow()}
function syncCtl(id){const el=ctlEls[id];if(!el)return;const c=el._c,v=Stage.S.p[id];if(c.type==='seg')el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===String(v)));else if(c.type==='sel')el.querySelector('select').value=v;else if(c.type==='check')el.querySelector('input').checked=!!v;else if(!c.type){const inp=el.querySelector('input[type=range]');inp.value=toSl(c,v);fillPct(c,inp);const n=el.querySelector('.num');if(document.activeElement!==n)n.value=fmtCtl(c,v)}refreshShow()}
function refreshShow(){for(const el of $('#ctrls').children){const c=el._c;if(c&&c.show)el.hidden=!c.show(Stage.S)}}

/* ---- oppgaver i tre nivåer ----
   Ligger i assets/js/oppgaver/<fag>.js og lastes først når en animasjon i faget åpnes.
   Hver fil kaller OPPG(id,{lett:[...],middels:[...],vanskelig:[...]}), der hver oppgave er
   {q:'oppgaven', hint:'hint', losning:['avsnitt', ...]}. Formler i $...$, egne formellinjer i $$...$$.
   Animasjoner uten oppgaver i tre nivåer viser den gamle lista i tasks. */
const OPPGAVER={};function OPPG(id,o){OPPGAVER[id]=o}
const NIV=[['lett','Lett'],['middels','Middels'],['vanskelig','Vanskelig']];
const OPPG_FIL={ma:'matematikk',fy:'fysikk',ki:'kjemi',bi:'biologi',na:'naturfag',ge:'geografi'},oppgLast={};
function loadOppg(s){if(!OPPG_FIL[s])return Promise.resolve(false);return oppgLast[s]||(oppgLast[s]=new Promise(res=>{const sc=document.createElement('script');sc.src=`assets/js/oppgaver/${OPPG_FIL[s]}.js`;sc.onload=()=>res(true);sc.onerror=()=>{delete oppgLast[s];sc.remove();res(false)};document.head.append(sc)}))}
function showTasks(m){const box=$('#mTasks'),bar=$('#mLvl');
  if(OPPGAVER[m.id])return drawTasks(m);
  bar.hidden=true;bar.innerHTML='';
  const old=()=>{const id=m.id,done=store.get('rfr-tasks-v1',{})[id]||[];box.innerHTML=(m.tasks||[]).map((t,i)=>`<li class="${done[i]?'done':''}"><input type="checkbox" id="t-${i}"${done[i]?' checked':''}><div class="tq"><label for="t-${i}">${inl(t)}</label></div></li>`).join('');
    box.querySelectorAll('input').forEach((inp,i)=>inp.onchange=()=>{const all=store.get('rfr-tasks-v1',{});const a=all[id]||[];a[i]=inp.checked;all[id]=a;store.set('rfr-tasks-v1',all);inp.closest('li').classList.toggle('done',inp.checked)})};
  if(OPPG_FIL[m.s]&&!(m.tasks||[]).length)box.innerHTML='<li class="wait">Laster oppgaver …</li>';else old();
  loadOppg(m.s).then(()=>{if(Stage.mod!==m)return;if(OPPGAVER[m.id])drawTasks(m);else old()})}
function drawTasks(m,lv){const o=OPPGAVER[m.id],box=$('#mTasks'),bar=$('#mLvl'),levels=NIV.filter(([k])=>(o[k]||[]).length);if(!levels.length){box.innerHTML='';bar.hidden=true;return}
  lv=lv||store.get('rfr-niva','lett');if(!levels.some(([k])=>k===lv))lv=levels[0][0];
  const all=store.get('rfr-tasks-v2',{}),done=all[m.id]||{};const cnt=k=>(done[k]||[]).filter(Boolean).length;
  bar.hidden=false;bar.innerHTML=levels.map(([k,n])=>`<button type="button" data-k="${k}" aria-pressed="${k===lv}">${n}<span class="cnt">${cnt(k)}/${o[k].length}</span></button>`).join('');
  bar.querySelectorAll('button').forEach(b=>b.onclick=()=>{store.set('rfr-niva',b.dataset.k);drawTasks(m,b.dataset.k)});
  const dl=done[lv]||[];
  box.innerHTML=o[lv].map((t,i)=>{const tid=`t-${lv}-${i}`;return`<li class="${dl[i]?'done':''}"><input type="checkbox" id="${tid}"${dl[i]?' checked':''}><div class="tq"><label for="${tid}"><span class="tn">${i+1}</span>${inl(t.q)}</label>`+
    `<div class="help">${t.hint?`<details><summary>Hint</summary><div class="hb">${blk(t.hint)}</div></details>`:''}${(t.losning||[]).length?`<details class="sol"><summary>Løsningsforslag</summary><div class="hb">${t.losning.map(para).join('')}</div></details>`:''}</div></div></li>`}).join('');
  box.querySelectorAll('input').forEach((inp,i)=>inp.onchange=()=>{const all=store.get('rfr-tasks-v2',{});const d=all[m.id]||{};const a=d[lv]||[];a[i]=inp.checked;d[lv]=a;all[m.id]=d;store.set('rfr-tasks-v2',all);inp.closest('li').classList.toggle('done',inp.checked);
    const c=bar.querySelector(`[data-k="${lv}"] .cnt`);if(c)c.textContent=`${a.filter(Boolean).length}/${o[lv].length}`})}

/* ---- modulvisning ---- */
let lastRO='',lastLive='',roT=0,hintT=0;
function hideHint(){$('#hint').classList.add('gone')}
function setPlayIcon(){$('#bPlay').innerHTML=Stage.play?'<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="2.5" y="2" width="3.2" height="10" rx="1" fill="currentColor"/><rect x="8.3" y="2" width="3.2" height="10" rx="1" fill="currentColor"/></svg>':'<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 2l8.5 5-8.5 5z" fill="currentColor"/></svg>';$('#bPlay').setAttribute('aria-label',Stage.play?'Pause (mellomrom)':'Spill av (mellomrom)')}
function openMod(id){
  const m=MOD[id];show('mod');Stage.mod=m;zReset();ZV.ext=true;Stage.err=null;Stage.drag=null;Stage.play=!m.paused;setPlayIcon();
  Stage.S=newState(m,Stage.W,Stage.H);if(REDUCED)Stage.S.intro=1;
  /* Fag og tema animasjonen ble åpnet fra, ellers filteret som er valgt, ellers animasjonens eget fag */
  let cs=ctx.s&&inSubj(m,ctx.s)?ctx.s:viewS()&&inSubj(m,viewS())?viewS():m.s;
  let ct=temaById(cs,ctx.s===cs?ctx.t:null);if(!ct||!ct.ids.includes(m.id)){ct=temaById(cs,F.t);if(!ct||!ct.ids.includes(m.id))ct=temaOf(m,cs)}
  ctx.s=cs;ctx.t=ct&&ct.id;const sj=SUBJ[cs];
  $('#crumbs').innerHTML=`<a href="#hjem">Forside</a><span>/</span><a href="#fag/${cs}" style="color:${sj.c}">${sj.n}</a>`+(ct?`<span>/</span><a href="#fag/${cs}/${ct.id}">${esc(ct.n)}</a>`:'')+`<span>/</span><span>${m.c.map(k=>COURSES[k].n.replace('Matematikk ','Matte ')).join(' · ')}</span>`;
  $('#mTitle').textContent=m.title;$('#mLead').innerHTML=inl(m.lead||'');
  $('#mAbout').innerHTML=(m.about||[]).map(p=>`<p>${inl(p)}</p>`).join('');
  $('#mTex').innerHTML=(m.tex||[]).map(t=>`<div class="f">${texHTML(t,true)}</div>`).join('')||'<p class="empty">Ingen formler i denne animasjonen.</p>';
  showTasks(m);
  $('#mCode').textContent=shareURL(id);
  /* Forrige/neste går gjennom temaene i faget, i rekkefølge */
  const seq=temas(cs).flatMap(t=>t.ids.map(id=>[id,t]));let i=seq.findIndex(([id,t])=>id===m.id&&t===ct);
  let pv=null,nx=null;for(let j=i-1;j>=0&&!pv;j--)if(seq[j][0]!==m.id)pv=seq[j];for(let j=i+1;j<seq.length&&!nx;j++)if(seq[j][0]!==m.id)nx=seq[j];
  const pn=(e,lab)=>`<a href="#${e[0]}" data-s="${cs}" data-t="${e[1].id}"><span>${lab}${e[1]!==ct?' · '+esc(e[1].n):''}</span><b>${esc(MOD[e[0]].title)}</b></a>`;
  $('#prevnext').innerHTML=(pv?pn(pv,'Forrige'):'')+(nx?pn(nx,'Neste'):'');
  const h=$('#hint');h.textContent=m.hint||'';h.hidden=!m.hint;h.classList.remove('gone');clearTimeout(hintT);hintT=setTimeout(hideHint,9000);
  Stage.cv.style.touchAction=m.pick?'none':'auto';
  buildControls();lastRO='';lastLive='';$('#rd').innerHTML='';$('#live').innerHTML='';
  document.querySelectorAll('.mi').forEach(a=>a.toggleAttribute('aria-current',a.dataset.id===id));
  document.querySelectorAll('.mi[aria-current]').forEach(a=>a.setAttribute('aria-current','page'));
  const ca=document.querySelector(`.mi[data-id="${id}"][data-t="${ctx.t}"]`)||document.querySelector(`.mi[data-id="${id}"]`);if(ca){const d=ca.closest('details');if(d)d.open=true}
  document.title=m.title+' · Realfagsrommet';
  const cv_=Stage.cv;cv_.setAttribute('role','img');cv_.setAttribute('aria-label','Animasjon: '+m.title);
  store.set('rfr-last',id);
}
function resetMod(keepParams=true){const m=Stage.mod;if(!m)return;const old=Stage.S;Stage.S=newState(m,Stage.W,Stage.H,keepParams?old:null);Stage.S.intro=1;Stage.S.touched=old.touched;Stage.err=null;if(!keepParams){zReset();buildControls()}}
function show(v){$('#vHome').hidden=v!=='home';$('#vMod').hidden=v!=='mod';$('#vPlan').hidden=v!=='plan';if(v!=='mod'){Stage.mod=null;ZV.ext=false;zReset();document.title=v==='plan'?'Læreplankart · Realfagsrommet':HOME_TITLE;document.querySelectorAll('.mi[aria-current]').forEach(a=>a.removeAttribute('aria-current'));if(document.body.classList.contains('board'))toggleBoard(false)}document.body.classList.remove('nav-open');$('#navBtn').setAttribute('aria-expanded','false');window.scrollTo(0,0)}
function route(){const h=decodeURIComponent(location.hash.slice(1));if(MOD[h])openMod(h);else if(h==='laereplan'){show('plan')}
  else{const f=h.match(/^fag\/(\w+)(?:\/([\w-]+))?$/);show('home');if(f&&SUBJ[f[1]]){setF({s:f[1],c:null,tr:null,t:f[2]||null});toGallery()}}}

/* ---- zoom og akser i grafene (utsnittene ligger i ZV i core.js) ----
   Hver graf med akser får knapper oppe til høyre: zoom ut, zoom inn, standardutsnitt og «skriv inn aksene».
   Ctrl + rulling (eller knip på styreflaten) zoomer der musa er, og man kan dra i grafen for å flytte utsnittet. */
const zOK=P=>P.ax&&P.zi>=0&&P.w>=110&&P.h>=60;
const zPlanes=()=>Stage.mod?ZV.list.filter(zOK):[];
const zAt=(x,y)=>zPlanes().find(P=>P.in(x,y));
const zFind=zi=>ZV.list.find(P=>P.zi===zi);
const zAbs=P=>!!(ZV.v[P.zi]&&ZV.v[P.zi].m==='abs');
const fz=v=>String(+(+v).toPrecision(4)).replace('.',',');
const ZI={out:'<path d="M3.5 8h9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',in:'<path d="M3.5 8h9M8 3.5v9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  home:'<path d="M2.8 7.6 8 3l5.2 4.6M4.5 6.4V13h7V6.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  ax:'<path d="M3 2.5V13h10.5M6 13v-1.6M9 13v-1.6M12 13v-1.6M3 10h1.6M3 7h1.6M3 4h1.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'};
let zKey='',zOpen=-1,zTipT=0,zTipped=false,zNeed=false;
/* Nytt utsnitt for graf P. abs: faste tall (skrevet inn), ellers brøkdeler av standardutsnittet. Gir feilmelding som tekst. */
function zSet(P,x0,x1,y0,y1,abs){const[bx0,bx1,by0,by1]=P.base,bw=bx1-bx0,bh=by1-by0;
  if(![x0,x1,y0,y1].every(isFinite))return 'Skriv inn tall i alle fire feltene.';
  if(!(x1>x0)||!(y1>y0))return 'Fra-verdien må være mindre enn til-verdien.';
  const zx=(x1-x0)/bw,zy=(y1-y0)/bh;if(!(zx>=1e-4&&zx<=1e4&&zy>=1e-4&&zy<=1e4))return 'Så langt går det ikke an å zoome i denne grafen.';
  const same=Math.max(Math.abs(x0-bx0),Math.abs(x1-bx1))/bw<1e-6&&Math.max(Math.abs(y0-by0),Math.abs(y1-by1))/bh<1e-6;
  if(same)delete ZV.v[P.zi];
  else ZV.v[P.zi]=abs?{m:'abs',x0,x1,y0,y1,b:P.base,box:P.box}:{m:'rel',u0:(x0-bx0)/bw,u1:(x1-bx0)/bw,v0:(y0-by0)/bh,v1:(y1-by0)/bh,b:P.base,box:P.box};
  if(Stage.S)Stage.S.touched=true;hideHint();return null}
/* Zoom om punktet (ax, ay). Uten punkt: om origo hvis det er med i grafen, ellers om midten. */
function zZoom(P,f,ax,ay){if(ax===undefined){ax=P.x0<=0&&P.x1>=0?0:(P.x0+P.x1)/2;ay=P.y0<=0&&P.y1>=0?0:(P.y0+P.y1)/2}
  zSet(P,ax-(ax-P.x0)*f,ax+(P.x1-ax)*f,ay-(ay-P.y0)*f,ay+(P.y1-ay)*f,zAbs(P));zNeed=true}
function zHome(zi){delete ZV.v[zi];zNeed=true}
function zTip(t){const el=$('#ztip');if(!el)return;el.textContent=t;el.hidden=false;clearTimeout(zTipT);zTipT=setTimeout(()=>{el.hidden=true},1800)}
/* Knappene følger grafene. Bygges på nytt bare når grafene endrer seg, ellers flyttes de. */
function zUI(){const box=$('#zbars');if(!box)return;const ps=zPlanes();const key=ps.map(P=>P.zi).join(',');
  if(key!==zKey){zKey=key;const many=ps.length>1;
    box.innerHTML=ps.map((P,k)=>{const n=many?` ${k+1}`:'';const b=(a,t)=>`<button type="button" class="zb" data-z="${a}" title="${t}" aria-label="${t}"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">${ZI[a]}</svg></button>`;
      return`<div class="zbar" data-zi="${P.zi}" role="group" aria-label="Akser for graf${n}">${b('out','Zoom ut'+(many?' i graf'+n:''))}${b('in','Zoom inn'+(many?' i graf'+n:''))}${b('home','Vis standardutsnittet')}${b('ax','Endre aksene'+(many?' i graf'+n:''))}</div>`}).join('');
    if(zOpen>=0&&!ps.some(P=>P.zi===zOpen))zClose()}
  for(const el of box.children){const P=zFind(+el.dataset.zi);if(!P)continue;const pos=`${Math.round(P.l+P.w)}px,${Math.round(P.t)}px`;if(el._p!==pos){el._p=pos;el.style.left=Math.round(P.l+P.w)+'px';el.style.top=Math.round(P.t)+'px'}
    const h=el.querySelector('[data-z=home]');if(h.hidden===P.zoomed)h.hidden=!P.zoomed}
  if(zNeed){zNeed=false;zFill()}}
function zFill(v){if(zOpen<0)return;const P=zFind(zOpen);if(!P)return;v=v||[P.x0,P.x1,P.y0,P.y1];
  ['zx0','zx1','zy0','zy1'].forEach((id,i)=>{const inp=$('#'+id);if(document.activeElement!==inp)inp.value=fz(v[i])})}
function zShow(zi){const P=zFind(zi),pop=$('#zpop');if(!P)return;zOpen=zi;const ps=zPlanes();
  const nm=(s,d)=>s&&String(s).length<=16?s:d;$('#zpX').textContent=nm(P.xl,'x');$('#zpY').textContent=nm(P.yl,'y');
  $('#zpT').textContent='Akser'+(ps.length>1?' i graf '+(ps.indexOf(P)+1):'');$('#zpMsg').hidden=true;
  ['zx0','zx1','zy0','zy1'].forEach(id=>{$('#'+id).value=''});pop.hidden=false;zFill();
  const st=$('#stage').getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
  pop.style.left=clamp(P.l+P.w-w-4,8,Math.max(8,st.width-w-8))+'px';pop.style.top=clamp(P.t+38,8,Math.max(8,st.height-h-8))+'px';
  $('#zx0').focus();$('#zx0').select()}
function zClose(){const pop=$('#zpop');if(pop&&!pop.hidden){const f=pop.contains(document.activeElement);pop.hidden=true;if(f){const b=document.querySelector(`.zbar[data-zi="${zOpen}"] [data-z=ax]`);if(b)b.focus()}}zOpen=-1}
function zApply(){const P=zFind(zOpen);if(!P)return;const v=['zx0','zx1','zy0','zy1'].map(id=>parseNum($('#'+id).value));
  const err=v.some(x=>!isFinite(x))?'Skriv inn tall, for eksempel −2, 0,5 eller 2π.':zSet(P,...v,true);const m=$('#zpMsg');m.textContent=err||'';m.hidden=!err}
function zReset(){ZV.v={};ZV.list=[];zKey='';zClose()}
function zBoot(){const st=$('#stage');
  st.insertAdjacentHTML('beforeend',`<div class="zbars" id="zbars"></div><div class="ztip" id="ztip" role="status" hidden></div>
<div class="zpop" id="zpop" role="dialog" aria-labelledby="zpT" hidden><div class="zph"><b id="zpT">Akser</b><button type="button" class="zclose" id="zpClose" aria-label="Lukk">×</button></div>
<div class="zpr"><label for="zx0" id="zpX">x</label><input id="zx0" inputmode="decimal" autocomplete="off" spellcheck="false"><span>til</span><input id="zx1" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="Største verdi på den vannrette aksen"></div>
<div class="zpr"><label for="zy0" id="zpY">y</label><input id="zy0" inputmode="decimal" autocomplete="off" spellcheck="false"><span>til</span><input id="zy1" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="Største verdi på den loddrette aksen"></div>
<small class="cmsg" id="zpMsg" role="status" hidden></small>
<div class="zpb"><button type="button" class="apply" id="zpApply">Bruk</button><button type="button" class="apply" id="zpHome">Standard</button></div>
<small class="chelp zhelp">Med mus: hold Ctrl og rull for å zoome, og dra i grafen for å flytte den.</small></div>`);
  $('#zbars').addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(!b)return;const zi=+b.closest('.zbar').dataset.zi,P=zFind(zi);if(!P)return;const a=b.dataset.z;
    if(a==='in')zZoom(P,1/1.5);else if(a==='out')zZoom(P,1.5);else if(a==='home')zHome(zi);else if(a==='ax'){if(zOpen===zi)zClose();else zShow(zi)}});
  $('#zpApply').onclick=zApply;$('#zpHome').onclick=()=>{zHome(zOpen);$('#zpMsg').hidden=true};$('#zpClose').onclick=zClose;
  $('#zpop').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();zApply()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();zClose()}});
  document.addEventListener('pointerdown',e=>{if(zOpen>=0&&!e.target.closest('#zpop')&&!e.target.closest('.zbar'))zClose()});
  Stage.cv.addEventListener('wheel',e=>{if(!Stage.mod)return;const[x,y]=pos(e),P=zAt(x,y);if(!P)return;
    if(!e.ctrlKey&&!e.metaKey){if(!zTipped){zTipped=true;zTip('Hold Ctrl og rull for å zoome i grafen')}return}
    e.preventDefault();const d=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1);zZoom(P,Math.exp(clamp(d,-120,120)*.0025),P.ix(x),P.iy(y))},{passive:false})}
/* Dra i en graf (der det ikke er noe annet å dra i) for å flytte utsnittet */
function zPan(P,x,y){const kx=(P.x1-P.x0)/P.w,ky=(P.y1-P.y0)/P.h,v=[P.x0,P.x1,P.y0,P.y1],abs=zAbs(P);
  return{pan:true,move(nx,ny){const dx=(nx-x)*kx,dy=(ny-y)*ky;if(dx||dy){zSet(P,v[0]-dx,v[1]-dx,v[2]+dy,v[3]+dy,abs);zNeed=true}}}}

/* ---- tavlemodus ---- */
function toggleBoard(on){const b=document.body;on=on??!b.classList.contains('board');b.classList.toggle('board',on);try{if(on&&document.documentElement.requestFullscreen&&!document.fullscreenElement)document.documentElement.requestFullscreen().catch(()=>{});if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(e){}}

/* ---- besøkstelling (GoatCounter) ----
   count.js lastes med no_onload fordi siden bytter innhold via #-lenker. Hver visning telles her med #-delen i stien,
   for eksempel /#fy-kast. Bare den første visningen tar med hvor besøkende kom fra (document.referrer). */
const GC={last:null,n:0};
function countView(){const gc=window.goatcounter;if(!SITE||!WEB||!gc||!gc.count)return;const h=location.hash;const path=location.pathname+(h&&h!=='#hjem'?h:'');if(path===GC.last)return;GC.last=path;try{gc.count({path,title:document.title,referrer:GC.n++?'':undefined})}catch(e){}}

/* ---- tilbakemelding: sendes til mottaket i verktoy/tilbakemelding/ (Cloudflare Worker) ---- */
const FB_PH={Feil:'Hva gjorde du, og hva skjedde? For eksempel: «Når jeg setter massen til 0, forsvinner grafen.»',Forslag:'Hva savner du? En ny animasjon, en oppgave, en bedre forklaring …',Annet:'Skriv meldingen din her.'};
function fbStatus(t,err){const s=$('#fbStatus');s.textContent=t;s.classList.toggle('err',!!err)}
function fbType(){$('#fbMsg').placeholder=FB_PH[$('#fbForm').elements.type.value]||''}
function fbClose(){const d=$('#fb');if(d.close)d.close();else d.removeAttribute('open')}
function openFeedback(){const d=$('#fb'),f=$('#fbForm'),m=Stage.mod;if(f.classList.contains('sent')){f.reset();f.classList.remove('sent');$('#fbClose').textContent='Avbryt'}
  $('#fbModL').hidden=!m;$('#fbModN').textContent=m?m.title:'';$('#fbMod').checked=!!m;fbStatus('');fbType();
  if(!d.open){if(d.showModal)d.showModal();else d.setAttribute('open','')}$('#fbMsg').focus()}
function fbValues(){try{const s=JSON.stringify(Stage.S.p,(k,v)=>typeof v==='number'?+v.toPrecision(6):v);return s.length>1500?s.slice(0,1500)+' …':s}catch(e){return''}}
async function sendFeedback(e){e.preventDefault();const f=$('#fbForm'),msg=$('#fbMsg').value.trim(),mail=$('#fbMail').value.trim(),b=$('#fbSend');
  if(msg.length<3){fbStatus('Skriv litt om hva det gjelder først.',true);$('#fbMsg').focus();return}
  if(mail&&!$('#fbMail').checkValidity()){fbStatus('E-postadressen ser ikke riktig ut. Rett den, eller la feltet stå tomt.',true);$('#fbMail').focus();return}
  const done=()=>{f.classList.add('sent');fbStatus('Takk! Meldingen er sendt.');$('#fbClose').textContent='Lukk';$('#fbClose').focus()};
  if(f.elements.botcheck.checked){done();return}
  const type=f.elements.type.value,m=Stage.mod&&$('#fbMod').checked?Stage.mod:null;
  const data={type,melding:msg,modul:m?m.id:'',tittel:m?m.title:'',verdier:m?fbValues():'',side:location.href,epost:mail,nettleser:navigator.userAgent,vindu:innerWidth+' × '+innerHeight};
  b.disabled=true;fbStatus('Sender …');
  /* Sendes som text/plain, så nettleseren slipper en ekstra CORS-forespørsel først */
  try{const r=await fetch(f.dataset.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(data)});const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw Object.assign(new Error(j.feil||r.status),{status:r.status});done()}
  catch(err){console.error('tilbakemelding',err);fbStatus(err.status===429?'Det er sendt mange meldinger herfra den siste timen. Prøv igjen senere.':navigator.onLine===false?'Du er ikke på nett. Meldingen blir liggende her til du prøver igjen.':'Fikk ikke sendt meldingen. Prøv igjen litt senere.',true)}
  finally{b.disabled=false}}

/* ---- læreplankart ---- */
function buildPlan(){
  $('#plan').innerHTML=PLAN.map(p=>{const c=COURSES[p.k];return`<div class="pcourse" style="--c:${SUBJ[c.s].c}"><h3>${c.n}</h3><div class="meta">${vgOf(c).toUpperCase()} · ${MODS.filter(m=>m.c.includes(p.k)).length} ANIMASJONER</div>`+p.t.map(([t,ids])=>`<div class="ptopic"><span>${esc(t)}</span><div class="links">${ids.length?ids.filter(id=>MOD[id]).map(id=>`<a href="#${id}">${esc(MOD[id].short||MOD[id].title)}</a>`).join(''):'<span class="none">Ingen animasjon ennå</span>'}</div></div>`).join('')+'</div>'}).join('');
}

/* ---- forside-animasjon: Fourierrekke ---- */
const Hero={cv:null,ctx:null,W:0,H:0,dpr:1,th:0,buf:[],N:4,Ns:4};
function drawHero(dt){const h=Hero;if(!h.ctx||h.W<40)return;X=h.ctx;const W=h.W,H=h.H;X.setTransform(h.dpr,0,0,h.dpr,0,0);X.fillStyle=C.stage;X.fillRect(0,0,W,H);
  h.th+=dt*(REDUCED?.35:1.1);h.Ns=smooth(h.Ns,h.N,dt,6);
  const cx=W*.24,cy=H*.52,R=Math.min(H*.25,W*.13);let x=cx,y=cy;
  const terms=Math.max(1,Math.round(h.Ns));
  for(let k=0;k<terms;k++){const n=2*k+1,r=R*4/(PI*n);const nx=x+r*Math.cos(n*h.th),ny=y-r*Math.sin(n*h.th);circ(x,y,r,A(C.blue,k?.28:.55),null,1.2);ln(x,y,nx,ny,A(C.fg,.75),1.4);x=nx;y=ny}
  dot(x,y,4.5,C.yellow);
  const x0=W*.5;h.buf.unshift(y);const maxN=Math.max(1,Math.ceil((W-x0-16)/2));if(h.buf.length>maxN)h.buf.length=maxN;
  ln(x,y,x0,y,A(C.yellow,.5),1.2,[4,5]);
  ln(x0,cy,W-14,cy,A(C.fg,.35),1);ln(x0,cy-R*1.5,x0,cy+R*1.5,A(C.fg,.35),1);
  X.setLineDash([3,6]);X.strokeStyle=A(C.fg,.25);X.lineWidth=1.2;X.beginPath();X.moveTo(x0,cy-R);X.lineTo(W-14,cy-R);X.moveTo(x0,cy+R);X.lineTo(W-14,cy+R);X.stroke();X.setLineDash([]);
  X.beginPath();h.buf.forEach((v,i)=>{const px=x0+i*2;i?X.lineTo(px,v):X.moveTo(px,v)});X.strokeStyle=C.yellow;X.lineWidth=2.6;X.lineJoin='round';X.stroke();
  const fs=Math.min(19,W/30);T('f(t)',16,24,{f:'m',s:fs,c:C.fg2});let xx=16+tw('f(t)',{f:'m',s:fs});T(' = ',xx,24,{f:'d',s:fs,c:C.fg2});xx+=tw(' = ',{f:'d',s:fs});T('4',xx+6,15,{a:'center',f:'d',s:fs*.85,c:C.fg2});ln(xx,24,xx+13,24,C.fg2,1);T('π',xx+6,34,{a:'center',f:'m',s:fs*.85,c:C.fg2});xx+=18;
  T('( sin t + ⅓ sin 3t + ⅕ sin 5t + … )',xx,24,{f:'d',s:fs*.92,c:C.fg2});
  T(terms+(terms===1?' ledd':' ledd'),W-14,H-16,{f:'n',s:12,c:C.fg3,a:'right'});
}

/* ---- hovedsløyfe ---- */
function tick(ts){requestAnimationFrame(tick);let dt=(ts-(Stage.last||ts))/1000;Stage.last=ts;dt=clamp(dt,0,.05);if(document.hidden)return;
  const m=Stage.mod,S=Stage.S;
  if(m&&S){for(const k in S.p){const v=S.p[k];S.v[k]=typeof v==='number'&&typeof S.v[k]==='number'?smooth(S.v[k],v,dt,10):v}
    S.intro=Math.min(1,S.intro+dt/1.1);INTRO=REDUCED?1:ease(S.intro);
    if(Stage.play&&m.update){S.t+=dt;try{m.update(S,dt)}catch(e){if(!Stage.err){Stage.err=e;console.error(m.id,e)}}}else if(Stage.play)S.t+=dt;
    render(Stage.ctx,S,m,Stage.W,Stage.H,Stage.dpr);INTRO=1;zUI();
    if(ts-roT>110){roT=ts;try{const r=m.readout?m.readout(S):[];const html=r.map(([k,v,c])=>`<div class="ro"><span class="k"${c?` style="color:${C[c]||c}"`:''}>${k}</span><span>${v}</span></div>`).join('');if(html!==lastRO){$('#rd').innerHTML=html;lastRO=html}for(const el of $('#ctrls').children){const c=el._c;if(c&&c.type==='data'){const g=c.get(S),ta=el.querySelector('textarea');if(g!==el._last&&document.activeElement!==ta){ta.value=el._last=g}}}const lv=m.live?m.live(S):'';if(lv!==lastLive){$('#live').innerHTML=lv?texHTML(lv,true):'';lastLive=lv}}catch(e){}}
  }
  if(!$('#vHome').hidden){drawHero(dt);for(let i=0;i<2&&thumbQ.length;i++)renderThumb(thumbQ.shift())}
}
function fitCanvas(cv,box,obj){const r=box.getBoundingClientRect();const dpr=Math.min(2.5,window.devicePixelRatio||1);obj.W=Math.max(1,Math.round(r.width));obj.H=Math.max(1,Math.round(r.height));obj.dpr=dpr;cv.width=Math.round(obj.W*dpr);cv.height=Math.round(obj.H*dpr)}
function pos(e){const r=Stage.cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}

function boot(){
  loadColors();
  Stage.cv=$('#cv');Stage.ctx=Stage.cv.getContext('2d');X=Stage.ctx;
  new ResizeObserver(()=>{fitCanvas(Stage.cv,$('#stage'),Stage);if(Stage.mod&&Stage.mod.resize)Stage.mod.resize(Stage.S)}).observe($('#stage'));
  Hero.cv=$('#heroCv');Hero.ctx=Hero.cv.getContext('2d');new ResizeObserver(()=>{fitCanvas(Hero.cv,Hero.cv.parentElement,Hero);Hero.buf=[]}).observe(Hero.cv.parentElement);
  const hn=$('#heroN');fillPct(null,hn);hn.oninput=()=>{Hero.N=+hn.value;$('#heroNo').textContent=hn.value;fillPct(null,hn)};
  thumbIO='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){thumbIO.unobserve(e.target);thumbQ.push(e.target)}}),{rootMargin:'200px'}):null;
  $('#heroLede').innerHTML=`${MODS.length} interaktive animasjoner for matematikk, fysikk, kjemi, biologi, naturfag og geografi fra Vg1 til Vg3. Endre en verdi, se hva som skjer, og les formelen som forklarer det.`;
  refreshFilters();buildPlan();
  $('#subjTabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;setF({s:b.dataset.s||null,c:null,t:null});if(!$('#vMod').hidden||!$('#vPlan').hidden){location.hash='hjem'}};
  $('#trinnF').onclick=e=>{const b=e.target.closest('button');if(!b)return;F.tr=+b.dataset.tr||null;if(F.c&&F.tr&&!trOf(COURSES[F.c]).includes(F.tr))F.c=null;setF({})};
  $('#courseF').onclick=e=>{const b=e.target.closest('button');if(!b)return;setF({c:F.c===b.dataset.c?null:b.dataset.c})};
  const temaClick=e=>{const b=e.target.closest('button[data-t]');if(!b)return;setF({t:b.dataset.t===F.t?null:b.dataset.t||null})};
  $('#temaBar').onclick=temaClick;
  $('#gallery').addEventListener('click',e=>{const b=e.target.closest('h3 button');if(!b)return;if(b.dataset.s)setF({s:b.dataset.s,c:null,t:null});else setF({t:b.dataset.t});toGallery()});
  $('#courseGrid').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t){const on=!F.c&&F.s===b.dataset.s&&F.t===b.dataset.t;setF(on?{t:null}:{s:b.dataset.s,c:null,tr:null,t:b.dataset.t})}else{const k=b.dataset.c;setF({c:F.c===k?null:k,s:null,tr:null})}toGallery()};
  /* Husk hvilket fag og tema en lenke til en animasjon kom fra */
  document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href').slice(1);if(!MOD[id])return;ctx.s=a.dataset.s||null;ctx.t=a.dataset.t||null},true);
  $('#mlist').addEventListener('click',e=>{const sm=e.target.closest('summary');if(sm){const d=sm.parentElement;navOpen[d.dataset.k]=!d.open}});
  $('#q').oninput=e=>{F.q=e.target.value.trim();buildList();buildGallery()};
  $('#q').onkeydown=e=>{if(e.key==='Enter'){const m=MODS.find(matches);if(m)location.hash=m.id}};
  $('#navBtn').onclick=()=>{const o=document.body.classList.toggle('nav-open');$('#navBtn').setAttribute('aria-expanded',o)};
  document.addEventListener('click',e=>{if(document.body.classList.contains('nav-open')&&!e.target.closest('#side')&&!e.target.closest('#navBtn')){document.body.classList.remove('nav-open');$('#navBtn').setAttribute('aria-expanded','false')}});
  $('#bPlay').onclick=()=>{Stage.play=!Stage.play;setPlayIcon()};
  $('#bReset').onclick=()=>resetMod(true);
  $('#bDefaults').onclick=()=>resetMod(false);
  $('#bBoard').onclick=()=>toggleBoard();
  $('#bCopy').onclick=e=>{const t=Stage.mod?shareURL(Stage.mod.id):'';const b=e.currentTarget;const lab=b.dataset.label||'Kopier koden';const ok=()=>{b.textContent='Kopiert';setTimeout(()=>b.textContent=lab,1600)};try{navigator.clipboard.writeText(t).then(ok,()=>{selectCode()})}catch(err){selectCode()}};
  function selectCode(){const r=document.createRange();r.selectNodeContents($('#mCode'));const s=getSelection();s.removeAllRanges();s.addRange(r)}
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('board'))document.body.classList.remove('board')});
  const cv=Stage.cv;zBoot();
  cv.addEventListener('pointerdown',e=>{const m=Stage.mod,S=Stage.S;if(!m)return;const[x,y]=pos(e);S.touched=true;hideHint();const d=m.pick?m.pick(S,x,y):null;if(d){Stage.drag=d;try{cv.setPointerCapture(e.pointerId)}catch(_){}cv.style.cursor='grabbing';if(d.move)d.move(x,y);e.preventDefault()}else{const P=!m.click&&e.button===0?zAt(x,y):null;if(P){Stage.drag=zPan(P,x,y);try{cv.setPointerCapture(e.pointerId)}catch(_){}cv.style.cursor='grabbing';e.preventDefault()}else if(m.click){m.click(S,x,y)}}});
  cv.addEventListener('pointermove',e=>{const m=Stage.mod,S=Stage.S;if(!m)return;const[x,y]=pos(e);if(Stage.drag){Stage.drag.move&&Stage.drag.move(x,y);e.preventDefault()}else if(e.pointerType==='mouse'){const d=m.pick?m.pick(S,x,y):null;const zp=!d&&!m.click?zAt(x,y):null;cv.style.cursor=d||zp&&zp.zoomed?'grab':(m.click?'pointer':'default');if(m.hover)m.hover(S,x,y)}});
  const up=()=>{if(Stage.drag){Stage.drag.up&&Stage.drag.up();Stage.drag=null;cv.style.cursor='default'}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{if(Stage.mod&&Stage.mod.hover&&!Stage.drag)Stage.mod.hover(Stage.S,-1,-1)});
  document.addEventListener('keydown',e=>{const tg=e.target;if(document.querySelector('dialog[open]'))return;if(tg&&(tg.tagName==='INPUT'&&tg.type!=='range'&&tg.type!=='checkbox'||tg.tagName==='SELECT'||tg.tagName==='TEXTAREA'))return;if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key==='Escape'&&document.body.classList.contains('board')){toggleBoard(false);return}
    if(!Stage.mod)return;
    if(e.key===' '&&tg.tagName!=='BUTTON'){e.preventDefault();Stage.play=!Stage.play;setPlayIcon()}
    else if(e.key==='r'||e.key==='R')resetMod(true);
    else if(e.key==='t'||e.key==='T')toggleBoard()});
  /* Tilbakemelding: knappene vises bare når index.html har adressen til mottaket i data-url */
  const fb=$('#fb');
  if(fb&&SITE&&$('#fbForm').dataset.url){document.querySelectorAll('.fb-open').forEach(p=>p.hidden=false);
    document.addEventListener('click',e=>{if(e.target.closest('[data-fb]'))openFeedback()});
    $('#fbForm').onsubmit=sendFeedback;$('#fbForm').elements.type.forEach(r=>r.onchange=fbType);$('#fbClose').onclick=fbClose;
    fb.addEventListener('click',e=>{if(e.target===fb)fbClose()})}
  window.addEventListener('hashchange',()=>{route();countView()});
  if(SITE&&WEB&&'serviceWorker' in navigator)window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});
  route();
  countView();const gcs=$('#goatcounter');if(gcs)gcs.addEventListener('load',countView);
  requestAnimationFrame(tick);
  if(document.fonts&&document.fonts.load){Promise.all(['italic 16px KaTeX_Math','16px KaTeX_Main','16px "JetBrains Mono"','16px "Atkinson Hyperlegible"'].map(f=>document.fonts.load(f).catch(()=>{}))).then(()=>document.fonts.ready).then(()=>{document.querySelectorAll('#gallery canvas').forEach(c=>{if(c._done){c._done=false;thumbQ.push(c)}})})}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
