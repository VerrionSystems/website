import assert from 'node:assert/strict';
import { readFile, access, readdir } from 'node:fs/promises';
const read = name => readFile(new URL(name, import.meta.url), 'utf8');
const homepage = await read('./root-dist/index.html');
assert.match(homepage, /Technology made <em>more human/);
assert.match(homepage, /href="\/privacy.html"/);
assert.match(homepage, /href="mailto:hello@verrionsystems.com"/);
assert.deepEqual((await readdir(new URL('./root-dist/', import.meta.url))).sort(), ['.nojekyll','CNAME','favicon.png','index.html','llms.txt','privacy.html','robots.txt','sitemap.xml','voice'].sort());
for (const name of ['index.html','privacy.html','sitemap.xml','llms.txt','robots.txt','voice/index.html','voice/privacy/index.html','voice/support/index.html']) {
  const content=await read('./root-dist/'+name);
  assert(!/Pharma Compliance Suite|\bPCS\b|\/pcs(?:\/|["'])|legacy-pcs|deviation-companion|sop-intelligence/i.test(content), 'Withdrawn content in '+name);
}
assert.match(await read('./root-dist/robots.txt'), /Allow: \//);
assert.match(await read('./root-dist/sitemap.xml'), /https:\/\/www.verrionsystems.com\/voice\/privacy\//);
assert.match(await read('./root-dist/privacy.html'), /hello@verrionsystems.com/);
console.log('Corporate pages and PCS withdrawal checks passed.');

const voice = await read('./root-dist/voice/index.html');
assert.match(voice, /rel="canonical" href="https:\/\/www.verrionsystems.com\/voice\//);
assert.match(voice, /property="og:image" content="https:\/\/www\.verrionsystems\.com\/voice\/og-voice\.png"/);
assert.match(voice, /"@type": "SoftwareApplication"/);
assert(!voice.includes('PRIVATE PREVIEW'));
assert(!/scrollcraft|Production insertion proof/i.test(voice));
assert(!/dawid|pysznik|pisnik/i.test(voice));
assert(!/dawid|pysznik|pisnik/i.test(await read('./root-dist/voice/voice.js')));
for (const name of ['index.html','privacy/index.html','support/index.html','voice.js','voice.css','mark.svg','mark-dark.svg','og-voice.png','instrument-sans.ttf','screens/keyboard-idle.webp','screens/keyboard-inserted.webp']) {
  await access(new URL('./root-dist/voice/'+name,import.meta.url));
}
assert.match(await read('./root-dist/voice/privacy/index.html'), /Effective date:<\/strong> 5 December 2026/);
assert.match(await read('./root-dist/voice/support/index.html'), /mailto:hello@verrionsystems\.com/);
for (const name of ['index.html','privacy/index.html','support/index.html']) {
  const html = await read('./root-dist/voice/'+name);
  for (const [, asset] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (/^(?:https?:|mailto:|data:)/.test(asset)) continue;
    const dest = new URL(asset, new URL('./root-dist/voice/'+name, import.meta.url));
    await access(dest);
  }
}
console.log('Voice product, privacy policy, support and relative assets validated.');
