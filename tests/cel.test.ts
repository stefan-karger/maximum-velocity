import { BoxGeometry, ShaderMaterial } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { follow, outward, step } from '../src/render/cel';

describe('Zeichenlook der Gleiter', () => {
  afterEach(() => { step(true); });

  it('ist von Anfang an im Lack, sonst übersetzt die Grafikkarte ihn mitten im Rennen noch einmal', () => {
    expect(follow(new ShaderMaterial({ defines: { BAKED: 1 } })).defines).toEqual({ BAKED: 1, CEL: 1 });
  });

  it('schaltet alle Lacke um, auch die, die erst danach entstehen', () => {
    const old = follow(new ShaderMaterial({ defines: { FLEET: 1 } })); const { version } = old;
    expect([step(false), step(false)]).toEqual([true, false]);
    expect([old.defines, old.version > version, follow(new ShaderMaterial()).defines]).toEqual([{ FLEET: 1 }, true, {}]);
    expect([step(true), old.defines]).toEqual([true, { FLEET: 1, CEL: 1 }]);
  });

  it('lässt weggeworfene Lacke in Ruhe', () => {
    const gone = follow(new ShaderMaterial()); gone.dispose(); step(false);
    expect(gone.defines).toEqual({ CEL: 1 });
  });

  it('zieht den Strich an jeder Ecke für alle Flächen in dieselbe Richtung, sonst risse er dort auf', () => {
    const box = outward(new BoxGeometry(2, 2, 2)); const [p, out] = [box.getAttribute('position'), box.getAttribute('aOut')]; const seen = new Map<string, string>();
    for (let i = 0; i < p.count; i++) {
      const spot = [p.getX(i), p.getY(i), p.getZ(i)]; const to = [out.getX(i), out.getY(i), out.getZ(i)]; const before = seen.get(spot.join());
      expect(before ?? to.join()).toBe(to.join()); seen.set(spot.join(), to.join());
      to.forEach((x, k) => expect(Math.sign(x)).toBe(Math.sign(spot[k]!)));
    }
    expect(seen.size).toBe(8);
  });
});
