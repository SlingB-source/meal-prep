import{SPRITE}from'./icons.js';import{FOODS}from'./foods.js';import{RECIPES}from'./recipes.js';import*as P from'./plan.js';
const $=s=>document.querySelector(s),KEY='big-batch',BY=P.BY,NUT=P.NUT;
$('#sprite').innerHTML=`<svg width="0" height="0" style="position:absolute">${SPRITE}</svg>`;
const ic=(n,l)=>`<svg class="ic" ${l?`role="img" aria-label="${l}"`:'aria-hidden="true"'}><use href="#i-${n}"/></svg>`;
const g=n=>Math.round(n)+' g',plural=(n,w)=>n+' '+w+(n===1?'':'s'),cap=s=>s[0].toUpperCase()+s.slice(1);
const now=()=>P.nowOf(new Date()),today=()=>now().date;
const dur=m=>{m=Math.max(1,Math.round(m));const h=Math.floor(m/60),r=m%60;return(h?h+' h ':'')+(r||!h?r+' min':'').trim()};
const dayName=d=>{const n=P.diff(today(),d);return n===0?'today':n===1?'tomorrow':n===-1?'yesterday':P.DAYS[P.dow(d)]};
const short=d=>P.DAYS[P.dow(d)].slice(0,3);
const when=d=>Math.abs(P.diff(today(),d))>6?short(d)+', '+d:dayName(d);

// Storage
let S=P.fresh(),tab='today',saveOk=true;
function clean(raw){const s=P.parse(raw),c=JSON.parse(raw).state.cook;if(c&&s.sessions.some(x=>x.id===c.x&&x.status==='planned')){const N=o=>Object.fromEntries(Object.entries(o||{}).filter(([k,v])=>/^\d+$/.test(k)&&Number.isFinite(+v)).map(([k,v])=>[k,+v]));s.cook={x:c.x,done:N(c.done),ends:N(c.ends),ack:N(c.ack)}}
 s.nudge=!!JSON.parse(raw).state.nudge;return s}
const pack=()=>JSON.stringify({app:'big-batch',savedOn:today(),state:S});
function load(){const raw=localStorage.getItem(KEY);if(!raw)return;try{S=clean(raw)}catch{localStorage.setItem(KEY+'-damaged',raw)}}
function save(){if(!$('#toast').lastElementChild.hidden)$('#toast').hidden=true;try{localStorage.setItem(KEY,pack());saveOk=true}catch{if(saveOk)toast('Your phone would not save that. Free up some space.');saveOk=false}}
function commit(msg,undo){const old=undo;save();render();if(msg)toast(msg,old&&(()=>{S=clean(old);save();render()}))}
const snap=()=>pack();

let tt;function toast(m,undo){const t=$('#toast');t.hidden=false;t.firstElementChild.textContent=m;const b=t.lastElementChild;b.hidden=!undo;b.onclick=()=>{t.hidden=true;undo()};clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,undo?7000:3500);
 const host=$('#cook').open?$('#cook'):$('#sheet').open?$('#sheet'):document.body;if(t.parentNode!==host)host.append(t)}

// Sheets
let sheetView=null;function sheet(view,label){sheetView=view;const d=$('#sheet');d.setAttribute('aria-label',label);d.innerHTML=`<div class="in">${view()}</div>`;if(!d.open){d.tabIndex=-1;d.showModal();d.focus()}d.scrollTop=0}
const resheet=()=>{if(sheetView&&$('#sheet').open){const d=$('#sheet'),t=d.scrollTop;keepFocus(()=>d.innerHTML=`<div class="in">${sheetView()}</div>`);d.scrollTop=t}};
const shut=()=>$('#sheet').open&&$('#sheet').close();
$('#sheet').addEventListener('close',()=>{sheetView=null;document.body.append($('#toast'))});
$('#sheet').addEventListener('click',e=>{if(e.target===e.currentTarget)shut()});
const head=(t,icon)=>`<div class="head">${icon?ic(icon):''}<h2 class="grow">${t}</h2><button type="button" class="x" data-do="shut" aria-label="Close">×</button></div>`;
function keepFocus(f){const a=document.activeElement,k=a?.dataset?.do?`[data-do="${a.dataset.do}"]`+(a.dataset.a!=null?`[data-a="${a.dataset.a}"]`:''):null;f();if(k&&document.activeElement===document.body)(document.querySelector('dialog[open] '+k)||document.querySelector(k))?.focus({preventScroll:true})}

// Shared bits
const btn=(d,a,t,c='',x='')=>`<button type="button" class="${c}" data-do="${d}" data-a="${a}" ${x}>${t}</button>`;
const dishRow=list=>`<div class="dishes">${list.map(b=>`<span class="s${b.slot}">${ic(BY[b.rid].icon,BY[b.rid].name)}</span>`).join('')}</div>`;
const prot=(rid,f=1)=>g(NUT[rid].p*f);
const cookInfo=x=>P.cookPlan(S,x);

// Today
function hero(){const n=now();if(S.cook){return`<div class="sec"><h1>The stove is on.</h1><div class="card"><p>You are part way through a cook.</p><button type="button" class="go" data-do="resume">Back to cooking</button></div></div>`}
 const late=P.missed(S,n)[0];if(late){const busy=P.planned(S).some(x=>x.date===n.date);return`<div class="sec"><h1>${cap(when(late.date))}’s cook slipped by.</h1><div class="card"><p>It happens. ${busy?'You already have a cook today, so you can let this one go.':'Cook it today instead, or let it go and pick up at the next one.'}</p><div class="acts">${busy?'':btn('cooktoday',late.id,'Cook it today','go')}${btn('drop',late.id,'Let it go')}</div>${btn('askcooked',late.id,'I already cooked it','quiet')}</div></div>`}
 const x=P.nextCook(S,n);if(!x)return`<div class="sec"><h1>Nothing on the stove.</h1><div class="card"><p>No cook is planned this week.</p>${btn('addcook','','Plan a cook','go')}</div></div>`;
 const c=cookInfo(x),is=x.date===n.date,left=P.mins(x.time)-n.min,end=P.clock(P.mins(x.time)+c.total);
 const t=is?(left>0?`Cook today at ${x.time}.`:'Time to cook!'):`Next cook: ${dayName(x.date)} at ${x.time}.`;
 const sub=is&&left>0?`Starts in ${dur(left)}. Done around ${end}.`:is?`It takes about ${dur(c.total)}. Start now, done around ${P.clock(n.min+c.total)}.`:`Done around ${end}. That is ${dur(c.total)} for ${plural(c.list.reduce((a,b)=>a+b.n,0),'portion')}.`;
 return`<div class="sec"><h1>${t}</h1><div class="card">${c.list.length?`${dishRow(c.list)}<p>${sub}</p><div class="acts">${btn('overview',x.id,is?'Start cooking':'See the cook',is?'go':'')}${btn('tab','shop','Groceries')}</div>${!is&&!P.planned(S).some(y=>y.date===n.date)?btn('sooner','','Rather cook today?','quiet'):''}`:`<p>Nothing to cook that day. ${P.SLOTS.some(s=>S.set.meals.includes(s.id))?'Everything is covered or skipped.':''}</p>${btn('tab','plan','Open the plan')}`}</div></div>`}
