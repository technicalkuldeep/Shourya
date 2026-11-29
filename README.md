# Shourya

Built by discipline. A personal workspace for AFCAT and CDS preparation.

Use Node.js 22 LTS or later and npm. Preserve the provided `.env`; use `.env.example` as the configuration template for a new checkout. MongoDB connections require `MONGODB_DB_NAME=shourya`.

1. Run `npm ci`.
2. Start development with `npm run dev`.
3. Open [Sign in](http://localhost:3000/login) or [Development preview](http://localhost:3000/preview).
4. To try Google OAuth, allow `http://localhost:3000/api/auth/callback/google` in the Google OAuth client, select **Continue with Google** and complete account selection and consent. The account matching the configured verified administrator email can open `/admin`.

Run `npm run lint`, `npm run typecheck`, `npm run test` and `npm run build`. Run `npm run test:database` for a read-only ping. With the dev server running and Microsoft Edge available, run `npm run test:browser` to exercise routes and generate screenshots.

See [Architecture](docs/ARCHITECTURE.md) and the [Phase 1 report](docs/PHASE_1_REPORT.md).

For username/password registration, email sign-in and recovery, see [Email authentication setup](docs/EMAIL_AUTH.md) and the [Phase 1.2 report](docs/PHASE_1.2_REPORT.md).
