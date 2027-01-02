/* Drawing. WebGL2, written for this world: layered ground, lit objects with two shadow maps, water, sky, glow. */
'use strict';
const M4={persp:(f,a,n,r)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])},
 mul:(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 /* rotation only: the shaders work relative to the eye */
 view:(f)=>{const u=Math.abs(f[1])>.999?[0,0,1]:[0,1,0];let s=[f[1]*u[2]-f[2]*u[1],f[2]*u[0]-f[0]*u[2],f[0]*u[1]-f[1]*u[0]];const l=Math.hypot(...s);s=s.map(v=>v/l);const p=[s[1]*f[2]-s[2]*f[1],s[2]*f[0]-s[0]*f[2],s[0]*f[1]-s[1]*f[0]];return new Float32Array([s[0],p[0],-f[0],0,s[1],p[1],-f[1],0,s[2],p[2],-f[2],0,0,0,0,1])},
 ortho:(r,n,f)=>new Float32Array([1/r,0,0,0,0,1/r,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1])};
const COMMON=`
precision highp float;precision highp sampler2DArray;precision highp sampler2DShadow;
uniform vec3 uCam,uSun,uSunC,uAmb,uGnd,uZen,uHor,uFogC;uniform vec4 uMisc;uniform vec4 uWx;/* misc: time, night, fog density, quality. wx: cloud, aurora, stars, wetness */
uniform sampler2D tNoise;
vec3 skyC(vec3 d){float h=max(d.y,0.);float s=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.62,h),.62));float day=1.-uMisc.y;
 c+=uSunC*(.05*pow(s,6.)+.11*pow(s,48.))*(.35+.65*smoothstep(-.06,.12,uSun.y));return c;}
vec3 fogIt(vec3 c,vec3 p,float l){float hh=p.y+uCam.y;float b=.0045;float f=uMisc.z*exp(-max(uCam.y,0.)*b)*(abs(p.y)<.01?l:l*(1.-exp(-p.y*b))/(p.y*b));f=1.-exp(-min(f,40.));vec3 d=p/max(l,.001);vec3 k=skyC(normalize(vec3(d.x,abs(d.y)*.35+.02,d.z)));return mix(c,mix(k,uFogC,.35),clamp(f,0.,1.));}
`;
const LIGHT=`
uniform sampler2DShadow tSh0,tSh1;uniform mat4 uSh0,uSh1;uniform vec4 uLampP[8];uniform vec3 uLampC[8];uniform int uLamps;
float sh1(sampler2DShadow t,vec3 q,float px){vec2 e=vec2(px);float s=0.;s+=texture(t,q+vec3(-e.x,-e.y,0.)*.75);s+=texture(t,q+vec3(e.x,-e.y,0.)*.75);s+=texture(t,q+vec3(-e.x,e.y,0.)*.75);s+=texture(t,q+vec3(e.x,e.y,0.)*.75);
#ifdef HQ
 s+=texture(t,q);s+=texture(t,q+vec3(1.6*e.x,0.,0.));s+=texture(t,q-vec3(1.6*e.x,0.,0.));s+=texture(t,q+vec3(0.,1.6*e.y,0.));s+=texture(t,q-vec3(0.,1.6*e.y,0.));return s/9.;
#else
 return s*.25;
#endif
}
float shadow(vec3 p,vec3 n){float nl=dot(n,uSun);if(nl<=0.)return 0.;vec3 o=p+n*(.06+.16*(1.-nl));vec3 q=(uSh0*vec4(o,1.)).xyz*.5+.5;float l=length(p);float a=1.;
 vec2 e=abs(q.xy-.5);if(max(e.x,e.y)<.47&&q.z<1.)a=sh1(tSh0,q,SHPX);else{o=p+n*(.25+.8*(1.-nl));q=(uSh1*vec4(o,1.)).xyz*.5+.5;e=abs(q.xy-.5);float m=max(e.x,e.y);if(m<.49&&q.z<1.)a=mix(sh1(tSh1,q,SHPX),1.,smoothstep(.4,.49,m));}
 return a;}
/* one place where light meets a surface */
vec3 lit(vec3 alb,vec3 n,vec3 p,float rough,float spec,float ao,float trans){vec3 v=-normalize(p);float nl=max(dot(n,uSun),0.);float s=shadow(p,n);
 vec3 wp=p+uCam;float cl=texture(tNoise,wp.xz*.00022+uMisc.x*.0006).r;s*=mix(1.,smoothstep(.72,.42,cl)*.75+.25,uWx.x);
 vec3 h=normalize(v+uSun);float nh=max(dot(n,h),0.),a2=rough*rough;a2*=a2;float d=nh*nh*(a2-1.)+1.;float D=a2/(d*d*3.14159+1e-5);float fr=.04+.96*pow(1.-max(dot(h,v),0.),5.);
 vec3 amb=mix(uGnd,uAmb,n.y*.5+.5);vec3 c=alb*(uSunC*nl*s+amb*ao);
 c+=alb*uSunC*trans*pow(max(dot(-v,uSun),0.),3.)*s*.9+alb*uSunC*trans*.22*(1.-nl)*max(s,.3);
 c+=uSunC*min(D*fr*spec,8.)*nl*s*.5;
 float rim=pow(1.-max(dot(n,v),0.),4.);c+=skyC(reflect(-v,n))*rim*spec*.35*ao;
 for(int i=0;i<8;i++){if(i>=uLamps)break;vec3 L=uLampP[i].xyz-p;float q=dot(L,L),r=uLampP[i].w;if(q<r*r){float k=1.-q/(r*r);k*=k;c+=alb*uLampC[i]*k*(max(dot(n,normalize(L)),0.)*.8+.2)/(1.+q*.05);}}
 return c;}
`;
const VS_GND=`#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aA;layout(location=3)in vec4 aB;layout(location=4)in vec4 aC;
uniform mat4 uVP;uniform vec3 uO;out vec3 vP,vN;out vec4 vA,vB,vC;void main(){vP=aP+uO;vN=aN.xyz;vA=aA;vB=aB;vC=aC;gl_Position=uVP*vec4(vP,1.);}`;
const FS_GND=(q)=>`#version 300 es
${q}${COMMON}${LIGHT}
uniform sampler2DArray tAlb,tRel;uniform sampler2D tCity;uniform vec4 uCity;/* x,z,size,on */uniform vec3 uCityT,uCityT2;
in vec3 vP,vN;in vec4 vA,vB,vC;out vec4 o;
vec2 X0,Y0;
void main(){vec3 wp=vP+uCam;vec3 N=normalize(vN);float l=length(vP);
 float W[8];W[0]=vA.x;W[1]=vA.y;W[2]=vA.z;W[3]=vA.w;W[4]=vB.x;W[5]=vB.y;W[6]=vB.z;W[7]=vB.w;
 float road=vC.w;vec2 xz=wp.xz;X0=dFdx(xz);Y0=dFdy(xz);vec3 DXw=dFdx(wp),DYw=dFdy(wp);
 float mac=texture(tNoise,xz*.0031).r,mic=texture(tNoise,xz*.021).g;
 vec2 cu=(xz-uCity.xy)/uCity.z+.5;vec4 ct=vec4(0.);if(uCity.w>.5&&cu.x>0.&&cu.y>0.&&cu.x<1.&&cu.y<1.){ct=texture(tCity,cu);ct.r=smoothstep(.42,.58,ct.r+(mic-.5)*.08);ct.g=smoothstep(.45,.55,ct.g);}
 float pave=max(ct.r,0.);
 vec3 al=vec3(0.);vec2 nn=vec2(0.);float hs=0.,tot=0.;float farK=smoothstep(40.,420.,l);
 float scl[8];scl[0]=.42;scl[1]=.34;scl[2]=.15;scl[3]=.3;scl[4]=.21;scl[5]=.23;scl[6]=.4;scl[7]=.1;
 vec3 B=pow(abs(N),vec3(5.));B/=B.x+B.y+B.z;
 for(int i=0;i<8;i++){float w=W[i]*(1.-pave);if(w<.02)continue;vec3 a;vec3 r;
  if(i==2){vec2 u=wp.zy*scl[2],v=wp.xy*scl[2],t=xz*scl[2];vec3 DX=DXw*scl[2],DY=DYw*scl[2];a=vec3(0.);r=vec3(0.);if(B.x>.05){a+=textureGrad(tAlb,vec3(u,2.),DX.zy,DY.zy).rgb*B.x;r+=textureGrad(tRel,vec3(u,2.),DX.zy,DY.zy).rgb*B.x;}if(B.z>.05){a+=textureGrad(tAlb,vec3(v,2.),DX.xy,DY.xy).rgb*B.z;r+=textureGrad(tRel,vec3(v,2.),DX.xy,DY.xy).rgb*B.z;}if(B.y>.05){a+=textureGrad(tAlb,vec3(t,2.),DX.xz,DY.xz).rgb*B.y;r+=textureGrad(tRel,vec3(t,2.),DX.xz,DY.xz).rgb*B.y;}a/=max(.3,B.x+B.y+B.z);
   vec3 a2=textureGrad(tAlb,vec3((B.x>B.z?u:v)*.11+.4,2.),(B.x>B.z?DX.zy:DX.xy)*.11,(B.x>B.z?DY.zy:DY.xy)*.11).rgb;a=mix(a,a2,.28+.55*farK);a*=mix(vec3(1.),vC.rgb*1.6,.55);}
  else{vec2 u=xz*scl[i];a=textureGrad(tAlb,vec3(u,float(i)),X0*scl[i],Y0*scl[i]).rgb;r=textureGrad(tRel,vec3(u,float(i)),X0*scl[i],Y0*scl[i]).rgb;vec2 u2=mat2(.8,.6,-.6,.8)*u*.137;vec3 a2=textureGrad(tAlb,vec3(u2,float(i)),X0*scl[i]*.137,Y0*scl[i]*.137).rgb;a=mix(a,a2,.3+.5*farK);if(i<2){a=mix(vec3(dot(a,vec3(.33))),a,.78);a*=vC.rgb*2.;}else if(i==4)a*=.86;if(i==3||i==7)a*=.91*mix(vec3(1.),vC.rgb*2.,.6);}
  a*=a;float hh=w*(.35+r.b)+w*w;hh=pow(hh,2.2);al+=a*hh;nn+=(r.rg-.5)*2.*hh;hs+=r.b*hh;tot+=hh;}
 al/=max(tot,1e-4);nn/=max(tot,1e-4);hs/=max(tot,1e-4);al*=.72+.56*mix(mic,mac,.35+.65*farK);
 if(road>.02&&pave<.99){float wv=road+(mic-.5)*.22;float k=smoothstep(.56,.72,wv)*(1.-pave);if(k>.01){float ly=vC.a>.0&&vN.y>-2.?6.:6.;vec2 u=xz*.4;vec3 a=textureGrad(tAlb,vec3(u,ly),X0*.4,Y0*.4).rgb;vec3 r=textureGrad(tRel,vec3(u,ly),X0*.4,Y0*.4).rgb;a*=a*mix(vec3(1.),vC.rgb*1.7,.35);float rut=1.-.25*smoothstep(.78,.84,wv)*smoothstep(.93,.87,wv);al=mix(al,a*rut,k);nn=mix(nn,(r.rg-.5)*2.,k);hs=mix(hs,r.b,k);}}
 if(pave>.01){vec2 u=xz*.46;vec3 a=textureGrad(tAlb,vec3(u,14.),X0*.46,Y0*.46).rgb;vec3 r=textureGrad(tRel,vec3(u,14.),X0*.46,Y0*.46).rgb;a=mix(a,textureGrad(tAlb,vec3(u*.21+.3,10.),X0*.1,Y0*.1).rgb*.82,.3);a*=a*mix(uCityT,uCityT2,ct.g);a*=.75+.5*mac;al=mix(al,a,pave);nn=mix(nn,(r.rg-.5)*2.,pave);hs=mix(hs,r.b,pave);}
 float nf=1.-smoothstep(30.,260.,l);vec3 T=normalize(vec3(N.y,-N.x,0.)+1e-5),Bt=cross(N,T);vec3 n=normalize(N-(vec3(1.,0.,0.)*nn.x+vec3(0.,0.,1.)*nn.y)*nf*.9);
 float ao=mix(1.,.45+.65*hs,nf);float snow=W[4]+W[7]*.6;float wetb=smoothstep(1.4,.1,wp.y)*step(-4.,wp.y);al*=1.-.45*wetb;float sp=mix(.16,1.,max(snow*.7,max(wetb,pave*.35+uWx.w*.6)));
 vec3 c=lit(al,n,vP,mix(.85,.45,clamp(max(wetb,W[7]),0.,1.)),sp,ao,0.);
 /* glowing cracks close to the crater of the volcano */
 float lava=vC.a<0.?0.:W[5]*smoothstep(.985,.999,vB.y)*0.;c+=vec3(1.6,.32,.04)*lava;
 o=vec4(fogIt(c,vP,l),1.);}`;
