/* One message of the live connection as [join, ref, topic, event, payload]. Supabase sends what the database broadcasts as a binary frame:
   kind 4, the sizes of topic, event and metadata, the encoding of the payload (1 is JSON), and then those four parts. */
function rtFrame(d){if(typeof d==='string')try{return JSON.parse(d)}catch(e){return null}
 try{const b=new Uint8Array(d);if(b[0]!==4)return null;const T=new TextDecoder();let o=5;const s=n=>T.decode(b.subarray(o,o+=n));const t=s(b[1]),ev=s(b[2]);s(b[3]);const p=T.decode(b.subarray(o));return[null,null,t,'broadcast',{event:ev,payload:b[4]===1?JSON.parse(p||'{}'):p}]}catch(e){return null}}
