import { LANGUAGES, type Language } from '../texts';

/** Was der Spieler einstellt. Der Browser merkt es sich, siehe storage.ts. */
export interface Settings {
  /** Grafikstufe. Mit `auto` sucht das Spiel die feinste Auflösung, die flüssig läuft, siehe tuning.ts. */
  detail: Detail;
  /** Lautstärken, 0 = still bis 10 = so, wie das Spiel gemischt ist. */
  music: number;
  sounds: number;
  /** Der Ansager. */
  voice: boolean;
  /** Gleiter wie gezeichnet, mit schwarzem Strich und klaren Tönen, siehe cel.ts. */
  cel: boolean;
  /** Bewegungsunschärfe am Bildrand. */
  blur: boolean;
  /** Der Rückspiegel. */
  mirror: boolean;
  /** Sprache aller Texte. Der Ansager spricht immer Englisch. */
  language: Language;
}

/** Anteil der Bildpunkte je Richtung, also ein Viertel, die Hälfte oder alle. Von ihnen hängt fast die ganze Rechenzeit ab, alles andere im Bild kostet wenig. */
export const DETAILS = { low: 0.5, medium: 0.7, high: 1, auto: null } as const;
export type Detail = keyof typeof DETAILS;

const LOUD = 10;
const STEPS = Array.from({ length: LOUD + 1 }, (_, i) => i);
const SWITCH = [false, true] as const;

/** Was es je Einstellung gibt, von wenig nach viel. */
export const CHOICE: { readonly [K in keyof Settings]: readonly Settings[K][] } = {
  detail: ['low', 'medium', 'high', 'auto'], music: STEPS, sounds: STEPS, voice: SWITCH, cel: SWITCH, blur: SWITCH, mirror: SWITCH, language: Object.keys(LANGUAGES) as Language[],
};
export const USUAL: Readonly<Settings> = { detail: 'auto', music: LOUD, sounds: LOUD, voice: true, cel: true, blur: true, mirror: true, language: 'en' };

/** Gleich große Schritte am Regler sollen gleich groß klingen. */
export const loudness = (step: number): number => (step / LOUD) ** 2;

/** Liest, was der Browser sich gemerkt hat. Was fehlt oder nicht passt, ist wie am Anfang, die Sprache dann `language`. */
export function readSettings(text: string | null, language: Language): Settings {
  let kept: Partial<Record<keyof Settings, unknown>> = {};
  try {
    kept = Object(JSON.parse(text ?? '{}')) as typeof kept;
  } catch { /* bleibt leer */ }
  const pick = <K extends keyof Settings>(key: K): Settings[K] => CHOICE[key].find((v) => v === kept[key]) ?? { ...USUAL, language }[key];
  return { detail: pick('detail'), music: pick('music'), sounds: pick('sounds'), voice: pick('voice'), cel: pick('cel'), blur: pick('blur'), mirror: pick('mirror'), language: pick('language') };
}
