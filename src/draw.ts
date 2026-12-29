import { MOTION_CSS } from './motion.js';

// Draws a mascot as an SVG string from plain options. No DOM needed, so it also runs on the server.

export const SHAPES = ['pebble', 'bean', 'square', 'drop', 'ghost', 'cloud'] as const;
export const FACES = ['dot', 'button', 'oval'] as const;
export const MOODS = [
  'idle', 'happy', 'love', 'wink', 'surprised', 'thinking',
  'confused', 'sad', 'sleepy', 'angry', 'celebrate', 'wave',
] as const;
export const ACCESSORIES = ['none', 'sprout', 'antenna', 'ears', 'horns', 'bow', 'glasses', 'halo', 'crown', 'cap'] as const;

export type Shape = (typeof SHAPES)[number];
export type Face = (typeof FACES)[number];
export type Mood = (typeof MOODS)[number];
export type Accessory = (typeof ACCESSORIES)[number];

export interface MascotLook {
  shape?: Shape;
  /** Body colour. */
  color?: string;
  /** Cheeks, feet and accessory colour. */
  accent?: string;
  /** Eyes, mouth and outlines. */
  ink?: string;
  face?: Face;
  accessory?: Accessory;
  arms?: boolean;
  feet?: boolean;
  mood?: Mood;
  /** Accessible name. Empty string hides the drawing from screen readers. */
  label?: string;
}

export const DEFAULT_LOOK: Required<MascotLook> = {
  shape: 'pebble',
  color: '#ff8a4c',
  accent: '#ff5f7e',
  ink: '#1f1b16',
  face: 'button',
  accessory: 'none',
  arms: true,
  feet: true,
  mood: 'idle',
  label: 'Mascot',
};

interface ShapeDef {
  path: string;
  /** Top centre, where accessories sit. */
  top: number;
  /** Where the arms attach on each side. */
  side: number;
  /** Bottom, where the feet sit. */
  bottom: number;
}

const SHAPE_DEFS: Record<Shape, ShapeDef> = {
  pebble: {
    path: 'M58 21C86 19 103 39 102 63C101 89 85 105 60 104C34 103 17 88 18 62C19 38 33 23 58 21Z',
    top: 21, side: 19, bottom: 103,
  },
  bean: {
    path: 'M60 18C78 18 92 32 92 50V74C92 92 78 106 60 106C42 106 28 92 28 74V50C28 32 42 18 60 18Z',
    top: 18, side: 29, bottom: 105,
  },
  square: {
    path: 'M42 24H78C91 24 100 33 100 46V80C100 93 91 102 78 102H42C29 102 20 93 20 80V46C20 33 29 24 42 24Z',
    top: 24, side: 21, bottom: 101,
  },
  drop: {
    path: 'M60 14C72 32 100 48 100 72C100 92 82 106 60 106C38 106 20 92 20 72C20 48 48 32 60 14Z',
    top: 16, side: 22, bottom: 105,
  },
  ghost: {
    path: 'M22 60C22 36 38 20 60 20C82 20 98 36 98 60V104L86 96L74 104L60 96L46 104L34 96L22 104Z',
    top: 20, side: 23, bottom: 100,
  },
  cloud: {
    path: 'M34 100C21 100 14 89 18 78C9 71 12 54 27 53C27 36 45 26 59 32C69 19 92 25 94 43C108 45 111 65 100 73C108 86 100 100 86 100Z',
    top: 30, side: 17, bottom: 99,
  },
};

const EYE_Y = 58;
const EYE_X = [46, 74] as const;

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Accepts #rgb, #rrggbb, rgb()/hsl()/oklch() and named colours; anything else falls back. */
export function safeColor(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const v = value.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) return v;
  if (/^(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\([0-9.,%\s/+-]+\)$/i.test(v)) return v;
  if (/^[a-z]{3,20}$/i.test(v)) return v;
  return fallback;
}

function pick<T extends string>(value: string | undefined, list: readonly T[], fallback: T): T {
  return (list as readonly string[]).includes(value ?? '') ? (value as T) : fallback;
}

/** Fills in defaults and drops values that are not allowed. */
export function normalizeLook(look: MascotLook = {}): Required<MascotLook> {
  const d = DEFAULT_LOOK;
  return {
    shape: pick(look.shape, SHAPES, d.shape),
    color: safeColor(look.color, d.color),
    accent: safeColor(look.accent, d.accent),
    ink: safeColor(look.ink, d.ink),
    face: pick(look.face, FACES, d.face),
    accessory: pick(look.accessory, ACCESSORIES, d.accessory),
    arms: look.arms ?? d.arms,
    feet: look.feet ?? d.feet,
    mood: pick(look.mood, MOODS, d.mood),
    label: look.label ?? d.label,
  };
}

