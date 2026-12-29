// All planning rules. No page code here, so the tests can run it on its own.
import{FOODS,AISLES}from'./foods.js';import{RECIPES}from'./recipes.js';
export const SLOTS=[{id:'b',name:'Breakfast',at:480,share:.23},{id:'l',name:'Lunch',at:750,share:.31},{id:'s',name:'Snack',at:930,share:.13},{id:'d',name:'Dinner',at:1110,share:.33}];
export const SLOT=Object.fromEntries(SLOTS.map(s=>[s.id,s]));
export const BY=Object.fromEntries(RECIPES.map(r=>[r.id,r]));
export const AVOID=[['dairy','Dairy'],['egg','Eggs'],['gluten','Gluten'],['nuts','Peanuts'],['soy','Soy'],['sesame','Sesame'],['fish','Fish'],['shellfish','Shellfish'],['beef','Beef']];
export const FRIDGE_DAYS=3,MAX_MEALS=4,DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export const DEFAULTS={days:[0,3],time:'17:00'};
export const ICONS=['fox','panda','tiger-face','koala','frog','penguin','octopus','unicorn','hedgehog','bear','cat-face','dog-face'];
export const GOALS=[['lose','Lose a little'],['keep','Maintain'],['gain','Build']],MIN_KCAL=1200,MAX_KCAL=5000;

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
// Each person has their own goal, foods to leave out and meals. Everyone shares the same dishes, so the plan follows all of them.
export const person=(id,icon='fox')=>({id,name:'',icon,goal:'keep',kcal:null,p:140,room:0,meals:['b','l','s','d'],avoid:[],diet:'all',like:[],no:[]});
export const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>(x%36).toString(36)).join('');
export const fresh=()=>({v:1,home:'',me:'p1',set:{...DEFAULTS},who:[person('p1')],ready:false,sessions:[],meals:[],skips:{},dropped:[],log:[],cooks:{},magnets:{},weeks:{},cooked:{},checks:{},cook:null,t:{}});
export function rules(s){const all=k=>SLOTS.map(x=>x.id).filter(m=>s.who.some(w=>w.meals.includes(m)));const d=s.who.map(w=>w.diet);return{...s.set,meals:all(),avoid:[...new Set(s.who.flatMap(w=>w.avoid))],diet:d.includes('veg')?'veg':d.includes('pesc')?'pesc':'all'}}
const share=(w,slot)=>w.meals.includes(slot)?SLOT[slot].share/w.meals.reduce((a,m)=>a+SLOT[m].share,0):0;
// Portion size for one person: by calories when they have a calorie goal, otherwise by protein. want is what this meal should bring.
const unit=w=>w.kcal?'kcal':'p';
export const wantFor=(w,slot)=>(w.kcal?w.kcal-w.room:w.p)*share(w,slot);
export const fitSize=(w,rid,want)=>{const st=BY[rid].whole?.5:.25;return Math.min(2.5,Math.max(.5,Math.round(want/NUT[rid][unit(w)]/st)*st))};
export const planned=s=>s.sessions.filter(x=>x.status==='planned').sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
const eats=(s,w,d,slot)=>w.meals.includes(slot)&&!s.skips[d+slot+w.id];
const nextCookDay=(set,d)=>{for(let i=1;i<=7;i++)if(set.days.includes(dow(addDays(d,i))))return addDays(d,i);return addDays(d,7)};

// Which meals each planned cook feeds: from an hour after it starts until an hour after the next one starts.
export function coverage(s){const P=planned(s),R=rules(s),taken=new Set(s.meals.filter(m=>m.st!=='binned').map(m=>m.date+m.slot+m.pid)),out={};
 P.forEach((x,i)=>{const end=P[i+1]?[P[i+1].date,mins(P[i+1].time)]:[nextCookDay(s.set,x.date),mins(s.set.time)],o={};
  for(const sl of SLOTS){if(!R.meals.includes(sl.id))continue;o[sl.id]=[];
   for(let d=x.date,k=0;k<=7&&d<=end[0];d=addDays(d,1),k++){
    if(d===x.date&&sl.at<mins(x.time)+60)continue;if(d===end[0]&&sl.at>=end[1]+60)continue;
    const who=s.who.filter(w=>eats(s,w,d,sl.id)&&!taken.has(d+sl.id+w.id)).map(w=>w.id);if(who.length)o[sl.id].push({d,who})}}
  out[x.id]=o});return out}
