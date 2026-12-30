<p align="center">
  <img src="https://chirpling.vercel.app/api/svg?shape=pebble&mood=wave&accessory=sprout&size=140" width="140" alt="Chirpling waving" />
</p>

<h1 align="center">chirpling</h1>

<p align="center">
  Little mascots that talk. An animated character with twelve moods, a speech bubble that types, tiny chirps, and its words read aloud.<br />
  One web component. Zero dependencies. About 10 kB gzipped.
</p>

<p align="center">
  <a href="https://chirpling.vercel.app">Website and builder</a> ·
  <a href="https://chirpling.vercel.app/gallery/">Gallery</a> ·
  <a href="#install">Install</a> ·
  <a href="#use-it">Use it</a> ·
  <a href="#image-api">Image API</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/chirpling"><img src="https://img.shields.io/npm/v/chirpling?color=ff8a4c" alt="npm version" /></a>
  <a href="https://bundlejs.com/?q=chirpling"><img src="https://img.shields.io/bundlejs/size/chirpling?color=ff8a4c" alt="gzipped size" /></a>
  <img src="https://img.shields.io/badge/dependencies-0-ff8a4c" alt="zero dependencies" />
  <a href="./LICENSE"><img src="https://img.shields.io/npm/l/chirpling?color=ff8a4c" alt="MIT license" /></a>
</p>

<p align="center">
  <a href="https://chirpling.vercel.app"><img src="https://raw.githubusercontent.com/ahadalireach/chirpling/main/site/public/og.png" width="100%" alt="Animated mascots that talk: an orange Chirpling waves and says &quot;Hi! I can talk.&quot; next to a winking ghost and a mascot with a crown" /></a>
</p>

---

Empty states, onboarding, toasts, 404 pages and form errors usually get a line of grey text. Chirpling puts a small character there instead: it can look happy, confused or sleepy, say a line in a speech bubble, and (if you want) chirp while it types.

