import {
  ACCESSORIES, DEFAULT_LOOK, defineMascot, drawMascot, FACES, lookFromSeed, MOODS, PALETTES, SHAPES, unlockVoice, VOICES,
  type MascotLook,
  type MascotElement, type Mood,
} from '../src/index.js';
import { ui } from './i18n';

defineMascot();

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll(sel)) as T[];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SITE = 'https://chirpling.vercel.app';
const T = ui(document.documentElement.lang);

// ---------- hero ----------

const hero = $<MascotElement>('#hero');
const lineMoods: Mood[] = ['wave', 'happy', 'thinking', 'love', 'celebrate', 'sleepy'];
const lines: Array<[Mood, string]> = lineMoods.map((m, i) => [m, T.lines[i]]);
let line = 0;
let heroTimer = 0;

function nextLine(): void {
  const [mood, text] = lines[line++ % lines.length];
  void hero.say(text, { mood });
}

function startHero(): void {
  clearInterval(heroTimer);
  nextLine();
  if (!reduced) heroTimer = window.setInterval(nextLine, 4200);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearInterval(heroTimer);
  else startHero();
});

const soundBtn = $<HTMLButtonElement>('#sound');
soundBtn.addEventListener('click', () => {
  const on = soundBtn.getAttribute('aria-pressed') !== 'true';
  if (on) unlockVoice();
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.textContent = on ? T.soundOn : T.soundOff;
  if (on) {
    hero.setAttribute('voice', 'chirp');
    preview.setAttribute('voice', state.voice === 'off' ? 'chirp' : state.voice);
    if (state.voice === 'off') setState({ voice: 'chirp' });
  } else {
    hero.removeAttribute('voice');
    setState({ voice: 'off' });
  }
});

const reactionMoods: Mood[] = ['surprised', 'love', 'celebrate', 'wink', 'confused'];
const reactions: Array<[Mood, string]> = reactionMoods.map((m, i) => [m, T.reactions[i]]);
let poke = 0;
hero.addEventListener('click', () => {
  unlockVoice();
  const [mood, text] = reactions[poke++ % reactions.length];
  void hero.say(text, { mood });
  startHeroLater();
});
let resumeTimer = 0;
function startHeroLater(): void {
  clearInterval(heroTimer);
  clearTimeout(resumeTimer);
  resumeTimer = window.setTimeout(startHero, 5000);
}

// ---------- mood strip ----------

const stripLooks: Array<[string, string, string]> = [
  ['pebble', '#ff8a4c', '#ff5f7e'], ['bean', '#ffc145', '#ff7b54'], ['square', '#33c3a4', '#ffd166'],
  ['drop', '#ff7aa2', '#ffd6e0'], ['ghost', '#6c8cff', '#ffc145'], ['cloud', '#a5b4fc', '#ffb4c6'],
];
const strip = $('#strip');
MOODS.forEach((mood, i) => {
  const [shape, color, accent] = stripLooks[i % stripLooks.length];
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'strip-item';
  b.innerHTML = `<chirp-ling shape="${shape}" mood="${mood}" color="${color}" accent="${accent}" size="64" label=""></chirp-ling>${mood}`;
  b.addEventListener('click', () => {
    unlockVoice();
    setState({ mood });
    $('#build').scrollIntoView({ block: 'start' });
  });
  strip.append(b);
});

// ---------- builder ----------

interface State {
  shape: string; face: string; accessory: string; mood: string; voice: string;
  color: string; accent: string; ink: string; pitch: number; arms: boolean; feet: boolean; say: string;
}

const preview = $<MascotElement>('#preview');
const defaults: State = {
  shape: DEFAULT_LOOK.shape, face: DEFAULT_LOOK.face, accessory: 'sprout', mood: 'happy', voice: 'off',
  color: DEFAULT_LOOK.color, accent: DEFAULT_LOOK.accent, ink: DEFAULT_LOOK.ink,
  pitch: 1, arms: true, feet: true, say: T.say,
};
let state: State = { ...defaults, ...readHash() };

const OPTIONS: Record<string, readonly string[]> = {
  shape: SHAPES, face: FACES, accessory: ACCESSORIES, mood: MOODS, voice: VOICES,
};

