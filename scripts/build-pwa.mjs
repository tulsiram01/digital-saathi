import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const assets = (await readdir('dist/assets')).map(x=>'/assets/'+x);
const files = ['/index.html','/offline.html','/manifest.webmanifest','/favicon.svg','/theme-init.js','/icons/icon-192.png','/icons/icon-512.png','/icons/maskable-512.png',...assets].sort();
const hash=createHash('sha256');
for(const file of files) hash.update(await readFile('dist'+file));
const worker=await readFile('public/notification-sw.js','utf8'); hash.update(worker);
await writeFile('dist/notification-sw.js',worker.replace('__BUILD_VERSION__',hash.digest('hex').slice(0,16)).replace('/*__PRECACHE__*/ []',JSON.stringify(files)));
