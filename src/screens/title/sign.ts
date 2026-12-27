import { AdditiveBlending, BoxGeometry, CanvasTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, NoColorSpace, PlaneGeometry, RepeatWrapping, ShaderMaterial, type IUniform, type Texture } from 'three';
import type { Track } from '../../track/track';
import type { World } from '../../worlds/types';

/** Das Band aus marquee.svg, seine Länge in Einheiten der Schrift (100 = Buchstabenhöhe), und wo darauf die Mitte jedes Worts liegt. */
const BAND = { long: 1860, tall: 108, words: [0.25, 0.75] } as const;
/** Meter je Einheit. Ist die Tafel dafür zu flach, füllen die Buchstaben diesen Teil ihrer Höhe. */
const UNIT = 0.03575;
const FILL = 0.84;
/** Auf der Textur bleibt oben und unten Platz für den Schein. */
const ROOM = 1.95;
/** So viel bleibt an jedem Ende der Tafel frei, in Metern. */
const EDGE = 0.7;
/** Der Name läuft Wort für Wort: So lange steht eines, so lange braucht der Wechsel, und so lange reißt es beim Anhalten, in Sekunden. */
const REST = 1.4;
const SLIDE = 0.45;
const TORN = 0.16;
/** Wer weniger Bewegung wünscht, sieht die Wörter hart wechseln, nach so vielen Sekunden. */
const SWAP = 2.5;
/** Dann zündet das Neon, da ist die Blende halb offen. Und so lange braucht es dafür, in Sekunden. */
const DARK = 0.35;
const STRIKE = 0.8;

/** Der Name des Spiels als Neonschild am Starttor, links Cyan, rechts Pink. Hängt vor der Tafel, die dort im Rennen zu sehen ist. */
export class GateSign {
  readonly object = new Group();
  /** Der Schriftzug ist geladen. Kommt er nicht, bleibt die Tafel vom Rennen zu sehen. */
  readonly ready: Promise<void>;
  private readonly power: IUniform<number> = { value: 0 };
  /** Stelle des Bands in der Mitte der Tafel, 1 = einmal herum. Dazu, wie viel davon auf die Tafel passt, und wie stark es gerade reißt. */
  private readonly at: IUniform<number> = { value: BAND.words[0] };
  private readonly span: IUniform<number> = { value: 0.5 };
  private readonly torn: IUniform<number> = { value: 0 };
  /** So lange läuft das Band schon, in Sekunden. */
  private clock = 0;
  private readonly neon: Mesh;
  private readonly board = new Mesh(new BoxGeometry(1, 1, 0.3), new MeshBasicMaterial({ color: 0x04050b }));

