import {
  ACCESSORIES, DEFAULT_LOOK, defineMascot, drawMascot, FACES, lookFromSeed, MOODS, MOTION_CSS, PALETTES, SHAPES, unlockVoice, VOICES,
  type MascotElement, type Mood,
} from '../src/index.js';
import { SITE, ui } from './i18n';
import { wireHeader } from './chrome';
import { downloadPng, downloadSvg, snippet, svgText, type Tab } from './snippets';
import { registerAgentTools } from './webmcp';

defineMascot();

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll(sel)) as T[];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const T = ui(document.documentElement.lang);

// ---------- hero ----------

const hero = $<MascotElement>('#hero');
const lineMoods: Mood[] = ['wave', 'happy', 'thinking', 'love', 'celebrate', 'sleepy'];
// What the little window around the hero shows for each line: the places a mascot lives.
const scenes = ['hello', 'empty', 'toast', 'colors', 'code', 'nap'];
const stage = $('#stage');
let heroPalette = 0;

function setScene(i: number): void {
  const scene = scenes[i] ?? 'hello';
  stage.dataset.scene = scene;
  if (scene === 'colors') {
    heroPalette = (heroPalette % (PALETTES.length - 1)) + 1; // a new colour set each time round
    const [color, accent, ink] = PALETTES[heroPalette];
    hero.setAttribute('color', color);
    hero.setAttribute('accent', accent);
    hero.setAttribute('ink', ink);
  } else if (scene === 'hello') {
    for (const a of ['color', 'accent', 'ink']) hero.removeAttribute(a);
  }
}
const lines: Array<[Mood, string]> = lineMoods.map((m, i) => [m, T.lines[i]]);
let line = 0;
let heroTimer = 0;
let heroRun = 0;

/** Stops the line loop; a line that is still being said finishes on its own. */
function stopHero(): void {
  heroRun++;
  clearTimeout(heroTimer);
}

/** Says the next line, waits for it to finish (typing, and the voice when sound is on), then pauses. */
function startHero(): void {
  stopHero();
  const run = heroRun;
  const step = async () => {
    const index = line++ % lines.length;
    const [mood, text] = lines[index];
    setScene(index);
    const spoken = T.spokenName ? text.replace('Chirpling', T.spokenName) : undefined;
    await hero.say(text, { mood, spoken });
    if (reduced || run !== heroRun) return;
    heroTimer = window.setTimeout(step, hero.hasAttribute('speak') ? 1600 : 3200);
  };
  void step();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopHero();
  else startHero();
});

const soundBtn = $<HTMLButtonElement>('#sound');
soundBtn.addEventListener('click', () => {
  const on = soundBtn.getAttribute('aria-pressed') !== 'true';
  if (on) unlockVoice();
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.querySelector('span')!.textContent = on ? T.soundOn : T.soundOff;
  hero.toggleAttribute('speak', on); // with sound on, the hero reads its lines in the page language
  if (on) {
    hero.setAttribute('voice', 'chirp');
    preview.setAttribute('voice', state.voice === 'off' ? 'chirp' : state.voice);
    if (state.voice === 'off') setState({ voice: 'chirp' }, false);
    startHero(); // speak right away, inside the click, so phones allow it
  } else {
    hero.hush();
    hero.removeAttribute('voice');
    setState({ voice: 'off' }, false);
    startHero();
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
  stopHero();
  clearTimeout(resumeTimer);
  resumeTimer = window.setTimeout(startHero, 5000);
}

// Visitors type a line and the hero says it (aloud too, when sound is on). The loop waits meanwhile.
const sayForm = $<HTMLFormElement>('#sayForm');
const sayText = $<HTMLInputElement>('#sayText');
sayText.addEventListener('focus', () => {
  stopHero();
  clearTimeout(resumeTimer);
});
sayText.addEventListener('input', () => {
  if (sayText.value.trim() && hero.getAttribute('mood') !== 'thinking') hero.setAttribute('mood', 'thinking');
});
sayForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = sayText.value.trim().slice(0, 60);
  if (!text) return sayText.focus();
  unlockVoice();
  stopHero();
  clearTimeout(resumeTimer);
  setScene(0);
  const run = heroRun;
  const mood: Mood = /\?$/.test(text) ? 'confused' : /!$/.test(text) ? 'celebrate' : 'happy';
  typedBusy = true;
  void hero.say(text, { mood }).then(() => {
    typedBusy = false;
    if (run === heroRun && document.activeElement !== sayText) startHeroLater();
  });
  sayText.select();
});
let typedBusy = false;
sayText.addEventListener('blur', () => {
  if (!typedBusy) startHeroLater();
});

