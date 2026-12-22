import * as THREE from 'three';
import { rng } from '../core/math';

/** Points spread evenly over a mesh. Every attribute comes along, so the points can move with the same shader as the mesh. */
export function scatter(g: THREE.BufferGeometry, n: number, seed = 1, keep?: (i: number) => boolean): THREE.BufferGeometry {
  const P = g.getAttribute('position'), ix = g.index!, T: number[] = [], S: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let sum = 0;
  for (let i = 0; i < ix.count; i += 3) { if (keep && !keep(ix.getX(i))) continue; a.fromBufferAttribute(P, ix.getX(i)); b.fromBufferAttribute(P, ix.getX(i + 1)); c.fromBufferAttribute(P, ix.getX(i + 2)); sum += b.sub(a).cross(c.sub(a)).length() / 2; T.push(i); S.push(sum); }
  const R = rng(seed), out = new THREE.BufferGeometry(), smooth = new Set(['position', 'normal', 'uv', 'aDyn']);
  const pick: [number, number, number, number, number, number][] = [];
  for (let k = 0; k < n; k++) { const x = ((k + R()) / n) * sum; let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m]! < x) lo = m + 1; else hi = m; } const i = T[lo]!, u = Math.sqrt(R()), v = R(); pick.push([ix.getX(i), ix.getX(i + 1), ix.getX(i + 2), 1 - u, u * (1 - v), u * v]); }
  for (const name of Object.keys(g.attributes)) {
    const at = g.getAttribute(name) as THREE.BufferAttribute, m = at.itemSize, arr = at.array instanceof Uint8Array ? new Uint8Array(n * m) : new Float32Array(n * m);
    pick.forEach(([i, j, l, p, q, r], k) => { for (let d = 0; d < m; d++) arr[k * m + d] = smooth.has(name) ? at.array[i * m + d]! * p + at.array[j * m + d]! * q + at.array[l * m + d]! * r : at.array[i * m + d]!; });
    out.setAttribute(name, new THREE.BufferAttribute(arr, m));
  }
  const id = new Float32Array(n * 4); for (let k = 0; k < n * 4; k++) id[k] = R(); out.setAttribute('aId', new THREE.BufferAttribute(id, 4)); out.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return out;
}
/** A third of a mesh's edges, for drawing it as a wire figure. */
export function wires(g: THREE.BufferGeometry, every = 1): THREE.BufferGeometry {
  const ix = g.index!, e: number[] = []; for (let i = 0, k = 0; i < ix.count; i += 3, k++) { if (k % every) continue; e.push(ix.getX(i), ix.getX(i + 1)); }
  const o = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) o.setAttribute(k, g.getAttribute(k)); o.setIndex(new THREE.BufferAttribute(new Uint32Array(e), 1)); return o;
}
