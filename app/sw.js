// Offline support. A whole version is saved at once, so files from two versions never mix. VERSION is set when publishing.
const VERSION='dev',CACHE='big-batch-'+VERSION,HOME=new URL('./',self.registration.scope).href;
const FILES=['./','style.css','app.js','plan.js','fun.js','sync.js','link.js','recipes.js','foods.js','icons.js','lilita.woff2','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const got=await Promise.all(FILES.map(async f=>{const r=await fetch(f,{cache:'reload'});
  // A Wi-Fi sign in page or an error page must never be saved as the app.
  if(!r.ok||r.redirected||(f==='./'&&!(await r.clone().text()).includes('<!-- big-batch-app -->'))||(f!=='./'&&(r.headers.get('content-type')||'').includes('text/html')))throw Error('bad '+f);return[f,r]}));
 const c=await caches.open(CACHE);for(const[f,r]of got)await c.put(new URL(f,HOME),r);await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('big-batch-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(HOME)||u.pathname.includes('/remind/'))return;
 const key=e.request.mode==='navigate'?HOME:u.origin+u.pathname;e.respondWith(caches.open(CACHE).then(c=>c.match(key)).then(r=>r||fetch(e.request)))});
