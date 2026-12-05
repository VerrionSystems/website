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

const voice = await read('./root-dist/voice/index.html');
assert.match(voice, /rel="canonical" href="https:\/\/www.verrionsystems.com\/voice\//);
assert(!voice.includes('PRIVATE PREVIEW'));
for (const name of ['index.html','privacy/index.html','support/index.html','landing.js','landing.css','scrollcraft.js','scrollcraft.css','styles.css','mark.svg','mark-dark.svg','instrument-sans.ttf']) {
  await access(new URL('./root-dist/voice/'+name,import.meta.url));
}
assert.match(await read('./root-dist/voice/privacy/index.html'), /Effective date:<\/strong> 5 December 2026/);
assert.match(await read('./root-dist/voice/support/index.html'), /mailto:hello@verrionsystems.com/);
for (const name of ['index.html','privacy/index.html','support/index.html']) {
  const html = await read('./root-dist/voice/'+name);
  for (const [, asset] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (/^(?:https?:|mailto:|data:)/.test(asset)) continue;
    const dest = new URL(asset, new URL('./root-dist/voice/'+name, import.meta.url));
    await access(dest);
  }
}
console.log('Voice product, privacy policy, support and relative assets validated.');
