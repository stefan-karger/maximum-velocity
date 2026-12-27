import { CHOICE, type Settings } from '../app/settings';
import type { Presses } from './input';
import type { Panel } from './panel';

interface Row {
  key: keyof Settings;
  name: string;
  /** Je Möglichkeit ein Wort und was es bedeutet. Ohne `words` ist es ein Regler mit Schritten. */
  words?: readonly string[];
  notes: readonly string[];
}
const SWITCH = ['Off', 'On'] as const;
const ROWS: readonly Row[] = [
  { key: 'detail', name: 'Graphics', words: ['Low', 'Medium', 'High', 'Auto'], notes: ['A quarter of the pixels, runs cool and quiet', 'Half the pixels, a little softer', 'Every pixel, needs a strong graphics card', 'As sharp as your machine can keep smooth'] },
  { key: 'music', name: 'Music', notes: ['The songs of each track'] },
  { key: 'sounds', name: 'Sounds', notes: ['Engines, wind, impacts and the announcer'] },
  { key: 'voice', name: 'Announcer', words: SWITCH, notes: ['Nobody comments on your race', 'Calls the start, the laps and your place'] },
  { key: 'blur', name: 'Motion blur', words: SWITCH, notes: ['The edges of the picture stay sharp', 'The edges of the picture streak at high speed'] },
  { key: 'mirror', name: 'Rear mirror', words: SWITCH, notes: ['No view behind you', 'Shows who is right behind you'] },
];
/** Davon hört man nichts, solange der Ton aus ist. */
const HEARD: readonly (keyof Settings)[] = ['music', 'sounds', 'voice'];
const ARROW = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-4 -8L4 0L-4 8" /></svg>';

/** Der Bildschirm für die Einstellungen. Hoch und runter wechselt die Zeile, links und rechts den Wert. Er liegt über den Karten oder über der Pause. */
export class Dials {
  on = false;
  private readonly panel: Panel;
  private readonly settings: Settings;
  private readonly muted: () => boolean;
  private readonly changed: () => void;
  private readonly box: HTMLElement;
  private at = 0;
  /** Angetippt oder angeklickt seit dem letzten Bild: eine Zeile, und welcher Wert es sein soll. */
  private tapped: { row: number; to: number | null } | null = null;

  /** `changed` läuft nach jeder Änderung, `muted` sagt, ob der Ton gerade aus ist. */
  constructor(root: HTMLElement, panel: Panel, settings: Settings, muted: () => boolean, changed: () => void) {
    this.panel = panel;
    this.settings = settings;
    this.muted = muted;
    this.changed = changed;
    this.box = root.querySelector<HTMLElement>('#panel')!;
    this.box.addEventListener('pointerup', (e) => { if (this.on && e.button === 0) this.tap(e); });
  }

  open(): void {
    this.on = true;
    this.at = 0;
    this.tapped = null;
    const rows = ROWS.map(({ name, words, key }) => `<div class="dial"><b>${name}</b><button class="less" tabindex="-1" aria-label="${name}: less">${ARROW}</button>${words ? '<span class="value"></span>' : `<span class="value meter">${'<i></i>'.repeat(CHOICE[key].length - 1)}</span>`}<button class="more" tabindex="-1" aria-label="${name}: more">${ARROW}</button></div>`);
    this.panel.show('settings', `<h2>Settings</h2><div class="dials">${rows.join('')}</div><p class="about"></p>`, [{ id: 'done', text: 'Done' }]);
    this.draw();
  }

  /** Einmal je Bild, solange `on`. True, wenn es geschlossen wurde. */
  update(dt: number, pressed: Presses): boolean {
    const { tapped, at } = this;
    this.tapped = null;
    const { step, rise, leave, back, settings } = pressed;
    if (leave || back || settings || this.panel.update(dt, pressed)) {
      this.on = false;
      this.panel.hide();
      return true;
    }
    if (tapped) this.at = tapped.row;
    else this.at = Math.max(0, Math.min(ROWS.length - 1, at + rise));
    const now = this.index(this.at);
    const to = tapped ? tapped.to : step ? now + step : null;
    if (to !== null) this.set(ROWS[this.at]!.key, to);
    if (this.at !== at || (to !== null && this.index(this.at) !== now)) this.changed();
    this.draw();
    return false;
  }

  private index(row: number): number {
    const { key } = ROWS[row]!;
    return (CHOICE[key] as readonly unknown[]).indexOf(this.settings[key]);
  }

  private set<K extends keyof Settings>(key: K, to: number): void {
    this.settings[key] = CHOICE[key][Math.max(0, Math.min(CHOICE[key].length - 1, to))]!;
  }

  private tap(e: PointerEvent): void {
    const target = e.target as Element;
    const line = target.closest('.dial');
    if (!line) return;
    const row = [...line.parentElement!.children].indexOf(line);
    const now = this.index(row);
    const value = target.closest<HTMLElement>('.value');
    let to: number | null = null;
    if (target.closest('.less')) to = now - 1;
    else if (target.closest('.more')) to = now + 1;
    else if (value?.classList.contains('meter')) {
      // Dorthin, wo der Finger ist. Ganz links ist es still
      const { left, width } = value.getBoundingClientRect();
      const { key } = ROWS[row]!;
      to = Math.ceil(((e.clientX - left) / width) * (CHOICE[key].length - 1) - 0.3);
    } else if (value) to = (now + 1) % CHOICE[ROWS[row]!.key].length;
    this.tapped = { row, to };
  }

  private draw(): void {
    [...this.box.querySelectorAll('.dial')].forEach((line, i) => {
      const now = this.index(i);
      const { words, key } = ROWS[i]!;
      line.classList.toggle('on', i === this.at);
      line.querySelector('.less')!.classList.toggle('end', now === 0);
      line.querySelector('.more')!.classList.toggle('end', now === CHOICE[key].length - 1);
      const value = line.querySelector('.value')!;
      if (words) value.textContent = words[now]!;
      else [...value.children].forEach((bar, k) => bar.classList.toggle('lit', k < now));
    });
    const { key, notes } = ROWS[this.at]!;
    this.box.querySelector('.about')!.textContent = this.muted() && HEARD.includes(key) ? 'Sound is off right now' : notes[Math.min(notes.length - 1, this.index(this.at))]!;
  }
}