// ---------- eyes ----------

function openEye(face: Face, x: number, ink: string, scale = 1, look: [number, number] = [0, 0]): string {
  const [lx, ly] = look;
  if (face === 'dot') {
    return `<circle cx="${x + lx * 2}" cy="${EYE_Y + ly * 2}" r="${5 * scale}" fill="${ink}"/>`;
  }
  if (face === 'oval') {
    return `<ellipse cx="${x + lx * 2}" cy="${EYE_Y + ly * 2}" rx="${3.6 * scale}" ry="${6.4 * scale}" fill="${ink}"/>`;
  }
  return (
    `<circle cx="${x}" cy="${EYE_Y}" r="${8.5 * scale}" fill="#fff"/>` +
    `<circle cx="${x + lx * 3}" cy="${EYE_Y + ly * 3}" r="${4.2 * scale}" fill="${ink}"/>` +
    `<circle cx="${x + lx * 3 + 1.6}" cy="${EYE_Y + ly * 3 - 1.8}" r="${1.3 * scale}" fill="#fff"/>`
  );
}

const arcUp = (x: number, ink: string) =>
  `<path d="M${x - 6} ${EYE_Y + 2}Q${x} ${EYE_Y - 6} ${x + 6} ${EYE_Y + 2}" fill="none" stroke="${ink}" stroke-width="3.4" stroke-linecap="round"/>`;
const closed = (x: number, ink: string) =>
  `<path d="M${x - 6} ${EYE_Y}Q${x} ${EYE_Y + 4} ${x + 6} ${EYE_Y}" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`;
const heart = (x: number, color: string, y = EYE_Y, s = 1) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 5C-7 0-8-5-4.5-7C-2.5-8 -0.6-7 0-5C0.6-7 2.5-8 4.5-7C8-5 7 0 0 5Z" fill="${color}"/>`;
const brow = (x1: number, y1: number, x2: number, y2: number, ink: string) =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;

function eyes(l: Required<MascotLook>): string {
  const { face, ink, mood } = l;
  const [a, b] = EYE_X;
  switch (mood) {
    case 'happy':
    case 'celebrate':
      return arcUp(a, ink) + arcUp(b, ink);
    case 'love':
      return heart(a, '#ff3d6e', EYE_Y, 1.25) + heart(b, '#ff3d6e', EYE_Y, 1.25);
    case 'wink':
      return openEye(face, a, ink) + arcUp(b, ink);
    case 'surprised':
      return openEye(face, a, ink, 1.3) + openEye(face, b, ink, 1.3);
    case 'thinking':
      return openEye(face, a, ink, 1, [1, -1]) + openEye(face, b, ink, 1, [1, -1]) +
        brow(b - 7, EYE_Y - 15, b + 6, EYE_Y - 18, ink);
    case 'confused':
      return openEye(face, a, ink, 0.9) + openEye(face, b, ink, 1.1) +
        brow(a - 7, EYE_Y - 13, a + 6, EYE_Y - 12, ink) + brow(b - 6, EYE_Y - 15, b + 7, EYE_Y - 19, ink);
    case 'sad':
      return openEye(face, a, ink, 0.95, [0, 1]) + openEye(face, b, ink, 0.95, [0, 1]) +
        brow(a - 7, EYE_Y - 10, a + 5, EYE_Y - 14, ink) + brow(b - 5, EYE_Y - 14, b + 7, EYE_Y - 10, ink);
    case 'sleepy':
      return closed(a, ink) + closed(b, ink);
    case 'angry':
      return openEye(face, a, ink, 0.9) + openEye(face, b, ink, 0.9) +
        brow(a - 7, EYE_Y - 15, a + 6, EYE_Y - 10, ink) + brow(b - 6, EYE_Y - 10, b + 7, EYE_Y - 15, ink);
    default:
      return openEye(face, a, ink) + openEye(face, b, ink);
  }
}

// ---------- mouth and cheeks ----------

