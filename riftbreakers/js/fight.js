/* RIFTBREAKERS fighting: the four slots, firing, casting, devices and traps. Adds to Game (sim.js). */
'use strict';
Object.assign(Game.prototype,{
 /* ---------- loadout. Fixed when the match starts; only training may change it later. */
 equip(e,code,mods){e.code=code;const l=ldDec(code),W=i=>WEAPONS[i];e.mods=mods||[{},{}];const gun=(w,m)=>{const x=w.mag*(m.mag||1);return{w,max:Math.round(x),ammo:Math.round(x),heat:0}};e.wp=[gun(W(l.g),e.mods[0]),gun(W(l.p),e.mods[1]),{list:l.t.map(i=>({w:W(i),ch:W(i).ch,cd:0}))},{w:W(l.m),cd:0}];e.tr=0;e.slot=0;this.hold(e)},
 hold(e){const s=e.wp[e.slot];e.w=e.slot===2?s.list[e.tr].w:s.w;e.mod=e.slot<2?e.mods[e.slot]:{};e.maxAmmo=e.slot<2?s.max:0;e.ammo=e.slot<2?s.ammo:0},
 setSlot(e,i){if(!e.wp||!(i>=0&&i<4))return;if(i===e.slot){if(i===2&&e.wp[2].list.length>1)this.setTrap(e,e.tr^1);return}if(e.slot<2)e.wp[e.slot].ammo=e.ammo;e.slot=i;this.hold(e);e.rel=0;e.burst=0;e.chargeT=0;e.ads=0;e.bloom=0;e.swT=i===1?.2:.3;e.k.bt=0;e.in.fireH=1;this.v.snd('swap',e.pos)},
 setTrap(e,i){if(!e.wp||!e.wp[2].list[i])return;e.tr=i;if(e.slot===2)this.hold(e);e.swT=.15;this.v.snd('swap',e.pos)},
 /* everything full again: a new life, or (all) a new round */
 rearm(e,all){if(!e.wp)return;for(const s of e.wp.slice(0,2))s.ammo=s.max;if(all){for(const q of e.wp[2].list){q.ch=q.w.ch;q.cd=0}e.wp[3].cd=0}e.en=e.maxEn;e.rel=0;e.chargeT=0;e.burst=0;this.hold(e)},
 speedUp(e,s){if(!e.wp)return;for(const q of[...e.wp[2].list,e.wp[3]])if(q.cd>0)q.cd=Math.max(.01,q.cd-s)},
 recharge(e,dt){const ck=(e.fx.clock?e.fx.clock.v:1)*(1+.087*(e.up.util>1?e.up.util>2?2:1:e.up.util))*(this.mut==='rapid'?2.5:1);for(const q of e.wp[2].list)if(q.ch<q.w.ch){if(!(q.cd>0))q.cd=q.w.cd;q.cd-=dt*ck;if(q.cd<=0){q.ch++;q.cd=0}}const m=e.wp[3];if(m.cd>0)m.cd=Math.max(0,m.cd-dt*ck);
  const busy=e.slot===3&&(e.chargeT>0||e.firing);if(!busy&&this.time-(e.k.mt||-9)>1)e.en=Math.min(e.maxEn,e.en+9*dt*(1+.1*Math.min(2,e.up.util))*(this.mut==='rapid'?2:1));for(const i of[0,1]){const s=e.wp[i];if(s.w.heat&&(i!==e.slot||!e.firing&&!(e.rel>0))&&this.time-(s.ft||-9)>.5){if(i===e.slot)e.ammo=Math.min(e.maxAmmo,e.ammo+30*dt);else s.ammo=Math.min(s.max,s.ammo+30*dt)}}},
 busyFx(e){const F=e.fx;return F.stun||F.disarm||F.phase||F.float||F.iced||e.carry},
 /* ---------- small helpers for weapons, devices and traps */
 pop(e){e.k.pf=this.time;if(e.ctrl==='remote'){if(this.auth&&icd(this,e,'pq',.6))this.evq.push(['q',e.id])}else this.v.pas&&this.v.pas(e)},
 note(e,t,p){if(!this.auth)return;if(e.ctrl==='local'){this.v.note&&this.v.note(t,p)}else if(e.ctrl==='remote')this.evq.push(['n',e.id,t,p.map(x=>+x.toFixed(1))])},
 tell(e,p,r,t,cb){this.zone(e,{p,r,life:t,style:'warn',col:e.team===0?[.35,.6,1]:[1,.35,.12],onEnd:cb});this.v.snd('charge',p)},
 scar(e,p,r,t,d){this.zone(e,{p:this.ground(V.add(p,[0,.4,0])),r,life:t,every:.5,foe:x=>this.dmg(x,d/2,e,{dot:1}),col:[.6,.35,1],style:'slick'})},
 frost(e,p,r,t,s,d=0){this.zone(e,{p,r,h:4,life:t,every:.25,foe:x=>{this.fx(x,'slow',.5,s,e);if(d)this.dmg(x,d/4,e,{dot:1})},col:[.55,.85,1],style:'frost'})},
 emp(e,p,r,t,s){this.v.ring(V.add(p,[0,.6,0]),[.3,1,.7],1,.5,r*2.2);this.v.snd('boom',p,1);for(const d of this.deps)if(d.team!==e.team&&d.team>=0&&V.dist(d.p,p)<r+.5)d.off=this.time+t;if(s)this.foes(e,p,r).forEach(x=>this.fx(x,'silence',s,1,e))},
 /* smoke and holograms block sight, not shots */
 sight(a,b){if(!this.see(a,b))return false;for(const z of this.zones)if(z.smoke&&segD(a,b,[z.p[0],z.p[1]+1.3,z.p[2]])<z.r*.85)return false;for(const q of this.deps)if(q.holo&&!q.dead){const d=V.sub(b,a),l=V.len(d);if(l>.1&&rayObb(a,V.mul(d,1/l),q,l))return false}return true},
 /* ---------- guns and pistols */
 rate(e){const W=e.w,P=e.hero.P;let r=W.rate*(e.mod.rate||1);if(P.rate)r*=P.rate(e);if(e.fx.rush)r*=1+e.fx.rush.v;if(W.heat)r*=1+(W.heat-1)*(1-clamp(e.ammo/(e.maxAmmo||1),0,1));return r},
 hitscan(e,o,d,range,dmg,op={}){const W=op.W||e.w,lag=e.ctrl==='remote'?(e.lag||.08):0,w=this.world.ray(o,d,range);const B=W.ghost?{t:w.t,w:null,b:0}:this.shotBlock(e.team,o,d,w.t),H=this.rayEnt(e,o,d,B.t,lag);const end=H.e?H.t:B.t,q=V.mad(o,d,end);if(op.vis!==false)this.v.shot(e,op.muz||this.muzzle(e,op.side),q,op.beam);
  if(H.e){let x=dmg*(op.mul||1);const F=W.fall;if(F){const rm=e.mod.range||1;x*=lerp(1,F[2],clamp((end-F[0]*rm)/((F[1]-F[0])*rm),0,1))}const cr=H.head&&W.crit>1;if(cr)x*=W.crit;if(B.b)x*=1+B.b;this.v.impact(q,V.mul(d,-1),H.e.col,1);this.dmg(H.e,x,e,{weapon:1,crit:cr,W});if(W.pierce){const H2=this.rayEnt({team:e.team},V.mad(o,d,H.t+1.2),d,B.t-H.t-1.2,lag);if(H2.e&&H2.e!==H.e)this.dmg(H2.e,x*.7,e,{weapon:1,W})}}
  else if(B.w){this.v.impact(q,B.n,[.5,.8,1]);if(!B.w.dome)this.hurtDep(B.w,dmg*(op.mul||1),e)}else if(w.hit)this.v.impact(q,w.n,null);return H.e},
 /* a ray of magic: no head shots, no weapon effects */
 magicRay(e,o,d,range,dmg,w){const r=this.world.ray(o,d,range),B=this.shotBlock(e.team,o,d,r.t),H=this.rayEnt(e,o,d,B.t,e.ctrl==='remote'?.08:0),q=V.mad(o,d,H.e?H.t:B.t);this.v.shot(e,this.muzzle(e),q,1);if(H.e){this.v.impact(q,V.mul(d,-1),H.e.col,1);this.dmg(H.e,dmg,e)}else if(B.w&&!B.w.dome)this.hurtDep(B.w,dmg,e);return H.e},
 muzzle(e,side=1){const y=e.yaw,h=e.pos[1]+e.h*.76*(e.slide>0?.6:1);return[e.pos[0]-Math.cos(y)*.24*side+Math.sin(y)*.65,h+Math.sin(e.pitch)*.5,e.pos[2]+Math.sin(y)*.24*side+Math.cos(y)*.65]},
 aimD(e,sp){let y=e.yaw,p=e.pitch;if(sp){const a=this.rnd()*TAU,r=Math.sqrt(this.rnd())*sp;y+=Math.cos(a)*r;p+=Math.sin(a)*r}return aimDir(y,p)},
 shoot(e,f=1){const W=e.w,o=this.eye(e);e.lastAct=this.time;e.shots++;if(e.fx.cloak)delete e.fx.cloak;const mv=Math.hypot(e.vel[0],e.vel[2])>2?1.5:1,sp=(W.spread||0)*(e.mod.rec||1),n=W.pel||1,snd=()=>this.v.snd(W.k==='P'?'pistol:'+(W.type==='proj'?'launcher':W.dmg>40?'rail':W.rate>7?'burst':'pulse'):W.base==='shard'?'burst':W.base,o,W.i);
  if(W.type==='chan'){e.k.mt=this.time;e.lastIt=W;e.lastT=this.time;W.fn(this,e,{f:1});e.recoil=.3;return}
  if(W.type==='hit'){const rail=W.hip!==undefined,base=rail?(e.ads>.7?0:W.hip*mv):sp*(e.ads>.5?.45:1)*mv+Math.min(.05,e.bloom);const D=W.fan?this.aimD(e,base):null;for(let i=0;i<n;i++){let d;if(W.fan){const a=(i-(n-1)/2)*W.fan;d=V.norm([D[0]*Math.cos(a)+D[2]*Math.sin(a),D[1],-D[0]*Math.sin(a)+D[2]*Math.cos(a)])}else d=this.aimD(e,base);this.hitscan(e,o,d,W.range*(e.mod.range||1),W.dmg,{beam:rail?2:0,mul:f,vis:n<6||i%2===0,side:W.twin&&e.shots%2?-1:1})}e.bloom+=W.bloom||0;snd()}
  else if(W.type==='proj'){for(let i=0;i<n;i++)this.proj(e,{dir:this.aimD(e,(W.spread||.004)*mv*(e.ads>.5?.6:1)),spd:W.speed,g:W.grav,dmg:W.dmg*f,r:W.splash?.2:.15,life:3,mesh:W.mesh||'shell',weapon:1,W,splash:W.splash,steer:W.steer,...(W.col?{col:W.col}:{})});snd()}
  else if(W.type==='arc'){const R=W.range*(e.mod.range||1),t=this.aimFoe(e,R,.24),m=this.muzzle(e),D=this.aimD(e,0),B=this.shotBlock(e.team,o,D,R);if(t&&V.dist(o,mid(t))<B.t+.5){this.v.bolt(m,mid(t),W.col||e.col,.07,.1);let c=t;const seen=[t];this.dmg(t,W.dmg,e,{weapon:1,W});for(let i=1;i<W.chain;i++){const x=this.foes(e,c.pos,6,1).filter(q=>!seen.includes(q))[0];if(!x)break;this.v.bolt(mid(c),mid(x),W.col||e.col,.06,.1);this.dmg(x,W.dmg*.6,e,{weapon:1,W});seen.push(x);c=x}}else{const w=this.world.ray(o,D,Math.min(R*.7,B.t));this.v.bolt(m,w.p,W.col||e.col,.05,.08);if(B.w&&!B.w.dome&&B.t<R*.8)this.hurtDep(B.w,W.dmg,e)}this.v.snd('arc',o)}
  else if(W.type==='beam'){const m=1+.4*clamp((e.k.bt||0)/2,0,1),t=this.hitscan(e,o,this.aimD(e,0),W.range*(e.mod.range||1),W.dmg,{beam:1,mul:m});if(t&&t===e.k.bl)e.k.bt=(e.k.bt||0)+1/W.rate;else e.k.bt=0;e.k.bl=t;this.v.snd('beam',o)}
  e.recoil=1;e.kick=(e.kick||0)+(W.recoil||0)*(e.mod.rec||1)},
 /* what a weapon does besides its damage */
 wef(e,t,d,W){const F=W.ef;if(!F||!e.alive&&F[0]!=='echo')return;const k=F[0],c=W.col||e.col,o={nx:1,nohook:1};
  if(k==='burn')this.fx(t,'burn',F[2],F[1],e);else if(k==='slow')this.fx(t,'slow',F[2],F[1],e);
  else if(k==='chain'){const x=this.foes(e,t.pos,F[3],1).filter(q=>q!==t)[0];if(x){this.v.bolt(mid(t),mid(x),c,.06,.1);this.dmg(x,d*F[2],e,o)}}
  else if(k==='splash'){this.v.ring(mid(t),c,.5,.25,F[1]*2);for(const x of this.foes(e,t.pos,F[1]))if(x!==t)this.dmg(x,d*F[2],e,o)}
  else if(k==='echo')this.after(F[2],()=>t.alive&&this.dmg(t,d*F[1],e,{...o,dot:1}));
  else if(k==='pull')this.pull(t,V.add(e.pos,[0,1,0]),F[1]);
  else if(k==='shatter'||k==='vortex'||k==='star'){const n=e.k['c'+W.id]=(e.k['c'+W.id]||0)+1;if(n<F[1])return;e.k['c'+W.id]=0;if(k==='shatter'){this.v.burst(mid(t),14,c,6,.14,.4);this.dmg(t,F[2],e,o)}else if(k==='star'){this.v.beam(V.add(t.pos,[0,14,0]),mid(t),c,.2,.3);this.dmg(t,F[2],e,o);this.heal(e,F[3],e)}else{const p=mid(t);this.zone(e,{p:t.pos.slice(),r:F[2],h:4,life:1.2,every:.1,foe:x=>this.pull(x,p,1.5),col:c,style:'well'})}}},
 /* ---------- one frame of whatever is in the hands */
 useWeapon(e,dt){const W=e.w,I=e.in;if(!W||!e.wp)return;if(I.slot!==undefined&&I.slot!==null){this.setSlot(e,I.slot);I.slot=null;return}e.fireT-=dt;e.swT=Math.max(0,(e.swT||0)-dt);e.bloom=Math.max(0,e.bloom-dt*.05);e.recoil=Math.max(0,e.recoil-dt*7);const can=!this.busyFx(e)&&!(this.S.obj.ph&&this.S.obj.ph!=='live');const wantAds=I.ads&&can&&!(e.rel>0)&&e.slot<2;e.ads=clamp(e.ads+(wantAds?dt:-dt)*6.5,0,1);const press=I.fire&&!I.fireH,free=this.o.free;
  if(e.slot===2){I.fireH=I.fire;e.firing=0;if(can&&press&&e.swT<=0&&e.ctrl!=='remote')this.tactical(e);if(I.reload&&!I.relH&&W.trap&&e.ctrl!=='remote')this.recall(e);I.relH=I.reload;return}
  if(e.slot===3){this.magic(e,dt,can,press);I.fireH=I.fire;return}
  if(e.rel>0){e.rel-=dt*(e.fx.clock?1.2:1);if(e.rel<=0)e.ammo=e.maxAmmo;e.firing=0;I.fireH=I.fire;return}
  if(!can||e.swT>0){e.firing=0;e.chargeT=0;return}
  if((I.reload&&e.ammo<e.maxAmmo)||e.ammo<=0){if(W.heat&&e.ammo<=0)this.v.text(e,'OVERHEAT');e.rel=W.rel*(e.mod.rel||1)*(W.heat&&e.ammo>0?.5:1);e.burst=0;e.firing=0;e.chargeT=0;this.v.snd('reload',e.pos);return}
  if(W.charge){if(I.fire){e.chargeT=(e.chargeT||0)+dt*(this.rate(e)/W.rate);if(!I.fireH)this.v.snd('charge',e.pos)}const full=e.chargeT>=W.charge;if(e.chargeT>0&&e.fireT<=0&&(!I.fire||full&&(e.bot||I.autoF))){const f=clamp(e.chargeT/W.charge,0,1);this.shoot(e,.25+.75*f);if(!free)e.ammo--;e.fireT=.35;e.chargeT=0}else if(!I.fire)e.chargeT=0;e.firing=e.chargeT>0?1:0;I.fireH=I.fire;return}
  const fire=()=>{this.shoot(e);if(!free||W.heat)e.ammo-=1;e.wp[e.slot].ft=this.time};
  if(e.burst>0){e.bT-=dt;if(e.bT<=0){fire();e.burst--;e.bT=W.bgap;if(e.ammo<=0)e.burst=0}}
  /* holding the trigger on a weapon that fires one shot per pull works for bots and automatic fire, a little slower than a good finger */
  const hold=W.auto||e.bot||I.autoF;e.firing=I.fire?1:0;if(I.fire&&e.fireT<=0&&(hold||!I.fireH)){e.fireT=1/(this.rate(e)*(W.auto||!I.fireH?1:.85));if(W.burst){e.burst=W.burst;e.bT=0}else fire()}I.fireH=I.fire},
 /* ---------- tactical slot */
 tactical(e){const it=e.wp[2].list[e.tr],W=it.w;if(!this.canUse(e))return this.deny(e);const r=W.trap?this.place(e,W):this.useItem(e,W,{f:1});if(r===false)return this.deny(e);this.spend(e,it,r)},
 canUse(e){const it=e.wp[2].list[e.tr];return e.alive&&!(this.S.obj.ph&&this.S.obj.ph!=='live')&&!e.fx.silence&&!this.busyFx(e)&&(it.ch>0||it.w.id==='D04'&&e.k.pb&&!e.k.pb.dead)&&(e.k.lkD||0)<=this.time},
 deny(e){if(e.ctrl==='local')this.v.snd('deny')},
 spend(e,it,r){e.k.lkD=this.time+.35;e.used=(e.used||0)+1;if(r==='keep'||this.o.free)return;if(it.ch<1)return;if(e.hero.P.free&&e.hero.P.free(this,e,'D'))return;it.ch--;if(!(it.cd>0))it.cd=it.w.cd},
 /* run a device or spell here, and tell the others */
 useItem(e,W,a){e.casts++;e.dc=0;const r=W.fn(this,e,a);if(r===false)return false;this.sendUse(e,W,a);e.lastAct=this.time;if(e.fx.cloak)delete e.fx.cloak;e.anim.cast=.4;e.lastIt=W;e.lastT=this.time;this.wuse(e,W.id).u++;this.v.cast(e,W);return r},
 sendUse(e,W,a){if(this.auth)this.evq.push(['a',e.id,W.id,+e.yaw.toFixed(3),+e.pitch.toFixed(3),e.pos.map(x=>+x.toFixed(2)),+(a.f??1).toFixed(2),a.p?a.p.map(x=>+x.toFixed(2)):0,e.casts]);else if(e.ctrl==='local'&&e.na){e.k.useT=this.time;e.na.push([e.casts,WKEYS.indexOf(W.id),+(a.f??1).toFixed(2),a.p?a.p.map(x=>+x.toFixed(2)):0]);if(e.na.length>6)e.na.shift()}},
 /* ---------- traps: on a floor you can see, two at a time */
 traps(e){return this.deps.filter(d=>d.kind==='trap'&&d.src===e&&!d.dead)},
 spot(e,R=TRAPREACH){const o=this.eye(e),d=aimDir(e.yaw,e.pitch);let w=this.world.ray(o,d,R),p=null;if(w.hit&&w.n[1]>.7)p=w.p;else{const q=w.hit?V.mad(w.p,w.n,.6):V.mad(o,d,Math.min(R,6));const g=this.world.ray(q,[0,-1,0],6);if(g.hit&&g.n[1]>.7)p=g.p}if(!p||V.dist(p,e.pos)>R+1||!this.see(o,V.add(p,[0,.35,0])))return null;const n=this.world.nav.near(p,3);if(!n||Math.abs(n.y-p[1])>1.2)return null;for(const s of this.world.spawns||[])if(!this.md.solo)for(const q of s)if(V.dist(q,p)<4)return null;return p},
 place(e,W,at){if(this.traps(e).length>=TRAPMAX){this.note(e,'Two traps are active. Pick one up or wait',e.pos);return false}const p=at||this.spot(e);if(!p){this.note(e,'A trap needs open floor in reach',e.pos);return false}e.casts++;e.dc=0;this.setTrapAt(e,W,p);this.sendUse(e,W,{f:1,p});e.lastAct=this.time;if(e.fx.cloak)delete e.fx.cloak;e.anim.cast=.5;this.wuse(e,W.id).u++;this.v.cast(e,W);return 1},
 setTrapAt(e,W,p){const d=this.dep(e,{kind:'trap',tid:W.id,p,hp:40,life:W.dur,every:.1,n:W.times});d.hitT=-9;
  if(W.wire){const a=V.add(p,[0,.42,0]);let b=null,bl=9.01;for(const s of[1,-1]){const q=[Math.cos(e.yaw)*s,0,-Math.sin(e.yaw)*s],w=this.world.ray(a,q,9);if(w.hit&&w.t<bl){bl=w.t;b=w.p}}if(!b)b=V.add(a,[Math.cos(e.yaw)*5,0,-Math.sin(e.yaw)*5]);this.wire(e,{a,b,life:d.life,every:2,deps:[d],arm:.8,hit:t=>{if(d.off>this.time||d.t<.8||!this.auth)return;this.fx(t,'reveal',3);this.v.snd('event',p);this.note(e,'Tripwire: '+(t.hero?t.hero.name:'enemy'),t.pos)}});return d}
  /* the host decides when a trap fires */
  if(!this.auth)return d;d.tick=()=>{if(d.t<.8||(d.nx||0)>this.time)return;let t=null;for(const x of this.foes(e,p,W.r,1))if(!x.owner&&(!W.move||Math.hypot(x.vel[0],x.vel[2])>3.2)&&(!x.fx.cloak||x.fx.cloak.v<2)){t=x;break}if(!t&&W.dev&&this.deps.some(q=>q.team!==e.team&&q.team>=0&&!q.dead&&q.kind!=='wall'&&V.dist(q.p,p)<W.r))t={pos:p,vel:[0,0,0]};if(!t)return;d.nx=this.time+(W.gap||1);this.v.snd('trap',p);d.fl=this.time;e.lastIt=W;e.lastT=this.time;this.evq.push(['t',d.id,t.id||0,d.n<=1?1:0]);W.fn(this,e,d,t);if(--d.n<=0)d.dead=1};return d},
 recall(e,tid){const l=this.traps(e).filter(d=>!tid||d.tid===tid);if(!l.length)return;const o=this.eye(e),D=aimDir(e.yaw,e.pitch);l.sort((a,b)=>V.dot(D,V.norm(V.sub(b.p,o)))-V.dot(D,V.norm(V.sub(a.p,o))));const d=l[0];d.dead=1;d.exp=1;const it=e.wp[2].list.find(q=>q.w.id===d.tid);if(it&&it.ch<it.w.ch)it.ch++;if(this.auth)this.evq.push(['x',d.id,1]);else if(e.ctrl==='local'&&e.na){e.casts++;e.k.useT=this.time;e.na.push([e.casts,200+e.wp[2].list.indexOf(it),0,0])}this.v.snd('swap',e.pos)},
 /* ---------- magic is cast, never fired */
 magic(e,dt,can,press){const W=e.w,I=e.in,m=e.wp[3],free=this.o.free;if(free){e.en=e.maxEn;m.cd=Math.min(m.cd,.15)}const ok=can&&!e.fx.silence&&e.swT<=0;e.firing=0;
  const stop=why=>{if(e.chargeT>0){e.chargeT=0;e.hc=0;if(why){m.cd=Math.max(m.cd,2);this.v.text(e,'INTERRUPTED');this.v.snd('deny',e.pos)}}};
  if(!ok){stop(e.chargeT>.15);return}
  if(W.st==='channel'){if(I.fire&&(e.en>=W.mana*.1)&&!(e.k.dry>this.time)){e.firing=1;if(e.fireT<=0){e.fireT=1/W.rate;if(!free)e.en=Math.max(0,e.en-W.mana/W.rate);if(!I.fireH&&e.hero.P.free&&(e.k.fc||0)<this.time){e.k.fc=this.time+2;if(e.hero.P.free(this,e,'M'))e.en=Math.min(e.maxEn,e.en+W.mana)}this.shoot(e);if(e.en<W.mana*.1)e.k.dry=this.time+.8}}return}
  const ready=m.cd<=0&&e.en>=W.mana;if(W.st==='instant'){if(I.fire&&ready&&e.fireT<=0&&(press||W.cd<1||e.bot||I.autoF)){e.fireT=Math.max(.12,W.cd*.5);if(e.ctrl!=='remote')this.castNow(e,1)}else if(press&&!ready)this.deny(e);return}
  /* charge, target, ritual */
  if(I.fire&&(e.chargeT>0||ready&&(press||e.bot||I.autoF))){if(!(e.chargeT>0)){e.k.rh=e.hp+e.sh+e.os;this.v.snd('charge',e.pos)}e.chargeT=(e.chargeT||0)+dt;e.hc=e.chargeT;if(W.st==='ritual'&&e.k.rh-(e.hp+e.sh+e.os)>=40)return stop(1);const full=e.chargeT>=W.ct;if(full&&(W.st==='ritual'||e.bot||I.autoF)){const f=1;e.chargeT=0;I.fire=0;I.wait=1;if(e.ctrl!=='remote')this.castNow(e,f)}return}
  if(press&&!ready)this.deny(e);if(e.chargeT>0){const f=clamp(e.chargeT/W.ct,0,1);e.chargeT=0;if(e.ctrl!=='remote'&&(W.st==='charge'||W.st==='target'&&f>=1))this.castNow(e,f);else if(W.st!=='charge'&&e.ctrl==='local')this.v.text(e,'CANCELLED')}},
 castNow(e,f){const W=e.w,m=e.wp[3];if(W.k!=='M'||m.cd>0||e.en<W.mana)return false;const a={f};if(W.st==='target'||W.st==='ritual')a.p=this.aim(e,W.range).p;if(this.useItem(e,W,a)===false){this.deny(e);return false}this.paid(e,W,f);return true},
 paid(e,W,f){e.k.mt=this.time;e.spells=(e.spells||0)+1;if(f>=.95)e.fullc=(e.fullc||0)+1;if(!this.o.free){if(!(e.hero.P.free&&e.hero.P.free(this,e,'M')))e.en-=W.mana*(W.st==='charge'?.55+.45*f:1);e.wp[3].cd=W.cd}},
 /* ---------- online: the host checks what a player says they used */
 hear(e,n,i0,f,p){if(!e.wp||!e.alive)return;if(i0>=200){const q=e.wp[2].list[i0-200];if(q&&q.w.trap)this.recall(e,q.w.id);e.casts=n;return}const W=WEAPONS[WKEYS[i0]];if(!W)return;e.casts=n-1;if(W.k==='M'){const m=e.wp[3];if(m.w!==W||W.st==='channel'||m.cd>.25||e.en<W.mana-6||e.fx.silence||this.busyFx(e))return;if(e.slot!==3)this.setSlot(e,3);m.cd=0;e.en=Math.max(e.en,W.mana);f=clamp(+f||0,0,Math.min(1,(W.ct?(Math.max(e.hc||0,e.chargeT||0)/W.ct):1)+.3));if(W.ct&&W.st!=='charge'&&f<.8)return;e.hc=0;e.chargeT=0;const a={f};if(W.st==='target'||W.st==='ritual')a.p=this.aim(e,W.range).p;if(this.useItem(e,W,a)!==false)this.paid(e,W,f);return}
  const i=e.wp[2].list.findIndex(q=>q.w===W);if(i<0)return;if(e.slot!==2)this.setSlot(e,2);if(e.tr!==i)this.setTrap(e,i);const it=e.wp[2].list[i];if(it.ch<1&&it.cd<.4&&it.cd>0){it.ch++;it.cd=0}if(!this.canUse(e))return;if(W.trap){if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||V.dist(p,e.pos)>TRAPREACH+3)return;const g=this.ground(V.add(p,[0,.3,0]));if(Math.abs(g[1]-p[1])>.8)return;if(this.place(e,W,g)!==false)this.spend(e,it,1)}else{const r=this.useItem(e,W,{f:1});if(r!==false)this.spend(e,it,r)}}
});
if(typeof module!=='undefined')module.exports={};
