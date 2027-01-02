/* RIFTBREAKERS loadouts. Exactly four slots: gun, pistol, flexible, flexible. One number holds all of them, so the server fixes it together with the roster
   when a match starts. This file also runs on the server.
   flexible: 0-24 a device, 25-129 a pair of two different traps, 130-154 magic, 155-164 melee, 165-170 a syringe, 171 the signature weapon of the hero */
const WKEYS=Object.keys(WEAPONS),LIST=k=>WKEYS.filter(w=>w[0]===k);
const TPAIR=[];for(let a=1;a<=15;a++)for(let b=a+1;b<=15;b++)TPAIR.push(['T'+String(a).padStart(2,'0'),'T'+String(b).padStart(2,'0')]);
const LDMAX=30*30*200*200,id2=(k,i)=>k+String(i+1).padStart(2,'0');
const FLEX=[...Array.from({length:25},(_,i)=>[id2('D',i)]),...TPAIR,...Array.from({length:25},(_,i)=>[id2('M',i)]),...Array.from({length:10},(_,i)=>[id2('B',i)]),...Array.from({length:6},(_,i)=>[id2('Y',i)])],FSIG=171;
const SIGOF={};for(const w of LIST('X'))SIGOF[WEAPONS[w].sig]=w;
/* may this go into that slot? i: 0 gun, 1 pistol, 2 and 3 flexible */
const fits=(id,i,hero)=>{const W=WEAPONS[id];if(!W||W.sig&&W.sig!==hero)return false;return i===0?W.k==='G':i===1?W.k==='P':'DTMBY'.includes(W.k)};
const isTac=l=>!!l.length&&'DT'.includes(WEAPONS[l[0]].k);
/* makes any four slots legal: right kinds, nothing twice, one tactical slot at most (a device or a pair of traps, never both) */
function ldFix(s,hero){const o=[];for(let i=0;i<4;i++){let l=(Array.isArray(s[i])?s[i]:[s[i]]).filter(w=>fits(w,i,hero));if(l.length>1||l[0]&&WEAPONS[l[0]].k==='T')l=i>1&&l.length===2&&l[0]!==l[1]&&l.every(w=>WEAPONS[w].k==='T')?l.slice().sort():[];
  if(i===3&&l.length&&(isTac(l)&&isTac(o[2])||l[0]===o[2][0]))l=[];if(!l.length)l=i===0?['G01']:i===1?['P01']:i===2?['D02']:o[2][0]==='M18'?['B01']:['M18'];o.push(l)}return o}
function ldDec(n,hero){n=Number.isInteger(n)&&n>=0&&n<LDMAX?n:30*30*(1+200*147);const g=n%30,p=(n/30|0)%30,a=(n/900|0)%200,b=n/180000|0,S=SIGOF[hero],f=x=>x===FSIG?[S]:FLEX[x]||[];return ldFix([[g===25?S:id2('G',g)],[p===25?S:id2('P',p)],f(a),f(b)],hero)}
function ldEnc(s){const f=l=>WEAPONS[l[0]].sig?FSIG:FLEX.findIndex(q=>q.length===l.length&&q.every(w=>l.includes(w))),h=l=>WEAPONS[l[0]].sig?25:+l[0].slice(1)-1;return h(s[0])+30*(h(s[1])+30*(f(s[2])+200*f(s[3])))}
/* what was saved before the flexible slots: gun, pistol, tactical, magic */
function ldOld(n){n=Number.isInteger(n)&&n>=0&&n<2031250?n:0;return ldEnc(ldFix([[id2('G',n%25)],[id2('P',(n/25|0)%25)],FLEX[n/15625|0],[id2('M',(n/625|0)%25)]]))}
const ldOk=(n,hero)=>ldEnc(ldDec(n,hero)),ldList=(n,hero)=>ldDec(n,hero).flat();
/* only what the player owns: everything else makes room for the basic item of its slot. has(id) answers for one item */
function ldOwn(n,hero,has){const s=ldDec(n,hero).map(l=>l.every(has)?l:[]);if(!s[2].length&&isTac(s[3]))s[2]=s.splice(3,1,[])[0];return ldEnc(ldFix(s,hero))}
/* the same loadout in the hands of another hero */
const ldSwap=(n,a,b)=>{const s=ldDec(n,a).map(l=>WEAPONS[l[0]].sig&&a!==b?[]:l);return ldEnc(ldFix(s,b))};