const chunks=a=>{const n=Math.ceil(a.length/MAX_MEALS),o=[];for(let i=0,k=0;i<n;i++){const t=Math.ceil((a.length-k)/(n-i));o.push(a.slice(k,k+t));k+=t}return o};
const place=(r,cookDate,d)=>diff(cookDate,d)<=r.keep?'fridge':r.freeze?'freezer':null;
export const canFeed=(rid,x,dates)=>dates.every(d=>place(BY[rid],x.date,d));

// Batches with their dates. Everything the screens show about future meals comes from here.
// parts = one entry for each portion, size = portion size per person. A size that rounds up makes the next meal a little smaller.
export function batchesOf(s,x,cov=coverage(s)){const carry={},B=SLOTS.flatMap(sl=>chunks(cov[x.id]?.[sl.id]||[]).map((c,i)=>{const b=x.batches.find(b=>b.slot===sl.id&&b.i===i);return{slot:sl.id,i,rid:b?.rid||null,lock:!!b?.lock,dates:c.map(e=>e.d),parts:c.flatMap(e=>e.who.map(pid=>({d:e.d,pid}))),size:{},want:{},x:x.id}}));
 for(const b of B){for(const w of s.who){if(!b.parts.some(p=>p.pid===w.id))continue;const k=w.id+b.i;b.want[w.id]=wantFor(w,b.slot)+(carry[k]||0);if(b.rid){const f=b.size[w.id]=fitSize(w,b.rid,b.want[w.id]),lim=w.kcal?300:25;carry[k]=Math.max(-lim,Math.min(lim,b.want[w.id]-f*NUT[b.rid][unit(w)]))}}
  b.n=b.parts.length;b.tot=b.parts.reduce((a,p)=>a+(b.size[p.pid]||1),0);b.f=b.tot/b.n}
 return B}

const pickFrom=(list,w,rnd)=>{let t=list.reduce((a,r)=>a+w(r),0)*rnd();for(const r of list)if((t-=w(r))<=0)return r;return list.at(-1)};
export const nope=(s,rid)=>s.who.some(w=>w.no.includes(rid)),likes=(s,rid)=>s.who.filter(w=>w.like.includes(rid)).length,match=(s,rid)=>s.who.length>1&&likes(s,rid)===s.who.length;
export function choices(s,x,slot,dates){const R=rules(s);return RECIPES.filter(r=>fitsSlot(r,slot)&&allowed(r,R)&&canFeed(r.id,x,dates))}
// A dish someone turned down is only used when nothing else fits.
const wanted=(s,L)=>{const a=L.filter(r=>!nope(s,r.id));return a.length?a:L};
// One day of a mix for one person: how far it lands from their goals.
export function dayFit(w,mix){let c=0,kc=0,p=0,sh=0;for(const[slot,rid]of mix){if(!w.meals.includes(slot)||!rid)continue;const want=wantFor(w,slot)+c,f=fitSize(w,rid,want);c=want-f*NUT[rid][unit(w)];kc+=f*NUT[rid].kcal;p+=f*NUT[rid].p;sh+=share(w,slot)}return{kcal:kc,p,share:sh}}
// Fill any batch that has no recipe, or no longer has a suitable one. Tries many mixes and keeps the best.
export function fill(s,rnd=Math.random){const cov=coverage(s);
 for(const x of planned(s)){const B=batchesOf(s,x,cov),keepers=B.filter(b=>b.rid&&(b.lock?choices(s,x,b.slot,b.dates):wanted(s,choices(s,x,b.slot,b.dates))).some(r=>r.id===b.rid)),open=B.filter(b=>!keepers.includes(b));
  if(open.length){const near=planned(s).filter(y=>y.id!==x.id&&Math.abs(diff(x.date,y.date))<=8).flatMap(y=>y.batches.map(b=>b.rid)).concat(s.meals.filter(m=>Math.abs(diff(m.date,x.date))<=8).map(m=>m.rid));
   const opts=open.map(b=>wanted(s,choices(s,x,b.slot,b.dates)));let best=null,low=1e9;
   for(let t=0;t<60;t++){const mix=open.map((b,i)=>opts[i].length?pickFrom(opts[i],r=>(match(s,r.id)?4:likes(s,r.id)?2:1)*(near.includes(r.id)?.15:1),rnd):null);
    const all=[...keepers.map(b=>BY[b.rid]),...mix].filter(Boolean);let c=0;const dup=k=>{const v=all.map(r=>r[k]).filter(Boolean);return v.length-new Set(v).size};
    c+=dup('id')*20+dup('main')*3+dup('base')*2+mix.filter(r=>r&&near.includes(r.id)).length*4;
    const at=(slot,i)=>{const L=B.filter(b=>b.slot===slot);const b=L[Math.min(i,L.length-1)];if(!b)return null;const k=open.indexOf(b);return k<0?b.rid:mix[k]?.id};
    for(let i=0;i<Math.max(...B.map(b=>b.i))+1;i++)for(const w of s.who){const d=dayFit(w,SLOTS.map(sl=>[sl.id,at(sl.id,i)]));if(!d.share)continue;c+=Math.max(0,1-d.p/(w.p*d.share)-.02)*60;if(w.kcal)c+=Math.abs(1-d.kcal/((w.kcal-w.room)*d.share))*20}
    // Prefer a cook that fits in an evening.
    c+=Math.max(0,all.reduce((a,r)=>a+HANDS[r.id],0)-70)*.12;
    if(c<low){low=c;best=mix}}
   open.forEach((b,i)=>{b.rid=best[i]?.id||null;b.lock=false})}
  x.batches=B.map(({slot,i,rid,lock})=>({slot,i,rid,lock}))}
 return s}

