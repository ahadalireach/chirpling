import { beforeAll, describe, expect, it } from 'vitest';
import { defineMascot, type MascotElement } from '../src/element';
import { TAG } from '../src/name';

beforeAll(() => defineMascot());

function make(attrs: Record<string, string> = {}): MascotElement {
  const el = document.createElement(TAG) as MascotElement;
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.body.append(el);
  return el;
}

describe('<chirp-ling>', () => {
  it('registers once, even when called again', () => {
    expect(() => defineMascot()).not.toThrow();
    expect(customElements.get(TAG)).toBeTruthy();
  });

  it('draws from its attributes and redraws when they change', () => {
    const el = make({ mood: 'happy', shape: 'ghost' });
    const svg = () => el.shadowRoot!.querySelector('svg')!;
    expect(svg().classList.contains('m-happy')).toBe(true);
    el.setAttribute('mood', 'sad');
    expect(svg().classList.contains('m-sad')).toBe(true);
    expect(el.look.shape).toBe('ghost');
  });

  it('shows the text at once with speed 0 and hides it with hush()', async () => {
    const el = make();
    await el.say('Welcome back.', { speed: 0 });
    const bubble = el.shadowRoot!.querySelector('.bubble') as HTMLElement;
    expect(bubble.hidden).toBe(false);
    expect(bubble.textContent).toBe('Welcome back.');
    el.hush();
    expect(bubble.hidden).toBe(true);
  });

  it('types the text out and fires mascot-said', async () => {
    const el = make();
    let said = '';
    el.addEventListener('mascot-said', (e) => (said = (e as CustomEvent).detail.text));
    await el.say('Hi!', { speed: 1 });
    expect(said).toBe('Hi!');
  });

  it('never puts bubble text in as html', async () => {
    const el = make();
    await el.say('<img src=x onerror=alert(1)>', { speed: 0 });
    expect(el.shadowRoot!.querySelector('img')).toBeNull();
  });

  it('feel() sets the mood and fires mascot-mood', () => {
    const el = make();
    let mood = '';
    el.addEventListener('mascot-mood', (e) => (mood = (e as CustomEvent).detail.mood));
    el.feel('celebrate');
    expect(el.mood).toBe('celebrate');
    expect(mood).toBe('celebrate');
  });

  it('turns a plain number size into px', () => {
    const el = make({ size: '64' });
    expect(el.style.getPropertyValue('--m-size')).toBe('64px');
  });
});

describe('follow', () => {
  it('turns the face toward the pointer and stops when the attribute goes', () => {
    const el = make({ follow: '' });
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 900, clientY: 10 }));
    return new Promise<void>((done) => {
      requestAnimationFrame(() => {
        expect(el.style.getPropertyValue('--m-look-x')).not.toBe('');
        el.removeAttribute('follow');
        expect(el.style.getPropertyValue('--m-look-x')).toBe('');
        done();
      });
    });
  });
});

describe('seed', () => {
  it('draws a look from the seed, and attributes still win', () => {
    const a = make({ seed: 'sam' });
    const b = make({ seed: 'sam', shape: 'ghost' });
    expect(a.look.shape).toBe(make({ seed: 'sam' }).look.shape);
    expect(b.look.shape).toBe('ghost');
    expect(b.look.color).toBe(a.look.color);
  });
});
