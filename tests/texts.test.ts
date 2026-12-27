import { afterEach, describe, expect, it } from 'vitest';
import { formatTime, fixed } from '../src/game/words';
import { gapLine } from '../src/game/table';
import { DE } from '../src/texts/de';
import { EN, ordinal } from '../src/texts/en';
import { lookUp, native, speak, texts } from '../src/texts';
import { VEHICLES } from '../src/vehicles';
import page from '../index.html?raw';

/** Alle Texte mit ihrem Platz. Die mit Lücken bekommen etwas eingesetzt. */
function all(list: object, path = ''): [string, string][] {
  return Object.entries(list).flatMap(([key, v]: [string, unknown]) => {
    const at = path + key;
    if (typeof v === 'string') return [[at, v]] as [string, string][];
    if (typeof v === 'function') return [2, 3].map((n): [string, string] => [`${at}(${n})`, String((v as (...a: unknown[]) => string)(n, n, n))]);
    return typeof v === 'object' ? all(v!, `${at}.`) : [];
  });
}
/** Heißt in beiden Sprachen gleich. */
const SAME = /^(modes\.cup|settings\.auto|help\.(shift|drift|boost|pause)|hud\.unit|cup\.champion|pads\.(start|boost|drift|pause)|pause\.)/;

afterEach(() => { speak('en'); });

describe('Texte', () => {
  it('gibt es auf Deutsch alle, und keiner ist aus Versehen englisch geblieben', () => {
    const [english, german] = [all(EN), all(DE)];
    expect(german.map(([at]) => at)).toEqual(english.map(([at]) => at));
    const left = german.filter(([at, text], i) => text === english[i]![1] && !SAME.test(at));
    expect(left).toEqual([]);
    for (const [at, text] of [...english, ...german]) expect(text.trim() === text && !/undefined|NaN|[—–;]|\s\s/.test(text), `${at}: ${text}`).toBe(true);
  });

  it('stehen in der Seite so, wie die Liste sie nennt', () => {
    const marked = [...page.matchAll(/data-text="([^"]+)"[^>]*>([^<]*)</g)].map((m) => [m[1]!, m[2]!]);
    const labels = [...page.matchAll(/aria-label="([^"]+)"( data-label="([^"]+)")?/g)].map((m) => [m[3], m[1]!]);
    expect(marked.length).toBeGreaterThan(8);
    for (const [path, text] of [...marked, ...labels]) expect(lookUp(path!, EN), path).toBe(text);
  });

  it('jeder Gleiter hat einen eigenen Satz', () => {
    for (const { traits } of [EN, DE]) expect(new Set(VEHICLES.map(({ id }) => traits[id])).size).toBe(VEHICLES.length);
  });

  it('die Sprache kommt vom Browser, die erste, die es gibt', () => {
    expect([native(['de-AT', 'en']), native(['fr', 'de']), native(['fr-FR']), native([]), native(['en-GB', 'de'])]).toEqual(['de', 'de', 'en', 'en', 'en']);
  });

  it('nach dem Wechsel gilt sie überall, auch für Zahlen', () => {
    expect([formatTime(41.5394), formatTime(0), formatTime(0, true), fixed(0.25, 2)]).toEqual(['0:41.539', '–:––.–––', '0:00.000', '0.25']);
    expect([speak('de'), speak('de')]).toEqual([true, false]);
    expect(texts).toBe(DE);
    expect([formatTime(41.5394), formatTime(0), fixed(0.25, 2)]).toEqual(['0:41,539', '–:––,–––', '0,25']);
    const row = (who: number, points: number) => ({ who, points, place: 1, best: 2, gained: 0, climbed: 0 });
    expect([gapLine([row(-1, 30), row(0, 26)]), gapLine([row(0, 30), row(-1, 29)])]).toEqual(['4 Punkte vor Vesper', '1 Punkt hinter Vesper']);
  });

  it('Plätze auf Englisch: 1st, 2nd, 3rd, 4th, 11th', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 20, 21].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '20th', '21st']);
  });
});
