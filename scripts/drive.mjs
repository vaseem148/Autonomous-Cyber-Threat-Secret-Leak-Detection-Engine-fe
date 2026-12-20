#!/usr/bin/env node
// Uses the running app the way a person does, in headless Chrome or Edge.
//   pnpm drive                                  # http://localhost:3009, API on 4009 with demo data
//   pnpm drive --base https://kashif.example.com
//   pnpm drive --only live,phone                # some steps, by function name below
// It starts an attack on the demo company, uses the leaked key, moves the company on by a day and
// registers a company of its own.
import { baseUrl, launch, option, sleep, watch } from './browser.mjs';

const BASE = baseUrl();
const results = [];
function check(name, ok, detail = '') {
  results.push(Boolean(ok));
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  (${detail})`}`);
}

const browser = await launch();
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
const problems = watch(page);

const attribute = (selector, name) =>
  page.$eval(selector, (el, key) => el.getAttribute(key), name).catch(() => null);
const text = (selector) =>
  page.$eval(selector, (el) => el.innerText.replace(/\s+/g, ' ').trim()).catch(() => '');
const count = (selector) => page.$$eval(selector, (all) => all.length);
const open = (path) => page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2' });
const visible = (selector, timeout = 15_000) =>
  page.waitForSelector(selector, { visible: true, timeout });
const path = () => new URL(page.url()).pathname;

/** Some controls exist twice, for wide and for narrow screens: clicks the one that is shown. */
async function click(selector) {
  const target = await until(async () => {
    for (const el of await page.$$(`${selector}:not(:disabled)`)) {
      if (await el.isVisible()) return el;
    }
    return null;
  });
  if (!target) throw new Error(`Nothing to click: ${selector}`);
  await target.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await target.click();
}

/** Waits until `read` returns something truthy, so steps depend on state and not on timing. */
async function until(read, ms = 15_000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) {
    const value = await read();
    if (value) return value;
  }
  return null;
}

/** The page for visitors. Nobody is signed in yet. */
async function landing() {
  await open('/en');
  await visible('[data-scanner="done"]');
  const took = await text('[data-took]');
  check('the landing page scans a file at once', await count('[data-finding="leak"]'), took);
  await click('[data-sample="lookalikes"]');
  const aside = await until(
    async () => (await count('[data-finding="leak"]')) === 0 && count('[data-finding="ignored"]'),
  );
  check('look-alikes are set aside', aside, `${aside} of ${await count('[data-finding]')}`);
  await click('[data-sample="own"]');
  await page.type('textarea', 'colour=blue');
  await click('[data-action="scan"]');
  await visible('[data-scanner="done"]');
  check('an own text can be scanned', (await count('[data-finding]')) === 0);
}

/** Nobody has a reason to use a decoy, so one use is proof. */
async function leak() {
  await open('/en/leak');
  await click('main ol button');
  check('whoever uses the leaked key opens a case', await visible('main a[href*="/cases/"]'));
}

async function signIn(role) {
  await open('/en/login');
  await click(`[data-demo="${role}"]`);
  await until(() => path() === '/en/live', 30_000);
}

async function live() {
  await signIn('owner');
  await page.waitForSelector('[data-live="live"]');
  check('demo button signs in and opens the live page, socket connected', path() === '/en/live');
  check('every page says that the data is simulated', await visible('[data-badge="simulated"]'));
  const before = await text('[data-moving]');
  const after = await until(async () => {
    const now = await text('[data-moving]');
    return now !== before && now;
  });
  check('the clock of the company runs', after, `${before} to ${after}`);
  await click('[data-action="run-clock"]');
  await sleep(1_500);
  const paused = await text('[data-moving]');
  await sleep(2_500);
  check('it can be paused', (await text('[data-moving]')) === paused);
  await click('[data-action="run-clock"]');
  check('every key has a tile on the wall', (await count('[data-key] [data-odds]')) > 1);
}

async function attack() {
  await open('/en/live');
  await visible('[data-key]');
  const cases = await page.$$eval('[data-key] a', (all) => all.map((a) => a.getAttribute('href')));
  let opened = null;
  // A thief from the country of the company is hard to tell from a colleague. Then the next one
  // has to do.
  for (let thief = 1; thief <= 4 && !opened; thief += 1) {
    await click('[data-menu="attack"]');
    await visible('[data-attack]');
    if (thief === 1) check('three attacks to choose from', (await count('[data-attack]')) === 3);
    await click('[data-attack="quiet_thief"]');
    if (thief === 1) check('an attack can be started', await visible('[data-sonner-toast]'));
    opened = await until(async () => {
      const href = await attribute('[data-watched] a', 'href');
      return href && !cases.includes(href) && href;
    }, 75_000);
  }
  check('the odds cross the line and open a case', opened, await text('[data-watched] a'));
  await click('[data-watched] a');
  check('the tile leads to the case', await until(() => path() === opened));
  check('the case can be read', await visible('[data-case]'));
}

