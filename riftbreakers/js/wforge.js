'use strict';
/* LOST FRONTIER: RIFTBREAKERS — the weapon forge.
   Every weapon is modelled by its own recipe (arms1.js … arms5.js) out of cut profiles, turned barrels, ground blades,
   crystals and tubes. The forge joins all parts of one material into one mesh, so that a weapon with a hundred parts costs
   about as many draw calls as the old one with ten. Two levels of detail: 0 close up, 1 in other players' hands.
   +z is the muzzle, +y is up, the grip is at the origin: the same frame as before, so hands, recoil and hit tests are unchanged. */
const WREC={};
const WF=(()=>{
 const PI=Math.PI,H=PI/2;
 let L=0,T=null,gs=null,cur=null,seed=1;
 const VOID={p:[],n:[],i:[]};
 const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
 /* far away: no recesses, no name strip, one dark metal */
 const mesh=s=>L&&(s=s==='m'?'d':s==='p'?'a':s,s==='z')?VOID:cur.m[s]||(cur.m[s]={p:[],n:[],i:[]});
 const N=(a,b,c)=>V.norm(V.cross(V.sub(b,a),V.sub(c,a)));
 /* one flat polygon (convex); the normal tells which way it looks, its length says "worn edge" (1.2) or "inside" (.8) */
 const face=(s,pts,n,w=1)=>{if(!n){n=N(pts[0],pts[1],pts[2]);if(!(V.len(n)>.5))n=pts[3]?N(pts[0],pts[2],pts[3]):[0,1,0]}const g=mesh(s);let P=pts,M0=n;if(T){P=pts.map(p=>M.pt(T,p));M0=nrm(n)}const k=g.p.length/3;for(const p of P){g.p.push(p[0],p[1],p[2]);g.n.push(M0[0]*w,M0[1]*w,M0[2]*w)}const f=V.cross(V.sub(P[1],P[0]),V.sub(P[2],P[0]));let d=V.dot(f,M0);if(Math.abs(d)<1e-14&&P[3])d=V.dot(V.cross(V.sub(P[2],P[0]),V.sub(P[3],P[0])),M0);for(let i=1;i<P.length-1;i++)d<0?g.i.push(k,k+i+1,k+i):g.i.push(k,k+i,k+i+1)};
 const nrm=n=>{const m=T,X=[m[0],m[1],m[2]],Y=[m[3],m[4],m[5]],Z=[m[6],m[7],m[8]],q=(v,c)=>V.mul(v,c/Math.max(1e-9,V.dot(v,v)));return V.norm(V.add(V.add(q(X,n[0]),q(Y,n[1])),q(Z,n[2])))};
 /* smooth grid of points with normals */
 const grid=(s,A,B,pt,w=1)=>{const g=mesh(s),k=g.p.length/3;for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){let[p,n]=pt(i,j);if(T){p=M.pt(T,p);n=nrm(n)}g.p.push(...p);g.n.push(n[0]*w,n[1]*w,n[2]*w)}const q=(t,i)=>[t[i*3],t[i*3+1],t[i*3+2]];const tr=(a,b,c)=>{const pa=q(g.p,a),pb=q(g.p,b),pc=q(g.p,c),f=V.cross(V.sub(pb,pa),V.sub(pc,pa));if(V.dot(f,f)<1e-18)return;V.dot(f,V.add(V.add(q(g.n,a),q(g.n,b)),q(g.n,c)))<0?g.i.push(a,c,b):g.i.push(a,b,c)};for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=k+i*(B+1)+j,b=a+B+1;tr(a,a+1,b);tr(b,a+1,b+1)}};
 const ear=P=>{const n=P.length,ix=[...Array(n).keys()],o=[];const ar=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let g=0;while(ix.length>3&&g++<400){let ok=0;for(let i=0;i<ix.length;i++){const a=ix[(i+ix.length-1)%ix.length],b=ix[i],c=ix[(i+1)%ix.length];if(ar(P[a],P[b],P[c])<=1e-10)continue;let In=0;for(const q of ix)if(q!==a&&q!==b&&q!==c&&ar(P[a],P[b],P[q])>=-1e-10&&ar(P[b],P[c],P[q])>=-1e-10&&ar(P[c],P[a],P[q])>=-1e-10){In=1;break}if(In)continue;o.push([a,b,c]);ix.splice(i,1);ok=1;break}if(!ok)break}for(let i=1;i<ix.length-1;i++)o.push([ix[0],ix[i],ix[i+1]]);return o};
 /* ---- shapes ---- */
 /* a profile seen from the side: z,y,z,y…; w is the width, b the bevel */
 const ex=(s,f,w,o={})=>{let P=[];for(let i=0;i<f.length;i+=2)P.push([f[i],f[i+1]]);let A=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];A+=a[0]*b[1]-b[0]*a[1]}if(A<0)P.reverse();const n=P.length,x0=o.x||0,h=w/2;let b=o.b??Math.min(.007,w*.22);if(L&&b<.02)b=0;const bx=Math.min(o.bx??b,h);
  const out=i=>{const a=P[i],c=P[(i+1)%n],d=[c[1]-a[1],a[0]-c[0]],l=Math.hypot(...d)||1;return[d[0]/l,d[1]/l]};
  const In=P.map((p,i)=>{const a=out((i+n-1)%n),c=out(i),k=1+a[0]*c[0]+a[1]*c[1],m=Math.min(3,1/Math.max(.2,k));return[p[0]-(a[0]+c[0])*b*m,p[1]-(a[1]+c[1])*b*m]});
  const tr=ear(In),p3=(q,x)=>[x0+x,q[1],q[0]];
  for(const q of[-1,1])for(const t of tr)face(s,t.map(i=>p3(In[i],q*h)),[q,0,0],o.w||1);
  for(let i=0;i<n;i++){const j=(i+1)%n,d=out(i),nn=[0,d[1],d[0]];if(h-bx>1e-5)face(s,[p3(P[i],-h+bx),p3(P[j],-h+bx),p3(P[j],h-bx),p3(P[i],h-bx)],nn,o.w||1);if(b>0)for(const q of[-1,1]){const nl=Math.hypot(b,bx);face(s,[p3(P[i],q*(h-bx)),p3(P[j],q*(h-bx)),p3(In[j],q*h),p3(In[i],q*h)],[q*b/nl,d[1]*bx/nl,d[0]*bx/nl],o.w||(b<.02?1.2:1))}}};
 /* turned on a lathe around z: z,r,z,r… ; flat:1 gives facets */
 const tn=(s,f,o={})=>{const n=o.n?(L?Math.min(o.n,8):o.n):L?8:18,x=o.x||0,y=o.y||0,sx=o.sx||1,sy=o.sy||1,a0=o.a||0;const Q=[];for(let i=0;i<f.length;i+=2)Q.push([f[i],f[i+1]]);
  for(let i=0;i<Q.length-1;i++){const[z0,r0]=Q[i],[z1,r1]=Q[i+1],dz=z1-z0,dr=r1-r0,l=Math.hypot(dz,dr);if(l<1e-6)continue;let nr=dz/l,nz=-dr/l;const w=o.w||(l<.009&&dr&&dz?1.2:dz<0?.8:1);
   const P=(z,r,t)=>[x+Math.sin(t)*r*sx,y+Math.cos(t)*r*sy,z];
   if(o.flat||n<9&&!L){for(let j=0;j<n;j++){const a=a0+j/n*TAU,b=a0+(j+1)/n*TAU,m=(a+b)/2;const c=[P(z0,r0,a),P(z0,r0,b),P(z1,r1,b),P(z1,r1,a)],q=V.norm([Math.sin(m)*nr/sx,Math.cos(m)*nr/sy,nz]);face(s,r0<1e-6?[c[0],c[2],c[3]]:r1<1e-6?[c[0],c[1],c[2]]:c,q,w)}}
   else grid(s,1,n,(k,j)=>{const t=a0+j/n*TAU;return[P(k?z1:z0,k?r1:r0,t),V.norm([Math.sin(t)*nr/sx,Math.cos(t)*nr/sy,nz])]},w)}};
 /* box with cut edges */
 const bx=(s,x,y,z,X,Y,Z,o={})=>{const b=L?0:Math.min(o.b??.005,Math.min(X,Y,Z)*.3),h=[X/2,Y/2,Z/2],c=[x,y,z];const A=T;if(o.ax||o.ay||o.az){const r=M.trs(x,y,z,o.ax||0,o.ay||0,o.az||0,1,1,1);T=T?M.mul(T,r):r;c[0]=c[1]=c[2]=0}const P=(a,i,j,k)=>{const p=[i*(h[0]-(a===0?0:b)),j*(h[1]-(a===1?0:b)),k*(h[2]-(a===2?0:b))];return V.add(c,p)};
  const S=[-1,1];for(const q of S){face(s,[P(0,q,-1,-1),P(0,q,1,-1),P(0,q,1,1),P(0,q,-1,1)],[q,0,0],o.w||1);face(s,[P(1,-1,q,-1),P(1,1,q,-1),P(1,1,q,1),P(1,-1,q,1)],[0,q,0],o.w||1);face(s,[P(2,-1,-1,q),P(2,1,-1,q),P(2,1,1,q),P(2,-1,1,q)],[0,0,q],o.w||1)}
  if(b){const k=Math.SQRT1_2;for(const q of S)for(const r of S){face(s,[P(0,q,r,-1),P(0,q,r,1),P(1,q,r,1),P(1,q,r,-1)],[q*k,r*k,0],1.2);face(s,[P(0,q,-1,r),P(0,q,1,r),P(2,q,1,r),P(2,q,-1,r)],[q*k,0,r*k],1.2);face(s,[P(1,-1,q,r),P(1,1,q,r),P(2,1,q,r),P(2,-1,q,r)],[0,q*k,r*k],1.2);for(const t of S)face(s,[P(0,q,r,t),P(1,q,r,t),P(2,q,r,t)],V.norm([q,r,t]),1.2)}}T=A};
 /* ring (torus, or a flat band with sq) about z; a0..a1 for a part of it */
 const to=(s,x,y,z,R,r,o={})=>{const A=Math.max(3,Math.ceil((L?12:o.n||30)*((o.a1??TAU)-(o.a0||0))/TAU)),a0=o.a0||0,a1=o.a1??TAU,c0=a=>[Math.cos(a),Math.sin(a)];
  if(o.sq){const w=o.sq/2,Q=[[R-r,-w],[R+r,-w],[R+r,w],[R-r,w]];for(let j=0;j<A;j++){const a=lerp(a0,a1,j/A),b=lerp(a0,a1,(j+1)/A),m=c0((a+b)/2),P=(q,t)=>[x+q[0]*Math.cos(t),y+q[0]*Math.sin(t),z+q[1]];for(let k=0;k<4;k++){const p=Q[k],q=Q[(k+1)%4];const n=k===0?[0,0,-1]:k===1?[m[0],m[1],0]:k===2?[0,0,1]:[-m[0],-m[1],0];face(s,[P(p,a),P(p,b),P(q,b),P(q,a)],n,k===1?1:1)}if(a1-a0<TAU-.01&&(j===0||j===A-1)){const t=j?b:a;face(s,Q.map(q=>P(q,t)),j?[-Math.sin(t),Math.cos(t),0]:[Math.sin(t),-Math.cos(t),0])}}return}
  const B=L?5:o.m||8;grid(s,A,B,(i,j)=>{const a=lerp(a0,a1,i/A),b=j/B*TAU,c=c0(a);return[[x+(R+r*Math.cos(b))*c[0],y+(R+r*Math.cos(b))*c[1],z+r*Math.sin(b)],[Math.cos(b)*c[0],Math.cos(b)*c[1],Math.sin(b)]]})};
 const sp=(s,x,y,z,r,o={})=>{const X=o.x||1,Y=o.y||1,Z=o.z||1,A=L?6:o.n||12,B=L?8:(o.n||12)+6;grid(s,A,B,(i,j)=>{const t=i/A*(o.t||PI),f=j/B*TAU,n=[Math.sin(t)*Math.cos(f),Math.cos(t),Math.sin(t)*Math.sin(f)];return[[x+n[0]*r*X,y+n[1]*r*Y,z+n[2]*r*Z],V.norm([n[0]/X,n[1]/Y,n[2]/Z])]})};
 /* a cut crystal from p along d: length h, radius r, never quite regular */
 const cr=(s,p,d,r,h,o={})=>{const n=o.n||6,y=V.norm(d);let x=V.cross(y,Math.abs(y[1])>.9?[1,0,0]:[0,1,0]);x=V.norm(x);const z=V.cross(x,y),q=o.q??.16,W=[],U=[];const at=(a,R,l)=>V.add(p,V.add(V.mul(y,l*h),V.add(V.mul(x,Math.cos(a)*R),V.mul(z,Math.sin(a)*R*(o.fl||1)))));for(let i=0;i<n;i++){const a=i/n*TAU+(rnd()-.5)*q;W.push(at(a,r*(1-rnd()*q),(o.lo??.22)+(rnd()-.5)*q*.4));U.push(at(a,r*(o.tp??.82)*(1-rnd()*q),(o.hi??.66)+(rnd()-.5)*q*.6))}const t=V.add(p,V.add(V.mul(y,h),V.mul(x,r*(rnd()-.5)*q))),b=p,c=V.add(p,V.mul(y,h*.45)),F=f=>{let nn=N(f[0],f[1],f[2]);const m=V.mul(f.reduce((a,b)=>V.add(a,b)),1/f.length);if(V.dot(nn,V.sub(m,c))<0)nn=V.mul(nn,-1);face(s,f,nn)};for(let i=0;i<n;i++){const j=(i+1)%n;F([t,U[i],U[j]]);F([U[i],W[i],W[j]]);F([U[i],W[j],U[j]]);F([b,W[i],W[j]])}};
 /* a tube along points */
 const tu=(s,pts,r,o={})=>{let P=pts;if(o.s!==0&&pts.length>2){const q=[],m=L?2:o.s||4,g=i=>pts[clamp(i,0,pts.length-1)];for(let i=0;i<pts.length-1;i++)for(let k=0;k<m;k++){const t=k/m,a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);q.push([0,1,2].map(e=>.5*(2*b[e]+(c[e]-a[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*t*t+(3*b[e]-a[e]-3*c[e]+d[e])*t*t*t)))}q.push(pts[pts.length-1]);P=q}const B=L?5:o.n||8;let u=[1,0,0];const fr=P.map((p,i)=>{const d=V.norm(V.sub(P[Math.min(P.length-1,i+1)],P[Math.max(0,i-1)]));let v=V.sub(u,V.mul(d,V.dot(u,d)));if(V.len(v)<1e-3)v=V.cross(d,[0,1,0]);u=V.norm(v);return[u,V.cross(d,u)]});const rr=i=>o.r1===undefined?r:lerp(r,o.r1,i/(P.length-1));grid(s,P.length-1,B,(i,j)=>{const a=j/B*TAU,[x,y]=fr[i],n=V.add(V.mul(x,Math.cos(a)),V.mul(y,Math.sin(a)));return[V.add(P[i],V.mul(n,rr(i))),n]});for(const e of[0,P.length-1]){const d=V.norm(V.sub(P[e],P[e?e-1:1])),c=[];for(let j=0;j<B;j++){const a=j/B*TAU,[x,y]=fr[e];c.push(V.add(P[e],V.mul(V.add(V.mul(x,Math.cos(a)),V.mul(y,Math.sin(a))),rr(e))))}face(s,c,d)}};
 /* a ground blade: sections [edge z,y, back z,y, thickness]; f is where the ridge sits; e a glowing edge */
 const bl=(s,S,o={})=>{const f=o.f??.5,bk=o.bk??0,x0=o.x||0,R=S.map(q=>{const E=[q[0],q[1]],B=[q[2],q[3]],m=t=>[lerp(E[0],B[0],t),lerp(E[1],B[1],t)];return{E,B,Q:m(f),h:q[4]/2,e:m(o.ew||.16)}});const p=(a,x)=>[x0+x,a[1],a[0]];const quad=(sl,a,b,c,d,q,w)=>{const n=N(a,b,c);let m=V.len(n)>.5?n:N(a,c,d);if(m[0]*q<0)m=V.mul(m,-1);face(sl,[a,b,c,d],m,w)};
  for(let i=0;i<R.length-1;i++){const a=R[i],b=R[i+1];for(const q of[-1,1]){quad(s,p(a.E,0),p(b.E,0),p(b.Q,q*b.h),p(a.Q,q*a.h),q,1.05);quad(s,p(a.Q,q*a.h),p(b.Q,q*b.h),p(b.B,q*b.h*bk),p(a.B,q*a.h*bk),q,1);if(o.e){const g=.5*(o.ew||.16)/f;quad(o.e,p(a.E,q*.0012),p(b.E,q*.0012),p(b.e,q*(b.h*g*2+.0014)),p(a.e,q*(a.h*g*2+.0014)),q,1)}}if(bk)face(s,[p(a.B,-a.h*bk),p(b.B,-b.h*bk),p(b.B,b.h*bk),p(a.B,a.h*bk)],V.norm([0,a.B[1]-a.E[1],a.B[0]-a.E[0]]))}
  for(const i of[0,R.length-1]){const a=R[i],n=V.norm([0,a.E[1]-R[i?i-1:1].E[1],a.E[0]-R[i?i-1:1].E[0]]);if(V.dist([0,...a.E],[0,...a.B])>.004)face(s,[p(a.E,0),p(a.Q,a.h),p(a.B,a.h*bk),p(a.B,-a.h*bk),p(a.Q,-a.h)],n)}};
 /* ---- placing ---- */
 const at=(x,y,z,ax,ay,az,f,k=1)=>{const o=T,m=M.trs(x,y,z,ax,ay,az,k,k,k);T=T?M.mul(T,m):m;f();T=o};
 const mi=f=>{f(1);const o=T,m=[-1,0,0,0,1,0,0,0,1,0,0,0];T=T?M.mul(T,m):m;f(-1);T=o};
 /* n times around z at x,y; inside, +y points outwards */
 const ra=(n,x,y,f,a0=0)=>{for(let i=0;i<n;i++)at(x,y,0,0,0,a0+i/n*TAU,()=>f(i,n))};
 const D=f=>{if(!L)f()};
 /* a part that moves: k tells how (see pose) */
 const gp=(k,f)=>{/* far away only turning parts still move; the rest joins the body */if(L&&k.k!=='spin'&&k.k!=='orbit')return f();const o=cur;cur={k,m:{}};gs.push(cur);f();cur=o};
 /* ---- parts that many weapons use, each with its own measures ---- */
 const K={
  trig:(z=.045,y=-.03,s='t')=>{ex(s,[z-.006,y,z+.004,y,z+.008,y-.014,z+.002,y-.034,z-.003,y-.033,z+.001,y-.016],.009,{b:.002})},
  guard:(z0,z1,y0,y1,s='d',w=.014)=>{D(()=>tu(s,[[0,y0,z0],[0,y1,z0+(z1-z0)*.15],[0,y1,z0+(z1-z0)*.7],[0,y0,z1]],w*.36,{n:6}));if(L)bx(s,0,y1,(z0+z1)/2,w,.006,z1-z0)},
  rail:(z0,z1,y,w=.026,s='d')=>{bx(s,0,y,(z0+z1)/2,w*.7,.008,z1-z0,{b:.001});const n=Math.round((z1-z0)/.021);if(!L)for(let i=0;i<n;i++)bx(s,0,y+.008,z0+(i+.5)*(z1-z0)/n,w,.009,(z1-z0)/n*.56,{b:.0015});else bx(s,0,y+.008,(z0+z1)/2,w,.008,z1-z0)},
  bolt:(x,y,z,r=.006,s='m')=>D(()=>mi(()=>at(x,y,z,0,H,0,()=>{tn(s,[0,r,.003,r,.004,r*.8,.004,r*.45,.002,r*.45,.002,0],{n:6,flat:1})}))),
  slots:(n,z0,dz,y,h,x,o={})=>{for(let i=0;i<n;i++)mi(()=>at(x,y,z0+i*dz,0,0,0,()=>{ex(o.s||'z',[-.5*(o.w||.01)+(o.k||0),h/2,.5*(o.w||.01)+(o.k||0),h/2,.5*(o.w||.01)-(o.k||0),-h/2,-.5*(o.w||.01)-(o.k||0),-h/2],.004,{b:0})}))},
  /* pistol grips: 0 ergonomic, 1 skeleton, 2 angular, 3 straight column, 4 curved, 5 thumb-hole */
  grip:(k=0,o={})=>{const s=o.s||'d',w=o.w||.036,y=o.y||0,t=o.t||'t';
   if(k===0){ex(s,[-.055,.0+y,.022,.0+y,.012,-.05+y,.006,-.062+y,.0,-.085+y,-.018,-.155+y,-.07,-.15+y,-.058,-.09+y,-.062,-.04+y],w,{b:.01});D(()=>{ex('m',[-.072,-.148+y,-.018,-.154+y,-.021,-.164+y,-.075,-.158+y],w+.002,{b:.003});mi(()=>ex(s,[-.046,-.03+y,-.004,-.03+y,-.022,-.13+y,-.058,-.126+y],.006,{x:w/2,b:.002}))})}
   else if(k===1){ex(s,[-.05,y,.02,y,.0,-.08+y,-.014,-.152+y,-.028,-.152+y,-.012,-.07+y,.0,-.02+y,-.03,-.018+y,-.046,-.07+y,-.056,-.14+y,-.03,-.14+y,-.03,-.152+y,-.072,-.15+y,-.064,-.07+y],w*.9,{b:.005})}
   else if(k===2){ex(s,[-.06,y,.024,y,.014,-.038+y,.02,-.05+y,-.002,-.088+y,.002,-.1+y,-.024,-.15+y,-.082,-.14+y,-.062,-.07+y],w,{b:.007});ex(t,[-.084,-.136+y,-.022,-.147+y,-.028,-.166+y,-.07,-.162+y],w+.005,{b:.004});D(()=>{for(let i=0;i<4;i++)mi(()=>ex('m',[-.05-i*.006,-.04-i*.023+y,.002-i*.006,-.046-i*.023+y,.0-i*.006,-.054-i*.023+y,-.052-i*.006,-.048-i*.023+y],.005,{x:w/2,b:.001}))})}
   else if(k===3){ex(s,[-.046,y,.018,y,.014,-.15+y,-.044,-.15+y],w,{b:.012});D(()=>{for(let i=0;i<5;i++)bx('m',0,-.03-i*.024+y,-.015,w+.003,.006,.062,{b:.002})});bx(t,0,-.154+y,-.015,w+.004,.012,.066)}
   else if(k===4){ex(s,[-.05,y+.01,.018,y,.012,-.035+y,-.002,-.07+y,-.02,-.11+y,-.02,-.145+y,-.04,-.168+y,-.084,-.16+y,-.094,-.14+y,-.078,-.1+y,-.056,-.05+y,-.066,-.01+y],w,{b:.012});D(()=>mi(()=>at(w/2,-.08+y,-.04,0,H,0,()=>tn(t,[0,.011,.003,.009,.003,0],{n:12}))))}
   else{ex(s,[-.1,y+.01,.022,y,.008,-.06+y,-.01,-.14+y,-.07,-.148+y,-.06,-.1+y,-.05,-.05+y,-.07,-.03+y,-.1,-.03+y],w,{b:.009})}},
  /* optics: z is the middle, y the foot */
  scope:(k,z,y,l=.16,o={})=>{const g=o.g||'g',r=o.r||.022,c=y+r+.014;if(k==='tube'){tn(o.s||'d',[z-l/2,0,z-l/2,r*.96,z-l/2+.006,r*1.12,z-l*.34,r*1.1,z-l*.26,r*.78,z+l*.12,r*.78,z+l*.24,r*1.22,z+l/2,r*1.25,z+l/2+.003,r*1.1,z+l/2-.008,r*1.02],{y:c});tn(g,[z+l/2-.01,r*1.02,z+l/2-.006,r*.6,z+l/2-.004,0],{y:c});tn(g,[z-l/2-.001,r*.8,z-l/2-.002,0],{y:c,w:1});for(const q of[-.16,.1])ex('m',[z+q*l-.008,y,z+q*l+.008,y,z+q*l+.007,c+r*.4,z+q*l-.007,c+r*.4],r*1.1,{b:.003});D(()=>{at(0,c+r*.78,z-l*.06,-H,0,0,()=>tn('m',[0,r*.42,.012,r*.42,.014,r*.3,.014,0],{n:12}));mi(()=>at(r*.78,c,z-l*.06,0,H,0,()=>tn('m',[0,r*.36,.008,r*.36,.01,r*.24,.01,0],{n:12})));to('t',0,c,z+l*.4,r*1.27,.002,{n:24})})}
   else if(k==='holo'){ex(o.s||'d',[z-.045,y,z+.045,y,z+.04,y+.014,z-.04,y+.014],.034,{b:.003});mi(()=>ex(o.s||'d',[z-.006,y+.012,z+.03,y+.012,z+.024,y+.052,z+.006,y+.056],.005,{x:.017,b:.001}));ex(o.s||'d',[z+.005,y+.05,z+.026,y+.046,z+.025,y+.053,z+.006,y+.058],.039,{b:.002});ex('h',[z+.011,y+.015,z+.014,y+.015,z+.014,y+.049,z+.011,y+.049],.028,{b:0})}
   else if(k==='box'){ex(o.s||'a',[z-l/2,y+.004,z+l*.42,y+.004,z+l/2,y+.016,z+l/2,y+.04,z+l*.38,y+.05,z-l*.3,y+.05,z-l/2,y+.036],r*1.9,{b:.005});ex(g,[z+l/2-.002,y+.014,z+l/2+.002,y+.014,z+l/2+.002,y+.038,z+l/2-.002,y+.038],r*1.3,{b:0});ex('e',[z-l/2-.002,y+.014,z-l/2+.001,y+.014,z-l/2+.001,y+.032,z-l/2-.002,y+.032],r*1.1,{b:0});D(()=>{bx('m',0,y+.053,z,r*.8,.008,l*.3);K.bolt(r*.95,y+.026,z-l*.2)})}
   else if(k==='iron'){bx('m',0,y+.01,z-l/2,.02,.02,.01);mi(()=>bx('m',.006,y+.022,z-l/2,.005,.012,.01,{b:.001}));bx('m',0,y+.014,z+l/2,.006,.026,.012);bx('e',0,y+.025,z+l/2-.004,.004,.005,.008,{b:0})}},
  /* muzzles around the axis at y */
  muz:(k,z,y,r,s='m')=>{if(k==='plain')tn(s,[z-.03,r,z,r,z+.003,r*.8,z-.02,r*.66],{y});
   else if(k==='comp'){tn(s,[z-.07,r*.9,z-.064,r*1.3,z-.01,r*1.34,z,r*1.2,z,r*.7,z-.03,r*.66],{y});for(const q of[-.05,-.03])mi(()=>at(r*1.2,y,z+q,0,0,0,()=>bx('z',0,0,0,r*.36,r*1.1,.011,{b:0})))}
   else if(k==='brake'){ex(s,[z-.08,y-r*.9,z-.005,y-r*1.2,z,y-r*.9,z,y+r*.9,z-.005,y+r*1.2,z-.08,y+r*.9],r*3,{b:r*.3});for(const q of[-.06,-.034])mi(()=>bx('z',r*1.2,y,z+q,r*.8,r*1.5,.014,{b:0}));tn('z',[z+.0005,r*.75,z+.001,0],{y})}
   else if(k==='crown'){tn(s,[z-.05,r,z-.04,r*1.25,z-.02,r*1.25,z-.02,r*.7],{y});ra(4,0,y,()=>ex(s,[z-.024,r*.75,z+.012,r*.95,z+.012,r*1.15,z-.024,r*1.28],r*.5,{b:.002}))}
   else if(k==='fork'){tn(s,[z-.06,r,z-.05,r*1.3,z-.03,r*1.3,z-.03,0],{y});mi(()=>ex(s,[z-.04,y-r,z+.05,y-r*.35,z+.06,y+r*.1,z-.04,y+r],r*.5,{x:r*1.0,b:.003}))}},
  /* a small cell with a glowing window on both sides */
  cell:(x,y,z,l,h,s='e')=>mi(()=>{ex('d',[z-l/2-.006,y-h/2-.005,z+l/2+.006,y-h/2-.005,z+l/2+.006,y+h/2+.005,z-l/2-.006,y+h/2+.005],.004,{x,b:.0015});ex(s,[z-l/2,y-h/2,z+l/2,y-h/2,z+l/2,y+h/2,z-l/2,y+h/2],.005,{x:x+.001,b:0})})
 };
 const kit={ex,tn,bx,to,sp,cr,tu,bl,at,mi,ra,D,gp,K,H,PI,rnd,lod:()=>L};
 /* ---- materials: letter → shader material, roughness, metal, light of its own ---- */
 const MAT={S:[1,.3,.92],G:[1,.42,.85],P:[2,.38,.12],C:[2,.2,.02],R:[3,.78,.02],L:[4,.06,.1,.5],K:[5,.1,.05,1.25],E:[6,.3,0,1.9],H:[7,.3,0,1.5],B:[8,.24,1],A:[9,.17,1],O:[10,.5,.25],F:[11,.42,.25],W:[12,.55,.02],Z:[0,1,0],/* for bodies: textile, leather (J), skin (N), hair (I), eye (Y), under-suit (U), fur (V), moss (M), scales (X), quilt (Q) */T:[13,.86,0],J:[14,.52,.02],N:[15,.5,0],I:[16,.5,0],Y:[17,.1,0,.1],U:[18,.6,.08],V:[19,.9,0],M:[20,.95,0],X:[21,.38,.1],Q:[22,.8,0]};
 const DEF={a:'P#3a4450',b:'S#8b96a2',t:'A#b9c2cb',m:'G#3c434c',d:'R#15181d',z:'Z#030405',e:'E@',g:'L@',k:'K@',h:'H@',p:'P!'};
 const hx=s=>hex(s);
 const LODS=[{},{}];
 const build=(id,l)=>{const c=LODS[l][id];if(c)return c;const R=WREC[id];/* bare hands: nothing to draw */if(!R)return LODS[l][id]={G:[],m:{},bb:[-.05,-.05,0,.05,.05,.12],ec:[0,0,.1]};L=l;T=null;VOID.p.length=VOID.n.length=VOID.i.length=0;gs=[];cur={k:null,m:{}};gs.push(cur);seed=1;for(const q of id)seed=seed*31+q.charCodeAt(0);seed=seed%2147483646+1;R.f(kit);const out=[],bb=[9,9,9,-9,-9,-9];gs.forEach((g,i)=>{const S=[],R0=g.k&&g.k.k==='orbit'?g.k.R||.1:0;for(const s in g.m){const P=g.m[s].p;for(let j=0;j<P.length;j++){const a=j%3;bb[a]=Math.min(bb[a],P[j]-R0);bb[a+3]=Math.max(bb[a+3],P[j]+R0)}}for(const s in g.m){const n='w:'+l+':'+id+':'+i+':'+s,q=g.m[s];if(!q.i.length)continue;Meshes[n]=q.p.length/3<65000?q:(()=>{throw new Error('too many points in '+n)})();S.push([s,n,q.i.length/3])}if(S.length){if(g.k&&g.k.k==='mag'){const c=[0,0,0];let n=0;for(const s in g.m){const P=g.m[s].p;n+=P.length/3;for(let j=0;j<P.length;j++)c[j%3]+=P[j]}g.k.cm=V.mul(c,1/n)}out.push({k:g.k,S})}});
  /* the brightest part, for the close-up: the middle of the biggest energy or crystal mesh */
  let ec=null,en=0;for(const g of gs)for(const s in g.m){const k=(({...DEF,...R.m})[s]||'')[0];if(k!=='E'&&k!=='K')continue;const P=g.m[s].p;if(P.length>en){en=P.length;const c=[0,0,0];for(let j=0;j<P.length;j++)c[j%3]+=P[j];ec=V.mul(c,3/P.length)}}
  gs=cur=null;return LODS[l][id]={G:out,m:R.m||{},bb,ec:ec||[0,.04,.1]}};
 /* the graphics card keeps the mesh, memory does not: if it is asked for again, the recipe is run again */
 LATE=n=>{const[w,l,id]=n.split(':');if(w!=='w')throw new Error('no mesh '+n);delete LODS[l][id];build(id,+l);const g=Meshes[n];if(!g)throw new Error('no mesh '+n);return g};
 /* colours of one weapon for one palette: own materials, a line in the hero's colour; a finish replaces the three main ones */
 const look=(id,c,P,W)=>{const Q=P._w||(P._w={}),q=Q[id];if(q)return q;const o={},E=W.col?W.col.map(x=>x*.92+.03):P.e,ms={...DEF,...c.m};for(const s in ms){const d=ms[s],k=MAT[d[0]],r=d.slice(1);let col=r[0]==='@'?E:r[0]==='!'?P.a.map(x=>x*.6):r[0]==='#'?(d[0]==='C'||d[0]==='P'?hx(r.slice(0,7)).map(x=>x*.64):hx(r.slice(0,7))):[.5,.5,.5],em=k[3]||0;const x=r.indexOf('*');if(x>0)em*=+r.slice(x+1);if(P.fin&&s==='a'){col=P.a}else if(P.fin&&s==='b')col=P.b;else if(P.fin&&s==='t')col=P.t;else if(P.fin&&s==='p')col=P.e;o[s]=[col,em,k[1],k[2],k[0]*.02]}return Q[id]=o};
 /* ---- how the moving parts stand now ---- o:{T time, rec recoil 0..1, ch charging, rl reload 0..1, dr draw 0..1, am magazine 0..1} */
 const pose=(k,o)=>{const T=o.T||0,r=o.rec||0,rl=o.rl||0,c=o.ch?1:0,t=M.t;switch(k.k){
  /* slide or bolt: back with the shot, held back in the second half of a reload */
  case'bolt':{const h=rl>.72&&rl<.94?Math.sin((rl-.72)/.22*PI):0;return t(0,0,-(k.d||.05)*Math.max(Math.min(1,r*1.3),h))}
  /* magazine: out, gone, in */
  case'mag':{if(!rl)return null;const a=rl<.32?rl/.32:rl<.42?1:rl<.68?1-(rl-.42)/.26:0,e=a*a*(3-2*a),d=k.v||[0,-1,-.15];return t(d[0]*e*.28,d[1]*e*.28,d[2]*e*.28)}
  /* turning about an axis through c: sp at rest, sf more while firing */
  case'spin':{const a=T*(k.sp||0)+(k.sf||0)*((c?T:0)+r*.25)+rl*(k.sr||0);return about(k.c,k.a==='y'?M.ry(a):k.a==='x'?M.rx(a):M.rz(a))}
  /* a drum that moves on by one chamber with every shot, and swings out on reload */
  case'drum':{const a=r*TAU/(k.n||6),s=rl>.08&&rl<.8?Math.sin(Math.min(1,(rl-.08)*5,(.8-rl)*5)*H):0;return M.mul(t(-(k.o||0)*s,0,0),about(k.c,M.rz(a+rl*9)))}
  case'float':{const i=k.i||0;return M.mul(t(0,Math.sin(T*1.7+i*1.9)*(k.d||.008),0),about(k.c,M.mul(M.ry(T*(k.sp||0)),M.rx(Math.sin(T*.9+i)*(k.w||0)))))}
  /* opens while firing, charging or reloading: turns about x (or y, z) at c */
  case'open':{const a=(k.r||0)+(k.d||.4)*Math.max(c*.8,Math.min(1,r*1.4),rl?Math.sin(rl*PI):0)+(k.i?Math.sin(T*1.4)*k.i:0);return about(k.c,k.a==='y'?M.ry(a):k.a==='z'?M.rz(a):M.rx(a))}
  case'push':{const a=Math.max(c,Math.min(1,r*1.4)),d=k.v||[0,0,.03];return t(d[0]*a,d[1]*a,d[2]*a)}
  case'pulse':{const a=1+(k.d||.06)*Math.sin(T*(k.sp||3))+c*.12;return about(k.c,M.s(a,a,a))}
  case'orbit':{const a=T*(k.sp||1)*(1+c*1.6)+(k.p||0),R=k.R||.1;return k.a==='y'?t(Math.cos(a)*R,Math.sin(T*1.3+(k.p||0))*.01,Math.sin(a)*R):t(Math.cos(a)*R,Math.sin(a)*R,0)}}return null};
 /* the same tools for bodies (hforge.js): a group per bone, in the frame T */
 const raw={begin(l,id){L=l;T=null;gs=[];cur=null;seed=7;for(const q of id)seed=seed*31+q.charCodeAt(0)|0;seed=Math.abs(seed)%2147483646+1},/* run f with its parts in group k under frame m */on(k,m,f){const o=cur,t=T;cur={k,m:{}};gs.push(cur);T=m;f();cur=o;T=t},end(){const g=gs;gs=cur=null;T=null;return g},/* current frame */get T(){return T}};
 const about=(c,m)=>c?M.mul(M.t(c[0],c[1],c[2]),M.mul(m,M.t(-c[0],-c[1],-c[2]))):m;
 return{build,look,pose,kit,LODS,MAT,DEF,raw,/* where the magazine is now: the left hand goes there while reloading */mag(id,o){for(const g of build(id,0).G)if(g.k&&g.k.k==='mag'){const t=pose(g.k,o);return t?V.add(g.k.cm,[t[9],t[10],t[11]]):g.k.cm}return null},/* the very front of the barrel */tip(id){const b=build(id,1).bb;return[0,.042,b[5]]},clear:()=>{LODS[0]={};LODS[1]={}},tris:(id,l)=>build(id,l).G.reduce((a,g)=>a+g.S.reduce((x,s)=>x+s[2],0),0),
  /* ready before it is needed, so that the first shot does not stutter */
  warm(ids,l=1){for(const id of ids)if(WREC[id]){const c=build(id,l);if(App.R)for(const g of c.G)for(const s of g.S)App.R.mesh(s[1])}}}})();
