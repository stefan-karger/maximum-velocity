import type { Run } from '../sim/ghost';

/**
 * Was sich der Browser merkt. Gesperrter Speicher (eingebettete Seite, strenger Datenschutz) wirft Fehler, dann gilt alles nur
 * für diesen Besuch. Wer einen Schlüssel umbenennt, verliert die Bestzeiten der Spieler.
 */
const TRACK = 'maximum-velocity.track.v1';
const GLIDER = 'maximum-velocity.glider.v1';
const CHOICE = 'maximum-velocity.choice.v1';
const MODE = 'maximum-velocity.mode.v1';
const CUP = 'maximum-velocity.cup.v1';
const TROPHIES = 'maximum-velocity.trophies.v1';
const POINTS = 'maximum-velocity.cup-points.v2';
/** Bis 0.25.0, damals gab es für einen Sieg 30 statt 40 Punkte. */
const POINTS_OF_30 = 'maximum-velocity.cup-points.v1';
const ROCKET = 'maximum-velocity.rocket';
const MUTED = 'maximum-velocity.muted';
const SETTINGS = 'maximum-velocity.settings.v1';
const RELOADED = 'maximum-velocity.reloaded';
/** Das Spiel hieß schon anders: bis 0.24.0 und, da gab es erst eine Bestzeit, bis 0.3.0. Wer damals gefahren ist, findet alles wieder. */
const FORMER = (key: string): string => key.replace(/^maximum-velocity/, 'vibe-zero');
const FIRST: Record<string, string> = { 'maximum-velocity.best.saltglass-barrage.v1': 'keelburn.best.saltglass-barrage.v1' };

/** Was der Browser nicht speichern wollte, weil er gesperrt oder voll ist. Es gilt bis zum Neuladen und geht dem alten Stand vor. */
const unsaved = new Map<string, string>();

function read(key: string): string | null {
  const own = unsaved.get(key);
  if (own !== undefined) return own;
  try {
    return localStorage.getItem(key) ?? localStorage.getItem(FORMER(key));
  } catch {
    return null;
  }
}
function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
    unsaved.delete(key);
  } catch {
    unsaved.set(key, value);
  }
}

/** Zuletzt gewählte Strecke. */
export const loadTrack = (): string | null => read(TRACK);
export const saveTrack = (id: string): void => write(TRACK, id);

/** Zuletzt geflogener Gleiter. */
export const loadGlider = (): string | null => read(GLIDER);
export const saveGlider = (id: string): void => write(GLIDER, id);

/** Zuletzt gewählte Spielart. */
export const loadMode = (): string | null => read(MODE);
export const saveMode = (mode: string): void => write(MODE, mode);

/** Der angefangene Cup, siehe readCup(). Leer, wenn keiner läuft. */
export const loadCup = (): string | null => read(CUP);
export const saveCup = (cup: object | null): void => write(CUP, cup ? JSON.stringify(cup) : '');

/** Eine Zahl je Klasse, alles andere fällt weg. */
function numbers(key: string): Record<string, number> {
  try {
    const kept = JSON.parse(read(key) ?? '{}') as Record<string, unknown>;
    return Object.fromEntries(Object.entries(kept).filter((e): e is [string, number] => Number.isInteger(e[1]) && (e[1] as number) > 0));
  } catch {
    return {};
  }
}
/** Bester Platz und meiste Punkte im Cup je Klasse. Alte Punkte zählen umgerechnet weiter, sonst schlüge ein schwächerer Cup den Rekord. */
export const loadTrophies = (): Record<string, number> => numbers(TROPHIES);
export const loadPoints = (): Record<string, number> => read(POINTS) !== null ? numbers(POINTS) : Object.fromEntries(Object.entries(numbers(POINTS_OF_30)).map(([level, points]) => [level, Math.round((points * 4) / 3)]));
export function saveTrophy(level: string, place: number, points: number): void {
  const [places, most] = [loadTrophies(), loadPoints()];
  if (place < (places[level] ?? Infinity)) write(TROPHIES, JSON.stringify({ ...places, [level]: place }));
  if (points > (most[level] ?? 0)) write(POINTS, JSON.stringify({ ...most, [level]: points }));
}

