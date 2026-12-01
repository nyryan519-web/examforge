"use client";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from "recharts";
import { DEMO_SCORES, DEMO_MODULES } from "@/lib/demo";
const tip = { contentStyle: { background: "hsl(var(--surface))", border: "1px solid hsl(var(--line))", borderRadius: 6, fontSize: 12 } };
export function ScoreChart() {
  return (<ResponsiveContainer width="100%" height={220}><LineChart data={DEMO_SCORES}>
    <CartesianGrid stroke="hsl(var(--line))" vertical={false} /><XAxis dataKey="exam" tick={{ fontSize: 12 }} stroke="hsl(var(--muted))" />
    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="hsl(var(--muted))" /><Tooltip {...tip} />
    <Line dataKey="score" stroke="hsl(var(--accent))" strokeWidth={2} dot={{ r: 3 }} /></LineChart></ResponsiveContainer>);
}
export function ProgressChart() {
  return (<ResponsiveContainer width="100%" height={220}><BarChart data={DEMO_MODULES}>
    <CartesianGrid stroke="hsl(var(--line))" vertical={false} /><XAxis dataKey="code" tick={{ fontSize: 12 }} stroke="hsl(var(--muted))" />
    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="hsl(var(--muted))" /><Tooltip {...tip} />
    <Bar dataKey="progress" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>);
}
