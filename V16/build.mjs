import assert from 'node:assert/strict';
import { access, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { products } from '../V15/products.mjs';

const source = fileURLToPath(new URL('.', import.meta.url));
const base = path.resolve(source, '../V15/root-dist');
const out = path.join(source, 'root-dist');
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
const number = value => String(value).padStart(2, '0');

// Keep destinations, availability, the privacy promise and the interactive examples
// in sync with the current corporate site. Only the new editorial material lives here.
const stories = {
  athlif: {
    title: 'Your workout,', emphasis: 'on your wrist.',
    copy: 'Log a set with Athlif and your rest timer starts. Your phone stays on the bench.',
    category: 'Strength training', photo: 'training.webp', detail: 'athlif-still.webp',
  },
  voice: {
    title: 'Your words,', emphasis: 'kept private.',
    copy: 'Once the speech model downloads, Verrion Voice transcribes and cleans up your words offline.',
    category: 'Private dictation', photo: 'dictation.webp', detail: 'voice-idle.webp',
  },
};

function tab({ id, name, lead }, index) {
  const { detail, category } = stories[id];
  return `<button type="button" id="tab-${id}" role="tab" data-product="${id}"
    aria-selected="${index === 0}" aria-controls="panel-${id}"${lead ? ` aria-describedby="lead-${id}"` : ''}
    tabindex="${index === 0 ? 0 : -1}">
    <span class="thumbnail"><img src="/studio/media/${detail}" alt="" width="200" height="100"></span>
    <span>${escape(name)}<small aria-hidden="true">${escape(category)}</small></span>
  </button>`;
}

function panel({ id, name, site, lead }, index) {
  const { title, emphasis, copy, photo } = stories[id];
  return `<section class="product-copy" id="panel-${id}" role="tabpanel" aria-labelledby="tab-${id}"${index ? ' hidden' : ''}>
    <img class="portrait" src="/cinema/${photo}" alt="" width="1672" height="941" fetchpriority="${index ? 'low' : 'high'}">
    <div class="story">
      <h1>${escape(title)} <em>${escape(emphasis)}</em></h1>
      <p class="product-line">${lead ? `<strong id="lead-${id}">${escape(lead)}</strong> ` : ''}${escape(copy)}</p>
      <div class="actions">
        <button type="button" class="pill open-demo js-control" aria-haspopup="dialog" aria-controls="demo">${icon('play')}Try the demo</button>
        <a class="deep-link" href="${site}">Explore ${escape(name)} ${icon('external')}</a>
      </div>
    </div>
  </section>`;
}

function row(product) {
  const { id, mark, name, site, purpose, platform, status, privacy, support } = product;
  return `<article class="catalogue-row" id="directory-${id}">
    <h3><a href="${site}"><span class="entry-mark"><img src="${mark}" width="40" height="40" alt=""></span>${escape(name)}</a></h3>
    <p class="entry-purpose">${escape(purpose)}<small>${escape(platform)} · ${escape(status)}</small></p>
    <div class="entry-links">
      <a href="${site}">Product site ${icon('external')}</a>
      <a href="${privacy}">Privacy</a>
      ${support ? `<a href="${support}">Support</a>` : ''}
    </div>
  </article>`;
}

let html = await readFile(path.join(source, 'page.html'), 'utf8');
function insert(slot, value) {
  const token = `<!-- ${slot} -->`;
  assert(html.includes(token), 'Missing template slot ' + slot);
  html = html.replace(token, () => value);
}
insert('product-tabs', products.map(tab).join('\n'));
insert('product-panels', products.map(panel).join('\n'));
insert('product-total', number(products.length));
insert('catalogue-rows', products.map(row).join('\n'));
for (const { id, name, action, mark } of products) {
  insert(id + '-heading', `<h2><img src="${mark}" alt="" width="32" height="32">${escape(name)}</h2>`);
  insert(id + '-button', `<button type="button" class="pill demo-action" data-action="${id}"><span>${escape(action)}</span>${icon('arrow')}</button>`);
}

// Keep the V15 base intact while assembling the V16 Pages artifact.
await access(path.join(base, 'studio/studio.js'));
await rm(out, { recursive: true, force: true });
await cp(base, out, { recursive: true });
await mkdir(path.join(out, 'cinema'));
for (const file of ['cinema.css', 'cinema.js', 'media/bodoni-moda-italic.woff2', 'media/bodoni-moda-OFL.txt',
  ...products.map(({ id }) => 'media/' + stories[id].photo)]) {
  await cp(path.join(source, file), path.join(out, 'cinema', path.basename(file)));
}
await writeFile(path.join(out, 'index.html'), html);
console.log('V16 Pages artifact built in V16/root-dist.');
