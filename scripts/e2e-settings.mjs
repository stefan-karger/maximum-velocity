// Prüft die Einstellungen mit echten Tasten, Gamepad und Fingern: von den Karten und aus der Pause, was sie bewirken und dass sie bleiben.
// node scripts/e2e-settings.mjs [tasten|pause|finger]   (BASE_URL überschreibt die Adresse, ohne Angabe läuft alles)
import { chromium, devices } from 'playwright-core';
import { inCards, inGrid, inHangar, inTitle, last, next, toCards, toTracks } from './flow.mjs';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5188';
const parts = process.argv[2] ? [process.argv[2]] : ['tasten', 'pause', 'finger'];
const browser = await chromium.launch({ channel: 'chrome', args: ['--lang=en-US', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FEHL'} ${name} ${detail}`); };
const errors = [];
const watch = (page) => { page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); };
const read = (page) => page.evaluate(() => {
  const z = window.velocity; const g = z.game; const root = document.querySelector('#game');
  const seen = (q) => { const e = document.querySelector(q); return Boolean(e?.checkVisibility({ visibilityProperty: true, opacityProperty: true })); };
  return {
    panel: root.dataset.panel, title: root.dataset.title, rows: [...document.querySelectorAll('.dial')].map((d) => `${d.querySelector('b').textContent} ${d.querySelector('.meter') ? d.querySelectorAll('.lit').length : d.querySelector('.value').textContent}`),
    on: document.querySelector('.dial.on b')?.textContent, about: document.querySelector('.about')?.textContent, settings: { ...g.settings }, kept: localStorage.getItem('maximum-velocity.settings.v1'),
    scale: g.tuning.quality.current.scale, wide: document.querySelector('#view').width, blurs: z.fx.blurs, drawn: z.fx.camera.layers.isEnabled(1), mirror: seen('.mirror'), shown: z.rear.shown, cards: seen('#modes .card'), music: g.audio.music.level, sounds: g.audio.level, speaks: g.audio.speaks, muted: g.audio.muted, held: g.audio.speaker.held,
  };
});
/** Ein Druck je Bild. */
const press = async (page, ...keys) => { for (const k of keys) { await page.keyboard.press(k); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); } };
const opened = (page) => page.waitForFunction(() => document.querySelector('#game').dataset.panel === 'settings', null, { timeout: 10000 });
const panel = (page, kind) => page.waitForFunction((k) => document.querySelector('#game').dataset.panel === k, kind, { timeout: 10000 });

async function tasten() {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } }); watch(page); await last(page, 'race');
  await page.goto(`${base}/`); await toCards(page);
  await press(page, 'KeyO'); await opened(page); const a = await read(page);
  check('O öffnet die Einstellungen über den Karten', a.on === 'Language' && !a.cards && a.rows.join() === 'Language English,Graphics Auto,Cel shading On,Motion blur On,Rear mirror On,Music 10,Sounds 10,Announcer On', a.rows.join(', '));
  const tight = []; for (const [width, height] of [[1600, 900], [1280, 720], [1024, 768], [1920, 1080]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(150); tight.push(await page.evaluate(() => { const box = (q) => [...document.querySelectorAll(q)].at(-1).getBoundingClientRect(); const [row, note, done] = ['.dial', '.about', '.choices button'].map(box); return Math.round(Math.min(note.top - row.bottom, done.top - note.bottom)); })); } await page.setViewportSize({ width: 1600, height: 900 }); await page.waitForTimeout(150);
  check('Zeilen, Hinweis und „Done“ liegen frei untereinander', tight.every((gap) => gap >= 4), `mindestens ${tight.join(', ')} px Abstand`);
  await press(page, 'KeyS', 'KeyA'); const high = await read(page); await press(page, 'KeyA'); const medium = await read(page); await press(page, 'KeyA'); const b = await read(page);
  check('jede Stufe ändert das Bild sofort', [high, medium, b].map((x) => x.settings.detail).join() === 'high,medium,low' && high.wide === 1600 && medium.wide === 1120 && b.wide === 800, `${a.wide} von selbst, dann ${high.wide}, ${medium.wide} und ${b.wide} Bildpunkte breit`);
  await press(page, 'KeyA'); const round = await read(page); await press(page, 'KeyD'); check('Worte gehen im Kreis', round.settings.detail === 'auto' && (await read(page)).settings.detail === 'low', round.settings.detail);
  await press(page, 'KeyS', 'KeyD', 'KeyS', 'KeyA', 'KeyS', 'KeyD', 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'KeyS', ...Array(12).fill('KeyA'), 'KeyS', 'KeyA', 'KeyS', 'KeyS'); const c = await read(page);
  check('Regler haben zwei Enden, die Zeilen auch', c.on === 'Announcer' && c.rows.join() === 'Language English,Graphics Low,Cel shading Off,Motion blur Off,Rear mirror Off,Music 7,Sounds 0,Announcer Off', c.rows.join(', '));
  check('und alles wirkt sofort', Math.abs(c.music - 0.49) < 1e-9 && c.sounds === 0 && !c.speaks && !c.blurs && !c.shown && !c.drawn && a.drawn, JSON.stringify([c.music, c.sounds, c.speaks, c.blurs, c.shown, c.drawn]));
  await press(page, 'KeyW'); await page.keyboard.down('KeyD'); await page.waitForTimeout(700); await page.keyboard.up('KeyD'); const h = await read(page); await page.waitForTimeout(200); const still = await read(page);
  check('gehaltene Tasten laufen am Regler weiter, bis man loslässt', h.settings.sounds >= 3 && h.settings.sounds <= 9 && still.settings.sounds - h.settings.sounds <= 1, `${h.settings.sounds}, danach ${still.settings.sounds}`);
  await press(page, 'KeyM'); const mute = await read(page); await press(page, 'KeyA'); const loud = await read(page);
  check('ist der Ton aus, sagt es die Zeile, und der Regler schaltet ihn ein', mute.muted && mute.about.startsWith('Sound is off') && !loud.muted && !loud.about.startsWith('Sound is off'), `${mute.about} / ${loud.about}`);
  await press(page, 'KeyM', 'KeyW', 'KeyD', 'KeyD', 'KeyD', 'KeyD'); check('auch am Anschlag', !(await read(page)).muted); await press(page, ...Array(3).fill('KeyA'), 'KeyS', ...Array(12).fill('KeyA'));
  await press(page, 'Enter'); await panel(page, 'none'); await page.waitForTimeout(250); const d = await read(page);
  check('Enter führt zu den Karten zurück und wählt dort nichts', d.title === 'cards' && d.cards);
  await page.reload(); await inTitle(page); const e = await read(page);
  check('nach dem Neuladen gilt es noch', JSON.stringify(e.settings) === d.kept && e.wide === 800 && !e.blurs && !e.shown && !e.drawn && e.sounds === 0, e.kept);
  await toCards(page); await page.locator('.caps .cap:last-child').click(); await opened(page);
  const meter = await page.locator('.meter').first().boundingBox(); await page.mouse.click(meter.x + meter.width * 0.35, meter.y + meter.height / 2); await page.waitForTimeout(60); const half = await read(page);
  await page.locator('.dial .more').nth(4).click(); await page.waitForTimeout(60); await page.locator('.dial .value').nth(3).click(); await page.waitForTimeout(60); const f = await read(page);
  check('mit der Maus: Klick auf den Hinweis, in den Regler, auf Pfeil und Wort', half.settings.music === 4 && f.settings.mirror && f.settings.blur && f.on === 'Motion blur', `${half.settings.music}, ${f.rows.join(', ')}`);
  await page.mouse.move(meter.x + meter.width * 0.9, meter.y + 5); await page.mouse.down(); await page.waitForTimeout(60); const pulled = [(await read(page)).settings.music]; await page.mouse.move(meter.x + meter.width * 0.2, meter.y - 40, { steps: 4 }); await page.waitForTimeout(60); pulled.push((await read(page)).settings.music); await page.mouse.up(); await page.mouse.move(meter.x + meter.width * 0.6, meter.y); await page.waitForTimeout(60); pulled.push((await read(page)).settings.music);
  check('der Regler folgt dem Ziehen und bleibt beim Loslassen', pulled.join() === '9,2,2', pulled.join());
  await page.locator('.choices button').click(); await panel(page, 'none');
  await press(page, 'KeyO'); await opened(page); await press(page, 'Escape'); await panel(page, 'none'); check('Esc schließt sie, die Karten bleiben', (await read(page)).title === 'cards'); await press(page, 'KeyO', 'KeyO'); await page.waitForTimeout(100); check('O schließt sie auch', (await read(page)).panel === 'none');
  const auto = await browser.newPage({ viewport: { width: 1280, height: 720 } }); watch(auto); await auto.addInitScript(() => localStorage.setItem('maximum-velocity.settings.v1', JSON.stringify({ detail: 'low', cel: false, blur: false, mirror: false }))); await auto.goto(`${base}/?auto=calm`); await auto.waitForFunction(() => window.velocity?.racing); const m = await read(auto);
  check('Messfahrten fahren immer mit vollem Bild', m.settings.detail === 'auto' && m.blurs && m.shown && m.drawn); await auto.close();

  const pad = await browser.newPage({ viewport: { width: 1600, height: 900 } }); watch(pad); await last(pad, 'race');
  await pad.addInitScript(() => { window.pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [window.pad]; });
  const push = async (i) => { await pad.evaluate((n) => { window.pad.buttons[n].pressed = true; }, i); await pad.waitForTimeout(70); await pad.evaluate((n) => { window.pad.buttons[n].pressed = false; }, i); await pad.waitForTimeout(70); };
  await pad.goto(`${base}/`); await inTitle(pad); await push(0); await inCards(pad); await pad.waitForTimeout(100); await push(3); await opened(pad); for (let i = 0; i < 5; i++) await push(13); await push(14); const g = await read(pad); await push(1); await panel(pad, 'none');
  check('Gamepad: Y öffnet, Kreuz stellt, B schließt', g.settings.music === 9 && (await read(pad)).title === 'cards', g.rows.join(', ')); await pad.close(); await page.close();
}

