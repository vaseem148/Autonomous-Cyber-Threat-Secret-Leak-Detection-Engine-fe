#!/usr/bin/env node
// End-to-end smoke test against a running stack: the web app (which proxies /api) and the API with
// its demo company.
//   pnpm smoke                                      # http://localhost:3009, ws://127.0.0.1:4009
//   pnpm smoke --base https://kashif.example.com --ws wss://kashif-api.example.com
//   pnpm smoke --skip-day                           # also moves the demo company on by one day
// Without --skip-day it changes nothing in the demo company.
import { randomUUID } from 'node:crypto';

const args = process.argv.slice(2);
const option = (name, fallback) =>
  (args.includes(name) ? args[args.indexOf(name) + 1] : fallback).replace(/\/+$/, '');
const BASE = option('--base', 'http://localhost:3009');
const WS = option('--ws', 'ws://127.0.0.1:4009');
const PASSWORD = 'Demo@123';

const results = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function check(name, ok, detail = '') {
  results.push(Boolean(ok));
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}

async function call(path, { method = 'GET', token, body, headers = {} } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const type = res.headers.get('content-type') ?? '';
  const data = type.includes('json') ? await res.json() : await res.text();
  return { status: res.status, data, headers: res.headers };
}

const post = (path, token, body = {}) => call(path, { method: 'POST', token, body });
const refusal = (res) => `${res.status} ${res.data?.error?.code ?? ''}`.trim();

/** Opens the realtime socket with a single-use ticket and collects every event. */
async function listen(token, workspaceId) {
  const { data } = await post('/api/ws/ticket', token);
  const url = `${WS}/api/ws?ticket=${encodeURIComponent(data.ticket)}`;
  const socket = new WebSocket(url);
  const events = [];
  socket.onmessage = (message) => {
    const event = JSON.parse(message.data);
    events.push(event);
    if (event.type === 'hello') socket.send(JSON.stringify({ type: 'subscribe', workspaceId }));
  };
  const until = async (test, ms) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) {
      const found = events.find(test);
      if (found) return found;
    }
    return null;
  };
  return { url, until, close: () => socket.close() };
}

/** Whether a socket opens at all, for tickets that must be refused. */
const opens = (url) =>
  new Promise((resolve) => {
    const socket = new WebSocket(url);
    socket.onmessage = () => {
      resolve(true);
      socket.close();
    };
    socket.onerror = () => resolve(false);
    socket.onclose = () => resolve(false);
  });

async function pages() {
  for (const [locale, dir] of [
    ['en', 'ltr'],
    ['ar', 'rtl'],
  ]) {
    for (const path of ['', '/leak']) {
      const page = await call(`/${locale}${path}`);
      check(
        `GET /${locale}${path} is server rendered, dir="${dir}"`,
        page.status === 200 && page.data.includes(`dir="${dir}"`),
        String(page.status),
      );
    }
  }
  const login = await call('/en/login');
  check('the login page offers the demo accounts', login.data.includes('data-demo="owner"'));
  const missing = await call('/en/no-such-page');
  check('unknown pages answer 404', missing.status === 404, String(missing.status));
}

async function seeded() {
  let health;
  for (const end = Date.now() + 360_000; Date.now() < end; await sleep(2_000)) {
    health = await call('/api/health');
    if (health.status === 200 && ['done', 'off'].includes(health.data.seed?.state)) break;
  }
  check(
    'API healthy through the proxy, demo data written',
    health.status === 200 && health.data.seed.state === 'done',
  );
}

async function logins() {
  const tokens = {};
  for (const role of ['owner', 'analyst', 'viewer']) {
    const email = `${role}@kashif.demo`;
    const res = await post('/api/auth/login', undefined, { email, password: PASSWORD });
    tokens[role] = res.data?.accessToken;
    check(`demo login ${email}`, res.status === 200 && tokens[role], String(res.status));
  }
  const wrong = await post('/api/auth/login', undefined, {
    email: 'owner@kashif.demo',
    password: 'not-the-password',
  });
  check('a wrong password is refused', wrong.status === 401, refusal(wrong));
  return tokens;
}

