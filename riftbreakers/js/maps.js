/* RIFTBREAKERS maps: geometry, collision, navigation, baked light. 180-degree rotational symmetry keeps both teams even. */
'use strict';
class World{
 constructor(id){this.id=id;this.batch=new Batch();this.boxes=[];this.ramps=[];this.lights=[];this.pads=[];this.teles=[];this.doors=[];this.movers=[];this.belts=[];this.water=[];this.hurt=[];this.crates=[];this.shardN=[];this.areas=[];this.spawns=[[],[]];this.S=1;this.i=0;this.killY=-30;this.box0=[-47,-6,-33];this.box1=[47,18,33];this.dyn=[];this.fxDecor=[];this.secrets=[];this.vis=null}
 st(s){return typeof s==='string'?MAT[s]:s}
 /* solid or decorative box, base at y */
 b(x,y,z,sx,sy,sz,s,o={}){const m=this.st(s);x*=this.S;z*=this.S;if(!o.hid){const ry=(o.ry||0)+(this.S<0?Math.PI:0);this.batch.add(o.mesh||'box',M.trs(x,y+sy/2,z,(o.rx||0),ry,(o.rz||0),sx,sy,sz),m.c,o.em??m.em??0,m.ro??.7,m.me??0,o.ta??1,m.pa??0)}
  if(!o.nc)this.boxes.push({a:[x-sx/2,y,z-sz/2],b:[x+sx/2,y+sy,z+sz/2],low:o.low})}
 d(mesh,x,y,z,sx,sy,sz,s,o={}){this.b(x,y,z,sx,sy,sz,s,{mesh,nc:1,...o})}
 slab(x0,z0,x1,z1,y,t,s){this.b((x0+x1)/2,y-t,(z0+z1)/2,x1-x0,t,z1-z0,s)}
 /* ramp rising toward dir: 0 +x, 1 -x, 2 +z, 3 -z */
 ramp(x0,z0,x1,z1,y0,y1,dir,s,steps=1){const S=this.S;let a=[x0*S,z0*S],b=[x1*S,z1*S];const X0=Math.min(a[0],b[0]),X1=Math.max(a[0],b[0]),Z0=Math.min(a[1],b[1]),Z1=Math.max(a[1],b[1]);const D=S<0?[1,0,3,2][dir]:dir;this.ramps.push({a:[X0,y0,Z0],b:[X1,y1,Z1],d:D});const m=this.st(s),cx=(X0+X1)/2,cz=(Z0+Z1)/2,w=X1-X0,l=Z1-Z0,h=y1-y0;
  if(steps){const n=Math.max(3,Math.round(h/.3));for(let i=0;i<n;i++){const f=(i+.5)/n,hh=h*(i+1)/n-.06,al=D<2;const L=(al?w:l)/n;const p=(D===0||D===2?f:1-f);this.batch.add('box',M.trs(al?X0+w*p:cx,y0+hh/2,al?cz:Z0+l*p,0,0,0,al?L:w,hh,al?l:L),m.c,0,m.ro??.7,m.me??0,1,m.pa??0)}}
  else this.batch.add('wedge',M.trs(cx,(y0+y1)/2,cz,0,[Math.PI/2,-Math.PI/2,0,Math.PI][D],0,D<2?l:w,h,D<2?w:l),m.c,0,m.ro??.7,m.me??0,1,m.pa??0)}
 light(x,y,z,c,r=9,k=1){this.lights.push({p:[x*this.S,y,z*this.S],c:V.mul(hex(c),k),r})}
 both(f){this.S=1;this.i=0;f(0);this.S=-1;this.i=1;f(1);this.S=1;this.i=0}
 /* room walls with doorways. doors: [side(n,s,e,w), centre, width, height, auto] */
 room(x0,z0,x1,z1,y,h,s,doors,o={}){const t=o.t||.5;const side=(k)=>{const hor=k==='n'||k==='s';const f=k==='n'?z0:k==='s'?z1:k==='w'?x0:x1;const a=hor?x0:z0,b=hor?x1:z1;let cur=a;const ds=doors.filter(d=>d[0]===k).sort((p,q)=>p[1]-q[1]);const put=(p,q,yy,hh)=>{if(q-p<.05||hh<.05)return;hor?this.b((p+q)/2,yy,f,q-p,hh,t,s):this.b(f,yy,(p+q)/2,t,hh,q-p,s)};
   for(const d of ds){const l=d[1]-d[2]/2,r=d[1]+d[2]/2,dh=d[3]||2.8;put(cur,l,y,h);if((d[5]||0)>0)put(l,r,y,d[5]);put(l,r,y+(d[5]||0)+dh,h-dh-(d[5]||0));cur=r;if(o.trim)for(const q of[l,r])hor?this.d('box',q,y,f,.16,dh,t+.14,o.trim):this.d('box',f,y,q,t+.14,dh,.16,o.trim);if(d[4])this.door(hor?d[1]:f,y,hor?f:d[1],hor?d[2]:t*.5,dh,hor?t*.5:d[2])}put(cur,b,y,h)};['n','s','e','w'].forEach(side)}
 door(x,y,z,sx,sy,sz){x*=this.S;z*=this.S;this.doors.push({p:[x,y,z],s:[sx,sy,sz],o:0,k:'door',a:[x-sx/2,y,z-sz/2],b:[x+sx/2,y+sy,z+sz/2]})}
 pad(x,y,z,vx,vy,vz){const S=this.S;this.pads.push({p:[x*S,y,z*S],v:[vx*S,vy,vz*S]})}
 tele(a,b){const S=this.S;const f=p=>[p[0]*S,p[1],p[2]*S];this.teles.push({a:f(a),b:f(b)})}
 mover(x,y,z,sx,sy,sz,to,per,ph=0){const S=this.S;this.movers.push({p0:[x*S,y,z*S],p1:[to[0]*S,to[1],to[2]*S],s:[sx,sy,sz],per,ph,a:[0,0,0],b:[0,0,0],v:[0,0,0],k:'mover'})}
 belt(x0,z0,x1,z1,y,vx,vz){const S=this.S;this.belts.push({a:[Math.min(x0*S,x1*S),y-.2,Math.min(z0*S,z1*S)],b:[Math.max(x0*S,x1*S),y+.6,Math.max(z0*S,z1*S)],v:[vx*S,0,vz*S]})}
 crate(x,y,z,s=1.3){this.crates.push([x*this.S,y,z*this.S,s])}
 shard(...l){for(const p of l)this.shardN.push([p[0]*this.S,p[1],p[2]*this.S])}
 spawn(x,y,z){this.spawns[this.S>0?0:1].push([x*this.S,y,z*this.S])}
 area(n,x0,z0,x1,z1,y0,y1,d){this.areas.push({n,a:[x0,y0,z0],b:[x1,y1,z1],d})}
 areaAt(p){for(const q of this.areas)if(p[0]>=q.a[0]&&p[0]<=q.b[0]&&p[1]>=q.a[1]&&p[1]<=q.b[1]&&p[2]>=q.a[2]&&p[2]<=q.b[2])return q;return null}
 /* greenery */
 tree(x,y,z,h,s1,s2,seed=1){const r=RNG(seed*77+Math.round(x*13+z*7));const X=x,Z=z;this.d('cyl',X,y,Z,h*.13,h*.62,h*.13,s1,{ta:.55,rz:(r()-.5)*.12});for(let i=0;i<5;i++){const a=r()*TAU,q=h*.2*r()+h*.08,sz=h*(.42+r()*.25);this.d('leaf',X+Math.cos(a)*q,y+h*(.42+r()*.28),Z+Math.sin(a)*q,sz,sz*.8,sz,s2,{ry:r()*6})}this.boxes.push({a:[X*this.S-h*.05,y,Z*this.S-h*.05],b:[X*this.S+h*.05,y+h*.6,Z*this.S+h*.05]})}
 bush(x,y,z,s,m){this.d('leaf',x,y-s*.2,z,s,s*.85,s,m,{ry:x*3+z})}
 grassy(x0,z0,x1,z1,y,n,m,seed){const r=RNG(seed);for(let i=0;i<n;i++){const s=.45+r()*.5;this.d('grass',lerp(x0,x1,r()),y,lerp(z0,z1,r()),s*1.5,s*.9,s*1.5,m,{ry:r()*6})}}
 rock(x,y,z,s,m,h=.8,col=1){this.d('rock',x,y-s*.2,z,s*1.25,s*h*1.25,s*1.25,m,{ry:x*2+z*3});if(col)this.boxes.push({a:[x*this.S-s*.42,y,z*this.S-s*.42],b:[x*this.S+s*.42,y+s*h*.72,z*this.S+s*.42]})}
 crystal(x,y,z,h,m,c){const r=RNG(Math.round(x*31+z*17)+5);for(let i=0;i<4;i++){const a=r()*TAU,q=i?h*.22:0,k=i?.4+r()*.3:1;this.d('cry',x+Math.cos(a)*q,y-h*.1,z+Math.sin(a)*q,h*.42*k,h*1.1*k,h*.42*k,m,{rx:i?(r()-.5)*.8:0,rz:i?(r()-.5)*.8:0})}this.boxes.push({a:[x*this.S-h*.16,y,z*this.S-h*.16],b:[x*this.S+h*.16,y+h*.7,z*this.S+h*.16]});this.light(x,y+h*.6,z,c,7,1.4)}
 lamp(x,y,z,h,s,c,k=1.4){this.d('cyl',x,y,z,.14,h,.14,s);this.d('box',x,y+h,z,.5,.14,.5,s);this.d('box',x,y+h-.1,z,.36,.1,.36,{c:hex(c),em:5});this.light(x,y+h-.4,z,c,9,k)}
 sign(x,y,z,sx,sy,c,ry=0,em=3.2){this.d('box',x,y,z,sx,sy,.08,{c:hex(c),em,pa:PAT.screen},{ry});}
 finish(){this.batch.l;this.mm=this.minimap&&0;this.solidAll=this.boxes;this.nav=new Nav(this)}
 /* ---- ray queries ---- */
 ray(o,d,max,extra){let best=max,n=null,bx=null;const L=[this.boxes,this.dyn];for(const l of L)for(let i=0;i<l.length;i++){const q=l[i];if(q.off)continue;const r=rayBox(o,d,q.a,q.b,best);if(r!==null&&r.t<best){best=r.t;n=r.n;bx=q}}
  for(const q of this.ramps){const r=rayRamp(o,d,q,best);if(r!==null&&r.t<best){best=r.t;n=r.n;bx=q}}
  if(extra)for(const q of extra){const r=q.obb?rayObb(o,d,q,best):rayBox(o,d,q.a,q.b,best);if(r!==null&&r.t<best){best=r.t;n=r.n;bx=q}}
  return{hit:n!==null,t:best,p:V.mad(o,d,best),n:n||[0,1,0],box:bx}}
 /* ---- light + occlusion volume ---- */
 bake(R){const a=this.box0,b=this.box1,nx=Math.ceil(b[0]-a[0]),ny=Math.ceil(b[1]-a[1]),nz=Math.ceil(b[2]-a[2]);const occ=new Uint8Array(nx*ny*nz),ix=(x,y,z)=>x+nx*(y+ny*z);
  for(const q of this.boxes){const x0=Math.max(0,Math.round(q.a[0]-a[0])),x1=Math.min(nx,Math.max(x0+1,Math.round(q.b[0]-a[0]))),y0=Math.max(0,Math.round(q.a[1]-a[1])),y1=Math.min(ny,Math.max(y0+(q.b[1]-q.a[1]>.45?1:0),Math.round(q.b[1]-a[1]))),z0=Math.max(0,Math.round(q.a[2]-a[2])),z1=Math.min(nz,Math.max(z0+1,Math.round(q.b[2]-a[2])));if(q.b[0]-q.a[0]<.35&&q.b[2]-q.a[2]<.35)continue;for(let z=z0;z<z1;z++)for(let y=y0;y<y1;y++)occ.fill(1,ix(x0,y,z),ix(x1-1,y,z)+1)}
  const dirs=[];const r=RNG(3);for(let i=0;i<14;i++){const f=i*2.399,y=1-(i+.5)/14*1.35,s=Math.sqrt(Math.max(0,1-y*y));dirs.push([Math.cos(f)*s,y,Math.sin(f)*s])}
  const d=new Uint8Array(nx*ny*nz*4),acc=new Float32Array(nx*ny*nz*3);
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const k=ix(x,y,z);let v=0;for(const q of dirs){let f=1;for(let s=1;s<=7;s++){const X=x+.5+q[0]*s|0,Y=y+.5+q[1]*s|0,Z=z+.5+q[2]*s|0;if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz)break;if(occ[ix(X,Y,Z)]){f=s/9;break}}v+=f}v/=dirs.length;d[k*4+3]=255*Math.min(1,.12+v*1.08)}
  for(const l of this.lights){const c=[l.p[0]-a[0]-.5,l.p[1]-a[1]-.5,l.p[2]-a[2]-.5],R2=l.r*l.r;for(let z=Math.max(0,Math.floor(c[2]-l.r));z<Math.min(nz,c[2]+l.r);z++)for(let y=Math.max(0,Math.floor(c[1]-l.r));y<Math.min(ny,c[1]+l.r);y++)for(let x=Math.max(0,Math.floor(c[0]-l.r));x<Math.min(nx,c[0]+l.r);x++){const dx=c[0]-x,dy=c[1]-y,dz=c[2]-z,D=dx*dx+dy*dy+dz*dz;if(D>R2)continue;const L=Math.sqrt(D),n=Math.floor(L);let vis=1;for(let s=1;s<n;s++){const f=s/L;if(occ[ix(clamp(x+dx*f+.5|0,0,nx-1),clamp(y+dy*f+.5|0,0,ny-1),clamp(z+dz*f+.5|0,0,nz-1))]){vis=.12;break}}const at=Math.pow(1-D/R2,2)/(1+D*.12)*vis,k=ix(x,y,z)*3;acc[k]+=l.c[0]*at;acc[k+1]+=l.c[1]*at;acc[k+2]+=l.c[2]*at}}
  for(let i=0;i<nx*ny*nz;i++)for(let c=0;c<3;c++)d[i*4+c]=255*Math.min(1,Math.sqrt(acc[i*3+c]/6));
  return{t:R.makeVol(nx,ny,nz,d),min:a,size:[nx,ny,nz]}}
}
function rayBox(o,d,a,b,max){let t0=-1e9,t1=max,ax=-1,s=0;for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-9){if(o[i]<a[i]||o[i]>b[i])return null;continue}let p=(a[i]-o[i])/d[i],q=(b[i]-o[i])/d[i],sg=-1;if(p>q){const t=p;p=q;q=t;sg=1}if(p>t0){t0=p;ax=i;s=sg}if(q<t1)t1=q;if(t0>t1)return null}if(t0<0||ax<0)return null;const n=[0,0,0];n[ax]=s;return{t:t0,n}}
function rayObb(o,d,q,max){const c=Math.cos(q.yaw),s=Math.sin(q.yaw),x=o[0]-q.p[0],z=o[2]-q.p[2];const lo=[x*c-z*s,o[1]-q.p[1],x*s+z*c],ld=[d[0]*c-d[2]*s,d[1],d[0]*s+d[2]*c];const r=rayBox(lo,ld,[-q.w/2,0,-q.d/2],[q.w/2,q.h,q.d/2],max);if(!r)return null;const n=r.n;r.n=[n[0]*c+n[2]*s,n[1],-n[0]*s+n[2]*c];return r}
const rampY=(q,x,z)=>{const f=q.d===0?(x-q.a[0])/(q.b[0]-q.a[0]):q.d===1?(q.b[0]-x)/(q.b[0]-q.a[0]):q.d===2?(z-q.a[2])/(q.b[2]-q.a[2]):(q.b[2]-z)/(q.b[2]-q.a[2]);return q.a[1]+clamp(f,0,1)*(q.b[1]-q.a[1])};
function rayRamp(o,d,q,max){const w=q.d<2?q.b[0]-q.a[0]:q.b[2]-q.a[2],h=q.b[1]-q.a[1];const n=V.norm(q.d===0?[-h,w,0]:q.d===1?[h,w,0]:q.d===2?[0,w,-h]:[0,w,h]);const p0=q.d===0||q.d===2?q.a:[q.b[0],q.a[1],q.b[2]];
 let t0=-1e9,t1=max,nn=null;for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-9){if(o[i]<q.a[i]||o[i]>q.b[i])return null;continue}let a=(q.a[i]-o[i])/d[i],b=(q.b[i]-o[i])/d[i],s=-1;if(a>b){[a,b]=[b,a];s=1}if(a>t0){t0=a;nn=[0,0,0];nn[i]=s}if(b<t1)t1=b;if(t0>t1)return null}
 const dn=V.dot(d,n),di=V.dot(V.sub(p0,o),n);if(Math.abs(dn)<1e-9){if(di<0)return null}else{const t=di/dn;if(dn<0){if(t>t0){t0=t;nn=n}}else if(t<t1)t1=t}if(t0>t1||t0<0||!nn)return null;return{t:t0,n:nn}}