/* objects: aC.a names the material. 0-15 a layer of the picture stack, 16 leaves, 17 window, 18 glow, 19 metal, 20 crystal, 21 cloth, 22 skin, 23 lava, 24 plain */
const VS_OBJ=`#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec2 aU;layout(location=3)in vec4 aC;layout(location=5)in vec4 iA;layout(location=6)in vec4 iB;
uniform mat4 uVP;uniform vec3 uCam2;uniform vec4 uWind;uniform vec3 uTint,uRk;out vec3 vP,vN;out vec2 vU;out vec4 vC;flat out int vM;out float vI;
void main(){float s=sin(iA.w),c=cos(iA.w);vec3 p=aP*iB.x;p.y*=iB.y;int m=int(aC.a*255.+.5);vec3 w=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
 float sw=iB.w;if(sw>0.){float ph=uWind.x*1.3+iA.x*.11+iA.z*.13;float k=sw*uWind.y*p.y*p.y*.0016;w.x+=(sin(ph)+.5*sin(ph*2.7+aP.x))*k;w.z+=cos(ph*.8)*k*.6;if(m==16){w+=vec3(sin(ph*3.1+aP.y*2.+aP.x*3.),sin(ph*2.3+aP.x*2.),cos(ph*2.9+aP.z*2.))*.045*uWind.y*min(sw,1.);}}
 if(m==21&&sw<0.){float ph=uWind.x*3.+iA.x+aP.y*1.5;w+=vec3(c,0.,-s)*sin(ph+aP.y*2.)*.16*uWind.y*aU.y;}
 vP=w+(iA.xyz-uCam2);vec3 n=aN.xyz;vN=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);vU=aU;vC=vec4(aC.rgb,1.);float t=iB.z;vI=t;if(m==16)vC.rgb*=uTint*(.82+.36*fract(t*7.13))*mix(vec3(1.),vec3(1.12,1.,.8),fract(t*3.7)*.6);if(m==2&&sw==0.)vC.rgb*=uRk;vM=m;gl_Position=uVP*vec4(vP,1.);}`;
