// Geht auf Deutsch durch das ganze Spiel und sucht nach Worten, die englisch geblieben sind.
// node scripts/e2e-language.mjs [rechner|quer|hoch]   (BASE_URL überschreibt die Adresse, SHOTS=Ordner legt von jedem Bildschirm ein Bild ab)
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright-core';
import { inCards, inGrid, inHangar, inTitle, inTracks, next } from './flow.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5188'; const shots = process.env.SHOTS; if (shots) mkdirSync(shots, { recursive: true });
const phone = (width, height) => ({ ...devices['iPhone 13'], viewport: { width, height }, screen: { width, height }, defaultBrowserType: undefined });
const VIEWS = { rechner: { viewport: { width: 1600, height: 900 } }, quer: phone(844, 390), hoch: phone(390, 844) };
const parts = process.argv[2] ? [process.argv[2]] : Object.keys(VIEWS);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
let failed = 0; const errors = [];
/** Worte, die nur in englischen Sätzen stehen. „Start“, „Boost“ und Namen gehören nicht dazu. */
const ENGLISH = /\b(the|and|or|of|to|your?|with|after|before|race|races|lap|laps|track|tracks|points?|place|time|best|last|next|back|done|on|off|sound|settings|behind|ahead|speed|energy|ghost|press|tap|leave|again|faster|slower|ready|empty|steer|brake|throttle|restart|paused?d|resume)\b/i;

