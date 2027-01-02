/* RIFTBREAKERS saving. The rules are in rules.js. Three homes for a save:
   server  signed in to the game's own server: the server decides, this device keeps a copy to look at
   claude  opened as a Claude artifact: this device decides, with a private cloud copy
   local   no connection or no account: this device only */
const Save=Object.assign(new Rules(null,{}),{key:'riftbreakers.v1',cloud:null,ready:false,mode:'local',
 load(){let d=null;try{d=JSON.parse(localStorage.getItem(this.key))}catch(e){}this.d=d?this.fix(d):this.fresh();this.roll();this.put()},
 keep(){try{localStorage.setItem(this.mode==='server'?'rb.save':this.key,JSON.stringify(this.d))}catch(e){}},
 put(){this.d.t=Date.now();this.keep();if(this.mode==='server'){const j=JSON.stringify(this.d.set);if(j!==this.sj){this.sj=j;(this.pend||(this.pend={})).set={...this.d.set};clearTimeout(this.pt);this.pt=setTimeout(()=>this.flush().catch(()=>{}),1500)}}if(this.mode==='claude'){clearTimeout(this.ct);this.ct=setTimeout(()=>this.push(),2500)}},
 /* the server's answer replaces what we have */
 took(d){const s=this.d&&this.d.set;this.mode='server';this.d=this.fix(d);if(s&&this.pend)Object.assign(this.d.set,this.pend.set||{});this.sj=JSON.stringify(this.d.set);this.keep();if(typeof Lang!=='undefined'&&Lang.o)Lang.sync()},
 cached(){try{return JSON.parse(localStorage.getItem('rb.save'))}catch(e){return null}},
 back(){this.mode='local';this.load()},
 /* do something that counts: on the server when there is one, otherwise here. Always answers later. */
 async act(a,o){if(this.mode==='server'){await this.flush();return Srv.act(a,o||{})}const r=this.run(a,o);this.put();if(this.mode==='claude')this.pub();return r},
 /* choices: shown at once, sent a moment later */
 set(o){this.x_set(o);this.put();if(this.mode==='server'){const p=this.pend||(this.pend={});if(o.skin)(p.skins||(p.skins=[])).push(o.skin);if(o.mod)(p.mods||(p.mods=[])).push(o.mod);for(const k in o)if(k!=='skin'&&k!=='mod')p[k]=k==='set'?{...(p.set||{}),...o.set}:o[k];clearTimeout(this.pt);this.pt=setTimeout(()=>this.flush().catch(()=>{}),o.hero||o.skin?250:1500)}else if(this.mode==='claude')this.pub()},
 async flush(){const p=this.pend;if(!p||this.mode!=='server')return;this.pend=null;clearTimeout(this.pt);const l=[...(p.skins||[]).map(s=>({skin:s})),...(p.mods||[]).map(m=>({mod:m}))];delete p.skins;delete p.mods;if(Object.keys(p).length)l.push(p);const f=l.length>1?l.reduce((a,x)=>({...a,...x}),{}):l[0];const many=l.filter(x=>x.skin).length>1||l.filter(x=>x.mod).length>1;try{if(many)for(const x of l)await Srv.act('set',x,1);else if(f)await Srv.act('set',f,1)}catch(e){if(!this.pend&&e.code!==400)this.pend=p}},
 /* ---------- Claude artifact */
 async link(){if(!Net.db||!Net.uid)return;this.mode='claude';this.cloud=Net.db.doc('data/users/'+Net.uid+'/save');let to=false;const tm=setTimeout(()=>to=true,12000);try{const s=await this.cloud.get();clearTimeout(tm);if(to)return;if(s.exists&&!s.metadata.fromCache){const r=s.data();if(r&&r.j){const c=JSON.parse(r.j),L=this.d;if(c.st.play>L.st.play||(c.st.play===L.st.play&&c.t>L.t&&L.st.play===0)||(!L.hero&&c.hero)){this.d=this.fix(c);this.roll();this.keep();UI.refresh()}}}this.ready=true;this.d.logins=[{t:Date.now(),d:devName()},...this.d.logins].slice(0,12);this.put();this.pub()}catch(e){this.cloud=null}},
 async push(){if(!this.cloud||this.busy)return;this.busy=1;try{await this.cloud.set({j:JSON.stringify(this.d),t:this.d.t})}catch(e){if(e&&e.code==='invalid_argument')this.cloud=null}this.busy=0},
 async pub(){if(!Net.db||!Net.uid)return;const d=this.d,c={n:d.name,ln:d.name.toLowerCase(),pid:d.pid,lv:d.lvl,h:d.hero||STARTERS[0],k:(d.heroes[d.hero]||{}).skin||0,rp:d.rank.rp,tr:d.troph,w:d.st.win,p:d.st.play,own:Object.keys(d.heroes).length,ti:d.title,bn:d.banner,cl:d.clan,add:d.friends.slice(0,100),ww:(d.wm.find(m=>m.k==='win')||{p:0}).p,wk:d.week};const j=JSON.stringify(c);if(j===this.lp)return;this.lp=j;try{await Net.db.doc('players/'+Net.uid).set(c)}catch(e){}},
 blocked(by){return by&&this.d.block.includes(by)},
 /* ---------- what a finished match looks like as a report */
 sum(g,e,o){const s=e.st,r=x=>Math.round(x||0),c=o.cnt||{};return{mode:g.mode,mut:g.mut,map:g.world.id,h:e.hero.id,w:g.over.w<0?0:g.over.w===e.team?1:-1,k:s.k,d:s.d,a:s.a,dmg:r(s.dmg),heal:r(s.heal),obj:r(s.obj),sc:r(e.sc),mvp:g.over.mvp===e?1:0,sec:Math.round(g.time),spells:e.spells||0,shard:c.shard||0,tac:e.used||0,wu:o.wu||{},place:g.md.ffa||g.md.teams?e.place||0:0,ex:e.ex?{loot:e.ex.loot,mat:e.ex.mat,craft:e.ex.craft,npc:e.ex.npc,t:Math.round(e.ex.t||g.time)}:null,mh:e.mlh||0,wave:g.mode==='horde'?Math.floor(g.S.score[0]):0,bosses:(g.mode==='hunt'||g.mode==='raid')&&g.S.score[0]?(o.bosses||[]).slice(0,g.S.score[0]):[],bd:r(g.bossDmg||0),score:g.S.score.map(r),ladder:o.ladder?1:0,ev:o.ev?1:0,cup:o.cup===2?1:0}}
});
const devName=()=>{const u=navigator.userAgent;return/iPad/.test(u)||/Mac/.test(u)&&navigator.maxTouchPoints>1?'iPad':/iPhone/.test(u)?'iPhone':/Android/.test(u)?'Android':/Mac/.test(u)?'Mac':/Win/.test(u)?'Windows PC':'Browser'};
if(typeof module!=='undefined')module.exports={Save};