/* ---------- navigation: multi-level grid built from collision ---------- */
class Nav{constructor(w){this.w=w;const C=this.C=1.3;/* the grid mirrors around the centre, so both teams get the same paths */const hx=Math.floor((w.box1[0]-w.box0[0]-2.6)/2/C),hz=Math.floor((w.box1[2]-w.box0[2]-2.6)/2/C);this.x0=(w.box0[0]+w.box1[0])/2-hx*C;this.z0=(w.box0[2]+w.box1[2])/2-hz*C;this.nx=2*hx+1;this.nz=2*hz+1;this.cols=[];this.nodes=[];
  const col=[...w.boxes,...(w.tiles||[]),...(w.covers||[])];
  for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++){const x=this.x0+i*C,z=this.z0+j*C,c=[];const near=col.filter(q=>x>q.a[0]-.45&&x<q.b[0]+.45&&z>q.a[2]-.45&&z<q.b[2]+.45);const tops=[];for(const q of near)if(x>q.a[0]-.1&&x<q.b[0]+.1&&z>q.a[2]-.1&&z<q.b[2]+.1)tops.push(q.b[1]);const rm=w.ramps.filter(q=>x>=q.a[0]&&x<=q.b[0]&&z>=q.a[2]&&z<=q.b[2]);for(const q of rm)tops.push(rampY(q,x,z));
   for(const y of[...new Set(tops.map(v=>Math.round(v*50)/50))]){if(y<w.killY+2||y>w.box1[1]-1)continue;if(near.some(q=>q.b[1]>y+.5&&q.a[1]<y+1.75))continue;if(rm.some(q=>rampY(q,x,z)>y+.3&&q.a[1]<y+1.5))continue;const tl=w.tiles?w.tiles.findIndex(q=>x>q.a[0]-.1&&x<q.b[0]+.1&&z>q.a[2]-.1&&z<q.b[2]+.1&&Math.abs(q.b[1]-y)<.05):-1;const n={i:this.nodes.length,x,y,z,l:[],gx:i,gz:j,t:tl};c.push(n);this.nodes.push(n)}this.cols.push(c)}
  const at=(i,j)=>i<0||j<0||i>=this.nx||j>=this.nz?[]:this.cols[j*this.nx+i];
  for(const n of this.nodes)for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){for(const m of at(n.gx+dx,n.gz+dz)){const dy=m.y-n.y;const D=Math.hypot(dx,dz)*C;if(dx&&dz){const a=at(n.gx+dx,n.gz).some(q=>Math.abs(q.y-n.y)<.6),b=at(n.gx,n.gz+dz).some(q=>Math.abs(q.y-n.y)<.6);if(!a||!b)continue}if(Math.abs(dy)<=.62)n.l.push([m,D+Math.abs(dy),0]);else if(!(dx&&dz)){if(dy>0&&dy<=1.35)n.l.push([m,D+2.5,1]);else if(dy<0&&dy>-7){const mx=(n.x+m.x)/2,mz=(n.z+m.z)/2;if(!w.ray([n.x,n.y+.9,n.z],V.norm([dx,0,dz]),C).hit&&!w.ray([m.x,n.y+.9,m.z],[0,-1,0],-dy).hit)n.l.push([m,D+1-dy*.3,2])}}}}
  /* walking along an edge costs more where a fall is deadly */if(w.killY>-20)for(const n of this.nodes){let k=0;for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])if(!at(n.gx+dx,n.gz+dz).some(m=>m.y-n.y<2&&m.y-n.y>-4))k++;n.e=k?Math.min(2.4,k*.8):0}
  for(const p of w.pads){const n=this.near(p.p),land=this.simPad(p),m=land&&this.near(land,3);if(n&&m)n.l.push([m,4,3])}
  for(const t of w.teles){const a=this.near(t.a),b=this.near(t.b);if(a&&b){a.l.push([b,3,3]);b.l.push([a,3,3])}}
  /* largest component from spawn */
  const st=this.near(w.spawns[0][0]||[0,0,0]);if(st){const q=[st];st.ok=1;while(q.length){const n=q.pop();for(const[m]of n.l)if(!m.ok){m.ok=1;q.push(m)}}}
  this.good=this.nodes.filter(n=>n.ok)}
 simPad(p){let q=[p.p[0],p.p[1]+.3,p.p[2]],v=p.v.slice();for(let i=0;i<150;i++){v[1]-=20*.04;const d=V.mul(v,.04),l=V.len(d),r=this.w.ray(q,V.mul(d,1/l),l);if(r.hit&&v[1]<0)return r.p;if(r.hit){v[0]*=-.2;v[2]*=-.2}else q=V.add(q,d);if(q[1]<this.w.killY)return null}return null}
 near(p,maxY=2.2){const i=Math.round((p[0]-this.x0)/this.C),j=Math.round((p[2]-this.z0)/this.C);let b=null,bd=1e9;for(let r=0;r<=4;r++){for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){if(Math.max(Math.abs(di),Math.abs(dj))!==r)continue;const a=i+di,c=j+dj;if(a<0||c<0||a>=this.nx||c>=this.nz)continue;for(const n of this.cols[c*this.nx+a]){if(this.dead&&this.dead.has(n.t))continue;const d=Math.hypot(n.x-p[0],n.z-p[2])+Math.abs(n.y-p[1])*2.2+(this.good&&!n.ok?5:0);if(Math.abs(n.y-p[1])<maxY+r*.3&&d<bd){bd=d;b=n}}}if(b&&r>=1&&(b.ok||!this.good))return b}return b}
 path(a,b,cost){const s=this.near(a,4),e=this.near(b,4);if(!s||!e)return null;const N=this.nodes.length;if(!this.g){this.g=new Float32Array(N);this.sn=new Int32Array(N);this.pr=new Int32Array(N);this.pk=new Uint8Array(N);this.sid=0}const id=++this.sid;const H=[],f=n=>Math.hypot(n.x-e.x,n.z-e.z)+Math.abs(n.y-e.y);const push=(n,v)=>{let i=H.length;H.push([v,n]);while(i){const p=(i-1)>>1;if(H[p][0]<=v)break;H[i]=H[p];i=p}H[i]=[v,n]};const pop=()=>{const t=H[0],l=H.pop();if(H.length){let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=l[0])break;H[i]=H[c];i=c}H[i]=l}return t[1]};
  this.g[s.i]=0;this.sn[s.i]=id;this.pr[s.i]=-1;push(s,f(s));let k=0;while(H.length&&k++<6000){const n=pop();if(n===e)break;const gn=this.g[n.i];for(const[m,c,kind]of n.l){if(this.dead&&this.dead.has(m.t)||this.gates&&this.gates.some(q=>!q.off&&m.x>q.a[0]-.3&&m.x<q.b[0]+.3&&m.z>q.a[2]-.3&&m.z<q.b[2]+.3&&m.y<q.b[1]&&m.y>q.a[1]-1))continue;const v=gn+c+(m.e||0)+(cost?cost(m):0);if(this.sn[m.i]!==id||v<this.g[m.i]-1e-4){this.g[m.i]=v;this.sn[m.i]=id;this.pr[m.i]=n.i;this.pk[m.i]=kind;push(m,v+f(m))}}}
  if(this.sn[e.i]!==id)return null;const o=[];let c=e.i;while(c>=0){const n=this.nodes[c];o.push({x:n.x,y:n.y,z:n.z,k:this.pk[c]});c=this.pr[c]}o.reverse();if(o.length)o[0].k=0;return o}
 rand(r){let n;for(let i=0;i<30;i++){n=this.good[(r()*this.good.length)|0];if(!this.dead||!this.dead.has(n.t))break}return n}}

/* ---------- materials ---------- */
const MAT={};for(const[k,c,ro,me,pa,em]of[
 ['neonFloor','#4a5560',.42,.1,'tile'],['neonWall','#6d7a84',.55,.25,'panel'],['neonDark','#2c343c',.45,.4,'panel'],['bld','#4a5058',.6,.1,'window'],['bld2','#5e4a44',.7,0,'window'],['white','#cdd2cf',.45,.1,'panel'],['asphalt','#3b4046',.6,0,'dirt'],['orange','#d5582a',.5,.2,'panel'],['yellow','#d8a02a',.5,.1,'hazard'],['teal','#1f8f86',.45,.2,'panel'],['glassy','#1c2a30',.1,.3,'plain'],['redp','#a33327',.5,.2,'panel'],
 ['grassG','#4f7a2c',.95,0,'grass'],['stone','#8b8468',.85,0,'block'],['stoneD','#5f5c4b',.9,0,'block'],['carve','#a0946f',.8,0,'carved'],['dirt','#6b4c30',.95,0,'dirt'],['bark','#5b4430',.95,0,'bark'],['leafA','#4f8a2a',.8,0,'leaf'],['leafB','#76a336',.8,0,'leaf'],['leafC','#2f6f3a',.8,0,'leaf'],['leafP','#d77a9c',.8,0,'leaf'],['leafO','#d9862e',.8,0,'leaf'],['tuft','#7da83a',.9,0,'leaf'],['rockG','#77766a',.95,0,'cloudstone'],['wood','#7d5a38',.85,0,'bark'],['thatch','#b08d4c',.95,0,'bark'],
 ['iron','#5b6064',.5,.6,'panel'],['ironD','#34383b',.55,.6,'panel'],['conc','#7c7a74',.85,0,'cloudstone'],['concD','#55534f',.9,0,'cloudstone'],['grate','#5a5d5f',.5,.7,'grate'],['rust','#8a4a2a',.75,.35,'panel'],['cargoR','#a83a28',.55,.3,'panel'],['cargoB','#2c5f86',.55,.3,'panel'],['cargoY','#c98f24',.55,.3,'panel'],['cargoG','#4c6b3f',.55,.3,'panel'],['haz','#e0a21e',.6,.1,'hazard'],['ifloor','#6a6b69',.55,.25,'tile'],['pipe','#9a6a3f',.35,.8,'plain'],['steel','#a5abae',.3,.85,'plain'],
 ['marble','#e3dac6',.32,0,'cloudstone'],['marbleT','#e9e0cb',.28,0,'tile'],['marbleC','#dccfae',.4,0,'carved'],['brass','#c08a3a',.28,.9,'plain'],['brassP','#a87934',.35,.85,'panel'],['navyS','#33405e',.4,.1,'tile'],['mirror','#d6e2e6',.05,.95,'plain'],['book','#7a3b2a',.8,0,'block'],['turf','#6f9a4a',.95,0,'grass']])MAT[k]={c:hex(c),ro,me,pa:PAT[pa],em:em||0};