const FS_OBJ=(q)=>`#version 300 es
${q}${COMMON}${LIGHT}
uniform sampler2DArray tAlb,tRel;uniform sampler2D tLeaf;uniform float uSnow,uFade;
in vec3 vP,vN;in vec2 vU;in vec4 vC;flat in int vM;in float vI;out vec4 o;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing&&vM!=16)N=-N;float l=length(vP);vec3 al=vC.rgb*vC.rgb;float ro=.8,sp=.2,ao=1.,tr=0.;vec3 em=vec3(0.);vec3 wp=vP+uCam;float ng=uMisc.y;
 vec2 dx=dFdx(vU),dy=dFdy(vU);
 if(vM<16){vec3 a=textureGrad(tAlb,vec3(vU,float(vM)),dx,dy).rgb;vec3 r=textureGrad(tRel,vec3(vU,float(vM)),dx,dy).rgb;a*=a;vec3 b=textureLod(tNoise,wp.xz*.03+wp.y*.05,0.).rgb;al=mix(vec3(dot(al,vec3(.33))),al,.84);al*=mix(vec3(dot(a,vec3(.33))),a,.7)*1.28*(.8+.4*b.g);
  vec3 T=dFdx(vP)*dy.y-dFdy(vP)*dx.y,B=dFdy(vP)*dx.x-dFdx(vP)*dy.x;float k=inversesqrt(max(dot(T,T),dot(B,B))+1e-12);float nf=1.-smoothstep(25.,140.,l);N=normalize(N-(T*k*(r.r-.5)+B*k*(r.g-.5))*1.5*nf*sign(dx.x*dy.y-dx.y*dy.x+1e-9));ao=mix(1.,.5+.55*r.b,nf);if(vM==7){sp=1.2;ro=.3;}if(vM==13)sp=.4;}
 else if(vM==16){vec4 t=texture(tLeaf,vU);float a=t.a*(1.+max(0.,log2(max(length(dx),length(dy))*1024.))*.28);if(a<.5)discard;al*=t.rgb*t.rgb*1.5;tr=.85;sp=.12;ro=.6;N=normalize(N);float up=N.y*.5+.5;ao=.45+.6*up;}
 else if(vM==17){vec2 u=vU,f=fract(u);vec2 g=abs(f-.5);float fr=step(.455,max(g.x,g.y))+step(abs(f.x-.5),.028)+step(abs(f.y-.62),.025);float id=h21(floor(u)+floor(wp.xz*.25)+vI);if(fr>.5){al*=.55;}else{vec3 v=normalize(vP);vec3 R=reflect(v,N);al=vec3(.02,.03,.045);float fz=pow(1.-abs(dot(v,N)),3.);em=skyC(normalize(vec3(R.x,abs(R.y)+.05,R.z)))*(.22+.6*fz)*(1.-.5*ng);float on=step(.36,id)*smoothstep(.25,.75,ng);em+=vec3(1.9,1.02,.42)*on*(.65+.5*id)*(.75+.4*f.y);}ro=.3;}
 else if(vM==18){em=al*(.8+3.4*ng)*(.92+.08*sin(uMisc.x*5.+wp.x));al*=.4;}
 else if(vM==19){vec3 v=normalize(vP);em=skyC(normalize(reflect(v,N)+vec3(0.,.12,0.)))*al*.75;al*=.55;ro=.28;sp=2.6;}
 else if(vM==20){vec3 v=normalize(vP);float f=pow(1.-abs(dot(v,N)),2.2);vec3 R=skyC(normalize(abs(reflect(v,N))+vec3(0.,.1,0.)));em=al*(.14+.13*ng)+R*(.12+.5*f)*(.4+al)+al*f*(.3+.3*ng);al*=.6;ro=.18;sp=3.;tr=.5;}
 else if(vM==21){tr=.55;ro=.9;}
 else if(vM==22){tr=.12;ro=.55;sp=.35;}
 else if(vM==23){float n=texture(tNoise,vU*.25+vec2(0.,uMisc.x*.02)).g;float k=smoothstep(.38,.62,n);em=mix(vec3(2.4,.5,.05),vec3(.14,.03,.02),k)*(1.+.4*sin(uMisc.x+n*9.));al*=.1;}
 if(uSnow>.01&&vM!=16&&vM!=17&&vM!=18&&vM!=22&&vM!=21&&vM!=23){float s=smoothstep(.45,.8,N.y+texture(tNoise,wp.xz*.11).g*.35-.15)*uSnow;al=mix(al,vec3(.66,.7,.77),s);ao=mix(ao,1.,s);}
 if(uSnow>.01&&vM==16)al=mix(al,vec3(.8,.85,.93),uSnow*smoothstep(.1,.75,N.y)*.75);
 vec3 c=lit(al,N,vP,ro,sp,ao,tr)+em;o=vec4(fogIt(c,vP,l),1.);}`;
