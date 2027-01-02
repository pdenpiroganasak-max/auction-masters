'use strict';
/* LOST FRONTIER: RIFTBREAKERS — the body forge.
   A hero is one mesh on a skeleton of up to 48 bones. The body is a set of measured surfaces (torso, arms, legs, skull); clothes, straps and
   armour are cut out of the same surfaces and set off from them, so they follow the body instead of floating beside it. Hard parts use the tools of
   the weapon forge. Recipes: cast1.js … cast5.js, one per class. Three levels of detail: 0 close up, 1 in a match, 2 far away.
   Model space: feet at 0, +z forward, +y up, +x the hero's left. Recipes draw the left side; both() adds the mirrored right side. */
const HREC={};
const HF=(()=>{
 const K={...WF.kit.K,...WF.kit},R=WF.raw,PI=Math.PI,H=PI/2,{sin,cos,abs,min,max,pow,sqrt,floor,hypot}=Math;
 /* ---- bones ---- */
 const NB=['pel','spn','chs','nck','hed','cla','ua','fa','ha','f1','f2','tb','Rcla','Rua','Rfa','Rha','Rf1','Rf2','Rtb','tg','sh','ft','to','Rtg','Rsh','Rft','Rto','jaw','lid','bro','Rbro','eye','Reye','mou','Rmou'],BI={};NB.forEach((n,i)=>BI[n]=i);const DY=35;
 const sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},gs=(x,m,s)=>Math.exp(-(x-m)*(x-m)/(2*s*s)),mix=lerp;
 /* smooth noise for folds and bark */
 const h3=(x,y,z)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,2147483647)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
 const ns=(x,y,z)=>{const X=floor(x),Y=floor(y),Z=floor(z),u=x-X,v=y-Y,w=z-Z,a=u*u*(3-2*u),b=v*v*(3-2*v),c=w*w*(3-2*w);return mix(mix(mix(h3(X,Y,Z),h3(X+1,Y,Z),a),mix(h3(X,Y+1,Z),h3(X+1,Y+1,Z),a),b),mix(mix(h3(X,Y,Z+1),h3(X+1,Y,Z+1),a),mix(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),a),b),c)};
 /* a curve through points [x, v…], monotone between them */
 const crv=T=>{const n=T.length;return(x,k=1)=>{let i=0;while(i<n-2&&x>T[i+1][0])i++;const a=T[i],b=T[i+1],d=b[0]-a[0],t=clamp((x-a[0])/d,0,1),s=(p,q)=>(q[k]-p[k])/(q[0]-p[0]||1),m=s(a,b),pr=i?s(T[i-1],a):m,nx=i<n-2?s(b,T[i+2]):m,m0=pr*m<=0&&i?0:(pr+m)/2,m1=nx*m<=0&&i<n-2?0:(nx+m)/2,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*d*m0+(3*t2-2*t3)*b[k]+(t3-t2)*d*m1}};
 /* ---- the body in numbers ---- */
 const SHAPES={
  f:{hip:.93,hw:.088,sh:.152,yS:1.385,wa:.86,ch:.89,hp:1.04,dk:.93,ar:.8,lr:.92,nk:.8,hs:.985,bust:1,glu:1},
  m:{hip:.93,hw:.093,sh:.186,yS:1.405,wa:1.03,ch:1.1,hp:1,dk:1,ar:1,lr:1,nk:1,hs:1,bust:0,glu:.5},
  s:{hip:.94,hw:.085,sh:.163,yS:1.4,wa:.9,ch:.94,hp:.92,dk:.9,ar:.82,lr:.88,nk:.86,hs:.98,bust:0,glu:.4},
  h:{hip:.88,hw:.118,sh:.236,yS:1.4,wa:1.42,ch:1.42,hp:1.28,dk:1.38,ar:1.42,lr:1.34,nk:1.34,hs:1.02,bust:0,glu:.5},
  b:{hip:.89,hw:.113,sh:.208,yS:1.385,wa:1.3,ch:1.24,hp:1.34,dk:1.25,ar:1.24,lr:1.3,nk:1.12,hs:1.02,bust:1.1,glu:1},
  g:{hip:.84,hw:.14,sh:.292,yS:1.41,wa:1.72,ch:1.8,hp:1.55,dk:1.66,ar:1.75,lr:1.6,nk:1.6,hs:.98,bust:0,glu:.3}};
 const TP=crv([[0,.05,.045,.055],[.06,.108,.082,.09],[.145,.16,.098,.112],[.29,.148,.092,.094],[.41,.131,.086,.08],[.58,.15,.1,.092],[.76,.172,.117,.11],[.855,.166,.108,.106],[.935,.124,.076,.088],[1,.068,.054,.066]]);
 const UA=crv([[0,.047],[.1,.0585],[.3,.0555],[.55,.05],[.85,.0425],[1,.043]]),FA=crv([[0,.044],[.2,.0475],[.5,.0415],[.85,.031],[1,.0295]]),TH=crv([[0,.094],[.15,.0935],[.5,.078],[.85,.0625],[1,.06]]),SH=crv([[0,.059],[.12,.059],[.32,.0615],[.6,.05],[.85,.04],[1,.041]]);
 const body=q=>{const B={...SHAPES[q.b||'m'],...q};B.y0=B.hip-.09;B.y1=B.yS+.06;B.sp=B.y1-B.y0;B.lU=(B.hip-.072)/2;B.lL=B.lU;B.aU=B.aU||.285;B.aL=B.aL||.262;B.yK=B.yS+.045;B.yH=B.yK+.07*(B.nl||1);B.hH=.123*B.hs;B.hC=[0,B.yH+.082*B.hs,.016];B.sJ=[B.sh,B.yS-.022,-.006];B.aA=.6;
  const fw=crv([[0,B.hp],[.3,B.hp],[.43,B.wa],[.72,B.ch],[.9,B.ch],[1,B.nk]]);
  /* torso: t 0 crotch … 1 neck, a 0 front, +90° left */
  const tors=bust=>(t,a)=>{const y=B.y0+t*B.sp,f=fw(t),d=mix(1,B.dk,sst(1,.9,t))*(t>.97?B.nk/B.dk*.5+.5:1),w=TP(t,1)*f,c=cos(a),s=sin(a),df=TP(t,2)*d,db=TP(t,3)*d,e=2.35,k=1/pow(pow(abs(c),e)+pow(abs(s),e),1/e);let z=c*k*(c>0?df:db),x=s*k*w;const A=abs(a>PI?a-TAU:a);
   if(c>0){if(B.bust)z+=bust?.036*B.bust*gs(t,.735,.064)*gs(A,.5,.33):.021*B.bust*gs(t,.75,.1)*gs(A,0,.9);else{z+=.014*B.dk*gs(t,.775,.055)*gs(A,.42,.3);z-=.006*gs(A,0,.1)*gs(t,.76,.1)}z+=(B.bel||0)*gs(t,.4,.14)*gs(A,0,.9)}else{z-=.03*B.glu*gs(t,.13,.07)*gs(A,PI-.55,.4);z-=.012*B.dk*gs(t,.8,.08)*gs(A,PI-.5,.3);z+=.01*gs(A,PI,.13)*sst(.1,.35,t)*sst(1,.85,t)}
   z+=-.008+.014*sin((t-.1)*3.1)*-1+.012;return[x,y,z]};B.T=tors(1);/* the same under armour: one calm curve */B.TA=tors(0);
  /* limbs in their own frame: y runs from 0 down to -length */
  const limb=(P,len,r,f)=>(t,a)=>{const q=P(clamp(t,0,1))*r,c=cos(a),s=sin(a),g=f?f(t,a,c,s):[0,0];return[s*(q+g[0])+(g[2]||0),-t*len,c*(q+g[1])+(g[3]||0)]};
  B.UA=limb(UA,B.aU,B.ar,(t,a,c,s)=>[.004*B.ar*gs(t,.16,.14)*max(s,0),(c>0?.008*gs(t,.48,.16)*c:.006*gs(t,.4,.2)*-c)*B.ar]);
  B.FA=limb(FA,B.aL,B.ar,(t,a,c,s)=>[-.006*B.ar*sst(.5,1,t),.004*B.ar*gs(t,.22,.15)]);
  B.TG=limb(TH,B.lU,B.lr,(t,a,c,s)=>[0,(c>0?.01*gs(t,.4,.22)*c:.012*gs(t,.05,.16)*-c)*B.lr]);
  B.SH=limb(SH,B.lL,B.lr,(t,a,c,s)=>[0,(c<0?.017*gs(t,.27,.16)*-c:.003*sst(.9,.2,t))*B.lr,0,-.006*t]);
  /* the skull without a face: t 0 crown … 1 chin */
  B.HD=(t,a)=>skull(t,a,B.face||{},1).map((x,i)=>x*B.hH+B.hC[i]);return B};
 /* ---- the head ---- in units of half its height, centre at the eyes */
 const HW=crv([[-1,.2],[-.9,.345],[-.72,.515],[-.45,.645],[-.15,.73],[.1,.745],[.35,.745],[.6,.67],[.8,.5],[.93,.3],[1,0]]),HZ=crv([[-1,.66],[-.85,.79],[-.6,.8],[-.3,.79],[0,.79],[.2,.855],[.5,.81],[.75,.6],[.92,.33],[1,0]]),HK=crv([[-1,.1],[-.8,.3],[-.55,.55],[-.3,.79],[0,.94],[.3,.99],[.6,.86],[.8,.62],[.93,.36],[1,0]]);
 const skull=(t,a,F,plain)=>{const y=cos(t*PI)>.0?pow(cos(t*PI),.86):-pow(-cos(t*PI),.86),c=cos(a),s=sin(a),jw=F.jaw||1,w=HW(y)*(1+((F.w||1)-1))*(y<-.1?mix(1,jw,sst(-.1,-.75,y)):1),zf=HZ(y)*(F.d||1),zb=HK(y),e=c>0?2.25:2,k=1/pow(pow(abs(c),e)+pow(abs(s),e),1/e);let x=s*k*w,z=c*k*(c>0?zf:zb);if(y<-.55&&c>0)z+=(F.chin||0)*.1*gs(x,0,.22)*sst(-.55,-.95,y);return[x,y*(y<0?(F.ln||1):1),z]};
 /* the same with a face on it */
 const visage=(t,a,F)=>{let[x,y,z]=skull(t,a,F);if(cos(a)<=.02)return[x,y,z];const A=abs(x),f=sst(.02,.3,cos(a)),q=(v)=>{z+=v*f},es=F.es||.315,ey=F.ey||.0;
  q(-.155*gs(A,es,.15)*gs(y,ey-.005,.095));q((.05*(F.brow||1))*gs(A,es-.03,.2)*gs(y,ey+.165,.05));q(-.035*gs(A,0,.07)*gs(y,ey+.1,.07));
  const nl=(F.nl||1),nw=(F.nw||1),nt=-.335*nl,u=clamp((ey+.06-y)/(ey+.06-nt),0,1),nn=y>nt?u:sst(nt-.1*nl,nt,y);const nh=(y>nt?.055+.215*(F.nh||1)*pow(u,1.25)+(F.nb||0)*.05*gs(u,.42,.17):(.27*(F.nh||1)))*nn;q(nh*gs(A,0,mix(.042,.073*nw,u)));q(.085*gs(A,.105*nw,.042)*gs(y,nt-.02,.05));q(-.05*gs(A,.06*nw,.03)*gs(y,nt-.085,.022));
  q(.055*(F.chk||1)*gs(A,.47,.14)*gs(y,-.2,.13));q(-.03*(F.hol||1)*gs(A,.44,.11)*gs(y,-.5,.12));
  const my=F.my||-.575,mw=(F.mw||1)*.215,lf=F.lip||1,b=(F.sm||0)*A*A*2.2;const ly=y-b;q(.02*gs(A,0,.25)*gs(ly,my,.13));q(-.02*gs(A,0,.03)*gs(ly,my+.12,.05));const li=sst(mw*1.15,mw*.55,A);q(.05*lf*li*(ly>my+.03?gs(ly,my+.03,.05):gs(ly,my+.03,.022))*(1-.3*gs(A,0,.032)));q(.078*lf*li*gs(ly,my-.06,.036)*(1-.6*sst(.3,1,A/mw)));q(-.075*sst(mw*1.15,mw*.9,A)*gs(ly,my-.003,.015));q(-.025*gs(A,mw*1.12,.03)*gs(ly,my,.03));q(-.035*gs(A,0,.16)*gs(ly,my-.16,.035));
  q(.03*gs(A,.07,.07)*gs(y,-.9,.1)*(1+(F.chin||0)));if(F.old){q(-.014*F.old*gs(A-(-y-.3)*.35,.2,.02)*gs(y,-.45,.12));q(-.008*F.old*gs((y-.42)*18%1,.5,.18)*gs(A,0,.35)*gs(y,.42,.13));q(-.01*F.old*gs(A,es,.14)*gs(y,ey-.17,.018))}
  return[x,y,z]};
 /* ---- making a mesh ---- */
 let inF=0,L=0,B=null,cb=0,sd=1,Q=null,dyn=null,slots=null;
 const res=n=>L===2?max(2,Math.ceil(n*.24)):L?max(2,Math.ceil(n*.42)):n;
 const side=b=>sd<0&&BI['R'+NB[b]]!==undefined?BI['R'+NB[b]]:b,bi=b=>typeof b==='number'?b:BI[b]!==undefined?BI[b]:dyn.find(d=>d.n===b).i;
 const grp=s=>{const k=L&&s==='z'?'d':s;let g=Q.find(q=>q.s===k);if(!g)Q.push(g={s:k,p:[],n:[],w:[],b:[],t:[],i:[]});return g};
 /* a smooth sheet: pt(u,v) gives a place, wf its bones [a,b,share of a]; u runs down, v from the front to the left */
 const sheet=(s,A,Bn,pt,o={})=>{if(o.bone===undefined&&!o.wf&&!inF)throw new Error('a part without a bone: '+s);const nu=o.exact?L===2?Math.min(A,max(2,Math.ceil(A*.5))):A:res(A),nv=max(o.closed?3:1,o.exact?L===2&&Bn>6?Math.ceil(Bn*.5):Bn:res(Bn)),P=[],Tm=R.T,cl=o.closed;for(let i=0;i<=nu;i++){const r=[];for(let j=0;j<=nv;j++)r.push(pt(i/nu,j/nv,i,j));P.push(r)}const g=grp(s),k=g.p.length/3,wv=o.w||0,f=o.flip?-1:1,bn=o.bone!==undefined?side(bi(o.bone)):-1,N=[];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const a=P[max(0,i-1)][j],b=P[min(nu,i+1)][j];let c=P[i][j?j-1:cl?nv-1:0],d=P[i][j<nv?j+1:cl?1:nv],du=V.sub(b,a),dv=V.sub(d,c);let n=V.mul(V.cross(du,dv),f);if(V.dot(n,n)<1e-16){const i2=i<nu/2?min(nu,i+2):max(0,i-2),q=P[i2][j],q2=P[i2][(j+(nv>>1))%nv];n=V.sub(P[i][j],V.lerp(q,q2,.5));if(o.cap)n=o.cap}n=V.norm(n);if(o.nf)n=o.nf(n,i/nu,j/nv);N.push(n)}
  const m=Tm,wt=p=>m?M.pt(m,p):p,mir=m&&m[0]*(m[4]*m[8]-m[5]*m[7])-m[1]*(m[3]*m[8]-m[5]*m[6])+m[2]*(m[3]*m[7]-m[4]*m[6])<0;
  for(let i=0,q=0;i<=nu;i++)for(let j=0;j<=nv;j++,q++){const p=P[i][j],w=wt(p),n=m?V.norm(M.dir(m,N[q])):N[q];g.p.push(w[0],w[1],w[2]);g.n.push(n[0],n[1],n[2]);g.w.push(typeof wv==='function'?wv(i/nu,j/nv):wv);if(o.wf){const b=o.wf(p,i/nu,j/nv);g.b.push(side(b[0]),side(b[1]),b[2])}else g.b.push(bn<0?cb:bn,bn<0?cb:bn,1);const t=o.tint?o.tint(i/nu,j/nv,p):0;if(t)g.t.push(t[0],t[1]);else g.t.push(0,s)}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=k+i*(nv+1)+j,b=a+nv+1,d=(x,y,z)=>{const q=(t,e)=>t[e*3],X=[x,y,z].map(e=>[g.p[e*3],g.p[e*3+1],g.p[e*3+2]]),c=V.cross(V.sub(X[1],X[0]),V.sub(X[2],X[0]));if(V.dot(c,c)<1e-18)return;const n=[0,1,2].map(e=>g.n[x*3+e]+g.n[y*3+e]+g.n[z*3+e]);V.dot(c,n)<0?g.i.push(x,z,y):g.i.push(x,y,z)};if(o.hole&&o.hole((i+.5)/nu,(j+.5)/nv))continue;d(a,b,a+1);d(a+1,b,b+1)}};
 /* hard parts of the weapon forge, on a bone: inside, the frame is the bone's own rest frame */
 const on=(b,f)=>{const i=bi(b),j=side(i),m=i>=DY?dyn[i-DY].rest:B.rest[NB[i].replace(/^R/,'')],o=cb,t=mirM?M.mul(mirM,m):m;cb=j;inF++;R.on({b:j},t,f);inF--;cb=o};
 let mirM=null;const both=f=>{sd=1;mirM=null;f(1);sd=-1;mirM=[-1,0,0,0,1,0,0,0,1,0,0,0];f(-1);sd=1;mirM=null};
 /* in model space, but on bone b */
 const wld=(b,f)=>{const o=cb;cb=side(bi(b));inF++;R.on({b:cb},mirM,f);inF--;cb=o};
 /* f in a frame m given in model space, on bone number i (as it is, no mirror) */
 const frame=(i,m,f)=>{const o=cb;cb=i;inF++;R.on({b:i},m,f);inF--;cb=o};
 const D=f=>{if(!L)f()};
 const near=(S,t,a)=>{const e=.006,p=S(t,a),u=V.sub(S(t+e,a),S(t-e,a)),v=V.sub(S(t,a+e*3),S(t,a-e*3));return V.norm(V.cross(u,v))};
 /* numbers along an edge: one value, or several between which it runs straight */
 const ed=(q,u)=>typeof q==='function'?q(u):typeof q==='number'?q:(()=>{const n=q.length-1,x=clamp(u,0,1)*n,i=min(n-1,floor(x));return mix(q[i],q[i+1],x-i)})();
 const SG=(S,t,a)=>{/* the torso runs upwards, everything else down */return near(S,t,a)};
 /* a plate cut from surface S: a angles [from,to], t edges along the surface (numbers or lists), off distance, th thickness, bu bulge */
 const pl=(S,s,o)=>{const up=S===B.T||S===B.TA?-1:1,[a0,a1]=o.a,A0=u=>ed(o.a0??a0,u),A1=u=>ed(o.a1??a1,u),bu=o.bu||0,off=o.off??.008,th=o.th??.012,b=L?0:(o.b??.0045);const at=(u,v,h)=>{const t=mix(ed(o.t[0],v),ed(o.t[1],v),u),a=mix(A0(u),A1(u),v),p=S(t,a),n=V.mul(SG(S,t,a),up),q=off+h+bu*(1-pow(abs(2*u-1),o.bp||2.2))*(1-pow(abs(2*v-1),o.bp||2.2))+(o.ri?o.ri(u,v):0);return V.mad(p,n,q)};
  const len=(f)=>{let l=0;for(let i=0;i<6;i++)l+=V.dist(f(i/6),f((i+1)/6));return l},LU=len(x=>at(x,.5,0)),LV=len(x=>at(.5,x,0)),eu=min(.3,b/max(.01,LU)),ev=min(.3,b/max(.01,LV)),seg=max((Array.isArray(o.t[0])?o.t[0].length-1:1),(Array.isArray(o.t[1])?o.t[1].length-1:1)),nu=max(1,res(o.nu||Math.ceil(LU/.03))),nv=max(seg,Math.ceil(res(o.nv||max(seg,Math.ceil(LV/.022)))/seg)*seg),fl=up<0,I=(x,e)=>mix(e,1-e,x);
  const X={exact:1,bone:o.bone,wf:o.wf,flip:0,tint:o.tint};if(up<0)X.flip=1;sheet(s,nu,nv,(u,v)=>at(I(u,eu),I(v,ev),th),X);
  /* the cut edge, and the side down to the cloth */
  const rim=(h0,h1,e0,e1,w,sl)=>{const Nn=2*(nu+nv),pr=(k,e)=>{k=((k%Nn)+Nn)%Nn;let u,v;if(k<nv){u=0;v=k/nv}else if(k<nv+nu){u=(k-nv)/nu;v=1}else if(k<2*nv+nu){u=1;v=1-(k-nv-nu)/nv}else{u=1-(k-2*nv-nu)/nu;v=0}return[e?I(u,eu):u,e?I(v,ev):v]};const g=grp(sl||s),wt=p=>mirM?M.pt(mirM2(),p):p;const Tm=R.T;for(let k=0;k<Nn;k++){const q=[pr(k,e0),pr(k+1,e0),pr(k+1,e1),pr(k,e1)],h=[h0,h0,h1,h1],P=q.map((x,i)=>at(x[0],x[1],h[i]));const c=at(.5,.5,0),m=V.mul(P.reduce((a,b)=>V.add(a,b)),.25);let n=V.cross(V.sub(P[1],P[0]),V.sub(P[3],P[0]));if(V.dot(n,n)<1e-18)continue;const nS=V.mul(SG(S,mix(ed(o.t[0],q[0][1]),ed(o.t[1],q[0][1]),q[0][0]),mix(A0(q[0][0]),A1(q[0][0]),q[0][1])),up),out=V.add(V.norm(V.sub(m,at(mix(q[0][0],.5,.2),mix(q[0][1],.5,.2),h0))),w?nS:[0,0,0]);n=V.norm(n);if(V.dot(n,out)<0)n=V.mul(n,-1);quad(g,P,n,w?1:0,o,q,s)}};
  if(b)rim(th,max(th-b*.8,0),1,0,1,o.es);rim(b?max(th-b*.8,0):th,-off*.6-.003,0,0,0,o.ss);
  /* engraved lines and screws: ln [u0,v0,u1,v1(,width)], rv [u,v] */
  if(!L){for(const q of o.ln||[]){const[u0,v0,u1,v1,w=.0022]=q,a=at(u0,v0,th),c=at(u1,v1,th),n=max(3,Math.ceil(V.dist(a,c)/.012)),ds=V.norm(V.sub(c,a));sheet(q[5]||'z',n,1,(u,v)=>{const U=mix(u0,u1,u),X=mix(v0,v1,u),p=at(U,X,th+.0005),nn=V.mul(SG(S,mix(ed(o.t[0],X),ed(o.t[1],X),U),mix(A0(U),A1(U),X)),up),sd2=V.norm(V.cross(ds,nn));return V.mad(p,sd2,(v-.5)*w*(q[5]?1:.5+.5*min(1,sin(u*PI)*6)))},{exact:1,bone:o.bone,wf:o.wf,nf:(x,u,v)=>{const X=mix(v0,v1,u),U=mix(u0,u1,u);return V.mul(SG(S,mix(ed(o.t[0],X),ed(o.t[1],X),U),mix(A0(U),A1(U),X)),up)}})}
   for(const q of o.rv||[]){const X=q[1],U=q[0],p=at(U,X,th),n=V.mul(SG(S,mix(ed(o.t[0],X),ed(o.t[1],X),U),mix(A0(U),A1(U),X)),up),r=q[2]||.0042,e=V.norm(V.cross(n,abs(n[1])>.8?[1,0,0]:[0,1,0])),f=V.cross(n,e);sheet(q[3]||'m',2,8,(u,v)=>{const a=v*TAU,k=u<.5?1:u<.9?.72:.0;return V.add(V.mad(p,n,u<.3?-.001:.0016),V.add(V.mul(e,cos(a)*r*k),V.mul(f,sin(a)*r*k)))},{exact:1,closed:1,bone:o.bone,wf:o.wf,nf:(x,u,v)=>u<.3?V.norm(V.add(n,V.add(V.mul(e,cos(v*TAU)),V.mul(f,sin(v*TAU))))):n})}}
  return at};
 const mirM2=()=>R.T;
 const quad=(g,P,n,w,o,q,s)=>{const Tm=R.T,k=g.p.length/3,Pw=Tm?P.map(p=>M.pt(Tm,p)):P,nw=Tm?V.norm(M.dir(Tm,n)):n,bn=o.bone!==undefined?side(bi(o.bone)):cb;Pw.forEach((p,i)=>{g.p.push(...p);g.n.push(...nw);g.w.push(w);if(o.wf){const b=o.wf(P[i]);g.b.push(side(b[0]),side(b[1]),b[2])}else g.b.push(bn,bn,1);g.t.push(0,g.s)});const c=V.cross(V.sub(Pw[1],Pw[0]),V.sub(Pw[2],Pw[0]));V.dot(c,nw)<0?g.i.push(k,k+2,k+1,k,k+3,k+2):g.i.push(k,k+1,k+2,k,k+2,k+3)};
 /* cloth on surface S between t0 and t1: off distance (number or function t,a), fo depth of the folds, hem closes the ends */
 const gar=(S,s,o)=>{const up=S===B.T||S===B.TA?-1:1,of=typeof o.off==='function'?o.off:()=>o.off??.006,fo=o.fo||0,fk=o.fk||[18,10],sd0=(o.sd||1)*7.3,[t0,t1]=o.t;const [a0,a1]=o.a||[0,TAU],cl=!o.a;const at=(u,v,ex=0)=>{const a=mix(a0,a1,v),t=mix(ed(t0,v),ed(t1,v),u),p=S(t,a);let d=of(t,a,u,v)+ex;if(fo){const q=ns(p[0]*fk[1]+sd0,p[1]*fk[0]+p[0]*fk[1]*.8,p[2]*fk[1])-.5,w=ns(p[0]*fk[1]*2.3+sd0,p[1]*fk[0]*2.1-p[2]*14,p[2]*fk[1]*2.2+4)-.5;d+=fo*(1-abs(q)*3.2)*(o.fm?o.fm(u,v):1)+fo*.5*w}return V.mad(p,V.mul(SG(S,t,a),up),max(d,-.004))};
  sheet(s,o.nu||22,o.nv||26,(u,v)=>at(u,v),{closed:cl,bone:o.bone,wf:o.wf,tint:o.tint,flip:up<0?1:0,w:o.w});
  if(o.in!==0)for(const e of[0,1]){if(o.hem!==undefined&&!(o.hem&(1<<e)))continue;sheet(o.hs||s,2,o.nv||26,(u,v)=>at(e,v,-(o.ht||.007)*u*(u>.9?1.6:1)),{closed:cl,bone:o.bone,wf:o.wf,flip:(up<0?1:0)^(e?0:1)})}
  if(!cl)for(const e of[0,1])sheet(o.hs||s,o.nu||22,1,(u,v)=>at(u,e,-(o.ht||.007)*v),{exact:0,bone:o.bone,wf:o.wf,flip:(up<0?1:0)^(e?0:1)});return at};
 /* a free piece of cloth with two sides: pt(u,v) the middle, th half thickness; u down, v across */
 const cloth=(s,nu,nv,pt,o={})=>{const th=o.th||.004,n=(u,v)=>{const e=.01,a=V.sub(pt(min(1,u+e),v),pt(max(0,u-e),v)),b=V.sub(pt(u,min(1,v+e)),pt(u,max(0,v-e)));return V.norm(V.cross(a,b))},f=(q)=>(u,v)=>V.mad(pt(u,v),n(u,v),q*th);const X={bone:o.bone,wf:o.wf,tint:o.tint};sheet(s,nu,nv,f(1),X);sheet(o.in||s,nu,nv,f(-1),{...X,flip:1,tint:o.in?0:o.tint});if(o.dots&&!L){const q=o.dots;let k=0;for(let i=0;i<q.n*3&&k<q.n;i++){const u=.03+.94*((i*.7548777)%1),v=.02+.96*((i*.5698403)%1);if(q.f&&h3(i,3,7)>q.f(u,v))continue;k++;const N=n(u,v),C=V.mad(pt(u,v),N,th+.0008),R0=q.r*(.5+h3(i,1,2)),ua=V.norm(V.sub(pt(min(1,u+.01),v),pt(max(0,u-.01),v))),va=V.cross(N,ua),W=o.wf?o.wf(pt(u,v),u,v):null;sheet(q.s,1,8,(x,w,ii,j)=>{const a=j/8*TAU,rr=x*R0*(j%2?.34:1);return V.add(C,V.add(V.mul(ua,cos(a)*rr),V.mul(va,sin(a)*rr)))},{closed:1,exact:1,bone:o.bone,wf:W?()=>W:undefined,nf:()=>N})}}
  const e=o.hs||s,E=w=>({...X,tint:0,wf:o.wf&&((p,u,v)=>o.wf(p,...w(u,v)))});sheet(e,nu,1,(u,v)=>V.mad(pt(u,1),n(u,1),th*(1-2*v)),E(u=>[u,1]));sheet(e,nu,1,(u,v)=>V.mad(pt(u,0),n(u,0),th*(2*v-1)),E(u=>[u,0]));sheet(e,1,nv,(u,v)=>V.mad(pt(1,v),n(1,v),th*(1-2*u)),E((u,v)=>[1,v]));sheet(e,1,nv,(u,v)=>V.mad(pt(0,v),n(0,v),th*(2*u-1)),E((u,v)=>[0,v]))};
 /* a tapering lock of hair or a strip: along pts, flat side away from c */
 const sp3=pts=>{const g=i=>pts[clamp(i,0,pts.length-1)];return t=>{const x=clamp(t,0,1)*(pts.length-1),i=min(pts.length-2,floor(x)),k=x-i,a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);return[0,1,2].map(e=>.5*(2*b[e]+(c[e]-a[e])*k+(2*a[e]-5*b[e]+4*c[e]-d[e])*k*k+(3*b[e]-a[e]-3*c[e]+d[e])*k*k*k))}};
 const lock=(s,pts,w,th,o={})=>{if(!inF&&!o.wf&&o.bone===undefined)o={...o,bone:'hed'};const P=sp3(pts),c=o.c||B.hC,wp=o.wp||(t=>pow(min(1,t*5+.35),.7)*pow(1-t,.55)*1.02+.02*(1-t)),fr=t=>{const d=V.norm(V.sub(P(t+.02),P(t-.02)));let n=V.sub(P(t),c);if(o.n)n=o.n;n=V.sub(n,V.mul(d,V.dot(n,d)));n=V.norm(n);const q=V.cross(d,n);const tw=(o.tw||0)*t;return[V.add(V.mul(q,cos(tw)),V.mul(n,sin(tw))),V.add(V.mul(n,cos(tw)),V.mul(q,-sin(tw)))]};
  sheet(s,o.nu||9,o.nv||8,(u,v)=>{const[q,n]=fr(u),k=wp(u),a=v*TAU,X=sin(a),Y=cos(a);return V.add(P(u),V.add(V.mul(q,-X*w*k),V.mul(n,(Y>0?Y:Y*.6)*th*k*(1+(o.gr||.0)*cos(a*6)))))},{closed:1,bone:o.bone,wf:o.wf,tint:o.tint,w:o.w})};
 /* round tube, braid, belt, chain */
 const tube=(s,pts,r,o={})=>{const P=sp3(pts);let u=[1,0,0];const nu=o.nu||pts.length*4,fr=[];const m=o.exact?nu:res(nu);for(let i=0;i<=m;i++){const t=i/m,d=V.norm(V.sub(P(t+.01),P(t-.01)));let v=V.sub(u,V.mul(d,V.dot(u,d)));if(V.len(v)<.05)v=V.cross(d,[0,1,.3]);u=V.norm(v);fr.push([u,V.cross(d,u)])}sheet(s,m,res(o.nv||8),(t,v,i)=>{const[q,n]=fr[i],a=-v*TAU,k=typeof r==='function'?r(t,a):r;return V.add(P(t),V.add(V.mul(q,cos(a)*k),V.mul(n,sin(a)*k)))},{closed:1,exact:1,bone:o.bone,wf:o.wf,tint:o.tint,w:o.w})};
 const braid=(s,pts,r,n,o={})=>{if(L)return tube(s,pts,t=>r*1.5*(o.r?o.r(t):1-.45*t),{...o,nu:8});const P=sp3(pts);for(let k=0;k<3;k++){const q=[];const m=n*4;let u=[1,0,0];for(let i=0;i<=m;i++){const t=i/m,d=V.norm(V.sub(P(t+.01),P(t-.01)));let v=V.sub(u,V.mul(d,V.dot(u,d)));if(V.len(v)<.05)v=V.cross(d,[0,1,.3]);u=V.norm(v);const w=V.cross(d,u),a=t*n*TAU/2+k*TAU/3,R0=r*(o.r?o.r(t):1-.45*t);q.push(V.add(P(t),V.add(V.mul(u,sin(a)*R0*.95),V.mul(w,sin(2*a)*R0*.5))))}tube(s,q,t=>r*.74*(o.r?o.r(t):1-.45*t),{nu:m*2,nv:7,exact:1,bone:o.bone,wf:o.wf,tint:o.tint})}};
 /* ---- weights ---- */
 const wT=p=>{const t=(p[1]-B.y0)/B.sp;return t<.44?[BI.spn,BI.pel,sst(.22,.42,t)]:[BI.chs,BI.spn,sst(.44,.66,t)]};
 /* arms and legs are blended at the joint; p is in the limb's own frame */
 const jn=(a,b,y,w)=>p=>[BI[a],BI[b],sst(y+w,y-w,p[1])];
 const WT={T:wT,ua:p=>p[1]>-.07?[BI.ua,BI.cla,sst(.03,-.05,p[1])]:[BI.fa,BI.ua,sst(-B.aU+.045,-B.aU-.045,p[1])],fa:p=>p[1]>-.06?[BI.fa,BI.ua,sst(.045,-.045,p[1])]:[BI.ha,BI.fa,sst(-B.aL+.02,-B.aL-.03,p[1])*.9],tg:p=>p[1]>-.1?[BI.tg,BI.pel,sst(.07,-.08,p[1])]:[BI.sh,BI.tg,sst(-B.lU+.055,-B.lU-.055,p[1])],sh:p=>p[1]>-.08?[BI.sh,BI.tg,sst(.055,-.055,p[1])]:[BI.ft,BI.sh,sst(-B.lL+.03,-B.lL-.03,p[1])],nk:p=>p[1]<B.yK+.01?[BI.nck,BI.chs,sst(B.yK-.05,B.yK+.02,p[1])]:[BI.hed,BI.nck,sst(B.yK+.01,B.yH+.03,p[1])]};
 return{BI,NB,DY,SHAPES,sst,gs,ns,crv,mix,ed,body,skull,visage,sheet,pl,gar,cloth,lock,tube,braid,on,both,wld,frame,D,WT,near,sp3,res,grp,K,
  get B(){return B},get L(){return L},get sd(){return sd},get dyn(){return dyn},
  _begin(b,l,id,dy){B=b;L=l;inF=0;Q=[];dyn=dy;cb=0;sd=1;mirM=null;R.begin(l,id)},_end(){const g=R.end(),q=Q;Q=null;return[g,q]}}})();
