import glassDunes from './glass-dunes.mp3';
import holdingPattern from './holding-pattern.mp3';
import moltenLine from './molten-line.mp3';
import neonVelocity from './neon-velocity.mp3';
import polarVoltage from './polar-voltage.mp3';

/**
 * Ein Stück mit einem Vorspiel, das einmal läuft, und einer Schleife dahinter. Die Signale des Spiels klingen auf E, H und Fis,
 * sie passen also am besten zu Stücken in h-Moll, e-Moll oder verwandten Tonarten.
 */
export interface Song {
  title: string;
  url: string;
  /** Die Schleife, in Sekunden. Bei `to` springt sie zurück auf `from`, dort muss es gleich klingen. */
  from: number;
  to: number;
  /** Lautstärke, bei der über der Musik noch Platz für die Geräusche ist, ohne dass beides zusammen verzerrt. */
  volume: number;
}

/**
 * Die Naht ist in jede Datei eingerechnet: Ein Stück blendet an ihr in die frühere Stelle über und läuft danach noch ein, zwei
 * Sekunden weiter wie dort. Gesprungen wird erst mitten darin, wo beides gleich klingt. So stört es nicht, dass manche Browser am
 * Anfang einer MP3 ein paar Hundertstel Stille stehen lassen. Gerechnet in Abtastwerten, gerundete Sekunden träfen daneben.
 */
const at = (sample: number): number => sample / 48_000;
/** Alle Dateien sind gleich laut. Im Menü stört kein Triebwerk, da reicht weniger. */
const RACE = 0.72;
const MENU = 0.5;

export const NEON_VELOCITY: Song = { title: 'Neon Velocity', url: neonVelocity, from: at(3_526_160), to: at(6_904_292), volume: RACE };
export const POLAR_VOLTAGE: Song = { title: 'Polar Voltage', url: polarVoltage, from: at(2_707_482), to: at(6_426_501), volume: RACE };
export const GLASS_DUNES: Song = { title: 'Glass Dunes', url: glassDunes, from: at(1_559_860), to: at(6_445_050), volume: RACE };
/** Springt vor dem Schluss zurück, wo Takt und Harmonie zum ersten Aufbau passen. Bis zum Ende gespielt, risse es dort ab. */
export const MOLTEN_LINE: Song = { title: 'Molten Line', url: moltenLine, from: at(610_945), to: at(5_987_154), volume: RACE };
/** Wiederholt sich nirgends lang genug. Der Anfang setzt zwei Takte nach dem Schlussakkord ein, während der verklingt. */
export const HOLDING_PATTERN: Song = { title: 'Holding Pattern', url: holdingPattern, from: at(216_000), to: at(4_951_387), volume: MENU };

/** Läuft vom Startbildschirm bis zum Hangar durch. */
export const MENU_SONGS: readonly [Song, ...Song[]] = [HOLDING_PATTERN];
