import assert from 'node:assert/strict';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { checkArtifact } from '../V12/site/scripts/artifact-policy.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const previous = path.resolve(dir, '../V12/site/root-dist');
const output = path.join(dir, 'root-dist');
const url = 'https://www.verrionsystems.com';
const source = (name) => path.join(previous, name);
const target = (name) => path.join(output, name);

// Preserve the complete V12 source and validated build in Git, but publish
// only the corporate and Voice files while the PCS public presence is paused.
await checkArtifact(previous);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of ['CNAME', '.nojekyll', 'favicon.png']) {
  await cp(source(name), target(name));
}
for (const name of ['index.html', 'privacy.html']) {
  await cp(path.join(dir, name), target(name));
}
// Explicitly allow only reviewed corporate home and Voice runtime files; reject symlinks and extra source.
const homeFiles = ["athlif-a.svg", "athlif-phone.webp", "athlif-watch-rest.webp", "athlif-watch-set.webp", "brand-morph-poster.webp", "brand-morph.mp4", "home.css", "home.js", "instrument-sans-italic.woff2", "instrument-sans.woff2", "og-home.png", "scrollcraft.css", "scrollcraft.js", "verrion-logo-dark.svg", "voice-home.webp", "vs-mark-dark.svg"];
const voiceFiles = ["index.html", "instrument-sans.ttf", "mark-dark.svg", "mark.svg", "og-voice.png", "privacy/index.html", "screens/bubble-transparent.png", "screens/dictionary-dark.webp", "screens/dictionary.webp", "screens/home-dark.webp", "screens/inserted-text-transparent.png", "screens/keyboard-idle.webp", "screens/keyboard-inserted.webp", "screens/listening-controls.png", "screens/models-dark.webp", "screens/models.webp", "screens/style-dark.webp", "screens/style.webp", "scrollcraft.css", "scrollcraft.js", "support/index.html", "voice.css", "voice.js"];
async function collectDirFiles(root, label, prefix = '') {
  const files = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const name = prefix + entry.name;
    assert(!entry.isSymbolicLink(), 'Unexpected ' + label + ' symlink: ' + name);
    if (entry.isDirectory()) files.push(...await collectDirFiles(path.join(root, entry.name), label, name + '/'));
    else { assert(entry.isFile(), 'Unexpected ' + label + ' entry: ' + name); files.push(name); }
  }
  return files.sort();
}
assert.deepEqual(await collectDirFiles(path.join(dir, 'home'), 'home'), homeFiles);
await cp(path.join(dir, 'home'), target('home'), { recursive: true });
assert.deepEqual(await collectDirFiles(path.join(dir, 'voice'), 'Voice'), voiceFiles);
await cp(path.join(dir, 'voice'), target('voice'), { recursive: true });

// No old product pages, redirects, media, JS bundles or metadata are deployed.
await writeFile(target('robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + url + '/sitemap.xml\n');
const publicPaths = ['/', '/privacy.html', '/voice/', '/voice/privacy/', '/voice/support/'];
await writeFile(target('sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + publicPaths.map(p => '  <url><loc>' + url + p + '</loc></url>').join('\n') + '\n</urlset>\n');
await writeFile(target('llms.txt'), '# Verrion Systems\n\n> Verrion Systems Ltd develops practical software, mobile applications and AI-powered services.\n\n- [Home](' + url + '/)\n- [Website privacy](' + url + '/privacy.html)\n- [Athlif](https://athlif.com/)\n- [Verrion Voice](' + url + '/voice/)\n\nContact: hello@verrionsystems.com\n');
assert.deepEqual((await readdir(output)).sort(), ['.nojekyll','CNAME','favicon.png','home','index.html','llms.txt','privacy.html','robots.txt','sitemap.xml','voice'].sort());
assert.equal(await readFile(target('CNAME'), 'utf8'), await readFile(source('CNAME'), 'utf8'));
const homeHtml = await readFile(target('index.html'), 'utf8');
assert(!/noindex|Pharma Compliance Suite|\bPCS\b/i.test(homeHtml), 'Company homepage unexpectedly includes withdrawn content or blocks indexing');
assert(homeHtml.includes('https://athlif.com/') && homeHtml.includes('/voice/'), 'Company homepage must link to Athlif and Verrion Voice');
console.log('Corporate and Voice publication boundary validated; PCS source retained but not deployed.');
