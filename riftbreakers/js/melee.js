/* RIFTBREAKERS melee and syringes. Adds to Game (sim.js). A swing has a wind-up, an active part in which the blade travels through its arc, and a recovery.
   Only the host decides what was hit: in reach, inside the arc the blade has already crossed, and nothing solid in between. Each swing hits a target once. */
'use strict';
Bl('B00','Bare Hands','C','none',{L:[[.1,.1,.2,14,1.8,70,'t'],[.1,.1,.24,18,1.8,70,'t',2]],H:[.32,.12,.34,32,2,70,'t',4],blk:[.3,0,2]},'What you have before you find something better.','Always with you','Almost no damage','Anything at all','#c9d4d8');
const FIST=WEAPONS.B00;delete WEAPONS.B00;FIST.id='B00';
const GUARD={cos:.25,cd:1.4};
Object.assign(Game.prototype,{
 /* ml: s 0 ready, 1 wind-up, 2 active, 3 recovery; k 1 light, 2 heavy, 3 dash; i place in the combo; n counts swings; b guard up */
 move4(e){const m=e.ml,W=e.w;return m.k===2?W.H:m.k===3?W.D:W.L[m.i%W.L.length]},
 blade(e,dt,can){const W=e.w,I=e.in,m=e.ml||(e.ml={s:0,t:0,i:0,k:0,n:0,b:0,last:-9}),T=this.time;const L=I.fire,H=I.ads&&!I.adsH,D=I.dash&&!I.dashH;I.adsH=I.ads;I.dashH=I.dash;if(L&&!I.fireH)m.q=T;if(H)m.qh=T;if(D)m.qd=T;I.fireH=I.fire;e.firing=0;
  if(!can||e.swT>0){if(m.s===1&&!can)m.s=0;m.b=0;if(m.s)this.mlTick(e,dt);return}
  /* guard */
  const up=I.block&&!m.s&&(e.grd??100)>0&&!(e.k.gcd>T);if(up&&!m.b){m.b=1;this.v.snd('swap',e.pos)}else if(!up)m.b=0;
  if(m.b){e.grd=Math.max(0,(e.grd??100)-9*dt*W.blk[2]*tv(e,'grd'));e.k.gt=T;if(e.grd<=0){m.b=0;e.k.gcd=T+GUARD.cd}if(W.ward&&this.auth)for(const a of this.allies(e,e.pos,5,0))this.fx(a,'dr',.3,.15)}
  if(m.s){this.mlTick(e,dt);return}
  if((D||m.qd>T-.35)&&!(e.k.dcd>T)&&!e.fx.root&&!e.fx.ground&&!e.carry){m.qd=-9;e.k.dcd=T+(W.dcd||6);this.swing(e,3);this.dash(e,{spd:21,t:W.D.su+.06});return}
  if(m.qh>T-.25){m.qh=-9;this.swing(e,2);return}
  if((L||m.q>T-.25)&&!m.b){m.q=-9;m.i=T-m.last<.75?m.i+1:0;this.swing(e,1)}},
 swing(e,k){const W=e.w,m=e.ml;m.b=0;m.k=k;if(k===1){if(W.pick)m.i=W.pick(e);else m.i%=W.L.length}m.s=1;m.t=0;m.n=(m.n+1)&3;m.hit=null;e.lastAct=this.time;e.shots++;if(e.fx.cloak&&this.auth)delete e.fx.cloak;const M=this.move4(e);
  /* a small step toward a target that is almost in reach */
  if(k<3&&e.ground&&(e.ctrl==='local'||e.ctrl==='bot')){const t=this.aimFoe(e,M.r+2.2,.45);if(t&&V.dist(t.pos,e.pos)>M.r*.7){e.vel[0]+=Math.sin(e.yaw)*4.5;e.vel[2]+=Math.cos(e.yaw)*4.5}}
  this.wuse(e,W.id).u++;this.v.snd('swing',e.pos,k===2?2:W.shape==='hammer'||W.shape==='great'?1:0)},
 mlTick(e,dt){const m=e.ml,W=e.w;if(!m||!m.s||!W||W.k!=='B')return;const M=this.move4(e);m.t+=dt;if(m.s===1&&m.t>=M.su){m.s=2;m.t-=M.su;m.hit=new Set();if(W.end&&e.alive)W.end(this,e,m.k,M,m.i);this.v.slash&&this.v.slash(e,W,M,m)}
  if(m.s===2){if(this.auth&&e.alive&&m.hit)this.cut(e,W,M,m,clamp(m.t/M.ac,0,1));if(m.t>=M.ac){m.s=3;m.t-=M.ac}}
  if(m.s===3&&m.t>=M.re){m.s=0;m.t=0;m.last=this.time}},
 cut(e,W,M,m,f){const o=this.eye(e),lag=e.ctrl==='remote'?(e.lag||.08):0,half=M.a/2;
  const at=(p,r)=>{const x=p[0]-e.pos[0],z=p[2]-e.pos[2],d=Math.hypot(x,z);if(d>M.r*Math.max(1,e.sz*.92)+r)return null;if(M.a>6)return{d,a:0};const a=angDiff(Math.atan2(x,z),e.yaw),w=Math.atan2(r,Math.max(.35,d));if(Math.abs(a)>half+w)return null;/* the blade is not there yet */const u=M.st==='r'?-half+M.a*f:M.st==='l'?half-M.a*f:null;if(u!==null&&f<1&&(M.st==='r'?a-w>u:a+w<u))return null;return{d,a}};
  for(const t of this.ents){if(!t.alive||t.team===e.team||t.fx.phase||m.hit.has(t))continue;const p=this.posAt(t,lag);if(p[1]>e.pos[1]+e.h*1.15||p[1]+t.h<e.pos[1]-.9)continue;const q=at(p,t.r);if(!q)continue;const c=[p[0],p[1]+Math.min(1,t.h*.6),p[2]];if(!this.see(o,c))continue;const v=V.sub(c,o),l=V.len(v),b=this.shotBlock(e.team,o,V.mul(v,1/(l||1)),l);m.hit.add(t);if(b.w&&!b.w.dome&&!b.w.holo){if(!m.hit.has(b.w)){m.hit.add(b.w);this.hurtDep(b.w,M.d,e)}continue}
   let d=M.d;if(W.sweet&&Math.abs(q.a)<.2)d*=W.sweet;if(W.back&&V.dot(V.norm(V.sub(t.pos,e.pos)),[Math.sin(t.yaw),0,Math.cos(t.yaw)])>.35)d*=W.back;const n=V.norm([p[0]-e.pos[0],0,p[2]-e.pos[2]]);const got=this.dmg(t,d,e,{weapon:1,melee:1,W:{...W,back:0}});this.v.impact(c,V.mul(n,-1),W.col||e.col,1);this.v.snd('slash',c,m.k===2?1:0);if(got>0&&t.alive){if(M.kb)this.push(t,[n[0]*M.kb,M.st==='u'?M.kb*.9+2:2,n[2]*M.kb]);if(W.hit)W.hit(this,e,t,M,m.k,m.i)}else if(got>0&&W.hit)W.hit(this,e,t,M,m.k,m.i);e.k.mh=this.time;e.mlh=(e.mlh||0)+1;if(m.k===1&&m.i===W.L.length-1)e.mlc=(e.mlc||0)+1}
  for(const w of this.deps){if(w.team===e.team||w.dead||m.hit.has(w))continue;const c=V.add(w.p,[0,w.h?Math.min(w.h/2,1):.5,0]);if(Math.abs(c[1]-e.pos[1]-1)>2.4||!at(c,w.obb?Math.min(1.2,w.w/2):.5))continue;if(!w.obb&&!this.see(o,c))continue;m.hit.add(w);this.v.impact(c,[0,1,0],W.col||e.col,1);this.hurtDep(w,M.d,e)}},
 /* guard: only from the front, never against explosions, magic or what already burns */
 blocked(t,s,d,o){const B=t.w&&t.w.blk;if(!B||!(o.melee||o.weapon))return d;const v=V.norm([s.pos[0]-t.pos[0],0,s.pos[2]-t.pos[2]]);if(V.dot(v,[Math.sin(t.yaw),0,Math.cos(t.yaw)])<GUARD.cos)return d;const k=o.melee?B[0]:B[1],x=d*k;if(x<=0)return d;t.grd=(t.grd??100)-x*.75*B[2]*tv(t,'grd');t.k.gt=this.time;this.v.impact(V.mad(mid(t),v,.8),v,t.w.col||t.col);this.v.snd('block',t.pos);if(t.grd<=0){t.grd=0;t.ml.b=0;t.k.gcd=this.time+2;this.v.text(t,'GUARD BROKEN');this.fx(t,'slow',.8,.4,s)}return d-x},
 /* ---------- syringes: press once, stand the time, get the effect. Another slot, a stun or 30 damage stops it and nothing is used up */
 syringe(e,dt,can,press){const s=e.wp[e.slot],W=e.w,I=e.in;I.fireH=I.fire;e.firing=0;if(!s)return;const ct=W.ct*tv(e,'syr');if(!can||e.swT>0){if(e.chargeT>0)this.v.text(e,'INTERRUPTED');e.chargeT=0;return}
  if(!(e.chargeT>0)){if(!press)return;if(s.n<1||s.cd>0||!this.useful(e,W)){this.deny(e);return}e.chargeT=.001;e.k.rh=e.hp+e.sh+e.os;this.v.snd('inject',e.pos)}
  e.chargeT+=dt;e.hc=e.chargeT;e.k.rh=Math.max(e.k.rh,e.hp+e.sh+e.os);if(e.k.rh-(e.hp+e.sh+e.os)>=SYRHIT){e.chargeT=0;s.cd=1;this.v.text(e,'INTERRUPTED');this.v.snd('deny',e.pos);return}
  if(e.chargeT>=ct){e.chargeT=0;s.cd=.6;if(!this.o.free)s.n--;e.lastAct=this.time;e.syrs=(e.syrs||0)+1;W.fn(this,e);const u=this.wuse(e,W.id);u.u++;this.v.burst(mid(e),14,W.col,2.4,.1,.6,{g:1.4});this.v.ring(mid(e),W.col,.4,.35,2.6);this.v.snd('heal',e.pos);if(this.auth)this.evq.push(['j',e.id,W.id]);if(this.md.bare&&s.n<1)this.exDrop&&this.exEmpty(e,e.slot)}},
 useful(e,W){return W.id==='Y01'?e.hp<e.maxHp-1:W.id==='Y02'?e.sh<e.maxSh-1:W.id==='Y03'?e.en<e.maxEn-1||e.tac&&e.tac.list.some(q=>q.cd>0):W.id==='Y06'?e.hp<e.maxHp-1||e.sh<e.maxSh-1:true}
});
if(typeof module!=='undefined')module.exports={};
