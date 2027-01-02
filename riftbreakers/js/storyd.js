/* RIFTBREAKERS Story Mode, the part the account needs to know: which mission opens which, and what it gives. Runs on the server too.
   k: m main, s side, x secret. req: missions before it. pg: a Lamplighter's Page is hidden in it. pages: how many pages of its chapter open it. */
const STM={
 '1a':{ch:1,k:'m',req:[],pg:1,rw:{cr:250,w:'G02'}},'1b':{ch:1,k:'m',req:['1a'],pg:1,rw:{cr:250,w:'B04'}},'1c':{ch:1,k:'m',req:['1b'],pg:1,boss:'devourer',rw:{cr:400,sh:30,w:'P05'}},
 '1s':{ch:1,k:'s',req:['1a'],rw:{cr:200,w:'D08'}},'1x':{ch:1,k:'x',req:['1a'],pages:3,rw:{sh:60,w:'P14'}},
 '2a':{ch:2,k:'m',req:['1c'],pg:1,rw:{cr:250,w:'P06'}},'2b':{ch:2,k:'m',req:['2a'],pg:1,rw:{cr:300,w:'D07'}},'2c':{ch:2,k:'m',req:['2b'],pg:1,boss:'colossus',rw:{cr:450,sh:30,w:'G07'}},
 '2s':{ch:2,k:'s',req:['2a'],rw:{cr:200,w:'B06'}},'2x':{ch:2,k:'x',req:['2a'],pages:3,rw:{sh:60,w:'M17'}},
 '3a':{ch:3,k:'m',req:['2c'],pg:1,rw:{cr:300,w:'M08'}},'3b':{ch:3,k:'m',req:['3a'],pg:1,rw:{cr:300,w:'M22'}},'3c':{ch:3,k:'m',req:['3b'],pg:1,boss:'guardian',rw:{cr:500,sh:40,w:'G15'}},
 '3s':{ch:3,k:'s',req:['3a'],rw:{cr:250,w:'D03'}},'3x':{ch:3,k:'x',req:['3b'],pages:3,boss:'reflection',rw:{sh:80,w:'P21'}},
 '4a':{ch:4,k:'m',req:['3c'],pg:1,rw:{cr:300,w:'G16'}},'4b':{ch:4,k:'m',req:['4a'],pg:1,rw:{cr:350,w:'D18'}},'4c':{ch:4,k:'m',req:['4b'],pg:1,boss:'sovereign',rw:{cr:600,sh:50,w:'M13'}},
 '4s':{ch:4,k:'s',req:['4a'],rw:{cr:250,w:'P16'}},'4x':{ch:4,k:'x',req:['4a'],pages:3,rw:{sh:80,w:'B05'}},
 '5a':{ch:5,k:'m',req:['4c'],pg:1,rw:{cr:350,w:'P12'}},'5b':{ch:5,k:'m',req:['5a'],pg:1,rw:{cr:400,w:'M06'}},'5c':{ch:5,k:'m',req:['5b'],pg:1,boss:'keeper',rw:{cr:1000,sh:100,w:'M23',ban:10,frm:5}},
 '5s':{ch:5,k:'s',req:['5a'],rw:{cr:300,w:'D20'}},'5x':{ch:5,k:'x',req:['5c'],pages:3,rw:{mk:150,w:'P25',ban:11}}};
const STK=Object.keys(STM),STCH=[1,2,3,4,5],STEND=['watch','dark','home'];
/* choices that later missions remember */
const STFL={fee:2,oc:2,crate:2,mem:2,beh:1,client:1,gear:1};
/* may this mission be played? s: the story part of a save */
const stOpen=(s,m)=>{const M=STM[m];if(!M||!M.req.every(x=>s.m[x]))return false;return!M.pages||STK.filter(k=>STM[k].ch===M.ch&&STM[k].pg&&s.pg.includes(k)).length>=M.pages};
const stNew=()=>({m:{},pg:[],fl:{},end:[],ck:null,st:{k:0,dth:0,t:0,b:0},rd:0,rn:0});