/** Zuletzt gewählte Klasse. Bis 0.21.1 stand hier auch das Zeitfahren, als `solo`. */
export const loadChoice = (): string | null => read(CHOICE);
export const saveChoice = (choice: string): void => write(CHOICE, choice);

/** Bestzeit in Sekunden, 0 = noch keine. Der Schlüssel steht bei der Strecke. */
export const loadBest = (key: string): number => Number(read(key) ?? (FIRST[key] ? read(FIRST[key]) : null)) || 0;
/** In einem zweiten Tab fuhr jemand vielleicht schon schneller. */
export function saveBest(key: string, seconds: number): void {
  const before = loadBest(key);
  if (!before || seconds < before) write(key, String(seconds));
}

/** Die Liste der Bestzeiten einer Strecke, siehe records.ts. Sie liegt neben ihrer Bestzeit: Wer dort eine neue Fassung zählt, beginnt auch hier von vorn. */
const BOARD = (bestKey: string): string => bestKey.replace('.best.', '.times.');
export const loadBoard = (bestKey: string): string | null => read(BOARD(bestKey));
export const saveBoard = (bestKey: string, board: object): void => write(BOARD(bestKey), JSON.stringify(board));

/** Beste Runde im Zeitfahren mit der ganzen Fahrt, je Strecke. Gut 1 KB je Sekunde, bei schnellen Runden 50 bis 65. */
const RUN = (world: string): string => `maximum-velocity.trial.${world}.v1`;
export function saveRun(world: string, { data, ...run }: Run): void {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  let text = '';
  // Das geschieht mitten in der Fahrt. Mit `...` dauerte es am Handy zehnmal so lange
  for (let i = 0; i < bytes.length; i += 0x2000) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x2000) as unknown as number[]);
  write(RUN(world), JSON.stringify({ ...run, data: btoa(text) }));
}
/** Nur ihre Zeit, 0 = keine. Sie steht ganz vorn, so bleibt die lange Fahrt dahinter ungelesen. */
export const runTime = (world: string): number => Number(/"time":([\d.]+)/.exec(read(RUN(world))?.slice(0, 80) ?? '')?.[1]) || 0;
/** Null, wenn es keine gibt oder sie nicht zu lesen ist. */
export function loadRun(world: string): Run | null {
  try {
    const { time, glider, length, data } = JSON.parse(read(RUN(world)) ?? '') as { time: unknown; glider: unknown; length: unknown; data: string };
    if (typeof time !== 'number' || typeof glider !== 'string' || typeof length !== 'number') return null;
    const text = atob(data);
    const bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
    return { time, glider, length, data: new Float32Array(bytes.buffer) };
  } catch {
    return null;
  }
}

/** Der Raketenstart ist schon einmal gelungen, er muss nicht mehr erklärt werden. */
export const loadRocket = (): boolean => read(ROCKET) === '1';
export const saveRocket = (): void => write(ROCKET, '1');

export const loadMuted = (): boolean => read(MUTED) === '1';
export const saveMuted = (muted: boolean): void => write(MUTED, muted ? '1' : '0');

/** Die Einstellungen, siehe readSettings(). */
export const loadSettings = (): string | null => read(SETTINGS);
export const saveSettings = (settings: object): void => write(SETTINGS, JSON.stringify(settings));

/** Merkt sich, dass die Seite jetzt von selbst neu lädt, und sagt, wann das zuletzt geschah. Ohne Speicher heißt es: eben erst, sonst lüde sie im Kreis. */
export function markReload(): number {
  try {
    const before = Number(sessionStorage.getItem(RELOADED));
    sessionStorage.setItem(RELOADED, String(Date.now()));
    return before;
  } catch {
    return Date.now();
  }
}