const glow=(c,em=3)=>({c:hex(c),em,ro:.5,me:0,pa:0}),cryst=(c,em=1)=>({c:hex(c),em,ro:.1,me:0,pa:PAT.crystal}),scr=(c,em=2.4)=>({c:hex(c),em,pa:PAT.screen,ro:.3,me:0});
MAT.water={c:hex('#1c6f78'),ro:.06,me:0,pa:PAT.water};MAT.void={c:hex('#0a0a12'),ro:1,me:0,pa:0};

const MAPS={};
/* =============== MAP 01 NEON DISTRICT =============== */
MAPS.neon={id:'RB-M01',n:'Neon District',earth:'314',tag:'Vertical city plaza at night',col:'#e8463c',
 env:{sky:0,sunD:V.norm([-.5,.62,-.45]),sunC:[.52,.6,.86],skyT:[.02,.035,.075],skyH:[.16,.1,.2],gnd:[.05,.05,.07],amb:1.25,fog:[.012,6,.05,.75],fogC:[.11,.085,.15],exp:1.55,wet:.85,grade:[1.02,1,1.03]},
 lore:'A public square at level 40, built around a hologram nobody remembers commissioning. When the Rift opened beneath the transit tunnel, the city rerouted traffic and kept the shops open.',
 sound:'Rain on glass, distant maglev, shop jingles in four languages.',
 bal:'Rotationally symmetric. Long rails only on the Skybridge, which is exposed from both roofs. Average base-to-plaza run is about 6 seconds for both teams.',
 events:['outage','train','surge'],
 build(w){const W=w;
  /* ground with tunnel cuts */
  W.slab(-46,-32,46,-2.6,0,.6,'neonFloor');W.slab(-46,2.6,46,32,0,.6,'neonFloor');
  for(const[a,b]of[[-46,-35],[-26,-13.5],[-9.5,9.5],[13.5,26],[35,46]])W.slab(a,-2.6,b,2.6,0,.6,'neonFloor');
  W.slab(-36,-3.2,36,3.2,-4.6,.6,'ifloor');
  W.both(i=>{W.b(0,-4.6,2.9,72,4,.6,'neonDark');W.ramp(-35,-2.6,-26,2.6,-4.6,0,1,'neonDark');W.b(-35.4,-4.6,0,.8,4.6,6.4,'neonDark');
   for(let x=-22;x<=20;x+=7){W.d('box',x,-1.05,2.5,3,.12,.1,glow('#ffb46a',4));W.light(x,-1.6,1.4,'#ff9a55',8,1.1)}
   W.d('cyl',-10,-1.2,-2.3,.35,40,.35,'pipe',{rz:Math.PI/2});W.b(-6,-4.6,1.2,1.4,1.3,1.4,'orange');W.b(-17,-4.6,-1.6,2,1.1,1,'neonDark');
   for(const x of[-13.5,-9.5])W.d('box',x,.0,0,.12,.12,5.2,glow('#ffc04a',2.5));});
  /* plaza */
  W.b(0,0,0,13,.35,13,'white');W.b(0,.35,0,9,.35,9,'neonDark');W.d('hexp',0,.7,0,3.4,.5,3.4,'white');W.b(0,.7,0,2.1,1.1,2.1,'teal',{mesh:'hexp'});W.boxes.push({a:[-1,1.8,-1],b:[1,2,1]});
  W.d('tor',0,3.4,0,5.6,5.6,5.6,{c:hex('#ff5548'),em:1.8,pa:PAT.holo,ro:.4,me:0},{rx:.5});W.d('tor',0,3.8,0,4.2,4.2,4.2,{c:hex('#37e0d0'),em:1.8,pa:PAT.holo,ro:.4,me:0},{rx:-.6,rz:.4});W.d('cry',0,2.1,0,1.5,3.6,1.5,cryst('#ff7a5a',1.2));W.light(0,3.4,0,'#ff6a50',13,2.2);
  W.both(i=>{W.b(-7.6,0,-7.6,3.2,1.15,1.3,'white');W.bush(-8.2,1.1,-7.6,1.3,'leafP');W.bush(-7,1.1,-7.6,1.2,'leafP');W.b(-7.8,0,7.4,1.3,1.15,3.2,'white');W.bush(-7.8,1.1,6.8,1.3,'leafC');W.bush(-7.8,1.1,8,1.2,'leafC');W.b(-11.8,0,0,.9,2.5,3.2,'neonWall');W.sign(-11.3,.5,0,2.6,1.7,'#37e0d0',Math.PI/2);W.light(-10.4,1.6,0,'#37e0d0',7,1.2);
   W.lamp(-12,0,-10.5,4.4,'neonDark','#ffb27a',2);W.lamp(-12,0,10.5,4.4,'neonDark','#ffb27a',2)});
  /* skybridge */
  W.b(0,4.55,0,4,.45,40,'neonDark');W.both(i=>{W.b(-1.95,5,-6,.14,.9,13,'glassy');W.b(-1.95,5,-17,.14,.9,5,'glassy');W.b(1.95,5,-12,.14,.9,8,'glassy');W.d('box',-1.95,5.9,-6,.18,.07,13,glow('#37e0d0',3));W.d('box',-2.02,4.7,0,.08,.14,40,glow('#ff5a45',3.4));W.b(0,0,-13.2,1.2,4.55,1.2,'white');W.light(0,3.9,-11,'#ff6a50',8,1.3);W.b(-.95,5,-9,1.3,1.1,.5,'orange');W.light(-1.5,6,-6,'#37e0d0',6,.7)});
  W.both(i=>{/* tower (north) / station (south) */
   W.room(-9,-31,9,-20,0,5,i?'neonWall':'white',[['s',-5,3.2,3],['s',5,3.2,3],['w',-25.5,3,3,1],['e',-25.5,3,3,1]],{trim:glow(i?'#ffc04a':'#37e0d0',2.6)});
   W.slab(-9,-31,-2,-20,5,.4,'neonFloor');W.slab(2,-24,9,-20,5,.4,'neonFloor');W.slab(-2,-24,2,-20,5,.4,'neonFloor');W.slab(-2,-31,9,-29,5,.4,'neonFloor');
   W.ramp(-2,-29,8.6,-26,0,5,1,'neonDark');W.b(0,5,-31,18.5,3.4,.5,'neonDark');W.b(-9,5,-28,.5,1.2,6,'glassy');W.b(9,5,-28,.5,1.2,6,'glassy');
   if(!i){W.d('cyl',5.4,5.4,-26.4,3.2,8.5,3.2,cryst('#37e0d0',1.3));for(let k=0;k<4;k++)W.d('tor',5.4,6.4+k*2,-26.4,5.4-k*.4,2,5.4-k*.4,'brass');W.light(5.4,8,-26.4,'#37e0d0',14,2.4);W.b(-6,0,-28,2,2.2,2,'teal');W.sign(0,6,-30.6,7,1.9,'#37e0d0')}
   else{W.b(-3.6,0,-24,6,.5,1.4,'yellow');W.sign(0,6,-30.6,9,1.9,'#ffc04a');W.d('rbox',0,.2,-34,26,3.6,3,'white');W.b(-6,0,-28,2.4,1.1,1,'orange')}
   W.light(-5,3.9,-26,i?'#ffc98a':'#8ff0ea',10,2);W.light(5,3.9,-23,i?'#ffc98a':'#8ff0ea',9,1.6);W.light(0,7.4,-25,'#ffd9b0',10,1.2);
   W.pad(-11,0,-16.5,8.4,16.2,0);
   /* market (NW) / data centre (SE) */
   const sh=i?['neonDark','teal','neonDark','teal']:['orange','teal','redp','white'],sc=i?['#37e0d0','#4d8dff','#37e0d0','#4d8dff']:['#ff4f7a','#ffc04a','#37e0d0','#ff6a3a'];
   [[-32,-25.5,6,5],[-22.6,-25.5,6,5],[-32,-15.4,6,5],[-22.6,-15.4,6,5]].forEach(([x,z,a,b],k)=>{W.b(x,0,z,a,3.7,b,sh[k]);W.d('box',x,3.7,z,a+.4,.25,b+.4,'neonDark');const f=k<2?1:-1;W.sign(x,1.9,z+f*(b/2+.08),a*.8,1.2,sc[k]);W.d('box',x,1.5,z+f*(b/2+.5),a,.12,1.1,{c:hex(sc[k]),em:.5,ro:.6,me:0,pa:0},{rx:f*.25});W.light(x,2.4,z+f*(b/2+1.2),sc[k],8,1.7);if(!i){W.b(x+1.4,0,z+f*(b/2+.55),1.6,.9,.8,'white')}else for(let q=-2;q<=2;q++)W.d('box',x+q*1.1,.6,z+f*(b/2+.05),.1,2.6,.08,glow(sc[k],3))});
   W.slab(-29,-26.5,-25.6,-24.5,3.95,.25,'grate');W.slab(-29,-16.4,-25.6,-14.4,3.95,.25,'grate');W.ramp(-19.6,-17.5,-13.6,-15.4,0,3.95,1,'neonDark');
   W.b(-27.3,0,-20.4,1.6,1.1,1.6,i?'teal':'orange');W.crate(-17,0,-22);W.crate(-36.5,0,-13);
   /* rooftop garden */
   W.b(-26,0,21.5,15,4,13,'bld');W.d('box',-26,4,21.5,15.3,.15,13.3,'white');W.b(-26,4.15,21.5,14.6,.02,12.6,'turf',{low:1});
   W.ramp(-18.5,16.6,-10.5,19.6,0,4.15,1,'white');W.ramp(-36.8,25,-33.5,17,0,4.15,3,'white');W.b(-35.2,0,16,3.4,4.15,2.2,'neonWall');
   W.b(-26,4.15,21.5,4.4,.45,4.4,'white');W.d('box',-26,4.45,21.5,3.9,.2,3.9,'water');W.tree(-30.5,4.15,25.4,5,'bark','leafP',3);W.tree(-21.4,4.15,17.6,4.4,'bark','leafP',5);W.b(-21,4.15,25,3.6,1.1,1.1,'white');W.bush(-21.6,5.2,25,1.3,'leafA');W.b(-31,4.15,18,1.1,1.1,3,'white');W.bush(-31,5.2,18,1.4,'leafB');W.grassy(-33,15.6,-19,27.4,4.17,90,'tuft',9+i);W.light(-26,6,21.5,'#8ff0c0',10,1.1);W.lamp(-19.6,4.15,27,3,'neonDark','#ffd0a0',1.4);
   W.sign(-26,1.2,14.9,9,1.7,'#ff5a45');W.light(-26,2.2,13.4,'#ff5a45',9,1.6);
   /* base */
   W.room(-46,-9,-38.5,9,0,4.4,'neonWall',[['e',-6,3,3],['e',6,3,3],['n',-42.5,3,3,1],['s',-42.5,3,3,1]],{trim:glow(i?'#ff4a3a':'#3fa0ff',3)});W.slab(-46,-9,-38.5,9,4.7,.3,'neonDark');W.light(-42,3.4,0,i?'#ff6a55':'#6ab4ff',11,2);W.light(-37,3,-6,i?'#ff6a55':'#6ab4ff',7,1.2);W.light(-37,3,6,i?'#ff6a55':'#6ab4ff',7,1.2);
   for(const z of[-5,-1.7,1.7,5])W.spawn(-43,0,z);W.b(-37.4,0,0,.6,2.2,4,'glassy');
   W.b(-22,0,7.6,1.4,1.2,3.2,'orange');W.b(-18,0,-7.6,3.4,1.2,1.4,'neonDark');W.b(-30.5,0,7,1.2,2.6,1.2,'white');W.crate(-15,0,12.4);W.crate(-30,0,-7.4);
   /* secret nook behind garden */W.secrets.push([-41*W.S,0,28.5*W.S]);W.b(-38,0,28,.5,3,6,'neonDark');W.light(-42,2,28,'#b05cff',7,1.3);
   W.shard([-16,0,-24],[-27.3,1.1,-20.4],[-26,4.6,21.5],[-12,-4.6,0],[0,5,-16],[-20,0,3.6],[-34,0,-20],[-13,0,21]);
   W.tele([-40,0,-28],[-4,5.1,-27.4]);
   /* perimeter + skyline */
   W.b(0,0,-32.3,94,3.2,.6,'neonDark');W.b(-46.6,0,0,.8,6,66,'neonDark');W.boxes.push({a:[-47*1,0,-33*W.S-.3],b:[47,16,-33*W.S+.3]},{a:[-47.2*W.S-.3,0,-33],b:[-47.2*W.S+.3,16,33]});
   const r=RNG(40+i);for(let k=0;k<13;k++){const h=14+r()*30,wd=6+r()*6;W.d('box',-46+k*7.6,-8,-41-r()*14,wd,h+8,wd,k%3?'bld':'bld2');W.d('box',-46+k*7.6,h,-41-r()*4,wd*.3,1.2,.3,glow(['#ff5a45','#37e0d0','#ffc04a'][k%3],3));}for(let k=0;k<8;k++){const h=12+r()*26;W.d('box',-56-r()*12,-8,-28+k*8,7,h+8,7,k%2?'bld':'bld2')}
   for(let k=0;k<4;k++){const c=['#ff5a45','#37e0d0','#ffc04a','#ff4f7a'][k];W.sign(-34+k*13,8+k%2*3,-37.6,5,3.2,c)}});
  W.area('Skybridge',-2.6,-20,2.6,20,4,12,'Elevated walkway over the plaza. Fastest cross-map route and the most exposed.');W.area('Underground Passage',-36,-3.4,36,3.4,-6,-.7,'Maintenance tunnel linking both sides under the plaza, with two drop holes.');
  W.area('Central Plaza',-13,-13,13,13,-.5,12,'Open arena around the hologram. Main objective.');W.area('Energy Tower',-10,-32,10,-19,-.5,16,'Two-floor power structure with the northern ramp to the Skybridge.');W.area('Transit Station',-10,19,10,32,-.5,16,'Southern hall with platforms; a maglev crosses the back wall.');W.area('Neon Market',-38,-32,-13,-9,-.5,16,'Tight shop streets with rooftop grates.');W.area('Data Center',13,9,38,32,-.5,16,'Server blocks forming short corridors.');W.area('Rooftop Garden',-38,9,-13,32,-.5,16,'Green roof with a pool, reached by two ramps.');W.area('Rooftop Garden',13,-32,38,-9,-.5,16,'Green roof with a pool, reached by two ramps.');
  Object.assign(W,{ctrl:[0,.7,0,7],dom:[[-27.3,0,-9.5,4.5],[0,.7,0,5.5],[27.3,0,9.5,4.5]],goals:[[-36.5,0,-13],[36.5,0,13]],cores:[[0,5,0],[-27,0,-20.4],[27,0,20.4],[-13,0,23.5],[13,0,-23.5],[0,-4.6,0]],extract:[[0,0,-16.5],[0,0,16.5]],pay:[[-36,0,-11.5],[-12.5,0,-11.5],[12.5,0,11.5],[36,0,11.5]],boss:[0,.7,0],train:{z:17.4,x0:-46,x1:46,y:0}})}};
