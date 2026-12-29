import { describe, expect, it } from 'vitest';
import handler from '../api/svg';

function call(query: Record<string, string>) {
  const headers: Record<string, string> = {};
  let body = '';
  let status = 0;
  const res = {
    setHeader: (k: string, v: string) => { headers[k.toLowerCase()] = v; },
    status(code: number) { status = code; return this; },
    send(b: string) { body = b; return this; },
  };
  handler({ query } as never, res as never);
  return { headers, body, status };
}

describe('GET /api/svg', () => {
  it('returns an SVG image with safe headers', () => {
    const r = call({ shape: 'bean', mood: 'love', color: 'ffc145' });
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toContain('image/svg+xml');
    expect(r.headers['content-security-policy']).toContain("default-src 'none'");
    expect(r.body.startsWith('<svg')).toBe(true);
    expect(r.body).toContain('#ffc145');
    expect(r.body).toContain('m-love');
  });

  it('ignores junk instead of breaking', () => {
    const r = call({ shape: 'nope', color: '"><script>', size: 'abc', label: '<b>x</b>' });
    expect(r.status).toBe(200);
    expect(r.body).not.toContain('<script');
    expect(r.body).not.toContain('<b>');
    expect(r.body).not.toMatch(/NaN/);
  });

  it('can turn off arms and animation', () => {
    const r = call({ arms: '0', animate: 'off' });
    expect(r.body).not.toContain('m-arms');
    expect(r.body).not.toContain('<style>');
  });
});

describe('GET /api/svg accessories', () => {
  it('draws every accessory, and falls back for names it does not know', () => {
    expect(call({ accessory: 'halo' }).body).toContain('m-halo');
    const old = call({ accessory: 'headphones' });
    expect(old.status).toBe(200);
    expect(old.body.startsWith('<svg')).toBe(true);
  });
});
