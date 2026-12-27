import type { Air } from '../../../render/shading';
import type { Loose } from '../../../render/wake';
import type { Weather } from '../../../render/weather';

/**
 * Blaue Stunde über Saltglass, linear. `high` ist der Himmel oben, `low` die Tiefe der Straßen.
 * Die Farbinseln sind nur noch ein Hauch über dem Abendlicht.
 */
export const DUSK = {
  high: [0.056, 0.100, 0.186], low: [0.060, 0.074, 0.118], mid: [0.108, 0.162, 0.266], cool: [0.212, 0.180, 0.226], warm: [0.560, 0.325, 0.215],
  sun: [0.40, 0.9165], density: 0.00138, end: 1550, rise: 1,
  haze: [
    { at: [1080, 1230, 560], color: [0.454, 0.165, 0.069] },
    { at: [1560, -2090, 520], color: [0.461, 0.158, 0.076] },
    { at: [-420, -860, 330], color: [0.440, 0.103, 0.117] },
    { at: [2230, -320, 760], color: [0.076, 0.172, 0.495] },
    { at: [180, 1120, 380], color: [0.055, 0.282, 0.378] },
    { at: [2060, -1600, 330], color: [0.055, 0.282, 0.378] },
    { at: [-260, -1640, 480], color: [0.055, 0.275, 0.398] },
  ],
  tint: [0.140, 0.125, 0.225], hazeGain: 0.20,
  // Am Sprung steht die Fahrbahnkante vor dem freien Horizont, ohne den dunkleren Dunst verschwimmt sie
  dip: { at: [2235, -420, 300], by: 0.32 },
} as const satisfies Air;

/** Feiner Regen, in dem hier und da ein Tropfen die Farbe eines Schilds trägt. */
export const DRIZZLE: Weather = { count: 2400, share: 0.15, wind: [1.6, -13, 0.8], sway: 0, size: 0.010, still: [0.95, 1.15, 1.45], dash: [0.80, 0.95, 1.20], twinkle: 0, neon: 0.22, rain: true, amount: 1 };
/** Gischt von der nassen Straße. */
export const SPRAY: Loose = { tint: [0.62, 0.68, 0.90], amount: 0.42 };
