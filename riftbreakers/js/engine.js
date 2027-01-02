/* RIFTBREAKERS engine: WebGL2 instanced renderer, baked light volume, shadows, bloom. No libraries. */
'use strict';
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len:a=>Math.hypot(a[0],a[1],a[2]),dist:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),
 norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],mad:(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s]};
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const angDiff=(a,b)=>{let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
const aimDir=(yaw,p)=>[Math.sin(yaw)*Math.cos(p),Math.sin(p),Math.cos(yaw)*Math.cos(p)];
function hex(h){if(typeof h!=='string')return h;const n=parseInt(h.slice(1),16),f=c=>Math.pow(c/255,2.2);return[f(n>>16&255),f(n>>8&255),f(n&255)]}
/* 3x4 affine matrices: [xaxis, yaxis, zaxis, origin] */
const M={
 id:()=>[1,0,0,0,1,0,0,0,1,0,0,0],
 mul(a,b){const r=new Array(12);for(let i=0;i<4;i++){const x=b[i*3],y=b[i*3+1],z=b[i*3+2];for(let j=0;j<3;j++)r[i*3+j]=a[j]*x+a[3+j]*y+a[6+j]*z+(i===3?a[9+j]:0)}return r},
 t:(x,y,z)=>[1,0,0,0,1,0,0,0,1,x,y,z],
 s:(x,y,z)=>[x,0,0,0,y,0,0,0,z,0,0,0],
 rx(a){const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,c,s,0,-s,c,0,0,0]},
 ry(a){const c=Math.cos(a),s=Math.sin(a);return[c,0,-s,0,1,0,s,0,c,0,0,0]},
 rz(a){const c=Math.cos(a),s=Math.sin(a);return[c,s,0,-s,c,0,0,0,1,0,0,0]},
 /* translate * Ry * Rx * Rz * scale */
 trs(x,y,z,ax,ay,az,sx,sy,sz){let m=M.id();if(ay)m=M.ry(ay);if(ax)m=M.mul(m,M.rx(ax));if(az)m=M.mul(m,M.rz(az));
  return[m[0]*sx,m[1]*sx,m[2]*sx,m[3]*sy,m[4]*sy,m[5]*sy,m[6]*sz,m[7]*sz,m[8]*sz,x,y,z]},
 pt:(m,p)=>[m[0]*p[0]+m[3]*p[1]+m[6]*p[2]+m[9],m[1]*p[0]+m[4]*p[1]+m[7]*p[2]+m[10],m[2]*p[0]+m[5]*p[1]+m[8]*p[2]+m[11]],
 dir:(m,p)=>[m[0]*p[0]+m[3]*p[1]+m[6]*p[2],m[1]*p[0]+m[4]*p[1]+m[7]*p[2],m[2]*p[0]+m[5]*p[1]+m[8]*p[2]],
 /* y axis along a->b */
 bone(a,b,w,d,hint){const y=V.sub(b,a),l=V.len(y)||1e-4,yn=V.mul(y,1/l);let h=hint||[0,0,1];let x=V.cross(yn,h);if(V.len(x)<1e-3)x=V.cross(yn,[1,0,0]);x=V.norm(x);const z=V.cross(x,yn);
  return[x[0]*w,x[1]*w,x[2]*w,y[0],y[1],y[2],z[0]*d,z[1]*d,z[2]*d,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]},
 look(eye,f,up){const r=V.norm(V.cross(f,up)),u=V.cross(r,f);return[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-V.dot(r,eye),-V.dot(u,eye),V.dot(f,eye),1]},
 persp(fov,a,n,f){const t=1/Math.tan(fov/2);return[t/a,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]},
 ortho(s,n,f){return[1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]},
 mul4(a,b){const r=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];r[i*4+j]=s}return r}
};
/* seeded random */
function RNG(s){let a=s>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- mesh library (unit size, centred) ---------- */
const Meshes=(()=>{
 const o={};
 const mk=()=>({p:[],n:[],i:[]});
 const tri=(g,a,b,c,n)=>{n=n||V.norm(V.cross(V.sub(b,a),V.sub(c,a)));const k=g.p.length/3;g.p.push(...a,...b,...c);g.n.push(...n,...n,...n);g.i.push(k,k+1,k+2)};
 const quad=(g,a,b,c,d,n)=>{tri(g,a,b,c,n);tri(g,a,c,d,n)};
 const box=mk();for(const[ax,s]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const n=[0,0,0];n[ax]=s;const u=(ax+1)%3,v=(ax+2)%3;const c=(a,b)=>{const p=[0,0,0];p[ax]=s/2;p[u]=a*s/2;p[v]=b/2;return p};quad(box,c(-1,-1),c(1,-1),c(1,1),c(-1,1),n)}o.box=box;
 /* rounded boxes: superellipsoid-ish via clamped sphere */
 const rounded=(r,seg)=>{const g=mk();const h=.5-r;for(const[ax,s]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const u=(ax+1)%3,v=(ax+2)%3;
   const st=[];for(let i=0;i<=seg;i++)st.push(-.5+r*(1-Math.cos(i/seg*Math.PI/4)/Math.cos(0)*1)*0+(-0)+r*Math.tan(i/seg*Math.PI/4)*0);
   const xs=[];for(let i=0;i<=seg;i++)xs.push(-.5+r*(i/seg));for(let i=0;i<=seg;i++)xs.push(.5-r+r*(i/seg));
   const base=g.p.length/3,N=xs.length;for(let i=0;i<N;i++)for(let j=0;j<N;j++){const p=[0,0,0];p[ax]=s/2;p[u]=xs[i]*s;p[v]=xs[j];const c=p.map(x=>clamp(x,-h,h));const d=V.norm(V.sub(p,c));g.p.push(c[0]+d[0]*r,c[1]+d[1]*r,c[2]+d[2]*r);g.n.push(...d)}
   for(let i=0;i<N-1;i++)for(let j=0;j<N-1;j++){const a=base+i*N+j;g.i.push(a,a+N,a+N+1,a,a+N+1,a+1)}}return g};
 o.bev=rounded(.07,1);o.rbox=rounded(.26,3);
 const sph=(la,lo,y0,y1)=>{const g=mk();for(let i=0;i<=la;i++){const t=lerp(y0,y1,i/la);for(let j=0;j<=lo;j++){const f=j/lo*TAU,n=[Math.sin(t)*Math.cos(f),Math.cos(t),Math.sin(t)*Math.sin(f)];g.p.push(n[0]/2,n[1]/2,n[2]/2);g.n.push(...n)}}
  for(let i=0;i<la;i++)for(let j=0;j<lo;j++){const a=i*(lo+1)+j,b=a+lo+1;g.i.push(a,a+1,b,b,a+1,b+1)}return g};
 o.sph=sph(12,18,0,Math.PI);o.dome=sph(7,18,0,Math.PI/2);
 const cyl=(n,bev,flat)=>{const g=mk();const prof=[[0,.5,0,1],[.5-bev,.5,0,1],[.5-bev,.5,.7,.7],[.5,.5-bev,.7,.7],[.5,.5-bev,1,0],[.5,-.5+bev,1,0],[.5,-.5+bev,.7,-.7],[.5-bev,-.5,.7,-.7],[.5-bev,-.5,0,-1],[0,-.5,0,-1]];
  if(flat){for(let j=0;j<n;j++){const a=j/n*TAU,b=(j+1)/n*TAU,m=(a+b)/2;for(let k=0;k<prof.length-1;k+=2){const A=prof[k],B=prof[k+1];const P=(q,t)=>[q[0]*Math.cos(t),q[1],q[0]*Math.sin(t)];const nn=V.norm([(A[2]+B[2])/2*Math.cos(m),(A[3]+B[3])/2,(A[2]+B[2])/2*Math.sin(m)]);quad(g,P(A,a),P(A,b),P(B,b),P(B,a),nn)}}return g}
  for(let k=0;k<prof.length;k++)for(let j=0;j<=n;j++){const t=j/n*TAU,[r,y,a,b]=prof[k];g.p.push(r*Math.cos(t),y,r*Math.sin(t));g.n.push(a*Math.cos(t),b,a*Math.sin(t))}
  for(let k=0;k<prof.length-1;k++)for(let j=0;j<n;j++){const a=k*(n+1)+j,b=a+n+1;g.i.push(a,a+1,b,b,a+1,b+1)}return g};
 o.cyl=cyl(20,.03);o.hexp=cyl(6,.05,true);o.oct=cyl(8,.06,true);
 {const g=mk(),R=.42,r=.08,A=28,B=8;for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const a=i/A*TAU,b=j/B*TAU;g.p.push((R+r*Math.cos(b))*Math.cos(a),r*Math.sin(b),(R+r*Math.cos(b))*Math.sin(a));g.n.push(Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a))}
  for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i*(B+1)+j,b=a+B+1;g.i.push(a,a+1,b,b,a+1,b+1)}o.tor=g}
 {const g=mk(),R=.488,r=.012,A=48,B=4;for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const a=i/A*TAU,b=j/B*TAU;g.p.push((R+r*Math.cos(b))*Math.cos(a),r*Math.sin(b),(R+r*Math.cos(b))*Math.sin(a));g.n.push(Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a))}for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i*(B+1)+j,b=a+B+1;g.i.push(a,a+1,b,b,a+1,b+1)}o.rng=g}
 {const g=mk();const T=[0,.5,0],D=[0,-.5,0],n=6;const w=[];for(let i=0;i<n;i++){const a=i/n*TAU;w.push([Math.cos(a)*.32,.12,Math.sin(a)*.32])}for(let i=0;i<n;i++){const a=w[i],b=w[(i+1)%n];tri(g,T,b,a);tri(g,D,a,b)}o.cry=g}
 {const g=mk();const a=[-.5,-.5,-.5],b=[.5,-.5,-.5],c=[.5,-.5,.5],d=[-.5,-.5,.5],e=[-.5,.5,.5],f=[.5,.5,.5];quad(g,a,b,c,d,[0,-1,0]);quad(g,d,c,f,e,[0,0,1]);quad(g,a,e,f,b);tri(g,a,d,e,[-1,0,0]);tri(g,b,f,c,[1,0,0]);o.wedge=g} /* rises toward +z */
 {const r=RNG(7),s=sph(7,10,0,Math.PI),g=mk();const off={};const P=k=>{const x=s.p[k*3],y=s.p[k*3+1],z=s.p[k*3+2],key=[x,y,z].map(v=>v.toFixed(2)).join();const q=off[key]??(off[key]=.72+r()*.42);return[x*q,y*q,z*q]};for(let i=0;i<s.i.length;i+=3){const a=P(s.i[i]),b=P(s.i[i+1]),c=P(s.i[i+2]);if(V.len(V.cross(V.sub(b,a),V.sub(c,a)))>1e-5)tri(g,a,b,c)}o.rock=g}
 {const r=RNG(11),g=mk();for(let i=0;i<130;i++){const d=V.norm([r()-.5,r()-.42,r()-.5]),R=.26+r()*.22,p=V.mul(d,R),t=V.norm(V.cross(d,[r()-.5,r(),r()-.5])),b=V.norm(V.add(V.cross(d,t),V.mul(d,.55))),l=.13+r()*.1,w=l*.42;const n=V.norm(V.add(d,[0,.35,0]));const A=V.mad(p,b,-l),B=V.mad(p,t,w),C=V.mad(p,b,l),D=V.mad(p,t,-w);quad(g,A,B,C,D,n)}o.leaf=g}
 {const r=RNG(5),g=mk();for(let i=0;i<9;i++){const a=r()*TAU,x=(r()-.5)*.7,z=(r()-.5)*.7,h=.6+r()*.4,w=.05,lx=Math.cos(a),lz=Math.sin(a),b=(r()-.5)*.5;tri(g,[x-lx*w,-.5,z-lz*w],[x+lx*w,-.5,z+lz*w],[x+lz*b,-.5+h,z+lx*b],[0,1,0])}o.grass=g}
 {const g=mk();/* curved armour plate */const A=8,B=5;for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const a=lerp(-1.1,1.1,i/A),b=lerp(.45,1.75,j/B),n=[Math.sin(b)*Math.sin(a),Math.cos(b),Math.sin(b)*Math.cos(a)];g.p.push(n[0]/2,n[1]/2,n[2]/2);g.n.push(...n)}for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i*(B+1)+j,b=a+B+1;g.i.push(a,a+1,b,b,a+1,b+1)}o.plate=g}
 /* sculpted body parts: superellipse lathe */
 const lathe=(prof,n,ex,def)=>{const g=mk();const pt=(y,rx,rz,t)=>{const c=Math.cos(t),s=Math.sin(t),k=1/Math.pow(Math.pow(Math.abs(c),ex)+Math.pow(Math.abs(s),ex),1/ex);let p=[c*k*rx,y,s*k*rz];return def?def(p):p};
  for(let i=0;i<prof.length;i++)for(let j=0;j<=n;j++){const[y,rx,rz]=prof[i];g.p.push(...pt(y,rx,rz,j/n*TAU))}
  const P=(i,j)=>{const k=(i*(n+1)+j)*3;return[g.p[k],g.p[k+1],g.p[k+2]]};for(let i=0;i<prof.length;i++)for(let j=0;j<=n;j++){const a=P(Math.max(0,i-1),j),b=P(Math.min(prof.length-1,i+1),j),c=P(i,(j+n-1)%n),d=P(i,(j+1)%n);let q=V.cross(V.sub(b,a),V.sub(d,c));if(V.len(q)<1e-7)q=[0,i?1:-1,0];q=V.norm(q);const o=P(i,j);if(V.dot(q,[o[0],(i===0?-1:i===prof.length-1?1:0)*.3,o[2]])<0)q=V.mul(q,-1);g.n.push(...q)}
  for(let i=0;i<prof.length-1;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;g.i.push(a,a+1,b,b,a+1,b+1)}return g};
 o.torso=lathe([[-.5,.001,.001],[-.5,.3,.34],[-.44,.35,.4],[-.25,.38,.43],[-.02,.46,.49],[.18,.5,.5],[.32,.48,.46],[.42,.38,.37],[.48,.24,.26],[.5,.001,.001]],22,2.9,p=>[p[0],p[1],p[2]*(p[2]>0?1.0:.92)]);
 o.limb=lathe([[-.5,.001,.001],[-.49,.26,.26],[-.44,.38,.38],[-.33,.47,.47],[-.1,.5,.5],[.15,.48,.48],[.34,.42,.42],[.45,.34,.34],[.49,.22,.22],[.5,.001,.001]],14,2.5);
 o.shin=lathe([[-.5,.001,.001],[-.5,.32,.34],[-.45,.43,.46],[-.3,.5,.5],[-.12,.49,.5],[.1,.42,.42],[.32,.35,.34],[.44,.36,.36],[.5,.3,.3],[.5,.001,.001]],14,2.8,p=>[p[0],p[1],p[2]*(p[2]>0?1.12:.95)]);
 {const pr=[];for(let i=0;i<=12;i++){const t=i/12*Math.PI,y=-Math.cos(t),r=Math.pow(Math.sin(t),.72);pr.push([y*.5,Math.max(.001,r*.5),Math.max(.001,r*.5)])}o.helm=lathe(pr,20,2.5,p=>{const k=p[1]<0?-p[1]*2:0;return[p[0]*(1-.34*Math.pow(k,1.4)),p[1],p[2]*(1-.16*k)+(p[2]>0?.06*k:0)]})}
 {const g=rounded(.3,3);for(let i=0;i<g.p.length;i+=3){const z=g.p[i+2],t=clamp(z+.1,0,.6)/.6;if(g.p[i+1]>-.2)g.p[i+1]=lerp(g.p[i+1],-.12+g.p[i+1]*.25,t);g.p[i]*=1-.12*clamp(-z*2,0,1);g.n[i+2]+=t*.4*(g.n[i+1]>0?1:0)}o.boot=g}
 /* consistent winding against normals */
 for(const k in o){const g=o[k];for(let i=0;i<g.i.length;i+=3){const[a,b,c]=[g.i[i],g.i[i+1],g.i[i+2]],q=j=>[g.p[j*3],g.p[j*3+1],g.p[j*3+2]];const f=V.cross(V.sub(q(b),q(a)),V.sub(q(c),q(a)));const n=[0,1,2].map(t=>g.n[a*3+t]+g.n[b*3+t]+g.n[c*3+t]);if(V.dot(f,n)<0){g.i[i+1]=c;g.i[i+2]=b}}}
 return o})();
