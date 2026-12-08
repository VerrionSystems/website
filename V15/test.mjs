import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { products } from './products.mjs';

// The preview builds on the V12/V14 artifact and uses its existing browser tooling.
const site = createRequire(new URL('../V12/site/package.json', import.meta.url));
const { chromium } = site('playwright-core');
const { preview } = site('vite');
const root = fileURLToPath(new URL('.', import.meta.url));

test('the responsive products-in-use preview', async t => {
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

  await t.test('each product remains readable and goes to its own destination', async () => {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    try {
      for (const width of [320, 360, 390, 720, 721, 768, 1024, 1063, 1440]) {
        await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
        await page.goto(origin);
        await page.evaluate(() => document.fonts.ready);
        for (const column of ['.entry-purpose', '.entry-purpose small', '.entry-links a:first-child', '.entry-links a:nth-child(2)']) {
          const starts = await page.locator('.catalogue-row ' + column).evaluateAll(items => items.map(item => item.getBoundingClientRect().left));
          assert(Math.max(...starts) - Math.min(...starts) <= .5, column + ' shares a starting edge at ' + width);
        }
        assert.equal(await page.locator('[role=tab]').count(), products.length);
        for (const product of products) {
          const tab = page.getByRole('tab', { name: product.name, exact: true });
          await tab.click();
          const selected = page.getByRole('tabpanel', { name: product.name });
          assert(await selected.isVisible());
          assert.equal(await selected.getByRole('link').getAttribute('href'), product.site);
          if (product.id === 'voice') {
            const promise = selected.getByText('Your dictation stays on your phone.', { exact: true });
            assert(await promise.isVisible());
            assert.equal(await tab.getAttribute('aria-describedby'), await promise.getAttribute('id'));
            const copy = selected.locator('.product-line');
            assert.match(await copy.innerText(), /never sends your recordings or transcripts to the cloud/);
            const paragraph = await copy.boundingBox();
            const actions = await selected.locator('.actions').boundingBox();
            assert(paragraph.y >= 0 && paragraph.y + paragraph.height <= actions.y, 'Privacy precedes both Voice actions at ' + width);
            assert(paragraph.y + paragraph.height <= page.viewportSize().height, 'Privacy is in view on selection at ' + width);
          }
          assert.equal(await page.locator('figure:visible').count(), 1);
          const bounds = await page.evaluate(() => {
            const figure = document.querySelector('figure:not([hidden])');
            const stage = figure.querySelector('.picture-stage').getBoundingClientRect();
            let fullDial = true;
            if (figure.id === 'scene-athlif') {
              const image = figure.querySelector('img').getBoundingClientRect();
              const scale = Math.max(image.width / 1280, image.height / 720);
              const x = image.left + (image.width - 1280 * scale) / 2;
              const y = image.top + (image.height - 720 * scale) / 2;
              // Source bounds include the full display and the physical crown.
              fullDial = x + 420 * scale >= stage.left && x + 862 * scale <= stage.right
                && y + 108 * scale >= stage.top && y + 555 * scale <= stage.bottom;
            }
            return { viewport: innerWidth, content: document.documentElement.scrollWidth, left: stage.left, right: stage.right, fullDial };
          });
          assert(bounds.content <= bounds.viewport && bounds.left >= 0 && bounds.right <= bounds.viewport, 'Layout at ' + width);
          assert(bounds.fullDial, 'The complete clock, dial and crown fit at ' + width);
        }
        assert.equal(await page.locator('video').getAttribute('src'), null);
      }
      await page.getByRole('tab', { name: 'Verrion Voice' }).press('Home');
      assert.equal(await page.getByRole('tab', { name: 'Athlif' }).getAttribute('aria-selected'), 'true');
      await page.getByRole('tab', { name: 'Athlif' }).press('End');
      await page.reload();
      assert(await page.getByRole('tabpanel', { name: 'Verrion Voice' }).isVisible());
      await page.getByRole('button', { name: 'Try the bubble' }).click();
      await page.getByRole('button', { name: 'Confirm and insert the sample' }).click();
      assert(await page.getByText('“Send the draft on Thursday.”', { exact: true }).isVisible());
      assert(await page.getByText('Your dictation stays on your phone.', { exact: true }).isVisible());
      await page.getByRole('link', { name: 'Explore Verrion Voice' }).click();
      assert.equal(page.url(), origin + '/voice/');
      assert(await page.getByRole('heading', { level: 1, name: /Private dictation/ }).isVisible());
      assert.equal(await page.evaluate(() => window.scrollY), 0);
    } finally {
      await page.close();
    }
  });

  await t.test('each photo points to its next control on desktop and touch', async () => {
    for (const touch of [false, true]) {
      const page = await browser.newPage({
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
        await page.goto(origin + '/?product=voice#products');
        const bubble = page.locator('#bubble-spot');
        await page.waitForFunction(() => document.querySelector('#bubble-spot').getBoundingClientRect().bottom < 0);
        assert.equal(await bubble.locator('.photo-cue.in-view').count(), 0);
        await activate(await checkCue('bubble-spot', 'voice-photo', 840, 441));
        assert.equal(await bubble.getAttribute('aria-label'), 'Confirm and insert the sample');
        assert(await bubble.locator('.photo-cue').isHidden(), 'The cue waits for the photographed confirm button');
        showListeningFrame();
        await activate(await checkCue('bubble-spot', 'voice-photo', 850, 442));
        assert.equal(await page.locator('.photo-cue').count(), 0);
        assert(await page.getByText('“Send the draft on Thursday.”', { exact: true }).isVisible());
        await page.getByRole('tab', { name: 'Athlif' }).click();
        await activate(await checkCue('crown-spot', 'watch-photo', 850, 333));
        if (!touch) assert.equal(await page.evaluate(() => document.activeElement.id), 'set-spot');
        await activate(await checkCue('set-spot', 'watch-photo', 636, 442));
        assert.equal(await page.locator('.photo-cue').count(), 0);
        assert.match(await page.locator('#watch-caption').textContent(), /Set complete · Rest/);
        await page.getByRole('button', { name: 'Reset example', exact: true }).click();
        await checkCue('crown-spot', 'watch-photo', 850, 333);
      } finally {
        showListeningFrame();
        await page.close();
      }
    }
  });

  await t.test('the crown changes the logged weight and rest continues to zero', async () => {
    const page = await browser.newPage();
    try {
      await page.clock.install();
      await page.goto(origin);
      await page.getByRole('button', { name: 'Turn the watch crown to increase the weight' }).click();
      assert(await page.getByText('Bench press · 90 kg × 5', { exact: true }).isVisible());
      await page.getByRole('button', { name: 'Tap Set Complete on the watch' }).click();
      assert(await page.getByText('Set complete · Rest 2:30', { exact: true }).isVisible());
      assert.match(await page.locator('#result').textContent(), /90 kilograms/);
      await page.clock.fastForward(1100);
      assert(await page.getByText('Set complete · Rest 2:29', { exact: true }).isVisible());
      await page.getByRole('tab', { name: 'Verrion Voice' }).click();
      await page.clock.fastForward(150000);
      await page.getByRole('tab', { name: 'Athlif' }).click();
      assert(await page.getByText('Rest complete · Set two is next', { exact: true }).isVisible());
      await page.getByRole('button', { name: 'Reset example' }).click();
      assert(await page.getByText('Bench press · 87.5 kg × 5', { exact: true }).isVisible());
    } finally {
      await page.close();
    }
  });

  await t.test('the Voice bubble prompts on sight and supports both tap and held keys', async () => {
    const page = await browser.newPage({ viewport: { width: 1063, height: 751 } });
    try {
      await page.goto(origin + '/voice/');
      const bubble = page.locator('#demo-bubble');
      const phone = page.locator('#actual-phone');
      assert.equal(await bubble.evaluate(b => b.classList.contains('is-inviting')), false);
      await page.getByRole('link', { name: 'Try the bubble' }).click();
      assert.equal(new URL(page.url()).hash, '#demo-overlay');
      await page.waitForFunction(() => {
        const top = document.querySelector('#demo-overlay').getBoundingClientRect().top;
        return Math.abs(top - innerHeight * 0.48) < 6;
      });
      await page.waitForFunction(() => document.querySelector('#demo-bubble').classList.contains('is-inviting'));
      const ring = await bubble.evaluate(b => {
        const art = b.querySelector('.sim-bubble__art');
        const style = getComputedStyle(art, '::before');
        return [art.offsetWidth, b.offsetHeight, style.animationName, style.animationIterationCount];
      });
      assert.deepEqual(ring, [64, 64, 'bubble-invitation', '2']);
      await bubble.press('Enter');
      assert.equal(await phone.getAttribute('data-state'), 'listening');
      assert.equal(await bubble.evaluate(b => b.classList.contains('is-inviting')), false);
      await page.getByRole('button', { name: 'Discard dictation' }).click();
      assert.equal(await phone.getAttribute('data-state'), 'idle');
      await bubble.click();
      await page.getByRole('button', { name: 'Confirm and insert' }).click();
      assert(await page.locator('#demo-result').isVisible());
      await page.getByRole('button', { name: 'Hold to talk', exact: false }).click();
      await page.getByRole('button', { name: 'Compact dot' }).click();
      assert(await page.locator('.sim-bubble__dot').isVisible());
      assert.equal(await page.locator('#demo-bubble-cue').innerText(), 'Hold to try');
      await bubble.focus();
      await page.keyboard.down('Space');
      assert.equal(await phone.getAttribute('data-state'), 'holding');
      assert(await bubble.evaluate(b => document.activeElement === b));
      await page.keyboard.up('Space');
      assert.equal(await phone.getAttribute('data-state'), 'inserted');
      assert(await page.locator('#demo-reset').evaluate(b => document.activeElement === b));
    } finally {
      await page.close();
    }
  });

  await t.test('the Voice privacy statement and reduced-motion prompt remain visible on phones', async () => {
    const page = await browser.newPage({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce' });
    try {
      await page.goto(origin + '/voice/');
      const heading = page.locator('h1');
      assert.match(await heading.innerText(), /Private dictation\.\s+On your phone\./);
      assert.match(await page.locator('.hero-lead').innerText(), /never uploads your recordings or transcripts/);
      await page.getByRole('link', { name: 'How dictation stays private' }).click();
      assert.equal(new URL(page.url()).hash, '#privacy');
      assert.match(await page.locator('.privacy-head p').innerText(), /No cloud transcription API sits behind your microphone\./);
      assert.equal(await page.getByRole('link', { name: 'Read the full privacy policy' }).getAttribute('href'), 'privacy/');
      const bubble = page.locator('#demo-bubble');
      await bubble.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('#demo-bubble').classList.contains('is-inviting'));
      assert(await page.getByText('Tap to try', { exact: true }).isVisible());
      assert.equal(await bubble.evaluate(b => getComputedStyle(b.querySelector('.sim-bubble__art'), '::before').animationName), 'none');
      await bubble.click();
      assert.equal(await page.locator('#actual-phone').getAttribute('data-state'), 'listening');
    } finally {
      await page.close();
    }
  });

  await t.test('the film loads on request, plays inline, pauses, replays and returns to the still', async () => {
    const page = await browser.newPage();
    try {
      const filmRequests = [];
      page.on('request', request => {
        if (request.url().endsWith('/athlif-film.mp4')) filmRequests.push(request.url());
      });
      await page.goto(origin);
      assert.equal(filmRequests.length, 0);
      await page.getByRole('button', { name: 'Film · 5s' }).click();
      await page.getByRole('button', { name: 'Pause' }).click();
      assert.equal(await page.locator('.photo-cue').count(), 0);
      assert(await page.locator('video').evaluate(video => video.paused && video.playsInline));
      await page.getByRole('button', { name: 'Resume' }).click();
      await page.getByText('Bench press · 90 kg × 5', { exact: true }).waitFor();
      await page.getByRole('button', { name: 'Replay' }).waitFor({ timeout: 10000 });
      assert(await page.getByText('Set complete · Rest 2:28', { exact: true }).isVisible());
      assert(filmRequests.length > 0);
      await page.getByRole('button', { name: 'Replay' }).click();
      await page.getByRole('button', { name: 'Pause' }).waitFor();
      await page.getByRole('button', { name: 'Still', exact: true }).click();
      assert(await page.locator('video').isHidden());
      assert(await page.getByRole('button', { name: 'Turn the crown', exact: true }).isVisible());
    } finally {
      await page.close();
    }
  });
});
