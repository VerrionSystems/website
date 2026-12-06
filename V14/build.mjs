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
// Explicitly allow only reviewed Voice runtime files; reject symlinks and extra source.
const voiceFiles = ["index.html", "instrument-sans.ttf", "landing.css", "landing.js", "mark-dark.svg", "mark.svg", "privacy/index.html", "screens/bubble-transparent.png", "screens/dictionary.webp", "screens/holding-controls.png", "screens/inserted-text-transparent.png", "screens/listening-controls.png", "screens/listening-transparent.png", "screens/listening.webp", "screens/models.webp", "screens/result.webp", "screens/settings.webp", "screens/style.webp", "scrollcraft.css", "scrollcraft.js", "styles.css", "support/index.html"];
async function collectVoiceFiles(root, prefix = '') {
  const files = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const name = prefix + entry.name;
    assert(!entry.isSymbolicLink(), 'Unexpected Voice symlink: ' + name);
    if (entry.isDirectory()) files.push(...await collectVoiceFiles(path.join(root, entry.name), name + '/'));
    else { assert(entry.isFile(), 'Unexpected Voice entry: ' + name); files.push(name); }
  }
  return files.sort();
}
assert.deepEqual(await collectVoiceFiles(path.join(dir, 'voice')), voiceFiles);
await cp(path.join(dir, 'voice'), target('voice'), { recursive: true });

// No old product pages, redirects, media, JS bundles or metadata are deployed.
await writeFile(target('robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + url + '/sitemap.xml\n');
const publicPaths = ['/', '/privacy.html', '/voice/', '/voice/privacy/', '/voice/support/'];
await writeFile(target('sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + publicPaths.map(p => '  <url><loc>' + url + p + '</loc></url>').join('\n') + '\n</urlset>\n');
await writeFile(target('llms.txt'), '# Verrion Systems\n\n> Verrion Systems Ltd develops practical software, mobile applications and AI-powered services.\n\n- [Home](' + url + '/)\n- [Website privacy](' + url + '/privacy.html)\n- [Verrion Voice](' + url + '/voice/)\n\nContact: hello@verrionsystems.com\n');
assert.deepEqual((await readdir(output)).sort(), ['.nojekyll','CNAME','favicon.png','index.html','llms.txt','privacy.html','robots.txt','sitemap.xml','voice'].sort());
assert.equal(await readFile(target('CNAME'), 'utf8'), await readFile(source('CNAME'), 'utf8'));
assert(!/noindex|Verrion Voice|Athlif|Pharma Compliance Suite/.test(await readFile(target('index.html'), 'utf8')), 'Company homepage unexpectedly names a product or blocks indexing');
console.log('Corporate and Voice publication boundary validated; PCS source retained but not deployed.');
