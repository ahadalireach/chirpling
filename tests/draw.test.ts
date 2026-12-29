import { describe, expect, it } from 'vitest';
import { ACCESSORIES, drawMascot, FACES, MOODS, lookFromSeed, normalizeLook, safeColor, SHAPES } from '../src/draw';
import { MOTION_CSS } from '../src/motion';

describe('drawMascot', () => {
  it('draws every shape, face, mood and accessory as one valid svg', () => {
    for (const shape of SHAPES)
      for (const face of FACES)
        for (const mood of MOODS)
          for (const accessory of ACCESSORIES) {
            const svg = drawMascot({ shape, face, mood, accessory });
            expect(svg.startsWith('<svg')).toBe(true);
            expect(svg.endsWith('</svg>')).toBe(true);
            expect(svg).toContain(`m-${mood}`);
            expect(svg).not.toContain('undefined');
            expect(svg).not.toContain('NaN');
          }
  });

  it('is the same for the same input', () => {
    expect(drawMascot({ mood: 'happy', color: '#123456' })).toBe(drawMascot({ mood: 'happy', color: '#123456' }));
  });

  it('escapes the label and hides the drawing when the label is empty', () => {
    expect(drawMascot({ label: '"><script>' })).not.toContain('<script>');
    expect(drawMascot({ label: '' })).toContain('aria-hidden="true"');
    expect(drawMascot({ label: 'Pip' })).toContain('aria-label="Pip"');
  });

  it('leaves out arms and feet when asked', () => {
    expect(drawMascot({ arms: false })).not.toContain('m-arms');
    const withFeet = drawMascot({ feet: true });
    expect(drawMascot({ feet: false }).length).toBeLessThan(withFeet.length);
  });
});

describe('normalizeLook', () => {
  it('fills defaults and drops unknown values', () => {
    const look = normalizeLook({ shape: 'triangle' as never, mood: 'evil' as never });
    expect(look.shape).toBe('pebble');
    expect(look.mood).toBe('idle');
  });
});

describe('safeColor', () => {
  it('keeps real colours and rejects anything that could break out of the attribute', () => {
    expect(safeColor('#abc', 'x')).toBe('#abc');
    expect(safeColor('oklch(70% 0.2 300)', 'x')).toBe('oklch(70% 0.2 300)');
    expect(safeColor('tomato', 'x')).toBe('tomato');
    expect(safeColor('red" onload="alert(1)', 'x')).toBe('x');
    expect(safeColor('url(javascript:1)', 'x')).toBe('x');
    expect(safeColor(undefined, 'x')).toBe('x');
  });
});

describe('drawMascot options', () => {
  it('embeds the motion css only when animate is set, and sizes when asked', () => {
    expect(drawMascot({}, { animate: true })).toContain('<style>');
    expect(drawMascot({})).not.toContain('<style>');
    expect(drawMascot({}, { size: 128 })).toContain('width="128"');
    expect(drawMascot({}, { size: 99999 })).toContain('width="2048"');
  });

  it('keeps the sheen inside the body for every shape', () => {
    for (const shape of SHAPES) {
      const svg = drawMascot({ shape });
      const id = svg.match(/<clipPath id="(chirpling-body-[a-z0-9]+)">/)?.[1];
      expect(id).toBeTruthy();
      expect(svg).toContain(`<g clip-path="url(#${id})"><path`);
      expect(svg).toMatch(/<g clip-path="url\(#chirpling-body-[a-z0-9]+\)"><path [^>]*fill="#fff" opacity=".14"/);
    }
  });

  it('gives each look its own clip id, so a hidden mascot cannot break another', () => {
    const id = (look: Parameters<typeof drawMascot>[0]) => drawMascot(look).match(/<clipPath id="([^"]+)"/)?.[1];
    expect(id({ shape: 'drop', color: '#4aa8ff' })).toBe(id({ shape: 'drop', color: '#4aa8ff' }));
    expect(id({ shape: 'drop', color: '#4aa8ff' })).not.toBe(id({ shape: 'drop', color: '#ff6f91' }));
    expect(id({ shape: 'drop', mood: 'idle' })).not.toBe(id({ shape: 'drop', mood: 'happy' }));
  });

  it('moves parts of the mascot, never the whole drawing', () => {
    // The outer <svg> carries class="m-<mood>", so a rule for .m-<mood> itself would swing everything.
    for (const mood of MOODS) expect(MOTION_CSS).not.toMatch(new RegExp(`\\.m-${mood}(?=[,{])`));
  });
});

describe('lookFromSeed', () => {
  it('gives the same look for the same seed and varied looks across seeds', () => {
    expect(lookFromSeed('ada@example.com')).toEqual(lookFromSeed('ada@example.com'));
    const looks = new Set(Array.from({ length: 200 }, (_, i) => JSON.stringify(lookFromSeed(`user-${i}`))));
    expect(looks.size).toBeGreaterThan(180); // 2,160 looks: a few repeats in 200 are expected
  });

  it('never puts the seed in the drawing', () => {
    const svg = drawMascot({ ...lookFromSeed('secret@mail.com'), label: '' });
    expect(svg).not.toContain('secret');
  });
});
