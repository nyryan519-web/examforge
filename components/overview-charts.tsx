"use client";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Cell } from "recharts";
const tip = { contentStyle: { background: "hsl(var(--surface))", border: "1px solid hsl(var(--line))", borderRadius: 6, fontSize: 12 } };
export function ScoreChart({ data }: { data: { label: string; score: number }[] }) {
  return (<ResponsiveContainer width="100%" height={220}><LineChart data={data}>
    <CartesianGrid stroke="hsl(var(--line))" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="hsl(var(--muted))" />
    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="hsl(var(--muted))" /><Tooltip {...tip} />
    <Line dataKey="score" stroke="hsl(var(--accent))" strokeWidth={2} dot={{ r: 3 }} /></LineChart></ResponsiveContainer>);
}
export function ProgressChart({ data }: { data: { code: string; progress: number; color: string }[] }) {
  return (<ResponsiveContainer width="100%" height={220}><BarChart data={data}>
    <CartesianGrid stroke="hsl(var(--line))" vertical={false} /><XAxis dataKey="code" tick={{ fontSize: 12 }} stroke="hsl(var(--muted))" />
    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="hsl(var(--muted))" /><Tooltip {...tip} />
    <Bar dataKey="progress" radius={[4, 4, 0, 0]}>{data.map((d, i) => <Cell key={i} fill={d.color} />)}</Bar></BarChart></ResponsiveContainer>);
}
