import { ACCESSORIES, defineMascot, drawMascot, FACES, MOODS, MOTION_CSS, PALETTES, SHAPES, type MascotElement } from '../src/index.js';
import { ui } from './i18n';
import { wireHeader } from './chrome';
import { builderLink, downloadPng, downloadSvg, snippet, svgText, type Design, type Tab } from './snippets';

defineMascot();
wireHeader();

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector(sel) as T;
const $$ = <T extends Element = HTMLElement>(sel: string) => Array.from(document.querySelectorAll(sel)) as T[];
const lang = document.documentElement.lang;
const T = ui(lang);
const home = $('.brand').getAttribute('href') || '/';
const PAGE = 48;

type Key = 'shape' | 'accessory' | 'mood' | 'face';
const LISTS: Record<Key, readonly string[]> = { shape: SHAPES, accessory: ACCESSORIES, mood: MOODS, face: FACES };
const filter: Record<Key, string> = { shape: 'all', accessory: 'all', mood: 'all', face: 'all' };
/** -1 mixes the colour sets across the cards; 0 to 11 uses one set for all of them. */
let palette = -1;
let shown = 0;
let results: Design[] = [];

// ---------- filters ----------

const allLabel = $('#filters').dataset.all || 'All';
for (const key of Object.keys(LISTS) as Key[]) {
  const box = $(`[data-filter="${key}"]`);
  const values = ['all', ...LISTS[key]];
  for (const value of values) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opt';
    b.dataset.value = value;
    b.textContent = value === 'all' ? allLabel : value;
    b.addEventListener('click', () => {
      filter[key] = value;
      run();
    });
    box.append(b);
  }
}

{
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'swatch swatch-all';
  b.dataset.index = '-1';
  b.setAttribute('aria-label', allLabel);
  b.title = allLabel;
  b.style.background = `conic-gradient(${PALETTES.slice(0, 6).map(([c], i) => `${c} ${(i * 100) / 6}% ${((i + 1) * 100) / 6}%`).join(', ')})`;
  b.addEventListener('click', () => {
    palette = -1;
    run();
  });
  $('#galSwatches').append(b);
}

PALETTES.forEach(([color, accent], i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'swatch';
  b.style.background = color;
  b.dataset.index = String(i);
  b.setAttribute('aria-label', color);
  const dot = document.createElement('span');
  dot.style.background = accent;
  b.append(dot);
  b.addEventListener('click', () => {
    palette = i;
    run();
  });
  $('#galSwatches').append(b);
});

/**
 * With mixed colours each design always gets the same set, so cards keep their colours when filters change.
 * The weights make neighbouring cards in the grid differ.
 */
function mixed(shape: string, accessory: string, mood: string, face: string): number {
  const at = (list: readonly string[], v: string) => list.indexOf(v);
  const n = at(SHAPES, shape) * 5 + at(ACCESSORIES, accessory) * 7 + at(MOODS, mood) * 11 + at(FACES, face) * 3;
  return n % PALETTES.length;
}

function design(shape: string, accessory: string, mood: string, face: string): Design {
  const [color, accent, ink] = PALETTES[palette < 0 ? mixed(shape, accessory, mood, face) : palette];
  return { shape, accessory, mood, face, color, accent, ink, arms: true, feet: true, still: false };
}

function compute(): Design[] {
  const pick = (k: Key) => (filter[k] === 'all' ? LISTS[k] : [filter[k]]);
  const out: Design[] = [];
  for (const mood of pick('mood')) for (const face of pick('face')) for (const accessory of pick('accessory')) for (const shape of pick('shape')) out.push(design(shape, accessory, mood, face));
  return out;
}

// ---------- grid ----------

const grid = $('#galGrid');
const more = $<HTMLButtonElement>('#galMore');
const count = $('#gal-count');
const fmt = new Intl.NumberFormat(lang);

// The cards are still drawings; the one under the pointer (or with keyboard focus) plays its motion.
// The package's motion rules are added once for the page, and held back on every other card.
const motion = document.createElement('style');
motion.textContent =
  MOTION_CSS.replace(/@media \(prefers-reduced-motion:reduce\)\{[^\n]*\n?/, '') +
  '.gal-card:not(:hover):not(:focus-visible) svg *{animation:none!important}' +
  '@media (prefers-reduced-motion:reduce){.gal-card svg *{animation:none!important}}';
document.head.append(motion);

function card(d: Design): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'gal-card';
  b.setAttribute('aria-label', `${d.shape}, ${d.accessory}, ${d.mood}`);
  b.innerHTML = drawMascot({ ...d, label: '' } as never, { size: 88 }) +
    `<span>${d.shape}</span><small>${d.accessory === 'none' ? d.mood : `${d.accessory}, ${d.mood}`}</small>`;
  b.addEventListener('click', () => open(d));
  return b;
}

