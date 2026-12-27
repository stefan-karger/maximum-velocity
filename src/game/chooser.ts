import { texts } from '../texts';
import { ratings, type Vehicle } from '../vehicles';
import { trackOf, type World } from '../worlds';
import { Outline } from './minimap';
import { trace, type Visor } from './visor';

const SVG = 'http://www.w3.org/2000/svg';

/**
 * Lage in rem: Grundlinien von Name und Ort von der Bildmitte aus, Abstand der Pfeile, Größe der Karte und ihr Abstand vom rechten und unteren Rand.
 * Hochkant zählen Name und Ort von oben, und die Karte liegt links neben der großen Taste. So bleibt das Bild in der Mitte frei.
 */
const PLACE = {
  wide: { name: -13.5, where: -9.2, arrows: 43, map: { size: 19, room: 24, right: 5.6, bottom: 5.6 } },
  flat: { name: -9.8, where: -6.1, arrows: 38, map: { size: 14, room: 18, right: 4.6, bottom: 4.6 } },
  tall: { name: 18.4, where: 22, arrows: 21.8, map: { size: 17, room: 24, right: 0, bottom: 5 } },
} as const;

/** Tasten für die Auswahl. Am Touchscreen tippt man auf die Pfeile und auf die große Taste. */
const KEYS = { keys: ['A D', 'Enter'], pad: ['Stick', 'A'] } as const;

/** Links unten, hochkant: Abstand der Karte und der Balken vom linken Rand, und so viel höher liegen beide, wo unten in der Mitte die Tasten stehen. */
const LEFT = { map: 4.6, bars: 15.9, keys: 9 } as const;

/** Balken eines Gleiters: Schritte je Balken, ihre Breite und Höhe, Abstand der Zeilen, alles in rem. */
const RATES = { steps: 10, gap: 0.3, slant: 0.45, step: { wide: 1.45, flat: 1.45, tall: 1.7 }, height: { wide: 0.95, flat: 0.95, tall: 1.15 }, row: { wide: 2.7, flat: 2.7, tall: 3.2 } } as const;

/** Eine Taste mit Beschriftung darunter, Mitte bei x, Grundlinie der Kappe bei y. */
export function cap(into: Element, visor: Visor, key: string, what: string, x: number, y: number): void {
  const { rem } = visor;
  const make = (tag: string, at: Record<string, number>, text = '', cls = ''): void => {
    const e = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(at)) e.setAttribute(k, v.toFixed(1));
    if (cls) e.setAttribute('class', cls);
    e.textContent = text;
    into.append(e);
  };
  const caps = key.split(' ');
  caps.forEach((one, j) => {
    const width = Math.max(2.5, one.length * 0.8 + 1.4) * rem;
    const cx = x + (j - (caps.length - 1) / 2) * 2.9 * rem;
    make('rect', { x: cx - width / 2, y: y - 1.75 * rem, width, height: 2.5 * rem, rx: 0.35 * rem }, '', 'key');
    make('text', { x: cx, y }, one);
  });
  make('text', { x, y: y + 2.8 * rem }, what);
}

/** Auswahl der Strecke und des Gleiters: Name, bei Strecken darunter der Ort, in der unteren Ecke die Karte oder die Balken. */
export class Chooser {
  private readonly title: SVGSVGElement;
  private readonly plan: SVGSVGElement;
  private readonly keys: SVGSVGElement;
  private readonly visor: Visor;
  private readonly rates: SVGSVGElement;
  private shown: World | Vehicle | null = null;
  private outline: Outline | null = null;

  constructor(root: HTMLElement, visor: Visor) {
    this.title = root.querySelector<SVGSVGElement>('.title')!;
    this.plan = root.querySelector<SVGSVGElement>('.plan')!;
    this.keys = root.querySelector<SVGSVGElement>('.pickkeys')!;
    this.rates = root.querySelector<SVGSVGElement>('.rates')!;
    this.visor = visor;
  }

  show(it: World | Vehicle): void {
    if (it === this.shown) return;
    this.shown = it;
    const world = 'layout' in it ? it : null;
    if (world) this.outline = new Outline(trackOf(world));
    for (const [svg, on] of [[this.plan, world], [this.rates, !world]] as const) svg.toggleAttribute('hidden', !on);
    this.title.querySelector('.name')!.textContent = 'layout' in it ? it.layout.name : it.name;
    this.label();
    this.draw();
  }