// Keep a cook planned for every cook day in the next week.
export function topUp(s,now,rnd=Math.random){if(!s.ready)return s;
 s.meals=s.meals.filter(m=>m.st==='ready'||diff(m.eatenOn||m.date,now.date)<=21);s.sessions=s.sessions.filter(x=>x.status==='planned'||diff(x.date,now.date)<=21);
 s.log=s.log.filter(l=>diff(l.date,now.date)<=21);
 s.dropped=s.dropped.filter(d=>d>=addDays(now.date,-1));for(const k in s.skips)if(k.slice(0,10)<addDays(now.date,-1))delete s.skips[k];
 const live=new Set(s.sessions.map(x=>x.id));for(const k in s.checks)if(!live.has(k.split('|')[0]))delete s.checks[k];
 for(let i=0;i<=7;i++){const d=addDays(now.date,i);if(!s.set.days.includes(dow(d))||s.dropped.includes(d)||s.sessions.some(x=>x.origin===d||x.date===d))continue;
  if(i===0&&now.min>mins(s.set.time)+90)continue;
  s.sessions.push({id:'s'+d,origin:d,date:d,time:s.set.time,status:'planned',batches:[]})}
 return fill(s,rnd)}
export const missed=(s,now)=>planned(s).filter(x=>x.date<now.date);
export const nextCook=(s,now)=>planned(s).find(x=>x.date>=now.date);
export function replan(s,now,rnd){s.sessions=s.sessions.filter(x=>x.status!=='planned');s.cook=null;return topUp(s,now,rnd)}
export function shuffle(s,rnd,only){for(const x of planned(s))if(!only||x.id===only)x.batches=x.batches.filter(b=>b.lock);return fill(s,rnd)}
export function setRecipe(s,xid,slot,i,rid){const b=s.sessions.find(x=>x.id===xid).batches.find(b=>b.slot===slot&&b.i===i);b.rid=rid;b.lock=true;return s}
export function moveCook(s,xid,date,time,rnd){const x=s.sessions.find(x=>x.id===xid);if(planned(s).some(y=>y.id!==xid&&y.date===date))return false;x.date=date;if(time)x.time=time;fill(s,rnd);return true}
export function addCook(s,date,time,rnd){if(planned(s).some(y=>y.date===date))return null;const x={id:'a'+rid(),origin:date,date,time,status:'planned',batches:[]};s.sessions.push(x);fill(s,rnd);return x}
export function dropCook(s,xid,rnd){const x=s.sessions.find(x=>x.id===xid);s.dropped=[...new Set([...s.dropped,x.origin,x.date])];s.sessions=s.sessions.filter(y=>y!==x);if(s.cook?.x===xid)s.cook=null;return fill(s,rnd)}
export function toggleSkip(s,date,slot,pid,rnd){const k=date+slot+pid;if(s.skips[k])delete s.skips[k];else s.skips[k]=1;return fill(s,rnd)}

