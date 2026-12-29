// Makes one calendar file for every weekday and half hour: remind/0-1700.ics is Sunday at 17:00.
// iPhones only offer "Add to Calendar" reliably for a real file from the web, so these can't be made in the app.
import{mkdirSync,writeFileSync}from'node:fs';import{pathToFileURL}from'node:url';
const D=['SU','MO','TU','WE','TH','FR','SA'];
export function ics(day,hhmm){const p=n=>String(n).padStart(2,'0'),d='202701'+p(3+day),h=+hhmm.slice(0,2),m=+hhmm.slice(2),e=h*60+m+90,end=e>=1440?`202701${p(4+day)}T${p(Math.floor(e/60)-24)}${p(e%60)}00`:`${d}T${p(Math.floor(e/60))}${p(e%60)}00`;
 const al=(t,x)=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+x,'TRIGGER:'+t,'END:VALARM'];
 return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Big Batch//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',`UID:big-batch-${day}-${hhmm}@big-batch.app`,'DTSTAMP:20261229T000000Z',`DTSTART:${d}T${hhmm}00`,`DTEND:${end}`,`RRULE:FREQ=WEEKLY;BYDAY=${D[day]}`,'SUMMARY:Cook your big batch','DESCRIPTION:Open Big Batch to see what is cooking and what to buy.',...al('-P1D','Cook day tomorrow. Check your groceries.'),...al('-PT30M','Start cooking in 30 minutes.'),'END:VEVENT','END:VCALENDAR',''].join('\r\n')}
export const all=()=>[0,1,2,3,4,5,6].flatMap(d=>Array.from({length:48},(_,i)=>{const t=String(i>>1).padStart(2,'0')+(i%2?'30':'00');return[`${d}-${t}.ics`,ics(d,t)]}));
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){mkdirSync(process.argv[2],{recursive:true});for(const[f,x]of all())writeFileSync(process.argv[2]+'/'+f,x);console.log('336 calendar files')}