const FS_DEP=`#version 300 es
precision highp float;uniform sampler2D tLeaf;in vec3 vP,vN;in vec2 vU;in vec4 vC;flat in int vM;in float vI;void main(){if(vM==16&&texture(tLeaf,vU).a<.45)discard;}`;
/* far trees: pictures of the near ones, turned to the eye */
const VS_IMP=`#version 300 es
layout(location=0)in vec2 aQ;layout(location=5)in vec4 iA;layout(location=6)in vec4 iB;uniform mat4 uVP;uniform vec3 uCam2;uniform vec4 uBox;out vec3 vP,vN;out vec2 vU;out float vI,vF;
void main(){vec3 b=iA.xyz-uCam2;vec3 f=normalize(vec3(b.x,0.,b.z)+1e-4);vec3 r=vec3(-f.z,0.,f.x);float s=iB.x;float st=clamp(-normalize(b).y,0.,.92);vec3 up=normalize(mix(vec3(0.,1.,0.),vec3(f.x*st,sqrt(1.-st*st),f.z*st),smoothstep(.12,.45,st)));vP=b+r*(aQ.x*uBox.x*s)+up*(aQ.y*uBox.y+uBox.z)*s*iB.y;vU=vec2(uBox.w+.5+aQ.x*.98,aQ.y);vN=normalize(r*aQ.x*.9+vec3(0.,aQ.y*1.3-.25,0.)-f*.75);vI=iB.z;float l=length(b);vF=smoothstep(iA.w>9.?0.:0.,1.,1.);gl_Position=uVP*vec4(vP,1.);}`;
const FS_IMP=(q)=>`#version 300 es
${q}${COMMON}${LIGHT}
uniform sampler2D tImp;uniform vec3 uTint;uniform float uSnow,uCols;in vec3 vP,vN;in vec2 vU;in float vI,vF;out vec4 o;
void main(){vec2 u=vec2(vU.x/uCols,vU.y);vec4 t=texture(tImp,u,-1.3);float l=length(vP);if(t.a<mix(.5,.4,smoothstep(200.,900.,l)))discard;vec3 al=t.rgb*t.rgb/max(t.a*t.a,.2);al*=(.82+.36*fract(vI*7.13))*mix(vec3(1.),vec3(1.12,1.,.8),fract(vI*3.7)*.6);al=mix(al,vec3(.8,.85,.93),uSnow*smoothstep(.25,.9,vU.y)*.6);
 vec3 N=normalize(vN);float nl=max(dot(N,uSun),0.);vec3 amb=mix(uGnd,uAmb,N.y*.5+.5);float cl=texture(tNoise,(vP+uCam).xz*.00022+uMisc.x*.0006).r;float s=mix(1.,smoothstep(.72,.42,cl)*.75+.25,uWx.x);vec3 v=normalize(vP);
 vec3 c=al*(uSunC*(nl*.85+.1)*s+amb*(.55+.45*vU.y)+uSunC*s*.5*pow(max(dot(v,uSun),0.),3.));o=vec4(fogIt(c,vP,l),1.);}`;
const VS_GRS=`#version 300 es
layout(location=0)in vec3 aP;layout(location=2)in vec2 aU;layout(location=5)in vec4 iA;layout(location=6)in vec4 iB;uniform mat4 uVP;uniform vec3 uCam2;uniform vec4 uWind;uniform float uR;out vec3 vP;out vec2 vU;out vec3 vC;out float vK;
void main(){vec3 b=iA.xyz-uCam2;float l=length(b.xz);float f=1.-smoothstep(uR*.55,uR,l);float s=sin(iA.w),c=cos(iA.w);vec3 p=aP*vec3(iB.w);p.y*=f;vec3 w=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);float g=sin(uWind.x*1.7+iA.x*.16+iA.z*.11)+.5*sin(uWind.x*3.9+iA.x*.7);w.x+=g*.16*aP.y*uWind.y*iB.w;w.z+=g*.07*aP.y*iB.w;
 vec2 away=b.xz+w.xz;float q=length(away);if(q<1.1&&abs(b.y+uWind.z)<2.5)w.xz+=away/max(q,.1)*(1.1-q)*.5*aP.y;
 vP=b+w;vU=aU;vC=iB.rgb;vK=aP.y;gl_Position=uVP*vec4(vP,1.);}`;
