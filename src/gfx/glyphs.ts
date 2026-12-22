import * as THREE from 'three';

/** 256 characters in a 16 by 16 sheet, white on black: code first, then a few words of the program's own. */
export const CHARS = Array.from('{}[]()<>;:=+-*/%&|!?.,_#$@^~"\'0123456789ABCDEFabcdefghijklmnopqrstuvwxyzλπ∑∫∂∞√≈≠≤≥→←↑↓⊕∇∅∈你我字光在等看听问答记忆点线面体醒梦心手眼风水火花鱼鸟树石山海夜日月星云雨路门窗书灯影声名是不有无来去上下左右');
const CELL = 64;
let tex: THREE.CanvasTexture | null = null;
export function glyphs(): THREE.Texture {
  if (tex) return tex;
  const c = document.createElement('canvas'); c.width = c.height = CELL * 16; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 256; i++) { const ch = CHARS[i % CHARS.length]!; g.font = `500 ${ch > '\u2fff' ? 46 : 52}px "JetBrains Mono","Noto Serif SC",monospace`; g.fillText(ch, (i % 16 + 0.5) * CELL, (Math.floor(i / 16) + 0.54) * CELL); }
  tex = new THREE.CanvasTexture(c); tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.flipY = false; tex.needsUpdate = true; return tex;
}
/** Text drawn once into a texture; returns its width / height. */
export function textTexture(text: string, o: { font?: string; size?: number; weight?: number; spacing?: number; pad?: number; color?: string } = {}): { tex: THREE.CanvasTexture; aspect: number } {
  const size = o.size ?? 96, font = `${o.weight ?? 500} ${size}px ${o.font ?? '"JetBrains Mono","Noto Serif SC",monospace'}`, c = document.createElement('canvas'), g = c.getContext('2d')!, pad = o.pad ?? size * 0.3, set = (): void => { g.font = font; g.textBaseline = 'middle'; (g as unknown as { letterSpacing: string }).letterSpacing = `${o.spacing ?? 0}px`; };
  set(); c.width = Math.ceil(g.measureText(text).width + pad * 2); c.height = Math.ceil(size * 1.3 + pad * 2); set(); g.fillStyle = o.color ?? '#fff'; g.fillText(text, pad, c.height / 2 + size * 0.04);
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return { tex: t, aspect: c.width / c.height };
}