/* =============== MAP 02 LOST FRONTIER =============== */
MAPS.frontier={id:'RB-M02',n:'Lost Frontier',earth:'770',tag:'Jungle ruins over a river canyon',col:'#3f8f3a',
 env:{sky:1,sunD:V.norm([.55,.72,.35]),sunC:[3.1,2.65,1.95],skyT:[.17,.4,.78],skyH:[.66,.8,.86],gnd:[.16,.2,.1],amb:.95,fog:[.0085,1,.05,.62],fogC:[.58,.72,.72],exp:.92,wet:0,grade:[1.03,1.01,.95]},
 lore:'Three civilisations built here, each on the last. The oldest layer hums. Explorers named the whole Frontier after this valley, then lost it for eighty years.',
 sound:'Waterfall, insects, a low temple hum near the Rift Chamber.',
 bal:'Rotationally symmetric banks around a river. Water slows movement by 15%, so the lowest route is safe but slow. The Sky Island has three exits so it cannot be held alone.',
 events:['fog','surge','flood','bloom'],
 build(w){const W=w;const R0=5.5;
  W.b(0,-4,0,2*R0+2,1,66,'dirt');W.b(0,-3.0,0,2*R0,.45,66,'water',{nc:1});W.water.push({a:[-R0,-3.2,-33],b:[R0,-2.4,33],k:.85});
  W.both(i=>{W.b(-25.75,-4,0,2*(25.75-R0),4,66,'grassG');W.b(-R0-.05,-3.2,-13,.5,3.15,34,'stoneD',{nc:1});W.b(-R0-.05,-3.2,18,.5,3.15,24,'stoneD',{nc:1});
   for(let k=0;k<9;k++){const r=RNG(k*5+i);W.rock(-R0+.5,-3,-30+k*7.4+r()*2,1+r()*1.2,'rockG',.8,0)}
   /* ramps to river, cut into bank visually as stone stairs jutting into river */
   W.ramp(-R0,7,-R0+2.6,13.5,-3,0,2,'stone');W.ramp(-R0,-27,-R0+2.6,-20.5,-3,0,3,'stone');
   /* waterfall bridge (north), crystal bridge (south) */
   W.b(0,-.45,-15.5,2*R0+.6,.45,4,i?'stoneD':'stone');W.b(-3.4,0,-17.3,4,.9,.4,'stone');W.b(3.4,0,-13.7,4,.9,.4,'stone');W.d('box',0,-2.6,-15.5,1.4,2.3,3.4,'stoneD');
   /* rift chamber platform */
   W.b(-3.3,-3.55,0,2.2,3.55,5,'carve');W.b(-6.5,-.45,0,4.4,.45,3.4,'stone');
   /* pillars ring */
   for(let k=0;k<4;k++){const a=k*Math.PI/2+.785,x=Math.cos(a)*7.6,z=Math.sin(a)*7.6;if(k<2||1){W.b(x-1.2,Math.abs(x)-1.2>R0?0:-3,z,1.1,k%2?4.6:3.1,1.1,'carve')}}
   /* jungle paths */
   W.both;const r=RNG(90+i);
   /* NW temple / SE village */
   if(!i){W.room(-37,-30,-17,-13,0,5.2,'stone',[['s',-31,3.4,3.2],['s',-22,3.4,3.2],['e',-22,3.6,3.4],['w',-19,3,3]],{});W.slab(-37,-30,-32,-13,5.5,.4,'stoneD');W.slab(-22,-30,-17,-13,5.5,.4,'stoneD');W.slab(-32,-30,-22,-26,5.5,.4,'stoneD');W.slab(-32,-16.5,-22,-13,5.5,.4,'stoneD');W.d('box',-27,6,-21.5,21,.4,18,'stoneD',{nc:1,sy:.1,hid:1});
    W.b(-27,0,-21.5,5,.6,5,'carve');W.b(-27,.6,-21.5,2,1.2,2,'carve');W.d('cry',-27,2.2,-21.5,1.2,2.4,1.2,cryst('#5fffc0',1.6));W.light(-27,3.2,-21.5,'#5fffc0',13,2.6);for(const[a,b]of[[-31.4,-26],[-22.6,-26],[-31.4,-17],[-22.6,-17]]){W.b(a,0,b,1.2,5.2,1.2,'carve');W.light(a+1,2,b,'#ffb060',7,1.2);W.d('sph',a+.8,1.9,b,.24,.24,.24,glow('#ffb060',5))}W.ramp(-36.4,-28,-34.2,-17,0,5.5,3,'stone')}
   else{W.room(-37,-30,-28,-21,0,3.4,'thatch',[['s',-32.5,2.8,2.7],['e',-25.5,2.8,2.7]],{});W.slab(-37.4,-30.4,-27.6,-20.6,3.7,.3,'wood');W.room(-24,-30,-17,-23,0,3.4,'thatch',[['w',-26.5,2.8,2.7],['s',-20,2.8,2.7]],{});W.slab(-24.4,-30.4,-16.6,-22.6,3.7,.3,'wood');W.slab(-27.6,-27,-24.4,-25.4,3.7,.25,'wood');
    W.room(-37,-17.6,-30,-13,0,2.2,'stone',[['e',-15.2,2.6,2.2],['n',-33.5,2.6,2.2]],{});W.b(-26,0,-18.6,2,1,2,'stone',{mesh:'cyl'});W.d('cyl',-26,.85,-18.6,1.5,.18,1.5,'water');W.light(-32.5,2.4,-25.5,'#ffb060',8,1.8);W.light(-20.5,2.4,-26.5,'#ffb060',8,1.8);W.ramp(-17,-22.6,-14.8,-14,0,3.7,3,'wood');W.b(-15.9,0,-24.8,2.2,3.7,4.4,'stone');W.b(-20,0,-15.6,3,1.1,1.1,'wood')}
   W.tree(-41,0,-20,9,'bark','leafA',2);W.tree(-13,0,-28.5,8,'bark','leafC',4);W.tree(-40.5,0,-28,8,'bark','leafB',7);
   /* SW jungle path / NE ancient gate */
   if(!i){for(const[x,z,h]of[[-32,14,9],[-24,20,10],[-31,26,8.5],[-17,27,9],[-38,20,10],[-15,16.5,8]])W.tree(x,0,z,h,'bark',r()>.5?'leafA':'leafC',h);for(const[x,z,s]of[[-28,17,2.2],[-21,24,2.4],[-35,24,2],[-19,13,2]])W.rock(x,0,z,s,'rockG',.9);for(let k=0;k<26;k++)W.bush(-39+r()*28,0,12+r()*19,1+r()*1.1,r()>.5?'leafB':'leafA')}
   else{W.b(-30,0,14,2,6.4,2.4,'carve');W.b(-22,0,14,2,6.4,2.4,'carve');W.b(-26,6.4,14,11,1.5,2.8,'carve');W.d('tor',-26,1,14,6.6,6.6,2.4,cryst('#5fffc0',.7),{rx:Math.PI/2});W.light(-26,3.4,15,'#5fffc0',10,1.8);W.b(-30,0,24,1.3,3.4,5,'stone');W.b(-21,0,25,5,2.1,1.3,'stone');W.b(-36,0,19,1.4,2.4,4,'stoneD');W.b(-15.5,0,20.5,1.4,1.3,3.4,'stone');W.ramp(-27.6,20,-24.4,24.4,0,2.1,0,'stone');W.b(-23.5,0,22.2,1.8,2.1,4.4,'stone');W.tree(-34,0,28,9,'bark','leafB',6);W.tree(-13,0,28,8,'bark','leafA',3);for(let k=0;k<12;k++)W.bush(-39+r()*28,0,17+r()*14,.9+r()*.9,'leafB')}
   /* crystal clusters */
   W.crystal(-11,0,20.5,3.2,cryst('#5fd8ff',.8),'#5fd8ff');W.crystal(-14,0,-10,2.2,cryst('#5fffc0',.8),'#5fffc0');W.crystal(-3.6,-3,24,2.6,cryst('#5fd8ff',.9),'#5fd8ff');
   /* mid cover */
   W.b(-13,0,-3.4,1.2,1.3,3.6,'stone');W.b(-19,0,3.5,4,1.3,1.2,'stone');W.b(-26,0,-5.5,1.4,2.6,3.4,'carve');W.b(-27,0,6.8,3.2,1.2,1.4,'stoneD');W.rock(-33,0,-7,2.4,'rockG',1);W.rock(-20,0,-8.4,1.8,'rockG',.9);
   /* sky island */
   W.pad(-15.5,0,1,8.4,20,-.6);W.b(-3.6,7.4,0,7.4,.9,9,'grassG');W.d('rock',-2.6,3.4,0,8.4,4.4,8.4,'rockG');W.b(-6.4,8.3,-2.6,.8,1.1,3,'carve');W.b(-9.6,5.6,6.4,2.6,.5,2.6,'stone');W.b(-12.2,3.4,9.6,2.6,.5,2.6,'stone');W.b(-14.4,1.2,12.4,2.4,.5,2.4,'stone');W.bush(-5.6,8.2,3,1.5,'leafA');W.grassy(-6.6,-4,0,4,8.3,30,'tuft',5+i);
   /* base */
   W.room(-46,-8,-39,8,0,4,'stone',[['e',-5,3.2,3],['e',5,3.2,3],['n',-42.5,3,3],['s',-42.5,3,3]],{});W.slab(-46.4,-8.4,-38.6,8.4,4.3,.35,'wood');W.light(-42.5,3,0,i?'#ff6a4a':'#5aa8ff',11,2.2);W.d('box',-38.7,1.2,0,.1,2.2,4,glow(i?'#ff4a3a':'#3fa0ff',2));for(const z of[-5,-1.7,1.7,5])W.spawn(-43,0,z);
   W.grassy(-45,-32,-6,32,0,420,'tuft',21+i);
   W.crate(-30,0,-10.4);W.crate(-16.5,0,9);W.crate(-23,0,-10.6);W.crate(-36,0,11);
   W.secrets.push([-42*W.S,0,28.6*W.S]);W.b(-39,0,29,.8,3,6,'stoneD');W.light(-42.5,1.6,29,'#b05cff',7,1.4);
   W.shard([-11,0,-13],[-3.4,-3,-9],[-2,8.4,2],[-26,0,-13+3],[-30,0,18],[-21,0,18],[-3,-3,14],[-34,0,2]);W.tele([-41,0,-13],[-12,3.95,9.6]);
   /* cliffs */
   for(let k=0;k<12;k++){const q=RNG(k*9+i*3+1);W.d('rock',-44+k*8,-6,-38-q()*4,13,16+q()*14,10,'rockG',{ry:q()*6});W.d('leaf',-44+k*8,4+q()*8,-34.6,6,4,3,'leafC',{ry:q()*6})}for(let k=0;k<8;k++){const q=RNG(k*7+i*5+2);W.d('rock',-52-q()*3,-6,-28+k*8,11,14+q()*12,12,'rockG',{ry:q()*6});W.d('leaf',-47.6,3+q()*6,-28+k*8,3,4,6,'leafA')}
   W.b(-26,0,-32.6,41,5,.8,'stoneD');W.b(-46.8,0,0,.8,5,66,'stoneD');W.boxes.push({a:[-47,-4,-33*W.S-.4],b:[47,18,-33*W.S+.4]},{a:[-47.2*W.S-.4,-4,-33],b:[-47.2*W.S+.4,18,33]});
   for(let k=0;k<5;k++)W.d('box',-3.6+k*1.8,-3,-32.4,1.7,16,.3+k%2*.2,{c:hex('#bfe6ea'),em:.35,ro:.1,me:0,pa:PAT.water})});
  W.b(0,-3.55,0,4.6,3.3,4.6,'carve',{mesh:'hexp'});W.boxes.push({a:[-2.2,-3.55,-2.2],b:[2.2,0,2.2]});W.d('cry',0,.6,0,1.1,2.6,1.1,cryst('#c07bff',1.8));W.light(0,1.8,0,'#b06bff',12,2.4);
  W.area('Sky Island',-14,-6,14,14,5,16,'Floating ruin above the river. Reached by jump pads and stepping stones.');W.area('Rift Chamber',-9.5,-9,9.5,9,-5,5,'Stone platform in mid-river holding the Rift Core.');W.area('Waterfall Bridge',-10,-32,10,-9,-5,14,'Stone bridge beside the falls, with stairs down to the river.');W.area('Crystal Valley',-14,9,14,32,-5,14,'Glowing crystal banks; a good source of Rift Shards.');W.area('Forgotten Temple',-39,-32,-10,-11,-1,14,'Pillared interior with an open roof and a rampart walk.');W.area('Ruined Village',10,11,39,32,-1,14,'Three broken houses around a well.');W.area('Jungle Path',-39,10,-10,32,-1,14,'Dense trees and curved paths. Foliage hides you from distant enemies.');W.area('Ancient Gate',10,-32,39,-10,-1,14,'A sealed dimensional arch and its outer walls.');
  Object.assign(W,{ctrl:[0,0,0,5.6],dom:[[-23,0,-10.4,4.5],[0,0,0,5],[23,0,10.4,4.5]],goals:[[-37,0,-10],[37,0,10]],cores:[[0,8.4,0],[-26,0,-17.5],[26,0,17.5],[0,-3,18],[0,-3,-20],[-18,0,18],[18,0,-18]],extract:[[-11,0,-15.5],[11,0,15.5]],pay:[[-37,0,-10.6],[-8,0,-15.5],[8,0,-15.5],[37,0,10.6]],boss:[-18,0,0]})}};
