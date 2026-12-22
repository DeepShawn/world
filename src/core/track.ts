/** Keyframed curve through any number of values: smooth (Catmull-Rom with uneven times), exact at the keys. */
export function track(keys: readonly (readonly [number, ...number[]])[]): (x: number) => number[] {
  const n = keys.length, D = keys[0]!.length - 1;
  const m = keys.map((_, i) => { const o: number[] = []; for (let d = 1; d <= D; d++) { const a = keys[Math.max(0, i - 1)]!, b = keys[Math.min(n - 1, i + 1)]!; o.push(i === 0 || i === n - 1 ? 0 : (b[d]! - a[d]!) / (b[0] - a[0])); } return o; });
  return (x) => {
    if (x <= keys[0]![0]) return keys[0]!.slice(1); if (x >= keys[n - 1]![0]) return keys[n - 1]!.slice(1);
    let i = 0; while (x > keys[i + 1]![0]) i++;
    const a = keys[i]!, b = keys[i + 1]!, h = b[0] - a[0], t = (x - a[0]) / h, t2 = t * t, t3 = t2 * t, o: number[] = [];
    for (let d = 1; d <= D; d++) o.push((2 * t3 - 3 * t2 + 1) * a[d]! + (t3 - 2 * t2 + t) * h * m[i]![d - 1]! + (-2 * t3 + 3 * t2) * b[d]! + (t3 - t2) * h * m[i + 1]![d - 1]!);
    return o;
  };
}
