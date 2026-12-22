// Keeps the listener's files in this browser, so that they need not be chosen again. They never leave the device.
interface Kept { name: string; data: ArrayBuffer }
const db = (): Promise<IDBDatabase> => new Promise((ok, no) => { const r = indexedDB.open('leave-a-light-on', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> { try { const d = await db(); return await new Promise<T>((ok, no) => { const r = f(d.transaction('files', mode).objectStore('files')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } catch { return undefined; } }
export const keep = (k: 'song' | 'words', v: Kept): Promise<unknown> => run('readwrite', (s) => s.put(v, k));
export const kept = (k: 'song' | 'words'): Promise<Kept | undefined> => run('readonly', (s) => s.get(k) as IDBRequest<Kept | undefined>);
export const forget = (): Promise<unknown> => run('readwrite', (s) => s.clear());
