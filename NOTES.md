# Chirpling: working notes

Private notes for whoever works on this next. Not part of the npm package (`files` is only `dist`). The repo can carry this file; nothing in it is secret.

Updated Tue 29 Dec 2026.

## What it is

An npm package plus website: a small animated mascot as one web component, `<chirp-ling>`. It has moods, a speech bubble that types, and optional Web Audio voices. There's also an SVG image API for READMEs. It's for empty states, onboarding, toasts, 404 pages and form errors.

## Status

| Part | State |
|---|---|
| Package (`src/`) | Done. 17 tests pass, typecheck clean, 7.1 kB gzip (global build) |
| Website (`site/`) | Done and checked by screenshot on desktop (1360 px) and mobile (375 px) |
| Image API (`api/svg.ts`) | Done, tested with a fake request. It runs only on Vercel; locally the site falls back to drawing in the browser |
| GitHub repo `ahadalireach/chirpling` | **Not created.** Needs Ahad's OK |
| npm publish | **Not done.** npm is not logged in (`npm login` opens the browser) |
| Vercel deploy | **Not done.** Vercel CLI isn't installed or logged in. Easiest: import the GitHub repo on vercel.com; `vercel.json` already has the build settings |

All three names were free when checked on 29 Dec: npm `chirpling` (404), GitHub `ahadalireach/chirpling`, and `chirpling.vercel.app`.

## Publish steps (only after Ahad says yes)

1. `git init`, then commit as `Ahad Ali <ahadali.reach@gmail.com>` with no co-author line. Run `gh repo create ahadalireach/chirpling --public --source . --push`.
2. Run `npm login` (browser), then `npm test && npm run build && npm publish`. `prepublishOnly` isn't set, so build first.
3. On vercel.com: New Project, import the repo. The settings come from `vercel.json` (build `npm run vercel-build`, output `site/dist`, function `api/svg.ts`). Set the project name to `chirpling` so the URL is chirpling.vercel.app.
4. Check that https://chirpling.vercel.app/api/svg?mood=wave returns an image, and that the README badges and the top image load.
5. Add the repo to the GitHub profile pins and the portfolio projects list (`portfolio/content/site.ts`) and log it in `content/BRAND.md`.

## Research (28 to 29 Dec)

- **Inspiration:** nilbuild/cute-icon and kamran.fyi/cute-icon. That's an agent skill plus about 1,400 SVG files, with 9 stars, no npm package and no sound. Nothing was copied from it: no code, no drawings, no layout.
- **Junaid's model:** `@isdisposable/js` is a small TypeScript package built with tsup, with zero dependencies, a docs site, a free package and a paid API. We follow the same shape: package plus site plus image API (the API can turn paid later if it gets traffic).
- **Closest competitors:**
  - **Bloub** (`@meowsora/bloub`) has 14 shapes and 15 states, about 14k downloads a week, and is very active. It's the main one to watch.
  - **page-mascot** has about 1.5k stars.
  - **react-kawaii** hasn't been updated in years.
- **Gap we fill:** speech bubble with typing, synthesized voices, one framework-free web component, an image URL, and a builder that writes the code.
- **DevWeekends / Pathment / Edorax mascots:** the user shared these as context. None of their shapes or art was used.

## Decisions

- **Name:** `chirpling` ("chirp" for the voices, "-ling" for small). `moodling` was dropped because moodling.vercel.app is already a K-Pop app and the GitHub user exists.
- **Tag:** `chirp-ling`, set in one place, `src/name.ts`.
- **Art:** all shapes are drawn in code (`src/draw.ts`). The same options always give the same SVG, so it works on a server. viewBox `-8 -24 136 140`.
- **Sound:** off by default. It plays only after a click or key press, because browsers require that anyway and nobody wants a page that beeps.
- **Safety:**
  - Bubble text uses `textContent`.
  - Colours pass through `safeColor`.
  - Labels are escaped.
  - The API sends a strict CSP and nosniff, and cuts every query value at 64 characters.
- **Look of the site:**
  - Warm paper background (#f6f2ea) with ink and tangerine.
  - 1.5 px ink borders and offset shadows.
  - Fonts: Bricolage Grotesque, Instrument Sans, JetBrains Mono.
  - Chosen to look hand-made, not like a template.
- **No backend for now:** the image API is the only server part. Ideas for later: saved mascots, a paid high-traffic API.

## File map

| Path | What |
|---|---|
| `src/draw.ts` | Shapes, faces, moods, accessories, `drawMascot`, `safeColor`, `normalizeLook` |
| `src/motion.ts` | All animation CSS (`MOTION_CSS`) |
| `src/voice.ts` | Web Audio voices, `speakChar`, `playCue`, `unlockVoice` |
| `src/element.ts` | The `<chirp-ling>` element: attributes, `say`, `feel`, `hush`, events |
| `src/react.ts` | `Chirpling` React wrapper |
| `src/auto.ts` / `src/index.ts` | Auto-register entry / everything entry |
| `api/svg.ts` | Vercel function: `GET /api/svg?...` |
| `site/` | Website: `index.html`, `styles.css`, `main.ts` (builder, hero, snippets), `public/` (favicon, og.png), `vite.config.ts` |
| `tests/` | `draw`, `element`, `api` tests (vitest + happy-dom) |
| `.preview/` | Local screenshots and the OG source page (git-ignored) |

## Commands

```bash
npm test            # 17 tests
npm run typecheck
npm run build       # dist/
npm run site:dev    # local site at http://localhost:5173
npm run site:build  # site/dist/
```

To regenerate `site/public/og.png` (the source page `.preview/og.html` is local only):

```bash
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu --hide-scrollbars \
  --window-size=1200,630 --virtual-time-budget=4000 --screenshot="<abs path>\site\public\og.png" "file:///<abs path>/.preview/og.html"
```

 Headless Edge on Windows won't go below about 500 px wide. For a mobile check, load the page inside a 375 px iframe.

## Ideas for v0.2

- More shapes and a "hold item" slot (a coffee cup, a magnifier).
- A `follow` mode where the eyes track the cursor.
- A Vue/Svelte note in the README (it already works there as a plain element).
- A post for 1 Jan, "What I built this week", with a short screen recording of the builder.
