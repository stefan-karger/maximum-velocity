import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Group, LineSegments, Mesh, ShaderMaterial, Vector3,
} from 'three';

/** So viele Stöße zu je `PER` Funken leben höchstens gleichzeitig. */
const BURSTS = 80;
const PER = 4;
/** Längste Lebensdauer in Sekunden. */
const LIFE = 0.42;
/** Lichtblitze bei Remplern: so viele zugleich, so lange in Sekunden. */
const FLASHES = 4;
const FLASH = 0.16;

/**
 * Funken beim Schrammen an der Bande und beim Boost: kurze Lichtstriche, glutorange oder blauweiß. Bei Remplern sind
 * alle glutorange und heller, dazu blitzt es an der Berührungsstelle.
 *
 * Die Bahnen rechnet der Vertex-Shader aus Ort, Tempo und Zeitpunkt des Stoßes. Es wird nie ein Puffer
 * nachgeladen: Punkte, die jedes Bild neu zur Grafikkarte gehen, ließen den Treiber eine Sekunde später
 * für 200 bis 600 ms hängen.
 */
export class Sparks {
  readonly object = new Group();
  private readonly lines: LineSegments;
  private readonly flash: Mesh;
  /** Je Blitz: Ort und Zeitpunkt, Tempo und Größe in Metern. */
  private readonly hitAt = new Float32Array(FLASHES * 4).fill(-1e6);
  private readonly hitVel = new Float32Array(FLASHES * 4);
  private hits = 0;
  private flashUntil = 0;
  /** Je Stoß: Ort und Zeitpunkt. */
  private readonly at = new Float32Array(BURSTS * 4).fill(-1e6);
  /** Je Stoß: Tempo der Funken und Streuung in m/s, negativ = Rempler. */
  private readonly vel = new Float32Array(BURSTS * 4);
  private readonly now = { value: 0 };
  /** Linien sind immer einen Bildpunkt breit. Auf feinen Bildschirmen gleicht mehr Licht das aus. */
  private readonly gain = { value: 1 };
  private next = 0;
  private until = 0;

