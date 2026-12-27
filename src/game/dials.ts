import { CHOICE, type Settings } from '../app/settings';
import { LANGUAGES, texts, type Language } from '../texts';
import type { Presses } from './input';
import type { Panel } from './panel';

interface Row {
  key: keyof Settings;
  name: string;
  /** Je Möglichkeit ein Wort und was es bedeutet. Ohne `words` ist es ein Regler mit Schritten. */
  words?: readonly string[];
  notes: readonly string[];
}
/** So heißen die Sprachen bei denen, die sie sprechen. */
const TONGUES: Record<Language, string> = { en: 'English', de: 'Deutsch' };
function rows(): readonly Row[] {
  const s = texts.settings;
  const words = [s.off, s.on];
  return [
    { key: 'language', name: s.language, words: (Object.keys(LANGUAGES) as Language[]).map((l) => TONGUES[l]), notes: [s.languageNote] },
    { key: 'detail', name: s.detail, words: [s.low, s.medium, s.high, s.auto], notes: [s.lowNote, s.mediumNote, s.highNote, s.autoNote] },
    { key: 'cel', name: s.cel, words, notes: [s.celOff, s.celOn] },
    { key: 'blur', name: s.blur, words, notes: [s.blurOff, s.blurOn] },
    { key: 'mirror', name: s.mirror, words, notes: [s.mirrorOff, s.mirrorOn] },
    { key: 'music', name: s.music, notes: [s.musicNote] },
    { key: 'sounds', name: s.sounds, notes: [s.soundsNote] },
    { key: 'voice', name: s.voice, words, notes: [s.voiceOff, s.voiceOn] },
  ];
}
/** Wer daran dreht, will etwas hören: Ist der Ton aus, geht er damit an. */
const HEARD: readonly (keyof Settings)[] = ['music', 'sounds'];
/** Bleibt eine Taste gedrückt, läuft ein Regler nach so vielen Sekunden weiter, danach alle so viele. */
const REPEAT = { after: 0.36, each: 0.07 } as const;
const ARROW = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-4 -8L4 0L-4 8" /></svg>';

/**
 * Der Bildschirm für die Einstellungen. Hoch und runter wechselt die Zeile, links und rechts den Wert. Worte gehen im Kreis, Regler
 * haben zwei Enden. Er liegt über den Karten oder über der Pause.
 */
export class Dials {
  on = false;
  private readonly panel: Panel;
  private readonly settings: Settings;
  private readonly muted: () => boolean;
  private readonly changed: (louder: boolean) => void;
  private readonly onMove: () => void;
  private readonly box: HTMLElement;
  private rows: readonly Row[] = [];
  private at = 0;
  /** Angetippt oder angeklickt seit dem letzten Bild: eine Zeile, und welcher Wert es sein soll. */
  private tapped: { row: number; to: number | null } | null = null;
  /** An diesem Regler zieht gerade ein Finger oder die Maus. */
  private pulled: { row: number; meter: Element } | null = null;
  /** So lange noch, bis eine gehaltene Taste weiterzählt, in Sekunden. */
  private wait = 0;

  /** `changed` läuft nach jeder Änderung, mit `louder`, wenn dabei der Ton angehen soll, `onMove`, wenn nur eine andere Zeile an der Reihe ist. `muted` sagt, ob der Ton gerade aus ist. */
  constructor(root: HTMLElement, panel: Panel, settings: Settings, muted: () => boolean, changed: (louder: boolean) => void, onMove: () => void) {
    this.panel = panel;
    this.settings = settings;
    this.muted = muted;
    this.changed = changed;
    this.onMove = onMove;
    this.box = root.querySelector<HTMLElement>('#panel')!;
    this.box.addEventListener('pointerdown', (e) => { if (this.on && e.button === 0) this.grab(e); });
    this.box.addEventListener('pointermove', (e) => { if (this.pulled) this.pull(e); });
    this.box.addEventListener('pointerup', (e) => { if (this.on && e.button === 0 && !this.pulled) this.tap(e); });
    for (const end of ['pointerup', 'pointercancel', 'blur'] as const) window.addEventListener(end, () => { this.pulled = null; });
  }

  open(): void {
    this.on = true;
    this.at = 0;
    this.write();
  }

