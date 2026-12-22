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

// Most tests begin at the start page; the welcome has its own test.
async function openPage(t, viewport, onDialog = (dialog) => dialog.accept(), path = '/#start') {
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
  page.on('dialog', onDialog);
  await page.goto(origin + path);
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

test('keyboard only: Enter checks, focus stays with the learner', async (t) => {
  const { page, problems } = await openPage(t, { width: 1280, height: 900 });
  const focused = () => page.evaluate(() => document.activeElement.className || document.activeElement.id);
  await page.focus('#name');
  await page.keyboard.type('Test');
  await page.keyboard.press('Enter');
  for (const id of diagnosticIds) {
    const question = byId[id];
    if (question.options) {
      await page.focus(`[data-option="${question.answer}"]`);
      await page.keyboard.press('Enter');
      await page.focus('#check');
    } else {
      assert.match(await focused(), /answer-input/);
      await page.keyboard.type(question.answer);
    }
    await page.keyboard.press('Enter');
    assert.match(await focused(), /feedback correct/);
    // The next button is the first thing after the feedback.
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'next');
    await page.keyboard.press('Enter');
  }
  assert.equal(await page.locator('[data-action=practice]').count(), 1);
  assert.deepEqual(problems, []);
});

test('a wrong answer says so, and Shift+Enter still adds a line', async (t) => {
  const { page } = await openPage(t, { width: 390, height: 844 });
  await page.fill('#name', 'Test');
  await page.click('#start-form button[type=submit]');
  await page.keyboard.type('ban');
  await page.keyboard.press('Shift+Enter');
  assert.equal(await page.locator('.feedback').count(), 0);
  await page.fill('#answer', 'banana');
  await page.keyboard.press('Enter');
  assert.match(await page.innerText('.feedback.missed h3'), /Not quite/);
  await page.click('[data-action=variant]');
  assert.match(await page.innerText('.feedback.self'), /self-reviewed/);
  assert.match(await page.evaluate(() => document.activeElement.className), /feedback/);
});

test('phone menu buttons are easy to tap and saving keeps focus', async (t) => {
  const { page } = await openPage(t, { width: 360, height: 740 });
  const dialogs = [];
  page.on('dialog', (dialog) => dialogs.push(dialog.type()));
  await page.fill('#name', 'Test');
  await page.click('#start-form button[type=submit]');
  for (const button of await page.locator('nav button').all()) {
    assert.ok((await button.boundingBox()).height >= 44);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.equal(overflow, 0);
  await save(page);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'download');
  await page.click('[data-action=email]');
  await page.waitForSelector('.status-note');
  await page.waitForTimeout(300);
  assert.deepEqual(dialogs, ['confirm'], 'Opening an email draft should not warn about leaving.');
});

test('a missed question returns with a note, and a strong chosen skill hands back', async (t) => {
  const { page, problems } = await openPage(t, { width: 360, height: 740 });
  await page.fill('#name', 'Test');
  await page.click('#start-form button[type=submit]');
  for (let i = 0; i < diagnosticIds.length; i++) {
    await page.click('[data-action=skip]');
    await page.click('[data-action=next]');
  }
  await page.click('[data-view=progress]');
  await page.click('[data-focus=noun]');
  await page.click('[data-action=start-exercise]');
  const first = await page.innerText('.prompt');
  // Answer from the page itself: skip once to see the expected answer, then use it.
  const known = new Map();
  let returned = false;
  for (let i = 0; i < 40 && !(await page.locator('.teaching-card').count()); i++) {
    const prompt = await page.innerText('.prompt');
    if (i > 0 && prompt === first) {
      returned = true;
      assert.match(await page.innerText('.review-note'), /practised this one earlier/);
    }
    if (known.has(prompt)) await page.fill('#answer', known.get(prompt));
    await page.click(known.has(prompt) ? '#check' : '[data-action=skip]');
    known.set(prompt, await page.innerText('.correct-answer'));
    await page.click('[data-action=next]');
  }
  assert.ok(returned);
  assert.match(await page.innerText('#toast'), /strong now\. Back to adaptive learning/);
  assert.deepEqual(problems, []);
});

const stored = (page) => page.evaluate(() => Object.keys(localStorage));
async function begin(page, name, { remember = false } = {}) {
  await page.fill('#name', name);
  if (remember) await page.check('#remember');
  await page.click('#start-form button[type=submit]');
}

test('without opting in, nothing is left on the device', async (t) => {
  const { page, problems } = await openPage(t, { width: 390, height: 844 });
  assert.equal(await page.isChecked('#remember'), false);
  await begin(page, 'Test');
  await page.fill('#answer', 'What are');
  await page.click('[data-view=save]');
  await page.click('[data-action=end]');
  assert.deepEqual(await stored(page), []);
  assert.equal(await page.locator('.saved-card').count(), 0);
  assert.deepEqual(problems, []);
});