function mouth(l: Required<MascotLook>): string {
  const ink = l.ink;
  const s = (d: string) =>
    `<path d="${d}" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  switch (l.mood) {
    case 'happy':
    case 'celebrate':
      return `<path d="M49 72Q60 89 71 72Z" fill="${ink}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>` +
        `<path d="M54 80Q60 84 66 80Q60 77 54 80Z" fill="#ff6b8a"/>`;
    case 'love':
    case 'wave':
    case 'wink':
    case 'idle':
      return s('M51 74Q60 82 69 74');
    case 'surprised':
      return `<ellipse cx="60" cy="78" rx="5" ry="6.5" fill="${ink}"/>`;
    case 'thinking':
      return s('M55 78Q62 79 67 75');
    case 'confused':
      return s('M50 78Q55 74 60 78Q65 82 70 78');
    case 'sad':
      return s('M51 81Q60 72 69 81');
    case 'sleepy':
      return `<ellipse cx="60" cy="78" rx="3.5" ry="2.8" fill="${ink}"/>`;
    case 'angry':
      return s('M51 80Q60 75 69 80');
  }
}

function cheeks(l: Required<MascotLook>): string {
  if (!['idle', 'happy', 'love', 'wink', 'celebrate', 'wave'].includes(l.mood)) return '';
  return `<g fill="${l.accent}" opacity=".55"><ellipse cx="35" cy="70" rx="6" ry="3.6"/><ellipse cx="85" cy="70" rx="6" ry="3.6"/></g>`;
}

// ---------- body parts ----------

function arms(l: Required<MascotLook>, def: ShapeDef): string {
  if (!l.arms) return '';
  const left = def.side + 2;
  const right = 120 - def.side - 2;
  const stroke = `stroke="${l.color}" stroke-width="8" stroke-linecap="round" fill="none"`;
  const shade = `stroke="${l.ink}" stroke-opacity=".12" stroke-width="8" stroke-linecap="round" fill="none"`;
  const down = (x: number, dir: number) => `M${x} 70Q${x + dir * 12} 78 ${x + dir * 10} 90`;
  const up = (x: number, dir: number) => `M${x} 66Q${x + dir * 14} 54 ${x + dir * 12} 40`;
  let l1 = down(left, -1);
  let r1 = down(right, 1);
  let cls = '';
  if (l.mood === 'celebrate') { l1 = up(left, -1); r1 = up(right, 1); }
  if (l.mood === 'wave') { r1 = up(right, 1); cls = ' class="m-arm-wave"'; }
  if (l.mood === 'thinking') { l1 = `M${left} 72Q${left + 6} 88 ${left + 18} 84`; }
  return `<g class="m-arms"><path d="${l1}" ${shade}/><path d="${l1}" ${stroke}/>` +
    `<g${cls}><path d="${r1}" ${shade}/><path d="${r1}" ${stroke}/></g></g>`;
}

function feet(l: Required<MascotLook>, def: ShapeDef): string {
  if (!l.feet || l.shape === 'ghost') return '';
  const y = def.bottom + 2;
  return `<g fill="${l.accent}"><ellipse cx="45" cy="${y}" rx="9.5" ry="5.5"/><ellipse cx="75" cy="${y}" rx="9.5" ry="5.5"/></g>`;
}

/** Round frames over the eyes; drawn inside the face so they move with it. */
function glasses(ink: string): string {
  const [a, b] = EYE_X;
  return `<g fill="#fff" fill-opacity=".22" stroke="${ink}" stroke-width="2.5">` +
    `<circle cx="${a}" cy="${EYE_Y}" r="10"/><circle cx="${b}" cy="${EYE_Y}" r="10"/></g>` +
    `<path d="M${a + 10} ${EYE_Y - 1}Q60 ${EYE_Y - 5} ${b - 10} ${EYE_Y - 1}M${a - 10} ${EYE_Y - 2}L${a - 17} ${EYE_Y - 5}M${b + 10} ${EYE_Y - 2}L${b + 17} ${EYE_Y - 5}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>`;
}

/** Colour sets that look good together: [body, accent, ink]. */
export const PALETTES: ReadonlyArray<readonly [string, string, string]> = [
  ['#ff8a4c', '#ff5f7e', '#1f1b16'], ['#ffc145', '#ff7b54', '#1f1b16'], ['#33c3a4', '#ffd166', '#16302b'],
  ['#ff7aa2', '#ffd6e0', '#2b1520'], ['#6c8cff', '#ffc145', '#141a33'], ['#a5b4fc', '#ffb4c6', '#1c1d33'],
  ['#8bd17c', '#ff9f68', '#17261a'], ['#ff6b6b', '#ffd93d', '#2b1414'], ['#f4a6ff', '#7ad7f0', '#2a1530'],
  ['#c49bff', '#7ee0c3', '#221a33'], ['#5ec8f2', '#ff8fab', '#0f2633'], ['#ffb38a', '#7fc8a9', '#2b1a12'],
];

