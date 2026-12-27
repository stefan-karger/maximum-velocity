// Prüft die drei Klassen: Vier verschieden gute Fahrer starten als Letzte und fahren ganze Rennen gegen das volle Feld.
// node scripts/bench-classes.ts strecke[,strecke] klasse[,klasse] [Rennen je Fahrer] [fahrer,fahrer]
// Andere Werte ausprobieren: LEVELS='{"easy":{"top":0.8}}' davor, ebenso RIVALS=19
import './ts-resolve.mjs';
const { trackOf, WORLDS } = await import('../src/worlds/index.ts');
const { ShipSim, NEUTRAL_INPUT, FIXED_DT } = await import('../src/sim/ship-sim.ts');
const { courseOf, Driver } = await import('../src/sim/driver.ts');
const { Lookout } = await import('../src/sim/traffic.ts');
const { Nerves } = await import('../src/sim/nerves.ts');
const { Race } = await import('../src/sim/race.ts');
const { DRIVERS, garage, LEVELS } = await import('../src/game/drivers.ts');
const { Field } = await import('../src/game/field.ts');
const { HANDLING } = await import('../src/vehicles/limelight/handling.ts');

/**
 * So fährt ein Mensch: Tempo als Anteil der Spitze, Pause zwischen zwei Boosts in Sekunden, so viel Energie lässt er übrig, Fehler je Runde, Verzug der Hände in Sekunden,
 * dann im Verkehr der Abstand zur Seite und nach vorn, das Gespür für den Windschatten, und so oft gelingt der Raketenstart.
 */
const PEOPLE = {
  Anfänger: { pace: 0.89, rest: 35, reserve: 40, slips: 10, lag: 0.14, berth: 1.8, follow: 18, tow: 0, rocket: 0 },
  Gelegenheit: { pace: 0.95, rest: 11, reserve: 34, slips: 4.5, lag: 0.09, berth: 1.4, follow: 14, tow: 0, rocket: 0.1 },
  geübt: { pace: 0.985, rest: 4, reserve: 28, slips: 2, lag: 0.06, berth: 1, follow: 11, tow: 0.2, rocket: 0.3 },
  'sehr gut': { pace: 1, rest: 0, reserve: 20, slips: 0.5, lag: 0.03, berth: 0.7, follow: 9, tow: 0.4, rocket: 0.7 },
} as const;
type Person = keyof typeof PEOPLE;