// A soft light in the mascot's own colour follows the pointer over cards marked .glow.
document.addEventListener('pointermove', (e) => {
  const el = (e.target as Element | null)?.closest?.('.glow') as HTMLElement | null;
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--x', `${Math.round(e.clientX - r.left)}px`);
  el.style.setProperty('--y', `${Math.round(e.clientY - r.top)}px`);
}, { passive: true });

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
  b.className = 'strip-item glow';
  b.style.setProperty('--glow', color);
  b.innerHTML = `<chirp-ling shape="${shape}" mood="${mood}" color="${color}" accent="${accent}" size="76" label=""></chirp-ling>${mood}`;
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
  color: string; accent: string; ink: string; pitch: number; arms: boolean; feet: boolean; still: boolean; speak: boolean; say: string;
}

const preview = $<MascotElement>('#preview');
const defaults: State = {
  shape: DEFAULT_LOOK.shape, face: DEFAULT_LOOK.face, accessory: 'sprout', mood: 'happy', voice: 'off',
  color: DEFAULT_LOOK.color, accent: DEFAULT_LOOK.accent, ink: DEFAULT_LOOK.ink,
  pitch: 1, arms: true, feet: true, still: false, speak: false, say: T.say,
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
  if (speak && (patch.mood || patch.say !== undefined || patch.speak)) void preview.say(state.say);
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
  preview.toggleAttribute('still', state.still);
  preview.toggleAttribute('speak', state.speak);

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
  $<HTMLInputElement>('input[name="still"]').checked = state.still;
  $<HTMLInputElement>('input[name="speak"]').checked = state.speak;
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

const snippetNow = () => snippet(tab as Tab, state);

function renderSnippet(): void {
  $('#snippet').textContent = snippetNow();
}

async function copy(text: string, btn: HTMLElement, cheer = true): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    const old = btn.innerHTML;
    btn.classList.add('done');
    const hint = btn.querySelector('.copy-hint');
    if (hint) hint.textContent = T.copied;
    else btn.textContent = T.copied;
    setTimeout(() => { btn.innerHTML = old; btn.classList.remove('done'); }, 1400);
    if (!cheer) return;
    stopHero();
    void hero.say(T.copiedLine, { mood: 'celebrate' });
    startHeroLater();
  } catch {
    /* clipboard blocked: the text is still visible to select */
  }
}
// A copy button on every code sample in the docs.
const copyLabel = $('.copy-install .copy-hint').textContent ?? '';
for (const pre of $$<HTMLElement>('.doc-body pre, .image-row pre, .seed-readme pre')) {
  const box = document.createElement('div');
  box.className = 'codebox';
  pre.replaceWith(box);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'code-copy';
  btn.innerHTML = `<span class="copy-hint">${copyLabel}</span>`;
  btn.addEventListener('click', () => void copy(pre.textContent ?? '', btn, false));
  box.append(pre, btn);
}
$('#copySnippet').addEventListener('click', (e) => void copy(snippetNow(), e.currentTarget as HTMLElement));
for (const btn of $$<HTMLElement>('.copy-install')) btn.addEventListener('click', () => void copy('npm i chirpling', btn));

// The docs get a list of their parts beside them, made from the headings, so it is in the page's language.
const docNav = $('#docNav');
const docLinks = new Map<Element, HTMLAnchorElement>();
$$<HTMLElement>('.doc-body h3').forEach((h, i) => {
  h.id = `doc-${i + 1}`;
  const a = document.createElement('a');
  a.href = `#${h.id}`;
  a.textContent = h.textContent;
  docNav.append(a);
  docLinks.set(h, a);
});
if ('IntersectionObserver' in window) {
  // Mark the part being read: the last heading that has passed the top third of the screen.
  const passed = new Set<Element>();
  const mark = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting || e.boundingClientRect.top < 0) passed.add(e.target);
        else passed.delete(e.target);
      }
      let current: HTMLAnchorElement | undefined;
      for (const [h, a] of docLinks) {
        a.removeAttribute('aria-current');
        if (passed.has(h)) current = a;
      }
      current?.setAttribute('aria-current', 'true');
    },
    { rootMargin: '0px 0px -66% 0px' },
  );
  for (const h of docLinks.keys()) mark.observe(h);
}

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
$('#download').addEventListener('click', () => downloadSvg(state));
$('#png').addEventListener('click', () => downloadPng(state));
$('#copySvg').addEventListener('click', (e) => void copy(svgText(state), e.currentTarget as HTMLElement));

// ---------- avatars from a seed ----------

const SAMPLE_SEEDS = ['Ada', 'Bilal', 'Chen', 'Dana', 'Emeka', 'Freya', 'Gabriel', 'Hana', 'Ivan', 'Jun', 'Kofi', 'Lina', 'Mateo', 'Nia', 'Omar', 'Priya'];
const seedGrid = $('#seedGrid');
const seedInput = $<HTMLInputElement>('#seedInput');