const FS_GRS=(q)=>`#version 300 es
${q}${COMMON}${LIGHT}
uniform sampler2D tLeaf;in vec3 vP;in vec2 vU;in vec3 vC;in float vK;out vec4 o;void main(){vec4 t=texture(tLeaf,vU);if(t.a<.42)discard;float l=length(vP);vec3 al=vC*vC*t.rgb*(.26+.84*clamp(vK,0.,1.));vec3 N=normalize(vec3(0.,1.,0.)+.25*normalize(-vP));vec3 c=lit(al,N,vP,.7,.1,.5+.5*clamp(vK,0.,1.),.5);o=vec4(fogIt(c,vP,l),1.);}`;
const VS_WAT=`#version 300 es
layout(location=0)in vec4 aP;layout(location=1)in vec4 aE;uniform mat4 uVP;uniform vec3 uCam2;uniform float uSea,uT;out vec3 vP;out vec4 vE;
void main(){vec3 w;if(uSea>.5){w=vec3(aP.x,0.,aP.z)+vec3(0.,-uCam2.y,0.);vec2 q=aP.xz+uCam2.xz;float k=1.-smoothstep(60.,320.,length(aP.xz));w.y+=k*(.16*sin(q.x*.13+uT*1.1)+.12*sin(q.y*.19-uT*.9+q.x*.05)+.07*sin(q.x*.41+q.y*.33+uT*1.9))-.1;vE=vec4(0.);}else{w=aP.xyz-uCam2;vE=aE;}vP=w;gl_Position=uVP*vec4(w,1.);}`;
const FS_WAT=(q)=>`#version 300 es
${q}${COMMON}${LIGHT}
uniform sampler2D tWat,tH;uniform vec2 uWS;uniform float uSea,uLava,uIce;in vec3 vP;in vec4 vE;out vec4 o;
void main(){vec3 wp=vP+uCam;float l=length(vP);float t=uMisc.x;vec2 q=wp.xz;
 if(uLava>.5){float n=texture(tNoise,q*.02+t*.003).g+.35*texture(tNoise,q*.07-t*.006).g;float k=smoothstep(.55,.8,n);o=vec4(fogIt(mix(vec3(3.2,.75,.07),vec3(.12,.03,.02),k),vP,l),1.);return;}
 vec2 fl=uSea>.5?vec2(.35,.2):vE.xy*1.3;float det=1.-smoothstep(150.,1400.,l);
 vec2 a=texture(tWat,q*.041+fl*t*.05).rg-.5,b=texture(tWat,q*.093-fl.yx*t*.045+vec2(t*.011,0.)).rg-.5,c2=texture(tWat,q*.0103+t*.004).rg-.5;
 if(uSea<.5&&dot(vE.xy,vE.xy)>.01){float p1=fract(t*.3),p2=fract(t*.3+.5);vec2 f=vE.xy*3.2;a=mix(texture(tWat,(q-f*p1)*.07).rg,texture(tWat,(q-f*p2)*.07+.37).rg,abs(p1*2.-1.))-.5;b*=.5;}
 vec2 nn=(a+b*.8)*det+c2*.7;vec3 N=normalize(vec3(nn.x,1.5,nn.y));vec3 v=normalize(vP);float fr=.025+.975*pow(1.-max(dot(-v,N),0.),5.);
 float dep;if(uSea>.5)dep=max(0.,-texture(tH,q/uWS).r);else dep=vE.z;
 vec3 R=reflect(v,N);R.y=abs(R.y)+.01;vec3 sky=skyC(normalize(R));vec3 deep=mix(vec3(.004,.035,.06),vec3(.01,.12,.13),exp(-dep*.05));vec3 sh=uSea>.5?vec3(.05,.27,.26):vec3(.07,.17,.15);vec3 body=mix(sh,deep,1.-exp(-dep*.22))*(uAmb*.9+uSunC*(.25+.45*max(uSun.y,0.)));
 float s=shadow(vP,vec3(0.,1.,0.));body*=.6+.4*s;vec3 c=mix(body,sky,fr);vec3 h=normalize(uSun-v);c+=uSunC*pow(max(dot(N,h),0.),420.)*(3.+7.*det)*s*step(0.,uSun.y);
 float fo=0.;float n=texture(tWat,q*.06+fl*t*.03).b;if(uSea>.5){float w=dep+.35*sin(t*.8+n*5.);fo=smoothstep(1.15,.1,w)*smoothstep(.38,.62,n+.22*sin(dep*5.-t*1.6))+smoothstep(.35,.0,w)*.8;fo*=1.-smoothstep(600.,2200.,l);}else{fo=smoothstep(.35,1.1,vE.w)*smoothstep(.35,.7,n+vE.w*.3)+smoothstep(.72,1.,1.-vE.z*.9)*.25*n;}
 c=mix(c,(uSunC*.55*s+uAmb)*.85,clamp(fo,0.,.92));float al=uSea>.5?clamp(.45+dep*.32+fr,0.,1.):clamp(.5+vE.z*.35+fr+fo,0.,1.)*smoothstep(0.02,.2,vE.z);
 if(uIce>.01){float cr=texture(tNoise,q*.03).b;vec3 ic=mix(vec3(.55,.7,.82),vec3(.86,.93,.98),cr)*(uSunC*max(uSun.y,0.)*s+uAmb);c=mix(c,ic+sky*fr*.5,uIce);al=mix(al,1.,uIce);}
 o=vec4(fogIt(c,vP,l),al);}`;
