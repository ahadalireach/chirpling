// React wrapper: <Chirpling mood="happy" say="Welcome back" />. The ref gives the element, so ref.current.say() works.

import { createElement, forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties } from 'react';
import type { MascotLook } from './draw.js';
import { defineMascot, type MascotElement } from './element.js';
import { TAG } from './name.js';
import type { Voice } from './voice.js';

export interface ChirplingProps extends Omit<MascotLook, 'arms' | 'feet'> {
  arms?: boolean;
  feet?: boolean;
  /** Text for the speech bubble. Changing it types the new text. */
  say?: string;
  voice?: Voice;
  pitch?: number;
  volume?: number;
  /** A number (px) or any CSS length. */
  size?: number | string;
  bubble?: 'right' | 'left' | 'top' | 'bottom';
  /** Turns all motion off. */
  still?: boolean;
  /** Read the bubble text aloud: true for the page language, or a voice name or language tag such as 'en-GB'. */
  speak?: boolean | string;
  className?: string;
  style?: CSSProperties;
}

export const Chirpling = forwardRef<MascotElement | null, ChirplingProps>(function Chirpling(props, ref) {
  const inner = useRef<MascotElement | null>(null);
  useImperativeHandle(ref, () => inner.current as MascotElement, []);

  useEffect(() => {
    defineMascot();
  }, []);

  const { arms, feet, still, speak, className, style, size, pitch, volume, ...rest } = props;
  const attrs: Record<string, unknown> = { ref: inner, class: className, style };
  for (const [key, value] of Object.entries(rest)) {
    if (value !== undefined && value !== null) attrs[key] = String(value);
  }
  if (size !== undefined) attrs.size = String(size);
  if (pitch !== undefined) attrs.pitch = String(pitch);
  if (volume !== undefined) attrs.volume = String(volume);
  if (arms === false) attrs['no-arms'] = '';
  if (feet === false) attrs['no-feet'] = '';
  if (still) attrs.still = '';
  if (speak) attrs.speak = speak === true ? '' : speak;
  return createElement(TAG, attrs);
});

export type { MascotElement } from './element.js';
