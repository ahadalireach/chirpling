import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACCESSORIES, FACES, MOODS, SHAPES } from '../src/draw';
import { agentFiles, SKILL_PATH } from '../site/build-agents';
import { here, renderPages } from '../site/build-pages';

const SITE = 'https://chirpling.vercel.app';
const files = agentFiles();
const pub = (p: string) => resolve(here, 'public', p);
const json = (p: string) => JSON.parse(readFileSync(pub(p), 'utf8'));
/** True when the deployed site would serve this URL: a public file, a generated file or a page. */
const served = (url: string) => {
  const path = url.replace(SITE, '').replace(/^\//, '').split('#')[0];
  return path === '' || path in files || existsSync(pub(path));
};

describe('files for agents', () => {
  it('lists the skill with a digest of the file it serves', () => {
    const index = JSON.parse(files['.well-known/agent-skills/index.json']);
    expect(index.$schema).toBe('https://schemas.agentskills.io/discovery/0.2.0/schema.json');
    const [skill] = index.skills;
    expect(skill.name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(skill.type).toBe('skill-md');
    expect(skill.url).toBe(`${SITE}/${SKILL_PATH}`);
    expect(skill.digest).toBe(`sha256:${createHash('sha256').update(readFileSync(pub(SKILL_PATH))).digest('hex')}`);
    expect(readFileSync(pub(SKILL_PATH), 'utf8')).toMatch(/^---\nname: chirpling\ndescription: .+\n---\n/);
  });

  it('describes the image API with the options the code has', () => {
    const api = JSON.parse(files['openapi.json']);
    const params = Object.fromEntries(api.paths['/api/svg'].get.parameters.map((p: { name: string; schema: { enum?: string[] } }) => [p.name, p]));
    expect(params.shape.schema.enum).toEqual([...SHAPES]);
    expect(params.face.schema.enum).toEqual([...FACES]);
    expect(params.mood.schema.enum).toEqual([...MOODS]);
    expect(params.accessory.schema.enum).toEqual([...ACCESSORIES]);
    expect(api.info.version).toBe(JSON.parse(readFileSync(resolve(here, '../package.json'), 'utf8')).version);
  });

  it('has catalogs that only point at things the site serves', () => {
    const apis = json('.well-known/api-catalog');
    for (const entry of apis.linkset) {
      expect(entry.anchor).toBe(`${SITE}/api/svg`);
      for (const rel of ['service-desc', 'service-doc']) for (const l of entry[rel]) expect(served(l.href), l.href).toBe(true);
    }
    const ai = json('.well-known/ai-catalog.json');
    expect(ai.entries.length).toBeGreaterThan(0);
    for (const e of ai.entries) {
      expect(e.identifier).toMatch(/^urn:air:chirpling\.vercel\.app:[a-z0-9/-]+(:[a-z0-9-]+)?$/);
      expect(served(e.url), e.url).toBe(true);
      expect(e.representativeQueries.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('serves markdown for the pages vercel.json rewrites, and links the full docs', () => {
    const config = JSON.parse(readFileSync(resolve(here, '../vercel.json'), 'utf8'));
    const md = config.routes.filter((r: { has?: Array<{ value: string }> }) => r.has?.some((h) => h.value.includes('text/markdown')));
    expect(md.map((r: { dest: string }) => r.dest)).toEqual(['/index.md', '/gallery/index.md']);
    for (const r of md) expect(files[r.dest.slice(1)], r.dest).toBeTruthy();
    expect(files['llms-full.txt']).toContain(readFileSync(resolve(here, '../README.md'), 'utf8').slice(0, 200));
    expect(readFileSync(pub('llms.txt'), 'utf8')).toContain(`${SITE}/llms-full.txt`);
    expect(readFileSync(pub('robots.txt'), 'utf8')).toMatch(/^Content-Signal: search=yes, ai-input=yes, ai-train=yes$/m);
  });

  it('points every page at the catalog, and English pages at their markdown', () => {
    for (const p of renderPages()) {
      expect(p.html, p.file).toContain('<link rel="ai-catalog" href="/.well-known/ai-catalog.json" />');
      const md = p.html.match(/<link rel="alternate" type="text\/markdown" href="([^"]+)"/)?.[1];
      if (p.name.startsWith('en-')) expect(served(md!), `${p.file} -> ${md}`).toBe(true);
      else expect(md, p.file).toBeUndefined();
    }
  });
});

describe('WebMCP tool', () => {
  it('registers make_mascot and returns the SVG, code and image link for a look', async () => {
    const tools: Array<{ name: string; execute: (input: object) => Promise<{ structuredContent: Record<string, string> }> }> = [];
    const g = globalThis as Record<string, unknown>;
    const saved = { window: g.window, document: g.document };
    g.window = {};
    g.document = { modelContext: { registerTool: (t: never) => { tools.push(t); } } };
    try {
      const { registerAgentTools } = await import('../site/webmcp');
      registerAgentTools();
    } finally {
      g.window = saved.window;
      g.document = saved.document;
    }
    expect(tools.map((t) => t.name)).toEqual(['make_mascot']);
    const out = (await tools[0].execute({ seed: 'ada', mood: 'happy', shape: 'ghost' })).structuredContent;
    expect(out.svg).toMatch(/^<svg [^>]*class="m-svg m-happy"/);
    expect(out.html).toContain('<chirp-ling shape="ghost"');
    expect(out.html).toContain('mood="happy"');
    expect(out.react).toContain("from 'chirpling/react'");
    expect(out.imageUrl).toMatch(/^https:\/\/chirpling\.vercel\.app\/api\/svg\?.*shape=ghost.*mood=happy/);
    // Unknown values fall back instead of breaking the drawing.
    const odd = (await tools[0].execute({ shape: 'triangle' })).structuredContent;
    expect(odd.svg).toMatch(/^<svg /);
  });
});
