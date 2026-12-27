import { DE } from './de';
import { EN, type Texts } from './en';

export type { Texts } from './en';

export const LANGUAGES = { en: EN, de: DE } as const;
export type Language = keyof typeof LANGUAGES;
/** Namen der Texte eines Bereichs, ohne die mit Lücken zum Ausfüllen. */
export type TextOf<Part extends keyof Texts> = { [K in keyof Texts[Part]]: Texts[Part][K] extends string ? K : never }[keyof Texts[Part]];

/** Alle Texte in der gewählten Sprache. Erst beim Zeigen lesen und nicht aufheben, sie kann wechseln. */
export let texts: Texts = EN;

/** Die erste Sprache des Browsers, die es hier gibt. */
export const native = (wanted: readonly string[]): Language => wanted.map((w) => w.slice(0, 2).toLowerCase()).find((w): w is Language => w in LANGUAGES) ?? 'en';

/** Wechselt die Sprache. False, wenn sie es schon ist. */
export function speak(language: Language): boolean {
  if (texts === LANGUAGES[language]) return false;
  texts = LANGUAGES[language];
  return true;
}

/** Übersetzt, was schon in der Seite steht. */
export function translate(page: Document): void {
  page.documentElement.lang = Object.entries(LANGUAGES).find(([, list]) => list === texts)![0];
  for (const e of page.querySelectorAll<HTMLElement | SVGElement>('[data-text]')) e.textContent = lookUp(e.dataset.text!);
  for (const e of page.querySelectorAll<HTMLElement | SVGElement>('[data-label]')) e.ariaLabel = lookUp(e.dataset.label!);
}

/** `hud.lap` → der Text dazu. */
export function lookUp(path: string, from: Texts = texts): string {
  const found = path.split('.').reduce<unknown>((at, key) => Object(at)[key], from);
  if (typeof found !== 'string') throw new Error(`Kein Text: ${path}`);
  return found;
}
