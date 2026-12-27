import { AdditiveBlending, BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3, type PerspectiveCamera } from 'three';
import { shared, SHUT } from './shading';

type Rgb = readonly [number, number, number];

/** Was auf einer Strecke in der Luft liegt: Regen, Sand, Glut oder Eiskristalle. Farben linear. */
export interface Weather {
  /** So viele Teilchen sind im Stand zugleich in der Luft, höchstens `MOST`, und dieser Anteil davon noch bei voller Fahrt. */
  readonly count: number; readonly share: number;
  /** Eigenes Tempo in m/s, und wie weit sie dabei hin und her treiben, in Metern. */
  readonly wind: Rgb; readonly sway: number;
  /** Halbe Breite in Metern. In der Ferne nie schmaler als ein Bildpunkt. */
  readonly size: number;
  /** Farbe im Stand und als Strich in voller Fahrt. */
  readonly still: Rgb; readonly dash: Rgb;
  /** Wie stark sie flackern oder funkeln: 0 gar nicht, 1 meist dunkel mit kurzem Aufblitzen. */
  readonly twinkle: number;
  /** Anteil der Teilchen, die eine Leuchtfarbe der Stadt tragen. */
  readonly neon: number;
  /**
   * Schwerer als Luft: eine Schicht, so hoch in Metern (`BOX` muss ein Vielfaches davon sein), die so weit über die Kamera reicht.
   * Gilt bis zur vollen Fahrt. Ohne sie reicht es bis in den Himmel.
   */
  readonly layer?: { readonly tall: number; readonly top: number };
  /** Fällt es vom Himmel, bleibt es unter Dächern trocken. */
  readonly rain: boolean;
  /** Anteil, der schon im Stand zu sehen ist. Der Rest ist Staub, den erst die Fahrt sichtbar macht. Darf sich im Rennen ändern. */
  amount: number;
}

/** Mehr Teilchen hat keine Strecke. */
const MOST = 2400;
/** Kantenlänge des Würfels, in dem sie sich wiederholen, in Metern. Er liegt vor der Kamera, hinter ihr sieht sie niemand. */
const BOX = 78;
const AHEAD = 0.36 * BOX;
const STILL = new Vector3();
/** Farbe des Staubs, den man nur in Fahrt sieht. */
const DUST: Rgb = [1.0, 0.9, 0.78];

/**
 * Was in der Luft liegt. Im Stand fällt oder schwebt es, mit dem Tempo wird es zu Strichen, beim Boost länger, breiter und
 * blauweiß. Ein Zeichenaufruf, läuft komplett im Shader.
 */
export class Air {
  readonly object: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly drift = new Vector3();
  private readonly ahead = new Vector3();
  private open = 1;