function protein(){const ate=P.eatenToday(S,today()),D=P.dayMeals(S,today()).filter(m=>m.rid&&!(m.meal?.st==='eaten')),plan=D.reduce((a,m)=>a+NUT[m.rid].p*m.f,0),T=S.set.target,w=v=>Math.min(100,v/T*100);
 const msg=ate>=T?'Target smashed.':ate>0?`${g(T-ate)} to go.`:'Tick off a meal to start filling the bar.';
 return`<div class="card"><div class="row wrapx"><p><span class="num">${Math.round(ate)}</span> of ${T} g protein</p>${ate>=T?`<span class="push" style="font-size:34px">${ic('flexed-biceps')}</span>`:''}</div><div class="meter" role="meter" aria-label="Protein eaten today" aria-valuemin="0" aria-valuemax="${T}" aria-valuenow="${Math.min(T,Math.round(ate))}"><i class="plan" style="width:${w(ate+plan)}%"></i><i style="width:${w(ate)}%"></i></div><p class="soft small">${msg}${S.set.people>1?' Counted for one person.':''}</p></div>`}
function mealRow(m,date){const sl=P.SLOT[m.slot];if(!m.rid)return`<li><span class="tile"></span><div><p class="soft small">${sl.name}</p><h3>${m.skip?'Eating out or skipping':'Nothing fits your filters'}</h3></div>${m.skip?btn('skip',date+'|'+m.slot,'Undo'):''}</li>`;
 const r=BY[m.rid],e=m.meal?.st==='eaten',when=m.meal?(e?'':m.meal.where==='freezer'?', in the freezer':''):', not cooked yet';
 return`<li><span class="tile s${m.slot}">${ic(r.icon)}</span><button type="button" class="name" data-do="recipe" data-a="${r.id}"><span class="soft small">${sl.name}${when}</span><h3>${r.name}</h3><span class="p small">${prot(r.id,m.f)} protein</span></button>${m.meal&&!e&&m.meal.where==='fridge'&&P.useBy(m.meal)<today()?btn('box',[m.meal.rid,m.meal.where,m.meal.since,m.meal.f,m.meal.n].join('|'),'Check',''):m.meal?btn('eat',m.meal.id,e?'Eaten':'Eat','eatb',`aria-pressed="${e}" aria-label="${e?'Eaten':'Eat'}: ${r.name}"`):date>=today()?btn('skip',date+'|'+m.slot,'Skip','',`aria-label="Skip ${sl.name.toLowerCase()}"`):''}</li>`}
function menu(date){const M=P.dayMeals(S,date),A=M.filter(m=>m.rid||m.skip||m.plan),none=M.filter(m=>!A.includes(m)).map(m=>P.SLOT[m.slot].name.toLowerCase());
 return`<div class="card">${A.length?`<ul class="meals">${A.map(m=>mealRow(m,date)).join('')}</ul>`:''}${none.length?`<p class="soft small">${A.length?`Nothing prepped for ${none.join(' or ')}.`:'Nothing prepped for this day.'}</p>`:''}</div>`}
function stock(){const G={};for(const m of S.meals)if(m.st==='ready'){const k=[m.rid,m.where,m.since,m.f,m.n].join('|');(G[k]??=[]).push(m)}return Object.entries(G).map(([k,v])=>({k,v,m:v[0],by:P.useBy(v[0])})).sort((a,b)=>(a.by||'9')<(b.by||'9')?-1:1)}
function box(o){const n=o.by?P.diff(today(),o.by):0,late=o.by&&n<0;return`<button type="button" class="box" data-do="box" data-a="${o.k}"><span>${BY[o.m.rid].name}</span><div class="tub" style="--c:var(--${o.m.slot})">${ic(BY[o.m.rid].icon)}<b>${o.v.reduce((a,m)=>a+m.n,0)}</b></div><small class="${late||(o.by&&n===0)?'late':''}">${o.by?(late?'Past its best':'Eat by '+(n<2?dayName(o.by):short(o.by))):'Frozen'}</small></button>`}
function fridge(){const A=stock(),f=A.filter(o=>o.m.where==='fridge'),z=A.filter(o=>o.m.where==='freezer');
 return`<section class="sec"><h2>In your fridge</h2><div class="fridge"><div class="inside">${f.length?`<div class="shelf">${f.map(box).join('')}</div>`:`<p style="padding:26px 12px 40px;text-align:center">Just a light bulb and some mustard. Your next cook fixes that.</p>`}</div>${z.length?`<div class="frost"><h3 class="row">${ic('snowflake')} Freezer</h3><div class="shelf">${z.map(box).join('')}</div></div>`:''}</div></section>`}
function vToday(){const t=P.toThaw(S,today()).filter(m=>m.where==='freezer'),names=[...new Set(t.map(m=>BY[m.rid].name))];
 return`${hero()}${t.length?`<div class="note cold"><p><b>Move to the fridge ${t.some(m=>m.date<=today())?'now':'tonight'}:</b> ${names.join(', ')}. It needs a night to thaw.</p>${btn('thaw','','Moved it')}</div>`:''}${!S.nudge?`<div class="note"><p><b>Want a nudge on cook days?</b> Put them in your calendar once and your phone reminds you every week.</p><div class="acts">${btn('remind','','Set reminders')}${btn('nonudge','','No thanks','quiet')}</div></div>`:''}
 ${protein()}<section class="sec"><h2>On the menu today</h2>${menu(today())}</section>${fridge()}`}