/* =============== MAP 03 IRON DIVIDE =============== */
MAPS.iron={id:'RB-M03',n:'Iron Divide',earth:'110',tag:'Automated war factory',col:'#c06a1f',
 env:{sky:2,sunD:V.norm([.6,.45,-.5]),sunC:[2.7,1.75,1.0],skyT:[.3,.3,.32],skyH:[.62,.46,.34],gnd:[.13,.11,.1],amb:.95,fog:[.0115,2,.05,.7],fogC:[.45,.34,.26],exp:1.02,wet:.35,grade:[1.03,1,.95]},
 lore:'Plant 6 has filled the same order for a hundred and twelve years. The customer is gone, the address is a crater, and the line has never missed a shift.',
 sound:'Presses on a four-beat loop, steam, a distant shift whistle.',
 bal:'Rotationally symmetric. The hall roof removes long sightlines, so ranged heroes rely on the catwalks. Conveyors run in opposite directions for each side.',
 events:['lockdown','overdrive','vent','surge'],
 build(w){const W=w;
  W.slab(-46,-32,46,32,0,.8,'ifloor');
  /* main hall */
  W.both(i=>{
   W.b(-15.5,0,-10.5,.8,9,5.5,'iron');W.b(-15.5,0,10.5,.8,9,5.5,'iron');W.b(-15.5,4.2,-4,.8,4.8,7.5,'iron');W.b(-15.5,7.7,4,.8,1.3,8.5,'iron');W.b(-10,0,-13,11,9,.8,'iron');W.b(10.5,0,-13,10.8,9,.8,'iron');W.b(0,4.2,-13,9.6,4.8,.8,'iron');
   for(const z of[-10,-3.4,3.4,10])W.d('box',-7.75,8.6,z,15.5,.5,.5,'ironD');
   W.slab(-15.9,-13.4,-5,13.4,9.4,.4,'ironD');W.b(-5,9,0,.4,.8,27,'haz',{nc:1});
   /* catwalk ring y=4.4 */
   W.slab(-15.1,-12.6,-12.6,12.6,4.4,.25,'grate');W.slab(-12.6,-12.6,12.6,-10.2,4.4,.25,'grate');W.b(-12.6,4.4,-2,.1,1,14,'haz',{nc:1,hid:1});for(let z=-9;z<=9;z+=3)W.d('box',-12.6,4.4,z,.08,1.05,.08,'steel');W.d('box',-12.6,5.4,0,.08,.08,20,'haz');for(let x=-9;x<=9;x+=3)W.d('box',x,4.4,-10.2,.08,1.05,.08,'steel');W.d('box',0,5.4,-10.2,20,.08,.08,'haz');
   W.ramp(-12.3,-4.6,-10,4.6,0,4.4,2,'grate');W.b(-11.2,4.15,6.4,2.7,.25,3.6,'grate');
   /* machines */
   W.b(-6,0,-6,2.6,2.8,2.6,'rust');W.d('cyl',-6,2.8,-6,1.8,1.4,1.8,'pipe');W.b(-6.2,0,5.8,3.4,1.25,1.4,'haz');W.b(-2.4,0,-9,1.4,1.3,2,'ironD');
   /* conveyor in hall */
   W.b(-3.8,0,7.8,15,.5,2.2,'ironD');W.belt(-11.3,6.7,3.7,8.9,.5,2.4,0);for(let k=0;k<10;k++)W.d('box',-10.6+k*1.5,.5,7.8,.12,.03,2,'haz');
   W.light(-9,7.4,-7,'#ffb060',12,2.4);W.light(-9,7.4,7,'#ffb060',12,2.4);W.light(0,7.2,-8,'#ffd0a0',10,1.4);W.d('box',-9,8.2,-7,2.4,.15,.5,glow('#ffc890',6));W.d('box',-9,8.2,7,2.4,.15,.5,glow('#ffc890',6));
   /* N assembly line / S cooling chamber */
   if(!i){for(const z of[-19,-25.5]){W.b(0,0,z,24,.55,2.2,'ironD');W.belt(-12,z-1.1,12,z+1.1,.55,z<-20?-2.6:2.6,0);for(let k=0;k<12;k++)W.d('box',-11+k*2,.55,z,.12,.03,2,'haz');for(const x of[-8,0,8]){W.b(x,2.9,z,2.2,1.2,2.8,'cargoY');W.b(x,0,z-1.6,.4,3,.4,'steel');W.b(x,0,z+1.6,.4,3,.4,'steel');W.d('cyl',x,2,z,.5,.9,.5,'steel')}}W.slab(-13,-31,13,-29,4.2,.25,'grate');W.ramp(-19,-31,-13,-29,0,4.2,0,'grate');W.light(-7,4.4,-22,'#ffc890',11,2);W.light(7,4.4,-22,'#ffc890',11,2);W.b(4,0,-22.2,2.4,1.2,1.2,'cargoR')}
   else{for(const x of[-9,0,9]){W.b(x,0,-22,4,4.4,4,'steel',{mesh:'cyl'});W.d('tor',x,2.6,-22,5,2.4,5,'pipe');W.d('sph',x,3.3,-22,4,2,4,'steel');W.light(x,3,-18.6,'#7fd8ff',8,1.6);W.d('box',x,1.4,-19.95,1.4,.9,.06,scr('#7fd8ff'))}for(const x of[-9,0])W.d('cyl',x+4.5,3.4,-22,.7,6,.7,'pipe',{rz:Math.PI/2});W.slab(-13,-31,13,-29,4.2,.25,'grate');W.ramp(-19,-31,-13,-29,0,4.2,0,'grate');W.b(-4.5,0,-26.6,2.6,1.2,1.2,'cargoB');W.b(4.5,0,-17,2.6,1.2,1.2,'cargoB')}
   /* NW cargo yard / SE rail platform */
   if(!i){W.b(-33,0,-26,6,2.6,2.5,'cargoR');W.b(-33,2.6,-26,6,2.6,2.5,'cargoB');W.b(-24,0,-27,2.5,2.6,6,'cargoG');W.b(-30,0,-18,2.5,2.6,6,'cargoY');W.b(-22.5,0,-17.5,6,2.6,2.5,'cargoB');W.b(-36.5,0,-18.6,2.5,2.6,6,'cargoR');W.ramp(-27.6,-22.6,-25,-16.6,0,2.6,3,'grate');W.b(-26.4,0,-23.6,2.8,2.6,2,'cargoG');W.d('box',-28,9,-22,20,.7,.7,'haz');W.d('box',-28,6,-22,.12,3,.12,'steel')}
   else{W.b(-28,0,-22,20,1.1,4.6,'conc');W.ramp(-40.4,-24,-38,-20,0,1.1,0,'conc');W.ramp(-18,-24,-15.6,-20,0,1.1,1,'conc');W.b(-33,1.1,-22,1,3.4,1,'iron');W.b(-23,1.1,-22,1,3.4,1,'iron');W.slab(-38,-24.6,-18,-19.4,4.9,.3,'iron');W.b(-28,1.1,-22,3,1.1,1,'haz');W.b(-30,0,-28.4,13,2.9,2.8,'cargoG',{mesh:'bev'});W.d('box',-30,1.6,-26.95,10,.7,.06,glow('#ffd9a0',2));W.b(-24,0,-15.6,3.6,1.2,1.3,'cargoB');W.light(-28,4,-22,'#ffc890',11,2)}
   W.lamp(-19,0,-14.6,5,'ironD','#ffb87a',2);
   /* SW security sector / NE reactor hall */
   if(!i){W.room(-37,12,-18,30,0,4.2,'iron',[['n',-32,3,2.9,1],['e',16,3,2.9,1],['e',26,3,2.9],['w',26,3,2.9],['n',-22,3,2.9]],{trim:'haz'});W.b(-27.5,0,17,.5,4.2,10,'iron');W.b(-31,0,22,7,4.2,.5,'iron');W.b(-23.4,0,24,3,1.2,1.2,'ironD');W.slab(-37,12,-18,30,4.5,.3,'ironD');for(let k=0;k<4;k++){W.sign(-36.6,1.6,14+k*2,1.5,1.1,'#ff6a3a',Math.PI/2)}W.light(-32,3.2,17,'#ff8a5a',9,1.8);W.light(-23,3.2,17,'#8fd0ff',9,1.8);W.light(-30,3.2,26,'#8fd0ff',10,1.8);W.ramp(-17.7,19,-15.4,29,0,4.5,2,'grate');W.b(-16.6,0,30.2,2.3,4.5,2.4,'iron')}
   else{W.b(-27,0,21,6,5.6,6,'steel',{mesh:'cyl'});W.d('cyl',-27,1.2,21,6.3,2.6,6.3,cryst('#ff8a3a',1.1));W.d('tor',-27,4,21,9,3,9,'rust');W.d('tor',-27,-.3,21,10,3,10,'haz');W.light(-27,3,16.4,'#ff8a3a',10,2.6);W.light(-32.6,3,21,'#ff8a3a',10,2.4);W.light(-21.4,3,21,'#ff8a3a',10,2.4);W.light(-27,3,26,'#ff8a3a',9,2);W.b(-35,0,15,3.4,1.3,1.3,'cargoY');W.b(-19,0,27,1.3,1.3,3.4,'cargoY');W.slab(-38,28.4,-16,31,4.5,.3,'grate');W.ramp(-17.7,19,-15.4,28.4,0,4.5,2,'grate');W.b(-36,0,27.6,1,4.5,1,'iron');W.slab(-24,17.5,-17.7,19,4.5,.25,'grate');W.d('cyl',-27,5.6,21,2,12,2,'rust')}
   /* lanes */
   W.b(-22,0,-4.5,1.4,1.3,3.6,'cargoB');W.b(-26,0,4.6,3.6,1.3,1.4,'haz');W.b(-32,0,-3,1.4,2.7,4,'cargoG');W.b(-19.5,0,7.8,1.3,2.4,1.3,'conc');W.crate(-19,0,2);W.crate(-30,0,8);W.crate(-34.4,0,-9);W.crate(-20,0,-11);
   W.room(-46,-9,-38.5,9,0,4.4,'iron',[['e',-6,3,3],['e',6,3,3],['n',-42.5,3,3],['s',-42.5,3,3]],{trim:'haz'});W.slab(-46,-9,-38.5,9,4.7,.3,'ironD');W.light(-42,3.4,0,i?'#ff6a4a':'#6ab4ff',11,2.2);W.d('box',-38.2,1,0,.1,2.4,5,glow(i?'#ff4a3a':'#3fa0ff',2));for(const z of[-5,-1.7,1.7,5])W.spawn(-43,0,z);W.b(-37,0,0,.7,2,4,'conc');
   W.secrets.push([-42*W.S,0,29*W.S]);W.b(-38.6,0,29,.5,3,6,'rust');W.light(-42.5,1.8,29,'#b05cff',7,1.4);
   W.shard([-8,0,0],[-13.8,4.4,8],[-3,.55,-22],[-28+i*.2,1.1*i,-22+(i?1.3:0)],[-22,0,20+(i?6:0)],[-26,0,0],[6,4.4,-11.4],[-34,0,-13]);
   W.pad(-21.5,0,3.4,6.8,15.2,0);W.mover(-18.6,0,-6.5,2.6,.3,2.6,[-18.6,4.4,-6.5],7,0);W.slab(-17.4,-8.2,-15.1,-4.8,4.4,.25,'grate');
   W.b(0,0,-32.4,94,7,.8,'concD');W.b(-46.8,0,0,.8,7,66,'concD');W.boxes.push({a:[-47,0,-33*W.S-.4],b:[47,18,-33*W.S+.4]},{a:[-47.2*W.S-.4,0,-33],b:[-47.2*W.S+.4,18,33]});
   const r=RNG(60+i);for(let k=0;k<9;k++){const h=10+r()*14;W.d('box',-42+k*10.5,0,-42-r()*8,9,h,8,k%2?'iron':'rust');if(k%2)W.d('cyl',-38+k*10.5,0,-45,2.6,h+16,2.6,'concD',{ta:.7});else W.d('box',-42+k*10.5,h*.6,-37.6,4,1,.2,glow('#ff9a4a',2))}for(let k=0;k<6;k++){W.d('box',-56,0,-26+k*10,9,9+r()*12,8,k%2?'rust':'iron')}});
  /* control room above centre */
  W.b(0,4.15,0,7.6,.25,7.6,'ironD');W.both(i=>{W.b(0,4.4,-3.7,3.4,1.1,.2,'glassy');W.b(-3.7,4.4,0,.2,1.1,3.4,'glassy');W.b(-3.5,0,-3.5,.7,7.6,.7,'steel');W.b(3.5,0,-3.5,.7,7.6,.7,'steel');W.b(-8,4.15,0,9.2,.25,1.8,'grate');W.sign(0,7.7,-3.6,6,1.2,'#ff9a4a');W.b(1.2,4.4,-2,1.6,1,.8,'haz')});W.slab(-3.9,-3.9,3.9,3.9,7.9,.3,'ironD');W.light(0,6.8,0,'#ffb87a',9,2);W.light(0,3.4,0,'#ff7a3a',9,2);W.b(0,0,0,2,1,2,'rust',{mesh:'hexp'});W.d('cry',0,1,0,.9,2,.9,cryst('#ff7a3a',1.8));
  W.area('Control Room',-5,-5,5,5,3.8,9,'Glass-walled deck over the hall, reached by catwalks.');W.area('Main Factory',-16,-13.5,16,13.5,-1,12,'Covered hall with presses, conveyors and a catwalk ring. Main objective.');W.area('Assembly Line',-19,-32,19,-13.5,-1,12,'Two opposing conveyors under robotic presses.');W.area('Cooling Chamber',-19,13.5,19,32,-1,12,'Cryo tanks and steam. Cool light, close corners.');W.area('Cargo Yard',-42,-32,-16,-9.5,-1,14,'Stacked containers under a gantry crane.');W.area('Rail Platform',16,9.5,42,32,-1,14,'Raised platform with a stalled freight train.');W.area('Security Sector',-42,9.5,-14,32,-1,14,'Automatic doors and tight corridors with a roof walk.');W.area('Reactor Hall',14,-32,42,-9.5,-1,14,'A live reactor. Vents during map events.');
  Object.assign(W,{ctrl:[0,0,0,7],dom:[[-27,0,-11.6,4.5],[0,0,0,5.5],[27,0,11.6,4.5]],goals:[[-35.5,0,-6],[35.5,0,6]],cores:[[0,4.4,2.4],[-27,0,-13],[27,0,13],[0,0,-16],[0,0,16],[-22,0,20],[33,0,-21]],extract:[[-17.5,0,0],[17.5,0,0]],pay:[[-35.5,0,-6],[-17.6,0,2],[0,0,4],[17.6,0,-2],[35.5,0,6]],boss:[0,0,3],vent:[27,0,-21,8]})}};
