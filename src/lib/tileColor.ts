import type { CSSProperties } from 'react';

import { CATEGORIES } from './category';

// Green and orange stay out: in this app they mean "lent" and "owe".
const SECTION_HUES: Partial<Record<string, number>> = {
  entertainment: 335,
  food: 42,
  home: 218,
  life: 100,
  travel: 190,
  utilities: 260,
};

const GROUP_HUES = [190, 260, 335, 218, 42, 285, 100, 355];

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
