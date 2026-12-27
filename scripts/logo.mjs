// Zeichnet das Logo und alles, was daraus entsteht: Browser-Symbol, App-Symbole, Schriftzug, Laufschrift am Tor, Kopf fürs README, Bild zum Teilen.
// node scripts/logo.mjs   Braucht Chrome und ImageMagick (magick). Die Bilder dahinter sind Aufnahmen aus dem Spiel und liegen in design/logo/scenes.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const WHITE = '#F5F8FF';
const CYAN = '#22E0FF';
const PINK = '#FF2A9D';
const NIGHT = '#070A16';
const SLANT = Math.tan((12 * Math.PI) / 180);

const round = (v) => +v.toFixed(1);
const path = (points) => `M${points.map((p) => `${round(p[0])} ${round(p[1])}`).join('L')}Z`;
const lean = (points, dx = 0) => points.map(([x, y]) => [x + dx + (100 - y) * SLANT, y]);
/** Schneidet einen Umriss auf die Höhen von y0 bis y1 zu. Die Umrisse sind Vielecke, deshalb genügt das Kappen an zwei Geraden. */
function slice(ring, y0, y1) {
  const cut = (points, keep, y) => points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length];
    const cross = [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y];
    return keep(p) ? (keep(q) ? [p] : [p, cross]) : keep(q) ? [cross] : [];
  });
  return cut(cut(ring, (p) => p[1] >= y0, y0), (p) => p[1] <= y1, y1);
}
/** Eine Form aus mehreren Vielecken zwischen zwei Höhen, um dx verrutscht. */
const between = (rings, dx, y0, y1) => rings.map((r) => slice(r, y0, y1)).filter((r) => r.length > 2).map((r) => path(lean(r, dx))).join('');
/**
 * Die Bildstörung: `tear` sind Streifen von oben nach unten als Höhe und Versatz, hinter jedem verrutschten stehen Cyan links und Pink rechts.
 * `parts` sind Farbe und Vielecke. Die Streifen überlappen sich ein wenig, sonst blitzt an den Kanten der Grund durch.
 */
function glitch(parts, tear, ghost) {
  let y = 0;
  let behind = '';
  const front = parts.map(() => '');
  for (const [height, dx] of tear) {
    const end = Math.min(100, y + height + 1);
    if (dx) behind += [[-ghost, CYAN], [ghost, PINK]].map(([g, c]) => `<path fill="${c}" fill-rule="evenodd" d="${parts.map(([, rings]) => between(rings, dx + g, y, y + height)).join('')}"/>`).join('');
    parts.forEach(([fill, rings], i) => { front[i] += `<path fill="${fill}" fill-rule="evenodd" d="${between(rings, dx, y, end)}"/>`; });
    y += height;
  }
  return behind + front.join('');
}
const WHOLE = [[100, 0]];

