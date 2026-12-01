"use client";
import { useRef, useState } from "react";
import { Download, Upload, FlaskConical, Trash2 } from "lucide-react";
import { useStore, validate, sampleData } from "@/lib/store";
import { idbAll, idbPut, idbClear } from "@/lib/idb";
import { cleanAttempts, cleanMaterials } from "@/lib/exam";
import { cleanPractice } from "@/lib/practice";

export default function Settings() {
  const { ready, data, saveFailed, update, replace, reset } = useStore();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  if (!ready) return <div className="h-64 animate-pulse rounded-lg bg-line/40" />;

  const exportData = async () => {
    let materials: unknown[] = [], attempts: unknown[] = [], practice: unknown[] = [];
    try { materials = await idbAll("materials"); attempts = await idbAll("attempts"); practice = await idbAll("practice"); } catch { setMsg({ ok: false, text: "Could not read documents and exams from browser storage. The backup has settings, modules and questions only." }); }
    const url = URL.createObjectURL(new Blob([JSON.stringify({ ...data, materials, attempts, practice }, null, 2)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `examforge-backup-${new Date().toLocaleDateString("en-CA")}.json` });
    a.click(); URL.revokeObjectURL(url);
    setMsg({ ok: true, text: "Backup downloaded." });
  };
  const importData = async (f: File | undefined) => {
    if (!f) return;
    try {
      if (f.size > 2_000_000) throw new Error("File is larger than 2 MB.");
      const raw = JSON.parse(await f.text());
      const v = validate(raw);
      if (!v.ok) throw new Error(v.error);
      if (!confirm(`Replace your current data with ${v.data.modules.length} modules and ${v.data.exams.length} exams from this file?`)) return;
      const x = raw as Record<string, unknown>, mats = cleanMaterials(x.materials), atts = cleanAttempts(x.attempts), prs = cleanPractice(x.practice);
      await idbClear("materials"); await idbClear("attempts"); await idbClear("practice");
      for (const p of prs) await idbPut(p, "practice");
      for (const m of mats) await idbPut(m, "materials");
      for (const a of atts) await idbPut(a, "attempts");
      replace(v.data); setMsg({ ok: true, text: `Import complete, including ${mats.length} documents and ${atts.length} exams.` });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof SyntaxError ? "File is not valid JSON." : e instanceof Error ? e.message : "Import failed." });
    } finally { if (file.current) file.current.value = ""; }
  };
  const loadSample = () => {
    const s = sampleData();
    update(d => ({ ...d, modules: [...d.modules, ...s.modules], exams: [...d.exams, ...s.exams] }));
    setMsg({ ok: true, text: "Sample data added. Delete the sample modules or reset all data to remove it." });
  };
  const doReset = async () => {
    if (confirm("Delete ALL modules, exam results and settings from this browser? This cannot be undone.")) { try { await idbClear("materials"); await idbClear("attempts"); await idbClear("practice"); } catch { /* storage unavailable */ } reset(); setMsg({ ok: true, text: "All data deleted." }); }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div><h1 className="text-xl font-semibold">Settings</h1><p className="text-sm text-muted">{data.modules.length} modules, {data.exams.length} exam results, {data.questions.length} questions stored in this browser.</p></div>
      {saveFailed && <p className="card border-red-500/50 text-sm text-red-500">Your browser blocked saving. Changes will be lost on refresh. Check for private mode or full storage.</p>}
      <section className="card space-y-3"><h2 className="text-sm font-medium">Profile</h2>
        <input className="input" placeholder="Display name (optional)" maxLength={40} value={data.settings.displayName}
          onChange={e => update(d => ({ ...d, settings: { ...d.settings, displayName: e.target.value } }))} /></section>
      <section className="card space-y-3"><h2 className="text-sm font-medium">Data</h2>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={exportData}><Download size={16} />Export JSON</button>
          <button className="btn" onClick={() => file.current?.click()}><Upload size={16} />Import JSON</button>
          <button className="btn" onClick={loadSample}><FlaskConical size={16} />Load sample data</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={e => importData(e.target.files?.[0])} /></div>
        {msg && <p role="status" className={`text-sm ${msg.ok ? "text-muted" : "text-red-500"}`}>{msg.text}</p>}</section>
      <section className="card space-y-3 border-red-500/40"><h2 className="text-sm font-medium">Danger zone</h2>
        <button className="btn text-red-500" onClick={doReset}><Trash2 size={16} />Reset all data</button></section>
    </div>
  );
}
