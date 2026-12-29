// Live sync through a free Firestore database. The kitchen code never leaves the phones: the database only gets
// scrambled text under a name made from the code. Whoever has the code can read and change the kitchen.
export const PROJECT='big-batch';
const KEY='big-batch-link',AZ='ABCDEFGHJKMNPQRSTVWXYZ23456789',enc=new TextEncoder(),dec=new TextDecoder();
const base=()=>`https://firestore.googleapis.com/v1/projects/${window.__project||PROJECT}/databases/(default)/documents/kitchens/`;
export const available=()=>!!(window.__project||PROJECT)&&!!crypto.subtle;
export const newCode=()=>{let o='';while(o.length<20)for(const b of crypto.getRandomValues(new Uint8Array(32)))if(b<AZ.length*8&&o.length<20)o+=AZ[b%AZ.length];return o};
export const pretty=c=>c.match(/.{1,5}/g).join('-');
export const readCode=t=>{const m=String(t).toUpperCase().match(/[A-Z2-9]{5}(?:[\s-]*[A-Z2-9]{5}){3}(?![A-Z2-9])/g)?.map(x=>x.replace(/[\s-]/g,'')).filter(x=>x.length===20&&[...x].every(c=>AZ.includes(c)));return m?.at(-1)||null};
const sha=async t=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(t)));
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},un64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function open(code){return{id:[...await sha('big-batch id '+code)].map(b=>b.toString(16).padStart(2,'0')).join(''),key:await crypto.subtle.importKey('raw',await sha('big-batch key '+code),'AES-GCM',false,['encrypt','decrypt'])}}
async function lock(key,text){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(text))),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return b64(o)}
async function unlock(key,t){const u=un64(t);return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},key,u.subarray(12)))}
const call=async(u,o={})=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);try{return await fetch(u,{...o,signal:c.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'})}finally{clearTimeout(t)}};
// Returns null when there is no such kitchen.
export async function pull(code){const{id,key}=await open(code),r=await call(base()+id);if(r.status===404)return null;if(!r.ok)throw Error('sync '+r.status);const d=await r.json();return{text:await unlock(key,d.fields.v.stringValue),time:d.updateTime}}
const peek=async code=>{const{id}=await open(code),r=await call(base()+id+'?mask.fieldPaths=n');if(r.status===404)return null;if(!r.ok)throw Error('sync '+r.status);return(await r.json()).updateTime};
// Saves only when nobody else saved since `time`. Returns the new time, or false when someone did.
export async function push(code,text,time){const{id,key}=await open(code),q=time?'currentDocument.updateTime='+encodeURIComponent(time):'currentDocument.exists=false',r=await call(base()+id+'?mask.fieldPaths=n&'+q,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({fields:{v:{stringValue:await lock(key,text)},n:{integerValue:String(Date.now())}}})});
 if(r.ok)return(await r.json()).updateTime;const e=(await r.json().catch(()=>({})))?.error?.status;if(r.status===409||r.status===404||e==='FAILED_PRECONDITION'||e==='ALREADY_EXISTS'||e==='ABORTED')return false;throw Error('sync '+r.status)}

export let link=null;try{const l=JSON.parse(localStorage.getItem(KEY));if(l&&readCode(l.code)===l.code)link={code:l.code,time:typeof l.time==='string'?l.time:'',dirty:!!l.dirty}}catch{}
export const status={state:'idle',at:0};
export const keepLink=()=>link?localStorage.setItem(KEY,JSON.stringify(link)):localStorage.removeItem(KEY);
export function setLink(l){link=l;keepLink()}
// One round: fetch what is new, let the app merge it, send what changed here. host = {busy, take(text), give()}
let running=null,again=false;
export function sync(host){if(!link||!available())return Promise.resolve();if(running){again=true;return running}
 running=(async()=>{await null;try{for(let i=0;i<6;i++){if(!link||host.busy())return;const code=link.code,t=await peek(code);
    if(t&&t!==link.time){const d=await pull(code);if(!link||link.code!==code||host.busy())return;if(d){host.take(d.text);link.time=d.time;keepLink()}}
    if(!t&&link.time)link.time='';
    if(!link.dirty&&t)break;link.dirty=false;const w=await push(code,host.give(),t?link.time:'');if(!link||link.code!==code)return;if(w){link.time=w;keepLink();if(!link.dirty)break}else{link.dirty=true;keepLink()}}
   status.state='ok';status.at=Date.now()}catch(e){if(link){link.dirty=true;keepLink()}status.state=navigator.onLine?'error':'offline'}
  finally{running=null;host.done?.();if(again){again=false;setTimeout(()=>sync(host),1000)}}})();return running}