/* =============== MAP 04 ORIGIN SANCTUM =============== */
MAPS.origin={id:'RB-M04',n:'Origin Sanctum',earth:'001',tag:'Floating cosmic archive',col:'#b8832f',
 env:{sky:3,sunD:V.norm([-.45,.6,.55]),sunC:[2.35,1.95,1.6],skyT:[.05,.06,.13],skyH:[.26,.2,.25],gnd:[.16,.13,.13],amb:1.35,fog:[.006,-8,.03,.5],fogC:[.22,.17,.2],exp:1.05,wet:0,grade:[1.02,1,.98]},
 lore:'The builders of Earth-001 mapped every dimension from here. Their last entry reads: “We have found the edge. It is looking back.”',
 sound:'Slow bells, wind with no source, pages turning.',
 bal:'Rotationally symmetric islands. Falling is an elimination, so every main route has at least 5 m of width; only shortcuts cross open void.',
 events:['lowgrav','mirror','charge','surge'],
 build(w){const W=w;W.killY=-14;W.box0=[-47,-8,-33];
  const isl=(x,z,sx,sz,y=0,m='marbleT')=>{W.b(x,y-1,z,sx,1,sz,m);W.d('box',x,y-1.25,z,sx+.5,.25,sz+.5,'brass');W.d('rock',x,y-1-Math.min(sx,sz)*.78,z,sx*.92,Math.min(sx,sz)*.78,sz*.92,'rockG')};
  isl(0,0,27,25);
  W.b(0,0,0,11,.35,11,'marbleC');W.b(0,.35,0,7.4,.35,7.4,'navyS');W.d('hexp',0,.7,0,2.4,1.2,2.4,'brassP');W.boxes.push({a:[-1.1,.7,-1.1],b:[1.1,1.9,1.1]});W.d('sph',0,2.7,0,1.5,1.5,1.5,cryst('#ffd27a',1.6));for(let k=0;k<3;k++)W.d('tor',0,1.7+k*.2,0,4.4+k*1.3,4.4+k*1.3,4.4+k*1.3,'brass',{rx:.5+k*.7,rz:k});W.light(0,3.4,0,'#ffcf80',14,2.4);
  W.both(i=>{
   for(const[x,z]of[[-10.5,-9.5],[-10.5,9.5]]){W.b(x,0,z,1.5,6.5,1.5,'marble',{mesh:'cyl'});W.d('box',x,6.5,z,2.2,.5,2.2,'brassP');W.d('box',x,0,z,2.1,.4,2.1,'marbleC')}
   W.b(-6.4,0,-7.6,3.2,1.2,1.2,'marbleC');W.b(-8.2,0,5.4,1.2,1.2,3.2,'marbleC');W.b(-13,0,0,.8,1.4,3.6,'brassP');
   /* N archive / S library */
   isl(0,-23.5,27,15);W.b(0,-1,-14.2,9,1,5,'marbleC');W.b(-4.2,0,-14.2,.4,1,4.6,'marble');W.b(4.2,0,-14.2,.4,1,4.6,'marble');
   W.room(-13,-31,13,-17.5,0,5.4,'marble',[['s',0,5,3.8],['s',-9.5,2.6,3],['w',-24,3.4,3.2],['e',-24,3.4,3.2]],{trim:'brass'});
   W.slab(-13,-31,13,-27.4,5.7,.3,'marbleC');W.slab(-13,-27.4,-9.6,-17.5,5.7,.3,'marbleC');W.slab(9.6,-27.4,13,-17.5,5.7,.3,'marbleC');W.slab(-13,-31,13,-28.6,3,.25,'navyS');W.ramp(6,-28.6,12.6,-26.6,0,3,1,'marbleC');W.b(4.7,2.75,-27.6,2.6,.25,2,'navyS');
   for(const x of[-7,-2.4,2.4,7]){W.b(x,0,-22.4,.9,2.7,4.2,i?'book':'navyS');if(i)for(let k=0;k<3;k++)W.d('box',x,.5+k*.8,-22.4,1,.06,4.3,'brass');else{W.d('box',x+.48,.5,-22.4,.05,1.8,3.6,scr('#8fd8ff',1.6));}W.light(x+1.4,2.4,-22.4,i?'#ffbf70':'#8fd8ff',7,1.1)}W.light(0,4.4,-20,i?'#ffbf70':'#bfe4ff',11,2);W.light(0,2.2,-29.4,i?'#ffbf70':'#8fd8ff',10,1.6);
   /* NW mirror hall / SE observatory */
   isl(-27.5,-22,19,16);
   if(!i){for(const[x,z,a]of[[-32,-26,0],[-27.5,-22,1],[-23,-18,0],[-32,-18,1],[-23,-26,1]])W.b(x,0,z,a?.35:3.4,3.2,a?3.4:.35,'mirror');W.room(-36.8,-29.8,-18.2,-14.2,0,4.4,'marble',[['e',-24,3.6,3.2],['s',-31,3.6,3.2],['s',-21.6,3,3.2],['w',-19,3,3.2]],{trim:'brass'});for(const[x,z]of[[-34,-16.4],[-20.4,-28],[-27.5,-28]])W.light(x,3,z,'#ff9ad0',10,1.8);W.light(-27,3.2,-17,'#9adcff',10,1.6)}
   else{W.b(-27.5,0,-22,7,.7,7,'navyS',{mesh:'cyl'});W.boxes[W.boxes.length-1]={a:[-27.5*W.S-3,0,-22*W.S-3],b:[-27.5*W.S+3,.7,-22*W.S+3]};W.d('cyl',-27.5,2,-22,1.4,6.4,1.4,'brass',{rx:.7,ry:.5});W.d('cyl',-26.4,4.2,-20,2,1.6,2,'brassP',{rx:.7,ry:.5});W.b(-27.5,.7,-22,1.6,1.4,1.6,'brassP');for(const[x,z]of[[-35.6,-28.6],[-35.6,-15.4],[-19.4,-28.6],[-19.4,-15.4]]){W.b(x,0,z,1.4,4.6,1.4,'marble',{mesh:'cyl'});W.d('sph',x,4.8,z,1,1,1,cryst('#9adcff',1.5));W.light(x,4,z,'#9adcff',9,1.5)}W.b(-33,0,-18,3,1.2,1.2,'marbleC');W.b(-22,0,-25.6,1.2,1.2,3,'marbleC')}
   W.b(-15.8,-1,-24,4.6,1,4,'marbleC');
   /* SW celestial bridge / NE core sanctuary */
   if(!i){isl(-31,22,12,14);isl(-17,24,9,10,1.6);W.ramp(-25,20.5,-21.4,24.5,0,1.6,0,'marbleC');W.b(-13.2,.6,24,1.8,1,3.4,'marbleC');W.ramp(-14.6,14.6,-10.6,19.2,0,1.6,2,'marbleC');W.b(-12.6,-1,13.6,4,1,3,'marbleC');for(const[x,z]of[[-34.5,18],[-34.5,26.6],[-27,26.8]]){W.b(x,0,z,1.2,5,1.2,'marble',{mesh:'cyl'})}W.d('tor',-31,.2,22,9,9,9,'brass',{rx:Math.PI/2});W.b(-31,0,22,3.4,1.2,1.2,'marbleC');W.light(-31,3.4,22,'#ffcf80',11,1.8);W.b(-17,1.6,25.6,3,1.2,1.2,'marbleC');W.light(-17,4,23,'#9adcff',9,1.4)}
   else{isl(-26,22,21,16);W.b(-13.4,-1,20,5,1,4.4,'marbleC');W.b(-12.6,-1,14.4,4,1,6,'marbleC');for(let k=0;k<6;k++){const a=k*TAU/6;W.b(-26+Math.cos(a)*6.2,0,22+Math.sin(a)*6.2,1.1,4.8,1.1,'marble',{mesh:'cyl'})}W.d('tor',-26,4.4,22,15,5,15,'brassP');W.b(-26,0,22,3.6,.8,3.6,'brassP',{mesh:'hexp'});W.d('cry',-26,1,22,1.7,4.2,1.7,cryst('#ff7a5a',1.7));W.light(-26,3,22,'#ff7a5a',14,3);W.b(-34,0,18,1.2,1.3,3,'marbleC');W.b(-19,0,27.6,3,1.3,1.2,'marbleC')}
   /* west approach */
   isl(-31,0,16,17);W.b(-18.4,-1,0,10,1,6,'marbleC');W.b(-18.4,0,-2.8,9,1,.4,'marble');W.b(-18.4,0,2.8,9,1,.4,'marble');W.b(-29,-1,-11.4,5,1,6.4,'marbleC');W.b(-31,-1,11.8,5,1,7.4,'marbleC');W.b(-27,0,-4,3.4,1.3,1.3,'marbleC');W.b(-33,0,4,1.3,2.6,3.6,'marble');W.b(-26,0,5,1.3,1.3,2.6,'marbleC');
   W.room(-46,-8.4,-39,8.4,0,4.4,'marble',[['e',-4.6,3.2,3],['e',4.6,3.2,3]],{trim:'brass'});W.b(-42.5,-1,0,8,1,17,'marbleT');W.d('rock',-42.5,-11,0,8,10.2,16,'rockG');W.slab(-46,-8.4,-39,8.4,4.7,.3,'marbleC');W.light(-42.5,3.4,0,i?'#ff6a4a':'#6ab4ff',11,2.4);for(const z of[-5,-1.7,1.7,5])W.spawn(-43,0,z);
   /* floating garden */
   W.pad(-11.6,0,-3.6,5.1,20,1.6);W.b(-4.4,7.2,0,6,.8,7,'turf');W.d('rock',-3.4,3.9,0,6.6,3.7,6.6,'rockG');W.tree(-6,8,-2.2,3.6,'bark','leafP',4);W.b(-5.6,8,2,1.1,1.1,2.6,'marbleC');W.bush(-5.6,9,2,1.4,'leafP');W.grassy(-7,-3.2,0,3.2,8,26,'tuft',3+i);W.mover(-10.6,6.4,5,3,.4,3,[-10.6,6.4,-13],11,i*.5);W.light(-4,9.4,0,'#ffb0d0',8,1);
   W.crate(-28,0,2);W.crate(-11.5,0,6.6);W.crate(-34,0,-14.5+(i?-1:0));
   W.secrets.push([-34.6*W.S,0,-6.6*W.S]);
   W.shard([-4,8,1],[-9,0,-3],[0,0,-25.6],[-27.5,0,-24.5],[-29,0,19],[-17,1.6*(1-i),24-2*i],[-21,0,0],[-31,0,-4]);W.tele([-36,0,-6.4],[-11,5.75,-29]);
   const r=RNG(33+i);for(let k=0;k<16;k++){const a=k/16*Math.PI+(r()-.5)*.1,q=62+r()*40;const s=5+r()*12;W.d('rock',Math.cos(a)*q,-22+r()*46,-Math.sin(a)*q,s,s*1.3,s,'rockG',{ry:r()*6});if(k%3===0)W.d('box',Math.cos(a)*q,-22+r()*40,-Math.sin(a)*q,s*.3,s*2,s*.3,'marble')}});
  W.area('Floating Garden',-13,-9,13,9,5.4,18,'Garden island above the plaza. Pads up, moving platforms across.');W.area('Origin Plaza',-14,-13,14,13,-6,5.4,'Central court around the great orrery. Main objective.');W.area('Grand Archive',-14.5,-33,14.5,-13,-6,14,'Two-level hall of holographic records.');W.area('Ancient Library',-14.5,13,14.5,33,-6,14,'Two-level library; shelves break sightlines.');W.area('Mirror Hall',-40,-33,-14.5,-8.6,-6,14,'Reflective panels. Mirrors show the room, never false enemies.');W.area('Rift Observatory',14.5,8.6,40,33,-6,14,'Open telescope deck facing the ringed planet.');W.area('Celestial Bridge',-40,8.6,-10,33,-6,14,'Two islands joined by raised bridges.');W.area('Core Sanctuary',10,-33,40,-8.6,-6,14,'Pillared ring around the Sanctum’s power core.');
  Object.assign(W,{ctrl:[0,.7,0,6.6],dom:[[-28.6,0,-3,4.2],[0,.7,0,5.2],[28.6,0,3,4.2]],goals:[[-36,0,0],[36,0,0]],cores:[[0,8,0],[-27.5,0,-20],[27.5,0,17],[0,0,-25.6],[0,0,25.6],[-17,1.6,23],[21,0,-19]],extract:[[0,0,-14.4],[0,0,14.4]],pay:[[-36,0,0],[-18.4,0,0],[-6,.35,4.4],[6,.35,-4.4],[18.4,0,0],[36,0,0]],boss:[0,.7,4],charge:[26,0,-22,7]})}};
