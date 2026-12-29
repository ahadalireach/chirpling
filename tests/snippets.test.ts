import { describe, expect, it } from 'vitest';
import { DEFAULT_LOOK } from '../src/index';
import { builderLink, imageUrl, snippet, svgText, type Design } from '../site/snippets';

const base: Design = {
  shape: DEFAULT_LOOK.shape, face: DEFAULT_LOOK.face, accessory: 'none', mood: 'idle',
  color: DEFAULT_LOOK.color, accent: DEFAULT_LOOK.accent, ink: DEFAULT_LOOK.ink,
  arms: true, feet: true, still: false,
};

describe('snippets', () => {
  it('stays short for the default look', () => {
    expect(snippet('html', base)).toContain('<chirp-ling></chirp-ling>');
    expect(snippet('react', base)).toContain('<Chirpling />');
    expect(imageUrl(base)).toBe('https://chirpling.vercel.app/api/svg');
  });

  it('only writes what changed', () => {
    const d = { ...base, mood: 'happy', accessory: 'crown', arms: false };
    expect(snippet('html', d)).toContain('<chirp-ling accessory="crown" mood="happy" no-arms></chirp-ling>');
    expect(snippet('react', d)).toContain('<Chirpling accessory="crown" mood="happy" arms={false} />');
    expect(imageUrl(d)).toBe('https://chirpling.vercel.app/api/svg?accessory=crown&mood=happy&arms=0');
  });

  it('turns the motion off when still', () => {
    const d = { ...base, still: true };
    expect(snippet('html', d)).toContain('<chirp-ling still></chirp-ling>');
    expect(snippet('react', d)).toContain('<Chirpling still />');
    expect(imageUrl(d)).toContain('animate=0');
    expect(svgText(d)).not.toContain('@keyframes');
    expect(svgText(base)).toContain('@keyframes');
  });

  it('adds speak when the words are read aloud', () => {
    const d = { ...base, speak: true };
    expect(snippet('html', d)).toContain('<chirp-ling speak></chirp-ling>');
    expect(snippet('react', d)).toContain('<Chirpling speak />');
  });

  it('escapes the speech text', () => {
    const d = { ...base, say: 'Hi "there" <b>&' };
    expect(snippet('html', d)).toContain('say="Hi &quot;there&quot; &lt;b>&amp;"');
  });

  it('drops colour hashes in image links', () => {
    expect(imageUrl({ ...base, color: '#123456' })).toContain('color=123456');
  });

  it('builds a link that opens the builder with the design', () => {
    const link = builderLink({ ...base, mood: 'love', still: true }, '/de/');
    expect(link.startsWith('/de/#')).toBe(true);
    const p = new URLSearchParams(link.split('#')[1]);
    expect(p.get('mood')).toBe('love');
    expect(p.get('still')).toBe('true');
    expect(p.get('color')).toBe(DEFAULT_LOOK.color);
  });
});
