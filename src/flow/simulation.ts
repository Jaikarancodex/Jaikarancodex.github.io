import { clean } from './clean';

/**
 * A small data pipeline. Positions are abstract: `along` runs 0 to 1 from the
 * source to the chart, `across` runs -1 to 1 over the width of the stream.
 */
export const GATES = [0.26, 0.52, 0.76] as const;
export const KINDS = ['Clicks', 'Orders', 'You'] as const;
export const WINDOW = 30;

export interface Row {
  along: number;
  across: number;
  kind: number;
  bad: boolean;
  seed: number;
  /** 1 messy, 0 tidy */
  mess: number;
  lane: number;
  asideFor: number;
  slot: number;
  /** What the visitor typed, then what it became */
  text?: string;
  cleaned?: string | null;
}

export class Simulation {
  rows: Row[] = [];
  received = 0;
  passed = 0;
  aside = 0;
  workers = 4;
  /** Smoothed bar length for each kind, 0 to 1 */
  bars = KINDS.map(() => 0);
  counts = KINDS.map(() => 0);
  onVisitorRow: (row: Row) => void = () => {};

  private time = 0;
  private due = 0;
  private burst = 0;
  private brokenUntil = 0;
  private arrivals: { kind: number; at: number }[] = [];

  get broken(): boolean { return this.time < this.brokenUntil; }

  send(text: string): void {
    this.add({ kind: 2, text, cleaned: clean(text), across: 0 });
  }
  sendBurst(): void { this.burst = Math.min(this.burst + 90, 180); }
  breakSource(): void { this.brokenUntil = this.time + 6; }

  step(dt: number): void {
    this.time += dt;
    this.due += dt * (this.burst > 0 ? 45 : 7);
    while (this.due > 1) {
      this.due -= 1;
      if (this.burst > 0) this.burst -= 1;
      this.add({ bad: Math.random() < (this.broken ? 0.65 : 0.09) });
    }

    const busy = this.rows.filter((row) => row.along < GATES[1] && !row.asideFor).length;
    const wanted = Math.max(4, Math.min(12, Math.ceil(busy / 6)));
    if (wanted > this.workers) this.workers += 1;
    else if (wanted < this.workers - 1) this.workers -= 1;

    for (const row of this.rows) this.move(row, dt);
    this.rows = this.rows.filter((row) => row.along < 1 && row.asideFor < 5);

    this.arrivals = this.arrivals.filter(({ at }) => this.time - at < WINDOW);
    this.counts = KINDS.map((_, kind) => this.arrivals.filter((arrival) => arrival.kind === kind).length);
    this.bars = this.bars.map((bar, kind) => bar + (1 - Math.exp(-this.counts[kind] / 90) - bar) * Math.min(1, dt * 4));
  }

  private add(row: Partial<Row>): void {
    this.received += 1;
    this.rows.push({
      along: -0.02,
      across: (Math.random() - 0.5) * 1.7,
      kind: Math.random() < 0.6 ? 0 : 1,
      bad: row.cleaned === null,
      seed: Math.random(),
      mess: 1,
      lane: Math.random(),
      asideFor: 0,
      slot: 0,
      ...row,
    });
  }

  private move(row: Row, dt: number): void {
    const glide = (from: number, to: number, speed: number) => from + (to - from) * Math.min(1, dt * speed);

    if (row.bad && row.along >= GATES[0]) {
      if (!row.asideFor) {
        row.slot = this.aside % 14;
        this.aside += 1;
        if (row.text !== undefined) this.onVisitorRow(row);
      }
      row.asideFor += dt;
      row.across = glide(row.across, 1.12, 5);
      row.along = glide(row.along, GATES[0] + 0.02 + row.slot * 0.0165, 4);
      return;
    }

    const visitor = row.text !== undefined;
    row.along += dt * (visitor ? 0.105 : 0.13 + row.seed * 0.05);
    if (row.along < GATES[0]) {
      row.across += Math.sin(this.time * 2 + row.seed * 40) * dt * 0.35;
    } else if (row.along < GATES[1]) {
      row.mess = glide(row.mess, 0, 7);
      const lane = Math.floor(row.lane * this.workers);
      row.across = glide(row.across, ((lane + 0.5) / this.workers) * 1.7 - 0.85, 6);
    } else {
      row.across = glide(row.across, (row.kind - 1) * 0.6, 5);
      if (row.along >= GATES[2]) {
        this.passed += 1;
        this.arrivals.push({ kind: row.kind, at: this.time });
        if (visitor) this.onVisitorRow(row);
        row.along = 1;
      }
    }
  }
}