  constructor() {
    const count = BURSTS * PER * 2;
    const seed = new Float32Array(count * 4);
    const slot = new Float32Array(count * 2);
    for (let i = 0; i < count; i += 2) {
      const r = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, Math.random()];
      for (const end of [0, 1]) {
        seed.set(r, (i + end) * 4);
        slot.set([Math.floor(i / 2 / PER), end], (i + end) * 2);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aSeed', new BufferAttribute(seed, 4));
    g.setAttribute('aSlot', new BufferAttribute(slot, 2));
    this.lines = new LineSegments(g, new ShaderMaterial({
      name: 'funken',
      uniforms: { uNow: this.now, uGain: this.gain, uAt: { value: this.at }, uVel: { value: this.vel } },
      vertexShader: /* glsl */ `
        uniform float uNow; uniform float uGain; uniform vec4 uAt[${BURSTS}]; uniform vec4 uVel[${BURSTS}];
        attribute vec4 aSeed; attribute vec2 aSlot; varying vec3 vC;
        void main() {
          vec4 at = uAt[int(aSlot.x)]; vec4 vel = uVel[int(aSlot.x)];
          float age = uNow - at.w;
          float left = 1.0 - age / (${LIFE} * (0.6 + 0.4 * aSeed.w));
          vec3 v = vel.xyz + aSeed.xyz * abs(vel.w);
          float hot = step(vel.w, 0.0);
          vC = mix(vec3(3.6, 1.5, 0.35), vec3(1.4, 2.6, 4.0), step(0.5, fract(aSeed.w * 7.0)) * (1.0 - hot)) * (1.0 + 1.6 * hot) * max(left, 0.0) * (1.0 - aSlot.y) * uGain;
          // Hinten hängt der Schweif von einer Hundertstelsekunde Flug. Erloschene Funken liegen außerhalb des Bilds
          gl_Position = left > 0.0 ? projectionMatrix * viewMatrix * vec4(at.xyz + v * (age - 0.011 * aSlot.y), 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
          // Dicht vor der Kamera verblassen, sonst zieht ein einzelner Funke einen Strich quer durchs Bild. Vor dem Himmel schon früher
          float high = 14.0 * max(0.0, gl_Position.y / max(gl_Position.w, 0.1)); vC *= smoothstep(2.0 + high, 6.0 + high, gl_Position.w);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC;
        void main() { gl_FragColor = vec4(vC, 1.0); }`,
      blending: AdditiveBlending, transparent: true, depthWrite: false,
    }));
    this.flash = this.flashes();
    this.lines.frustumCulled = this.flash.frustumCulled = false;
    this.object.add(this.lines, this.flash);
  }

  private flashes(): Mesh {
    const g = new BufferGeometry();
    const corner = new Float32Array(FLASHES * 12);
    const index: number[] = [];
    for (let i = 0; i < FLASHES; i++) {
      corner.set([-1, -1, i, 1, -1, i, 1, 1, i, -1, 1, i], i * 12);
      index.push(...[0, 1, 2, 0, 2, 3].map((k) => i * 4 + k));
    }
    g.setAttribute('position', new BufferAttribute(corner, 3));
    g.setIndex(index);
    return new Mesh(g, new ShaderMaterial({
      name: 'rempler',
      uniforms: { uNow: this.now, uAt: { value: this.hitAt }, uVel: { value: this.hitVel } },
      vertexShader: /* glsl */ `
        uniform float uNow; uniform vec4 uAt[${FLASHES}]; uniform vec4 uVel[${FLASHES}]; varying vec2 vP; varying float vLeft;
        void main() {
          vec4 at = uAt[int(position.z)]; vec4 vel = uVel[int(position.z)];
          float age = uNow - at.w;
          vLeft = 1.0 - age / ${FLASH};
          vP = position.xy;
          vec4 p = viewMatrix * vec4(at.xyz + vel.xyz * age, 1.0);
          // Etwas zur Kamera gerückt, sonst steckt der halbe Blitz im Rumpf
          p.xyz *= 1.0 - 1.6 / max(4.0, length(p.xyz));
          p.xy += position.xy * vel.w * (1.25 - 0.5 * vLeft);
          gl_Position = vLeft > 0.0 ? projectionMatrix * p : vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vP; varying float vLeft;
        void main() {
          float r = length(vP);
          // Heller Kern mit schmalen Strahlen
          float ray = max(0.0, 1.0 - 9.0 * min(abs(vP.x * 0.92 + vP.y * 0.39), abs(vP.y * 0.92 - vP.x * 0.39)));
          float core = exp(-r * r * 16.0) + 0.5 * ray * max(0.0, 1.0 - r);
          gl_FragColor = vec4(mix(vec3(4.0, 1.5, 0.3), vec3(5.0, 4.2, 3.0), core) * core * vLeft * vLeft * step(r, 1.0), 1.0);
        }`,
      blending: AdditiveBlending, transparent: true, depthWrite: false,
    }));
  }

  /** Höhe des gerechneten Bilds in Bildpunkten. */
  resize(height: number): void {
    this.gain.value = Math.min(2, Math.max(1, height / 1080));
  }

  /** Ein Stoß Funken. `keep` ist der Anteil des Tempos, den sie behalten, `spread` ihre Streuung in m/s. */
  emit(at: Vector3, vel: Vector3, normal: Vector3, keep: number, spread: number): void {
    const i = this.next * 4;
    this.next = (this.next + 1) % BURSTS;
    this.at.set([at.x, at.y, at.z, this.now.value], i);
    const push = Math.abs(spread) * 0.4;
    this.vel.set([vel.x * keep + normal.x * push, vel.y * keep + normal.y * push, vel.z * keep + normal.z * push, spread], i);
    this.until = this.now.value + LIFE;
  }

  /** Zwei Gleiter stoßen zusammen, `impact` in m/s. */
  clash(at: Vector3, vel: Vector3, normal: Vector3, impact: number): void {
    const i = this.hits * 4;
    this.hits = (this.hits + 1) % FLASHES;
    this.hitAt.set([at.x, at.y, at.z, this.now.value], i);
    this.hitVel.set([vel.x, vel.y, vel.z, 1.4 + Math.min(1.6, impact / 25)], i);
    this.flashUntil = this.now.value + FLASH;
    for (let k = 0; k < 4 + Math.min(6, impact / 6); k++) this.emit(at, vel, normal, 0.96, -(16 + 5 * k));
  }

  /** Vor `emit` aufrufen, neue Funken starten dann genau an ihrem Ort. */
  update(time: number): void {
    this.now.value = time;
    this.lines.visible = time < this.until;
    this.flash.visible = time < this.flashUntil;
  }
}