for (const [name, values] of Object.entries(OPTIONS)) {
  const box = $(`.opts[data-name="${name}"]`);
  for (const value of values) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opt';
    b.dataset.value = value;
    if (name === 'shape') {
      b.classList.add('opt-thumb');
      b.innerHTML = drawMascot({ shape: value as never, label: '', mood: 'idle', arms: false, feet: false }) + value;
    } else {
      b.textContent = value;
    }
    b.addEventListener('click', () => {
      if (name === 'voice' && value !== 'off') unlockVoice();
      setState({ [name]: value } as Partial<State>);
    });
    box.append(b);
  }
}

const swatches = $('#swatches');
for (const [color, accent, ink] of PALETTES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'swatch';
  b.style.background = color;
  b.setAttribute('aria-label', `Colours ${color}`);
  b.innerHTML = `<span style="background:${accent}"></span>`;
  b.addEventListener('click', () => setState({ color, accent, ink }));
  swatches.append(b);
}

const form = $<HTMLFormElement>('#controls');
form.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement;
  if (!t.name) return;
  if (t.type === 'checkbox') setState({ [t.name]: t.checked } as Partial<State>);
  else if (t.name === 'pitch') setState({ pitch: Number(t.value) });
  else if (t.name === 'say') setState({ say: t.value }, false);
  else setState({ [t.name]: t.value } as Partial<State>);
});
$<HTMLInputElement>('input[name="say"]').addEventListener('change', () => void preview.say(state.say));

function setState(patch: Partial<State>, speak = true): void {
  const moodChanged = patch.mood && patch.mood !== state.mood;
  state = { ...state, ...patch };
  render();
  if (moodChanged) preview.feel(state.mood as Mood);
  if (speak && (patch.mood || patch.say !== undefined)) void preview.say(state.say);
  writeHash();
}

function render(): void {
  const attrs: Record<string, string> = {
    shape: state.shape, face: state.face, accessory: state.accessory, mood: state.mood,
    color: state.color, accent: state.accent, ink: state.ink, pitch: String(state.pitch),
  };
  for (const [k, v] of Object.entries(attrs)) if (preview.getAttribute(k) !== v) preview.setAttribute(k, v);
  if (state.voice === 'off') preview.removeAttribute('voice');
  else preview.setAttribute('voice', state.voice);
  preview.toggleAttribute('no-arms', !state.arms);
  preview.toggleAttribute('no-feet', !state.feet);

  for (const name of Object.keys(OPTIONS)) {
    for (const b of $$(`.opts[data-name="${name}"] .opt`)) {
      b.setAttribute('aria-pressed', String(b.dataset.value === state[name as keyof State]));
    }
  }
  for (const n of ['color', 'accent', 'ink'] as const) {
    const input = $<HTMLInputElement>(`input[name="${n}"]`);
    if (input.value !== state[n]) input.value = state[n];
  }
  $<HTMLInputElement>('input[name="pitch"]').value = String(state.pitch);
  $<HTMLInputElement>('input[name="arms"]').checked = state.arms;
  $<HTMLInputElement>('input[name="feet"]').checked = state.feet;
  const sayInput = $<HTMLInputElement>('input[name="say"]');
  if (sayInput.value !== state.say) sayInput.value = state.say;
  renderSnippet();
}

// ---------- code ----------

let tab = 'html';
for (const b of $$<HTMLButtonElement>('.tabs button')) {
  b.addEventListener('click', () => {
    tab = b.dataset.tab!;
    for (const o of $$('.tabs button')) o.setAttribute('aria-selected', String(o === b));
    renderSnippet();
  });
}

function changed(): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  const keys = ['shape', 'face', 'accessory', 'mood', 'color', 'accent', 'ink'] as const;
  const base = { ...DEFAULT_LOOK, accessory: 'none', mood: 'idle' } as Record<string, unknown>;
  for (const k of keys) if (state[k] !== base[k]) out.push([k, state[k]]);
  if (state.voice !== 'off') out.push(['voice', state.voice]);
  if (state.voice !== 'off' && state.pitch !== 1) out.push(['pitch', String(state.pitch)]);
  return out;
}

