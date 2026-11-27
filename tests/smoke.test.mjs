import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const prefix = '/discipline-website/';
const api = 'https://clarity-api.tjagent.cc/discipline/v1/waitlist';
const evidence = path.resolve(process.env.EVIDENCE_DIR || path.join(root, '..', 'discipline-website-evidence', '2026-11-27-promotional'));
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const report = { scope: 'Local Chromium; API fixtures only; no live signup', viewports: [], screenshots: [], checks: [] };

async function serve() {
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      if (!url.pathname.startsWith(prefix)) {
        response.writeHead(404).end();
        return;
      }
      let relative = decodeURIComponent(url.pathname.slice(prefix.length));
      if (relative.endsWith('/') || !relative) relative += 'index.html';
      const target = path.resolve(root, relative);
      if (!target.startsWith(root + path.sep)) {
        response.writeHead(403).end();
        return;
      }
      const body = await readFile(target);
      response.writeHead(200, { 'Content-Type': mime[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { server, origin: `http://127.0.0.1:${server.address().port}` };
}

async function screenshot(page, name) {
  const destination = path.join(evidence, name);
  await page.screenshot({ path: destination, fullPage: true });
  const bytes = await readFile(destination);
  report.screenshots.push({ path: destination, viewport: await page.evaluate(() => ({ width: innerWidth, height: innerHeight })), sha256: createHash('sha256').update(bytes).digest('hex') });
}

async function settled(page) {
  await page.locator('#waitlist-submit:not([disabled])').waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Trigger below-fold assets before awaiting decode; lazy loading must not hang the gate.
    for (const image of document.images) image.loading = 'eager';
    await Promise.race([
      Promise.all([...document.images].map(image => image.decode())),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Preview images did not load')), 10000)),
    ]);
  });
}

async function geometry(page, expectedWidth) {
  const result = await page.evaluate(() => ({
    width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    clipped: [...document.querySelectorAll('input, button, footer a')].filter(element => {
      const box = element.getBoundingClientRect();
      return box.width && (box.x < 0 || box.right > innerWidth + 1 || box.width < 48 || box.height < 48);
    }).map(element => element.id || element.textContent),
    wraps: [...document.querySelectorAll('button, footer a')].filter(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return [...range.getClientRects()].filter(rect => rect.width > 0).length > 1;
    }).map(element => element.textContent),
  }));
  assert.equal(result.width, expectedWidth);
  assert.ok(result.scrollWidth <= expectedWidth, JSON.stringify(result));
  assert.deepEqual(result.clipped, []);
  assert.deepEqual(result.wraps, []);
  return result;
}