/* =============== PRACTICE RANGE =============== */
MAPS.range={id:'RB-M00',n:'Proving Ground',earth:'110',tag:'Offline practice range',col:'#4a78a8',hidden:1,env:{...MAPS.frontier.env,sky:2,sunC:[2.6,2.3,1.9],fogC:[.55,.52,.48],skyT:[.35,.45,.58],skyH:[.72,.68,.62],exp:.95},lore:'',sound:'',bal:'',events:[],
 build(w){const W=w;W.slab(-46,-32,46,32,0,.8,'ifloor');W.both(i=>{W.b(0,0,-32.4,94,6,.8,'conc');W.b(-46.8,0,0,.8,6,66,'conc');W.boxes.push({a:[-47,0,-33*W.S-.4],b:[47,18,-33*W.S+.4]},{a:[-47.2*W.S-.4,0,-33],b:[-47.2*W.S+.4,18,33]});for(let k=0;k<5;k++)W.b(-20+k*10,0,-24,.4,2.4,8,'white')});
  for(const z of[-5,-1.7,1.7,5]){W.spawn(-34,0,z);W.spawns[1].push([20,0,z*2])}for(let k=0;k<5;k++){W.d('box',-24+k*10,0.01,0,.15,.02,20,glow('#ffc04a',1));}
  W.b(-20,0,12,4,1.2,1.2,'orange');W.b(-10,0,14,4,2.2,1.2,'teal');W.b(0,0,14,6,3.6,6,'iron');W.ramp(-9,17,-3,20,0,3.6,0,'grate');W.b(10,0,16,5,6,5,'cargoB');W.b(18,0,12,3,1.1,3,'cargoY');W.pad(4,0,8.4,5,15,5);W.b(-28,0,16,1.2,2.6,8,'white');W.crate(-14,0,-10);W.crate(-6,0,-10);W.crate(2,0,-10);W.belt(-30,-16,-10,-13,.02,3,0);W.d('box',-20,0,-14.5,20,.03,3,'ironD');
  for(const[x,z]of[[-30,-10],[-30,10],[0,-14],[24,0]])W.lamp(x,0,z,5,'ironD','#ffd9a8',1);W.shard([-20,0,6],[-12,0,6],[-4,0,6]);W.shard([-20,0,8],[-12,0,8],[-4,0,8]);
  W.area('Proving Ground',-47,-33,47,33,-2,20,'Dummies, movement course and unlimited abilities.');Object.assign(W,{ctrl:[0,0,0,6],dom:[[-20,0,0,4],[0,0,0,4],[20,0,0,4]],goals:[[-34,0,0],[34,0,0]],cores:[[0,0,0]],extract:[[0,0,-9],[0,0,9]],pay:[[-34,0,0],[34,0,0]],boss:[10,0,0]})}};
/* =============== RIFT NEXUS: the social hub =============== */
MAPS.nexus={id:'RB-H01',n:'Rift Nexus',earth:'001',tag:'The place between matches',col:'#12a594',hidden:1,env:{...MAPS.origin.env},lore:'Four Earths keep one square in common. Nobody shoots here.',sound:'Low wind and distant bells.',bal:'',events:[],
 build(w){const W=w,P=(x,z,r,y,s)=>{for(const[a,b]of[[r,r*.62],[r*.62,r]])W.slab(x-a,z-b,x+a,z+b,y,.9,s)};P(0,0,17,0,'stone');W.d('cyl',0,.01,0,15,.05,15,'carve');W.d('cyl',0,.03,0,7.4,.05,7.4,'stoneD');
  W.d('tor',0,4.6,0,7,7,7,glow('#2fe0c0',1.2),{rx:1.2});W.d('tor',0,4.6,0,8.6,8.6,8.6,'carve',{rx:1.75,ry:.6});W.d('cry',0,2.4,0,1.7,4.6,1.7,cryst('#2fe0c0',1.6));W.boxes.push({a:[-1.3,0,-1.3],b:[1.3,6,1.3]});W.light(0,4.2,0,'#2fe0c0',14,2.2);W.d('cyl',0,0,0,3.6,.5,3.6,'carve');
  const T=[['train','Training Ground','#4a78a8'],['event','Events','#e8542a'],['lead','Leaderboards','#d99a1c'],['rooms','Custom rooms','#4aa0ff'],['play','Matchmaking','#ff4a1c'],['recruit','Recruitment','#a34fd0'],['heroes','Hero Gallery','#17a589'],['social','Friends and party','#7d5bd6']];W.stations=T.map(([k,n,c],i)=>{const a=(i+.5)*TAU/8,x=Math.sin(a)*13.4,z=Math.cos(a)*13.4;W.b(x*1.12,0,z*1.12,3.2,.35,3.2,'stoneD');for(const s of[-1,1])W.b(x*1.12+Math.cos(a)*1.35*s,.35,z*1.12-Math.sin(a)*1.35*s,.5,3.6,.5,'carve');W.d('box',x*1.12,3.9,z*1.12,3.4,.5,.7,'carve',{ry:a});W.d('box',x*1.12,1.1,z*1.12,2.1,2.4,.12,{c:hex(c),em:2.2,pa:PAT.screen},{ry:a});W.light(x,2.2,z,c,8,1.5);return{k,n,c,p:[x,0,z],a}});
  for(let i=0;i<8;i++){const a=i*TAU/8,x=Math.sin(a)*15.2,z=Math.cos(a)*15.2;if(i%2)W.tree(x,0,z,5.2,'bark',i%4===1?'leafP':'leafA',i);else W.lamp(x,0,z,4.4,'carve','#ffd9a8',1.2)}
  for(const[a,b]of[[-3.6,6.4],[3.6,6.4],[-3.6,-6.4],[3.6,-6.4],[7,0],[-7,0]])W.b(a,0,b,2.2,.5,.8,'wood');for(let i=0;i<9;i++){const a=i*.7;W.d('rock',Math.sin(a)*27,-7+3*Math.sin(i*2.1),Math.cos(a)*22,4+i%3,3.4,4,'rockG')}
  for(let i=0;i<4;i++){const a=i*TAU/4+.4;W.spawn(Math.sin(a)*5.4,.1,Math.cos(a)*5.4)}W.spawns[1].push([9,.1,0]);W.area('Rift Nexus',-40,-33,40,33,-4,20,'The place between matches.');W.killY=-9;Object.assign(W,{ctrl:[0,0,0,6],dom:[[-7,0,3,4],[0,0,7,4],[7,0,3,4]],goals:[[-9,0,0],[9,0,0]],cores:[[5,0,5]],extract:[[0,0,-9],[0,0,9]],pay:[[-9,0,3],[9,0,3]],boss:[6,0,6]})}};
/* =============== THE SHATTERED DECK: Falling Frontier. The floor is made of tiles that can fall; the client draws them =============== */
MAPS.shatter={id:'RB-M05',n:'The Shattered Deck',earth:'001',tag:'A deck that does not intend to stay',col:'#3d7bd6',special:1,env:{...MAPS.origin.env},lore:'A landing deck of the Sanctum that broke loose on the night the builders left. It has been deciding where to fall ever since.',sound:'Wind, and stone giving way.',bal:'Every seat starts on the outer ring. The order in which tiles fall is random, with the outer ones first.',events:['lowgrav'],hi:[[0,2.4,0]],cover:'Stone blocks that fall with their tile',
 build(w){const W=w;W.killY=-9;W.box0=[-40,-10,-30];W.box1=[40,18,30];W.tiles=[];const S=8.6;for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){if(Math.abs(i)===3&&Math.abs(j)===2)continue;const h=i===0&&j===0?1.2:(i+j)%2===0&&(Math.abs(i)+Math.abs(j))%3===0?.5:0;const x=i*S,z=j*S;W.tiles.push({a:[x-S/2+.06,h-1,z-S/2+.06],b:[x+S/2-.06,h,z+S/2-.06],k:'tile',v:[0,0,0]})}
  W.covers=[];W.tiles.forEach((t,k)=>{const x=(t.a[0]+t.b[0])/2,z=(t.a[2]+t.b[2])/2,i=Math.round(x/S),j=Math.round(z/S);if((Math.abs(i)+Math.abs(j))%2===0||!i&&Math.abs(j)===1){if(!i&&!j)return;const h=t.b[1],w=(i+j)%4===0;W.covers.push({a:[x-(w?1.7:.45),h,z-(w?.45:1.7)],b:[x+(w?1.7:.45),h+2.1,z+(w?.45:1.7)],k:'cover',ti:k,v:[0,0,0]})}});
  for(let i=0;i<14;i++){const a=i*.45;W.d('rock',Math.sin(a*2.1)*34,-7+2*Math.sin(i*1.7),Math.cos(a*2.3)*26,4+i%3*1.5,3.4,4,'rockG')}W.d('cry',0,-9,0,3,9,3,cryst('#6fb7ff',1.4));
  W.both(()=>{W.mover(-31.5,.1,-8,4,.5,4,[-31.5,.1,8],11);W.light(-17,5,-9,'#9fd0ff',16,1.6);W.light(-17,5,9,'#ffd9a8',16,1.3);W.shard([-17.2,0,0],[-8.6,0,17.2],[0,0,8.6]);for(const[x,z]of[[-25.8,0],[-25.8,-8.6],[-17.2,17.2],[-8.6,-17.2]])W.spawn(x,.1,z)});W.light(0,6,0,'#bfe2ff',18,1.8);
  W.area('The Shattered Deck',-40,-30,40,30,-6,20,'A floor of 31 tiles. Glowing tiles fall after three and a half seconds.');Object.assign(W,{ctrl:[0,1.2,0,5],dom:[[-17.2,0,0,4],[0,1.2,0,4],[17.2,0,0,4]],goals:[[-25.8,0,0],[25.8,0,0]],cores:[[0,1.2,0],[-17.2,0,-8.6],[17.2,0,8.6]],extract:[[0,0,-8.6],[0,0,8.6]],pay:[[-25.8,0,0],[25.8,0,0]],boss:[0,1.2,0]})}};
