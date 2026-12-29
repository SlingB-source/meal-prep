// Takes pictures of every screen for review: npm run shots (saved in shots/)
import{webkit,devices}from'@playwright/test';import{mkdir}from'node:fs/promises';
await mkdir('shots',{recursive:true});const b=await webkit.launch(),U='http://localhost:4174/meal-prep/';
const jobs=[['iPhone 15','light'],['iPhone 15','dark'],['iPhone SE','light'],['iPhone SE','dark']];
await Promise.all(jobs.map(async([d,c])=>{const p=await(await b.newContext({...devices[d],colorScheme:c,reducedMotion:'reduce',serviceWorkers:'block'})).newPage(),s=(n,f)=>p.screenshot({path:`shots/${d.replace(' ','')}-${c}-${n}.png`,fullPage:!!f,scale:'css'}),D=async(k,a)=>((await p.locator('dialog[open]').count())?p.locator('dialog[open]').last():p).locator(`[data-do="${k}"]`+(a?`[data-a="${a}"]`:'')).first().click();
 p.on('pageerror',e=>console.log('ERROR',d,c,e.message));
 await p.clock.install({time:new Date('2026-12-30T16:20:00')});await p.goto(U);await s('01-setup',1);await D('setup');await s('02-today-before',1);
 await D('tab','plan');await s('03-plan',1);await D('day');await s('04-day');await D('shut');await D('swap');await s('05-swap');await D('shut');await D('move');await s('06-move');await D('shut');
 await D('tab','shop');await p.locator('.check').first().click();await s('07-groceries',1);await D('tab','recipes');await s('08-recipes',1);await D('recipe');await s('09-recipe');await D('shut');
 await D('settings');await s('10-settings');await D('remind');await s('11-reminders');await D('shut');await D('tab','today');await D('overview');await s('12-cook-overview');await D('startcook');await s('13-cook');
 for(let i=0;i<200;i++){if(await p.locator('[data-do="closecook"]').count())break;if(i===6)await s('14-cook-timers');if(await p.locator('[data-do="stepdone"]').count())await D('stepdone');else{await p.clock.fastForward(60000);if(await p.locator('.timer.up').count()){if(i<60)await s('15-cook-alert');await p.locator('.timer.up [data-do="ready"]').first().click()}}}
 await s('16-finished');await D('closecook');await s('17-today-after',1);await D('eat');await D('box');await s('18-box');await D('shut');await p.clock.setFixedTime(new Date('2027-01-02T18:00:00'));await p.reload();await s('19-thaw',1)}));
await b.close();
