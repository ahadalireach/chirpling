// Little voices made in the browser with Web Audio: no audio files, nothing to download.
// Browsers only allow sound after the person has clicked or typed on the page, so call these from a user action
// the first time (or call unlockVoice() in a click handler).

import type { Mood } from './draw.js';

export const VOICES = ['off', 'chirp', 'babble', 'bubble', 'robot', 'deep'] as const;
export type Voice = (typeof VOICES)[number];

interface VoiceDef {
  wave: OscillatorType;
  base: number;
  /** Length of one blip in seconds. */
  len: number;
  /** Low-pass cutoff in Hz (softens buzzy waves). */
  cutoff: number;
  gain: number;
  /** Pitch slide inside a blip, as a ratio of the start pitch. */
  slide: number;
  /** Snap pitch to steps (robot). */
  steps?: number;
}

const DEFS: Record<Exclude<Voice, 'off'>, VoiceDef> = {
  chirp: { wave: 'sine', base: 660, len: 0.05, cutoff: 6000, gain: 0.18, slide: 1.15 },
  babble: { wave: 'triangle', base: 320, len: 0.065, cutoff: 1800, gain: 0.22, slide: 0.96 },
  bubble: { wave: 'sine', base: 520, len: 0.07, cutoff: 5000, gain: 0.2, slide: 1.6 },
  robot: { wave: 'square', base: 230, len: 0.055, cutoff: 1400, gain: 0.07, slide: 1, steps: 4 },
  deep: { wave: 'sawtooth', base: 130, len: 0.075, cutoff: 700, gain: 0.12, slide: 0.92 },
};

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Call inside a click/keydown handler once, so later sounds are allowed to play. */
export function unlockVoice(): void {
  audio();
}

function blip(ac: AudioContext, def: VoiceDef, freq: number, at: number, volume: number, len = def.len): void {
  const osc = ac.createOscillator();
  const filter = ac.createBiquadFilter();
  const amp = ac.createGain();
  osc.type = def.wave;
  osc.frequency.setValueAtTime(freq, at);
  if (def.slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * def.slide, at + len);
  filter.type = 'lowpass';
  filter.frequency.value = def.cutoff;
  const peak = def.gain * volume;
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(peak, at + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + len);
  osc.connect(filter).connect(amp).connect(ac.destination);
  osc.start(at);
  osc.stop(at + len + 0.02);
}

/** The same letter always gets the same pitch, so a sentence sounds the same every time. */
function pitchFor(ch: string, def: VoiceDef, pitch: number): number {
  const code = ch.toLowerCase().charCodeAt(0);
  const vowel = 'aeiouy'.includes(ch.toLowerCase());
  let step = ((code * 7) % 9) - 4; // -4..4
  if (def.steps) step = Math.round(step / (9 / def.steps)) * 2;
  const semis = step * 1.5 + (vowel ? 3 : 0);
  return def.base * pitch * Math.pow(2, semis / 12);
}

export interface SpeakOptions {
  voice?: Voice;
  /** 0.5 (lower) to 2 (higher). */
  pitch?: number;
  /** 0 to 1. */
  volume?: number;
}

/** One blip for a character of text (call it as the text types out). Spaces and punctuation stay silent. */
export function speakChar(ch: string, opts: SpeakOptions = {}): void {
  const voice = opts.voice ?? 'chirp';
  if (voice === 'off' || !/[\p{L}\p{N}]/u.test(ch)) return;
  const ac = audio();
  if (!ac) return;
  const def = DEFS[voice];
  blip(ac, def, pitchFor(ch, def, clamp(opts.pitch ?? 1, 0.5, 2)), ac.currentTime, clamp(opts.volume ?? 0.6, 0, 1));
}

const CUES: Partial<Record<Mood, Array<[semitones: number, delay: number]>>> = {
  happy: [[0, 0], [4, 0.09], [7, 0.18]],
  celebrate: [[0, 0], [4, 0.08], [7, 0.16], [12, 0.24]],
  love: [[7, 0], [12, 0.16]],
  wink: [[5, 0], [9, 0.07]],
  surprised: [[0, 0], [9, 0.06]],
  sad: [[3, 0], [0, 0.18], [-4, 0.36]],
  confused: [[0, 0], [5, 0.12], [2, 0.24]],
  angry: [[-5, 0], [-6, 0.08]],
  sleepy: [[0, 0], [-5, 0.3]],
  thinking: [[2, 0], [2, 0.2], [2, 0.4]],
  wave: [[4, 0], [7, 0.1]],
};

/** A short sound that goes with a mood. */
export function playCue(mood: Mood, opts: SpeakOptions = {}): void {
  const voice = opts.voice ?? 'chirp';
  const notes = CUES[mood];
  if (voice === 'off' || !notes) return;
  const ac = audio();
  if (!ac) return;
  const def = DEFS[voice];
  const base = def.base * clamp(opts.pitch ?? 1, 0.5, 2);
  const vol = clamp(opts.volume ?? 0.6, 0, 1);
  const len = mood === 'sleepy' || mood === 'sad' ? def.len * 3 : def.len * 1.6;
  for (const [semis, delay] of notes) {
    blip(ac, def, base * Math.pow(2, semis / 12), ac.currentTime + delay, vol, len);
  }
}

function clamp(n: number, lo: number, hi: number): number {
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
}
