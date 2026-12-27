// Bestzeiten: Liste im Ziel des Zeitfahrens, schnellste Rennen je Klasse, der Bildschirm dafür.
// node scripts/e2e-times.mjs [tasten|finger]   (BASE_URL überschreibt die Adresse, SHOTS=Ordner legt Bilder ab)
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright-core';
import { inCards, inGrid, inHangar, inTitle, inTracks, next } from './flow.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5188'; const shots = process.env.SHOTS; if (shots) mkdirSync(shots, { recursive: true });
const phone = (width, height) => ({ ...devices['iPhone 13'], viewport: { width, height }, screen: { width, height }, defaultBrowserType: undefined });
const parts = process.argv[2] ? [process.argv[2]] : ['tasten', 'finger'];
const browser = await chromium.launch({ channel: 'chrome', args: ['--lang=en-US', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
let failed = 0; const errors = [];
const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FEHL'} ${what} ${detail}`); };
async function open(options, kept = {}) {
  const page = await (await browser.newContext(options)).newPage(); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript((kept) => { for (const [k, v] of Object.entries(kept)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); }, kept); return page;
}
const panel = (page, kind) => page.waitForFunction((k) => document.querySelector('#game').dataset.panel === k, kind, { timeout: 15000 });
/** Was auf dem Bildschirm steht: Strecke, Zeiten und Rennen. */
const sheet = (page) => page.evaluate(() => { const rows = (q) => [...document.querySelectorAll(q)].map((p) => [...p.children].map((e) => e.textContent).filter(Boolean).join(' ')); return { track: document.querySelector('.times h2 span').textContent, trial: rows('.times .trial p'), race: rows('.times section:not(.trial) p') }; });
/** Die Liste im Ziel, die eigene Zeile mit Stern. */
const result = (page) => page.evaluate(() => [...document.querySelectorAll('.results g g')].filter((g) => g.style.display !== 'none').map((g) => (g.classList.contains('me') ? '*' : '') + [...g.querySelectorAll('text')].map((t) => t.textContent).filter(Boolean).join(' ')));
const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
/** Stellt den Spieler kurz vor die Linie der letzten Runde, die Uhr steht dabei auf `clock`. */
async function finish(page, clock) {
  await page.waitForFunction(() => window.velocity.race.clock > 0.4, null, { timeout: 20000 });
  await page.evaluate((clock) => { const { race, me } = window.velocity; const goal = race.laps * me.sim.track.length; race.clock = clock; me.sim.odometer = goal - 60; me.sim.lap = race.laps; me.sim.nextLine = goal; race.racers.filter((r) => r !== me).forEach((r, i) => { r.sim.odometer = goal - 1500 - 30 * i; }); }, clock);
  await page.waitForFunction(() => window.velocity.me.finish > 0 && document.querySelector('#game').dataset.panel === 'result', null, { timeout: 20000 }); await page.waitForTimeout(1100);
  return page.evaluate(() => window.velocity.me.finish);
}
const text = (t) => `${Math.floor(Math.round(t * 1000) / 60000)}:${String(Math.floor(Math.round(t * 1000) / 1000) % 60).padStart(2, '0')}.${String(Math.round(t * 1000) % 1000).padStart(3, '0')}`;

async function tasten() {
  const page = await open({ viewport: { width: 1600, height: 900 } }, { 'maximum-velocity.mode.v1': 'time' });
  const press = async (...keys) => { for (const k of keys) { await page.keyboard.press(k); await page.waitForTimeout(90); } };
  await page.goto(`${base}/?level=3`); await inTitle(page); await press('Space'); await inCards(page); await page.waitForTimeout(300);
  await press('KeyB'); await panel(page, 'times'); const empty = await sheet(page);
  check('B zeigt die Bestzeiten, am Anfang nur Striche', empty.track === 'Saltglass Barrage' && empty.trial.length === 5 && empty.trial.every((r) => r.endsWith('–:––.–––')) && empty.race.length === 4, JSON.stringify(empty));
  const tour = []; for (let i = 0; i < 4; i++) { await press('KeyD'); tour.push((await sheet(page)).track); } await press('ArrowLeft'); const back = (await sheet(page)).track;
  check('links und rechts blättert im Kreis durch alle Strecken', new Set(tour).size === 4 && tour[3] === 'Saltglass Barrage' && back === tour[2], tour.join(', '));
  await press('KeyB'); await panel(page, 'none'); await press('KeyB'); await panel(page, 'times'); await press('Escape'); await panel(page, 'none'); await press('KeyB'); await panel(page, 'times'); await press('Enter'); await panel(page, 'none');
  check('B, Esc und Enter schließen sie, danach liegen die Karten wieder da', await page.evaluate(() => document.querySelector('#game').dataset.title === 'cards' && getComputedStyle(document.querySelector('#modes')).visibility === 'visible'));
  await page.locator('[data-ask=times]').click(); await panel(page, 'times'); await page.locator('.times .more').click(); await page.waitForTimeout(120); const clicked = (await sheet(page)).track; await page.locator('.choices button').click(); await panel(page, 'none');
  check('mit der Maus geht es auch', clicked === tour[0], clicked);
  // Zeitfahren
  await next(page); await inTracks(page); await next(page); await inHangar(page); await next(page); await inGrid(page); await page.keyboard.down('KeyW');
  const times = []; const lists = [];
  for (const clock of [52, 50, 51]) {
    times.push(await finish(page, clock)); lists.push(await result(page)); await shot(page, `zeitfahren-${times.length}`);
    await page.keyboard.up('KeyW'); await page.waitForTimeout(100); await press('Enter'); await page.waitForFunction(() => window.velocity.me.finish === 0); await page.waitForTimeout(200); await page.keyboard.down('KeyW');
  }
  const [a, b, c] = times.map(text);
  check('im Ziel steht die Liste, die eigene Zeit leuchtet darin', JSON.stringify(lists) === JSON.stringify([[`*1 Limelight ${a}`], [`*1 Limelight ${b}`, `2 Limelight ${a}`], [`1 Limelight ${b}`, `*2 Limelight ${c}`, `3 Limelight ${a}`]]), JSON.stringify(lists));
  await finish(page, 53); await page.keyboard.up('KeyW'); await press('Enter'); await page.waitForFunction(() => window.velocity.me.finish === 0); await page.waitForTimeout(200); await page.keyboard.down('KeyW'); await finish(page, 54); await page.keyboard.up('KeyW'); await press('Enter'); await page.waitForFunction(() => window.velocity.me.finish === 0); await page.waitForTimeout(200); await page.keyboard.down('KeyW');
  const slow = await finish(page, 58); const last = await result(page); await page.keyboard.up('KeyW'); await shot(page, 'zeitfahren-zu-langsam');
  check('wer es nicht unter die fünf schafft, steht mit Abstand darunter', last.length === 6 && last[5] === `*– Limelight ${text(slow)}` && !last.slice(0, 5).some((r) => r[0] === '*'), JSON.stringify(last));
  // Die Liste kennt eine schnellere Fahrt als der Geist: So ist es, wenn nur für ihn kein Platz mehr im Speicher war
  await press('Enter'); await page.waitForFunction(() => window.velocity.me.finish === 0); await page.waitForTimeout(200); const kept = await page.evaluate(() => { const all = { ...localStorage }; const key = 'maximum-velocity.times.saltglass-barrage.v1'; const board = JSON.parse(all[key]); board.trial = [{ ...board.trial[0], time: 40 }, ...board.trial.slice(0, 4)]; localStorage.setItem(key, JSON.stringify(board)); return all; });
  await page.keyboard.down('KeyW'); const between = await finish(page, 48); await page.keyboard.up('KeyW'); const words = await page.evaluate(() => ['result', 'resultGap'].map((n) => document.querySelector(`[data-hud=${n}]`).textContent)); const second = (await result(page))[1];
  check('schneller als der Geist, aber nicht als die Liste: kein Rekord, und der Abstand stimmt', words[0] === 'Finished' && words[1] === `${((Math.round(times[1] * 1000) - Math.round(between * 1000)) / 1000).toFixed(3)} s faster than your ghost` && second === `*2 Limelight ${text(between)}`, JSON.stringify([words, second]));
  await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v); }, kept);
  // Der Treffer leert die Energie in demselben Tick, in dem er über die Linie rutscht
  await press('Enter'); await page.waitForFunction(() => window.velocity.me.finish === 0); await page.waitForTimeout(200); await page.keyboard.down('KeyW'); await page.waitForFunction(() => window.velocity.race.clock > 0.4);
  const wreck = await page.evaluate(async () => { const { race, me: { sim }, me } = window.velocity; const key = 'maximum-velocity.times.saltglass-barrage.v1'; const before = localStorage.getItem(key); const goal = race.laps * sim.track.length; sim.odometer = goal - 60; sim.lap = race.laps; sim.nextLine = goal; let crossed = 0; const { step } = sim; sim.step = function (input) { step.call(this, input); if (this.lap > race.laps && !crossed) { crossed = this.lap; this.energy = 0; this.lose('energy'); } }; for (let i = 0; i < 300 && !crossed; i++) await new Promise(requestAnimationFrame); await new Promise((r) => setTimeout(r, 250)); delete sim.step; return { crossed, finish: me.finish, panel: document.querySelector('#game').dataset.panel, same: before === localStorage.getItem(key) }; });
  await page.keyboard.up('KeyW');
  check('wer auf der Ziellinie zerschellt, ist nicht angekommen und löscht keine Zeit', wreck.crossed > 0 && wreck.finish === 0 && wreck.panel !== 'result' && wreck.same, JSON.stringify(wreck));
  await page.reload(); await inTitle(page); await press('Space'); await inCards(page); await page.waitForTimeout(300); await press('KeyB'); await panel(page, 'times'); const full = await sheet(page); await shot(page, 'liste');
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  check('nach dem Neuladen steht alles in der Liste, mit Gleiter und Tag', full.trial[0] === `1 Limelight ${today} ${b}` && full.trial[1].endsWith(c) && full.trial[2].endsWith(a) && full.trial.length === 5 && !full.trial.some((r) => r.includes('–')), JSON.stringify(full.trial));
  check('die beste Runde ist dieselbe wie Platz 1, obwohl ihre Uhr anders lief', full.race[3] === `Best lap ${b}`, full.race[3]);
  await press('Escape'); await panel(page, 'none');
  // Rennen
  await press('KeyD', 'KeyD'); await next(page); await inTracks(page); await next(page); await inHangar(page); await next(page); await inGrid(page); await page.keyboard.down('KeyW'); const lines = [];
  for (const clock of [170, 160]) { lines.push([await finish(page, clock), await page.locator('[data-hud=resultDetail]').textContent()]); await shot(page, `rennen-${lines.length}`); await page.keyboard.up('KeyW'); await page.waitForTimeout(100); await press('Enter'); await page.waitForFunction(() => window.velocity.me.finish === 0); await page.waitForTimeout(200); await page.keyboard.down('KeyW'); } await page.keyboard.up('KeyW');
  check('im Rennen meldet das Ziel eine neue Bestzeit, sobald es etwas zu schlagen gab', lines[0][1].includes(`Time ${text(lines[0][0])}`) && lines[1][1].includes(`New best time ${text(lines[1][0])}`), JSON.stringify(lines));
  // Im Ziel lenkt der Autopilot weiter, seine Runden gehören ihm
  await page.keyboard.down('KeyW'); await finish(page, 180); await page.keyboard.up('KeyW');
  const cruise = await page.evaluate(async () => { const { me } = window.velocity; const { sim } = me; const best = () => [sim.bestLap, localStorage.getItem('maximum-velocity.best.saltglass-barrage.v1')].join(); const [before, lap] = [best(), sim.lap]; sim.bestLap = 99; window.velocity.game.race.bestBefore = 99; localStorage.setItem('maximum-velocity.best.saltglass-barrage.v1', '99'); sim.odometer = sim.nextLine - 30; while (sim.lap === lap) await new Promise(requestAnimationFrame); await new Promise((r) => setTimeout(r, 200)); const after = best(); const seen = document.querySelector('[data-hud=message]').textContent; [sim.bestLap] = before.split(',').map(Number); localStorage.setItem('maximum-velocity.best.saltglass-barrage.v1', before.split(',')[1]); return { after, seen }; });
  check('Runden des Autopiloten nach dem Ziel zählen nicht', cruise.after === '99,99' && !cruise.seen, JSON.stringify(cruise));
  await press('Escape'); await inTracks(page); await press('Escape'); await inCards(page); await page.waitForTimeout(300); await press('KeyB'); await panel(page, 'times'); const raced = await sheet(page); await shot(page, 'liste-rennen');
  check('sie steht in der Klasse, in der gefahren wurde', raced.race[1] === `Medium Limelight ${text(lines[1][0])}` && raced.race[0].includes('–') && raced.race[2].includes('–') && !raced.race[3].includes('–'), JSON.stringify(raced.race));
  await page.context().close();
}