// What a seed card does while the pointer (or keyboard focus) is on it.
const hoverMoods: Mood[] = ['wave', 'happy', 'love', 'celebrate', 'wink', 'surprised'];

/** Plays a lively mood while the card is hovered or focused, then goes back to idle. */
function liven(card: HTMLElement, m: Element, mood: Mood): void {
  const on = () => m.setAttribute('mood', mood);
  const off = () => {
    if (!card.matches(':hover') && document.activeElement !== card) m.setAttribute('mood', 'idle');
  };
  card.addEventListener('pointerenter', on);
  card.addEventListener('focus', on);
  card.addEventListener('pointerleave', off);
  card.addEventListener('blur', off);
}

let seedCount = 0;
function seedCard(seed: string, mine = false): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = mine ? 'seed-card mine glow' : 'seed-card glow';
  b.style.setProperty('--glow', lookFromSeed(seed).color ?? '#ff8a4c');
  const m = document.createElement('chirp-ling');
  m.setAttribute('seed', seed);
  m.setAttribute('size', mine ? '128' : '64');
  m.setAttribute('label', '');
  if (mine) m.setAttribute('follow', '');
  const name = document.createElement('span');
  name.textContent = seed;
  b.append(m, name);
  liven(b, m, mine ? 'wave' : hoverMoods[seedCount++ % hoverMoods.length]);
  b.addEventListener('click', () => {
    const l = lookFromSeed(b.querySelector('span')!.textContent || '');
    setState({ shape: l.shape, face: l.face, accessory: l.accessory, color: l.color, accent: l.accent, ink: l.ink, mood: 'happy' });
    $('#build').scrollIntoView({ block: 'start' });
  });
  return b;
}

// A shared link (?me=name) opens with that person's mascot.
const sharedName = new URLSearchParams(location.search).get('me')?.trim();
if (sharedName) seedInput.value = sharedName.slice(0, seedInput.maxLength);

const mine = seedCard(seedInput.value || seedInput.placeholder, true);
seedGrid.append(mine, ...SAMPLE_SEEDS.map((s) => seedCard(s)));

function showSeed(): void {
  const seed = seedInput.value.trim() || seedInput.placeholder;
  mine.querySelector('chirp-ling')!.setAttribute('seed', seed);
  mine.querySelector('span')!.textContent = seed;
  mine.style.setProperty('--glow', lookFromSeed(seed).color ?? '#ff8a4c');
  $('#seedCode').textContent = `<chirp-ling seed="${seed.replace(/"/g, '&quot;')}"></chirp-ling>`;
  $('#readmeCode').textContent = readmeLine(seed);
}
seedInput.addEventListener('input', showSeed);
showSeed();

/** One Markdown line for a GitHub profile README: the mascot, linked back to this section with the same name. */
function readmeLine(seed: string): string {
  const q = encodeURIComponent(seed);
  return `[![My Chirpling](${SITE}/api/svg?seed=${q}&mood=wave&size=120)](${SITE}/?me=${q}#avatars)`;
}

// Share: the phone's share sheet where there is one, otherwise copy the link.
const shareBtn = $<HTMLButtonElement>('#shareSeed');
shareBtn.addEventListener('click', async () => {
  const seed = seedInput.value.trim() || seedInput.placeholder;
  const url = `${location.origin}${location.pathname}?me=${encodeURIComponent(seed)}#avatars`;
  const text = shareBtn.dataset.text ?? '';
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ text, url });
      return;
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return;
    }
  }
  void copy(`${text} ${url}`, shareBtn, false);
});

// ---------- "where it fits": still until hovered ----------

for (const li of $$('.fits-list li')) {
  const m = li.querySelector('chirp-ling');
  if (!m) continue;
  li.addEventListener('pointerenter', () => m.removeAttribute('still'));
  li.addEventListener('pointerleave', () => m.setAttribute('still', ''));
}

// ---------- parade: two slow rows of random designs under the hero ----------

const parade = $('#parade');
const pick = <V>(list: readonly V[]): V => list[Math.floor(Math.random() * list.length)];
type ParadeLook = { shape: string; face: string; accessory: string; mood: Mood; color: string; accent: string; ink: string };

function paradeItem(l: ParadeLook): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'parade-item';
  b.setAttribute('aria-label', `${parade.dataset.open}: ${l.shape}, ${l.mood}`);
  b.innerHTML = drawMascot({ ...l, label: '' } as never, { size: 76 });
  b.addEventListener('click', () => {
    unlockVoice();
    setState({ shape: l.shape, face: l.face, accessory: l.accessory, color: l.color, accent: l.accent, ink: l.ink, mood: l.mood } as Partial<State>);
    $('#build').scrollIntoView({ block: 'start' });
  });
  return b;
}

