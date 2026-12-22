import type { Gfx } from '../gfx/exports';
import type { Shot } from '../film';
/** Keeps the shot literals short: fills in what most shots share. */
export const shot = (s: Omit<Shot, 'look'> & { look: Partial<Shot['look']> & Pick<Shot['look'], 'hues' | 'curve'> }): Shot => ({ ...s, look: { glow: 0.33, grain: 0.025, ...s.look } });
/** A soft dark patch behind a word, so that it stays readable whatever is drawn below it. */
export function soften(g: Gfx, x: number, y: number, w: number, h: number, a: number): void { if (a > 0.002) g.field('vec2 d=abs(p-K.xy)-K.zw; float e=length(max(d,0.)); c=vec4(DEEP,A*(1.-smoothstep(0.,90.,e)));', { K: [x, y, w / 2 - 60, h / 2 - 30], A: a }, { x: x - w / 2 - 60, y: y - h / 2 - 70, w: w + 120, h: h + 140 }); }
