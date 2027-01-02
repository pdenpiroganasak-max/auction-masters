/* The server side of the world, seen from the browser. Two servers speak the same language here:
   claude   the store and live room of the artifact: no password, the account is the one of claude.ai
   sb       the game's own Supabase project (server/1_veyra.sql and server/functions/vy), for the website outside Claude
   Everything works alone as well; a server only adds to it. */
'use strict';
const Online={kind:'off',up:false,me:{id:'',pid:'',n:'',look:0,vis:true,own:false},fr:[],inc:[],out:[],on:1,tick:0,save:null,rev:0,
 clean:s=>String(s||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,16),
 pidOf(id){let a=2166136261,b=5381;for(const c of String(id)){a=Math.imul(a^c.charCodeAt(0),16777619);b=Math.imul(b,33)^c.charCodeAt(0)}const AB='0123456789ABCDEFGHJKMNPQRSTVWXYZ';let s='';for(let i=0;i<8;i++){const v=i<4?a>>>i*5:b>>>(i-4)*5;s+=AB[v&31]}return'VY-'+s},
 local(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem('veyra.'+k)||'null');localStorage.setItem('veyra.'+k,JSON.stringify(v))}catch(e){return null}},
 async init(){this.save=this.local('save');const lk=this.local('me');if(lk){this.me.n=this.clean(lk.n);this.me.look=clamp(lk.look|0,0,5)}if(!this.me.n)this.me.n='Explorer-'+Math.random().toString(36).slice(2,6).toUpperCase();const d=this.local('dec');if(d&&!Array.isArray(d))this.ldec=d;
  const S=window.VEYRA_TEST||VEYRA_SERVER,inC=!window.VEYRA_TEST&&window.claude&&window.claude.use;if(!inC&&/^https?:\/\//.test(S.url||'')&&S.key){this.kind='sb';SB.url=S.url;SB.key=S.key;await SB.boot()}else if(inC){this.kind='claude';CL.boot()}this.changed()},
 changed(){if(window.UI)UI.online()},
 canon(dec,best){DB.dec=dec||{};if(best!==undefined)DB.best=String(best||'');if(window.UI)UI.canon()},
 state(){const p=App.p;return{v:1,x:Math.round(p.x),z:Math.round(p.z),yaw:+p.yaw.toFixed(2),hour:+App.hour.toFixed(2),t:Date.now()}},
 async keep(force){if(!App.ready||App.title)return;const s=this.state(),o=this.save;if(!force&&o&&Math.hypot(o.x-s.x,o.z-s.z)<4)return;this.save=s;this.local('save',s);this.local('me',{n:this.me.n,look:this.me.look});if(!this.up)return;try{this.kind==='claude'?await CL.store(s):this.kind==='sb'&&await SB.store(s)}catch(e){}},
 async set(o){Object.assign(this.me,o);if(o.n!==undefined)this.me.n=this.clean(o.n)||'Explorer';this.local('me',{n:this.me.n,look:this.me.look});if(this.up)this.kind==='claude'?await CL.card():await SB.rpc('me',{n:this.me.n,look:this.me.look,vis:this.me.vis?1:0});this.changed()},
 async friend(d,v){if(!this.up)throw new Error(T('ต้องออนไลน์ก่อน','You need to be online'));this.kind==='claude'?await CL.friend(d,v):await SB.rpc('friend',d==='ask'?{do:d,pid:v}:{do:d,id:v});if(this.kind==='sb')await SB.sync();this.changed()},
 async decide(k,s,note=''){if(!this.me.own)throw new Error(T('เฉพาะเจ้าของ VEYRA เท่านั้น','Only the owner of VEYRA'));this.kind==='claude'?await CL.decide(k,s,note):await SB.decide(k,s,note)},
 async bestiary(txt){if(!this.me.own)throw new Error(T('เฉพาะเจ้าของ VEYRA เท่านั้น','Only the owner of VEYRA'));txt=String(txt).slice(0,110000);this.kind==='claude'?await CL.best(txt):await SB.best(txt)},
 place(){const p=App.p,c=World.cities.find(c=>Math.hypot(c.x-p.x,c.z-p.z)<c.R+30);return c?pad(c.id)+' '+c.name:World.cont[(World.con[World.cell(p.x,p.z)]||1)-1].name},
 /* what others tell about themselves is checked before it is drawn */
 hear(id,d){if(!d||typeof d!=='object')return;const f=v=>typeof v==='number'&&Number.isFinite(v);if(![d.x,d.y,d.z,d.r].every(f)||d.x<0||d.x>World.W||d.z<0||d.z>World.H||Math.abs(d.y)>2000)return;let o=App.others.get(id);if(!o){if(App.others.size>40)return;o={x:d.x,y:d.y,z:d.z,yaw:d.r,sp:0};App.others.set(id,o)}if(Math.hypot(o.x-d.x,o.z-d.z)>60){o.x=d.x;o.y=d.y;o.z=d.z}o.tx=d.x;o.ty=d.y;o.tz=d.z;o.tr=d.r;o.s=clamp(+d.s||0,0,9);o.a=d.a?1:0;o.w=d.w?1:0;o.n=this.clean(d.n)||'Explorer';const l=clamp(d.l|0,0,5);if(o.l!==l){o.l=l;o.h=null}o.at=performance.now()},
 mine(){const p=App.p,r=v=>Math.round(v*100)/100;return{x:r(p.x),y:r(p.y),z:r(p.z),r:r(p.yaw),s:r(Math.hypot(p.vx,p.vz)),a:p.gr||App.sw?0:1,w:App.sw?1:0,n:this.me.n,l:this.me.look}},
 step(dt){this.tick+=dt;const now=performance.now(),p=App.p;let near=0;for(const[k,o]of App.others){if(now-o.at>(this.kind==='claude'?600000:14000)){App.others.delete(k);continue}const q=1-Math.exp(-dt*9);o.x=lerp(o.x,o.tx,q);o.y=lerp(o.y,o.ty,q);o.z=lerp(o.z,o.tz,q);o.yaw+=Math.atan2(Math.sin(o.tr-o.yaw),Math.cos(o.tr-o.yaw))*q;const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<320&&near<(App.R.hq?12:6)){near++;if(!o.h)o.h=new Hero(App.R,o.l);o.h.step(dt,o.s,o.a,o.w,0)}else o.h=null}this.near=near;
  if(this.tick>(near?.14:.5)&&this.up&&!App.title&&this.me.vis){this.tick=0;const s=JSON.stringify(this.mine());if(s!==this.last||this.kind==='sb'&&now-(this.lat||0)>3000){this.last=s;this.lat=now;this.kind==='claude'?CL.say(this.mine()):SB.say(this.mine())}}
  this.kt=(this.kt||0)+dt;if(this.kt>20){this.kt=0;this.keep()}}
};
/* ---------- inside Claude */
const CL={async boot(){const u=n=>window.claude.use(n).catch(()=>null);const[db,user,room]=await Promise.all([u('db'),u('user'),u('room')]);const O=Online;if(!user||!db)return;const id=await user.id().catch(()=>null);if(!id)return;this.db=db;this.id=id;O.me.id=id;O.me.pid=O.pidOf(id);O.me.own=!!await user.isOwner().catch(()=>false);
  try{const s=await db.doc(`players/${id}`).get();if(s.exists){const d=s.data();O.me.n=O.clean(d.n)||O.me.n;O.me.look=clamp(d.look|0,0,5);O.me.vis=d.vis!==0}}catch(e){}
  try{const s=await db.doc(`data/users/${id}/save`).get();if(s.exists){const d=s.data();if(!O.save||d.t>O.save.t)O.save={...d}}}catch(e){}
  O.up=true;this.card().catch(()=>{});
  db.collection('decisions').onSnapshot(s=>{const o={};for(const d of s.docs){const v=d.data();if(v&&(v.s==='ok'||v.s==='no'))o[d.id]={s:v.s,note:String(v.note||''),t:v.t}}O.canon(o)},()=>{});db.doc('bestiary/main').onSnapshot(s=>O.canon(DB.dec,s.exists?s.data().txt:''),()=>{});
  this.pl={};this.lk={};db.collection('players').onSnapshot(s=>{this.pl={};for(const d of s.docs)this.pl[d.id]=d.data();this.calc()},()=>{});db.collection('friends').onSnapshot(s=>{this.lk={};for(const d of s.docs)this.lk[d.id]=(d.data()||{}).l||{};this.calc()},()=>{});
  if(room){this.room=room;room.onPeers(ch=>{const live=new Set(),on=new Set();for(const q of ch.peers){if(q.kind!=='viewer')continue;const k=q.by||q.peer;on.add(k);if(q.sameTab)continue;const d=q.presence&&q.presence.at;if(d&&!this.blocked(k)){live.add(q.peer);Online.hear(q.peer,d)}}for(const k of App.others.keys())if(!live.has(k))App.others.delete(k);this.here=on;O.on=Math.max(1,on.size);this.calc()},()=>{this.room=null})}setInterval(()=>this.card().catch(()=>{}),120000);O.changed()},
 say(d){if(this.room)this.room.presence({at:d}).catch(()=>{})},
 blocked(k){return(this.lk&&this.lk[this.id]||{})[k]===2},
 card(){const O=Online;return this.db.doc(`players/${this.id}`).set({pid:O.me.pid,n:O.me.n,look:O.me.look,vis:O.me.vis?1:0,place:App.ready&&O.me.vis?O.place():'',seen:Date.now()})},
 store(s){return this.db.doc(`data/users/${this.id}/save`).set(s)},
 /* two lists make a friendship: each side writes only its own */
 calc(){const O=Online,me=this.lk[this.id]||{},show=k=>{const p=this.pl[k]||{};return{id:k,pid:String(p.pid||''),n:O.clean(p.n)||'Explorer',on:p.vis!==0&&!!(this.here&&this.here.has(k)),place:O.clean(p.place)}};O.fr=[];O.out=[];O.inc=[];for(const k in me)if(me[k]===1)((this.lk[k]||{})[this.id]===1?O.fr:O.out).push(show(k));for(const k in this.lk)if(k!==this.id&&this.lk[k][this.id]===1&&!me[k])O.inc.push(show(k));O.changed()},
 async friend(d,v){const l={...(this.lk[this.id]||{})};if(d==='ask'){const k=Object.keys(this.pl).find(k=>this.pl[k].pid===String(v).trim().toUpperCase());if(!k)throw new Error(T('ไม่พบ Player ID นี้','No player has this Player ID'));if(k===this.id)throw new Error(T('นี่คือ Player ID ของคุณเอง','This is your own Player ID'));l[k]=1}else if(d==='yes')l[v]=1;else if(d==='no')l[v]===1?delete l[v]:l[v]=3;else if(d==='block')l[v]=2;else delete l[v];await this.db.doc(`friends/${this.id}`).set({l})},
 async decide(k,s,note){const d=this.db.doc('decisions/'+k);s?await d.set({s,note,t:Date.now()}):await d.delete()},
 best(txt){return this.db.doc('bestiary/main').set({txt,t:Date.now()})}
};
/* ---------- on the game's own server */
/* One message of the live line as [join, ref, topic, event, payload]. Supabase may send a broadcast as a binary frame:
   kind 4, the sizes of topic, event and metadata, the encoding of the payload (1 is JSON), then those four parts. */
