"use client";
import { useEffect, useState } from "react";
import { idbAll, idbPut, idbDel } from "./idb";
export type Material = { id: string; name: string; moduleId: string; week: string; topic: string; kind: string; size: number; addedAt: string; text: string };
export function useMaterials() {
  const [items, setItems] = useState<Material[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    idbAll<Material>().then(x => setItems(x.sort((a, b) => b.addedAt.localeCompare(a.addedAt)))).catch(() => setError("Browser storage (IndexedDB) is unavailable, so materials cannot be saved.")).finally(() => setReady(true));
  }, []);
  const add = async (m: Material) => { await idbPut(m); setItems(p => [m, ...p]); };
  const update = async (m: Material) => { await idbPut(m); setItems(p => p.map(x => x.id === m.id ? m : x)); };
  const remove = async (id: string) => { await idbDel(id); setItems(p => p.filter(x => x.id !== id)); };
  return { items, ready, error, add, update, remove };
}
