# Changelog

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
