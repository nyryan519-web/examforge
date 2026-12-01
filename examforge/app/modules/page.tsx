"use client";
import { useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { useStore, COLORS, type Mod } from "@/lib/store";

const empty = { code: "", name: "", description: "", color: COLORS[0], examDate: "" };
export default function Modules() {
  const { ready, data, update } = useStore();
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  if (!ready) return <div className="h-64 animate-pulse rounded-lg bg-line/40" />;
  const valid = form.code.trim() && form.name.trim();

  const open = (m?: Mod) => {
    setForm(m ? { code: m.code, name: m.name, description: m.description, color: m.color, examDate: m.examDate } : empty);
    setEditing(m?.id ?? null); setShow(true);
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault(); if (!valid) return;
    const clean = { code: form.code.trim().slice(0, 12), name: form.name.trim().slice(0, 80), description: form.description.trim().slice(0, 500), color: form.color, examDate: form.examDate };
    update(d => ({ ...d, modules: editing ? d.modules.map(m => m.id === editing ? { ...m, ...clean } : m) : [...d.modules, { id: crypto.randomUUID(), progress: 0, ...clean }] }));
    setShow(false); setEditing(null);
  };
  const del = (m: Mod) => confirm(`Delete ${m.code} and its recorded exam results? Its questions stay in the bank.`) &&
    update(d => ({ ...d, modules: d.modules.filter(x => x.id !== m.id), exams: d.exams.filter(e => e.moduleId !== m.id), questions: d.questions.map(q => q.moduleId === m.id ? { ...q, moduleId: "" } : q) }));
  const setProgress = (id: string, progress: number) => update(d => ({ ...d, modules: d.modules.map(m => m.id === id ? { ...m, progress } : m) }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-xl font-semibold">My Modules</h1>
          <p className="text-sm text-muted">Saved in this browser. Use Settings to export a backup.</p></div>
        <button className="btn btn-primary" onClick={() => open()}><Plus size={16} />New module</button>
      </div>
      {show && (
        <form onSubmit={save} className="card grid gap-3 sm:grid-cols-4">
          <input className="input" placeholder="Code (e.g. BIO101)" maxLength={12} value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} required />
          <input className="input sm:col-span-2" placeholder="Module name" maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          <input className="input" type="date" aria-label="Exam date" value={form.examDate} onChange={e => setForm({ ...form, examDate: e.target.value })} />
          <textarea className="input sm:col-span-4" rows={2} maxLength={500} placeholder="Description (optional)" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          <div className="flex items-center gap-2 sm:col-span-4">
            <span className="text-xs text-muted">Colour</span>
            {COLORS.map(c => <button key={c} type="button" aria-label={`Colour ${c}`} onClick={() => setForm({ ...form, color: c })}
              className={`h-6 w-6 rounded-full border-2 ${form.color === c ? "border-fg" : "border-transparent"}`} style={{ background: c }} />)}
          </div>
          <div className="flex gap-2 sm:col-span-4">
            <button className="btn btn-primary" disabled={!valid}>{editing ? "Save changes" : "Create module"}</button>
            <button type="button" className="btn" onClick={() => setShow(false)}><X size={16} />Cancel</button></div>
        </form>)}
      <div className="grid gap-3 md:grid-cols-2">
        {data.modules.map(m => (
          <div key={m.id} className="card space-y-3" style={{ borderLeft: `4px solid ${m.color}` }}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><p className="text-xs text-muted">{m.code}</p><p className="font-medium">{m.name}</p>
                {m.description && <p className="mt-1 text-sm text-muted">{m.description}</p>}
                <p className="mt-1 text-xs text-muted">Exam: {m.examDate || "not set"}</p></div>
              <div className="flex gap-1">
                <button className="btn" onClick={() => open(m)} aria-label="Edit"><Pencil size={14} /></button>
                <button className="btn" onClick={() => del(m)} aria-label="Delete"><Trash2 size={14} /></button></div>
            </div>
            <label className="block text-xs text-muted">Study progress: {m.progress}%
              <input type="range" min={0} max={100} step={5} value={m.progress} onChange={e => setProgress(m.id, Number(e.target.value))} className="mt-1 w-full" style={{ accentColor: m.color }} /></label>
          </div>))}
      </div>
      {!data.modules.length && !show && (
        <div className="card py-10 text-center text-sm"><p className="font-medium">No modules yet</p>
          <p className="mt-1 text-muted">Add a module for any course or subject you are studying.</p>
          <button className="btn btn-primary mt-4" onClick={() => open()}><Plus size={16} />Add your first module</button></div>)}
    </div>
  );
}
