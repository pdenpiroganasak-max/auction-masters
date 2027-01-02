'use strict';
/* how a hero stands, runs, aims, fights, falls and breathes, and how cloth and hair follow. Every frame: bones from a few numbers of the match,
   nothing stored in files. What a hero can do and where it can be hit is not decided here. */
const T0=()=>typeof performance!=='undefined'?performance.now()/1000:0;
const HP=(()=>{
 const{BI,NB,DY,sst,gs,mix}=HF,PI=Math.PI,H=PI/2,{sin,cos,abs,min,max,pow,sqrt,floor}=Math,{mul,t:Tr,rx,ry,rz,pt,dir}=M;
 const W={};/* built heroes: id:kit:lod → rig */
 /* ---- building ---- */
 const KN=s=>(SKINS[s]||SKINS[0]).kit||0;
 const rig=(h,skin=0)=>{h=bodyOf(h);const k=h.id+':'+KN(skin);if(W[k])return W[k];const R=HREC[h.id]||HREC.ANY,B=HF.body({...(typeof R.b==='function'?R.b(h):R.b)});B.rest=HW.rest(B);B.h=h;const dl=[];for(const d of[...(R.dy?R.dy(B,h):[]),...(HKIT[KN(skin)]&&HKIT[KN(skin)].dy?HKIT[KN(skin)].dy(B,h):[])]){if(d.t==='ch'){const r=V.norm(d.r||[0,-1,0]);let p=d.p;d.len.forEach((l,i)=>{dl.push({...d,n:d.n+i,i:DY+dl.length,q:i,p,l,r,ln:d.len.length,first:i?dl.length-i:dl.length,rest:Tr(...p)});p=V.mad(p,r,l)})}else if(d.t==='sk'){for(const s of[1,-1]){const u=s>0?'L':'R',y=d.y??.24;dl.push({t:'sk',n:'sk'+u,i:DY+dl.length,s,p:[s*B.hw,B.hip,0],rest:Tr(s*B.hw,B.hip,0),k:d.k??.78});if(!d.one)dl.push({t:'sk2',n:'sk2'+u,i:DY+dl.length,s,p:[s*B.hw,B.hip-y-.14,0],rest:Tr(s*B.hw,B.hip-y-.14,0)})}}else dl.push({...d,i:DY+dl.length,rest:Tr(...d.p)})}if(DY+dl.length>SKB)throw new Error('too many bones: '+h.id);dl.forEach((d,i)=>d.i=DY+i);
  const iv=NB.map(n=>{const q=B.rest[n.replace(/^R/,'')]||Tr(0,0,0);return HW.inv(n[0]==='R'?HW.flip(q):q)}).concat(dl.map(d=>HW.inv(d.rest)));return W[k]={k,R,B,h,dl,iv,S:{},bone:n=>BI[n]??dl.find(d=>d.n===n).i}};
 const mesh=key=>{const[,l,id,kit]=key.split(':'),h=HERO[id]||VAULT[id]||XBODY[id],sk=SKINS.findIndex((s,i)=>KN(i)===+kit),g=rig(h,sk);HF._begin(g.B,+l,id+kit,g.dl);let p;try{g.R.f(HF,g.B,+kit,h);const e=HKIT[+kit];if(e&&e.f)e.f(HF,g.B,g.R,h)}finally{p=HF._end()}const m=HW.pack(p[0],p[1],g.B,+l);g.S[l]=m.S;m.key=key;return m};
 /* finished bodies wait here until the graphics card takes them. A worker makes them (hwork.js); where there is none they are made on the spot. */
 const DRAW={},ASK={},USE=new Map;let WK=null,bad=typeof Worker==='undefined'||typeof document==='undefined';
 const parts=k=>{const[,l,id,kit]=k.split(':');return[W[id+':'+kit],+l]};
 const take=(k,m)=>{const[g,l]=parts(k);delete ASK[k];if(!g||g.S[l])return;g.S[l]=m.S;DRAW[k]=m};
 const ask=(g,l)=>{const k='b:'+l+':'+g.k;if(ASK[k]||g.S[l])return;if(!bad&&!WK)try{const v=(document.querySelector('script[src*="hpose.js"]')||{src:''}).src.split('?')[1];WK=new Worker('js/hwork.js'+(v?'?'+v:''));WK.onmessage=e=>{const d=e.data;if(d.err){console.warn(d.k+': '+d.err);delete ASK[d.k];bad=1;return}take(d.k,d)};WK.onerror=e=>{bad=1;WK=null;for(const k in ASK)delete ASK[k];e.preventDefault&&e.preventDefault()}}catch(e){bad=1}if(bad){take(k,mesh(k));return}ASK[k]=1;WK.postMessage(k)};
 const slots=(g,l)=>{if(!g.S[l]){const k='b:'+l+':'+g.k;take(k,mesh(k))}return g.S[l]};
 /* the best level that is there: the wanted one is ordered, the next best is drawn meanwhile */
 const level=(g,l,now)=>{if(now){slots(g,l);return l}if(!g.S[l]){ask(g,l);if(!g.S[l]){for(const q of[1,2,0])if(g.S[q])return q;slots(g,2);return 2}}return l};
 const ready=(h,skin,l)=>{const g=rig(h,skin);if(!g.S[l])ask(g,l);return!!g.S[l]};
 /* close-up bodies are large: only the last few stay */
 const keep=(k,l,t)=>{USE.delete(k);USE.set(k,t);const cap=l===0?6:40;let n=0;for(const q of USE.keys())if(q[2]===''+l)n++;if(n>cap)for(const q of USE.keys())if(q[2]===''+l&&q!==k&&USE.get(q)<t-2){USE.delete(q);delete DRAW[q];const[g,l2]=parts(q);if(g){delete g.S[l2];for(const s in g.L||{})if(s.endsWith(':'+l2))delete g.L[s]}if(typeof App!=='undefined'&&App.R)App.R.dropBody(q);break}};
 HF.mesh=k=>{const m=DRAW[k]||mesh(k);delete DRAW[k];return m};
 /* colours and materials for the mesh's list of slots */
 const look=(g,skin,l)=>{const Q=g.L||(g.L={}),k=skin+':'+l;if(Q[k])return Q[k];const S=slots(g,l),C=new Float32Array(SKS*4),Mt=new Float32Array(SKS*4),ms=HF.mats(g,skin),E=[];S.forEach((s,i)=>{const q=ms[s]||ms.d,m=WF.MAT[q[0]],r=q.slice(1),c0=hex(r.slice(0,7)),lm=c0[0]*.3+c0[1]*.59+c0[2]*.11,dk='EKHLY'.includes(q[0])?1:'SGAB'.includes(q[0])?.86:.7,gy=q[0]==='N'?.34:.1,c=c0.map(x=>dk===1?x:(x*(1-gy)+lm*gy)*dk),x=r.indexOf('*'),o=r.indexOf('/');let em=m[3]||0;if(x>0)em*=parseFloat(r.slice(x+1));C.set([c[0],c[1],c[2],em],i*4);Mt.set([o>0?parseFloat(r.slice(o+1)):m[1],m[2],m[0]*.02,0],i*4);if('EKH'.includes(q[0]))E.push(i)});return Q[k]={C,M:Mt,E,c0:E.map(i=>C[i*4+3])}};
 /* ---- small mathematics ---- */
 const ax=(x,y,z,o)=>[x[0],x[1],x[2],y[0],y[1],y[2],z[0],z[1],z[2],o[0],o[1],o[2]];
 const rej=(v,n)=>V.sub(v,V.mul(n,V.dot(v,n)));
 /* a limb bone from a to b (down the limb is -y), its front towards f */
 const seg=(a,b,f)=>{const y=V.norm(V.sub(a,b));let z=rej(f,y);if(V.dot(z,z)<1e-6)z=rej([0,1,0],y);z=V.norm(z);return ax(V.cross(y,z),y,z,a)};
 const bend=(a,b,l1,l2,hint)=>{let d=V.sub(b,a),L=V.len(d);const m=(l1+l2)*.996;if(L>m){d=V.mul(d,m/L);L=m;b=V.add(a,d)}if(L<.06)L=.06;const n=V.mul(d,1/L),x=clamp((l1*l1-l2*l2+L*L)/(2*L),-l1,l1),h=sqrt(max(0,l1*l1-x*x));const q=V.norm(rej(hint,n));return[V.add(V.mad(a,n,x),V.mul(q,h)),b]};
 const mixM=(a,b,t)=>{const z=V.norm(V.lerp([a[6],a[7],a[8]],[b[6],b[7],b[8]],t)),y=V.norm(rej(V.lerp([a[3],a[4],a[5]],[b[3],b[4],b[5]],t),z));return ax(V.cross(y,z),y,z,V.lerp([a[9],a[10],a[11]],[b[9],b[10],b[11]],t))};
 const at=(m,o)=>[m[0],m[1],m[2],m[3],m[4],m[5],m[6],m[7],m[8],o[0],o[1],o[2]];
 const spr=(s,k,to,w,z,dt)=>{const a=s[k]??to,v=s[k+'v']||0,n=max(1,Math.ceil(dt/.012)),h=dt/n;let x=a,q=v;for(let i=0;i<n;i++){q+=((to-x)*w*w-2*z*w*q)*h;x+=q*h}s[k]=x;s[k+'v']=q;return x};
 const ez=x=>x*x*(3-2*x);
 /* ---- what the free hands do ---- each: left and right hand from the chest: [x,y,z, thumb x,y,z, curl], elbows wide w; mirrored for the right when only one is given */
 const GES={
  rest:{l:[.2,-.5,.06,.25,.1,1,.55],r:[.2,-.5,.06,.25,.1,1,.55]},
  hip:{l:[.175,-.335,.05,-.5,-.75,.45,.6],r:[.2,-.5,.05,.25,.1,1,.5],w:[1.6,1]},
  hipr:{r:[.175,-.335,.05,-.5,-.75,.45,.6],l:[.2,-.5,.05,.25,.1,1,.5],w:[1,1.6]},
  hips:{l:[.178,-.335,.05,-.5,-.75,.45,.6],w:[1.6,1.6]},
  cross:{l:[-.055,-.165,.205,-.1,1,.35,.95],r:[-.045,-.222,.175,-.1,1,.2,.8],w:[.35,.35]},
  back:{l:[.06,-.33,-.17,0,-.2,-1,.5],r:[.05,-.31,-.2,0,-.2,-1,.5],w:[1.5,1.5]},
  chin:{l:[.045,-.045,.2,-.5,.5,-.6,1.1],r:[-.05,-.235,.175,-.2,1,.2,.6],w:[.5,.4]},
  open:{l:[.33,-.24,.24,.5,.2,.9,.15],w:[.7,.7]},
  fist:{l:[.06,-.12,.24,0,1,.1,1.35],r:[-.01,-.16,.26,.3,.9,.2,.2],w:[1.2,1.2]},
  ready:{l:[.17,-.12,.27,-.3,1,.1,1.3],r:[.16,-.17,.22,-.3,1,.1,1.3],w:[.9,.9]},
  belt:{l:[.15,-.38,.115,-.5,.3,.3,.9],r:[.15,-.38,.115,-.5,.3,.3,.9],w:[1.5,1.5]},
  pray:{l:[.055,-.3,.2,.15,1,.35,.75],r:[.05,-.325,.215,.15,1,.35,.55],w:[1.2,1.2]},
  float:{l:[.3,-.3,.16,.9,0,.7,.2],w:[1.1,1.1]},
  strap:{l:[.085,-.02,.15,-.2,1,.1,1.2],r:[.2,-.5,.05,.25,.1,1,.5],w:[.5,1]},
  clip:{l:[.02,-.19,.26,-1,.3,.2,.5],r:[.0,-.13,.28,.4,.9,.2,.9],w:[1,1]}};
 const GUNT='pulse,burst,arc,rail,scatter,beam,launcher,shard'.split(',');
 /* one arm: shoulder sh, target t {p middle of the grip or w wrist, a thumb axis, c curl, e elbow out}; chs gives the front. Writes the bones into P. */
 const arm=(B,P,t,s,sh,chs)=>{const e=s>0?'':'R',hz2=B.hz,set=(n,m)=>P[BI[n]]=m;let wr;
   const wd=t.e??1,hint=t.h?t.h:dir(chs,[s*(.62*wd+.1),-.85,wd>1.3?-.5:-.35]);let a=V.norm(t.a),hm,el;const pc=[s*-.024*hz2,-.064*hz2,.002];const ori=(tp)=>{const up=V.norm(V.sub(el,tp));let y=rej(up,a);if(V.len(y)<.2)y=rej(hint,a);y=V.norm(y);return ax(V.cross(y,a),y,a,tp)};
   if(t.w){wr=t.w;[el,wr]=bend(sh,wr,B.aU,B.aL,hint);a=V.norm(V.lerp(a,rej(a,V.norm(V.sub(el,wr))),.5));const y=V.norm(V.sub(el,wr)),z=V.norm(rej(a,y)),y2=V.norm(V.lerp(y,V.norm(rej(y,a)),t.bk??.35)),z2=V.norm(rej(z,y2));hm=ax(V.cross(y2,z2),y2,z2,wr)}
   else{wr=t.p;[el,wr]=bend(sh,t.p,B.aU,B.aL,hint);for(let i=0;i<2;i++){hm=ori(t.p);const w=V.sub(t.p,dir(hm,pc));[el,wr]=bend(sh,w,B.aU,B.aL,hint)}hm=at(ori(t.p),wr)}
   /* upper arm and forearm; the forearm turns half way with the hand */
   const fr=V.norm(V.add(rej(dir(chs,[0,0,1]),V.norm(V.sub(sh,el))),V.mul(V.sub(wr,V.lerp(sh,el,.7)),.8))),ua=seg(sh,el,fr),hzv=[hm[6],hm[7],hm[8]],fa=seg(el,wr,V.add(V.mul(hzv,1),V.mul([ua[6],ua[7],ua[8]],.55)));
   set(e+'ua',ua);set(e+'fa',fa);set(e+'ha',hm);const rs=mul(at(chs,sh),s>0?rz(B.aA*.4):rz(-B.aA*.4));set(e+'cla',mixM(rs,ua,.3));
   const c=t.c===undefined?1.25:t.c,fm=mul(mul(hm,Tr(0,-.085*hz2,0)),rz(-s*c*.92));set(e+'f1',fm);set(e+'f2',mul(mul(fm,Tr(0,-.04*hz2,0)),rz(-s*c*1.12)));set(e+'tb',mul(mul(hm,Tr(s*-.004*hz2,-.026*hz2,.028*hz2)),mul(rz(-s*(c>.9?.55:.12)),rx(c>.9?-.35*min(1,c-.5):0))));return hm};
 /* ---- the pose ---- o: as before, plus st (what is remembered from frame to frame), vy, gaze */
 const pose=(g,h,o,out)=>{const B=g.B,R=g.R,A=R.an||{},T=o.time||0,st=o.st||{},dt=o.st?clamp(T-(st.T??T),0,.1):0;st.T=T;const nw=!st.on||o.time<st.tl;st.on=1;st.tl=T;
  const lob=o.pose==='lobby',vic=o.pose==='victory',sp=o.spd||0,ph=o.ph||0,gr=o.ground!==0,dead=o.dead||0,run=clamp(sp/6.2,0,1.25),mvx=o.mv?o.mv[0]:0,mvz=o.mv?o.mv[1]:1,pit=clamp(o.pitch||0,-1.3,1.3),sl=o.slide>0,cr=sl&&sp<2.2,rc=o.recoil||0;const wgt=B.lr>1.45?1:B.lr>1.15?.55:0,nn=h.n*1.7;
  const mo=(a,b)=>a+b,mv=st.mvk=nw||!dt?min(1,sp/1.2):mix(st.mvk??0,sp>.4&&gr&&!sl?1:0,1-Math.exp(-11*dt));
  /* landing and jumping */
  if(dt){if(gr&&st.ag===0)st.sqv=(st.sqv||0)+clamp(-(st.vy||0)*.34,.5,4.4);st.ag=gr?1:0;st.vy=o.vy||0;st.air=mix(st.air??0,gr?0:1,1-Math.exp(-14*dt))}else st.air=gr?0:1;const sq=dt?spr(st,'sq',0,15,.55,dt):0,air=st.air;
  /* the feet stay where they are until the body has turned far enough, then step round */
  let fy=0,tstep=0;if(dt&&!lob&&!vic){if(st.fy===undefined)st.fy=o.yaw;let d=angDiff(o.yaw,st.fy);if(mv>.25||!gr||dead)st.fy=o.yaw-d*Math.exp(-14*dt);else{if(abs(d)>.62)st.tn=1;if(st.tn){const q=min(abs(d),dt*7);st.fy+=Math.sign(d)*q;st.tp=(st.tp||0)+dt*13;if(abs(d)<.04)st.tn=0}}d=angDiff(o.yaw,st.fy);fy=clamp(-d,-1,1);tstep=st.tn?1:0}
  /* ---- pelvis and spine ---- */
  const br=sin(T*(A.bs||1.55)+nn),gy=A.gait||{},bounce=(gy.b||1)*(1-.35*wgt);const wk=sst(.0,.35,run)*mv,rn=sst(.3,.9,run)*mv;const bw=mvz<-.25,ma=abs(mvx)+abs(mvz)>.1?Math.atan2(bw?mvx:-mvx,bw?-mvz:mvz):0,py=clamp(ma,-.85,.85)*mv*(rn*.5+.5);/* legs turn into the direction of movement */
  const c2=cos(ph*2),s1=sin(ph);let hy=B.hip-.012-.022*wk-.035*rn+(c2*.018*wk+c2*.022*rn)*bounce+(lob?0:-.012)+br*.0025-sq*.2;const hs=(lob||vic?(A.hipx??.018):0)+(gr&&!mv?.0:0);
  let lean=(.05*wk+.21*rn)*(bw?-.45:max(.25,abs(mvz)))*(gy.l||1)+sq*.22,side=-.1*rn*mvx*(1-abs(mvz)*.3);if(air)lean+=.1*air;let hx=hs*(A.hs||1),hz=0;const roll0=(lob||vic?(A.hipr??.05)*(A.hs||1):0)+cos(ph)*.05*wk;
  if(sl){hy=mix(B.hip,cr?.54:.4,1);lean=cr?.28:-.42}if(dead){const k=ez(min(1,dead*1.7)),k2=ez(clamp(dead*1.6-.6,0,1));hy=mix(B.hip,mix(.45,.15,k2),k);lean=mix(0,.35,k)*(1-k2)-1.38*k2;hz=-.1*k-.25*k2}
  const tw=s1*.15*wk*(gy.s||1),chy=(st.cy=dt?mix(st.cy??0,o._cy||0,1-Math.exp(-12*dt)):o._cy||0);
  const sway=lob?sin(T*.43+nn)*.012:0;
  const pel=mul(Tr(hx+sway,hy,hz),mul(ry(py+fy*.55+tw*.9),mul(rx(lean*.42+(A.pt||0)),rz(roll0))));
  const lob2=lob||vic,gaze=o.gaze||[0,0],sl2=A.slump||0;/* upright, proud, or bent over */
  const spine=V.sub([0,B.y0+.33*B.sp,0],[0,B.hip,0]),chl=[0,B.sp*.2,0];
  const spn=mul(mul(pel,Tr(...spine)),mul(ry((-py-fy*.55-tw*1.3+chy)*.5),mul(rx(lean*.35+pit*-.16+sl2*.5-(lob2?.02:0)),rz(-roll0*.75+side*.5))));
  const chs=mul(mul(spn,Tr(...chl)),mul(ry((-py-fy*.55-tw*1.3+chy)*.5),mul(rx(lean*.25+pit*-.18+sl2*.7+br*.009*(1+(A.br||0))),rz(-roll0*.55+side*.5+(lob?sin(T*.43+nn)*.01:0)))));
  const P=out||(st.P=st.P||[]);const set=(n,m)=>P[BI[n]]=m;set('pel',pel);set('spn',spn);set('chs',chs);
  /* ---- head ---- it stays level and looks where the hero looks */
  const nkL=V.sub([0,B.yK,-.008],[0,B.y0+.53*B.sp,0]),idl=lob?[sin(T*.37+nn)*.16*(A.look??1)+sin(T*.91+nn)*.04,sin(T*.53+nn*2)*.035]:[0,0];const nod=(o.nod||0);
  const hw2=mul(ry((lob2?0:0)+gaze[0]+idl[0]+(A.ht?A.ht[0]:0)*(lob2?1:0)),mul(rx(-pit*.72+nod+gaze[1]+idl[1]+(A.hp||0)-(vic?.07:0)),rz((A.ht?A.ht[1]:0)*(lob2?1:0)+side*.3)));
  const nkp=pt(chs,nkL),hdp0=mixM(at(chs,nkp),at(hw2,nkp),.45),hdp=pt(hdp0,[0,B.yH-B.yK,.002]);let hed=at(hw2,hdp);if(dead)hed=mul(at(chs,hdp),rx(.35*dead));set('nck',mixM(at(chs,nkp),at(hw2,nkp),dead?0:.5));set('hed',hed);
  /* ---- legs ---- */
  const SS=mix(.58,.38,rn),Lk=(.2+.24*rn)*(gy.r||1)*min(1,run*3+.15),lft=(.07+.16*rn)*(1-.25*wgt),stn=A.st||{},w0=(lob2?stn.w??.02:.055)+wgt*.03;const cf=cos(py+fy*0),sf=sin(py);
  const ffr=mul(Tr(0,0,0),ry(fy));
  for(const s of[1,-1]){const e=s>0?'':'R',hp=pt(pel,[s*B.hw,0,0]);let f,fp=0,fw=s*(lob2?stn.t??.3:.16)*(1-rn),kn=[s*.1,0,1];const p=ph+(s>0?0:PI),q=((p/TAU)%1+1)%1;
   /* standing */
   let a=[s*(B.hw+w0)+(lob2&&s<0?-(stn.x||0):0),0,lob2?(s>0?stn.f??.05:stn.r??-.04):(s>0?.13:-.12)];if(lob2&&stn.lift&&s>0){a[1]=stn.lift;fp=-.5}a=dir(ffr,a);if(tstep)a[1]+=max(0,sin(st.tp+(s>0?0:PI)))*.06;fw+=fy*.9;
   if(mv>0){let z,y=0,pp;if(q<SS){const u=q/SS;z=Lk*(1-2*u);pp=u<.18?.22*(1-u/.18)*(bw?-.6:1):u>.62?-.62*pow((u-.62)/.38,1.4)*(.5+.5*rn):0;y=u>.62?.075*pow((u-.62)/.38,1.4)*(.5+.5*rn):0}else{const u=(q-SS)/(1-SS),k=ez(u);z=-Lk+2*Lk*k;y=lft*pow(sin(PI*pow(u,.72)),1.1)+.075*(1-u)*(1-u)*(.5+.5*rn);pp=mix(-.62*(.5+.5*rn)-.5*rn*sin(PI*min(1,u*1.6)),.22,sst(.25,1,u))}if(bw)z=-z;/* under the running body the feet come closer to the middle */const bx=s*B.hw*mix(1.1,.62+.3*wgt,rn),b=[bx*cf+z*sf,y,-bx*sf+z*cf];f=V.lerp(a,b,mv);fp=mix(fp,pp,mv);fw=mix(fw,py+s*.08,mv);kn=V.norm(V.lerp(kn,[sf+s*.06,0,cf],mv))}else f=a;
   if(air>.01){const up=clamp((o.vy??0)/6,-1,1),k=s>0?1:0,b=[s*(B.hw+.03),hy-B.hip+mix(.2+.2*k,.06+.12*k,.5-up*.5),mix(k?.2:-.16,k?.1:-.2,.5-up*.5)];f=V.lerp(f,b,air);fp=mix(fp,k?-.35:-.75,air)}
   if(sl){f=cr?[s*(B.hw+.08),0,s>0?.2:-.2]:[s*(B.hw+.02),s>0?0:.02,s>0?.66:.18];fp=cr?(s>0?0:-.6):s>0?.5:.1;if(cr&&s<0)f[1]=.07;kn=cr?[s*.35,0,1]:[s*.5,.6,1]}
   if(dead){const k=min(1,dead*1.6);f=V.lerp(f,[s*(B.hw+.1),.0,mix(-.1,.52,ez(clamp(dead*1.6-.6,0,1)))],k);fp=mix(fp,-.4,k)}
   /* ankle above the sole; when the heel lifts, the ball of the foot stays down */
   const fm=mul(ry(fw),rx(-fp)),ank=V.add(f,[0,.072,0]);if(fp<0&&!dead){const b=dir(fm,[0,-.072,.1]);ank[1]=f[1]-b[1]*1;const b0=dir(ry(fw),[0,0,.1]);ank[0]+=b0[0]-b[0];ank[2]+=b0[2]-b[2]}else if(fp>0){ank[2]-=0;ank[1]+=sin(fp)*.045}
   const[k2,an]=bend(hp,ank,B.lU,B.lL,kn),kf=V.norm(V.add(kn,V.mul(V.sub(k2,V.lerp(hp,an,.5)),3)));set(e+'tg',seg(hp,k2,kf));set(e+'sh',seg(k2,an,kf));set(e+'ft',at(fm,an));set(e+'to',mul(mul(at(fm,an),Tr(0,-.052,.1)),rx(fp<-.05&&mv+(lob2?1:0)+tstep>0?-min(.75,-fp)*1:0)))}
  /* ---- arms and weapon ---- */
  const S=[pt(chs,V.sub(B.sJ,[0,B.y0+.53*B.sp,0])),pt(chs,V.sub([-B.sJ[0],B.sJ[1],B.sJ[2]],[0,B.y0+.53*B.sp,0]))],it=o.w,gp=o._gp,hz2=B.hz;let tl=null,tr=null;/* targets: {p place, a thumb axis, c curl, w wrist given} */
  const ch=(v)=>pt(chs,[v[0],v[1]+B.yS-.02-(B.y0+.53*B.sp),v[2]]);
  const ges=(name,k2)=>{const G=GES[name]||GES.rest,sx=B.sh/.17,dz=(B.dk-1)*.11;const f=(q,s)=>{const x=q[0]*(abs(q[0])>.13?sx:1);return{w:ch([s*x,q[1]*(B.aU+B.aL)/.547,q[2]+(q[2]>0?dz*(abs(q[0])<.19||q[1]>-.3?1:.3):-dz)]),a:dir(chs,[s*q[3],q[4],q[5]]),c:q[6],e:(G.w||[1,1])[s>0?0:1]}};return[f(G.l,1),f(G.r||G.l,-1)]};
  if(gp){tr=o._r;tl=o._l}
  if(!tr||!tl){/* free hands */let q;if(lob2&&!gp||lob2&&o._one){const seq=A.ges||['rest'],n=seq.length,per=A.per||7,x=(T+nn*3)/per,i=floor(x),f=sst(0,.13,x-i);const a=ges(seq[((i-1)%n+n)%n]),b=ges(seq[(i%n+n)%n]);q=[0,1].map(j=>({w:V.add(V.lerp(a[j].w,b[j].w,f),[0,sin(f*PI)*(n>1?.03:0)+br*.003,sin(f*PI)*(n>1?.05:0)]),a:V.norm(V.lerp(a[j].a,b[j].a,f)),c:mix(a[j].c,b[j].c,f),e:mix(a[j].e,b[j].e,f)}))}else{const sw=(s)=>{const z=sin(ph+(s>0?PI:0)),u=.5+.5*rn;return{w:ch([s*(B.sh+mix(.07,.03,rn)-(z>0?.06*rn*z:0)),mix(-.5,-.29+.1*z*rn,rn)*(B.aU+B.aL)/.547,.05+z*mix(.16,.27,rn)*mv+.05*rn]),a:dir(chs,[s*mix(.2,-.25,rn),mix(.1,.9,rn),1]),c:mix(.55,1.25,rn),e:1}};q=[sw(1),sw(-1)];if(air>.02)q=q.map((x,j)=>({...x,w:V.lerp(x.w,ch([(j?-1:1)*(B.sh+.2),-.2,.1]),air*.8)}))}
   if(!tl)tl=q[0];if(!tr)tr=q[1]}
  if(vic){const V2=A.vic||'up',k=sin(T*5+nn);if(V2==='up'){tl={w:ch([B.sh+.05,.44+k*.018,.06]),a:[0,.2,-1],c:1.4,e:.6}}else if(V2==='both'){tl={w:ch([B.sh+.1,.42+k*.02,.04]),a:[0,.2,-1],c:1.4,e:.6};if(!gp||o._one)tr={w:ch([-B.sh-.1,.42-k*.02,.04]),a:[0,.2,-1],c:1.4,e:.6}}else if(V2==='bow'){}else if(V2==='salute')tl={w:ch([.12,.2,.17]),a:dir(chs,[-.3,-1,.3]),c:.1,e:1};else if(V2==='heart')tl={w:ch([-.02,-.12,.2]),a:dir(chs,[-.2,1,.1]),c:.35,e:1};else if(V2==='open')tl={w:ch([B.sh+.27,-.1+k*.01,.2]),a:dir(chs,[.4,.3,1]),c:.15,e:.8};else if(V2==='flex')tl={w:ch([B.sh+.1,.24+k*.01,.1]),a:dir(chs,[-.8,0,-.6]),c:1.4,e:1}}
  if(o.cast&&!vic&&!dead)tl={w:ch([.13,.07+pit*.35,.42]),a:dir(chs,[.15,1,.1]),c:-.12+sin(T*9)*.08,e:.9,ca:1};
  if(o.melee||o.claw){const k=sin((o.melee||0)*9);tr={w:ch([-.14+k*.24,-.06+k*.12,.4]),a:[0,1,0],c:1.4,e:1};tl={w:ch([.14-k*.24,-.12-k*.1,.4]),a:[0,1,0],c:1.4,e:1}}
  if(dead){const k=ez(min(1,dead*1.5));tl={w:V.lerp(tl.w||tl.p,ch([B.sh+.36,-.08,.08]),k),a:[0,.3,1],c:.4,e:1};tr={w:V.lerp(tr.w||tr.p,ch([-B.sh-.34,.02,.06]),k),a:[0,.3,1],c:.4,e:1}}
  const hands=[];for(const s of[1,-1]){const t=s>0?tl:tr,sh0=S[s>0?0:1];let sh=sh0;/* the shoulder follows a far reach */const go=t.w||t.p,rd=V.sub(go,sh0),rl=V.len(rd),ov=clamp((rl-.44)/.2,0,1);sh=V.add(V.mad(sh0,V.mul(rd,1/max(rl,.01)),.045*ov),[0,clamp(rd[1]/max(rl,.1),0,1)*.02,0]);hands.push(arm(B,P,t,s,sh,chs))}
  /* ---- face ---- */
  const hr=B.rest.hed,mk=(n,m)=>{const q=B.rest[n.replace(/^R/,'')],f=n[0]==='R'?HW.flip(q):q;return mul(hed,mul(Tr(f[9]-hr[9],f[10]-hr[10],f[11]-hr[11]),m))};const md=A.mood||{},E=vic?{...md,...(A.joy||{sm:.9,br:.35,ja:.12})}:md;const bt=(T*.29+h.n*.37)%1,bl=dead>.4?1:max(bt<.028?sin(bt/.028*PI):0,(T*.113+h.n*.21)%1<.016?1:0,o.flash>.2?.7:0,E.sq||0);const gx=clamp(gaze[0]*-.3+(lob?sin(T*.37+nn)*-.12+sin(T*1.13+nn)*.05:0),-.35,.35),tk=o.talk?max(0,sin(T*11)*sin(T*3.7+1))*.7:0;
  set('jaw',mk('jaw',mul(Tr(0,-.0005,0),rx((E.ja||0)*.22+tk*.16+(o.flash>.2?.1:0)+(o.cast?.05:0)))));set('lid',mk('lid',rx(bl*.95+(E.lid||0)+max(0,-pit)*0)));for(const s of[1,-1]){const e=s>0?'':'R';set(e+'bro',mk(e+'bro',mul(Tr(0,(E.br||0)*.006,0),rz(s*((E.ba||0)+(o.fire||o.flash>.2?-.16:0))))));set(e+'eye',mk(e+'eye',mul(ry(gx),rx(gaze[1]*.2))));set(e+'mou',mk(e+'mou',Tr(s*(E.sm||0)*.0035,(E.sm||0)*.0065*(s<0&&E.as?E.as:1),-(E.sm||0)*.002)))}
  /* ---- cloth, hair, things that turn ---- */
  const wind=(i,k)=>sin(T*1.9+i*.9+nn)*.5+sin(T*3.3+i*1.7+nn*2)*.3*k;const vl=[-mvx*sp,o.vy||0,mvz*sp];
  for(const d of g.dl){let m;const par=()=>{const q=BI[d.at]!==undefined?BI[d.at]:g.dl.find(x=>x.n===d.at).i,r=q<DY?(NB[q][0]==='R'?HW.flip(B.rest[NB[q].slice(1)]):B.rest[NB[q]]):g.dl[q-DY].rest;return mul(P[q],mul(HW.inv(r),d.rest))};
   if(d.t==='ch'){const m0=d.q?null:par(),p0=d.q?g.dl[d.i-DY-1]._e:[m0[9],m0[10],m0[11]],pm=d.q?P[d.i-1]:m0;if(!d.q)g._pm=pm;const a0=d.q?g._pm:pm,rw=dir(a0,d.r),sf2=(d.st??.35)*(1-.5*d.q/d.ln);let v=V.add(V.mul(rw,sf2*2.2),[0,-(d.g??1),0]);const k=(d.dr??.1);v=V.add(v,V.mul([vl[0],vl[1]*.9,vl[2]],-k));const wa=(d.wd??.05)*(1+min(1,sp*.12)*(d.fl??2));v=V.add(v,dir(a0,[wind(d.q+d.i,1)*wa,0,wind(d.q*1.3+d.i+2,1)*wa]));v=V.norm(v);
     if(dt&&st.ch){const sv=st.ch[d.i]||(st.ch[d.i]={d:v,v:[0,0,0]}),yw=angDiff(o.yaw,st.y0??o.yaw);/* inertia: in the world, not with the body */const c=cos(-yw),z=sin(-yw);sv.d=[sv.d[0]*c+sv.d[2]*z,sv.d[1],-sv.d[0]*z+sv.d[2]*c];const w=(d.w??13)*(1-.3*d.q/d.ln),n=max(1,Math.ceil(dt/.016)),hh=dt/n;for(let i=0;i<n;i++)for(let j=0;j<3;j++){sv.v[j]+=((v[j]-sv.d[j])*w*w-2*.62*w*sv.v[j])*hh;sv.d[j]+=sv.v[j]*hh}v=V.norm(sv.d)}
     let e=V.mad(p0,v,d.l);/* not through the body */if(d.lim){const bk=d.lim==='b',y=e[1];let lim;const wZ=y>B.hip?((bk?-1:1)*(.115*B.dk+(d.off||.03))+pel[11]+(chs[11]-pel[11])*clamp((y-B.hip)/.3,0,1.6)):null;if(wZ!==null)lim=wZ;else{let z0=bk?9:-9;for(const s of['','R']){const th=P[BI[s+'tg']],sh=P[BI[s+'sh']],ft=P[BI[s+'ft']];const kx=abs(d.p[0])>.05&&Math.sign(th[9])!==Math.sign(d.p[0]);if(kx)continue;const on=(a,b)=>{const ya=a[10],yb=b[10];const t=clamp((ya-y)/max(.02,ya-yb),0,1);return mix(a[11],b[11],t)};let z=y>sh[10]?on(th,sh):on(sh,ft);z+=(bk?-1:1)*(.085*B.lr+(d.off||.03)*.6);z0=bk?min(z0,z):max(z0,z)}lim=z0}if(bk?e[2]>lim:e[2]<lim){e=[e[0],e[1],lim];v=V.norm(V.sub(e,p0));e=V.mad(p0,v,d.l)}if(e[1]<.03&&!dead){e[1]=.03;v=V.norm(V.sub(e,p0));e=V.mad(p0,v,d.l)}}
     d._e=e;/* turn the rest direction into v, keep the width across */const yA=V.mul(v,-1),xr=dir(a0,[1,0,0]);/* the width follows the piece before, so that a band does not twist at its end */const xp=d.q?g.dl[d.i-DY-1]._x:0,r1=rej(xr,yA),r2=xp?rej(xp,yA):r1;let x=V.norm(xp?V.add(r2,V.mul(r1,.18*V.dot(r1,r1))):r1),z=V.cross(x,yA);d._x=x;const yr=V.mul(d.r,-1),xr0=V.norm(rej([1,0,0],yr)),zr0=V.cross(xr0,yr),Mr=ax(xr0,yr,zr0,[0,0,0]);m=at(mul(ax(x,yA,z,[0,0,0]),HW.inv(Mr)),p0)}
   else if(d.t==='sk'||d.t==='sk2'){const e=d.s>0?'':'R',tg=P[BI[e+'tg']],pr=at(pel,pt(pel,[d.s*B.hw,0,0]));if(d.t==='sk'){let x=mixM(pr,tg,-tg[5]>.05?max(d.k,.96):d.k);const lg=clamp(-vl[2]*.02,-.12,.12);m=mul(at(x,[pr[9],pr[10],pr[11]]),rx(lg*-1+wind(d.i,1)*.012))}else{const k=P[d.i-1],q=mul(k,Tr(0,d.p[1]-B.hip,0)),sh=P[BI[e+'sh']];const fl=clamp(V.dot([tg[3],tg[4],tg[5]],[sh[6],sh[7],sh[8]]),-.9,.9);m=mul(q,mul(rx(clamp(fl*.45+abs(run)*.1,-.1,.5)+wind(d.i+3,1)*.03),Tr(0,0,0)))}}
   else if(d.t==='spin'){const a=T*(d.sp??1)+(o.fire||o.ult?T*(d.sf||0):0)+(d.ph||0);m=mul(par(),d.a==='x'?rx(a):d.a==='y'?ry(a):rz(a));if(d.tl)m=mul(par(),mul(mul(rx(d.tl[0]),rz(d.tl[1]||0)),d.a==='x'?rx(a):d.a==='y'?ry(a):rz(a)))}
   else if(d.t==='float'){const k=d.k||1;m=mul(par(),mul(Tr(sin(T*.7*k+d.i)*(d.d??.01)*.6,sin(T*1.3*k+d.i*1.9)*(d.d??.01),0),mul(ry(sin(T*.5*k+d.i)*(d.r0??.12)+(d.sp||0)*T),rz(sin(T*.8*k+d.i)*(d.r0??.12)*.6))))}
   else if(d.t==='orbit'){const a=T*(d.sp??1)*(o.fire?1.7:1)+(d.ph||0),q=par(),r=d.R,c=V.sub(d.c||[0,0,0],d.p);m=mul(q,mul(Tr(c[0]+cos(a)*r*(d.a==='z'?1:1),c[1]+(d.a==='z'?sin(a)*r:sin(a+(d.ti||0))*(d.up||0)*r),c[2]+(d.a==='z'?0:sin(a)*r)),ry(a*-1)))}
   else if(d.t==='flap'){const a=(d.d??.08)*sin(T*(d.sp??1.6)+(d.ph||0))+(d.run||0)*rn+(d.air||0)*air+(o.fire?d.fi||0:0);m=mul(par(),d.a==='x'?rx(a*(d.s||1)):d.a==='y'?ry(a*(d.s||1)):rz(a*(d.s||1)))}
   else m=par();P[d.i]=m}
  st.y0=o.yaw;if(!st.ch)st.ch={};return{P,hands,S}};
 /* where both hands close round a weapon whose frame is gm */
 const grip=(it,gm,k,rl,one,use)=>{const wk=shapeOf(it),bl=it.k==='B',gun=GUNT.includes(it.base),pis=it.base==='pistol',dv=p=>pt(gm,V.mul(p,k)),ax2=a=>V.norm(dir(gm,a)),w=WGRIP[wk]||[.02,-.03,.26];let L=null,R=null;
  /* right hand */
  if(wk==='fists'||wk==='none'){R={p:dv([0,0,-.02]),a:ax2([0,1,0]),c:1.45,e:1};L={p:dv(w),a:ax2([0,1,0]),c:1.45,e:1}}
  else if(wk==='shield'){R={p:dv([-.08,-.06,-.02]),a:ax2([.2,1,0]),c:1.3,e:1.1};L={p:dv([.14,.1,-.02]),a:ax2([-.2,1,0]),c:1.3,e:1.1}}
  else if(bl){R={p:dv([0,0,0]),a:ax2([0,0,1]),c:1.38,e:1.05};L=wk==='dual'?{p:dv(w),a:ax2([0,0,1]),c:1.38,e:1.05}:wk==='knife'||one?null:{p:dv(w),a:ax2([0,0,1]),c:1.38,e:1}}
  else if(wk==='staff'){R={p:dv([0,0,0]),a:ax2([0,1,0]),c:1.35,e:1};L=null}
  else if('bow'===wk){R={p:dv([0,-.06,-.02]),a:ax2([0,1,.3]),c:1.25,e:1};L={p:dv(w),a:ax2([.55,.1,.8]),c:1,e:.7}}
  else if(wk==='gaunt'){R={p:dv([0,0,0]),a:ax2([0,1,0]),c:1.2,e:1};L={p:dv(w),a:ax2([0,1,0]),c:.8,e:1}}
  else{R={p:dv([0,-.066,-.016]),a:ax2([0,.96,.3]),c:1.22,e:.9};L=gun?{p:dv([w[0]*.3,w[1]-.012,w[2]]),a:ax2([.62,.12,.78]),c:.95,e:.75}:pis?{p:dv([.018,-.075,.0]),a:ax2([0,.95,.3]),c:1.15,e:.9}:null;if(one)L=null}
  if((wk==='staff'||!gun&&!pis&&!bl)&&use)L={p:dv(w),a:ax2([.3,.9,.2]),c:.5,e:.9};
  if(rl>0&&(gun||pis)&&L){const m=WF.mag(it.id,{rl});if(m){const t=V.add(dv(m),dir(gm,[.02,-.03,0]));L.p=V.lerp(L.p,t,clamp(min(rl*9,(1-rl)*4.5),0,1));L.a=V.norm(V.lerp(L.a,ax2([.1,.95,.3]),.8))}}
  return{R,L}};
 /* ---- where the weapon is, and how the hands close round it ---- */
 const hold=(g,h,o,hp)=>{const it=o.w,B=g.B,A=g.R.an||{},T=o.time||0,lob=o.pose==='lobby',vic=o.pose==='victory',pit=o.pitch||0,rc=o.recoil||0,bl=it.k==='B',wk=shapeOf(it),k=o._k,rel=o.rel||0,rl=o.rl||0;const yA=B.yS-.005+(hp-B.hip),gun=GUNT.includes(it.base),pis=it.base==='pistol',bd=(B.dk-1)*.12;let gm,ry0=0,one=0;
  if(lob||vic){const q=A.hold||(bl?(wk==='fists'||wk==='none'?'fist':wk==='dual'||wk==='knife'?'low2':wk==='shield'?'shield':POLE2.includes(wk)?'pole':'tip'):wk==='staff'?'staff':gun?(vic?'up':A.gun||'low'):'one');
   if(q==='low'){gm=mul(Tr(0,yA,0),mul(rx(.42),mul(ry(.98),Tr(-.03-bd*.4,-.17,.27+bd))));ry0=.1}
   else if(q==='up'||q==='shoulder'){gm=mul(Tr(-B.sh-.09,yA-.22,.17+bd),mul(ry(.25),mul(rx(-1.12),rz(.15))));one=1;ry0=.06}
   else if(q==='pole'){gm=mul(Tr(-B.sh-.17,yA-.36,.13),mul(ry(.2),rx(-1.5)));one=1}
   else if(q==='tip'){gm=mul(Tr(-B.sh-.1,yA-.5,.06),mul(ry(-.25),rx(.95)));one=1}
   else if(q==='staff'){gm=mul(Tr(-B.sh-.16,yA-.3,.16),mul(ry(.1),rz(.06)));one=1}
   else if(q==='fist'){gm=mul(Tr(-.15,yA-.16,.3),rx(-.9))}
   else if(q==='low2'){gm=mul(Tr(-B.sh-.05,yA-.47,.12),mul(ry(-.1),rx(.5)));one=0}
   else if(q==='shield'){gm=mul(Tr(0,yA-.24,.3),M.id())}
   else{gm=mul(Tr(-B.sh+.02,yA-.3,.3+bd),mul(ry(.3),rx(-.12)));one=1}}
  else if(bl){const sw=swingPose(it,o.ml),two=!(wk==='fists'||wk==='none'||wk==='dual'||wk==='knife');gm=mul(Tr(0,yA-.02,0),mul(rx(-pit*.8),mul(ry(sw[0]),mul(Tr(two?-.05:-.15,-.16,.36+sw[2]+bd*.6),rx(sw[1])))));ry0=sw[0]*.42}
  else if(gun){gm=mul(Tr(0,yA,0),mul(rx(-pit),mul(Tr(-.115-(B.sh-.17)*.35,.0+(rel?-.07:0),.285+bd*.9-rc*.05),mul(rx(rel?.34*sin(min(1,rel*3)*1.57):-rc*.06),rz(rel?-.4:0)))));ry0=-.5}
  else if(pis){gm=mul(Tr(0,yA,0),mul(rx(-pit),mul(Tr(-.05,.005+(rel?-.08:0),.42+bd*.6-rc*.05),mul(rx(rel?.5*sin(min(1,rel*3)*1.57):-rc*.2),rz(rel?-.4:0)))));ry0=-.08}
  else if(wk==='staff'){gm=mul(Tr(0,yA,0),mul(rx(-pit*.7),Tr(-.17-(B.sh-.17)*.6,-.14,.33+bd*.6-rc*.04)));ry0=-.15}
  else{gm=mul(Tr(0,yA,0),mul(rx(-pit),mul(Tr(-.14-(B.sh-.17)*.5,-.07,.36+bd*.6-rc*.05),rx(-rc*.1))));ry0=.1}
  const{R,L}=grip(it,gm,k,rl,one,(o.fire||o.cast)&&!lob&&!vic);
  return{gm,R,L,ry0,one}};
 /* your own arms in first person: the same sleeves and gloves as outside. cm camera frame (x left, y up, z ahead), gm the weapon in it, both hands from grip() unless given */
 const FPK=.66;const own=(T,h,skin,o)=>{const g=rig(h,skin),B=g.B,l=level(g,o.lod|0),K=look(g,skin,l),iv=HW.inv(o.cm),P=[],un=M.s(1/FPK,1/FPK,1/FPK),gl=o.gm&&mul(un,mul(iv,o.gm));keep('b:'+l+':'+g.k,l,T0());const q=gl?grip(o.w,gl,o.k||1,o.rl||0,o.one,o.use):{R:null,L:null};const loc=p=>V.mul(p,1/FPK);for(const s of[1,-1]){let t=s>0?q.L:q.R;const f=s>0?o.L:o.R;if(f)t={w:loc(f.p),a:f.a||[0,1,0],c:f.c??.5,e:1,bk:f.bk};if(!t)t={w:[s*.34,-.62,.34],a:[0,1,.3],c:.6,e:1};const p=t.p||t.w,s0=[s*.17+(s<0?-.02:.03),-.56,.0],d=V.sub(p,s0),L=V.len(d),sh=L>.5?V.mad(p,V.mul(d,-1/L),.5):s0;t.h=[s*.55,-1,-.25];arm(B,P,t,s,sh,[1,0,0,0,1,0,0,0,1,0,0,0])}
  const root=mul(o.cm,M.s(FPK,FPK,FPK)),st=o.st,bf=st.fb||(st.fb=new Float32Array(SKB*12));for(const n of['ua','fa','ha','f1','f2','tb','Rua','Rfa','Rha','Rf1','Rf2','Rtb']){const i=BI[n],m=mul(mul(root,P[i]),g.iv[i]),k=i*12;for(let r=0;r<3;r++){bf[k+r*4]=m[r];bf[k+r*4+1]=m[3+r];bf[k+r*4+2]=m[6+r];bf[k+r*4+3]=m[9+r]}}T.sk.push({m:'b:'+l+':'+g.k,B:bf,C:K.C,M:K.M,pt:20,fl:o.fl||0,arm:1})};
 const POLE2=['spear','quarter','scythe','hammer','axe','great'];
 return{own,grip,rig,look,pose,hold,KN,slots,W,level,ready,keep,make:mesh,/* metres for two steps: short when walking, long when running */stride:v=>1.15+min(1.95,v*.3),lodOf(d,me){const q=App.q();return q==='high'?(me||d<4.5?0:d<17?1:2):q==='medium'?(me||d<12?1:2):d<7?1:2},warm(l){for(const[h,s,q]of l)ready(h,s,q)}}})();
