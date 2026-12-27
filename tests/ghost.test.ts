import { Vector3 } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadRun, saveRun } from '../src/app/storage';
import { Field } from '../src/game/field';
import { garage } from '../src/game/drivers';
import type { ShipFleet } from '../src/render/contracts';
import { Ghost } from '../src/screens/race/ghost';
import { courseOf, Driver } from '../src/sim/driver';
import { Playback, Recorder, type GhostPose, type Run } from '../src/sim/ghost';
import { LAPS, Race } from '../src/sim/race';
import { FIXED_DT, NEUTRAL_INPUT, ShipSim } from '../src/sim/ship-sim';
import { Stint } from '../src/sim/stint';
import { HANDLING } from '../src/vehicles/limelight/handling';
import { VEHICLES } from '../src/vehicles';
import { trackOf, WORLDS } from '../src/worlds';

const blank = (): GhostPose => ({ pos: new Vector3(), forward: new Vector3(), normal: new Vector3(), roll: 0, power: 0, gone: true });

/** Fährt eine Runde aus dem Stand, wie bis 0.25.0, und merkt sich zum Vergleich jeden Tick. `spoil` greift nach jedem Tick ein. */
function lap(world = WORLDS[0]!, share = 1, spoil: (sim: ShipSim, clock: number) => void = () => {}) {
  const track = trackOf(world);
  const sim = new ShipSim(track, HANDLING);
  const race = new Race(track, [sim]);
  race.lineUp([0], 1);
  const driver = new Driver(sim, courseOf(track, HANDLING), { boost: true, speedLimit: HANDLING.maxSpeed * share });
  const input = { ...NEUTRAL_INPUT };
  const recorder = new Recorder();
  recorder.start(sim);
  const ticks: { clock: number; pos: Vector3; way: number; lost: boolean }[] = [];
  race.start();
  while (race.phase !== 'green') race.step(FIXED_DT);
  while (!race.racers[0]!.finish && race.clock < 120) {
    driver.read(input);
    sim.step(input);
    race.step(FIXED_DT);
    recorder.step(sim, input.throttle);
    ticks.push({ clock: race.clock, pos: sim.pos.clone(), way: sim.distance, lost: sim.lost });
    sim.events.length = 0;
    spoil(sim, race.clock);
  }
  return { sim, track, ticks, run: recorder.finish(sim, race.racers[0]!.finish, 'limelight') };
}

describe('Aufzeichnung', () => {
  it.each(WORLDS.map((w) => [w.id, w] as const))('fährt auf %s dieselbe Runde noch einmal', (_, world) => {
    const { run, ticks } = lap(world);
    const playback = new Playback(run);
    const pose = blank();
    let off = 0;
    let late = 0;
    let bent = 0;
    for (const { clock, pos, way } of ticks) {
      playback.at(clock, pose);
      off = Math.max(off, pose.pos.distanceTo(pos));
      bent = Math.max(bent, Math.abs(pose.forward.dot(pose.normal)), Math.abs(pose.forward.length() - 1));
      if (clock > 0.5) late = Math.max(late, Math.abs(playback.timeAt(way) - Math.min(clock, run.time))); // der letzte Tick liegt schon hinter der Linie
      expect(pose.gone).toBe(false);
    }
    expect(run.time).toBeGreaterThan(30);
    expect(off).toBeLessThan(0.35);
    expect(late).toBeLessThan(0.005); // die Anzeige zeigt Hundertstel
    expect(bent).toBeLessThan(1e-6);
  });

  it('gleitet hinter dem Ziel weiter, statt stehen zu bleiben', () => {
    const { run } = lap();
    const playback = new Playback(run);
    const [a, b, c] = [blank(), blank(), blank()];
    playback.at(run.time - 0.1, a);
    playback.at(run.time, b);
    playback.at(run.time + 0.1, c);
    expect(c.pos.distanceTo(b.pos)).toBeGreaterThan(0.8 * b.pos.distanceTo(a.pos));
    expect(playback.timeAt(1e6)).toBeCloseTo(run.time, 6);
    expect(playback.timeAt(-1e6)).toBe(0);
  });

  it('ist nach einem Sturz weg, bis es weitergeht', () => {
    const { run, ticks } = lap(WORLDS[0]!, 1, (sim, clock) => { if (Math.abs(clock - 10) < FIXED_DT / 2) sim['lose']('fall'); });
    const away = ticks.filter((t) => t.lost);
    expect(away.length).toBeGreaterThan(100);
    const playback = new Playback(run);
    const pose = blank();
    for (const { clock, pos, lost } of ticks) {
      playback.at(clock, pose);
      if (lost && clock > away[0]!.clock + 0.06 && clock < away.at(-1)!.clock - 0.06) expect(pose.gone).toBe(true);
      if (!pose.gone) expect(pose.pos.distanceTo(pos)).toBeLessThan(0.6);
    }
  });
});

