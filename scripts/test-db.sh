#!/usr/bin/env bash
# Applies migrations to an EMPTY throwaway database and runs the RLS tests.
# Usage: TEST_DATABASE_URL=postgres://user@host/empty_db npm run test:db
set -euo pipefail
: "${TEST_DATABASE_URL:?Set TEST_DATABASE_URL to an empty, disposable Postgres database}"
cd "$(dirname "$0")/.."
run() { psql "$TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$1"; }
run supabase/tests/supabase_stub.sql
for f in supabase/migrations/*.sql; do run "$f"; done
run supabase/tests/profiles_rls.sql
run supabase/tests/security.sql
run supabase/tests/search.sql
run supabase/tests/government.sql
run supabase/tests/student.sql

run supabase/tests/documents.sql

run supabase/tests/admin_panel.sql

run supabase/tests/qa17.sql