// Plan
function vPlan(){const t=today(),D=Array.from({length:7},(_,i)=>P.addDays(t,i)),pots=new Set(P.planned(S).map(x=>x.date));
 const bars=D.map(d=>{const M=P.dayMeals(S,d).filter(m=>m.rid),sum=M.reduce((a,m)=>a+NUT[m.rid].p*m.f,0);return`<button type="button" class="day ${d===t?'now':''}" data-do="day" data-a="${d}" aria-label="${cap(when(d))}: ${Math.round(sum)} grams of protein planned${pots.has(d)?', cook day':''}"><span class="pot">${pots.has(d)?ic('cook'):''}</span><span class="bar">${M.map(m=>`<i style="height:${NUT[m.rid].p*m.f/Math.max(S.set.target*1.1,sum)*100}%;background:var(--${m.slot})"></i>`).join('')}</span><span>${short(d)}</span><span class="soft small">${Math.round(sum)}</span></button>`}).join('');
 return`<div class="row"><h1 class="grow">Your week</h1>${btn('shuffle','',`<span class="row" style="gap:6px"><span style="font-size:22px">${ic('game-die')}</span>Shuffle</span>`,'go',S.cook?'disabled':'')}</div>
 <div class="card"><p class="soft small">Protein planned each day, in grams. Tap a day to change it.</p><div class="days">${bars}</div></div>
 ${P.planned(S).map(x=>{const B=P.batchesOf(S,x).filter(b=>b.dates.length),c=cookInfo(x),mine=S.cook?.x===x.id,late=x.date<t;return`<section class="card" data-cook="${x.id}"><div class="row"><div class="grow"><h2>${late?'Missed: ':''}${cap(when(x.date))}, ${x.time}</h2><p class="soft small">${mine?'Cooking now':`${dur(c.total)}, done around ${P.clock(P.mins(x.time)+c.total)}`}</p></div>${mine?btn('resume','','Resume'):btn('move',x.id,'Move','',`aria-label="Move the cook on ${when(x.date)}"`)}</div>
 <ul class="lines">${B.map(b=>{const a=[x.id,b.slot,b.i].join('|'),ds=b.dates.map(d=>short(d)).join(', ');return`<li><span class="tile s${b.slot}">${b.rid?ic(BY[b.rid].icon):''}</span>${b.rid?`<button type="button" class="name" data-do="recipe" data-a="${b.rid}"><span class="soft small">${P.SLOT[b.slot].name}: ${ds}</span><h3>${BY[b.rid].name}</h3><span class="p small">${plural(P.portions(S,b),'portion')}, ${prot(b.rid,b.f)} protein each</span></button>`:`<div><span class="soft small">${P.SLOT[b.slot].name}: ${ds}</span><h3>Nothing fits your filters</h3></div>`}${mine?'':btn('swap',a,b.rid?'Swap':'Pick','mini',`aria-label="Swap ${P.SLOT[b.slot].name.toLowerCase()}${b.rid?': '+BY[b.rid].name:''}"`)}</li>`}).join('')||'<li><span class="tile"></span><p>Nothing to cook here.</p></li>'}</ul>
 ${mine?'':btn('overview',x.id,'See the cook')}</section>`}).join('')}
 ${btn('addcook','','Add another cook')}`}
const dayView=d=>()=>`${head(cap(when(d)))}${menu(d)}<p class="soft small">Skipping a meal takes it out of the plan and the groceries.</p>`;
const swapView=a=>()=>{const[xid,slot,i]=a.split('|'),x=S.sessions.find(x=>x.id===xid),b=P.batchesOf(S,x).find(b=>b.slot===slot&&b.i===+i);if(!b)return head('That meal is gone');const L=P.choices(S,x,slot,b.dates).sort((p,q)=>S.fav.includes(q.id)-S.fav.includes(p.id)||NUT[q.id].p*P.sizeFor(S.set,slot,q.id)-NUT[p.id].p*P.sizeFor(S.set,slot,p.id));
 const why=b.dates.some(d=>P.diff(x.date,d)>P.FRIDGE_DAYS);return`${head('Swap '+P.SLOT[slot].name.toLowerCase())}${why?'<p class="soft small">Some of these portions wait more than 3 days, so only dishes that freeze or keep that long are listed.</p>':''}${L.length?'':'<p>No recipe fits. Try fewer foods to avoid in Settings, or add another cook day so meals stay fresh.</p>'}<ul class="lines card" ${L.length?'':'hidden'}>${L.map(r=>`<li><span class="tile s${slot}">${ic(r.icon)}</span><div><h3>${r.name}</h3><span class="p small">${prot(r.id,P.sizeFor(S.set,slot,r.id))} protein</span></div>${r.id===b.rid?'<span class="soft small">Current</span>':btn('setr',a+'|'+r.id,'Pick','',`aria-label="Pick ${r.name}"`)}</li>`).join('')}</ul>`};
const times=t=>Array.from({length:48},(_,i)=>P.clock(i*30)).map(c=>`<option ${c===t?'selected':''}>${c}</option>`).join('');
const dayOpts=(sel,skip)=>Array.from({length:8},(_,i)=>P.addDays(today(),i)).filter(d=>!skip.includes(d)).map(d=>`<option value="${d}" ${d===sel?'selected':''}>${cap(dayName(d))}, ${d}</option>`).join('');
const moveView=id=>()=>{const x=S.sessions.find(x=>x.id===id);return`${head('Move this cook')}<div class="set"><label><span class="lab">Day</span><select id="mvd">${dayOpts(x.date,P.planned(S).filter(y=>y.id!==id).map(y=>y.date))}</select></label><label><span class="lab">Start time</span><select id="mvt">${times(x.time)}</select></label></div><p class="soft small">This changes only this cook. Recipes may change if the food has to keep longer.</p><button type="button" class="go" data-do="moved" data-a="${id}">Save</button>${btn('drop',id,'Cancel this cook','quiet')}`};
const addView=()=>{const o=dayOpts('',P.planned(S).map(y=>y.date));return`${head('Add a cook')}${o?`<div class="set"><label><span class="lab">Day</span><select id="mvd">${o}</select></label><label><span class="lab">Start time</span><select id="mvt">${times(S.set.time)}</select></label></div><button type="button" class="go" data-do="added">Add it</button>`:'<p>You already cook every day this week. Respect.</p>'}`};

// Groceries
let shopSel='next';
function shopIds(){const L=P.planned(S).filter(x=>x.date>=today());return shopSel==='all'?L.map(x=>x.id):L[+(shopSel==='second')]?[L[+(shopSel==='second')].id]:L.slice(0,1).map(x=>x.id)}
const got=(i,ids)=>ids.every(x=>!i.parts[x]||(S.checks[x+'|'+i.id]||0)>=i.parts[x]*.99);
function vShop(){const L=P.planned(S).filter(x=>x.date>=today()),ids=shopIds(),G=P.groceries(S,ids),all=G.aisles.flatMap(a=>a.items),n=all.filter(i=>got(i,ids)).length;
 const opts=[['next',L[0]],['second',L[1]]].filter(o=>o[1]).map(([k,x])=>[k,'For '+(dayName(x.date))]);if(L.length>1)opts.push(['all','All']);
 return`<h1>Groceries</h1><div class="seg" role="group" aria-label="Which cook">${opts.map(([k,t])=>btn('shopsel',k,t,'',`aria-pressed="${shopSel===k}"`)).join('')}</div>
 ${all.length?`<div class="row"><p class="grow">${n===all.length?'All in the cart. Go you.':`${n} of ${all.length} in the cart`}</p>${btn('share','','Share list')}</div>
 ${G.aisles.map(a=>`<section class="card"><h2>${a.name}</h2><ul>${a.items.map(i=>{const b=P.buy(i);return`<li><label class="check"><input type="checkbox" data-do="got" data-a="${i.id}" ${got(i,ids)?'checked':''}><span><span class="t"><b>${b.q}</b> ${b.name}</span><br><span class="soft small">${i.use.join(', ')}</span></span></label></li>`}).join('')}</ul></section>`).join('')}
 ${G.pantry.length?`<section class="card"><h2>Check your spice drawer</h2><p>${cap(G.pantry.join(', '))}.</p></section>`:''}`:`<div class="card"><p>Nothing to buy. Plan a cook first.</p>${btn('tab','plan','Open the plan')}</div>`}`}
