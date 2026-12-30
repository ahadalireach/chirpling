---
name: chirpling
description: Add an animated Chirpling mascot to a web page or README. Use for empty states, toasts, 404 pages, form hints, onboarding and default avatars. Covers install, attributes, moods, the speech bubble, React and the image API.
---

# Add a Chirpling mascot

Chirpling is a free (MIT) npm package: one custom element, `<chirp-ling>`, draws a small animated mascot with 12 moods and a speech bubble that types. No dependencies, about 10 kB gzipped. Site and builder: https://chirpling.vercel.app

## 1. Install

- Bundler: `npm i chirpling`, then `import 'chirpling/auto';` once (it defines `<chirp-ling>`).
- No build step: `<script src="https://cdn.jsdelivr.net/npm/chirpling"></script>`

## 2. Place it

```html
<chirp-ling shape="bean" mood="happy" color="#ffc145" say="Nothing here yet."></chirp-ling>
```

React (works with Next.js App Router, already marked 'use client'):

```jsx
import { Chirpling } from 'chirpling/react';

<Chirpling mood="sleepy" say="No new messages." />
```

- Vue: set `compilerOptions.isCustomElement = (tag) => tag === 'chirp-ling'`.
- Angular: add `CUSTOM_ELEMENTS_SCHEMA`.

## 3. Options

- `shape`: pebble, bean, square, drop, ghost, cloud
- `face`: dot, button, oval
- `mood`: idle, happy, love, wink, surprised, thinking, confused, sad, sleepy, angry, celebrate, wave
- `accessory`: none, sprout, antenna, ears, horns, bow, glasses, halo, crown, cap
- `color`, `accent`, `ink`: any CSS colour
- `seed`: any text (name, email, user ID) always gives the same mascot. Use it for default avatars.
- `say`: text for the speech bubble; `bubble`: right, left, top or bottom
- `size` (or CSS `--m-size`), `label` (accessible name), `no-arms`, `no-feet`, `still` (no motion), `follow` (face turns toward the pointer)
- Sound is off by default. `voice` (chirp, babble, bubble, robot, deep) adds short chirps; `speak` reads the bubble aloud with the browser's speech voices. Browsers play sound only after a click or key press.

## 4. Control it from code

```js
const el = document.querySelector('chirp-ling');
el.feel('celebrate');
await el.say('Saved!', { mood: 'happy', hideAfter: 3000 });
el.hush();
```

Events: `mascot-said`, `mascot-mood`.

## 5. Where scripts can't run (README, Notion, docs)

Use the image API. Every parameter is optional:

```md
![Mascot](https://chirpling.vercel.app/api/svg?shape=ghost&accessory=halo&mood=happy&size=120)
```

- `seed=any-name` gives the same mascot as the `seed` attribute.
- `animate=0` gives a still image.
- OpenAPI description: https://chirpling.vercel.app/openapi.json

## Good to know

- Respects `prefers-reduced-motion`. Bubble text is set with `textContent` and read by screen readers.
- Pick a mood that matches the moment: `sleepy` or `idle` for empty lists, `happy` or `celebrate` after a save, `confused` on a 404, `wave` for a welcome.
- Full docs: https://chirpling.vercel.app/llms-full.txt