/** 32-bit FNV-1a with a final mix: small, fast, and the same in every browser and on the server. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // Final mix (from MurmurHash3) so the low bits change as much as the high ones.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * The same seed always gives the same mascot, so a user ID or email
 * can stand in for a profile picture. The seed itself never appears in the output.
 */
export function lookFromSeed(seed: string): MascotLook {
  let part = 0;
  // Each part gets its own hash of the seed, so the choices don't move together.
  const take = <T>(list: readonly T[]): T => list[hash(`${seed}#${part++}`) % list.length];
  const [color, accent, ink] = take(PALETTES);
  return { shape: take(SHAPES), face: take(FACES), accessory: take(ACCESSORIES), color, accent, ink };
}

function accessory(l: Required<MascotLook>, def: ShapeDef, behind: boolean): string {
  const t = def.top;
  const { accent, ink, color } = l;
  switch (l.accessory) {
    case 'ears':
      return behind
        ? `<g fill="${color}"><circle cx="36" cy="${t + 10}" r="12"/><circle cx="84" cy="${t + 10}" r="12"/></g>` +
          `<g fill="${accent}" opacity=".8"><circle cx="36" cy="${t + 10}" r="6"/><circle cx="84" cy="${t + 10}" r="6"/></g>`
        : '';
    case 'horns':
      return behind
        ? `<g fill="${accent}"><path d="M40 ${t + 8}L34 ${t - 10}L50 ${t + 2}Z"/><path d="M80 ${t + 8}L86 ${t - 10}L70 ${t + 2}Z"/></g>`
        : '';
    case 'sprout':
      return behind ? '' :
        `<path d="M60 ${t + 2}V${t - 10}" stroke="#3a9d5d" stroke-width="3" stroke-linecap="round"/>` +
        `<path d="M60 ${t - 8}C60 ${t - 18} 70 ${t - 22} 78 ${t - 20}C77 ${t - 12} 70 ${t - 7} 60 ${t - 8}Z" fill="#4cc27a"/>` +
        `<path d="M60 ${t - 5}C59 ${t - 12} 52 ${t - 16} 45 ${t - 14}C46 ${t - 8} 52 ${t - 4} 60 ${t - 5}Z" fill="#3a9d5d"/>`;
    case 'antenna':
      return behind ? '' :
        `<path d="M60 ${t + 2}V${t - 12}" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>` +
        `<circle class="m-glow" cx="60" cy="${t - 15}" r="5" fill="${accent}"/>`;
    case 'halo':
      return behind ? '' :
        `<g class="m-halo" fill="none"><ellipse cx="60" cy="${t - 13}" rx="17" ry="4.5" stroke="${ink}" stroke-width="7" opacity=".14"/>` +
        `<ellipse cx="60" cy="${t - 13}" rx="17" ry="4.5" stroke="#ffd75e" stroke-width="3.5"/></g>`;
    case 'crown':
      return behind ? '' :
        `<path d="M45 ${t + 5}L43 ${t - 13}L52 ${t - 4}L60 ${t - 17}L68 ${t - 4}L77 ${t - 13}L75 ${t + 5}Z" fill="#ffc83d" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>` +
        `<circle cx="60" cy="${t - 2}" r="2.6" fill="${accent}"/>`;
    case 'cap':
      return behind ? '' :
        `<path d="M33 ${t + 15}C33 ${t - 9} 87 ${t - 9} 87 ${t + 15}Z" fill="${accent}"/>` +
        `<path d="M81 ${t + 13}C93 ${t + 10} 103 ${t + 12} 106 ${t + 17}C98 ${t + 20} 88 ${t + 19} 79 ${t + 16}Z" fill="${accent}"/>` +
        `<path d="M33 ${t + 15}C33 ${t - 9} 87 ${t - 9} 87 ${t + 15}Z" fill="${ink}" opacity=".1"/>` +
        `<circle cx="60" cy="${t - 3}" r="2.5" fill="${ink}" opacity=".35"/>`;
    case 'bow':
      return behind ? '' :
        `<g transform="translate(80 ${t + 6}) rotate(18)" fill="${accent}">` +
        `<path d="M0 0L-13 -8V8Z"/><path d="M0 0L13 -8V8Z"/><circle r="4" fill="${ink}" opacity=".25"/></g>`;
    default:
      return '';
  }
}