/* =============== THE HOLLOW REACH: Rift Expedition. Six places, 132 by 104 metres =============== */
MAPS.exped={id:'RB-M06',n:'The Hollow Reach',earth:'770',tag:'Six ruins around one wound in the ground',col:'#2f9fd0',special:1,env:{...MAPS.frontier.env,fog:[.007,9,.05,.72]},lore:'Four expeditions went in with equipment and came out without. The fifth went in without.',sound:'Wind, crickets, and something that is neither.',bal:'Drop points are spread evenly. Better containers stand where the stronger creatures are. Every place has at least three ways out.',events:[],
 build(w){const W=w;W.box0=[-66,-7,-52];W.box1=[66,15,52];W.loot=[];W.craft=[];W.posts=[];W.drop=[];W.scat=[];
  W.zones=[[-44,0,-28,2],[0,0,-30,1],[44,0,-28,1],[-44,0,28,3],[0,0,28,2],[44,0,28,3]];
  const L=(z,k,...l)=>{for(const p of l)W.loot.push([p[0],p[1],p[2],k,z])},N=(z,k,...l)=>{for(const p of l)W.posts.push([p[0],p[1],p[2],k,z])};
  /* ground, with a pit for the Underground Complex: x -58..-28, z 12..44 */
  W.slab(-66,-52,66,12,0,.8,'grassG');W.slab(-66,12,-58,52,0,.8,'grassG');W.slab(-28,12,66,52,0,.8,'grassG');W.slab(-58,44,-28,52,0,.8,'grassG');W.slab(-58,12,-28,44,-5,.8,'concD');
  for(const[x,z,a,b]of[[0,-52.4,133,1],[0,52.4,133,1],[-66.4,0,1,105],[66.4,0,1,105]])W.b(x,-1,z,a,9,b,'rockG');for(const[x,z]of[[0,-53],[0,53]])W.boxes.push({a:[-67,8,z-1],b:[67,20,z+1]});for(const x of[-67,67])W.boxes.push({a:[x-1,8,-53],b:[x+1,20,53]});
  /* paths */W.d('box',0,.01,0,128,.04,5,'dirt');W.d('box',-22,.012,0,4.5,.04,100,'dirt');W.d('box',22,.012,0,4.5,.04,100,'dirt');
  /* 1 Abandoned Research Facility, north west */
  W.slab(-60,-46,-28,-12,.14,.14,'neonFloor');W.room(-58,-44,-44,-30,.14,4,'white',[['s',-51,3,2.8],['e',-37,2.6,2.8]],{trim:'teal'});W.slab(-58.2,-44.2,-43.8,-29.8,4.5,.4,'neonDark');W.room(-42,-28,-30,-14,.14,4,'white',[['w',-21,3,2.8],['n',-36,2.6,2.8],['s',-36,2.6,2.8]],{trim:'teal'});
  W.ramp(-43.6,-43,-35,-40,.14,4.5,1,'grate');W.b(-51,.14,-38,4,1.1,1.4,'neonWall');W.b(-54,.14,-33,1.4,2.2,3,'glassy');W.b(-36,.14,-21,5,1,1.6,'neonWall');W.b(-52,.14,-20,2.4,2.6,6,'neonDark');W.b(-46,.14,-16,6,1.2,1.2,'white');W.b(-33,.14,-38,1.4,2.4,6,'neonDark');for(const[x,z]of[[-51,-37],[-36,-21],[-46,-24],[-30,-42]])W.light(x,3,z,'#8fe6ff',11,1.3);W.sign(-51,3.3,-29.7,4,.7,'#37d0e8');
  L(0,'adv',[-55,.14,-41],[-51,4.5,-41]);L(0,'med',[-47,.14,-42],[-33,.14,-17]);L(0,'supply',[-40,.14,-26],[-54,.14,-16],[-31,.14,-33]);W.craft.push([-48,.14,-26]);N(0,'guard',[-50,.14,-34],[-37,.14,-18]);N(0,'patrol',[-44,.14,-20],[-33,.14,-44]);
  /* 2 Crystal Field, north */
  for(const[x,z,h,c]of[[-10,-38,4.2,'#5fd0ff'],[6,-44,3.4,'#7dfcff'],[12,-30,5,'#5fa8ff'],[-4,-26,2.6,'#9fdcff'],[-14,-22,3.6,'#5fd0ff'],[2,-34,2.2,'#7dfcff'],[15,-41,2.8,'#9fdcff'],[9,-19,3,'#5fd0ff']])W.crystal(x,0,z,h,cryst(c,1.1),c);for(const[x,z,s]of[[-16,-32,2.6],[4,-28,2],[-7,-45,2.4],[15,-23,2.2],[-1,-17,1.8],[10,-37,1.7]])W.rock(x,0,z,s,'rockG',1);W.slab(-3,-42,5,-37,1.3,1.5,'rockG');W.ramp(-3,-37,5,-33.5,0,1.3,3,'rockG');
  L(1,'supply',[1,1.3,-40],[-13,0,-28],[11,0,-25],[-8,0,-41]);L(1,'relic',[14,0,-36]);N(1,'patrol',[0,0,-30],[10,0,-42]);N(1,'elite',[13,0,-34]);W.craft.push([-6,0,-20]);
  /* 3 Ruined Outpost, north east */
  for(const[x,z,a,b,h]of[[32,-42,10,.8,3],[46,-44,8,.8,2],[56,-38,.8,10,3.2],[30,-34,.8,8,2.4],[36,-20,10,.8,2.8],[52,-18,8,.8,1.4],[57,-24,.8,7,2.6],[43,-31,6,.8,1.5],[49,-28,.8,5,2.8]])W.b(x,0,z,a,h,b,'stone');W.b(40,0,-40,5,4.6,5,'stoneD');W.ramp(42.5,-41.5,50.5,-38.5,0,4.6,1,'stone');W.b(40,4.6,-42.2,5,1,.6,'stone');W.b(37.8,4.6,-40,.6,1,5,'stone');for(const[x,z]of[[34,-27],[53,-33],[46,-22]])W.b(x,0,z,1.6,1.2,1.6,'wood');W.tree(60,0,-44,6,'bark','leafO',3);W.tree(28,0,-46,7,'bark','leafA',5);
  L(2,'arms',[40.6,4.6,-39.2],[53,0,-41]);L(2,'supply',[34,0,-38],[47,0,-25],[55,0,-21]);L(2,'med',[33,0,-23]);N(2,'patrol',[45,0,-36],[38,0,-25]);N(2,'guard',[50,0,-22]);
  /* 4 Underground Complex, south west. 5 m deep, three ramps, one drop */
  for(const[x,z,a,b]of[[-58.2,28,.5,32],[-27.8,24,.5,24],[-43,44.2,30,.5]])W.b(x,-5,z,a,5,b,'conc');W.b(-50.5,-5,11.8,15,5,.5,'conc');W.b(-31,-5,11.8,6,5,.5,'conc');W.ramp(-43,12,-34,23,-5,0,3,'grate');W.ramp(-36,36,-28,40,-5,0,0,'grate');W.ramp(-58,40,-47,43.8,-5,0,1,'grate');W.room(-55,18,-46.4,30,-5,3.4,'ironD',[['e',24,3,2.8],['s',-51,2.6,2.8]],{trim:'haz'});W.slab(-55.2,17.8,-46.2,30.2,-1.2,.4,'iron');W.b(-36,-5,30,1,3.2,8,'iron');W.b(-42,-5,36,6,1.3,1.4,'cargoY');W.b(-52,-5,35,1.4,2.4,4,'iron');W.b(-32,-5,19,3,2.6,3,'cargoB');for(const[x,z]of[[-49,24],[-40,28],[-33,33],[-52,38],[-32,16]])W.light(x,-2,z,'#ffb35c',11,1.5);
  L(3,'adv',[-51,-5,21],[-31,-5,26],[-55,-5,33]);L(3,'relic',[-49,-5,27]);L(3,'arms',[-41,-5,39]);L(3,'med',[-40,-5,26]);N(3,'elite',[-50,-5,25]);N(3,'guard',[-33,-5,30],[-52,-5,36]);N(3,'patrol',[-40,-5,33]);W.craft.push([-38,-5,42]);
  /* 5 Supply Depot, south */
  W.slab(-17,12,17,48,.1,.1,'ifloor');for(const[x,z,a,b,h,m]of[[-11,20,6,2.6,2.6,'cargoR'],[-11,20,6,2.6,5.2,'cargoB'],[2,18,2.6,6,2.6,'cargoY'],[11,24,6,2.6,2.6,'cargoG'],[-3,30,6,2.6,2.6,'cargoB'],[11,36,2.6,6,2.6,'cargoR'],[-12,36,2.6,6,2.6,'cargoY'],[-4,41,6,2.6,2.6,'cargoG'],[6,44,2.6,2.6,1.3,'cargoB']])W.b(x,h>3?2.7:.1,z,a,2.6*(h<2?.5:1),b,m);W.ramp(-8,23,-5,31,.1,2.7,2,'grate');W.b(0,.1,24,3,1.1,1.2,'steel');W.b(14,.1,15,3,1.2,1.2,'haz');for(const[x,z]of[[-14,14],[14,46],[-14,46],[14,14]])W.lamp(x,0,z,5,'ironD','#ffd9a8',1.3);
  L(4,'arms',[-8,.1,33],[14,.1,31]);L(4,'supply',[5,.1,14],[-14,.1,28],[1,.1,46],[8,.1,40]);L(4,'adv',[-3,2.7,30]);N(4,'patrol',[0,.1,35],[6,.1,20]);N(4,'guard',[-8,.1,26],[10,.1,42]);W.craft.push([5,.1,28]);
  /* 6 Rift Anomaly Zone, south east */
  W.d('tor',44,3.4,28,7,7,7,glow('#a06bff',1.4),{rx:1.3});W.d('cry',44,1.2,28,1.5,3.6,1.5,cryst('#b388ff',1.8));W.boxes.push({a:[43.2,0,27.2],b:[44.8,4,28.8]});W.light(44,3,28,'#a06bff',18,2.2);W.slab(38,22,50,34,.5,.6,'carve');for(const[x,z,h]of[[36,40,3],[55,38,4],[58,24,3.2],[33,24,2.6],[50,16,3.4]])W.crystal(x,0,z,h,cryst('#a07bff',1.2),'#a07bff');for(const[x,z,a,b,h]of[[38,18,6,1,2.4],[56,31,1,6,2.2],[34,32,1,5,1.5],[47,42,6,1,2.6],[40,45,1,4,1.6]])W.b(x,0,z,a,h,b,'carve');
  L(5,'relic',[47.5,.5,31.5]);L(5,'adv',[36,0,36],[54,0,20],[52,0,44]);L(5,'supply',[31,0,20],[59,0,35]);L(5,'med',[44,0,40]);N(5,'elite',[48,.5,26],[40,.5,30]);N(5,'patrol',[54,0,40],[34,0,28]);W.craft.push([44,0,15]);
  /* the middle: cover along the road, so that nobody has to cross in the open */
  for(const[x,z,s]of[[-10,-6,2.4],[11,5,2.6],[-34,-3,2.2],[34,4,2.4],[-50,5,2],[52,-6,2.2],[-28,8,1.8],[28,-9,1.9]])W.rock(x,0,z,s,'rockG',1);for(const[x,z,a,b]of[[0,0,5,1],[-20,-9,1,4],[20,9,1,4],[-42,-5,4,1],[43,7,4,1],[-62,-6,1,4],[62,5,1,4]])W.b(x,0,z,a,1.5,b,'stoneD');for(const[x,z,k]of[[-25,-8,1],[25,10,2],[-62,8,3],[62,-12,4],[-24,48,5],[24,-48,6],[-60,-49,7],[61,48,8],[-5,7,9],[6,-9,10]])W.tree(x,0,z,6+k%3,'bark',['leafA','leafB','leafC'][k%3],k);W.grassy(-64,-10,64,10,0,160,'tuft',5);W.grassy(20,-50,64,-14,0,90,'tuft',6);W.grassy(-20,-50,20,-14,0,70,'tuft',7);
  W.drop.push([-62,0,-30],[-38,0,-49],[-8,0,-49],[26,0,-40],[62,0,-30],[60,0,-4],[61,0,18],[30,0,48],[-20,0,46],[-62,0,46],[-62,0,0],[22,0,26]);
  W.scat.push([-24,0,-20],[24,0,-24],[-24,0,20],[24,0,34],[-4,0,-10],[8,0,10],[-58,0,-4],[56,0,2],[-16,0,8],[16,0,-10],[30,0,12],[-34,0,6]);
  W.shard([0,0,-4],[0,0,6]);for(const p of W.drop)W.spawns[0].push(p);W.spawns[1].push([62,0,-30]);
  W.area('Abandoned Research Facility',-62,-50,-26,-10,-1,15);W.area('Crystal Field',-20,-50,20,-12,-1,15);W.area('Ruined Outpost',26,-50,64,-12,-1,15);W.area('Underground Complex',-60,11,-26,46,-7,15);W.area('Supply Depot',-18,11,18,50,-1,15);W.area('Rift Anomaly Zone',28,13,64,50,-1,15);W.area('The Long Road',-66,-12,66,12,-1,15);
  Object.assign(W,{ctrl:[0,0,0,6],dom:[[-44,0,-20,4],[0,0,0,4],[44,0,20,4]],goals:[[-60,0,0],[60,0,0]],cores:[[0,0,0]],extract:[[0,0,-9],[0,0,9]],pay:[[-60,0,0],[60,0,0]],boss:[0,0,6]})}};
const MAPKEYS=['neon','frontier','iron','origin'];
function buildWorld(id){const w=new World(id);w.def=MAPS[id];w.env={...MAPS[id].env};MAPS[id].build(w);w.finish();return w}
if(typeof module!=='undefined')module.exports={World,Nav,MAPS,MAPKEYS,buildWorld,MAT,rayBox,rayObb,rampY,glow,cryst,scr};