async function pause() {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } }); watch(page); await last(page, 'race');
  await page.goto(`${base}/`); await toTracks(page); await next(page); await inHangar(page); await next(page); await inGrid(page);
  await page.keyboard.down('KeyW'); await page.waitForFunction(() => window.velocity.race.phase === 'green' && window.velocity.sim.speed > 60, null, { timeout: 20000 }); await page.keyboard.up('KeyW');
  await press(page, 'Escape'); await panel(page, 'pause'); const words = await page.evaluate(() => [...document.querySelectorAll('.choices button')].map((x) => x.textContent)); const before = await page.evaluate(() => window.velocity.race.clock);
  check('in der Pause stehen die Einstellungen zur Wahl', words.join() === 'Resume,Restart,Settings,Leave race', words.join(', '));
  await press(page, 'KeyS', 'KeyS', 'Enter'); await opened(page); const a = await read(page);
  check('dort ist der Ton wieder an, damit man den Regler hört', !a.held && a.on === 'Language');
  await press(page, 'KeyS', 'KeyA', 'KeyR'); await page.evaluate(() => window.dispatchEvent(new Event('blur'))); await page.waitForTimeout(150); const b = await read(page);
  check('R und ein anderes Fenster ändern daran nichts', b.panel === 'settings' && b.settings.detail === 'high' && b.wide === 1600, `${b.panel}, ${b.settings.detail}, ${b.wide}`);
  await press(page, 'KeyS', 'KeyS', 'KeyS', 'KeyA', 'Escape'); await panel(page, 'pause'); const c = await read(page); const on = await page.evaluate(() => document.querySelector('.choices .on').textContent);
  check('Esc führt zurück in die Pause, es ist wieder still und „Settings“ ist noch an der Reihe', c.held && !c.shown && on === 'Settings', on);
  await press(page, 'KeyW', 'KeyW', 'Enter'); await page.waitForFunction(() => document.querySelector('#game').dataset.panel === 'none', null, { timeout: 10000 }); await page.waitForTimeout(200); const d = await read(page); const after = await page.evaluate(() => window.velocity.race.clock);
  check('danach geht das Rennen an derselben Stelle weiter, ohne Spiegel', after > before && after < before + 1.5 && !d.mirror && !d.held, `${before.toFixed(2)} zu ${after.toFixed(2)} s`);
  await press(page, 'Escape'); await panel(page, 'pause'); await press(page, 'KeyO'); await opened(page); await press(page, 'KeyS', 'KeyD', 'Enter'); await panel(page, 'pause'); const e = await read(page);
  check('zurück auf Auto misst das Spiel neu', e.settings.detail === 'auto' && e.scale < 1, `${b.scale} zu ${e.scale}`); await page.close();
}

