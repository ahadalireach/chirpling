// The <chirp-ling> custom element: the drawing, its motion, a speech bubble, a voice and spoken words.

import { drawMascot, lookFromSeed, normalizeLook, type MascotLook, type Mood } from './draw.js';
import { playCue, speakChar, VOICES, type Voice } from './voice.js';
import { TAG } from './name.js';
import { MOTION_CSS } from './motion.js';
import { speak, speakable, speechAllowed, speechVoices, stopSpeaking } from './speech.js';

const STYLE = `
:host{display:inline-flex;align-items:center;gap:.6em;font:inherit;color:inherit;vertical-align:middle;--m-size:96px;
  --m-bubble-bg:#fff;--m-bubble-ink:#1d1b2c;--m-bubble-line:#1d1b2c1f;--m-bubble-radius:14px}
:host([bubble="left"]){flex-direction:row-reverse}
:host([bubble="top"]){flex-direction:column-reverse}
:host([bubble="bottom"]){flex-direction:column}
.fig{width:var(--m-size);height:var(--m-size);flex:none;display:block}
svg{width:100%;height:100%;overflow:visible;display:block}
.bubble{position:relative;max-width:min(32ch,70vw);padding:.6em .85em;border-radius:var(--m-bubble-radius);
  background:var(--m-bubble-bg);color:var(--m-bubble-ink);border:1px solid var(--m-bubble-line);
  box-shadow:0 1px 0 #0000000a,0 6px 18px -10px #1d1b2c40;line-height:1.4;font-size:.95em;
  transform-origin:left center;animation:pop .22s cubic-bezier(.3,1.5,.6,1) both}
.bubble[hidden]{display:none}
.bubble::before{content:"";position:absolute;left:-6px;top:calc(50% - 6px);width:12px;height:12px;
  background:inherit;border-left:1px solid var(--m-bubble-line);border-bottom:1px solid var(--m-bubble-line);
  transform:rotate(45deg);border-radius:0 0 0 3px}
:host([bubble="left"]) .bubble::before{left:auto;right:-6px;transform:rotate(225deg)}
:host([bubble="top"]) .bubble::before{left:calc(50% - 6px);top:auto;bottom:-6px;transform:rotate(-45deg)}
:host([bubble="bottom"]) .bubble::before{left:calc(50% - 6px);top:-6px;transform:rotate(135deg)}
.caret{display:inline-block;width:.5ch}
@keyframes pop{from{opacity:0;transform:scale(.85)}to{opacity:1;transform:none}}

${MOTION_CSS}
:host([still]) *{animation:none!important}
.m-face{transform:translate(var(--m-look-x,0px),var(--m-look-y,0px));transition:transform .35s cubic-bezier(.2,.7,.3,1)}
.m-mouth{transform-box:fill-box;transform-origin:50% 30%}
.talking .m-mouth{animation:talk .17s ease-in-out infinite alternate}
@keyframes talk{from{transform:scale(1,1)}to{transform:scale(.9,1.45)}}
@media (prefers-reduced-motion:reduce){.talking .m-mouth{animation:none}}
`;

const LOOK_ATTRS = ['seed', 'shape', 'color', 'accent', 'ink', 'face', 'accessory', 'mood', 'label', 'no-arms', 'no-feet'] as const;

export interface SayOptions {
  mood?: Mood;
  /** Hide the bubble after this many ms (0 = keep it). */
  hideAfter?: number;
  /** ms per character; 0 shows the text at once. */
  speed?: number;
  /** Read the text aloud. Defaults to whether the `speak` attribute is set. */
  speak?: boolean;
  /**
   * What the voice says instead of the bubble text, for a name or an abbreviation it would say wrongly.
   * The bubble still shows `text`.
   */
  spoken?: string;
}

const Base: typeof HTMLElement =
  typeof HTMLElement === 'undefined' ? (class {} as unknown as typeof HTMLElement) : HTMLElement;

export class MascotElement extends Base {
  static get observedAttributes(): string[] {
    return [...LOOK_ATTRS, 'say', 'size', 'follow'];
  }

