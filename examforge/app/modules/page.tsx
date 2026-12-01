"use client";
import { useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { DEMO_MODULES, type Mod } from "@/lib/demo";

const empty = { code: "", name: "", examDate: "" };
export default function Modules() {
  const [mods, setMods] = useState<Mod[]>(DEMO_MODULES);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const valid = form.code.trim() && form.name.trim();

  const save = (e: React.FormEvent) => {
    e.preventDefault(); if (!valid) return;
    const clean = { code: form.code.trim().slice(0, 12), name: form.name.trim().slice(0, 80), examDate: form.examDate };
    setMods(editing ? mods.map(m => m.id === editing ? { ...m, ...clean } : m)
      : [...mods, { id: crypto.randomUUID(), progress: 0, ...clean }]);
    setForm(empty); setEditing(null); setShow(false);
  };
  const edit = (m: Mod) => { setForm({ code: m.code, name: m.name, examDate: m.examDate }); setEditing(m.id); setShow(true); };
  const del = (m: Mod) => confirm(`Delete ${m.code}?`) && setMods(mods.filter(x => x.id !== m.id));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-xl font-semibold">My Modules</h1>
          <p className="text-sm text-muted">Changes reset on refresh until the database is connected (Phase 2).</p></div>
        <button className="btn btn-primary" onClick={() => { setForm(empty); setEditing(null); setShow(true); }}><Plus size={16} />New module</button>
      </div>
      {show && (
        <form onSubmit={save} className="card grid gap-3 sm:grid-cols-4">
          <input className="input" placeholder="Code (e.g. C386)" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} required />
          <input className="input sm:col-span-2" placeholder="Module name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          <input className="input" type="date" value={form.examDate} onChange={e => setForm({ ...form, examDate: e.target.value })} />
          <div className="flex gap-2 sm:col-span-4">
            <button className="btn btn-primary" disabled={!valid}>{editing ? "Save changes" : "Create module"}</button>
            <button type="button" className="btn" onClick={() => setShow(false)}><X size={16} />Cancel</button></div>
        </form>)}
      <div className="grid gap-3 md:grid-cols-2">
        {mods.map(m => (
          <div key={m.id} className="card space-y-3">
            <div className="flex items-start justify-between">
              <div><p className="text-xs text-muted">{m.code}</p><p className="font-medium">{m.name}</p>
                <p className="text-xs text-muted">Exam: {m.examDate || "not set"}</p></div>
              <div className="flex gap-1">
                <button className="btn" onClick={() => edit(m)} aria-label="Edit"><Pencil size={14} /></button>
                <button className="btn" onClick={() => del(m)} aria-label="Delete"><Trash2 size={14} /></button></div>
            </div>
            <div><div className="h-1.5 rounded bg-line"><div className="h-1.5 rounded bg-accent" style={{ width: `${m.progress}%` }} /></div>
              <p className="mt-1 text-xs text-muted">{m.progress}% studied</p></div>
          </div>))}
        {!mods.length && <p className="text-sm text-muted">No modules yet.</p>}
      </div>
    </div>
  );
}