/** A refresh cookie works again for a moment, because a reloaded page loses the new one. */
async function session() {
  const login = await post('/api/auth/login', undefined, {
    email: 'viewer@kashif.demo',
    password: PASSWORD,
  });
  const cookie = login.headers.getSetCookie()[0];
  check(
    'the refresh cookie is HttpOnly',
    /HttpOnly/i.test(cookie) && /Path=\/api\/auth/i.test(cookie),
  );
  const headers = { Cookie: cookie.split(';')[0] };
  const twice = [];
  for (let i = 0; i < 2; i += 1) {
    twice.push((await call('/api/auth/refresh', { method: 'POST', headers })).status);
  }
  check('a page reloaded while it loads stays signed in', twice.join() === '200,200', twice.join());
}

async function reports(token, ws) {
  for (const name of ['live', 'secrets', 'cases', 'decoys', 'accuracy']) {
    const report = await call(`${ws}/${name}`, { token });
    check(`a viewer can read ${name}`, report.status === 200, refusal(report));
  }
  const { data: secrets } = await call(`${ws}/secrets?view=all`, { token });
  const masks = secrets.items.map((item) => item.mask);
  check(
    'every secret is masked: at most four characters at each end',
    masks.length > 0 && masks.every((mask) => /^[^•]{0,4}•+[^•]{0,4}$/.test(mask)),
    `${masks.length} secrets`,
  );
}

async function realtime(token, workspaceId) {
  const socket = await listen(token, workspaceId);
  const subscribed = await socket.until((event) => event.type === 'subscribed', 5_000);
  check('the realtime socket opens with a ticket', subscribed);
  check('a ticket works only once', !(await opens(socket.url)));
  socket.close();
}

async function rights(tokens, ws) {
  const { owner, analyst, viewer } = tokens;
  check('reports need a login', (await call(`${ws}/live`)).status === 401);
  const stranger = await call(`/api/workspaces/${randomUUID()}/live`, { token: owner });
  check('other companies do not exist for strangers', stranger.status === 404, refusal(stranger));
  const attack = await post(`${ws}/demo/attack`, viewer, { scenario: 'false_trail' });
  check('a viewer cannot start an attack', attack.status === 403, refusal(attack));
  const keys = await post(`${ws}/keys`, analyst, { name: 'Smoke test' });
  check('an analyst cannot make API keys', keys.status === 403, refusal(keys));
  const demo = await post(`${ws}/keys`, owner, { name: 'Smoke test' });
  check(
    'the demo hands out no keys, not even to its owner',
    demo.status === 409 && demo.data.error.code === 'DEMO_ONLY',
    refusal(demo),
  );
}

async function skipDay(token, ws) {
  const before = (await call(`${ws}/demo`, { token })).data;
  const started = await post(`${ws}/demo/advance`, token, { days: 1 });
  let after = before;
  for (const end = Date.now() + 120_000; Date.now() < end; await sleep(1_000)) {
    after = (await call(`${ws}/demo`, { token })).data;
    if (after.day > before.day) break;
  }
  check(
    'the demo company moves on by a day',
    started.status === 202 && after.day > before.day,
    after.clock,
  );
}

console.log(`Smoke test: ${BASE} (sockets: ${WS})\n`);
try {
  await pages();
  await seeded();
  const tokens = await logins();
  await session();
  const { data: me } = await call('/api/auth/me', { token: tokens.owner });
  const { workspaceId } = me.workspaces[0];
  const ws = `/api/workspaces/${workspaceId}`;
  await reports(tokens.viewer, ws);
  await realtime(tokens.viewer, workspaceId);
  await rights(tokens, ws);
  if (args.includes('--skip-day')) await skipDay(tokens.analyst, ws);
} catch (error) {
  check('the run finished', false, error.stack);
}
const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed} of ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
