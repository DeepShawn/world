import { describe, expect, it } from 'vitest';
import { Pieces } from '../src/player/export';

const bytes = (n: number, k: number): Uint8Array<ArrayBuffer> => Uint8Array.from({ length: n }, (_, i) => (i * 7 + k) & 255);

describe('the exported file, collected piece by piece', () => {
  it('joins the pieces in order and lets the first one be corrected at the end', async () => {
    const p = new Pieces(), w = p.sink.getWriter(), a = bytes(50, 1), b = bytes(30, 2), c = bytes(9, 3), fix = bytes(8, 9);
    await w.write({ type: 'write', data: a, position: 0 }); await w.write({ type: 'write', data: b, position: 50 }); await w.write({ type: 'write', data: c, position: 80 }); await w.write({ type: 'write', data: fix, position: 24 }); await w.close();
    const want = [...a, ...b, ...c]; want.splice(24, 8, ...fix); const file = p.file(); expect(file.type).toBe('video/mp4'); expect([...new Uint8Array(await file.arrayBuffer())]).toEqual(want);
  });
  it('keeps its own copy of what it is given', async () => { const p = new Pieces(), w = p.sink.getWriter(), a = bytes(6, 4); await w.write({ type: 'write', data: a, position: 0 }); const want = [...a]; a.fill(0); await w.close(); expect([...new Uint8Array(await p.file().arrayBuffer())]).toEqual(want); });
  it('refuses a gap', async () => { const w = new Pieces().sink.getWriter(); await w.write({ type: 'write', data: bytes(5, 0), position: 0 }); await expect(w.write({ type: 'write', data: bytes(5, 0), position: 6 })).rejects.toThrow('gap'); });
  it('refuses to change a piece that is already closed', async () => { const w = new Pieces().sink.getWriter(); await w.write({ type: 'write', data: bytes(5, 0), position: 0 }); await w.write({ type: 'write', data: bytes(5, 0), position: 5 }); await expect(w.write({ type: 'write', data: bytes(4, 0), position: 4 })).rejects.toThrow('behind'); });
});
