/* The land itself: loads the baked world plan and answers how high, how warm, how wet and of what kind a place is.
   Metres. x to the east, z to the south, y up, the sea at 0. */
'use strict';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},TAU=Math.PI*2;
const RNG=s=>{let a=s>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const hash2=(x,y,s=0)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
/* value noise from a table, quick enough to be asked a few thousand times a frame */
const NT=new Float32Array(65536);{const r=RNG(77);for(let i=0;i<65536;i++)NT[i]=r()*2-1}
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const a=i&255,b=i+1&255,c=(j&255)<<8,d=(j+1&255)<<8,p=NT[c|a],q=NT[d|a];return p+(NT[c|b]-p)*f+((q+(NT[d|b]-q)*f)-(p+(NT[c|b]-p)*f))*g};
const World={W:20480,H:12800,
 async load(on){const[j,b]=await Promise.all([fetch('data/world.json').then(r=>{if(!r.ok)throw new Error('world.json '+r.status);return r.json()}),this.bytes('data/world.png',on)]);Object.assign(this,j);this.nx=j.nx;this.unpack(await this.png(b));
  this.near=new Int8Array(128*80).fill(-1);for(const[i,c]of this.cities.entries()){const r=c.R+200;for(let v=Math.floor((c.z-r)/160);v<=(c.z+r)/160;v++)for(let u=Math.floor((c.x-r)/160);u<=(c.x+r)/160;u++)if(u>=0&&v>=0&&u<128&&v<80)this.near[v*128+u]=i}},
 async bytes(u,on){const r=await fetch(u);if(!r.ok)throw new Error(u+' '+r.status);const all=+r.headers.get('content-length')||1713000;if(!r.body||!r.body.getReader)return new Uint8Array(await r.arrayBuffer());const rd=r.body.getReader(),l=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;l.push(value);n+=value.length;on&&on(Math.min(1,n/all))}const o=new Uint8Array(n);n=0;for(const c of l){o.set(c,n);n+=c.length}return o},
 /* our own reader of the grey picture: a canvas may alter the bytes */
 async png(b){const d=new DataView(b.buffer,b.byteOffset,b.length);let p=8,w=0,h=0;const l=[];while(p<b.length){const n=d.getUint32(p),t=String.fromCharCode(...b.subarray(p+4,p+8));if(t==='IHDR'){w=d.getUint32(p+8);h=d.getUint32(p+12)}else if(t==='IDAT')l.push(b.subarray(p+8,p+8+n));p+=12+n}
  if(typeof DecompressionStream==='undefined')throw new Error('This browser is too old to open the world. Please update it.');
  const raw=new Uint8Array(await new Response(new Blob(l).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),o=new Uint8Array(w*h);for(let j=0;j<h;j++)o.set(raw.subarray(j*(w+1)+1,(j+1)*(w+1)),j*w);return o},
 unpack(o){const X=this.nx,Y=this.ny,F=X*Y,N=this.n,S=N*this.m,G=this.G=new Float32Array(F),q=new Uint16Array(F);for(let j=0,k=0;j<Y;j++)for(let i=0;i<X;i++,k++){const z=o[k]<<8|o[F+k],d=z>>>1^-(z&1),l=i?q[k-1]:0,u=j?q[k-X]:0;q[k]=(i&&j?l+u-q[k-X-1]:i?l:u)+d;G[k]=q[k]/16-200}
  let p=2*F;const row=(n,w)=>{const a=new Uint8Array(n);for(let k=0;k<n;k+=w){let c=0;for(let i=0;i<w;i++){c=c+o[p+k+i]&255;a[k+i]=c}}p+=n;return a};this.road=row(F,X);this.bio=row(S,N);this.con=row(S,N);this.tmp=row(S,N);this.wet=row(S,N);this.wat=row(S,N);this.pav=row(S,N);this.lid=row(S,N)},
 cubic(x,z){const X=this.nx,G=this.G,u=clamp(x/10,1,X-3.01),v=clamp(z/10,1,this.ny-3.01),i=u|0,j=v|0,f=u-i,e=v-j,a0=-.5*f+f*f-.5*f*f*f,a1=1-2.5*f*f+1.5*f*f*f,a2=.5*f+2*f*f-1.5*f*f*f,a3=-.5*f*f+.5*f*f*f;let k=(j-1)*X+i-1;const r0=a0*G[k]+a1*G[k+1]+a2*G[k+2]+a3*G[k+3];k+=X;const r1=a0*G[k]+a1*G[k+1]+a2*G[k+2]+a3*G[k+3];k+=X;const r2=a0*G[k]+a1*G[k+1]+a2*G[k+2]+a3*G[k+3];k+=X;const r3=a0*G[k]+a1*G[k+1]+a2*G[k+2]+a3*G[k+3];return r0*(-.5*e+e*e-.5*e*e*e)+r1*(1-2.5*e*e+1.5*e*e*e)+r2*(.5*e+2*e*e-1.5*e*e*e)+r3*(-.5*e*e+.5*e*e*e)},
 lin(a,w,h,s,x,z){const u=clamp(x/s,0,w-1.01),v=clamp(z/s,0,h-1.01),i=u|0,j=v|0,f=u-i,e=v-j,k=j*w+i;return(a[k]*(1-f)+a[k+1]*f)*(1-e)+(a[k+w]*(1-f)+a[k+w+1]*f)*e},
 roadAt(x,z){return this.lin(this.road,this.nx,this.ny,10,x,z)/255},
 waterAt(x,z){return this.lin(this.wat,this.n,this.m,20,x,z)/255},
 cityNear(x,z){const u=x/160|0,v=z/160|0;if(u<0||v<0||u>127||v>79)return null;const i=this.near[v*128+u];return i<0?null:this.cities[i]},
 h(x,z){let y=this.cubic(x,z);if(y<.4)return y;let a=1;const c=this.cityNear(x,z);if(c){const d=Math.hypot(x-c.x,z-c.z);a=ss(c.R+10,c.R+90,d);if(a<=0)return y}
  a*=ss(.9,.45,this.roadAt(x,z))*ss(.94,.8,this.waterAt(x,z))*ss(.4,3,y);if(a<=.01)return y;return y+a*(vn(x*.047,z*.047)*1.25+vn(x*.13+9,z*.13)*.5+vn(x*.41,z*.41+5)*.13)},
 normal(x,z,e=1.2){const a=this.h(x-e,z)-this.h(x+e,z),b=this.h(x,z-e)-this.h(x,z+e),l=Math.hypot(a,2*e,b);return[a/l,2*e/l,b/l]},
 cell(x,z){return clamp(Math.round(z/20),0,this.m-1)*this.n+clamp(Math.round(x/20),0,this.n-1)},
 at(x,z){const k=this.cell(x,z);return{bio:this.bio[k],cont:this.con[k],t:this.lin(this.tmp,this.n,this.m,20,x,z)/4-20,wet:this.lin(this.wet,this.n,this.m,20,x,z)/255}},
 /* the level of river or lake water here, or the sea */
 rivers2(){const C=128;this.rg=new Map();for(const[a,r]of this.rivers.entries())for(let i=0;i<r.P.length-1;i++){const p=r.P[i],q=r.P[i+1],b=p[3]+q[3];for(let v=Math.floor((Math.min(p[1],q[1])-b)/C);v<=(Math.max(p[1],q[1])+b)/C;v++)for(let u=Math.floor((Math.min(p[0],q[0])-b)/C);u<=(Math.max(p[0],q[0])+b)/C;u++){const k=v*1000+u;let l=this.rg.get(k);if(!l)this.rg.set(k,l=[]);l.push([a,i])}}
  this.lg=new Map();for(const l of this.lakes){const r=Math.sqrt(l.area*1e6/Math.PI)*1.9+40;l.rr=r}},
 water(x,z){const g=this.cubic(x,z);let lv=0;if(!this.rg)this.rivers2();const l=this.rg.get(Math.floor(z/128)*1000+Math.floor(x/128));if(l)for(const[a,i]of l){const p=this.rivers[a].P[i],q=this.rivers[a].P[i+1],dx=q[0]-p[0],dz=q[1]-p[1],t=clamp(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t);if(d<lerp(p[3],q[3],t)+3)lv=Math.max(lv,lerp(p[2],q[2],t))}
  const id=this.lakeAt(x,z);if(id){const k=this.lakes[id-1];if(g<k.lv)lv=Math.max(lv,k.lv)}return lv},
 /* number of the lake here, its shore of one cell included */
 lakeAt(x,z){const i=clamp(Math.round(x/20),1,this.n-2),j=clamp(Math.round(z/20),1,this.m-2),k=j*this.n+i,L=this.lid;return L[k]||L[k-1]||L[k+1]||L[k-this.n]||L[k+this.n]||0},
 bridge(x,z){let b=-1e9;for(const o of this.bridges){const dx=x-o.x,dz=z-o.z;if(Math.abs(dx)>90||Math.abs(dz)>90)continue;const s=Math.sin(o.a),c=Math.cos(o.a),u=dx*s+dz*c,v=dx*c-dz*s;if(Math.abs(v)<o.w&&Math.abs(u)<o.l/2+1)b=Math.max(b,bridgeY(o,u))}return b}
};
const bridgeY=(o,u)=>{const t=clamp(u/o.l+.5,0,1),e=ss(0,.22,t)*ss(1,.78,t);return lerp(lerp(o.ya,o.yb,t),o.y+.3+Math.sin(t*Math.PI)*Math.min(1.6,o.l*.03),e)+.12};
const BIO=['sea','beach','grass','forest','ancient','taiga','snow','alpine','desert','savanna','volcanic','wetland','crystal','night','meadow','glacier'];
