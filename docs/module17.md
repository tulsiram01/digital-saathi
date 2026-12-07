# Module 17 — production QA audit
Verdict: NOT RELEASE READY. Source inspection and limited executable checks only; no live Supabase access, PostgreSQL, browser dependencies or dependency lockfile available.

## Findings and changes
- High release blocker: missing package-lock.json; npm ci fails. Lockfile generation attempted but did not complete. Generate with npm install in a network-enabled environment, review and commit it; run npm audit and resolve high/critical advisories. No dependency vulnerability clearance.
- High assurance gap: SQL harness lacked service_role and hard-coded 24 tables although migrations define 28. Fixed harness; existing tests may have further stale expectations. Added notification ownership and worker authorization SQL tests; not executed.
- Defense in depth: notification delivery could reference a different owner's notification if a trusted worker wrote inconsistent IDs. Added composite FK and indexes. Migration may reject existing inconsistent records; inspect before deployment.
- Abuse control: feedback had no submission throttle. Added per-user transaction lock and 10 retained submissions/hour check. Deleting feedback can bypass this count; not a complete abuse control. Configure Auth CAPTCHA and rate limits, API quotas, notification subscription limits and edge monitoring before release.
- External URL boundary: shared content link components now reject non-HTTPS and credential-bearing URLs. Existing SQL HTTPS constraints remain; other links need full review.
- Performance: lazy route modules for selected private/admin pages; no measured bundle reduction. Added notification indexes; EXPLAIN ANALYZE not run.
- Added Firefox, WebKit and tablet Playwright projects; existing Chrome/mobile projects retained. No browser tests executed.
- Static checks: 750 matching nonempty translation keys per language; inline translations, placeholder correctness and linguistic quality not audited. Seven URL assertions passed using Node; worker and build script syntax and DB shell syntax passed. Literal secret pattern scan is heuristic, not proof; inspect deployment environment and git history separately.

## Security review boundaries
Owner RLS and restricted role RPCs are present in migration source; live policies, anonymous isolation, cross-user reads/writes, admin denial, unpublished content and invalid data rejection remain unverified. Feedback staff access is intentional. React renders text and no dangerouslySetInnerHTML was found in src; no runtime XSS test. Supabase bearer tokens and PKCE reduce classic cookie CSRF exposure; XSS/session theft, redirect configuration and any cookie-based deployment need testing. Audit write grants are revoked in source; verify actual deployed grants and privileged trigger coverage. No claim of OWASP or WCAG compliance. Image optimization and accessibility measurements remain pending.

## Release gates
1. npm install; commit package-lock.json; npm audit --audit-level=high; npm run check.
2. npx playwright install --with-deps; npm run test:e2e.
3. Run npm run test:db against disposable empty PostgreSQL with TEST_DATABASE_URL; repeat against local Supabase/staging with real JWTs and verify all critical scenarios.
4. Verify Auth rate limits/CAPTCHA, redirect allowlist, secret rotation and worker scheduling; inspect database grants, logs and query plans.
5. Run Lighthouse and manual keyboard/screen reader/contrast tests, real Android Chrome and tablet checks; inspect production bundle and image sizes.
6. Fix all remaining critical/high findings, rerun tests, and approve release only with evidence.