test('an opted-in learner can close the page, continue, and delete', async (t) => {
  const asked = [];
  const { page, problems } = await openPage(t, { width: 360, height: 740 }, (dialog) => {
    asked.push(dialog.type() + ': ' + dialog.message());
    return dialog.accept();
  });
  await page.fill('#email', 'test@example.invalid');
  await begin(page, 'Test', { remember: true });
  await page.click('[data-action=skip]');
  await page.click('[data-action=next]');
  await page.fill('#answer', 'half typed');
  await Promise.all([page.waitForEvent('close'), page.close({ runBeforeUnload: true })]);
  assert.deepEqual(asked, [], 'Leaving needs no warning when progress is saved.');

  const again = await page.context().newPage();
  again.on('dialog', (dialog) => dialog.accept());
  await again.goto(origin);
  assert.match(await again.innerText('.saved-card'), /Welcome back, Test/);
  const copy = await again.evaluate(() => localStorage.getItem('nyayas-progress'));
  assert.doesNotMatch(copy, /example\.invalid/);
  await again.click('[data-action=resume]');
  assert.equal(await again.inputValue('#answer'), 'half typed');

  // Ending keeps the copy; deleting removes it for good.
  await again.click('[data-view=save]');
  await again.click('[data-action=end]');
  await again.click('[data-action=resume]');
  await again.click('[data-view=save]');
  await again.click('[data-action=forget]');
  assert.deepEqual(await stored(again), []);
  assert.equal(await again.evaluate(() => document.activeElement.dataset.action), 'remember');
  await again.click('[data-view=learn]');
  await again.click('[data-action=skip]');
  assert.deepEqual(await stored(again), []);
  assert.deepEqual(problems, []);
});

test('someone else’s saved progress is not replaced without asking', async (t) => {
  let accept = true;
  const asked = [];
  const { page } = await openPage(t, { width: 390, height: 844 }, (dialog) => {
    asked.push(dialog.message());
    return accept ? dialog.accept() : dialog.dismiss();
  });
  await begin(page, 'Rudo', { remember: true });
  await page.click('[data-view=save]');
  await page.click('[data-action=end]');
  accept = false;
  await begin(page, 'Tino', { remember: true });
  assert.match(asked.at(-1), /Rudo’s progress saved\. Replace it/);
  assert.match(await page.innerText('.saved-card'), /Welcome back, Rudo/);
  // Without the box ticked, Tino can learn and Rudo's copy stays.
  await page.uncheck('#remember');
  await begin(page, 'Tino');
  await page.click('[data-action=skip]');
  assert.match(await page.evaluate(() => localStorage.getItem('nyayas-progress')), /Rudo/);
});

test('a damaged copy, or a browser that blocks saving, does not stop learning', async (t) => {
  const { page, problems } = await openPage(t, { width: 390, height: 844 });
  await page.evaluate(() => localStorage.setItem('nyayas-progress', '{"half":'));
  await page.reload();
  assert.match(await page.innerText('.saved-card'), /could not be opened/);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('[data-action=download-saved]'),
  ]);
  assert.equal(await readFile(await download.path(), 'utf8'), '{"half":');
  await page.click('[data-action=forget]');
  assert.deepEqual(await stored(page), []);

  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.reload();
  await begin(page, 'Test', { remember: true });
  assert.match(await page.innerText('#toast'), /did not allow saving/);
  assert.equal(await page.locator('#answer').count(), 1);

  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });
  await page.reload();
  assert.equal(await page.locator('#remember').count(), 0);
  await begin(page, 'Test');
  await page.click('[data-view=save]');
  assert.match(await page.innerText('.export-card'), /does not allow saving on this device/);
  assert.deepEqual(problems, []);
});

test('a new visitor is greeted once, and can skip or continue by keyboard', async (t) => {
  const { page, problems } = await openPage(t, { width: 360, height: 640 }, undefined, '/');
  const action = () => page.evaluate(() => document.activeElement.dataset.action);
  assert.equal(await page.innerText('h1[lang=sn]'), byId['greeting-r'].prompt);
  assert.equal(await page.locator('#start-form').count(), 0);
  // Both choices are visible on a small phone without scrolling.
  for (const button of await page.locator('.greeting button').all()) {
    const box = await button.boundingBox();
    assert.ok(box.height >= 44);
    assert.ok(box.y + box.height <= 640);
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);

  await page.focus('[data-action=reveal-greeting]');
  await page.keyboard.press('Enter');
  assert.match(await page.innerText('.greeting-reveal'), /How are you\?/);
  const next = await page.locator('.greeting [data-action=begin]').boundingBox();
  assert.ok(next.y + next.height <= 640);
  await page.keyboard.press('Tab');
  assert.equal(await action(), 'begin');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#start-form');
  assert.deepEqual(await stored(page), []);
  await page.reload();
  assert.equal(await page.locator('#start-form').count(), 1, 'A reload does not repeat the welcome.');

  await page.goto('about:blank');
  await page.goto(origin);
  await page.click('.greeting-skip');
  await begin(page, 'Test', { remember: true });
  await page.goto('about:blank');
  await page.goto(origin);
  assert.match(await page.innerText('.saved-card'), /Welcome back, Test/, 'Saved progress comes first.');
  assert.deepEqual(problems, []);
});
