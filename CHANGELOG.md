# Changelog

## 0.1.5

- README: a picture at the top instead of the moving demo. No code changes.

## 0.1.4

- README: a short demo at the top, and "Get your own mascot" for your GitHub profile.
- Clearer npm description and keywords. No code changes.

## 0.1.3

- The light sheen on the body no longer shows as a grey crescent outside the outline on dark backgrounds. Drawings are otherwise unchanged.

## 0.1.2

- `mood="wave"` now waves only the arm. Before, the whole mascot swung with it, and in images (the image API, an `<img>` of the SVG) the feet went past the edge.
- README: the image API's `seed` parameter, and a line to put your mascot on your GitHub profile.

## 0.1.1

- Clearer spoken voices: natural and neural voices, and Chrome's own voices, now come before the older system voices, and the usual region comes first (en-US over en-AU, de-DE over de-AT) unless the visitor's settings use another. Sound-effect voices are only used when asked for by name.
- Emoji, symbols and markdown marks are left out of what the voice hears. New `speakable()` export shows the text as the voice will hear it.
- `say(text, { spoken })` gives the voice a different text from the bubble, for names or abbreviations it would say wrongly.
- The voice follows `pitch` only a little, and the mood chirp no longer plays over the first spoken word.
- README: a size badge that loads.

## 0.1.0

First release.

- `<chirp-ling>` web component: 6 shapes, 3 faces, 10 accessories (sprout, antenna, ears, horns, bow, glasses, halo, crown, cap or none), 12 moods, any colours. `PALETTES` export with 12 colour sets.
- `seed` attribute and `lookFromSeed()`: the same text always gives the same mascot, for default avatars.
- `follow` attribute: the face turns toward the pointer (off with reduced motion).
- Speech bubble with typing, `say()`, `hush()`, `feel()` and the `mascot-said` / `mascot-mood` events.
- Five Web Audio voices plus mood cues. Off by default.
- `speak` attribute: reads the bubble aloud with the browser's speech voices, in the page language, with a moving mouth. `speak="local"` keeps to voices on the device. `speak()`, `stopSpeaking()`, `pickVoice()` and `speechVoices()` exports.
- `say()` now resolves when a newer line or `hush()` replaces it, instead of waiting forever.
- `chirpling/react` wrapper, marked `'use client'` and safe to render on the server.
- `still` attribute turns all motion off; `animate=0` does the same for the image API.
- `drawMascot()` for plain SVG strings.
- Image API at `/api/svg`.