function imageUrl(): string {
  const p = new URLSearchParams();
  for (const [k, v] of changed()) if (k !== 'voice' && k !== 'pitch') p.set(k, v.replace(/^#/, ''));
  if (!state.arms) p.set('arms', '0');
  if (!state.feet) p.set('feet', '0');
  const q = p.toString();
  return `${SITE}/api/svg${q ? `?${q}` : ''}`;
}

const escAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function snippet(): string {
  const pairs = changed();
  if (tab === 'html') {
    const attrs = pairs.map(([k, v]) => ` ${k}="${v}"`).join('') +
      (state.arms ? '' : ' no-arms') + (state.feet ? '' : ' no-feet') +
      (state.say ? ` say="${escAttr(state.say)}"` : '');
    return `<script src="https://cdn.jsdelivr.net/npm/chirpling"></script>\n\n<chirp-ling${attrs}></chirp-ling>`;
  }
  if (tab === 'react') {
    const props = pairs.map(([k, v]) => (k === 'pitch' ? ` ${k}={${v}}` : ` ${k}="${v}"`)).join('') +
      (state.arms ? '' : ' arms={false}') + (state.feet ? '' : ' feet={false}') +
      (state.say ? ` say="${state.say.replace(/"/g, '&quot;')}"` : '');
    return `import { Chirpling } from 'chirpling/react';\n\nexport function Hello() {\n  return <Chirpling${props} />;\n}`;
  }
  if (tab === 'img') return `<img src="${imageUrl()}" width="160" alt="Mascot" />`;
  return `![Mascot](${imageUrl()})`;
}

function renderSnippet(): void {
  $('#snippet').textContent = snippet();
}

async function copy(text: string, btn: HTMLElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    const old = btn.innerHTML;
    btn.classList.add('done');
    const hint = btn.querySelector('.copy-hint');
    if (hint) hint.textContent = T.copied;
    else btn.textContent = T.copied;
    setTimeout(() => { btn.innerHTML = old; btn.classList.remove('done'); }, 1400);
    clearInterval(heroTimer);
    void hero.say(T.copiedLine, { mood: 'celebrate' });
    startHeroLater();
  } catch {
    /* clipboard blocked: the text is still visible to select */
  }
}
$('#copySnippet').addEventListener('click', (e) => void copy(snippet(), e.currentTarget as HTMLElement));
$('.copy-install').addEventListener('click', (e) => void copy('npm i chirpling', e.currentTarget as HTMLElement));

$('#replay').addEventListener('click', () => {
  unlockVoice();
  preview.feel(state.mood as Mood);
  void preview.say(state.say);
});
$('#random').addEventListener('click', () => {
  unlockVoice();
  const r = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
  const [color, accent, ink] = r(PALETTES);
  setState({ shape: r(SHAPES), face: r(FACES), accessory: r(ACCESSORIES), mood: r(MOODS), color, accent, ink });
});
function currentLook(): MascotLook {
  return {
    shape: state.shape as MascotLook['shape'], face: state.face as MascotLook['face'],
    accessory: state.accessory as MascotLook['accessory'], mood: state.mood as MascotLook['mood'],
    color: state.color, accent: state.accent, ink: state.ink, arms: state.arms, feet: state.feet, label: 'Mascot',
  };
}

function save(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const fileName = () => `chirpling-${state.shape}-${state.accessory}-${state.mood}`;

$('#download').addEventListener('click', () => {
  save(new Blob([drawMascot(currentLook(), { animate: true, size: 512 })], { type: 'image/svg+xml' }), `${fileName()}.svg`);
});

$('#copySvg').addEventListener('click', (e) => void copy(drawMascot(currentLook(), { animate: true }), e.currentTarget as HTMLElement));

// PNG: draw the still SVG onto a canvas at 2x, transparent background.
$('#png').addEventListener('click', () => {
  const size = 512;
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = size * 2;
    canvas.height = Math.round((size * 2 * 140) / 136);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => blob && save(blob, `${fileName()}.png`), 'image/png');
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawMascot(currentLook(), { size }))}`;
});

// ---------- avatars from a seed ----------

const SAMPLE_SEEDS = ['Ada', 'Bilal', 'Chen', 'Dana', 'Emeka', 'Freya', 'Gabriel', 'Hana', 'Ivan', 'Jun', 'Kofi', 'Lina', 'Mateo', 'Nia', 'Omar', 'Priya'];
const seedGrid = $('#seedGrid');
const seedInput = $<HTMLInputElement>('#seedInput');

function seedCard(seed: string, mine = false): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = mine ? 'seed-card mine' : 'seed-card';
  const m = document.createElement('chirp-ling');
  m.setAttribute('seed', seed);
  m.setAttribute('size', mine ? '128' : '64');
  m.setAttribute('label', '');
  if (mine) m.setAttribute('follow', '');
  const name = document.createElement('span');
  name.textContent = seed;
  b.append(m, name);
  b.addEventListener('click', () => {
    const l = lookFromSeed(b.querySelector('span')!.textContent || '');
    setState({ shape: l.shape, face: l.face, accessory: l.accessory, color: l.color, accent: l.accent, ink: l.ink, mood: 'happy' });
    $('#build').scrollIntoView({ block: 'start' });
  });
  return b;
}

const mine = seedCard(seedInput.value || seedInput.placeholder, true);
seedGrid.append(mine, ...SAMPLE_SEEDS.map((s) => seedCard(s)));

function showSeed(): void {
  const seed = seedInput.value.trim() || seedInput.placeholder;
  mine.querySelector('chirp-ling')!.setAttribute('seed', seed);
  mine.querySelector('span')!.textContent = seed;
  $('#seedCode').textContent = `<chirp-ling seed="${seed.replace(/"/g, '&quot;')}"></chirp-ling>`;
}
seedInput.addEventListener('input', showSeed);
showSeed();

