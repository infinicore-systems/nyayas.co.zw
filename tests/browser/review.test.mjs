// Drives the Shona review page on a phone-sized screen, under the live security policy.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { chromium } from 'playwright';
import { rounds } from '../../public/review/rounds.mjs';

const round = { groups: rounds.flatMap(({ groups }) => groups) };

const root = new URL('../../public/', import.meta.url);
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
let server, browser, origin;

before(async () => {
  const policy = (await readFile(new URL('../../netlify.toml', import.meta.url), 'utf8')).match(/Content-Security-Policy = "(.+)"/)[1];
  server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path.slice(1) + (path.endsWith('/') ? 'index.html' : '');
    try {
      const body = await readFile(new URL(file, root));
      res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Content-Security-Policy': policy });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  server?.close();
});

test('a reviewer approves whole groups, flags two items, returns later and sends', async (t) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('request', (request) => request.url().startsWith(origin) || problems.push('External request: ' + request.url()));
  const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');

  await page.goto(origin + '/review/');
  await fits();
  assert.doesNotMatch(await page.locator('#main').innerText(), /false|undefined|null/);
  await page.getByRole('link', { name: 'Start' }).click();

  const [first, ...others] = round.groups;
  await page.getByRole('heading', { name: first.title }).waitFor();
  await page.locator('.flag-button').nth(0).click();
  await page.locator('textarea').fill('Better <b>wording</b>');
  await page.getByRole('button', { name: /^Something is wrong/ }).first().click();
  await fits();
  await page.getByRole('button', { name: `The other ${first.items.length - 2} are right` }).click();
  await page.getByRole('heading', { name: others[0].title }).waitFor();

  // Closing the page and coming back keeps the answers.
  await page.goto('about:blank');
  await page.goto(origin + '/review/');
  await page.getByRole('link', { name: `Continue: ${others[0].title}` }).click();
  for (const group of others) {
    await page.getByRole('heading', { name: group.title }).waitFor();
    await fits();
    await page.getByRole('button', { name: `All ${group.items.length} are right` }).click();
  }

  await page.getByRole('heading', { name: 'All done' }).waitFor();
  await page.getByLabel('Your name').fill('Example');
  const sizes = rounds.map(({ groups }) => groups.reduce((sum, group) => sum + group.items.length, 0));
  const message = await page.locator('#message').textContent();
  assert.match(message, /Reviewed by: Example/);
  assert.deepEqual(message.match(/Right: .+/g), sizes.map((size, i) => `Right: ${i ? size : size - 2} of ${size}`));
  assert.ok(message.includes('Better <b>wording</b>'));
  assert.match(message, /Not sure:\n1\./);
  const link = new URL(await page.getByRole('link', { name: 'Send on WhatsApp' }).getAttribute('href'));
  assert.equal(link.searchParams.get('text'), message);
  await fits();
  assert.deepEqual(problems, []);
});