// Cooking done: the planned portions become real ones in the fridge and freezer.
// day is when it was really cooked. Portions for days already gone count as eaten on their day.
export function finishCook(s,xid,day,now=day){const x=s.sessions.find(x=>x.id===xid),B=batchesOf(s,x),made=[];
 for(const b of B){if(!b.rid)continue;for(const{d,pid}of b.parts){const n=diff(day,d),r=BY[b.rid],gone=d<now;made.push({id:[xid,d,b.slot,pid].join('.'),pid,date:d,slot:b.slot,rid:b.rid,f:b.size[pid],st:gone?'eaten':'ready',where:n>r.keep&&r.freeze?'freezer':'fridge',since:day,made:day,...(gone?{eatenOn:d}:{})})}}
 if(made.length)s.cooks[xid]={d:day,rids:[...new Set(made.map(m=>m.rid))],ok:day===x.date?1:0};
 x.status='cooked';x.date=day;x.batches=[];const ids=new Set(made.map(m=>m.id));s.meals=s.meals.filter(m=>!ids.has(m.id)).concat(made);s.cook=null;return made}
export function cookedCounts(s){const o={...s.cooked};for(const c of Object.values(s.cooks))for(const r of c.rids)o[r]=(o[r]||0)+1;return o}
// Last good day for a portion in the fridge, or null in the freezer.
export const useBy=m=>m.where==='freezer'?null:addDays(m.since,m.thawed?FRIDGE_DAYS:BY[m.rid].keep);
export function eat(s,id,today){const m=s.meals.find(m=>m.id===id);if(m.st==='eaten'){m.st='ready';delete m.eatenOn}else{m.st='eaten';m.eatenOn=today}return m}
export function store(s,id,where,today){const m=s.meals.find(m=>m.id===id);if(where==='fridge'&&m.where==='freezer'){m.since=today;m.thawed=true;delete m.held}if(where==='freezer')m.held=true;m.where=where;return m}
export const of=(rid,f)=>({kcal:NUT[rid].kcal*f,p:NUT[rid].p*f});
export function eaten(s,pid,d){const o={kcal:0,p:0},add=x=>{o.kcal+=x.kcal;o.p+=x.p};for(const m of s.meals)if(m.pid===pid&&m.st==='eaten'&&m.eatenOn===d)add(of(m.rid,m.f));for(const l of s.log)if(l.pid===pid&&l.date===d)add(l);return o}
// Goals are met by eating enough, never by eating less: too little is outside the zone as well.
export const hitProtein=(s,w,d)=>eaten(s,w.id,d).p>=w.p*.95;
export const inZone=(s,w,d)=>!!w.kcal&&Math.abs(eaten(s,w.id,d).kcal/w.kcal-1)<=.1;
// Mifflin-St Jeor resting energy times activity. Losing is a gentle 15% below, and never below resting energy.
export function estimate({sex,age,cm,kg,act,goal}){const rest=10*kg+6.25*cm-5*age+(sex==='m'?5:-161),keep=rest*act,thin=kg/(cm/100)**2<18.5;
 const k=goal==='lose'&&!thin?Math.max(rest,keep*.85):goal==='gain'?keep*1.08:keep;return{kcal:Math.max(MIN_KCAL,Math.min(MAX_KCAL,Math.round(k/50)*50)),p:Math.max(50,Math.min(300,Math.round(kg*1.6/5)*5)),keep:Math.round(keep/50)*50,thin:thin&&goal==='lose'}}
export const toThaw=(s,today)=>s.meals.filter(m=>m.st==='ready'&&m.where==='freezer'&&!m.held&&diff(today,m.date)<=1);

// Everything on one day: real portions first, then what the plan will make.
export function dayMeals(s,date){const cov=coverage(s),plan=planned(s).flatMap(x=>batchesOf(s,x,cov).filter(b=>b.dates.includes(date))),out=[];
 for(const sl of SLOTS)for(const w of s.who){const m=s.meals.find(m=>m.date===date&&m.slot===sl.id&&m.pid===w.id&&m.st!=='binned'),o={slot:sl.id,pid:w.id};
  if(m){out.push({...o,meal:m,rid:m.rid,f:m.f});continue}if(!w.meals.includes(sl.id))continue;if(s.skips[date+sl.id+w.id]){out.push({...o,skip:true});continue}
  const b=plan.find(b=>b.slot===sl.id&&b.parts.some(p=>p.d===date&&p.pid===w.id));out.push({...o,plan:b||null,rid:b?.rid||null,f:b?.size[w.id]||1})}
 return out}