const MESH_NAMES=Object.keys(Meshes);
let LATE=k=>{throw new Error('no mesh '+k)};
const STRIDE=20;
class InstList{constructor(cap=64){this.a=new Float32Array(cap*STRIDE);this.n=0}
 push(m,c,em,ro,me,ta,pa){let k=this.n*STRIDE;if(k+STRIDE>this.a.length){const b=new Float32Array(this.a.length*2);b.set(this.a);this.a=b}const a=this.a;for(let i=0;i<12;i++)a[k+i]=m[i];a[k+12]=c[0];a[k+13]=c[1];a[k+14]=c[2];a[k+15]=em;a[k+16]=ro;a[k+17]=me;a[k+18]=ta;a[k+19]=pa;this.n++}}
class Batch{constructor(){this.l={};this.sk=[];for(const k of MESH_NAMES)this.l[k]=new InstList()}
 clear(){this.rv=0;this.sk.length=0;for(const k in this.l)this.l[k].n=0}
 /* a mesh made later (weapon parts from wforge.js) gets its own short list the first time it is used */
 add(mesh,m,c,em=0,ro=.6,me=0,ta=1,pa=0){if(pa>22.5)this.rv=1;(this.l[mesh]||(this.l[mesh]=new InstList(4))).push(m,c,em,ro,me,ta,pa)}}

/* pattern ids */
const PAT={plain:0,panel:1,block:2,grass:3,window:4,hexfloor:5,water:6,crystal:7,bark:8,carved:9,holo:10,dirt:11,grate:12,leaf:13,hazard:14,tile:15,screen:16,cloudstone:17,hero:20,ally:21,enemy:22,reveal:23};

