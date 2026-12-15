/**
 * Deterministic Mulberry32 PRNG so any generated question or shuffle
 * can be reproduced from its stored seed.
 */
export class SeededRng {
  private state: number;
  public readonly initialSeed: number;

  constructor(seed: number) {
    this.initialSeed = seed;
    this.state = (seed ^ 0x9e3779b9) >>> 0;
  }

  nextInt(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextDouble(): number {
    return this.nextInt() / 4294967296.0;
  }

  nextIntBound(bound: number): number {
    if (bound <= 1) return 0;
    return Math.min(bound - 1, Math.max(0, Math.floor(this.nextDouble() * bound)));
  }

  nextIntRange(minInclusive: number, maxInclusive: number): number {
    if (maxInclusive <= minInclusive) return minInclusive;
    return minInclusive + this.nextIntBound(maxInclusive - minInclusive + 1);
  }

  pick<T>(list: readonly T[]): T {
    return list[this.nextIntBound(list.length)];
  }

  shuffled<T>(list: readonly T[]): T[] {
    const copy = [...list];
    for (let i = copy.length - 1; i >= 1; i--) {
      const j = this.nextIntBound(i + 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }
}
