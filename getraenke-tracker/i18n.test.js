import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
function load(...languages) {
  const window = {}, document = { documentElement: {} };
  vm.runInNewContext(read('public/i18n.js'), { window, document, navigator: { languages }, localStorage: { getItem: () => null }, Intl, Event });
  return window;
}
const { WORDS, COUNTS } = load('de').I18N;
const code = ['public/app.js', 'public/accounts.js', 'public/store.js', 'firebase/store.js', 'claude/store.js'].map(read).join('\n');

test('every text in the interface has an English and Arabic translation', () => {
  const used = new Set([...code.matchAll(/\bt\('([^']+)'/g)].map(m => m[1]));
  for (const m of code.matchAll(/(?:wait\(|note: |name: |'auth\/[\w-]+': |data\.error \|\| |TEXT\[e\.code\] \|\| |TEXT\['auth\/' \+ c\] = )'([^']+)'/g)) used.add(m[1]);
  for (const m of read('public/index.html').matchAll(/data-t>([^<]+)</g)) used.add(m[1]);
  for (const m of read('public/index.html').matchAll(/data-ta aria-label="([^"]+)"/g)) used.add(m[1]);
  for (const m of read('server.js').matchAll(/new Fail\((?:401|403|409|429), '([^']+)'/g)) used.add(m[1]);
  assert.ok(used.size > 100, `only ${used.size} texts found`);
  assert.deepEqual([...used].filter(x => !WORDS[x]), [], 'missing in i18n.js');
  assert.deepEqual(Object.keys(WORDS).filter(x => !used.has(x) && !read('server.js').includes(x)), [], 'no longer used');
});

test('translations keep their placeholders', () => {
  const marks = s => [...s.matchAll(/\{\w+\}/g)].map(m => m[0]).sort().join();
  for (const [de, list] of Object.entries(WORDS)) for (const s of list) assert.equal(marks(s), marks(de), de);
  for (const f of Object.values(COUNTS)) assert.ok(f.de.other && f.en.other && f.ar.other);
});

test('language follows the device and counts are grammatical', () => {
  assert.equal(load('fr-FR', 'ar-SY').t('Heute'), 'اليوم');
  assert.equal(load('fr-FR').t('Heute'), 'Today');
  assert.equal(load('de-AT').t('Heute'), 'Heute');
  const ar = load('ar').I18N;
  assert.deepEqual([1, 2, 5, 11].map(n => ar.count('days', n)), ['يوم واحد', 'يومان', '5 أيام', '11 يوماً']);
  assert.equal(load('en').I18N.count('days', 1), '1 day');
});