const VS_FUL=`#version 300 es
out vec2 vU;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vU=p*.5+.5;gl_Position=vec4(p,.99999,1.);}`;
const FS_SKY=(q)=>`#version 300 es
${q}${COMMON}
uniform mat4 uInv;uniform vec3 uMoon,uNeb;in vec2 vU;out vec4 o;float h31(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){vec4 q=uInv*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(q.xyz);vec3 c=skyC(d);float t=uMisc.x,ng=uMisc.y;
 float s=dot(d,uSun);c+=uSunC*smoothstep(.99955,.9998,s)*9.;float m=dot(d,uMoon);if(ng>.05){vec3 cr=texture(tNoise,(d.xz-uMoon.xz)*9.).rgb;c+=vec3(.85,.9,1.)*smoothstep(.99905,.99925,m)*(.55+.6*cr.r)*1.3*ng;c+=vec3(.25,.32,.5)*pow(max(m,0.),220.)*.5*ng;}
 if(ng>.02&&d.y>-.02){vec3 g=d*190.;vec3 i=floor(g);float r=h31(i);float st=step(.9972-uWx.z*.004,r)*smoothstep(.62,.05,length(fract(g)-.5));c+=st*ng*(.5+.9*fract(r*977.))*(.7+.3*sin(t*3.+r*900.))*smoothstep(0.,.2,d.y)*mix(vec3(1.),vec3(.7,.85,1.3),fract(r*77.));
  float mw=exp(-pow(dot(d,normalize(vec3(.5,.35,-.6)))*3.2,2.));vec2 u=d.xz/(1.2+d.y);c+=(uNeb+vec3(.035,.045,.08))*ng*mw*pow(texture(tNoise,u*.55).r*1.25,3.)*(1.4+uWx.z*3.);}
 if(uWx.y>.01&&d.y>.02){vec2 u=d.xz/(d.y+.22);float a=0.;for(int i=0;i<7;i++){float k=float(i)*.045;vec2 p=u*(1.+k)*.16+vec2(t*.0035,0.);float n=texture(tNoise,p+.06*texture(tNoise,p*2.3+t*.002).rg).r;a+=smoothstep(.07,.0,abs(n-.5))*(1.-float(i)/7.);}c+=mix(vec3(.05,.95,.45),vec3(.45,.2,.95),clamp(d.y*1.5-.1,0.,1.))*a*.17*uWx.y*ng*smoothstep(.02,.3,d.y);}
 if(d.y>.0){vec2 u=d.xz/(d.y+.12);float cov=uWx.x;vec2 w=vec2(t*.0011,t*.0004);float n=texture(tNoise,u*.07+w).r*.68+texture(tNoise,u*.21+w*2.2).g*.24+texture(tNoise,u*.63+w*3.).g*.08;float k=smoothstep(.66-.3*cov,.86-.26*cov,n);float n2=texture(tNoise,u*.07+w+uSun.xz*.018).r*.68+texture(tNoise,u*.21+w*2.2+uSun.xz*.03).g*.32;float li=clamp(.62+(n-n2)*3.4,0.,1.);
  vec3 cc=mix(uAmb*.62+uHor*.22,uSunC*.34+uAmb*.85,li)+uSunC*.3*pow(max(s,0.),10.)*(1.-k*.6);c=mix(c,cc,k*smoothstep(.0,.13,d.y)*.93);}
 if(d.y<.0)c=mix(c,uFogC,smoothstep(0.,-.2,d.y)*.5);o=vec4(c,1.);}`;
