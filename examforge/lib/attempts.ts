"use client";
import { useEffect, useState } from "react";
import { idbAll, idbPut, idbDel } from "./idb";
import { cleanAttempts, type Attempt } from "./exam";
export function useAttempts() {
  const [items, setItems] = useState<Attempt[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    idbAll<unknown>("attempts").then(x => setItems(cleanAttempts(x).sort((a, b) => b.startedAt - a.startedAt))).catch(() => setError("Browser storage (IndexedDB) is unavailable. Exams cannot be saved.")).finally(() => setReady(true));
  }, []);
  const save = async (a: Attempt) => {
    setItems(p => p.some(x => x.id === a.id) ? p.map(x => x.id === a.id ? a : x) : [a, ...p]);
    try { await idbPut(a, "attempts"); } catch { setError("Could not save to browser storage. Your progress may be lost on refresh."); }
  };
  const remove = async (id: string) => { setItems(p => p.filter(x => x.id !== id)); try { await idbDel(id, "attempts"); } catch { setError("Could not delete from browser storage."); } };
  return { items, ready, error, save, remove };
}
