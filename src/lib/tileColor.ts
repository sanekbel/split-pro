import type { CSSProperties } from 'react';

import { CATEGORIES } from './category';

// OKLCH hues. Green and red stay out: in this app they mean "lent" and "owe".
const SECTION_HUES: Partial<Record<string, number>> = {
  entertainment: 350,
  food: 70,
  home: 255,
  life: 125,
  travel: 210,
  utilities: 295,
};

const GROUP_HUES = [210, 295, 350, 255, 70, 320, 125, 45];

const categoryHues = new Map<string, number>(
  Object.entries(CATEGORIES).flatMap(([section, items]) => {
    const hue = SECTION_HUES[section];
    return undefined === hue
      ? []
      : [section, ...items]
          .filter((item) => 'other' !== item)
          .map((item): [string, number] => [item, hue]);
  }),
);

/** `undefined` for the general category, which stays neutral. */
export const categoryHue = (category: string) => categoryHues.get(category);

export const groupHue = (id = 0) => GROUP_HUES[Math.abs(id) % GROUP_HUES.length]!;

export const tileHue = (hue: number): CSSProperties & Record<'--tile-h', number> => ({
  '--tile-h': hue,
});
