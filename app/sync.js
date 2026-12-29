// Two phones, one kitchen. Every record carries the time it last changed, and the newest one wins.
import{parse}from'./plan.js';
const LISTS={who:'p',sessions:'s',meals:'m',log:'l'},MAPS={skips:'k',checks:'c',cooks:'q',magnets:'g',weeks:'w'};
// me, cook and nudge belong to one phone and are never sent.
export function flat(s){const o={'set':s.set,'cooked':s.cooked};for(const[k,x]of Object.entries(LISTS))for(const r of s[k])o[x+':'+r.id]=r;for(const[k,x]of Object.entries(MAPS))for(const[i,v]of Object.entries(s[k]))o[x+':'+i]=v;for(const d of s.dropped)o['d:'+d]=1;return o}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Mark what changed since the last save. A record that disappeared keeps its time, so the other phone removes it too.
// Portions that just came out of a cook count as automatic, so the same cook finished on both phones can't bring back food someone ate.
// auto = the app filled something in by itself. It must not beat a choice a person made on the other phone.
export function stamp(prev,s,now,auto=false){const a=flat(prev),b=flat(s);for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(!same(a[k],b[k]))s.t[k]=auto||(k.startsWith('m:')&&!a[k])?(s.t[k]||0)+1:Math.max(now,(s.t[k]||0)+1);return s}
export function merge(mine,theirs){const a=flat(mine),b=flat(theirs),o={},t={};
 for(const k of new Set([...Object.keys(a),...Object.keys(b),...Object.keys(mine.t),...Object.keys(theirs.t)])){const x=mine.t[k]||0,y=theirs.t[k]||0,pick=x>y||(x===y&&(JSON.stringify(a[k])||'')>=(JSON.stringify(b[k])||''))?a:b;if(pick[k]!==undefined)o[k]=pick[k];if(x||y)t[k]=Math.max(x,y)}
 const s={v:1,home:mine.home,me:mine.me,ready:true,set:o.set,cooked:o.cooked,dropped:[],t};for(const k in LISTS)s[k]=[];for(const k in MAPS)s[k]={};
 for(const[k,v]of Object.entries(o)){const i=k.indexOf(':');if(i<0)continue;const x=k.slice(0,i),r=k.slice(i+1);if(x==='d'){s.dropped.push(r);continue}const L=Object.keys(LISTS).find(n=>LISTS[n]===x);if(L)s[L].push(v);else s[Object.keys(MAPS).find(n=>MAPS[n]===x)][r]=v}
 for(const k in LISTS)s[k].sort((p,q)=>p.id<q.id?-1:1);s.dropped.sort();
 const r=parse(JSON.stringify({app:'big-batch',state:s}));r.cook=mine.cook;r.nudge=mine.nudge;r.asked=mine.asked;return r}
// Forget removals from long ago, so the shared file stays small.
// People stay in the same order on every phone.
export function tidy(s,today){s.who.sort((p,q)=>p.id<q.id?-1:1);const f=flat(s),lim=Date.parse(today)-60*864e5;for(const k in s.t){if(k in f||k.startsWith('p:'))continue;const d=k.match(/\d{4}-\d\d-\d\d/)?.[0];if(d?Date.parse(d)<lim:s.t[k]>1e12&&s.t[k]<lim)delete s.t[k]}return s}
export const shared=s=>JSON.stringify({app:'big-batch',state:{...s,cook:null,nudge:undefined,asked:undefined,me:undefined}});
