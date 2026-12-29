import type { SphericalTreeElement } from '../packages/spherical-tree/dist/index';
import { chromium, type Locator, type Page } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
const browser = await chromium.launch();
function mime(path: string) {
  return path.endsWith('.js')
    ? 'text/javascript'
    : path.endsWith('.css')
      ? 'text/css'
      : 'text/html';
}
const server = createServer(async (req, res) => {
  const path = req.url === '/' ? 'index.html' : req.url!.slice(1);
  if (!/^(index\.html|assets\/[\w.-]+)$/.test(path)) return res.writeHead(404).end();
  try {
    res.setHeader('content-type', mime(path));
    res.end(await readFile(new URL('../apps/spherical-tree-demo/dist/' + path, import.meta.url)));
  } catch {
    res.writeHead(404).end();
  }
});
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(4000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  await page.goto('http://127.0.0.1:' + address.port);
  const tree = page.locator('spherical-tree');
  const nodes = tree.locator('button');
  await nodes.first().waitFor();
  assert.equal(await nodes.count(), 17);
  await tree.getByText('Bulgaria', { exact: true }).click();
  assert.equal(await page.textContent('h1'), 'Bulgaria');
  await page.selectOption('#locale', 'bg');
  assert.equal(await page.textContent('h1'), 'България');
  await page.click('#cases');
  await page.selectOption('#locale', 'de');
  await page.fill('input', 'Versand');
  assert.equal(await page.textContent('h1'), 'Versand');
  await tree.evaluate((element) => {
    const t = element as SphericalTreeElement;
    t.setCollapsed('cases1', true);
  });
  assert.equal(await nodes.count(), 14);
  await page.click('#reset');
  const box = await tree.boundingBox();
  assert.ok(box);
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  const before = await nodes.first().boundingBox();
  await page.mouse.move(x, y - 70);
  await page.mouse.down();
  await page.mouse.move(x + 50, y - 70, { steps: 5 });
  await page.mouse.up();
  await nextFrame(page);
  const after = await nodes.first().boundingBox();
  assert.ok(before && after);
  assert.ok(after.x > before.x + 30);
  await verifyRimPan(page, tree, nodes.first());
  await verifyConfiguration(page, nodes.first());
  await page.click('#reset');
  await nodes.first().focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  assert.equal(await page.textContent('h1'), 'Konten');
  await verifyDragFrameBudget(page, tree);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await verifyDenseNetwork(page, tree);
  await tree.evaluate((element) => {
    const t = element as SphericalTreeElement;
    t.lang = 'de-AT';
    t.data = {
      id: 'root',
      label: { en: 'Root', de: 'Wurzel' },
      tooltip: { en: 'Help', de: 'Hilfe' },
    };
  });
  assert.equal(await nodes.first().getAttribute('title'), 'Hilfe');
  await tree.evaluate((element) => {
    const t = element as SphericalTreeElement;
    t.translateLabel = (_label, lang) => 'Custom ' + lang;
  });
  assert.equal(await nodes.first().textContent(), 'Custom de-AT');
  assert.deepEqual(errors, []);
  console.log('Browser checks passed');
} finally {
  server.close();
  await browser.close();
}

async function verifyRimPan(page: Page, tree: Locator, root: Locator) {
  await page.click('#reset');
  const viewport = await tree.boundingBox();
  const start = await root.boundingBox();
  assert.ok(viewport && start);
  const x = viewport.x + viewport.width / 2;
  const y = viewport.y + 8;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 18, y, { steps: 3 });
  await nextFrame(page);
  const moved = await root.boundingBox();
  assert.ok(moved);
  const delta = moved.x - start.x;
  assert.ok(delta > 8 && delta < 30, 'Small motions near the rim should pan at normal speed');
  await page.mouse.move(x + viewport.width * 4, y + viewport.height * 4);
  await page.mouse.up();
  await nextFrame(page);
  const positions = await tree
    .locator('button')
    .evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().x));
  assert.ok(Math.max(...positions) - Math.min(...positions) > viewport.width * 0.15);
}