/** Buchstaben auf 100 Einheiten Höhe: Breite, Umriss, Löcher. */
const LETTERS = {
  V: [90, [[0, 0], [30, 0], [46, 62], [62, 0], [92, 0], [64, 100], [28, 100]]],
  I: [28, [[0, 0], [28, 0], [28, 100], [0, 100]]],
  E: [78, [[0, 0], [78, 0], [72, 22], [27, 22], [27, 39], [66, 39], [60, 61], [27, 61], [27, 78], [78, 78], [72, 100], [14, 100], [0, 86]]],
  O: [88, [[18, 0], [70, 0], [88, 18], [88, 82], [70, 100], [18, 100], [0, 82], [0, 18]], [[34, 22], [54, 22], [61, 29], [61, 71], [54, 78], [34, 78], [27, 71], [27, 29]]],
  M: [110, [[0, 0], [27, 0], [55, 55], [83, 0], [110, 0], [110, 100], [85, 100], [85, 46], [64, 87], [46, 87], [25, 46], [25, 100], [0, 100]]],
  A: [88, [[29, 0], [59, 0], [88, 30], [88, 100], [62, 100], [62, 73], [26, 73], [26, 100], [0, 100], [0, 30]], [[40, 26], [48, 26], [62, 40], [62, 52], [26, 52], [26, 40]]],
  X: [86, [[0, 0], [30, 0], [43, 26], [56, 0], [86, 0], [60, 50], [86, 100], [56, 100], [43, 73], [30, 100], [0, 100], [26, 50]]],
  U: [84, [[0, 0], [27, 0], [27, 71], [34, 78], [50, 78], [57, 71], [57, 0], [84, 0], [84, 82], [66, 100], [18, 100], [0, 82]]],
  L: [58, [[0, 0], [27, 0], [27, 78], [58, 78], [52, 100], [14, 100], [0, 86]]],
  C: [80, [[18, 0], [80, 0], [74, 22], [34, 22], [27, 29], [27, 71], [34, 78], [80, 78], [74, 100], [18, 100], [0, 82], [0, 18]]],
  T: [82, [[0, 0], [86, 0], [80, 22], [56, 22], [56, 100], [29, 100], [29, 22], [0, 22]]],
  Y: [90, [[0, 0], [31, 0], [46, 29], [61, 0], [92, 0], [60, 52], [60, 100], [32, 100], [32, 52]]],
};
/** Enger, wo sich schräge Buchstaben voneinander wegdrehen. */
const KERN = { TY: -6, LO: -8, VE: -3, CI: 2 };
function letters(text, gap) {
  const rings = [];
  let x = 0;
  [...text].forEach((ch, i) => {
    const [width, ...own] = LETTERS[ch];
    rings.push(...own.map((r) => r.map(([a, b]) => [a + x, b])));
    x += width + gap + (KERN[ch + text[i + 1]] ?? 0);
  });
  return { rings, width: x - gap };
}
const VELOCITY = letters('VELOCITY', 17);
/** MAXIMUM ist gesperrt, bis beide Zeilen einen Block bilden. */
const MAXIMUM = letters('MAXIMUM', 13 + (VELOCITY.width - 9 - letters('MAXIMUM', 13).width) / 6);
const TEARS = [[[26, 0], [12, 8], [62, 0]], [[66, 0], [12, -8], [22, 0]]];
/** Klein bleibt von so feinen Rissen nur ein ausgefranster Rand. Dort verrutscht weniger, und die Farben stehen weiter vor. */
const TEARS_SMALL = [[[24, 0], [16, 4], [60, 0]], [[62, 0], [16, -4], [22, 0]]];
const LINE = 120;
const AIR = 12;
/** Mit Breite und Höhe, sonst zeichnet Firefox vor 120 ihn nicht auf eine Leinwand. */
const WORD_BOX = { width: round(VELOCITY.width + (LINE + 100) * SLANT + 2 * AIR), height: LINE + 100 + 2 * AIR };
function wordmark({ torn = true, ink = WHITE, defs = '', both = false } = {}) {
  const line = (word, i, [tears, ghost] = [TEARS, 5]) => `<g transform="translate(${round((1 - i) * LINE * SLANT)} ${i * LINE})">${glitch([[ink, word.rings]], torn ? tears[i] : WHOLE, ghost)}</g>`;
  // Beide Fassungen in einer Datei: Welche zu sehen ist, entscheidet die Breite, in der das Bild auf der Seite steht
  if (both) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-AIR} ${-AIR} ${WORD_BOX.width} ${WORD_BOX.height}"><style>.small{display:none}@media(max-width:260px){.large{display:none}.small{display:inline}}</style><g class="large">${line(MAXIMUM, 0)}${line(VELOCITY, 1)}</g><g class="small">${line(MAXIMUM, 0, [TEARS_SMALL, 9])}${line(VELOCITY, 1, [TEARS_SMALL, 9])}</g></svg>\n`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WORD_BOX.width}" height="${WORD_BOX.height}" viewBox="${-AIR} ${-AIR} ${WORD_BOX.width} ${WORD_BOX.height}">${defs}${line(MAXIMUM, 0)}${line(VELOCITY, 1)}</svg>\n`;
}
/** Die Laufschrift am Starttor: jedes Wort in seiner Hälfte, hinten schließt sie vorn an. src/screens/title/sign.ts hält sie auf den Wortmitten an. */
const BELT = 1860;
const marquee = () => {
  const put = (text, middle) => { const w = letters(text, 13); return `<g transform="translate(${round(middle - (w.width + 100 * SLANT) / 2)} 0)">${glitch([[WHITE, w.rings]], WHOLE, 0)}</g>`; };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${BELT}" height="108" viewBox="0 -4 ${BELT} 108">${put('MAXIMUM', BELT / 4)}${put('VELOCITY', (3 * BELT) / 4)}</svg>\n`;
};