const GLSL_COMMON=`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn2(p);p=p*2.03+7.1;a*=.5;}return s;}
uniform vec3 uSunD,uSunC,uSkyT,uSkyH,uGnd;uniform float uTime;uniform int uSky;
vec3 skyLow(vec3 d){float t=clamp(d.y,0.,1.);vec3 c=mix(uSkyH,uSkyT,pow(t,.55));c=d.y<0.?mix(uSkyH,uGnd,clamp(-d.y*3.,0.,1.)):c;float s=max(dot(d,uSunD),0.);return c+uSunC*(pow(s,8.)*.08+pow(s,90.)*.5);}
/* soft boxes, as in a photo studio: only weapons see them in their reflections */
float band(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
vec3 studio(vec3 d,float ro){float w=.03+ro*.42;float s=band(d.y,.34,.62,w)*1.25+band(d.y,-.28,-.12,w)*.34+band(d.y,.86,1.3,w)*.7;s=s*(.72+.28*sin(atan(d.x,d.z)*3.+.6))+.14+.1*d.y;return(min(uSkyH,vec3(.55))*.8+uSunC*.14+.09)*s;}
`;
const SKY_GLSL=`
vec3 skyFull(vec3 d){
 vec3 c=skyLow(d);float s=max(dot(d,uSunD),0.);float az=atan(d.x,d.z);
 if(uSky==0){ // neon city night
  c+=vec3(.9)*step(.9985,h31(floor(d*260.)))*smoothstep(.1,.5,d.y)*.8;
  float mo=smoothstep(.9925,.9935,dot(d,normalize(vec3(-.5,.42,-.7))));c=mix(c,vec3(1.,.78,.62)*(.8+.25*vn3(d*22.)),mo);
  for(int l=0;l<3;l++){float fl=float(l);float k=26.+fl*22.;float x=az*k/6.2831*2.;float id=floor(x);float h=(.05+.32*pow(h21(vec2(id,fl*7.)),2.2))*(1.-fl*.22);float inx=smoothstep(.0,.03,fract(x))*smoothstep(1.,.97,fract(x));
   if(d.y<h&&d.y>-.1&&inx>.5){vec2 w=vec2(fract(x)*7.,d.y*150.);float on=step(.62,h21(floor(w)+id*13.+fl))*step(.18,fract(w.x))*step(.3,fract(w.y));vec3 wc=mix(vec3(1.,.55,.25),mix(vec3(.2,.9,1.),vec3(1.,.25,.55),h11(id+3.)),step(.6,h11(id)));vec3 b=mix(uSkyH*.35,uSkyH,.25+fl*.12);b+=wc*on*(.9-fl*.2);b+=wc*smoothstep(.006,.0,abs(d.y-h+.004))*1.5;c=mix(b,uSkyH,smoothstep(.06,-.06,d.y)*.8);}}
 }else if(uSky==1){ // jungle day
  vec2 q=d.xz/(max(d.y,.02)+.18);float n=fbm2(q*1.4+uTime*.006);float cl=smoothstep(.46,.78,n);c=mix(c,mix(vec3(.72,.8,.86),vec3(1.25,1.18,1.05),smoothstep(.45,.9,fbm2(q*1.4+.18*uSunD.xz))),cl*smoothstep(0.,.22,d.y)*.9);
  c+=uSunC*smoothstep(.9992,.9996,s)*6.;
  for(int l=0;l<3;l++){float fl=float(l);float h=.03+.17*fbm2(vec2(az*(3.+fl*2.)+fl*9.,fl))-fl*.028;if(d.y<h){vec3 m=mix(vec3(.05,.13,.1),uSkyH,.72-fl*.2);m+=.05*vn2(vec2(az*60.,d.y*90.));c=mix(m,uSkyH,smoothstep(.05,-.05,d.y)*.7);}}
 }else if(uSky==2){ // industrial smog
  float n=fbm2(vec2(az*2.4,d.y*5.)+uTime*.01);c=mix(c,uSkyH*1.35,smoothstep(.35,.85,n)*.55*smoothstep(.75,0.,d.y));
  c+=uSunC*smoothstep(.995,.9975,s)*.9;
  for(int l=0;l<2;l++){float fl=float(l);float x=az*(9.+fl*7.);float id=floor(x);float r=h21(vec2(id,fl));float w=mix(.9,.18,step(.6,r));float h=(r>.6?.2+.16*h11(id):.05+.07*r)*(1.-.3*fl);float fx=abs(fract(x)-.5)*2.;if(d.y<h&&fx<w){vec3 b=mix(vec3(.05,.055,.06),uSkyH,.38+.3*(1.-fl));float on=step(.8,h21(floor(vec2(fract(x)*14.,d.y*110.))+id));b+=vec3(1.,.5,.15)*on*.5*step(r,.6);b+=vec3(1.,.12,.05)*step(.6,r)*smoothstep(.012,.0,abs(d.y-h+.012))*(.6+.6*sin(uTime*2.+id));c=mix(b,uSkyH,smoothstep(.05,-.05,d.y)*.8);}}
 }else if(uSky==3){ // origin cosmos
  vec3 p=d*2.2;float n=vn3(p+vn3(p*2.)*1.4+uTime*.004)*.6+vn3(p*3.1)*.4;c+=vec3(.95,.5,.32)*pow(smoothstep(.45,.95,n),2.)*.8+vec3(.1,.5,.55)*pow(smoothstep(.4,1.,vn3(p*1.3+9.)),2.)*.8;
  c+=vec3(1.,.95,.85)*step(.998,h31(floor(d*240.)))*h31(floor(d*240.)+5.)*1.6;
  vec3 pc=normalize(vec3(.55,.3,-.75));float dp=dot(d,pc);vec3 u=normalize(cross(pc,vec3(.2,1,0))),v=cross(pc,u);vec2 q=vec2(dot(d,u),dot(d,v))/max(dp,.01);
  float r=length(q);if(dp>0.){if(r<.23){vec3 pn=vec3(q/.23,sqrt(max(0.,1.-dot(q,q)/.0529)));float li=clamp(dot(pn,normalize(vec3(-.7,.4,.4))),0.,1.);vec3 pcx=mix(vec3(.75,.42,.25),vec3(.95,.8,.6),.5+.5*sin(pn.y*16.+2.*vn2(pn.xy*4.)));c=pcx*(.04+li*1.1);}
   vec2 e=vec2(dot(q,vec2(.94,.34)),dot(q,vec2(-.34,.94))*4.2);float rr=length(e);float ring=smoothstep(.29,.3,rr)*smoothstep(.46,.45,rr)*(.55+.45*sin(rr*150.));if(r>.23||dot(q,vec2(-.34,.94))<0.)c=mix(c,vec3(1.,.82,.6)*.9,ring*.75);}
 }else{ // studio backdrop
  c=mix(uSkyH,uSkyT,smoothstep(-.3,.7,d.y));
 }
 return c;}
`;
const VS_INST=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 iX;layout(location=3) in vec3 iY;layout(location=4) in vec3 iZ;layout(location=5) in vec3 iT;layout(location=6) in vec4 iC;layout(location=7) in vec4 iM;
uniform mat4 uVP;uniform float uTime2;uniform float uOut;uniform vec3 uEye;
out vec3 vW,vN,vO,vON;out vec4 vC;flat out vec4 vM;out float vA;
void main(){vA=1.;float t=iM.z;vec3 p=aP;p.xz*=mix(1.,t,p.y+.5);
 vec3 sc=vec3(length(iX),length(iY),length(iZ));
 vec3 n=aN;n.y+=(1.-t)*length(aN.xz)*.5*(sc.x+sc.z)*.5/max(sc.y,.001)*sc.y/max(sc.x,.001);
 vec3 w=iX*p.x+iY*p.y+iZ*p.z+iT;
 if(iM.w>12.5&&iM.w<13.5){float s=sin(uTime2*1.7+w.x*.7+w.z*.9)*.05+sin(uTime2*3.1+w.x*2.)*.02;w.xz+=s*(p.y+.5)*min(sc.y,2.);}
 vN=normalize(iX*n.x/max(dot(iX,iX),1e-8)+iY*n.y/max(dot(iY,iY),1e-8)+iZ*n.z/max(dot(iZ,iZ),1e-8));
 if(uOut>0.){float d=distance(w,uEye);w+=vN*uOut*(.35+d*.075);}
 vW=w;vO=p*sc;if(iM.w>19.5)vO*=min(1.,.6/max(sc.x,max(sc.y,sc.z)));vON=aN;vC=iC;vM=iM;gl_Position=uVP*vec4(w,1.);}`;
/* a body: one mesh per hero, moved by up to 48 bones, two for each corner. Colours and materials come from a table of 30, so a skin costs no new mesh. */
const SKB=48,SKS=30;
const VS_SKIN=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in uvec4 aB;layout(location=3) in vec4 aW;
uniform mat4 uVP;uniform float uOut;uniform vec3 uEye;uniform vec4 uB[${SKB*3}];uniform vec4 uCol[${SKS}];uniform vec4 uMat[${SKS}];uniform vec2 uPF;
out vec3 vW,vN,vO,vON;out vec4 vC;flat out vec4 vM;out float vA;
void main(){int a=int(aB.x)*3,b=int(aB.y)*3;float k=aW.x;vec4 X=mix(uB[b],uB[a],k),Y=mix(uB[b+1],uB[a+1],k),Z=mix(uB[b+2],uB[a+2],k);vec4 p=vec4(aP,1.);vec3 w=vec3(dot(X,p),dot(Y,p),dot(Z,p));
 vN=normalize(vec3(dot(X.xyz,aN.xyz),dot(Y.xyz,aN.xyz),dot(Z.xyz,aN.xyz)));if(uOut>0.){float d=distance(w,uEye);w+=vN*uOut*(.35+d*.075);}
 vW=w;vO=aP;vON=normalize(aN.xyz)*(aN.w>.5?1.2:aN.w<-.5?.8:1.);vec4 c=uCol[int(aB.z)];vec4 m=uMat[int(aB.z)];c=mix(c,uCol[int(aB.w)],aW.z);vC=vec4(mix(c.rgb,vec3(1.,.9,.85),uPF.y),c.a+uPF.y*.6);vA=aW.y;vM=vec4(m.x,m.y,1.,uPF.x+m.z);gl_Position=uVP*vec4(w,1.);}`;
