// Reuse the existing tabs, query-string handling, demo states, film and clipboard.
import '/studio/studio.js';

const get = id => document.getElementById(id);
const tabs = [...document.querySelectorAll('[role="tab"]')];
const activeIndex = () => tabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true');
function step(offset) {
  tabs[(activeIndex() + offset + tabs.length) % tabs.length].click();
}
get('previous-product').addEventListener('click', () => step(-1));
get('next-product').addEventListener('click', () => step(1));

// The counter follows the selected tab whether it changed via keys, touch or history.
function count() {
  const index = activeIndex();
  get('position').textContent = String(index + 1).padStart(2, '0');
  if (!tabs.includes(document.activeElement)) {
    const product = tabs[index].dataset.product;
    get('selection').textContent = get('scene-' + product).querySelector('h2').textContent + ' selected.';
  }
}
const selection = new MutationObserver(count);
for (const tab of tabs) selection.observe(tab, { attributeFilter: ['aria-selected'] });
count();

const hero = document.querySelector('.hero');
let start;
hero.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
hero.addEventListener('touchend', event => {
  if (!start) return;
  const dx = event.changedTouches[0].clientX - start.clientX;
  const dy = event.changedTouches[0].clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
}, { passive: true });

const modal = get('demo');
for (const button of document.querySelectorAll('.open-demo')) {
  button.addEventListener('click', () => {
    modal.showModal();
    modal.scrollTop = 0;
  });
}
get('close-demo').addEventListener('click', () => modal.close());
modal.addEventListener('click', event => {
  if (event.target !== modal) return;
  const bounds = modal.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) modal.close();
});
modal.addEventListener('close', () => get('watch-film').pause());

const header = document.querySelector('.masthead');
const menu = get('menu');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
const shadeHeader = () => header.classList.toggle('scrolled', window.scrollY > 24);
window.addEventListener('scroll', shadeHeader, { passive: true });
shadeHeader();

// Let the existing copy handler announce its result, then restore the compact button.
const copy = get('copy-email');
const symbol = copy.firstElementChild;
let reset;
new MutationObserver(() => {
  if (copy.contains(symbol)) return;
  clearTimeout(reset);
  reset = setTimeout(() => copy.replaceChildren(symbol), 2400);
}).observe(copy, { childList: true });