  /** Alle Zeilen in der Sprache, die gerade gilt. */
  private write(): void {
    const { title, done, less, more } = texts.settings;
    this.tapped = this.pulled = null;
    this.rows = rows();
    const lines = this.rows.map(({ name, words, key }) => `<div class="dial"><b>${name}</b><button class="less" tabindex="-1" aria-label="${name}: ${less}">${ARROW}</button>${words ? '<span class="value"></span>' : `<span class="value meter">${'<i></i>'.repeat(CHOICE[key].length - 1)}</span>`}<button class="more" tabindex="-1" aria-label="${name}: ${more}">${ARROW}</button></div>`);
    this.panel.show('settings', `<h2>${title}</h2><div class="dials">${lines.join('')}</div><p class="about"></p>`, [{ id: 'done', text: done }]);
    this.draw();
  }

  /** Einmal je Bild, solange `on`. True, wenn es geschlossen wurde. */
  update(dt: number, pressed: Presses): boolean {
    const { tapped, at, rows } = this;
    this.tapped = null;
    const { step, hold, rise, leave, back, settings } = pressed;
    if (leave || back || settings || this.panel.update(dt, pressed)) {
      this.on = false;
      this.panel.hide();
      return true;
    }
    if (tapped) this.at = tapped.row;
    else this.at = Math.max(0, Math.min(rows.length - 1, at + rise));
    const now = this.index(this.at);
    const { key, words } = rows[this.at]!;
    // Nur Regler laufen weiter, bei Worten zählt jeder Druck einmal
    this.wait = step || rise || !hold ? REPEAT.after : this.wait - dt;
    const more = hold !== 0 && !words && this.wait <= 0;
    if (more) this.wait = REPEAT.each;
    const by = step || (more ? hold : 0);
    const to = tapped ? tapped.to : by ? this.turn(this.at, by) : null;
    if (to !== null) this.set(key, to);
    const turned = this.index(this.at) !== now;
    const louder = to !== null && this.muted() && HEARD.includes(key);
    if (turned || louder) this.changed(louder);
    else if (this.at !== at) this.onMove();
    if (turned && key === 'language') this.write();
    else this.draw();
    return false;
  }

  private index(row: number): number {
    const { key } = this.rows[row]!;
    return (CHOICE[key] as readonly unknown[]).indexOf(this.settings[key]);
  }

  /** Der Wert daneben. */
  private turn(row: number, by: number): number {
    const { key, words } = this.rows[row]!;
    const count = CHOICE[key].length;
    const to = this.index(row) + by;
    return words ? (to + count) % count : to;
  }

  private set<K extends keyof Settings>(key: K, to: number): void {
    this.settings[key] = CHOICE[key][Math.max(0, Math.min(CHOICE[key].length - 1, to))]!;
  }

  /** Die Zeile unter dem Finger, -1 daneben. */
  private line({ target }: PointerEvent): number {
    return [...this.box.querySelectorAll('.dial')].indexOf((target as Element).closest('.dial')!);
  }

  private grab(e: PointerEvent): void {
    const meter = (e.target as Element).closest('.meter');
    if (!meter) return;
    this.pulled = { row: this.line(e), meter };
    this.pull(e);
  }

  /** Dorthin, wo der Finger ist. Ganz links ist es still. */
  private pull({ clientX }: PointerEvent): void {
    const { row, meter } = this.pulled!;
    const { left, width } = meter.getBoundingClientRect();
    this.tapped = { row, to: Math.ceil(((clientX - left) / width) * (CHOICE[this.rows[row]!.key].length - 1) - 0.3) };
  }

  private tap(e: PointerEvent): void {
    const row = this.line(e);
    if (row < 0) return;
    const target = e.target as Element;
    const by = target.closest('.less') ? -1 : target.closest('.more, .value') ? 1 : 0;
    this.tapped = { row, to: by ? this.turn(row, by) : null };
  }

  private draw(): void {
    [...this.box.querySelectorAll('.dial')].forEach((line, i) => {
      const now = this.index(i);
      const { words, key } = this.rows[i]!;
      line.classList.toggle('on', i === this.at);
      line.querySelector('.less')!.classList.toggle('end', !words && now === 0);
      line.querySelector('.more')!.classList.toggle('end', !words && now === CHOICE[key].length - 1);
      const value = line.querySelector('.value')!;
      if (words) value.textContent = words[now]!;
      else [...value.children].forEach((bar, k) => bar.classList.toggle('lit', k < now));
    });
    const { key, notes } = this.rows[this.at]!;
    this.box.querySelector('.about')!.textContent = this.muted() && HEARD.includes(key) ? texts.settings.silent : notes[Math.min(notes.length - 1, this.index(this.at))]!;
  }
}
