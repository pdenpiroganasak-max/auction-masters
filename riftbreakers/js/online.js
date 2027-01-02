/* RIFTBREAKERS on its own server.
   Srv    the account and the state of friends, party, room and queue, asked for every few seconds and at once when the server calls
   Live   the socket on which the server calls. It carries no content, only "something is new"
   Link   the match itself: straight from player to player (WebRTC); through the server if a network does not allow that
   Voice  talking in a party, also from player to player */
'use strict';
const SRV_CFG=(()=>{const c=typeof RB_SERVER==='undefined'?{}:RB_SERVER;if(/^(127\.0\.0\.1|localhost)$/.test(location.hostname))return window.RB_TEST||{};return/^https:\/\/[a-z0-9.-]+$/.test(c.url||'')&&/^sb_publishable_[\w-]+$/.test(c.key||'')?c:{}})();
const Srv={url:SRV_CFG.url||'',key:SRV_CFG.key||'',ses:null,S:null,st:'off',dt:0,chatS:{},
 /* off: no server here. out: nobody signed in. up: working. down: signed in, server not reachable */
 get use(){return !!this.url&&!(window.claude&&window.claude.use)},get up(){return this.st==='up'},get uid(){return this.ses&&this.ses.uid},
 box(s){this.ses=s;try{s?localStorage.setItem('rb.session',JSON.stringify(s)):localStorage.removeItem('rb.session')}catch(e){}},
 async raw(path,body,tk){const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);let r,j;try{r=await fetch(this.url+path,{method:'POST',headers:{apikey:this.key,'content-type':'application/json',...(tk?{authorization:'Bearer '+tk}:{})},body:JSON.stringify(body),signal:c.signal,cache:'no-store',credentials:'omit'});j=await r.json().catch(()=>null)}catch(e){throw Object.assign(new Error('The server cannot be reached right now'),{net:1})}finally{clearTimeout(t)}if(!r.ok)throw Object.assign(new Error('The server cannot be reached right now'),{code:r.status,net:r.status>=500,why:j&&(j.error_code||j.code)});return j},
 async token(force){const s=this.ses;if(!s)throw Object.assign(new Error('Please sign in'),{code:401});if(!force&&s.exp-Date.now()>60000)return s.at;if(!this.rp)this.rp=this.renew(s.at).finally(()=>this.rp=null);return this.rp},
 async renew(was){const f=async()=>{let s=this.ses;try{const b=JSON.parse(localStorage.getItem('rb.session'));if(b&&b.uid===s.uid&&b.at!==was){this.ses=b;if(b.exp-Date.now()>60000)return b.at;s=b}}catch(e){}try{const j=await this.raw('/auth/v1/token?grant_type=refresh_token',{refresh_token:s.rt});this.box({at:j.access_token,rt:j.refresh_token,exp:Date.now()+j.expires_in*1000,uid:s.uid});Live.fresh();return j.access_token}catch(e){if(e.net)throw e;this.lost();throw Object.assign(new Error('Please sign in again'),{code:401})}};return navigator.locks&&navigator.locks.request?navigator.locks.request('rb-session',f):f()},
 async mine(path,b){try{return await this.raw(path,b,await this.token())}catch(e){if(e.code!==401||e.net)throw e;return this.raw(path,b,await this.token(1))}},
 out(j){if(j&&j.err)throw Object.assign(new Error(j.err),{code:j.code||400});return j},
 async rpc(p,b={}){return this.out(await this.mine('/rest/v1/rpc/rb_call',{p,b}))},
 async fn(p,b={},open){const j=this.out(open&&!this.ses?await this.raw('/functions/v1/rb',{p,b}):await this.mine('/functions/v1/rb',{p,b}));if(j.d&&!(j.rev<(this.rev||0)&&this.ruid===this.uid)){this.rev=j.rev;this.ruid=this.uid;Save.took(j.d)}return j},
 /* one after the other: two requests at once would race for the same save */
 async act(a,o,quiet){const w=this.line||Promise.resolve();let f;this.line=new Promise(r=>f=r);await w;let j;try{j=await this.fn('act',{a,o})}finally{f()}if(!quiet)this.soon();return j.out},
 /* ---------- accounts */
 async enter(j){this.box(j.s);const r=await this.fn('load');this.st='up';this.S=null;this.dt=0;Live.start();this.soon();return r},
 async guest(){return this.enter(this.out(await this.raw('/functions/v1/rb',{p:'guest',b:{}})))},
 async register(uname,pass){const j=await this.fn('register',{uname,pass},1);await this.enter(j);return j.code},
 async login(uname,pass){const j=this.out(await this.raw('/functions/v1/rb',{p:'login',b:{uname,pass}}));await this.leave(1);await this.enter(j)},
 async recover(uname,code,pass){const j=this.out(await this.raw('/functions/v1/rb',{p:'recover',b:{uname,code,pass}}));await this.leave(1);await this.enter(j);return j.code},
 async leave(quiet,scope='local'){if(this.ses&&!quiet)try{await this.raw('/auth/v1/logout?scope='+scope,{},this.ses.at)}catch(e){}if(scope==='others')return;Live.stop();Net.drop();this.box(null);this.S=null;this.st='out';clearTimeout(this.tm);try{localStorage.removeItem('rb.save')}catch(e){}},
 lost(){this.box(null);this.st='out';Live.stop();Net.drop();this.S=null;UI.toast('Please sign in again');UI.refresh()},
 async boot(){if(!this.use)return;this.st='out';try{this.ses=JSON.parse(localStorage.getItem('rb.session'))}catch(e){}if(!this.ses||!this.ses.rt){this.ses=null;return}this.st='down';const c=Save.cached();if(c)Save.took(c);await this.again()},
 async again(){try{await this.fn('load');this.st='up';if(document.body.dataset.s==='intro'&&Save.d.intro)UI.go('home');Live.start();this.sync();this.rpc('me',{tz:Intl.DateTimeFormat().resolvedOptions().timeZone}).catch(()=>{});this.rpc('account',{dev:devName()}).catch(()=>{});Reports.go()}catch(e){if(this.ses){this.st='down';clearTimeout(this.tm);this.tm=setTimeout(()=>this.again(),12000)}}UI.refresh()},
 /* ---------- the state */
 soon(){clearTimeout(this.tm);this.tm=setTimeout(()=>this.sync(),30)},
 every(){const S=this.S,p=App.play;if(p&&!(p.o.net))return 15000;if(S&&(S.rm||S.q||S.pt))return p?7000:Live.ok?4500:2200;return document.hidden?25000:Live.ok?14000:6000},
 async sync(){clearTimeout(this.tm);if(!this.ses)return;if(this.sy){this.re=1;return}this.sy=1;try{const p=App.play;const t0=Date.now();const s=await this.rpc('sync',{act:p?(p.o.net?(p.o.ranked?'ranked':'match'):p.g.mode==='practice'?'practice':p.g.mode==='nexus'?'nexus':'match'):'lobby',...(this.sig?{s:this.sig}:{})});this.dt=s.t-(t0+Date.now())/2;this.ping=Date.now()-t0;if(this.st==='down'){this.st='up';Live.start()}this.fails=0;this.took(s)}catch(e){if(this.ses&&(e.net||e.code>=500)){if(++this.fails>2&&this.st==='up'){this.st='down';UI.refresh()}}else if(e.code===403){this.ban=e.message;UI.refresh()}}this.sy=0;clearTimeout(this.tm);this.tm=setTimeout(()=>this.sync(),this.re?60:this.every()*(1+(this.fails||0)));this.re=0},
 now(){return Date.now()+this.dt},
 took(s){const o=this.S;for(const g of s.sig||[]){if(g.i<=(this.sig||0))continue;this.sig=g.i;try{if(g.d&&g.d.v)Voice.sig(g.f,g.d);else Net.sig(g.f,g.d)}catch(e){console.warn(e)}}this.S=s;this.uidMap=new Map([...(s.fr||[]),...((s.pt||{}).l||[])].map(p=>[p.id,p]));this.tell(o,s);UI.duels(o,s);Net.srvRoom(s.rm);const k=JSON.stringify([s.me,s.fr.map(f=>[f.id,f.st,f.fav,f.wt,f.c]),s.inc,s.inv,s.du,s.pt,s.q&&s.q.k,s.q&&s.q.n,s.wb,s.nw.length]);if(k!==this.lk){this.lk=k;UI.onState()}else if(s.q)UI.tick()},
 /* what is new, said once */
 tell(o,s){if(App.play||s.me.dnd)return;const T=t=>UI.toast(t);if(o){for(const r of s.inc)if(!o.inc.some(x=>x.id===r.id))T(r.n+' sent you a friend request');for(const f of s.fr){const p=o.fr.find(x=>x.id===f.id);if(!p)T(f.n+' is now your friend');else if(p.st==='off'&&f.st!=='off'&&f.st!=='dnd')T(f.n+' is online');if(p&&f.wt&&f.wt!==p.wt&&UI.dm!==f.id)T('Message from '+f.n)}if(o.q&&!s.q&&!s.rm)T('Search stopped')}for(const i of s.inv)if(!o||!o.inv.some(x=>x.k===i.k&&x.id===i.id))UI.invited(i);if((s.wb||{}).fell&&s.wb.me&&!s.wb.me.paid&&(!o||!o.wb.fell))T('The World Boss has fallen. Your reward is in Events')},
 friend(id){return(this.S&&this.S.fr||[]).find(f=>f.id===id)},
 name(id){const p=this.uidMap&&this.uidMap.get(id);return p?p.n:'Player'}
};
/* ---------- reports of finished online matches. They are kept on this device until the server has answered. */
const Reports={l:[],get(){try{this.l=JSON.parse(localStorage.getItem('rb.reports'))||[]}catch(e){this.l=[]}return this.l},put(){try{localStorage.setItem('rb.reports',JSON.stringify(this.l.slice(-6)))}catch(e){}},
 add(r){this.get();this.l.push({...r,at:Date.now()});this.put();return this.one(r)},
 async one(r){for(let i=0;i<24;i++){try{const j=await Srv.fn('report',{id:r.id,w:r.w,j:r.j});if(!j.wait){this.l=this.get().filter(x=>x.id!==r.id);this.put();return j.void?{void:1}:j.out}}catch(e){if(!e.net&&e.code!==401){this.l=this.get().filter(x=>x.id!==r.id);this.put();throw e}}await new Promise(q=>setTimeout(q,i<4?1200:2600))}throw new Error('The server has not confirmed this match yet. It will be counted when it does.')},
 go(){for(const r of this.get()){if(Date.now()-r.at>6e5)continue;this.one(r).then(()=>UI.refresh(),()=>{})}}};
