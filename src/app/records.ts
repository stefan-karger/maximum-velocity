import { LEVELS, type LevelName } from '../game/drivers';
import { playable, type Run } from '../sim/ghost';
import type { Track } from '../track/track';
import { trackOf, type World } from '../worlds';
import { loadBoard, loadRun, saveBoard } from './storage';

/** Eine gemerkte Zeit in Sekunden, der Kurzname des Gleiters und der Tag in ms seit 1970. 0 = gefahren, bevor es Listen gab. */
export interface Entry { time: number; glider: string; on: number }
/** Die Bestzeiten einer Strecke: die schnellsten im Zeitfahren, die beste zuerst, und je Klasse das schnellste Rennen, auch aus dem Cup. */
export interface Board { trial: readonly Entry[]; race: Partial<Record<LevelName, Entry>> }

/** So viele Zeiten merkt sich eine Strecke. */
export const KEPT = 5;

const isEntry = (e: unknown): e is Entry => {
  const { time, glider, on } = Object(e) as Partial<Entry>;
  return typeof time === 'number' && time > 0 && Number.isFinite(time) && typeof glider === 'string' && typeof on === 'number';
};

/** Liest, was gespeichert war. Null, wenn dort nichts Brauchbares steht. */
export function readBoard(text: string | null): Board | null {
  try {
    const { trial, race } = JSON.parse(text ?? '') as { trial: unknown; race: unknown };
    if (!Array.isArray(trial)) return null;
    const levels = Object.keys(LEVELS) as LevelName[];
    return {
      trial: trial.filter(isEntry).sort((a, b) => a.time - b.time).slice(0, KEPT),
      race: Object.fromEntries(levels.map((l) => [l, Object(race)[l]]).filter(([, e]) => isEntry(e))),
    };
  } catch {
    return null;
  }
}

/** Reiht eine Zeit ein. Bei gleicher Zeit bleibt die ältere vorn. */
export function rank(list: readonly Entry[], entry: Entry): { list: Entry[]; at: number } {
  const ahead = list.filter((e) => e.time <= entry.time).length;
  return { list: [...list.slice(0, ahead), entry, ...list.slice(ahead)].slice(0, KEPT), at: ahead < KEPT ? ahead : -1 };
}

/** Die gespeicherte Fahrt des Geists, wenn sie zu dieser Strecke passt. */
export function ghostRun(world: string, track: Track): Run | null {
  const run = loadRun(world);
  return run && playable(run) && Math.abs(run.length - track.length) < 0.5 ? run : null;
}

/** Die Bestzeiten aller Strecken, nur auf diesem Gerät. */
export class Records {
  /** Was der Browser nicht speichern wollte, weil er gesperrt oder voll ist. Es gilt wenigstens für diesen Besuch. */
  private readonly boards = new Map<string, Board>();

  of(world: World): Board {
    return this.boards.get(world.id) ?? readBoard(loadBoard(world.bestKey)) ?? this.begin(world);
  }

  /** Die Liste beginnt mit dem Geist: Wer schon gefahren ist, soll sich nicht noch einmal beweisen müssen. */
  private begin(world: World): Board {
    const run = ghostRun(world.id, trackOf(world));
    return { trial: run ? [{ time: run.time, glider: run.glider, on: 0 }] : [], race: {} };
  }

  /** Zeitfahren. Ergebnis: an welcher Stelle der Liste sie jetzt steht, -1 = dafür war sie zu langsam. */
  trial(world: World, time: number, glider: string): number {
    const board = this.of(world);
    const { list, at } = rank(board.trial, { time, glider, on: Date.now() });
    if (at >= 0) this.keep(world, { ...board, trial: list });
    return at;
  }

  /** Rennen. Ergebnis: ob damit eine ältere Bestzeit dieser Klasse fällt. */
  race(world: World, level: LevelName, time: number, glider: string): boolean {
    const board = this.of(world);
    const before = board.race[level];
    if (before && before.time <= time) return false;
    this.keep(world, { ...board, race: { ...board.race, [level]: { time, glider, on: Date.now() } } });
    return before !== undefined;
  }

  private keep(world: World, board: Board): void {
    if (saveBoard(world.bestKey, board)) this.boards.delete(world.id);
    else this.boards.set(world.id, board);
  }
}
