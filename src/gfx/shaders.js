// All GLSL. One physically based "uber" surface shader draws the whole world; surface ids match ID in geo.js.
export const VERT = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aM; layout(location=4) in vec2 aUV;
#ifdef SKIN
layout(location=5) in vec4 aJ; layout(location=6) in vec4 aW; uniform mat4 uBones[18];
#endif
layout(location=7) in vec4 aI0; layout(location=8) in vec4 aI1; layout(location=9) in vec4 aI2; layout(location=10) in vec4 aI3;
uniform mat4 uVP; uniform mat4 uSh;
out vec3 vP; out vec3 vN; out vec4 vC; out vec2 vUV; out vec4 vS; flat out vec4 vM; out vec3 vL;
void main(){
  vec4 p=vec4(aP,1.); vec3 n=aN.xyz; vL=aP;
#ifdef SKIN
  mat4 b=uBones[int(aJ.x+.5)]*aW.x+uBones[int(aJ.y+.5)]*aW.y; p=b*p; n=mat3(b)*n;
#endif
  mat4 I=mat4(aI0,aI1,aI2,aI3); p=I*p; vP=p.xyz; vN=mat3(I)*n; vC=aC; vM=vec4(floor(aM.x*255.+.5),aM.yzw); vUV=aUV; vS=uSh*p; gl_Position=uVP*p;
}`;
export const DEPTH_FRAG = `#version 300 es
precision mediump float; void main(){}`;
const SKY = `
uniform vec3 uSunDir,uSunCol,uZen,uHor; uniform float uNight,uTime; uniform sampler2D uNoise;
vec3 skyCol(vec3 d,float clouds){ float h=max(d.y,0.); vec3 c=mix(uHor,uZen,pow(h,.45)); float s=max(dot(d,uSunDir),0.); c+=uSunCol*(pow(s,350.)*3.+pow(s,8.)*.10); 
  if(clouds>.5&&d.y>.02){ vec2 q=d.xz/(d.y+.12); float n=texture(uNoise,q*.035+uTime*.0004).r*.65+texture(uNoise,q*.11-uTime*.0006).r*.35; float k=smoothstep(.50,.72,n)*smoothstep(.02,.2,d.y); c=mix(c,mix(uHor*1.15+uSunCol*.10,uZen*.4,uNight*.8),k*.7);
    if(uNight>.4){ vec2 g=floor(q*46.); float r=fract(sin(dot(g,vec2(12.9,78.2)))*43758.5); vec2 f=fract(q*46.)-.5; c+=step(.985,r)*smoothstep(.22,.0,length(f))*(1.-k)*uNight*1.2; } }
  if(d.y<0.) c=mix(uHor*.98,uHor*.42,smoothstep(0.,.42,-d.y)); return c; }`;
export const SKY_VERT = `#version 300 es
precision highp float; out vec2 q; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); q=p; gl_Position=vec4(p,.99999,1.); }`;
export const SKY_FRAG = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform mat4 uInv; uniform vec3 uCam;${SKY}
void main(){ vec4 a=uInv*vec4(q,1.,1.); o=vec4(skyCol(normalize(a.xyz/a.w-uCam),1.),0.); }`;
/** Surface shader cut to size: ln lights, pcf shadow taps, rt reflection taps; cut = sign letters with holes, clip = mirror pass. The full version is ln 8, pcf 9, rt 5. */
export const frag = (o = {}) => FRAG.replace('precision highp int;', `precision highp int;\n#define LN ${o.ln || 8}\n#define PCF ${o.pcf || 9}\n#define RT ${o.rt || 5}\n${o.cut ? '#define CUT\n' : ''}${o.clip ? '#define CLIP\n' : ''}${o.skin ? '#define SKIN\n' : ''}`);
export const FRAG = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec4 vC; in vec2 vUV; in vec4 vS; flat in vec4 vM; in vec3 vL; out vec4 o;
uniform vec3 uCam; uniform vec4 uLP[8]; uniform vec4 uLC[8]; uniform int uLN; uniform vec3 uAmbU,uAmbD,uKeyDir,uKeyCol; uniform float uCeil,uReflY,uClip,uGlassPass,uOutdoor,uFlash,uRimK; uniform vec3 uGlowCol; uniform vec2 uRes; uniform vec4 uTint; uniform vec4 uLid; uniform vec4 uWater; uniform vec4 uBasin; uniform vec4 uRip[8];
uniform sampler2D uAtlas,uScreen,uRefl; uniform sampler2DShadow uShadow; uniform float uHasRefl,uShOn;${SKY}
const float PI=3.14159265;
vec3 lin(vec3 c){ return c*c*(c*.305306011+.682171111)+c*.012522878; }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec2 planar(vec3 p,vec3 n){ vec3 a=abs(n); return a.y>.6?p.xz:(a.x>a.z?p.zy:p.xy); }
float joint(vec2 q,vec2 size,float w){ vec2 f=abs(fract(q/size)-.5)*size; vec2 fw=fwidth(q)+w; vec2 d=smoothstep(size*.5-fw,size*.5-w*.3,f); return max(d.x,d.y)*clamp(w*3./max(fw.x,fw.y),0.,1.); }
// what a mirror direction would see indoors: rows of ceiling softboxes, warm walls, dark floor (parallax-correct)
vec3 envMap(vec3 p,vec3 r,float ro){
  if(uOutdoor>.5){ return mix(skyCol(r,0.),mix(uAmbD,uAmbU,r.y*.5+.5),ro*ro); }
  float soft=.05+ro*1.1; vec3 wall=mix(uAmbD*.55,uAmbU*1.15,smoothstep(-.7,.75,r.y)); vec3 c=wall;
  if(r.y>.03&&uCeil>p.y){ float t=(uCeil-p.y)/max(r.y,.04); vec2 q=p.xz+r.xz*t; vec2 g=abs(fract(q/4.)-.5)*4.; float L=smoothstep(1.02+soft,.92-soft,g.x)*smoothstep(.34+soft,.26-soft,g.y); c+=uKeyCol*L*(2.6-1.7*ro)*exp(-t*.035); }
  else { c*=mix(.8,.55,ro); }
  float band=exp(-pow((r.y-.12)*(6.-4.*ro),2.)); c+=uKeyCol*band*.16; return c; }
