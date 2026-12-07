# Digital Saathi | डिजिटल साथी
Bilingual React/TypeScript/Vite application backed by Supabase. Modules 01–18 are integrated as a release candidate, **not an approved production release**.

## Quick start (Node 22)
The supplied archive has no lockfile. On a network-enabled trusted machine run `npm install`, review the resolved dependencies, and commit `package-lock.json`. Subsequent installs use `npm ci`.
Copy `.env.example` to `.env.local` and configure a development Supabase project. Run `npm run dev`.

## Checks
```sh
npm audit --audit-level=high
npm run check
node scripts/qa-static.mjs
npx playwright install --with-deps
npm run test:e2e
```
Run `npm run test:db` only with `TEST_DATABASE_URL` pointing to an empty disposable PostgreSQL instance. This harness emulates Supabase; repeat ownership tests with real staging JWTs.

## Documentation
- [Installation and deployment](docs/DEPLOYMENT.md)
- [Architecture and database](docs/ARCHITECTURE.md)
- [Admin guide](docs/ADMIN_GUIDE.md)
- [User guide](docs/USER_GUIDE.md)
- [Release report](docs/module18.md)
- [Previous audit](docs/module17.md)

## Layout
`src/app`: routing; `src/features`: feature modules; `src/components`: shared UI; `src/lib`: data and helpers; `supabase/migrations`: ordered schema changes; `supabase/functions`: trusted workers; `e2e`: browser tests; `.github/workflows`: CI; `public`: PWA assets.

Never commit private keys, production exports or service-role credentials. Public VITE variables are embedded in browser bundles. No production deployment is authorized by this archive.
