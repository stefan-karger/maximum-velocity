import { dip } from './dip';
import type { Song } from './songs';
import type { Speaker } from './speaker';

/** So lange blendet ein Stück ins nächste über, in Sekunden. */
const FADE = 2.5;
/** Klappt das Laden nicht, ist so lange Ruhe, bevor eine Eingabe es wieder versucht. In Millisekunden. */
const PAUSE = 5000;
/** So laut bleibt sie, während jemand spricht. */
const UNDER = 0.62;

interface Playing {
  song: Song;
  source: AudioBufferSourceNode;
  /** Macht Platz für den Ansager. */
  under: GainNode;
  /** Der letzte Regler vor dem Ausgang, nur für das Ende. So springt nichts, auch wenn es noch beim Kommen schon wieder geht. */
  exit: GainNode;
}

/** Musik zur Fahrt. Sie wird erst mit dem ersten Start geladen, bis dahin ist das Spiel so schnell da wie ohne sie. */
export class Music {
  private readonly speaker: Speaker;
  private readonly lean: boolean;
  /** Was laufen soll, aus welcher Auswahl, und ob überhaupt schon etwas. */
  private song: Song | null = null;
  private songs: readonly Song[] = [];
  private wanted = false;
  /** Je Strecke das Stück, das zuletzt an der Reihe war. */
  private readonly last = new Map<readonly Song[], Song>();
  private playing: Playing | null = null;
  private loading = false;
  /** Was als Nächstes an der Reihe sein wird, und seine Datei, noch gepackt. */
  private coming: Song | null = null;
  private ahead: { song: Song; data: Promise<ArrayBuffer> } | null = null;
  private retryAt = 0;
  /** Lautstärke, die der Spieler eingestellt hat, und ihr Regler, sobald es einen Ausgang gibt. */
  private level = 1;
  private out: GainNode | null = null;

  /** Entpackt belegt jede Minute Musik 23 MB. Mit `lean` sind es nie zwei Stücke zugleich: Erst verklingt das alte, dann beginnt das neue. */
  constructor(speaker: Speaker, lean = false) {
    this.speaker = speaker;
    this.lean = lean;
    speaker.listen((context) => this.follow(context));
  }

  /** Die Stücke einer Strecke. Bei jedem Besuch ist das nächste an der Reihe. Gibt es nur eines und läuft es schon, läuft es weiter. */
  choose(songs: readonly Song[]): void {
    const song = this.turn(songs);
    if (song !== this.song) this.retryAt = 0; // an diesem ist noch nichts gescheitert
    this.songs = songs;
    this.song = song;
    if (this.wanted) this.start();
  }

  /** Zu diesen Stücken geht es bald. Das nächste davon lädt schon, damit es ohne Pause einsetzt. */
  announce(songs: readonly Song[]): void {
    this.coming = this.turn(songs);
    if (this.wanted) this.speaker.settle();
  }

  private turn(songs: readonly Song[]): Song {
    const last = this.last.get(songs);
    return songs[last ? (songs.indexOf(last) + 1) % songs.length : 0]!;
  }

  /** Ab jetzt soll sie laufen. Ist der Ton noch nicht offen, beginnt sie, sobald er es ist. */
  start(): void {
    this.wanted = true;
    if (this.song) this.last.set(this.songs, this.song); // vor dem ersten Start rückt nichts weiter
    this.speaker.settle();
  }

  /** 0 bis 1. Wer keine Musik will, muss sie auch nicht laden. */
  set volume(level: number) {
    this.level = level;
    this.out?.gain.setTargetAtTime(level, this.out.context.currentTime, 0.03);
    if (this.wanted) this.speaker.settle();
  }

  /** Läuft, was laufen soll? Wenn nicht, wird es geholt. */
  private follow(context: AudioContext): void {
    const { song, coming } = this;
    if (!this.wanted || !this.level || !song || this.loading) return;
    if (this.playing?.song !== song) {
      if (performance.now() >= this.retryAt) void this.change(context, song);
    } else if (coming && coming !== song && this.ahead?.song !== coming) {
      const ahead = this.ahead = { song: coming, data: load(coming) };
      // Dann eben erst, wenn es an der Reihe ist
      ahead.data.catch(() => { if (this.ahead === ahead) this.ahead = null; });
    }
  }

  private async change(context: AudioContext, song: Song): Promise<void> {
    this.loading = true;
    try {
      const { ahead } = this;
      const data = await (ahead?.song === song ? ahead.data : load(song));
      if (this.ahead?.song === song) this.ahead = null; // Entpacken verbraucht die Daten
      if (this.coming === song) this.coming = null;
      if (this.lean && song === this.song) await this.end(context);
      // Vor dem Entpacken noch einmal, denn erst das kostet Speicher
      const buffer = song === this.song && await context.decodeAudioData(data);
      if (buffer && song === this.song) this.begin(context, song, buffer);
    } catch {
      if (song === this.song) this.retryAt = performance.now() + PAUSE; // ohne Netz bleibt es, wie es ist
    }
    this.loading = false;
    this.speaker.settle(); // inzwischen kann schon wieder ein anderes an der Reihe sein
  }

  /** Läuft noch ein anderes, blenden die beiden über, sonst geht es gleich in voller Lautstärke los. */
  private begin(context: AudioContext, song: Song, buffer: AudioBuffer): void {
    const alone = !this.playing;
    void this.end(context);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = song.from;
    source.loopEnd = song.to;
    const volume = context.createGain();
    const under = context.createGain();
    const exit = context.createGain();
    if (alone) volume.gain.value = song.volume;
    else fade(volume.gain, 0, song.volume, context.currentTime);
    if (!this.out) {
      this.out = context.createGain();
      this.out.gain.value = this.level;
      this.out.connect(context.destination);
    }
    source.connect(volume).connect(under).connect(exit).connect(this.out);
    source.start();
    this.playing = { song, source, under, exit };
  }

  /** Wird in `after` Sekunden für `seconds` leiser. */
  dip(after: number, seconds: number): void {
    const gain = this.playing?.under;
    if (gain) dip(gain.gain, UNDER, gain.context.currentTime + after, seconds);
  }

  /** Lässt das laufende Stück verklingen, danach ist sein Speicher wieder frei. */
  private end(context: AudioContext): Promise<void> {
    const { playing } = this;
    if (!playing) return Promise.resolve();
    this.playing = null;
    const { source, exit } = playing;
    fade(exit.gain, 1, 0, context.currentTime);
    source.stop(context.currentTime + FADE);
    return new Promise((done) => {
      source.onended = () => {
        source.disconnect(); // Safari hält sonst womöglich am ganzen Stück fest
        exit.disconnect();
        done();
      };
    });
  }
}

async function load(song: Song): Promise<ArrayBuffer> {
  const reply = await fetch(song.url);
  if (!reply.ok) throw new Error(`Musik: ${reply.status}`);
  return reply.arrayBuffer();
}

function fade(gain: AudioParam, from: number, to: number, now: number): void {
  gain.setValueAtTime(from, now);
  gain.linearRampToValueAtTime(to, now + FADE);
}