for (const [name, values] of Object.entries(JSON.parse(process.env.LEVELS ?? '{}'))) Object.assign(LEVELS[name as never], values);
const fleet = { object: { visible: true }, set() {}, commit() {} } as never;
/** Gut gemischt vom ersten Wert an, auch bei kleinen Startwerten: Der erste entscheidet, wann der erste Fehler kommt. */
const seeded = (seed: number) => () => { let x = (seed = (seed + 0x6d2b79f5) | 0); x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const mean = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
const [worlds = 'saltglass', levels = 'easy,medium,hard', races = '6', people = Object.keys(PEOPLE).join()] = process.argv.slice(2);

for (const id of worlds.split(',')) {
  const track = trackOf(WORLDS.find((w) => w.id === id)!); const course = courseOf(track, HANDLING); const n = Number(process.env.RIVALS ?? DRIVERS.length);
  /** Ein Rennen mit diesem Fahrer auf dem letzten Platz. Ohne Fahrer dreht er allein seine Runden. */
  const drive = (who: Person, level: string | null, seed: number) => {
    const { pace, rest, reserve, slips, lag, berth, follow, tow, rocket } = PEOPLE[who]; const dice = seeded(seed * 77 + 5);
    const me = new ShipSim(track, HANDLING); const input = { ...NEUTRAL_INPUT };
    const pilot = new Driver(me, course, { boost: true, rest, speedLimit: HANDLING.maxSpeed * pace, reserve });
    const nerves = new Nerves(me, course, dice); nerves.rate = slips / 40; nerves.reset();
    const field = level ? new Field(track, garage(n), fleet, seeded(seed)) : null; const race = new Race(track, [...(field?.ships ?? []), me]); const mine = race.racers.at(-1)!;
    const eyes = new Lookout(track, race, mine, pilot); Object.assign(eyes.manners, { berth, follow, tow });
    if (field) { field.join(race); field.draw(); race.lineUp(field.grid); field.reset(level as never); }
    if (dice() < rocket) mine.launch = 'rocket';
    race.start();
    let steer = 0; let walls = 0; let falls = 0; let empty = 0; let drops = 0; const laps: number[] = []; const theirs = garage(n).map(() => [] as number[]);
    for (let t = 0; t < 400 && !mine.finish && !mine.out; t += FIXED_DT) {
      if (race.phase === 'green') {
        eyes.step(FIXED_DT); pilot.read(input); nerves.apply(input, FIXED_DT);
        input.steer = steer += (input.steer - steer) * (1 - Math.exp(-FIXED_DT / lag));
        me.step(input);
        for (const e of me.events) { if (e.type === 'lap') laps.push(e.time); if (e.type === 'wall') walls++; if (e.type === 'lost') e.reason === 'fall' ? falls++ : empty++; }
        me.events.length = 0;
        field?.ships.forEach((s, i) => { for (const e of s.events) if (e.type === 'lap') theirs[i]!.push(e.time); else if (e.type === 'lost' && e.reason === 'fall') drops++; });
        field?.step(race);
      }
      race.step(FIXED_DT);
    }
    const theirLaps = theirs.map((l) => (l.length ? mean(l) : 999)).sort((a, b) => a - b);
    return { place: mine.out ? n + 1 : mine.place, out: mine.out, lap: mean(laps), walls, falls, empty, laps, drops, wrecks: field ? race.racers.filter((r) => r !== mine && r.out).length : 0, field: theirLaps, gap: race.order[0] === mine ? 0 : mine.finish - race.order[0]!.finish };
  };
  const names = people.split(',') as Person[];
  const alone = Object.fromEntries(names.map((who) => [who, drive(who, null, 3)]));
  console.log(`${id}: allein je Runde ${names.map((w) => `${w} ${alone[w]!.lap.toFixed(1)} s (${alone[w]!.walls} Banden, ${alone[w]!.falls} Stürze)`).join(', ')}`);
  for (const level of levels.split(',')) {
    const field: number[][] = []; let wrecks = 0; let drops = 0; let count = 0;
    const said = names.map((who) => {
      const runs = Array.from({ length: Number(races) }, (_, i) => drive(who, level, 3 + i * 5)); field.push(...runs.filter((r) => !r.out).map((r) => r.field));
      count += runs.length; wrecks += runs.reduce((n, r) => n + r.wrecks, 0); drops += runs.reduce((n, r) => n + r.drops, 0);
      const places = runs.map((r) => r.place).sort((a, b) => a - b); const share = (k: number): string => `${Math.round((places.filter((p) => p <= k).length / places.length) * 100)} %`;
      return `  ${who.padEnd(12)} Platz ${places.join(' ')} | Mittel ${mean(places).toFixed(1)}, Sieg ${share(1)}, Podium ${share(3)}, Rückstand ${mean(runs.filter((r) => !r.out).map((r) => r.gap)).toFixed(1)} s, Runden ${[0, 1, 2].map((k) => mean(runs.filter((r) => !r.out).map((r) => r.laps[k]!)).toFixed(1)).join(' ')}, Banden ${mean(runs.map((r) => r.walls)).toFixed(0)}, Stürze ${mean(runs.map((r) => r.falls)).toFixed(1)}, Energie leer ${runs.filter((r) => r.empty).length}`;
    });
    const at = (k: number): string => mean(field.map((f) => f[k]!)).toFixed(1);
    console.log(`${id} ${level}: Gegner je Runde: schnellster ${at(0)} s, Dritter ${at(2)} s, mittlerer ${at(n >> 1)} s, Vorletzter ${at(n - 2)} s, Ausfälle je Rennen ${(wrecks / count).toFixed(1)}, Stürze ${(drops / count).toFixed(1)}\n${said.join('\n')}`);
  }
}