function showMore(): void {
  const next = results.slice(shown, shown + PAGE);
  const frag = document.createDocumentFragment();
  for (const d of next) frag.append(card(d));
  grid.append(frag);
  shown += next.length;
  more.hidden = shown >= results.length;
}

function run(): void {
  for (const key of Object.keys(LISTS) as Key[]) {
    for (const b of $$(`[data-filter="${key}"] .opt`)) b.setAttribute('aria-pressed', String(b.dataset.value === filter[key]));
  }
  for (const b of $$('#galSwatches .swatch')) b.setAttribute('aria-pressed', String(Number(b.dataset.index) === palette));
  results = compute();
  shown = 0;
  grid.textContent = '';
  count.textContent = (count.dataset.template || '{n}').replace('{n}', fmt.format(results.length));
  showMore();
  writeHash();
}

more.addEventListener('click', showMore);
if ('IntersectionObserver' in window) {
  new IntersectionObserver((e) => { if (e[0].isIntersecting && !more.hidden) showMore(); }, { rootMargin: '400px' }).observe(more);
}

// ---------- detail ----------

const dialog = $<HTMLDialogElement>('#detail');
const mascot = $<MascotElement>('#detailMascot');
const stillBox = $<HTMLInputElement>('#detailStill');
let current: Design = results[0];
let tab: Tab = 'html';

function renderDetail(): void {
  const d = current;
  for (const k of ['shape', 'face', 'accessory', 'mood', 'color', 'accent', 'ink'] as const) mascot.setAttribute(k, d[k]);
  mascot.toggleAttribute('still', d.still);
  $('#detailName').textContent = `${d.shape}, ${d.accessory}, ${d.mood}`;
  $('#detailCode').textContent = snippet(tab, d);
  $<HTMLAnchorElement>('#detailEdit').href = builderLink(d, home);
}

function open(d: Design): void {
  current = { ...d, still: stillBox.checked };
  renderDetail();
  dialog.showModal();
}

stillBox.addEventListener('change', () => {
  current = { ...current, still: stillBox.checked };
  renderDetail();
});
for (const b of $$<HTMLButtonElement>('#detail [role="tab"]')) {
  b.addEventListener('click', () => {
    tab = b.dataset.tab as Tab;
    for (const o of $$('#detail [role="tab"]')) o.setAttribute('aria-selected', String(o === b));
    renderDetail();
  });
}
$('#detailClose').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
$('#detailSvg').addEventListener('click', () => downloadSvg(current));
$('#detailPng').addEventListener('click', () => downloadPng(current));

async function copy(text: string, btn: HTMLElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    const target = btn.querySelector('.copy-hint') ?? btn;
    const old = target.textContent;
    target.textContent = T.copied;
    setTimeout(() => { target.textContent = old; }, 1400);
  } catch {
    /* clipboard blocked: the code is still on screen to select */
  }
}
$('#detailCopy').addEventListener('click', (e) => void copy(snippet(tab, current), e.currentTarget as HTMLElement));
$('#detailCopySvg').addEventListener('click', (e) => void copy(svgText(current), e.currentTarget as HTMLElement));
$('.copy-install').addEventListener('click', (e) => void copy('npm i chirpling', e.currentTarget as HTMLElement));

// ---------- shareable filters ----------

function writeHash(): void {
  const p = new URLSearchParams();
  for (const k of Object.keys(LISTS) as Key[]) if (filter[k] !== 'all') p.set(k, filter[k]);
  if (palette >= 0) p.set('palette', String(palette));
  history.replaceState(null, '', p.toString() ? `#${p}` : location.pathname);
}

function readHash(): void {
  const p = new URLSearchParams(location.hash.slice(1));
  for (const k of Object.keys(LISTS) as Key[]) {
    const v = p.get(k);
    if (v && (LISTS[k].includes(v) || v === 'all')) filter[k] = v;
  }
  const raw = p.get('palette');
  const i = raw === null || raw === '' ? NaN : Number(raw);
  if (Number.isInteger(i) && i >= 0 && i < PALETTES.length) palette = i;
}

readHash();
run();
