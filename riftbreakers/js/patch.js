'use strict';
/* LOST FRONTIER: RIFTBREAKERS — Patch Notes: what really changed, version by version.
   The published notes come with the game (patchdata.js), so they can be read without a connection, and from the server, which knows newer ones.
   Drafts and notes under review are on neither list. What has been read is kept on the device and, when signed in, on the account. */
const GAMEV={v:'0.7',d:'2027-01-02',n:['The Cast','โฉมใหม่ของฮีโร่']};
const PCAT={new:['New content','#37e0c0'],play:['Gameplay changes','#4fb8ff'],ui:['Interface and look','#8f9bff'],bal:['Balance changes','#ffc14a'],fix:['Bug fixes','#7ddc6a'],tech:['Technical improvements','#9fc4dc'],gone:['Removed or disabled','#ff7d7d']};
const vcmp=(a,b)=>{a=a.split('.').map(Number);b=b.split('.').map(Number);return a[0]-b[0]||a[1]-b[1]||(a[2]||0)-(b[2]||0)};
const PN={l:[],rd:new Set,on:0,
 boot(){this.l=(typeof PATCHES==='undefined'?[]:PATCHES).slice();let s=null;try{s=JSON.parse(localStorage.getItem('rb.pn'))}catch(e){}if(Array.isArray(s))this.rd=new Set(s);else{/* somebody new: only the latest update is news */this.l.slice(1).forEach(p=>this.rd.add(p.ver));this.fresh=1}this.sort()},
 sort(){this.l.sort((a,b)=>vcmp(b.ver,a.ver))},
 keep(){try{localStorage.setItem('rb.pn',JSON.stringify([...this.rd]))}catch(e){}},
 /* the server's list: newer notes are added; what is on both lists is shown as the server has it */
 async load(){if(!Srv.use||this.ld||Date.now()-(this.at||0)<20000)return;this.ld=1;try{const tk=Srv.ses?await Srv.token().catch(()=>null):null,r=await Srv.raw('/rest/v1/rpc/rb_patches',{},tk);if(r&&Array.isArray(r.l)){this.at=Date.now();const had=new Set(this.l.map(p=>p.ver)),m=new Map(this.l.map(p=>[p.ver,p]));for(const p of r.l)if(p&&/^\d+\.\d+(\.\d+)?$/.test(p.ver)&&Array.isArray(p.c))m.set(p.ver,p);this.l=[...m.values()];this.sort();const add=(r.rd||[]).filter(v=>!this.rd.has(v));add.forEach(v=>this.rd.add(v));if(add.length)this.keep();if(tk){const mine=[...this.rd].filter(v=>m.has(v)&&!(r.rd||[]).includes(v));if(mine.length)this.send(mine)}for(const p of this.l)if(!had.has(p.ver)&&!this.rd.has(p.ver)&&!App.play)UI.toast(Lang.t('New update')+' '+p.ver+': '+Ln(p.t));if(add.length||this.l.length!==had.size)UI.refresh()}}catch(e){}this.ld=0},
 async send(v){try{await Srv.mine('/rest/v1/rpc/rb_patch_read',{v})}catch(e){}},
 get last(){return this.l[0]},un(p){return!this.rd.has(p.ver)},get n(){return this.l.filter(p=>this.un(p)).length},
 read(v){if(this.rd.has(v))return;this.rd.add(v);this.keep();if(Srv.use&&Srv.ses)this.send([v]);const n=$('#nav');if(n&&!this.n)n.querySelectorAll('[data-go=codex] em').forEach(e=>e.remove())},
 /* the page in the browser is older than what the server announces */
 get old(){return this.last&&vcmp(this.last.ver,GAMEV.v)>0},
 date:d=>{const[y,m,q]=d.split('-').map(Number);return new Date(y,m-1,q).toLocaleDateString(Lang.on?'th-TH':'en-GB',{day:'numeric',month:'long',year:'numeric'})}};
