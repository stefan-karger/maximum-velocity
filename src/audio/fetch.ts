/** Kommt so lange nichts mehr an, ist die Verbindung tot, auch wenn der Browser das nicht meldet. In Millisekunden. */
const SILENCE = 12_000;

/** Klappt etwas nicht, ist nach diesen Pausen der nächste Versuch, danach immer nach der letzten. In Millisekunden. */
const PAUSES = [1000, 3000, 8000, 20_000] as const;
/** Länger darf Entpacken nicht dauern, in Millisekunden. Ein Handy braucht dafür ein, zwei Sekunden. */
const UNPACKING = 20_000;

/** Eine Tondatei auf dem Weg hierher, noch gepackt. */
export interface Delivery {
  readonly data: Promise<ArrayBuffer>;
  /** Wird nicht mehr gebraucht. `data` scheitert dann. */
  cancel(): void;
}

/** Mit `fresh` am Zwischenspeicher des Browsers vorbei, denn darin kann eine kaputte Fassung liegen. */
export function order(url: string, fresh = false): Delivery {
  const control = new AbortController();
  return { data: receive(url, fresh, control), cancel: () => control.abort() };
}

async function receive(url: string, fresh: boolean, control: AbortController): Promise<ArrayBuffer> {
  const lost = (): void => control.abort();
  let watch = setTimeout(lost, SILENCE);
  try {
    const reply = await fetch(url, { signal: control.signal, cache: fresh ? 'reload' : 'default' });
    if (!reply.ok || !reply.body) throw new Error(`${url}: ${reply.status}`);
    // Stück für Stück, so darf eine langsame Leitung so lange brauchen, wie sie will
    const reader = reply.body.getReader();
    const parts: Uint8Array[] = [];
    let size = 0;
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      parts.push(part.value);
      size += part.value.length;
      clearTimeout(watch);
      watch = setTimeout(lost, SILENCE);
    }
    const whole = new Uint8Array(size);
    for (const part of parts.reverse()) whole.set(part, size -= part.length);
    return whole.buffer;
  } finally {
    clearTimeout(watch);
  }
}

/** Die Datei kam an, lässt sich aber nicht entpacken. */
export class Broken extends Error {}

/** Manche Browser melden sich beim Entpacken nie zurück, dann scheitert es eben. */
export async function unpack(context: BaseAudioContext, data: ArrayBuffer): Promise<AudioBuffer> {
  let watch: ReturnType<typeof setTimeout> | undefined;
  try {
    const late = new Promise<never>((_, fail) => { watch = setTimeout(() => fail(new Error('dauert zu lange')), UNPACKING); });
    return await Promise.race([context.decodeAudioData(data), late]);
  } catch (cause) {
    throw new Broken('Entpacken gescheitert', { cause });
  } finally {
    clearTimeout(watch);
  }
}

/** So oft darf eine Datei kaputt ankommen. Danach zöge jeder weitere Versuch nur Daten. */
export const CHANCES = 2;

/** Der Wecker für den nächsten Versuch. Ohne ihn ginge es erst bei der nächsten Eingabe weiter, und ein Gamepad löst im Browser keine aus. */
export class Retry {
  /** So oft ist es hintereinander gescheitert. */
  failures = 0;
  private alarm: ReturnType<typeof setTimeout> | null = null;
  private readonly again: () => void;

  constructor(again: () => void) {
    this.again = again;
  }

  /** Bis zum nächsten Versuch ist Ruhe. */
  get resting(): boolean {
    return this.alarm !== null;
  }

  fail(): void {
    if (this.resting) return;
    this.alarm = setTimeout(() => {
      this.alarm = null;
      this.again();
    }, PAUSES[Math.min(this.failures++, PAUSES.length - 1)]);
  }

  /** Es hat geklappt, oder es geht jetzt um etwas anderes. */
  reset(): void {
    this.failures = 0;
    if (this.alarm !== null) clearTimeout(this.alarm);
    this.alarm = null;
  }
}