/** Das Zeichen: ein M, dessen Mitte ein V ist. */
const V_SHAPE = [[26, 0], [32, 0], [63, 61], [97, 0], [104, 0], [104, 34], [78, 100], [54, 100], [26, 34]];
const MARK = [[WHITE, [[[0, 0], [26, 0], [26, 100], [9, 100], [0, 91]], [[104, 0], [121, 0], [130, 9], [130, 100], [104, 100]]]], [CYAN, [V_SHAPE]]];
const MARK_WIDTH = 130 + 100 * SLANT;
const MARK_TEARS = { fine: [[22, 0], [7, 5.5], [43, 0], [5, -4.5], [23, 0]], one: [[24, 0], [10, 4.5], [66, 0]], none: WHOLE };
const jpeg = (name) => `data:image/jpeg;base64,${readFileSync(`design/logo/scenes/${name}.jpg`, 'base64')}`;
/**
 * Ein Symbol von 512 Einheiten. `share` ist der Anteil des Zeichens an der Breite. Mit `scene` steht es auf der Strecke und spiegelt sich in ihr,
 * wie es dort die Ringe tun: senkrecht verwischt.
 */
function icon({ share, tear, scene = false, radius = 0, wet = 0.72 }) {
  const k = (512 * share) / MARK_WIDTH;
  const top = scene ? 246 - 50 * k : 256 - 50 * k;
  const place = (inner, more = '') => `<g transform="translate(${round((512 - MARK_WIDTH * k) / 2)} ${round(top)}) scale(${k.toFixed(4)})"${more}>${inner}</g>`;
  const lit = MARK.map(([fill, rings], i) => [i ? fill : scene ? 'url(#steel)' : fill, rings]);
  const back = scene ? `<defs>
    <linearGradient id="steel" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="${WHITE}"/><stop offset="1" stop-color="#C9D3EC"/></linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="11"/></filter>
    <filter id="shade" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#02030a" flood-opacity=".75"/></filter>
    <filter id="wet" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="3 15"/></filter>
    <filter id="feet" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="4 2.5"/></filter>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".75" stop-color="#000"/></linearGradient>
    <mask id="road" maskUnits="userSpaceOnUse" x="0" y="${round(top + 100 * k)}" width="512" height="200"><rect x="0" y="${round(top + 100 * k)}" width="512" height="${round(110 * k)}" fill="url(#fade)"/></mask></defs>
    <image href="${jpeg('icon')}" width="512" height="512"/>
    <g mask="url(#road)" opacity="${wet}" style="mix-blend-mode:screen"><g filter="url(#wet)"><g transform="translate(0 ${round(2 * (top + 100 * k))}) scale(1 -1)">${place(glitch(MARK, WHOLE, 0))}</g></g></g>
    <g filter="url(#feet)" opacity=".85">${place(`<path fill="#03050e" d="${MARK.flatMap(([, rings]) => rings).map((r) => path(lean(slice(r, 97, 100).map(([x, y]) => [x, y + 3.5])))).join('')}"/>`)}</g>
    <g filter="url(#glow)" opacity=".6">${place(glitch([MARK[1]], WHOLE, 0))}</g>` : '';
  const body = `<rect width="512" height="512" fill="${NIGHT}"/>${back}${place(glitch(lit, tear, 3.6), scene ? ' filter="url(#shade)"' : '')}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${radius ? `<clipPath id="corner"><rect width="512" height="512" rx="${radius}"/></clipPath><g clip-path="url(#corner)">${body}</g>` : body}</svg>\n`;
}
/** Bis 48 Pixel: nur das Zeichen, ohne Glitch und ohne Strecke. */
const small = icon({ share: 0.86, tear: MARK_TEARS.none, radius: 112 });

