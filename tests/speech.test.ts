import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineMascot, type MascotElement } from '../src/element';
import { TAG } from '../src/name';
import { pickVoice, speak, stopSpeaking } from '../src/speech';

// A stand-in for the browser's speech engine: it records what it was asked to say.
class FakeUtterance {
  voice: SpeechSynthesisVoice | null = null;
  lang = '';
  rate = 1;
  pitch = 1;
  volume = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onboundary: ((e: { name: string; charIndex: number; charLength: number }) => void) | null = null;
  constructor(public text: string) {}
}

const voice = (name: string, lang: string, isDefault = false, localService = true) =>
  ({ name, lang, default: isDefault, localService, voiceURI: name }) as SpeechSynthesisVoice;

const VOICES = [
  voice('Basic English', 'en-US', true),
  voice('Clear English Natural', 'en-US', false, false),
  voice('Online Japanese', 'ja-JP', false, false),
  voice('British Voice', 'en-GB'),
  voice('Deutsche Stimme', 'de-DE'),
  voice('Tom', 'en-AU'),
];

let queue: FakeUtterance[] = [];
const engine = {
  get speaking() { return queue.length > 0; },
  pending: false,
  getVoices: () => VOICES,
  speak: vi.fn((u: FakeUtterance) => { queue.push(u); }),
  cancel: vi.fn(() => {
    const was = queue;
    queue = [];
    for (const u of was) u.onerror?.();
  }),
};
const finishSpeaking = () => {
  const u = queue.shift();
  u?.onend?.();
};

beforeAll(() => {
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  Object.defineProperty(window, 'speechSynthesis', { value: engine, configurable: true });
  defineMascot();
});

beforeEach(() => {
  queue = [];
  engine.speak.mockClear();
  engine.cancel.mockClear();
  document.documentElement.lang = 'en';
});

afterEach(() => {
  Reflect.deleteProperty(navigator, 'userActivation');
});

describe('pickVoice', () => {
  it('takes an exact name first, even a short one', () => {
    expect(pickVoice(VOICES, 'Tom')?.name).toBe('Tom');
  });

  it('takes a language tag', () => {
    expect(pickVoice(VOICES, 'en-GB')?.name).toBe('British Voice');
    expect(pickVoice(VOICES, 'de')?.name).toBe('Deutsche Stimme');
  });

  it('takes part of a name', () => {
    expect(pickVoice(VOICES, 'deutsche')?.name).toBe('Deutsche Stimme');
  });

  it('prefers a better sounding voice within the page language', () => {
    expect(pickVoice(VOICES, '', 'en-US')?.name).toBe('Clear English Natural');
  });

  it('falls back from a region to the language', () => {
    expect(pickVoice(VOICES, '', 'de-AT')?.name).toBe('Deutsche Stimme');
  });

  it('gives nothing for a language the device lacks, so the browser decides', () => {
    expect(pickVoice(VOICES, '', 'ko')).toBeUndefined();
  });

  it('keeps to voices on the device with local', () => {
    expect(pickVoice(VOICES, 'local', 'en-US')?.name).toBe('Basic English');
    expect(pickVoice(VOICES, 'local', 'ja')).toBeUndefined();
    expect(pickVoice(VOICES, '', 'ja')?.name).toBe('Online Japanese');
  });
});

describe('speak()', () => {
  it('speaks with a voice for the page language and resolves at the end', async () => {
    document.documentElement.lang = 'de';
    let done = false;
    const p = speak('  Hallo   Welt ').then(() => { done = true; });
    expect(engine.speak).toHaveBeenCalledTimes(1);
    const u = queue[0];
    expect(u.text).toBe('Hallo Welt');
    expect(u.voice?.name).toBe('Deutsche Stimme');
    await Promise.resolve();
    expect(done).toBe(false);
    finishSpeaking();
    await p;
    expect(done).toBe(true);
  });

  it('keeps rate, pitch and volume in range', () => {
    void speak('Hi', { rate: 9, pitch: -1, volume: 3 });
    const u = queue[0];
    expect([u.rate, u.pitch, u.volume]).toEqual([2, 0, 1]);
    stopSpeaking();
  });

  it('stays silent until the visitor has clicked or typed', async () => {
    Object.defineProperty(navigator, 'userActivation', { value: { hasBeenActive: false }, configurable: true });
    await speak('Hello');
    expect(engine.speak).not.toHaveBeenCalled();
  });

  it('stays quiet with local when the device has no voice for the language', async () => {
    document.documentElement.lang = 'ja';
    await speak('こんにちは', { voice: 'local' });
    expect(engine.speak).not.toHaveBeenCalled();
  });

  it('only stops speech that the owner started', () => {
    const a = {};
    void speak('One', {}, a);
    stopSpeaking({});
    expect(engine.cancel).not.toHaveBeenCalled();
    stopSpeaking(a);
    expect(engine.cancel).toHaveBeenCalledTimes(1);
  });
});

describe('<chirp-ling speak>', () => {
  function make(attrs: Record<string, string>): MascotElement {
    const el = document.createElement(TAG) as MascotElement;
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    document.body.append(el);
    return el;
  }

  it('reads the bubble text aloud, moves its mouth, and resolves when the voice ends', async () => {
    const el = make({ speak: '' });
    let done = false;
    const p = el.say('Saved!', { speed: 0 }).then(() => { done = true; });
    expect(queue[0]?.text).toBe('Saved!');
    const fig = el.shadowRoot!.querySelector('.fig')!;
    expect(fig.classList.contains('talking')).toBe(true);
    await Promise.resolve();
    expect(done).toBe(false);
    finishSpeaking();
    await p;
    expect(fig.classList.contains('talking')).toBe(false);
    el.remove();
  });

  it('uses the voice named in the attribute', () => {
    const el = make({ speak: 'en-GB' });
    void el.say('Hello', { speed: 0 });
    expect(queue[0]?.voice?.name).toBe('British Voice');
    el.hush();
    el.remove();
  });

  it('stops talking on hush() and when a new line replaces the old one', async () => {
    const el = make({ speak: '' });
    const first = el.say('First line', { speed: 0 });
    const second = el.say('Second line', { speed: 0 });
    await first; // replaced, so it resolves instead of hanging
    expect(queue.map((u) => u.text)).toEqual(['Second line']);
    el.hush();
    await second;
    expect(queue).toEqual([]);
    el.remove();
  });

  it('does not speak without the attribute', async () => {
    const el = make({});
    await el.say('Quiet', { speed: 0 });
    expect(engine.speak).not.toHaveBeenCalled();
    el.remove();
  });

  it('stops speaking when removed from the page', () => {
    const el = make({ speak: '' });
    void el.say('Bye', { speed: 0 });
    el.remove();
    expect(queue).toEqual([]);
  });
});
