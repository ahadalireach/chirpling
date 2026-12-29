// The not-found page: one file for the whole site, so it switches to the language in the URL (/de/..., /ja/...).
import { defineMascot, type MascotElement } from '../src/index.js';
import { wireHeader } from './chrome';

defineMascot();
wireHeader();

type Text = Record<string, string>;
const all: Record<string, Text> = JSON.parse(document.getElementById('nf-text')?.textContent || '{}');
const first = location.pathname.split('/')[1]?.toLowerCase() ?? '';
const text: Text | undefined = all[first] ?? all[''];

if (text && text.code !== 'en') {
  document.documentElement.lang = text.code;
  document.title = text['nf.title'];
  for (const el of document.querySelectorAll<HTMLElement>('[data-nf]')) {
    const value = text[el.dataset.nf ?? ''];
    if (value) el.textContent = value;
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-nf-html]')) {
    const value = text[el.dataset.nfHtml ?? ''];
    if (value) el.innerHTML = value; // our own strings from i18n.ts, built into the page
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-nf-aria]')) {
    const value = text[el.dataset.nfAria ?? ''];
    if (value) el.setAttribute('aria-label', value);
  }
  for (const a of document.querySelectorAll<HTMLAnchorElement>('[data-nf-href]')) a.href = text.path + (a.dataset.nfHref ?? '');
  const brand = document.querySelector<HTMLAnchorElement>('.brand');
  if (brand) brand.href = text.path;
  for (const a of document.querySelectorAll<HTMLAnchorElement>('footer a[hreflang]')) {
    if (a.getAttribute('hreflang') === text.code) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

const lost = document.getElementById('lost') as MascotElement | null;
if (lost && text) setTimeout(() => void lost.say(text['nf.say']), 350);