const FS_MAIN=(hq)=>`#version 300 es
precision highp float;precision highp sampler3D;precision highp sampler2DShadow;
in vec3 vW,vN,vO,vON;in vec4 vC;flat in vec4 vM;in float vA;out vec4 o;
${GLSL_COMMON}
uniform vec3 uEye;uniform sampler2DShadow uSh;uniform mat4 uSVP;uniform sampler3D uVol;uniform vec3 uVMin,uVSize;uniform vec4 uFog;uniform vec3 uFogC;uniform vec4 uLP[8];uniform vec3 uLC[8];uniform int uNL;uniform float uAmb;uniform float uWet;
float grid(vec2 p,float w){vec2 g=abs(fract(p-.5)-.5)/fwidth(p);return 1.-smoothstep(0.,1.,min(g.x,g.y)-w);}
void main(){
 vec3 N=normalize(vN),Vd=normalize(uEye-vW);if(!gl_FrontFacing)N=-N;vec3 alb=vC.rgb;float em=vC.a,ro=vM.x,me=vM.y;int pt=int(vM.w+.5),mt=int((vM.w-float(pt))*50.+.5);float cc=0.;vec3 emc=alb*em;float h=0.,bump=0.;
 vec3 an=abs(vON);vec2 uv=an.y>an.x&&an.y>an.z?vO.xz:(an.x>an.z?vO.zy:vO.xy);vec3 aw=abs(N);vec2 wu=aw.y>.6?vW.xz:(aw.x>aw.z?vW.zy:vW.xy);
 if(pt==1){vec2 q=wu*.5;vec2 id=floor(q);float r=h21(id);q.y+=step(.5,r)*.0;vec2 f=fract(q);vec2 e=min(f,1.-f);float ed=min(e.x,e.y);float seam=smoothstep(.0,.018,ed);float sub=r>.55?smoothstep(.0,.014,abs(f.y-.5)):1.;h=min(seam,sub)*.02;alb*=(.82+.3*r)*(.45+.55*min(seam,sub));float g=vn2(wu*1.7)*.6+vn2(wu*7.)*.4;ro=clamp(ro+(g-.5)*.35,.12,1.);alb*=.82+.3*g;vec2 rv=abs(e-.06);alb*=1.-.35*smoothstep(.022,.012,length(rv));bump=1.;}
 else if(pt==2){vec2 q=wu*vec2(.5,.9);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q);float r=h21(id);vec2 e=min(f,1.-f)*vec2(2.,1.1);float ed=min(e.x,e.y);float n=vn2(wu*3.)*.6+vn2(wu*13.)*.4;float m=smoothstep(.0,.07,ed+n*.03-.015);h=m*.035+n*.012;alb*=(.72+.42*r)*(.5+.5*m)*(.78+.42*n);bump=1.;}
 else if(pt==3){float n=fbm2(vW.xz*.32),n2=vn2(vW.xz*5.),n3=vn2(vW.xz*vec2(23.,17.));vec3 dirt=vec3(.17,.115,.07);alb=mix(alb,alb*vec3(1.5,1.25,.55),smoothstep(.4,.75,n));alb=mix(alb,dirt,smoothstep(.6,.74,vn2(vW.xz*.23+3.)+n2*.12));alb*=.55+.55*n2+.35*n3;h=n2*.05+n3*.03;ro=.95;bump=1.;}
 else if(pt==4){vec2 q=uv*vec2(.55,.42);vec2 id=floor(q),f=fract(q);float r=h21(id+floor(vO.x*.01));float w=step(.14,f.x)*step(f.x,.86)*step(.2,f.y)*step(f.y,.8)*step(an.y,.5);float on=step(.55,r);vec3 wc=mix(vec3(1.,.62,.3),vec3(.35,.85,.95),step(.82,r));alb*=.8+.3*vn2(uv*2.);alb=mix(alb,vec3(.02,.03,.035),w);ro=mix(ro,.12,w);me=mix(me,.0,w);emc+=w*on*wc*(.35+.6*h21(id+7.))*(.6+.4*f.y);h=(1.-w)*.05;bump=1.;}
 else if(pt==5){vec2 q=vW.xz*.62;vec2 s=vec2(1.,1.7320508);vec2 a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;vec2 id=q-g;vec2 ag=abs(g);float d=.5-max(ag.x,dot(ag,normalize(s)));float m=smoothstep(.0,.035,d);float r=h21(id);h=m*.02;alb*=(.72+.4*r)*(.4+.6*m)*(.85+.25*vn2(vW.xz*6.));ro=clamp(ro+(r-.5)*.3,.1,1.);emc+=vC.rgb*0.;bump=1.;}
 else if(pt==6){float t=uTime;float a=vn2(vW.xz*1.3+vec2(t*.7,t*.3))+.5*vn2(vW.xz*3.7-vec2(t*1.1,t*.4));h=a*.09;ro=.06;me=0.;alb*=.7+.5*a;emc+=vec3(.6,.8,.8)*smoothstep(1.22,1.42,a)*.35;bump=1.;}
 else if(pt==7){float f=pow(1.-max(dot(N,Vd),0.),2.);float n=vn3(vW*2.4+uTime*.05);alb*=.5;emc=vC.rgb*(em*(.35+.9*n)+f*1.1);ro=.08;}
 else if(pt==8){float n=vn2(vec2(uv.x*9.,uv.y*1.6))*.7+.3*vn2(uv*17.);h=n*.05;alb*=.45+.85*n;ro=.95;bump=1.;}
 else if(pt==9){vec2 q=wu*.42;vec2 id=floor(q),f=fract(q)-.5;float r=h21(id);float d=length(f);float ring=smoothstep(.02,.0,abs(d-.3))+smoothstep(.02,.0,abs(d-.18))*step(.5,r);float a=atan(f.y,f.x);ring+=smoothstep(.12,.0,abs(fract(a*(3.+floor(r*3.))/3.14159)-.5))*step(d,.3)*step(.18,d)*.6;float bd=smoothstep(.0,.03,.5-max(abs(f.x),abs(f.y)));float n=vn2(wu*4.)*.6+vn2(wu*15.)*.4;ring*=step(.5,h21(id+3.));h=bd*.02-ring*.02+n*.01;alb*=(.62+.3*r)*(.6+.4*bd)*(.75+.45*n)*(1.-.45*clamp(ring,0.,1.));emc+=uLC[0]*0.;ro=.8;bump=1.;}
 else if(pt==10){float sl=.65+.35*sin(vW.y*60.-uTime*6.);float f=pow(max(1.-abs(dot(N,Vd)),0.),1.5);emc=vC.rgb*em*(.35+f)*sl;alb*=.1;}
 else if(pt==11){float n=fbm2(vW.xz*.6),n2=vn2(vW.xz*7.);alb*=.6+.55*n+.35*n2;h=n2*.04+n*.08;ro=.92;bump=1.;}
 else if(pt==12){vec2 f=fract(uv*3.2);float m=step(.16,f.x)*step(.16,f.y);if(an.y<.6){m=0.;alb*=.55+.25*vn2(uv*4.);}alb*=mix(1.,.22,m);h=(1.-m)*.03;ro=mix(ro,.9,m);bump=1.;}
 else if(pt==13){float n=h31(floor(vW*3.));alb*=.62+.7*n;alb+=uSunC*vec3(.12,.16,.03)*pow(max(dot(-Vd,uSunD),0.),2.)*.4;ro=.7;N=normalize(mix(N,vec3(0,1,0),.35));}
 else if(pt==14){float s=step(.5,fract((uv.x+uv.y)*1.1));alb=mix(alb,vec3(.03),s);alb*=.75+.35*vn2(uv*5.);}
 else if(pt==15){vec2 q=wu*.8;vec2 id=floor(q),f=fract(q);vec2 e=min(f,1.-f);float m=smoothstep(.0,.025,min(e.x,e.y));float r=h21(id);h=m*.012;alb*=(.86+.2*r)*(.5+.5*m);ro=clamp(ro+(vn2(wu*2.)-.5)*.3,.08,1.);bump=1.;}
 else if(pt==16){vec2 q=uv*vec2(1.6,1.6);float t=floor(uTime*1.5);float bars=step(fract(q.y*3.),.55)*step(h21(vec2(floor(q.y*3.),t+floor(q.x*.4))),.75)*step(fract(q.x*2.+h11(floor(q.y*3.))),.86);float sc=.75+.25*sin(vW.y*90.);emc=vC.rgb*em*(.16+.84*bars)*sc;alb*=.05;ro=.2;}
 else if(pt==17){float n=vn2(wu*.9)*.55+vn2(wu*3.7)*.3+vn2(wu*11.)*.15;float v=smoothstep(.03,.0,abs(vn2(wu*.7+4.)-.5));alb*=.72+.5*n;alb=mix(alb,alb*.5,v*.6);h=n*.05;ro=clamp(ro+n*.2,.1,1.);bump=1.;}
 else if(pt>=20&&mt>0){vec3 p=vO*1.6667;vec2 q=an.x>an.y&&an.x>an.z?p.zy:(an.y>an.z?p.zx:p.yx);float wl=length(vON);float fw=max(fwidth(q.x),fwidth(q.y));float near=1.-smoothstep(.0015,.006,fw);float g=vn3(p*22.),g2=vn3(p*7.+3.);
  if(mt==1){float st=vn2(q*vec2(14.,420.));st=mix(.5,st,near);ro=clamp(ro+(st-.5)*.22+(g-.5)*.14,.08,1.);alb*=.86+.2*st+.1*g;float sc2=smoothstep(.965,1.,vn2(vec2(q.x*9.+q.y*40.,q.y*300.-q.x*90.)))*near;alb=mix(alb,alb*1.7+.05,sc2*.6);}
  else if(mt==2){alb*=.93+.1*g2;ro=clamp(ro+(g-.5)*.1,.06,1.);cc=1.;float sc2=smoothstep(.975,1.,vn2(vec2(q.x*16.-q.y*50.,q.y*260.+q.x*70.)))*near;alb=mix(alb,vec3(.5),sc2*.25);}
  else if(mt==3){vec2 k=vec2(q.x+q.y,q.x-q.y)*62.;vec2 f=abs(fract(k)-.5);float kn=mix(.5,smoothstep(.08,.4,min(f.x,f.y)*2.),near);alb*=.78+.4*kn;ro=clamp(ro-.05*kn,.4,1.);h=kn*.0005;bump=1.;}
  else if(mt==4){float f=1.-max(dot(N,Vd),0.);emc=vC.rgb*em*(.12+1.1*f*f);alb*=.16;ro=.05;cc=1.;}
  else if(mt==5){float f=pow(1.-max(dot(N,Vd),0.),2.);float n=vn3(p*16.+vec3(0.,0.,uTime*.12));float v=smoothstep(.46,.5,n)*smoothstep(.56,.5,n);alb*=.42;emc=vC.rgb*em*(.16+.5*n*n+f*.75+v*.5);ro=.07;cc=1.;}
  else if(mt==6){float f=max(dot(N,Vd),0.);float fl=.72+.28*sin(p.z*42.-uTime*7.)*sin(p.y*23.+uTime*3.);emc=vC.rgb*em*(.45+.55*f)*fl+vec3(em*.1*f*f*f);alb*=.2;}
  else if(mt==7){float sl=.6+.4*step(.45,fract(p.y*70.-uTime*1.2));float f=pow(max(1.-abs(dot(N,Vd)),0.),1.3);emc=vC.rgb*em*(.3+f)*sl;alb*=.08;ro=.3;}
  else if(mt==8){float f=max(dot(N,Vd),0.);vec3 tf=.5+.5*cos(6.283*(vec3(.0,.33,.62)+p.z*1.9+g2*.25+f*.55));alb=mix(alb,tf*tf*.8+.06,.62);ro=clamp(ro+(g-.5)*.12,.06,1.);}
  else if(mt==9){alb*=.9+.16*g2;ro=clamp(ro+(g-.5)*.16+smoothstep(.62,.8,g2)*.16,.05,1.);}
  else if(mt==10){float n=vn3(p*13.)*.6+vn3(p*41.)*.4;float cr=smoothstep(.03,.0,abs(vn3(p*9.+7.)-.5));alb*=.62+.7*n;emc+=vC.rgb*0.;alb*=1.-.6*cr;ro=clamp(ro+(n-.5)*.4,.1,1.);h=n*.002-cr*.002;bump=1.;}
  else if(mt==11){vec2 k=q*58.;vec2 f=fract(k);float ch=mod(floor(k.x)+floor(k.y),2.);float w=ch>.5?abs(f.x-.5):abs(f.y-.5);float tw=mix(.5,ch>.5?1.-w*1.2:.35+w*.7,near);alb*=.45+1.1*tw;ro=clamp(ro+.2-.3*tw,.15,1.);cc=.8;}
  else if(mt==12){float n=vn2(q*vec2(5.,64.)+g2*3.)*.7+vn2(q*vec2(16.,170.))*.3;alb*=.55+.8*n;ro=clamp(ro+(n-.5)*.3,.2,1.);h=n*.0012;bump=1.;}
  else if(mt==13){/* woven cloth: threads, a soft fall of folds, fuzz at the edge */vec2 k=vec2(q.x+q.y,q.x-q.y)*300.;float th=mix(.5,.5+.5*sin(k.x)*sin(k.y),near);float fo=vn3(p*vec3(9.,3.,9.))*.65+vn3(p*vec3(21.,8.,21.)+5.)*.35;alb*=.74+.2*th+.3*fo;h=fo*.010+th*.0002;bump=1.;ro=clamp(ro+.06-.1*th,.55,1.);float f=1.-max(dot(N,Vd),0.);emc+=alb*f*f*f*.34*(uSkyH+uSunC*.12);}
  else if(mt==14){/* leather: grain, creases, worn high places */float gr=vn3(p*70.)*.55+vn3(p*150.)*.45;gr=mix(.5,gr,near);float wr=vn3(p*vec3(16.,34.,16.)+3.)*.6+vn3(p*vec3(38.,60.,38.))*.4;alb*=.66+.3*gr+.2*g2+.22*wr;ro=clamp(ro+(gr-.5)*.3+(wr-.5)*.3,.3,1.);h=gr*.0008+wr*.0022;bump=1.;cc=.08;}
  else if(mt==15){/* skin */float po=mix(.5,vn3(p*210.),near);float bl=vn3(p*11.+2.);alb*=vec3(.95+.1*bl,.93+.07*bl,.93+.05*bl);ro=clamp(ro+(po-.5)*.16-.05*bl,.3,1.);h=po*.00016;bump=1.;}
  else if(mt==16){/* hair: strands along the lock, light in two bands */float st=vn2(vec2((vO.x*1.1+vO.z)*420.,vO.y*9.))*.6+vn2(vec2((vO.x-vO.z*1.1)*190.,vO.y*5.))*.4;st=mix(.5,st,1.-smoothstep(.002,.012,fw));alb*=.55+.8*st;ro=clamp(ro+(st-.5)*.3,.25,.9);h=st*.0009;bump=1.;}
  else if(mt==17){/* eye: white, iris with fibres, pupil, a wet cover */vec3 e=normalize(vON);float r=length(e.xy);float an3=atan(e.y,e.x);float fib=.7+.3*vn2(vec2(an3*9.,r*16.));vec3 wh=vec3(.72,.7,.68)*(1.-.35*smoothstep(.55,1.,r));vec3 ir=vC.rgb*fib*(.55+1.1*smoothstep(.22,.52,r));ir=mix(ir,vC.rgb*.12,smoothstep(.49,.57,r));ir=mix(vec3(.006),ir,smoothstep(.21,.25,r));float q2=smoothstep(.57,.6,r);alb=e.z>0.?mix(ir,wh,q2):wh;emc=e.z>0.?vC.rgb*em*(1.-q2)*smoothstep(.21,.3,r):vec3(0.);ro=.08;cc=1.;}
  else if(mt==18){/* under-suit: fine ribs and a hexagon weave */vec2 s=vec2(1.,1.7320508);vec2 k=q*105.;vec2 A=mod(k,s)-s*.5,B=mod(k-s*.5,s)-s*.5;vec2 gg=dot(A,A)<dot(B,B)?A:B;vec2 ag=abs(gg);float d=.5-max(ag.x,dot(ag,normalize(s)));float m=mix(.7,smoothstep(.0,.16,d),near);alb*=(.62+.45*m)*(.86+.24*g2);ro=clamp(ro+.1-.18*m,.3,1.);h=m*.0006;bump=1.;}
  else if(mt==19){/* fur, feathers, velvet */float st=vn2(vec2((vO.x+vO.z*.7)*260.,vO.y*26.))*.6+vn3(p*60.)*.4;alb*=.45+1.*st;h=st*.003;bump=1.;ro=.92;float f=1.-max(dot(N,Vd),0.);emc+=vC.rgb*f*f*.34*(uSkyH+uSunC*.18);}
  else if(mt==20){/* moss */float n=vn3(p*30.)*.5+vn3(p*85.)*.5;alb*=.35+1.25*n;alb=mix(alb,alb*vec3(1.4,1.25,.6),smoothstep(.5,.8,vn3(p*8.)));h=n*.006;bump=1.;ro=.95;}
  else if(mt==21){/* scales */vec2 k=q*vec2(46.,40.);k.x+=.5*mod(floor(k.y),2.);vec2 f=fract(k)-vec2(.5,.0);float d=length(f*vec2(1.,.9));float m=smoothstep(.62,.5,d);float r=h21(floor(k));m=mix(.75,m,near);alb*=(.5+.5*m)*(.75+.5*r);ro=clamp(ro-.1*m+.2*(r-.5),.15,1.);h=(1.-d)*.0016;bump=1.;cc=.35;}
  else if(mt==22){/* quilted padding */vec2 k=vec2(q.x+q.y,q.x-q.y)*15.;vec2 f=abs(fract(k)-.5)*2.;float e=min(1.-f.x,1.-f.y);float m=sqrt(clamp(e*1.7,0.,1.));float sti=step(.5,fract((k.x+k.y)*9.))*smoothstep(.09,.05,e)*near;alb*=(.55+.5*m)*(.9+.2*g2);alb=mix(alb,alb*1.9,sti*.5);h=m*.0045;bump=1.;ro=.8;}
  if(mt==15||mt==17){}else if(wl>1.1&&mt!=4&&mt!=5&&mt!=6&&mt!=7){float e=(.3+.5*smoothstep(.35,.7,g))*(mt==3?.3:mt>12?.22:1.);alb=mix(alb,min(alb*2.+.05,vec3(.95)),e);ro=mix(ro,ro*.65,.6);}
  else if(wl<.9)alb*=.42;}
 else if(pt>=20){vec2 q=uv*vec2(7.,6.);vec2 f=fract(q+.31);vec2 e=min(f,1.-f);float w=max(fwidth(q.x),fwidth(q.y));float ln=smoothstep(.02+w,.02,min(e.x,e.y))*(1.-smoothstep(.15,.5,w));float r=h21(floor(q+.31));float g=vn3(vO*26.);if(me>.02||ro<.6){alb*=(1.-.42*ln*step(.35,r))*(.86+.22*g);ro=clamp(ro+(g-.5)*.28,.08,1.);alb=mix(alb,alb*1.35+.02,smoothstep(.72,.9,vn3(vO*11.+4.))*.35);}else alb*=.82+.3*g;}
 float wet=0.;if(uWet>0.&&N.y>.75&&pt!=6&&pt<20){wet=uWet*smoothstep(.42,.7,vn2(vW.xz*.33+11.));ro=mix(ro,.07,wet);alb*=1.-.45*wet;h*=1.-wet;}
 ${hq?`if(bump>0.){vec3 sx=dFdx(vW),sy=dFdy(vW);vec3 r1=cross(sy,N),r2=cross(N,sx);float det=dot(sx,r1);float dx=dFdx(h),dy=dFdy(h);vec3 g=sign(det)*(dx*r1+dy*r2);float fp=max(length(sx),length(sy));float fd=1.-smoothstep(.006,.03,fp);N=normalize(abs(det)*N-g*fd*1.1);}`:''}
 vec3 L=uSunD;float nl=max(dot(N,L),0.);
 vec4 sp=uSVP*vec4(vW+normalize(vN)*.05,1.);vec3 sc=sp.xyz*.5+.5;float sh=1.;
 if(sc.x>0.&&sc.x<1.&&sc.y>0.&&sc.y<1.&&sc.z<1.){sc.z-=.0012;${hq?`sh=0.;float an2=h21(gl_FragCoord.xy)*6.283;vec2 tx=1./vec2(textureSize(uSh,0));for(int i=0;i<6;i++){float a=an2+float(i)*2.4;float r=sqrt(float(i)+.5)*.85;sh+=texture(uSh,vec3(sc.xy+vec2(cos(a),sin(a))*r*tx,sc.z));}sh/=6.;`:`sh=texture(uSh,sc);`}float ed=max(abs(sc.x-.5),abs(sc.y-.5));sh=mix(sh,1.,smoothstep(.42,.5,ed));}
 vec4 vol=texture(uVol,(vW+N*.55-uVMin)/uVSize);vec3 loc=vol.rgb*vol.rgb*6.;float ao=vol.a;ao*=ao;ao*=vA;loc*=.35+.65*vA;
 vec3 F0=mix(vec3(.04),alb,me);vec3 dif=alb*(1.-me);float a=max(ro*ro,.012);
 vec3 H=normalize(L+Vd);float nh=max(dot(N,H),0.),nv=max(dot(N,Vd),.02),vh=max(dot(Vd,H),0.);
 float a2=a*a;float dn=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*dn*dn);float k=(ro+1.)*(ro+1.)/8.;float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);vec3 F=F0+(1.-F0)*pow(max(1.-vh,0.),5.);
 vec3 col=(dif/3.1416*3.1416*.85+min(D*G,40.)*F)*uSunC*nl*sh*(.55+.45*vA);
 if(mt==15){float w=dot(N,L);float s2=mix(sh,1.,.12);vec3 sc2=vec3(smoothstep(-.42,.75,w),smoothstep(-.16,.9,w),smoothstep(-.1,.95,w))-nl;col+=dif*max(sc2,0.)*uSunC*vec3(1.,.76,.66)*.3*s2;}
 if(mt==16){vec3 T2=normalize(vec3(0.,1.,0.)-N*N.y+1e-3);float sh1=dot(normalize(T2+N*.12),H),sh2=dot(normalize(T2-N*.16),H);float k1=pow(max(sqrt(max(1.-sh1*sh1,0.)),0.),70.),k2=pow(max(sqrt(max(1.-sh2*sh2,0.)),0.),22.);col+=(k1*.16+k2*.5*alb)*uSunC*(.25+.75*nl)*sh*vA;}
 vec3 amb=mix(uGnd,mix(uSkyH,uSkyT,.6),N.y*.5+.5)*uAmb;if(mt>0)amb*=.8;col+=dif*(amb*ao+loc);
 vec3 R=reflect(-Vd,N);vec3 env=skyLow(R);if(mt>0)env+=studio(R,ro);env=mix(env,amb,smoothstep(.25,1.,ro)*(mt>0?.6:1.));vec3 Fr=F0+(max(vec3(1.-ro),F0)-F0)*pow(max(1.-nv,0.),5.)*(mt>0?.4:1.);
 col+=Fr*(env*ao*1.05+loc*(1.4-ro));
 for(int i=0;i<uNL;i++){vec3 d=uLP[i].xyz-vW;float dd=dot(d,d);float r=uLP[i].w;float at=clamp(1.-dd/(r*r),0.,1.);at=at*at/(1.+dd*.35);if(at>0.){vec3 l=normalize(d);float nd=max(dot(N,l),0.)*.8+.2;vec3 hh=normalize(l+Vd);col+=uLC[i]*at*(dif*nd+F0*pow(max(dot(N,hh),0.),mix(90.,6.,ro))*2.);}}
 if(cc>0.){float d2=nh*nh*(.0064-1.)+1.;float fc=.04+.42*pow(1.-nv,5.);col+=cc*fc*((skyLow(R)+studio(R,.08)*1.5)*ao*1.1);col+=cc*min(.0064/(3.1416*d2*d2),30.)*.05*uSunC*nl*sh;}
 if(pt>=20){float rim=pow(max(1.-nv,0.),3.)*(mt>0?.16:1.);col+=(amb*1.3+uSunC*.12)*rim*(.25+.75*max(N.y*.5+.5,0.));}
 col+=emc;
 float ds=distance(vW,uEye);float fg=1.-exp(-pow(ds*uFog.x,1.35));fg*=mix(1.,exp(-max(vW.y-uFog.y,0.)*uFog.z),.8);vec3 vd=-Vd;vec3 fc=uFogC+uSunC*pow(max(dot(vd,uSunD),0.),6.)*.12;
 col=mix(col,fc,clamp(fg,0.,uFog.w));
 o=vec4(clamp(col,0.,24.),1.);}`;
