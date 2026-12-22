import * as THREE from 'three';
import { type V3, add, crom, cross, hash1, len, mad, mul, norm, sub, TAU } from '../core/math';

/** Surface kinds understood by the character shader. */
export const enum Mat { Skin = 0, Hair = 1, Cloth = 2, Metal = 3, Print = 4, Face = 5, Leather = 6 }

export interface Vtx {
  /** surface kind */ mat: Mat;
  /** base colour, 0xRRGGBB in display space */ col: number;
  /** colour of the reverse side (cloth lining) */ back?: number;
  /** print pattern id for Mat.Print / Mat.Cloth, see patterns.ts */ pat?: number;
  /** outline width multiplier */ ink?: number;
  /** pushes the toon terminator: >0 brighter, <0 into shade */ bias?: number;
  /** two bones and the weight of the first */ bone?: [number, number, number];
  /** how the vertex is moved by the solver */ dyn?: Dyn;
  /** where a strand, panel or finger is attached (rest pose) */ root?: V3;
}
export const enum DynKind { Rigid = 0, /** hair and ribbons: bend from their root toward the air flow */ Strand = 1, /** cloth hanging from the waist */ Skirt = 2, Finger = 3 }
export interface Dyn { kind: DynKind; /** 0 at the root, 1 at the free end */ s: number; /** per-strand phase */ ph: number; /** wind amplitude */ amp?: number; /** extra free swing for hanging ornaments */ swing?: number }

export interface GridPoint { p: V3; /** overrides the computed normal */ n?: V3; uv?: [number, number]; /** distance to the nearest free border, in units (draws an ink edge) */ edge?: number; v?: Partial<Vtx>; }

/** Collects indexed triangles with every attribute the toon shader needs. */
export class Builder {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = [];
  private col: number[] = []; private bck: number[] = []; private mis: number[] = []; private bon: number[] = []; private dyn: number[] = []; private roo: number[] = [];
  private idx: number[] = [];
  /** runs of triangles with the same treatment: [first index, tier, has outline] */
  private runs: [number, number, boolean][] = [];
  /** 0 body, 1 fine detail that casts no shadow */ tier = 0;
  /** current transform applied to everything that is added */
  xf: THREE.Matrix4 | null = null;
  get count(): number { return this.pos.length / 3; }
  get tris(): number { return this.idx.length / 3; }

  private put(p: V3, n: V3, uv: [number, number], edge: number, v: Vtx): number {
    if (this.xf) {
      const a = new THREE.Vector3(...p).applyMatrix4(this.xf), b = new THREE.Vector3(...n).transformDirection(this.xf);
      p = [a.x, a.y, a.z]; n = [b.x, b.y, b.z];
    }
    const i = this.count, c = v.col, k = v.back ?? c, b = v.bone ?? [0, 0, 1], d = v.dyn;
    this.pos.push(...p); this.nor.push(...n); this.uv.push(...uv);
    this.col.push((c >> 16) & 255, (c >> 8) & 255, c & 255, v.mat);
    this.bck.push((k >> 16) & 255, (k >> 8) & 255, k & 255, v.pat ?? 0);
    this.mis.push(v.ink ?? 1, v.bias ?? 0, edge, 0);
    this.bon.push(b[0], b[1], b[2], d ? d.kind : 0);
    this.dyn.push(d ? d.s : 0, d ? d.ph : 0, d ? d.amp ?? 1 : 0, d ? d.swing ?? 0 : 0); this.roo.push(...(v.root ?? [0, 0, 0]));
    return i;
  }

