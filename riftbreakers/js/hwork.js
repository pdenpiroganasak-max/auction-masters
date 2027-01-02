'use strict';
/* builds bodies beside the game, so that a hero who appears for the first time does not stop the picture */
const WEAPONS={};
const q=self.location.search;importScripts(...['engine','heroes','wforge','models','hforge','hwear','hpose','cast1','cast2','cast3','cast4','cast5','cast6','hkit'].map(f=>f+'.js'+q));
onmessage=e=>{const k=e.data;try{const m=HP.make(k);postMessage({k,v:m.v,i:m.i,S:m.S,a0:m.a0},[m.v.buffer,m.i.buffer])}catch(x){postMessage({k,err:String(x&&x.message||x)})}};