  constructor() {
    const word = wordTexture();
    const neon = this.neon = new Mesh(new PlaneGeometry(1, BAND.tall * ROOM), new ShaderMaterial({
      name: 'neon', uniforms: { uWord: { value: word.texture }, uPower: this.power, uAt: this.at, uSpan: this.span, uTorn: this.torn }, transparent: true, depthWrite: false, blending: AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D uWord; uniform float uPower, uAt, uSpan, uTorn; varying vec2 vUv;
        void main() {
          float y = ((1.0 - vUv.y) * ${ROOM.toFixed(2)} - ${((ROOM - 1) / 2).toFixed(3)}) * ${BAND.tall.toFixed(1)} - 4.0;
          float x = uAt + (vUv.x - 0.5) * uSpan; float pink = step(0.5, fract(x)); // genau zwischen den Wörtern
          // Beim Einrasten reißt das Wort kurz an demselben Streifen wie in der Wortmarke
          float tear = mix(step(26.0, y) * step(y, 38.0), -step(66.0, y) * step(y, 78.0), pink) * uTorn / ${BAND.long.toFixed(1)};
          vec2 at = vec2(x - tear * 14.0, vUv.y);
          vec4 t = texture2D(uWord, at); // Rot = Buchstaben, Grün = Schein darum
          vec3 tint = mix(vec3(0.10, 1.05, 1.35), vec3(1.45, 0.08, 0.72), pink);
          vec3 ghost = abs(tear) > 0.0 ? texture2D(uWord, at - vec2(0.0043, 0.0)).r * vec3(1.6, 0.05, 0.75) + texture2D(uWord, at + vec2(0.0043, 0.0)).r * vec3(0.05, 1.1, 1.5) : vec3(0.0);
          float open = smoothstep(0.0, 0.035, vUv.x) * smoothstep(1.0, 0.965, vUv.x);
          gl_FragColor = vec4((t.r * (vec3(1.5) + tint * 0.9) + (1.0 - t.r) * ghost + t.g * tint * 0.55) * uPower * open, 1.0);
        }`,
    }));
    neon.name = 'neon';
    this.object.visible = false;
    this.ready = word.ready.then(() => { this.object.visible = true; }, () => {});
    neon.position.z = 0.3;
    this.object.add(this.board, neon);
  }

  hang(track: Track, { high, out, wide, tall }: World['gate']): void {
    const { pos, tangent } = track.frameAt(0);
    const { object } = this;
    this.clock = 0;
    this.board.scale.set(wide, tall, 1);
    const unit = Math.min(UNIT, (tall * FILL) / 100);
    this.neon.scale.set(wide - 2 * EDGE, unit, 1);
    this.span.value = (wide - 2 * EDGE) / unit / BAND.long;
    object.position.copy(pos).addScaledVector(tangent, -out);
    object.position.y += high;
    object.lookAt(object.position.clone().sub(tangent));
  }

  /** Bringt das Band auf das nächste ganze Wort: So steht es, solange das Bild steht. */
  settle(): void {
    const beat = REST + SLIDE;
    const n = Math.floor(this.clock / beat);
    this.clock = Math.max(this.clock > (n + 1) * beat - SLIDE / 2 ? (n + 1) * beat + TORN : Math.min(this.clock, (n + 1) * beat - SLIDE), n ? n * beat + TORN : 0);
  }

  /** Zündet beim ersten Anblick mit zwei kurzen Aussetzern, brennt dann fast ruhig und läuft um `dt` weiter. `age` = seit er zu sehen ist, in Sekunden. `still` lässt Zünden, Schieben und Reißen weg. */
  update(age: number, dt: number, time: number, still: boolean): void {
    if (still || age > DARK + STRIKE) this.clock += dt;
    const { at, torn } = still ? { at: BAND.words[Math.floor(this.clock / SWAP) % 2]!, torn: 0 } : place(this.clock);
    this.at.value = at % 1;
    this.torn.value = torn;
    if (still) {
      this.power.value = 1;
      return;
    }
    const lit = age - DARK;
    const dip = (at: number, over: number): number => (lit > at && lit < at + over ? 0.12 : 1);
    this.power.value = Math.max(0, Math.min(1, lit / 0.12)) * (lit < STRIKE ? dip(0.2, 0.09) * dip(0.48, 0.14) : 1) * (1 + 0.03 * Math.sin(time * 9.1));
  }
}

/** Wo das Band nach `t` Sekunden steht. */
function place(t: number): { at: number; torn: number } {
  const [first, second] = BAND.words;
  const beat = REST + SLIDE;
  const n = Math.floor(t / beat);
  const into = t - n * beat;
  const word = (k: number): number => Math.floor(k / 2) + (k % 2 ? second : first);
  const x = Math.min(1, Math.max(0, (into - REST) / SLIDE));
  return { at: word(n) + (word(n + 1) - word(n)) * x * x * x * (x * (x * 6 - 15) + 10), torn: n > 0 && into < TORN ? 1 - into / TORN : 0 };
}

function wordTexture(): { texture: Texture; ready: Promise<void> } {
  const width = 4096;
  const height = Math.round((width / BAND.long) * BAND.tall * ROOM);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  const image = new Image();
  image.src = 'marquee.svg';
  const ready = image.decode().then(() => {
    const g = canvas.getContext('2d')!;
    const w = width;
    const h = height / ROOM;
    const letters = (color: string): HTMLCanvasElement => sheet(width, height, (c) => {
      c.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = color;
      c.fillRect(0, 0, width, height);
    });
    const green = letters('#0f0');
    g.fillStyle = '#000';
    g.fillRect(0, 0, width, height);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(letters('#f00'), 0, 0);
    g.drawImage(soft(green, 16), 0, 0, width, height);
    g.globalAlpha = 0.63;
    g.drawImage(soft(green, 46), 0, 0, width, height);
    texture.needsUpdate = true;
  });
  return { texture, ready };
}

function sheet(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  return canvas;
}

/** Weichgezeichnet und auf ein Viertel verkleinert. Safari kennt keine Filter auf der Leinwand, darum aus versetzten Kopien: erst quer, dann hoch. */
function soft(source: HTMLCanvasElement, blur: number): HTMLCanvasElement {
  const width = source.width / 4;
  const height = Math.round(source.height / 4);
  const taps = Array.from({ length: 13 }, (_, i) => (i - 6) * 0.42);
  const sum = taps.reduce((s, t) => s + Math.exp(-t * t / 2), 0);
  const pass = (from: HTMLCanvasElement, across: number, down: number): HTMLCanvasElement => sheet(width, height, (c) => {
    c.globalCompositeOperation = 'lighter';
    for (const t of taps) {
      c.globalAlpha = Math.exp(-t * t / 2) / sum;
      c.drawImage(from, t * across, t * down, width, height);
    }
  });
  return pass(pass(source, blur / 4, 0), 0, blur / 4);
}
