import { KEPT, type Entry, type Records } from '../app/records';
import { loadBest } from '../app/storage';
import { texts } from '../texts';
import { gliderOf } from '../vehicles';
import { trackOf, WORLDS, type World } from '../worlds';
import { LEVELS, type LevelName } from './drivers';
import type { Presses } from './input';
import { Outline } from './minimap';
import type { Panel } from './panel';
import { trace } from './visor';
import { formatTime } from './words';

const ARROW = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-4 -8L4 0L-4 8" /></svg>';

/** Der Tag, wie man ihn in der Sprache schreibt. Leer, wenn er nicht bekannt ist. */
const day = (on: number): string => (on ? new Date(on).toLocaleDateString(texts.locale, { day: 'numeric', month: 'short', year: 'numeric' }) : '');

/** Grundriss der Strecke, so groß wie sein Platz. */
function plan(world: World): string {
  const { points, finish } = new Outline(trackOf(world));
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  const [wide, tall] = [Math.max(...xs) - x, Math.max(...ys) - y];
  const pad = 0.06 * Math.max(wide, tall);
  const line = `${trace(points)}Z`;
  return `<svg class="course" viewBox="${[x - pad, y - pad, wide + 2 * pad, tall + 2 * pad].map((n) => n.toFixed(1)).join(' ')}" aria-hidden="true"><path class="casing" d="${line}" /><path class="road" d="${line}" /><path class="finish" d="${trace(finish)}" /></svg>`;
}

/** Die Bestzeiten einer Strecke: links die Liste aus dem Zeitfahren, rechts das schnellste Rennen je Klasse und die schnellste Runde. */
function page(world: World, records: Records): string {
  const { times, levels, modes, result } = texts;
  const { trial, race } = records.of(world);
  // Bis 0.23.0 zählte die Runde nur je Tick, der Geist aber genauer: Dieselbe Runde soll nicht zweimal verschieden dastehen
  const lap = Math.min(loadBest(world.bestKey) || Infinity, trial[0]?.time ?? Infinity);
  const row = (e: Entry | undefined, i: number): string => `<p${e ? '' : ' class="none"'}><b>${i + 1}</b><span>${e ? gliderOf(e.glider) : ''}</span><em>${e ? day(e.on) : ''}</em><strong>${formatTime(e?.time ?? 0)}</strong></p>`;
  const line = (name: string, time: number, below = ''): string => `<p${time ? '' : ' class="none"'}><span>${name}</span><em>${below}</em><strong>${formatTime(time)}</strong></p>`;
  return `<div class="times"><small>${times.title}</small>
    <h2><button class="less" tabindex="-1" aria-label="${times.previous}">${ARROW}</button><span>${world.layout.name}</span><button class="more" tabindex="-1" aria-label="${times.next}">${ARROW}</button></h2>
    ${plan(world)}
    <section class="trial"><h3>${modes.time}</h3>${Array.from({ length: KEPT }, (_, i) => row(trial[i], i)).join('')}</section>
    <section><h3>${modes.race}</h3>${(Object.keys(LEVELS) as LevelName[]).map((l) => line(levels[l], race[l]?.time ?? 0, gliderOf(race[l]?.glider ?? ''))).join('')}${line(result.fastestLap, lap < Infinity ? lap : 0)}</section></div>`;
}

/** Der Bildschirm mit den Bestzeiten. Links und rechts blättert durch die Strecken, alles andere schließt ihn. Er liegt über den Karten. */
export class Times {
  on = false;
  private readonly panel: Panel;
  private readonly records: Records;
  private readonly onMove: () => void;
  private world: World = WORLDS[0]!;
  /** Auf einen Pfeil getippt oder geklickt seit dem letzten Bild. */
  private tapped: -1 | 0 | 1 = 0;

  /** `onMove` läuft, wenn eine andere Strecke an der Reihe ist. */
  constructor(root: HTMLElement, panel: Panel, records: Records, onMove: () => void) {
    this.panel = panel;
    this.records = records;
    this.onMove = onMove;
    root.querySelector<HTMLElement>('#panel')!.addEventListener('pointerup', (e) => {
      if (this.on && e.button === 0) this.tapped = (e.target as Element).closest('.less') ? -1 : (e.target as Element).closest('.more') ? 1 : 0;
    });
  }

  open(world: World): void {
    this.on = true;
    this.tapped = 0;
    this.turn(world);
  }

  /** Einmal je Bild, solange `on`. True, wenn es geschlossen wurde. */
  update(dt: number, pressed: Presses): boolean {
    const by = this.tapped || pressed.step || pressed.tap || 0;
    this.tapped = 0;
    if (pressed.leave || pressed.back || pressed.times || this.panel.update(dt, { ...pressed, step: 0, rise: 0 })) {
      this.on = false;
      this.panel.hide();
      return true;
    }
    if (!by) return false;
    this.turn(WORLDS[(WORLDS.indexOf(this.world) + by + WORLDS.length) % WORLDS.length]!);
    this.onMove();
    return false;
  }

  private turn(world: World): void {
    this.world = world;
    this.panel.show('times', page(world, this.records), [{ id: 'done', text: texts.settings.done }]);
  }
}
