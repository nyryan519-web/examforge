# ExamForge AI

Phase 1 of 5: app shell, dark/light mode, collapsible sidebar, overview dashboard, module CRUD.

## Status
Working: navigation, theme toggle, charts, module create/edit/delete (in memory, resets on refresh).
Not implemented: auth, Supabase, uploads, any AI feature. All data shown is demonstration data (`lib/demo.ts`).

## Setup
```
npm install
npm run dev
```
Open http://localhost:3000. Requires Node 18.17+.

## Environment variables
None yet. Phase 2 will add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only) and `ANTHROPIC_API_KEY` (server only). Never expose the last two to the browser.

## Deployment
Push to GitHub and import into Vercel. Add env vars in project settings once they exist.

## Roadmap
2 uploads + DB + question generation, 3 mock exams + marking, 4 analytics + flashcards + tutor, 5 security hardening.
