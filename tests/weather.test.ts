import { Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { shared } from '../src/render/shading';
import { SPOT } from '../src/render/shadows';
import { stirred, Wake } from '../src/render/wake';
import { Air, type Weather } from '../src/render/weather';
import { DUST, SAND } from '../src/worlds/mirage/desert/air';
import { DIAMONDS, POWDER } from '../src/worlds/moondog/polar/air';
import { EMBERS } from '../src/worlds/nightpour/works/air';
import { DRIZZLE, SPRAY } from '../src/worlds/saltglass/city/air';
import { wisps } from '../src/worlds/shared/blown';

const ALL: Record<string, Weather> = { DRIZZLE, SAND, EMBERS, DIAMONDS };
const cam = { position: new Vector3(0, 5, 0), getWorldDirection: (to: Vector3) => to.set(0, 0, -1) };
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
  });

  it('zeigt Tropfen auf der Fahrbahn nur im Stand, im Freien und bei Regen', () => {
    const air = new Air(); const run = (w: Weather, speed: number): number => { for (let i = 0; i < 180; i++) air.update(cam, new Vector3(), speed, 0, w, 1 / 60); return shared.uRain.value; };
    shared.uOpen.value = 1; expect(run(DRIZZLE, 0)).toBeCloseTo(1, 2); expect(run(DRIZZLE, 1)).toBe(0); expect(run(SAND, 0)).toBe(0);
    shared.uOpen.value = 0; expect(run(DRIZZLE, 0)).toBeCloseTo(0, 2); shared.uOpen.value = 1;
  });
});

describe('Gischt', () => {
  const spot = (z: number): Float32Array => { const s = new Float32Array(SPOT); s[2] = z; return s; }; const from = new Vector3();
  it('kommt erst mit dem Tempo', () => { expect(stirred(30)).toBe(0); expect(stirred(130)).toBeGreaterThan(0.3); expect(stirred(130)).toBeLessThan(0.7); expect(stirred(300)).toBe(1); });

  it('nimmt die sechs nächsten und ist ohne Gleiter aus', () => {
    const wake = new Wake(); wake.begin(SPRAY); for (const z of [90, 20, 150, 60, 30, 110, 40, 10, 500]) wake.add(spot(z), 0, 1, from);
    const spots = wake.object.material.uniforms.uSpot!.value as Float32Array; expect(Array.from({ length: 6 }, (_, k) => spots[k * SPOT + 2]!).sort((a, b) => a - b)).toEqual([10, 20, 30, 40, 60, 90]); expect(wake.object.visible).toBe(true);
    wake.begin(undefined); expect(wake.object.visible).toBe(false); for (const l of [SPRAY, DUST, POWDER]) expect(l.amount).toBeLessThanOrEqual(0.5);
  });
});

it('verwehter Sand setzt sich ohne Naht fort', () => {
  const m = wisps(); const n = Math.sqrt(m.length); let inside = 0; let seam = 0;
  for (let y = 0; y < n; y++) { for (let x = 1; x < n; x++) inside = Math.max(inside, Math.abs(m[y * n + x]! - m[y * n + x - 1]!)); seam = Math.max(seam, Math.abs(m[y * n]! - m[y * n + n - 1]!), Math.abs(m[y]! - m[(n - 1) * n + y]!)); }
  expect(seam).toBeLessThanOrEqual(inside); expect(Math.min(...m)).toBe(0); expect(Math.max(...m)).toBe(255);
});
