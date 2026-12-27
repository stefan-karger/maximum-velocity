import { describe, expect, it } from 'vitest';
import { CHOICE, DETAILS, loudness, readSettings, USUAL } from '../src/app/settings';
import { LEVELS, levelOf } from '../src/render/quality';

describe('Einstellungen', () => {
  it('sind am Anfang so, wie das Spiel gedacht ist: alles an, voll aufgedreht', () => {
    expect(readSettings(null, 'en')).toEqual(USUAL);
    expect([USUAL.detail, loudness(USUAL.music), loudness(USUAL.sounds)]).toEqual(['auto', 1, 1]);
  });

  it('überstehen den Speicher, und Unsinn darin schadet nicht', () => {
    const mine = { detail: 'low', music: 0, sounds: 7, voice: false, cel: false, blur: false, mirror: false, language: 'de' } as const;
    expect(readSettings(JSON.stringify(mine), 'en')).toEqual(mine);
    expect(readSettings(JSON.stringify({ ...mine, detail: 'ultra', music: 11, sounds: 2.5, voice: 'ja', cel: 0, language: 'fr', extra: 1 }), 'en')).toEqual({ ...mine, detail: 'auto', music: 10, sounds: 10, voice: true, cel: true, language: 'en' });
    for (const text of ['', 'kaputt', 'null', '7', '[]']) expect(readSettings(text, 'de')).toEqual({ ...USUAL, language: 'de' });
  });

  it('eine Grafikstufe ist ein Viertel, die Hälfte oder alle Bildpunkte', () => {
    const share = (scale: number): number => LEVELS[levelOf(scale)]!.scale ** 2;
    expect(share(DETAILS.low)).toBeCloseTo(0.25);
    expect(share(DETAILS.medium)).toBeCloseTo(0.5, 1);
    expect(share(DETAILS.high)).toBe(1);
  });

  it('gehen von wenig nach viel, ganz unten ist es still', () => {
    for (const list of [CHOICE.music, CHOICE.sounds]) expect(list.map(loudness)).toEqual([...list.map(loudness)].sort((a, b) => a - b));
    expect(loudness(CHOICE.music[0]!)).toBe(0);
  });
});
