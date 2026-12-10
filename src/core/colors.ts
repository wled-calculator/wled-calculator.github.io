export const COLOR_IDS = ['r', 'g', 'b', 'rgb', 'w', 'rgbw'] as const;
export type ColorId = (typeof COLOR_IDS)[number];
