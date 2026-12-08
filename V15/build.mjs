import assert from 'node:assert/strict';
import { access, cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { products } from './products.mjs';

const source = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(source, '../V14/root-dist');
const out = path.join(source, 'root-dist');
const esc = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const arrow = '<span class="link-arrow" aria-hidden="true">↗</span>';
await access(path.join(base, 'voice/privacy/index.html'));
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
// Start with the validated corporate artifact so all product, legal and support links work.
await cp(base, out, { recursive: true });
await mkdir(path.join(out, 'studio'), { recursive: true });
for (const file of ['studio.css', 'studio.js']) {
  await cp(path.join(source, file), path.join(out, 'studio', file));
}
await cp(path.join(source, 'media'), path.join(out, 'studio/media'), { recursive: true });

function tab(product, i) {
  const describedBy = product.lead ? ` aria-describedby="lead-${product.id}"` : '';
  return `<button type="button" id="tab-${product.id}" role="tab" aria-selected="${i === 0}" aria-controls="panel-${product.id}"${describedBy} tabindex="${i === 0 ? 0 : -1}" data-product="${product.id}"><img src="${product.mark}" alt="" width="22" height="22">${esc(product.name)}</button>`;
}
function panel(product, i) {
  const lead = product.lead ? `<strong id="lead-${product.id}">${esc(product.lead)}</strong> ` : '';
  return `<section class="product-copy" id="panel-${product.id}" role="tabpanel" aria-labelledby="tab-${product.id}" ${i ? 'hidden' : ''}>
    <p class="product-line">${lead}${esc(product.description)}</p>
    <div class="actions"><button class="demo-action js-control" type="button" data-action="${product.id}"><span>${esc(product.action)}</span><span aria-hidden="true">→</span></button>
    <a class="deep-link" href="${product.demo}">Explore ${esc(product.name)} ${arrow}</a></div>
  </section>`;
}
function row(product) {
  return `<article class="catalogue-row" id="directory-${product.id}">
    <div class="entry-name"><span class="entry-mark"><img src="${product.mark}" width="26" height="26" alt=""></span><h3><a href="${product.site}">${esc(product.name)}</a></h3></div>
    <p class="entry-purpose">${esc(product.purpose)}<small>${esc(product.platform)} · ${esc(product.status)}</small></p>
    <div class="entry-links"><a href="${product.site}">Product site ${arrow}</a><a href="${product.privacy}">Privacy</a>${product.support ? `<a href="${product.support}">Support</a>` : ''}</div>
  </article>`;
}
const replacements = {
  'product-tabs': products.map(tab).join('\n'),
  'product-panels': products.map(panel).join('\n'),
  'catalogue-rows': products.map(row).join('\n'),
};
let page = await readFile(path.join(source, 'page.html'), 'utf8');
for (const [key, content] of Object.entries(replacements)) {
  assert(page.includes(`<!-- ${key} -->`), 'Missing template slot ' + key);
  page = page.replace(`<!-- ${key} -->`, () => content);
}
await writeFile(path.join(out, 'index.html'), page);
await writeFile(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
for (const file of ['athlif-still.webp', 'athlif-adjusted.webp', 'athlif-rest.webp', 'athlif-film.mp4', 'voice-idle.webp', 'voice-listening.webp', 'voice-inserted.webp', 'rest-digits.webp']) {
  await access(path.join(out, 'studio/media', file));
}
assert((await readdir(out)).includes('privacy.html'));
console.log('Responsive corporate preview built in V15/root-dist.');
