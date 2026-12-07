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
      for (const width of [320, 360, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
        await page.goto(origin);
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await page.locator('[role=tab]').count(), products.length);
        for (const product of products) {
          await page.getByRole('tab', { name: product.name, exact: true }).click();
          const selected = page.getByRole('tabpanel', { name: product.name });
          assert(await selected.isVisible());
          assert.equal(await selected.getByRole('link').getAttribute('href'), product.demo);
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
      await page.getByRole('link', { name: 'Explore Verrion Voice' }).click();
      assert.equal(page.url(), origin + '/voice/#dictation');
      assert(await page.locator('#dictation').isVisible());
    } finally {
      await page.close();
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
