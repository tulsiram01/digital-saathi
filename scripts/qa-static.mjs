import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const flatten=(o,p='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='object'&&v!==null?flatten(v,p+k+'.'):[[p+k,v]]);
const locales=['en','hi'].map(l=>flatten(JSON.parse(readFileSync(`src/i18n/locales/${l}.json`,'utf8'))));
assert.deepEqual(locales[0].map(([k])=>k).sort(),locales[1].map(([k])=>k).sort());
for(const locale of locales) for(const [key,value] of locale) assert.ok(typeof value==='string'&&value.trim(),key);
console.log(`PASS: ${locales[0].length} matching nonempty locale keys per language`);
