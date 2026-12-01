const DB = "examforge-idb";
export type Store = "materials" | "attempts" | "practice";
const STORES: Store[] = ["materials", "attempts", "practice"];
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 3);
    r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: "id" }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx<T>(s: Store, mode: IDBTransactionMode, f: (o: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(s, mode);
    const r = f(t.objectStore(s));
    t.oncomplete = () => { db.close(); res(r.result); };
    t.onerror = t.onabort = () => { db.close(); rej(t.error); };
  });
}
export const idbAll = <T>(s: Store = "materials") => tx<T[]>(s, "readonly", o => o.getAll());
export const idbPut = (v: unknown, s: Store = "materials") => tx(s, "readwrite", o => o.put(v));
export const idbDel = (id: string, s: Store = "materials") => tx(s, "readwrite", o => o.delete(id));
export const idbClear = (s: Store) => tx(s, "readwrite", o => o.clear());