await test('Discipline waitlist: responsive, accessible, honest and bounded', { timeout: 120_000 }, async t => {
  await mkdir(evidence, { recursive: true });
  // Fails before implementation rather than accepting a static-server 404.
  assert.match(await readFile(path.join(root, 'index.html'), 'utf8'), /Turn “I will”/);
  const { server, origin } = await serve();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  const unexpected = [];
  const errors = [];
  try {
    async function context(options = {}) {
      const current = await browser.newContext(options);
      await current.route('**/*', async route => {
        if (route.request().url().startsWith(origin + '/')) return route.continue();
        if (route.request().url() === api) return route.fulfill({ status: 500, body: '{}' });
        unexpected.push(route.request().url());
        return route.abort();
      });
      current.on('page', page => page.on('pageerror', error => errors.push(error.message)));
      return current;
    }
    const current = await context();
    const page = await current.newPage();
    for (const width of [320, 375, 414, 768, 1440]) {
      await t.test(`root layout at ${width}px`, async () => {
        await page.setViewportSize({ width, height: width >= 768 ? 960 : 812 });
        await page.goto(origin + prefix);
        await settled(page);
        assert.match(await page.locator('h1').innerText(), /Turn “I will”\s*into “I did”\./);
        assert.equal(await page.locator('form').count(), 1);
        assert.equal(await page.locator('iframe, video').count(), 0);
        assert.equal(await page.locator('.product-preview .app-preview').count(), 2);
        assert.equal(await page.locator('.product-preview figcaption').count(), 2);
        assert.match(await page.locator('.hero-copy').innerText(), /Free to join/);
        assert.equal(await page.locator('#waitlist-submit').innerText(), 'Notify me at launch');
        assert.match(await page.locator('.platforms').innerText(), /Coming to\s+Android\s+iOS/);
        assert.equal(await page.getByLabel('Email address', { exact: true }).getAttribute('autocomplete'), 'email');
        report.viewports.push(await geometry(page, width));
        await screenshot(page, `root-${width}.png`);
      });
    }
    await t.test('genuine preview images load at their declared aspect ratios', async () => {
      await page.goto(origin + prefix);
      await settled(page);
      const images = await page.locator('.app-preview').evaluateAll(nodes => nodes.map(image => ({
        loaded: image.complete && image.naturalWidth > 0,
        declared: Number(image.getAttribute('width')) / Number(image.getAttribute('height')),
        actual: image.naturalWidth / image.naturalHeight,
        alt: image.alt,
      })));
      assert.equal(images.length, 2);
      for (const image of images) {
        assert.equal(image.loaded, true);
        assert.ok(Math.abs(image.declared - image.actual) < .001, JSON.stringify(image));
        assert.match(image.alt, /development preview/i);
      }
    });
    await t.test('later invitation returns to the one email field; preview and FAQ are ungated', async () => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(origin + prefix);
      await settled(page);
      let requests = 0;
      await page.route(api, route => { requests++; return route.abort(); });
      await page.locator('.closing .cta-link').click();
      assert.equal(await page.locator(':focus').getAttribute('id'), 'email');
      assert.equal(await page.locator('form').count(), 1);
      assert.match(await page.locator('.useful-plan').innerText(), /read 10 pages/i);
      await page.getByText('What emails will I get?', { exact: true }).click();
      assert.match(await page.locator('details[open]').innerText(), /doesn’t commit you to a purchase/);
      assert.equal(requests, 0);
      await page.unroute(api);
    });
    await t.test('keyboard focus and visible input outline', async () => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(origin + prefix);
      await settled(page);
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('class'), 'skip-link');
      for (let step = 0; step < 8 && await page.locator(':focus').getAttribute('id') !== 'email'; step++) await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'), 'email');
      const style = await page.locator('#email').evaluate(element => {
        const s = getComputedStyle(element); return { outline: s.outlineStyle, width: parseFloat(s.outlineWidth) };
      });
      assert.notEqual(style.outline, 'none');
      assert.ok(style.width >= 2);
      await screenshot(page, 'focus-375.png');
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'), 'waitlist-submit');
    });
    await t.test('invalid input stays local; no network dispatch', async () => {
      let requests = 0;
      await page.route(api, route => { requests++; return route.fulfill({ status: 200, body: '{"accepted":true}' }); });
      await page.locator('#email').fill('not-an-email');
      await page.locator('#waitlist-submit').click();
      assert.equal(requests, 0);
      assert.equal(await page.locator(':focus').getAttribute('id'), 'email');
      assert.equal(await page.locator('#email').getAttribute('aria-invalid'), 'true');
      assert.match(await page.locator('#waitlist-status').innerText(), /valid email address/);
      await screenshot(page, 'invalid-375.png');
      await page.unroute(api);
    });
    await t.test('intentional submit, exact payload, one dispatch while pending, confirmed success', async () => {
      await page.goto(origin + prefix);
      await settled(page);
      let requests = 0;
      let release;
      const held = new Promise(resolve => { release = resolve; });
      await page.route(api, async route => {
        requests++;
        assert.deepEqual(route.request().postDataJSON(), { email: 'test@example.com', source: 'discipline', consent: true, website: '' });
        assert.equal(route.request().method(), 'POST');
        await held;
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{"accepted":true}' });
      });
      await page.locator('#email').fill('test@example.com');
      assert.equal(requests, 0, 'typing does not submit');
      await page.locator('#waitlist-submit').click();
      await page.locator('#waitlist-submit:disabled').waitFor();
      assert.equal(await page.locator('#waitlist-submit').innerText(), 'Joining…');
      await page.locator('form').evaluate(form => {
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      });
      assert.equal(requests, 1);
      await screenshot(page, 'loading-375.png');
      release();
      await page.locator('form[data-state="success"]').waitFor();
      assert.match(await page.locator('#waitlist-status').innerText(), /You’re on the list/);
      assert.equal(await page.locator(':focus').getAttribute('id'), 'waitlist-status');
      assert.equal(await page.locator('#waitlist-submit').isDisabled(), true);
      assert.equal(await page.locator('#email').getAttribute('readonly'), '');
      assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
      assert.deepEqual(await current.cookies(), []);
      await screenshot(page, 'success-375.png');
      await page.unroute(api);
    });
    for (const scenario of [
      { name: 'server error', status: 503, body: '{}', expected: /couldn’t confirm/ },
      { name: 'malformed body', status: 200, body: 'not-json', expected: /couldn’t confirm/ },
      { name: 'accepted false', status: 200, body: '{"accepted":false}', expected: /couldn’t confirm/ },
      { name: 'accepted string', status: 200, body: '{"accepted":"true"}', expected: /couldn’t confirm/ },
      { name: 'wrong success code', status: 201, body: '{"accepted":true}', expected: /couldn’t confirm/ },
      { name: 'rate limited', status: 429, body: '{}', expected: /wait a few minutes/ },
      { name: 'validation rejected', status: 400, body: '{}', expected: /email address/ },
      { name: 'network failure', abort: true, expected: /couldn’t confirm/ },
    ]) {
      await t.test(`${scenario.name} never claims saved`, async () => {
        await page.goto(origin + prefix);
        await settled(page);
        let requests = 0;
        await page.route(api, route => {
          requests++;
          return scenario.abort ? route.abort('failed') : route.fulfill({ status: scenario.status, contentType: 'application/json', body: scenario.body });
        });
        await page.locator('#email').fill('test@example.com');
        await page.locator('#waitlist-submit').click();
        await page.locator('form[data-state="error"]').waitFor();
        const text = await page.locator('#waitlist-status').innerText();
        assert.match(text, scenario.expected);
        assert.doesNotMatch(text, /You’re on the list/);
        assert.equal(await page.locator('#waitlist-submit').isEnabled(), true);
        assert.equal(await page.locator('#email').inputValue(), 'test@example.com');
        assert.equal(requests, 1);
        await page.waitForTimeout(100);
        assert.equal(requests, 1, 'no automatic retry');
        if (scenario.name === 'server error') await screenshot(page, 'error-375.png');
        await page.unroute(api);
      });
    }
    await t.test('an explicit retry after an uncertain failure can succeed', async () => {
      await page.goto(origin + prefix);
      await settled(page);
      let requests = 0;
      await page.route(api, route => {
        requests++;
        return route.fulfill({ status: requests === 1 ? 503 : 200, contentType: 'application/json', body: requests === 1 ? '{}' : '{"accepted":true}' });
      });
      await page.locator('#email').fill('test@example.com');
      await page.locator('#waitlist-submit').click();
      await page.locator('form[data-state="error"]').waitFor();
      assert.equal(requests, 1);
      await page.locator('#waitlist-submit').click();
      await page.locator('form[data-state="success"]').waitFor();
      assert.equal(requests, 2);
      await page.unroute(api);
    });
    await t.test('fetch and response body share a real 12-second deadline even if abort is ignored', async () => {
      const timeoutContext = await context({ viewport: { width: 375, height: 812 } });
      await timeoutContext.addInitScript(() => {
        const original = window.fetch.bind(window);
        window.__waitlistCalls = [];
        window.fetch = (url, options) => {
          if (!String(url).includes('/discipline/v1/waitlist')) return original(url, options);
          window.__waitlistCalls.push({
            credentials: options.credentials, redirect: options.redirect,
            cache: options.cache, mode: options.mode, referrerPolicy: options.referrerPolicy,
            body: JSON.parse(options.body), aborted: false,
          });
          const call = window.__waitlistCalls.at(-1);
          options.signal.addEventListener('abort', () => { call.aborted = true; });
          // Ignore abort deliberately: alternate between stalled headers and body.
          if (window.__stallHeaders) return new Promise(() => {});
          return Promise.resolve({ status: 200, json: () => new Promise(resolve => { window.__releaseBody = resolve; }) });
        };
      });
      const pending = await timeoutContext.newPage();
      for (const stallHeaders of [false, true]) {
        await pending.goto(origin + prefix);
        await settled(pending);
        await pending.evaluate(value => { window.__stallHeaders = value; }, stallHeaders);
        await pending.locator('#email').fill('test@example.com');
        const start = Date.now();
        await pending.locator('#waitlist-submit').click();
        await pending.locator('form[data-state="error"]').waitFor({ timeout: 14_000 });
        const elapsed = Date.now() - start;
        assert.ok(elapsed >= 11_700 && elapsed < 14_000, `deadline ${elapsed}ms`);
        const calls = await pending.evaluate(() => window.__waitlistCalls);
        assert.equal(calls.length, 1);
        assert.equal(calls[0].credentials, 'omit');
        assert.equal(calls[0].redirect, 'error');
        assert.equal(calls[0].cache, 'no-store');
        assert.equal(calls[0].mode, 'cors');
        assert.equal(calls[0].referrerPolicy, 'no-referrer');
        assert.equal(calls[0].aborted, true);
        assert.match(await pending.locator('#waitlist-status').innerText(), /may have been added/);
        if (!stallHeaders) {
          await pending.evaluate(() => window.__releaseBody({ accepted: true }));
          await pending.waitForTimeout(100);
          assert.equal(await pending.locator('form').getAttribute('data-state'), 'error', 'a late success must not replace the terminal uncertain result');
        }
        report.checks.push({ name: stallHeaders ? 'stalled headers deadline' : 'stalled body deadline', elapsed });
      }
      await screenshot(pending, 'timeout-375.png');
      await timeoutContext.close();
    });
    await t.test('no JavaScript: genuinely disabled and honest, no email transmitted', async () => {
      const nojs = await context({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
      const disabled = await nojs.newPage();
      let requests = 0;
      await disabled.route(api, route => { requests++; return route.abort(); });
      await disabled.goto(origin + prefix);
      assert.equal(await disabled.locator('#waitlist-submit').isDisabled(), true);
      assert.equal(await disabled.locator('#email').isDisabled(), true);
      assert.match(await disabled.locator('#javascript-note').innerText(), /JavaScript/);
      assert.equal(requests, 0);
      await screenshot(disabled, 'nojs-375.png');
      await nojs.close();
    });
    for (const name of ['privacy', 'support']) {
      await t.test(`${name} page routes, focus and narrow reflow`, async () => {
        await page.setViewportSize({ width: 320, height: 812 });
        await page.goto(origin + prefix + name + '/');
        assert.equal(await page.locator('h1').innerText(), name === 'privacy' ? 'Waitlist privacy' : 'Support');
        assert.equal((await page.locator('link[rel="canonical"]').getAttribute('href')), `https://teejay.dev${prefix}${name}/`);
        assert.ok(await page.getByRole('link', { name: /Discipline/ }).count());
        await geometry(page, 320);
        await screenshot(page, `${name}-320.png`);
        if (name === 'privacy') assert.match(await page.locator('main').innerText(), /365 days/);
        assert.match(await page.locator('main').innerText(), /changeengine64@gmail\.com/);
      });
    }
    await t.test('200% text reflows without clipped primary controls', async () => {
      await page.goto(origin + prefix);
      await settled(page);
      await page.setViewportSize({ width: 320, height: 812 });
      await page.addStyleTag({ content: 'html { font-size: 200%; }' });
      const widths = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
      assert.ok(widths.scrollWidth <= widths.width, JSON.stringify(widths));
      const button = await page.locator('#waitlist-submit').boundingBox();
      assert.ok(button.x >= 0 && button.x + button.width <= 321);
      const clippedText = await page.locator('.wordmark, button').evaluateAll(elements => elements.filter(element => {
        const box = element.getBoundingClientRect();
        return element.scrollWidth > element.clientWidth + 1 || box.x < 0 || box.right > innerWidth + 1;
      }).map(element => element.textContent));
      assert.deepEqual(clippedText, [], 'enlarged text must remain visible, not merely clipped at the page edge');
      await screenshot(page, 'text-200-320.png');
    });
    await t.test('all internal linked pages and assets resolve under the project prefix', async () => {
      for (const route of ['', 'privacy/', 'support/', '404.html']) {
        await page.goto(origin + prefix + route);
        const links = await page.locator('[href], [src]').evaluateAll(elements => elements.flatMap(element => [element.getAttribute('href'), element.getAttribute('src')]).filter(Boolean));
        for (const target of links) {
          if (target.startsWith('/')) {
            assert.ok(target.startsWith(prefix), target);
            const response = await page.request.get(origin + target);
            assert.equal(response.status(), 200, target);
          }
        }
      }
      assert.deepEqual(unexpected, [], 'no tracking, external assets, fonts or scripts');
      assert.deepEqual(errors, [], 'no runtime errors');
    });
    report.checks.push({ name: 'unexpected external requests', value: unexpected }, { name: 'browser errors', value: errors });
    await current.close();
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
    await writeFile(path.join(evidence, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
  }
});
