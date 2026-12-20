#!/usr/bin/env node
// Takes the screenshots for the README from the running app, as the demo analyst.
//   pnpm screenshots                            # all of them, into docs/screenshots
//   pnpm screenshots --only landing,live
//   pnpm screenshots --no-attack                # shows whatever happens in the demo company now
// Start from freshly seeded demo data. The script sets the quiet thief on a key and stops the clock
// in the moment of the alarm, so every picture shows the same stranger. Then the clock runs again.
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { baseUrl, launch, option, signIn, sleep, watch } from './browser.mjs';

const BASE = baseUrl();
const OUT = fileURLToPath(new URL('../docs/screenshots/', import.meta.url));
const DESKTOP = 1440;
const PHONE = 390;
const CLOCK = '[data-action="run-clock"]';
const THIEVES = 4;

// path: where to go, or a function that looks it up.
// height: a number keeps the window that tall, [least, most] fits it to the page.
// act: async (page) => {} runs before the picture is taken, to open or choose something.
const SHOTS = [
  { name: 'landing', path: '', height: 900, theme: 'light', act: scanned },
  { name: 'landing-result', path: '', height: 1130, theme: 'light', act: hiddenSecrets },
  { name: 'live', path: '/live', height: 900, theme: 'light' },
  { name: 'live-dark', path: '/live', height: 900, theme: 'dark' },
  { name: 'case', path: caseOfTheDay, height: 1400, theme: 'light' },
  { name: 'secret', path: tellingSecret, height: [900, 2000], theme: 'light' },
  { name: 'secrets', path: listOfSecrets, height: 900, theme: 'light' },
  { name: 'accuracy', path: '/accuracy', height: [900, 2400], theme: 'light' },
  { name: 'decoys', path: '/decoys', height: [900, 1400], theme: 'light' },
  { name: 'settings', path: '/settings', height: [900, 1400], theme: 'light' },
  { name: 'live-ar', path: '/live', locale: 'ar', height: 900, theme: 'light' },
  { name: 'case-ar', path: caseOfTheDay, locale: 'ar', height: 1400, theme: 'light' },
  { name: 'mobile-live', path: '/live', width: PHONE, height: 844, theme: 'light', act: wall },
  { name: 'mobile-case', path: caseOfTheDay, width: PHONE, height: 844, theme: 'light' },
  // Last, because it opens a case of its own.
  { name: 'leak', path: '/leak', height: [900, 1400], theme: 'light', act: useTheKey },
];

const browser = await launch();
const page = await browser.newPage();
const problems = watch(page);

const go = (path) => page.goto(`${BASE}${path}`, { waitUntil: 'networkidle2' });
const visible = (selector, timeout = 30_000) =>
  page.waitForSelector(selector, { visible: true, timeout });
const address = (selector) =>
  page.$eval(selector, (el) => el.getAttribute('href').replace(/^\/(en|ar)/, '')).catch(() => null);

/** Some controls exist twice, for wide and for narrow screens: clicks the one that is shown. */
async function click(selector) {
  for (const el of await page.$$(selector)) if (await el.isVisible()) return el.click();
  throw new Error(`Nothing to click: ${selector}`);
}

/** Pauses the demo company or lets it go on. Says whether something changed. */
async function setRunning(running) {
  await visible(`${CLOCK}:not(:disabled)`);
  if ((await page.$eval(CLOCK, (el) => el.dataset.running)) === String(running)) return false;
  await click(CLOCK);
  await visible(`${CLOCK}[data-running="${running}"]`);
  return true;
}

/** The address of the case that the pictures are about: the one of the attack, if there is one. */
let attacked = null;

/**
 * Sets the quiet thief on a key and stops the clock when the odds cross the line. A thief from the
 * country of the company is hard to tell from a colleague, and then the next one has to do.
 */
async function raiseAlarm() {
  await go('/en/live');
  await visible('[data-live="live"]');
  await visible('[data-key]');
  let alarm = null;
  for (let thief = 1; thief <= THIEVES && !alarm; thief += 1) {
    await click('[data-menu="attack"]');
    await visible('[data-attack="quiet_thief"]');
    await click('[data-attack="quiet_thief"]');
    alarm = await visible('[data-watched][data-alarm]', 75_000).catch(() => null);
  }
  // Kashif needs about a minute of the company's time to stop the thief, so this has to be quick.
  const paused = await setRunning(false);
  if (alarm) {
    const link = '[data-watched] a[href*="/cases/"]';
    attacked = await visible(link, 10_000).then(
      () => address(link),
      () => null,
    );
  }
  console.log(alarm ? 'A stranger is over the line.' : 'No thief crossed the line.');
  return paused;
}

