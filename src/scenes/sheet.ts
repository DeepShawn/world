import * as THREE from 'three';
import type { Scene } from '../film';
import { character, STUDIO } from '../character/character';
import { pose } from '../character/rig';

// Not part of the film: front, side and back in the framing of the character sheet (50 px per unit), for direct comparison.
export const sheet: Scene = {
  draw(_f, to, s, film) {
    const c = character(), cam = new THREE.OrthographicCamera(0, 25.6, 16.7, -0.36, 1, 200); cam.position.set(0, 0, 100); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    if (film.debug.face !== undefined) { // close view of the head
      const h = film.debug.size ?? 1.7, y = film.debug.y ?? 15.1, a = s.sw / s.sh; cam.left = -h * a; cam.right = h * a; cam.top = h; cam.bottom = -h; cam.position.set(film.debug.x ?? 0, y, 100); cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); s.clear(to, [0.95, 0.95, 0.95]); c.light(STUDIO); const q = pose({}); c.pose(() => q, 0, new THREE.Matrix4().makeRotationY(film.debug.face)); if (film.debug.hair === 0) c.fill.geometry.setDrawRange(0, 0); c.cast(s); c.draw(s, cam, to); return;
    }
    s.clear(to, [0.95, 0.95, 0.95]); c.light(STUDIO); const p = pose({}), only = film.debug.view;
    for (const [i, x, yaw] of [[0, 4.92, 0], [1, 12.72, -Math.PI / 2], [2, 20.74, Math.PI]] as const) { if (only !== undefined && only !== i) continue; c.pose(() => p, 0, new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, 0)); c.cast(s); c.draw(s, cam, to); }
  },
  look: () => ({ bloom: 0, vignette: 0, grain: 0, aberration: 0 }),
};
