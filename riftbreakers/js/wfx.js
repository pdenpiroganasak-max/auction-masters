'use strict';
/* LOST FRONTIER: RIFTBREAKERS — what a shot looks like: flash, trail and impact, one character per family of weapons.
   Everything here is small, short and made of a few particles; on Low it is thinned out with the rest (Particles.scale). Nothing here changes damage. */
const WFX=(()=>{
 const TH={};const set=(t,l)=>l.split(' ').forEach(w=>TH[w]=t);
 set('pulse','G01 G16 P01 P20 P22 X01');set('burst','G02 P02 P04 P03');set('arc','G03 G13 P05 X03 M03 M11 X19');set('scatter','G05');set('beam','G06 P17 G20 M06');set('rift','G07 G23 P10 M07 M13 M18 X09');
 set('nova','G08 P24 X05 M23');set('cry','G09 P11 M08');set('comet','G10 P12');set('sun','G11 P07 M09');set('ice','G12 P06 M02 M10 X18');set('grav','G14 P13 M04 X20');set('prism','G15 P08 M15 M24');set('echo','P09 X08');set('ghost','G17 P14');
 set('rock','G18 P19 M14');set('vec','G19 P15 X07');set('vortex','G21 P18 M12');set('light','G22 P16 P25 G25 M21 M25 M19');set('heat','G24 P23');set('quiet','P21 X06');set('kiln','X04 M01 M20');set('tox','X10');set('pix','X12');set('shell','X13');set('hex','X14 M17 M22 M05');set('life','X16 M16');
 const of=W=>TH[W.id]||'pulse',R=()=>Math.random()-.5,P=()=>App.P,n=k=>Math.max(1,Math.round(k*P().scale));
 const WH=[1,1,1],FIRE=[1.6,.55,.12],SMK=[.34,.34,.36],ICE=[.7,1.05,1.3];
 const add=(p,v,s,c,l,o)=>P().add({p:p.slice(),v,s,c,l,g:0,dr:1.5,k:0,a:1,...o});
 const cone=(p,d,k,sp,w,s,c,l,o)=>{for(let i=n(k);i--;)add(p,V.mul(V.add(d,[R()*w,R()*w,R()*w]),sp*(.4+Math.random())),s*(.6+Math.random()*.7),c,l*(.5+Math.random()*.8),o)};
 const spark=(p,d,k,L,c,w=.016)=>{for(let i=n(k);i--;){let a=p;for(let j=0;j<3;j++){const b=V.add(a,V.mul(V.add(V.mul(d,.7),[R()*1.5,R()*1.5,R()*1.5]),L/3));P().beam(a,b,c,w,.07,{a:1.5});a=b}}};
 const star=(p,s,c,l=.06,a=1.5)=>add(p,[0,0,0],s,c,l,{k:4,a,dr:0});
 const ring=(p,s,c,l,g)=>P().ring(p,c,s,l,g);
 /* flash at the muzzle. z: 1 in others' hands, .3 for your own view; d: direction of the shot; h: how heavy the shot is */
 const flash=(W,p,d,c,z,h=1)=>{const t=of(W),f=V.mad(p,d,.05*z),S=z*(.95+.35*h);switch(t){
  case'arc':star(f,.28*S,c,.05);spark(f,d,3,.5*z,c,.02*z);break;
  case'scatter':star(f,.44*S,c,.06);cone(f,d,7,7*z+2,.5,.05*z,FIRE,.16,{st:.03});cone(f,d,3,1.6*z,.5,.16*z,SMK,.5,{k:3,a:.5});break;
  case'beam':add(f,[0,0,0],.2*S,c,.05,{a:1.1});if(Math.random()<.4)ring(f,.1*z,c,.14,1.6*z);break;
  case'rift':case'hex':star(f,.24*S,c,.07);ring(f,.26*z,c,.16,-1.4*z);cone(f,d,3,1.6*z,1.4,.06*z,c,.3,{dr:4});break;
  case'nova':star(f,.5*S,c,.08,1.7);star(f,.26*S,WH,.05);for(let i=0;i<n(5);i++){const a=i*TAU/5;add(f,V.add(V.mul(d,1.5*z),[Math.cos(a)*1.6*z,Math.sin(a)*1.6*z,0]),.05*z,c,.22,{k:4})}break;
  case'cry':star(f,.22*S,c,.05);cone(f,d,5,5*z+1,.7,.04*z,c,.22,{st:.045,g:-5});break;
  case'comet':star(f,.32*S,FIRE,.06);cone(f,d,4,4*z+1,.5,.1*z,FIRE,.2,{dr:3});cone(f,V.mul(d,-1),2,1.2*z,.7,.13*z,SMK,.45,{k:3,a:.4});break;
  case'sun':star(f,.34*S,c,.07);add(f,[0,0,0],.34*S,c,.1,{a:.6});cone(f,d,3,2*z+.5,.6,.05*z,[1.5,.9,.3],.35,{g:.8});break;
  case'ice':star(f,.2*S,ICE,.05);cone(f,d,4,1.9*z+.6,.8,.13*z,[.5,.72,.85],.42,{k:3,a:.35});cone(f,d,3,3*z,.9,.03*z,ICE,.3,{k:4,g:-2});break;
  case'grav':ring(f,.36*z,c,.2,-1.7*z);ring(f,.24*z,c,.16,-1.2*z);add(f,[0,0,0],.18*S,c,.09,{a:1.2});break;
  case'prism':star(f,.26*S,WH,.05);for(const[q,i]of[[[1.4,.35,.4],0],[[1.4,1.2,.4],1],[[.35,.9,1.5],2]])add(V.add(f,[0,(i-1)*.04*z,0]),V.mul(V.add(d,[(i-1)*.2,0,0]),2*z),.1*z,q,.12,{});break;
  case'echo':for(let i=0;i<3;i++)ring(V.mad(f,d,i*.09*z),.08*z+i*.05*z,c,.14+i*.05,2.2*z);break;
  case'ghost':add(f,[0,0,0],.24*S,c,.12,{a:.5});cone(f,d,3,.9*z,.9,.15*z,[.45,.4,.55],.5,{k:3,a:.3});break;
  case'rock':star(f,.5*S,FIRE,.08);cone(f,d,6,4*z+1,.7,.06*z,FIRE,.4,{g:-7,st:.02});cone(f,d,4,1.8*z,.8,.26*z,SMK,.7,{k:3,a:.5});break;
  case'kiln':star(f,.42*S,FIRE,.07);cone(f,d,7,4*z+1,.5,.16*z,FIRE,.24,{dr:4,g:1.5});cone(f,d,2,1.5*z,.6,.24*z,SMK,.6,{k:3,a:.4});break;
  case'vec':P().beam(V.mad(f,d,-.05*z),V.mad(f,d,.45*z),c,.05*S,.06,{a:1.6});star(f,.16*S,WH,.04);break;
  case'vortex':for(let i=0;i<n(6);i++){const a=i*TAU/6;add(V.add(f,[Math.cos(a)*.1*z,Math.sin(a)*.1*z,0]),V.add(V.mul(d,2*z),[-Math.sin(a)*1.8*z,Math.cos(a)*1.8*z,0]),.05*z,c,.24,{dr:2})}star(f,.18*S,c,.05);break;
  case'light':star(f,.62*S,c,.08,1.3);star(f,.3*S,WH,.05,1.4);P().beam(f,V.mad(f,d,.6*z),WH,.02*S,.07,{a:1.3});break;
  case'heat':star(f,.26*S,V.lerp(c,WH,.25),.045);cone(f,d,2,5*z,.5,.04*z,FIRE,.14,{st:.03});if(Math.random()<.3)cone(f,[0,1,0],1,.7*z,.3,.12*z,SMK,.5,{k:3,a:.3});break;
  case'quiet':cone(f,d,2,.8*z,.5,.1*z,SMK,.4,{k:3,a:.28});break;
  case'tox':add(f,[0,0,0],.18*S,c,.06);cone(f,d,4,3*z,.8,.05*z,c,.35,{g:-6});break;
  case'pix':for(let i=0;i<n(6);i++)add(f,V.mul(V.add(d,[R()*.9,R()*.9,R()*.9]),3*z),.045*z,[[1.5,.35,.3],[.35,1.3,.6],[1.5,1.2,.3]][i%3],.22,{k:5});break;
  case'shell':star(f,.36*S,[1.5,.8,.4],.06);cone(f,d,4,2*z,.6,.22*z,SMK,.6,{k:3,a:.5});break;
  case'life':add(f,[0,0,0],.24*S,c,.12,{a:.9});cone(f,[0,1,0],2,1*z,.8,.05*z,c,.5,{g:1});break;
  case'burst':star(f,.25*S,c,.045);cone(f,d,2,6*z,.35,.035*z,c,.12,{st:.03});break;
  default:star(f,.28*S,c,.05);P().beam(f,V.mad(f,d,.24*z),c,.045*S,.05,{a:1.3})}};
 /* where a shot lands; nn: the way the surface looks */
 const hit=(W,p,nn,c)=>{switch(of(W)){
  case'arc':spark(p,nn,2,.7,c,.02);break;case'nova':star(p,.5,c,.1);cone(p,nn,4,4,1.2,.06,c,.3,{k:4,g:-3});break;case'cry':cone(p,nn,4,4,1,.05,c,.35,{st:.05,g:-9});break;
  case'comet':case'kiln':case'rock':case'sun':cone(p,nn,4,2.6,1,.11,FIRE,.35,{g:1.5,dr:3});break;case'ice':cone(p,nn,4,1.4,1.1,.2,[.45,.68,.8],.5,{k:3,a:.35});cone(p,nn,3,3,1.1,.045,ICE,.4,{k:4,g:-5});break;
  case'grav':case'rift':case'hex':ring(p,.7,c,.22,-3);break;case'echo':ring(p,.1,c,.25,3);ring(p,.05,c,.35,2);break;case'vortex':for(let i=0;i<n(5);i++){const a=i*TAU/5;add(V.add(p,[Math.cos(a)*.25,0,Math.sin(a)*.25]),[-Math.sin(a)*2,1.2,Math.cos(a)*2],.06,c,.35,{dr:2})}break;
  case'light':star(p,.55,c,.1,1.2);add(p,[0,0,0],.3,c,.2,{a:.6});break;case'prism':cone(p,nn,1,3,1,.06,[1.4,.35,.4],.3,{});cone(p,nn,1,3,1,.06,[.35,.9,1.5],.3,{});cone(p,nn,1,3,1,.06,[1.3,1.1,.4],.3,{});break;
  case'ghost':add(p,[0,.3,0],.3,c,.35,{a:.35});break;case'heat':cone(p,nn,2,4,1,.045,FIRE,.25,{st:.03,g:-5});break;case'pix':for(let i=0;i<n(5);i++)add(p,V.mul(V.add(nn,[R()*1.6,R()*1.6,R()*1.6]),2.4),.06,c,.4,{k:5,g:-7});break;case'tox':cone(p,nn,4,2,1.2,.07,c,.5,{g:-6});break;case'vec':star(p,.3,c,.07);break;case'quiet':break;default:cone(p,nn,2,3,1,.05,c,.2,{st:.03})}};
 /* behind a flying projectile, called every frame */
 const trail=(W,q,d,c,T)=>{if(P().scale<.5&&Math.random()<.5)return;const b=V.mad(q,d,-.25);switch(of(W)){
  case'comet':case'kiln':case'rock':add(b,[R()*.6,R()*.6,R()*.6],.2,FIRE,.22,{dr:3});if(Math.random()<.35)add(b,[0,.4,0],.2,SMK,.6,{k:3,a:.35,gr:.3});break;
  case'cry':case'vec':case'tox':P().beam(V.mad(q,d,-.9),q,c,.05,.08,{a:.8});break;case'nova':add(V.add(b,[R()*.3,R()*.3,R()*.3]),[0,-.4,0],.07,c,.5,{k:4});add(b,[0,0,0],.14,c,.16);break;
  case'rift':case'grav':case'hex':add(V.add(b,[R()*.5,R()*.5,R()*.5]),V.mul(d,2),.08,c,.3,{dr:4});break;case'vortex':{const a=T*22;add(V.add(b,[Math.cos(a)*.22,Math.sin(a)*.22,0]),[0,0,0],.08,c,.28);add(V.add(b,[-Math.cos(a)*.22,-Math.sin(a)*.22,0]),[0,0,0],.08,c,.28);break}
  case'pix':add(b,[0,0,0],.07,c,.3,{k:5});break;case'shell':add(b,[R()*.3,.3,R()*.3],.17,SMK,.55,{k:3,a:.45,gr:.35});break;case'ice':add(b,[R()*.3,R()*.3,R()*.3],.16,[.5,.72,.85],.35,{k:3,a:.35});break;default:if(Math.random()<.5)add(b,[0,0,0],.13,c,.25,{a:.7})}};
 /* the projectile itself; true if it drew something */
 const proj=(B,F,p,T)=>{const W=p.W;if(!W||p.mesh&&p.mesh!=='shell'&&p.mesh!=='arrow')return 0;const c=p.col,q=p.p,d=V.norm(p.v),y=Math.atan2(d[0],d[2]),x=-Math.asin(clamp(d[1],-1,1)),m=M.trs(q[0],q[1],q[2],x,y,0,1,1,1);const a=(k,X,Y,Z,ax,ay,az,sx,sy,sz,col,g=0,ro=.3,me=.3,pa=20)=>B.add(k,M.mul(m,M.trs(X,Y,Z,ax,ay,az,sx,sy,sz)),col,g,ro,me,1,pa),f=(k,sx,sy,sz,g,pa=2)=>F.add(k,M.mul(m,M.trs(0,0,0,0,0,0,sx,sy,sz)),c,g,0,0,1,pa);
  switch(of(W)){
  case'cry':a('cry',0,0,0,1.57,T*9,0,.13,.72,.13,c,1.4,.08,0,20.2);break;
  case'comet':a('rock',0,0,0,T*9,T*5,0,.3,.3,.3,[.5,.25,.12],.6,.8);f('sph',.55,.55,1.1,.9);a('cry',0,0,-.3,-1.57,0,0,.24,.8,.24,FIRE,1.3);break;
  case'rift':a('sph',0,0,0,0,0,0,.2,.2,.2,[.02,.01,.04],0,.1);a('tor',0,0,0,1.57,0,T*8,.5,.5,.5,c,2.2);a('tor',0,0,0,T*6,0,0,.4,.3,.4,c,1.4);f('sph',.7,.7,.7,.6,6);break;
  case'grav':a('sph',0,0,0,0,0,0,.34,.34,.34,[.012,.01,.02],0,.08,.2);a('rng',0,0,0,.5,T*3,0,.95,2,.95,c,2);a('rng',0,0,0,-.5,-T*2,.4,.75,2,.75,c,1.5);f('sph',.6,.6,.6,.7);break;
  case'rock':a('rock',0,0,0,T*5,T*3,0,.5,.5,.5,[.16,.11,.09],0,.9);a('rock',0,0,0,T*5+.5,T*3,0,.44,.44,.44,FIRE,1.6);f('sph',.9,.9,1.3,.8);break;
  case'kiln':a('sph',0,0,0,0,0,0,.26,.26,.36,[1.5,.8,.3],2.2);f('sph',.7,.7,1,1.1,6);break;
  case'vec':a('cry',0,0,0,1.57,0,0,.12,.7,.05,c,1.9);for(const s of[-1,1])a('bev',s*.1,0,-.2,0,s*.5,0,.16,.014,.2,[.75,.8,.95],0,.3,.9);break;
  case'vortex':for(let i=0;i<3;i++)a('tor',0,0,-i*.17,1.57,0,T*14+i,.4-i*.1,.34,.4-i*.1,c,1.8-i*.3);break;
  case'nova':a('cry',0,0,0,0,0,T*9,.09,.56,.09,c,2.6);a('cry',0,0,0,0,0,T*9+1.57,.09,.56,.09,c,2.6);f('sph',.6,.6,.6,.8);break;
  case'tox':a('cyl',0,0,-.25,1.57,0,0,.035,.8,.035,[.12,.2,.05],0,.5);a('cry',0,0,.22,1.57,0,0,.13,.34,.13,c,2);for(let i=0;i<3;i++)a('bev',Math.cos(i*2.1)*.05,Math.sin(i*2.1)*.05,-.58,0,0,i*2.1,.1,.01,.16,[.8,.78,.4],0,.5);break;
  case'pix':a('box',0,0,0,T*3,T*2,0,.2,.2,.2,c,1.2);a('box',0,0,-.24,0,0,0,.12,.12,.12,c,.8);break;
  case'shell':a('cyl',0,0,0,1.57,0,0,.2,.34,.2,[.3,.32,.18],0,.5,.3);a('sph',0,0,.17,0,0,0,.2,.2,.24,[.8,.65,.2],0,.4,.4);a('cyl',0,0,-.19,1.57,0,0,.14,.05,.14,FIRE,3);break;
  default:return 0}return 1};
 return{of,flash,hit,trail,proj,TH}})();
