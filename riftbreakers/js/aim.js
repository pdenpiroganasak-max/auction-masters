/* RIFTBREAKERS aim help and fire styles. No screen needed, so it can be tested.
   What it never does: see through walls, smoke, holograms or barriers; aim at heads; follow a target without your own input; fight against your own hand; change damage, spread or critical hits. */
'use strict';
const FIRE={manual:{n:'Manual Fire',d:'You press fire for every shot.'},auto:{n:'Auto-Fire',d:'Fires by itself while an enemy is inside the activation area.'},smart:{n:'Smart Fire',d:'Fires by itself only when the shot is likely to hit: it waits for recoil, distance and a clear body shot.'},hybrid:{n:'Hybrid Aim and Fire',d:'You fire from the hip. While you aim, the weapon fires by itself.'}};
const PRIO={cross:{n:'Nearest to the crosshair'},near:{n:'Nearest enemy'},weak:{n:'Lowest health'}};
const AIMD={fm:'manual',aaS:.5,afR:1,afA:1,prio:'cross',cf:.4};
/* which style counts for the thing in the hand: the general one, or the one set for this slot */
const styleOf=(c,k)=>(c.per&&c.per[k])||c.fm||'manual';
const aimRange=W=>W.type==='melee'?W.L[0].r+.4:W.type==='arc'||W.type==='chan'?W.range||0:W.type==='cast'?Math.min(50,W.range||0):W.pel&&!W.fan&&W.type==='hit'?16:W.fall?Math.min(90,W.fall[1]*1.15):Math.min(70,W.range||0);
/* may this enemy be helped with at all? */
function aimOk(g,e,t,R){if(!t||!t.alive||t.team===e.team||t.fx.phase||t.fx.cloak&&!t.fx.reveal)return 0;const o=g.eye(e),m=mid(t),v=V.sub(m,o),l=V.len(v);if(l>R||!g.sight(o,m))return 0;if(!(e.w&&e.w.ghost)&&l>.5){const b=g.shotBlock(e.team,o,V.mul(v,1/l),l-.3);if(b.w)return 0}return l}
/* angle from the crosshair to the edge of the body (0 = on it), and to its middle */
function aimOff(g,e,t){const o=g.eye(e),d=aimDir(e.yaw,e.pitch),m=mid(t),l=V.dist(o,m)||1,y=Math.atan2(m[0]-o[0],m[2]-o[2]),H=Math.hypot(m[0]-o[0],m[2]-o[2])||.1;const dy=angDiff(y,e.yaw),lo=Math.atan2(t.pos[1]+.15-o[1],H),hi=Math.atan2(t.pos[1]+t.h*.78-o[1],H),dp=e.pitch<lo?lo-e.pitch:e.pitch>hi?hi-e.pitch:0;const w=Math.atan2(t.r*.85,H),ey=Math.max(0,Math.abs(dy)-w)*Math.sign(dy);return{dy,ey,dp,off:Math.hypot(ey,dp),l}}
/* one step. c: settings, st: memory, o: {assist: thumbs or a gamepad, look:[x,y] what the player's own hand did in this step}
   sets I.fire, and returns how far the view may be helped along */
function aimStep(g,e,I,st,c,o,dt){const W=e.w,out={y:0,p:0,t:null};if(!W||!e.alive||'DTY'.includes(W.k)||e.carry||g.busyFx(e)||e.fx.blind||g.md.hub){st.t=null;st.on=0;if(st.ch){st.ch=0;I.fire=0}return out}
 const R=aimRange(W),deg=Math.PI/180,cone=(o.assist?7:4)*deg*clamp(c.afA||1,.5,2);
 /* choose: stay with the one we have unless another is clearly better */
 st.w=(st.w||0)-dt;const old=st.t;if(st.w<=0||!old||!old.alive){st.w=.08;let b=null,bs=1e9;for(const t of g.ents){if(t===e||t.team===e.team||!t.alive)continue;const q=aimOff(g,e,t);if(q.off>cone*1.6)continue;const l=aimOk(g,e,t,R);if(!l)continue;let s=q.off/cone+(c.prio==='near'?l/R*1.5:c.prio==='weak'?t.hp/t.maxHp*1.5:l/R*.25);if(t===old)s-=.35;if(s<bs){bs=s;b=t}}st.t=b;if(b!==old){st.on=0;st.ly=null}}
 const t=st.t;if(!t){st.on=0;if(st.ch){st.lost=(st.lost||0)+dt;if(st.lost>.4){st.ch=0;I.fire=0}else I.fire=1}return out}
 const q=aimOff(g,e,t);out.t=q.off<cone?t:null;
 /* help for thumbs and sticks: a gentle pull to the edge of the body, never past it, never against the hand */
 const S=clamp(c.aaS??.5,0,1),lk=o.look||[0,0];if(o.assist&&S>0&&q.off<cone&&(Math.abs(I.mx||0)+Math.abs(I.mz||0)>.1||I.fire||lk[0]||lk[1])){const near=clamp(1.15-q.l/Math.max(20,R),.25,1),cap=.75*S*near*dt;const k=(x,h)=>Math.sign(h)&&Math.sign(h)!==Math.sign(x)&&Math.abs(h)>.0015?0:clamp(x*.16,-cap,cap);out.y=k(q.ey,lk[0]);out.p=k(q.dp,lk[1])*.7;
  /* follow a part of its sideways movement */const y=Math.atan2(t.pos[0]-e.pos[0],t.pos[2]-e.pos[2]);if(st.ly!=null&&q.ey===0){const m=angDiff(y,st.ly);if(!lk[0]||Math.sign(lk[0])===Math.sign(m))out.y+=clamp(m*.55*clamp(c.cf??.4,0,1),-.5*dt,.5*dt)}st.ly=y}else st.ly=null;
 /* fire */
 const m=styleOf(c,W.k);let want=0;if(m==='auto'||m==='smart'||m==='hybrid'&&e.ads>.6){const lim=R*clamp(c.afR||1,.3,1);const area=m==='smart'?.25*deg:(W.type==='arc'||W.type==='chan'?6:W.pel?3:W.type==='melee'?14:1)*deg*clamp(c.afA||1,.5,2);want=q.l<=lim&&q.off<=area;if(want&&m==='smart'){if(e.bloom>.02&&q.l>14||W.fall&&q.l>W.fall[1]||W.hip!==undefined&&e.ads<.7&&q.l>9)want=0;if(W.pel&&!W.fan&&q.l>11)want=0;if(W.heat&&e.ammo<e.maxAmmo*.12)want=0}
  if(W.k==='M'){if(W.st==='ritual'||'M16,M19,M21'.includes(W.id))want=0;else if(W.st!=='channel'&&!(e.chargeT>0)&&(e.wp[e.slot].cd>0||e.en<W.mana))want=0}}
 st.on=want?(st.on||0)+dt:0;if(st.ch&&!(e.chargeT>0)&&st.ct>.2)st.ch=0;
 if(!I.fire&&(st.on>.12||st.ch)){const holds=W.charge||W.st==='charge'||W.st==='target';if(holds&&!st.ch){st.ch=1;st.ct=0}if(holds){st.ct+=dt;st.lost=want?0:(st.lost||0)+dt;if(st.lost>.5){st.ch=0;return out}}if(e.ammo>0||W.k==='M'||W.k==='B'){I.fire=1;I.autoF=1;out.auto=1}}else if(!want)st.ch=0;
 return out}
if(typeof module!=='undefined')module.exports={aimStep,aimOk,aimOff,FIRE,PRIO,AIMD};
