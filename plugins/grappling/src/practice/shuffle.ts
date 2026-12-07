/** Deterministic step shuffle for the sequence editor: the same pose always shows the same scrambled order. */
function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sequenceSeed(statement: string, steps: readonly string[]): string {
  return `${statement}\u241f${steps.join("\u241f")}`;
}

/** A permutation of 0..n-1 (indices into the correct order) that is never the identity for n >= 2. */
export function shuffleOrder(n: number, seed: string): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  const rand = mulberry32(fnv1a(`${seed}\u241f${n}`));
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  if (n >= 2 && order.every((v, i) => v === i)) order.push(order.shift()!);
  return order;
}

export function shuffledSteps(steps: readonly string[], seed: string): string[] {
  return shuffleOrder(steps.length, seed).map(i => steps[i]!);
}
