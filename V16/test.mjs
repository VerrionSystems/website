import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { products } from '../V15/products.mjs';

const site = createRequire(new URL('../V12/site/package.json', import.meta.url));
const { chromium } = site('playwright-core');
const { preview } = site('vite');
const root = fileURLToPath(new URL('.', import.meta.url));
const trigger = page => page.getByRole('tabpanel').getByRole('button', { name: 'Try the demo' });
const tab = (page, name) => page.getByRole('tab', { name, exact: true });

async function checkDirectory(page) {
  for (const product of products) {
    const row = page.locator('#directory-' + product.id);
    assert(await row.isVisible());
    assert.equal(await row.getByRole('link', { name: product.name, exact: true }).getAttribute('href'), product.site);
    const links = await row.locator('.entry-links a:visible').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')));
    assert.deepEqual(links, [product.site, product.privacy, product.support].filter(Boolean));
    assert((await row.innerText()).includes(product.status));
  }
  for (const column of ['.entry-purpose', '.entry-purpose small', '.entry-links a:first-child', '.entry-links a:nth-child(2)']) {
    const lefts = await page.locator('.catalogue-row ' + column).evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().left));
    assert.equal(lefts.length, products.length);
    assert(Math.max(...lefts) - Math.min(...lefts) <= .5, column + ' shares a starting edge at ' + page.viewportSize().width);
  }
}

async function openDemo(page) {
  await trigger(page).click();
  const dialog = page.locator('#demo');
  await dialog.waitFor();
  assert(await dialog.evaluate(element => element.matches(':modal') && element.contains(document.activeElement)));
  assert.equal(await dialog.locator('figure:visible').count(), 1);
}

async function closeDemo(page, escape = false) {
  if (escape) await page.keyboard.press('Escape');
  else await page.locator('#close-demo').click();
  await page.locator('#demo').waitFor({ state: 'hidden' });
  assert(await trigger(page).evaluate(button => button === document.activeElement), 'Focus returns to the demo trigger');
}

