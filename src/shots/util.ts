import type { Shot } from '../film';
/** Keeps the shot literals short: fills in what most shots share. */
export const shot = (s: Omit<Shot, 'look'> & { look: Partial<Shot['look']> & Pick<Shot['look'], 'hues' | 'curve'> }): Shot => ({ ...s, look: { glow: 0.33, grain: 0.025, ...s.look } });