// light patterns on everything below the water line
float caust(vec2 p){ float t=uTime*.035; vec2 w=texture(uNoise,p*.045+t*.3).rg-.5; float a=1.-abs(texture(uNoise,p*.085+w*.35+t).r-.5)*2., b=1.-abs(texture(uNoise,p*.11-w*.3-t*.8).g-.5)*2.; return pow(clamp(min(a,b)*1.12,0.,1.),7.); }
// rings that spread from where somebody touched the surface: a slope, and how white the crest is
vec3 rings(vec2 p){ vec3 r=vec3(0.); for(int i=0;i<8;i++){ float a=uRip[i].z; if(a>3.) continue; vec2 d=p-uRip[i].xy; float l=length(d)+.001, f=a*1.25+.12, w=(l-f)*5.2, k=exp(-w*w*.35)*uRip[i].w*(1.-a/3.)*smoothstep(.0,.12,a)/(1.+f*.5); r.xy+=d/l*cos(w*2.6)*k; r.z+=max(0.,cos(w*2.6))*k; } return r; }
void main(){
#ifdef CLIP
  if(vP.y<uClip) discard;
#endif
  int id=int(vM.x+.5); float ro=vM.y, me=clamp(vM.z,0.,1.), ao=clamp(vM.w,0.,1.); vec3 al=lin(max(vC.rgb,0.)); float em=max(vC.a,0.); vec3 emc=vec3(0.); vec3 N=normalize(vN); vec3 V=normalize(uCam-vP);
#ifdef SKIN
  { float s=dot(N,V); if(s<0.) N=normalize(N-V*s*1.02); }
#else
  if(!gl_FrontFacing) N=-N;
#endif
   float dist=length(uCam-vP); vec2 q=planar(vP,N); float refl=0.; float sheen=0.; float wrap=0.; float alpha=1.;
  if(id==1||id==2){ // marble / polished dark stone
    float n=texture(uNoise,q*.031).r; float n2=texture(uNoise,q*.12+n*.3).r; float v=1.-abs(sin((q.x*.55+q.y*.8)*.6+n*9.+n2*2.)); float v2=1.-abs(sin((q.x*.9-q.y*.5)*1.1+n*7.+n2*4.)); v=pow(v,9.)*.75+pow(v2,16.)*.45;
    if(id==1){ al=mix(al,al*vec3(.60,.585,.58),v*.75); al*=.93+.10*n2; } else { al=mix(al*(.75+n2*.5),vec3(.42,.36,.24),v*.32); }
    float j=joint(q,vec2(2.),.012); al*=1.-j*(id==1?.35:.55); ro+=j*.4+n2*.05; refl=N.y>.9?1.:0.;
  } else if(id==3){ float pl=floor(q.x*5.5); float h=hash(vec2(pl,3.)); vec2 w=vec2(q.x*5.5,q.y*.42+h*7.); float g=texture(uNoise,vec2(q.x*1.7+h,q.y*.09+h)).r; float g2=texture(uNoise,vec2(q.x*7.,q.y*.33+h)).b; al*=(.72+.30*h)*(.70+.62*g)*(.88+.22*g2); float gap=smoothstep(.46,.5,abs(fract(w.x)-.5)); al*=1.-gap*.55*step(.5,abs(N.y)); ro+=.12*g2; refl=N.y>.9?.45:0.;
  } else if(id==4||id==9){ float w=id==4?sin(vL.x*420.)*sin(vL.y*420.+vL.z*420.):0.; float n=texture(uNoise,q*1.9).b; al*=.90+.18*n+.05*w*exp(-dist*.5); sheen=id==4?.5:.12; if(id==9) ro+=.18*n; 
  } else if(id==15){ // carpet with woven deco motif
    vec2 c=q/3.; vec2 f=abs(fract(c)-.5); float d1=abs(max(f.x,f.y)-.40), d2=abs(f.x+f.y-.40), d3=abs(length(f)-.16); float aa=fwidth(c.x)*1.2; float L=max(max(smoothstep(.010+aa,.004,d1),smoothstep(.009+aa,.003,d2)),smoothstep(.008+aa,.003,d3)); al=mix(al,al*1.5+vec3(.16,.11,.035),L*.55); float n=texture(uNoise,q*2.7).b; al*=.80+.36*n; sheen=.35;
  } else if(id==5){ float n=texture(uNoise,vec2(q.x*.35,q.y*9.)).b; ro=clamp(ro+(n-.5)*.16,.06,1.); al*=.93+.12*n; N=normalize(N+(n-.5)*.035*vec3(0,1,0));
  } else if(id==6||id==7){ vec4 t=id==6?texture(uAtlas,vUV):texture(uScreen,vUV); al*=lin(t.rgb); emc=al*em*(id==7?2.4:2.0);
#ifdef CUT
    if(id==6&&t.a<.4&&em>.01) discard;
#endif
    em=0.; if(id==7){ al*=.05; ro=.18; }
  } else if(id==21){ // pool mosaic; seen through moving water it sways, more the deeper it lies
    float dp=uWater.y>.5?clamp(uWater.x-vP.y,0.,3.2):0.; vec2 sw=(texture(uNoise,q*.13+uTime*.02).rg-.5)*.16*min(dp,1.6)*(uWater.z>.5?.35:1.); vec2 p=q+sw; float h=hash(floor(p*4.)); float j=joint(p,vec2(.25),.012); al*=.86+.22*h; al=mix(al,al*1.35+.10,j*.6); ro=.22+.3*j;
  } else if(id==8){ vec2 w=vP.xz; float t=uTime; vec2 a=texture(uNoise,w*.07+t*.012).rg-.5, b=texture(uNoise,w*.19-t*.021).gr-.5; vec3 rp=uWater.y>.5?rings(w):vec3(0.); N=normalize(vec3(a.x*.5+b.x*.5+rp.x*.9,1.,a.y*.5+b.y*.5+rp.y*.9)); wrap=0.; if(uGlassPass>.5) { sheen=rp.z; if(!gl_FrontFacing) N=-N; } float c=pow(1.-abs(texture(uNoise,w*.10+a*.35+t*.01).r-.5)*2.,8.); al=mix(al,vec3(.30,.85,.88),c*.45); emc=al*(.16+.35*c)*(1.-uNight*.4); ro=.04; refl=.8;
  } else if(id==10){ vec2 f=vec2(q.x/2.3,vP.y/3.1), c=floor(f), g=fract(f); float r=hash(c+floor(vP.xz*.013)*7.); float w=step(.12,g.x)*step(g.x,.88)*step(.18,g.y)*step(g.y,.84)*step(abs(N.y),.5); al=mix(al,vec3(.05,.08,.13),w*.8); ro=mix(.7,.08,w); emc=w*step(.62,r)*mix(vec3(1.,.72,.40),vec3(.6,.85,1.),step(.86,r))*(uNight*1.0+.02)*(.4+r*.7);
  } else if(id==12){ float n=texture(uNoise,q*.11).r,n2=texture(uNoise,q*.7).b; al*=.62+.55*n+.22*(n2-.5); ro=clamp(ro+(n-.5)*.3,.2,1.);
  } else if(id==13){ float n=texture(uNoise,q*1.1).r; al*=.65+.75*n; wrap=.45; al*=.75+.5*clamp(N.y*.5+.5,0.,1.);
  } else if(id==14){ float s=.72+.28*sin(uTime*1.6+(vP.x+vP.z)*.35+vP.y); emc=al*em*3.4*s; em=0.;
  } else if(id==16){ float f=pow(1.-max(dot(N,V),0.),2.); emc=al*(.25+f*1.2)+pow(max(dot(reflect(-V,N),normalize(vec3(.3,.8,.5))),0.),30.)*.8; sheen=0.;
  } else if(id==17){ float a=dot(N,V); al=mix(al,.5+.5*cos(6.28*(vec3(0.,.33,.67)+a*1.1+vP.y*.8)),.35);
  } else if(id==18){ wrap=.38; sheen=.10; } else if(id==19){ sheen=.25; wrap=.2; float n=texture(uNoise,vec2(vL.x*9.+vL.z*9.,vL.y*1.1)).b; al*=.82+.36*n; }
  if(id==20){ float d=length(vUV); vec3 ir=al*(1.05-.55*vUV.y); ir=mix(ir,ir*.35,smoothstep(.72,1.,d)); ir=mix(ir,vec3(.008),smoothstep(.52,.44,d)); al=mix(vec3(.86,.87,.88)*(1.-.35*smoothstep(.6,1.6,vUV.y)),ir,smoothstep(1.06,.98,d)); float hl=smoothstep(.27,.2,length(vUV-vec2(.32,.42)))+.6*smoothstep(.15,.1,length(vUV-vec2(-.34,-.38))); emc=vec3(.85)*hl; ro=.12; if(uLid.a>.01){ float e=mix(2.1,-1.7,uLid.a)-.16*vUV.x*vUV.x, k=smoothstep(-.03,.03,vUV.y-e); al=mix(al,mix(vec3(.05,.035,.03),lin(uLid.rgb)*.94,smoothstep(.05,.16,vUV.y-e)),k); emc*=1.-k; ro=mix(ro,.6,k); } }
  if(em>0.) emc+=al*em*3.2;
  if(id==11){ alpha=.16; }
  ro=clamp(ro,.04,1.); float a2=ro*ro; a2*=a2; vec3 F0=mix(vec3(.04),al,me); vec3 dif=al*(1.-me); float nv=clamp(dot(N,V),.001,1.);
  vec3 lo=vec3(0.);
  // shadow from the key light (ceiling wash indoors, sun outdoors)
  float sh=1.; vec3 sc=vS.xyz/vS.w*.5+.5; if(uShOn>.5&&sc.x>.01&&sc.x<.99&&sc.y>.01&&sc.y<.99&&sc.z<1.&&sc.z>0.){ float tx=1./float(textureSize(uShadow,0).x); float b=.0011+.0016*(1.-max(dot(N,uKeyDir),0.)); sh=0.;
#if PCF==9
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) sh+=texture(uShadow,vec3(sc.xy+vec2(x,y)*tx*1.35,sc.z-b)); sh/=9.;
#elif PCF==4
    for(int x=-1;x<=1;x+=2)for(int y=-1;y<=1;y+=2) sh+=texture(uShadow,vec3(sc.xy+vec2(x,y)*tx*.85,sc.z-b)); sh*=.25;
#else
    sh=texture(uShadow,vec3(sc.xy,sc.z-b));
#endif
    float e=smoothstep(.0,.08,min(min(sc.x,1.-sc.x),min(sc.y,1.-sc.y))); sh=mix(1.,sh,e); }
  { float nl=clamp((dot(N,uKeyDir)+wrap)/(1.+wrap),0.,1.); vec3 H=normalize(V+uKeyDir); float nh=clamp(dot(N,H),0.,1.),vh=clamp(dot(V,H),0.,1.); float d=nh*nh*(a2-1.)+1.; float D=a2/(PI*d*d); float k=(ro+1.)*(ro+1.)/8.; float G=1./((nv*(1.-k)+k)*(nl*(1.-k)+k)*4.+.001); vec3 F=F0+(1.-F0)*pow(1.-vh,5.); lo+=(dif/PI*(1.-F)+min(D*G*F,vec3(6.)))*nl*uKeyCol*sh*PI*.62; }
  for(int i=0;i<LN;i++){ if(i>=uLN) break; vec3 L=uLP[i].xyz-vP; float d2=dot(L,L), r=uLP[i].w; float at=clamp(1.-d2*d2/(r*r*r*r),0.,1.); if(at<=0.) continue; at=at*at/(d2+1.); L/=sqrt(d2); float sp=uLC[i].w; if(sp>0.) at*=smoothstep(sp,mix(sp,1.,.55),L.y); 
    float nl=clamp((dot(N,L)+wrap)/(1.+wrap),0.,1.); vec3 H=normalize(V+L); float nh=clamp(dot(N,H),0.,1.),vh=clamp(dot(V,H),0.,1.); float d=nh*nh*(a2-1.)+1.; float D=min(a2/(PI*d*d),40.); float k=(ro+1.)*(ro+1.)/8.; float G=1./((nv*(1.-k)+k)*(nl*(1.-k)+k)*4.+.001); vec3 F=F0+(1.-F0)*pow(1.-vh,5.); lo+=(dif/PI*(1.-F)+D*G*F)*nl*uLC[i].rgb*at*PI; }
  // ambient
  vec3 amb=mix(uAmbD,uAmbU,N.y*.5+.5)*mix(.82,1.,sh); vec3 Fr=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.); vec3 R=reflect(-V,N); vec3 spec=envMap(vP,R,ro);
  if(refl>0.&&uHasRefl>.5&&abs(vP.y-uReflY)<(id==8?.2:.06)){ vec2 s=gl_FragCoord.xy/uRes; vec2 j=(texture(uNoise,q*.55).rg-.5)*(id==8?.05:.010*(.3+ro)); float bl=ro*.018+.0012; float lv=1.2+ro*7.; 
#if RT==5
    vec3 rr=min(textureLod(uRefl,s+j,lv).rgb,vec3(5.))*.4+min(textureLod(uRefl,s+j+vec2(bl,bl),lv+.6).rgb,vec3(5.))*.15+min(textureLod(uRefl,s+j-vec2(bl,bl),lv+.6).rgb,vec3(5.))*.15+min(textureLod(uRefl,s+j+vec2(-bl,bl*1.6),lv+.6).rgb,vec3(5.))*.15+min(textureLod(uRefl,s+j-vec2(-bl,bl*1.6),lv+.6).rgb,vec3(5.))*.15; 
#else
    vec3 rr=min(textureLod(uRefl,s+j,lv).rgb,vec3(5.))*.5+min(textureLod(uRefl,s+j+vec2(bl,bl*1.3),lv+.8).rgb,vec3(5.))*.5;
#endif
    spec=mix(spec,rr,refl); Fr=max(Fr,vec3(id==2?.14:.10)*refl)+vec3(.16)*refl*pow(1.-nv,2.); }
  lo+=(amb*dif*(1.-Fr)+spec*Fr*mix(1.,ao,.6))*ao; 
  lo+=sheen*dif*pow(1.-nv,3.)*(uAmbU+uKeyCol*.25); lo+=emc;
  if(uRimK>0.){ float rim=pow(1.-nv,3.)*smoothstep(-.3,.7,N.y+.2); lo+=rim*uRimK*(uAmbU+uKeyCol*.35)*(.25+al*.75); }
  lo+=uGlowCol*uFlash*(.25+pow(1.-nv,2.));
  if(uGlassPass>.5){ float f=.05+.75*pow(1.-nv,4.); vec3 g=envMap(vP,R,ro)*f*1.1; if(id==11){ o=vec4(g+al*(uAmbU*.10),mix(.10,.55,f)); } else if(id==8&&uTint.a>.99){ float k=pow(1.-nv,3.); if(gl_FrontFacing){ float a=mix(.26,.80,k); vec3 body=al*(uAmbU*.75+uKeyCol*.10)*a; vec3 hi=max(lo-emc-amb*dif,vec3(0.)); o=vec4(body+spec*(.05+.75*k)+min(hi*.25,vec3(1.2))+emc*.10+vec3(.5)*(uAmbU+.15)*sheen,a); } else { float w=smoothstep(.62,.72,nv); vec3 sea=vec3(.10,.42,.50)*(uAmbU+.25)*(1.-uNight*.35), sky=uOutdoor>.5?skyCol(-V,0.):uAmbU*1.2+uKeyCol*.12; o=vec4(mix(sea,sky,w*.55)+emc*.5,mix(.93,.42,w)); } } else o=vec4(lo,uTint.a); return; }
  if(uWater.y>.5&&vP.y<uWater.x&&vP.y>uWater.x-6.6&&all(greaterThan(vP.xz,uBasin.xy))&&all(lessThan(vP.xz,uBasin.zw))){ // below the water line: moving light, then colour lost with distance
    float dp=uWater.x-vP.y; vec3 sun=uKeyCol*.30+uAmbU*.35; lo+=al*sun*caust(vP.xz+N.xz*.4)*clamp(N.y*.6+.55,0.,1.)*exp(-dp*.30)*smoothstep(0.,.15,dp)*1.7; float path=uWater.z>.5?dist:min(dp/max(V.y,.22),7.); vec3 T=exp(-path*vec3(.30,.085,.055)); vec3 sea=vec3(.05,.30,.36)*(uAmbU+.22)*(1.-uNight*.35); lo=mix(sea,lo,T); }
  float fog=uOutdoor>.5||uCeil>60.?1.-exp(-pow(max(dist-40.,0.)*.0026,1.3)):1.-exp(-dist*.0022); lo=mix(lo,uOutdoor>.5||uCeil>60.?uHor*.9:uAmbU*.55,fog);
  if(!(lo.x>=0.&&lo.y>=0.&&lo.z>=0.&&lo.x<1e4)) lo=al*uAmbU; // never let one bad pixel spread
  o=vec4(lo*uTint.rgb,1.);
}`;
export const PART_VERT = `#version 300 es
precision highp float; layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform mat4 uVP; uniform float uH; out vec4 c; void main(){ gl_Position=uVP*vec4(aP.xyz,1.); gl_PointSize=clamp(aP.w*uH/gl_Position.w,1.,120.); c=aC; }`;
export const PART_FRAG = `#version 300 es
precision mediump float; in vec4 c; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(d>1.) discard; float a=exp(-d*3.5)*(1.-d); o=vec4(c.rgb*a*c.a,0.); }`;
export const POST_VERT = `#version 300 es
precision highp float; out vec2 u; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); u=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
export const DOWN_FRAG = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; 
void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x+=2)for(int y=-1;y<=1;y+=2) c+=min(texture(uT,u+vec2(x,y)*uPx).rgb,vec3(12.)); c*=.25; if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.0,2.2,l); } o=vec4(c,1.); }`;
export const UP_FRAG = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; void main(){ vec3 c=texture(uT,u).rgb*4.; c+=(texture(uT,u+vec2(uPx.x,0.)).rgb+texture(uT,u-vec2(uPx.x,0.)).rgb+texture(uT,u+vec2(0.,uPx.y)).rgb+texture(uT,u-vec2(0.,uPx.y)).rgb)*2.; c+=texture(uT,u+uPx).rgb+texture(uT,u-uPx).rgb+texture(uT,u+vec2(uPx.x,-uPx.y)).rgb+texture(uT,u-vec2(uPx.x,-uPx.y)).rgb; o=vec4(c/16.,1.); }`;
export const AO_FRAG = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uD; uniform vec2 uPx; uniform vec4 uPr; // near,far,tan*aspect,tan
float lz(vec2 p){ float d=texture(uD,p).r*2.-1.; return 2.*uPr.x*uPr.y/(uPr.y+uPr.x-d*(uPr.y-uPr.x)); }
vec3 pos(vec2 p){ float z=lz(p); return vec3((p*2.-1.)*uPr.zw*z,-z); }
void main(){ float z=lz(u); if(z>70.){ o=vec4(1.); return; } vec3 p=pos(u); vec3 dx=pos(u+vec2(uPx.x,0.))-p, dx2=p-pos(u-vec2(uPx.x,0.)), dy=pos(u+vec2(0.,uPx.y))-p, dy2=p-pos(u-vec2(0.,uPx.y)); vec3 n=normalize(cross(abs(dx.z)<abs(dx2.z)?dx:dx2,abs(dy.z)<abs(dy2.z)?dy:dy2));
 float r=.55, sr=clamp(r/(z*uPr.w)*.5,.002,.10); float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283; float oc=0.; for(int i=0;i<10;i++){ float f=(float(i)+.5)/10.; float t=a+float(i)*2.39996; vec2 s=u+vec2(cos(t)*uPr.w/uPr.z,sin(t))*sr*sqrt(f); vec3 v=pos(s)-p; float d=length(v); oc+=max(0.,dot(n,v)/(d+.001)-.12)*smoothstep(r*2.,r*.3,d); } o=vec4(clamp(1.-oc/10.*2.0,0.,1.)); }`;
export const BLUR_FRAG = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; void main(){ float s=0.; for(int x=-2;x<2;x++)for(int y=-2;y<2;y++) s+=texture(uT,u+(vec2(x,y)+.5)*uPx).r; o=vec4(s/16.); }`;
export const FINAL_FRAG = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uT,uB,uA; uniform float uAO,uBloom,uExp,uVig,uTime,uFade; uniform vec4 uMood;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec3 c=texture(uT,u).rgb; if(uAO>.5){ float a=texture(uA,u).r; float l=max(c.r,max(c.g,c.b)); c*=mix(mix(vec3(a),vec3(1.),.12)*vec3(1.),vec3(1.),smoothstep(1.2,3.,l)); } c+=texture(uB,u).rgb*uBloom; c*=uExp; float l=dot(c,vec3(.21,.72,.07)); c=mix(vec3(l),c,1.10*uMood.a)*uMood.rgb; c=aces(c*.82); c=mix(c,c*c*(3.-2.*c),.22); c*=mix(vec3(.985,.995,1.02),vec3(1.02,1.,.975),smoothstep(.1,.8,l)); vec2 v=u-.5; c*=1.-dot(v,v)*uVig; c=pow(c,vec3(1./2.2)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; o=vec4(c*uFade,1.); }`;