PN.boot();
const UI6={codex:UI.s_codex,home:UI.s_home,settings:UI.s_settings,dot:UI.dot,onState:UI.onState,inp:UI.inp,go:UI.go};
Object.assign(UI,{
 dot(k){if(k==='codex'&&PN.n)return true;return UI6.dot.call(this,k)},
 onState(){const n=((Srv.S||{}).nw||[]).length;if(n!==PN.nwn){PN.nwn=n;PN.at=0}PN.load();return UI6.onState.call(this)},
 go(s,sub){if(s==='patch'&&!['patch','insp'].includes(this.scr))this.pfrom=['pre','room'].includes(this.scr)?'home':this.scr==='codex'?'codex:'+(this.sub.codex||''):this.scr==='settings'?'settings:'+(this.sub.settings||''):this.scr;return UI6.go.call(this,s,sub)},
 a_patch(v){this.pf='all';this.pq='';this.go('patch',v||(PN.last||{}).ver)},
 a_pclose(){const[s,b]=String(this.pfrom||'home').split(':');this.go(s==='patch'?'home':s,b||undefined)},
 a_pver(v){this.pf='all';this.go('patch',v);const m=$('#main');if(m)m.scrollTop=0},
 a_pcat(c){this.pf=c;this.plist()},
 a_psec(k,b){const o=this.po||(this.po={});const was=b.getAttribute('aria-expanded')==='true';o[k]=!was;b.setAttribute('aria-expanded',!was);b.parentNode.classList.toggle('cl',was)},
 a_pall(v){const o=this.po||(this.po={});document.querySelectorAll('.pns>button').forEach(b=>{o[b.dataset.v]=v==='1';b.setAttribute('aria-expanded',v==='1');b.parentNode.classList.toggle('cl',v!=='1')})},
 a_pmark(){for(const p of PN.l)PN.read(p.ver);this.render()},
 async a_preload(){try{const r=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(r)await r.update()}catch(e){}location.reload()},
 a_pim(v){const[t,id]=v.split(':');if(t==='w'&&WEAPONS[id])this.a_insp(id);else if(t==='h'&&HERO[id])this.a_hero(id);else if(t==='c')this.go('shop');else if(t==='m'&&MAPS[id])this.go('codex','maps')},
 /* pictures: taken from the game itself, so they show what is really in it */
 pim(k,big){const[t,id]=k.split(':'),n=t==='w'?WEAPONS[id]&&WEAPONS[id].n:t==='h'?HERO[id]&&HERO[id].name:t==='m'?MAPS[id]&&MAPS[id].n:t==='c'?WCRATES[id]&&WCRATES[id].n:'';if(!n)return'';const p=t==='m'?`<span class="pmp">${this.mapPic(id)}</span>`:Pic.tag(k,t==='c'?'wp cr':t==='h'?'wp hr':'wp');return`<button class="pim t-${t}" data-act=pim data-v="${k}" title="${esc(n)}" aria-label="${esc(n)}">${p}<small class=nt>${esc(n)}</small></button>`},
 hl(t,q){t=esc(t);if(!q)return t;const i=t.toLowerCase().indexOf(esc(q).toLowerCase());return i<0?t:t.slice(0,i)+'<mark>'+t.slice(i,i+esc(q).length)+'</mark>'+t.slice(i+esc(q).length)},
 pfind(p,q){q=q.trim().toLowerCase();return p.c.filter(c=>!q||[...c.n,...(c.d||[]),c.g,Lang.t(c.g),PCAT[c.c][0],Lang.t(PCAT[c.c][0])].some(t=>String(t).toLowerCase().includes(q)))},
 /* the changes: filter and search act on this part only, so the cursor stays in the field */
 pbody(p){const q=this.pq||'',f=this.pf||'all',l=this.pfind(p,q),o=this.po||(this.po={}),has=k=>p.c.some(c=>c.c===k);
  const sec=(k,t,c,b,n)=>{const op=o[k]!==undefined?o[k]:true;return`<section class="pns gl ${op||q?'':'cl'}" style="--c:${c}"><button data-act=psec data-v=${k} aria-expanded=${!!(op||q)}><i></i><b>${t}</b>${n!==undefined?`<em>${n}</em>`:''}<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button><div class=pnb><div>${b}</div></div></section>`};
  const row=c=>`<li><span class=ptg>${c.g}</span><div><b class=nt>${this.hl(Ln(c.n),q)}</b>${c.d?`<p class=nt>${this.hl(Ln(c.d),q)}</p>`:''}${c.im&&c.im.length?`<div class=pis>${c.im.map(k=>this.pim(k)).join('')}</div>`:''}</div></li>`;
  const cats=Object.keys(PCAT).filter(k=>f==='all'||f===k).map(k=>[k,l.filter(c=>c.c===k)]).filter(x=>x[1].length);
  const oth=q?PN.l.filter(x=>x!==p).map(x=>[x,this.pfind(x,q).length]).filter(x=>x[1]):[];
  return`<div class=pfl role=group aria-label="Categories"><button data-act=pcat data-v=all class="${f==='all'?'on':''}">All <em>${l.length}</em></button>${Object.entries(PCAT).map(([k,[n,c]])=>{const m=l.filter(x=>x.c===k).length;return`<button data-act=pcat data-v=${k} style="--c:${c}" class="${f===k?'on':''}" ${has(k)?'':'disabled'}>${n} <em>${m}</em></button>`}).join('')}</div>
  ${cats.map(([k,x])=>sec(k,PCAT[k][0],PCAT[k][1],`<ul class=pcl>${x.map(row).join('')}</ul>`,x.length)).join('')||`<p class="note">Nothing in this update matches.</p>`}
  ${oth.length?`<div class=pot><small>Also found in</small>${oth.map(([x,n])=>`<button data-act=pgo data-v=${x.ver}><b class=nt>${x.ver}</b> <em>${n}</em></button>`).join('')}</div>`:''}
  ${f==='all'&&!q&&p.ki&&p.ki.length?sec('ki','Known issues','#ffae5a',`<ul class=pl>${p.ki.map(x=>`<li class=nt>${esc(Ln(x))}</li>`).join('')}</ul>`,p.ki.length):''}${f==='all'&&!q&&p.dn&&p.dn.length?sec('dn','Developer notes','#7fd8ff',`<ul class=pl>${p.dn.map(x=>`<li class=nt>${esc(Ln(x))}</li>`).join('')}</ul>`):''}`},
 a_pgo(v){const q=this.pq;this.pf='all';this.go('patch',v);this.pq=q;const i=$('#pnq');if(i)i.value=q;this.plist()},
 plist(){const p=PN.l.find(x=>x.ver===this.sub.patch)||PN.last,n=$('#pnl');if(n&&p){n.innerHTML=this.pbody(p);this.ptrans&&this.ptrans()}},
 pst:p=>`<span class="pst s-${p.st||'published'}">${p.st==='archived'?'Archived':'Published'}</span>`,
 s_patch(){PN.load();const p=PN.l.find(x=>x.ver===this.sub.patch)||PN.last;if(!p)return`<div class=pg><h1>Patch Notes</h1><p class=mt>No update has been published yet.</p></div>`;this.sub.patch=p.ver;const un=PN.un(p),i=PN.l.indexOf(p),nx=PN.l[i-1],pv=PN.l[i+1];clearTimeout(this.prt);this.prt=setTimeout(()=>{if(this.scr==='patch'&&this.sub.patch===p.ver&&!document.hidden){PN.read(p.ver);document.querySelectorAll(`.pnh [data-v="${p.ver}"] .pun`).forEach(e=>e.remove())}},1600);
  const M3=(p.im||[]).filter(k=>k[0]!=='m'),bn=M3.length?Pic.tag('p:'+p.ver,'pbn'):`<span class="pbn mm">${(p.im||[]).map(k=>this.mapPic(k.slice(2))).join('')}</span>`;
  const nav=(x,t,d)=>x?`<button class=gl data-act=pver data-v=${x.ver}><small>${t}</small><b class=nt>${x.ver} · ${esc(Ln(x.t))}</b></button>`:'<span></span>';
  return`<div class="pg pnp"><header class=pnt><h1>Patch Notes</h1><label class=pnq>${I2('<circle cx=10.500 cy=10.500 r=6.500 /><path d="M15.500 15.500L21 21"/>')}<input id=pnq type=search placeholder="Search all updates" value="${esc(this.pq||'')}" aria-label="Search all updates" autocomplete=off></label><button class=pcx data-act=pclose aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg><span>Close</span></button></header>
  <aside class=pnh><h3>History${PN.n>1?`<button data-act=pmark>Mark all as read</button>`:''}</h3><div>${PN.l.map(x=>`<button data-act=pver data-v=${x.ver} class="${x===p?'on':''}" ${x===p?'aria-current=true':''}><b class=nt>${x.ver}</b><span class=nt>${esc(Ln(x.t))}</span><small class=nt>${PN.date(x.d)}</small>${PN.un(x)?'<u class=pun>New</u>':x.st==='archived'?'<u class=par>Archived</u>':''}</button>`).join('')}</div></aside>
  <article class=pna><div class="phe gl">${bn}<div><p class=pme>${i===0?'<span class=plt>Latest update</span>':''}${this.pst(p)}${un?'<span class=pun>New</span>':'<span class=prd>Read</span>'}</p><h2><span class=nt>${p.ver}</span> <b class=nt>${esc(Ln(p.t))}</b></h2><p class=pdt><span class=nt>${PN.date(p.d)}</span>${(p.pf||[]).map(x=>`<i class=nt>${x==='Mobile'&&Lang.on?'มือถือ':esc(x)}</i>`).join('')}</p><p class="psm nt">${esc(Ln(p.s))}</p></div></div>
  ${PN.old?`<p class=note>Your game is version ${GAMEV.v}. Version ${PN.last.ver} is ready. <button data-act=preload>Load the new version</button></p>`:''}
  <div class=pex><small>Every line was checked in the game before it was published.</small><span><button data-act=pall data-v=1>Open all</button><button data-act=pall data-v=0>Close all</button></span></div>
  <div id=pnl>${this.pbody(p)}</div><nav class=pnn aria-label="Other updates">${nav(pv,'Previous update')}${nav(nx,'Next update')}</nav></article></div>`},
 inp(e){const t=e.target;if(t.id==='pnq'){this.pq=t.value;clearTimeout(this.pqt);this.pqt=setTimeout(()=>this.plist(),120);return}UI6.inp.call(this,e)},
 /* lobby: the newest update is the first card */
 pcard(){const p=PN.last;if(!p)return'';const k=(p.im||[]).find(x=>x[0]==='w'||x[0]==='h');return`<button class="ft upd ${PN.un(p)?'un':''}" data-act=patch data-v=${p.ver} style="--c:#37d0ff">${k?Pic.tag(k,'upp'):''}<small>Latest update${PN.un(p)?' <u>New</u>':''}</small><b class=nt>${p.ver} · ${esc(Ln(p.t))}</b></button>`},
 s_home(){return UI6.home.call(this).replace('<section class=lf>','<section class=lf>'+this.pcard())},
 /* News Center */
 s_codex(){let h=UI6.codex.call(this);if((this.sub.codex||'worlds')!=='news')return h;const p=PN.last;return h.replace('<h3>Developer updates</h3>',(p?`<button class="pnw gl" data-act=patch data-v=${p.ver}>${Pic.tag('p:'+p.ver,'pbn')}<span><small>Latest update${PN.un(p)?' <u class=pun>New</u>':''}</small><b class=nt>${p.ver} · ${esc(Ln(p.t))}</b><em class=nt>${esc(Ln(p.s))}</em></span></button><div class=pnl2>${PN.l.slice(1,7).map(x=>`<button data-act=patch data-v=${x.ver}><b class=nt>${x.ver}</b><span class=nt>${esc(Ln(x.t))}</span>${PN.un(x)?'<u class=pun>New</u>':''}<small class=nt>${PN.date(x.d)}</small></button>`).join('')}</div>`:'')+'<h3>Developer updates</h3>')},
 /* game version, at the foot of every settings page */
 s_settings(){return UI6.settings.call(this).replace(/<\/div>\s*$/,`<div class="pvi gl"><span><small>Game version</small><b class=nt>${GAMEV.v} · ${Ln(GAMEV.n)}</b><i class=nt>${PN.date(GAMEV.d)}</i></span><span><small>Newest on the server</small><b class=nt>${PN.at&&PN.last?PN.last.ver:'–'}</b><i>${!PN.at?'Not connected':PN.old?'Your game is older':'Up to date'}</i></span><p class=btns>${PN.old?'<button class=go data-act=preload>Load the new version</button>':''}<button data-act=patch data-v=${GAMEV.v}>Patch Notes</button></p></div></div>`)}});
FIN[0].d='The maker’s own materials, with a line in the hero’s colour.';
