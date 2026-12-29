// Draws the home screen icons: npm run icons
import{chromium}from'@playwright/test';import{SPRITE}from'../app/icons.js';
const app=new URL('../app/',import.meta.url).pathname,b=await chromium.launch(),p=await b.newPage();
for(const[f,s,k]of[['icon-180.png',180,1],['icon-192.png',192,1],['icon-512.png',512,1],['icon-maskable.png',512,.8]]){await p.setViewportSize({width:s,height:s});const u=s*k;
 await p.setContent(`<body style="margin:0"><svg width="0" height="0" style="position:absolute">${SPRITE}</svg><div style="width:${s}px;height:${s}px;background:linear-gradient(#d9f3fa,#8fd3e4);display:grid;place-items:center"><div style="position:relative;width:${u*.7}px;height:${u*.6}px;margin-top:${u*.08}px;border-radius:${u*.05}px ${u*.05}px ${u*.14}px ${u*.14}px;background:#fff;display:grid;place-items:center"><div style="position:absolute;left:${-u*.04}px;right:${-u*.04}px;top:${-u*.07}px;height:${u*.12}px;border-radius:${u*.06}px;background:#ff5f3d"></div><svg style="margin-top:${u*.05}px" width="${u*.42}" height="${u*.42}"><use href="#i-poultry-leg"/></svg></div></div>`);
 await p.screenshot({path:app+f})}await b.close();
