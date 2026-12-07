# Architecture and database
React + TypeScript + Vite, Tailwind, React Router, i18next, Supabase Auth (PKCE), PostgreSQL RLS, Edge Functions, Cron/Vault and unified PWA worker. Browser uses public key and user JWT; private delivery credentials stay server-side. Route guards complement rather than replace database policies. Public content is publication-filtered. Personal records are owner-scoped; feedback has intentional staff access. See migration SQL for authoritative columns, constraints and grants.

## Schema inventory (28 tables)
- `profiles`
- `user_roles`
- `audit_logs`
- `service_categories`
- `services`
- `announcements`
- `emergency_contacts`
- `local_services`
- `knowledge_articles`
- `study_plans`
- `tasks`
- `reminders`
- `expenses`
- `budgets`
- `documents`
- `bookmarks`
- `feedback`
- `service_reviews`
- `subjects`
- `timetable_entries`
- `exams`
- `study_notes`
- `study_sessions`
- `farmer_articles`
- `notification_preferences`
- `notifications`
- `notification_subscriptions`
- `notification_deliveries`
