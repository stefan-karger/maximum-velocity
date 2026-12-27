import type { Texts } from './en';

const points = (n: number): string => `${n} ${n === 1 ? 'Punkt' : 'Punkte'}`;
/** Nach „nach“. */
const races = (n: number): string => (n === 1 ? 'einem Rennen' : `${['null', '', 'zwei', 'drei'][n]} Rennen`);

/** Deutsch, siehe en.ts. */
export const DE: Texts = {
  point: ',',
  shift: 2,
  locale: 'de-DE',
  you: 'Du',
  points,
  place: (n) => `Platz ${n}`,
  levels: { easy: 'Leicht', medium: 'Mittel', hard: 'Schwer' },
  prompt: { keys: 'Taste drücken', pad: 'Taste drücken', touch: 'Tippen zum Start' },
  sorry: 'Dieser Browser kann gerade keine 3D-Grafik zeigen. Meist hilft es, ihn neu zu starten oder zu aktualisieren, oder in seinen Einstellungen die Hardwarebeschleunigung einzuschalten.',

  modes: {
    label: 'Spielmodus',
    time: 'Zeitfahren', cup: 'Cup', race: 'Rennen',
    timeLine: 'Du gegen deine beste Runde',
    cupLine: (cup) => `${cup}, vier Strecken`,
    cupBest: (cup, sum) => `${cup}, Rekord ${points(sum)}`,
    raceLine: 'Eine Strecke, neunzehn Gegner',
    resume: 'Fortsetzen', fresh: 'Neuer Cup',
    ends: () => 'Dein laufender Cup verfällt',
    stands: (level, place, raced) => `${level}, Platz ${place} nach ${races(raced)}`,
    medal: (place) => `Bestes Ergebnis: Platz ${place}`,
  },
  hints: { choose: 'Wählen', next: 'Weiter', back: 'Zurück', times: 'Bestzeiten', settings: 'Einstellungen' },
  times: { title: 'Bestzeiten', previous: 'Vorige Strecke', next: 'Nächste Strecke' },

  pick: {
    track: 'Strecke', glider: 'Gleiter', next: 'Weiter', race: 'Los', plan: 'Streckenplan', rates: 'Fahrverhalten', keys: 'Steuerung',
    speed: 'Tempo', thrust: 'Schub', agility: 'Wendigkeit', shield: 'Schild',
  },
  traits: { limelight: 'Keine Schwachstelle', parallax: 'Liegt satt, steckt viel weg', undertow: 'Flink in jeder Kurve', longshot: 'Viel Tempo, dünne Haut' },

  settings: {
    title: 'Einstellungen', done: 'Fertig', less: 'weniger', more: 'mehr', silent: 'Der Ton ist aus. Dieser Regler schaltet ihn ein',
    language: 'Sprache', languageNote: 'Der Ansager spricht immer Englisch',
    detail: 'Grafik', low: 'Niedrig', medium: 'Mittel', high: 'Hoch', auto: 'Automatisch',
    lowNote: 'Ein Viertel der Pixel, bleibt kühl und leise',
    mediumNote: 'Die Hälfte der Pixel, etwas weicher',
    highNote: 'Volle Schärfe, braucht viel Leistung',
    autoNote: 'So scharf, wie es bei dir flüssig läuft',
    music: 'Musik', musicNote: 'Läuft in den Menüs und im Rennen',
    sounds: 'Effekte', soundsNote: 'Triebwerke, Wind, Aufprall und der Ansager',
    off: 'Aus', on: 'An',
    voice: 'Ansager', voiceOff: 'Niemand kommentiert dein Rennen', voiceOn: 'Sagt Start, Runden und deinen Platz an',
    blur: 'Unschärfe', blurOff: 'Der Bildrand bleibt scharf', blurOn: 'Der Bildrand verwischt bei hohem Tempo',
    mirror: 'Rückspiegel', mirrorOff: 'Kein Blick nach hinten', mirrorOn: 'Zeigt, wer direkt hinter dir ist',
  },

  pause: {
    title: 'Pause', resume: 'Weiterfahren', short: 'Weiter', restart: 'Neu starten', settings: 'Einstellungen',
    race: 'Rennen verlassen', cup: 'Cup verlassen', save: 'Speichern und beenden',
  },

  help: {
    space: 'Leertaste', shift: 'Shift',
    throttle: 'Gas', brake: 'Bremse', glide: 'Luft: gleiten', steer: 'Lenken', strafe: 'Seitenschub', drift: 'Drift', dive: 'Luft: abtauchen',
    boost: 'Boost', burns: 'kostet Energie', sound: 'Ton', on: 'an', off: 'aus', restart: 'Neustart', escape: 'Esc: Pause', pause: 'Pause', again: 'oder Neustart',
  },

  grid: {
    label: 'In der Aufstellung', lamps: 'Startampel',
    trial: 'Zeitfahren',
    race: (level) => `Rennen, ${level}`,
    cup: (cup, race, of) => `${cup}, Rennen ${race} von ${of}`,
    rivals: (n, touch) => `${touch ? 'Tippe auf Start' : 'Gib Gas'}, ${n === 1 ? 'ein Gegner wartet' : `${n} Gegner warten`}`,
    ghost: (touch) => `${touch ? 'Tippe auf Start' : 'Gib Gas'}, dein Geist fährt mit`,
    first: (touch) => `${touch ? 'Tippe auf Start' : 'Gib Gas'} und setz die erste Zeit`,
    tip: 'Boost genau bei Grün zündet den Raketenstart',
  },

  hud: {
    times: 'Rundenzeiten', map: 'Streckenplan', gauge: 'Tempo und Energie', ahead: 'Vor dir', behind: 'Hinter dir',
    lap: 'Runde', trial: 'Zeitfahren', pos: 'Platz', ghost: 'Geist', best: 'Beste', last: 'Letzte', unit: 'km/h',
    energy: 'Energie', energyLow: 'Energie niedrig', low: 'Niedrig', energyCritical: 'Energie kritisch', critical: 'Kritisch',
    boosting: 'Boost aktiv', slipstream: 'Windschatten', ready: 'Boost bereit', empty: 'Boost leer',
    finished: 'im Ziel',
  },

  calls: {
    go: 'Los', early: 'Zu früh', rocket: 'Raketenstart',
    best: 'Beste Runde', final: 'Letzte Runde', lap: (n) => `Runde ${n}`,
    wrongWay: 'Falsche Richtung', pressR: 'Neustart mit R', viaPause: 'Neustart über Pause',
    fall: 'Abgeflogen', empty: 'Energie leer', eliminated: 'Ausgeschieden',
    furnace: 'Hochofen läuft an', furnaceNote: 'Die Innenspur kostet Energie', heat: 'Hochofen in voller Glut', heatNote: 'Die innere Hälfte kostet Energie',
    soundOn: 'Ton an', soundOff: 'Ton aus',
  },

  result: {
    label: 'Ergebnis', record: 'Neue Bestzeit', finished: 'Im Ziel', victory: 'Sieg',
    faster: (gap) => `${gap} s schneller als dein Geist`,
    slower: (gap) => `${gap} s langsamer als dein Geist`,
    haunt: 'Jetzt jag deinen Geist',
    time: (time) => `Zeit ${time}`,
    bestTime: (time) => `Neue Bestzeit ${time}`,
    fastestLap: 'Beste Runde',
    bestLap: (time) => `Beste Runde ${time}`,
    behind: (gap, name) => `${gap} s hinter ${name}`,
    ahead: (gap, name) => `${gap} s vor ${name}`,
    first: 'Zuerst im Ziel', out: 'raus', racing: 'fährt noch',
    standings: 'Zwischenstand', final: 'Endergebnis', next: 'Weiter', raceAgain: 'Noch einmal', tryAgain: 'Noch einmal', again: 'Erneut', glider: 'Gleiter wechseln', tracks: 'Strecken',
  },

  cup: {
    after: (raced, of) => `Nach Rennen ${raced} von ${of}`,
    standings: 'Zwischenstand', final: 'Endstand',
    next: 'Als Nächstes', later: 'Später', last: 'Letztes Rennen',
    passed: (place, sum) => `Platz ${place}, ${points(sum)}`,
    levelSingle: (name) => `Gleichauf mit ${name}, das bessere Einzelrennen zählt`,
    levelLast: (name) => `Gleichauf mit ${name}, das letzte Rennen zählt`,
    level: (name) => `Gleichauf mit ${name}`,
    ahead: (sum, name) => `${points(sum)} vor ${name}`,
    behind: (sum, name) => `${points(sum)} hinter ${name}`,
    third: 'Platz 3',
    champion: 'Champion',
    of: (sum, all) => `${sum} von ${all} Punkten`,
    best: (sum, place) => `${points(sum)}, bestes Rennen Platz ${place}`,
    nextRace: 'Nächstes Rennen', save: 'Speichern und beenden', done: 'Fertig', fresh: 'Neuer Cup', all: 'Alle Plätze', back: 'Zurück',
  },

  pads: {
    start: 'Start', next: 'Weiter', race: 'Los', boost: 'Boost', brake: 'Bremse', plus: '+ lenken:', drift: 'Drift',
    drag: 'Ziehen zum Lenken', far: 'Ganz außen: Seitenschub',
    steerLabel: 'Lenken, ganz außen Seitenschub', brakeLabel: 'Bremse, beim Lenken Drift',
    pause: 'Pause', back: 'Zurück', sound: 'Ton', settings: 'Einstellungen', times: 'Bestzeiten', full: 'Vollbild',
  },
};