const listText=()=>{const ids=shopIds(),G=P.groceries(S,ids);return'Big Batch groceries\n'+G.aisles.map(a=>{const I=a.items.filter(i=>!got(i,ids));return I.length?'\n'+a.name+'\n'+I.map(i=>{const b=P.buy(i);return'- '+b.q+' '+b.name}).join('\n')+'\n':''}).join('')+(G.pantry.length?'\nHave at home: '+G.pantry.join(', '):'')};

// Recipes
let q='',flt='all';const mainsOf=r=>Math.round(P.schedule([{rid:r.id,n:4,f:1}]).total);const MIN=Object.fromEntries(RECIPES.map(r=>[r.id,mainsOf(r)]));
const cards=()=>{const t=q.trim().toLowerCase(),L=RECIPES.filter(r=>(flt==='all'||(flt==='fav'?S.fav.includes(r.id):flt==='new'?!S.cooked[r.id]:r.kind===flt))&&(!t||(r.name+' '+Object.keys(r.ing).map(i=>FOODS[i].name).join(' ')).toLowerCase().includes(t)));
 return L.map(r=>`<button type="button" class="rc ${S.no.includes(r.id)||!P.allowed(r,S.set)?'off':''}" data-do="recipe" data-a="${r.id}">${ic(r.icon)}<h3>${r.name}</h3><span class="small"><span class="p">${prot(r.id)} protein</span><br><span class="soft">${dur(MIN[r.id])}${S.no.includes(r.id)?', never suggested':!P.allowed(r,S.set)?', has a food you avoid':''}</span></span>${S.cooked[r.id]?`<span class="st">Cooked ${S.cooked[r.id]}×</span>`:''}</button>`).join('')||`<p style="grid-column:1/-1">${flt==='fav'?'No favourites yet. Open a recipe and tap Favourite.':'No recipe matches that.'}</p>`};
function vRecipes(){const n=Object.keys(S.cooked).length;return`<h1>Recipe book</h1><div class="card"><div class="row"><span style="font-size:40px">${ic(n===RECIPES.length?'glowing-star':'star')}</span><p class="grow"><b>${n} of ${RECIPES.length} cooked.</b> ${n===0?'Cook one to earn its first stamp.':n===RECIPES.length?'You finished the book!':'Every new dish earns a stamp.'}</p></div><div class="meter" style="height:14px" aria-hidden="true"><i style="width:${n/RECIPES.length*100}%"></i></div></div>
 <input type="search" id="q" placeholder="Search dish or ingredient" aria-label="Search recipes" value="${q.replace(/[&"<]/g,c=>'&#'+c.charCodeAt(0)+';')}">
 <div class="seg" role="group" aria-label="Filter">${[['all','All'],['b','Breakfast'],['m','Mains'],['s','Snacks'],['fav','Favourites'],['new','Not cooked yet']].map(([k,t])=>btn('flt',k,t,'',`aria-pressed="${flt===k}"`)).join('')}</div><div class="grid" id="grid">${cards()}</div>`}
let rn=4;const recipeView=id=>()=>{const r=BY[id],u=NUT[id],fav=S.fav.includes(id),no=S.no.includes(id),spots=P.planned(S).filter(x=>S.cook?.x!==x.id).flatMap(x=>P.batchesOf(S,x).filter(b=>P.fitsSlot(r,b.slot)&&b.rid!==id&&P.canFeed(id,x,b.dates)).map(b=>({x,b}))),bold=t=>t.replace(/\u0002/g,'<b>').replace(/\u0003/g,'</b>');
 return`<div class="head">${ic(r.icon)}<div class="grow"><h2>${r.name}</h2><p class="soft">${r.blurb}</p></div><button type="button" class="x" data-do="shut" aria-label="Close">×</button></div>
 <div class="stats"><div><b>${g(u.p)}</b><span>protein</span></div><div><b>${Math.round(u.kcal/10)*10}</b><span>calories</span></div><div><b>${g(u.c)}</b><span>carbs</span></div><div><b>${g(u.f)}</b><span>fat</span></div></div>
 <p class="soft small">For one standard portion, worked out from raw ingredients, so treat it as a close estimate. Takes about ${dur(MIN[id])} for 4. ${r.freeze?'Keeps 3 days in the fridge and freezes well.':r.keep>3?`The eggs keep ${r.keep} days in the fridge in their shells.`:'Keeps 3 days in the fridge. Does not freeze well.'}</p>
 <div class="acts">${btn('fav',id,fav?'Favourite ✓':'Favourite','',`aria-pressed="${fav}"`)}${btn('no',id,no?'Suggest it again':'Never suggest','',`aria-pressed="${no}"`)}</div>
 ${spots.length&&!no?`<div class="set"><h3>Put it in the plan</h3><div class="pick">${spots.map(({x,b})=>btn('setr',[x.id,b.slot,b.i,id].join('|'),`${cap(dayName(x.date))}’s cook, ${P.SLOT[b.slot].name.toLowerCase()}`)).join('')}</div></div>`:''}
 <section class="card"><div class="row"><h2 class="grow">Ingredients</h2><div class="step">${btn('rn','-1','−','','aria-label="Fewer portions"')}<output style="min-width:34px" aria-label="Portions">${rn}</output>${btn('rn','1','+','','aria-label="More portions"')}</div></div><ul class="ing">${Object.entries(r.ing).map(([i,a])=>{const m=P.amount(i,a*rn);return`<li><span>${m.name}</span><b>${m.q}</b></li>`}).join('')}</ul>${r.pantry.length?`<p class="small soft">Also: ${r.pantry.join(', ')}.</p>`:''}</section>
 <section class="card"><h2>Method</h2><ol class="steps">${r.steps.map(z=>`<li><span>${bold(P.stepText(r,z[1],rn,1))}${z[3]?` <span class="soft">(${z[3]} min)</span>`:''}</span></li>`).join('')}</ol><p><b>To serve:</b> ${bold(P.stepText(r,r.eat,rn,1))}</p></section>`};

