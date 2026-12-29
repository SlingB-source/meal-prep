// Builds app/icons.js. Usage: node scripts/icons.mjs path/to/@iconify-json/fluent-emoji-flat/icons.json
import{readFileSync,writeFileSync}from'node:fs';import{RECIPES}from'../app/recipes.js';
const j=JSON.parse(readFileSync(process.argv[2],'utf8')),ids=[...new Set([...RECIPES.map(r=>r.icon),'snowflake','cook','shopping-cart','star','party-popper','alarm-clock','bowl-with-spoon','calendar','flexed-biceps','game-die','glowing-star'])].sort();
const S=ids.map(i=>{if(!j.icons[i])throw Error(i);return`<symbol id="i-${i}" viewBox="0 0 32 32">${j.icons[i].body.replace(/id="([^"]+)"/g,`id="${i}-$1"`).replace(/url\(#([^)]+)\)/g,`url(#${i}-$1)`)}</symbol>`}).join('');
writeFileSync(new URL('../app/icons.js',import.meta.url),`// Fluent Emoji Flat, (c) Microsoft Corporation, MIT License. Built by scripts/icons.mjs.\nexport const SPRITE=${JSON.stringify(S)};\n`);console.log(ids.length,S.length);
