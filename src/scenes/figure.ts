import * as THREE from 'three';
import type { Scene } from '../film';
import { aim } from '../gfx/stage';
import { character, NIGHT } from '../character/character';
import { alive, P } from '../character/poses';

// Not part of the film: one attitude in the film's own light. debug: p pose index, a camera angle, h height, d distance, y target height
const NAMES = Object.keys(P) as (keyof typeof P)[], cam = new THREE.PerspectiveCamera();
export const figure: Scene = {
  draw(f, to, s, film) {
    const D = film.debug, c = character(), p = P[NAMES[D.p ?? 0]!], a = D.a ?? 0.5, d = D.d ?? 34, y = D.y ?? 9;
    aim(cam, { pos: [Math.sin(a) * d, y + (D.h ?? 0), Math.cos(a) * d], at: [D.x ?? 0, y, 0], fov: D.fov ?? 34 }, s); s.clear(to, [0.002, 0.0016, 0.0025]);
    c.light(NIGHT);
    c.pose((t) => alive(p, t), f.t, new THREE.Matrix4()); c.cast(s); c.draw(s, cam, to);
  },
  look: () => ({ grain: 0.012 }),
};
