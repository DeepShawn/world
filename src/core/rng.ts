// Fixed random numbers. A value depends only on "shot seed, system name, element number, channel":
// never on the order in which values are asked for, so any frame can be drawn on its own, on any machine.
const scramble = (v: number): number => { let s = (Math.imul(v, 747796405) + 2891336453) >>> 0; s = Math.imul(((s >>> ((s >>> 28) + 4)) ^ s) >>> 0, 277803737) >>> 0; return ((s >>> 22) ^ s) >>> 0; };
const nameHash = (s: string): number => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h; };

export type Rand = (i: number, channel?: number) => number;
/** One independent stream per system inside a shot. `hex` is the shot's registered eight-digit seed. */
export function stream(hex: string, system: string): Rand {
  if (!/^[0-9A-F]{8}$/.test(hex)) throw new Error(`seed must be eight upper-case hex digits: ${hex}`);
  const base = scramble((parseInt(hex, 16) ^ nameHash(system)) >>> 0);
  return (i, channel = 0) => scramble((base + scramble((Math.imul(i | 0, 0x9e3779b1) ^ Math.imul(channel + 1, 0x85ebca6b)) >>> 0)) >>> 0) / 4294967296;
}
/** Smooth noise along one axis, built on a stream. */
export const wander = (r: Rand, x: number, channel = 0): number => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return r(i, channel) * (1 - u) + r(i + 1, channel) * u; };