async function finger() {
  const day = 86400000; const e = (time, glider, ago) => ({ time, glider, on: Date.now() - ago * day });
  const kept = { 'maximum-velocity.times.saltglass-barrage.v1': JSON.stringify({ trial: [e(47.318, 'limelight', 0), e(47.902, 'longshot', 1), e(48.077, 'parallax', 9), e(48.516, 'undertow', 40), { ...e(69.23, 'limelight', 0), on: 0 }], race: { easy: e(248.204, 'longshot', 3), medium: e(244.871, 'parallax', 1), hard: e(244.1, 'undertow', 1) } }), 'maximum-velocity.best.saltglass-barrage.v1': '45.906' };
  for (const [name, w, h, locale] of [['quer', 844, 390, 'en-US'], ['hoch', 390, 844, 'de-DE'], ['klein quer', 667, 331, 'de-DE'], ['klein hoch', 375, 553, 'de-DE']]) {
    const page = await open({ ...phone(w, h), locale }, kept); await page.goto(`${base}/?level=3`); await inTitle(page); await page.touchscreen.tap(w / 2, h / 3); await inCards(page); await page.waitForTimeout(300); await shot(page, `${name}-karten`);
    const apart = await page.evaluate(() => { const box = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.width ? r : null; }; const list = ['.podium', '.gear', '.tracks', '.sound', '.whole'].map(box).filter(Boolean); return list.every((a, i) => a.left >= 0 && a.right <= innerWidth && list.every((b, j) => i === j || a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top)) ? list.length : 0; });
    check(`${name}: die Tasten in der Ecke liegen frei nebeneinander`, apart >= 4, String(apart));
    await page.locator('.podium').tap(); await panel(page, 'times'); await page.waitForTimeout(200); await shot(page, `${name}-zeiten`); const seen = await sheet(page);
    const fits = await page.evaluate(() => { const out = []; const go = document.querySelector('.go').getBoundingClientRect(); for (const e of document.querySelectorAll('.times :is(small, h2 span, h3, p > *), .times button')) { const r = e.getBoundingClientRect(); if (!r.width) continue; if (r.left < 4 || r.right > innerWidth - 4 || r.top < 2 || r.bottom > innerHeight - 4) out.push(`${e.textContent} aus dem Bild`); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push(`${e.textContent} zu breit`); if (r.right > go.left && r.bottom > go.top + 4 && r.left < go.right) out.push(`${e.textContent} unter der Taste`); }
      for (const p of document.querySelectorAll('.times p')) { const k = [...p.children].filter((x) => x.textContent).map((x) => { const g = document.createRange(); g.selectNodeContents(x); return g.getBoundingClientRect(); }); for (let i = 1; i < k.length; i++) if (k[i].left < k[i - 1].right + 3) out.push(`${p.textContent} zu eng`); } return out; });
    check(`${name}: alles passt ins Bild`, !fits.length, fits.slice(0, 4).join(' | '));
    check(`${name}: die Zeiten stehen da`, seen.trial.length === 5 && seen.trial[4].startsWith('5 Limelight 1') && seen.race.length === 4 && seen.track === 'Saltglass Barrage', seen.trial[0]);
    await page.locator('.times .less').tap(); await page.waitForTimeout(150); const before = (await sheet(page)).track; await page.locator('.times .more').tap(); await page.waitForTimeout(150); const again = (await sheet(page)).track;
    check(`${name}: die Pfeile blättern`, before !== 'Saltglass Barrage' && again === 'Saltglass Barrage', before); await page.locator('.go').tap(); await panel(page, 'none'); await page.waitForTimeout(150);
    check(`${name}: die große Taste schließt sie`, await page.evaluate(() => document.querySelector('#game').dataset.stand === 'modes' && document.querySelector('#game').dataset.title === 'cards')); await page.context().close();
  }
}

const list = { tasten, finger };
for (const part of parts) await list[part]();
if (errors.length) failed++; console.log(errors.length ? `FEHL Konsole: ${errors.slice(0, 3).join(' | ')}` : 'ok   keine Fehler in der Konsole');
await browser.close(); process.exitCode = failed ? 1 : 0;
