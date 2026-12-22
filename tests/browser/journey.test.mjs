// Drives the real page in Chromium: assessment, lesson, practice, save, restore.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { chromium } from 'playwright';
import { byId, diagnosticIds } from '../../public/curriculum.mjs';

const root = new URL('../../public/', import.meta.url);
const types = {
  '.html': 'text/html',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};
let server, browser, origin;

before(async () => {
  server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    try {
      const body = await readFile(new URL(file, root));
      res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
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

async function openPage(t, viewport) {
  const context = await browser.newContext({ viewport });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(origin) && !url.startsWith('blob:')) problems.push('External request: ' + url);
  });
  page.on('dialog', (dialog) => dialog.accept());
  await page.goto(origin);
  return { page, problems };
}

async function save(page) {
  await page.click('[data-view=save]');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-action=download]')]);
  const text = await readFile(await download.path(), 'utf8');
  return { text, state: JSON.parse(text) };
}

async function restore(page, text) {
  await page.reload();
  await page.setInputFiles('#import-file', {
    name: 'progress.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
}

for (const viewport of [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`assessment, lesson, save and restore at ${viewport.width}px`, async (t) => {
    const { page, problems } = await openPage(t, viewport);
    await page.fill('#name', 'Test');
    await page.click('#start-form button[type=submit]');

    // Leave the first assessment answer half typed, save, and come back to it.
    await page.fill('#answer', 'What are');
    const unfinished = await save(page);
    await restore(page, unfinished.text);
    assert.equal(await page.inputValue('#answer'), 'What are');

    for (const id of diagnosticIds) {
      const question = byId[id];
      assert.equal(await page.innerText('.prompt'), question.prompt);
      if (question.options) await page.click(`[data-option="${question.answer}"]`);
      else await page.fill('#answer', question.answer);
      await page.click('#check');
      await page.waitForSelector('.feedback.correct');
      await page.click('[data-action=next]');
    }

    await page.click('[data-action=practice]');
    await page.waitForSelector('.teaching-card');
    await page.click('[data-action=start-exercise]');
    await page.fill('#answer', 'zzz');
    await page.click('#check');
    await page.waitForSelector('.feedback');
    const feedback = await page.innerText('.feedback');

    const saved = await save(page);
    assert.equal(saved.state.attempts.length, diagnosticIds.length + 1);
    await restore(page, saved.text);
    assert.equal(await page.innerText('.feedback'), feedback);
    assert.deepEqual(problems, []);
  });
}