/** Fährt fließende Runden, sonst ohne Boost, damit jede nur vom Fahren abhängt. `each` bekommt jeden Tick zu sehen, `crossed` jede Linie. */
function flow(laps: number, share = 1, each: (stint: Stint, sim: ShipSim, race: Race, throttle: number) => void = () => {}, crossed: (stint: Stint, sim: ShipSim, race: Race, throttle: number) => void = () => {}, world = WORLDS[0]!, boost = false) {
  const track = trackOf(world);
  const sim = new ShipSim(track, HANDLING);
  const race = new Race(track, [sim]);
  race.lineUp([0], Infinity);
  const driver = new Driver(sim, courseOf(track, HANDLING), { boost, speedLimit: HANDLING.maxSpeed * share });
  const input = { ...NEUTRAL_INPUT };
  const stint = new Stint();
  race.start();
  while (stint.lap <= laps && race.clock < 80 * laps) {
    driver.read(input);
    sim.step(input);
    race.step(FIXED_DT);
    sim.events.length = 0;
    each(stint, sim, race, input.throttle);
    if (stint.step(sim, race.clock, FIXED_DT)) crossed(stint, sim, race, input.throttle);
  }
  return { sim, race, stint, track };
}

describe('Fließende Runden', () => {
  it('es geht ohne Ampel los, und nach einer Runde ist nicht Schluss', () => {
    const { race, stint } = flow(3);
    expect(race.phase).toBe('green');
    expect(race.racers[0]!.finish).toBe(0);
    expect(stint.lap).toBe(4);
    expect(race.stage).toBe(LAPS - 1);
  });

  it('am Start beginnt alles neu, nur die Runden des Besuchs bleiben gezählt', () => {
    const { stint } = flow(2);
    const { best } = stint;
    stint.reset();
    expect([stint.lap, stint.last, stint.time(5)]).toEqual([0, 0, 0]);
    expect([stint.laps, stint.best]).toEqual([2, best]);
    stint.clear();
    expect([stint.laps, stint.best]).toEqual([0, 0]);
  });

  it.each(WORLDS.map((w) => [w.id, w] as const))('die Uhr läuft auf %s ab der Linie, die Runden ergeben zusammen genau die ganze Fahrt', { timeout: 30000 }, (_, world) => {
    const lines: number[] = [];
    const times: number[] = [];
    let early = 0;
    const { stint } = flow(3, 1, (s, sim, race) => { if (sim.distance < 0) early = Math.max(early, s.time(race.clock)); }, (s, _, race) => { lines.push(race.clock - s.over); if (s.last) times.push(s.last); }, world);
    expect(early, 'im Anlauf steht sie').toBe(0);
    expect(times).toHaveLength(3);
    expect(times.reduce((a, b) => a + b)).toBeCloseTo(lines.at(-1)! - lines[0]!, 9);
    expect(stint.best).toBe(Math.min(...times));
    expect(times[0], 'aus dem Stand dauert es länger').toBeGreaterThan(times[1]! + 0.5);
  });

  it.each(WORLDS.map((w) => [w.id, w] as const))('der Geist einer fliegenden Runde mit Boost fährt auf %s genau diese Runde', { timeout: 30000 }, (_, world) => {
    const recorder = new Recorder();
    const ticks: { time: number; way: number; pos: Vector3; bank: number; boost: boolean }[] = [];
    let run: Run | null = null;
    flow(2, 1, (s, sim, race, throttle) => {
      if (s.lap !== 2) return;
      recorder.step(sim, throttle);
      if (s.way(sim) < sim.track.length) ticks.push({ time: s.time(race.clock), way: s.way(sim), pos: sim.pos.clone(), bank: sim.bank, boost: Boolean(sim.boosting) });
    }, (s, sim, _, throttle) => {
      if (s.lap === 2) recorder.start(sim, throttle, sim.distance - s.way(sim), s.over);
      if (s.lap === 3) run = recorder.finish(sim, s.last, 'limelight');
    }, world, true);
    const playback = new Playback(run!);
    const pose = blank();
    let [off, late, tilt, wrong] = [0, 0, 0, 0];
    for (const { time, way, pos, bank, boost } of ticks) {
      playback.at(time, pose);
      off = Math.max(off, pose.pos.distanceTo(pos));
      late = Math.max(late, Math.abs(playback.timeAt(way) - time));
      tilt = Math.max(tilt, Math.abs(pose.roll - bank));
      if (pose.power > 1.5 !== boost) wrong++;
    }
    expect(ticks.length).toBeGreaterThan(3000);
    expect(off).toBeLessThan(0.35);
    expect(late).toBeLessThan(0.005);
    expect(tilt, 'gleiche Schräglage, auch beim schnellen Umlegen keine 6 Grad daneben').toBeLessThan(0.1);
    expect(ticks.filter((t) => t.boost).length, 'er zündet auch').toBeGreaterThan(100);
    expect(wrong / ticks.length, 'nur beim Umschalten einen Wimpernschlag daneben').toBeLessThan(0.02);
    playback.at(0, pose);
    expect(pose.power, 'er kommt schon mit Schub über die Linie').toBeGreaterThan(0);
  });

  it('gegen sich selbst ist der Abstand null, Runde für Runde', () => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
    const ghost = new Ghost();
    ghost.visit(WORLDS[0]!.id, trackOf(WORLDS[0]!));
    ghost.lineUp(true);
    const targets: number[] = [];
    let odd = 0;
    flow(4, 1, (s, sim, race) => {
      if (!s.lap) return;
      ghost.step(sim, 1);
      if (s.lap === 4 && s.way(sim) < sim.track.length) odd = Math.max(odd, Math.abs(ghost.gap(s.way(sim), s.time(race.clock))));
    }, (s, sim, _, throttle) => {
      if (s.last) ghost.finish(sim, s.last, 'limelight');
      ghost.begin(sim, throttle, sim.distance - s.way(sim), s.over);
      targets.push(ghost.target);
    });
    vi.unstubAllGlobals();
    expect(targets[0]).toBe(0);
    expect(targets[1], 'wer die erste Runde fährt, jagt sie gleich in der zweiten').toBeGreaterThan(30);
    expect(targets[2], 'die fliegende ist schneller').toBeLessThan(targets[1]!);
    expect(odd, 'eine Runde wie die andere').toBeLessThan(0.3);
  });

  it('nach einem Sturz läuft die Uhr weiter, und die Runde zählt', () => {
    let fell = false;
    const { stint } = flow(2, 1, (s, sim) => { if (s.lap === 2 && !fell && s.way(sim) > 3000) { sim['lose']('fall'); fell = true; } });
    expect(stint.lap).toBe(3);
    expect(stint.last).toBeGreaterThan(stint.best);
  });
});

