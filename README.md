# Kashif

**Find leaked keys, see who uses them, and replace them before they cost anything.** Kashif (كاشف, Arabic for "the one
who uncovers") reads code for secrets, adds up the evidence that a stranger is using a key, shows what that key opens, and
weighs what is cheaper: to switch it off now, to replace it without a gap, or to wait for a quiet hour.

This repository is the web app (Next.js, English and Arabic). The API (Python, FastAPI, PostgreSQL) lives in
**[Autonomous-Cyber-Threat-Secret-Leak-Detection-Engine-be](https://github.com/vaseem148/Autonomous-Cyber-Threat-Secret-Leak-Detection-Engine-be)**.

![The wall of keys while a stranger uses one of them](docs/screenshots/live.png)

> The demo company "Falaj Delivery", its code, its keys and its thieves are simulated, and every page says so. That is the
> point: in a simulated company the truth is known, so every alarm and every decision can be graded.

|         |                                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------------ |
| Stack   | Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Radix UI                   |
| Data    | TanStack Query 5, types generated from the API's OpenAPI schema                                        |
| Charts  | Hand-written SVG, no chart library: odds meters, evidence, what a key opens, cost curves               |
| i18n    | next-intl 4 with typed messages, full right-to-left layout, Archivo and IBM Plex Sans Arabic           |
| Live    | WebSocket with single-use tickets; 36 meters move every two seconds without a request                  |
| Quality | 131 unit tests, ESLint, Prettier, an end-to-end smoke test and a run through the app in a real browser |

## Screenshots

**The wall, dark.** Every key of the company with the odds that a stranger is using it. One of them is over the line.

![The wall of keys in the dark theme](docs/screenshots/live-dark.png)

|                                                                                                   |                                                                                               |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **A case**: what happened, what each option costs, who decides<br>![](docs/screenshots/case.png)  | **The same case in Arabic**<br>![](docs/screenshots/case-ar.png)                              |
| **The scanner**: it reads through base64 and says why<br>![](docs/screenshots/landing-result.png) | **A leaked secret**: the reasons and what it opens<br>![](docs/screenshots/secret.png)        |
| **Accuracy**: graded against the truth<br>![](docs/screenshots/accuracy.png)                      | **Play the thief**: what Kashif knew a moment later<br>![](docs/screenshots/leak.png)         |
| **All findings**<br>![](docs/screenshots/secrets.png)                                             | **Decoys**<br>![](docs/screenshots/decoys.png)                                                |
| **What Kashif may do alone**<br>![](docs/screenshots/settings.png)                                | **The wall in Arabic**<br>![](docs/screenshots/live-ar.png)                                   |
| **The landing page**<br>![](docs/screenshots/landing.png)                                         | **On a phone**<br>![](docs/screenshots/mobile-live.png) ![](docs/screenshots/mobile-case.png) |

## Run it

You need Node 22, pnpm 11 and the API on port 4009. The API brings its own PostgreSQL, so it is two commands: see its
[README](https://github.com/vaseem148/Autonomous-Cyber-Threat-Secret-Leak-Detection-Engine-be#quick-start).

```bash
cp .env.example .env.local   # the defaults point at http://127.0.0.1:4009
pnpm install
pnpm dev                     # http://localhost:3009
```

The login page has a button for each demo account (password `Demo@123`): `owner@kashif.demo`, `analyst@kashif.demo` and
`viewer@kashif.demo`.

**Try this first**

1. Open the landing page and scan the samples. A list of patterns raises an alarm for every string that looks like a key;
   compare that with what Kashif says, and read its reasons. Then paste your own text. Nothing is stored.
2. Open **Play the thief**: you find a key in a public file. Use it, and see what Kashif knew a moment later.
3. Sign in as owner, open **Live** and start an attack from the menu. "A thief without a leak" is the interesting one: no file
   gives the thief away, only the odds, which climb until they cross the line.
4. Open the case and read the decision: three options, each with its price. Let Kashif do it, or say no.
5. Open **Accuracy**. The demo company knows the truth, so the page shows what Kashif got wrong as well.

| Script                                               | What it does                                                                                                                 |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev` / `pnpm build` / `pnpm start`             | Next.js on port 3009. Building does not need the API                                                                         |
| `pnpm test`                                          | Vitest: message parity, formats, odds, chart scales, the graph of a key, session handling                                    |
| `pnpm lint` · `pnpm typecheck` · `pnpm format:check` | ESLint, `next typegen` with `tsc`, Prettier                                                                                  |
| `pnpm gen:api`                                       | Regenerates `src/lib/api/schema.d.ts` from the running API                                                                   |
| `pnpm smoke`                                         | Checks the running app and API, from the scanner to the live socket                                                          |
| `pnpm drive`                                         | Uses the app in headless Chrome: scans, plays the thief, starts an attack, visits every page on a phone, registers a company |
| `pnpm screenshots`                                   | Retakes the pictures above                                                                                                   |

`drive` and `screenshots` use `puppeteer-core` with the Chrome or Edge you already have. Set `CHROME_PATH` if it is in an
unusual place.

## What is in it

- **Landing page**: the scanner itself. Paste a text, see which strings are real secrets, how sure Kashif is and why.
- **Live**: a wall with every key of the company. Each tile shows its use and a meter with the odds that a stranger is using
  it, up to the line at which an alarm is raised. Commits stream in beside it.
- **Cases**: everything that happened to one key in one timeline, the three options with their costs, the curve of what
  waiting costs, and buttons for what people have to decide.
- **Leaked secrets**: each finding with the reasons for and against, where it is, whether it is still there, and what
  common tools would have said.
- **What a key opens**: a graph from the key over the systems behind it to the data, with the probability of every step.
- **Accuracy**: scanner, alarms and decisions against the truth, next to the rules that are common today, mistakes included.
- **Decoys**: keys that open nothing and report whoever tries them. One of them is public: that is "Play the thief".
- **Settings**: what Kashif may do alone, how often it may be wrong, members, keys for programs, signed reports, and an audit
  log whose chain of hashes can be checked.

Viewers see everything and can change nothing. Analysts decide cases, the owner also sets the limits.

## How it is built

```
src/
  app/[locale]/        routes; (app)/ is the signed-in shell
  components/          one folder per screen, plus credential/ (graph, evidence, users), charts/ and ui/ (Radix in Tailwind)
  lib/api/             fetch client, generated schema, named types
  lib/                 auth, realtime, queries, formats, chart scales
  i18n/                locale routing, typed messages, metadata
messages/              en.json and ar.json, kept in step by a test
scripts/               smoke, drive, screenshots, gen-api
```

**It looks like a declassified document**, because that is what it is: paper, ink, a black bar over every secret, a stamp for
every verdict, vermilion only for strangers and alarms. The bar is not decoration. The value behind it is not in the page,
since the API never had it.

**Sessions.** The browser only calls `/api/*` on its own origin, and Next.js forwards it to the API. That keeps the refresh
cookie first-party and `HttpOnly`, while the access token stays in memory. Parallel requests share one refresh. If the API
is restarting, the app waits and offers "Try again" instead of signing you out.

**Live updates.** The socket gets a single-use ticket over REST and subscribes to the open workspace. The odds arrive with the
event itself; everything else is only marked as stale and read again where it is visible. After a reconnect everything is
read once, since events sent in between are gone.

**Odds are written as bets.** "240 to 1" on a logarithmic track says more than a score of 73, and it can be checked: the line is
the number of keys times the hours of a month, divided by the false alarms that are allowed.

**Arabic is not an afterthought.** Layout uses logical properties, graphs are mirrored, code and masks keep their own
direction, and counts use Arabic's own plural forms.

## Environment

| Variable               | Purpose                                                     |
| ---------------------- | ----------------------------------------------------------- |
| `API_URL`              | Where `/api/*` is forwarded. Read at build time             |
| `NEXT_PUBLIC_WS_URL`   | The API's WebSocket address. Sockets go straight to the API |
| `NEXT_PUBLIC_SITE_URL` | The app's public address, for metadata and share links      |

## Docker, CI and deploy

```bash
docker build -t kashif-web --build-arg API_URL=https://api.example.com \
  --build-arg NEXT_PUBLIC_WS_URL=wss://api.example.com .
docker run -p 3009:3009 kashif-web
```

[GitHub Actions](.github/workflows/ci.yml) checks formatting, lint, types, tests and the build, then builds the image. On
Vercel, import the repository and set the three variables; [`vercel.json`](vercel.json) pins pnpm 11. Then add the site's
address to `WEB_ORIGIN` on the API, which checks it for CORS and for sockets.

## Known limitations

- All numbers come from one simulated company. Real code and real thieves will be harder.
- The settings of the demo cannot be changed, so that every visitor finds them whole. Register to try them.
- In a real workspace Kashif tells your systems what to do through a signed webhook; it has no access to your providers.
- The browser run covers Chrome and Edge, not Safari or Firefox.
- There is no offline mode; without the API the app shows its error states.

Licensed under [MIT](LICENSE).
