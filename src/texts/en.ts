/**
 * Alles, was im Spiel zu lesen ist, siehe index.ts. Namen von Strecken, Orten, Gleitern, Fahrern und Cup stehen nicht hier, sie
 * heißen in jeder Sprache gleich. Was in index.html steht, trägt dort mit `data-text` und `data-label` seinen Platz in dieser Liste.
 */

/** 2 → 2nd, 11 → 11th. */
export function ordinal(n: number): string {
  const teen = n % 100 > 10 && n % 100 < 14;
  return `${n}${(!teen && ['th', 'st', 'nd', 'rd'][n % 10]) || 'th'}`;
}
const points = (n: number): string => `${n} point${n === 1 ? '' : 's'}`;
const races = (n: number): string => (n === 1 ? 'one race' : `${['no', '', 'two', 'three'][n]} races`);

export const EN = {
  /** Steht in Zahlen vor den Nachkommastellen. */
  point: '.',
  /** So viele rem weiter außen beginnen die Zahlen hinter „Lap“, „Best“ und „Last“, wenn die Worte länger sind. */
  shift: 0,
  /** So schreibt man Tage. */
  locale: 'en-GB',
  you: 'You',
  points,
  place: (n: number) => `${ordinal(n)} place`,
  levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
  prompt: { keys: 'Press any key', pad: 'Press any button', touch: 'Tap to start' },
  sorry: 'This browser cannot show 3D graphics right now. It usually helps to restart or update it, or to turn on hardware acceleration in its settings.',

  modes: {
    label: 'Mode',
    time: 'Time trial', cup: 'Cup', race: 'Race',
    timeLine: 'You against your best lap',
    cupLine: (cup: string) => `${cup}, four tracks`,
    cupBest: (cup: string, sum: number) => `${cup}, best ${points(sum)}`,
    raceLine: 'One track, nineteen rivals',
    resume: 'Continue', fresh: 'New cup',
    ends: (raced: number) => `Ends your cup after ${races(raced)}`,
    stands: (level: string, place: number, raced: number) => `${level}, ${ordinal(place)} after ${races(raced)}`,
    medal: (place: number) => `Best result: ${ordinal(place)}`,
  },
  hints: { choose: 'Choose', next: 'Next', back: 'Back', times: 'Best times', settings: 'Settings' },
  times: { title: 'Best times', previous: 'Previous track', next: 'Next track' },

  pick: {
    track: 'Track', glider: 'Glider', next: 'Next', race: 'Race', plan: 'Track map', rates: 'Handling', keys: 'Controls',
    speed: 'Top speed', thrust: 'Thrust', agility: 'Agility', shield: 'Shield',
  },
  /** Was einen Gleiter ausmacht, je Kurzname. */
  traits: { limelight: 'No weak spot', parallax: 'Planted and tough', undertow: 'Quick to turn', longshot: 'Top speed, thin skin' } as Record<string, string>,

  settings: {
    title: 'Settings', done: 'Done', less: 'less', more: 'more', silent: 'Sound is off. Move this to turn it on',
    language: 'Language', languageNote: 'The announcer always speaks English',
    detail: 'Graphics', low: 'Low', medium: 'Medium', high: 'High', auto: 'Auto',
    lowNote: 'A quarter of the pixels, runs cool and quiet',
    mediumNote: 'Half the pixels, a little softer',
    highNote: 'Full sharpness, needs fast graphics',
    autoNote: 'As sharp as it can be and still run smoothly',
    music: 'Music', musicNote: 'Plays in the menus and while you race',
    sounds: 'Sounds', soundsNote: 'Engines, wind, impacts and the announcer',
    off: 'Off', on: 'On',
    voice: 'Announcer', voiceOff: 'Nobody comments on your race', voiceOn: 'Calls the start, the laps and your place',
    blur: 'Motion blur', blurOff: 'The edges of the picture stay sharp', blurOn: 'The edges of the picture streak at high speed',
    mirror: 'Rear mirror', mirrorOff: 'No view behind you', mirrorOn: 'Shows who is right behind you',
  },

  pause: {
    title: 'Paused', resume: 'Resume', short: 'Resume', restart: 'Restart', settings: 'Settings',
    race: 'Leave race', cup: 'Leave cup', save: 'Save and leave',
  },

  /** Beschriftung der Tasten in der Aufstellung, darunter klein, was sie noch tun. */
  help: {
    space: 'Space', shift: 'Shift',
    throttle: 'Throttle', brake: 'Brake', glide: 'Air: glide', steer: 'Steer', strafe: 'Strafe', drift: 'Drift', dive: 'Air: dive',
    boost: 'Boost', burns: 'burns energy', sound: 'Sound', on: 'on', off: 'off', restart: 'Restart', escape: 'Esc: pause', pause: 'Pause', again: 'or restart',
  },

  grid: {
    label: 'On the grid', lamps: 'Starting lights',
    trial: 'Time trial',
    race: (level: string) => `Race, ${level}`,
    cup: (cup: string, race: number, of: number) => `${cup}, race ${race} of ${of}`,
    rivals: (n: number, touch: boolean) => `${touch ? 'Tap Start' : 'Hit the throttle'} to race ${n} rival${n === 1 ? '' : 's'}`,
    ghost: (touch: boolean) => `${touch ? 'Tap Start' : 'Hit the throttle'} to race your ghost`,
    first: (touch: boolean) => `${touch ? 'Tap Start' : 'Hit the throttle'} to set a time`,
    tip: 'Boost right on green for a rocket start',
  },

  hud: {
    times: 'Lap times', map: 'Track map', gauge: 'Speed and energy', ahead: 'Ahead', behind: 'Behind',
    lap: 'Lap', trial: 'Time trial', pos: 'Pos', ghost: 'Ghost', best: 'Best', last: 'Last', unit: 'km/h',
    energy: 'Energy', energyLow: 'Energy low', low: 'Low', energyCritical: 'Energy critical', critical: 'Critical',
    boosting: 'Boosting', slipstream: 'Slipstream', ready: 'Boost ready', empty: 'Boost empty',
    finished: 'finished',
  },

  /** Große Meldungen während der Fahrt. */
  calls: {
    go: 'Go', early: 'Too early', rocket: 'Rocket start',
    best: 'Best lap', final: 'Final lap', lap: (n: number) => `Lap ${n}`,
    wrongWay: 'Wrong way', pressR: 'Press R to restart', viaPause: 'Pause to restart',
    fall: 'Off the track', empty: 'Out of energy', eliminated: 'Eliminated',
    furnace: 'Furnace online', furnaceNote: 'Inside lane burns energy', heat: 'Furnace at full heat', heatNote: 'Inner half burns energy',
    soundOn: 'Sound on', soundOff: 'Sound off',
  },

  result: {
    label: 'Result', record: 'New record', finished: 'Finished', victory: 'Victory',
    faster: (gap: string) => `${gap} s faster than your ghost`,
    slower: (gap: string) => `${gap} s slower than your ghost`,
    haunt: 'Now beat your ghost',
    time: (time: string) => `Time ${time}`,
    bestTime: (time: string) => `New best time ${time}`,
    fastestLap: 'Best lap',
    bestLap: (time: string) => `Best lap ${time}`,
    behind: (gap: string, name: string) => `${gap} s behind ${name}`,
    ahead: (gap: string, name: string) => `${gap} s ahead of ${name}`,
    first: 'First across the line', out: 'out', racing: 'racing',
    standings: 'Standings', final: 'Final result', next: 'Next', raceAgain: 'Race again', tryAgain: 'Try again', again: 'Again', glider: 'Change glider', tracks: 'Tracks',
  },

  cup: {
    after: (raced: number, of: number) => `After race ${raced} of ${of}`,
    standings: 'Standings', final: 'Final standings',
    next: 'Next', later: 'Later', last: 'Final race',
    passed: (place: number, sum: number) => `${ordinal(place)}, ${points(sum)}`,
    levelSingle: (name: string) => `Level with ${name}, the better single race counts`,
    levelLast: (name: string) => `Level with ${name}, the last race counts`,
    level: (name: string) => `Level with ${name}`,
    ahead: (sum: number, name: string) => `${points(sum)} ahead of ${name}`,
    behind: (sum: number, name: string) => `${points(sum)} behind ${name}`,
    third: 'third place',
    champion: 'Champion',
    of: (sum: number, all: number) => `${sum} of ${all} points`,
    best: (sum: number, place: number) => `${points(sum)}, best race ${ordinal(place)}`,
    nextRace: 'Next race', save: 'Save and leave', done: 'Done', fresh: 'New cup', all: 'All standings', back: 'Back',
  },

  pads: {
    start: 'Start', next: 'Next', race: 'Race', boost: 'Boost', brake: 'Brake', plus: '+ steer:', drift: 'Drift',
    drag: 'Drag to steer', far: 'Far left or right: strafe',
    steerLabel: 'Steer, strafe at the far ends', brakeLabel: 'Brake, drift while steering',
    pause: 'Pause', back: 'Back', sound: 'Sound', settings: 'Settings', times: 'Best times', full: 'Full screen',
  },
};

export type Texts = typeof EN;
