// Reads text aloud with the speech voices the browser offers (the Web Speech API).
// Emoji and symbols are left out of what the voice hears; see speakable().
// This package ships no audio and makes no requests. Which voices exist depends on the browser and the device:
// some are on the device, some are online voices run by the browser maker, which receive the text.
// `voice: 'local'` keeps to voices on the device. Like the other sounds, speech waits for a click or key press.

export interface SpeechOptions {
  /**
   * A voice name (or part of one), a language tag such as 'en-GB', or 'local' for the best voice on the device.
   * Empty: the best voice for `lang`.
   */
  voice?: string;
  /** Language of the text, e.g. 'de'. Defaults to the page language. */
  lang?: string;
  /** 0.5 to 2. Default 1. */
  rate?: number;
  /** 0 to 2. Default 1. */
  pitch?: number;
  /** 0 to 1. Default 1. */
  volume?: number;
  /**
   * Called each time the voice reaches a new word (not every voice reports this), with the character index
   * just past that word in the text as spoken, which is `speakable(text)`.
   */
  onWord?: (index: number) => void;
}

const LANG_TAG = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i;
/** Names that usually mean a higher quality voice (Edge, Apple and others). */
const GOOD = /natural|neural|premium|enhanced/i;
/** Chrome's own voices: much clearer than the older system voices listed next to them. */
const CHROME = /^google\b/i;
/** Voices that read several languages: fine, but a voice made for one language says it more reliably. */
const MULTI = /multiling|mehrsprachig/i;
/** Apple's sound-effect voices and the oldest robotic ones. Picked only when asked for by name. */
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|pipe organ|superstar|trinoids|whisper|wobble|zarvox)\b/i;
const OLD = /^(fred|junior|ralph|kathy|princess)\b|espeak/i;
/** The usual region for a language when the page and the visitor give none. */
const MAIN: Record<string, string> = { en: 'us', ja: 'jp', zh: 'cn', pt: 'br', ko: 'kr', hi: 'in', ar: 'sa', sv: 'se', da: 'dk', el: 'gr', cs: 'cz', uk: 'ua', he: 'il', nb: 'no', fa: 'ir', ur: 'pk', vi: 'vn' };
const clamp = (n: number, lo: number, hi: number) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : 1);
const norm = (s: string) => s.replace(/_/g, '-').toLowerCase();

