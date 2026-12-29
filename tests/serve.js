// Serves app/ under /meal-prep/, the same path shape as GitHub Pages, with the calendar files that publishing adds.
import{createServer}from'node:http';import{readFile}from'node:fs/promises';import{extname,join}from'node:path';import{all}from'../scripts/reminders.mjs';
const root=new URL('../app/',import.meta.url).pathname,base='/meal-prep/',cal=Object.fromEntries(all()),T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.woff2':'font/woff2'};
export const handler=async(q,r)=>{const p=decodeURIComponent(q.url.split('?')[0]);if(!p.startsWith(base)||p.includes('..'))return r.writeHead(404).end();const f=p.slice(base.length)||'index.html';
 if(f.startsWith('remind/')&&cal[f.slice(7)])return r.writeHead(200,{'content-type':'text/calendar'}).end(cal[f.slice(7)]);
 try{const b=await readFile(join(root,f));r.writeHead(200,{'content-type':T[extname(f)]||'application/octet-stream'}).end(b)}catch{r.writeHead(404).end()}};
if(process.argv[1]===new URL(import.meta.url).pathname)createServer(handler).listen(4174,()=>console.log('http://localhost:4174'+base));
