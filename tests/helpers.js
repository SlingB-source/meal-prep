import{test as base,expect}from'@playwright/test';
export const at=t=>new Date(t);
export const test=base.extend({
 // Every test fails on a script error, a console error, or a request to an outside site.
 guard:[async({page,context},use)=>{const bad=[];page.on('pageerror',e=>bad.push('page error: '+e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))bad.push('console: '+m.text())});await context.route(u=>u.hostname!=='localhost',r=>{bad.push('outside request: '+r.request().url());return r.abort()});await use();expect(bad).toEqual([])},{auto:true}],
 // Wednesday 2026-12-30, 16:20 in Toronto. Cook days are Sunday and Wednesday at 17:00.
 blank:async({page},use)=>{await page.clock.install({time:at('2026-12-30T16:20:00-05:00')});await page.goto('./');await use(page)},
 app:async({blank:page},use)=>{await tap(page,'setup');await expect(page.locator('h1')).toHaveText('Cook today at 17:00.');await use(page)}});
export const by=(p,k,a)=>p.locator(`[data-do="${k}"]`+(a!=null?`[data-a="${a}"]`:''));
// Taps inside the open sheet when there is one, like a finger would.
export const tap=async(p,k,a)=>{const d=p.locator('dialog[open]').last();return((await d.count())?by(d,k,a):by(p,k,a)).first().click()};
export const state=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('big-batch')).state);
export const cookAll=async(p,stop=()=>false)=>{for(let i=0;i<250;i++){if(await by(p,'closecook').count()||stop(i))return;const up=p.locator('.timer.up [data-do="ready"]');if(await up.count())await up.first().click();else if(await by(p,'stepdone').count())await tap(p,'stepdone');else await p.clock.fastForward(61000)}throw Error('the cook never finished')};
export const jump=async(p,t)=>{await p.clock.setFixedTime(at(t));await p.reload()};
export{expect};
export const already=async p=>{await tap(p,'overview');await tap(p,'askcooked');await tap(p,'cooked');await tap(p,'closecook')};
// Opens a person, runs the changes and saves. id 'new' adds someone.
export const person=async(p,id,f)=>{await tap(p,'person',id);await f?.();await tap(p,'psave')};
export const two=async p=>{await person(p,'p1',async()=>{await p.fill('#pname','Robin');await tap(p,'ps','goal|lose');await tap(p,'pkcal')});await person(p,'new',()=>p.fill('#pname','Sam'));await tap(p,'setup');await expect(p.locator('.prog1')).toHaveCount(2)};
