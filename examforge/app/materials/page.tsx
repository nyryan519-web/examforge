"use client";
import { useRef, useState } from "react";
import { Upload, Pencil, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useMaterials, type Material } from "@/lib/materials";
import { extractBuffer, EXTS, MAX_FILE } from "@/lib/extract";

export default function Materials() {
  const { ready: sr, data } = useStore();
  const { items, ready, error, add, update, remove } = useMaterials();
  const [target, setTarget] = useState("");
  const [week, setWeek] = useState(""); const [topic, setTopic] = useState("");
  const [q, setQ] = useState(""); const [fm, setFm] = useState("");
  const [busy, setBusy] = useState(""); const [errs, setErrs] = useState<string[]>([]); const [okN, setOkN] = useState(0);
  const [drag, setDrag] = useState(false);
  const [edit, setEdit] = useState<Material | null>(null);
  const input = useRef<HTMLInputElement>(null);
  if (!sr || !ready) return <div className="h-64 animate-pulse rounded-lg bg-line/40" />;
  const modName = (id: string) => data.modules.find(m => m.id === id)?.code ?? "No module";

  const upload = async (files: File[]) => {
    const bad: string[] = []; let ok = 0;
    for (const [i, f] of files.entries()) {
      setBusy(`Processing ${i + 1} of ${files.length}: ${f.name}`);
      if (f.size > MAX_FILE) { bad.push(`${f.name}: larger than 15 MB.`); continue; }
      const res = await extractBuffer(f.name, await f.arrayBuffer());
      for (const r of res) {
        if (r.error) { bad.push(`${r.name}: ${r.error}`); continue; }
        try { await add({ id: crypto.randomUUID(), name: r.name.split("/").pop() ?? r.name, moduleId: target, week: week.trim().slice(0, 20), topic: topic.trim().slice(0, 60), kind: r.kind, size: r.text.length, addedAt: new Date().toISOString(), text: r.text }); ok++; }
        catch { bad.push(`${r.name}: could not save (storage full or blocked).`); }
      }
    }
    setBusy(""); setErrs(bad); setOkN(ok);
  };
  const shown = items.filter(m => (!fm || m.moduleId === fm) && (!q || (m.name + " " + m.topic + " " + m.text).toLowerCase().includes(q.toLowerCase())));
  const saveEdit = async (e: React.FormEvent) => { e.preventDefault(); if (edit && edit.name.trim()) { try { await update({ ...edit, name: edit.name.trim().slice(0, 120) }); setEdit(null); } catch { setErrs(["Could not save changes."]); } } };
  const del = async (m: Material) => { if (confirm(`Delete ${m.name}?`)) try { await remove(m.id); } catch { setErrs(["Could not delete."]); } };

  return (
    <div className="space-y-6">
      <div><h1 className="text-xl font-semibold">Study Materials</h1>
        <p className="text-sm text-muted">Files are read in your browser and stored in IndexedDB on this device. They are not uploaded anywhere. Materials are not part of the Settings JSON backup.</p></div>
      {error && <p className="card text-sm text-red-500">{error}</p>}
      <section className="card space-y-3">
        <div className="grid gap-2 sm:grid-cols-3">
          <select className="input" aria-label="Module" value={target} onChange={e => setTarget(e.target.value)}><option value="">No module</option>{data.modules.map(m => <option key={m.id} value={m.id}>{m.code} {m.name}</option>)}</select>
          <input className="input" placeholder="Week or lesson (optional)" maxLength={20} value={week} onChange={e => setWeek(e.target.value)} />
          <input className="input" placeholder="Topic (optional)" maxLength={60} value={topic} onChange={e => setTopic(e.target.value)} /></div>
        <div onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); upload(Array.from(e.dataTransfer.files)); }}
          className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-8 text-sm ${drag ? "border-accent bg-accent/5" : "border-line"}`} onClick={() => input.current?.click()} role="button" tabIndex={0} onKeyDown={e => e.key === "Enter" && input.current?.click()}>
          <Upload size={20} className="text-muted" /><p>Drop files here or click to choose</p><p className="text-xs text-muted">PDF, DOCX, PPTX, TXT, MD or ZIP of these. Max 15 MB each. Scanned PDFs are not supported.</p>
          <input ref={input} type="file" multiple hidden accept={EXTS.map(e => "." + e).join(",")} onChange={e => { upload(Array.from(e.target.files ?? [])); e.target.value = ""; }} /></div>
        {busy && <p role="status" className="text-sm text-muted">{busy}</p>}
        {!busy && okN > 0 && <p role="status" className="text-sm text-muted">Added {okN} document(s).</p>}
        {errs.length > 0 && <ul className="space-y-1 text-sm text-red-500">{errs.map((x, i) => <li key={i}>{x}</li>)}</ul>}
      </section>
      {items.length > 0 && <div className="grid gap-2 sm:grid-cols-2">
        <input className="input" placeholder="Search names, topics and content" value={q} onChange={e => setQ(e.target.value)} />
        <select className="input" aria-label="Filter module" value={fm} onChange={e => setFm(e.target.value)}><option value="">All modules</option>{data.modules.map(m => <option key={m.id} value={m.id}>{m.code}</option>)}</select></div>}
      {edit && <form onSubmit={saveEdit} className="card grid gap-2 sm:grid-cols-4">
        <input className="input sm:col-span-2" aria-label="Name" value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} required />
        <select className="input" aria-label="Module" value={edit.moduleId} onChange={e => setEdit({ ...edit, moduleId: e.target.value })}><option value="">No module</option>{data.modules.map(m => <option key={m.id} value={m.id}>{m.code}</option>)}</select>
        <input className="input" aria-label="Week" placeholder="Week" maxLength={20} value={edit.week} onChange={e => setEdit({ ...edit, week: e.target.value })} />
        <input className="input sm:col-span-2" aria-label="Topic" placeholder="Topic" maxLength={60} value={edit.topic} onChange={e => setEdit({ ...edit, topic: e.target.value })} />
        <div className="flex gap-2 sm:col-span-2"><button className="btn btn-primary">Save</button><button type="button" className="btn" onClick={() => setEdit(null)}>Cancel</button></div></form>}
      <div className="space-y-2">{shown.map(m => (
        <div key={m.id} className="card flex gap-3"><div className="min-w-0 flex-1 text-sm">
          <p className="font-medium">{m.name}</p>
          <p className="text-xs text-muted">{modName(m.moduleId)} · {m.kind.toUpperCase()} · {m.size.toLocaleString()} characters{m.week && ` · ${m.week}`}{m.topic && ` · ${m.topic}`}</p>
          <details className="mt-1 text-muted"><summary className="cursor-pointer">Preview</summary><pre className="mt-1 max-h-60 overflow-auto whitespace-pre-wrap text-xs">{m.text.slice(0, 4000)}{m.text.length > 4000 && "\n..."}</pre></details></div>
          <div className="flex gap-1 self-start"><button className="btn" aria-label="Edit" onClick={() => setEdit(m)}><Pencil size={14} /></button><button className="btn" aria-label="Delete" onClick={() => del(m)}><Trash2 size={14} /></button></div></div>))}
        {!items.length && <div className="card py-10 text-center text-sm"><p className="font-medium">No study materials yet</p><p className="mt-1 text-muted">Add your lecture notes above.</p></div>}
        {items.length > 0 && !shown.length && <p className="py-6 text-center text-sm text-muted">No documents match.</p>}</div>
    </div>
  );
}
