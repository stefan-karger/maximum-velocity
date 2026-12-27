import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadCup, loadPoints, loadTrophies, saveCup, saveTrophy } from '../src/app/storage';
import { CUP, POINTS, readCup, standings, YOU, type CupRun } from '../src/game/cup';
import { DRIVERS } from '../src/game/drivers';

/** Ein Rennen, in dem die Genannten auf diesen Plätzen landen, alle anderen füllen die Lücken. */
const race = (at: Record<number, number>): number[] => {
  const order: number[] = [];
  for (const [who, place] of Object.entries(at)) order[place - 1] = Number(who);
  const rest = [...DRIVERS.keys(), YOU].filter((who) => !(who in at));
  return Array.from({ length: DRIVERS.length + 1 }, (_, i) => order[i] ?? rest.shift()!);
};

describe('Punkte im Cup', () => {
  it('jeder Platz zählt weniger als der davor, auch der letzte noch etwas', () => {
    expect(POINTS).toHaveLength(DRIVERS.length + 1);
    for (let i = 1; i < POINTS.length; i++) expect(POINTS[i]).toBeLessThan(POINTS[i - 1]!);
    expect(POINTS.at(-1)).toBe(1);
  });

  it('zwei zweite Plätze sind so viel wert wie ein erster und ein dritter', () => {
    expect(2 * POINTS[1]!).toBe(POINTS[0]! + POINTS[2]!);
    expect(2 * POINTS[2]!).toBe(POINTS[1]! + POINTS[3]!);
  });

  it('der Cup besteht aus vier verschiedenen Strecken', () => {
    expect(new Set(CUP.tracks.map((w) => w.id)).size).toBe(4);
  });
});

describe('Zwischenstand', () => {
  it('nach dem ersten Rennen gilt dessen Reihenfolge, niemand ist auf- oder abgestiegen', () => {
    const table = standings([race({ [YOU]: 5, 0: 1 })]);
    expect(table).toHaveLength(30);
    expect(table[0]).toEqual({ who: 0, place: 1, points: 40, best: 1, gained: 40, climbed: 0 });
    expect(table[4]).toEqual({ who: YOU, place: 5, points: 26, best: 5, gained: 26, climbed: 0 });
  });

  it('zählt zusammen und nennt, was das letzte Rennen brachte und wie weit es nach vorn ging', () => {
    const table = standings([race({ 0: 1, 3: 2, 2: 3, 10: 4, [YOU]: 5 }), race({ [YOU]: 1, 0: 2, 3: 4 })]);
    expect(table[0]).toMatchObject({ who: 0, points: 76, gained: 36, climbed: 0 });
    expect(table[1]).toMatchObject({ who: YOU, points: 66, gained: 40, climbed: 3 });
    expect(table[2]).toMatchObject({ who: 3, points: 64, climbed: -1 });
  });

  it('bei gleichen Punkten entscheidet das bessere einzelne Rennen, dann das letzte', () => {
    // 72 Punkte: zweimal Zweiter gegen Erster und Dritter
    const table = standings([race({ [YOU]: 2, 4: 1, 9: 20 }), race({ [YOU]: 2, 4: 3, 9: 1 })]);
    expect(table.slice(0, 2).map((s) => [s.who, s.points])).toEqual([[4, 72], [YOU, 72]]);
    const swapped = standings([race({ [YOU]: 1, 4: 3 }), race({ [YOU]: 3, 4: 1 })]);
    expect(swapped.slice(0, 2).map((s) => s.who)).toEqual([4, YOU]);
  });
});

describe('Angefangener Cup', () => {
  const run: CupRun = { level: 'hard', glider: 'longshot', races: [race({ [YOU]: 3 }), race({ [YOU]: 1 })] };
  const kept = new Map<string, string>();
  const memory = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  afterEach(() => { vi.unstubAllGlobals(); kept.clear(); });

  it('übersteht das Neuladen und ist nach dem Löschen weg', () => {
    vi.stubGlobal('localStorage', memory);
    expect(readCup(loadCup(), DRIVERS.length)).toBeNull();
    saveCup(run);
    expect(readCup(loadCup(), DRIVERS.length)).toEqual(run);
    saveCup(null);
    expect(readCup(loadCup(), DRIVERS.length)).toBeNull();
  });

  it('ein Cup aus der Zeit mit 19 Gegnern geht weiter, die Neuen stehen in seinen Rennen hinten an', () => {
    const old = [YOU, ...DRIVERS.keys()].filter((who) => who < 19);
    const races = [old, [...old].reverse()];
    const grown = readCup(JSON.stringify({ ...run, races }), DRIVERS.length)!;
    expect(grown.races.map((r) => r.slice(0, 20))).toEqual(races);
    for (const r of grown.races) expect(r.slice(20)).toEqual([...DRIVERS.keys()].slice(19));
    expect(standings(grown.races)).toHaveLength(DRIVERS.length + 1);
    // Und umgekehrt: Fahren weniger mit, fallen die anderen heraus
    expect(readCup(JSON.stringify({ ...run, races }), 2)!.races).toEqual([[YOU, 0, 1], [1, 0, YOU]]);
  });

  it('nimmt nichts Kaputtes an', () => {
    const broken: unknown[] = [
      { ...run, level: 'insane' }, { ...run, races: [] }, { ...run, glider: 7 }, { ...run, races: [run.races[0], [YOU, 1]] },
      { ...run, races: [race({}).filter((who) => who !== YOU)] }, { ...run, races: Array(4).fill(run.races[0]) }, 'x', null,
    ];
    for (const b of broken) expect(readCup(JSON.stringify(b), DRIVERS.length)).toBeNull();
    expect(readCup('{', DRIVERS.length)).toBeNull();
  });

  it('merkt sich je Klasse den besten Platz und die meisten Punkte, auch wenn beide aus verschiedenen Cups sind', () => {
    vi.stubGlobal('localStorage', memory);
    saveTrophy('easy', 3, 88); saveTrophy('easy', 1, 84); saveTrophy('easy', 2, 80); saveTrophy('hard', 7, 41);
    expect(loadTrophies()).toEqual({ easy: 1, hard: 7 });
    expect(loadPoints()).toEqual({ easy: 88, hard: 41 });
    kept.delete('maximum-velocity.cup-points.v2'); kept.set('maximum-velocity.cup-points.v1', '{"easy":120,"medium":104}');
    expect(loadPoints()).toEqual({ easy: 160, medium: 139 }); // bis 0.25.0 waren höchstens 120 zu holen, jetzt 160
    saveTrophy('medium', 9, 100);
    expect(loadPoints()).toEqual({ easy: 160, medium: 139 });
    saveTrophy('medium', 9, 140);
    expect(loadPoints()).toEqual({ easy: 160, medium: 140 });
    kept.set('maximum-velocity.trophies.v1', '{"easy":"gold","hard":0,"medium":2}');
    expect(loadTrophies()).toEqual({ medium: 2 });
  });
});