async function finger() {
  for (const [name, viewport] of [['quer', { width: 844, height: 390 }], ['hochkant', { width: 390, height: 844 }], ['klein quer', { width: 667, height: 331 }], ['klein hochkant', { width: 375, height: 553 }]]) {
    const context = await browser.newContext({ ...devices['iPhone 13'], viewport, screen: viewport, defaultBrowserType: undefined }); const page = await context.newPage(); watch(page); await last(page, 'race');
    const tap = async (q, i = 0, share = 0.5) => { const r = await page.locator(q).nth(i).boundingBox(); await page.touchscreen.tap(r.x + r.width * share, r.y + r.height / 2); await page.waitForTimeout(90); };
    await page.goto(`${base}/`); await toCards(page); await page.waitForTimeout(200); await tap('.gear'); await opened(page); await page.waitForTimeout(100);
    const boxes = await page.evaluate(() => { const go = document.querySelector('.go').getBoundingClientRect(); return [...document.querySelectorAll('.dial, .about')].map((d) => { const r = d.getBoundingClientRect(); const s = (d.querySelector('.less') ?? document.querySelector('.go')).getBoundingClientRect(); return { in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, free: r.right < go.left || r.bottom < go.top, big: Math.min(s.width, s.height) }; }); });
    check(`${name}: alles liegt im Bild, nichts unter „Done“, die Pfeile sind groß genug`, boxes.length === 9 && boxes.every((r) => r.in && r.free && r.big >= 34), `kleinster ${Math.min(...boxes.map((r) => r.big)).toFixed(0)} px`);
    await tap('.dial .less', 1); await tap('.meter', 1, 0.45); await tap('.dial .value', 7); const a = await read(page);
    check(`${name}: Pfeil, Regler und Wort lassen sich antippen`, a.settings.detail === 'high' && a.settings.sounds === 5 && !a.settings.voice, a.rows.join(', '));
    await tap('.go'); await panel(page, 'none'); await page.waitForTimeout(150); const b = await read(page); check(`${name}: „Done“ führt zu den Karten zurück`, b.title === 'cards' && b.cards);
    await next(page); await page.waitForFunction(() => window.velocity.choosing && !window.velocity.dark); await next(page); await inHangar(page); await next(page); await inGrid(page); await next(page); await page.waitForFunction(() => window.velocity.race.clock > 0.5, null, { timeout: 20000 });
    await tap('.hold'); await panel(page, 'pause'); await tap('#pads .choices button', 2); await opened(page); await page.waitForTimeout(150);
    const hit = await page.evaluate(() => [...document.querySelectorAll('.dial .value, .about')].filter((e) => { const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.bottom > innerHeight || (!e.matches('.about') && !(top && e.contains(top))); }).length);
    check(`${name}: auch aus der Pause ist jede Zeile zu sehen und zu treffen`, hit === 0, `${hit} verdeckt`); await tap('.dial .value', 7); await tap('.go'); await panel(page, 'pause'); check(`${name}: und „Done“ führt dorthin zurück`, (await read(page)).settings.voice); await context.close();
  }
}

for (const part of parts) await { tasten, pause, finger }[part]();
check('keine Fehler in der Konsole', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
process.exit(failed ? 1 : 0);
