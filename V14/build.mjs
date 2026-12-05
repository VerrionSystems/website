import assert from 'node:assert/strict';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { checkArtifact, rootFiles } from '../V12/site/scripts/artifact-policy.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const previous = path.resolve(dir, '../V12/site/root-dist');
const output = path.join(dir, 'root-dist');
const url = 'https://www.verrionsystems.com';
const source = (name) => path.join(previous, name);
const target = (name) => path.join(output, name);

// Only the existing approved, allowlisted build artifact may be carried forward.
await checkArtifact(previous);
await rm(output, { recursive: true, force: true });
await cp(previous, output, { recursive: true });
await mkdir(target('pcs'));
const original = await readFile(source('index.html'), 'utf8');
const pcs = original
  .replace('rel="canonical" href="' + url + '/"', 'rel="canonical" href="' + url + '/pcs/"')
  .replace('property="og:url" content="' + url + '/"', 'property="og:url" content="' + url + '/pcs/"');
assert.notEqual(pcs, original);
await writeFile(target('pcs/index.html'), pcs);
await cp(path.join(dir, 'index.html'), target('index.html'));
await cp(path.join(dir, 'legacy-pcs.js'), target('legacy-pcs.js'));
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

// Existing entry points and legal content remain reachable.
for (const name of ['deviation-companion.html','deviation.html','capa.html','sop-intelligence.html']) {
  const old = await readFile(source(name), 'utf8');
  await writeFile(target(name), old.replaceAll('/?item=', '/pcs/?item=').replace('rel="canonical" href="' + url + '/"', 'rel="canonical" href="' + url + '/pcs/"'));
}
const sitemap = await readFile(source('sitemap.xml'), 'utf8');
await writeFile(target('sitemap.xml'), sitemap.replace('</urlset>', '  <url><loc>' + url + '/pcs/</loc></url>\n  <url><loc>' + url + '/voice/</loc></url>\n</urlset>').replace('<lastmod>2026-11-01</lastmod>', '<lastmod>2026-12-02</lastmod>'));
await writeFile(target('llms.txt'), '# Verrion Systems\n\n> Verrion Systems Ltd develops practical software, mobile applications and AI-powered services.\n\n- [Home](' + url + '/)\n- [Privacy](' + url + '/privacy.html)\n\nContact: hello@verrionsystems.com\n');

// Explicit publication boundary: no source, lab, or exploration directories.
assert.deepEqual((await readdir(output)).sort(), [...rootFiles, 'legacy-pcs.js', 'pcs', 'voice'].sort());
assert.deepEqual(await readdir(target('pcs')), ['index.html']);
assert.equal(await readFile(target('CNAME'), 'utf8'), await readFile(source('CNAME'), 'utf8'));
for (const name of ['privacy.html','terms.html','data-handling.html','.nojekyll']) {
  assert.deepEqual(await readFile(target(name)), await readFile(source(name)), name + ' altered');
}
assert(!/noindex|Verrion Voice|Athlif|Pharma Compliance Suite/.test(await readFile(target('index.html'), 'utf8')), 'Company homepage unexpectedly names a product or blocks indexing');
console.log('Company homepage, preserved PCS page, legal pages and legacy routes validated.');