async function run(name) {
  const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FEHL'} ${name}: ${what} ${detail}`); };
  const context = await browser.newContext({ ...VIEWS[name], locale: 'de-DE' }); const page = await context.newPage(); const touch = name !== 'rechner';
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  let n = 0; const all = new Set();
  /** Liest alles, was gerade zu sehen ist, auch für Vorlesende. */
  const look = async (where) => {
    const seen = await page.evaluate(() => {
      const list = []; const walk = document.createTreeWalker(document.querySelector('#game'), NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) { const { data, parentElement: e } = walk.currentNode; if (data.trim() && !e.closest('style') && e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) list.push(data.trim()); }
      return [...list, ...[...document.querySelectorAll('#game [aria-label]')].map((e) => e.ariaLabel)];
    });
    seen.forEach((s) => all.add(s)); const left = [...new Set(seen.filter((s) => ENGLISH.test(s)))];
    if (shots) await page.screenshot({ path: `${shots}/${name}-${String(n++).padStart(2, '0')}-${where}.png` });
    check(where, seen.length > 3 && !left.length, left.join(' | '));
  };
  const press = async (...keys) => { for (const k of keys) { await page.keyboard.press(k); await page.waitForTimeout(90); } };
  const panel = (kind) => page.waitForFunction((k) => document.querySelector('#game').dataset.panel === k, kind, { timeout: 15000 });
  const tap = async (q, text) => { const r = await page.locator(q, text ? { hasText: text } : undefined).first().boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await page.waitForTimeout(120); };

  await page.goto(`${base}/?level=2`); await inTitle(page); await page.waitForTimeout(700); await look('start');
  check('ein deutscher Browser bekommt Deutsch', await page.evaluate(() => document.documentElement.lang === 'de' && document.querySelector('.prompt').textContent.includes('Tippen') === (document.querySelector('#game').dataset.device === 'touch')));
  if (touch) await page.touchscreen.tap(190, 200); else await press('Space'); await inCards(page); await page.waitForTimeout(500); await look('karten');
  if (touch) await tap('.gear'); else await press('KeyO'); await panel('settings'); await page.waitForTimeout(200); await look('einstellungen');
  if (touch) await tap('.dial .value'); else await press('KeyD'); const english = await page.evaluate(() => [document.documentElement.lang, document.querySelector('#panel h2').textContent, document.querySelector('.choices button').textContent, document.querySelector('.go b').textContent]);
  if (touch) await tap('.dial .value'); else await press('KeyA'); check('die Sprache wechselt sofort, auch zurück', english.join() === (touch ? 'en,Settings,Done,Done' : `en,Settings,Done,${english[3]}`) && await page.evaluate(() => document.querySelector('#panel h2').textContent === 'Einstellungen'), english.join());
  if (touch) await tap('.go'); else await press('Escape'); await panel('none'); await page.waitForTimeout(200);
  if (touch) await tap('.podium'); else await press('KeyB'); await panel('times'); await page.waitForTimeout(200); await look('bestzeiten'); if (touch) await tap('.go'); else await press('Escape'); await panel('none'); await page.waitForTimeout(200);
  // Ein einzelnes Rennen
  if (touch) await tap('[data-mode=race] .card'); else await press('KeyD'); await page.waitForTimeout(300); await look('karten-rennen');
  await next(page); await inTracks(page); await page.waitForTimeout(700); await look('strecke');
  await next(page); await inHangar(page); await page.waitForTimeout(700); await look('gleiter');
  // Alle vier, danach steht wieder der erste da. Die Eigenart darf nicht an den Rand stoßen
  const wide = []; for (let i = 0; i < 4; i++) { if (touch) await page.touchscreen.tap(VIEWS[name].viewport.width * 0.92, VIEWS[name].viewport.height * 0.3); else await press('KeyD'); await page.waitForTimeout(350); await page.waitForFunction(() => !window.velocity.dark); wide.push(await page.evaluate(() => { const r = document.querySelector('.title .where').getBoundingClientRect(); return [document.querySelector('.title .name').textContent, Math.round(r.left), Math.round(innerWidth - r.right)]; })); if (i === 0) await look('gleiter-anderer'); }
  check('jede Eigenart passt ins Bild', new Set(wide.map((w) => w[0])).size === 4 && wide.every((w) => w[1] > 8 && w[2] > 8), JSON.stringify(wide));
  await next(page); await inGrid(page); await page.waitForTimeout(400); await look('aufstellung');
  if (touch) await next(page); else await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.velocity.race.clock > 3.5, null, { timeout: 20000 }); await page.waitForTimeout(100); await look('fahrt');
  for (const [where, change] of [['warnung', (z) => { z.sim.energy = 8; }], ['falsche-richtung', (z) => { z.sim.energy = 90; Object.defineProperty(z.game.race, 'wrongWayFor', { configurable: true, get: () => 9, set() {} }); }]]) { await page.evaluate(`(${change})(window.velocity)`); await page.waitForTimeout(150); await look(where); }
  check('die Warnung ist wirklich zu sehen', await page.evaluate(() => { const seen = document.querySelector('[data-hud=message]').textContent === 'Falsche Richtung'; delete window.velocity.game.race.wrongWayFor; window.velocity.game.race.wrongWayFor = 0; return seen; }));
  if (!touch) await page.keyboard.up('KeyW');
  if (touch) await tap('.hold'); else await press('Escape'); await panel('pause'); await page.waitForTimeout(500); await look('pause');
  if (touch) await tap('.go'); else await press('Enter'); await page.waitForFunction(() => document.querySelector('#game').dataset.panel === 'none', null, { timeout: 8000 });
  await finish(page, 2); await look('ziel');
  // Zeitfahren
  const again = async (mode, races = 0) => {
    await page.evaluate(([mode, races]) => {
      const race = (k) => [...Array(30)].map((_, i) => i - 1).sort((a, b) => ((a * 7 + k + 30) % 30) - ((b * 7 + k + 30) % 30));
      localStorage.setItem('maximum-velocity.mode.v1', mode); if (races) localStorage.setItem('maximum-velocity.cup.v1', JSON.stringify({ level: 'medium', glider: 'limelight', races: [7, 8, 9].slice(0, races).map(race) }));
    }, [mode, races]);
    await page.reload(); await inTitle(page); if (touch) await page.touchscreen.tap(190, 200); else await press('Space'); await inCards(page); await page.waitForTimeout(400);
  };
  const drive = async (place) => { if (touch) await next(page); else await page.keyboard.down('KeyW'); await page.waitForFunction(() => window.velocity.race.clock > 0.6, null, { timeout: 20000 }); if (!touch) await page.keyboard.up('KeyW'); await finish(page, place); };
  await again('time'); await next(page); await inTracks(page); await next(page); await inHangar(page); await next(page); await inGrid(page); await page.waitForTimeout(300); await look('aufstellung-zeit');
  // Keine Ziellinie mit Ergebnis: Die Runde wird im Vorbeifahren gemeldet, und die Pause sagt, wie es lief
  if (touch) await next(page); else await page.keyboard.down('KeyW'); await page.waitForFunction(() => window.velocity.stint.lap > 0, null, { timeout: 20000 });
  await page.evaluate(() => { const { stint, me: { sim } } = window.velocity; const goal = sim.track.length; stint.from -= 71; sim.odometer = goal - 100; sim.nextLine = goal; }); await page.waitForFunction(() => window.velocity.stint.lap > 1, null, { timeout: 20000 }); await page.waitForTimeout(400); await look('runde-zeit'); if (!touch) await page.keyboard.up('KeyW');
  if (touch) await tap('.hold'); else await press('Escape'); await panel('pause'); await page.waitForTimeout(500); await look('pause-zeit');
  // Im Cup: Zwischenstand und Siegerehrung aus einem gespeicherten Lauf
  await again('cup', 1); await next(page); await inGrid(page); await drive(2); await next(page); await panel('table'); await page.waitForTimeout(400); await look('zwischenstand');
  await again('cup', 3); await look('karten-cup'); await next(page); await inGrid(page); await page.waitForTimeout(300); await look('aufstellung-cup');
  await drive(2); await look('ziel-cup'); await next(page); await panel('honor'); await page.waitForFunction(() => document.querySelector('.honor'), null, { timeout: 15000 }); await page.waitForTimeout(1800); await look('ehrung');
  if (touch) await tap('#pads .choices button', 'Alle'); else await press('KeyD', 'KeyD', 'Enter'); await panel('table'); await page.waitForTimeout(300); await look('endstand');
  if (process.env.WORDS) console.log([...all].join('\n')); await context.close();
}
async function finish(page, place) {
  await page.evaluate((place) => { const { race, me } = window.velocity; const goal = race.laps * me.sim.track.length; race.racers.filter((r) => r !== me).forEach((r, i) => { r.sim.energy = 90; r.sim.odometer = i < place - 1 ? goal - 5 - i * 3 : goal - 900 - 30 * i; r.sim.lap = race.laps; r.sim.nextLine = goal; }); me.sim.energy = 90; me.sim.odometer = goal - 100; me.sim.lap = race.laps; me.sim.nextLine = goal; }, place);
  const touch = await page.evaluate(() => document.querySelector('#game').dataset.device === 'touch'); if (!touch) await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.velocity.me.finish > 0 && document.querySelector('#game').dataset.panel === 'result', null, { timeout: 20000 }); if (!touch) await page.keyboard.up('KeyW'); await page.waitForTimeout(1200);
}

for (const part of parts) await run(part);
if (errors.length) failed++; console.log(errors.length ? `FEHL Konsole: ${errors.slice(0, 3).join(' | ')}` : 'ok   keine Fehler in der Konsole');
await browser.close(); process.exitCode = failed ? 1 : 0;