/** Der Name auf einer Aufnahme aus dem Spiel. Er spiegelt sich auf der nassen Bahn, `tilt` ist ihre Neigung im Bild. */
function poster({ scene, width, height, left, top, wide, tilt }) {
  const tall = (wide * WORD_BOX.height) / WORD_BOX.width;
  const area = `left:${left}px;top:${top}px;width:${wide}px`;
  const lit = `<linearGradient id="lit" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${LINE}" spreadMethod="repeat"><stop offset="0" stop-color="#DDF8FF"/><stop offset=".16" stop-color="${WHITE}"/><stop offset=".68" stop-color="${WHITE}"/><stop offset=".84" stop-color="#DDE5F8"/></linearGradient>`;
  return `<style>body{margin:0;overflow:hidden;background:${NIGHT}}body>*{position:absolute}img,.dim{inset:0;width:100%;height:100%}.name svg{display:block;width:100%;height:auto}</style>
  <svg width="0" height="0"><filter id="wet" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="${wide * 0.006} ${wide * 0.034}"/></filter></svg>
  <img src="${jpeg(scene)}">
  <div class="dim" style="background:radial-gradient(ellipse ${wide * 0.66}px ${wide * 0.36}px at ${left + wide * 0.56}px ${top + wide * 0.17}px,#050712b8,#05071280 45%,#05071200)"></div>
  <div class="name" style="${area};top:${top + tall * 0.915}px;transform:skewY(${tilt}deg) scaleY(-.95);filter:url(#wet);opacity:.62;mix-blend-mode:screen;-webkit-mask:linear-gradient(0deg,#000 0,#0008 22%,#0002 42%,transparent 60%)">${wordmark({ ink: '#4fd8ff' })}</div>
  <div class="name" style="${area};filter:blur(${wide * 0.026}px) saturate(1.6);opacity:.8">${wordmark({ ink: '#1c9dff' })}</div>
  <div class="name" style="${area};filter:drop-shadow(0 3px 9px #000c)">${wordmark({ ink: 'url(#lit)', defs: lit })}</div>`;
}
const BANNER = { scene: 'banner', width: 1600, height: 640, left: 918, top: 388, wide: 616, tilt: 1.6 };
const SHARE = { scene: 'share', width: 1200, height: 630, left: 668, top: 384, wide: 484, tilt: 1.8 };

for (const dir of ['design/logo', 'public', '.shots/bilder']) mkdirSync(dir, { recursive: true });
const files = { 'design/logo/icon-small.svg': small, 'design/logo/wordmark.svg': wordmark(), 'design/logo/wordmark-plain.svg': wordmark({ torn: false }), 'design/logo/wordmark-dark.svg': wordmark({ ink: NIGHT }), 'public/icon.svg': small, 'public/wordmark.svg': wordmark({ both: true }), 'public/marquee.svg': marquee() };
for (const [name, text] of Object.entries(files)) writeFileSync(name, text);

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const shot = async (html, width, height, to, more = []) => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(`<style>body{margin:0}body>svg:only-of-type{display:block;width:${width}px;height:${height}px}</style>${html}`);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete));
    const raw = `.shots/bilder/logo-${to.replace(/\W/g, '-')}.png`;
    await page.screenshot({ path: raw, omitBackground: true });
    await page.close();
    execFileSync('magick', [raw, '-strip', ...more, to]);
  };
  const { fine, one } = MARK_TEARS;
  await Promise.all([
    shot(small, 48, 48, 'public/icon-48.png'),
    shot(icon({ share: 0.76, tear: one, scene: true, wet: 0.4 }), 180, 180, 'public/icon-180.png'),
    shot(icon({ share: 0.76, tear: one, scene: true, radius: 112, wet: 0.4 }), 192, 192, 'public/icon-192.png'),
    shot(icon({ share: 0.72, tear: fine, scene: true, radius: 112 }), 512, 512, 'public/icon-512.png'),
    shot(icon({ share: 0.6, tear: fine, scene: true }), 512, 512, 'public/icon-mask-512.png'),
    shot(icon({ share: 0.72, tear: fine, scene: true, radius: 112 }), 1024, 1024, 'design/logo/icon.png'),
    shot(poster(SHARE), SHARE.width, SHARE.height, 'public/share.jpg', ['-quality', '88']),
    shot(poster(BANNER), BANNER.width, BANNER.height, 'docs/banner.jpg', ['-quality', '90']),
  ]);
} finally {
  await browser.close();
}