async function verifyConfiguration(page: Page, root: Locator) {
  await page.locator('.configuration summary').click();
  await page.selectOption('[data-attribute="theme"]', 'dark');
  await page.selectOption('[data-css="--tree-font-family"]', 'Georgia, serif');
  const font = await root.evaluate((button) => getComputedStyle(button).fontFamily);
  assert.match(font, /Georgia/);
  await page.check('[data-attribute="hide-edges"]');
  assert.match(
    (await page.locator('#configuration-markup').textContent()) ?? '',
    /theme="dark"[\s\S]*hide-edges/,
  );
  await page.locator('.configuration summary').click();
}

async function verifyDenseNetwork(page: Page, tree: Locator) {
  await page.selectOption('#locale', 'en');
  await page.click('#network');
  assert.equal(await tree.locator('button').count(), 517);
  assert.ok((await tree.locator('.compact').count()) > 200);
  assert.match(await page.locator('footer').innerText(), /517 nodes/);

  const search = page.locator('input[type=search]');
  await search.fill('ber-sortation-2');
  assert.equal(await page.locator('h1').innerText(), 'BER · Sortation 2');
  await page.locator('#path').getByRole('button', { name: 'Berlin', exact: true }).click();
  assert.equal(await page.locator('h1').innerText(), 'Berlin');

  await page.selectOption('#locale', 'de');
  await search.fill('ber · sortierung 3');
  assert.equal(await page.locator('h1').innerText(), 'BER · Sortierung 3');
  await search.fill('ofi');
  await search.press('Enter');
  assert.equal(await page.locator('h1').innerText(), 'Sofia');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

/** Simulate a burst of input faster than the display can paint. */
async function verifyDragFrameBudget(page: Page, tree: Locator) {
  await page.click('#network');
  const canvas = tree.locator('canvas');
  await canvas.scrollIntoViewIfNeeded();
  const bounds = await canvas.boundingBox();
  assert.ok(bounds);
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + 12;
  const root = tree.locator('button').first();
  const before = await root.boundingBox();
  assert.ok(before);

  await canvas.evaluate((element) =>
    element.addEventListener(
      'pointerdown',
      (event) => {
        element.dataset.testPointer = String((event as PointerEvent).pointerId);
      },
      { once: true },
    ),
  );
  await page.mouse.move(x, y);
  await page.mouse.down();
  try {
    const draws = await canvas.evaluate(
      async (element, { x, y }) => {
        const context = (element as HTMLCanvasElement).getContext('2d')!;
        const clear = context.clearRect;
        let draws = 0;
        context.clearRect = function (...args) {
          draws++;
          clear.apply(this, args);
        };
        try {
          for (let i = 1; i <= 12; i++) {
            element.dispatchEvent(
              new PointerEvent('pointermove', {
                pointerId: Number(element.dataset.testPointer),
                clientX: x + i * 5,
                clientY: y,
              }),
            );
          }
          const synchronous = draws;
          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
          const marker = (element.getRootNode() as ShadowRoot).querySelector('button.compact')!;
          return {
            synchronous,
            afterFrame: draws,
            markerVisibility: getComputedStyle(marker).visibility,
          };
        } finally {
          context.clearRect = clear;
        }
      },
      { x, y },
    );
    assert.deepEqual(draws, { synchronous: 0, afterFrame: 1, markerVisibility: 'hidden' });
  } finally {
    await page.mouse.up();
  }
  await nextFrame(page);
  assert.equal(
    await tree
      .locator('.compact')
      .first()
      .evaluate((button) => getComputedStyle(button).visibility),
    'visible',
  );
  const after = await root.boundingBox();
  assert.ok(
    after && after.x - before.x > 30,
    'The rendered camera must include the full pointer burst',
  );
}

async function nextFrame(page: Page) {
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
}