// Amounts
const half=(n,step)=>Math.max(step,Math.round(n/step)*step);
const frac=n=>{const w=Math.floor(n),h=n-w;return(w||'')+(h>=.5?'½':'')||'½'};
export function amount(id,g){const x=FOODS[id];if(x.pc){const n=half(g/x.pc,.5);return{q:frac(n),name:n<=1?x.one:x.many}}
 if(x.ml){const v=g/x.ml;return{q:(v<20?Math.max(1,Math.round(v)):half(v,5))+' ml',name:x.name}}
 return{q:g>=1000?+(g/1000).toFixed(2)+' kg':(g<20?Math.max(1,Math.round(g)):half(g,5))+' g',name:x.name}}
export const say=(id,g)=>{const a=amount(id,g);return a.q+' '+a.name.split(',')[0]};
const spice=(t,n)=>t.replace(/(\d+) (tsp|tbsp)/g,(_,q,u)=>{let v=q*n/4*(u==='tbsp'?3:1);const big=v>=3;v=half(big?v/3:v,v<1?.25:.5);const t=v===.25?'¼':v===.75?'¾':frac(v);return t+(big?' tbsp':' tsp')});
// Step text with the amounts for n portions of size f. {bread1} means one portion's worth.
export function stepText(r,t,n,f){return spice(t,n*f).replace(/\{n\} (small jar|container)s/g,(_,w)=>n+' '+w+(n===1?'':'s')).replace(/\{c:(\d+)\}/g,(_,c)=>Math.max(1,Math.round(c*n*f))).replace(/\{w:([a-z+]+):([\d.]+)\}/g,(_,i,m)=>Math.round(i.split('+').reduce((a,k)=>a+r.ing[k],0)*f*n*m/10)*10+' ml').replace(/\{(\w+)\}/g,(_,k)=>{if(k==='n')return n;const one=k.endsWith('1'),id=one?k.slice(0,-1):k;return'\u0002'+say(id,r.ing[id]*f*(one?1:n))+'\u0003'})}
export const plain=t=>t.replace(/[\u0002\u0003]/g,'');