function rtFrame(d){if(typeof d==='string')try{return JSON.parse(d)}catch(e){return null}
 try{const b=new Uint8Array(d);if(b[0]!==4)return null;const D=new TextDecoder();let o=5;const s=n=>D.decode(b.subarray(o,o+=n));const t=s(b[1]),ev=s(b[2]);s(b[3]);const p=D.decode(b.subarray(o));return[null,null,t,'broadcast',{event:ev,payload:b[4]===1?JSON.parse(p||'{}'):p}]}catch(e){return null}}
const SB={url:'',key:'',ses:null,ch:new Map(),ref:0,
 async raw(path,body,tk){const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);let r,j;try{r=await fetch(this.url+path,{method:'POST',headers:{apikey:this.key,'content-type':'application/json',...(tk?{authorization:'Bearer '+tk}:{})},body:JSON.stringify(body),signal:c.signal,cache:'no-store',credentials:'omit'});j=await r.json().catch(()=>null)}catch(e){throw Object.assign(new Error(T('ติดต่อเซิร์ฟเวอร์ไม่ได้ตอนนี้','The server cannot be reached right now')),{net:1})}finally{clearTimeout(t)}if(!r.ok)throw Object.assign(new Error(T('ติดต่อเซิร์ฟเวอร์ไม่ได้ตอนนี้','The server cannot be reached right now')),{code:r.status});return j},
 say2(m){const M={'No player has this Player ID':'ไม่พบ Player ID นี้','This is your own Player ID':'นี่คือ Player ID ของคุณเอง','You are friends already':'เป็นเพื่อนกันอยู่แล้ว','The user name or password is wrong':'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง','This user name is taken':'ชื่อนี้มีคนใช้แล้ว','Use a password of 8 to 72 characters':'รหัสผ่านต้องยาว 8 ถึง 72 ตัว','This password is too easy to guess':'รหัสผ่านนี้เดาง่ายเกินไป','User names have 3 to 16 letters a to z, numbers or _':'ชื่อผู้ใช้ใช้ a-z ตัวเลข หรือ _ ยาว 3 ถึง 16 ตัว','Too many tries. Wait a while and try again':'ลองบ่อยเกินไป รอสักครู่แล้วลองใหม่','The user name or recovery code is wrong':'ชื่อผู้ใช้หรือรหัสกู้คืนไม่ถูกต้อง'};return LANG==='th'&&M[m]||m},
 out(j){if(j&&j.err)throw Object.assign(new Error(this.say2(j.err)),{code:j.code||400});return j},
 box(s){this.ses=s;Online.local('session',s)},
 async token(f){const s=this.ses;if(!s)throw Object.assign(new Error(T('กรุณาเข้าสู่ระบบ','Please sign in')),{code:401});if(!f&&s.exp-Date.now()>60000)return s.at;if(!this.rp)this.rp=this.raw('/auth/v1/token?grant_type=refresh_token',{refresh_token:s.rt}).then(j=>{this.box({at:j.access_token,rt:j.refresh_token,exp:Date.now()+j.expires_in*1000,uid:s.uid});return j.access_token},e=>{if(!e.net)this.lost();throw e}).finally(()=>this.rp=null);return this.rp},
 async mine(path,b){try{return await this.raw(path,b,await this.token())}catch(e){if(e.code!==401)throw e;return this.raw(path,b,await this.token(1))}},
 async rpc(p,b={}){return this.out(await this.mine('/rest/v1/rpc/vy_call',{p,b}))},
 async fn(p,b,auth){return this.out(auth&&this.ses?await this.mine('/functions/v1/vy',{p,b}):await this.raw('/functions/v1/vy',{p,b}))},
 async boot(){this.ses=Online.local('session');if(this.ses&&this.ses.rt)await this.enter().catch(()=>{})},
 async enter(){const O=Online;await this.sync(1);const s=await this.rpc('load');this.rev=s.rev;if(s.d&&(!O.save||s.d.t>O.save.t))O.save=s.d;O.up=true;await this.canon();this.live();O.changed()},
 async guest(){const j=await this.fn('guest',{});this.box(j.s);await this.enter()},
 async register(uname,pass){const j=await this.fn('register',{uname,pass},1);this.box(j.s);await this.enter();return j.code},
 async login(uname,pass){const j=await this.fn('login',{uname,pass});this.box(j.s);await this.enter()},
 async recover(uname,code,pass){const j=await this.fn('recover',{uname,code,pass});this.box(j.s);await this.enter();return j.code},
 async leave(){try{await this.raw('/auth/v1/logout?scope=local',{},this.ses.at)}catch(e){}this.lost()},
 lost(){this.box(null);Online.up=false;Online.fr=[];Online.inc=[];Online.out=[];clearTimeout(this.tm);App.others.clear();if(this.ws){const w=this.ws;this.ws=null;w.close()}this.ch.clear();Online.changed()},
 async store(s){const r=await this.rpc('store',{rev:this.rev||0,d:s});if(r.clash){const l=await this.rpc('load');this.rev=l.rev}else this.rev=r.rev},
 async canon(){const c=await this.rpc('canon');Online.canon(c.l,c.best||'')},
 async decide(k,s,note){await this.rpc('decide',{k,s:s||'',note});await this.canon()},async best(txt){await this.rpc('bestiary',{txt});await this.canon()},
 async sync(first){clearTimeout(this.tm);if(!this.ses)return;const O=Online;try{const b=App.ready&&!App.title?{at:[Math.round(App.p.x),Math.round(App.p.z)],place:O.place()}:{};const who=this.ses,s=await this.rpc('sync',b);if(this.ses===null||!this.ses||this.ses.uid!==who.uid)return;Object.assign(O.me,{id:s.me.id,pid:s.me.pid,n:O.clean(s.me.n),look:s.me.look,vis:s.me.vis,own:s.me.own,u:s.me.u});O.fr=s.fr;O.inc=s.inc;O.out=s.out;O.on=Math.max(1,s.on);this.nm=new Map(s.near.map(p=>[p.id,p]));if(this.dv&&this.dv!==s.dv)this.canon().catch(()=>{});this.dv=s.dv;O.up=true;O.changed()}catch(e){if(first)throw e;if(e.net&&this.ses){O.up=false;O.changed()}}if(this.ses)this.tm=setTimeout(()=>this.sync(),document.hidden?25000:this.nm&&this.nm.size?6000:10000)},
 /* the live line, as in the earlier games */
 live(){if(this.ws||!this.ses)return;let w;try{w=this.ws=new WebSocket(this.url.replace(/^http/,'ws')+'/realtime/v1/websocket?vsn=2.0.0&apikey='+encodeURIComponent(this.key))}catch(e){return}w.binaryType='arraybuffer';w.onopen=()=>{this.tr=0;this.join('vu:'+this.ses.uid,()=>this.sync());for(const t of this.ch.keys())if(t[1]==='w')this.sendJoin(t);this.hb=setInterval(()=>this.push(null,'phoenix','heartbeat',{}),24000)};w.onmessage=e=>{const m=rtFrame(e.data);if(!Array.isArray(m))return;const[,ref,topic,ev,p]=m,t=String(topic).replace(/^realtime:/,''),c=this.ch.get(t);if(!c)return;if(ev==='phx_reply'&&ref===c.ref)c.on=p.status==='ok';else if(ev==='broadcast')c.f(p.event,p.payload)};w.onclose=w.onerror=()=>{if(this.ws!==w)return;this.ws=null;clearInterval(this.hb);if(this.ses){this.tr=Math.min(6,(this.tr||0)+1);setTimeout(()=>this.live(),1000*2**this.tr)}}},
 push(j,t,ev,p){const w=this.ws;if(!w||w.readyState!==1)return null;const r=String(++this.ref);w.send(JSON.stringify([j,r,t,ev,p]));return r},
 async sendJoin(t){const c=this.ch.get(t);let tk;try{tk=await this.token()}catch(e){return}c.j=String(++this.ref);c.ref=String(++this.ref);const w=this.ws;if(w&&w.readyState===1)w.send(JSON.stringify([c.j,c.ref,'realtime:'+t,'phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[],private:true},access_token:tk}]))},
 join(t,f){this.ch.set(t,{f});this.sendJoin(t)},
 /* steps go to the sector of the map one stands in. Alone in it, nothing is sent */
 say(d){const t=`vw:${Math.floor(d.x/1280)}_${Math.floor(d.z/1280)}`;if(t!==this.sec){if(this.sec){const c=this.ch.get(this.sec);if(c)this.push(c.j,'realtime:'+this.sec,'phx_leave',{});this.ch.delete(this.sec)}this.sec=t;this.join(t,(ev,p)=>{if(ev==='s'&&p&&typeof p.u==='string'&&this.nm&&this.nm.has(p.u)){const q=this.nm.get(p.u);Online.hear(p.u,{...p.d,n:q.n,l:q.look})}})}const c=this.ch.get(t);if(c&&c.on&&this.nm&&this.nm.size)this.push(c.j,'realtime:'+t,'broadcast',{type:'broadcast',event:'s',payload:{u:this.ses.uid,d}})}
};
