import type { ShipSim } from './ship-sim';

/** Zeitfahren mit fließenden Runden: Der Anlauf bis zur Linie zählt nicht, dann beginnt an ihr jede Runde neu, auf den Bruchteil eines Ticks genau. */
export class Stint {
  /** Laufende Runde ab 1, 0 = noch vor der Linie. */
  lap = 0;
  /** Zeit der letzten Runde und die beste seit dem Start, 0 = noch keine. */
  last = 0;
  best = 0;
  /** So lange war die Linie beim letzten Überfahren schon vorbei, in Sekunden. */
  over = 0;
  /** Beginn der laufenden Runde auf der Rennuhr. */
  private from = 0;

  reset(): void {
    this.lap = this.last = this.best = this.over = this.from = 0;
  }

  /** Nach jedem Tick. `clock` = Rennuhr. Ergebnis: ob er gerade über die Linie fuhr. */
  step(sim: ShipSim, clock: number, dt: number): boolean {
    const past = this.way(sim) - (this.lap ? sim.track.length : 0);
    if (past < 0 || sim.lost) return false;
    this.over = Math.min(dt, past / Math.max(1, sim.speed));
    const at = clock - this.over;
    if (this.lap) {
      this.last = at - this.from;
      this.best = this.best ? Math.min(this.best, this.last) : this.last;
    }
    this.from = at;
    this.lap++;
    return true;
  }

  /** Zeit in der laufenden Runde. */
  time(clock: number): number {
    return this.lap ? clock - this.from : 0;
  }

  /** Meter seit der Linie, davor negativ. */
  way(sim: ShipSim): number {
    return sim.distance - Math.max(0, this.lap - 1) * sim.track.length;
  }
}