describe('Allein auf der Strecke', () => {
  const world = WORLDS[0]!;
  const track = trackOf(world);
  const fleet = { object: { visible: true }, set() {}, commit() {}, adopt: () => false } as unknown as ShipFleet;

  it('fährt nur, wer in der Aufstellung steht, und steht dort in der Mitte', () => {
    const ships = [0, 1, 2].map(() => new ShipSim(track, HANDLING));
    const race = new Race(track, ships);
    race.lineUp([2], 1);
    expect(race.laps).toBe(1);
    expect(race.order).toEqual([race.racers[2]]);
    expect(race.racers.map((r) => r.out)).toEqual([true, true, false]);
    expect(race.racers[2]!.place).toBe(1);
    expect(ships[2]!.local.u).toBe(0);
    race.lineUp([0, 1, 2], LAPS);
    expect(race.order).toHaveLength(3);
    expect(race.racers.some((r) => r.out)).toBe(false);
  });

  it('in der Auswahl der Strecke sind danach wieder alle unterwegs', () => {
    const field = new Field(track, garage(4), fleet, () => 0.5);
    const race = new Race(track, [...field.ships, new ShipSim(track, HANDLING)]);
    field.join(race);
    race.lineUp([4], 1);
    field.parade(race, world.view.at);
    expect(race.laps).toBe(LAPS);
    expect(race.racers.map((r) => r.out)).toEqual([false, false, false, false, true]);
  });
});

