import { PerspectiveCamera, Vector2, Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { shared, SHUT } from '../src/render/shading';
import { Air, type Weather } from '../src/render/weather';
import { SAND } from '../src/worlds/mirage/desert/air';
import { DIAMONDS } from '../src/worlds/moondog/polar/air';
import { EMBERS } from '../src/worlds/nightpour/works/air';
import { DRIZZLE } from '../src/worlds/saltglass/city/air';
import { trackOf, WORLDS } from '../src/worlds';
import { turns, wisps } from '../src/worlds/shared/blown';

const ALL: Record<string, Weather> = { DRIZZLE, SAND, EMBERS, DIAMONDS };
const cam = new PerspectiveCamera();
const drawn = (g: BufferGeometry): number => g.drawRange.count / 6;

describe('Luft', () => {
  // Sie waren wochenlang unsichtbar, weil ihre Dreiecke der Kamera den Rücken zukehrten
  it('zeigt der Kamera die Vorderseite', () => {
    const g = new Air().object.geometry; const end = g.getAttribute('aEnd'); const at = (i: number): [number, number] => { const k = g.index!.getX(i); return [end.getX(k), end.getY(k)]; };
    for (let i = 0; i < 60; i += 3) { const [a, b, c] = [at(i), at(i + 1), at(i + 2)]; expect((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])).toBeGreaterThan(0); }
  });

  it.each(Object.entries(ALL))('%s zeigt im Stand alles, in Fahrt nur einen Teil, und passt ins Netz', (_, w) => {
    const air = new Air(); expect(w.count).toBeLessThanOrEqual(air.object.geometry.getAttribute('position').count / 4);
    air.update(cam, new Vector3(), 0, 0, w, 1 / 60); expect(drawn(air.object.geometry)).toBe(w.count);
    air.update(cam, new Vector3(0, 0, -300), 1, 0, w, 1 / 60); expect(Math.abs(drawn(air.object.geometry) - w.count * w.share)).toBeLessThanOrEqual(1); expect(w.share).toBeLessThan(0.35);
    if (w.layer) expect(78 / w.layer.tall).toBeCloseTo(Math.round(78 / w.layer.tall), 6);
  });

  // Im Looping stünde eine flache Schicht quer zur Fahrt, dann gäbe es dort keine Striche
  it('legt den Sand nur bis zur vollen Fahrt in eine flache Schicht', () => {
    const air = new Air(); const tall = (speed: number): number => { air.update(cam, new Vector3(), speed, 0, SAND, 1 / 60); return (air.object.material.uniforms.uLayer!.value as Vector2).x; };
    expect(tall(0)).toBe(SAND.layer!.tall); expect(tall(0.3)).toBe(SAND.layer!.tall); expect(tall(1)).toBe(78);
  });

  it('zeigt Tropfen auf der Fahrbahn nur im Stand, im Freien und bei Regen', () => {
    const air = new Air(); const run = (w: Weather, speed: number): number => { for (let i = 0; i < 180; i++) air.update(cam, new Vector3(), speed, 0, w, 1 / 60); return shared.uRain.value; };
    shared.uOpen.value = 1; expect(run(DRIZZLE, 0)).toBeCloseTo(1, 2); expect(run(DRIZZLE, 1)).toBe(0); expect(run(SAND, 0)).toBe(0);
    shared.uOpen.value = SHUT; expect(run(DRIZZLE, 0)).toBeCloseTo(0, 2); shared.uOpen.value = 1;
  });
});

it.each(WORLDS.map((w) => trackOf(w)))('verwehter Sand geht in der Runde auf: $name', ({ length }) => { for (const per of [14.77, 110.2, 121.5, 129.8, 404.3]) { const n = turns(length, per) * length; expect(n).toBeCloseTo(Math.round(n), 6); expect(length / n / per).toBeCloseTo(1, 1); } });

it('verwehter Sand setzt sich ohne Naht fort', () => {
  const m = wisps(); const n = Math.sqrt(m.length); let inside = 0; let seam = 0;
  for (let y = 0; y < n; y++) { for (let x = 1; x < n; x++) inside = Math.max(inside, Math.abs(m[y * n + x]! - m[y * n + x - 1]!)); seam = Math.max(seam, Math.abs(m[y * n]! - m[y * n + n - 1]!), Math.abs(m[y]! - m[(n - 1) * n + y]!)); }
  expect(seam).toBeLessThanOrEqual(inside); expect(Math.min(...m)).toBe(0); expect(Math.max(...m)).toBe(255);
});