/* where to put a weapon so that it fills a picture: turned by rx,ry,rz, as large as w × h allows, seen from d away; gives the matrix */
function fitWeapon(id,rx,ry,rz,w,h,d=1.55){const b=WF.build(id,1).bb,R=M.mul(M.rz(rz),M.mul(M.rx(rx),M.ry(ry)));let k=1,o=[0,0];const mz=M.dir(R,[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2])[2];for(let n=0;n<5;n++){const a=[9,9],c=[-9,-9];for(let i=0;i<8;i++){const q=M.dir(R,[b[i&1?3:0],b[i&2?4:1],b[i&4?5:2]]),f=d/Math.max(.3,d-(q[2]-mz)*k);for(const j of[0,1]){const v=(q[j]*k+o[j])*f;a[j]=Math.min(a[j],v);c[j]=Math.max(c[j],v)}}const q=Math.min(w/(c[0]-a[0]),h/(c[1]-a[1]));o=[o[0]-(a[0]+c[0])/2,o[1]-(a[1]+c[1])/2].map(x=>x*q);k*=q}return M.mul(M.trs(o[0],o[1],-mz*k,0,0,0,k,k,k),R)}
/* a recipe: materials by letter, then the shape */
const Arm=(id,m,f)=>{WREC[id]={m,f}};
/* draws a weapon; the same call as always */
function drawWeapon(B,W,m,P,o){if(typeof W==='string')W=WEAPONS[W];if(!WREC[W.id])return;const l=o.lod||0,c=WF.build(W.id,l),C=WF.look(W.id,c,P,W),s=o.k||1,pt=o.pt||20,rl=o.rl||0;const act=1+Math.min(1,o.rec||0)*.9+(o.ch?.5:0),am=o.am===undefined?1:.3+.7*o.am,gl=act*am*(rl?.35+.65*Math.abs(Math.cos(rl*Math.PI)):1)*(o.dr!==undefined&&o.dr<1?o.dr*(.7+.5*Math.sin(o.dr*16)):1);m=M.mul(m,M.s(s,s,s));
 for(const g of c.G){const q=g.k?WF.pose(g.k,o):null,x=q?M.mul(m,q):m;for(const[sl,n]of g.S){const k=C[sl];B.add(n,x,k[0],k[1]&&sl!=='g'?k[1]*gl:k[1],k[2],k[3],1,pt+k[4])}}}
if(typeof module!=='undefined')module.exports={WF,WREC,Arm,drawWeapon};
