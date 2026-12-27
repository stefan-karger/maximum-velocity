import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping } from 'three';
import { seeded } from './noise';

const SIZE = 128;

/** Weiches Rauschen, das sich nach allen Seiten nahtlos wiederholt, 0 bis 255. */
export function wisps(): Uint8Array {
  const sum = new Float32Array(SIZE * SIZE); const dice = seeded(41); let least = Infinity; let most = -Infinity;
  for (const [cells, weight] of [[6, 1], [13, 0.62], [29, 0.40], [61, 0.24]] as const) {
    const grid = Float32Array.from({ length: cells * cells }, () => dice()); const ease = (x: number): number => x * x * (3 - 2 * x);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const p = (x / SIZE) * cells; const q = (y / SIZE) * cells; const i = Math.floor(p); const k = Math.floor(q); const u = ease(p - i); const v = ease(q - k); const at = (a: number, b: number): number => grid[(b % cells) * cells + (a % cells)]!;
      sum[y * SIZE + x]! += weight * ((at(i, k) * (1 - u) + at(i + 1, k) * u) * (1 - v) + (at(i, k + 1) * (1 - u) + at(i + 1, k + 1) * u) * v);
    }
  }
  for (const v of sum) { least = Math.min(least, v); most = Math.max(most, v); }
  return Uint8Array.from(sum, (v) => Math.round((255 * (v - least)) / (most - least)));
}

export function wispTexture(): DataTexture {
  const map = new DataTexture(wisps(), SIZE, SIZE, RedFormat); map.wrapS = map.wrapT = RepeatWrapping; map.magFilter = LinearFilter; map.minFilter = LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.unpackAlignment = 1; map.needsUpdate = true;
  return map;
}

/**
 * Sand oder Schnee, den der Wind in Schlieren dicht über die Fahrbahn treibt. `m` = Meter quer und längs, `far` = Entfernung zur
 * Kamera in Metern. Liefert 0 bis 1. In der Ferne bleibt nur ein gleichmäßiger Hauch.
 */
export const BLOWN = /* glsl */ `
  uniform sampler2D uWisp;
  float blown(highp vec2 m, highp float time, float far) {
    highp vec2 q = vec2(m.x * 0.88 + m.y * 0.47, m.y * 0.88 - m.x * 0.47); // mit dem Wind und quer dazu
    q.y += 1.5 * sin(q.x * 0.11 - time * 0.9);
    float thread = texture2D(uWisp, vec2(q.x / 61.0 - time * 0.21, q.y / 13.0)).r; float gust = texture2D(uWisp, vec2(q.x / 190.0 - time * 0.09, q.y / 97.0 + time * 0.013)).r;
    return mix(smoothstep(0.58, 0.88, thread * 0.72 + gust * 0.42), 0.10, smoothstep(120.0, 380.0, far));
  }`;