const Live={ws:null,ok:false,ref:0,ch:new Map(),
 start(){if(this.ws||!Srv.ses)return;let w;try{w=this.ws=new WebSocket(Srv.url.replace(/^http/,'ws')+'/realtime/v1/websocket?vsn=2.0.0&apikey='+encodeURIComponent(Srv.key))}catch(e){return}w.onopen=()=>{this.tr=0;this.join('u:'+Srv.uid,()=>Srv.soon());for(const t of this.ch.keys())if(!t.startsWith('u:'))this.sendJoin(t);clearInterval(this.hb);this.hb=setInterval(()=>this.push(null,'phoenix','heartbeat',{}),24000)};w.binaryType='arraybuffer';w.onmessage=e=>{const m=rtFrame(e.data);if(!m)return;const[,ref,topic,ev,p]=m;const t=String(topic).replace(/^realtime:/,''),c=this.ch.get(t);if(!c)return;if(ev==='phx_reply'&&ref===c.ref){c.on=p.status==='ok';if(t[0]==='u')this.ok=c.on;if(c.on&&c.up)c.up()}else if(ev==='broadcast')c.f(p.event,p.payload);else if(ev==='phx_error'||ev==='phx_close'||ev==='system'&&p&&p.status==='error'){c.on=false;if(t[0]==='u')this.ok=false;clearTimeout(c.t);c.t=setTimeout(()=>this.ch.get(t)===c&&this.sendJoin(t),4000)}};w.onclose=w.onerror=()=>{if(this.ws!==w)return;this.ws=null;this.ok=false;clearInterval(this.hb);for(const c of this.ch.values())c.on=false;if(Srv.ses){this.tr=Math.min(6,(this.tr||0)+1);setTimeout(()=>this.start(),1000*2**this.tr*(.7+Math.random()*.6))}}},
 push(j,topic,ev,p){const w=this.ws;if(!w||w.readyState!==1)return null;const r=String(++this.ref);w.send(JSON.stringify([j,r,topic,ev,p]));return r},
 async sendJoin(t){const c=this.ch.get(t);if(!c)return;let tk;try{tk=await Srv.token()}catch(e){return}c.j=String(++this.ref);const w=this.ws;if(!w||w.readyState!==1)return;c.ref=String(++this.ref);w.send(JSON.stringify([c.j,c.ref,'realtime:'+t,'phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[],private:true},access_token:tk}]))},
 join(t,f,up){const o=this.ch.get(t);if(o){o.f=f;o.up=up||o.up}else this.ch.set(t,{f,up});this.sendJoin(t)},
 leave(t){const c=this.ch.get(t);if(!c)return;this.ch.delete(t);clearTimeout(c.t);this.push(c.j,'realtime:'+t,'phx_leave',{})},
 say(t,ev,p){const c=this.ch.get(t);if(c&&c.on)this.push(c.j,'realtime:'+t,'broadcast',{type:'broadcast',event:ev,payload:p})},
 async fresh(){if(!this.ws)return;for(const[t,c]of this.ch)this.push(c.j,'realtime:'+t,'access_token',{access_token:Srv.ses.at})},
 stop(){const w=this.ws;this.ws=null;this.ok=false;this.ch.clear();clearInterval(this.hb);if(w)try{w.close()}catch(e){}}};
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
const gathered=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,1500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
/* the connection of one match. Host: one line to every player. Others: one line to the host. */
class Link{
 constructor(C,host,hostId){this.C=C;this.host=host;this.to=hostId;this.p=new Map();this.fast=new Map();this.t0=performance.now();this.n=0;if(!host)this.dial()}
 peer(u){let q=this.p.get(u);if(!q){q={u,got:0,via:''};this.p.set(u,q)}return q}
 wire(q,dc){q.dc=dc;dc.onopen=()=>{q.via='direct';if(q.rl){Live.leave(q.rl);q.rl=null}};dc.onclose=()=>{if(q.dc===dc){q.dc=null;if(q.via==='direct')q.via='';if(!this.host&&!this.dead)this.redial()}};dc.onmessage=e=>this.got(q,e.data)}
 got(q,t){if(t.length>9000)return;let m;try{m=JSON.parse(t)}catch(e){return}if(!m||typeof m!=='object')return;q.got=performance.now();const o=this.fast.get(q.u)||{};if(m.s&&!this.host)o.s=m.s;if(m.in&&this.host)o.in=m.in;if(m.pg){const f=this.host?q.u:m.f;if(this.host){this.all({pg:m.pg,f},q.u);o.pg=m.pg}else if(typeof f==='string'){const z=this.fast.get(f)||{};z.pg=m.pg;this.fast.set(f,z)}}this.fast.set(q.u,o);if(m.s&&!this.host&&this.C.live&&this.C.game)Net.recv()}
 /* ---- the caller's side */
 async dial(){const q=this.peer(this.to);const id=this.id=(this.id||0)+1;q.via='';try{if(q.pc)q.pc.close();if(window.RB_NORTC)throw 0;const pc=q.pc=new RTCPeerConnection(ICE);this.wire(q,pc.createDataChannel('g',{ordered:false,maxRetransmits:0}));await pc.setLocalDescription(await pc.createOffer());await gathered(pc);if(this.dead||this.id!==id)return;await Srv.rpc('sig',{to:this.to,d:{o:pc.localDescription.sdp,k:id}})}catch(e){}setTimeout(()=>{if(!this.dead&&this.id===id&&q.via!=='direct')this.relay(q)},window.RB_NORTC?50:6000)}
 redial(){clearTimeout(this.rt);this.rt=setTimeout(()=>{if(!this.dead)this.dial()},800)}
 relay(q){const u=this.host?q.u:Srv.uid,t='rl:'+this.C.id+':'+u;if(q.rl===t)return;q.rl=t;q.via='server';Live.join(t,(e,p)=>{if(p&&typeof p.x==='string')this.got(q,p.x)});if(!this.host)Srv.rpc('sig',{to:this.to,d:{rl:1}}).catch(()=>{})}
 /* ---- the host's side */
 async sig(f,d){if(this.host){const q=this.peer(f);if(d.rl){this.relay(q);return}if(typeof d.o!=='string')return;try{if(q.pc)q.pc.close();const pc=q.pc=new RTCPeerConnection(ICE);pc.ondatachannel=e=>this.wire(q,e.channel);await pc.setRemoteDescription({type:'offer',sdp:d.o});await pc.setLocalDescription(await pc.createAnswer());await gathered(pc);await Srv.rpc('sig',{to:f,d:{a:pc.localDescription.sdp,k:d.k}})}catch(e){}}else if(typeof d.a==='string'&&d.k===this.id&&f===this.to){const q=this.peer(f);if(q.pc&&q.pc.signalingState==='have-local-offer')q.pc.setRemoteDescription({type:'answer',sdp:d.a}).catch(()=>{})}}
 to1(q,s,slow){if(q.dc&&q.dc.readyState==='open'){if(q.dc.bufferedAmount<60000)q.dc.send(s)}else if(q.rl&&(!slow||(q.k=(q.k||0)+1)%3===0))Live.say(q.rl,'g',{x:s})}
 all(o,not){const s=JSON.stringify(o);for(const q of this.p.values())if(q.u!==not)this.to1(q,s)}
 send(o){if(o.s&&this.host){const s=JSON.stringify({s:o.s});for(const q of this.p.values())this.to1(q,s,1)}else if(o.in&&!this.host)this.to1(this.peer(this.to),JSON.stringify({in:o.in}),1);if(o.pg)this.host?this.all({pg:o.pg,f:Srv.uid}):this.to1(this.peer(this.to),JSON.stringify({pg:o.pg}))}
 seen(u){const q=this.p.get(u),n=performance.now();return n-this.t0<14000||q&&n-q.got<4000}
 via(){if(!this.host)return(this.p.get(this.to)||{}).via;const l=[...this.p.values()];return l.some(q=>q.via==='server')?'server':l.length?'direct':''}
 close(){this.dead=1;clearTimeout(this.rt);for(const q of this.p.values()){if(q.rl)Live.leave(q.rl);if(q.pc)try{q.pc.close()}catch(e){}}}
}
/* ---------- voice in the party. Off until the player turns it on. */
const Voice={on:false,p:new Map(),st:null,mute:false,
 mates(){const s=Srv.S;return s&&s.pt?s.pt.l.filter(p=>p.id!==Srv.uid).map(p=>p.id):[]},
 async start(){if(this.on)return;try{this.st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false})}catch(e){UI.toast('The microphone is not available. Allow it in the browser settings.');return}this.on=true;for(const u of this.mates())this.tell(u,{v:'hi'});UI.refresh()},
 tell(u,d){Srv.rpc('sig',{to:u,d}).catch(()=>{})},
 make(u){let q=this.p.get(u);if(q)q.pc.close();q={pc:new RTCPeerConnection(ICE)};this.p.set(u,q);for(const t of this.st.getTracks())q.pc.addTrack(t,this.st);q.pc.ontrack=e=>{q.a=q.a||new Audio();q.a.srcObject=e.streams[0];q.a.play().catch(()=>{})};q.pc.onconnectionstatechange=()=>{q.up=q.pc.connectionState==='connected';if(['failed','closed'].includes(q.pc.connectionState)&&this.p.get(u)===q)this.p.delete(u);UI.refresh()};return q},
 async call(u){const q=this.make(u);await q.pc.setLocalDescription(await q.pc.createOffer());await gathered(q.pc);this.tell(u,{v:'o',s:q.pc.localDescription.sdp})},
 async sig(u,d){if(!this.on||!this.mates().includes(u))return;if(d.v==='hi'){if(Srv.uid<u)await this.call(u);else this.tell(u,{v:'yo'})}else if(d.v==='yo'){if(Srv.uid<u)await this.call(u)}else if(d.v==='o'){const q=this.make(u);await q.pc.setRemoteDescription({type:'offer',sdp:d.s});await q.pc.setLocalDescription(await q.pc.createAnswer());await gathered(q.pc);this.tell(u,{v:'a',s:q.pc.localDescription.sdp})}else if(d.v==='a'){const q=this.p.get(u);if(q)await q.pc.setRemoteDescription({type:'answer',sdp:d.s})}else if(d.v==='bye'){const q=this.p.get(u);if(q){q.pc.close();this.p.delete(u)}UI.refresh()}},
 flip(){this.mute=!this.mute;if(this.st)for(const t of this.st.getTracks())t.enabled=!this.mute;UI.refresh()},
 stop(){if(!this.on)return;for(const u of this.mates())this.tell(u,{v:'bye'});for(const q of this.p.values())q.pc.close();this.p.clear();if(this.st)for(const t of this.st.getTracks())t.stop();this.st=null;this.on=false;UI.refresh()}};