const FS_DEPTH=`#version 300 es
precision mediump float;out vec4 o;void main(){o=vec4(1);}`;
const FS_FLAT=`#version 300 es
precision highp float;in vec3 vW,vN,vO,vON;in vec4 vC;flat in vec4 vM;uniform vec3 uCA,uCE;uniform float uMode;out vec4 o;
void main(){int p=int(vM.w+.5);if(uMode<.5){if(p==21)o=vec4(uCA,1);else if(p==22||p==23)o=vec4(uCE,1);else discard;}else{if(p!=23)discard;o=vec4(uCE*(.55+.45*step(.5,fract((gl_FragCoord.x+gl_FragCoord.y)*.125))),.7);}}`;
const FS_FX=`#version 300 es
precision highp float;in vec3 vW,vN,vO,vON;in vec4 vC;flat in vec4 vM;uniform vec3 uEye;uniform float uTime2,uLo;out vec4 o;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 N=normalize(vN),V=normalize(uEye-vW);float f=pow(max(1.-abs(dot(N,V)),0.),2.);int p=int(vM.w+.5);vec3 an=abs(vON);vec2 uv=an.y>an.x&&an.y>an.z?vO.xz:(an.x>an.z?vO.zy:vO.xy);float a=1.;
 if(p==1){vec2 q=uv*1.6;vec2 s=vec2(1.,1.732);vec2 A=mod(q,s)-s*.5,B=mod(q-s*.5,s)-s*.5;vec2 g=dot(A,A)<dot(B,B)?A:B;vec2 ag=abs(g);float d=.5-max(ag.x,dot(ag,normalize(s)));a=.13+f*.9+smoothstep(.06,.0,d)*.55*(.5+.5*sin(uTime2*3.+vW.y*2.))+h21(q-g)*.06;}
 else if(p==2){a=.05+f*1.4;}
 else if(p==3){float r=length(vO.xz)*2.;a=smoothstep(.0,.03,fract(r*.5-uTime2*.5))*.0+.10+.18*step(.93,fract(r*.5-uTime2*.4));}
 else if(p==4){a=.28+.5*step(.5,fract(uv.y*4.-uTime2*2.));}
 else if(p==5){a=.35+f;}
 else if(p==6){float n=sin(vW.x*3.+uTime2*4.)*sin(vW.y*4.-uTime2*5.)*sin(vW.z*3.+uTime2*3.);a=.25+f*1.2+n*.3;}
 /* a figure of light: its dark clothes stay readable */o=vec4((vC.rgb*max(vC.a,uLo)+uLo*.25*f)*max(a,0.),1.);}`;