- **Six bodies, three faces, ten extras, any colours.** Pick on the [builder](https://chirpling.vercel.app#build) and copy the code.
- **Twelve moods** with their own motion: idle, happy, love, wink, surprised, thinking, confused, sad, sleepy, angry, celebrate, wave.
- **A speech bubble** that types text and is read out by screen readers.
- **`follow`** makes the face turn toward the pointer.
- **A mascot per user:** `seed="ada@example.com"` always draws the same mascot, so it works as a default avatar. The seed never appears in the output.
- **A gallery of all 2,160 designs** at [chirpling.vercel.app/gallery](https://chirpling.vercel.app/gallery/), filtered by body, extra, mood, eyes and colours. Each one copies as code or downloads as a file.
- **Export** from the builder or the gallery as SVG, PNG, HTML, React or an image URL, animated or still.
- **It can read its words aloud.** Add `speak` and the mascot says the bubble text in the page language while its mouth moves, using the speech voices the browser offers. No key, no server, no audio files.
- **Five chirp voices** (chirp, babble, bubble, robot, deep) made live with Web Audio. No sound files, and off unless you turn it on.
- **Works anywhere HTML works**: plain pages, React, Vue, Svelte, Astro, WordPress. A small React wrapper is included.
- **An image URL** for places where scripts can't run: GitHub READMEs, Notion, docs.
- Respects `prefers-reduced-motion`. Text is set with `textContent`, never parsed as HTML.

## Get your own mascot

Type your GitHub username in the [avatars section](https://chirpling.vercel.app/#avatars) and paste the line it gives you into your profile README. The same name always draws the same mascot, and anyone who clicks it can make their own:

[![My Chirpling](https://chirpling.vercel.app/api/svg?seed=ahadalireach&mood=wave&size=96)](https://chirpling.vercel.app/?me=ahadalireach#avatars)

Put yours on your profile? Show it in [Show and tell](https://github.com/ahadalireach/chirpling/discussions/categories/show-and-tell).

## Install

```bash
npm i chirpling
```

Or with no build step:

```html
<script src="https://cdn.jsdelivr.net/npm/chirpling"></script>
```

## Use it

### HTML

```js
import 'chirpling/auto'; // registers <chirp-ling>
```

```html
<chirp-ling shape="bean" mood="happy" color="#ffc145" say="Welcome back!"></chirp-ling>
```

### React

```jsx
import { Chirpling } from 'chirpling/react';

export function EmptyInbox() {
  return <Chirpling shape="ghost" mood="sleepy" say="Nothing new. Time for a walk?" />;
}
```

The ref gives you the element, so `ref.current.say('Saved!')` works. The React entry is marked `'use client'`, so it works in the Next.js App Router, and it renders on the server without errors.

### Other frameworks

`<chirp-ling>` is a standard custom element. Import `chirpling/auto` once in client code, then use the tag. A few frameworks need to be told about the tag:

```js
// Vue: vite.config.ts
vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === 'chirp-ling' } } })

// Angular: the component that uses it
@Component({ schemas: [CUSTOM_ELEMENTS_SCHEMA] })
```

Svelte, Solid, Astro and plain pages need nothing extra.

### Make it react

```js
const pip = document.querySelector('chirp-ling');

pip.feel('celebrate');                       // change mood, with a little bounce
await pip.say('Saved!', { mood: 'happy', hideAfter: 3000 });
pip.hush();                                  // hide the bubble
```

`say()` returns a promise that resolves when the text has finished typing.

## Attributes

| Attribute | Values | Default |
| --- | --- | --- |
| `shape` | pebble, bean, square, drop, ghost, cloud | `pebble` |
| `face` | dot, button, oval | `button` |
| `mood` | idle, happy, love, wink, surprised, thinking, confused, sad, sleepy, angry, celebrate, wave | `idle` |
| `accessory` | none, sprout, antenna, ears, horns, bow, glasses, halo, crown, cap | `none` |
| `seed` | any text: picks shape, face, extra and colours; other attributes still win | |
| `color` | any CSS colour (body) | `#ff8a4c` |
| `accent` | any CSS colour (cheeks, feet, extras) | `#ff5f7e` |
| `ink` | any CSS colour (eyes, mouth) | `#1f1b16` |
| `say` | text for the bubble | |
| `voice` | off, chirp, babble, bubble, robot, deep | `off` |
| `pitch` | 0.5 to 2 | `1` |
| `volume` | 0 to 1 | `0.6` (chirps), `1` (speech) |
| `speak` | flag, a language tag (`en-GB`), a voice name, or `local` | off |
| `size` | number (px) or any CSS length | `96` |
| `bubble` | right, left, top, bottom | `right` |
| `label` | name for screen readers; empty hides the figure from them | `Mascot` |
| `no-arms`, `no-feet`, `still` | flags | off |
| `follow` | flag: the face turns toward the pointer | off |

### Events

- `mascot-said`: the bubble finished typing. `event.detail.text`
- `mascot-mood`: `feel()` changed the mood. `event.detail.mood`

### Styling

CSS variables: `--m-size`, `--m-bubble-bg`, `--m-bubble-ink`, `--m-bubble-line`, `--m-bubble-radius`.
For anything else use `::part(figure)` and `::part(bubble)`.

```css
chirp-ling { --m-bubble-bg: #1f1b16; --m-bubble-ink: #fff; }
```

### Spoken words

```html
<chirp-ling speak say="Your file is saved."></chirp-ling>
<chirp-ling speak="de-DE" say="Gespeichert."></chirp-ling>
```

With `speak`, `say()` reads the text aloud as well as typing it, and the mouth moves while it talks. The voice is picked from the ones the browser offers, in the page language (or the element's `lang`). Within that language it prefers the clearer voices (natural or neural ones, and Chrome's own over the older system voices) and the usual region: en-US over en-AU, de-DE over de-AT, unless the visitor's own settings use that region. `speak="en-GB"` asks for a language; a voice name from `speechVoices()` (or part of one) asks for that voice. `volume` applies too, and the voice follows `pitch` only a little so it never sounds squeaky. `say()` resolves when the voice has finished, so you can chain lines into a tour. A new line or `hush()` stops the old one.

Emoji, symbols and markdown marks are left out of what the voice hears, so `Saved ✅` is read as "Saved", not "Saved check mark button". When a voice would say a word wrongly (a product name, an abbreviation), give it a spoken form; the bubble still shows the written text:

```js
mascot.say('Welcome to Chirpling', { spoken: 'Welcome to Chirp ling' });
```

Some browsers offer online voices as well as voices on the device. With an online voice, the browser sends the text to its maker's speech service. `speak="local"` keeps to voices on the device, and stays quiet if none fits the language. Where speech isn't supported, the bubble types as usual.

The same works without the element:

```js
import { speak, stopSpeaking, speechVoices, speakable } from 'chirpling';

await speak('Saved!', { voice: 'en-GB', rate: 1.1 });
speakable('Done 🎉!!'); // "Done!": the text as the voice will hear it
```

### Sound

Browsers only play sound after the person has clicked or pressed a key on the page. Chirpling waits for that, so setting `voice` or `speak` never plays audio on page load. Call `unlockVoice()` from your own click handler if you want to be sure.

## Image API

Same drawing, as an SVG image. Animated by default.

```md
![Mascot](https://chirpling.vercel.app/api/svg?shape=bean&mood=love&color=ffc145&accent=ff7b54&accessory=sprout)
```

Parameters: `seed`, `shape`, `face`, `mood`, `accessory`, `color`, `accent`, `ink` (hex without `#`), `arms=0`, `feet=0`, `animate=0`, `size` (px, default 160), `label`. `seed` draws the same mascot as the `seed` attribute; the other parameters still win.

## Avatars from a seed

```html
<chirp-ling seed="user_4821"></chirp-ling>
```

```js
import { lookFromSeed, drawMascot } from 'chirpling';

const svg = drawMascot({ ...lookFromSeed(user.id), mood: 'happy' }, { size: 64 });
```

On your GitHub profile, with your username as the seed (the website's avatars section writes this line for you; see [Get your own mascot](#get-your-own-mascot)):

```md
[![My Chirpling](https://chirpling.vercel.app/api/svg?seed=your-username&mood=wave&size=120)](https://chirpling.vercel.app/?me=your-username#avatars)
```

## Just the drawing

```js
import { drawMascot } from 'chirpling';

const svg = drawMascot({ shape: 'cloud', mood: 'thinking' }, { size: 128, animate: true });
```

Same input, same output, so it works on the server too.

## Develop

```bash
npm install
npm test          # vitest
npm run build     # package into dist/
npm run site:dev  # the website, with the builder
```

If Chirpling saves you a screen of grey text, a star on [GitHub](https://github.com/ahadalireach/chirpling) helps other people find it.

## License

MIT © [Ahad Ali](https://ahadali.netlify.app)