// Fridge portions
const boxView=k=>()=>{const o=stock().find(o=>o.k===k);if(!o)return`${head('All gone')}<p>That one is finished.</p>`;const r=BY[o.m.rid],n=o.by?P.diff(today(),o.by):0,fr=o.m.where==='fridge',one=o.m.n>1?plural(o.m.n,'portion'):'one';
 return`${head(r.name,r.icon)}<p>${plural(o.v.reduce((a,m)=>a+m.n,0),'portion')} left, ${prot(r.id,o.m.f)} protein each. Cooked ${when(o.m.made)}.</p>${fr?`<p>${n<0?'<b>Past its date.</b> Cooked food keeps 3 to 4 days in the fridge. When in doubt, throw it out.':`Eat by ${when(o.by)}.`}</p>`:'<p>Frozen. Best within 2 months. Thaw it overnight in the fridge.</p>'}<p class="soft">${P.plain(P.stepText(r,r.eat,1,o.m.f))}</p><div class="acts">${fr&&n<0?btn('bin',k,'Throw '+one+' out','go'):btn('eatbox',k,'Eat '+one+' now','go')}${fr?(r.freeze&&n>=0&&!o.m.thawed?btn('freeze',k,'Freeze them'):''):btn('defrost',k,'Move '+one+' to the fridge')}</div>${fr&&n<0?'':btn('bin',k,'Throw '+one+' out','quiet')}`};

// Settings
let form=null;const FIELDS=()=>{const f=form,seg=(k,o,multi)=>`<div class="pick">${o.map(([v,t])=>btn('f'+(multi?'m':'s'),k+'|'+v,t,'',`aria-pressed="${multi?f[k].includes(v):f[k]===v}"`)).join('')}</div>`;
 return`<fieldset class="set"><legend>Protein target per person, per day</legend><div class="step">${btn('fn','target|-5','−','','aria-label="Lower the target"')}<output aria-label="Protein target">${f.target} g</output>${btn('fn','target|5','+','','aria-label="Raise the target"')}</div><p class="soft small">For people who train, about 1.6 g per kg of body weight is a common goal. That is ${Math.round(1.6*70/5)*5} g at 70 kg or ${Math.round(1.6*85/5)*5} g at 85 kg.</p></fieldset>
 <fieldset class="set"><legend>Cooking for</legend><div class="step">${btn('fn','people|-1','−','','aria-label="Fewer people"')}<output aria-label="People">${f.people}</output>${btn('fn','people|1','+','','aria-label="More people"')}</div></fieldset>
 <fieldset class="set"><legend>Cook days</legend><div class="wk">${P.DAYS.map((d,i)=>btn('fm','days|'+i,d.slice(0,2),'',`aria-pressed="${f.days.includes(i)}" aria-label="${d}"`)).join('')}</div><p class="soft small">Two days, 3 or 4 days apart, keeps most of it fresh. With one day, half goes in the freezer.</p></fieldset>
 <label class="set"><span class="lab" style="margin:0">Start cooking at</span><select id="ftime">${times(f.time)}</select></label>
 <fieldset class="set"><legend>Meals to prep</legend>${seg('meals',P.SLOTS.map(s=>[s.id,s.name]),1)}</fieldset>
 <fieldset class="set"><legend>Style</legend>${seg('diet',[['all','Everything'],['pesc','Fish, no meat'],['veg','Vegetarian']])}</fieldset>
 <fieldset class="set"><legend>Leave out</legend>${seg('avoid',P.AVOID,1)}<p class="soft small">This checks the ingredients in the recipes. If you have an allergy, check every label too.</p></fieldset>`};
const setupView=()=>`<div class="row" style="padding-top:10px"><span style="font-size:64px">${ic('cook')}</span><h1 class="grow">Let’s fill your fridge.</h1></div><p>Big Batch plans high protein meals, tells you when to cook them and walks you through it. Set it up your way. You can change all of this later.</p><div class="card" id="form" style="gap:26px">${FIELDS()}</div>${btn('setup','','Plan my week','go')}${btn('restore','','I have a backup','quiet')}`;
const setView=()=>`${head('Settings')}<div class="card" id="form" style="gap:26px">${FIELDS()}</div>${S.cook?'<p>Finish or stop your cook before changing these.</p>':''}<button type="button" class="go" data-do="saveset" ${S.cook?'disabled':''}>Save</button>
 <section class="card"><h2>Cook day reminders</h2><p>Your calendar can alert you every cook day.</p>${btn('remind','','Set reminders')}</section>
 <section class="card"><h2>Your data</h2><p>Everything is saved on this phone only. Back up now and then in case you lose it.</p><div class="acts">${btn('backup','','Back up')}${btn('restore','','Restore')}</div></section>
 <p class="soft small">Nutrition: USDA FoodData Central. Storage times and cooking temperatures: Health Canada. Icons: Fluent Emoji by Microsoft (MIT). Font: Lilita One (OFL).</p>`;