const VS_PART=`#version 300 es
precision highp float;layout(location=0) in vec2 aQ;layout(location=1) in vec4 iP;layout(location=2) in vec4 iA;layout(location=3) in vec4 iC;uniform mat4 uVP;uniform vec3 uEye,uR,uU;out vec2 vQ;out vec4 vC;flat out float vK;
void main(){vQ=aQ;vC=iC;vK=iA.w;vec3 w;float l=length(iA.xyz);if(l>.001){vec3 d=iA.xyz/l;vec3 s=normalize(cross(d,uEye-iP.xyz));w=iP.xyz+iA.xyz*(aQ.y*.5)+s*aQ.x*iP.w;}else w=iP.xyz+(uR*aQ.x+uU*aQ.y)*iP.w;gl_Position=uVP*vec4(w,1.);}`;
const FS_PART=`#version 300 es
precision highp float;in vec2 vQ;in vec4 vC;flat in float vK;out vec4 o;void main(){float r=length(vQ);float a;if(vK<.5){a=pow(max(1.-r,0.),2.);}else if(vK<1.5){float x=max(1.-abs(vQ.x),0.);a=pow(x,2.5)*(1.-smoothstep(.8,1.,abs(vQ.y)));a+=pow(x,14.)*1.6;}else if(vK<2.5){a=1.-smoothstep(.0,.12,abs(r-.86));}else if(vK<3.5){a=max(1.-r,0.);a=a*a*.6;}else if(vK<4.5){vec2 q=abs(vQ);a=max(0.,1.-q.x*q.y*26.-r*.9);}else{a=step(max(abs(vQ.x),abs(vQ.y)),.7);}
 if(vK>2.5&&vK<3.5)o=vec4(vC.rgb*a*vC.a,a*vC.a);else o=vec4(vC.rgb*vC.a*a,0.);}`;
const VS_FULL=`#version 300 es
precision highp float;out vec2 vU;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vU=p*.5+.5;gl_Position=vec4(p,1.,1.);}`;
const FS_SKY=`#version 300 es
precision highp float;in vec2 vU;uniform vec3 uF,uR,uU;uniform vec2 uTan;out vec4 o;${GLSL_COMMON}${SKY_GLSL}
void main(){vec2 q=vU*2.-1.;vec3 d=normalize(uF+uR*q.x*uTan.x+uU*q.y*uTan.y);o=vec4(skyFull(d),1.);}`;
const FS_DOWN=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uT;uniform vec2 uPx;uniform float uTh;out vec4 o;void main(){vec3 c=texture(uT,vU).rgb*4.;if(!(c.r>=0.&&c.r<1e5))c=vec3(0.);c+=texture(uT,vU+uPx*vec2(-1,-1)).rgb+texture(uT,vU+uPx*vec2(1,-1)).rgb+texture(uT,vU+uPx*vec2(-1,1)).rgb+texture(uT,vU+uPx*vec2(1,1)).rgb;c/=8.;if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh*2.6,l);c=min(c,vec3(9.));}o=vec4(c,1.);}`;
const FS_UP=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uT;uniform vec2 uPx;uniform float uK;out vec4 o;void main(){vec3 c=vec3(0);c+=texture(uT,vU+uPx*vec2(-1,0)).rgb*2.+texture(uT,vU+uPx*vec2(1,0)).rgb*2.+texture(uT,vU+uPx*vec2(0,-1)).rgb*2.+texture(uT,vU+uPx*vec2(0,1)).rgb*2.;c+=texture(uT,vU+uPx*vec2(-1,-1)).rgb+texture(uT,vU+uPx*vec2(1,-1)).rgb+texture(uT,vU+uPx*vec2(-1,1)).rgb+texture(uT,vU+uPx*vec2(1,1)).rgb;o=vec4(c/12.*uK,1.);}`;
const FS_POST=`#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uT,uB;uniform float uBl,uHurt,uTime,uExp,uCB,uBlind,uCloak;uniform vec3 uGrade;out vec4 o;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 c=vU-.5;float r2=dot(c,c);vec2 ca=c*(.0+uHurt*.018)*r2*4.;vec3 col;if(uHurt>.01){col.r=texture(uT,vU+ca).r;col.g=texture(uT,vU).g;col.b=texture(uT,vU-ca).b;}else col=texture(uT,vU).rgb;col+=texture(uB,vU).rgb*uBl;
 col*=uExp*uGrade;col=aces(col);col=pow(col,vec3(1./2.2));float l=dot(col,vec3(.3,.59,.11));col=mix(vec3(l),col,1.1-uCloak*.7);col=mix(col,col*col*(3.-2.*col),.22);
 col*=1.-r2*.55;col=mix(col,vec3(.75,.06,.03),clamp(uHurt*r2*2.6,0.,.75));col=mix(col,vec3(1.),uBlind);
 if(uCB>.5){mat3 m=uCB<1.5?mat3(1.,0.,0., 0.,1.,.0, 0.,0.,1.):mat3(1.);float R=col.r,G=col.g,B=col.b;if(uCB<1.5){float e=R-(.625*R+.375*G);col.g=clamp(G+.7*e,0.,1.);col.b=clamp(B+.7*e,0.,1.);}else if(uCB<2.5){float e=G-(.7*R+.3*G);col.r=clamp(R+.7*e,0.,1.);col.b=clamp(B+.7*e,0.,1.);}else{float e=B-(.43*G+.57*B);col.r=clamp(R+.7*e,0.,1.);col.g=clamp(G+.7*e,0.,1.);}}
 col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/255.;o=vec4(col,1.);}`;

