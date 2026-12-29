// All planning rules. No page code here, so the tests can run it on its own.
import{FOODS,AISLES}from'./foods.js';import{RECIPES}from'./recipes.js';
export const SLOTS=[{id:'b',name:'Breakfast',at:480,share:.23},{id:'l',name:'Lunch',at:750,share:.31},{id:'s',name:'Snack',at:930,share:.13},{id:'d',name:'Dinner',at:1110,share:.33}];
export const SLOT=Object.fromEntries(SLOTS.map(s=>[s.id,s]));
export const BY=Object.fromEntries(RECIPES.map(r=>[r.id,r]));
export const AVOID=[['dairy','Dairy'],['egg','Eggs'],['gluten','Gluten'],['nuts','Peanuts'],['soy','Soy'],['sesame','Sesame'],['fish','Fish'],['shellfish','Shellfish'],['beef','Beef']];
export const FRIDGE_DAYS=3,MAX_MEALS=4,DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export const DEFAULTS={target:140,people:1,days:[0,3],time:'17:00',meals:['b','l','s','d'],avoid:[],diet:'all'};

// Dates are plain YYYY-MM-DD text, times are HH:MM or minutes after midnight.
const ms=d=>Date.parse(d+'T00:00:00Z');
export const addDays=(d,n)=>new Date(ms(d)+n*864e5).toISOString().slice(0,10);
export const diff=(a,b)=>Math.round((ms(b)-ms(a))/864e5);
export const dow=d=>new Date(ms(d)).getUTCDay();
export const mins=t=>+t.slice(0,2)*60+ +t.slice(3);
export const clock=m=>{m=((Math.round(m)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
export const localDate=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const nowOf=d=>({date:localDate(d),min:d.getHours()*60+d.getMinutes()});

export function nutrition(r){const o={p:0,kcal:0,c:0,f:0};for(const[i,g]of Object.entries(r.ing))for(const k in o)o[k]+=FOODS[i][k]*g/100;return o}
export const NUT=Object.fromEntries(RECIPES.map(r=>[r.id,nutrition(r)]));
const HANDS=Object.fromEntries(RECIPES.map(r=>[r.id,r.steps.reduce((a,z)=>a+z[2],0)]));
export const tagsOf=r=>new Set(Object.keys(r.ing).flatMap(i=>FOODS[i].tags));
export function allowed(r,set){const t=tagsOf(r);return!set.avoid.some(a=>t.has(a))&&!(set.diet!=='all'&&t.has('meat'))&&!(set.diet==='veg'&&(t.has('fish')||t.has('shellfish')))}
const kind=slot=>slot==='b'?'b':slot==='s'?'s':'m';
export const fitsSlot=(r,slot)=>r.kind===kind(slot);
export const slotTarget=(set,slot)=>set.target*SLOT[slot].share/set.meals.reduce((a,m)=>a+SLOT[m].share,0);
export const sizeFor=(set,slot,rid)=>{const x=slotTarget(set,slot)/NUT[rid].p;return BY[rid].whole?(x>=1.5?2:1):Math.min(2,Math.max(.75,Math.round(x*4)/4))};

export const fresh=()=>({v:1,set:{...DEFAULTS},ready:false,sessions:[],meals:[],skips:{},dropped:[],fav:[],no:[],cooked:{},checks:{},cook:null,n:1});
const uid=s=>'x'+s.n++;
export const planned=s=>s.sessions.filter(x=>x.status==='planned').sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
const nextCookDay=(set,d)=>{for(let i=1;i<=7;i++)if(set.days.includes(dow(addDays(d,i))))return addDays(d,i);return addDays(d,7)};

// Which meals each planned cook feeds: from an hour after it starts until an hour after the next one starts.
export function coverage(s){const P=planned(s),taken=new Set(s.meals.filter(m=>m.st!=='binned').map(m=>m.date+m.slot)),out={};
 P.forEach((x,i)=>{const end=P[i+1]?[P[i+1].date,mins(P[i+1].time)]:[nextCookDay(s.set,x.date),mins(s.set.time)],o={};
  for(const sl of SLOTS){if(!s.set.meals.includes(sl.id))continue;o[sl.id]=[];
   for(let d=x.date,k=0;k<=7&&d<=end[0];d=addDays(d,1),k++){
    if(d===x.date&&sl.at<mins(x.time)+60)continue;if(d===end[0]&&sl.at>=end[1]+60)continue;
    if(taken.has(d+sl.id)||s.skips[d+sl.id])continue;o[sl.id].push(d)}}
  out[x.id]=o});return out}
const chunks=a=>{const n=Math.ceil(a.length/MAX_MEALS),o=[];for(let i=0,k=0;i<n;i++){const t=Math.ceil((a.length-k)/(n-i));o.push(a.slice(k,k+t));k+=t}return o};
const place=(r,cookDate,d)=>diff(cookDate,d)<=r.keep?'fridge':r.freeze?'freezer':null;
export const canFeed=(rid,x,dates)=>dates.every(d=>place(BY[rid],x.date,d));

// Batches with their dates. Everything the screens show about future meals comes from here.
export function batchesOf(s,x,cov=coverage(s)){return SLOTS.flatMap(sl=>chunks(cov[x.id]?.[sl.id]||[]).map((dates,i)=>{const b=x.batches.find(b=>b.slot===sl.id&&b.i===i);
  return{slot:sl.id,i,rid:b?.rid||null,lock:!!b?.lock,f:b?.rid?sizeFor(s.set,sl.id,b.rid):1,dates,x:x.id}}))}

const pickFrom=(list,w,rnd)=>{let t=list.reduce((a,r)=>a+w(r),0)*rnd();for(const r of list)if((t-=w(r))<=0)return r;return list.at(-1)};
export function choices(s,x,slot,dates){return RECIPES.filter(r=>fitsSlot(r,slot)&&allowed(r,s.set)&&!s.no.includes(r.id)&&canFeed(r.id,x,dates))}
// Fill any batch that has no recipe, or no longer has a suitable one. Tries many mixes and keeps the best.
export function fill(s,rnd=Math.random){const cov=coverage(s);
 for(const x of planned(s)){const B=batchesOf(s,x,cov),keepers=B.filter(b=>b.rid&&choices(s,x,b.slot,b.dates).some(r=>r.id===b.rid)),open=B.filter(b=>!keepers.includes(b));
  if(open.length){const near=planned(s).filter(y=>y.id!==x.id&&Math.abs(diff(x.date,y.date))<=8).flatMap(y=>y.batches.map(b=>b.rid)).concat(s.meals.filter(m=>Math.abs(diff(m.date,x.date))<=8).map(m=>m.rid));
   const opts=open.map(b=>choices(s,x,b.slot,b.dates));let best=null,low=1e9;
   for(let t=0;t<40;t++){const mix=open.map((b,i)=>opts[i].length?pickFrom(opts[i],r=>(s.fav.includes(r.id)?2.5:1)*(near.includes(r.id)?.15:1),rnd):null);
    const all=[...keepers.map(b=>BY[b.rid]),...mix].filter(Boolean);let c=0;const dup=k=>{const v=all.map(r=>r[k]).filter(Boolean);return v.length-new Set(v).size};
    c+=dup('id')*20+dup('main')*3+dup('base')*2+mix.filter(r=>r&&near.includes(r.id)).length*4;
    open.forEach((b,i)=>{if(mix[i])c+=Math.abs(NUT[mix[i].id].p*sizeFor(s.set,b.slot,mix[i].id)-slotTarget(s.set,b.slot))*.12});
    // Prefer a cook that fits in an evening.
    c+=Math.max(0,all.reduce((a,r)=>a+HANDS[r.id],0)-70)*.12;
    if(c<low){low=c;best=mix}}
   open.forEach((b,i)=>{b.rid=best[i]?.id||null;b.lock=false})}
  x.batches=B.map(({slot,i,rid,lock})=>({slot,i,rid,lock}))}
 return s}

// Keep a cook planned for every cook day in the next week.
export function topUp(s,now,rnd=Math.random){if(!s.ready)return s;
 s.meals=s.meals.filter(m=>m.st==='ready'||diff(m.eatenOn||m.date,now.date)<=21);s.sessions=s.sessions.filter(x=>x.status==='planned'||diff(x.date,now.date)<=21);
 s.dropped=s.dropped.filter(d=>d>=addDays(now.date,-1));for(const k in s.skips)if(k.slice(0,10)<addDays(now.date,-1))delete s.skips[k];
 const live=new Set(s.sessions.map(x=>x.id));for(const k in s.checks)if(!live.has(k.split('|')[0]))delete s.checks[k];
 for(let i=0;i<=7;i++){const d=addDays(now.date,i);if(!s.set.days.includes(dow(d))||s.dropped.includes(d)||s.sessions.some(x=>x.origin===d||x.date===d))continue;
  if(i===0&&now.min>mins(s.set.time)+90)continue;
  s.sessions.push({id:uid(s),origin:d,date:d,time:s.set.time,status:'planned',batches:[]})}
 return fill(s,rnd)}
export const missed=(s,now)=>planned(s).filter(x=>x.date<now.date);
export const nextCook=(s,now)=>planned(s).find(x=>x.date>=now.date);
export function replan(s,now,rnd){s.sessions=s.sessions.filter(x=>x.status!=='planned');s.cook=null;return topUp(s,now,rnd)}
export function shuffle(s,rnd,only){for(const x of planned(s))if(!only||x.id===only)x.batches=x.batches.filter(b=>b.lock);return fill(s,rnd)}
export function setRecipe(s,xid,slot,i,rid){const b=s.sessions.find(x=>x.id===xid).batches.find(b=>b.slot===slot&&b.i===i);b.rid=rid;b.lock=true;return s}
export function moveCook(s,xid,date,time,rnd){const x=s.sessions.find(x=>x.id===xid);if(planned(s).some(y=>y.id!==xid&&y.date===date))return false;x.date=date;if(time)x.time=time;fill(s,rnd);return true}
export function addCook(s,date,time,rnd){if(planned(s).some(y=>y.date===date))return null;const x={id:uid(s),origin:date,date,time,status:'planned',batches:[]};s.sessions.push(x);fill(s,rnd);return x}
export function dropCook(s,xid,rnd){const x=s.sessions.find(x=>x.id===xid);s.dropped.push(x.origin,x.date);s.sessions=s.sessions.filter(y=>y!==x);if(s.cook?.x===xid)s.cook=null;return fill(s,rnd)}
export function toggleSkip(s,date,slot,rnd){const k=date+slot;if(s.skips[k])delete s.skips[k];else s.skips[k]=1;return fill(s,rnd)}

// Cooking done: the planned portions become real ones in the fridge and freezer.
// day is when it was really cooked. Portions for days already gone count as eaten on their day.
export function finishCook(s,xid,day,now=day){const x=s.sessions.find(x=>x.id===xid),B=batchesOf(s,x),made=[];
 for(const b of B){if(!b.rid)continue;for(const d of b.dates){const n=diff(day,d),r=BY[b.rid],gone=d<now;made.push({id:uid(s),date:d,slot:b.slot,rid:b.rid,f:b.f,n:s.set.people,st:gone?'eaten':'ready',where:n>r.keep&&r.freeze?'freezer':'fridge',since:day,made:day,...(gone?{eatenOn:d}:{})})}s.cooked[b.rid]=(s.cooked[b.rid]||0)+1}
 x.status='cooked';x.date=day;x.batches=[];s.meals.push(...made);s.cook=null;return made}
// Last good day for a portion in the fridge, or null in the freezer.
export const useBy=m=>m.where==='freezer'?null:addDays(m.since,m.thawed?FRIDGE_DAYS:BY[m.rid].keep);
export function eat(s,id,today){const m=s.meals.find(m=>m.id===id);if(m.st==='eaten'){m.st='ready';delete m.eatenOn}else{m.st='eaten';m.eatenOn=today}return m}
export function store(s,id,where,today){const m=s.meals.find(m=>m.id===id);if(where==='fridge'&&m.where==='freezer'){m.since=today;m.thawed=true;delete m.held}if(where==='freezer')m.held=true;m.where=where;return m}
export const proteinOf=m=>NUT[m.rid].p*m.f;
export const eatenToday=(s,d)=>s.meals.filter(m=>m.st==='eaten'&&m.eatenOn===d).reduce((a,m)=>a+proteinOf(m),0);
export const toThaw=(s,today)=>s.meals.filter(m=>m.st==='ready'&&m.where==='freezer'&&!m.held&&diff(today,m.date)<=1);

// Everything on one day: real portions first, then what the plan will make.
export function dayMeals(s,date){const cov=coverage(s),plan=planned(s).flatMap(x=>batchesOf(s,x,cov).filter(b=>b.dates.includes(date)));
 return SLOTS.filter(sl=>s.set.meals.includes(sl.id)||s.meals.some(m=>m.date===date&&m.slot===sl.id&&m.st!=='binned')).map(sl=>{const m=s.meals.find(m=>m.date===date&&m.slot===sl.id&&m.st!=='binned');
  if(m)return{slot:sl.id,meal:m,rid:m.rid,f:m.f};if(s.skips[date+sl.id])return{slot:sl.id,skip:true};const b=plan.find(b=>b.slot===sl.id);return b?.rid?{slot:sl.id,plan:b,rid:b.rid,f:b.f}:{slot:sl.id,plan:b||null}})}

// Amounts
export const portions=(s,b)=>b.dates.length*s.set.people;
const half=(n,step)=>Math.max(step,Math.round(n/step)*step);
const frac=n=>{const w=Math.floor(n),h=n-w;return(w||'')+(h>=.5?'½':'')||'½'};
export function amount(id,g){const x=FOODS[id];if(x.pc){const n=half(g/x.pc,.5);return{q:frac(n),name:n<=1?x.one:x.many}}
 if(x.ml){const v=g/x.ml;return{q:(v<20?Math.max(1,Math.round(v)):half(v,5))+' ml',name:x.name}}
 return{q:g>=1000?+(g/1000).toFixed(2)+' kg':(g<20?Math.max(1,Math.round(g)):half(g,5))+' g',name:x.name}}
export const say=(id,g)=>{const a=amount(id,g);return a.q+' '+a.name.split(',')[0]};
const spice=(t,n)=>t.replace(/(\d+) (tsp|tbsp)/g,(_,q,u)=>{let v=q*n/4*(u==='tbsp'?3:1);const big=v>=3;v=half(big?v/3:v,v<1?.25:.5);const t=v===.25?'¼':v===.75?'¾':frac(v);return t+(big?' tbsp':' tsp')});
// Step text with the amounts for n portions of size f. {bread1} means one portion's worth.
export function stepText(r,t,n,f){return spice(t,n*f).replace(/\{n\} (small jar|container)s/g,(_,w)=>n+' '+w+(n===1?'':'s')).replace(/\{w:([a-z+]+):([\d.]+)\}/g,(_,i,m)=>Math.round(i.split('+').reduce((a,k)=>a+r.ing[k],0)*f*n*m/10)*10+' ml').replace(/\{(\w+)\}/g,(_,k)=>{if(k==='n')return n;const one=k.endsWith('1'),id=one?k.slice(0,-1):k;return'\u0002'+say(id,r.ing[id]*f*(one?1:n))+'\u0003'})}
export const plain=t=>t.replace(/[\u0002\u0003]/g,'');

export function groceries(s,xids){const g={},pantry={};for(const x of planned(s))if(xids.includes(x.id))for(const b of batchesOf(s,x)){if(!b.rid)continue;const r=BY[b.rid],n=portions(s,b)*b.f;
  for(const[i,a]of Object.entries(r.ing)){g[i]??={id:i,g:0,parts:{},use:[]};g[i].g+=a*n;g[i].parts[x.id]=(g[i].parts[x.id]||0)+a*n;if(!g[i].use.includes(r.name))g[i].use.push(r.name)}
  for(const p of r.pantry)pantry[p]=1}
 return{aisles:AISLES.map(a=>({name:a,items:Object.values(g).filter(i=>FOODS[i.id].aisle===a).sort((p,q)=>FOODS[p.id].name.localeCompare(FOODS[q.id].name))})).filter(a=>a.items.length),pantry:Object.keys(pantry).sort()}}
export const buy=i=>{const x=FOODS[i.id];if(x.can){const n=Math.ceil(i.g/x.can-.08);return{q:Math.max(1,n)+' × '+x.size,name:x.name.replace(/^canned /,'').replace(/, drained$/,'')}}if(x.pc){const n=Math.ceil(i.g/x.pc-.05);return{q:String(Math.max(1,n)),name:n<=1?x.one:x.many}}return amount(i.id,i.g)};

// One person cooks everything in one go. Hands-on steps never overlap. Hands-off time is used for the next dish.
const LIMIT={s:3,o:2},HEAT=/Heat the oven to (\d+) °C\. /;
export function schedule(list){const temps=[...new Set(list.flatMap(b=>BY[b.rid].steps.map(z=>z[4]).filter(x=>x[0]==='o')))];
 // The oven does everything at one temperature before it changes to the next. Take the quicker order.
 return temps.length<2?run(list,temps):[temps,temps.slice().reverse()].map(t=>run(list,t)).sort((a,b)=>a.total-b.total)[0]}
function run(list,temps){// list: [{rid,n,f,...}]
 const T=[],heat=[],step=(bi,text,a,w,res,pre)=>T.push({k:T.length,bi,rid:list[bi].rid,text,a,w,res,pre});
 list.forEach((b,bi)=>{const r=BY[b.rid],tail={};let gate=[];const speed=Math.min(1.7,Math.max(.75,.6+.1*b.n*b.f));
  const add=(tr,text,a,w,res)=>{const pre=tr==='*'?[...new Set([...gate,...Object.values(tail)])]:tail[tr]!=null?[tail[tr]]:gate,k=T.length,h=text.match(HEAT);if(h)heat.push({t:'o'+h[1],k});
   step(bi,text.replace(HEAT,''),a?Math.max(1,Math.round(a*speed)):0,w,res,[...pre]);if(tr==='*'){gate=[k];for(const t in tail)delete tail[t]}else tail[tr]=k};
  r.steps.forEach(z=>add(...z));add('*','BOX',Math.max(2,Math.ceil(b.n/2)),0,'')});
 const depth=k=>T[k].a+T[k].w+Math.max(0,...T[k].pre.map(depth));let before=[];
 for(const t of temps){const use=T.filter(x=>x.res===t).map(x=>x.k),first=heat.filter(h=>h.t===t).map(h=>T[h.k]).sort((a,b)=>Math.max(0,...a.pre.map(depth))-Math.max(0,...b.pre.map(depth)))[0],k=T.length;
  step(first.bi,'HEAT '+t.slice(1),1,12,t,[...new Set([...first.pre,...before])]);for(const u of use)T[u].pre.push(k);before=use}
 const after=T.map(()=>[]);T.forEach(t=>t.pre.forEach(p=>after[p].push(t.k)));const rank=[];const R=k=>rank[k]??=T[k].a+T[k].w+Math.max(0,...after[k].map(R));T.forEach(t=>R(t.k));
 const done=[],use=[];let free=0;const order=[];
 const fits=(t,at)=>{if(!t.res)return at;const to=t.a+t.w,ty=t.res[0];for(let x=at;;x++){const hit=use.filter(u=>u.ty===ty&&u.s<x+to&&u.e>x);if(ty==='o'&&hit.some(u=>u.res!==t.res)){x=Math.min(...hit.map(u=>u.e))-1;continue}
   let peak=0;for(const p of[x,...hit.map(u=>u.s).filter(v=>v>x)])peak=Math.max(peak,hit.filter(u=>u.s<=p&&u.e>p).length);if(peak<LIMIT[ty])return x;x=Math.min(...hit.map(u=>u.e))-1}};
 while(order.length<T.length){let best=null;for(const t of T){if(t.s!=null||t.pre.some(p=>done[p]==null))continue;const at=fits(t,Math.max(free,...t.pre.map(p=>done[p]),0));if(!best||at<best.at||(at===best.at&&rank[t.k]>rank[best.t.k]))best={t,at}}
  const{t,at}=best;t.s=at;t.e=at+t.a+t.w;done[t.k]=t.e;if(t.a)free=at+t.a;if(t.res)use.push({ty:t.res[0],res:t.res,s:at,e:t.e});order.push(t)}
 return{steps:order.map(t=>({k:t.k,bi:t.bi,rid:t.rid,text:t.text,a:t.a,w:t.w,res:t.res,pre:t.pre,s:t.s,e:t.e})),total:Math.max(0,...order.map(t=>t.e)),hands:order.reduce((a,t)=>a+t.a,0)}}
export function cookPlan(s,x){const B=batchesOf(s,x).filter(b=>b.rid).map(b=>({...b,n:portions(s,b)}));
 // The same recipe for two meals is cooked once.
 const L=[];for(const b of B){const o=L.find(o=>o.rid===b.rid&&o.f===b.f);if(o){o.n+=b.n;o.dates=[...o.dates,...b.dates]}else L.push(b)}
 return{list:L,...schedule(L)}}

// Backup files: only accept what this app could have written.
export function parse(text){let d;try{d=JSON.parse(text)}catch{throw Error('That file is not a Big Batch backup.')}
 if(d?.app!=='big-batch'||!d.state||d.state.v!==1)throw Error('That file is not a Big Batch backup.');
 const s=d.state,o=fresh(),D=/^\d{4}-\d\d-\d\d$/,T=/^([01]\d|2[0-3]):(00|30)$/,I=/^x\d+$/,ok=rid=>typeof rid==='string'&&Object.hasOwn(BY,rid),sl=x=>typeof x==='string'&&Object.hasOwn(SLOT,x),arr=x=>Array.isArray(x)?x:[];
 const t=s.set||{};o.set={target:Math.min(300,Math.max(60,Math.round(+t.target)||140)),people:Math.min(6,Math.max(1,Math.round(+t.people)||1)),days:[...new Set(arr(t.days).filter(x=>Number.isInteger(x)&&x>=0&&x<7))].sort(),time:T.test(t.time)?t.time:'17:00',meals:SLOTS.map(x=>x.id).filter(x=>arr(t.meals).includes(x)),avoid:AVOID.map(a=>a[0]).filter(a=>arr(t.avoid).includes(a)),diet:['all','pesc','veg'].includes(t.diet)?t.diet:'all'};
 if(!o.set.days.length)o.set.days=[0,3];if(!o.set.meals.length)o.set.meals=['l','d'];o.ready=!!s.ready;
 const F=x=>[.75,1,1.25,1.5,1.75,2].includes(x)?x:1;
 o.sessions=arr(s.sessions).filter(x=>x&&I.test(x.id)&&D.test(x.date)&&D.test(x.origin)&&T.test(x.time)&&['planned','cooked'].includes(x.status)).map(x=>({id:x.id,origin:x.origin,date:x.date,time:x.time,status:x.status,batches:arr(x.batches).filter(b=>b&&sl(b.slot)&&Number.isInteger(b.i)&&b.i>=0&&b.i<9).map(b=>({slot:b.slot,i:b.i,rid:ok(b.rid)?b.rid:null,lock:!!b.lock}))}));
 o.meals=arr(s.meals).filter(m=>m&&I.test(m.id)&&D.test(m.date)&&sl(m.slot)&&ok(m.rid)&&['ready','eaten','binned'].includes(m.st)&&D.test(m.since)).map(m=>({id:m.id,date:m.date,slot:m.slot,rid:m.rid,f:F(m.f),n:Math.min(6,Math.max(1,Math.round(+m.n)||1)),st:m.st,where:m.where==='freezer'?'freezer':'fridge',since:m.since,made:D.test(m.made)?m.made:m.since,...(m.thawed?{thawed:true}:{}),...(m.held?{held:true}:{}),...(m.st==='eaten'?{eatenOn:D.test(m.eatenOn)?m.eatenOn:m.date}:{})}));
 for(const k of Object.keys(s.skips||{}))if(D.test(k.slice(0,10))&&sl(k.slice(10)))o.skips[k]=1;
 o.dropped=arr(s.dropped).filter(x=>D.test(x));o.fav=arr(s.fav).filter(ok);o.no=arr(s.no).filter(ok);for(const[k,v]of Object.entries(s.cooked||{}))if(ok(k)&&v>0)o.cooked[k]=Math.floor(+v)||1;
 for(const[k,v]of Object.entries(s.checks||{}))if(/^x\d+\|[a-z]+$/.test(k)&&Object.hasOwn(FOODS,k.split('|')[1])&&+v>0)o.checks[k]=+v;
 o.n=Math.max(1,...[...o.sessions,...o.meals].map(x=>+x.id.slice(1)+1),Math.floor(+s.n)||1);return o}