test('cinematic corporate homepage', async t => {
  const server = await preview({
    root, configFile: false, logLevel: 'silent', build: { outDir: 'root-dist' },
    preview: { host: '127.0.0.1', port: 0, open: false },
  });
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  const browser = await chromium.launch(process.env.CHROME_BIN
    ? { executablePath: process.env.CHROME_BIN }
    : { channel: 'chrome' });
  t.after(() => browser.close());

  async function visit(t, path = '/', options = {}) {
    const page = await browser.newPage({ reducedMotion: 'reduce', ...options });
    const errors = [];
    page.setDefaultTimeout(10000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    t.after(async () => {
      await page.close();
      assert.deepEqual(errors, [], 'No browser errors on ' + path);
    });
    await page.goto(origin + path);
    await page.evaluate(() => document.fonts.ready);
    return page;
  }

  await t.test('the catalogue, Voice promise and complete watch fit at every breakpoint', async t => {
    const page = await visit(t);
    for (const width of [320, 360, 390, 720, 721, 768, 1024, 1063, 1440]) {
      const height = width < 600 ? 844 : 900;
      await page.setViewportSize({ width, height });
      await checkDirectory(page);
      assert.equal(await page.getByRole('tab').count(), products.length);
      for (const product of products) {
        const choice = tab(page, product.name);
        await choice.click();
        const selected = page.getByRole('tabpanel', { name: product.name });
        assert.equal(await selected.getByRole('link').getAttribute('href'), product.site);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No overflow at ' + width);
        if (product.id === 'voice') {
          const promise = selected.getByText(product.lead, { exact: true });
          assert(await promise.isVisible());
          assert.equal(await choice.getAttribute('aria-describedby'), await promise.getAttribute('id'));
          const copy = selected.locator('.product-line');
          assert.match(await copy.innerText(), /offline/i);
          const paragraph = await copy.boundingBox();
          const actions = await selected.locator('.actions').boundingBox();
          assert(paragraph.y >= 0 && paragraph.y + paragraph.height <= Math.min(height, actions.y) + .5,
            'Voice privacy is visible above both actions at ' + width);
        }
        await openDemo(page);
        const scene = page.locator('#scene-' + product.id);
        assert(await scene.isVisible());
        const frame = await scene.locator('.picture-stage').boundingBox();
        assert(frame.x >= 0 && frame.x + frame.width <= width && frame.y >= 0 && frame.y + frame.height <= height,
          'The product photo fits at ' + width);
        assert(await page.locator('#demo').evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth));
        if (product.id === 'athlif') {
          const image = await page.locator('#watch-photo').boundingBox();
          const scale = Math.max(image.width / 1280, image.height / 720);
          const x = image.x + (image.width - 1280 * scale) / 2;
          const y = image.y + (image.height - 720 * scale) / 2;
          assert(x + 420 * scale >= frame.x && x + 862 * scale <= frame.x + frame.width
            && y + 108 * scale >= frame.y && y + 555 * scale <= frame.y + frame.height,
            'The complete clock, dial and crown fit at ' + width);
        }
        await closeDemo(page);
      }
    }
    assert.equal(await page.locator('#watch-film').getAttribute('src'), null);
  });

  await t.test('on short phones the switcher stays put and the demo controls fit without scrolling', async t => {
    const page = await visit(t, '/', { isMobile: true, hasTouch: true });
    for (const [width, height] of [[320, 568], [360, 633], [390, 844], [568, 320], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => window.scrollTo(0, 0));
      const switcher = page.locator('.switcher');
      const start = await switcher.boundingBox();
      for (const product of products) {
        await tab(page, product.name).tap();
        const bounds = await switcher.boundingBox();
        assert(Math.abs(start.y - bounds.y) < 1 && bounds.y + bounds.height <= height + 1, 'Stable tabs at ' + width);
        const link = await page.getByRole('tabpanel').getByRole('link').boundingBox();
        assert(link.x + link.width <= width, 'The product link fits');
        await openDemo(page);
        const dialog = page.locator('#demo');
        assert(await dialog.evaluate(node => node.scrollHeight <= node.clientHeight + 1), 'Demo fits at ' + width);
        await closeDemo(page);
      }
    }
  });

  await t.test('phone gestures switch products and the menu supports Escape and anchor navigation', async t => {
    const page = await visit(t, '/', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const swipe = (dx, dy) => page.locator('.hero').evaluate((hero, { dx, dy }) => {
      const finger = (x, y) => new Touch({ identifier: 1, target: hero, clientX: x, clientY: y });
      hero.dispatchEvent(new TouchEvent('touchstart', { touches: [finger(260, 240)] }));
      hero.dispatchEvent(new TouchEvent('touchend', { changedTouches: [finger(260 + dx, 240 + dy)] }));
    }, { dx, dy });
    await swipe(-80, 160);
    assert.equal(await tab(page, 'Athlif').getAttribute('aria-selected'), 'true');
    await swipe(-140, 10);
    assert.equal(await tab(page, 'Verrion Voice').getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('#selection').textContent(), 'Verrion Voice selected.');
    const menu = page.getByRole('button', { name: 'Menu' });
    await menu.tap();
    await page.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    assert(await menu.evaluate(button => button === document.activeElement));
    await menu.tap();
    await page.getByRole('link', { name: 'Products', exact: true }).tap();
    await page.waitForURL(origin + '/?product=voice#products');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    const heading = await page.locator('#products h2').boundingBox();
    const header = await page.locator('.masthead').boundingBox();
    assert(heading.y >= header.height && heading.y < 844, 'Header does not obscure the directory');
  });

  await t.test('manual controls wrap, keyboard choice survives reload, Voice opens at the top', async t => {
    const page = await visit(t);
    const selected = async (name, id) => {
      assert.equal(await tab(page, name).getAttribute('aria-selected'), 'true');
      assert.equal(new URL(page.url()).searchParams.get('product'), id);
      assert(await page.getByRole('tabpanel', { name }).isVisible());
    };
    await page.locator('#previous-product').click();
    await selected('Verrion Voice', 'voice');
    await page.locator('#next-product').click();
    await selected('Athlif', 'athlif');
    await tab(page, 'Athlif').press('ArrowRight');
    await selected('Verrion Voice', 'voice');
    await tab(page, 'Verrion Voice').press('Home');
    await selected('Athlif', 'athlif');
    await tab(page, 'Athlif').press('End');
    await page.reload();
    await selected('Verrion Voice', 'voice');
    await openDemo(page);
    await page.getByRole('button', { name: 'Try the bubble' }).click();
    await page.getByRole('button', { name: 'Confirm and insert the sample' }).click();
    assert(await page.getByText('“Send the draft on Thursday.”', { exact: true }).isVisible());
    await closeDemo(page, true);
    await page.getByRole('link', { name: 'Explore Verrion Voice' }).click();
    await page.waitForURL(origin + '/voice/');
    assert(await page.getByRole('heading', { level: 1, name: /Private dictation/ }).isVisible());
    assert.equal(await page.evaluate(() => window.scrollY), 0);
  });

  await t.test('each photo points to its next control on desktop and touch', async t => {
    for (const touch of [false, true]) {
      const page = await visit(t, '/?product=voice', {
        viewport: touch ? { width: 360, height: 633 } : { width: 1063, height: 751 },
        hasTouch: touch, isMobile: touch, reducedMotion: touch ? 'reduce' : 'no-preference',
      });
      async function checkCue(buttonId, imageId, sourceX, sourceY) {
        const button = page.locator('#' + buttonId);
        const ring = button.locator('.photo-cue');
        await ring.scrollIntoViewIfNeeded();
        await button.locator('.photo-cue.in-view').waitFor();
        const metrics = await ring.evaluate(async (element, { imageId, sourceX, sourceY }) => {
          const image = document.getElementById(imageId);
          await image.decode();
          const frame = image.getBoundingClientRect();
          const scale = Math.max(frame.width / image.naturalWidth, frame.height / image.naturalHeight);
          const x = frame.left + frame.width / 2 + (sourceX - image.naturalWidth / 2) * scale;
          const y = frame.top + frame.height / 2 + (sourceY - image.naturalHeight / 2) * scale;
          const bounds = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          const pulse = getComputedStyle(element, '::after');
          return {
            dx: bounds.left + bounds.width / 2 - x, dy: bounds.top + bounds.height / 2 - y,
            round: Math.abs(bounds.width - bounds.height) < .5 && pulse.borderRadius === '50%',
            hairline: pulse.borderTopWidth === '1px' && style.borderTopWidth === '0px' && pulse.boxShadow === 'none',
            hit: document.elementFromPoint(x, y)?.id,
            motion: pulse.animationName, cycles: pulse.animationIterationCount,
          };
        }, { imageId, sourceX, sourceY });
        assert(Math.abs(metrics.dx) < 2 && Math.abs(metrics.dy) < 2, buttonId + ' is centred on the photographed control');
        assert(metrics.round && metrics.hairline, buttonId + ' has one fine circular outline');
        assert.equal(metrics.hit, buttonId);
        assert.equal(metrics.motion, touch ? 'none' : 'photo-pulse');
        if (!touch) assert.equal(metrics.cycles, '2');
        assert.equal(await page.locator('.photo-cue').count(), 1);
        return button;
      }
      const activate = button => touch ? button.tap() : button.press('Enter');
      let showListeningFrame;
      const listeningFrame = new Promise(resolve => { showListeningFrame = resolve; });
      try {
        await page.route('**/voice-listening.webp', async route => { await listeningFrame; await route.continue(); });
        const bubble = page.locator('#bubble-spot');
        assert(await bubble.isHidden());
        assert.equal(await bubble.locator('.photo-cue.in-view').count(), 0);
        await openDemo(page);
        await activate(await checkCue('bubble-spot', 'voice-photo', 840, 441));
        assert.equal(await bubble.getAttribute('aria-label'), 'Confirm and insert the sample');
        assert(await bubble.locator('.photo-cue').isHidden(), 'The cue waits for the photographed confirm button');
        showListeningFrame();
        await activate(await checkCue('bubble-spot', 'voice-photo', 850, 442));
        assert.equal(await page.locator('.photo-cue').count(), 0);
        assert(await page.getByText('“Send the draft on Thursday.”', { exact: true }).isVisible());
        await closeDemo(page);
        await tab(page, 'Athlif').click();
        await openDemo(page);
        await activate(await checkCue('crown-spot', 'watch-photo', 850, 333));
        if (!touch) assert.equal(await page.evaluate(() => document.activeElement.id), 'set-spot');
        await activate(await checkCue('set-spot', 'watch-photo', 636, 442));
        assert.equal(await page.locator('.photo-cue').count(), 0);
        assert.match(await page.locator('#watch-caption').textContent(), /Set complete · Rest/);
        await page.getByRole('button', { name: 'Reset example', exact: true }).click();
        await checkCue('crown-spot', 'watch-photo', 850, 333);
      } finally {
        showListeningFrame();
      }
    }
  });

  await t.test('rest counts down after closing the demo and switching products', async t => {
    const page = await visit(t);
    await page.clock.install();
    await openDemo(page);
    await page.getByRole('button', { name: 'Turn the watch crown to increase the weight' }).click();
    const caption = page.locator('#watch-caption');
    assert.equal(await caption.textContent(), 'Bench press · 90 kg × 5');
    await page.getByRole('button', { name: 'Tap Set Complete on the watch' }).click();
    assert.equal(await caption.textContent(), 'Set complete · Rest 2:30');
    assert.match(await page.locator('#result').textContent(), /90 kilograms/);
    await page.clock.fastForward(1100);
    assert.equal(await caption.textContent(), 'Set complete · Rest 2:29');
    await closeDemo(page);
    await tab(page, 'Verrion Voice').click();
    await page.clock.fastForward(150000);
    await tab(page, 'Athlif').click();
    await openDemo(page);
    assert.equal(await caption.textContent(), 'Rest complete · Set two is next');
    await page.getByRole('button', { name: 'Reset example' }).click();
    assert.equal(await caption.textContent(), 'Bench press · 87.5 kg × 5');
  });

  await t.test('film is opt-in, plays inline, pauses on close, replays and returns to the still', async t => {
    const page = await visit(t);
    const video = page.locator('#watch-film');
    const button = name => page.getByRole('button', { name, exact: true });
    await openDemo(page);
    assert.equal(await video.getAttribute('src'), null);
    assert(!await page.evaluate(() => performance.getEntriesByType('resource').some(e => e.name.endsWith('athlif-film.mp4'))));
    await button('Film · 5s').click();
    await button('Pause').click();
    assert.equal(await page.locator('.photo-cue').count(), 0);
    assert(await video.evaluate(v => v.paused && v.playsInline));
    await button('Resume').click();
    await page.getByText('Bench press · 90 kg × 5', { exact: true }).waitFor();
    await button('Replay').waitFor();
    assert.equal(await page.locator('#watch-caption').textContent(), 'Set complete · Rest 2:28');
    await button('Replay').click();
    await button('Pause').waitFor();
    await button('Still').click();
    assert(await video.isHidden());
    assert(await button('Turn the crown').isVisible());
    await button('Film · 5s').click();
    await button('Pause').waitFor();
    await closeDemo(page, true);
    await page.waitForFunction(() => document.querySelector('#watch-film').paused);
  });

  await t.test('navigation and copy address work, including the contact link', async t => {
    const page = await visit(t);
    for (const id of ['products', 'approach', 'contact']) {
      await page.locator('nav a[href="#' + id + '"]').click();
      await page.waitForURL(origin + '/#' + id);
      await page.waitForFunction(id => {
        const target = document.getElementById(id).getBoundingClientRect();
        return target.top < innerHeight && target.bottom > 0;
      }, id);
    }
    const email = 'hello@verrionsystems.com';
    assert(await page.locator('#contact a[href="mailto:' + email + '"]').isVisible());
    // Exercise the copy handler without changing the developer's clipboard.
    await page.evaluate(() => {
      navigator.clipboard.writeText = async value => { window.copiedText = value; };
    });
    await page.locator('#copy-email').click();
    assert.equal(await page.evaluate(() => window.copiedText), email);
    assert(await page.locator('footer a[href="/privacy.html"]').isVisible());
  });

  await t.test('all product destinations stay available without JavaScript', async t => {
    const page = await visit(t, '/', { javaScriptEnabled: false, viewport: { width: 360, height: 740 } });
    await checkDirectory(page);
    assert.equal(await page.getByRole('tab').count(), 0);
    assert(await trigger(page).isHidden());
    assert(await page.locator('#demo').isHidden());
  });
});