const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u{FE0E}\u{FE0F}\u200D\u20E3]/gu;
const SYMBOL = /[\p{So}\p{Sk}\u2190-\u21FF\u2022\u2023\u2043\u25E6*_~`|]/gu;
const KEEP = new Set(['\u00B0', '\u2103', '\u2109']); // °, ℃, ℉ are read as degrees

/**
 * The text as a voice should hear it: emoji, symbols and markdown marks are left out (otherwise some voices
 * read their names aloud), web addresses lose their https://, and repeated punctuation is cut to one mark.
 */
export function speakable(text: string): string {
  return text
    .replace(EMOJI, ' ')
    .replace(SYMBOL, (ch) => (KEEP.has(ch) ? ch : ' '))
    .replace(/\bhttps?:\/\/(www\.)?/gi, '')
    .replace(/(\S)\/(?=\s|$)/g, '$1')
    .replace(/([!?.,;:。！？、])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function synth(): SpeechSynthesis | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  if (typeof SpeechSynthesisUtterance === 'undefined') return null;
  return window.speechSynthesis;
}

/** True when this browser can speak at all. */
export function canSpeak(): boolean {
  return synth() !== null;
}

/** True when speech may start now: supported, and the visitor has already clicked or typed on the page. */
export function speechAllowed(): boolean {
  if (!canSpeak()) return false;
  const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  return activation ? activation.hasBeenActive : true;
}

/** The voices on this device. Can be empty until the browser has loaded them. */
export function speechVoices(): SpeechSynthesisVoice[] {
  return synth()?.getVoices() ?? [];
}

/** The region the visitor would expect for a language: their own if they use it, else the usual one. */
function wantedRegion(primary: string): string {
  const mine = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : [];
  for (const tag of mine) {
    const [p, r] = norm(tag || '').split('-');
    if (p === primary && r) return r;
  }
  return MAIN[primary] ?? primary;
}

function score(v: SpeechSynthesisVoice, region: string): number {
  let s = 0;
  if (GOOD.test(v.name)) s += 4;
  else if (CHROME.test(v.name)) s += 3;
  if (MULTI.test(v.name)) s -= 0.5;
  if (OLD.test(v.name)) s -= 2;
  if (region && norm(v.lang).split('-')[1] === region) s += 2;
  if (v.default) s += 0.5;
  return s;
}

/**
 * Picks a voice: an exact name first, then a language tag, then part of a name, then the page language.
 * Within a language it prefers clearer voices (natural, neural, premium, Chrome's own) and the region
 * the visitor expects (en-US over en-AU, de-DE over de-AT, unless the visitor uses that region).
 * The hint 'local' only considers voices on the device.
 */
export function pickVoice(
  all: readonly SpeechSynthesisVoice[],
  hint = '',
  lang = '',
): SpeechSynthesisVoice | undefined {
  const raw = hint.trim().toLowerCase();
  const pool = raw === 'local' ? all.filter((v) => v.localService) : all;
  const h = raw === 'local' ? '' : raw;
  if (h) {
    const exact = pool.find((v) => v.name.toLowerCase() === h);
    if (exact) return exact;
    if (!LANG_TAG.test(h)) {
      const part = pool.find((v) => v.name.toLowerCase().includes(h));
      if (part) return part;
    }
  }
  const voices = pool.filter((v) => !NOVELTY.test(v.name));
  const want = norm(h && LANG_TAG.test(h) ? h : lang);
  if (!want) return voices.find((v) => v.default) ?? voices[0];
  const [primary, given] = want.split('-');
  const same = voices.filter((v) => norm(v.lang) === want);
  const near = same.length ? same : voices.filter((v) => norm(v.lang).split('-')[0] === primary);
  if (!near.length) return undefined;
  const region = same.length ? '' : given && given.length === 2 ? given : wantedRegion(primary);
  let best = near[0];
  let top = score(best, region);
  for (const v of near.slice(1)) {
    const s = score(v, region);
    if (s > top) [best, top] = [v, s];
  }
  return best;
}

function pageLang(): string {
  if (typeof document === 'undefined') return '';
  return document.documentElement.lang || (typeof navigator !== 'undefined' ? navigator.language : '') || '';
}

let seq = 0;
let current: { utterance: SpeechSynthesisUtterance | null; owner: unknown; ticket: number } | null = null;

/** Browsers can load their voice list late; wait a moment for it, but never long. */
function voicesSoon(s: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      s.removeEventListener?.('voiceschanged', done);
      resolve(s.getVoices());
    };
    const timer = setTimeout(done, 800);
    s.addEventListener?.('voiceschanged', done);
  });
}

/**
 * Speaks the text. Resolves when it ends, is stopped or fails, so it is safe to await.
 * Only one text is spoken at a time: starting a new one stops the last.
 */
export function speak(text: string, opts: SpeechOptions = {}, owner: unknown = null): Promise<void> {
  const s = synth();
  const clean = speakable(text);
  if (!s || !clean || !speechAllowed()) return Promise.resolve();
  const ticket = ++seq;
  current = { utterance: null, owner, ticket };
  if (s.speaking || s.pending) s.cancel();
  if (s.paused) s.resume(); // Chrome can leave the queue paused after a tab was in the background

  return new Promise((resolve) => {
    const start = (voices: SpeechSynthesisVoice[]) => {
      if (current?.ticket !== ticket) return resolve(); // stopped or replaced while waiting
      const hint = (opts.voice ?? '').trim();
      const lang = opts.lang || pageLang();
      const voice = pickVoice(voices, hint, lang);
      if (!voice && hint.toLowerCase() === 'local') {
        current = null; // no voice on the device for this language: stay quiet rather than go online
        return resolve();
      }
      const u = new SpeechSynthesisUtterance(clean);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else {
        u.lang = LANG_TAG.test(hint) ? hint : lang;
      }
      u.rate = clamp(opts.rate ?? 1, 0.5, 2);
      u.pitch = clamp(opts.pitch ?? 1, 0, 2);
      u.volume = clamp(opts.volume ?? 1, 0, 1);
      current.utterance = u; // keeping a reference also stops some browsers from dropping `end`

      let timer = 0;
      const finish = () => {
        clearTimeout(timer);
        if (current?.ticket === ticket) current = null;
        resolve();
      };
      u.onend = finish;
      u.onerror = finish;
      if (opts.onWord) {
        const onWord = opts.onWord;
        u.onboundary = (e) => {
          if (e.name === 'word' || e.name === undefined) onWord(e.charIndex + (e.charLength || 0));
        };
      }
      // Some engines never send `end`. Nobody should wait forever for a short line.
      timer = window.setTimeout(finish, 5000 + clean.length * 150);
      s.speak(u);
    };
    const voices = s.getVoices();
    if (voices.length) start(voices);
    else void voicesSoon(s).then(start);
  });
}

/** Stops speech. With an owner, only if that owner started the current speech. */
export function stopSpeaking(owner?: unknown): void {
  const s = synth();
  if (!s || !current) return;
  if (owner !== undefined && current.owner !== owner) return;
  current = null;
  s.cancel();
}

/** True while the given owner (or anyone, without one) is speaking. */
export function isSpeaking(owner?: unknown): boolean {
  return current !== null && (owner === undefined || current.owner === owner);
}
