import { Broken, CHANCES, order, Retry, unpack } from './fetch';
import { cook, noise, SOUNDS } from './sounds';

/** Von wann bis wann ein Klang in seinem Paket liegt, in Sekunden. */
export type Cut = readonly [from: number, to: number];

/**
 * Ein Paket Klänge: hintereinander in einer Datei, damit nicht jeder einzeln geladen wird. Das Inhaltsverzeichnis daneben schreibt
 * `tools/audio/pack.py`. Die Namen sind über alle Pakete hinweg eindeutig.
 */
export interface Pack {
  url: string;
  /** Kurze Klänge. Mehrere Fassungen wechseln sich ab, sonst klingt der dritte Rempler nach Tonband. */
  shots: Readonly<Record<string, readonly Cut[]>>;
  /** Dauergeräusche. Bei `to` springen sie zurück auf `from`, danach steht in der Datei noch ein Stück vom Anfang. */
  loops?: Readonly<Record<string, Cut>>;
}

/**
 * Der Vorrat an fertigen Klängen. Er füllt sich ohne Tonausgabe, darum schon vor der ersten Eingabe: zuerst mit den Rezepten aus
 * `sounds.ts`, die brauchen kein Netz, dann mit den Paketen. Steht ein Klang in beiden, gilt das Rezept nur, bis das Paket da ist.
 */
export class Stock {
  readonly hiss: AudioBuffer | null = null;
  readonly ready = new Map<string, readonly AudioBuffer[]>();
  readonly loops = new Map<string, AudioBuffer>();
  /** Zählt mit, wenn neue Schleifen da sind. */
  version = 0;
  private readonly sampleRate: number;
  private readonly lean: boolean;
  private readonly wanted = new Set<Pack>();
  private readonly loaded = new Set<Pack>();
  private cooked = false;
  private busy = false;
  /** Was nicht zu laden war. Nach einer Pause ist es wieder dran, die anderen warten nicht mit. */
  private readonly failed = new Set<Pack>();
  /** So oft kam ein Paket schon kaputt an. */
  private readonly broken = new Map<Pack, number>();
  private readonly retry = new Retry(() => {
    this.failed.clear();
    this.again();
  });
  private readonly again: () => void;

  /** Mit `lean` ist alles einkanalig, das belegt entpackt nur halb so viel Speicher. `again` läuft, wenn es Zeit für einen neuen Versuch ist. */
  constructor(sampleRate: number, lean = false, again = (): void => void this.fill()) {
    this.sampleRate = sampleRate;
    this.lean = lean;
    this.again = again;
    try { this.hiss = noise(new OfflineAudioContext(1, 1, sampleRate)); } catch { /* ohne Web Audio fährt es sich auch */ }
  }

  /** Das soll beim nächsten fill() dabei sein. */
  want(pack: Pack): void {
    this.wanted.add(pack);
  }

  /** Dieses Paket braucht vorerst niemand, sein Speicher wird frei. Was gerade daraus klingt, klingt zu Ende. */
  drop(pack: Pack): void {
    this.wanted.delete(pack);
    this.loaded.delete(pack);
    this.broken.delete(pack);
    for (const name of Object.keys(pack.shots)) this.ready.delete(name);
    for (const name of Object.keys(pack.loops ?? {})) this.loops.delete(name);
  }

  /** Holt nach, was fehlt, eins nach dem anderen und mit kurzen Pausen, damit kein Bild darauf wartet. Was nicht klappt, versucht er später von selbst wieder. */
  async fill(): Promise<void> {
    if (this.busy || !this.hiss) return;
    this.busy = true;
    if (!this.cooked) {
      for (const name of SOUNDS) {
        try { this.ready.set(name, [await cook(name, this.hiss)]); } catch { /* dieser eine fehlt dann */ }
        await breath();
      }
      this.cooked = true;
    }
    // Während des Ladens kann etwas dazukommen oder wegfallen, darum sieht es jedes Mal neu nach
    const due = (pack: Pack): boolean => !this.loaded.has(pack) && !this.failed.has(pack) && (this.broken.get(pack) ?? 0) < CHANCES;
    for (let next; (next = [...this.wanted].find(due));) {
      try {
        await this.load(next);
      } catch (error) {
        console.warn(`${next.url}:`, error);
        this.failed.add(next); // bis dahin bleibt es beim Rezept oder still
        if (error instanceof Broken) this.broken.set(next, (this.broken.get(next) ?? 0) + 1);
      }
      await breath();
    }
    this.busy = false;
    if (this.failed.size > 0) this.retry.fail();
    else this.retry.reset();
  }

  private async load(pack: Pack): Promise<void> {
    const all = await unpack(new OfflineAudioContext(1, 1, this.sampleRate), await order(pack.url, this.retry.failures > 0).data);
    // Jeder für sich, damit das große Stück gleich wieder aus dem Speicher ist. Zwischendurch kommt das Bild an die Reihe
    for (const [name, cuts] of Object.entries(pack.shots)) {
      if (!this.wanted.has(pack)) return;
      this.ready.set(name, cuts.map(([from, to]) => this.cut(all, from, to)));
      await breath();
    }
    for (const [name, [from, to]] of Object.entries(pack.loops ?? {})) {
      if (!this.wanted.has(pack)) return;
      this.loops.set(name, this.cut(all, from, to));
      this.version++;
      await breath();
    }
    if (this.wanted.has(pack)) this.loaded.add(pack);
  }

  private cut(all: AudioBuffer, from: number, to: number): AudioBuffer {
    const { sampleRate } = this;
    const start = Math.round(from * sampleRate);
    const length = Math.max(1, Math.min(all.length, Math.round(to * sampleRate)) - start);
    const mixed = this.lean && all.numberOfChannels > 1;
    const out = new AudioBuffer({ length, numberOfChannels: mixed ? 1 : all.numberOfChannels, sampleRate });
    for (let c = 0; c < out.numberOfChannels; c++) out.copyToChannel(all.getChannelData(c).subarray(start, start + length), c);
    if (mixed) {
      const data = out.getChannelData(0);
      const right = all.getChannelData(1);
      for (let i = 0; i < length; i++) data[i] = 0.6 * (data[i]! + right[start + i]!);
    }
    return out;
  }
}

/** Dazwischen kommt das Bild an die Reihe. */
const breath = (): Promise<void> => new Promise((done) => setTimeout(done, 20));