/* o: {pos,yaw,pitch,sz,ph,spd,mv:[x,z],ground,vy,slide,recoil,rel,rl,cast,melee,ml,fire,dead,pat,time,pose,w,noWpn,lod,fin,flash,st,gaze,talk} */
function drawHero(B,h,skin,o){const g=HP.rig(h,skin),l=HP.level(g,o.lod|0,o.now),it=o.w||(h.sig?WEAPONS[h.sig]:WEAPONS[h.wpn])||WEAPONS.G01,hasW=!o.noWpn&&it&&!o.dead&&!o.melee&&!o.claw,S=o.sz||1,T=o.time||0,root=M.trs(o.pos[0],o.pos[1],o.pos[2],0,o.yaw,0,S,S,S);o.w=it;o._gp=null;o._k=.92;o._cy=0;
 if(hasW){const hipd=o.slide>0?(o.spd<2.2?-.3:-.42)*.9:0,q=HP.hold(g,h,o,g.B.hip+hipd-(o.st&&o.st.sq||0)*.2);o._gp=q.gm;o._r=q.R;o._l=q.L;o._one=q.one;o._cy=q.ry0}
 const out=HP.pose(g,h,o),P=out.P,n=35+g.dl.length,key='b:'+l+':'+g.k,K=HP.look(g,skin,l),_u=HP.keep(key,l,T0()),bf=o.st?(o.st.bf=o.st.bf||new Float32Array(SKB*12)):new Float32Array(SKB*12);
 for(let i=0;i<n;i++){const m=M.mul(M.mul(root,P[i]),g.iv[i]),k=i*12;bf[k]=m[0];bf[k+1]=m[3];bf[k+2]=m[6];bf[k+3]=m[9];bf[k+4]=m[1];bf[k+5]=m[4];bf[k+6]=m[7];bf[k+7]=m[10];bf[k+8]=m[2];bf[k+9]=m[5];bf[k+10]=m[8];bf[k+11]=m[11]}
 /* the lights on the suit breathe, and flare up while firing */
 const s=SKINS[skin]||SKINS[0],pu=(s.anim?1.05+.5*Math.sin(T*3+h.n):1+.1*Math.sin(T*2.1+h.n))*(o.fire||o.cast?1.35:1)*(o.dead?Math.max(.06,1-o.dead):1);let C=K.C;if(K.E.length){C=o.st?(o.st.C=o.st.C&&o.st.ck===K?o.st.C:new Float32Array(K.C)):new Float32Array(K.C);if(o.st)o.st.ck=K;K.E.forEach((i,j)=>C[i*4+3]=K.c0[j]*pu)}
 const pt=o.pat||20;if(pt>22.5)B.rv=1;B.sk.push({m:key,B:bf,C,M:K.M,pt,fl:o.flash||0});
 if(o.tc){const c=M.mul(root,P[2]);B.add('bev',M.mul(c,M.trs(0,g.B.yS-.1-(g.B.y0+.53*g.B.sp),-.13*g.B.dk-.02,0,0,0,g.B.sh*.8,.05,.03)),o.tc,3,.5,0,1,pt)}
 if(hasW)drawWeapon(B,it,M.mul(root,o._gp),finPal(palette(h,skin),o.fin),{pt,T,rec:o.recoil||0,ch:o.fire,k:.92,lod:o.lod?1:0,rl:o.rl});
 if(g.R.fx)g.R.fx(B,h,o,(b,p)=>M.mul(root,M.mul(P[g.bone(b)],M.t(...(p||[0,0,0])))),T);
 const gun=hasW?M.pt(M.mul(root,o._gp),V.mul(WF.tip(it.id),.92)):null;if(o.st)o.st.gun=gun;return{gun,chest:M.pt(root,[P[2][9],P[2][10]+.12,P[2][11]]),P,root,g}}
