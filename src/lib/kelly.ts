/**
 * Kelly Criterion: f* = (p*b - q*a) / (a*b)
 * p = win rate, q = loss rate, b = avg win%, a = avg loss% (all as decimals)
 * Returns raw value including negatives (negative = don't enter).
 * Returns null only when inputs are invalid (a <= 0 or b <= 0).
 */
export function kelly(pPct: number, qPct: number, bPct: number, aPct: number): number | null {
  const p = pPct / 100;
  const q = qPct / 100;
  const b = bPct / 100;
  const a = aPct / 100;
  if (a <= 0 || b <= 0) return null;
  const f = (p * b - q * a) / (a * b);
  return Math.min(1, f); // cap at 100% but allow negatives through
}
