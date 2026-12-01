# ExamForge AI progress

Phase 3 is mostly complete (analytics, dashboard integration and syntax highlighting outstanding). Schema version 2; exam attempts and materials live in IndexedDB (`examforge-idb` v2, stores `materials` and `attempts`), the rest in localStorage `examforge:data:v1`.

## Done
- Phases 1 to 2: shell, modules, dashboard, settings, Question Bank, manual-AI Question Generator (can use uploaded materials), Study Materials (PDF/DOCX/PPTX/TXT/MD/ZIP).
- Backup and restore now include materials and exam attempts. Reset all data clears localStorage and IndexedDB after confirmation.
- Mock Examinations: builder (title, module, topic, difficulty, count, duration, types, randomised questions/options, MRQ partial marks), availability validation, exam player (absolute deadline timer, auto-submit, navigator, flags, progress, keyboard arrows, autosave, resume, submit confirmation, duplicate-submit guard).
- Marking: MCQ, MRQ (exact or partial, clamped), true/false, normalised fill-in-the-blank with alternatives, written answers pending then self-assessed with partial marks. Labels: Auto-marked, Self-assessed, Pending. Unmarked written answers are never counted as wrong.
- Results: score, percentage, pending status, time taken, correct/incorrect/unanswered, per-question marks, model answers, explanations, rubric, topic breakdown, revision topics, retake, retry incorrect.
- Exam History: list, search, module filter, review, retake, export JSON, delete with confirmation, change versus the previous attempt of the same title. Attempts store their own question copies.
- Overview "Start exam" opens Mock Examinations.

## Added in this milestone
- Practice Mode: module/topic/difficulty/type filters, count, modes (all, previously missed, weak topics), immediate feedback with answers, explanations, rubric and source, self-rating for written questions, skip and navigation, progress, results, retry missed, sessions saved in IndexedDB store `practice` (included in backup and reset).
- Manual AI marking: prompt builder, JSON validation (ids, marks, max marks, duplicates), review before applying, AI-assessed marks labelled as estimates, totals recalculated.
- New question types: scenario, case study, code interpretation, command interpretation (written, pending until marked). Code is only displayed, never run.
- Fullscreen button in the exam player.
- `lib/practice.ts` has `missedIds`, `topicStats`, `weakTopics` (the basis for analytics and dashboard).

## Remaining
- Performance Analytics page (still a "Soon" placeholder) with charts and filters.
- Overview dashboard still reads the old `exams` list; it does not yet use real exam and practice records.
- Syntax highlighting (code blocks are monospace only).
- Flashcards, AI Tutor, Study Planner, direct AI providers, Supabase.
- Question Bank edits do not warn if a question is part of an active exam (the exam keeps its own copy, so it is safe).

## Known issues
- Questions share the ~5 MB localStorage limit.
- Scanned PDFs are not supported (no OCR).

## Testing
- `npm test`: 14 data, 11 extraction, 13 exam, 10 phase 3 tests (48 total) pass (marking, partial MRQ, fill-in, written, totals, timer, resume roundtrip, duplicate submit, randomisation, history snapshot, backup parsing). `tsc`, `next build`, `npm audit --omit=dev` (0 vulnerabilities) pass.
- Not tested: any browser behaviour (player UI, live timer, IndexedDB read/write and refresh persistence, backup import in the UI, responsive layout, Vercel deploy). IndexedDB code is unit-untested.
