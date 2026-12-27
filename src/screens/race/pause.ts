import type { Game } from '../../app/game';
import type { Presses } from '../../game/input';
import { texts } from '../../texts';

/** Vor dem Weiterfahren wird heruntergezählt: so viele Schritte, jeder so viele Sekunden. */
const COUNT = { steps: 3, each: 0.45 } as const;

/** Die Fahrt steht still, mit Bild und Ton. */
export class Pause {
  /** Angehalten, oder es wird gerade heruntergezählt. */
  on = false;
  private readonly game: Game;
  /** Was unter „Paused“ steht und wie das Verlassen heißt. Die Sprache kann dort wechseln, darum erst beim Zeigen gefragt. */
  private where = (): string => '';
  private leaving = (): string => '';
  /** Läuft das Rennen schon? Vor Grün gibt es noch die Ampel. */
  private rolling = false;
  /** Bis es weitergeht, in Sekunden. 0 = es ist noch nichts gewählt. */
  private left = 0;

  constructor(game: Game) {
    this.game = game;
  }

  /** Es wird heruntergezählt, das Bild ist wieder klar zu sehen. */
  get counting(): boolean {
    return this.left > 0;
  }

  open(where: () => string, leaving: () => string, rolling: boolean): void {
    Object.assign(this, { where, leaving, rolling });
    this.show();
  }

  /** Auch mitten im Herunterzählen. `at`: das Wort, das zuerst an der Reihe ist. */
  show(at = 0): void {
    const { audio, panel } = this.game;
    this.on = true;
    this.left = 0;
    audio.hold(true);
    const { title, resume, short, restart, settings } = texts.pause;
    panel.show('pause', `<h2>${title}</h2><p>${this.where()}</p>`, [{ id: 'resume', text: resume, short }, { id: 'restart', text: restart }, { id: 'settings', text: settings }, { id: 'leave', text: this.leaving() }], 0, at);
  }

  /** Einmal je Bild, solange `on`. Nennt, was statt der Weiterfahrt gewählt wurde. */
  update(dt: number, pressed: Presses): 'restart' | 'leave' | null {
    const { panel, pads, audio, dials } = this.game;
    const { leave, back, pause, reset, settings } = pressed;
    if (dials.on) {
      if (dials.update(dt, pressed)) this.adjusted();
      return null;
    }
    if (this.left > 0) {
      if (leave || back || pause) this.show();
      else this.count(dt);
      return null;
    }
    const choice = reset ? 'restart' : settings ? 'settings' : leave || back ? 'resume' : panel.update(dt, pressed);
    if (!choice) return null;
    if (choice === 'resume' && this.rolling) {
      audio.hold(false);
      pads.stand = 'run';
      pads.update();
      this.left = COUNT.steps * COUNT.each + dt;
      this.count(dt);
      return null;
    }
    if (choice === 'settings') {
      // Wer die Lautstärke ändert, soll sie hören: Die Musik geht weiter, von der Fahrt ist nichts zu hören
      audio.hush();
      audio.idle();
      audio.hold(false);
      dials.open();
      return null;
    }
    if (choice === 'leave') return 'leave'; // erst geht die Blende zu, solange bleibt es still
    this.close();
    return choice === 'resume' ? null : 'restart';
  }

  /** Zurück aus den Einstellungen. */
  private adjusted(): void {
    this.game.tuning.again();
    this.show(2);
  }

  private count(dt: number): void {
    const before = Math.ceil(this.left / COUNT.each);
    this.left -= dt;
    if (this.left <= 0) {
      this.close();
      return;
    }
    const now = Math.ceil(this.left / COUNT.each);
    if (now === before) return;
    this.game.panel.show('count', `<b>${now}</b>`);
    this.game.audio.play('lamp', 0.7);
  }

  close(): void {
    if (!this.on) return;
    this.on = false;
    this.left = 0;
    this.game.audio.hold(false);
    this.game.panel.hide();
  }
}
