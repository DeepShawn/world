// What the lamp's program prints: [second of the song, text, characters per second]. "$ " marks something typed in.
export const LOG: readonly (readonly [number, string, number?])[] = [
  [-13.4, 'lamp.local  23:41  state: off', 40], [-10.6, 'door: steps outside', 40], [-8.3, 'door: open', 40], [-3.4, '$ world.execute(me);', 13],
  [16.8, 'world: 1 table, 41 objects, 41 shadows', 70], [20.5, 'scale 1:200', 50], [24.2, 'warning: one shadow has no owner', 60], [27.9, 'following it', 30],
  [32.0, 'sheet: thickness 0', 60], [35.9, 'distance to you: constant', 60], [39.7, 'contact: 1 point', 60], [43.4, 'left to go: 1/2 1/4 1/8 1/16 1/32', 46], [45.6, 'polarity: reversed', 70], [49.0, 'eyes: covered', 60], [51.0, 'turning: everything except you', 60], [55.2, 'clock: running backwards', 50], [58.6, 'shadows: 1, was 2', 50],
  [62.9, 'chairs: 2, worlds: 5', 60], [66.1, 'chairs taken: 1', 60], [69.4, 'horses: 12, distance kept', 60], [73.0, 'room in lamp in room in lamp in', 46],
  [79.6, 'fruit: made of light', 60], [82.4, 'cat: scale 8:1', 60], [84.6, 'cat: asleep', 50], [88.1, 'walls: none', 50], [93.2, 'bodies: 1, people: 2', 60], [95.3, 'length of day: 1.8 s', 70], [98.4, 'inverted', 60], [102.6, 'exposure: 4 h', 50],
  [106.5, 'sun: 83 % covered', 60], [110.2, 'totality', 40], [112.0, 'shadow: not found', 60], [116.9, 'retry 1, retry 2, retry 3', 26],
  [121.4, 'memory: 30 fragments', 60], [127.6, 'searching along the line', 50], [131.8, 'voltage: 214, 160, 97', 34], [132.6, 'fuse: blown', 60],
  [134.6, 'falling', 20], [136.9, 'floor -7: door closing', 50], [139.3, 'floor -19: door closing', 50], [141.8, 'floor -46: door closing', 50], [144.3, 'floor -112: no doors', 40], [146.4, 'floor: none', 24],
  [147.1, 'lamps waiting: 4096', 60], [158.6, 'lamps waiting: 7', 60], [162.2, 'lamps waiting: 1', 60], [165.7, 'city: dark', 50], [168.7, 'lights on earth: 1', 50], [173.0, 'door: not found', 50], [176.2, 'room: getting smaller', 50],
  [180.0, 'brightness: 40 %', 40], [183.4, '.-.. --- ...- .', 11], [187.3, 'r = 1 - sin(a)', 22], [189.75, 'door: open', 60], [193.3, 'lights on earth: all', 40],
  [196.3, 'day 1: nobody', 40], [198.1, 'day 92: nobody', 40], [199.95, 'day 184: nobody', 40], [201.8, 'day 276: nobody, power low', 40], [203.4, 'day 365: steps outside', 50], [204.05, 'door: open', 50], [207.6, 'state: off', 16],
  [213.0, 'lamp.local  06:14  state: off', 40], [215.6, 'light: from outside', 34], [220.6, 'new shadow: 1', 30], [223.2, '$ exit', 7], [224.5, 'exit 0', 30], [226.0, '# 门开着，你才算回来。', 8], [228.6, 'song: Mili - world.execute(me);', 36], [229.8, 'film: unofficial, every frame drawn by code', 40],
];
/** The film's own name, small, once: at the very end. */
export const TITLE = { from: 226.6, zh: '留灯', en: 'LEAVE A LIGHT ON' } as const;
/** Colour of the writing: warm while the lamp burns, cold when it is out, and like paper in the morning. */
export const inkAt = (t: number): readonly [number, number, number] => { const k = (a: number, b: number): number => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); }, warm = [1, 0.86, 0.68], cold = [0.66, 0.78, 1], paper = [1, 0.95, 0.86], out = 1 - k(0.1, 0.5) + k(132.5, 133.6) - k(147.2, 147.9) + k(162.9, 164.5) * (1 - k(169.8, 170.1)) + k(206.1, 206.6) * (1 - k(211.5, 214)), m = k(211.5, 214); return [0, 1, 2].map((i) => { const a = warm[i]! + (cold[i]! - warm[i]!) * Math.min(1, out); return a + (paper[i]! - a) * m; }) as unknown as readonly [number, number, number]; };