class Renderer{
 constructor(canvas,q='high'){this.cv=canvas;const gl=this.gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});if(!gl)throw new Error('WebGL2 is not available');
  this.cf=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl.getExtension('OES_texture_float_linear');
  this.geo={};for(const k of MESH_NAMES)this.mesh(k);
  this.pDepth=this.prog(VS_INST,FS_DEPTH);this.pFlat=this.prog(VS_INST,FS_FLAT);this.pFx=this.prog(VS_INST,FS_FX);this.sDepth=this.prog(VS_SKIN,FS_DEPTH);this.sFlat=this.prog(VS_SKIN,FS_FLAT);this.sFx=this.prog(VS_SKIN,FS_FX);this.pPart=this.prog(VS_PART,FS_PART);this.pSky=this.prog(VS_FULL,FS_SKY);this.pDown=this.prog(VS_FULL,FS_DOWN);this.pUp=this.prog(VS_FULL,FS_UP);this.pPost=this.prog(VS_FULL,FS_POST);
  this.evao=gl.createVertexArray();
  this.dyn={};this.pbuf=gl.createBuffer();const qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  this.pvao=gl.createVertexArray();gl.bindVertexArray(this.pvao);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,this.pbuf);for(let i=0;i<3;i++){gl.enableVertexAttribArray(1+i);gl.vertexAttribPointer(1+i,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(1+i,1)}gl.bindVertexArray(null);
  this.setQuality(q);this.dummyVol=this.makeVol(1,1,1,new Uint8Array([0,0,0,235]));this.size={w:0,h:0};this.scale=1}
 /* puts a mesh on the graphics card the first time it is needed; late meshes are made by their maker (Meshes.late) and not kept in memory */
 mesh(k){if(this.geo[k])return this.geo[k];const gl=this.gl,g=Meshes[k]||LATE(k);const vb=gl.createBuffer(),nb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.p),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.n),gl.STATIC_DRAW);gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(g.i),gl.STATIC_DRAW);if(k[1]===':')delete Meshes[k];return this.geo[k]={vb,nb,ib,c:g.i.length}}
 prog(v,f){const gl=this.gl,p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h)+'\n'+s.split('\n').map((l,i)=>i+1+': '+l.slice(0,120)).slice(0,20).join('\n'));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name)}return{p,u}}
 setQuality(q){this.q=q;const gl=this.gl;const hq=q!=='low';if(this._hq!==hq){this.pMain=this.prog(VS_INST,FS_MAIN(hq));this.sMain=this.prog(VS_SKIN,FS_MAIN(hq));this._hq=hq}
  const s=q==='high'?2048:q==='medium'?1536:1024;if(this.shSize!==s){this.shSize=s;if(this.shT)gl.deleteTexture(this.shT);this.shT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.shT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,s,s);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);this.shF=this.shF||gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.shT,0);gl.drawBuffers([gl.NONE]);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  this.samples=q==='high'?4:q==='medium'?2:0;this.size={w:0,h:0}}
 makeVol(x,y,z,d){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,x,y,z,0,gl.RGBA,gl.UNSIGNED_BYTE,d);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,w,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t}
 tex(w,h){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,this.fmt,w,h);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}}
 resize(w,h){if(this.size.w===w&&this.size.h===h)return;const gl=this.gl;this.size={w,h};
  if(this.rt){for(const r of[this.rt,...this.bl]){gl.deleteTexture(r.t);gl.deleteFramebuffer(r.f)}gl.deleteRenderbuffer(this.cb);gl.deleteRenderbuffer(this.db);gl.deleteFramebuffer(this.ms)}
  this.fmt=this.cf?gl.RGBA16F:gl.RGBA8;this.rt=this.tex(w,h);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){this.cf=false;this.fmt=gl.RGBA8;this.rt=this.tex(w,h)}
  const build=s=>{this.ms=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.ms);this.cb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,this.cb);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,this.fmt,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,this.cb);this.db=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,this.db);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,this.db);return gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE};
  while(gl.getError());if(!build(this.samples)||gl.getError()){this.samples=0;build(0)}
  this.bl=[];let bw=w,bh=h;const n=this.q==='low'?3:5;for(let i=0;i<n;i++){bw=Math.max(2,bw>>1);bh=Math.max(2,bh>>1);this.bl.push(this.tex(bw,bh))}gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
 /* static world */
 upload(batch){const gl=this.gl,o={};for(const k in batch.l){const l=batch.l[k];if(!l.n)continue;const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,l.a.subarray(0,l.n*STRIDE),gl.STATIC_DRAW);o[k]={b,n:l.n,vao:this.vao(k,b)}}return o}
 free(o){if(!o)return;for(const k in o){this.gl.deleteBuffer(o[k].b);this.gl.deleteVertexArray(o[k].vao)}}
 vao(k,b){const gl=this.gl,g=this.mesh(k),v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,g.vb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,g.nb);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,b);const S=STRIDE*4;for(let i=0;i<4;i++){gl.enableVertexAttribArray(2+i);gl.vertexAttribPointer(2+i,3,gl.FLOAT,false,S,i*12);gl.vertexAttribDivisor(2+i,1)}for(let i=0;i<2;i++){gl.enableVertexAttribArray(6+i);gl.vertexAttribPointer(6+i,4,gl.FLOAT,false,S,48+i*16);gl.vertexAttribDivisor(6+i,1)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.ib);gl.bindVertexArray(null);return v}
 stream(name,batch){const gl=this.gl;const d=this.dyn[name]||(this.dyn[name]={});const out={};for(const k in batch.l){const l=batch.l[k];if(!l.n)continue;let e=d[k];if(!e||e.cap<l.n){if(e){gl.deleteBuffer(e.b);gl.deleteVertexArray(e.vao)}const b=gl.createBuffer(),cap=Math.max(l.a.length<1000?4:64,l.n*2);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,cap*STRIDE*4,gl.DYNAMIC_DRAW);e=d[k]={b,cap,vao:this.vao(k,b)}}gl.bindBuffer(gl.ARRAY_BUFFER,e.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,l.a.subarray(0,l.n*STRIDE));out[k]={n:l.n,vao:e.vao}}return out}
 drawSet(s){const gl=this.gl;for(const k in s){gl.bindVertexArray(s[k].vao);gl.drawElementsInstanced(gl.TRIANGLES,this.geo[k].c,gl.UNSIGNED_SHORT,0,s[k].n)}}
 /* a body mesh: {vb: packed corners, ib, c}. Made by HF (hforge.js) the first time somebody wears it. */
 body(k){const q=this.geo[k];if(q)return q;const gl=this.gl,g=HF.mesh(k),v=gl.createVertexArray(),b=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,g.v,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.BYTE,true,24,12);gl.enableVertexAttribArray(2);gl.vertexAttribIPointer(2,4,gl.UNSIGNED_BYTE,24,16);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,24,20);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,g.i,gl.STATIC_DRAW);gl.bindVertexArray(null);return this.geo[k]={vao:v,b,ib,c:g.i.length,a0:g.a0||0,t:g.i.BYTES_PER_ELEMENT===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT}}
 dropBody(k){const g=this.geo[k];if(!g)return;const gl=this.gl;gl.deleteBuffer(g.b);gl.deleteBuffer(g.ib);gl.deleteVertexArray(g.vao);delete this.geo[k]}
 /* draws bodies with the program in use. Each: {m mesh, B bones, C colours, M materials, pt pattern, fl flash} */
 drawSkin(l,u){const gl=this.gl;for(const s of l){const g=this.body(s.m);gl.bindVertexArray(g.vao);gl.uniform4fv(u.uB,s.B);if(u.uCol)gl.uniform4fv(u.uCol,s.C);if(u.uMat)gl.uniform4fv(u.uMat,s.M);if(u.uPF)gl.uniform2f(u.uPF,s.pt,s.fl||0);if(s.arm)gl.drawElements(gl.TRIANGLES,g.c-g.a0,g.t,g.a0*(g.t===gl.UNSIGNED_INT?4:2));else gl.drawElements(gl.TRIANGLES,g.c,g.t,0)}}
 envU(p,e,t){const gl=this.gl,u=p.u;gl.uniform3fv(u.uSunD,e.sunD);gl.uniform3fv(u.uSunC,e.sunC);gl.uniform3fv(u.uSkyT,e.skyT);gl.uniform3fv(u.uSkyH,e.skyH);gl.uniform3fv(u.uGnd,e.gnd);gl.uniform1f(u.uTime,t);gl.uniform1i(u.uSky,e.sky)}
 /* s:{env,world,dyn,vm,fx,parts,np,cam:{pos,f,up,fov},lights,time,post,vol,shadowR,outA,outE} */
 render(s,outFb=null,ow=this.cv.width,oh=this.cv.height){const gl=this.gl,W=this.size.w,H=this.size.h,e=s.env,c=s.cam;
  const dyn=s.dyn?this.stream('dyn',s.dyn):{},fx=s.fx?this.stream('fx',s.fx):{},vm=s.vm?this.stream('vm',s.vm):null,SD=s.dyn?s.dyn.sk:[],SF=s.fx?s.fx.sk:[],SV=s.vm?s.vm.sk:[];
  /* shadow */
  const R=s.shadowR||34,ct=V.mad(c.pos,[c.f[0],0,c.f[2]],R*.55);const f=V.mul(e.sunD,-1);const up=Math.abs(f[1])>.95?[1,0,0]:[0,1,0];const r=V.norm(V.cross(f,up)),u2=V.cross(r,f);const tx=R*2/this.shSize;const a=Math.round(V.dot(ct,r)/tx)*tx,b=Math.round(V.dot(ct,u2)/tx)*tx,d0=V.dot(ct,f);const cs=[0,1,2].map(i=>r[i]*a+u2[i]*b+f[i]*d0);
  const sv=M.look(V.mad(cs,f,-90),f,up),svp=M.mul4(M.ortho(R,1,190),sv);
  gl.bindFramebuffer(gl.FRAMEBUFFER,this.shF);gl.viewport(0,0,this.shSize,this.shSize);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.CULL_FACE);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);
  gl.useProgram(this.pDepth.p);gl.uniformMatrix4fv(this.pDepth.u.uVP,false,svp);gl.uniform1f(this.pDepth.u.uTime2,s.time);gl.uniform1f(this.pDepth.u.uOut,0);if(s.world)this.drawSet(s.world);if(this.q==='low'){const d={};for(const k in dyn)if(k[1]!==':')d[k]=dyn[k];this.drawSet(d)}else this.drawSet(dyn);if(SD.length){const q=this.sDepth;gl.useProgram(q.p);gl.uniformMatrix4fv(q.u.uVP,false,svp);gl.uniform1f(q.u.uOut,0);this.drawSkin(SD,q.u)}gl.disable(gl.POLYGON_OFFSET_FILL);
  /* main */
  const asp=ow/oh,pr=M.persp(c.fov,asp,.08,420),vw=M.look(c.pos,c.f,c.up||[0,1,0]),vp=M.mul4(pr,vw);this.vp=vp;this.view=vw;const rt=V.norm(V.cross(c.f,c.up||[0,1,0])),cu=V.cross(rt,c.f);
  gl.bindFramebuffer(gl.FRAMEBUFFER,this.ms);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const setMain=(vpm,p=this.pMain)=>{gl.useProgram(p.p);this.envU(p,e,s.time);gl.uniformMatrix4fv(p.u.uVP,false,vpm);gl.uniform1f(p.u.uTime2,s.time);gl.uniform1f(p.u.uOut,0);gl.uniform3fv(p.u.uEye,c.pos);gl.uniformMatrix4fv(p.u.uSVP,false,svp);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.shT);gl.uniform1i(p.u.uSh,0);gl.activeTexture(gl.TEXTURE1);const v=s.vol||{t:this.dummyVol,min:[-500,-500,-500],size:[1000,1000,1000]};gl.bindTexture(gl.TEXTURE_3D,v.t);gl.uniform1i(p.u.uVol,1);gl.uniform3fv(p.u.uVMin,v.min);gl.uniform3fv(p.u.uVSize,v.size);gl.uniform4fv(p.u.uFog,e.fog);gl.uniform3fv(p.u.uFogC,e.fogC);gl.uniform1f(p.u.uAmb,e.amb);gl.uniform1f(p.u.uWet,e.wet||0);
   const L=(s.lights||[]).slice(0,8);gl.uniform1i(p.u.uNL,L.length);if(L.length){gl.uniform4fv(p.u.uLP,L.flatMap(l=>[l.p[0],l.p[1],l.p[2],l.r]));gl.uniform3fv(p.u.uLC,L.flatMap(l=>l.c))}};
  const p=this.pMain;setMain(vp);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
  const thin={};if(s.world){const w={};for(const k in s.world)(k==='leaf'||k==='grass'||k==='plate'?thin:w)[k]=s.world[k];this.drawSet(w)}gl.disable(gl.CULL_FACE);this.drawSet(thin);/* only when somebody is revealed: otherwise this pass would draw nothing and cost as much as the rest */if(s.outE&&s.dyn&&s.dyn.rv){const q=this.pFlat;gl.useProgram(q.p);gl.uniformMatrix4fv(q.u.uVP,false,vp);gl.uniform1f(q.u.uTime2,s.time);gl.uniform3fv(q.u.uEye,c.pos);gl.uniform3fv(q.u.uCA,s.outA);gl.uniform3fv(q.u.uCE,s.outE);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.uniform1f(q.u.uOut,0);gl.uniform1f(q.u.uMode,1);gl.depthFunc(gl.GREATER);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);this.drawSet(dyn);if(SD.length){const w=this.sFlat;gl.useProgram(w.p);gl.uniformMatrix4fv(w.u.uVP,false,vp);gl.uniform3fv(w.u.uEye,c.pos);gl.uniform3fv(w.u.uCA,s.outA);gl.uniform3fv(w.u.uCE,s.outE);gl.uniform1f(w.u.uOut,0);gl.uniform1f(w.u.uMode,1);this.drawSkin(SD.filter(x=>x.pt>22.5),w.u)}gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.useProgram(p.p)}gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);this.drawSet(dyn);if(SD.length){setMain(vp,this.sMain);this.drawSkin(SD,this.sMain.u)}gl.disable(gl.CULL_FACE);
  /* sky */
  gl.useProgram(this.pSky.p);this.envU(this.pSky,e,s.time);gl.uniform3fv(this.pSky.u.uF,c.f);gl.uniform3fv(this.pSky.u.uR,rt);gl.uniform3fv(this.pSky.u.uU,cu);const th=Math.tan(c.fov/2);gl.uniform2f(this.pSky.u.uTan,th*asp,th);gl.bindVertexArray(this.evao);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);
  /* outlines */
  if(s.outE){const q=this.pFlat;gl.useProgram(q.p);gl.uniformMatrix4fv(q.u.uVP,false,vp);gl.uniform1f(q.u.uTime2,s.time);gl.uniform3fv(q.u.uEye,c.pos);gl.uniform3fv(q.u.uCA,s.outA);gl.uniform3fv(q.u.uCE,s.outE);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.uniform1f(q.u.uOut,.022);gl.uniform1f(q.u.uMode,0);this.drawSet(dyn);if(SD.length){const w=this.sFlat;gl.useProgram(w.p);gl.uniformMatrix4fv(w.u.uVP,false,vp);gl.uniform3fv(w.u.uEye,c.pos);gl.uniform3fv(w.u.uCA,s.outA);gl.uniform3fv(w.u.uCE,s.outE);gl.uniform1f(w.u.uOut,.022);gl.uniform1f(w.u.uMode,0);this.drawSkin(SD.filter(x=>x.pt>20.5),w.u)}gl.cullFace(gl.BACK)}
  /* fx */
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.disable(gl.CULL_FACE);
  {const q=this.pFx;gl.useProgram(q.p);gl.uniformMatrix4fv(q.u.uVP,false,vp);gl.uniform1f(q.u.uTime2,s.time);gl.uniform1f(q.u.uOut,0);gl.uniform3fv(q.u.uEye,c.pos);this.drawSet(fx);if(SF.length){const w=this.sFx;gl.useProgram(w.p);gl.uniform1f(w.u.uLo,.16);gl.uniformMatrix4fv(w.u.uVP,false,vp);gl.uniform1f(w.u.uTime2,s.time);gl.uniform1f(w.u.uOut,0);gl.uniform3fv(w.u.uEye,c.pos);this.drawSkin(SF,w.u)}}
  if(s.np){const q=this.pPart;gl.useProgram(q.p);gl.uniformMatrix4fv(q.u.uVP,false,vp);gl.uniform3fv(q.u.uEye,c.pos);gl.uniform3fv(q.u.uR,rt);gl.uniform3fv(q.u.uU,cu);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindBuffer(gl.ARRAY_BUFFER,this.pbuf);gl.bufferData(gl.ARRAY_BUFFER,s.parts.subarray(0,s.np*12),gl.DYNAMIC_DRAW);gl.bindVertexArray(this.pvao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,s.np)}
  gl.disable(gl.BLEND);gl.depthMask(true);
  /* view model */
  if(vm){gl.clear(gl.DEPTH_BUFFER_BIT);const vp2=M.mul4(M.persp(s.vmFov||.95,asp,.02,20),vw);setMain(vp2);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);this.drawSet(vm);if(SV.length){setMain(vp2,this.sMain);this.drawSkin(SV,this.sMain.u)}gl.disable(gl.CULL_FACE)}
  /* resolve */
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.rt.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(this.evao);gl.activeTexture(gl.TEXTURE0);
  const D=this.pDown;gl.useProgram(D.p);gl.uniform1i(D.u.uT,0);let src=this.rt;this.bl.forEach((t,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.viewport(0,0,t.w,t.h);gl.bindTexture(gl.TEXTURE_2D,src.t);gl.uniform2f(D.u.uPx,1/src.w,1/src.h);gl.uniform1f(D.u.uTh,i===0?(this.cf?1.05:.8):0);gl.drawArrays(gl.TRIANGLES,0,3);src=t});
  const U=this.pUp;gl.useProgram(U.p);gl.uniform1i(U.u.uT,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=this.bl.length-1;i>0;i--){const t=this.bl[i-1],q=this.bl[i];gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.viewport(0,0,t.w,t.h);gl.bindTexture(gl.TEXTURE_2D,q.t);gl.uniform2f(U.u.uPx,1/q.w,1/q.h);gl.uniform1f(U.u.uK,.85);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
  const o=s.post||{},P=this.pPost;gl.bindFramebuffer(gl.FRAMEBUFFER,outFb);gl.viewport(0,0,ow,oh);gl.useProgram(P.p);gl.bindTexture(gl.TEXTURE_2D,this.rt.t);gl.uniform1i(P.u.uT,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.bl[0].t);gl.uniform1i(P.u.uB,1);gl.uniform1f(P.u.uBl,o.bloom??.3);gl.uniform1f(P.u.uHurt,o.hurt||0);gl.uniform1f(P.u.uExp,e.exp||1);gl.uniform1f(P.u.uCB,o.cb||0);gl.uniform1f(P.u.uBlind,o.blind||0);gl.uniform1f(P.u.uCloak,o.cloak||0);gl.uniform3fv(P.u.uGrade,e.grade||[1,1,1]);gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE0);gl.bindVertexArray(null)}
 /* render a small picture to a 2D canvas */
 snapshot(s,w,h){const ow=this.size.w,oh=this.size.h;const gl=this.gl;if(!this.snap||this.snap.w!==w||this.snap.h!==h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);this.snap={t,f,w,h}}
  this.resize(w,h);this.render(s,this.snap.f,w,h);const px=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,this.snap.f);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h);for(let y=0;y<h;y++)im.data.set(px.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);if(ow)this.resize(ow,oh);return c}
}
/* ---------- particles ---------- */
class Particles{constructor(n=2600){this.max=n;this.p=[];this.buf=new Float32Array(n*12);this.scale=1}
 add(o){if(this.p.length>=this.max)return;o.t=0;o.l=o.l||.5;this.p.push(o)}
 burst(pos,n,c,sp,sz,l,o={}){n=Math.ceil(n*this.scale);for(let i=0;i<n;i++){const d=V.norm([Math.random()-.5,Math.random()-.5+(o.up||0),Math.random()-.5]),s=sp*(.3+Math.random()*.9);this.add({p:pos.slice(),v:V.mul(d,s),s:sz*(.5+Math.random()),c,l:l*(.5+Math.random()*.8),g:o.g??-6,k:o.k||0,a:o.a||1,st:o.st||0,gr:o.gr||0,dr:o.dr||1.5})}}
 beam(a,b,c,w,l,o={}){this.add({p:V.lerp(a,b,.5),ax:V.sub(b,a),v:[0,0,0],s:w,c,l,k:1,a:o.a||1,g:0,gr:o.gr||0,dr:0})}
 ring(p,c,s,l,gr){this.add({p:p.slice(),v:[0,0,0],s,c,l,k:2,a:1,g:0,gr,dr:0})}
 bolt(a,b,c,w,l){let p=a;const n=Math.max(3,Math.ceil(V.dist(a,b)/1.4));for(let i=1;i<=n;i++){let q=V.lerp(a,b,i/n);if(i<n)q=q.map(x=>x+(Math.random()-.5)*.7);this.beam(p,q,c,w,l,{a:1.6});p=q}}
 update(dt){const a=this.p;let j=0;for(let i=0;i<a.length;i++){const o=a[i];o.t+=dt;if(o.t<o.l){o.v[1]+=(o.g||0)*dt;const dr=Math.exp(-(o.dr||0)*dt);o.v[0]*=dr;o.v[1]*=dr;o.v[2]*=dr;o.p[0]+=o.v[0]*dt;o.p[1]+=o.v[1]*dt;o.p[2]+=o.v[2]*dt;o.s+=o.gr*dt||0;a[j++]=o}}a.length=j}
 fill(){const b=this.buf;let k=0;for(const o of this.p){const f=1-o.t/o.l;b[k]=o.p[0];b[k+1]=o.p[1];b[k+2]=o.p[2];b[k+3]=Math.max(.001,o.s*(o.gr?1:(.35+.65*f)));if(o.ax){b[k+4]=o.ax[0];b[k+5]=o.ax[1];b[k+6]=o.ax[2]}else if(o.st){b[k+4]=o.v[0]*o.st;b[k+5]=o.v[1]*o.st;b[k+6]=o.v[2]*o.st}else b[k+4]=b[k+5]=b[k+6]=0;b[k+7]=o.ax||o.st?1:o.k;b[k+8]=o.c[0];b[k+9]=o.c[1];b[k+10]=o.c[2];b[k+11]=o.a*f;k+=12}return this.p.length}}
if(typeof module!=='undefined')module.exports={V,M,clamp,lerp,TAU,angDiff,aimDir,hex,RNG,Meshes,Batch,PAT,Particles};