async function skipDay() {
  await open('/en/live');
  const before = await attribute('[data-clock]', 'data-clock');
  await click('[data-menu="skip"]');
  await click('[data-skip="1"]');
  const after = await until(async () => {
    const now = await attribute('[data-clock]', 'data-clock');
    return now !== before && now;
  }, 120_000);
  check('a day can be skipped', after, `${before} to ${after}`);
}

async function languages() {
  await open('/en/secrets');
  await click('[data-locale-switch="ar"]');
  const arabic = await until(
    async () => path() === '/ar/secrets' && (await page.evaluate(() => document.dir)) === 'rtl',
  );
  check('Arabic opens the same page from right to left', arabic);
  const theme = () => page.evaluate(() => document.documentElement.className);
  const before = await theme();
  await click('[data-action="theme"]');
  check('light and dark', await until(async () => (await theme()) !== before));
  await click('[data-action="theme"]');
  await click('[data-locale-switch="en"]');
  await until(() => path() === '/en/secrets');
}

const PAGES = ['', '/leak', '/live', '/secrets', '/cases', '/decoys', '/accuracy', '/settings'];

async function phone() {
  await page.setViewport({ width: 360, height: 780, isMobile: true, hasTouch: true });
  const wide = [];
  for (const locale of ['en', 'ar']) {
    for (const route of PAGES) {
      await open(`/${locale}${route}`);
      await sleep(400);
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (extra > 1) wide.push(`/${locale}${route} +${extra}`);
    }
  }
  check(`${PAGES.length * 2} pages fit a phone`, wide.length === 0, wide.join(', '));
  await open('/en/live');
  await click('[data-menu="nav"]');
  await click('[role="dialog"] a[href$="/cases"]');
  check('the menu works on a phone', await until(() => path() === '/en/cases'));
  await page.setViewport({ width: 1440, height: 900 });
}

async function leave() {
  await open('/en/live');
  await click('[data-menu="user"]');
  await click('[data-action="sign-out"]');
  await until(() => !path().endsWith('/live'));
}

async function signOut() {
  await leave();
  await open('/en/cases');
  check('signed out means signed out', await until(() => path() === '/en/login'));
}

async function viewer() {
  await signIn('viewer');
  await visible('[data-clock]');
  check('a viewer cannot move the clock', (await count('[data-action="run-clock"]')) === 0);
  check('or start an attack', (await count('[data-menu="attack"]')) === 0);
}

/** A company that is not simulated: its key comes once, and what a scan sends arrives. */
async function ownCompany() {
  await leave();
  await open('/en/register');
  const values = {
    name: 'Karim Tester',
    company: 'Drive Company',
    email: `drive-${Date.now().toString(36)}@example.com`,
    password: 'Drive@12345',
  };
  for (const [id, value] of Object.entries(values)) await page.type(`#${id}`, value);
  await click('button[type="submit"]');
  await until(() => path() === '/en/live', 30_000);
  check('a new company starts empty', (await count('[data-key]')) === 0, path());

  await open('/en/settings?tab=keys');
  await click('[data-action="create-key"]');
  await page.type('[data-form="key"] input', 'Build server');
  await click('[data-action="create-key-confirm"]');
  await visible('[data-created-key] code');
  const key = await text('[data-created-key] code');
  await click('[data-action="key-done"]');
  const hidden = await until(async () => !(await page.content()).includes(key));
  check('its key is shown once', key.startsWith('kashif_') && hidden);

  // The body of `python kashif.py scan . --upload`: a mask and a fingerprint, never the secret.
  const sent = await page.evaluate(async (token) => {
    const finding = {
      rule: 'aws_access_key',
      mask: 'AKIA••••4F2K',
      path: 'deploy/production.env',
      line: 12,
      fingerprint: '0123456789abcdef0123456789abcdef',
      probability: 0.98,
      reasons: [{ key: 'production', weight: 1.2 }],
    };
    const response = await fetch('/api/findings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ repository: 'drive/shop', findings: [finding] }),
    });
    return response.status;
  }, key);
  await open('/en/secrets');
  check('what a scan sends is on the list', await visible('[data-secret]'), `status ${sent}`);

  await open('/en/settings?tab=audit');
  await click('[data-action="check-chain"]');
  check('its record is whole', await visible('[data-chain="whole"]'));
}

const STEPS = {
  landing,
  leak,
  live,
  attack,
  skipDay,
  languages,
  phone,
  signOut,
  viewer,
  ownCompany,
};
const only = option('only')?.split(',');
if (only && !only.includes('live')) await signIn('owner');
for (const [name, step] of Object.entries(STEPS)) {
  if (only && !only.includes(name)) continue;
  try {
    await step();
  } catch (error) {
    check(name, false, `${String(error).split('\n')[0]} at ${page.url()}`);
  }
}
const unique = [...new Set(problems)];
check('no errors or warnings in the console', unique.length === 0, unique.slice(0, 5).join(' | '));
await browser.close();
const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed} of ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
