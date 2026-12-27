// Misst die Leistung über eine Autopilot-Runde.
// node scripts/perf.mjs [--rivals 0,29] [--seconds 46] [--size 1920x1080] [--level n] [--vsync] [--boost] [--query mirror=0] [--phone 390x750] [--cpu 4]
// node scripts/perf.mjs --trial 4 --vsync: Zeitfahren mit so vielen Bestzeiten hintereinander, jede Runde etwas schneller als die davor. Gemessen wird die
//   ganze zweite Runde, von den anderen nur die Sekunden um die Linie, dazwischen läuft das Spiel vor. Braucht den Entwicklungsserver.
//
// --phone: Handy mit dreifacher Pixeldichte und Touch, dazu bremst --cpu den Prozessor so viele Male.
// Ohne Bildtakt (Standard):
//   Durchsatz  = Bilder pro Sekunde, so schnell der Rechner kann, mit HUD und Chrome.
//   Rechenzeit = Spielcode + Grafikkarte (Timer Query) je Bild, als liefe beides nacheinander. Vorsichtig
//                gerechnet und unabhängig davon, wie Chrome die Bilder verteilt.
//   Abstände   = Zeit zwischen zwei Bildern. Enthält auch Wartezeiten, wenn Chrome Bilder staut.
// --vsync: normaler Betrieb. Zählt, wie oft ein Bild den Takt des Bildschirms verpasst hat, also sichtbare Ruckler.
import { chromium } from 'playwright-core';
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const vsync = process.argv.includes('--vsync');
const boost = process.argv.includes('--boost'); // Autopilot zündet, wo es geht
const base = process.env.BASE_URL ?? 'http://127.0.0.1:5188';
const phone = arg('phone', '');
const cpu = Number(arg('cpu', 1));
const [w, h] = (phone || arg('size', '1920x1080')).split('x').map(Number);
const seconds = Number(arg('seconds', 46));
const level = arg('level', '');
const extra = arg('query', '');
const trial = Number(arg('trial', 0));
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--lang=en-US', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc', '--autoplay-policy=no-user-gesture-required',
    ...(vsync ? [] : ['--disable-gpu-vsync', '--disable-frame-rate-limit'])],
});
/** Fährt `trial` + 1 Runden, ohne Boost und jede etwas schneller. */
async function laps(page) {
  await page.evaluate(async () => {
    const [{ InputReader }, { Driver, courseOf }] = await Promise.all([import('/src/game/input.ts'), import('/src/sim/driver.ts')]);
    const { sim, stint, run } = window.velocity;
    const course = courseOf(sim.track, sim.params);
    const times = [];
    let lap = -1; let driver;
    InputReader.prototype.drive = (out) => {
      if (stint.lap !== lap) {
        if ((lap = stint.lap) > 1) times.push({ time: stint.last, best: stint.last === stint.best });
        driver = new Driver(sim, course, { boost: false, speedLimit: sim.params.maxSpeed * (0.86 + 0.025 * lap) });
      }
      driver.read(out);
    };
    /** Spult bis kurz vor die nächste Linie vor. */
    const skip = () => { window.__log = null; const { length } = sim.track; while (stint.way(sim) < length - 4 * sim.params.maxSpeed || !stint.lap) run(1 / 120); };
    window.laps = { times, skip };
  });
  const measure = (until) => page.evaluate((until) => new Promise((done) => {
    const { sim, stint } = window.velocity; const { log = [] } = window.laps; window.laps.log = log;
    setTimeout(() => {
      const from = log.length; window.__log = log;
      const timer = setInterval(() => { if (stint.lap < until || stint.way(sim) < 4 * sim.params.maxSpeed) return; clearInterval(timer); log[from].first = true; done(); }, 20);
    }, 400);
  }), until);
  await page.evaluate(() => window.laps.skip());
  await measure(3);
  for (let lap = 3; lap <= trial; lap++) {
    await page.evaluate(() => window.laps.skip());
    await measure(lap + 1);
  }
  const times = await page.evaluate(() => { window.__log = window.laps.log; return window.laps.times; });
  console.log(`Runden ${times.map(({ time, best }) => `${time.toFixed(2)}${best ? ' Bestzeit' : ''}`).join(', ')}`);
}
try {
  for (const rivals of arg('rivals', '0').split(',')) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, ...(phone ? { deviceScaleFactor: 3, isMobile: true, hasTouch: true } : {}) });
    if (cpu > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: cpu });
    page.on('pageerror', (e) => console.log('[Fehler]', e.message));
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      const open = []; let ext; window.__log = null;
      window.requestAnimationFrame = (cb) => raf((now) => {
        const log = window.__log; const k = window.velocity;
        if (!log || cb.name !== 'onAnimationFrame') return void cb(now);
        const gl = k.renderer.getContext(); ext ??= gl.getExtension('EXT_disjoint_timer_query_webgl2');
        while (open.length && gl.getQueryParameter(open[0].q, gl.QUERY_RESULT_AVAILABLE)) { const o = open.shift(); o.f.gpu = gl.getQueryParameter(o.q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(o.q); }
        const f = { t: now, js: 0, gpu: -1, s: k.sim.local.s, lap: k.stint.lap || k.sim.lap }; const q = gl.createQuery();
        const from = performance.now();
        gl.beginQuery(ext.TIME_ELAPSED_EXT, q); cb(now); gl.endQuery(ext.TIME_ELAPSED_EXT);
        f.js = performance.now() - from; open.push({ q, f }); log.push(f);
      });
    });
    await page.goto(`${base}/?${trial ? 'class=solo' : boost ? 'auto' : 'auto=calm'}&rivals=${rivals}${level ? `&level=${level}` : ''}${extra ? `&${extra}` : ''}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.velocity, null, { timeout: 60000 });
    await page.waitForTimeout(500);
    const heap0 = await page.evaluate(() => { window.gc?.(); window.__log = []; return performance.memory?.usedJSHeapSize ?? 0; });
    if (trial) await laps(page);
    else await page.waitForTimeout(seconds * 1000);
    const { log, heap, length, lv, size } = await page.evaluate(() => {
      const log = window.__log; const k = window.velocity; const packed = log.map((f) => [f.t, f.js, f.gpu, f.s, f.lap, f.first ? 1 : 0]);
      window.__log = null; log.length = 0; window.gc?.();
      return { log: packed, heap: performance.memory?.usedJSHeapSize ?? 0, length: k.sim.track.length, lv: k.quality.level, size: `${k.renderer.domElement.width}x${k.renderer.domElement.height}` };
    });
    // Das erste Bild nach dem Vorspulen hat keinen Vorgänger
    const all = log.slice(1).map(([t, js, gpu, s, lap, first], i) => ({ gap: t - log[i][0], js, gpu, cost: gpu < 0 ? -1 : js + gpu, s, lap, i, first })).filter((f) => !f.first);
    const timed = all.filter((f) => f.cost >= 0);
    const q = (list, key, p) => { const v = list.map((f) => f[key]).sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(v.length * p))]; };
    const span = all.reduce((a, f) => a + f.gap, 0);
    const worst = (list, key) => [...list].sort((a, b) => b[key] - a[key]).slice(0, 5).map((f) => `${f[key].toFixed(1)} ms in Runde ${f.lap} bei Meter ${f.s.toFixed(0)} (Code ${f.js.toFixed(1)}, Grafik ${f.gpu.toFixed(1)})`).join(', ');
    const dist = (list, key) => `Median ${q(list, key, 0.5).toFixed(1)} | p95 ${q(list, key, 0.95).toFixed(1)} | p99 ${q(list, key, 0.99).toFixed(1)} | max ${q(list, key, 1).toFixed(1)} ms`;
    console.log(`Gegner ${rivals}, Stufe ${lv}, ${size}, ${all.length} Bilder in ${(span / 1000).toFixed(0)} s, ${timed.length} mit Grafikzeit`);
    if (vsync) {
      const beat = q(all, 'gap', 0.5);
      const missed = all.filter((f) => f.gap > beat * 1.5);
      const lost = missed.reduce((n, f) => n + Math.round(f.gap / beat) - 1, 0); // in einem langen Abstand stecken mehrere
      console.log(`  Bildtakt ${beat.toFixed(1)} ms, verpasst: ${lost} Bilder${missed.length ? ` an ${missed.length} Stellen` : ''}${missed.length ? `, längste ${worst(missed, 'gap')}` : ''}`);
    } else {
      const secs = Array.from({ length: 12 }, () => [0, 0, 0]);
      for (const f of all) { const b = secs[Math.min(11, Math.floor((f.s / length) * 12))]; b[0] += f.gap; b[1]++; if (f.cost > b[2]) b[2] = f.cost; }
      console.log(`  Durchsatz:  Ø ${(1000 / (span / all.length)).toFixed(0)} fps, je Zwölftel der Strecke ${secs.map(([a, n]) => (n ? Math.round(1000 / (a / n)) : 0)).join(' ')}`);
      console.log(`  Abstände:   ${dist(all, 'gap')}, über 33,3 ms: ${all.filter((f) => f.gap > 33.3).length}`);
    }
    console.log(`  Rechenzeit: ${dist(timed, 'cost')}, über 33,3 ms: ${timed.filter((f) => f.cost > 33.3).length}`);
    console.log(`              davon Code ${dist(timed, 'js')}; Grafik ${dist(timed, 'gpu')}`);
    console.log(`  Teuerste:   ${worst(timed, 'cost')}`);
    console.log(`  Speicher nach der Runde, bereinigt: ${((heap - heap0) / 1e6).toFixed(2)} MB`);
    await page.close();
  }
} finally { await browser.close(); }
