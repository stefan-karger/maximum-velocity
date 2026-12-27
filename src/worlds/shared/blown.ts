import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping } from 'three';
import { lattice, seeded } from './noise';

const SIZE = 128;

/** Weiches Rauschen in vier Größen, das sich nach allen Seiten nahtlos wiederholt, 0 bis 255. */
export function wisps(): Uint8Array {
  const dice = seeded(41); const layers = ([[6, 1], [13, 0.62], [29, 0.40], [61, 0.24]] as const).map(([cells, weight]) => { const at = lattice(dice, cells, cells); return (u: number, v: number): number => weight * at(u, v); });
  const sum = Float32Array.from({ length: SIZE * SIZE }, (_, i) => layers.reduce((a, layer) => a + layer((i % SIZE) / SIZE, Math.floor(i / SIZE) / SIZE), 0));
  const least = sum.reduce((a, b) => Math.min(a, b)); const most = sum.reduce((a, b) => Math.max(a, b));
  return Uint8Array.from(sum, (v) => Math.round((255 * (v - least)) / (most - least)));
}

export function wispTexture(): DataTexture {
  const map = new DataTexture(wisps(), SIZE, SIZE, RedFormat); map.wrapS = map.wrapT = RepeatWrapping; map.magFilter = LinearFilter; map.minFilter = LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.unpackAlignment = 1; map.needsUpdate = true;
  return map;
}

/** Das Vielfache von 1/`length`, das `1/per` am nächsten kommt: Damit geht ein Muster in der Runde auf und hat an der Startlinie keine Naht. */
export const turns = (length: number, per: number): number => Math.round(length / per) / length;

/**
 * Sand oder Schnee, den der Wind in Schlieren dicht über die Fahrbahn treibt. `m` = Meter quer und längs, `far` = Entfernung zur
 * Kamera in Metern, `length` = Länge der Strecke. Liefert 0 bis 1. In der Ferne bleibt nur ein gleichmäßiger Hauch.
 */
export const blown = (length: number): string => { const k = (per: number): string => turns(length, per).toFixed(10); return /* glsl */ `
  uniform sampler2D uWisp;
  float blown(highp vec2 m, highp float time, float far) {
    // Schräg mit dem Wind: feine Fäden, die sich schlängeln, darüber Böen
    float bend = 1.5 * sin(m.x * 0.097 + m.y * ${k(121.5)} * 6.2831853 - time * 0.9);
    float thread = texture2D(uWisp, vec2(m.x * 0.0144 + m.y * ${k(129.8)} - time * 0.21, m.y * ${k(14.77)} - m.x * 0.0362 + bend / 13.0)).r;
    float gust = texture2D(uWisp, vec2(m.x * 0.0046 + m.y * ${k(404.3)} - time * 0.09, m.y * ${k(110.2)} - m.x * 0.0048 + bend / 97.0 + time * 0.013)).r;
    return mix(smoothstep(0.64, 0.90, thread * 0.72 + gust * 0.42), 0.10, smoothstep(120.0, 380.0, far));
  }`; };
