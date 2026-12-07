# Implementation plan

## Starting point
No repository, README, package.json or migrations existed. This is a new project.

## Architecture
- `src/app` – router and layout
- `src/features/<name>` – one folder per module (UI, schema, data access, tests)
- `src/components/ui` – shadcn-style primitives; `components/common` – shared states and fields
- `src/lib` – environment, Supabase client, language, utilities
- `supabase/migrations` – the only way the schema changes; `supabase/tests` – RLS tests
- Authorization is enforced by Postgres grants and RLS. Route guards are for UX only.

## Phase 0: foundation (this delivery)
Tooling config, design tokens, Hindi/English, app shell, email/password auth
(sign up, sign in, sign out, password reset), profile read/create/update, RLS, tests.

## Module 02: database and authentication
Schema, RLS, roles and audit for all 17 tables; email verification and recovery; admin role management.
Only profiles and roles have screens so far. The other tables need their own feature modules.
`documents` stores metadata only: the Storage bucket and its policies belong to the documents module.

## Module 03: public website
Home and ten navigation sections, bilingual database search, four calculators, light/dark theme, feedback.
Not included: a content editor for staff (use the Supabase table editor), Hindi word stemming or typo
tolerance in search, server rendering for search engines.

## Module 04: daily life tools
Eight calculators with formulas, reset, copy and share, and a searchable directory.
Not included: saved tariffs or history, non-progressive tariff mode, regional land units.

## Module 05: government services
Directory with ten sub-categories, search, filters, official links, eligibility, document checklist, application
guidance, source name/URL, last verified date, bookmarks, and an admin editor with a review workflow.
Not included: any seeded service content (must be researched from official sources per
`docs/GOVERNMENT_CONTENT_GUIDE.md`), automatic link checking or staleness reminders, deadlines as a data field,
moderator-created categories, non-gov.in/nic.in official domains without a code change.

## Module 06: student corner
Dashboard, weekly timetable (day and week views), assignments and exams (list and month calendar), subjects,
study plans, searchable notes, progress (weekly goals, 7-day chart, streak, completion), CGPA and marks calculators.
Not included: email/SMS/push reminders (needs a scheduled Edge Function and a sender), recurring or term-dated
timetables, time-grid timetable layout, file attachments on notes, rich-text notes, sharing, built-in university
grade tables or CGPA-to-percentage rules (the student supplies the multiplier), per-user row limits.

## Before Phase 1
1. `npm install`, commit the lockfile, run `npm run check` and `npm run test:e2e`, fix failures.
2. Create the Supabase project and apply the migration.
3. Confirm the module list and order.

## Modules (to be confirmed by the product owner)
Only mandi rates, emergency contacts and government information are implied by the brief.
Each needs, before any code:
- a named official data source and its terms of use
- a "source" and "last verified" value shown to users
- an admin role (separate `user_roles` table, writable only server-side) for curated content
- a defined behaviour when data is missing or stale (show that, never invent values)

## Definition of done per module
Migration + RLS tests, Hindi and English strings, loading/empty/error/success states,
unit and integration tests, type check and build passing, accessibility check.
