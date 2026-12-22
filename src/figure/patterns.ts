import * as THREE from 'three';

/** The embroidered vine that runs along every hem, drawn once into a texture (red channel, 1 = thread). */
export function vineTexture(): THREE.Texture {
  const W = 512, H = 768, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  const leaf = (x: number, y: number, a: number, l: number): void => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.36, -l * 0.5, 0, -l); g.quadraticCurveTo(-l * 0.36, -l * 0.5, 0, 0); g.fill(); g.restore(); };
  const line = (w: number, ...p: [number, number][]): void => { g.lineWidth = w; g.beginPath(); g.moveTo(...p[0]!); for (let i = 1; i + 1 < p.length; i++) g.quadraticCurveTo(...p[i]!, (p[i]![0] + p[i + 1]![0]) / 2, (p[i]![1] + p[i + 1]![1]) / 2); g.lineTo(...p[p.length - 1]!); g.stroke(); };
  for (const s of [-1, 1]) { // mirrored halves: a heart of two curls with a sprig above it
    const X = (x: number): number => W / 2 + s * x, P = (x: number, y: number): [number, number] => [X(x), H - y];
    line(11, P(0, 8), P(120, 40), P(214, 130), P(190, 250), P(90, 270), P(60, 200), P(110, 160), P(140, 190));
    line(9, P(8, 60), P(60, 110), P(40, 250), P(14, 330));
    line(8, P(212, 150), P(250, 230), P(232, 340), P(190, 400)); line(7, P(120, 262), P(120, 330), P(92, 392));
    for (const [x, y, a, l] of [[214, 210, 0.9, 54], [244, 280, 0.6, 52], [228, 340, -0.7, 46], [190, 400, 0.1, 58], [92, 392, 0.2, 54], [122, 322, 0.9, 40], [60, 270, -0.6, 44], [30, 300, 0.7, 40], [178, 110, 1.5, 44], [96, 42, 1.2, 40]] as const) leaf(X(x), H - y, s * a, l);
  }
  line(9, [W / 2, H - 20], [W / 2 + 6, H - 300], [W / 2 - 4, H - 470], [W / 2, H - 600]);
  for (let i = 0; i < 5; i++) { const y = H - 380 - i * 44; leaf(W / 2, y, -0.75, 50 - i * 4); leaf(W / 2, y - 16, 0.75, 50 - i * 4); } leaf(W / 2, H - 590, 0, 58);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