// ---------- share via URL ----------

function writeHash(): void {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(state)) if (v !== defaults[k as keyof State]) p.set(k, String(v));
  history.replaceState(null, '', p.toString() ? `#${p}` : location.pathname);
}

function readHash(): Partial<State> {
  const p = new URLSearchParams(location.hash.slice(1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of p) {
    if (!(k in defaults)) continue;
    const d = defaults[k as keyof State];
    out[k] = typeof d === 'boolean' ? v === 'true' : typeof d === 'number' ? Number(v) || d : v.slice(0, 120);
  }
  return out as Partial<State>;
}

// ---------- docs ----------

const ATTRS: Array<[string, string, string]> = [
  ['shape', SHAPES.join(', '), DEFAULT_LOOK.shape],
  ['face', FACES.join(', '), DEFAULT_LOOK.face],
  ['mood', MOODS.join(', '), 'idle'],
  ['accessory', ACCESSORIES.join(', '), 'none'],
  ['color', T.attr.color, DEFAULT_LOOK.color],
  ['accent', T.attr.accent, DEFAULT_LOOK.accent],
  ['ink', T.attr.ink, DEFAULT_LOOK.ink],
  ['say', T.attr.say, T.attr.none],
  ['voice', VOICES.join(', '), 'off'],
  ['pitch', '0.5 – 2', '1'],
  ['volume', '0 – 1', '0.6'],
  ['size', T.attr.size, '96'],
  ['bubble', 'right, left, top, bottom', 'right'],
  ['label', T.attr.label, 'Mascot'],
  ['seed', T.attr.seed, T.attr.none],
  ['no-arms, no-feet, still, follow', T.attr.flags, 'off'],
];
$('#attrTable').innerHTML = ATTRS.map(
  ([a, v, d]) => `<tr><td><code>${a}</code></td><td>${v}</td><td><code>${d}</code></td></tr>`,
).join('');

// ---------- image api ----------

const sample = `${SITE}/api/svg?shape=bean&mood=love&color=ffc145&accent=ff7b54&accessory=sprout`;
$('#imgExample').textContent = `![Mascot](${sample})`;
const img = $<HTMLImageElement>('#imgDemo');
img.onerror = () => {
  // Local dev has no /api: show the same drawing from the library.
  img.onerror = null;
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    drawMascot({ shape: 'bean', mood: 'love', color: '#ffc145', accent: '#ff7b54', accessory: 'sprout' }, { animate: true, size: 160 }),
  )}`;
};
img.src = '/api/svg?shape=bean&mood=love&color=ffc145&accent=ff7b54&accessory=sprout';

render();
void preview.say(state.say);
startHero();

// ---------- theme ----------

$('#theme').addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  if (dark) document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  $<HTMLMetaElement>('meta[name=theme-color]').content = dark ? '#1b1a17' : '#f2f1ed';
  try {
    if (dark) localStorage.theme = 'dark';
    else localStorage.removeItem('theme');
  } catch {
    /* private mode: the choice just isn't kept */
  }
});

// ---------- sections ease in as they arrive ----------

if ('IntersectionObserver' in window && !reduced) {
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  for (const el of $$('.reveal')) {
    // Anything already on screen (a deep link, a reload) shows at once.
    if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in');
    io.observe(el);
  }
}
