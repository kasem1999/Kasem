import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tracker-'));
const child = spawn(process.execPath, ['server.js'], { cwd: import.meta.dirname, env: { ...process.env, PORT: '0', DATA_DIR: dir } });
const base = await new Promise((ok, no) => {
  child.stdout.on('data', d => { const m = /http:\/\/localhost:\d+/.exec(d); if (m) ok(m[0]); });
  child.on('exit', c => no(new Error('server exited ' + c)));
});
test.after(() => { child.kill(); fs.rmSync(dir, { recursive: true, force: true }); });

function client() {
  let cookie = '';
  return async (method, route, body) => {
    const r = await fetch(`${base}/api/${route}`, { method, headers: { cookie, ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body) });
    const set = r.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: r.status, set, data: await r.json() };
  };
}
const entry = { drink: 'wasser', ml: 250, at: '2026-01-05T08:30' };

test('accounts, entries and isolation between users', async () => {
  const a = client(), b = client();
  assert.equal((await a('GET', 'data')).status, 401);
  assert.equal((await a('POST', 'register', { email: 'a@example.com', password: 'short' })).status, 400);
  const reg = await a('POST', 'register', { email: 'A@Example.com', password: 'correct horse' });
  assert.equal(reg.status, 200);
  assert.match(reg.set, /HttpOnly; SameSite=Lax/);
  assert.equal((await b('POST', 'register', { email: 'a@example.com', password: 'another one!' })).status, 409);
  assert.equal((await b('POST', 'register', { email: 'b@example.com', password: 'another one!' })).status, 200);

  assert.equal((await a('PUT', 'entries/eabc123', entry)).status, 200);
  assert.equal((await a('PUT', 'entries/eabc123', { ...entry, ml: 300 })).status, 200);
  assert.deepEqual((await a('GET', 'data')).data.entries, [{ id: 'eabc123', ...entry, ml: 300 }]);
  await b('DELETE', 'entries/eabc123'); await b('DELETE', 'entries');
  assert.equal((await b('GET', 'data')).data.entries.length, 0);
  assert.equal((await a('GET', 'data')).data.entries.length, 1);

  for (const bad of [{ ...entry, drink: '<b>' }, { ...entry, ml: -5 }, { ...entry, at: 'gestern' }])
    assert.equal((await a('PUT', 'entries/eabc999', bad)).status, 400);
  assert.equal((await a('POST', 'entries', { entries: [{ id: 'i1798129103747', ...entry }, { id: 'eabc123', ...entry }] })).status, 200);
  assert.equal((await a('GET', 'data')).data.entries.length, 2, 'import adds new entries and keeps ids unique');
  assert.equal((await a('POST', 'entries', { entries: [{ id: 'eabc777', ...entry }, { id: 'eabc778', ...entry, ml: 1 }] })).status, 400);
  assert.equal((await a('GET', 'data')).data.entries.length, 2, 'a bad backup changes nothing');
  assert.equal((await a('PUT', 'settings', { goal: 2500, amounts: { tee: 300 } })).status, 200);
  assert.deepEqual((await a('GET', 'data')).data.settings, { goal: 2500, amounts: { tee: 300 } });
});

test('login, password change, logout and rate limit', async () => {
  const one = client(), two = client();
  await one('POST', 'register', { email: 'c@example.com', password: 'first password' });
  assert.equal((await two('POST', 'login', { email: 'c@example.com', password: 'wrong password' })).status, 401);
  assert.equal((await two('POST', 'login', { email: 'c@example.com', password: 'first password' })).status, 200);
  assert.equal((await one('POST', 'password', { old: 'nope', password: 'second password' })).status, 403);
  assert.equal((await one('POST', 'password', { old: 'first password', password: 'second password' })).status, 200);
  assert.equal((await two('GET', 'data')).status, 401, 'other devices are signed out');
  assert.equal((await one('GET', 'data')).status, 200);
  await one('POST', 'logout', {});
  assert.equal((await one('GET', 'data')).status, 401);
  let last; for (let i = 0; i < 11; i++) last = await two('POST', 'login', { email: 'c@example.com', password: 'wrong' });
  assert.equal(last.status, 429);
});

test('serves only the public files', async () => {
  assert.equal((await fetch(base + '/')).status, 200);
  for (const p of ['/server.js', '/..%2fserver.js', '/../data/tracker.db']) assert.equal((await fetch(base + p)).status, 404);
});
