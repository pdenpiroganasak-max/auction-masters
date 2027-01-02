/* RIFTBREAKERS Story Mode: the engine. It runs a mission from stdata.js one step after the other on the same simulation as every match:
   the same movement, weapons, creatures and bosses. Step number, flags and pages are the checkpoint. What the player sees of it is in ui5.js (Story). */
'use strict';
MODES.story={n:'Story Mode',team:1,time:0,goal:0,solo:1,story:1,d:'A campaign in five chapters for one player.',obj:'Follow the objective',lose:'None: you return to the last checkpoint.',resp:'2 s',map:'Every world',min:'5–12 min'};
/* creatures that fight in another way */
Object.assign(CRE,{BURSTER:{n:'Rift Burster',hp:55,spd:6.6,sz:.85,melee:1,range:2.4,rate:1,col:[1,.55,.15],boom:1},STALKER:{n:'Rift Stalker',hp:80,spd:7,sz:.9,melee:16,range:2.1,rate:1.3,col:[.35,.6,1],hide:1},WARDEN:{n:'Rift Warden',hp:210,spd:3.6,sz:1.25,shot:10,range:20,rate:.5,col:[1,.85,.35],ward:1}});
BOSSES.keeper={n:'THE LAST KEEPER',t:'Ninth Light',earth:'The Last Beacon',team:'1 player',hp:19000,sz:3.1,spd:3,col:[1,.86,.5],lore:'It kept one lamp burning for two hundred years and asked, every nine minutes, whether anybody was coming.',mech:'When the lamps go out, stand in the light. In phase 2, destroy the three dark lanterns.',tell:'It raises its lantern before the dark comes.',story:1,atk:['lamps','rings','orbs','slam','lance']};
VAULT.KEEPER={id:'KEEPER',name:'KEEPER',vault:1,rar:'M',cls:'CATALYST',look:{b:'giant',head:'helm',back:'reactor',sh:'orb',leg:'heavy',c:['#d9cfae','#4a4436','#8a7a4a','#ffe2a0']},n:40};
const stHas=(S,c)=>{if(!c||c==='1')return true;const[k,v]=c.split('=');return(S.fl[k]|0)===(+v||0)};
const KW={CRAWLER:1,BURSTER:1,STALKER:1,SPITTER:1,WARDEN:1,BRUTE:1};
const ST={noev:1,
 /* ---------- start */
 init(g,O,W){const M=this.M(g);O.i=-1;O.fl={...(g.o.fl||{})};O.npc=[];O.gates=(M.gates||[]).map(q=>{const w=q[3],h=q[4],d=q[5];return{p:[q[0],q[1],q[2]],s:[w,h,d],a:[q[0]-w/2,q[1],q[2]-d/2],b:[q[0]+w/2,q[1]+h,q[2]+d/2],k:'gate',off:false}});W.dyn.push(...O.gates);W.nav.gates=O.gates.length?O.gates:null;O.k=g.o.k0||0;O.dth=g.o.d0||0;O.sec=g.o.t0||0;O.page=g.o.pg0?1:0;O.scrap=0;O.end=null;O.dead=0;O.q=[];O.al=[];for(const id in M.npc){const q=M.npc[id];O.npc.push({id,p:this.fl(g,q),yaw:q[3]||0,y0:q[3]||0})}if(M.pg)O.pgp=this.fl(g,M.pg);g.env.dark=M.dark?1:0},
 at(g,p){const n=g.world.nav.near(p,3);return n?[n.x,n.y+.1,n.z]:V.add(p,[0,.1,0])},
 M:g=>STORY.m[g.o.sm],
 fl(g,p){const n=g.world.nav.near(p,2);return n&&Math.hypot(n.x-p[0],n.z-p[2])<1.6&&Math.abs(n.y-p[1])<1.6?[p[0],n.y,p[2]]:n&&Math.hypot(n.x-p[0],n.z-p[2])<5?[n.x,n.y,n.z]:p.slice(0,3)},
 start(g,O){const e=g.ents[0],M=this.M(g);O.me=e;e.lives=1e9;O.cp=this.fl(g,M.p);const si=clamp(g.o.si|0,0,M.st.length-1);
  /* steps before the checkpoint happened already: only what they leave behind counts */for(let j=0;j<si;j++){const s=M.st[j];if(!stHas(O,s.if))continue;this.now(g,O,s,1);const p=s.p||s.pts&&s.pts[s.pts.length-1];if(p&&s.k!=='boss'&&s.k!=='ally')O.cp=this.fl(g,p);else if(s.at&&M.npc[s.at])O.cp=this.fl(g,V.add(M.npc[s.at],[1.2,0,1.2]))}
  e.pos=V.add(O.cp,[0,.1,0]);this.next(g,O,si)},
 spawn(g,t){const O=g.S.obj;return t===O.me&&O.cp?V.add(O.cp,[0,.1,0]):t.pos&&t.pos[1]?t.pos.slice():null},
 /* things that do not wait */
 now(g,O,s,quiet){if(s.k==='gate'){const q=O.gates[s.i];if(q&&!q.off){q.off=true;if(!quiet){g.v.snd('place',q.p);g.v.burst(V.add(q.p,[0,1.4,0]),18,[.3,.8,1],4,.1,.5)}}return 1}
  if(s.k==='sky'){g.env.dark=s.dark?1:0;if(!quiet)g.v.snd(s.dark?'event':'rift');return 1}
  if(s.k==='npc'){const i=O.npc.findIndex(n=>n.id===s.who);if(!s.at){if(i>=0)O.npc.splice(i,1)}else if(i<0)O.npc.push({id:s.who,p:this.fl(g,s.at),yaw:s.at[3]||0,y0:s.at[3]||0});return 1}
  if(s.k==='ally'){O.al.push(s);if(!quiet||1)this.ally(g,O,s);if(s.l&&!quiet)g.v.story('line',s.l);return 1}return 0},
 ally(g,O,s){const e=g.add({hero:s.h,name:STORY.npc[s.as].n[0],team:0,ctrl:'bot',diff:'Normal',hpm:1});e.hero={...e.hero,look:VAULT[s.as].look};e.col=hex(VAULT[s.as].look.c[3]);e.lives=1e9;e.pos=this.at(g,V.add(O.cp,[1.6,0,1.6]));e.st_ally=1;g.stats(e,.001);O.npc=O.npc.filter(n=>n.id!==s.as);return e},
 /* ---------- one step after the other */
 next(g,O,i){const M=this.M(g);O.s=null;while(i<M.st.length){const s=M.st[i];if(!stHas(O,s.if)){i++;continue}if(this.now(g,O,s)){i++;continue}break}O.i=i;if(i>=M.st.length){O.done=1;g.v.story('done');g.finish(0,'goal');return}this.enter(g,O,M.st[i])},
 enter(g,O,s){const R=O.s={d:s,k:s.k,t:0,n:0};const ls=this.M(g).st[O.i-1];if(O.me&&O.me.alive&&O.i>0&&!(ls&&ls.sec&&ls.k==='get')){const m=O.me.pos,n=g.world.nav.near(m,3);if(n&&n.ok!==false&&Math.hypot(n.x-m[0],n.z-m[2])<4&&Math.abs(n.y-m[1])<3&&!g.world.pads.some(q=>V.dist(q.p||q,[n.x,n.y,n.z])<2.6))O.cp=[n.x,n.y,n.z]}R.p=s.p?this.fl(g,s.p):null;
  if(s.k==='say'){if(!s.at)O.dlg=this.talk(s);else R.who=s.at}
  else if(s.k==='scene')O.sc={s:s.s,i:0,t:0,gate:s.gate?this.fl(g,s.gate):null};
  else if(s.k==='get'){R.pts=s.pts.map(p=>({p:this.fl(g,p),on:1}));if(s.foe)this.foes(g,O,s.foe,s.pts.map(p=>this.fl(g,p)))}
  else if(s.k==='kill'){R.w=-1;if(s.foe)this.foes(g,O,s.foe,[R.p])}
  else if(s.k==='hold'){R.nx=1.5;R.wv=0}
  else if(s.k==='seq'){R.pts=s.pts.map((p,j)=>({p:this.fl(g,p),on:0,c:hex(s.cols[j])}));R.at=0}
  else if(s.k==='align'){R.pts=s.pts.map((p,j)=>({p:this.fl(g,p),r:s.rot[j]}))}
  else if(s.k==='esc'){const q=O.npc.find(n=>n.id===s.who)||{p:O.cp,yaw:0};O.npc=O.npc.filter(n=>n.id!==s.who);const e=g.add({hero:'PIXEL',name:STORY.npc[s.who].n[0],team:0,ctrl:'none'});e.bot=false;e.hero={...e.hero,look:VAULT[s.who].look};e.col=hex(VAULT[s.who].look.c[3]);e.pos=V.add(q.p,[0,.1,0]);e.yaw=q.yaw;e.npc=s.who;e.maxHp=e.hp=340;e.baseHp=340;e.sh=e.maxSh=0;e.lives=1;R.e=e;R.am=0;R.p=this.fl(g,s.p)}
  else if(s.k==='boss'){R.p=this.fl(g,s.p||g.world.boss);if(s.b==='reflection'){const m=O.me,e=g.add({hero:m.hero.id,ld:m.code,name:'Reflection',team:1,ctrl:'bot',diff:g.o.diff==='Easy'?'Normal':'Hard'});e.skin=m.skin;e.pos=V.add(R.p,[0,.1,0]);e.lives=1;e.k.refl=1;g.stats(e,.001);e.baseHp=e.maxHp=Math.round(e.maxHp*3.4);e.hp=e.maxHp;O.rb=e;R.e=e}else{g.o.hpm={devourer:.17,keeper:.3}[s.b]||.21;const b=g.spawnBoss(s.b);if(s.p)b.pos=V.add(R.p,[0,.3,0]);R.e=b}/* whoever falls comes back to the phase that was reached */if(O.bph>1){const b=R.e;b.hp=Math.round(b.maxHp*(O.bph===3?.33:.66))}}else O.bph=0
  g.v.story('step',s)},
 talk(s){return{l:s.l.slice(),i:0,ch:s.ch||null,end:s.end||0}},
 ok(g,O){const e=O.me;if(e&&O.s&&!['say','scene','go'].includes(O.s.k)){g.v.snd('reveal');g.v.story('ok')}this.next(g,O,O.i+1)},
 /* answers and lines: called by the screen, also while the match stands still */
 adv(g,c){const O=g.S.obj,D=O.dlg;if(!D)return;if(D.i<D.l.length-1){D.i++;return}if(D.shop){if(c===undefined)return;O.dlg=null;this.buy(g,O,c);return}if(D.ch){if(c===undefined)return;const q=D.ch[c];if(!q||q.pages&&!this.allPages(g,O))return;if(q.f)O.fl[q.f[0]]=q.f[1];if(q.e)O.end=q.e;D.ch=null;if(q.l){D.l=q.l.slice();D.i=0;return}}O.dlg=null;if(!D.idle&&O.s&&O.s.k==='say')this.ok(g,O)},
 allPages:(g,O)=>(g.o.pgs||0)+(O.page&&!g.o.pg0?1:0)>=15,
 camT(g,dt,skip){const O=g.S.obj,c=O.sc;if(!c)return;c.t+=dt;const q=c.s[c.i];if(c.t>=q[2]||skip&&c.t>.35){c.t=0;c.i++;if(c.i>=c.s.length){O.sc=null;this.ok(g,O)}}},
 /* ---------- doing things */
 near(g,e){const O=g.S.obj,R=O.s;if(!R)return null;const d=(p,r)=>V.dist(p,e.pos)<r;if(R.k==='say'&&R.who){const n=O.npc.find(x=>x.id===R.who);if(n&&d(n.p,3))return{k:'talk',n}}if(R.k==='use'&&d(R.p,2.8))return{k:'use',lab:R.d.lab};if(R.k==='seq'){const i=R.pts.findIndex(q=>!q.on&&d(q.p,2.6));if(i>=0)return{k:'seq',i,lab:R.d.names[i]}}if(R.k==='align'){const i=R.pts.findIndex(q=>d(q.p,2.7));if(i>=0)return{k:'align',i,lab:['Turn the relay','หมุนรีเลย์']}}
  if(O.pgp&&!O.page&&d(O.pgp,2.2))return{k:'page',lab:['Take the page','เก็บหน้าบันทึก']};const n=O.npc.find(x=>d(x.p,2.8)&&x.id!==R.who);return n?{k:'idle',n}:null},
 use(g,e){const O=g.S.obj,n=this.near(g,e),R=O.s;if(!n||O.dlg||O.sc||!e.alive)return;if(n.k==='talk'){n.n.yaw=Math.atan2(e.pos[0]-n.n.p[0],e.pos[2]-n.n.p[2]);O.dlg=this.talk(R.d);return}if(n.k==='use'){if(!R.on){R.on=1;R.t=0;g.v.snd('cast',R.p)}return}
  if(n.k==='page'){O.page=1;g.v.snd('reveal');g.v.story('page');return}
  if(n.k==='idle'){const N=STORY.npc[n.n.id];n.n.yaw=Math.atan2(e.pos[0]-n.n.p[0],e.pos[2]-n.n.p[2]);if(N.shop){O.dlg={l:[['SLIP','Scrap for comfort! '+O.scrap+' pieces, I see. What will it be?','เศษเหล็กแลกความสบายใจ! มีอยู่ '+O.scrap+' ชิ้นนี่ เอาอะไรดี']],i:0,shop:1,idle:1};return}const l=N.idle[(n.n.q=(n.n.q||0)+1)%N.idle.length];O.dlg={l:[[n.n.id,...l]],i:0,idle:1};return}
  if(n.k==='seq'){const i=n.i,q=R.pts[i];if(R.d.ord[R.at]===i){q.on=1;R.at++;g.v.snd('reveal',q.p);g.v.burst(V.add(q.p,[0,1.6,0]),16,q.c,4,.1,.6);if(R.at>=R.pts.length)this.ok(g,O)}else{for(const x of R.pts)x.on=0;R.at=0;g.v.snd('event',q.p);g.v.story('tip',['Wrong order. It begins again','ผิดลำดับ เริ่มใหม่อีกครั้ง']);this.wave(g,O,[['CRAWLER',2]],q.p)}return}
  if(n.k==='align'){const i=n.i,N=R.pts.length;R.pts[i].r=(R.pts[i].r+1)%4;if(i+1<N)R.pts[i+1].r=(R.pts[i+1].r+1)%4;g.v.snd('swap',R.pts[i].p);if(R.pts.every(q=>q.r===0)){for(const q of R.pts)g.v.burst(V.add(q.p,[0,2,0]),14,[.4,.9,1],4,.1,.6);this.ok(g,O)}}},
 SHOP:[{t:['Patch kit: full health','ชุดปฐมพยาบาล: เลือดเต็ม'],c:12},{t:['Plate: 60 extra shield','แผ่นเกราะ: โล่เพิ่ม 60'],c:18},{t:['Refill: devices and syringes','เติมอุปกรณ์และเข็มฉีดยา'],c:10}],
 buy(g,O,c){const e=O.me,q=this.SHOP[c];if(!q)return;if(O.scrap<q.c){g.v.story('tip',['Not enough scrap','เศษเหล็กไม่พอ']);return}O.scrap-=q.c;g.v.snd('reveal');if(c===0)g.heal(e,999,e);if(c===1){e.os=Math.max(e.os,60);e.ost=90}if(c===2)for(const s of e.wp){if(s&&s.k==='Y')s.n=s.w.num;if(s&&s.list)for(const z of s.list)z.ch=z.w.ch}},
 /* ---------- who attacks */
 place(g,p,r0,r1,los){const W=g.world;for(let i=0;i<40;i++){const a=g.rnd()*TAU,r=r0+g.rnd()*(r1-r0),n=W.nav.near([p[0]+Math.cos(a)*r,p[1],p[2]+Math.sin(a)*r],2);if(!n||Math.abs(n.y-p[1])>2.5)continue;const q=[n.x,n.y,n.z],d=V.dist(q,p);if(d<r0*.6)continue;const o=V.add(p,[0,1,0]),v=V.sub(V.add(q,[0,1,0]),o),l=V.len(v);if((los||i<28)&&l>.5&&W.ray(o,V.mul(v,1/l),l).hit)continue;return q}return p.slice()},
 wave(g,O,l,p){for(const[k,n]of l)for(let i=0;i<n;i++)O.q.push({k,p,t:.25*O.q.length})},
 foes(g,O,l,at){let j=0;for(const[look,n,name]of l)for(let i=0;i<n;i++){const h=['TITAN','RAZOR','VOLT','QUAKE'][(i+O.i)%4],e=g.add({hero:h,name,team:1,ctrl:'bot',diff:g.o.diff==='Hard'?'Normal':'Easy'});e.hero={...e.hero,look:{...VAULT[look].look,c:['#5a4a3a','#2a2a2c','#b8863a','#ff8a3a']}};e.col=[1,.54,.23];e.lives=1;const p=this.place(g,at[j++%at.length],2,7);e.pos=V.add(p,[0,.1,0]);g.stats(e,.001);e.maxHp=e.baseHp=Math.round(e.maxHp*.7);e.hp=e.maxHp;e.k.foe=1}},
 /* whoever falls often at the same place is helped a little, less on Hard; the screen says so */
 mercy:g=>Math.min(g.o.diff==='Hard'?4:6,g.S.obj.fs|0),
 left:g=>g.ents.filter(e=>e.alive&&e.team===1&&!e.owner).length,
 prey(g,e){let b=null,bd=1e9;for(const t of g.ents){if(!t.alive||t.team===e.team||t.fx.phase||t.owner||t.fx.cloak&&V.dist(t.pos,e.pos)>5)continue;const d=V.dist(t.pos,e.pos)*(t.npc?.8:1);if(d<bd){bd=d;b=t}}return b},
 /* what the newer creatures do beside walking and biting; true: it did something else this moment */
 cover(g,e,t,dt){const C=e.cre,k=e.k;if(C.boom){const d=V.dist(t.pos,e.pos);if(k.arm){e.in.mx=e.in.mz=0;if(g.time>=k.arm){g.v.burst(mid(e),26,e.col,8,.14,.5);g.v.ring(mid(e),e.col,1,.5,12);g.v.snd('boom',e.pos);for(const x of g.foes(e,e.pos,3.4,1)){g.dmg(x,34*(1-.5*V.dist(x.pos,e.pos)/3.6),e);g.push(x,V.add(V.mul(V.norm(V.sub(x.pos,e.pos)),7),[0,3,0]))}g.kill(e,null)}return true}if(d<2.6&&g.see(mid(e),mid(t))){k.arm=g.time+.95;g.zone(e,{p:e.pos.slice(),r:3.4,life:.95,style:'warn',col:[1,.45,.1]});g.v.snd('charge',e.pos);return true}return false}
  if(C.hide){const d=V.dist(t.pos,e.pos);if(d>7&&g.time-e.lastHurt>1.5)g.fx(e,'cloak',.4,1,e);else delete e.fx.cloak;return false}
  if(C.ward){k.wd=(k.wd||1)-dt;if(k.wd<=0){k.wd=4;let n=0;for(const x of g.ents)if(x!==e&&x.alive&&x.team===e.team&&x.cre&&V.dist(x.pos,e.pos)<11&&n<4){n++;x.os=Math.max(x.os,45);x.ost=4.5;g.v.beam(mid(e),mid(x),e.col,.08,.5)}if(n)g.v.snd('rift',e.pos)}}return false},
 dmgk(g,t,s){if(t.team===0&&s&&s.team===1)return{Easy:.42,Normal:.5,Hard:.62}[g.o.diff||'Normal']*(1-.1*this.mercy(g))*(s.boss?({devourer:.42,keeper:.95}[s.bossk]||.6):1)*(s.k&&s.k.refl?.8:1);if(t.npc)return .5;return 1},
 /* ---------- the rules of the step, sixty times a second */
 step(g,dt,O,H){O.sec+=dt;const e=O.me;if(O.q.length){for(const q of O.q)q.t-=dt;const al=this.left(g);if(al<8){const i=O.q.findIndex(q=>q.t<=0);if(i>=0){const q=O.q.splice(i,1)[0],p=this.place(g,q.p,5,12),c=g.add({cre:q.k,name:CRE[q.k].n,team:1,ctrl:'cre',hpm:{Easy:.75,Normal:.95,Hard:1.1}[g.o.diff||'Normal']});c.pos=V.add(p,[0,.1,0]);c.yaw=g.rnd()*6;g.stats(c,.001);g.v.burst(V.add(p,[0,1,0]),16,[.6,.35,1],5,.16,.5);g.v.snd('tele',p)}}}
  /* a hero alone recovers after a quiet moment */if(e.alive&&g.time-e.lastHurt>5&&e.hp<e.maxHp)e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.05*dt);
  for(const a of g.ents)if(a.st_ally&&!a.alive&&g.time-a.diedAt>7)g.respawn(a,this.at(g,V.add(e.pos,[.8,0,.8])),1);
  if(!e.alive){O.dead+=dt;if(O.dead>2.4)this.again(g,O);return}O.dead=0;if(e.pos[1]<g.world.killY+1.5&&0)return;
  const R=O.s;if(!R||O.dlg||O.sc)return;const s=R.d;R.t+=R.k==='use'?0:dt;const d=p=>Math.hypot(p[0]-e.pos[0],p[2]-e.pos[2]),L=this.left(g)+O.q.length;
  for(const n of O.npc)if(d(n.p)<7)n.yaw+=angDiff(Math.atan2(e.pos[0]-n.p[0],e.pos[2]-n.p[2]),n.yaw)*Math.min(1,dt*4);
  switch(R.k){
   case'go':if(d(R.p)<s.r&&Math.abs(e.pos[1]-R.p[1])<4)this.ok(g,O);break;
   case'use':if(R.on){if(V.dist(R.p,e.pos)>3.4){R.on=0;R.t=0}else{R.t+=dt;if(R.t>=s.t){g.v.burst(V.add(R.p,[0,1.2,0]),22,[1,.85,.5],5,.1,.7);this.ok(g,O)}}}break;
   case'get':for(const q of R.pts)if(q.on&&V.dist(q.p,e.pos)<2){q.on=0;g.v.snd('shard',q.p);g.v.burst(V.add(q.p,[0,1,0]),14,[.5,.9,1],4,.09,.5)}R.n=R.pts.filter(q=>!q.on).length;if(s.sec){if(R.n<R.pts.length&&R.t>=s.sec){for(const q of R.pts)q.on=1;R.t=0;g.v.story('tip',['Too slow. They are back where they were','ช้าไป ทุกชิ้นกลับไปที่เดิมแล้ว'])}}if(R.n>=R.pts.length)this.ok(g,O);break;
   case'kill':if(L<=(R.w<0?99:1)&&R.w<s.w.length-1&&(R.w>=0||s.w.length)){R.w++;this.wave(g,O,s.w[R.w],R.p)}else if(R.w>=s.w.length-1&&!L)this.ok(g,O);break;
   case'hold':{const inn=d(R.p)<s.r&&Math.abs(e.pos[1]-R.p[1])<4;R.in=inn;if(!inn)R.t-=dt;else R.n=R.t;R.nx-=dt;if(R.nx<=0&&L<8&&R.t<s.sec-3){R.nx=7.5;const k=s.w[R.wv++%s.w.length];this.wave(g,O,[[k,k==='BRUTE'||k==='WARDEN'?1:k==='CRAWLER'?4:2],['CRAWLER',1+R.wv%2]],R.p)}if(R.t>=s.sec){for(const x of g.ents)if(x.alive&&x.team===1&&x.cre)g.kill(x,null);O.q=[];this.ok(g,O)}break}
   case'esc':{const n=R.e;if(!n.alive){g.v.story('tip',['You lost your companion. Back to the checkpoint','คุณเสียเพื่อนร่วมทางไป กลับไปยังจุดบันทึก']);this.again(g,O);return}const I=n.in;I.mx=I.mz=I.jump=0;const far=V.dist(n.pos,e.pos)>10,foe=g.ents.some(x=>x.alive&&x.team===1&&V.dist(x.pos,n.pos)<9);if(!far&&!foe){R.rp=(R.rp||0)-dt;if(!R.path||R.rp<=0){R.rp=1.5;R.path=g.world.nav.path(n.pos,R.p);R.pi=1}let q=R.p;if(R.path&&R.pi<R.path.length){while(R.pi<R.path.length-1&&Math.hypot(R.path[R.pi].x-n.pos[0],R.path[R.pi].z-n.pos[2])<1)R.pi++;const m=R.path[R.pi];q=[m.x,m.y,m.z]}n.yaw+=angDiff(Math.atan2(q[0]-n.pos[0],q[2]-n.pos[2]),n.yaw)*Math.min(1,dt*6);I.mz=.72}R.w8=far?1:foe?2:0;
     const tot=R.l0||(R.l0=Math.max(1,V.dist(n.pos,R.p))),pr=1-V.dist(n.pos,R.p)/tot;if(R.am<s.amb.length&&pr>(R.am+1)/(s.amb.length+1)){this.wave(g,O,s.amb[R.am++],n.pos.slice())}if(V.dist(n.pos,R.p)<2.4&&!L){O.npc.push({id:s.who,p:this.fl(g,n.pos),yaw:n.yaw,y0:n.yaw});g.ents=g.ents.filter(x=>x!==n);this.ok(g,O)}break}
   case'boss':if(O.bd){O.bd=0;O.boss=O.rb=null;this.ok(g,O)}break}},
 /* back to the checkpoint: the step starts again */
 again(g,O){const e=O.me;O.dead=0;if(O.fi===O.i)O.fs=(O.fs|0)+1;else{O.fi=O.i;O.fs=0}if(this.mercy(g))g.v.story('mercy',this.mercy(g)*10);O.q=[];O.boss=O.rb=null;O.bd=0;for(const x of g.ents)if(x!==e&&!x.st_ally){x.alive=0;x.diedAt=-99}g.ents=g.ents.filter(x=>x===e||x.st_ally);g.projs=[];g.zones=g.zones.filter(z=>z.team===-9);g.deps=g.deps.filter(d=>d.team===-1);g.wires=[];const M=this.M(g),R=O.s;if(R&&R.k==='boss'&&R.e){const f=R.e.hp/R.e.maxHp;O.bph=Math.max(O.bph||1,f<=.33?3:f<=.66?2:1)}if(R&&R.k==='esc'&&!O.npc.some(n=>n.id===R.d.who)){const q=M.npc[R.d.who];if(q)O.npc.push({id:R.d.who,p:this.fl(g,O.cp),yaw:q[3]||0,y0:0})}g.respawn(e,V.add(O.cp,[0,.1,0]),1);e.lives=1e9;if(g.rearm)g.rearm(e,1);this.enter(g,O,M.st[O.i])},
 kill(g,t,s,O){if(t===O.me){O.dth++;t.resp=1e9;g.v.story('down');return true}if(t.boss||t.k.refl){g.v.shake(t.pos,1.5);for(const x of g.ents)if(x!==t&&x.alive&&x.team===1)g.kill(x,null);O.bd=1;O.k++;return true}if(t.team===1&&!t.owner){if(s){O.k++;O.scrap+=t.crek==='BRUTE'||t.hero?5:t.crek==='WARDEN'?4:2;if(s===O.me)g.gainRift(s,2)}t.resp=1e9;t.lives=0;return true}t.resp=1e9;return true},
 time(){},
 /* where friends and foes of the human kind want to go; the test player uses it too */
 goal(g,e,at,near){const O=g.S.obj,R=O.s;if(e===O.me){let p=null;if(R){if(R.who){const n=O.npc.find(x=>x.id===R.who);p=n&&n.p}else if(R.pts){const q=R.k==='seq'?R.pts[R.d.ord[R.at]]:R.k==='align'?R.pts[g.time*.2%R.pts.length|0]:R.pts.find(x=>x.on);p=q&&q.p}else if(R.k==='esc')p=R.e&&R.e.pos;else if(R.k==='kill'||R.k==='boss'){const f=g.ents.filter(x=>x.alive&&x.team===1).sort((a,b)=>V.dist(a.pos,e.pos)-V.dist(b.pos,e.pos))[0];p=f?f.pos:R.p}else p=R.p}if(!p)return null;const q=p.slice();q.must=1;return q}
  if(e.st_ally){const f=g.ents.filter(x=>x.alive&&x.team===1).sort((a,b)=>V.dist(a.pos,e.pos)-V.dist(b.pos,e.pos))[0],q=f&&V.dist(f.pos,O.me.pos)<24?at(f.pos,6):at(O.me.pos,4);q.must=1;return q}
  const q=at(O.me.pos,e.k.refl?8:10);q.must=V.dist(e.pos,O.me.pos)>26?0:1;if(!e.k.refl&&V.dist(e.pos,O.me.pos)>30)return at(e.pos,3);return q},
 /* ---------- the Keeper */
 atk(g,e,a,t,d,ph){const k=e.k,p=e.pos.slice(),O=g.S.obj,D=1+.15*(ph-1),c=[16,2.4,0];
  if(a==='lamps'){k.busy=g.time+3.4;const n=ph===1?3:2,T=ph===3?2.3:2.9,L=[];for(let i=0;i<n;i++){const A=i*TAU/n+g.rnd()*1.2,r=6+g.rnd()*6;L.push(this.fl(g,[c[0]+Math.cos(A)*r,2.4,c[2]+Math.sin(A)*r]))}O.lit={l:L,t:g.time+T,t0:g.time};g.env.dark=1;g.v.snd('event',p);g.v.story('tip',['Into the light!','เข้าไปในแสง!']);g.after(T,()=>{g.env.dark=0;O.lit=null;if(!e.alive)return;g.v.ring(mid(e),[1,.9,.6],3,.9,30);g.v.snd('boom',p);for(const x of g.ents)if(x.alive&&x.team===0&&!x.fx.phase&&!L.some(q=>Math.hypot(q[0]-x.pos[0],q[2]-x.pos[2])<3.4))g.dmg(x,95*D,e)})}
  else if(a==='rings'){k.busy=g.time+1+.7*ph;for(let i=0;i<1+ph;i++)g.after(.6+i*1.05,()=>{if(!e.alive)return;const o=e.pos.slice(),t0=g.time,hit=new Set();g.v.ring(V.add(o,[0,.3,0]),[1,.8,.4],1,1.5,24);g.v.snd('slash',o);for(let j=1;j<=30;j++)g.after(j*.05,()=>{const r=(g.time-t0)*15;for(const x of g.ents)if(x.alive&&x.team===0&&!hit.has(x)){const q=Math.hypot(x.pos[0]-o[0],x.pos[2]-o[2]);if(Math.abs(q-r)<.7){hit.add(x);if(x.pos[1]-o[1]<.55&&!x.fx.phase)g.dmg(x,40*D,e)}}})})}},
 /* ---------- what the player sees */
 ob:()=>'',
 marks(g,M,t,me){const O=g.S.obj,R=O.s;if(!me||!R||O.sc||O.dlg)return;const S=x=>x[Lang.on?1:0],N=(p,h,t,c='ob')=>M(V.add(p,[0,h,0]),t,c+' stm',{edge:1,dist:1});
  if(R.who){const n=O.npc.find(x=>x.id===R.who);if(n)N(n.p,2.5,STORY.npc[n.id].n[0])}else if(R.k==='go')N(R.p,2,S(['Go','ไป']));else if(R.k==='use')N(R.p,2.2,S(R.d.lab));else if(R.k==='get')for(const q of R.pts){if(q.on)N(q.p,1.9,S(R.d.lab))}else if(R.k==='seq')R.pts.forEach((q,i)=>{if(!q.on)N(q.p,3,S(R.d.names[i]))});else if(R.k==='align')R.pts.forEach((q,i)=>N(q.p,3,S(['Relay','รีเลย์'])+' '+(i+1)));else if(R.k==='hold')N(R.p,3,S(['Hold','ตรึงไว้']),R.in?'al':'ob');else if(R.k==='esc'&&R.e){N(R.e.pos,1.9,R.e.name+' '+Math.ceil(R.e.hp/R.e.maxHp*100)+'%','al');N(R.p,2,S(['Goal','ปลายทาง']))}
  if(R.k==='kill'||R.k==='hold'||R.k==='esc'){const l=g.ents.filter(x=>x.alive&&x.team===1&&!x.fx.cloak);if(l.length<=4)for(const x of l)N(x.pos,2.1*(x.sz||1),'','fo')}
  if(O.lit)for(const q of O.lit.l)N(q,2.4,S(['Light','แสง']),'al');if(O.pgp&&!O.page&&V.dist(O.pgp,me.pos)<11)N(O.pgp,1.3,S(['Page','หน้าบันทึก']))},
 draw(g,D,T,cam){const O=g.S.obj,R=O.s;for(const n of O.npc)if(V.dist(n.p,cam)<60)D.npc(n.id,n.p,n.yaw,T);for(const q of O.gates)if(!q.off)D.box([(q.a[0]+q.b[0])/2,(q.a[1]+q.b[1])/2,(q.a[2]+q.b[2])/2],q.s,[.25,.7,1],.55+.12*Math.sin(T*3));
  if(O.pgp&&!O.page&&V.dist(O.pgp,cam)<40)D.page(O.pgp,T);if(O.sc&&O.sc.gate)D.gate(O.sc.gate,1);if(O.lit)for(const q of O.lit.l)D.lamp(q,T,3.4);if(!R)return;
  if(R.k==='go')D.ring(R.p,Math.min(2.4,R.d.r),[.4,.85,1],.16);else if(R.k==='use')D.term(R.p,T,R.on?Math.min(1,R.t/R.d.t):0);else if(R.k==='get')for(const q of R.pts){if(q.on)D.gem(q.p,[.45,.9,1],.3,T)}else if(R.k==='seq')for(const q of R.pts)D.pylon(q.p,q.c,q.on,T,0);else if(R.k==='align')R.pts.forEach((q,i)=>D.pylon(q.p,[.4,.85,1],q.r===0,T,q.r+1));else if(R.k==='hold')D.ring(R.p,R.d.r,R.in?[.35,.85,1]:[.9,.7,.3],.14);else if(R.k==='esc')D.ring(R.p,2,[.4,1,.7],.2)}};
MX.story=ST;
if(typeof module!=='undefined')module.exports={};
