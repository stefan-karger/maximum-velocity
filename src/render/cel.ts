import { BackSide, BufferAttribute, ShaderMaterial, Vector2, type BufferGeometry, type IUniform } from 'three';

/*
 * Comic-Look als Überzug, ohne die Modelle umzubauen. Er gilt den Gleitern: schwarzer Strich ringsum und Licht in drei klaren Tönen
 * (CEL in hull.ts). Strecke, Himmel und Wetter bleiben, wie sie sind: Jeder Versuch, auch sie zu stufen, sah schlechter aus.
 */

/** Die Striche sieht nur die große Kamera, nicht der Rückspiegel. */
export const INK_LAYER = 1;
/** So weit bekommt ein Gleiter einen Strich, in Metern bei 90 Grad Blickwinkel. Er läuft vorher aus, damit er nicht umspringt. */
export const INK_REACH = 48;
/** Strichbreite in Metern und Höhe des Bilds in Bildpunkten. */
export const pen: IUniform<Vector2> = { value: new Vector2(0.03, 1080) };

/**
 * Kontur eines Gleiters: dasselbe Netz noch einmal, etwas aufgeblasen und nur von innen gezeichnet. Der Strich hat eine feste Breite
 * in Metern und wird mit der Entfernung von selbst dünner. Unter einem Bildpunkt nimmt er dafür die dunkle Farbe des Lacks an, bis er ganz verschwindet.
 * In aOut.w steht, welcher Teil der Breite an dieser Stelle gilt.
 */
export const PEN_GLSL = /* glsl */ `
  uniform vec2 uPen; attribute vec4 aOut;
  /** Verschiebt einen Punkt in der Welt nach außen. Gibt zurück, wie deutlich der Strich dort ist. */
  float ink(inout vec3 w, vec3 to) {
    float away = max(-(viewMatrix * vec4(w, 1.0)).z, 0.1) / projectionMatrix[1][1]; float each = 0.5 * uPen.y / away; // Bildpunkte je Meter
    float wide = min(uPen.x * each, uPen.y * 0.0036); float full = smoothstep(0.45, 1.30, wide * 1080.0 / uPen.y); // auf kleinen Bildern im selben Abstand wie auf großen
    // Nah nie schmaler als gut ein Bildpunkt, auch wo die Richtung halb zur Kamera zeigt, sonst zerfällt er in Punkte
    vec3 d = normalize(cameraPosition - w); float lean = length(cross(to, d)) / max(length(to), 1e-4);
    float drawn = max(wide * aOut.w, mix(0.7, max(0.9, uPen.y * 0.0012), full) / max(lean, 0.5));
    w += to * (2.0 * drawn / each * (1.0 - smoothstep(${(INK_REACH * 0.72).toFixed(1)}, ${INK_REACH.toFixed(1)}, away)));
    return full;
  }`;

/** Richtung nach außen je Punkt, über alle Flächen gemittelt, die sich dort treffen. Mit den Normalen des Netzes risse die Kontur an jeder harten Kante auf. */
export function outward(g: BufferGeometry): BufferGeometry {
  if (g.hasAttribute('aOut')) return g;
  const p = g.getAttribute('position'); const n = g.getAttribute('normal'); const spots = new Map<number, { at: number[]; all: [number, number, number][] }>();
  const near = (x: number): number => Math.round(x * 2000) + 32768; // auf einen halben Millimeter genau, bis 16 m weit
  for (let i = 0; i < p.count; i++) {
    const k = (near(p.getX(i)) * 65536 + near(p.getY(i))) * 65536 + near(p.getZ(i)); let s = spots.get(k); if (!s) spots.set(k, s = { at: [], all: [] });
    s.at.push(i); const [x, y, z] = [n.getX(i), n.getY(i), n.getZ(i)]; if (!s.all.some((a) => a[0] * x + a[1] * y + a[2] * z > 0.98)) s.all.push([x, y, z]);
  }
  const out = new Int8Array(p.count * 4);
  for (const { at, all } of spots.values()) {
    const m = [0, 1, 2].map((k) => all.reduce((s, a) => s + a[k]!, 0)); const l = Math.hypot(...m) || 1; const u = m.map((x) => x / l);
    // An Ecken weiter hinaus, damit der Strich überall gleich breit bleibt. An Klingen nur halb so weit, sonst wäre er breiter als sie selbst
    const most = Math.min(...all.map((a) => a[0] * u[0]! + a[1] * u[1]! + a[2] * u[2]!)); const blade = most < 0.4; const least = blade ? 1 : Math.max(0.5, most);
    for (const i of at) out.set([...u.map((x) => Math.round((x / least) * 0.5 * 127)), blade ? 64 : 127], i * 4);
  }
  g.setAttribute('aOut', new BufferAttribute(out, 4, true)); return g;
}

export const penMaterial = (vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform>): ShaderMaterial => new ShaderMaterial({ name: 'kontur', side: BackSide, vertexShader, fragmentShader, uniforms: { ...uniforms, uPen: pen } });

/** Alle Lacke im Spiel, und ob sie gerade in klaren Tönen leuchten. Neue richten sich danach, sonst müsste die Grafikkarte sie mitten im Rennen noch einmal übersetzen. */
const paints = new Set<ShaderMaterial>();
let on = true;

/** Dieser Lack folgt ab jetzt dem Schalter in den Einstellungen. */
export function follow(paint: ShaderMaterial): ShaderMaterial {
  paints.add(paint);
  paint.addEventListener('dispose', () => paints.delete(paint));
  tint(paint);
  return paint;
}
function tint(paint: ShaderMaterial): void {
  if (on) paint.defines.CEL = 1; else delete paint.defines.CEL;
  paint.needsUpdate = true;
}

/** Klare Töne an oder aus. True, wenn sich etwas geändert hat: Dann muss alles neu übersetzt werden. */
export function step(yes: boolean): boolean {
  if (yes === on) return false;
  on = yes;
  paints.forEach(tint);
  return true;
}