const gcal=()=>{const d=Array.from({length:7},(_,i)=>P.addDays(today(),i+1)).find(d=>S.set.days.includes(P.dow(d))),f=d.replace(/-/g,''),st=P.mins(S.set.time),e=Math.min(1439,st+90),C=['SU','MO','TU','WE','TH','FR','SA'];return'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:'Cook your big batch',dates:`${f}T${S.set.time.replace(':','')}00/${f}T${P.clock(e).replace(':','')}00`,recur:'RRULE:FREQ=WEEKLY;BYDAY='+S.set.days.map(i=>C[i]).join(','),details:'Open Big Batch to see what is cooking and what to buy.'})};
const remindView=()=>`${head('Cook day reminders','alarm-clock')}<p>This app can’t alert you while it is closed. Your calendar can, so add your cook days there once and they repeat every week.</p>
 <section class="card"><h2>iPhone calendar</h2><p>Tap each day, then Add. You get one alert the day before and one 30 minutes before you start.</p><div class="acts">${S.set.days.map(d=>`<a class="btn" data-ics href="remind/${d}-${S.set.time.replace(':','')}.ics">${P.DAYS[d]}, ${S.set.time}</a>`).join('')}</div></section>
 <section class="card"><h2>Google Calendar</h2><p>One tap covers all your cook days. Alerts follow your Google Calendar settings.</p><a class="btn" href="${gcal().replace(/&/g,'&amp;')}" target="_blank" rel="noopener">Open Google Calendar</a></section>
 <p class="soft small">Reminders don’t follow changes. If you change your cook days or move a cook, update your calendar too.</p>`;

// Cook mode
let CP=null,lock=null,audio=null,last='';
const COOK=()=>S.sessions.find(x=>x.id===S.cook?.x);
const boxText=(b)=>{const x=COOK()||S.sessions.find(y=>y.id===b.x),r=BY[b.rid],z=b.dates.filter(d=>P.diff(x.date>today()?x.date:today(),d)>r.keep&&r.freeze).length*S.set.people,n=b.n;if(r.box)return`Split it into ${plural(n,'portion')}. ${r.box}`;return`Share it between ${plural(n,'container')}. ${z?(z===n?'Label them. All go in the freezer.':`Label ${z} for the freezer. The other ${n-z} go in the fridge.`):'All go in the fridge.'} ${r.cold?'Put them away right away.':'Let them cool with the lids open, but no longer than 2 hours.'}`};
const html=(t,b)=>t.text==='BOX'?boxText(b):t.text.startsWith('HEAT')?`Heat the oven to <b>${t.text.slice(5)} °C</b>.`:P.stepText(BY[t.rid],t.text,b.n,b.f).replace(/\u0002/g,'<b>').replace(/\u0003/g,'</b>');
const askView=id=>()=>{const x=S.sessions.find(x=>x.id===id),t=today(),D=[];for(let d=x.date;d<=t;d=P.addDays(d,1))D.push(d);return`${head('When did you cook it?')}<p>This fills your fridge and sets the eat by dates.${D.length>1?' Meals for days already gone count as eaten.':''}</p><div class="acts">${D.map(d=>btn('cooked',id+'|'+d,cap(when(d)),'go')).join('')}</div>`};
const overView=id=>()=>{const x=S.sessions.find(x=>x.id===id),c=cookInfo(x),st=P.mins(x.time);if(!c.list.length)return head('Nothing to cook');const is=x.date<=today(),busy=P.planned(S).some(y=>y.date===today());
 return`${head(cap(dayName(x.date))+'’s cook')}${dishRow(c.list)}<ul class="stats"><li><div><b>${x.time}</b><span>start</span></div></li><li><div><b>${P.clock(st+c.total)}</b><span>done</span></div></li><li><div><b>${plural(c.list.reduce((a,b)=>a+b.n,0),'portion')}</b><span>to eat</span></div></li></ul>
 ${S.cook?`<p>Another cook is under way.</p>`:is?`${btn('startcook',id,'Start cooking','go')}${btn('askcooked',id,'I already cooked it','quiet')}`:busy?'':btn('cooktoday',id,'Move it to today')}
 <section class="card"><h2>What happens when</h2><p class="soft small">All dishes woven together, so the oven works while you chop. Cook mode walks you through it with timers.</p><ol class="tl">${c.steps.map(t=>`<li><b>${P.clock(st+t.s)}</b>${ic(BY[t.rid].icon,BY[t.rid].name)}<span>${html(t,{...c.list[t.bi]})}</span></li>`).join('')}</ol></section>`};
const fmt=m=>{m=Math.max(0,Math.ceil(m/1000));return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
const whole=(c,t)=>c.done[t.k]!=null&&(!t.w||c.ack[t.k]!=null);
function nextStep(){const c=S.cook,T=CP.steps,run=T.filter(t=>c.done[t.k]!=null&&!whole(c,t));return T.find(t=>{if(c.done[t.k]!=null||!t.pre.every(p=>whole(c,T.find(z=>z.k===p))))return false;if(!t.res)return true;const same=run.filter(r=>r.res&&r.res[0]===t.res[0]);return!(t.res[0]==='o'&&same.some(r=>r.res!==t.res))&&same.length<(t.res[0]==='o'?2:3)})}
function vCook(){const c=S.cook,T=CP.steps,left=T.filter(t=>c.done[t.k]==null),run=T.filter(t=>c.done[t.k]!=null&&!whole(c,t)).sort((a,b)=>c.ends[a.k]-c.ends[b.k]),n=nextStep(),pc=(T.length-left.length)/T.length*100;
 const name=t=>t.text.startsWith('HEAT')?'Oven':BY[t.rid].name,tim=run.map(t=>{const up=c.ends[t.k]<=Date.now();return`<div class="timer ${up?'up':''}" data-k="${t.k}">${ic(BY[t.rid].icon)}<div><b data-end="${c.ends[t.k]}">${up?'Check it!':fmt(c.ends[t.k]-Date.now())}</b><p class="small soft">${name(t)}</p></div>${up?'':btn('ready',t.k,'It’s ready','',`aria-label="It’s ready: ${name(t)}"`)}${up?`<div style="grid-column:1/-1" class="small">${html(t,CP.list[t.bi])}</div><div class="acts">${btn('ready',t.k,'It’s ready')}${btn('more',t.k,'2 more minutes')}</div>`:''}</div>`}).join('');
 return`<div class="cm"><div class="row"><p class="grow"><b>${T.length-left.length} of ${T.length}</b> steps done</p>${Object.keys(c.done).length?btn('back','','Undo step'):''}${btn('pause','','Close')}</div><div class="sec"><div class="prog"><i style="width:${pc}%"></i></div><div class="timers">${tim}</div></div>
 ${n?`<div class="stepc" style="--c:var(--${CP.list[n.bi].slot})" aria-live="polite"><div class="row">${ic(BY[n.rid].icon)}<h2>${name(n)}</h2></div><p class="txt">${html(n,CP.list[n.bi])}</p>${n.w?`<p class="soft">Then it looks after itself for ${dur(n.w)}.</p>`:''}</div>`:`<div class="stepc" style="--c:var(--yolk)" aria-live="polite"><h2>Nothing to do but wait.</h2><p class="txt">Wash a few dishes. Dance a little. The timer will call you.</p></div>`}
 <div class="sec">${n?btn('stepdone',n.k,n.w?`Done, start the ${n.w} min timer`:'Done, next','go'):''}${btn('stopcook','','Stop this cook','quiet')}</div></div>`}
function drawCook(){const d=$('#cook');if(!S.cook||!COOK()){if(d.open)d.close();return}CP=cookInfo(COOK());if(CP.steps.every(t=>whole(S.cook,t))){return finish()}keepFocus(()=>{const t=$('#toast');if(d.contains(t))document.body.append(t);d.innerHTML=vCook()});if(!d.open){d.tabIndex=-1;d.showModal();d.focus()}last=ups()}
// A quick second tap must not land on the next step.
const settle=()=>{const c=$('#cook .cm');if(c){c.inert=true;setTimeout(()=>{c.inert=false;$('#cook').focus({preventScroll:true})},350)}};
const ups=()=>CP&&S.cook?CP.steps.filter(t=>S.cook.done[t.k]!=null&&!whole(S.cook,t)&&S.cook.ends[t.k]<=Date.now()).map(t=>t.k).join():'';
function finish(id=S.cook?.x,day=today()){const x=S.sessions.find(x=>x.id===id),old={...S.cooked},made=P.finishCook(S,id,day,today());P.topUp(S,now());save();render();const n=[...new Set(made.map(m=>m.rid))],nu=n.filter(r=>!old[r]),z=made.filter(m=>m.where==='freezer'&&m.st==='ready').length*S.set.people,gone=made.filter(m=>m.st==='eaten').length*S.set.people,all=made.length*S.set.people;free();
 const d=$('#cook');document.body.append($('#toast'));d.innerHTML=`<div class="cm" style="grid-template-rows:1fr auto"><div class="sec done"><span style="font-size:96px">${ic('party-popper')}</span><h2 class="big">${plural(all,'portion')}. Done.</h2><p>${gone?gone+' already eaten, ':''}${all-z-gone} in the fridge${z?` and ${z} in the freezer`:''}. Future you says thanks.</p>${nu.length?`<p><b>${plural(nu.length,'new stamp')} in your recipe book</b></p>`:''}<div class="dishes">${n.map(r=>`<span class="s${made.find(m=>m.rid===r).slot}">${ic(BY[r].icon,BY[r].name)}</span>`).join('')}</div></div>${btn('closecook','','See my fridge','go')}</div>`;if(!d.open)d.showModal();confetti()}
async function hold(){try{lock=await navigator.wakeLock?.request('screen')}catch{}}
function free(){lock?.release?.().catch(()=>{});lock=null}
function wake(){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume?.()}catch{}}
function beep(){try{for(let i=0;i<4;i++){const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+i*.28;o.frequency.value=i%2?1175:880;o.connect(v);v.connect(audio.destination);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.35,t+.02);v.gain.exponentialRampToValueAtTime(.0001,t+.24);o.start(t);o.stop(t+.25)}}catch{}navigator.vibrate?.([200,100,200])}
function tick(){if(!S.cook||!$('#cook').open||!CP)return;const u=ups();if(u!==last){const more=u.split(',').filter(k=>k&&!last.split(',').includes(k)).length;drawCook();if(more)beep();return}for(const b of document.querySelectorAll('#cook [data-end]')){const l=b.dataset.end-Date.now();if(l>0)b.textContent=fmt(l)}}
setInterval(tick,500);
$('#cook').addEventListener('cancel',e=>{e.preventDefault();shutCook()});
function shutCook(){free();document.body.append($('#toast'));$('#cook').close();render()}
function confetti(){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const c=$('#confetti'),host=$('#cook');host.append(c);c.hidden=false;const x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;const K=['#ffc83d','#4fbf7f','#a78bfa','#ff7a5c','#5cc8e6'],B=Array.from({length:110},()=>({x:innerWidth/2,y:innerHeight*.35,a:Math.random()*7,vx:(Math.random()-.5)*15,vy:-Math.random()*15-3,s:6+Math.random()*8,c:K[Math.random()*5|0]}));let n=0;(function f(){x.clearRect(0,0,c.width,c.height);for(const b of B){b.x+=b.vx;b.y+=b.vy;b.vy+=.42;b.vx*=.985;b.a+=.15;x.save();x.translate(b.x,b.y);x.rotate(b.a);x.fillStyle=b.c;x.fillRect(-b.s/2,-b.s/3,b.s,b.s*.6);x.restore()}if(n++<190)requestAnimationFrame(f);else{c.hidden=true;document.body.append(c)}})()}