// Each row holds one set of cards plus a copy of it, and slides by one set's width, so the loop is seamless.
// The copy is hidden from screen readers and the keyboard.
const paradeRows = $$('.parade-track', parade).map((track) => {
  const set = document.createElement('div');
  set.className = 'parade-set';
  const copy = document.createElement('div');
  copy.className = 'parade-set';
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  track.append(set, copy);
  return { track, set, copy };
});

/** Tops each set up until it is wider than the screen (a card is at most 110 px with its gap, 94 px on phones). */
function fillParade(width: number): void {
  const want = Math.max(14, Math.ceil(width / 94) + 2);
  paradeRows.forEach(({ track, set, copy }, row) => {
    while (set.children.length < want) {
      const [color, accent, ink] = pick(PALETTES);
      const item = paradeItem({ shape: pick(SHAPES), face: pick(FACES), accessory: pick(ACCESSORIES), mood: pick(MOODS), color, accent, ink });
      set.append(item);
      copy.append(item.cloneNode(true));
    }
    // The same speed on every screen: longer rows take longer to go round.
    track.style.animationDuration = `${set.children.length * (row ? 5.7 : 5)}s`;
  });
}
fillParade(Math.max(screen.width || 0, innerWidth));
addEventListener('resize', () => fillParade(innerWidth), { passive: true });

// The package's motion rules, scoped to the parade card under the pointer or with keyboard focus.
const scope = '.parade-item:is(:hover,:focus-visible) ';
const scoped = MOTION_CSS.split('\n')
  .filter((l) => l.trim() && !l.startsWith('@media'))
  .map((l) => (l.startsWith('@keyframes') ? l : l.replace(/([^{}]+)\{([^{}]*)\}/g, (_, sel: string, body: string) =>
    `${sel.split(',').map((x) => scope + x.trim()).join(',')}{${body}}`)))
  .join('\n');
const motion = document.createElement('style');
motion.textContent = `@media (prefers-reduced-motion: no-preference){${scoped.replace(/@keyframes[^\n]*\n?/g, '')}}\n${scoped.match(/@keyframes[^\n]*/g)?.join('\n') ?? ''}`;
document.head.append(motion);

// ---------- share via URL ----------

function writeHash(): void {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(state)) if (v !== defaults[k as keyof State]) p.set(k, String(v));
  history.replaceState(null, '', p.toString() ? `#${p}` : location.pathname);
}

function readHash(): Partial<State> {
  const p = new URLSearchParams(location.hash.slice(1));
  const out: Record<string, unknown> = {};
  const lists: Record<string, readonly string[]> = {
    shape: SHAPES, face: FACES, accessory: ACCESSORIES, mood: MOODS, voice: VOICES,
  };
  for (const [k, v] of p) {
    if (!(k in defaults)) continue;
    const d = defaults[k as keyof State];
    if (lists[k]) {
      if (lists[k].includes(v)) out[k] = v; // unknown values (old links) keep the default
    } else if (k === 'color' || k === 'accent' || k === 'ink') {
      if (/^#[0-9a-f]{6}$/i.test(v)) out[k] = v.toLowerCase();
    } else if (typeof d === 'boolean') {
      out[k] = v === 'true';
    } else if (typeof d === 'number') {
      const n = Number(v);
      if (Number.isFinite(n)) out[k] = Math.min(2, Math.max(0.5, n));
    } else {
      out[k] = v.slice(0, 120);
    }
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
  ['speak', T.attr.speak, 'off'],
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

wireHeader();
registerAgentTools();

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

// ---------- questions open and close smoothly ----------

for (const item of $$<HTMLDetailsElement>('.faq-list details')) {
  const summary = item.querySelector('summary')!;
  const body = item.querySelector<HTMLElement>('.faq-a')!;
  let anim: Animation | null = null;
  summary.addEventListener('click', (e) => {
    if (reduced || !body.animate) return; // let the browser toggle at once
    e.preventDefault();
    anim?.cancel();
    const opening = !item.open;
    if (opening) item.open = true;
    const full = body.scrollHeight;
    anim = body.animate(
      { height: opening ? ['0px', `${full}px`] : [`${body.offsetHeight}px`, '0px'], opacity: opening ? [0, 1] : [1, 0] },
      { duration: 260, easing: 'cubic-bezier(.2,.7,.3,1)' },
    );
    anim.onfinish = () => {
      if (!opening) item.open = false;
      anim = null;
    };
  });
}

// A link from the gallery opens the builder with that design loaded.
if (location.hash.includes('=')) requestAnimationFrame(() => $('#build').scrollIntoView({ block: 'start' }));
