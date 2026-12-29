// Code snippets and file exports, shared by the builder (main.ts) and the gallery (gallery.ts).
import { DEFAULT_LOOK, drawMascot, type MascotLook } from '../src/index.js';
import { SITE } from './i18n';

export interface Design {
  shape: string;
  face: string;
  accessory: string;
  mood: string;
  color: string;
  accent: string;
  ink: string;
  arms: boolean;
  feet: boolean;
  /** No animation at all: the `still` attribute, animate=0 in image links. */
  still: boolean;
  /** Read the bubble aloud with a voice on the device. */
  speak?: boolean;
  voice?: string;
  pitch?: number;
  say?: string;
}

export type Tab = 'html' | 'react' | 'img' | 'md';

/** Only the attributes that differ from the defaults, so snippets stay short. */
function changed(d: Design): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  const base: Record<string, unknown> = { ...DEFAULT_LOOK, accessory: 'none', mood: 'idle' };
  for (const k of ['shape', 'face', 'accessory', 'mood', 'color', 'accent', 'ink'] as const) {
    if (d[k] !== base[k]) out.push([k, d[k]]);
  }
  if (d.voice && d.voice !== 'off') {
    out.push(['voice', d.voice]);
    if (d.pitch && d.pitch !== 1) out.push(['pitch', String(d.pitch)]);
  }
  return out;
}

export function imageUrl(d: Design, size?: number): string {
  const p = new URLSearchParams();
  for (const [k, v] of changed(d)) if (k !== 'voice' && k !== 'pitch') p.set(k, v.replace(/^#/, ''));
  if (!d.arms) p.set('arms', '0');
  if (!d.feet) p.set('feet', '0');
  if (d.still) p.set('animate', '0');
  if (size) p.set('size', String(size));
  const q = p.toString();
  return `${SITE}/api/svg${q ? `?${q}` : ''}`;
}

const escAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function snippet(tab: Tab, d: Design): string {
  const pairs = changed(d);
  if (tab === 'html') {
    const attrs = pairs.map(([k, v]) => ` ${k}="${v}"`).join('') +
      (d.arms ? '' : ' no-arms') + (d.feet ? '' : ' no-feet') + (d.still ? ' still' : '') + (d.speak ? ' speak' : '') +
      (d.say ? ` say="${escAttr(d.say)}"` : '');
    return `<script src="https://cdn.jsdelivr.net/npm/chirpling"></script>\n\n<chirp-ling${attrs}></chirp-ling>`;
  }
  if (tab === 'react') {
    const props = pairs.map(([k, v]) => (k === 'pitch' ? ` ${k}={${v}}` : ` ${k}="${v}"`)).join('') +
      (d.arms ? '' : ' arms={false}') + (d.feet ? '' : ' feet={false}') + (d.still ? ' still' : '') + (d.speak ? ' speak' : '') +
      (d.say ? ` say="${escAttr(d.say)}"` : '');
    return `import { Chirpling } from 'chirpling/react';\n\nexport function Hello() {\n  return <Chirpling${props} />;\n}`;
  }
  if (tab === 'img') return `<img src="${imageUrl(d)}" width="160" alt="Mascot" />`;
  return `![Mascot](${imageUrl(d)})`;
}

export function toLook(d: Design): MascotLook {
  return {
    shape: d.shape as MascotLook['shape'], face: d.face as MascotLook['face'],
    accessory: d.accessory as MascotLook['accessory'], mood: d.mood as MascotLook['mood'],
    color: d.color, accent: d.accent, ink: d.ink, arms: d.arms, feet: d.feet, label: 'Mascot',
  };
}

export const fileName = (d: Design) => `chirpling-${d.shape}-${d.accessory}-${d.mood}`;

export function save(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function svgText(d: Design, size?: number): string {
  return drawMascot(toLook(d), { animate: !d.still, size });
}

export function downloadSvg(d: Design): void {
  save(new Blob([svgText(d, 512)], { type: 'image/svg+xml' }), `${fileName(d)}.svg`);
}

/** Draws the still SVG onto a canvas at 2x, with a transparent background. */
export function downloadPng(d: Design, size = 512): void {
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = size * 2;
    canvas.height = Math.round((size * 2 * 140) / 136);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => blob && save(blob, `${fileName(d)}.png`), 'image/png');
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawMascot(toLook(d), { size }))}`;
}

/** Builder link that opens this design on the home page of the given language. */
export function builderLink(d: Design, home: string): string {
  const p = new URLSearchParams();
  for (const k of ['shape', 'face', 'accessory', 'mood', 'color', 'accent', 'ink'] as const) p.set(k, d[k]);
  if (d.still) p.set('still', 'true');
  return `${home}#${p}`;
}