  #fig!: HTMLElement;
  #bubble!: HTMLElement;
  #text!: HTMLElement;
  #typing = 0;
  #settle: (() => void) | null = null;
  #hideTimer = 0;
  #ready = false;
  #frame = 0;
  #onPointer = (e: PointerEvent): void => {
    if (this.#frame) return;
    const { clientX: x, clientY: y } = e;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#lookAt(x, y);
    });
  };

  connectedCallback(): void {
    if (!this.#ready) this.#build();
    this.#render();
    if (this.hasAttribute('speak')) speechVoices(); // ask the browser to load its voices early
    const said = this.getAttribute('say');
    if (said) void this.say(said, { speed: this.#reduced() ? 0 : undefined });
    this.#watchPointer();
  }

  disconnectedCallback(): void {
    clearInterval(this.#typing);
    clearTimeout(this.#hideTimer);
    stopSpeaking(this);
    this.#settle?.();
    this.#watchPointer(false);
  }

  attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    if (!this.#ready || old === value) return;
    if (name === 'say') {
      if (value) void this.say(value);
      else this.hush();
      return;
    }
    if (name === 'follow') this.#watchPointer();
    else if (name === 'size') this.#applySize();
    else this.#render();
  }

  /** With the follow attribute, the face turns toward the pointer. */
  #watchPointer(on = this.hasAttribute('follow')): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('pointermove', this.#onPointer);
    if (on && !this.#reduced()) {
      window.addEventListener('pointermove', this.#onPointer, { passive: true });
    } else {
      cancelAnimationFrame(this.#frame);
      this.#frame = 0;
      this.style.removeProperty('--m-look-x');
      this.style.removeProperty('--m-look-y');
    }
  }

  #lookAt(x: number, y: number): void {
    const box = this.#fig.getBoundingClientRect();
    const dx = x - (box.left + box.width / 2);
    const dy = y - (box.top + box.height / 2);
    const dist = Math.hypot(dx, dy) || 1;
    const pull = Math.min(1, dist / 400) * 5; // at most 5 drawing units
    this.style.setProperty('--m-look-x', `${((dx / dist) * pull).toFixed(2)}px`);
    this.style.setProperty('--m-look-y', `${((dy / dist) * pull * 0.7).toFixed(2)}px`);
  }

  /** The current look, read from the attributes. */
  get look(): Required<MascotLook> {
    const a = (n: string) => this.getAttribute(n) ?? undefined;
    const seed = this.getAttribute('seed');
    const base = seed ? lookFromSeed(seed) : {};
    const pick = <K extends keyof MascotLook>(k: K, v: MascotLook[K] | undefined) => v ?? base[k];
    return normalizeLook({
      shape: pick('shape', a('shape') as MascotLook['shape']),
      color: pick('color', a('color')),
      accent: pick('accent', a('accent')),
      ink: pick('ink', a('ink')),
      face: pick('face', a('face') as MascotLook['face']),
      accessory: pick('accessory', a('accessory') as MascotLook['accessory']),
      mood: a('mood') as MascotLook['mood'],
      label: a('label'),
      arms: !this.hasAttribute('no-arms'),
      feet: !this.hasAttribute('no-feet'),
    });
  }

  get mood(): Mood {
    return this.look.mood;
  }

  set mood(value: Mood) {
    this.setAttribute('mood', value);
  }

  get voice(): Voice {
    const v = this.getAttribute('voice') as Voice | null;
    return v && (VOICES as readonly string[]).includes(v) ? v : 'off';
  }

  /** Changes the mood and plays its sound (if a voice is set). */
  feel(mood: Mood): void {
    this.#feel(mood, true);
  }

  #feel(mood: Mood, sound: boolean): void {
    this.mood = mood;
    if (sound) playCue(mood, this.#voiceOpts());
    this.dispatchEvent(new CustomEvent('mascot-mood', { detail: { mood }, bubbles: true }));
  }

  /**
   * Shows text in the bubble, typing it out with the voice. With the `speak` attribute it also reads the text aloud.
   * Resolves when the text is fully shown and spoken, or when another say() or hush() replaces it.
   */
  say(text: string, opts: SayOptions = {}): Promise<void> {
    if (!this.#ready) this.#build();
    const talk = (opts.speak ?? this.hasAttribute('speak')) && speechAllowed();
    if (opts.mood) this.#feel(opts.mood, !talk); // no mood chirp over the first spoken word
    this.#settle?.(); // a line that was still going counts as finished
    stopSpeaking(this);
    clearInterval(this.#typing);
    clearTimeout(this.#hideTimer);
    this.#bubble.hidden = false;
    this.#bubble.style.animation = 'none';
    void this.#bubble.offsetWidth; // restart the pop
    this.#bubble.style.animation = '';

    const chars = Array.from(text);
    // Spoken lines type at about the pace of speech; word events from the voice can move the text ahead.
    const speed = opts.speed ?? (this.#reduced() ? 0 : talk ? 55 : 28);
    let shown = speed ? 0 : chars.length;
    this.#text.textContent = speed ? '' : text;
    this.#talking(true);

    let typed!: () => void;
    const typing = new Promise<void>((r) => (typed = r));
    const heard = talk ? speakable(opts.spoken ?? text) : '';
    const spoken = talk
      ? speak(heard, {
          voice: this.getAttribute('speak') || undefined,
          lang: this.#lang(),
          // pitch is made for the chirps; a voice follows it only a little, so it never sounds squeaky
          pitch: 1 + (Number(this.getAttribute('pitch') ?? 1) - 1) * 0.3,
          volume: Number(this.getAttribute('volume') ?? 1),
          onWord: (index) => {
            // where the voice is, in bubble characters (the spoken text can differ from the bubble)
            const upto = heard === text
              ? Array.from(text.slice(0, index)).length
              : Math.round((index / heard.length) * chars.length);
            if (upto > shown) {
              shown = upto;
              this.#text.textContent = chars.slice(0, shown).join('');
            }
          },
        }, this)
      : Promise.resolve();

    if (!speed) {
      typed();
    } else {
      const voice = talk ? { voice: 'off' as Voice } : this.#voiceOpts(); // no blips over a real voice
      this.#typing = window.setInterval(() => {
        if (shown >= chars.length) {
          clearInterval(this.#typing);
          typed();
          return;
        }
        const ch = chars[shown++];
        this.#text.textContent += ch;
        if (shown % 2 === 1) speakChar(ch, voice);
      }, speed);
    }

    return new Promise((resolve) => {
      let open = true;
      const finish = (complete: boolean) => {
        if (!open) return;
        open = false;
        if (this.#settle === settle) this.#settle = null;
        this.#talking(false);
        if (complete) {
          this.#text.textContent = text;
          this.dispatchEvent(new CustomEvent('mascot-said', { detail: { text }, bubbles: true }));
          if (opts.hideAfter) this.#hideTimer = window.setTimeout(() => this.hush(), opts.hideAfter);
        }
        resolve();
      };
      const settle = () => finish(false);
      this.#settle = settle;
      // Typing ends first; the text stays fully shown while the voice finishes.
      void typing.then(() => {
        if (open) {
          this.#text.textContent = text;
          if (!talk) finish(true);
        }
      });
      void Promise.all([typing, spoken]).then(() => finish(true));
    });
  }

  /** Hides the bubble and stops any speech it started. */
  hush(): void {
    clearInterval(this.#typing);
    clearTimeout(this.#hideTimer);
    stopSpeaking(this);
    this.#settle?.();
    this.#talking(false);
    if (this.#bubble) this.#bubble.hidden = true;
  }

  #talking(on: boolean): void {
    this.#fig?.classList.toggle('talking', on);
  }

  /** The language of the element or the page, for picking a voice. */
  #lang(): string {
    const el = this.closest('[lang]');
    return el?.getAttribute('lang') || '';
  }

  #voiceOpts() {
    return {
      voice: this.voice,
      pitch: Number(this.getAttribute('pitch') ?? 1),
      volume: Number(this.getAttribute('volume') ?? 0.6),
    };
  }

  #reduced(): boolean {
    return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  #build(): void {
    const root = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
    root.innerHTML =
      `<style>${STYLE}</style><span class="fig" part="figure"></span>` +
      `<span class="bubble" part="bubble" hidden aria-live="polite"><span class="text"></span></span>`;
    this.#fig = root.querySelector('.fig')!;
    this.#bubble = root.querySelector('.bubble')!;
    this.#text = root.querySelector('.text')!;
    this.#ready = true;
    this.#applySize();
  }

  #applySize(): void {
    const size = this.getAttribute('size');
    if (size) this.style.setProperty('--m-size', /^\d+(\.\d+)?$/.test(size) ? `${size}px` : size);
  }

  #render(): void {
    this.#fig.innerHTML = drawMascot(this.look);
  }
}

/** Registers the element (once). Safe to call many times and on the server. */
export function defineMascot(tag: string = TAG): void {
  if (typeof customElements === 'undefined' || customElements.get(tag)) return;
  customElements.define(tag, class extends MascotElement {});
}
