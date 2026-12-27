import { Matrix4, Vector3, type Object3D } from 'three';
import { ghostRun } from '../../app/records';
import { runTime, saveRun } from '../../app/storage';
import { Playback, Recorder, type GhostPose, type Run } from '../../sim/ghost';
import type { ShipSim } from '../../sim/ship-sim';
import type { Track } from '../../track/track';
import { VEHICLES } from '../../vehicles';
import { clearance } from '../../vehicles/shared/form';
import { Hologram, TRAIL } from '../../vehicles/shared/hologram';

/** So nah am Spieler verblasst er, sonst steckten beide ineinander. In Metern. */
const APART = { gone: 2.5, whole: 7 } as const;
/** Im Ziel löst er sich auf, in Sekunden. */
const LEAVE = 0.5;
/** Abstand zwischen zwei Punkten seiner Lichtspur, in Sekunden. */
const STEP = 0.024;

/** Zeitfahren: hält die beste Runde fest und lässt sie in der nächsten mitfahren. */
export class Ghost {
  private readonly hologram = new Hologram();
  /** Gehört in die Szene. */
  readonly objects: readonly Object3D[] = [this.hologram.object, this.hologram.trail];
  /** Die beste Fahrt auf dieser Strecke. */
  best: Run | null = null;
  /** Ihr Geist. Wer sie schlägt, fährt von der Linie an gegen die neue. */
  private rival: Playback | null = null;
  private world = '';
  /** Ohne Speicher im Browser gelten sie wenigstens für diesen Besuch. */
  private readonly runs = new Map<string, Run>();
  /** Neue Bestzeit, die noch nicht im Speicher des Browsers steht. */
  private fresh: { world: string; track: Track; run: Run } | null = null;
  private readonly recorder = new Recorder();
  private readonly pose = blank();
  private readonly past = blank();
  private readonly path = Array.from({ length: TRAIL }, () => new Vector3());
  private readonly right = new Vector3();
  private readonly up = new Vector3();
  private readonly basis = new Matrix4();

  constructor() {
    this.hologram.wear(VEHICLES[0].form);
  }

  /** Holt die Bestzeit dieser Strecke. */
  visit(world: string, track: Track): void {
    this.keep();
    this.world = world;
    const [here, stored] = [this.runs.get(world) ?? null, ghostRun(world, track)];
    this.best = here && stored ? (stored.time < here.time ? stored : here) : here ?? stored;
  }

  /** In der Aufstellung. `alone` = es geht um die Zeit, sonst bleibt er weg. Er kommt erst an der Linie dazu. */
  lineUp(alone: boolean): void {
    this.keep();
    this.hologram.hide();
    this.chase(alone ? this.best : null);
  }

  /** Der Spieler hat vor `over` Sekunden eine Runde begonnen, `base` Meter hinter der allerersten Linie. */
  begin(sim: ShipSim, throttle: number, base: number, over: number): void {
    this.recorder.start(sim, throttle, base, over);
    if (this.rival?.run !== this.best) this.chase(this.best);
  }

  private chase(best: Run | null): void {
    const rival = best && new Playback(best);
    this.rival = rival;
    if (!rival) return;
    const { form } = VEHICLES.find((v) => v.id === rival.run.glider) ?? VEHICLES[0];
    if (form.loaded !== false) this.hologram.wear(form);
    // Ohne Netz fährt er im zuletzt gezeigten. Kommt die Form zu spät, fährt vielleicht schon ein anderer
    else form.load?.().then(() => { if (this.rival === rival) this.hologram.wear(form); }, () => {});
  }

  /** Nach jedem Tick einer Runde. */
  step(sim: ShipSim, throttle: number): void {
    this.recorder.step(sim, throttle);
  }

  /** Runde zu Ende. Ergebnis: ob das die neue Bestzeit ist. Sie gilt sofort, in den Speicher kommt sie erst mit keep(). */
  finish(sim: ShipSim, time: number, glider: string): boolean {
    if (this.best && time >= this.best.time) return false;
    this.best = this.recorder.finish(sim, time, glider);
    this.runs.set(this.world, this.best);
    this.fresh = { world: this.world, track: sim.track, run: this.best };
    return true;
  }

  /** Speichert die neue Bestzeit samt Fahrt. Am Handy kostet das ein paar Millisekunden, darum nicht genau auf der Linie. */
  keep(): void {
    if (!this.fresh) return;
    const { world, track, run } = this.fresh;
    this.fresh = null;
    // In einem zweiten Tab fuhr jemand vielleicht schon schneller. Nur dann lohnt es, die ganze Fahrt zu lesen
    const stored = runTime(world);
    if (stored > 0 && stored <= run.time && ghostRun(world, track)) return;
    saveRun(world, run);
  }

  /** Zu schlagende Zeit, 0 = keine. */
  get target(): number {
    return this.rival?.run.time ?? 0;
  }

  /** Sekunden hinter dem Geist, negativ = vor ihm. `way` und `clock` zählen ab der Linie. */
  gap(way: number, clock: number): number {
    return this.rival ? clock - this.rival.timeAt(way) : 0;
  }

  /** Wo er gerade ist, für die Karte. */
  get at(): Vector3 | null {
    return this.rival && !this.pose.gone ? this.pose.pos : null;
  }

  /** Je Bild. `clock` = Sekunden seit der Linie, 0 = noch davor. `me` = Ort des Spielers. */
  draw(clock: number, me: Vector3, time: number): void {
    const { rival, pose, past, path, hologram, right, up } = this;
    if (!rival) return;
    rival.at(clock, pose);
    const left = 1 - Math.max(0, clock - rival.run.time) / LEAVE;
    pose.gone ||= clock <= 0 || left <= 0;
    if (pose.gone) {
      hologram.hide();
      return;
    }
    const near = Math.max(0, Math.min(1, (pose.pos.distanceTo(me) - APART.gone) / (APART.whole - APART.gone)));
    // Dieselbe Lage wie bei den Gegnern
    const c = Math.cos(pose.roll);
    const s = Math.sin(pose.roll);
    right.crossVectors(pose.forward, pose.normal);
    up.copy(pose.normal).multiplyScalar(c).addScaledVector(right, -s);
    right.multiplyScalar(c).addScaledVector(pose.normal, s);
    const { object } = hologram;
    object.quaternion.setFromRotationMatrix(this.basis.makeBasis(right, up, pose.forward.negate()));
    object.position.copy(lift(pose));
    hologram.update(pose.power, near * left, time);
    path[0]!.copy(pose.pos);
    for (let i = 1; i < TRAIL; i++) {
      // Nach einem Sturz beginnt die Spur neu
      if (!past.gone || i === 1) {
        rival.at(clock - i * STEP, past);
        lift(past);
      }
      path[i]!.copy(past.gone || clock < i * STEP ? path[i - 1]! : past.pos);
    }
    hologram.follow(path);
  }
}

/** In Schräglage angehoben wie der Spieler. */
const lift = ({ pos, normal, roll }: GhostPose): Vector3 => pos.addScaledVector(normal, clearance(roll));

const blank = (): GhostPose => ({ pos: new Vector3(), forward: new Vector3(), normal: new Vector3(), roll: 0, power: 0, gone: true });
