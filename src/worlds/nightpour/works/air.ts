import { Vector3 } from 'three';
import type { Air } from '../../../render/shading';
import type { Weather } from '../../../render/weather';
import type { Shine } from '../../shared/craft-light';

/** Zur Gießhalle hin: Von dort kommt der rostrote Schein, der den Dampf von unten anstrahlt. */
export const GLOW = new Vector3(0.96, 0.22, -0.12).normalize();
/** Schein der Gießhalle, Nachthimmel und Widerschein der Schlacke, linear. */
export const EMBER = [0.60, 0.155, 0.080] as const;
export const SKYLIGHT = [0.100, 0.098, 0.150] as const;
export const BOUNCE = [0.034, 0.020, 0.024] as const;

/** Schein auf dem Lack: wenig, und nie orange. */
export const ON_CRAFT: Shine = { dir: GLOW, glow: [0.20, 0.13, 0.12], bounce: [0.055, 0.052, 0.056], veil: 0.35 };
const flat = Math.hypot(GLOW.x, GLOW.z);
/** Tiefe Nacht im Werk: violettblauer Himmel wie über Saltglass nach Mitternacht, zur Gießhalle hin rußiges Rostrot. */
export const NIGHT = {
  high: [0.0190, 0.0190, 0.0460], low: [0.0200, 0.0160, 0.0270], mid: [0.0400, 0.0340, 0.0660], cool: [0.0600, 0.0470, 0.0840], warm: [0.110, 0.045, 0.045],
  sun: [GLOW.x / flat, GLOW.z / flat], density: 0.00019, end: 7200, rise: 0.55,
  haze: [], tint: [0, 0, 0], hazeGain: 0,
  dip: { at: [0, 0, 1], by: 0 },
} as const satisfies Air;

/** Glut steigt aus dem Werk auf und treibt über die Bahn, von Runde zu Runde mehr. */
export const EMBERS: Weather = { count: 1300, share: 0.28, wind: [-3.4, 2.4, 1.0], sway: 1.3, size: 0.034, still: [4.6, 1.15, 0.16], dash: [3.0, 0.90, 0.20], twinkle: 0.7, neon: 0, rain: false, amount: 0.4 };