  constructor() {
    const base = new Float32Array(MOST * 12);
    const end = new Float32Array(MOST * 12);
    const index = new Uint16Array(MOST * 6);
    let seed = 7;
    const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < MOST; i++) {
      const p = [rnd() * BOX, rnd() * BOX, rnd() * BOX];
      for (let k = 0; k < 4; k++) {
        base.set(p, (i * 4 + k) * 3);
        end.set([k >> 1, (k & 1) * 2 - 1, i], (i * 4 + k) * 3);
      }
      index.set([0, 2, 1, 1, 2, 3].map((k) => i * 4 + k), i * 6);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(base, 3));
    g.setAttribute('aEnd', new BufferAttribute(end, 3));
    g.setIndex(new BufferAttribute(index, 1));
    this.object = new Mesh(g, new ShaderMaterial({
      name: 'luft',
      uniforms: {
        uTime: shared.uTime, uMid: { value: new Vector3() }, uDrift: { value: this.drift }, uVel: { value: new Vector3() }, uWind: { value: new Vector3() }, uSize: { value: new Vector2(1600, 900) },
        uFast: { value: 0 }, uRush: { value: 0 }, uAlpha: { value: new Vector2() }, uSway: { value: 0 }, uWide: { value: 0.01 }, uFew: { value: new Vector2() }, uTwinkle: { value: 0 }, uLayer: { value: new Vector2() }, uNeon: { value: 0 },
        uStill: { value: new Vector3() }, uDash: { value: new Vector3() },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aEnd; // Anfang oder Ende, Seite, Nummer
        uniform float uTime; uniform vec3 uMid; uniform vec3 uDrift; uniform vec3 uVel; uniform vec3 uWind; uniform vec2 uSize;
        uniform float uFast; uniform float uRush; uniform vec2 uAlpha; uniform float uSway; uniform float uWide; uniform vec2 uFew; uniform float uTwinkle; uniform vec2 uLayer; uniform float uNeon; uniform vec3 uStill; uniform vec3 uDash;
        varying vec3 vC; varying vec3 vAt;
        void main() {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0.0); vAt = vec3(0.0);
          // uFew: so viele sind da, und so viele davon schon im Stand
          float dice = fract(aEnd.z * 0.618034); float here = 1.0 - smoothstep(uFew.x - 40.0, uFew.x, aEnd.z); if (here <= 0.0) return;
          float stuff = step(fract(aEnd.z * 0.754878), uFew.y); // sonst Staub
          vec3 box = vec3(${BOX.toFixed(1)}); vec3 mid = uMid; if (stuff > 0.5) { box.y = uLayer.x; mid.y = uLayer.y; } // Staub ist überall
          vec3 p = mod(position + uDrift - mid, box) - 0.5 * box; vec3 q = 2.0 * abs(p) / box; float rim = max(q.x, max(q.y, q.z));
          float turn = 6.2832 * dice; p += mid + uSway * vec3(sin(uTime * 1.1 + turn), sin(uTime * 0.7 + turn * 3.0), cos(uTime * 0.9 + turn * 5.0));
          float d = distance(p, cameraPosition);
          // Wer funkelt, ist meist dunkel und blitzt kurz auf
          float blink = 0.5 + 0.5 * sin(uTime * (2.0 + 5.0 * dice) + turn * 7.0); blink = mix(1.0, blink * blink * (0.35 + 3.4 * blink * blink * blink), uTwinkle);
          float seen = here * (1.0 - smoothstep(0.70, 1.0, rim)) * smoothstep(3.0, 11.0, d) * mix(stuff * uAlpha.x * blink, uAlpha.y, uFast);
          if (seen <= 0.002) return;
          mat4 m = projectionMatrix * viewMatrix; vec3 way = uVel - uWind * (1.0 - uFast);
          vec4 a = m * vec4(p, 1.0); vec4 b = m * vec4(p - way * mix(mix(0.045, 0.03, uFast), 0.055, uRush), 1.0);
          // Dicht vor der Kamera abschneiden, dahinter gibt es keine Richtung im Bild mehr
          if (a.w < 0.5) return;
          if (b.w < 0.4) b = mix(a, b, (a.w - 0.4) / (a.w - b.w));
          vec2 dash = (b.xy / b.w - a.xy / a.w) * uSize; float len = length(dash); vec2 along = len > 0.01 ? dash / len : vec2(0.0, 1.0); vec2 side = vec2(-along.y, along.x);
          vec4 at = mix(a, b, aEnd.x);
          // Breite in Bildpunkten: im Boost 5 cm, sonst genau einer, im Stand so breit wie das Teilchen
          float dot1 = max(1.0, uSize.y / 1080.0); float unit = projectionMatrix[1][1] * 0.5 * uSize.y / a.w;
          float body = mix(2.0 * uWide * (0.55 + 1.5 * dice * dice) * unit * stuff, 0.0, uFast); float wide = max(dot1, max(uRush * 0.05 * unit, body));
          float round = 1.0 - smoothstep(1.0, 3.0, len / wide);
          at.xy += (side * aEnd.y + along * (aEnd.x * 2.0 - 1.0) * round) * wide / uSize * at.w; gl_Position = at;
          vec3 hue = dice < 0.4 ? vec3(1.5, 0.16, 0.95) : dice < 0.75 ? vec3(0.10, 1.15, 1.40) : vec3(1.6, 0.62, 0.10); float lit = step(fract(aEnd.z * 0.569840), uNeon) * stuff;
          vec3 dust = vec3(${DUST.join(', ')}); vC = mix(mix(uStill, hue, lit), mix(dust, mix(uDash, hue, lit), stuff), uFast); vC = mix(vC, vec3(0.75, 1.35, 1.6), uRush * (1.0 - 0.65 * stuff)) * seen;
          vAt = vec3(aEnd.y * smoothstep(1.5, 3.0, wide / dot1), aEnd.x, round);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC; varying vec3 vAt;
        void main() {
          float x = vAt.y * 2.0 - 1.0; float long1 = mix(1.0 - vAt.y, 1.0 - x * x, vAt.z);
          gl_FragColor = vec4(vC * long1 * (1.0 - vAt.x * vAt.x), 1.0);
        }`,
      blending: AdditiveBlending, transparent: true, depthWrite: false,
    }));
    this.object.name = 'luft';
    this.object.frustumCulled = false;
  }

  /** Größe des gerechneten Bilds in Bildpunkten. */
  resize(width: number, height: number): void {
    (this.object.material.uniforms.uSize!.value as Vector2).set(width, height);
  }

  /** Für Bildschirme, auf denen die Kamera fast steht. */
  rest(cam: PerspectiveCamera, weather: Weather, dt: number): void {
    this.update(cam, STILL, 0, 0, weather, dt);
  }

  /** `vel` in m/s, `speed` als Anteil der Höchstgeschwindigkeit, `rush` = Boost von 0 bis 1. */
  update(cam: PerspectiveCamera, vel: Vector3, speed: number, rush: number, weather: Weather, dt: number): void {
    const { drift, ahead, object: { geometry, material: { uniforms: u } } } = this;
    const { count, share, wind, sway, size, still, dash, twinkle, neon, layer, rain, amount } = weather;
    this.object.visible = true;
    const wrap = (x: number, v: number): number => (x + v * dt) % BOX;
    drift.set(wrap(drift.x, wind[0]), wrap(drift.y, wind[1]), wrap(drift.z, wind[2]));
    (u.uMid!.value as Vector3).copy(cam.position).addScaledVector(cam.getWorldDirection(ahead), AHEAD);
    (u.uVel!.value as Vector3).copy(vel);
    (u.uWind!.value as Vector3).set(...wind);
    (u.uStill!.value as Vector3).set(...still);
    (u.uDash!.value as Vector3).set(...dash);
    const fast = Math.min(1, Math.max(0, (speed - 0.06) / 0.5));
    this.open += ((rain ? (shared.uOpen.value - SHUT) / (1 - SHUT) : 1) - this.open) * (1 - Math.exp(-6 * dt));
    u.uFast!.value = fast;
    u.uRush!.value = rush;
    (u.uAlpha!.value as Vector2).set(this.open, Math.min(0.5, Math.max(0, speed - 0.10) * 0.85));
    shared.uRain.value = rain ? this.open * (1 - fast) : 0;
    u.uSway!.value = sway;
    u.uWide!.value = size;
    const shown = count * (1 + (share - 1) * fast);
    (u.uFew!.value as Vector2).set(shown, amount);
    u.uTwinkle!.value = twinkle;
    // In voller Fahrt sind es Striche, die überall vorbeiziehen: Im Looping stünde die Schicht sonst quer und bliebe leer
    const flat = fast < 1 && layer;
    (u.uLayer!.value as Vector2).set(flat ? flat.tall : BOX, flat ? cam.position.y + flat.top - flat.tall / 2 : (u.uMid!.value as Vector3).y);
    u.uNeon!.value = neon;
    geometry.setDrawRange(0, Math.ceil(shown) * 6);
  }
}
