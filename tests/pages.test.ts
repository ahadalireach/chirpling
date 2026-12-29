// @vitest-environment node
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { here, NOT_FOUND_HTML_KEYS, NOT_FOUND_KEYS, renderNotFound, renderPages, sitemap, TEMPLATES } from '../site/build-pages';
import { LANGS, PAGE, UI } from '../site/i18n';

const pages = renderPages();
const attr = (tag: string | undefined, name: string) => tag?.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const tags = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[0]);

describe('site pages', () => {
  it('renders every template in every language', () => {
    expect(pages).toHaveLength(TEMPLATES.length * LANGS.length);
    expect(new Set(pages.map((p) => p.file)).size).toBe(pages.length);
  });

  it('fills every placeholder', () => {
    for (const p of pages) expect(p.html, p.file).not.toContain('{{');
  });

  it('has the language, a canonical link and an alternate for every language', () => {
    for (const p of pages) {
      const lang = p.html.match(/<html lang="([^"]+)"/)?.[1];
      expect(LANGS.map((l) => l.code), p.file).toContain(lang);
      const canonical = tags(p.html, /<link rel="canonical"[^>]*>/g);
      expect(canonical, p.file).toHaveLength(1);
      expect(attr(canonical[0], 'href')).toMatch(/^https:\/\/chirpling\.vercel\.app\//);
      const alternates = tags(p.html, /<link rel="alternate" hreflang[^>]*>/g).map((l) => attr(l, 'hreflang'));
      expect(alternates.sort(), p.file).toEqual([...LANGS.map((l) => l.code), 'x-default'].sort());
      expect(p.html.match(/<title>([^<]+)<\/title>/)?.[1].trim(), p.file).toBeTruthy();
      expect(attr(tags(p.html, /<meta name="description"[^>]*>/g)[0], 'content'), p.file).toBeTruthy();
    }
  });

  it('has structured data that parses', () => {
    for (const p of pages) {
      const blocks = [...p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
      expect(blocks.length, p.file).toBeGreaterThan(0);
      for (const [, json] of blocks) expect(() => JSON.parse(json), p.file).not.toThrow();
    }
  });

  it('has no duplicate ids', () => {
    for (const p of pages) {
      const ids = [...p.html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
      expect(dupes, p.file).toEqual([]);
    }
  });

  it('opens every outside link in a new tab', () => {
    for (const p of pages) {
      for (const [tag] of p.html.matchAll(/<a\s[^>]*href="https?:[^"]*"[^>]*>/g)) {
        expect(tag, p.file).toContain('target="_blank"');
        expect(tag, p.file).toContain('rel="noopener"');
      }
    }
  });

  it('only links to pages, files and sections that exist', () => {
    const files = new Set(pages.map((p) => `/${p.file.replace(/index\.html$/, '')}`));
    for (const p of pages) {
      const ids = new Set([...p.html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
      for (const [, href] of p.html.matchAll(/<a\s[^>]*href="([^"]+)"/g)) {
        if (/^(https?:|mailto:)/.test(href)) continue;
        const [path, hash] = href.split('#');
        if (path === '') {
          expect(ids.has(hash), `${p.file} -> ${href}`).toBe(true);
          continue;
        }
        const known = files.has(path) || existsSync(resolve(here, 'public', `.${path}`));
        expect(known, `${p.file} -> ${href}`).toBe(true);
        if (hash) {
          const target = pages.find((q) => `/${q.file.replace(/index\.html$/, '')}` === path)!;
          expect(target.html, `${p.file} -> ${href}`).toContain(`id="${hash}"`);
        }
      }
    }
  });

  it('gives the home page the line composer, the parade and true numbers', async () => {
    const { SHAPES, FACES, ACCESSORIES, MOODS } = await import('../src/draw');
    const designs = SHAPES.length * FACES.length * ACCESSORIES.length * MOODS.length;
    for (const p of pages.filter((x) => x.name.endsWith('-home'))) {
      expect(p.html, p.file).toContain('id="sayForm"');
      expect(p.html, p.file).toMatch(/<input id="sayText"[^>]*maxlength="60"/);
      expect(p.html, p.file).toContain('id="parade"');
      const facts = p.html.match(/<ul class="facts[^"]*">([\s\S]*?)<\/ul>/)?.[1] ?? '';
      const numbers = [...facts.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => m[1].replace(/&nbsp;/g, '').replace(/[^0-9a-zA-Z]/g, ''));
      expect(numbers, p.file).toEqual([String(designs), String(MOODS.length), '10kB', '0', 'MIT'].map((n) => n.replace('kB', p.file.startsWith('fr') ? 'ko' : 'kB')));
    }
  });

  it('lists every page in the sitemap', () => {
    const xml = sitemap('2026-01-01');
    for (const p of pages) expect(xml).toContain(`https://chirpling.vercel.app/${p.file.replace(/index\.html$/, '')}<`);
  });
});

describe('translations', () => {
  it('has every page string in every language', () => {
    const keys = Object.keys(PAGE.en);
    for (const [code, dict] of Object.entries(PAGE)) {
      const missing = keys.filter((k) => !(k in dict));
      expect(missing, code).toEqual([]);
    }
  });

  it('keeps the same tags in a translation as in English', () => {
    const tags = (s: string) => (s.match(/<\/?[a-z]+/g) ?? []).sort().join(' ');
    for (const [code, dict] of Object.entries(PAGE)) {
      for (const [k, v] of Object.entries(PAGE.en)) expect(tags(dict[k]), `${code} ${k}`).toBe(tags(v));
    }
  });

  it('has the interface strings in every language', () => {
    const optional = ['spokenName']; // only where a voice would say the name wrongly
    const keys = Object.keys(UI.en).filter((k) => !optional.includes(k)).sort();
    for (const [code, ui] of Object.entries(UI)) {
      expect(Object.keys(ui).filter((k) => !optional.includes(k)).sort(), code).toEqual(keys);
      expect(ui.lines, code).toHaveLength(6);
    }
  });

  it('gives the voice lines it can say right', () => {
    // German voices read "Tag" as the word for day; Japanese voices often read 空 alone as sky.
    expect(UI.de.lines.join(' ')).not.toMatch(/\bTag\b/);
    expect(UI.ja.lines.join(' ')).not.toMatch(/空の/);
    expect(UI.ja.spokenName).toBe('チャープリング');
  });
});

describe('not-found page', () => {
  const page = renderNotFound();

  it('is one file for the whole site, kept out of search', () => {
    expect(page.file).toBe('404.html');
    expect(page.html).not.toContain('{{');
    expect(page.html).toContain('<meta name="robots" content="noindex" />');
    expect(page.html).not.toContain('rel="canonical"');
  });

  it('carries its text for every language', () => {
    const json = page.html.match(/<script type="application\/json" id="nf-text">([\s\S]*?)<\/script>/)?.[1];
    const text = JSON.parse(json!);
    expect(Object.keys(text).sort()).toEqual(LANGS.map((l) => l.path.replace(/\//g, '')).sort());
    for (const entry of Object.values(text) as Array<Record<string, string>>) {
      for (const k of [...NOT_FOUND_KEYS, ...NOT_FOUND_HTML_KEYS]) expect(entry[k], `${entry.code} ${k}`).toBeTruthy();
      expect(entry['foot.made']).toContain('target="_blank"');
    }
  });
});

describe('search snippets', () => {
  // Longer titles and descriptions get cut off in search results.
  it('keeps titles and descriptions short enough to show in full', () => {
    for (const [code, dict] of Object.entries(PAGE)) {
      const cjk = code === 'ja' || code === 'zh-CN';
      for (const k of ['meta.title', 'gal.meta.title', 'nf.title']) expect(dict[k].length, `${code} ${k}`).toBeLessThanOrEqual(cjk ? 40 : 60);
      for (const k of ['meta.desc', 'gal.meta.desc']) {
        expect(dict[k].length, `${code} ${k}`).toBeLessThanOrEqual(cjk ? 120 : 158);
        expect(dict[k].length, `${code} ${k}`).toBeGreaterThanOrEqual(cjk ? 40 : 100);
      }
    }
  });
});