  /** Nach jeder Änderung der Bühne. */
  layout(): void {
    const { visor, title, keys } = this;
    const { rem, stage } = visor;
    const at = PLACE[stage.layout];
    const mid = stage.layout === 'tall' ? stage.inset.top - visor.height / 2 : (stage.inset.top - stage.inset.bottom) / 2;
    const set = (e: Element, values: Record<string, number>): void => { for (const [k, v] of Object.entries(values)) e.setAttribute(k, v.toFixed(1)); };
    set(title.querySelector('ellipse')!, { cx: 0, cy: mid + (at.name + 0.6) * rem, rx: (at.arrows + 6) * rem, ry: 11 * rem });
    set(title.querySelector('.name')!, { x: 0, y: mid + at.name * rem });
    set(title.querySelector('.where')!, { x: 0, y: mid + at.where * rem });
    // Zwei offene Winkel auf halber Höhe der Schrift
    const y = mid + (at.name - 2.1) * rem;
    const tip = (side: number): string => trace([[side * at.arrows * rem, y - 2 * rem], [side * (at.arrows + 1.8) * rem, y], [side * at.arrows * rem, y + 2 * rem]]);
    for (const p of title.querySelectorAll('.turn')) p.setAttribute('d', tip(-1) + tip(1));
    set(keys.querySelector('ellipse')!, { cx: 0, cy: visor.y(true, 6.8), rx: stage.device === 'touch' ? 0 : 16 * rem, ry: 5 * rem });
    this.label();
    this.draw();
  }

  /** Der Ort unter dem Namen einer Strecke und die Tasten unten in der Mitte. Gleiter beschreiben sich mit ihren Balken. */
  private label(): void {
    const { visor, keys, shown, title } = this;
    const { device } = visor.stage;
    const { pick } = texts;
    const row = keys.querySelector('g')!;
    row.textContent = '';
    if (!shown) return;
    const track = 'layout' in shown;
    title.ariaLabel = track ? pick.track : pick.glider;
    title.querySelector('.where')!.textContent = track ? shown.place : '';
    if (device === 'touch') return;
    const say = track ? [pick.track, pick.next] : [pick.glider, pick.race];
    KEYS[device].forEach((key, i) => cap(row, visor, key, say[i]!, (i - 0.5) * 11 * visor.rem, visor.y(true, 7.6)));
  }

  private draw(): void {
    const { outline, shown, visor } = this;
    if (!shown) return;
    if (!('layout' in shown)) {
      this.bars(shown);
      return;
    }
    if (!outline) return;
    const { layout } = visor.stage;
    const { map } = PLACE[layout];
    const k = Math.min(map.size / outline.span, map.room / outline.wide) * visor.rem;
    outline.put(this.plan, visor, layout === 'tall' ? visor.x(false, LEFT.map) : visor.x(true, map.right) - outline.wide * k, visor.y(true, map.bottom + this.lift), k);
  }

  /** So viel höher liegt die untere Ecke, in rem. */
  private get lift(): number {
    const { layout, device } = this.visor.stage;
    return layout === 'tall' && device !== 'touch' ? LEFT.keys : 0;
  }

  /** Vier Balken aus schrägen Schritten wie an der Energie, davor, wofür sie stehen. */
  private bars({ handling }: Vehicle): void {
    const { visor, rates } = this;
    const { rem, stage: { layout } } = visor;
    const { map } = PLACE[layout];
    const { steps, gap, slant, step: { [layout]: step }, height: { [layout]: height } } = RATES;
    const list = ratings(handling);
    const x0 = layout === 'tall' ? visor.x(false, LEFT.bars) : visor.x(true, map.right) - (steps * step + slant) * rem;
    const cell = (i: number, n: number, y: number, pad = 0): string => {
      const [a, b] = [x0 + (i * step - pad) * rem, x0 + ((i + n) * step - gap + pad) * rem];
      const [low, high] = [y + pad * rem, y - (height + pad) * rem];
      return `${trace([visor.bend(a, low), visor.bend(a + slant * rem, high), visor.bend(b + slant * rem, high), visor.bend(b, low)])}Z`;
    };
    const paths = { bed: '', empty: '', full: '' };
    const words = list.map(([name, share], j) => {
      const y = visor.y(true, map.bottom + this.lift + (list.length - 1 - j) * RATES.row[layout]);
      const lit = Math.max(1, Math.round(share * steps));
      paths.bed += cell(0, steps, y, 0.32);
      for (let i = 0; i < steps; i++) paths[i < lit ? 'full' : 'empty'] += cell(i, 1, y);
      const text = document.createElementNS(SVG, 'text');
      const [x, base] = visor.bend(x0 - 1.1 * rem, y - 0.02 * rem);
      text.setAttribute('x', x.toFixed(1));
      text.setAttribute('y', base.toFixed(1));
      text.textContent = texts.pick[name];
      return text;
    });
    // Hochkant liegen die Worte über der hellen Kante der Bahn, dahinter wird es dunkler
    const [w, h] = layout === 'tall' ? [26, 12] : [0, 0];
    for (const [k, v] of Object.entries({ cx: x0 + 3 * rem, cy: visor.y(true, map.bottom + this.lift + 1.5 * RATES.row[layout]), rx: w * rem, ry: h * rem })) rates.querySelector('ellipse')!.setAttribute(k, v.toFixed(1));
    for (const [name, d] of Object.entries(paths)) rates.querySelector(`.${name}`)!.setAttribute('d', d);
    rates.querySelector('g')!.replaceChildren(...words);
  }
}