function extras(l: Required<MascotLook>, def: ShapeDef): string {
  const t = def.top;
  switch (l.mood) {
    case 'love':
      return `<g class="m-float">${heart(98, '#ff3d6e', t + 4, 0.9)}${heart(18, '#ff7a9a', t + 14, 0.7)}</g>`;
    case 'sleepy':
      return `<g class="m-zz" fill="${l.ink}" font-family="ui-rounded,system-ui,sans-serif" font-weight="800">` +
        `<text x="92" y="${t + 6}" font-size="13">z</text><text x="102" y="${t - 6}" font-size="10">z</text></g>`;
    case 'thinking':
      return `<g class="m-dots" fill="${l.ink}"><circle cx="96" cy="${t}" r="2.6"/><circle cx="104" cy="${t - 8}" r="3.4"/><circle cx="114" cy="${t - 18}" r="4.4"/></g>`;
    case 'sad':
      return `<path class="m-tear" d="M${EYE_X[0] - 2} ${EYE_Y + 8}C${EYE_X[0] - 6} ${EYE_Y + 14} ${EYE_X[0] - 4} ${EYE_Y + 19} ${EYE_X[0]} ${EYE_Y + 19}C${EYE_X[0] + 4} ${EYE_Y + 19} ${EYE_X[0] + 4} ${EYE_Y + 14} ${EYE_X[0] - 2} ${EYE_Y + 8}Z" fill="#5fb7ff"/>`;
    case 'surprised':
      return `<g stroke="${l.ink}" stroke-width="3" stroke-linecap="round" class="m-pop">` +
        `<path d="M96 ${t + 2}L102 ${t - 6}"/><path d="M100 ${t + 10}L109 ${t + 7}"/><path d="M24 ${t + 2}L18 ${t - 6}"/></g>`;
    case 'celebrate': {
      const bits = [[14, 20, '#ffd23f'], [104, 16, '#4cc9f0'], [24, 6, '#ff5d8f'], [96, 2, '#7bd88f'], [60, -6, '#ffa94d']];
      return `<g class="m-confetti">${bits
        .map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="6" height="3.4" rx="1" fill="${c}" transform="rotate(${i * 37} ${x} ${y})"/>`)
        .join('')}</g>`;
    }
    case 'angry':
      return `<g stroke="#ff4d4d" stroke-width="2.6" stroke-linecap="round" class="m-pop">` +
        `<path d="M94 ${t + 4}l6 -6M100 ${t + 4}l-6 -6"/></g>`;
    default:
      return '';
  }
}

export interface DrawOptions {
  /** Put the motion CSS inside the SVG, so it animates on its own (in an <img>, a README, an email that allows SVG). */
  animate?: boolean;
  /** Width and height attributes, e.g. 128. Left out by default so CSS can size it. */
  size?: number;
}

/** The mascot as an SVG string. */
export function drawMascot(input: MascotLook = {}, opts: DrawOptions = {}): string {
  const l = normalizeLook(input);
  const def = SHAPE_DEFS[l.shape];
  const label = l.label ? `role="img" aria-label="${esc(l.label)}"` : 'aria-hidden="true"';
  const px = opts.size && Number.isFinite(opts.size) ? Math.min(2048, Math.max(8, Math.round(opts.size))) : 0;
  const size = px ? ` width="${px}" height="${Math.round((px * 140) / 136)}"` : '';
  // One clip id per look. Ids are shared page-wide, and if the first copy of an id is hidden (display: none),
  // browsers drop the clip for every mascot using it. The same look still gets the same id, so output stays repeatable.
  const clip = `chirpling-body-${hash(JSON.stringify(l)).toString(36)}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -24 136 140"${size} ${label} class="m-svg m-${l.mood}">` +
    (opts.animate ? `<style>${MOTION_CSS}</style>` : '') +
    `<g class="m-all">` +
    `<g class="m-move">` +
    accessory(l, def, true) +
    arms(l, def) +
    `<g class="m-breath">` +
    `<path d="${def.path}" fill="${l.color}"/>` +
    // The sheen is the body moved up-left, clipped to the body so its edge doesn't show outside on dark pages.
    `<clipPath id="${clip}"><path d="${def.path}"/></clipPath>` +
    `<g clip-path="url(#${clip})"><path d="${def.path}" fill="#fff" opacity=".14" transform="translate(-5 -6) scale(.92)" style="transform-origin:60px 60px"/></g>` +
    feet(l, def) +
    `<g class="m-face">` +
    `<g class="m-eyes">${eyes(l)}</g>` +
    cheeks(l) +
    `<g class="m-mouth">${mouth(l)}</g>` +
    (l.accessory === 'glasses' ? glasses(l.ink) : '') +
    `</g>` +
    accessory(l, def, false) +
    `</g>` +
    `</g>` +
    extras(l, def) +
    `</g></svg>`
  );
}
