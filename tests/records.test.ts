import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KEPT, rank, readBoard, Records } from '../src/app/records';
import { loadBest, saveBest, saveRun } from '../src/app/storage';
import { texts } from '../src/texts';
import { DE } from '../src/texts/de';
import { gliderOf } from '../src/vehicles';
import { trackOf, WORLDS } from '../src/worlds';

const kept = new Map<string, string>();
const open = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
const shut = { getItem: () => { throw new Error('gesperrt'); }, setItem: () => { throw new Error('gesperrt'); } };
const [city, desert] = WORLDS as unknown as [typeof WORLDS[number], typeof WORLDS[number]];
const entry = (time: number, on = 1) => ({ time, glider: 'limelight', on });

describe('Bestzeiten', () => {
  beforeEach(() => { kept.clear(); vi.stubGlobal('localStorage', open); });

  it('reiht ein, die schnellste zuerst, und behält nur fünf', () => {
    const list = [50, 51, 52, 53, 54].map((t) => entry(t));
    expect(rank([], entry(60))).toEqual({ list: [entry(60)], at: 0 });
    expect(rank(list, entry(51.5)).list.map((e) => e.time)).toEqual([50, 51, 51.5, 52, 53]);
    expect(rank(list, entry(51.5)).at).toBe(2);
    expect(rank(list, entry(55))).toEqual({ list, at: -1 });
    expect(rank(list, entry(54)).at, 'gleich schnell wie der fünfte reicht nicht').toBe(-1);
    expect(rank([entry(50, 1)], entry(50, 2)).list.map((e) => e.on), 'bei gleicher Zeit bleibt die ältere vorn').toEqual([1, 2]);
  });

  it('übersteht das Neuladen, je Strecke für sich', () => {
    expect(new Records().trial(city, 50.5, 'limelight')).toBe(0);
    expect(new Records().trial(city, 49.5, 'longshot')).toBe(0);
    expect(new Records().trial(city, 50, 'undertow')).toBe(1);
    const again = new Records().of(city).trial;
    expect(again.map((e) => [e.time, e.glider])).toEqual([[49.5, 'longshot'], [50, 'undertow'], [50.5, 'limelight']]);
    expect(Date.now() - again[0]!.on).toBeLessThan(10_000);
    expect(new Records().of(desert).trial).toEqual([]);
  });

  it('meldet im Rennen nur, wenn eine ältere Zeit derselben Klasse fällt', () => {
    const records = new Records();
    expect(records.race(city, 'easy', 170, 'limelight'), 'die erste ist noch keine Verbesserung').toBe(false);
    expect(records.race(city, 'hard', 160, 'limelight')).toBe(false);
    expect(records.race(city, 'easy', 171, 'parallax')).toBe(false);
    expect(records.race(city, 'easy', 169, 'parallax')).toBe(true);
    const { race, trial } = records.of(city);
    expect([race.easy?.time, race.easy?.glider, race.medium, race.hard?.time, trial.length]).toEqual([169, 'parallax', undefined, 160, 0]);
  });

  it('beginnt mit dem Geist, wenn er zur Strecke passt', () => {
    const run = { time: 48.2, glider: 'undertow', length: trackOf(city).length, data: new Float32Array(12 * 40) };
    saveRun(city.id, run);
    saveRun(desert.id, { ...run, length: trackOf(desert).length + 90 });
    const records = new Records();
    expect(records.of(city).trial).toEqual([{ time: 48.2, glider: 'undertow', on: 0 }]);
    expect(records.of(desert).trial, 'die Strecke war damals eine andere').toEqual([]);
    expect(records.trial(city, 49, 'limelight'), 'er zählt mit').toBe(1);
  });

  it('gilt ohne Speicher wenigstens für diesen Besuch', () => {
    vi.stubGlobal('localStorage', shut);
    const records = new Records();
    records.trial(desert, 50, 'limelight');
    records.race(desert, 'medium', 170, 'limelight');
    expect(records.of(desert)).toMatchObject({ trial: [{ time: 50 }], race: { medium: { time: 170 } } });
  });

  it('zeigt bei vollem Speicher den neuen Stand und nicht den alten', () => {
    const records = new Records();
    records.trial(city, 50, 'limelight');
    records.race(city, 'easy', 170, 'limelight');
    vi.stubGlobal('localStorage', { ...open, setItem: shut.setItem });
    expect(records.trial(city, 49, 'longshot')).toBe(0);
    expect(records.of(city).trial.map((e) => e.time)).toEqual([49, 50]);
    expect([records.race(city, 'easy', 160, 'limelight'), records.race(city, 'easy', 165, 'limelight')]).toEqual([true, false]);
    vi.stubGlobal('localStorage', open);
    expect(records.trial(city, 51, 'limelight'), 'wird Platz frei, kommt alles nach').toBe(2);
    expect(new Records().of(city)).toMatchObject({ trial: [{ time: 49 }, { time: 50 }, { time: 51 }], race: { easy: { time: 160 } } });
  });

  it('zählt nur, wer angekommen ist', () => {
    const records = new Records();
    [50, 51, 52, 53, 54].forEach((t) => records.trial(city, t, 'limelight'));
    records.race(city, 'easy', 170, 'limelight');
    const before = records.of(city);
    expect([records.trial(city, 0, 'limelight'), records.race(city, 'easy', 0, 'limelight'), records.trial(city, NaN, 'limelight')]).toEqual([-1, false, -1]);
    expect(records.of(city)).toEqual(before);
  });

  it('überschreibt keine schnellere Runde aus einem anderen Tab', () => {
    saveBest(city.bestKey, 48);
    saveBest(city.bestKey, 49);
    expect(loadBest(city.bestKey)).toBe(48);
    saveBest(city.bestKey, 47.5);
    expect(loadBest(city.bestKey)).toBe(47.5);
  });

  it('liest nur, was es selbst geschrieben haben könnte', () => {
    for (const bad of [null, '', '{', '[]', '{"trial":3}', 'null']) expect(readBoard(bad)).toBeNull();
    const { trial, race } = readBoard(JSON.stringify({ trial: [entry(52), { time: 'schnell' }, entry(-3), entry(51), null], race: { easy: entry(170), hard: { time: 0 }, mond: entry(1) } }))!;
    expect(trial.map((e) => e.time)).toEqual([51, 52]);
    expect(race).toEqual({ easy: entry(170) });
    expect(readBoard(JSON.stringify({ trial: Array.from({ length: 9 }, (_, i) => entry(60 - i)), race: {} }))!.trial).toHaveLength(KEPT);
  });

  it('nennt Gleiter beim Namen und Tage wie in der Sprache', () => {
    expect([gliderOf('limelight'), gliderOf('gibtsnicht')]).toEqual(['Limelight', '']);
    const day = (locale: string) => new Date(2026, 11, 27).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
    expect([day(texts.locale), day(DE.locale)]).toEqual(['27 Dec 2026', '27. Dez. 2026']);
  });
});
