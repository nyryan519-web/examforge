const DB = "examforge-idb", STORE = "materials";
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore(STORE, { keyPath: "id" }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode);
    const r = f(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); res(r.result); };
    t.onerror = t.onabort = () => { db.close(); rej(t.error); };
  });
}
export const idbAll = <T>() => tx<T[]>("readonly", s => s.getAll());
export const idbPut = (v: unknown) => tx("readwrite", s => s.put(v));
export const idbDel = (id: string) => tx("readwrite", s => s.delete(id));
