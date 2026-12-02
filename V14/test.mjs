import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
const read = name => readFile(new URL(name, import.meta.url), 'utf8');
const script = await read('./root-dist/legacy-pcs.js');
for (const [search, hash, expected] of [
  ['', '', null],
  ['', '#approach', null],
  ['', '#contact', null],
  ['?item=capa', '', '/pcs/?item=capa'],
  ['?item=deviation-investigator&utm_source=bookmark','#facts','/pcs/?item=deviation-investigator&utm_source=bookmark#facts'],
  ['', '#module-actions', '/pcs/#module-actions'],
  ['', '#workflows', '/pcs/#workflows'],
  ['?item=unknown', '', null],
]) {
  let redirected = null;
  runInNewContext(script,{URLSearchParams,window:{location:{search,hash,replace:url=>redirected=url}}});
  assert.equal(redirected,expected);
}
const homepage = await read('./root-dist/index.html');
assert.match(homepage, /Technology made <em>more human/);
assert.match(homepage, /href="\/privacy.html"/);
assert.match(homepage, /href="mailto:hello@verrionsystems.com"/);
const pcs = await read('./root-dist/pcs/index.html');
assert.match(pcs, /rel="canonical" href="https:\/\/www.verrionsystems.com\/pcs\//);
for (const [,asset] of pcs.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
  await access(new URL('./root-dist'+asset,import.meta.url));
}
for (const [name, item] of [['deviation-companion','deviation-companion'],['deviation','deviation-investigator'],['capa','capa'],['sop-intelligence','sop-intelligence']]) {
  const html = await read('./root-dist/'+name+'.html');
  assert(html.includes('/pcs/?item='+item));
}
console.log('Corporate and PCS route checks passed.');
