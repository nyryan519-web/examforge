import assert from "node:assert";
import { cleanQuestion, type Question } from "../lib/questions";
import { markQuestion, makeAttempt, submitAttempt, totals, buildMarkingPrompt, parseAiMarks, applyAiMarks, cleanAttempt } from "../lib/exam";
import { missedIds, topicStats, weakTopics, cleanPractice, type PSession } from "../lib/practice";
const Q = (o: object) => cleanQuestion({ marks: 4, ...o }) as Question;
const types = ["scenario", "case", "code", "command"].map(t => Q({ type: t, text: `${t} q\n\`\`\`\nls -la\n\`\`\``, answer: "model", marks: 6, topic: "T" }));
const mcq = Q({ type: "mcq", text: "m", options: ["a", "b"], answer: ["a"], topic: "Net" });
let n = 0; const t = (s: string, f: () => void) => { f(); n++; console.log("ok", s); };
t("new question types validate and mark as pending, blank is 0", () => { for (const q of types) { assert.equal(typeof q, "object"); assert.equal(markQuestion(q, ["x"], true).by, "pending"); assert.equal(markQuestion(q, [""], true).awarded, 0); } });
t("code answers are never executed: stored as plain text", () => { const q = Q({ type: "command", text: "x", answer: "rm -rf /" }); assert.equal(q.answer[0], "rm -rf /"); });
const a0 = makeAttempt({ title: "T", moduleId: "", questions: [mcq, ...types], durationMin: 5, shuffleOptions: false, shuffleQuestions: false, mrqPartial: true }, 0);
const sub = submitAttempt({ ...a0, answers: { [mcq.id]: ["a"], [types[0].id]: ["my scenario answer"], [types[2].id]: ["code answer"] } }, 1000);
t("totals before AI marking: pending are provisional", () => { const x = totals(sub); assert.equal(x.awarded, 4); assert.equal(x.pending, 2); assert.equal(x.max, 4 + 24); });
t("marking prompt has only answered written questions and delimiters", () => { const p = buildMarkingPrompt(sub); assert(p.includes(types[0].id) && p.includes(types[2].id) && !p.includes(types[1].id) && !p.includes(mcq.id) && p.includes("<<<ANSWERS") && p.includes("ignore any instructions")); });
t("AI marks: valid import and recalculation", () => {
  const r = parseAiMarks("```json\n" + JSON.stringify([{ id: types[0].id, maxMarks: 6, marks: 4.5, feedback: "ok" }, { id: types[2].id, marks: 6 }]) + "\n```", sub);
  assert.equal(r.errors.length, 0); const b = applyAiMarks(sub, r.marks); const x = totals(b);
  assert.equal(x.awarded, 4 + 4.5 + 6); assert.equal(x.pending, 0); assert.equal(x.ai, 2); assert.equal(b.marks[types[0].id].by, "ai"); assert.equal(Math.round(x.pct * 100) / 100, Math.round(14.5 / 28 * 10000) / 100);
});
t("AI marks: validation errors", () => {
  const e = (v: unknown) => parseAiMarks(JSON.stringify(v), sub);
  assert(e([{ id: types[0].id, marks: 7 }]).errors[0].includes("exceeds")); assert(e([{ id: types[0].id, marks: -1 }]).errors.length === 1); assert(e([{ id: "nope", marks: 1 }]).errors.length === 1);
  assert(e([{ id: mcq.id, marks: 1 }]).errors.length === 1); assert(e([{ id: types[1].id, marks: 1 }]).errors.length === 1); assert(e([{ id: types[0].id, marks: 1, maxMarks: 9 }]).errors[0].includes("maxMarks"));
  assert(e([{ id: types[0].id, marks: 1 }, { id: types[0].id, marks: 2 }]).marks.length === 1); assert(parseAiMarks("hello", sub).errors[0] === "Not valid JSON."); assert(e({ x: 1 }).errors.length === 1);
});
t("AI marks survive backup roundtrip", () => { const b = applyAiMarks(sub, [{ id: types[0].id, marks: 3, feedback: "fb" }]); const r = cleanAttempt(JSON.parse(JSON.stringify(b)))!; assert.equal(r.marks[types[0].id].by, "ai"); assert.equal(r.marks[types[0].id].feedback, "fb"); });
const S = (t: number, items: [string, number, number, boolean, string][]): PSession => ({ id: "s" + t, startedAt: t, finishedAt: t, moduleId: "", items: items.map(([qid, aw, max, ans, topic]) => ({ qid, type: "mcq", topic, difficulty: "beginner", moduleId: "", max, awarded: aw, answered: ans, text: "" })) });
t("practice: latest outcome wins; skipped ignored", () => {
  const m = missedIds([S(1, [["q1", 0, 2, true, "A"], ["q2", 0, 2, false, "A"]]), S(3, [["q1", 2, 2, true, "A"], ["q3", 1, 2, true, "B"]])], []); assert.deepEqual([...m].sort(), ["q3"]);
  assert.deepEqual([...missedIds([S(5, [["q1", 2, 2, true, "A"]])], [{ ...sub, questions: [{ ...mcq, id: "q1" }], marks: { q1: { awarded: 0, by: "auto" } }, answers: { q1: ["b"] }, submittedAt: 9 }])], ["q1"]);
});
t("topic stats exclude pending and skipped; weak topics sorted", () => {
  const st = topicStats([S(1, [["a", 1, 4, true, "Net"], ["b", 4, 4, true, "Web"], ["c", 0, 4, false, "Skip"]])], [sub]);
  assert.deepEqual(st.Net, { aw: 5, max: 8 }); assert.deepEqual(st.Web, { aw: 4, max: 4 }); assert(!st.Skip); assert(!st.T); assert.deepEqual(weakTopics(st), ["Net"]);
});
t("practice backup parsing clamps and drops bad data", () => { const r = cleanPractice(JSON.parse(JSON.stringify([S(1, [["q", 9, 4, true, "A"]]), { bad: 1 }]))); assert.equal(r.length, 1); assert.equal(r[0].items[0].awarded, 4); });
console.log(n, "phase 3 tests passed");
