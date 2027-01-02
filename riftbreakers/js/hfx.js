'use strict';
/* small signs of who somebody is: what rises from the boots of a runner, what a landing throws up, what hangs in the air around a hero.
   Looks only. Nothing is drawn for a hidden hero, nothing shines through walls, and the settings for effects and reduced motion apply. */
const HFX=(()=>{const R=Math.random,{sin,cos,PI}=Math,r=a=>(R()-.5)*a;const P=()=>App.P;
 const add=(p,v,s,c,l,o={})=>P().add({p,v,s,c,l,k:o.k||0,a:o.a??1,g:o.g||0,dr:o.dr||0,gr:o.gr||0,st:o.st||0});
 const DUST=[.42,.38,.32],about=(e,y,w)=>{const a=R()*TAU;return[e.pos[0]+cos(a)*w*e.sz,e.pos[1]+y*e.sz,e.pos[2]+sin(a)*w*e.sz]};
 const mote=(y,w,v,s,l,o)=>(e,c)=>add(about(e,y+r(.7),w),[r(.3),v,r(.3)],s*(.7+R()*.6),o&&o.c||c,l,o);
 /* idle: what hangs around them · st: what a running step leaves · b how much dust · all in their own light unless a colour is given */
 const T={
  APEX:{st:(e,c,p)=>{for(let i=0;i<2;i++)add(p,[r(1.2),.8+R(),r(1.2)],.018,c,.35,{k:4,g:-4,a:1.3})}},
  RAZOR:{st:(e,c,p)=>add(p,[r(1.5),1.2,r(1.5)],.016,[.9,.92,1],.25,{k:4,g:-6,a:1.2})},
  VOLT:{i:.5,id:(e,c)=>{const p=about(e,.9+r(.8),.28);P().bolt(p,V.add(p,[r(.3),r(.4),r(.3)]),c,.008,.07)},st:(e,c,p)=>P().bolt(p,V.add(p,[r(.7),.02,r(.7)]),c,.014,.11)},
  BLAZE:{i:3,id:mote(1.75,.1,.8,.03,.5,{g:1}),st:(e,c,p)=>{add(p,[r(.3),.5,r(.3)],.07,c,.4,{g:1.4});add(p,[r(.3),.6,r(.3)],.07,DUST,.6,{k:3,gr:.3,a:.25})}},
  NOVA:{i:2,id:mote(1.1,.5,.1,.016,1.1,{a:1.3}),st:(e,c,p)=>add(p,[r(.3),.4,r(.3)],.02,c,.7,{a:1.3})},
  GHOST:{b:0,i:.8,id:mote(.2,.25,.12,.14,.9,{k:3,a:.14,gr:.2,c:[.55,.66,.75]})},
  DASH:{st:(e,c,p)=>{const d=V.mul(V.norm([e.vel[0],0,e.vel[2]]),-.9);P().beam(p,V.add(p,d),c,.02,.16,{a:.9})}},
  ECHO:{st:(e,c,p)=>P().ring(p,c,.12,.3,1.6)},
  WRAITH:{b:0,i:3,id:mote(.25,.25,.25,.13,.9,{k:3,a:.2,gr:.25,c:[.2,.12,.3]}),st:(e,c,p)=>add(p,[r(.2),.5,r(.2)],.16,[.24,.14,.36],.7,{k:3,a:.25,gr:.3})},
  VIPER:{i:1,id:mote(.9,.25,-.1,.016,.5,{g:-4}),st:(e,c,p)=>add(p,[r(.8),.7,r(.8)],.018,c,.4,{g:-5})},
  FORGE:{i:1,id:mote(1.5,.25,.5,.014,.5,{k:4,g:-1,a:1.4}),st:(e,c,p)=>{for(let i=0;i<3;i++)add(p,[r(1.6),1+R(),r(1.6)],.012,c,.35,{k:4,g:-6,a:1.4})}},
  PIXEL:{i:1.5,id:mote(1.2,.45,.25,.02,.8,{k:4}),st:(e,c,p)=>{for(let i=0;i<2;i++)add(p,[r(.6),.7+R()*.5,r(.6)],.024,i?c:[1,.5,.75],.55,{k:4,dr:2})}},
  TURRET:{i:.7,id:mote(1.5,.28,.7,.1,.8,{k:3,a:.2,gr:.35,c:[.75,.76,.78]}),b:2},
  HEX:{i:1.5,id:mote(.9,.4,.3,.022,.9,{a:1.2}),st:(e,c,p)=>P().ring(p,c,.05,.35,.5)},
  VECTOR:{st:(e,c,p)=>{P().beam(p,V.add(p,[.35,0,0]),c,.01,.25,{a:.8});P().beam(p,V.add(p,[0,0,.35]),c,.01,.25,{a:.8})}},
  AURA:{i:1.5,id:mote(.7,.45,.28,.022,1.1,{}),st:(e,c,p)=>add(p,[r(.3),.5,r(.3)],.028,c,.8,{dr:1.5})},
  FLUX:{i:3,id:(e,c)=>{const p=about(e,1.1+r(.8),.6),m=V.add(e.pos,[0,1.1*e.sz,0]);add(p,V.mul(V.sub(m,p),1.5),.018,c,.5,{a:1.3})},st:(e,c,p)=>P().ring(p,c,.28,.22,-1.2)},
  FROST:{i:2,id:mote(1.5,.45,-.35,.016,1.2,{c:[.9,.97,1]}),st:(e,c,p)=>{for(let i=0;i<2;i++)add(p,[r(.6),.35,r(.6)],.05,[.8,.93,1],.6,{k:3,a:.3,gr:.15})}},
  STORM:{i:.5,id:(e,c)=>{const p=about(e,1.3,.4);P().bolt(p,V.add(p,[r(.3),-.5,r(.3)]),c,.009,.08)},st:(e,c,p)=>{for(let i=0;i<2;i++)add(p,[r(1),.9,r(1)],.016,[.7,.85,1],.35,{g:-6})}},
  GRAVITY:{b:0,i:2,id:mote(.3,.5,.55,.022,1.3,{c:[.55,.48,.6],a:.8}),st:(e,c,p)=>P().ring(p,c,.3,.3,-.8)},
  TITAN:{b:3,i:.5,id:mote(1.7,.5,-.3,.03,1.6,{c:[.35,.5,.2],dr:.5})},
  BULWARK:{b:2},
  ATLAS:{b:2,i:1,id:mote(1.9,.5,.06,.018,1.3,{a:1.3})},
  QUAKE:{b:3,st:(e,c,p)=>{for(let i=0;i<3;i++)add(p,[r(1.4),1+R(),r(1.4)],.026,[.4,.33,.27],.45,{g:-8,k:4,a:.9})}},
  SENTINEL:{b:1,i:.8,id:mote(1.2,.5,.05,.014,.9,{k:4,a:1.3}),st:(e,c,p)=>P().ring(p,c,.06,.3,.7)}};
 return{T,
  /* called for every hero in sight, once a frame */
  tick(e,v,sp,dt,far){const h=e.hero;if(!h||Save.d.set.motion||far>26)return;const t=T[h.id],c=e.col,big=e.sz>1.05;if(!v.hx)v.hx={s:0,a:0,vy:0};const x=v.hx;
   if(!e.alive){x.a=1;return}const k=P().scale*(far>12?.5:1);
   /* the landing */if(x.a>.28&&e.ground&&x.vy<-4){const q=Math.min(1,-x.vy/14)*(big?1.5:1);for(let i=Math.ceil(7*q*k);i--;){const a=R()*TAU;add([e.pos[0]+cos(a)*.2,e.pos[1]+.06,e.pos[2]+sin(a)*.2],[cos(a)*2.2*q,.35,sin(a)*2.2*q],.14*q+.05,DUST,.5,{k:3,a:.3,gr:.4,dr:3})}if(q>.5)P().ring([e.pos[0],e.pos[1]+.07,e.pos[2]],c,.2,.28,2.4*q)}
   if(e.ground)x.a=0;else x.a+=dt;x.vy=e.ground?0:e.vel[1];
   if(t&&t.id&&R()<t.i*dt*k)t.id(e,c);
   if(e.ground&&sp>4.2){const n=Math.floor(v.ph/PI);if(n!==x.s){x.s=n;const s=n&1?1:-1,y=e.yaw,p=[e.pos[0]+cos(y)*.11*s*e.sz,e.pos[1]+.05,e.pos[2]-sin(y)*.11*s*e.sz],b=t&&t.b!==undefined?t.b:1;if(R()<k+.3){for(let i=0;i<b;i++)add(p.slice(),[r(.5),.25,r(.5)],.06+.03*b,DUST,.45,{k:3,a:.2,gr:.25});if(t&&t.st)t.st(e,c,p)}}}}}})();
