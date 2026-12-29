// Fridge magnets and weekly quests. They reward cooking, protein, variety and doing it together, never eating less.
import*as P from'./plan.js';import{RECIPES}from'./recipes.js';
const days=(now,n)=>Array.from({length:n},(_,i)=>P.addDays(now,-i));
const duo=(s,d)=>s.who.length>1&&s.who.every(w=>P.hitProtein(s,w,d));
const cooks=s=>Object.values(s.cooks),kinds=s=>Object.keys(P.cookedCounts(s)).length;
// The calorie zone counts once the day is over, so nobody has to stop early to keep it.
export const MAGNETS=[
 ['cook1','cook','First batch','Finish your first cook.',s=>cooks(s).length>=1],
 ['cook5','pot-of-food','Regulars','Finish 5 cooks.',s=>cooks(s).length>=5],
 ['cook20','trophy','House chefs','Finish 20 cooks.',s=>cooks(s).length>=20],
 ['ontime','alarm-clock','Right on time','Cook on the planned day 3 times.',s=>cooks(s).filter(c=>c.ok).length>=3],
 ['new5','compass','Explorers','Cook 5 different dishes.',s=>kinds(s)>=5],
 ['new15','world-map','World tour','Cook 15 different dishes.',s=>kinds(s)>=15],
 ['book','books','The whole book',`Cook all ${RECIPES.length} dishes.`,s=>kinds(s)>=RECIPES.length],
 ['protein','flexed-biceps','Protein day','Reach a protein goal.',(s,n)=>s.who.some(w=>days(n,21).some(d=>P.hitProtein(s,w,d)))],
 ['five','raising-hands','High five','Everyone reaches their protein goal on the same day.',(s,n)=>days(n,21).some(d=>duo(s,d)),1],
 ['five5','handshake','Power couple','Do a high five on 5 days within 3 weeks.',(s,n)=>days(n,21).filter(d=>duo(s,d)).length>=5,1],
 ['zone','bullseye','In the zone','End a day close to a calorie goal.',(s,n)=>s.who.some(w=>days(n,21).slice(1).some(d=>P.inZone(s,w,d)))],
 ['zone7','rocket','Cruising','End 7 days close to a calorie goal within 3 weeks.',(s,n)=>s.who.some(w=>days(n,21).slice(1).filter(d=>P.inZone(s,w,d)).length>=7)],
 ['clean','sparkles','Clean plates','Eat every portion of a cook. No waste.',s=>{const g={};for(const m of s.meals)(g[m.made]??=[]).push(m);return Object.values(g).some(M=>M.length>=4&&M.every(m=>m.st==='eaten'))}],
 ['thaw','ice','Freezer hero','Eat a portion you froze and thawed.',s=>s.meals.some(m=>m.thawed&&m.st==='eaten')],
 ['match','sparkling-heart','It’s a match','All like the same dish in Dish match.',s=>RECIPES.some(r=>P.match(s,r.id)),1],
 ['quests','crown','Quest crushers','Finish all 3 quests in one week.',s=>Object.keys(s.weeks).length>0]].map(([id,icon,name,how,test,duo])=>({id,icon,name,how,test,duo}));
export const forUs=s=>MAGNETS.filter(m=>!m.duo||s.who.length>1||s.magnets[m.id]);

export const weekOf=d=>P.addDays(d,-((P.dow(d)+6)%7));
const inWeek=(w,d)=>d>=w&&d<P.addDays(w,7);
const POOL=[
 {id:'protein',icon:'flexed-biceps',need:s=>s.who.length*4,text:(s,n)=>`Reach a protein goal ${n} times${s.who.length>1?', all of you together':''}`,have:(s,w,now)=>s.who.reduce((a,p)=>a+days(P.addDays(w,6),7).filter(d=>d<=now&&P.hitProtein(s,p,d)).length,0)},
 {id:'new',icon:'compass',need:()=>1,on:s=>kinds(s)<RECIPES.length,text:()=>'Cook a dish you’ve never made',have:(s,w)=>{const seen=new Set(Object.keys(s.cooked));return Math.min(1,cooks(s).sort((a,b)=>a.d<b.d?-1:1).filter(c=>{const n=c.rids.some(r=>!seen.has(r));c.rids.forEach(r=>seen.add(r));return n&&inWeek(w,c.d)}).length)}},
 {id:'boxes',icon:'takeout-box',need:s=>s.who.length*8,text:(s,n)=>`Eat ${n} prepped portions`,have:(s,w)=>s.meals.filter(m=>m.st==='eaten'&&inWeek(w,m.eatenOn)).length},
 {id:'five',icon:'raising-hands',need:()=>2,on:s=>s.who.length>1,text:()=>'High five: all reach protein on the same day, twice',have:(s,w,now)=>days(P.addDays(w,6),7).filter(d=>d<=now&&duo(s,d)).length},
 {id:'cook',icon:'cook',need:s=>Math.min(2,s.set.days.length),text:(s,n)=>n===1?'Finish your cook':'Finish 2 cooks',have:(s,w)=>cooks(s).filter(c=>inWeek(w,c.d)).length},
 {id:'zone',icon:'bullseye',need:s=>s.who.filter(w=>w.kcal).length*3,on:s=>s.who.some(w=>w.kcal),text:(s,n)=>`End ${n} days close to a calorie goal`,have:(s,w,now)=>s.who.reduce((a,p)=>a+days(P.addDays(w,6),7).filter(d=>d<now&&P.inZone(s,p,d)).length,0)}];
// The same three for everyone in the kitchen, different each week.
export function quests(s,now){const w=weekOf(now),k=Math.floor(Date.parse(w)/6048e5),L=POOL.filter(q=>!q.on||q.on(s)),n=L.length;return[0,1,2].map(i=>L[(k+i*(n>4?2:1))%n]).filter((q,i,a)=>a.indexOf(q)===i).map(q=>{const need=q.need(s);return{id:q.id,icon:q.icon,text:q.text(s,need),need,have:Math.min(need,q.have(s,w,now))}})}
// Call after every change. Returns the magnets that were just earned.
export function award(s,now){const Q=quests(s,now);if(Q.length&&Q.every(q=>q.have>=q.need))s.weeks[weekOf(now)]=1;const got=[];for(const m of forUs(s))if(!s.magnets[m.id]&&m.test(s,now)){s.magnets[m.id]=now;got.push(m)}return got}