// Page
const V={today:vToday,plan:vPlan,shop:vShop,recipes:vRecipes};
function render(){keepFocus(()=>{const m=$('#main');if(!S.ready){form??=structuredClone(S.set);m.innerHTML=setupView();$('#tabs').hidden=true;return}
 $('#tabs').hidden=false;$('#tabs').innerHTML=[['today','Today','bowl-with-spoon'],['plan','Plan','calendar'],['shop','Groceries','shopping-cart'],['recipes','Recipes','cook']].map(([k,t,i])=>btn('tab',k,ic(i)+t,'',tab===k?'aria-current="page"':'')).join('');
 m.innerHTML=`<div class="brand"><b>Big Batch</b>${btn('settings','','Settings')}</div>`+V[tab]()});resheet()}
function go(t){tab=t;shut();render();scrollTo(0,0)}
const find=id=>stock().find(o=>o.k===id);
const guard=()=>{if(S.cook){toast('Finish or stop your cook first.');return true}};
const oneOf=(k,where)=>{const o=find(k);return o.v.slice().sort((a,b)=>a.date<b.date?-1:1)[0]};
const DO={
 tab:a=>go(a),shut,settings(){form=structuredClone(S.set);sheet(setView,'Settings')},
 recipe(a){rn=4;sheet(recipeView(a),BY[a].name)},day:a=>sheet(dayView(a),cap(when(a))),swap:a=>sheet(swapView(a),'Swap meal'),move(a){if(!guard())sheet(moveView(a),'Move cook')},addcook(){if(!guard())sheet(addView,'Add a cook')},overview:a=>sheet(overView(a),'Cook plan'),box:a=>sheet(boxView(a),'Portions'),
 remind(){S.nudge=true;save();render();sheet(remindView,'Reminders')},nonudge(){S.nudge=true;commit('You can set them later in Settings.')},
 eat(a){const o=snap(),m=P.eat(S,a,today());commit(m.st==='eaten'?`${prot(m.rid,m.f)} of protein, done.`:'Back in the fridge.',o)},
 skip(a){const[d,s]=a.split('|');if(S.cook&&!S.skips[d+s]&&P.batchesOf(S,COOK()).some(b=>b.slot===s&&b.dates.includes(d)))return void guard();if(S.cook&&S.skips[d+s])return void guard();const o=snap();P.toggleSkip(S,d,s);commit(S.skips[d+s]?'Skipped. The plan is updated.':'Back on the menu.',o)},
 thaw(){const o=snap();for(const m of P.toThaw(S,today()))P.store(S,m.id,'fridge',today());commit('Nice. They will be ready tomorrow.',o)},
 cooktoday(a){if(guard())return;const n=now(),x=S.sessions.find(x=>x.id===a),t=Math.min(1410,Math.max(P.mins(x.time),Math.ceil(n.min/30)*30));P.moveCook(S,a,n.date,P.clock(t));P.topUp(S,n);shut();commit('Moved to today.')},
 sooner(){if(guard())return;const n=now(),t=Math.min(1410,Math.max(P.mins(S.set.time),Math.ceil(n.min/30)*30));const o=snap();P.addCook(S,n.date,P.clock(t));commit('Added a cook for today.',o)},
 drop(a){if(guard())return;const o=snap();P.dropCook(S,a);P.topUp(S,now());shut();commit('Cook cancelled.',o)},
 moved(a){const d=$('#mvd').value,t=$('#mvt').value,o=snap();if(!P.moveCook(S,a,d,t))return toast('You already cook that day.');P.topUp(S,now());shut();commit(`Moved to ${dayName(d)} at ${t}.`,o)},
 added(){const d=$('#mvd').value,t=$('#mvt').value,o=snap();if(!P.addCook(S,d,t))return toast('You already cook that day.');shut();commit(`Added a cook ${P.diff(today(),d)<2?dayName(d):'on '+dayName(d)}.`,o)},
 shuffle(){if(guard())return;const o=snap();P.shuffle(S);$('#main').classList.add('spin');commit('Fresh ideas. Meals you picked yourself stayed put.',o);setTimeout(()=>$('#main').classList.remove('spin'),600)},
 setr(a){if(guard())return;const[x,s,i,r]=a.split('|'),o=snap();P.setRecipe(S,x,s,+i,r);shut();commit(`${BY[r].name} is in.`,o)},
 shopsel(a){shopSel=a;render()},got(a,e){const ids=shopIds(),i=P.groceries(S,ids).aisles.flatMap(x=>x.items).find(x=>x.id===a);for(const x of ids)if(i.parts[x]){if(e.checked)S.checks[x+'|'+a]=i.parts[x];else delete S.checks[x+'|'+a]}save();render()},
 async share(){const t=listText();try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);toast('List copied.')}}catch(e){if(e.name!=='AbortError')toast('Your phone would not share that.')}},
 flt(a){flt=a;render()},rn(a){rn=Math.min(24,Math.max(1,rn+ +a));resheet()},
 fav(a){S.fav=S.fav.includes(a)?S.fav.filter(x=>x!==a):[...S.fav,a];S.no=S.no.filter(x=>x!==a);save();render()},
 no(a){if(guard())return;const o=snap();if(S.no.includes(a))S.no=S.no.filter(x=>x!==a);else{S.no.push(a);S.fav=S.fav.filter(x=>x!==a);P.fill(S)}commit(S.no.includes(a)?'You won’t see that suggested again.':'Back in the mix.',o)},
 eatbox(a){const o=snap(),m=oneOf(a);P.eat(S,m.id,today());if(!find(a))shut();commit(`${prot(m.rid,m.f)} of protein, done.`,o)},
 bin(a){if(guard())return;const o=snap(),m=oneOf(a);m.st='binned';P.fill(S);if(!find(a))shut();commit('Gone.',o)},
 freeze(a){const o=snap();for(const m of find(a).v)P.store(S,m.id,'freezer',today());shut();commit('Moved to the freezer.',o)},
 defrost(a){const o=snap();P.store(S,oneOf(a).id,'fridge',today());if(!find(a))shut();commit('Moved one to the fridge.',o)},
 fn(a){const[k,n]=a.split('|'),[lo,hi]=k==='target'?[60,300]:[1,6];form[k]=Math.min(hi,Math.max(lo,form[k]+ +n));reform()},
 fs(a){const[k,v]=a.split('|');form[k]=v;reform()},
 fm(a){const[k,r]=a.split('|'),v=k==='days'?+r:r;if(form[k].includes(v)){if(form[k].length===1&&k!=='avoid')return toast(k==='days'?'Keep at least one cook day.':'Keep at least one meal.');form[k]=form[k].filter(x=>x!==v)}else form[k]=[...form[k],v].sort((a,b)=>a-b||0);reform()},
 setup(){S.set=form;form=null;S.ready=true;P.topUp(S,now());navigator.storage?.persist?.().catch(()=>{});tab='today';commit();scrollTo(0,0)},
 saveset(){if(guard())return;const o=snap(),b=S.set,f=form,big=['days','time','meals'].some(k=>String([...b[k]].sort())!==String([...f[k]].sort()));S.set=f;form=null;if(big){S.dropped=[];P.replan(S,now())}else P.fill(S);shut();commit(big?'Saved. Here is a new plan.':'Saved.',o)},
 startcook(a){const x=S.sessions.find(x=>x.id===a);wake();hold();shut();x.batches.forEach(b=>b.lock=true);S.cook={x:a,done:{},ends:{},ack:{}};save();render();drawCook()},
 resume(){wake();hold();shut();drawCook()},pause:shutCook,closecook(){shutCook();go('today')},
 askcooked:a=>sheet(askView(a),'When did you cook it'),cooked(a){const[id,d]=a.split('|');shut();finish(id,d)},
 stepdone(a){wake();const t=CP.steps.find(t=>t.k===+a);S.cook.done[a]=Date.now();if(t.w)S.cook.ends[a]=Date.now()+t.w*6e4;save();drawCook();settle();$('#cook').scrollTop=0},
 ready(a){S.cook.ack[a]=Date.now();save();drawCook();settle()},more(a){wake();S.cook.ends[a]=Date.now()+12e4;save();drawCook()},
 back(){const c=S.cook,top=o=>Object.keys(o).sort((a,b)=>o[b]-o[a])[0],a=top(c.ack),k=top(c.done);if(a!=null&&c.ack[a]>=c.done[k])delete c.ack[a];else{delete c.done[k];delete c.ends[k]}save();drawCook()},
 stopcook(){const o=snap();S.cook=null;save();shutCook();toast('Stopped. The plan is still there.',()=>{S=clean(o);save();render();DO.resume()})},
 async backup(){const n=`big-batch-${today()}.json`,b=new Blob([pack()],{type:'application/json'}),f=new File([b],n,{type:'application/json'});try{if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches)return void await navigator.share({files:[f]});}catch(e){if(e.name==='AbortError')return}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2e4)},
 restore:()=>$('#file').click()};
