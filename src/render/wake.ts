import { BufferAttribute, BufferGeometry, CustomBlending, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3, ZeroFactor } from 'three';
import { FOG_FRAGMENT, FOG_VERTEX, shared } from './shading';
import { SPOT } from './shadows';

/** Was die Gleiter von der Fahrbahn aufwirbeln: Wasser, Sand oder Schnee. Farbe linear, schon beleuchtet. */
export interface Loose { readonly tint: readonly [number, number, number]; readonly amount: number }

/** Schwebt er höher, wirbelt er nichts mehr auf, in Metern. */
export const HIGH = 3;
/** Wie viel er bei diesem Tempo aufwirbelt, 0 bis 1. `speed` in m/s. */
export const stirred = (speed: number): number => { const x = Math.min(1, Math.max(0, (speed - 40) / 190)); return x * x * (3 - 2 * x); };

/** So viele Gleiter wirbeln höchstens zugleich etwas auf, die nächsten zuerst, jeder in so vielen Schwaden. */
const SHOWN = 6;
const PUFFS = 20;
/** Weiter weg sieht man es nicht mehr, in Metern. */
const REACH = 170;

/**
 * Schwaden hinter den Gegnern, dicht über der Fahrbahn: links und rechts je eine Bahn, die nach hinten breiter wird und sich
 * auflöst. Sie folgen der Wölbung der Fahrbahn wie die Schatten, von denen auch die Lagen kommen. Ein Zeichenaufruf.
 */
export class Wake {
  readonly object: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly spots = new Float32Array(SHOWN * SPOT);
  private readonly power = new Float32Array(SHOWN);
  private readonly near = new Float32Array(SHOWN);
  private readonly tint = new Vector3();
  private count = 0;

  constructor() {
    const corner: number[] = []; const index: number[] = [];
    for (let i = 0; i < SHOWN * PUFFS; i++) {
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) corner.push(x, y, i);
      index.push(...[0, 1, 2, 0, 2, 3].map((k) => i * 4 + k));
    }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(corner), 3)); g.setIndex(index);
    this.object = new Mesh(g, new ShaderMaterial({
      name: 'gischt', transparent: true, depthWrite: false,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
      uniforms: { uAir: shared.uAir, uTime: shared.uTime, uSpot: { value: this.spots }, uPower: { value: this.power }, uTint: { value: this.tint } },
      vertexShader: /* glsl */ `
        uniform float uTime; uniform vec4 uSpot[${SHOWN * 4}]; uniform float uPower[${SHOWN}]; varying vec2 vUv; varying vec3 vPuff; ${FOG_VERTEX}
        void main() {
          int which = int(position.z) / ${PUFFS}; float n = mod(position.z, ${PUFFS}.0); int k = which * 4; float power = uPower[which];
          vec4 p = uSpot[k]; vec4 a = uSpot[k + 1]; vec4 b = uSpot[k + 2]; vec3 up = a.xyz; vec3 t = b.xyz; vec3 r = normalize(cross(t, up));
          float side = mod(n, 2.0) * 2.0 - 1.0; float run = uTime * 2.3 + n / ${PUFFS}.0 + float(which) * 0.37; float age = fract(run);
          float dice = fract(sin(floor(run) * 12.9898 + n * 78.233 + float(which) * 3.7) * 43758.5453); float dice2 = fract(dice * 7.31);
          // Es beginnt neben dem Heck, wird breiter, höher und dünner
          float size = 0.7 + 2.5 * sqrt(age); float back = 1.4 + 25.0 * age; float x = side * (1.1 + 1.5 * age + 1.0 * (dice - 0.5)); float high = 0.30 * size + 0.9 * dice2 * age;
          vec3 at = p.xyz + r * x - t * back + up * (high + 0.5 * (a.w * x * x + b.w * back * back)); vec4 seen = viewMatrix * vec4(at, 1.0);
          float turn = 6.283 * dice; mat2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
          vUv = position.xy; vFog = fogAt(at);
          vPuff = vec3(dice, power * smoothstep(0.0, 0.12, age) * (1.0 - age) * sqrt(1.0 - age) * smoothstep(9.0, 26.0, -seen.z) * smoothstep(${HIGH.toFixed(1)}, 1.2, p.w), age);
          seen.xy += m * position.xy * size; gl_Position = vPuff.y < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * seen;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uTint; varying vec2 vUv; varying vec3 vPuff; ${FOG_FRAGMENT}
        float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float noise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y); }
        void main() {
          float d = dot(vUv, vUv); if (d > 1.0) discard;
          float n = noise(vUv * 1.4 + vPuff.x * 40.0); float a = (1.0 - d) * (1.0 - d) * (0.45 + 0.75 * n) * vPuff.y;
          gl_FragColor = vec4(applyFog(uTint * (0.7 + 0.6 * n), vFog) * a, a);
        }`,
    }));
    this.object.name = 'gischt'; this.object.frustumCulled = false; this.object.visible = false; this.object.renderOrder = 1.5;
  }

  /** Einmal je Bild vor allen add(). */
  begin(loose: Loose | undefined): void {
    this.count = 0; this.object.visible = false;
    this.tint.set(...(loose?.tint ?? [0, 0, 0]));
  }

  /** `spots` ab `at` wie von Footing.under(), `power` 0 bis 1. */
  add(spots: Float32Array, at: number, power: number, from: Vector3): void {
    if (power < 0.04) return;
    const far = Math.hypot(spots[at]! - from.x, spots[at + 1]! - from.y, spots[at + 2]! - from.z);
    if (far > REACH) return;
    // Der Fernste weicht, wenn alle Plätze belegt sind
    let k = this.count;
    if (k === SHOWN) { k = 0; for (let i = 1; i < SHOWN; i++) if (this.near[i]! > this.near[k]!) k = i; if (this.near[k]! < far) return; } else this.count++;
    this.near[k] = far; this.power[k] = power * Math.min(1, (REACH - far) / 40);
    for (let i = 0; i < SPOT; i++) this.spots[k * SPOT + i] = spots[at + i]!;
    this.object.visible = true; this.object.geometry.setDrawRange(0, this.count * PUFFS * 6);
  }
}