  /** General parametric patch. u and v run 0..1; normals come from finite differences. */
  grid(nu: number, nv: number, f: (u: number, v: number, i: number, j: number) => GridPoint, base: Vtx, o: { wrapU?: boolean; flip?: boolean } = {}): void {
    this.runs.push([this.idx.length, this.tier, (base.ink ?? 1) > 0]);
    const g: GridPoint[][] = [];
    for (let j = 0; j <= nv; j++) { const row: GridPoint[] = []; for (let i = 0; i <= nu; i++) row.push(f(i / nu, j / nv, i, j)); g.push(row); }
    const at = (i: number, j: number): V3 => {
      if (o.wrapU) i = i < 0 ? i + nu : i > nu ? i - nu : i; else i = Math.max(0, Math.min(nu, i));
      return g[Math.max(0, Math.min(nv, j))]![i]!.p;
    };
    const s = o.flip ? -1 : 1, start = this.count;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const q = g[j]![i]!;
      let du = sub(at(i + 1, j), at(i - 1, j)), dv = sub(at(i, j + 1), at(i, j - 1));
      if (len(du) < 1e-6) { const jj = j < nv / 2 ? j + 1 : j - 1; du = sub(at(i + 1, jj), at(i - 1, jj)); }
      if (len(dv) < 1e-6) dv = sub(at(i, Math.min(nv, j + 2)), at(i, Math.max(0, j - 2)));
      const n = mul(norm(cross(dv, du)), s);
      this.put(q.p, q.n ?? n, q.uv ?? [i / nu, j / nv], q.edge ?? 9, q.v ? { ...base, ...q.v } : base);
    }
    const w = nu + 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = start + j * w + i, b = a + 1, c = a + w, d = c + 1;
      if (o.flip) this.idx.push(a, b, c, b, d, c); else this.idx.push(a, c, b, b, c, d);
    }
  }

  /** Tube / flattened strand along a spine. `r(t)` gives half-width and half-thickness. */
  tube(spine: readonly V3[], segs: number, sides: number, r: (t: number) => [number, number], base: Vtx, o: { up?: V3; capped?: boolean; dyn?: (t: number) => Dyn; uvLen?: number; ridge?: number } = {}): void {
    const P: V3[] = []; for (let j = 0; j <= segs; j++) P.push(crom(spine, j / segs));
    // parallel transport frame, so strands never twist by surprise
    let side: V3 | null = null; const frames: [V3, V3][] = [];
    for (let j = 0; j <= segs; j++) {
      const t = norm(sub(P[Math.min(segs, j + 1)]!, P[Math.max(0, j - 1)]!));
      if (!side) side = norm(cross(o.up ?? (Math.abs(t[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]), t));
      side = norm(mad(side, t, -(side[0] * t[0] + side[1] * t[1] + side[2] * t[2])));
      frames.push([side, norm(cross(t, side))]);
    }
    this.grid(sides, segs, (u, v, _i, j) => {
      const [a, b] = frames[j]!, [w, h] = r(v), th = u * TAU;
      const cx = Math.cos(th), sy = Math.sin(th);
      const lift = o.ridge ? 1 + o.ridge * Math.max(0, sy) ** 3 : 1;
      const p = add(P[j]!, add(mul(a, cx * w), mul(b, sy * h * lift)));
      return { p, uv: [u, v * (o.uvLen ?? 1)], v: o.dyn ? { dyn: o.dyn(v) } : undefined };
    }, base, { wrapU: true, flip: true });
  }

  ellipsoid(c: V3, r: V3, nu: number, nv: number, base: Vtx): void {
    this.grid(nu, nv, (u, v) => {
      const a = u * TAU, b = v * Math.PI, s = Math.sin(b);
      return { p: [c[0] + r[0] * s * Math.sin(a), c[1] + r[1] * Math.cos(b), c[2] + r[2] * s * Math.cos(a)] };
    }, base, { wrapU: true });
  }

  /** Box with slightly rounded shading; six flat patches. */
  box(c: V3, h: V3, base: Vtx, faces?: Partial<Record<'+x' | '-x' | '+y' | '-y' | '+z' | '-z', Partial<Vtx>>>): void {
    const F: [keyof NonNullable<typeof faces>, V3, V3, V3][] = [
      ['+x', [1, 0, 0], [0, 0, -1], [0, 1, 0]], ['-x', [-1, 0, 0], [0, 0, 1], [0, 1, 0]],
      ['+y', [0, 1, 0], [1, 0, 0], [0, 0, -1]], ['-y', [0, -1, 0], [1, 0, 0], [0, 0, 1]],
      ['+z', [0, 0, 1], [1, 0, 0], [0, 1, 0]], ['-z', [0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
    for (const [k, n, a, b] of F) {
      const m = (d: V3): V3 => [d[0] * h[0], d[1] * h[1], d[2] * h[2]], o = add(c, m(n)), A = m(a), B = m(b);
      const la = len(A), lb = len(B);
      this.grid(2, 2, (u, v) => ({
        p: add(o, add(mul(A, u * 2 - 1), mul(B, 1 - v * 2))), uv: [u, 1 - v],
        edge: Math.min(u, 1 - u) * la * 2 < Math.min(v, 1 - v) * lb * 2 ? Math.min(u, 1 - u) * la * 2 : Math.min(v, 1 - v) * lb * 2,
      }), faces?.[k] ? { ...base, ...faces[k] } : base);
    }
  }

  /** The emblem: layered petals around an oval stone, facing +z before `m` is applied. */
  flower(m: THREE.Matrix4, R: number, o: { petals?: number; col: number; core: number; bone?: Vtx['bone']; dyn?: Dyn; root?: V3; ink?: number }): void {
    const keep = this.xf; this.xf = keep ? keep.clone().multiply(m) : m;
    const N = o.petals ?? 14, v: Vtx = { mat: Mat.Leather, col: o.col, bone: o.bone, dyn: o.dyn, root: o.root, ink: o.ink ?? 0.8 };
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < N; i++) {
      const a = ((i + ring * 0.5) / N) * TAU, L = R * (ring ? 0.8 : 1) * (0.94 + 0.12 * hash1(i * 5 + ring)), W = (R * 2.35) / N, z = ring * R * 0.1;
      const d: V3 = [Math.sin(a), Math.cos(a), 0], e: V3 = [d[1], -d[0], 0];
      this.grid(4, 5, (u, t) => {
        const s = Math.sin(Math.PI * (0.08 + 0.92 * t) ** 0.9) ** 0.75, x = (u - 0.5) * 2, w = W * 0.5 * s;
        const h = z + R * (0.05 + 0.13 * Math.sqrt(Math.max(0, 1 - x * x)) * s + 0.08 * t * t);
        const q = add(mul(d, R * 0.14 + (L - R * 0.14) * t), mul(e, x * w));
        return { p: [q[0], q[1], h], uv: [u, t], edge: (1 - Math.abs(x)) * w + 0.0001 };
      }, v, { flip: true });
    }
    this.ellipsoid([0, 0, R * 0.2], [R * 0.2, R * 0.24, R * 0.13], 12, 8, { ...v, mat: Mat.Metal, col: o.core });
    this.xf = keep;
  }

  /** Small oval links along a path. */
  chain(path: readonly V3[], n: number, r: number, base: Vtx, dyn?: (t: number) => Dyn): void {
    const tier = this.tier; this.tier = 1;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, p = crom(path, t), d = norm(sub(crom(path, Math.min(1, t + 0.5 / n)), crom(path, Math.max(0, t - 0.5 / n))));
      const a0 = norm(cross(d, [0.3, 0.1, 1])), b0 = cross(d, a0), a = i % 2 ? a0 : b0, L = r * 1.75;
      const ring: V3[] = []; for (let k = 0; k <= 8; k++) { const th = (k / 8) * TAU; ring.push(add(p, add(mul(d, Math.cos(th) * L), mul(a, Math.sin(th) * r)))); }
      this.tube(ring, 8, 4, () => [r * 0.3, r * 0.3], { ...base, dyn: dyn?.(t) }, { up: cross(d, a) });
    }
    this.tier = tier;
  }

  /** Bundled threads hanging from a bound neck. */
  tassel(top: V3, L: number, r: number, gold: number, base: Partial<Vtx>, dyn?: (t: number) => Dyn): void {
    const v: Vtx = { mat: Mat.Metal, col: gold, ink: 0.8, ...base };
    this.ellipsoid(add(top, [0, -r * 0.5, 0]), [r * 0.62, r * 0.62, r * 0.62], 8, 6, { ...v, dyn: dyn?.(0.1) });
    this.grid(18, 6, (u, t) => {
      const a = u * TAU, w = r * (0.36 + 0.64 * t ** 0.7) * (1 + 0.1 * Math.cos(a * 9)), y = top[1] - r * 0.95 - t * (L - r) - (t > 0.95 ? 0.05 * L * Math.cos(a * 9) : 0);
      return { p: [top[0] + Math.sin(a) * w, y, top[2] + Math.cos(a) * w], uv: [u * 9, t], v: { dyn: dyn?.(0.15 + 0.85 * t) } };
    }, { ...v, mat: Mat.Cloth, pat: 9 }, { wrapU: true });
  }

  /** A strip between two edges, e.g. ribbons and flat cloth. a(v), b(v) are the two borders. */
  strip(nu: number, nv: number, a: (v: number) => V3, b: (v: number) => V3, base: Vtx, o: { bulge?: (u: number, v: number) => V3; v?: (u: number, v: number) => Partial<Vtx>; uv?: (u: number, v: number) => [number, number]; trim?: boolean } = {}): void {
    const L = len(sub(a(0), a(1))) || 1;
    this.grid(nu, nv, (u, v) => { const p = a(v), q = b(v), w = len(sub(p, q)); let r: V3 = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u]; if (o.bulge) r = add(r, o.bulge(u, v)); return { p: r, uv: o.uv?.(u, v) ?? [u, v], edge: o.trim ? Math.min(Math.min(u, 1 - u) * w, (1 - v) * L) : undefined, v: o.v?.(u, v) }; }, base);
  }

  geometry(): THREE.BufferGeometry { return this.geometries().full; }
  /** The same vertices with three index lists: everything, outlined parts, shadow casters. */
  geometries(): { full: THREE.BufferGeometry; ink: THREE.BufferGeometry; shadow: THREE.BufferGeometry } {
    const f = (a: number[], n: number): THREE.BufferAttribute => new THREE.BufferAttribute(new Float32Array(a), n), A: Record<string, THREE.BufferAttribute> = {
      position: f(this.pos, 3), normal: f(this.nor, 3), uv: f(this.uv, 2), aCol: new THREE.BufferAttribute(new Uint8Array(this.col), 4), aBack: new THREE.BufferAttribute(new Uint8Array(this.bck), 4),
      aMisc: f(this.mis, 4), aBone: f(this.bon, 4), aDyn: f(this.dyn, 4), aRoot: f(this.roo, 3),
    };
    const pick = (ok: (tier: number, ink: boolean) => boolean): THREE.BufferGeometry => {
      const g = new THREE.BufferGeometry(), ix: number[] = []; for (const k in A) g.setAttribute(k, A[k]!);
      this.runs.forEach(([a, t, k], i) => { if (!ok(t, k)) return; const e = this.runs[i + 1]?.[0] ?? this.idx.length; for (let q = a; q < e; q++) ix.push(this.idx[q]!); });
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 14); return g;
    };
    return { full: pick(() => true), ink: pick((_t, k) => k), shadow: pick((t) => t === 0) };
  }
}
