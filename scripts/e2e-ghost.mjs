// Prüft das Zeitfahren: ohne Ampel los, Runde um Runde ohne Halt, Bestzeit, und dass ihr Geist in der nächsten dieselbe Runde fährt.
// Gefahren wird im Zeitraffer, am Steuer sitzt der Fahrer der Gegner.
// node scripts/e2e-ghost.mjs   (BASE_URL überschreibt die Adresse, TRACK=mirage die Strecke)
import { chromium } from 'playwright-core';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5188';
const world = process.env.TRACK ?? 'saltglass';
const other = world === 'mirage' ? 'saltglass' : 'mirage';
const KEY = `maximum-velocity.trial.${world}.v1`;
const browser = await chromium.launch({ channel: 'chrome', args: ['--lang=en-US', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FEHL'} ${name} ${detail}`); };
const errors = [];
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  /** `share` = Tempo als Anteil der Spitze. */
  const open = async (glider, share, track = world, choice = 'solo') => {
    await page.goto(`${base}/?track=${track}&class=${choice}&glider=${glider}&freeze&level=4`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.velocity?.run, null, { timeout: 60000 });
    await page.evaluate(async (share) => {
      const { InputReader } = await import('/src/game/input.ts');
      const { Driver, courseOf } = await import('/src/sim/driver.ts');
      const { sim, race } = window.velocity;
      const options = { boost: true };
      const driver = new Driver(sim, courseOf(sim.track, sim.params), options);
      window.pace = (share) => { options.speedLimit = sim.params.maxSpeed * share; options.boost = share > 0.97; };
      window.pace(share);
      InputReader.prototype.drive = (out) => { if (race.phase === 'grid') driver.reset(); driver.read(out); out.throttle = window.idle ? 0 : race.phase === 'grid' ? 1 : out.throttle; };
      window.idle = true;
      window.velocity.step(0.1);
    }, share);
  };
  const read = () => page.evaluate((key) => {
    const { race, me, ghost, stint, sim, field, ship } = window.velocity;
    const text = (n) => document.querySelector(`[data-hud='${n}']`).textContent;
    const shown = (q) => getComputedStyle(document.querySelector(q)).visibility === 'visible';
    let saved = null;
    try { saved = localStorage.getItem(key); } catch { /* gesperrt */ }
    return {
      phase: race.phase, clock: race.clock, laps: race.laps, racers: race.order.length, finish: me.finish, no: stint.lap, last: stint.last, now: stint.time(race.clock), best: ghost.best?.time ?? 0, glider: ghost.best?.glider, target: ghost.target,
      seen: ghost.objects.map((o) => o.visible), form: ghost.hologram.form.name, apart: ghost.at ? ghost.at.distanceTo(ship.position) : -1, on: ghost.at !== null, way: sim.distance, v: sim.speed * 3.6, crowd: field.fleet.object.visible,
      saved, label: document.querySelector('[data-text="hud.lap"]').textContent, lap: text('lap'), gap: text('gap'), hint: text('eventHint'), message: text('message'), detail: text('detail'), time: text('time'), bestText: text('best'), lastText: text('last'),
      versus: document.querySelector('#game').dataset.versus, lamps: document.querySelector('#game').dataset.lamps, panel: document.querySelector('#game').dataset.panel, place: shown('.rank'), gapShown: shown('.versus .rank'),
    };
  }, KEY);
  const run = (seconds) => page.evaluate((s) => { window.velocity.run(s); window.velocity.step(0.1); }, seconds);
  /** Fährt weiter bis kurz hinter die nächste Linie, aus der Aufstellung bis ans Ende der ersten Runde. */
  const lap = async () => {
    await page.evaluate(() => { const { stint, run, step } = window.velocity; window.idle = false; const goal = Math.max(1, stint.lap) + 1; for (let i = 0; i < 1000 && stint.lap < goal; i++) run(0.1); step(0.1); });
    return read();
  };
  /** Aus den gezeigten Zeiten gerechnet, sonst ginge die Rechnung auf dem Bildschirm nicht auf. */
  const shown = (time, before) => { const gap = Math.round(time * 1000) - Math.round(before * 1000); return `${gap < 0 ? '\u2212' : '+'}${(Math.abs(gap) / 1000).toFixed(3)}`; };
  const restart = () => page.evaluate(() => { window.idle = true; window.velocity.restart(); window.velocity.step(0.1); });

  await open('limelight', 0.93);
  const a = await read();
  check('allein in der Aufstellung, noch keine Bestzeit', a.phase === 'grid' && a.racers === 1 && a.laps === Infinity && !a.crowd && a.best === 0 && a.saved === null && a.label === 'Lap' && a.lap === '1');
  check('der Hinweis lädt zur ersten Zeit ein', a.hint === 'Hit the throttle to set a time', a.hint);
  await page.evaluate(() => { window.idle = false; }); await run(0.3);
  const off = await read();
  const arch = await page.evaluate(() => window.velocity.scene.getObjectByName('ampel').material.uniforms.uGo.value);
  check('Gas, und es geht ohne Ampel los, auch am Tor', off.phase === 'green' && off.v > 5 && off.lamps === '0' && off.message === '' && arch === 0, `${off.v.toFixed(0)} km/h`);
  check('die Uhr wartet auf die Linie', off.no === 0 && off.way < 0 && off.time === '0:00.000', `${off.way.toFixed(0)} m, ${off.time}`);
  await run(5);
  const first = await read();
  check('ohne Bestzeit fährt kein Geist mit', first.no === 1 && first.now > 3 && first.v > 300 && !first.on && !first.seen.some(Boolean) && first.versus === 'none' && !first.gapShown && !first.place);
  const one = await lap();
  check('hinter der Linie geht es ohne Halt in die nächste Runde', one.last > 25 && one.no === 2 && one.lap === '2' && one.phase === 'green' && one.finish === 0 && one.panel === 'none' && one.v > 300 && one.now < 0.3, `${one.last.toFixed(3)} s, ${one.v.toFixed(0)} km/h`);
  check('die erste Zeit ist die Bestzeit', one.message === 'Best lap' && one.best === one.last && one.lastText === one.bestText && one.detail === one.bestText, one.detail);
  await run(6);
  const chased = await read();
  check('ihr Geist fährt schon in dieser Runde mit', chased.target === one.last && chased.on && chased.gapShown && chased.no === 2, chased.gap);
  check('die Fahrt liegt kurz hinter der Linie im Speicher, nicht genau auf ihr', one.saved === null && chased.saved?.length > 20000 && chased.saved.length < 100 * 1024, `${(chased.saved?.length / 1024).toFixed(0)} KB`);
  const two = await lap();
  check('fliegend ist die Runde schneller: neue Bestzeit mit Abstand', two.last < one.last && two.message === 'Best lap' && two.best === two.last && two.detail.includes(shown(two.last, one.last)), two.detail);
  await run(1.5);
  const after = await read();
  check('von der Linie an gilt der neue Geist', two.target === two.last && after.target === two.last && after.saved !== chased.saved);
  await page.evaluate(() => window.pace(0.85));
  const three = await lap();
  check('langsamer: die Bestzeit bleibt', three.last > two.last && three.message === 'Lap 3' && three.best === two.last && three.target === two.last && three.detail.includes(shown(three.last, two.last)), three.detail);
  await run(1.5);
  check('und bleibt auch im Speicher', (await read()).saved === after.saved);
  await page.evaluate(() => { window.idle = true; }); await page.keyboard.press('KeyR'); await page.evaluate(() => window.velocity.step(0.1));
  const anew = await read();
  check('R mitten in der Runde: sofort wieder am Start, gegen denselben Geist', anew.phase === 'grid' && anew.no === 0 && anew.lap === '1' && anew.time === '0:00.000' && anew.target === two.last && anew.last === 0);
  const four = await lap();
  check('und von dort geht es wieder ohne Ampel in fließende Runden', four.no === 2 && four.phase === 'green' && four.panel === 'none');
  await page.keyboard.press('Escape'); await page.evaluate(() => window.velocity.step(0.05));
  const halt = await page.evaluate(() => [...document.querySelectorAll('h2, h2 + p, .choices button')].filter((x) => x.offsetParent).map((x) => x.textContent));
  check('die Pause nennt alle Runden dieses Besuchs und die beste Zeit, dort hört man auf', halt[0] === 'Paused' && halt[1] === `4 laps, best ${two.bestText}` && halt.includes('Leave time trial'), halt.join(' | '));

  await open('undertow', 0.99);
  const b = await read();
  check('nach dem Neuladen wartet der Geist', b.target === two.last && b.bestText === two.bestText && b.hint === 'Hit the throttle to race your ghost' && !b.seen.some(Boolean), b.hint);
  await lap(); await run(5);
  const c = await read();
  check('er fährt im Gleiter der Bestzeit mit', c.on && c.glider && c.form.toLowerCase() === c.glider && c.gapShown && !c.place, `${c.form}, ${c.apart.toFixed(0)} m entfernt`);
  const sum = c.gap.replace('\u2212', '-');
  check('Vorzeichen und Farbe des Abstands passen zusammen', /^[+\u2212]\d+\.\d\d$/.test(c.gap) && (Number(sum) > 0 ? c.versus === 'behind' : c.versus === 'ahead'), c.gap);
  // Von Hand nachgerechnet: Wann war der Geist dort, wo der Spieler jetzt ist?
  const real = await page.evaluate(async () => {
    const { ghost, race, sim, stint } = window.velocity; const way = stint.way(sim); const clock = stint.time(race.clock); const { data } = ghost.best; const WAY = 11; const SIZE = 12;
    let i = 0; while (data[(i + 1) * SIZE + WAY] <= way) i++;
    const [p, q] = [data[i * SIZE + WAY], data[(i + 1) * SIZE + WAY]];
    return { hand: clock - (i + (way - p) / (q - p)) * 0.05, said: ghost.gap(way, clock) };
  });
  check('der Abstand stimmt', Math.abs(real.hand - real.said) < 0.002, `${real.hand.toFixed(3)} und ${real.said.toFixed(3)} s`);
  await lap();

  // Sturz: Die Uhr läuft weiter, es geht hinter der Stelle weiter
  await run(8); const before = await read();
  await page.evaluate(() => window.velocity.sim.lose('fall')); await run(2.2);
  const e = await read();
  check('nach einem Sturz geht es weiter, die Uhr läuft mit', e.phase === 'green' && e.no === before.no && e.v > 300 && Math.abs(e.now - before.now - 2.3) < 0.02, `${e.v.toFixed(0)} km/h`);
  await page.evaluate(() => window.velocity.sim.damage(1000)); await run(3);
  const dry = await read();
  check('ohne Energie beginnt er wieder in der Aufstellung, von der ersten Runde an', dry.no <= 1 && dry.last === 0 && dry.clock < 3, `Runde ${dry.no}`);
  const best = await page.evaluate(() => window.velocity.ghost.best.time);

  await open('undertow', 0.99, world, 'medium');
  const race = await read();
  check('im Rennen ist der Geist weg und das Feld da', race.racers === 30 && race.laps === 3 && race.crowd && race.target === 0 && race.label === 'Lap' && race.lap === '1/3' && race.place && !race.gapShown);
  await open('undertow', 0.99);
  check('zurück im Zeitfahren ist er wieder da', (await read()).target === best);

  await open('limelight', 1, other);
  check('jede Strecke hat ihre eigene Bestzeit', (await read()).best === 0);
  // Kaputter Speicher darf nichts verhindern
  await page.evaluate((key) => localStorage.setItem(key, '{"time":3,"glider":"x","length":1,"data":"AAAA"}'), KEY);
  await open('limelight', 1);
  check('Unlesbares im Speicher zählt nicht', (await read()).best === 0);
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('gesperrt'); } }));
  await open('limelight', 1);
  const barred = await lap(); await restart();
  const kept = await read();
  check('ohne Speicher gilt die Bestzeit für diesen Besuch', barred.message === 'Best lap' && kept.target === barred.last);
  check('keine Fehler in der Konsole', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
