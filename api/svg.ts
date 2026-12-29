// GET /api/svg?shape=bean&mood=happy&color=ffb627 -> the mascot as an SVG image (animated by default).
// GET /api/svg?seed=ada -> the same mascot <chirp-ling seed="ada"> draws; other parameters still win.
// For places where scripts can't run: README files, Notion, docs, emails that allow SVG.
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { drawMascot, lookFromSeed, type MascotLook } from '../src/draw.js';

function one(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return s === undefined ? undefined : s.slice(0, 64);
}

/** Lets people write color=ffb627 in a URL, where # would need escaping. */
function color(v: string | undefined): string | undefined {
  return v && /^[0-9a-f]{3,8}$/i.test(v) ? `#${v}` : v;
}

function flag(v: string | undefined, fallback: boolean): boolean {
  if (v === undefined) return fallback;
  return !['0', 'false', 'no', 'off'].includes(v.toLowerCase());
}

/** Seeds get more room than other values (the site's name box takes 80 characters), so long names match the page. */
function seedOf(v: string | string[] | undefined): string | undefined {
  const s = (Array.isArray(v) ? v[0] : v)?.slice(0, 100);
  return s ? s : undefined;
}

export default function handler(req: VercelRequest, res: VercelResponse): void {
  const q = req.query;
  const seed = seedOf(q.seed);
  const base: MascotLook = seed ? lookFromSeed(seed) : {};
  const look: MascotLook = {
    shape: (one(q.shape) as MascotLook['shape']) ?? base.shape,
    face: (one(q.face) as MascotLook['face']) ?? base.face,
    mood: one(q.mood) as MascotLook['mood'],
    accessory: (one(q.accessory) as MascotLook['accessory']) ?? base.accessory,
    color: color(one(q.color)) ?? base.color,
    accent: color(one(q.accent)) ?? base.accent,
    ink: color(one(q.ink)) ?? base.ink,
    arms: flag(one(q.arms), true),
    feet: flag(one(q.feet), true),
    label: one(q.label) ?? 'Chirpling mascot',
  };
  const size = Number(one(q.size) ?? 160);
  const svg = drawMascot(look, { animate: flag(one(q.animate), true), size });
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  // Same query, same picture: let the CDN keep it.
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.status(200).send(svg);
}
