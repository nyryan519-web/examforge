import assert from "node:assert";
import { cleanQuestion, type Question } from "../lib/questions";
import { markQuestion, selfMark, makeAttempt, submitAttempt, remainingMs, totals, shuffle, cleanAttempt, cleanAttempts, cleanMaterials } from "../lib/exam";
const Q = (o: object) => cleanQuestion({ marks: 4, ...o }) as Question;
const mcq = Q({ type: "mcq", text: "mcq", options: ["a", "b", "c"], answer: ["b"] });
const mrq = Q({ type: "mrq", text: "mrq", options: ["a", "b", "c", "d"], answer: ["a", "b"] });
const tf = Q({ type: "tf", text: "tf", answer: ["false"] });
const fill = Q({ type: "fill", text: "fill ____", answer: ["TCP/IP", "tcp ip"] });
const sh = Q({ type: "short", text: "explain", answer: ["model"], marks: 6, rubric: "r" });
let n = 0; const t = (s: string, f: () => void) => { f(); n++; console.log("ok", s); };
t("mcq", () => { assert.equal(markQuestion(mcq, ["b"], true).awarded, 4); assert.equal(markQuestion(mcq, ["a"], true).awarded, 0); assert.equal(markQuestion(mcq, [], true).awarded, 0); });
t("mrq exact", () => { assert.equal(markQuestion(mrq, ["a", "b"], false).awarded, 4); assert.equal(markQuestion(mrq, ["a"], false).awarded, 0); assert.equal(markQuestion(mrq, ["a", "b", "c"], false).awarded, 0); });
t("mrq partial, never negative or above max", () => { assert.equal(markQuestion(mrq, ["a"], true).awarded, 2); assert.equal(markQuestion(mrq, ["a", "c"], true).awarded, 0); assert.equal(markQuestion(mrq, ["c", "d"], true).awarded, 0); assert.equal(markQuestion(mrq, ["a", "b"], true).awarded, 4); assert.equal(markQuestion(mrq, ["a", "b", "c"], true).awarded, 2); });
t("true/false", () => { assert.equal(markQuestion(tf, ["false"], true).awarded, 4); assert.equal(markQuestion(tf, ["true"], true).awarded, 0); });
t("fill normalisation and alternatives", () => { assert.equal(markQuestion(fill, ["  tcp/ip. "], true).awarded, 4); assert.equal(markQuestion(fill, ["TCP   IP"], true).awarded, 4); assert.equal(markQuestion(fill, ["udp"], true).awarded, 0); });
t("written: pending when answered, 0 only if blank, self mark clamped", () => { assert.deepEqual(markQuestion(sh, ["text"], true), { awarded: null, by: "pending" }); assert.equal(markQuestion(sh, [" "], true).awarded, 0); assert.equal(selfMark(sh, 99).awarded, 6); assert.equal(selfMark(sh, -3).awarded, 0); assert.equal(selfMark(sh, 3.5).by, "self"); });
const base = { title: "T", moduleId: "", questions: [mcq, mrq, tf, fill, sh], durationMin: 10, shuffleOptions: false, shuffleQuestions: false, mrqPartial: true };
const a0 = makeAttempt(base, 1000);
t("deadline is absolute and timer expires", () => { assert.equal(a0.deadline, 1000 + 600000); assert.equal(remainingMs(a0, 1000 + 1000), 599000); assert.equal(remainingMs(a0, 1e12), 0); });
t("totals and pending are not counted as incorrect", () => {
  const a = submitAttempt({ ...a0, answers: { [mcq.id]: ["b"], [mrq.id]: ["a"], [tf.id]: ["true"], [sh.id]: ["my answer"] } }, 5000);
  const x = totals(a); assert.equal(x.awarded, 4 + 2 + 0 + 0); assert.equal(x.max, 22); assert.equal(x.pending, 1); assert.equal(x.correct, 1); assert.equal(x.incorrect, 2); assert.equal(x.unanswered, 1);
  const b = { ...a, marks: { ...a.marks, [sh.id]: selfMark(sh, 5) } }; assert.equal(totals(b).awarded, 11); assert.equal(totals(b).pending, 0);
});
t("duplicate submission is ignored; late submit capped at deadline", () => { const s1 = submitAttempt(a0, 9e12); const s2 = submitAttempt(s1, 9e12 + 5); assert.equal(s2, s1); assert.equal(s1.submittedAt, a0.deadline); });
t("resume: attempt survives JSON roundtrip with same deadline and answers", () => { const a = { ...a0, answers: { [mcq.id]: ["b"] }, flags: [mcq.id], cur: 2 }; const r = cleanAttempt(JSON.parse(JSON.stringify(a)))!; assert.equal(r.deadline, a.deadline); assert.deepEqual(r.answers, a.answers); assert.equal(r.cur, 2); assert.equal(r.status, "active"); });
t("randomisation keeps the same items, is seedable, and options stay valid", () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const r = shuffle([1, 2, 3, 4, 5, 6, 7, 8], rnd); assert.deepEqual([...r].sort(), [1, 2, 3, 4, 5, 6, 7, 8]); assert.notDeepEqual(r, [1, 2, 3, 4, 5, 6, 7, 8]);
  const a = makeAttempt({ ...base, shuffleOptions: true, shuffleQuestions: true }, 0, rnd); assert.equal(a.questions.length, 5);
  const m = a.questions.find(q => q.id === mcq.id)!; assert.deepEqual([...m.options].sort(), ["a", "b", "c"]); assert.equal(markQuestion(m, ["b"], true).awarded, 4);
});
t("history snapshot is independent of later question edits", () => { const bank = { ...mcq }; const a = makeAttempt({ ...base, questions: [bank] }, 0); bank.text = "EDITED"; bank.answer = ["a"]; assert.equal(a.questions[0].text, "mcq"); assert.equal(a.questions[0].answer[0], "b"); });
t("backup and restore of attempts and materials", () => {
  const sub = submitAttempt(a0, 2000); const json = JSON.parse(JSON.stringify({ attempts: [sub, { bad: 1 }], materials: [{ id: "m", name: "n.txt", text: "hello world", kind: "txt" }, { id: 5 }] }));
  const at = cleanAttempts(json.attempts), ms = cleanMaterials(json.materials); assert.equal(at.length, 1); assert.deepEqual(at[0].marks, sub.marks); assert.equal(ms.length, 1); assert.equal(ms[0].text, "hello world");
});
console.log(n, "exam tests passed");