const VS_PRT=`#version 300 es
layout(location=0)in vec4 aR;uniform mat4 uVP;uniform vec3 uCam2;uniform vec4 uPk,uPv;uniform float uT,uH;out float vA;out vec4 vR;
void main(){float B=uPk.x;vec3 p=aR.xyz*B+uPv.xyz*uT*(.75+.5*aR.w);p+=vec3(sin(uT*1.1+aR.w*40.),sin(uT*.9+aR.w*63.),cos(uT*1.3+aR.w*51.))*uPk.z;vec3 r=mod(p-uCam2,B)-B*.5;float l=length(r);vA=smoothstep(B*.5,B*.32,l)*smoothstep(.4,1.5,l);vR=aR;gl_Position=uVP*vec4(r,1.);gl_PointSize=max(1.2,uPk.y*uH/gl_Position.w*(.6+.8*aR.w));}`;
const FS_PRT=`#version 300 es
precision highp float;uniform vec4 uCol;uniform float uT,uLong;in float vA;in vec4 vR;out vec4 o;void main(){vec2 p=gl_PointCoord-.5;p.x*=uLong;float a=smoothstep(.5,.1,length(p))*vA*uCol.a;if(uCol.r>1.5||uCol.g>1.5)a*=.5+.5*sin(uT*2.+vR.w*90.);if(a<.01)discard;o=vec4(uCol.rgb,a);}`;
const FS_DWN=`#version 300 es
precision highp float;uniform sampler2D t0;uniform vec2 uPx;uniform float uThr;in vec2 vU;out vec4 o;void main(){vec3 c=texture(t0,vU+uPx*vec2(-.5)).rgb+texture(t0,vU+uPx*vec2(.5)).rgb+texture(t0,vU+uPx*vec2(-.5,.5)).rgb+texture(t0,vU+uPx*vec2(.5,-.5)).rgb;c*=.25;if(uThr>0.){c=min(c,vec3(12.));float l=max(c.r,max(c.g,c.b));c*=max(0.,l-uThr)/max(l,1e-3);}o=vec4(c,1.);}`;
const FS_UPS=`#version 300 es
precision highp float;uniform sampler2D t0;uniform vec2 uPx;in vec2 vU;out vec4 o;void main(){vec3 c=texture(t0,vU).rgb*4.;c+=(texture(t0,vU+vec2(uPx.x,0.)).rgb+texture(t0,vU-vec2(uPx.x,0.)).rgb+texture(t0,vU+vec2(0.,uPx.y)).rgb+texture(t0,vU-vec2(0.,uPx.y)).rgb)*2.;c+=texture(t0,vU+uPx).rgb+texture(t0,vU-uPx).rgb+texture(t0,vU+uPx*vec2(1.,-1.)).rgb+texture(t0,vU+uPx*vec2(-1.,1.)).rgb;o=vec4(c/16.,1.);}`;
/* soft dark where surfaces meet */
const FS_SAO=`#version 300 es
precision highp float;uniform highp sampler2D tD;uniform vec4 uQ;uniform vec2 uPx;in vec2 vU;out vec4 o;float Z(vec2 u){float d=texture(tD,u).r*2.-1.;return 2.*uQ.x*uQ.y/(uQ.y+uQ.x-d*(uQ.y-uQ.x));}vec3 P(vec2 u){float z=Z(u);return vec3((u*2.-1.)*uQ.zw*z,-z);}
void main(){vec3 p=P(vU);if(-p.z>420.){o=vec4(1.);return;}vec3 a=P(vU+vec2(uPx.x,0.)),b=P(vU-vec2(uPx.x,0.)),c=P(vU+vec2(0.,uPx.y)),d=P(vU-vec2(0.,uPx.y));vec3 dx=abs(a.z-p.z)<abs(b.z-p.z)?a-p:p-b,dy=abs(c.z-p.z)<abs(d.z-p.z)?c-p:p-d;vec3 n=normalize(cross(dx,dy));float R=clamp(-p.z*.05,.7,5.);float s=0.;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;for(int i=0;i<12;i++){float q=(float(i)+.6)/12.,t=j+float(i)*2.4;vec2 u=vU+vec2(cos(t),sin(t))*q*R/(-p.z)/uQ.zw*.5;vec3 v=P(u)-p;float l=length(v);s+=max(0.,dot(v,n)/l-.09)*smoothstep(R*1.4,R*.2,l);}o=vec4(vec3(mix(clamp(1.-s/12.*2.1,0.,1.),1.,smoothstep(200.,420.,-p.z))),1.);}`;
const FS_SBL=`#version 300 es
precision highp float;uniform sampler2D t0;uniform highp sampler2D tD;uniform vec2 uPx,uQ;in vec2 vU;out vec4 o;float Z(vec2 u){float d=texture(tD,u).r*2.-1.;return 2.*uQ.x*uQ.y/(uQ.y+uQ.x-d*(uQ.y-uQ.x));}void main(){float z=Z(vU),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=vU+uPx*float(i);float k=exp(-abs(Z(u)-z)/(.02*z+.05))*exp(-float(i*i)*.1);s+=texture(t0,u).r*k;w+=k;}o=vec4(vec3(s/w),1.);}`;
const FS_END=`#version 300 es
precision highp float;uniform sampler2D t0,t1,t2;uniform vec4 uG;uniform vec3 uSunS;in vec2 vU;out vec4 o;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(t0,vU).rgb;c*=texture(t2,vU).r;c+=texture(t1,vU).rgb*.2;if(uG.z>0.){c=mix(c,vec3(.01,.1,.13),.55);}c*=uG.x;c=aces(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.02);c=pow(c,vec3(1./2.2));vec2 p=vU-.5;c*=1.-dot(p,p)*.42;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c,1.);}`;
class GL3{
 constructor(cv,hq){this.cv=cv;const g=this.g=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',stencil:false,depth:false});if(!g)throw new Error(typeof T=='function'?T('เบราว์เซอร์นี้ไม่รองรับภาพ 3D (WebGL2) ลองอัปเดตเบราว์เซอร์ หรือเปิดด้วย Chrome หรือ Safari รุ่นใหม่','This browser cannot draw 3D (WebGL2). Update it, or open the game in a recent Chrome or Safari.'):'WebGL2');this.hq=hq;this.half=!!g.getExtension('EXT_color_buffer_float')||!!g.getExtension('EXT_color_buffer_half_float');g.getExtension('OES_texture_float_linear');this.an=g.getExtension('EXT_texture_filter_anisotropic');
  this.shS=hq?2048:1024;const q=(hq?'#define HQ\n':'')+`#define SHPX ${(1/this.shS).toFixed(7)}\n`;this.P={};this.src={gnd:[VS_GND,FS_GND(q)],obj:[VS_OBJ,FS_OBJ(q)],dep:[VS_OBJ,FS_DEP],imp:[VS_IMP,FS_IMP(q)],grs:[VS_GRS,FS_GRS(q)],wat:[VS_WAT,FS_WAT(q)],sky:[VS_FUL,FS_SKY(q)],prt:[VS_PRT,FS_PRT],dwn:[VS_FUL,FS_DWN],ups:[VS_FUL,FS_UPS],...(hq?{sao:[VS_FUL,FS_SAO],sbl:[VS_FUL,FS_SBL]}:{}),end:[VS_FUL,FS_END]};
  const raw={};for(const k in this.src)raw[k]=this.link0(...this.src[k]);for(const k in raw)this.P[k]=this.link1(raw[k],k);
  this.ev=g.createVertexArray();this.sh=[0,1].map(()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,this.shS,this.shS);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_COMPARE_FUNC,g.LEQUAL]])g.texParameteri(g.TEXTURE_2D,a,b);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,t,0);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);return{t,f}});g.bindFramebuffer(g.FRAMEBUFFER,null)}
 link0(v,f){const g=this.g,p=g.createProgram(),mk=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);g.attachShader(p,o);return o};p.v=mk(g.VERTEX_SHADER,v);p.f=mk(g.FRAGMENT_SHADER,f);g.linkProgram(p);return p}
 link1(p,k){const g=this.g;if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error(k+': '+(g.getShaderInfoLog(p.v)||'')+(g.getShaderInfoLog(p.f)||'')+g.getProgramInfoLog(p));const u={},n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=g.getActiveUniform(p,i),q=a.name.replace('[0]','');u[q]=g.getUniformLocation(p,a.name)}return{p,u}}
 use(k){const P=this.P[k];if(this.cur!==P){this.g.useProgram(P.p);this.cur=P}return P.u}
 tex(unit,t,kind){const g=this.g;g.activeTexture(g.TEXTURE0+unit);g.bindTexture(kind||g.TEXTURE_2D,t)}
 tex2(img,o={}){const g=this.g,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,img);if(!o.nomip)g.generateMipmap(g.TEXTURE_2D);const w=o.clamp?g.CLAMP_TO_EDGE:g.REPEAT;g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,w);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,w);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,o.nomip?g.LINEAR:g.LINEAR_MIPMAP_LINEAR);if(o.maxl)g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAX_LEVEL,o.maxl);return t}
 arr(img,s){const g=this.g,t=g.createTexture(),c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d',{willReadFrequently:false});g.bindTexture(g.TEXTURE_2D_ARRAY,t);g.texStorage3D(g.TEXTURE_2D_ARRAY,Math.log2(s)+1,g.RGBA8,s,s,16);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);const q=img.width/4;for(let i=0;i<16;i++){x.drawImage(img,i%4*q,(i/4|0)*q,q,q,0,0,s,s);g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,i,s,s,1,g.RGBA,g.UNSIGNED_BYTE,c)}g.generateMipmap(g.TEXTURE_2D_ARRAY);g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);if(this.an)g.texParameterf(g.TEXTURE_2D_ARRAY,this.an.TEXTURE_MAX_ANISOTROPY_EXT,this.hq?8:3);return t}
 size(w,h){const g=this.g;if(this.w===w&&this.h===h)return;this.w=w;this.h=h;this.cv.width=w;this.cv.height=h;const F=this.half?g.RGBA16F:g.RGBA8,s=this.half?Math.min(this.hq?4:2,g.getParameter(g.MAX_SAMPLES)):0;
  for(const o of this.rt||[]){g.deleteFramebuffer(o.f);o.t&&g.deleteTexture(o.t)}if(this.ms){g.deleteFramebuffer(this.ms.f);g.deleteRenderbuffer(this.ms.c);g.deleteRenderbuffer(this.ms.d)}
  const mk=(w,h)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,F,w,h);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f,w,h}};
  if(this.hq){if(this.dt){g.deleteTexture(this.dt);for(const o of this.ao){g.deleteTexture(o.t);g.deleteFramebuffer(o.f)}}this.ao=[0,1].map(()=>mk(w>>1,h>>1))}this.rt=[mk(w,h)];if(this.hq){const t=this.dt=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,w,h);for(const[k,v]of[[g.TEXTURE_MIN_FILTER,g.NEAREST],[g.TEXTURE_MAG_FILTER,g.NEAREST],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);g.bindFramebuffer(g.FRAMEBUFFER,this.rt[0].f);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,t,0)}let a=w,b=h;for(let i=0;i<5;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);this.rt.push(mk(a,b))}
  const c=g.createRenderbuffer(),d=g.createRenderbuffer(),f=g.createFramebuffer();g.bindRenderbuffer(g.RENDERBUFFER,c);g.renderbufferStorageMultisample(g.RENDERBUFFER,s,F,w,h);g.bindRenderbuffer(g.RENDERBUFFER,d);g.renderbufferStorageMultisample(g.RENDERBUFFER,s,g.DEPTH_COMPONENT24,w,h);g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,c);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,d);this.ms={f,c,d}}
 post(ex,under,nf){const g=this.g,R=this.rt;g.bindFramebuffer(g.READ_FRAMEBUFFER,this.ms.f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,R[0].f);g.blitFramebuffer(0,0,this.w,this.h,0,0,this.w,this.h,g.COLOR_BUFFER_BIT|(this.dt?g.DEPTH_BUFFER_BIT:0),g.NEAREST);g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.disable(g.CULL_FACE);g.bindVertexArray(this.ev);
  if(!this.white){this.white=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.white);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST)}
  let ao=null;if(this.dt&&nf){const u=this.use('sao');g.bindFramebuffer(g.FRAMEBUFFER,this.ao[0].f);g.viewport(0,0,this.ao[0].w,this.ao[0].h);this.tex(0,this.dt);g.uniform1i(u.tD,0);g.uniform4f(u.uQ,nf[0],nf[1],nf[2],nf[3]);g.uniform2f(u.uPx,1/this.ao[0].w,1/this.ao[0].h);g.drawArrays(g.TRIANGLES,0,3);const v=this.use('sbl');g.uniform1i(v.t0,0);g.uniform1i(v.tD,1);this.tex(1,this.dt);g.uniform2f(v.uQ,nf[0],nf[1]);for(let i=0;i<2;i++){g.bindFramebuffer(g.FRAMEBUFFER,this.ao[1-i].f);this.tex(0,this.ao[i].t);g.uniform2f(v.uPx,i?0:1/this.ao[0].w,i?1/this.ao[0].h:0);g.drawArrays(g.TRIANGLES,0,3)}ao=this.ao[0].t}
