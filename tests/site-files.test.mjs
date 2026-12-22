import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const site = 'https://nyayas.co.zw/';
const file = (name) => readFileSync(new URL('../public/' + name, import.meta.url));
const html = file('index.html').toString();
const meta = (name) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)">`))?.[1];

test('a shared link has a title, a description and an image that exists', () => {
  assert.ok(meta('og:title'));
  assert.ok(meta('og:description').length <= 160);
  assert.ok(meta('og:image').startsWith(site));
  const image = file(meta('og:image').slice(site.length));
  // Width and height are stored at bytes 16 and 20 of a PNG.
  assert.equal(String(image.readUInt32BE(16)), meta('og:image:width'));
  assert.equal(String(image.readUInt32BE(20)), meta('og:image:height'));
  assert.ok(image.length < 300_000, 'Messaging apps may ignore a large preview image.');
});

test('search engines are pointed at the one public address', () => {
  assert.ok(html.includes(`<link rel="canonical" href="${site}">`));
  assert.equal(meta('og:url'), site);
  assert.ok(file('robots.txt').toString().includes(`Sitemap: ${site}sitemap.xml`));
  assert.ok(file('sitemap.xml').toString().includes(`<loc>${site}</loc>`));
});