describe('Bestzeit im Zeitfahren', () => {
  const store = new Map<string, string>();
  const open = (): void => { vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }); };
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); store.clear(); });
  const world = WORLDS[0]!;
  const fly = (ghost: Ghost, time: number): boolean => {
    const sim = new ShipSim(trackOf(world), HANDLING);
    ghost.lineUp(true);
    ghost.begin(sim, 1, 0, 0);
    for (let i = 0; i < 30; i++) ghost.step(sim, 1);
    const best = ghost.finish(sim, time, 'undertow');
    ghost.keep();
    return best;
  };

  it('schreibt nicht auf der Linie, aber spätestens vor dem nächsten Start oder der nächsten Strecke', () => {
    open();
    const finish = (time: number): Ghost => {
      const ghost = new Ghost();
      const sim = new ShipSim(trackOf(world), HANDLING);
      ghost.visit(world.id, trackOf(world));
      ghost.begin(sim, 1, 0, 0);
      for (let i = 0; i < 30; i++) ghost.step(sim, 1);
      expect(ghost.finish(sim, time, 'undertow')).toBe(true);
      expect(ghost.best!.time).toBe(time);
      return ghost;
    };
    finish(50);
    expect(loadRun(world.id)).toBeNull();
    finish(49).lineUp(true);
    expect(loadRun(world.id)!.time).toBe(49);
    finish(48).visit(WORLDS[1]!.id, trackOf(WORLDS[1]!));
    expect(loadRun(world.id)!.time).toBe(48);
  });

  it('kommt unverändert aus dem Speicher zurück und bleibt klein', () => {
    open();
    const { run } = lap();
    saveRun('probe', run);
    const back = loadRun('probe')!;
    expect({ ...back, data: null }).toEqual({ ...run, data: null });
    expect([...back.data]).toEqual([...run.data]);
    expect([...store.values()][0]!.length).toBeLessThan(100_000);
  });

  it('nimmt nichts Kaputtes an', () => {
    open();
    expect(loadRun('probe')).toBeNull();
    for (const text of ['', '{', '{}', '{"time":1}', '{"time":40,"glider":"x","length":9,"data":"***"}', '{"time":40,"glider":"x","length":9,"data":"AAA="}', 'null']) {
      store.set('maximum-velocity.trial.probe.v1', text);
      expect(loadRun('probe')).toBeNull();
    }
  });

  it('gilt nur, wenn sie schneller ist, und an der nächsten Linie fährt der neue Geist mit', () => {
    open();
    const ghost = new Ghost();
    ghost.visit(world.id, trackOf(world));
    expect(ghost.best).toBeNull();
    expect(fly(ghost, 50)).toBe(true);
    expect(ghost.target).toBe(0);
    expect(fly(ghost, 51)).toBe(false);
    expect(ghost.target).toBe(50);
    expect(fly(ghost, 49)).toBe(true);
    expect(ghost.target).toBe(50);
    ghost.begin(new ShipSim(trackOf(world), HANDLING), 1, 0, 0);
    expect(ghost.target).toBe(49);
    expect(new Ghost().best).toBeNull();
    const later = new Ghost();
    later.visit(world.id, trackOf(world));
    expect(later.best).toMatchObject({ time: 49, glider: 'undertow' });
    later.visit(WORLDS[1]!.id, trackOf(WORLDS[1]!));
    expect(later.best).toBeNull();
  });

  it('eine schnellere Fahrt aus einem zweiten Tab bleibt', () => {
    open();
    const [a, b] = [new Ghost(), new Ghost()];
    for (const g of [a, b]) g.visit(world.id, trackOf(world));
    fly(a, 50);
    fly(b, 45);
    expect(fly(a, 48)).toBe(true); // hier war 50 zu schlagen
    expect(loadRun(world.id)!.time).toBe(45);
    a.visit(world.id, trackOf(world));
    expect(a.best!.time).toBe(45);
  });

  it('trägt nie die Form eines Geists, der nicht mehr fährt', async () => {
    open();
    const { form } = VEHICLES.find((v) => v.id === 'undertow')!;
    let arrive = (): void => {};
    const late = new Promise<void>((done) => { arrive = done; });
    vi.spyOn(form, 'loaded', 'get').mockReturnValue(false);
    vi.spyOn(form, 'load').mockReturnValue(late);
    const ghost = new Ghost();
    const wear = vi.spyOn(ghost['hologram'], 'wear').mockImplementation(() => {});
    ghost.visit(world.id, trackOf(world));
    fly(ghost, 50);
    ghost.lineUp(true);
    ghost.lineUp(false);
    arrive();
    await late;
    expect(wear).not.toHaveBeenCalled();
    ghost.lineUp(true);
    await late;
    expect(wear).toHaveBeenCalledWith(form);
  });

  it('gilt auf einer umgebauten Strecke nicht mehr', () => {
    open();
    const { run } = lap();
    saveRun(world.id, { ...run, length: run.length + 3 } satisfies Run);
    const ghost = new Ghost();
    ghost.visit(world.id, trackOf(world));
    expect(ghost.best).toBeNull();
  });

  it('gilt ohne Speicher wenigstens für diesen Besuch', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('gesperrt'); }, setItem: () => { throw new Error('gesperrt'); } });
    const ghost = new Ghost();
    ghost.visit(world.id, trackOf(world));
    expect(fly(ghost, 50)).toBe(true);
    ghost.visit(WORLDS[1]!.id, trackOf(WORLDS[1]!));
    ghost.visit(world.id, trackOf(world));
    expect(ghost.best?.time).toBe(50);
  });

  it('im Rennen ist kein Geist unterwegs', () => {
    open();
    const ghost = new Ghost();
    ghost.visit(world.id, trackOf(world));
    fly(ghost, 50);
    ghost.lineUp(false);
    ghost.draw(5, new Vector3(), 0);
    expect(ghost.target).toBe(0);
    expect(ghost.gap(100, 5)).toBe(0);
    expect(ghost.at).toBeNull();
    expect(ghost.objects.some((o) => o.visible)).toBe(false);
  });
});
