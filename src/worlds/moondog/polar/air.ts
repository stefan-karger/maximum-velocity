import { Vector3 } from 'three';
import type { Air } from '../../../render/shading';
import type { Loose } from '../../../render/wake';
import type { Weather } from '../../../render/weather';
import type { Shine } from '../../shared/craft-light';
import type { Lamp } from '../../shared/sunmap';

/** Richtung zum Mond: tief im Westnordwesten, im Aufstieg und auf dem Grat genau voraus. */
export const MOON = new Vector3(-0.93, 0.36, -0.37).normalize();
/** Schatten über der ganzen Strecke. */
export const NIGHT: Lamp = {
  dir: MOON, view: { wide: 5400, tall: 2900, deep: 9000, middle: new Vector3(756, 190, -1425) }, shade: { along: 3000, across: 2800, n: 500, m: 467 },
};
/** Licht des Monds, des Himmels samt Polarlicht und Widerschein des Schnees, linear. */
export const MOONLIGHT = [0.56, 0.66, 0.82] as const;
export const SKYLIGHT = [0.028, 0.062, 0.104] as const;
export const BOUNCE = [0.022, 0.040, 0.064] as const;

/** Mond auf dem Lack und Widerschein von Schnee und Polarlicht. */
export const ON_CRAFT: Shine = { dir: MOON, glow: [0.34, 0.42, 0.56], bounce: [0.030, 0.070, 0.075], veil: 0.35 };
const flat = Math.hypot(MOON.x, MOON.z);
/** Polarnacht: trockene, klare Luft. Der Himmel ist fast schwarz, am Horizont bleibt ein Rest Blau. */
export const CLEAR = {
  high: [0.0035, 0.0070, 0.0200], low: [0.040, 0.078, 0.122], mid: [0.0080, 0.0190, 0.0420], cool: [0.024, 0.060, 0.094], warm: [0.070, 0.105, 0.160],
  sun: [MOON.x / flat, MOON.z / flat], density: 0.000155, end: 7600, rise: 0.3,
  haze: [], tint: [0, 0, 0], hazeGain: 0,
  dip: { at: [0, 0, 1], by: 0 },
} as const satisfies Air;

/** Eiskristalle in klarer Luft: Sie schweben fast und blitzen auf, wenn das Mondlicht sie trifft. Von ihnen kommt auch der Hof um den Mond. */
export const DIAMONDS: Weather = { count: 1500, share: 0.22, wind: [2.2, -0.8, 1.2], sway: 0.6, size: 0.024, still: [2.4, 3.1, 3.8], dash: [0.82, 1.00, 1.25], twinkle: 1, neon: 0, rain: false, amount: 1 };
/** Schneestaub hinter den Gleitern. */
export const POWDER: Loose = { tint: [0.40, 0.52, 0.68], amount: 0.42 };
