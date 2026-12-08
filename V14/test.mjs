import assert from 'node:assert/strict';
import { readFile, access, readdir } from 'node:fs/promises';
const read = name => readFile(new URL(name, import.meta.url), 'utf8');
const homepage = await read('./root-dist/index.html');
assert.match(homepage, /Technology made <em>more human/);
assert.match(homepage, /href="\/privacy.html"/);
assert.match(homepage, /href="mailto:hello@verrionsystems.com"/);
assert.match(homepage, /href="https:\/\/athlif\.com\/"/);
assert.match(homepage, /href="\/voice\/"/);
assert.match(homepage, /id="morph-video"[^>]+data-morph-src="\/home\/brand-morph\.mp4"/);
assert.match(homepage, /id="morph-poster"[^>]+src="\/home\/brand-morph-poster\.webp"/);
assert.match(homepage, /src="\/home\/voice-home\.webp"/);
assert(!homepage.includes('id="morph-svg"'), 'Old SVG morph still present in index.html');
assert(!homepage.includes('voice-capture-card'), 'Old Voice capture cards still present in index.html');
assert.match(homepage, /property="og:image" content="https:\/\/www\.verrionsystems\.com\/home\/og-home\.png"/);
assert(!homepage.includes('\u2014'), 'Unexpected em dash in index.html');
assert(!/dawid|pysznik|pisnik/i.test(homepage), 'Personal name in index.html');

assert.deepEqual((await readdir(new URL('./root-dist/', import.meta.url))).sort(), ['.nojekyll','CNAME','favicon.png','home','index.html','llms.txt','privacy.html','robots.txt','sitemap.xml','voice'].sort());
for (const name of ['index.html','privacy.html','sitemap.xml','llms.txt','robots.txt','home/home.js','voice/index.html','voice/privacy/index.html','voice/support/index.html']) {
  const content=await read('./root-dist/'+name);
  assert(!/Pharma Compliance Suite|\bPCS\b|\/pcs(?:\/|["'])|legacy-pcs|deviation-companion|sop-intelligence/i.test(content), 'Withdrawn content in '+name);
}
const homeJs = await read('./root-dist/home/home.js');
assert(!homeJs.includes('\u2014'), 'Unexpected em dash in home/home.js');
assert(!/dawid|pysznik|pisnik/i.test(homeJs), 'Personal name in home/home.js');

for (const name of ['athlif-a.svg','athlif-phone.webp','athlif-watch-rest.webp','athlif-watch-set.webp','brand-morph-poster.webp','brand-morph.mp4','home.css','home.js','instrument-sans-italic.woff2','instrument-sans.woff2','og-home.png','scrollcraft.css','scrollcraft.js','verrion-logo-dark.svg','voice-home.webp','vs-mark-dark.svg']) {
  await access(new URL('./root-dist/home/'+name, import.meta.url));
}

const privacyHtml = await read('./root-dist/privacy.html');
assert.match(privacyHtml, /hello@verrionsystems.com/);
assert.match(privacyHtml, /href="\/voice\/privacy\/"/);
assert.match(privacyHtml, /href="https:\/\/athlif\.com\/privacy\.html"/);
assert(!/dawid|pysznik|pisnik/i.test(privacyHtml), 'Personal name in privacy.html');

for (const name of ['index.html', 'privacy.html']) {
  const html = await read('./root-dist/'+name);
  for (const [, asset] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (/^(?:https?:|mailto:|data:)/.test(asset)) continue;
    const targetPath = asset.startsWith('/') ? './root-dist' + asset : './root-dist/' + asset;
    await access(new URL(targetPath, import.meta.url));
  }
}

assert.match(await read('./root-dist/robots.txt'), /Allow: \//);
assert.match(await read('./root-dist/sitemap.xml'), /https:\/\/www.verrionsystems.com\/voice\/privacy\//);
assert.match(await read('./root-dist/llms.txt'), /https:\/\/athlif\.com\//);
console.log('Corporate pages, assets and PCS withdrawal checks passed.');

const voice = await read('./root-dist/voice/index.html');
assert.match(voice, /rel="canonical" href="https:\/\/www.verrionsystems.com\/voice\//);
assert.match(voice, /property="og:image" content="https:\/\/www\.verrionsystems\.com\/voice\/og-voice\.png"/);
assert.match(voice, /"@type": "SoftwareApplication"/);
assert(!voice.includes('PRIVATE PREVIEW'));
assert(!/Production insertion proof/i.test(voice));
assert(!voice.includes('\u2014'), 'Unexpected em dash in voice/index.html');
assert(!/dawid|pysznik|pisnik/i.test(voice));
const voiceJs = await read('./root-dist/voice/voice.js');
assert(!voiceJs.includes('\u2014'), 'Unexpected em dash in voice/voice.js');
assert(!/dawid|pysznik|pisnik/i.test(voiceJs));
for (const name of ['index.html','privacy/index.html','support/index.html','voice.js','voice.css','scrollcraft.js','scrollcraft.css','mark.svg','mark-dark.svg','og-voice.png','instrument-sans.ttf','screens/home-dark.webp','screens/style-dark.webp','screens/dictionary-dark.webp','screens/models-dark.webp']) {
  await access(new URL('./root-dist/voice/'+name,import.meta.url));
}
const voicePrivacy = await read('./root-dist/voice/privacy/index.html');
assert.match(voicePrivacy, /Effective date:<\/strong> 5 December 2026/);
assert.match(voicePrivacy, /Last updated:<\/strong> 8 December 2026/);
assert.match(voicePrivacy, /Dictionary export and import/);
assert.match(voicePrivacy, /readable JSON file/);
assert.match(voicePrivacy, /not an encrypted backup/);
assert.match(voicePrivacy, /clearing app data does not remove files you have saved elsewhere/);
assert.match(voicePrivacy, /UK Extension to the EU-US Data Privacy Framework/);
assert.match(voicePrivacy, /Cloud Data Processing Addendum/);
assert.match(voicePrivacy, /Right to object:<\/strong>/);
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