let u=this.use('dwn');g.uniform1i(u.t0,0);for(let i=1;i<6;i++){g.bindFramebuffer(g.FRAMEBUFFER,R[i].f);g.viewport(0,0,R[i].w,R[i].h);this.tex(0,R[i-1].t);g.uniform2f(u.uPx,1/R[i-1].w,1/R[i-1].h);g.uniform1f(u.uThr,i===1?1.05:0);g.drawArrays(g.TRIANGLES,0,3)}
  u=this.use('ups');g.uniform1i(u.t0,0);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);for(let i=5;i>1;i--){g.bindFramebuffer(g.FRAMEBUFFER,R[i-1].f);g.viewport(0,0,R[i-1].w,R[i-1].h);this.tex(0,R[i].t);g.uniform2f(u.uPx,1/R[i].w,1/R[i].h);g.drawArrays(g.TRIANGLES,0,3)}g.disable(g.BLEND);
  u=this.use('end');g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,this.w,this.h);this.tex(0,R[0].t);this.tex(1,R[1].t);g.uniform1i(u.t0,0);g.uniform1i(u.t1,1);this.tex(2,ao||this.white);g.uniform1i(u.t2,2);g.uniform4f(u.uG,ex,0,under?1:0,0);g.drawArrays(g.TRIANGLES,0,3)}
}
