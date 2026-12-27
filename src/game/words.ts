import { texts } from '../texts';

/** Mit so vielen Nachkommastellen, wie man es in der Sprache schreibt. */
export const fixed = (n: number, digits: number): string => n.toFixed(digits).replace('.', texts.point);

/** 0:41.539, ohne Zeit nur Striche. Eine Uhr, die gleich losläuft, steht mit `running` schon auf null. */
export function formatTime(t: number, running = false): string {
  if (t <= 0 && !running) return `–:––${texts.point}–––`;
  const ms = Math.round(Math.max(0, t) * 1000);
  return `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}${texts.point}${String(ms % 1000).padStart(3, '0')}`;
}