export function groceries(s,xids){const g={},pantry={};for(const x of planned(s))if(xids.includes(x.id))for(const b of batchesOf(s,x)){if(!b.rid)continue;const r=BY[b.rid],n=b.tot;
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
export function cookPlan(s,x){const B=batchesOf(s,x).filter(b=>b.rid);
 // The same recipe for two meals is cooked once.
 const L=[];for(const b of B){const o=L.find(o=>o.rid===b.rid);const parts=b.parts.map(p=>({...p,slot:b.slot,f:b.size[p.pid]}));if(o)o.parts.push(...parts);else L.push({rid:b.rid,slot:b.slot,x:x.id,parts})}
 for(const b of L){b.n=b.parts.length;b.tot=b.parts.reduce((a,p)=>a+p.f,0);b.f=b.tot/b.n}
 return{list:L,...schedule(L)}}

// Backup files: only accept what this app could have written.
export function parse(text){let d;try{d=JSON.parse(text)}catch{throw Error('That file is not a Big Batch backup.')}
 if(d?.app!=='big-batch'||!d.state||d.state.v!==1)throw Error('That file is not a Big Batch backup.');
 const s=d.state,o=fresh(),D=/^\d{4}-\d\d-\d\d$/,T=/^([01]\d|2[0-3]):(00|30)$/,I=/^[a-z0-9][a-z0-9.-]{0,39}$/,Q=/^p[a-z0-9]{1,8}$/,ok=x=>typeof x==='string'&&Object.hasOwn(BY,x),sl=x=>typeof x==='string'&&Object.hasOwn(SLOT,x),arr=x=>Array.isArray(x)?x:[],obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?Object.entries(x):[],num=(x,lo,hi,z)=>Number.isFinite(+x)&&x!==null&&x!==''?Math.min(hi,Math.max(lo,Math.round(+x))):z,txt=(x,n)=>typeof x==='string'?[...x.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g,' ').trim()].slice(0,n).join(''):'',day=x=>D.test(x)&&!Number.isNaN(ms(x));
 const t=s.set||{};o.set={days:[...new Set(arr(t.days).filter(x=>Number.isInteger(x)&&x>=0&&x<7))].sort(),time:T.test(t.time)?t.time:'17:00'};if(!o.set.days.length)o.set.days=[0,3];
 // Before there were people, one set of goals was shared by a number of eaters.
 const old=!Array.isArray(s.who),W=old?Array.from({length:num(t.people,1,6,1)},(_,i)=>({...t,id:'p'+(i+1),icon:ICONS[i],p:t.target,like:i?[]:s.fav,no:i?[]:s.no})):s.who;
 o.who=W.filter(w=>w&&Q.test(w.id)).slice(0,6).map((w,i)=>{const x={...person(w.id),name:txt(w.name,20),icon:ICONS.includes(w.icon)?w.icon:ICONS[i],goal:GOALS.some(g=>g[0]===w.goal)?w.goal:'keep',kcal:w.kcal?num(w.kcal,MIN_KCAL,MAX_KCAL,null):null,p:num(w.p,50,300,140),room:num(w.room,0,600,0),meals:SLOTS.map(x=>x.id).filter(x=>arr(w.meals).includes(x)),avoid:AVOID.map(a=>a[0]).filter(a=>arr(w.avoid).includes(a)),diet:['all','pesc','veg'].includes(w.diet)?w.diet:'all',like:[...new Set(arr(w.like).filter(ok))],no:[...new Set(arr(w.no).filter(ok))]};if(!x.meals.length)x.meals=['l','d'];return x}).filter((w,i,a)=>a.findIndex(y=>y.id===w.id)===i);
 if(!o.who.length)o.who=[person('p1')];const has=x=>o.who.some(w=>w.id===x);
 o.me=has(s.me)?s.me:o.who[0].id;o.home=/^[a-z0-9]{0,40}$/.test(s.home)?s.home:'';o.ready=!!s.ready;
 const F=x=>Number.isInteger(x*4)&&x>=.5&&x<=2.5?+x:1;
 o.sessions=arr(s.sessions).filter(x=>x&&I.test(x.id)&&day(x.date)&&day(x.origin)&&T.test(x.time)&&['planned','cooked'].includes(x.status)).map(x=>({id:x.id,origin:x.origin,date:x.date,time:x.time,status:x.status,batches:arr(x.batches).filter(b=>b&&sl(b.slot)&&Number.isInteger(b.i)&&b.i>=0&&b.i<9).map(b=>({slot:b.slot,i:b.i,rid:ok(b.rid)?b.rid:null,lock:!!b.lock}))}));
 o.meals=arr(s.meals).filter(m=>m&&I.test(m.id)&&day(m.date)&&sl(m.slot)&&ok(m.rid)&&['ready','eaten','binned'].includes(m.st)&&day(m.since)).flatMap(m=>(old?o.who.slice(0,num(m.n,1,6,1)).map(w=>[w.id,m.id+(w.id==='p1'?'':'.'+w.id)]):has(m.pid)?[[m.pid,m.id]]:[]).map(([pid,id])=>({id,pid,date:m.date,slot:m.slot,rid:m.rid,f:F(m.f),st:m.st,where:m.where==='freezer'?'freezer':'fridge',since:m.since,made:day(m.made)?m.made:m.since,...(m.thawed?{thawed:true}:{}),...(m.held?{held:true}:{}),...(m.st==='eaten'?{eatenOn:day(m.eatenOn)?m.eatenOn:m.date}:{})})));
 for(const[k]of obj(s.skips)){const d=k.slice(0,10),x=k.slice(10,11),p=k.slice(11);if(!day(d)||!sl(x))continue;if(p){if(has(p))o.skips[k]=1}else for(const w of o.who)o.skips[k+w.id]=1}
 o.dropped=arr(s.dropped).filter(day);
 o.log=arr(s.log).filter(l=>l&&I.test(l.id)&&has(l.pid)&&day(l.date)).map(l=>({id:l.id,pid:l.pid,date:l.date,name:txt(l.name,40),kcal:num(l.kcal,0,5000,0),p:num(l.p,0,300,0)}));
 for(const[k,v]of obj(s.cooks))if(I.test(k)&&v&&day(v.d))o.cooks[k]={d:v.d,rids:arr(v.rids).filter(ok),ok:v.ok?1:0};
 for(const[k,v]of obj(s.magnets))if(/^[a-z0-9]{1,16}$/.test(k)&&day(v))o.magnets[k]=v;
 for(const[k]of obj(s.weeks))if(day(k))o.weeks[k]=1;
 for(const[k,v]of obj(s.cooked))if(ok(k)&&v>0)o.cooked[k]=Math.floor(+v)||1;
 for(const[k,v]of obj(s.checks)){const[x,i]=k.split('|');if(I.test(x)&&typeof i==='string'&&Object.hasOwn(FOODS,i)&&+v>0)o.checks[k]=+v}
 for(const[k,v]of obj(s.t))if(k.length<80&&Number.isFinite(v)&&v>=0)o.t[k]=v;
 return o}