const reform=()=>{const t=$('#ftime')?.value;if(t)form.time=t;$('#sheet').open?resheet():keepFocus(()=>$('#form').innerHTML=FIELDS())};
$('#file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const t=await f.text(),n=clean(t),o=snap(),was=S.ready;if(!n.ready)throw Error('That backup is empty.');n.cook=null;S=n;form=null;P.topUp(S,now());shut();tab='today';commit('Backup restored.',was?o:null)}catch(x){toast(x.message)}});
document.addEventListener('click',e=>{const l=e.target.closest('[data-ics]');if(l&&!navigator.onLine){e.preventDefault();return toast('You need a connection for this.')}const b=e.target.closest('button[data-do]');if(b)DO[b.dataset.do](b.dataset.a,b)});
document.addEventListener('change',e=>{if(e.target.dataset.do==='got')DO.got(e.target.dataset.a,e.target);if(e.target.id==='ftime')form.time=e.target.value});
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;$('#grid').innerHTML=cards()}});
let seen='';function fresh(){const n=now(),k=n.date+Math.floor(n.min);if(k===seen||!S.ready)return;const newDay=seen.slice(0,10)!==n.date;seen=k;if(newDay){P.topUp(S,n);save()}if(tab==='today'&&!$('#sheet').open&&!$('#cook').open||newDay&&!$('#cook').open)render()}
setInterval(fresh,5000);document.addEventListener('visibilitychange',()=>{if(document.hidden)return;fresh();if(S.cook&&$('#cook').open){hold();wake();tick()}});
addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){load();render()}});
load();if(S.ready){P.topUp(S,now());save()}seen=now().date+now().min;render();if(S.cook)drawCook();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
