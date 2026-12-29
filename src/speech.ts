// Reads text aloud with the speech voices the browser offers (the Web Speech API).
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
  /** Called with the character index each time the voice reaches a new word (not every voice reports this). */
  onWord?: (index: number) => void;
}

const LANG_TAG = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i;
/** Names that usually mean a higher quality voice. */
const GOOD = /natural|neural|premium|enhanced|online/i;
const clamp = (n: number, lo: number, hi: number) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : 1);
const norm = (s: string) => s.replace(/_/g, '-').toLowerCase();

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

/**
 * Picks a voice: an exact name first, then a language tag, then part of a name, then the page language.
 * Within a language, voices that sound better (natural, neural, premium) come first.
 * The hint 'local' only considers voices on the device.
 */
export function pickVoice(
  all: readonly SpeechSynthesisVoice[],
  hint = '',
  lang = '',
): SpeechSynthesisVoice | undefined {
  const raw = hint.trim().toLowerCase();
  const voices = raw === 'local' ? all.filter((v) => v.localService) : all;
  const h = raw === 'local' ? '' : raw;
  if (h) {
    const exact = voices.find((v) => v.name.toLowerCase() === h);
    if (exact) return exact;
    if (!LANG_TAG.test(h)) {
      const part = voices.find((v) => v.name.toLowerCase().includes(h));
      if (part) return part;
    }
  }
  const want = norm(h && LANG_TAG.test(h) ? h : lang);
  if (!want) return voices.find((v) => v.default) ?? voices[0];
  const primary = want.split('-')[0];
  const same = voices.filter((v) => norm(v.lang) === want);
  const near = same.length ? same : voices.filter((v) => norm(v.lang).split('-')[0] === primary);
  if (!near.length) return undefined;
  return near.find((v) => GOOD.test(v.name)) ?? near.find((v) => v.default) ?? near[0];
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
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!s || !clean || !speechAllowed()) return Promise.resolve();
  const ticket = ++seq;
  current = { utterance: null, owner, ticket };
  if (s.speaking || s.pending) s.cancel();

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