/** The case of the attack. Without one, the first about a key of the vault: it compares costs. */
async function caseOfTheDay() {
  if (attacked) return attacked;
  await go('/en/cases');
  await visible('[data-case] a');
  attacked = await page.$$eval('[data-case]', (rows) => {
    const row = rows.find((el) => el.innerText.includes('“')) ?? rows[0];
    return row.querySelector('a').getAttribute('href').replace(/^\/en/, '');
  });
  return attacked;
}

async function listOfSecrets() {
  await go('/en/secrets');
  await visible('[data-tab]');
  return (await page.$('[data-secret]')) ? '/secrets' : '/secrets?view=all';
}

/** A leaked key of the vault that became a case: its page says what it opens and who uses it. */
async function tellingSecret() {
  const known = '[data-secret]:has(a[href*="/cases/"]):has(td:nth-of-type(5) bdi) a';
  for (const [view, link] of [
    ['open', known],
    ['closed&public=true', known],
    ['all', '[data-secret] a'],
  ]) {
    await go(`/en/secrets?view=${view}`);
    await visible('[data-tab]');
    const secret = await address(link);
    if (secret) return secret;
  }
  throw new Error('There is no secret to show');
}

async function scanned() {
  await visible('[data-scanner="done"]');
}

async function hiddenSecrets() {
  await scanned();
  await click('[data-sample="hidden"]');
  await scanned();
}

async function wall() {
  await page.$eval('#keys', (el) => el.scrollIntoView());
}

async function useTheKey() {
  await visible('main ol button');
  await click('main ol button');
  await visible('main a[href*="/cases/"]');
  await sleep(2_000); // The sentences arrive one after the other.
}

async function shoot({ name, path, locale = 'en', width = DESKTOP, height, theme, act }) {
  const to = typeof path === 'function' ? await path() : path;
  const [least, most] = [height].flat();
  await page.evaluate((value) => localStorage.setItem('theme', value), theme);
  await page.setViewport({ width, height: least });
  await go(`/${locale}${to}`);
  await page.waitForFunction(() => !document.querySelector('main [aria-busy="true"]'));
  await act?.();
  if (most) {
    await sleep(600);
    // Not `fullPage`: that resizes the window while it captures, which can shift Arabic pages.
    const tall = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewport({ width, height: Math.min(tall, most) });
  }
  // The browser of this script has no scrollbars, so the room kept for them would stay empty. The
  // button of the development server is not a part of the page.
  await page.addStyleTag({
    content: 'html { scrollbar-gutter: auto !important } nextjs-portal { display: none }',
  });
  await sleep(2_000); // Bars slide over secrets, numbers and charts arrive.
  await page.screenshot({ path: `${OUT}${name}.png` });
  console.log(`${name}.png`);
}

const only = option('only')?.split(',');
const wanted = SHOTS.filter(({ name }) => !only || only.includes(name));
const needsAlarm = wanted.some(({ path }) => path === '/live' || path === caseOfTheDay);
let paused = false;
let failed = 0;
await mkdir(OUT, { recursive: true });
await signIn(page, BASE, 'analyst');
try {
  await page.setViewport({ width: DESKTOP, height: 900 });
  if (needsAlarm && !process.argv.includes('--no-attack')) paused = await raiseAlarm();
  for (const shot of wanted) {
    await shoot(shot).catch((error) => {
      failed += 1;
      console.log(`${shot.name}: ${String(error).split('\n')[0]}`);
    });
  }
} finally {
  if (paused) {
    await page.setViewport({ width: DESKTOP, height: 900 });
    await go('/en/live');
    await setRunning(true);
  }
  await browser.close();
}

const unique = [...new Set(problems)];
if (unique.length) console.log(`\nConsole problems:\n${unique.join('\n')}`);
process.exit(failed ? 1 : 0);
